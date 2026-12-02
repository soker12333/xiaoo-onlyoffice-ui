FROM sha256:0669d0181df2313ec5512a6f08f19b527bf7ad2bedd914d354d7b305f68bc68d
LABEL xo.oo.build=20261202-final2 xo.oo.role=candidate xo.oo.cache-tag=xcb154e2a766dbefac745037f27bef80 xo.oo.parent=sha256:0669d0181df2313ec5512a6f08f19b527bf7ad2bedd914d354d7b305f68bc68d
COPY editor-overlay-manifest.json /var/www/onlyoffice/documentserver/editor-overlay-manifest.json
COPY --chown=ds:ds web-apps/apps/documenteditor/main/xiaoo/compact-ui.js web-apps/apps/documenteditor/main/xiaoo/compact-ui.css web-apps/apps/documenteditor/main/xiaoo/compact-handshake.js /var/www/onlyoffice/documentserver/web-apps/apps/documenteditor/main/xiaoo/
COPY xo-repack/flush-cache.sh /usr/bin/documentserver-flush-cache.sh
