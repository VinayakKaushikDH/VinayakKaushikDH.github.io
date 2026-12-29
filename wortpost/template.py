"""Rebuild Wortpost's empty Anki database with genanki 0.13.1."""

import gzip
import io
import zipfile
from pathlib import Path

import genanki

# The HTML player exposes the real playback end even when playback speed changes.
PLAYER = """
{{Ton}}
<script>
(function(){
  var player = document.getElementById("aufnahme");
  var gap = document.getElementById("luecke");
  if (!player) return;
  player.playbackRate = Number(player.dataset.speed);
  player.onplay = function(){ gap.hidden = true; };
  player.onended = function(){ gap.hidden = false; };
  player.play().catch(function(){ player.controls = true; });
})();
</script>
"""
BACK = """
{{Bild}}
<h2>{{Antwort}}</h2>
<div>{{Lautschrift}}</div>
<p>{{Beispiel}}</p>
{{Ton}}
<div>{{Form}}</div>
<details><summary>Quellen</summary>{{Quellen}}</details>
<script>
(function(){var a=document.getElementById("aufnahme");if(a)a.playbackRate=Number(a.dataset.speed)})();
</script>
"""
CSS = """
.card { font: 24px Georgia, serif; text-align:center; color:#142f29; background:#fff6df; padding:16px }
.card img { width:235px; max-width:90%; height:auto; border:6px double #075744 }
h2 { font-weight:normal; margin:16px auto 6px }
audio {max-width:100%;margin:1em auto;}
details { margin-top:24px; font:14px sans-serif }
"""
deck = genanki.Deck(1841508453, "Wortpost")
deck.add_model(
    genanki.Model(
        1841508454,
        "Wortpost · Deutsch",
        fields=[{"name": name} for name in "Wort Frage Antwort Bild Lautschrift Beispiel Ton Form Quellen".split()],
        templates=[
            {"name": "Sprechen", "qfmt": "{{Bild}}<p>{{Frage}}</p>", "afmt": BACK},
            {"name": "Verstehen", "qfmt": PLAYER, "afmt": BACK},
        ],
        css=CSS,
    )
)
deck.add_model(
    genanki.Model(
        1841508458,
        "Wortpost · Fortschritt",
        fields=[{"name": name} for name in ("Stand", "Verlauf", "Archiv", "Dateien")],
        templates=[{"name": "Fortschritt", "qfmt": "{{Stand}}", "afmt": "{{Stand}}<hr>{{Verlauf}}"}],
        css=CSS,
    )
)
children = [
    genanki.Deck(1841508455 + i, "Wortpost::" + name) for i, name in enumerate(["Text", "Audio", "Fortschritt"])
]
package = io.BytesIO()
genanki.Package([deck, *children]).write_to_file(package, timestamp=1798500000)
with zipfile.ZipFile(package) as archive:
    db = archive.read("collection.anki2")
root = Path(__file__).resolve().parents[1]
(root / "site/wortpost/template.gz").write_bytes(gzip.compress(db, mtime=0))
