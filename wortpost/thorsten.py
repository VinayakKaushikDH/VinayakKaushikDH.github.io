"""Pack a short human recording for every reachable headword in both Thorsten releases.

Run with the verified 2021.02 TGZ and 2022.10 ZIP. Only the compact selection
belongs in the project. MP3 encoding uses the LAME command line utility.
"""

import csv
import gzip
import json
import re
import subprocess
import sys
import tarfile
import zipfile
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from itertools import islice
from pathlib import Path

HERE = Path(__file__).parent
SITE = HERE.parent / "site"
TOKEN = re.compile(r"[^\W\d_]+")


def words():
    return {
        row[3] if len(row) > 3 else row[0]
        for row in csv.reader((SITE / "wortpost/glossary.tsv").read_text().splitlines(), delimiter="\t")
    }


def existing():
    tokens = set()
    for lines, field in [
        ((SITE / "echo/a1.tsv").read_text().splitlines()[1:], 2),
        (gzip.decompress((HERE / "sentences.gz").read_bytes()).decode().splitlines(), 1),
    ]:
        for line in lines:
            tokens.update(TOKEN.findall(line.split("\t")[field].lower()))
    return tokens


def casing(path):
    # Learn spelling from words inside sentences only. A sentence-initial capital is ambiguous.
    forms = defaultdict(Counter)
    with path.open() as sentences:
        for line in sentences:
            for word in TOKEN.findall(line.split("\t")[2])[1:]:
                forms[word.lower()][word] += 1
    return {key: vals.most_common(1)[0][0] for key, vals in forms.items() if sum(vals.values()) >= 2}


def select(sources):
    terms = words()
    known = {w.lower() for w in terms}
    capital = {w.lower(): w for w in terms if w[0].isupper() and w.lower() not in terms}
    capital.update(casing(HERE.parent / "shadowing/.cache/a1/deu_sentences_detailed.tsv"))
    candidates = defaultdict(list)
    for release, lines in sources:
        for row in lines:
            ident, text, *_ = row.split("|")
            text = text.strip()
            length = len(text.split())
            if not 2 <= length <= 11 or not re.fullmatch("[a-f0-9]{32}", ident):
                continue
            tokens = set(TOKEN.findall(text.lower())) & known
            if not tokens:
                continue
            # Many 2022 transcripts are entirely lowercase. Restore unambiguous noun case only.
            lower = text == text.lower()
            if lower:
                text = TOKEN.sub(lambda m: capital.get(m[0], m[0]), text)
                text = text[:1].upper() + text[1:]
            cost = abs(length - 5) + 5 * int(lower) + 5 * int(text[-1] not in ".!?") + 2 * text.count(",")
            for t in tokens:
                candidates[t].append((cost, release + "-" + ident, text, tokens))
    # Prefer the rarest words first. One clip can fill several gaps.
    covered = set()
    selected = {}
    baseline = existing()
    for t in sorted(candidates, key=lambda t: (t in baseline, len(candidates[t]), t)):
        if t in covered:
            continue

        def score(item):
            cost, key, _, tokens = item
            return cost - min(3, len(tokens - covered - baseline)), key

        _, key, text, tokens = min(candidates[t], key=score)
        selected[key] = text
        covered.update(tokens)
    return selected


def metadata(z, tgz):
    with tarfile.open(tgz, mode="r|gz") as archive:
        for member in archive:
            if member.name.endswith("/metadata_shuf.csv"):
                yield "tv21", archive.extractfile(member).read().decode().splitlines()
                break
        else:
            raise ValueError("Missing 2021 metadata")
    ids = {Path(n).stem for n in z.namelist() if n.endswith(".wav") and not n.startswith("__MACOSX/")}
    for name in sorted(z.namelist()):
        if re.search(r"/metadata_(?:train|dev|test)\.csv$", name):
            yield "tv22", [s for s in z.read(name).decode().splitlines() if s.split("|")[0] in ids]


def recordings(z, tgz, selected):
    with tarfile.open(tgz, mode="r|gz") as archive:
        for member in archive:
            key = "tv21-" + Path(member.name).stem
            if member.name.endswith(".wav") and key in selected:
                yield key, archive.extractfile(member).read()
    for name in sorted(z.namelist()):
        key = "tv22-" + Path(name).stem
        if key in selected and name.endswith(".wav"):
            yield key, z.read(name)


def encode(pair):
    key, wav = pair
    mp3 = subprocess.run(
        ["lame", "--silent", "-m", "m", "--resample", "22.05", "-b", "56", "-", "-"],
        input=wav,
        stdout=subprocess.PIPE,
        check=True,
    ).stdout
    if len(mp3) < 1000 or not mp3.startswith(b"\xff"):
        raise ValueError(key)
    return key, mp3


def pack(tgz, archive):
    target = HERE / "thorsten.zip"
    tmp = target.with_suffix(".tmp")
    with zipfile.ZipFile(archive) as z, zipfile.ZipFile(tmp, "w") as bundle:
        selected = select(metadata(z, tgz))
        print(len(selected), "clips selected", flush=True)
        items = recordings(z, tgz, selected)
        with ThreadPoolExecutor(4) as pool:
            while group := list(islice(items, 32)):
                for key, mp3 in pool.map(encode, group):
                    bundle.writestr(zipfile.ZipInfo(key + ".mp3"), mp3)
        missing = set(selected) - {Path(n).stem for n in bundle.namelist()}
        if missing:
            raise ValueError(f"{len(missing)} missing recordings")
        bundle.writestr(zipfile.ZipInfo("index.json"), json.dumps(selected, ensure_ascii=False, sort_keys=True))
    tmp.replace(target)


if __name__ == "__main__":
    pack(*sys.argv[1:])
