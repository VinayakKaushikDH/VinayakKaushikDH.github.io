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
  if (gap && !player.closest(".wp-answer")) {
    player.onended = function(){ gap.hidden = false; };
  }
  player.play().catch(function(){ player.controls = true; });
})();
</script>
"""
QUESTION = '<div class="wp-question">{{Frage}}</div>'
FRONT = '<section class="wp-note" lang="de">{{Bild}}' + QUESTION + "</section>"
LISTEN = '<section class="wp-note" lang="de"><div class="wp-listen">Hör genau hin.</div>' + PLAYER + "</section>"
BACK = (
    """
<section class="wp-note wp-answer" lang="de">
{{Bild}}
{question}
<div class="wp-solution">{{Antwort}}</div>
<div class="wp-ipa">{{Lautschrift}}</div>
<div class="wp-form">{{Form}}</div>
<div class="wp-usage"><span class="wp-label">Zum Anhören</span>{{Beispiel}}</div>
"""
    + PLAYER
    + "</section>"
)
root = Path(__file__).resolve().parents[1]
CSS = """
.card {font:18px/1.4 sans-serif;text-align:center;color:#14392f;background:#fff6df;margin:0;padding:0}
.card.nightMode, .nightMode .card, .card.night_mode {background:#132f29;color:#fff6df}
""" + (root / "site/wortpost/card.css").read_text()
deck = genanki.Deck(1841508453, "Wortpost")
deck.add_model(
    genanki.Model(
        1841508454,
        "Wortpost · Deutsch",
        fields=[{"name": name} for name in "Wort Frage Antwort Bild Lautschrift Beispiel Ton Form Quellen".split()],
        templates=[
            {"name": "Sprechen", "qfmt": FRONT, "afmt": BACK.replace("{question}", QUESTION)},
            {"name": "Verstehen", "qfmt": LISTEN, "afmt": BACK.replace("{question}", "")},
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
# Advance the model revision when changing templates so existing Anki profiles pick them up.
genanki.Package([deck, *children]).write_to_file(package, timestamp=1798554600)
with zipfile.ZipFile(package) as archive:
    db = archive.read("collection.anki2")
(root / "site/wortpost/template.gz").write_bytes(gzip.compress(db, mtime=0))
