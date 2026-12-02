FROM sha256:e7693c6086421b4ee9c4c8bfd595f557f6702a355eb7726d0a039b6d68a9c56b
LABEL xo.oo.build=20261202-menurow xo.oo.role=candidate xo.oo.cache-tag=xc406277dd3bedf321365983fc501347 xo.oo.parent=sha256:e7693c6086421b4ee9c4c8bfd595f557f6702a355eb7726d0a039b6d68a9c56b
COPY editor-overlay-manifest.json /var/www/onlyoffice/documentserver/editor-overlay-manifest.json
COPY --chown=ds:ds web-apps/apps/documenteditor/main/xiaoo/compact-ui.js web-apps/apps/documenteditor/main/xiaoo/compact-ui.css web-apps/apps/documenteditor/main/xiaoo/compact-handshake.js /var/www/onlyoffice/documentserver/web-apps/apps/documenteditor/main/xiaoo/
COPY xo-repack/flush-cache.sh /usr/bin/documentserver-flush-cache.sh
