#!/bin/sh
cd "$(dirname "$0")"
{ cat src/head.html src/body.html; echo '<script>'; cat src/a-core.js src/b-sample.js src/c-load.js src/d-home.js src/e-lib.js src/f-map.js src/g-story.js src/h-rest.js; echo '</script>'; echo '</body></html>'; } > index.html
cp ../safarnama-express/three.min.js three.min.js 2>/dev/null
