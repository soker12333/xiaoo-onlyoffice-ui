FROM sha256:33ceb983b934e33b453d5bac32d104a60f605ba65c642fb971cb1144056d224d
LABEL xo.oo.build=20261202-final xo.oo.role=candidate xo.oo.cache-tag=xc413e2b8a54bba718e47ecd43b99ef2 xo.oo.parent=sha256:33ceb983b934e33b453d5bac32d104a60f605ba65c642fb971cb1144056d224d
COPY editor-overlay-manifest.json /var/www/onlyoffice/documentserver/editor-overlay-manifest.json
COPY --chown=ds:ds web-apps/apps/documenteditor/main/xiaoo/compact-ui.js web-apps/apps/documenteditor/main/xiaoo/compact-ui.css web-apps/apps/documenteditor/main/xiaoo/compact-handshake.js /var/www/onlyoffice/documentserver/web-apps/apps/documenteditor/main/xiaoo/
COPY xo-repack/flush-cache.sh /usr/bin/documentserver-flush-cache.sh
