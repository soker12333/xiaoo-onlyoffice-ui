// Reuse approved prototype markup and the native editor property/history pipeline.
(()=>{const labCommand=(name,value)=>window.XiaooNativeAdapter.command(name,value);let assets;const host=document.createElement('div');document.body.append(host);const shadow=host.attachShadow({mode:'open'});
const displayNumber = value => String(Number(value.toFixed(2)));
const namedSizes={'初号':42,'小初':36,'一号':26,'小一':24,'二号':22,'小二':18,'三号':16,'小三':15,'四号':14,'小四':12,'五号':10.5,'小五':9};
const mm={'磅':25.4/72,'厘米':10,'毫米':1,'英寸':25.4,'行':12*25.4/72};
const toMM=(value,unit)=>unit==='磅'?Number(value)*25.4/72:Number(value)*mm[unit];
window.XiaooOpenProperties=async kind=>{
 assets||=await(await fetch(new URL('xiaoo/dialogs.json',location.href))).json();
 const original=await labCommand('properties'),font=kind==='font-settings';
 shadow.innerHTML='<style>'+assets.styles+':host{'+assets.variables+'}#dialog .native-note{font-size:12px;color:var(--muted)}#dialog [data-native-unsupported]{opacity:.45}</style>'+assets.dialogs[kind];
 const d=shadow.querySelector('dialog');d.removeAttribute('open');const q=id=>shadow.getElementById(id),dirty=new Set();
 const map=font?{'font-family-setting':'font','font-points':'size','f-weight':'weight','wps-Font-underline':'underline','wps-Font-strike':'strike','wps-Font-doubleStrike':'doubleStrike','wps-Font-script':'script','wps-Font-smallCaps':'smallCaps','wps-Font-allCaps':'caps'}:{'p-align':'align','p-left':'left','p-right':'right','p-before':'before','p-after':'after','p-indent':'first','p-kind':'kind','p-mode':'mode','p-value':'line','p-widow':'widow','p-keep':'keep','p-together':'together','p-page':'page'};
 const measures=font?[]:['p-left','p-right','p-indent','p-before','p-after'];
 const knownUnits=new Set(measures.map(id=>id+'-unit'));
 const beforeLeft=original.left==null?null:original.left+Math.min(0,original.first||0);
 const fieldValue=id=>{
  const key=map[id];if(key==='weight')return original.bold==null||original.italic==null?null:original.bold?(original.italic?'加粗倾斜':'加粗'):(original.italic?'倾斜':'常规');
  if(key==='underline')return original.underline==null?null:original.underline?'单线':'无';
  if(key==='script')return {normal:'正常',superscript:'上标',subscript:'下标'}[original.script];
  if(key==='align')return ['右对齐','左对齐','居中','两端对齐'][original.align];
  if(key==='kind')return original.first==null?null:original.first===0?'无':original.first<0?'悬挂缩进':'首行缩进';
  if(key==='first')return original.first==null?null:Math.abs(original.first);
  if(key==='left')return beforeLeft;
  if(key==='mode')return original.rule===0?'最小值':original.rule===2?'固定值':original.rule===1?({1:'单倍行距',1.5:'1.5 倍行距',2:'双倍行距'}[original.line]||'多倍行距'):null;
  if(key==='line')return original.line==null?null:original.rule===1?original.line:original.line/mm['磅'];
  return original[key];
 };
 for(const n of shadow.querySelectorAll('input,select,textarea')){
  if(knownUnits.has(n.id))continue;
  if(!map[n.id]){n.disabled=true;n.title='此设置尚未接通';n.dataset.nativeUnsupported='true';continue;}
  n.disabled=false;let value=fieldValue(n.id);
  if(measures.includes(n.id)){const unit=q(n.id+'-unit');const lines=original[map[n.id]+'Lines'];unit.value=['p-before','p-after'].includes(n.id)?(lines!=null?'行':'磅'):'厘米';if(unit.value==='行')value=lines;else if(value!=null)value/=mm[unit.value];}
  if(n.type==='checkbox'){n.checked=value===true;n.indeterminate=value==null;}
  else{if(n.tagName==='SELECT'&&value!=null&&![...n.options].some(o=>o.value===String(value)))n.add(new Option(String(value),String(value)));n.value=value==null?'':typeof value==='number'?displayNumber(value):String(value);if(value==null)n.placeholder='混合';}
  n.addEventListener('input',()=>dirty.add(n.id));n.addEventListener('change',()=>dirty.add(n.id));
 }
 if(font){
  const named=q('named-size'),points=q('font-points');named.disabled=false;delete named.dataset.nativeUnsupported;named.title='中文字号';
  const syncNamed=()=>{named.value=Object.keys(namedSizes).find(k=>namedSizes[k]===Number(points.value))||'';};syncNamed();
  named.onchange=()=>{if(Object.hasOwn(namedSizes,named.value)){points.value=String(namedSizes[named.value]);dirty.add('font-points');}};points.addEventListener('input',syncNamed);
  for(const option of q('wps-Font-underline').options)option.disabled=!['无','单线'].includes(option.value);
  for(const [a,b] of [['wps-Font-strike','wps-Font-doubleStrike'],['wps-Font-smallCaps','wps-Font-allCaps']])for(const [id,other] of [[a,b],[b,a]])q(id).addEventListener('change',()=>{if(q(id).checked){q(other).checked=false;q(other).indeterminate=false;dirty.add(other);}});
 }
 const setMeasureBounds=id=>{const n=q(id),factor=mm[q(id+'-unit').value];n.min=['p-left','p-right'].includes(id)?-200/factor:0;n.max=q(id+'-unit').value==='行'?100:200/factor;n.step='any';};
 for(const id of measures){const unit=q(id+'-unit');unit.disabled=false;for(const option of unit.options){option.disabled=!mm[option.value]||(option.value==='行'&&!original.lineUnits);if(option.disabled)option.title='待原生单位语义验证后开放';}let previous=unit.value;setMeasureBounds(id);unit.onchange=()=>{const n=q(id);if(n.value!=='')n.value=displayNumber(Number(n.value)*mm[previous]/mm[unit.value]);if(previous==='行'||unit.value==='行')dirty.add(id);previous=unit.value;setMeasureBounds(id);};}
 const syncIndent=()=>{if(font)return;const disabled=!q('p-kind').value||q('p-kind').value==='无';q('p-indent').disabled=disabled;q('p-indent-unit').disabled=disabled;};
 const syncLine=(changed=false)=>{if(font)return;const mode=q('p-mode').value,n=q('p-value'),fixed={'单倍行距':1,'1.5 倍行距':1.5,'双倍行距':2}[mode];n.disabled=!!fixed||!mode;n.min=['固定值','最小值'].includes(mode)?.1:.5;n.max=['固定值','最小值'].includes(mode)?200/mm['磅']:100;n.step='any';n.setAttribute('aria-label',['固定值','最小值'].includes(mode)?'行距设置值（磅）':'行距设置值（倍）');if(fixed)n.value=fixed;else if(changed)n.value=['固定值','最小值'].includes(mode)?'12':'1';const label=n.closest('label');if(label?.firstChild?.nodeType===3)label.firstChild.textContent=['固定值','最小值'].includes(mode)?'设置值（磅）':'设置值（倍）';};
 if(!font){syncIndent();syncLine();q('p-kind').addEventListener('change',()=>{syncIndent();if(q('p-kind').value!=='无'&&Number(q('p-indent').value)===0)q('p-indent').value=displayNumber(12.7/mm[q('p-indent-unit').value]);});q('p-mode').addEventListener('change',()=>{syncLine(true);dirty.add('p-value');});}
 shadow.querySelectorAll('.property-tabs button').forEach(b=>b.onclick=()=>{shadow.querySelectorAll('.property-tabs button').forEach(t=>{const active=t===b;t.setAttribute('aria-selected',active);t.tabIndex=active?0:-1;const pane=q(t.getAttribute('aria-controls'));if(pane)pane.hidden=!active});q('dialog-body').scrollTop=0});
 shadow.querySelectorAll('[data-action="dialog-close"]').forEach(b=>b.onclick=()=>d.close());shadow.querySelectorAll('button:not([role=tab]):not([data-action="dialog-close"]):not([type=submit])').forEach(b=>{b.disabled=true;b.title='此设置尚未接通'});
 const preview=q('f-preview');if(preview)preview.closest('.property-preview').hidden=true;
 const note=document.createElement('p');note.className='native-note';note.setAttribute('role','status');note.hidden=true;q('dialog-body').prepend(note);
 q('dialog-form').onsubmit=async e=>{e.preventDefault();const payload={kind:font?'font':'paragraph'};
  for(const id of dirty){const key=map[id],n=q(id),v=n.value;if(['first','kind','mode','line'].includes(key))continue;if(n.type==='checkbox'){payload[key]=n.checked;continue;}if(v==='')continue;
   if(key==='weight'){payload.bold=v.includes('加粗');payload.italic=v.includes('倾斜');}else if(key==='underline')payload.underline=v==='单线';else if(key==='script')payload.script={'正常':'normal','上标':'superscript','下标':'subscript'}[v];else if(key==='align')payload.align={'右对齐':0,'左对齐':1,'居中':2,'两端对齐':3}[v];else if(['before','after'].includes(key)&&q(id+'-unit').value==='行')payload[key+'Lines']=Number(v);else payload[key]=key==='font'?v:measures.includes(id)?toMM(v,q(id+'-unit').value):Number(v);
  }
  if(!font){if(dirty.has('p-kind')||dirty.has('p-indent')){const type=q('p-kind').value;if(type==='无')payload.first=0;else if(type&&q('p-indent').value!=='')payload.first=toMM(q('p-indent').value,q('p-indent-unit').value)*(type==='悬挂缩进'?-1:1);}
   if(payload.left!==undefined||payload.first!==undefined){const first=payload.first??original.first,left=payload.left??beforeLeft;if(first!=null&&left!=null)payload.left=left-Math.min(first,0);}
   if(dirty.has('p-mode')||dirty.has('p-value')){const mode=q('p-mode').value;if(mode&&q('p-value').value!==''){payload.rule=mode==='最小值'?0:mode==='固定值'?2:1;payload.line=payload.rule===1?Number(q('p-value').value):toMM(q('p-value').value,'磅');}}
  }
  try{if(Object.keys(payload).length>1)await labCommand('applyProperties',payload);d.close();}catch(err){note.hidden=false;note.textContent=err.message;}
 };
 for(const n of shadow.querySelectorAll('[data-native-unsupported]'))n.closest('label')?.remove();
 for(const b of shadow.querySelectorAll('button:disabled'))b.remove();
 for(const tab of shadow.querySelectorAll('[role=tab]')){
  const pane=q(tab.getAttribute('aria-controls'));
  if(pane&&!pane.querySelector('input,select,textarea')){tab.remove();pane.remove()}
 }
 d.showModal();shadow.querySelector('input:not(:disabled),select:not(:disabled)')?.focus();
};
})();
