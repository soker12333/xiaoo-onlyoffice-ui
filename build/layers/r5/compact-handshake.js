/* SPDX-License-Identifier: AGPL-3.0-only
 * XiaoO modified 2026-11-24, 2026-12-02. UI negotiation never grants document permissions.
 */
(()=>{'use strict';
const release='2026-12-02.2';
window.XiaooNegotiateCompactUI=function(session){
 return new Promise(resolve=>{
  if(!session||session.version!==1||session.release!==release||! /^[a-zA-Z0-9_-]{32,128}$/.test(session.sessionId)||parent===window){resolve(false);return;}
  let url;try{url=new URL(session.hostOrigin)}catch{resolve(false);return;}
  if(url.origin!==session.hostOrigin||!['http:','https:'].includes(url.protocol)){resolve(false);return;}
  let interval,deadline,settled=false;
  const finish=ok=>{if(settled)return;settled=true;clearInterval(interval);clearTimeout(deadline);removeEventListener('message',onMessage);resolve(ok)};
  const onMessage=event=>{const d=event.data;if(event.source===parent&&event.origin===session.hostOrigin&&d?.source==='xiaoo-compact-host'&&d.kind==='ack'&&d.version===1&&d.release===release&&d.sessionId===session.sessionId)finish(true)};
  const hello=()=>parent.postMessage({source:'xiaoo-compact-editor',kind:'hello',version:1,release,sessionId:session.sessionId},session.hostOrigin);
  addEventListener('message',onMessage);interval=setInterval(hello,250);deadline=setTimeout(()=>finish(false),3000);hello();
 });
};
})();
