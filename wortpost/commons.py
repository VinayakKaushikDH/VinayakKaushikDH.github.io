"""Build the German pronunciation index from Wiktionary links and Commons file credits."""

import gzip
import hashlib
import html
import json
import re
import subprocess
import sys
import time
from pathlib import Path
from urllib.parse import urlencode, urlsplit

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "wortpost/.cache/commons"
CACHE.mkdir(exist_ok=True, parents=True)


def candidates(links, targets):
    words = {
        r[3] if len(r) > 3 else r[0]
        for r in (line.split("\t") for line in (ROOT / "site/wortpost/glossary.tsv").read_text().splitlines())
    }
    ids = set()
    with gzip.open(links) as f:
        for line in f:
            if line.startswith(b"(") and b",0," in line:
                ids.add(int(line.split(b",")[2].split(b")")[0]))
    names = {}
    with gzip.open(targets) as f:
        for line in f:
            if b",6,'" not in line or int(line[1:].split(b",")[0]) not in ids:
                continue
            name = line.split(b",6,'")[1].split(b"')")[0].decode().replace("_", " ")
            m = re.fullmatch(r"(?:De-|LL-Q188 \(deu\)-.+?-)(.*?)(?:[0-9]+)?\.(?:ogg|wav|oga|mp3)", name)
            if m and m[1] in words:
                names[name] = m[1]
    return names


def batch(names, original=False):
    params = dict(
        action="query",
        format="json",
        prop="imageinfo",
        iiprop="url|extmetadata|size|mime",
        iiextmetadatafilter="Artist|LicenseShortName|LicenseUrl|Attribution|Restrictions",
        titles="|".join("File:" + n for n in names),
    )
    if original:
        params.update(iiprop="user|timestamp", iilimit=10)
    url = "https://commons.wikimedia.org/w/api.php?" + urlencode(params)
    prefix = "creator-" if original else ""
    path = CACHE / (prefix + hashlib.sha256(url.encode()).hexdigest() + ".json")
    if not path.exists():
        raw = subprocess.check_output(
            [
                "curl",
                "-fsSL",
                "--max-time",
                "40",
                "--retry",
                "5",
                "--retry-delay",
                "65",
                "-A",
                "Wortpost/1.0 (German vocabulary study; file attribution)",
                url,
            ]
        )
        if "query" not in json.loads(raw):
            raise ValueError(raw[:300])
        path.write_bytes(raw)
        time.sleep(7)
    return json.loads(path.read_bytes())["query"]["pages"].values()


def clean(s):
    return " ".join(html.unescape(re.sub("<[^>]*>", "", s)).split())


def entry(page, names):
    name = page["title"][5:]
    if not page.get("imageinfo") or name not in names or page.get("pageid", 0) <= 0:
        return
    info = page["imageinfo"][0]
    m = {k: clean(v["value"]) for k, v in info["extmetadata"].items()}
    author = m.get("Attribution") or m.get("Artist", "")
    license = m.get("LicenseShortName", "")
    link = m.get("LicenseUrl", "").replace("http:", "https:")
    url = urlsplit(info["url"])
    if (
        not author
        or author == "German words"
        or author.startswith("No machine-readable")
        or len(author) > 200
        or m.get("Restrictions")
    ):
        return
    if license == "Public domain":
        link = ""
    elif not ((license.startswith("CC BY") or license == "CC0") and link.startswith("https://creativecommons.org/")):
        return
    if (
        url.hostname != "upload.wikimedia.org"
        or info["size"] > 2000000
        or not (info["mime"].startswith("audio/") or info["mime"] == "application/ogg")
    ):
        return
    return [names[name], page["pageid"], author, license, link, url.path]


def collect(names):
    # Reuse cached metadata by title even when the glossary changes the batch boundaries.
    cache = {}
    for path in sorted(CACHE.glob("?" * 64 + ".json")):
        for page in json.loads(path.read_bytes())["query"]["pages"].values():
            cache[page["title"][5:]] = page
    rows = {}
    attempted = set()
    while True:
        pending = {}
        for name in sorted(names, key=lambda n: (not n.startswith("De-"), len(n), n)):
            word = names[name]
            if name not in attempted and word not in rows:
                pending.setdefault(word, name)
        if not pending:
            break
        to_fetch = [name for name in pending.values() if name not in cache]
        for i in range(0, len(to_fetch), 50):
            for page in batch(to_fetch[i : i + 50]):
                cache[page["title"][5:]] = page
            print(i + len(to_fetch[i : i + 50]), "of", len(to_fetch), flush=True)
        for word, name in pending.items():
            attempted.add(name)
            if name in cache and (row := entry(cache[name], names)):
                rows[word] = row
    # For "own work", credit uploaders in chronological order, including audio revisions.
    own = [
        name
        for name, word in names.items()
        if word in rows
        and name in cache
        and rows[word][1] == cache[name].get("pageid")
        and rows[word][2] in ("myself", "Own work")
    ]
    for i in range(0, len(own), 50):
        for page in batch(own[i : i + 50], original=True):
            name = page["title"][5:]
            info = page.get("imageinfo")
            if name in names and info and len(info) < 10 and all(rev.get("user") for rev in info):
                rows[names[name]][2] = " / ".join(dict.fromkeys(rev["user"] for rev in reversed(info)))
    return [rows[k] for k in sorted(rows) if rows[k][2] not in ("myself", "Own work")]


if __name__ == "__main__":
    names = candidates(*sys.argv[1:3])
    rows = collect(names)
    print(len(names), "files,", len(rows), "credited pronunciations")
    (ROOT / "wortpost/commons.gz").write_bytes(
        gzip.compress(json.dumps(rows, ensure_ascii=False, separators=(",", ":")).encode(), mtime=0)
    )
