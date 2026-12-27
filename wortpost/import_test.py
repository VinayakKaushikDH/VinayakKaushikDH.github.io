import os
import sys
import tempfile
from anki.collection import Collection, ImportAnkiPackageRequest, ImportAnkiPackageOptions

with tempfile.TemporaryDirectory() as d:
    c = Collection(d + "/collection.anki2")
    first = None
    for n in [1, 1, 16, 16]:
        c.import_anki_package(
            ImportAnkiPackageRequest(
                package_path=os.path.join(sys.argv[1], f"wp{n}.apkg"), options=ImportAnkiPackageOptions()
            )
        )
        ids = c.find_cards("deck:Wortpost")
        print(n, len(ids), len(c.find_notes("deck:Wortpost")), len(os.listdir(c.media.dir())))
        assert len(ids) == n * 2
        assert len(os.listdir(c.media.dir())) == n * 2
        assert len(c.find_notes("deck:Wortpost")) == n
        for cid in ids:
            card = c.get_card(cid)
            if card.ord == 1:
                assert len(card.question_av_tags()) == 1
                assert "<img" not in card.question()
            else:
                assert not card.question_av_tags() and "<img" in card.question()
        if first is None:
            first = ids[0]
            c.sched.set_due_date([first], "12")
            due = c.get_card(first).due
        assert c.get_card(first).due == due
    c.close()
