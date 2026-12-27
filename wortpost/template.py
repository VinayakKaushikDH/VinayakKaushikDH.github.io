"""Rebuild the empty Anki database used for browser exports with genanki 0.13.1."""

import gzip
import io
import zipfile
from pathlib import Path

import genanki

BACK = """
{{Bild}}
<h2>{{Antwort}}</h2>
<div>{{Lautschrift}}</div>
<p>{{Beispiel}} {{Ton}}</p>
<div>{{Form}}</div>
<details><summary>Quellen</summary>{{Quellen}}</details>
"""
deck = genanki.Deck(1841508453, "Wortpost")
deck.add_model(
    genanki.Model(
        1841508454,
        "Wortpost · Deutsch",
        fields=[{"name": name} for name in "Wort Frage Antwort Bild Lautschrift Beispiel Ton Form Quellen".split()],
        templates=[
            {"name": "Sprechen", "qfmt": "{{Bild}}<p>{{Frage}}</p>", "afmt": BACK},
            {"name": "Verstehen", "qfmt": "{{Ton}}", "afmt": BACK},
        ],
        css="""
.card { font: 24px Georgia, serif; text-align:center; color:#142f29; background:#fff6df; padding:16px }
.card img { width:235px; max-width:90%; height:auto; border:6px double #075744 }
h2 { font-weight:normal; margin:16px auto 6px }
details { margin-top:24px; font:14px sans-serif }
""",
    )
)
package = io.BytesIO()
genanki.Package(deck).write_to_file(package, timestamp=1798400000)
with zipfile.ZipFile(package) as archive:
    db = archive.read("collection.anki2")
root = Path(__file__).resolve().parents[1]
(root / "site/wortpost/template.gz").write_bytes(gzip.compress(db, mtime=0))
