// Downloads pinned public source only. Never reads production configuration.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { Readable, Transform } from 'node:stream';
import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const manifest=JSON.parse(fs.readFileSync(path.join(here,'source-materials.json'),'utf8'));
const destination=path.resolve(here,'../onlyoffice-community-lab/state/upstream');
fs.mkdirSync(destination,{recursive:true,mode:0o700});
async function digest(file){const hash=createHash('sha256');for await(const chunk of fs.createReadStream(file))hash.update(chunk);return hash.digest('hex');}
for(const archive of manifest.archives){
 if(path.basename(archive.file)!==archive.file||!/^https:\/\/codeload\.github\.com\/ONLYOFFICE\//.test(archive.url))throw Error('Invalid source descriptor');
 const file=path.join(destination,archive.file);
 if(fs.existsSync(file)){if(await digest(file)!==archive.sha256)throw Error('Existing source checksum mismatch: '+archive.file);console.log('Verified '+archive.file);continue;}
 const temp=file+'.download-'+process.pid;
 try{
  const response=await fetch(archive.url,{signal:AbortSignal.timeout(300000)});
  if(!response.ok||!response.body)throw Error('Source download HTTP '+response.status);
  const hash=createHash('sha256');let bytes=0;
  const measure=new Transform({transform(chunk,encoding,done){bytes+=chunk.length;if(bytes>1024**3)return done(Error('Source archive exceeds 1 GiB'));hash.update(chunk);done(null,chunk);}});
  await pipeline(Readable.fromWeb(response.body),measure,fs.createWriteStream(temp,{flags:'wx',mode:0o600}));
  if(hash.digest('hex')!==archive.sha256)throw Error('Downloaded source checksum mismatch: '+archive.file);
  fs.renameSync(temp,file);console.log('Downloaded and verified '+archive.file);
 }catch(error){fs.rmSync(temp,{force:true});throw error;}
}
console.log('Source archives verified; this does not establish complete release compliance.');
