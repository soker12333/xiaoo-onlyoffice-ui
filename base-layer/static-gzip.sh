#!/bin/sh
set -eu
cd /var/www/onlyoffice/documentserver
find ./sdkjs ./web-apps ./sdkjs-plugins ./dictionaries -type f \( -name '*.js' -o -name '*.json' -o -name '*.htm' -o -name '*.html' -o -name '*.css' -o -name '*.bin' -o -name '*.wasm' -o -name '*.dic' -o -name '*.aff' -o -name '*.svg' \) -exec sh -c 'for item do if ! test -f "$item.gz"; then gzip -kf9 "$item"; fi; done' sh {} +
find ./fonts -type f ! -name '*.*' -exec sh -c 'for item do if ! test -f "$item.gz"; then gzip -kf9 "$item"; fi; done' sh {} +
# A prepared configuration can be a single-file bind mount. Do not rename it
# with sed -i when every directive already has the required value.
if ! awk '/gzip_static/ { seen=1; if ($0 !~ /^[[:space:]]*gzip_static[[:space:]]+on;[[:space:]]*$/) bad=1 } END { exit !(seen && !bad) }' /etc/onlyoffice/documentserver/nginx/includes/ds-docservice.conf; then
  sed -i 's/#*[[:space:]]*\(gzip_static\).*/\1 on;/g' /etc/onlyoffice/documentserver/nginx/includes/ds-docservice.conf
fi
service nginx reload
