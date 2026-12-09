import {chromium} from 'playwright';import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
for(const scenario of ['normal','denied','model-failure']){
 const c=await b.newContext({permissions:['camera'],viewport:{width:1440,height:900}});const p=await c.newPage();
 if(scenario==='denied')await p.addInitScript(()=>navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError');});
 if(scenario==='model-failure')await p.route('**/vendor/hands/hands.js',r=>r.abort());
 await p.goto('http://localhost:3000');assert.ok(await p.isVisible('#camera-panel'));assert.ok(await p.isVisible('#camera-enable'));await p.click('#camera-enable');await p.waitForFunction(()=>document.body.dataset.state==='INTRO',null,{timeout:35000});
 assert.ok(await p.isVisible('#camera-panel'));
 if(scenario==='denied'){assert.ok(await p.isVisible('#camera-placeholder'));assert.match(await p.textContent('#camera-feedback'),/权限/);}
 else {await p.waitForFunction(()=>document.querySelector('#camera-video').videoWidth>0);assert.ok(await p.isVisible('#camera-video'));assert.ok(await p.isHidden('#camera-placeholder'));}
 if(scenario==='model-failure'){assert.ok(await p.isVisible('#action'));assert.match(await p.textContent('#camera-feedback'),/画面已开启/);}
 await p.screenshot({path:`test-results/camera-v4-${scenario}.png`});
 await p.click('#exit');assert.equal(await p.evaluate(()=>document.querySelector('#camera-video').srcObject),null);await c.close();
}
await b.close();console.log('PASS: persistent panel; live camera; permission-denied instructions; model failure preserves live video; exit releases stream.');
