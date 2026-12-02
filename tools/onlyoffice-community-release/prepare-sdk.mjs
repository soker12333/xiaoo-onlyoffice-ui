// Apply the reviewed patches to the pinned Community SDK.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const state = path.resolve(here, '../onlyoffice-community-lab/state');
const root = path.join(state, 'upstream/sdkjs-full');
const ui = path.resolve(here, '../../ops/onlyoffice/prototype-ui');
const sha = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const patchNames = ['sdk-paragraph-units', 'sdk-page-scope', 'sdk-native-clipboard'];
const patches = patchNames.map(name => {
  const metadata = JSON.parse(fs.readFileSync(path.join(ui, name + '.json'), 'utf8'));
  const file = path.join(ui, name + '.patch');
  const matches = key => metadata.files.every(item => sha(path.join(root, item.path)) === item[key]);
  const applied = matches('afterSha256');
  if (!applied && !matches('beforeSha256')) throw Error(name + ' does not match the pinned SDK');
  return {name, metadata, file, applied, matches};
});
const upstream = patches[0].metadata.upstream;
if (patches.some(patch => patch.metadata.upstream !== upstream)) throw Error('SDK patches have different upstream revisions');

for (const patch of patches) {
  if (!patch.applied) execFileSync('patch', ['--batch', '--forward', '-p1', '-i', patch.file], {cwd:root, stdio:'inherit'});
  if (!patch.matches('afterSha256')) throw Error(patch.name + ' checksum mismatch');
}
const manifest = {
  upstream,
  patches: Object.fromEntries(patches.map(patch => [patch.name + '.patch', sha(patch.file)])),
  sourceFiles: patches.flatMap(patch => patch.metadata.files),
};
fs.writeFileSync(path.join(state, 'sdk-prepared.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('Verified native paragraph, page and clipboard SDK patches.');
