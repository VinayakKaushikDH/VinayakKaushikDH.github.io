"""Convert Wisconsin's Pressbooks export into the static reading reference."""

import html
import json
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

TAGS = set("p div span strong em b i u h1 h2 h3 ol ul li a table thead tbody tr th td hr br".split())
CLASSES = {"indent", "gloss", "de", "u", "ital", "vocab"}
ALIASES = {"sample-page": "about", "syntax-terminology": "8-syntax-terminology"}


def parse(archive, name):
    text = archive.read("EPUB/" + name).decode()
    text = re.sub(r"&(?!amp;|lt;|gt;|quot;|apos;)[a-zA-Z]+;", lambda m: html.unescape(m[0]), text)
    return ET.fromstring(text).find(".//{*}body")


def link(href, routes):
    path = href.split("#")[0].rstrip("/")
    if path in routes:
        return "#" + routes[path]
    if "/readinggerman/" in path:
        slug = path.split("/")[-1]
        slug = ALIASES.get(slug, slug)
        if slug not in routes.values():
            raise ValueError(href)
        return "#" + slug
    if not href.startswith(("http://", "https://")):
        raise ValueError(href)
    return href.replace("http://", "https://")


def content(body, routes):
    # Keep only prose, table structure and the book's typographic cues.
    for node in body.iter():
        tag = node.tag.split("}")[-1]
        if tag not in TAGS:
            raise ValueError(tag)
        node.tag = "h2" if tag == "h1" else tag
        attrs = node.attrib
        node.attrib = {k: v for k, v in attrs.items() if k in {"scope", "colspan", "rowspan", "title"}}
        classes = attrs.get("class", "").split()
        if "de" in classes:
            node.set("lang", "de")
        if "action" in classes:
            node.set("class", "advice")
        elif keep := [c for c in classes if c in CLASSES]:
            node.set("class", " ".join(keep))
        if tag == "a":
            href = link(attrs["href"], routes)
            node.set("href", href)
            if not href.startswith("#"):
                node.set("target", "_blank")
                node.set("rel", "noopener noreferrer")
        if tag == "ol":
            style = attrs.get("style", "")
            if "lower-roman" in style or "lower-alpha" in style:
                node.set("type", "i" if "roman" in style else "a")
    return "".join(ET.tostring(child, encoding="unicode", method="html") for child in body).strip()


def extract(archive):
    toc = parse(archive, "table-of-contents.xhtml")
    # Skip nested heading links. The EPUB places Unit 6 in printed number order.
    names = [a.get("href") for a in toc.iterfind(".//{*}a") if "#" not in a.get("href")]
    pages = {name: parse(archive, name).find("./{*}section/{*}div") for name in names}
    routes = {name: page.get("id").removeprefix("slug-") for name, page in pages.items()}
    if len(set(routes.values())) != 122 or any(not re.fullmatch("[a-z0-9-]+", r) for r in routes.values()):
        raise ValueError("Check the updated contents and links before republishing")
    labels = Path(__file__).with_name("reading-titles.tsv").read_text(encoding="utf-8")
    german = dict(line.split("\t") for line in labels.splitlines())
    groups = []
    for name, page in pages.items():
        slug = routes[name]
        title = " ".join("".join(page.find(".//{*}h1").itertext()).split())
        kind = name.rsplit("-0", 1)[0]
        if slug == "about":
            groups.append(dict(title="Einführung", pages=[]))
        elif title.startswith("Unit "):
            groups.append(dict(title=title.split(": ", 1)[1], unit=len(groups), pages=[]))
            title = "Objectives"
        elif slug in ("cardinal-numbers", "review-units-1-4"):
            groups.append(dict(title="Anhang" if slug == "cardinal-numbers" else "Rückblick", pages=[]))
        body = page.find("./{*}div[2]")
        if title == "Objectives" and body[0].text == title:
            body.remove(body[0])
        groups[-1]["pages"].append(dict(
            slug=slug,
            title=re.sub(r"^\d+\.? ", "", title),
            german="Lernziele" if title == "Objectives" else german[slug],
            source=f"{kind}/{slug}/",
            html=content(body, routes),
        ))
    return groups


if __name__ == "__main__":
    with zipfile.ZipFile(sys.argv[1]) as archive:
        data = extract(archive)
    output = Path(__file__).resolve().parents[1] / "site/grammatik/reading.json"
    output.write_text(json.dumps(data, ensure_ascii=False, sort_keys=True, indent=2) + "\n", encoding="utf-8")
