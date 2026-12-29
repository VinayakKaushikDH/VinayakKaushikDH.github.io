"""Check actual Anki imports, scheduling, rendered questions and a modern re-export."""

import sys
import tempfile
from pathlib import Path
from anki.collection import Collection, ImportAnkiPackageRequest, ImportAnkiPackageOptions, ExportAnkiPackageOptions

folder = Path(sys.argv[1]).resolve()

with tempfile.TemporaryDirectory() as d:
    c = Collection(d + "/collection.anki2")
    first = None
    for name, n in [("small", 1), ("small", 1), ("full", 2), ("full", 2)]:
        c.import_anki_package(
            ImportAnkiPackageRequest(package_path=str(folder / (name + ".apkg")), options=ImportAnkiPackageOptions())
        )
        assert len(c.find_cards("deck:Wortpost")) == n * 2 + 1
        assert len(c.find_notes("deck:Wortpost")) == n + 1
        for deck in ["Text", "Audio"]:
            ids = c.find_cards("deck:Wortpost::" + deck)
            assert len(ids) == n
            for cid in ids:
                card = c.get_card(cid)
                question = card.question()
                assert "<img" in card.answer() and "<audio" in card.answer()
                assert "tatoeba.org" in card.note()["Quellen"]
                for side in (question, card.answer()):
                    assert all(text not in side for text in ("Quellen", "tatoeba.org", "creativecommons.org"))
                assert "player.play()" in card.answer()
                if deck == "Audio":
                    assert "onplay" not in question and "Hör genau hin" not in question
                    assert card.ord == 1 and "<img" not in question
                    assert 'data-speed="0.8"' in question
                    assert "onended" in question and "_____" in question and 'hidden id="luecke"' in question
                else:
                    assert card.note()["Frage"] in card.answer()
                    assert card.ord == 0 and "<img" in question and "<audio" not in question
        assert not c.decks.by_name("Wortpost::Fortschritt")
        (status,) = c.find_cards("tag:Fortschritt")
        assert c.get_card(status).did == c.decks.by_name("Wortpost")["id"]
        note = c.get_card(status).note()
        assert note.guid == "WPStatus02" and note["Archiv"].startswith("WP2.")
        assert f"{n} geprägt" in note["Stand"], note["Stand"]
        assert "ignoriert" in note["Verlauf"]
        check = c.media.check()
        assert not check.missing and not check.unused
        if first is None:
            first = ids[0]
            c.sched.set_due_date([first], "12")
            due = c.get_card(first).due
        assert c.get_card(first).due == due
    c.export_anki_package(
        out_path=str(folder / "reexport.apkg"), options=ExportAnkiPackageOptions(with_media=True), limit=None
    )
    c.close()
    print("Anki repeat imports, subdecks, progress, media, scheduling and re-export passed")

if (folder / "voices.apkg").exists():
    with tempfile.TemporaryDirectory() as d:
        c = Collection(d + "/collection.anki2")
        c.import_anki_package(
            ImportAnkiPackageRequest(package_path=str(folder / "voices.apkg"), options=ImportAnkiPackageOptions())
        )
        (cid,) = c.find_cards("deck:Wortpost::Audio")
        card = c.get_card(cid)
        assert "commons.wikimedia.org" in card.note()["Quellen"]
        assert "Aussprache" in card.answer() and "Die Note steht im Heft." in card.answer()
        assert "Die _____ steht" in card.question() and ".ogg" in card.question()
        assert "commons.wikimedia.org" not in card.answer()
        check = c.media.check()
        assert not check.missing and not check.unused
        c.close()
        print("Wiktionary pronunciation, written gap and draft recording passed")
