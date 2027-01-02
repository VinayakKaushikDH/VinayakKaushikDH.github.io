"""Extract learning material from the 2019 edition into a private data bundle."""

import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


def text(node):
    return " ".join("".join(node.itertext()).split())


def kind(node):
    return node.get("class", "")


def extract(source, output, transcriptions):
    names = {
        int(p[11:14]): p for p in source.namelist() if p.startswith("OEBPS/Text/") and p.endswith(".html")
    }
    images = {}

    def page(i):
        root = ET.fromstring(source.read(names[i]))
        for node in root.iter():
            node.tag = node.tag.split("}")[-1]
        return root.find("body/div")

    def fragment(nodes):
        parts = []
        for node in nodes:
            for img in node.iter("img"):
                path = img.get("src")
                if path.startswith("../Images/"):
                    if path not in images:
                        images[path] = str(len(images)) + ".jpg"
                        output.writestr(images[path], source.read("OEBPS/" + path[3:]))
                    img.set("src", images[path])
            parts.append(ET.tostring(node, encoding="unicode"))
        return "".join(parts)

    # A key may start on a table cell or illustration. Unlinked b–e paragraphs
    # continue the previous exercise. Two partner solutions interrupt the keys.
    keys = {}
    for i in (121, 122):
        for node in page(i):
            if kind(node) in ("head4", "ch-bx3"):
                current = None
                continue
            if kind(node) == "head4a":
                current = "p" + text(node).split()[-1]
                keys[current] = []
                continue
            for el in node.iter():
                if re.fullmatch(r"ch\d+_en\d+", el.get("id", "")):
                    current = el.get("id").replace("_", "-")
                    assert current not in keys
                    keys[current] = []
            assert current
            keys[current].append(node)

    groups, chapters, partners = [], [], []
    for row in page(5).iter("tr"):
        title = text(row)
        if title.startswith("Sprechtraining"):
            break
        if title.startswith("Partnerseite"):
            partners.append(
                {
                    "n": len(partners) + 1,
                    "title": title.split(": ", 1)[1],
                    "after": len(chapters),
                    "pages": "",
                }
            )
        elif row.find(".//*[@class='toc-num']") is None:
            groups.append(title)
        else:
            n = int(text(row[2]))
            assert n == len(chapters) + 1
            level = "/".join(text(cell) for cell in row[:2] if text(cell))
            if n == 61:  # The level appears only in the speaking appendix.
                level = "C1"
            chapters.append(
                {
                    "n": n,
                    "level": level,
                    "group": len(groups) - 1,
                    "title": text(row[3]),
                    "example": text(row[4]),
                    "tasks": [],
                    "tracks": [],
                    "speaking": "",
                }
            )

    for i in range(7, 113):
        page_root = page(i)
        name = page_root.get("id")
        if name.startswith("Partnerseite"):
            n = int(name.split("-")[1][:2])
            p = partners[n - 1]
            p["pages"] += fragment(page_root)
            if "p" + str(n) in keys:
                p["solution"] = fragment(keys.pop("p" + str(n)))
            continue
        n = int(name[-3:])
        chapter = chapters[n - 1]
        nodes = [el for el in page_root[2:] if kind(el) != "head2"]
        # 68.4 has no anchor. The entire first exercise of 82 is an image.
        starts = [
            j
            for j, el in enumerate(nodes)
            if el.find(".//*[@class='un-line-c']") is not None or el.get("id") == "ch82-en1"
        ]
        chapter["theory"] = fragment(nodes[: starts[0]])
        for label, (start, end) in enumerate(zip(starts, starts[1:] + [len(nodes)]), 1):
            head = nodes[start]
            uid = f"ch{n}-en{label}"
            assert head.get("id") == uid or uid == "ch68-en4"
            prompt = re.sub(r"^(?:B2 |C1 )?\d+\s*", "", text(head))
            body = nodes[start + bool(prompt) : end]
            solution = keys.pop(uid, [])
            assert solution or uid == "ch68-en4"
            task = {
                "id": uid,
                "label": str(label),
                "prompt": prompt or "Nominalisieren Sie die Sätze wie im Beispiel.",
                "body": fragment(body),
                "solution": fragment(solution),
            }
            if text(head).startswith(("B2 ", "C1 ")):
                task["level"] = text(head)[:2]
            if uid in transcriptions:
                task["controls"] = transcriptions.pop(uid)
            if solution and kind(solution[0]) == "table1a":
                rows = [[text(cell) for cell in row] for row in solution[0].iter("tr")]
                if "×" in rows[1]:
                    task["controls"] = {
                        "options": rows[0][2:],
                        "answers": [row[2:].index("×") for row in rows[1:]],
                    }
            chapter["tasks"].append(task)

    # The 36 audio icons follow the track order. Chapter 34 shares track 20 with 35.
    track = 1
    for node in page(113):
        if kind(node).startswith("float"):
            track += 1
            if kind(node) == "float1":
                chapter["tracks"].append(track)
        elif kind(node).startswith("head3"):
            chapter = chapters[int(text(node).split()[0]) - 1]
            chapter["tracks"].append(track)
        elif kind(node) not in ("head2", "ch-bx3"):
            chapter["speaking"] += fragment([node])
    for field in ("tracks", "speaking"):
        chapters[34][field] = chapters[33][field]

    extras = []
    for i in [4, 6, *range(114, 121), 123, 124]:
        section = page(i)
        extras.append({"title": text(section[0]), "pages": fragment(section[1:])})
    assert not keys and not transcriptions, (keys.keys(), transcriptions.keys())
    assert len(chapters) == 88 and len(partners) == 9 and len(groups) == 14
    assert sum(len(c["tasks"]) for c in chapters) == 499 and track == 37
    assert all(c["level"] in ("B2", "C1", "B2/C1") and c["theory"] and c["tasks"] for c in chapters)
    bundle = {"groups": groups, "chapters": chapters, "partners": partners, "extras": extras}
    output.writestr("lessons.json", json.dumps(bundle, ensure_ascii=False), compress_type=ZIP_DEFLATED)
    print("88 chapters, 499 exercises, 9 partner spreads,", len(images), "illustrations")


if __name__ == "__main__":
    private = Path(sys.argv[2])
    with ZipFile(sys.argv[1]) as source, ZipFile(private / "lessons.zip", "w") as output:
        extract(source, output, json.loads((private / "controls.json").read_text()))
