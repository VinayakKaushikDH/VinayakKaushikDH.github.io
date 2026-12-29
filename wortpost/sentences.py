"""Build the optional local sentence index from the credited German Tatoeba snapshot."""

import gzip
import re
import sys
from pathlib import Path

src = Path(sys.argv[1])
clips = {}
for row in (src / "deu_sentences_with_audio.tsv").read_text().splitlines():
    number, audio, speaker, license, *_ = row.split("\t")
    if speaker and license in {"CC BY 4.0", "CC BY-NC 4.0"}:
        clips[number] = (audio, speaker, license)
echo = {line.split("\t")[0] for line in Path("site/echo/a1.tsv").read_text().splitlines()[1:]}
sentences = []
with (src / "deu_sentences_detailed.tsv").open() as lines:
    for row in lines:
        number, _, text, author, *_ = row.rstrip().split("\t")
        if number in echo or number not in clips or author in ("", r"\N"):
            continue
        if not 2 <= len(text.split()) <= 11 or re.search(r"[<>]|\b(Tom|Mary)\b", text):
            continue
        sentences.append("\t".join((number, text, author, *clips[number])))
Path("wortpost/sentences.gz").write_bytes(gzip.compress("\n".join(sentences).encode(), mtime=0))
