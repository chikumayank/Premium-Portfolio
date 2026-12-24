#!/bin/sh
# index.html = the claude.ai version. web/ = the version for your own website, with accounts.
cd "$(dirname "$0")"
js="src/a-core.js src/b-sample.js src/c-video.js src/c-load.js src/d-home.js src/e-lib.js src/f-map.js src/g-story.js src/i-crew.js src/h-rest.js src/j-group.js src/k-place.js"
page() { sed '/^<\/style>/,$d' src/head.html; cat /dev/null $1; echo '</style></head>'; cat src/body.html; [ -n "$2" ] && echo '<script src="config.js"></script><script src="supabase.js"></script>'; echo '<script>'; cat $js $2 src/z-boot.js; echo '</script>'; echo '</body></html>'; }
cp ../safarnama-express/three.min.js three.min.js 2>/dev/null
page > index.html
mkdir -p web && page cloud/cloud.css "cloud/cloud.js cloud/files.js cloud/share.js cloud/group.js" > web/index.html
cp -r three.min.js heic sample geo cloud/supabase.js web/ && cp cloud/config.js web/config.js && cp cloud/headers web/_headers
