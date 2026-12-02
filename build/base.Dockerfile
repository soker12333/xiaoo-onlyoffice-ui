FROM onlyoffice/documentserver@sha256:e3da62a847b9a5d51a11f73cfea1d9c13c3be3809614490d4edddcf01dcf919b
LABEL xo.oo.build=20261201 xo.oo.role=candidate xo.oo.cache-tag=xc03e730f68dec8653f8f8ee408a4d1d xo.oo.base=sha256:e3da62a847b9a5d51a11f73cfea1d9c13c3be3809614490d4edddcf01dcf919b
RUN cd /var/www/onlyoffice/documentserver \
 && rm -rf -- web-apps/apps/documenteditor/main \
 && rm -f -- web-apps/apps/api/documents/api.js web-apps/apps/api/documents/api.js.gz web-apps/apps/api/documents/api.js.br \
 && find sdkjs/word \( -name '*.gz' -o -name '*.br' -o -name '*.cache' -o -name '*.bin' \) -type f -delete
COPY editor-overlay-manifest.json /var/www/onlyoffice/documentserver/editor-overlay-manifest.json
COPY web-apps/apps/documenteditor/main /var/www/onlyoffice/documentserver/web-apps/apps/documenteditor/main
COPY web-apps/apps/api/documents/api.js /var/www/onlyoffice/documentserver/web-apps/apps/api/documents/api.js.tpl
COPY sdkjs/word/sdk-all.js sdkjs/word/sdk-all.js.gz sdkjs/word/sdk-all-min.js sdkjs/word/sdk-all-min.js.gz /var/www/onlyoffice/documentserver/sdkjs/word/
COPY xo-repack/flush-cache-upstream.sh /usr/local/lib/xiaoo-font-release/flush-cache-upstream.sh
COPY xo-repack/flush-cache.sh /usr/bin/documentserver-flush-cache.sh
COPY xo-repack/static-gzip.sh /usr/bin/documentserver-static-gzip.sh
COPY xo-repack/AllFonts.server.js /tmp/xo-allfonts-server.js
RUN set -eu; cd /var/www/onlyoffice/documentserver/server/FileConverter/bin \
 && test ! -e AllFonts.js \
 && cp /tmp/xo-allfonts-server.js AllFonts.js \
 && LD_LIBRARY_PATH=/var/www/onlyoffice/documentserver/server/FileConverter/bin ./x2t -create-js-cache \
 && rm -f AllFonts.js /tmp/xo-allfonts-server.js \
 && test -s /var/www/onlyoffice/documentserver/sdkjs/word/sdk-all.cache \
 && rm -f /var/www/onlyoffice/documentserver/sdkjs/cell/sdk-all.cache /var/www/onlyoffice/documentserver/sdkjs/slide/sdk-all.cache \
 && chown -R ds:ds /var/www/onlyoffice/documentserver/sdkjs/word /var/www/onlyoffice/documentserver/web-apps/apps/documenteditor/main /var/www/onlyoffice/documentserver/web-apps/apps/api/documents/api.js.tpl
