FROM sha256:fd4e214189eaac1437b37937d345ac3204976157c416a93a3cc7a88056969170
LABEL xo.oo.build=20261202-menurow2 xo.oo.role=candidate xo.oo.cache-tag=xc1805cf0c3c04dd8e7c707010f59309 xo.oo.parent=sha256:fd4e214189eaac1437b37937d345ac3204976157c416a93a3cc7a88056969170
COPY editor-overlay-manifest.json /var/www/onlyoffice/documentserver/editor-overlay-manifest.json
COPY --chown=ds:ds web-apps/apps/documenteditor/main/xiaoo/compact-ui.js web-apps/apps/documenteditor/main/xiaoo/compact-ui.css web-apps/apps/documenteditor/main/xiaoo/compact-handshake.js /var/www/onlyoffice/documentserver/web-apps/apps/documenteditor/main/xiaoo/
COPY xo-repack/flush-cache.sh /usr/bin/documentserver-flush-cache.sh
