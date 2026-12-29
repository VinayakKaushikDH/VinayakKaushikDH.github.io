#!/bin/sh
# Run from the repository root. Recreate only the static browser export dependencies.
set -eu
dest="$PWD/site/wortpost"
tmp=$(mktemp -d)
cd "$tmp"
npm install --ignore-scripts --no-audit --no-fund sql.js@1.13.0 fflate@0.8.2 esbuild@0.25.12 terser@5.44.1
echo 'export {default as sqlite} from "sql.js";export {zipSync,gunzipSync,unzipSync} from "fflate"' > index.js
node_modules/.bin/esbuild index.js --bundle --platform=browser --format=esm --minify --external:fs --external:path --external:crypto --outfile=bundle.mjs
node_modules/.bin/terser bundle.mjs --module --compress hoist_vars=true --mangle --output "$dest/export-libs.mjs"
printf '\n' >> "$dest/export-libs.mjs"
gzip -cn node_modules/sql.js/dist/sql-wasm.wasm > "$dest/sqlite.gz"
cat node_modules/sql.js/LICENSE node_modules/sql.js/AUTHORS node_modules/fflate/LICENSE | sed -e '${/^[[:space:]]*$/d;}' > "$dest/LICENSE.txt"
