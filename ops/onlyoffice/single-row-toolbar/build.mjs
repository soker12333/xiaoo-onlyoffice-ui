#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

// Builds the Word editor stylesheet for the Document Server image:
//   app.css = pinned original 9.4.0-129 app.css + "\n" + single-row.css
// The output is deterministic (no timestamps; gzip header mtime is 0), so the
// image rebuild can pin the digests printed in TOOLBAR_PROFILE.json.
const args = process.argv.slice(2);
if (args.length !== 4 || args[0] !== '--source' || args[2] !== '--output') {
  throw new Error('Usage: node build.mjs --source <pinned-word-app.css> --output <new-ui-candidate>');
}
const source = fs.realpathSync(args[1]);
const output = path.resolve(args[3]);
if (fs.existsSync(output)) throw new Error('Output exists; refuse overwriting any candidate or active release');
const original = fs.readFileSync(source);
const pinnedSourceSha256 = 'e27acda9ce016069b4a2573d87c19022078be9ec9dad1c10eb82477dc825ffff';
if (createHash('sha256').update(original).digest('hex') !== pinnedSourceSha256) {
  throw new Error('Word stylesheet differs from the verified 9.4.0-129 source; review the new version before staging');
}
for (const marker of ['--toolbar-height-controls', '.box-controls', ':root .theme-white{', '.toolbar .tabs li.active>a']) {
  if (!original.includes(Buffer.from(marker))) throw new Error(`Expected ONLYOFFICE Word toolbar stylesheet (${marker}); source changed`);
}
const addon = fs.readFileSync(new URL('./single-row.css', import.meta.url));
// The addon is pinned too: any stylesheet change must be reviewed and re-pinned
// here (and the image file list updated) rather than slipping into a rebuild.
const pinnedAddonSha256 = '8a8c1aa6691d66f613d32f05e258cfc200f1b231a929f3e5782e2a27b5dc30ea';
if (createHash('sha256').update(addon).digest('hex') !== pinnedAddonSha256) {
  throw new Error('single-row.css differs from the pinned reviewed addon; review it and update pinnedAddonSha256');
}
const bytes = Buffer.concat([original, Buffer.from('\n'), addon]);
const gz = gzipSync(bytes, { level: 9 });
const sha = data => createHash('sha256').update(data).digest('hex');
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, 'app.css'), bytes, { flag: 'wx' });
fs.writeFileSync(path.join(output, 'app.css.gz'), gz, { flag: 'wx' });
const manifest = {
  schema: 2, profile: 'word-single-row-v2', status: 'candidate-not-deployed',
  testedDocserverVersion: '9.4.0-129',
  imagePath: 'web-apps/apps/documenteditor/main/resources/css/app.css',
  sourceSha256: sha(original), addonSha256: sha(addon),
  stylesheetSha256: sha(bytes), stylesheetBytes: bytes.length,
  gzipSha256: sha(gz),
  // Owner decision 2026-12-01: edit and read-only sessions both show one row.
  compactHeader: true, compactToolbar: { edit: false, view: false },
  palette: 'theme-white only (prototype tokens); other themes unchanged',
  nativeControlsAndBrandingPreserved: true,
};
fs.writeFileSync(path.join(output, 'TOOLBAR_PROFILE.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(manifest, null, 2));
