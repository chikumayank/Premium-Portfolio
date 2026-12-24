#!/bin/sh
cd "$(dirname "$0")"
{ sed '/^<\/style>$/,$d' src/head.html; cat src/theme.css; echo '</style></head>'; cat src/body.html; echo '<script>'; cat src/a-core.js src/b-sample.js src/c-video.js src/c-load.js src/d-home.js src/e-lib.js src/f-map.js src/g-story.js src/i-crew.js src/h-rest.js; echo '</script>'; echo '</body></html>'; } > index.html
cp ../safarnama-express/three.min.js three.min.js 2>/dev/null
