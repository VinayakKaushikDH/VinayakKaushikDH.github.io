"""Check Wortpost identities and optionally measure overlap with DING and Goethe A1."""

import argparse
import gzip
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "site" / "wortpost"
parser = argparse.ArgumentParser()
parser.add_argument("--source", type=Path)
parser.add_argument("--ding", type=Path)
parser.add_argument("--goethe", type=Path)
args = parser.parse_args()
words = (root / "frequency.txt").read_text().splitlines()
rows = [line.split("\t") for line in (root / "glossary.tsv").read_text().splitlines()]
assert len(words) == len(set(words)) == 5432
assert words == [row[0] for row in rows]
for word, pos, gloss, *correction in rows:
    assert pos in set("nvadpcrex") and gloss.strip() and len(correction) <= 1, word
    assert not correction or correction[0].strip(), word
display = [row[3] if len(row) == 4 else row[0] for row in rows]
print(f"{len(words)} ranks, {len(set(display))} distinct display forms.")
if args.source:
    source = args.source.read_text().splitlines()[1:5433]
    assert [(str(n), w) for n, w in enumerate(words, 1)] == [tuple(s.split("\t")[:2]) for s in source]
    print("All ranks match the supplied Shiberu edition.")
if args.ding:
    # DING includes phrases and inflections. Token presence alone cannot establish a lemma or sense.
    with gzip.open(args.ding, "rt") as f:
        tokens = {
            w for line in f if not line.startswith("#") for w in re.findall("[A-Za-zÄäÖöÜüß]+", line.split(" :: ")[0])
        }
    print(
        f"DING German tokens: {sum(w in tokens for w in words)} original, {sum(w in tokens for w in display)} after corrections."
    )
if args.goethe:
    text = args.goethe.read_text().split("Alphabetische   A")[-1]
    nouns = set(re.findall(r"^ {14,34}(?:der|die|das) ([A-ZÄÖÜ][a-zäöüß]+)(?:,|  |$)", text, flags=re.M))
    assert nouns, "Use pdftotext -layout on the Start Deutsch 1 word list."
    print(f"Goethe A1 sample: {len(nouns.intersection(display))}/{len(nouns)} simple noun headwords.")
    print("Missing:", ", ".join(sorted(nouns.difference(display))))
