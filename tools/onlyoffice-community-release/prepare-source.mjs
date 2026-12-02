// SPDX-License-Identifier: AGPL-3.0-only
// XiaoO modification, 2026-11-24. Source preparation only; never mutates production.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url));
const lab=path.resolve(here,'../onlyoffice-community-lab');
const root=path.join(lab,'state/upstream/frontend');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const upstreamCommit='1993a6d89731af0fcb5129ebf0ee380076fea5a9';
const archive=path.join(lab,'state/upstream/web-apps.tar.gz');
if(sha(archive)!=='c7742c79040c0b1bc60041ba9929f335f29cdea331d47821a098dceddd0238d9')throw Error('Unrecognized upstream source');
const uiRoot=path.resolve(here,'../../ops/onlyoffice/prototype-ui');
for(const name of ['web-page-scope','web-clipboard-permissions']){
 const patch=JSON.parse(fs.readFileSync(path.join(uiRoot,name+'.json'),'utf8'));
 const matches=key=>patch.files.every(file=>sha(path.join(root,file.path))===file[key]);
 if(patch.upstream!==upstreamCommit)throw Error(name+' uses a different web-apps revision');
 if(!matches('afterSha256')){
  if(!matches('beforeSha256'))throw Error(name+' sources differ from the pinned web-apps revision');
  execFileSync('patch',['--batch','--forward','-p1','-i',path.join(uiRoot,name+'.patch')],{cwd:root,stdio:'inherit'});
 }
 if(!matches('afterSha256'))throw Error(name+' source patch checksum mismatch');
}
const app=path.join(root,'apps/documenteditor/main');
const chineseLocale=path.join(app,'locale/zh.json');
const localeBefore='e5d6fb2f580d80ac47adf0e3019e1e7ec12058b3f6e8ddc25cf2d582589cc685';
const localeAfter='2b26c6b685ae5690479f38bde60b6d0f20caa13be847d631f0431b6957f32d34';
if(sha(chineseLocale)===localeBefore){
  execFileSync('patch',['--batch','--fuzz=0','-p2','-i',path.join(uiRoot,'fast26-locale.patch')],{cwd:root,stdio:'inherit'});
}
if(sha(chineseLocale)!==localeAfter)throw Error('Unexpected simplified Chinese locale');

fs.mkdirSync(path.join(app,'xiaoo'),{recursive:true});
// Native UI calls stay in the editor realm. Cross-frame test commands stay local-only.
let runtime=fs.readFileSync(path.join(lab,'runtime.js'),'utf8');
runtime="/* SPDX-License-Identifier: AGPL-3.0-only; XiaoO modified 2026-11-24 */\n"+runtime;
runtime=runtime.replace("const send=(kind,data)=>parent.postMessage", "const send=(kind,data)=>location.origin==='http://127.0.0.1:18083'&&parent.postMessage");
runtime=runtime.replace("addEventListener('message',async e=>{", "window.XiaooNativeAdapter={command:async(name,value)=>{if(!api?.isDocumentLoadComplete)throw Error('编辑器尚未就绪');if(!commands[name])throw Error('未知操作');return commands[name](value)}};\naddEventListener('message',async e=>{if(location.origin!=='http://127.0.0.1:18083')return;");
fs.writeFileSync(path.join(app,'xiaoo/runtime.js'),runtime);
const editorContract=fs.readFileSync(path.join(uiRoot,'compact-handshake.js'),'utf8');
const release='2026-12-02.4';
if(!release||editorContract.match(/const release='([^']+)'/)?.[1]!==release)throw Error('Host and editor UI release differ');
for(const name of ['compact-ui.css','compact-handshake.js'])fs.copyFileSync(path.join(uiRoot,name),path.join(app,'xiaoo',name));
const notice=JSON.parse(fs.readFileSync(path.join(uiRoot,'legal-notice.json'),'utf8'));
const noticeFields=['title','attribution','modifiedDates','copyright','warranty','licenseLabel','licenseUrl'];
if(!noticeFields.every(field=>typeof notice[field]==='string'&&notice[field].trim())||new URL(notice.licenseUrl).protocol!=='https:')throw Error('Missing or invalid legal notice');
const compactSource=fs.readFileSync(path.join(uiRoot,'compact-ui.js'),'utf8');
const noticePlaceholder='/* build:legal-notice */ null';
if(compactSource.split(noticePlaceholder).length!==2)throw Error('Compact UI notice slot must occur once');
const compiledCompactPath=path.join(app,'xiaoo/compact-ui.js');
fs.writeFileSync(compiledCompactPath,compactSource.replace(noticePlaceholder,()=>JSON.stringify(notice)));
fs.copyFileSync(path.join(lab,'dialogs.json'),path.join(app,'xiaoo/dialogs.json'));
let dialogs=fs.readFileSync(path.join(lab,'dialogs.js'),'utf8').replace("(()=>{let assets;","(()=>{const labCommand=(name,value)=>window.XiaooNativeAdapter.command(name,value);let assets;").replace('window.openNativeProperties','window.XiaooOpenProperties').replace("fetch('/lab/dialogs.json')","fetch(new URL('xiaoo/dialogs.json',location.href))");
fs.writeFileSync(path.join(app,'xiaoo/dialogs.js'),dialogs);
for(const name of ['index.html','index.html.deploy','index_loader.html','index_loader.html.deploy']){
 const p=path.join(app,name);let s=fs.readFileSync(p,'utf8');
 if(!s.includes('data-xiaoo-source-bridge')){
  if(!s.includes('</body>'))throw Error('Unexpected upstream template '+name);
  s=s.replace('</body>','<!-- XiaoO modified 2026-11-24: local validation bridge, original notices retained. -->\n<script data-xiaoo-source-bridge src="xiaoo/runtime.js"></script>\n</body>');fs.writeFileSync(p,s);
 }
 if(!s.includes('data-xiaoo-compact-ui')){s=s.replace('</body>','<script src="xiaoo/dialogs.js"></script>\n<script data-xiaoo-compact-ui src="xiaoo/compact-ui.js"></script>\n</body>');fs.writeFileSync(p,s);}
 if(!s.includes('xiaoo/compact-handshake.js')){s=s.replace('<script data-xiaoo-compact-ui', '<script src="xiaoo/compact-handshake.js"></script>\n<script data-xiaoo-compact-ui');fs.writeFileSync(p,s);}
}
const configPath=path.join(root,'build/documenteditor.json');
const config=JSON.parse(fs.readFileSync(configPath,'utf8'));
config.main.copy['xiaoo-source']=[{expand:true,cwd:'../apps/documenteditor/main/xiaoo',src:['**/*'],dest:'../deploy/web-apps/apps/documenteditor/main/xiaoo/'}];
fs.writeFileSync(configPath,JSON.stringify(config,null,4)+'\n');
