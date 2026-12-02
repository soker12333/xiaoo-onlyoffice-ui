"""Build the offline fast26 context from an updated corresponding-source checkout.

Usage: python3 build/prepare-fast26.py UPSTREAM_ZH_JSON OUTPUT_DIRECTORY SOURCE_ARCHIVE
SOURCE_ARCHIVE is the corresponding source snapshot of this checkout, including this recipe.
"""
import gzip
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
locale, out, archive = map(Path, sys.argv[1:])
prefix = Path("web-apps/apps/documenteditor/main")
ui = root / "ops/onlyoffice/prototype-ui"
parent = "sha256:ed3d8ccd24b76b1a2471b0a961310e4f95437ba6c7ed221363b5eb326f14849c"
digest = lambda b: hashlib.sha256(b).hexdigest()
manifest = json.loads((root / "build/editor-overlay-manifest.json").read_text())
entries = {item["path"]: item for item in manifest["files"]}
out.mkdir(exist_ok=False)
tree = out / "overlay"
dest = tree / prefix / "xiaoo"
dest.mkdir(parents=True)
locale_out = tree / prefix / "locale/zh.json"
locale_out.parent.mkdir()
if digest(locale.read_bytes()) != entries[str(locale_out.relative_to(tree))]["sha256"]:
    sys.exit("Unexpected parent locale digest")
compiled = json.loads(locale.read_bytes())
translations = {
    "Common.Views.Header.textZoom": ("縮放", "缩放"),
    "DE.Controllers.Statusbar.zoomText": ("縮放{0}%", "缩放{0}%"),
    "DE.Views.FormSettings.textScale": ("何時縮放", "何时缩放"),
    "DE.Views.Statusbar.tipZoomFactor": ("縮放", "缩放"),
    "DE.Views.ViewTab.textZoom": ("縮放", "缩放"),
}
for key, (previous, translated) in translations.items():
    if compiled[key] != previous:
        sys.exit("Unexpected Simplified Chinese text for " + key)
    compiled[key] = translated
locale_out.write_text(json.dumps(compiled, ensure_ascii=False, separators=(",", ":")))
code = (ui / "compact-ui.js").read_text()
slot = "/* build:legal-notice */ null"
assert code.count(slot) == 1
notice = json.dumps(json.loads((ui / "legal-notice.json").read_text()), ensure_ascii=False, separators=(",",":"))
(dest / "compact-ui.js").write_text(code.replace(slot, notice))
subprocess.run([sys.executable, str(root / "build/strip-css.py"), str(ui / "compact-ui.css"), str(dest / "compact-ui.css")], check=True)
shutil.copyfile(root / prefix / "xiaoo/dialogs.js", dest / "dialogs.js")
changes = {}
for item in sorted(tree.rglob("*")):
    if not item.is_file():
        continue
    name = item.relative_to(tree).as_posix()
    content = item.read_bytes()
    compressed = gzip.compress(content, compresslevel=9, mtime=0)
    Path(str(item)+".gz").write_bytes(compressed)
    for key, value in [(name,content),(name+".gz",compressed)]:
        record = {"path":key,"sha256":digest(value),"bytes":len(value)}
        if key in entries:
            entries[key].update(record)
        else:
            manifest["files"].append(record)
        changes[key] = record["sha256"]
identity = digest(json.dumps(changes,sort_keys=True).encode())
tag = "x" + identity[:30]
manifest["parentFrontendBuildId"] = manifest["frontendBuildId"]
manifest["frontendBuildId"] = digest((manifest["parentFrontendBuildId"] + identity).encode())
manifest["correspondingSourceSha256"] = hashlib.file_digest(archive.open("rb"),"sha256").hexdigest()
(tree / "editor-overlay-manifest.json").write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+"\n")
flush = (root / "build/flush-cache.sh").read_text()
assert flush.count("xcb154e2a766dbefac745037f27bef80") == 1
(out / "flush-cache.sh").write_text(flush.replace("xcb154e2a766dbefac745037f27bef80",tag))
(out / "flush-cache.sh").chmod(0o755)
(out / "Dockerfile").write_text(f"""FROM {parent}
LABEL xo.oo.role=candidate xo.oo.build=fast26-local xo.oo.cache-tag={tag} xo.oo.parent={parent}
COPY --chown=ds:ds overlay/ /var/www/onlyoffice/documentserver/
COPY flush-cache.sh /usr/bin/documentserver-flush-cache.sh
""")
(out / "fast26-inputs.json").write_text(json.dumps({"baseline":parent,"cacheTag":tag,"handshake":"2026-12-02.4","resources":changes},indent=2)+"\n")
