# Wortpost

Run `python3 -m http.server 8054 --bind 127.0.0.1 --directory site` from the repository root. Open [Wortpost](http://127.0.0.1:8054/wortpost/).

Choose stamps across searches. Use the three dots for a preview, to ignore a word or to change its place in **Heute**. Open **Karten erstellen** and reveal both sides before approving a pair. **Verstehen** plays the recorded sentence with no written clue. **Mein Stapel** exports every approved pair to one `Wortpost.apkg`. Import it in Anki. Repeating the import keeps the same note identities. The builder tracks approvals locally in this browser and cannot see Anki's import history.

Hold **?** for shortcuts or click **Kürzel** to keep them visible. Press **/** to search, **↓** to enter results, **Space** to select and **Enter** to start. In the preview use **Space** to reveal, **→** to switch, **R** to replay and **A** to approve the pair.

The prototype uses 16 fixed entries. It reuses [Echo's credited recordings](../docs/shadowing/library.md#credits-and-reuse) for noncommercial practice and includes text and audio credits under **Quellen**. The stamp illustrations and homepage collage were generated for this project. The [requirements](../docs/specs/2026-12-27-anki-deck-builder-design.md) cover the larger catalog and future authoring workflow.

## Checks

With the preview server running, use the existing Playwright installation in `shadowing/`. If missing, run `npm ci` and `npx playwright install chromium` there first. From the repository root run

```sh
output=$(mktemp -d)
WORTPOST_OUTPUT="$output" node wortpost/check.cjs
uv run --no-project --python 3.12 --with anki==26.11 python wortpost/import_test.py "$output"
```

The browser checks five widths, keyboard selection, persistence, the hidden listening answer and exports. The Python check imports the small and full packages twice in a temporary Anki collection. It checks media counts, card fronts and a saved due date.

## Rebuilding export assets

- Run `uv run --no-project --python 3.12 --with genanki==0.13.1 python wortpost/template.py` after changing the template. Keep the deck and model IDs, field order and template order aligned with `site/wortpost/export.js`.
- Run `sh wortpost/vendor.sh` to rebuild the bundled SQLite and ZIP code and its license file. The browser loads these assets only when exporting.
