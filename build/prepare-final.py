"""Generate the final Docker build context from reviewed sources."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1])
out.mkdir(exist_ok=False)
prefix = Path('web-apps/apps/documenteditor/main/xiaoo')
dest = out / prefix
dest.mkdir(parents=True)
src = root / 'ops/onlyoffice/prototype-ui'
shutil.copy(src / 'compact-handshake.js', dest)
script = (src / 'compact-ui.js').read_text()
slot = '/* build:legal-notice */ null'
if script.count(slot) != 1:
    sys.exit('Expected one legal notice slot')
notice = json.loads((src / 'legal-notice.json').read_text())
(dest / 'compact-ui.js').write_text(script.replace(slot, json.dumps(notice, ensure_ascii=False, separators=(',', ':'))))
subprocess.run([sys.executable, root / 'build/strip-css.py', src / 'compact-ui.css', dest / 'compact-ui.css'], check=True)
(out / 'xo-repack').mkdir()
shutil.copy2(root / 'build/flush-cache.sh', out / 'xo-repack')
shutil.copy(root / 'build/editor-overlay-manifest.json', out)
shutil.copy(root / 'Dockerfile', out)
pins = dict(line.split('  ', 1)[::-1] for line in (root / 'build/context.sha256').read_text().splitlines())
for path in out.rglob('*'):
    if path.is_file():
        name = './' + path.relative_to(out).as_posix()
        if hashlib.sha256(path.read_bytes()).hexdigest() != pins[name]:
            sys.exit('Digest mismatch: ' + name)
print('Verified final Dockerfile and all five COPY inputs.')
