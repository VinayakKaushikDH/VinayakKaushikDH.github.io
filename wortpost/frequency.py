"""Pack the fixed 2026 Shiberu list, preserving spelling, case and source rank."""

import sys
from pathlib import Path

words = []
for rank, row in enumerate(Path(sys.argv[1]).read_text().splitlines()[1:], 1):
    number, word, _ = row.split("\t")
    assert int(number) == rank
    words.append(word)
assert len(set(words)) == len(words) == 80000
Path("site/wortpost/frequency.txt").write_text("\n".join(words[:5432]) + "\n")
