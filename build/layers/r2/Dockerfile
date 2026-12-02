FROM sha256:a7323d5a4811e94a58eb1d37ca28038fa26cefc9658cb3b9035cabb51776eb8a
LABEL xo.oo.build=20261202-singlerow xo.oo.role=candidate xo.oo.cache-tag=xc755524a53f6544f83a9128c402d77e xo.oo.parent=sha256:a7323d5a4811e94a58eb1d37ca28038fa26cefc9658cb3b9035cabb51776eb8a
COPY editor-overlay-manifest.json /var/www/onlyoffice/documentserver/editor-overlay-manifest.json
COPY --chown=ds:ds web-apps/apps/documenteditor/main/resources/css/app.css web-apps/apps/documenteditor/main/resources/css/app.css.gz /var/www/onlyoffice/documentserver/web-apps/apps/documenteditor/main/resources/css/
COPY xo-repack/flush-cache.sh /usr/bin/documentserver-flush-cache.sh
