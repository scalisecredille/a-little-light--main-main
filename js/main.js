import {Story,CONFIG} from './story.js';
import {HandInput} from './gestures.js';
import {Soundscape} from './audio.js';
import {Effects} from './effects.js';
import {DreamDepth} from './dream-depth.js';
const $=id=>document.getElementById(id);
const sound=new Soundscape(),effects=new Effects($('particles'));
const depth=new DreamDepth($('dream-depth'));
let manualOpen=false;
let mode='touch',manualCup=false,cameraCup=false,lastCameraFrame=0,starting=false,startToken=0,noticeTimer,pauseReason='',keyHeld=false;
const copy={
 TITLE:[],
 INTRO:['I','冬夜 · Winter','Bring a little warmth into the night.','双手轻轻半握，让故事开始。','两只手各握合约 50%，保持片刻','Half-close both hands and hold briefly.','双手半握 · Begin [R]'],
 CUPPING:['II','守住微光 · Shelter the spark','A little spark is waking between your palms.','用双手围住火柴，让一点微光慢慢醒来。','双手捧住火柴 1.8 秒，松手可重试','Cup both hands for 1.8 seconds. Release to retry.','继续长按 · Keep holding'],
 IGNITING:['II','微光 · A spark','A little light. A little hope.','一点微光，一点希望。','火柴正在点亮…','A spark is finding its way…',''],
 FIREPLACE:['III','温暖 · Warmth','The first match revealed a glowing hearth.','第一根火柴，照见了温暖的火炉。','张掌升腾火焰 · 移动手掌引导火流','Open to fan the flames. Move to guide their flow.',''],
 GOOSE:['IV','盛宴 · A little feast','A roast goose stepped down from its platter.','第二根火柴里，香喷喷的烤鹅从盘子里走来。','张掌让星尘烤鹅奔跑 · 移动手掌带它前进','Open to make the stardust goose run. Move to guide it.',''],
 TREE:['V','心愿 · The Christmas tree','A wish, woven from starlight.','第三根火柴，织成了一棵星光圣诞树。','单掌张开移动树 · 双掌张开散开 · OK 换色','One palm moves · Both palms scatter · OK changes colours',''],
 WALL:['IV','冬墙 · The cold returns','The flame has faded…','火焰熄灭了，再点亮一根火柴吧。','做出 OK 手势，领取一根火柴','Make an OK sign to take a match.','领取火柴 · Take  [O]'],
 FLOATING:['II','手心的火柴 · A match in your hands','Shelter this little match.','火柴已领取，还需要双手捧住点亮。','双手靠近呈捧起姿态，持续 1.8 秒','Cup both hands around the match for 1.8 seconds.','长按捧住点火 · Hold [Space]'],
 GRANDMOTHER:['V','重逢 · A familiar face','The fourth match brought Grandma back.','第四根火柴里，奶奶终于出现了。','先捧手 4 秒留住奶奶；张掌可拨动光粒','Cup for four seconds to stay. Open palms move the light.','长按捧火 · Hold  [Space]'],
 HELD:['V','守护 · Keep the warmth','Stay with me, a little longer.','再陪我一会儿吧。','捧火 4 秒完成守护，再张开双手点亮全部','Hold for four seconds, then open both hands to light them all.','继续长按 · Keep holding'],
 READY:['V','温暖延续 · A light remembered','One more light to remember.','这份温暖，已经被记住了。','这一根已完成，准备领取下一根','This light is complete. Let go and prepare for another.',''],
 FINAL_READY:['VI','所有微光 · All the lights','All the lights are ready…','所有微光，都已汇聚。','先松开，再将双手同时张开','Release, then open both palms toward the camera.','张开双手 · Open  [F]'],
 FINAL_LIGHT:['VI','光明 · Into the light','And the night filled with gold.','于是，整个夜晚都亮了。','让温暖，照亮回家的路','Let the light lead you home.',''],
 EMBRACE:['VII','拥抱 · Together','Grandma’s warmth surrounds you.','奶奶的温暖，轻轻环绕着你。','','',''],
 ASCENT:['VIII','归途 · Home','Beyond the cold. Beyond the night.','越过寒冷，越过漫长的夜。','张掌加速光流 · 移动手掌选择方向','Open to brighten the flight. Move to steer.',''],
 COMPLETE:[]
};
function toast(message){$('notice').textContent=message;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,6500);}
const story=new Story();
function render(){
 const s=story.state;document.body.dataset.state=s;document.documentElement.style.setProperty('--memory-glow',String(.5+story.completed*.1));
 $('welcome').hidden=s!=='TITLE';$('cover-footer').hidden=s!=='TITLE';$('story-ui').hidden=['TITLE','COMPLETE'].includes(s);$('ending').hidden=s!=='COMPLETE';$('pause').hidden=['TITLE','COMPLETE'].includes(s);
 if(copy[s]?.length){const [n,name,en,cn,instruction,ien,action]=copy[s];$('chapter-number').textContent='CHAPTER '+n;$('chapter-name').textContent=name;$('line-en').textContent=en;$('line-cn').textContent=cn;$('instruction').textContent=instruction;$('instruction-en').textContent=ien;$('action').textContent=action;$('action').hidden=mode==='camera'||!action;}
 if(s==='WALL'){const next=['','烤鹅 · A feast','圣诞树 · A Christmas tree','奶奶 · Grandma'][Math.min(story.completed,3)];$('line-en').textContent='The light faded. One more wish remained.';$('line-cn').textContent='火光熄灭，眼前又是冰冷的石墙。';$('chapter-name').textContent='下一束光 · '+next;}
 $('count-text').textContent=`${story.completed} / ${CONFIG.totalMatches} LIGHTS`;
 $('match-markers').replaceChildren(...Array.from({length:CONFIG.totalMatches},(_,i)=>{const el=document.createElement('i');el.title=['火炉 · Hearth','烤鹅 · Goose','圣诞树 · Tree','奶奶 · Grandma','整把火柴 · All remaining matches'][i];el.className='marker'+(i<story.completed?' done':i===story.completed?' active':'');return el;}));
 const handArt=['HELD','CUPPING'].includes(s)?'assets/art/hand-cupped.png':'assets/art/hand.png';
 $('hand-left').src=handArt;$('hand-right').src=handArt;
 $('finish-action').hidden=s!=='FINAL_READY';
 $('tree-decorations').hidden=s!=='TREE';
 $('dream-control').hidden=!['FIREPLACE','GOOSE','TREE','GRANDMOTHER','EMBRACE','ASCENT'].includes(s);
 depth.setScene(s);
 $('hold-track').hidden=!['HELD','CUPPING','FIREPLACE','GOOSE','TREE'].includes(s);
 $('mode').textContent=mode==='camera'?'切换到触屏 / 键盘':'启用摄像头手势 · Camera';$('mode-note').textContent=mode==='camera'?'HAND GESTURE EXPERIENCE':'TOUCH & KEYBOARD EXPERIENCE';
 $('tracking').textContent=mode==='camera'?'请让双手完整入镜 · Keep both hands in view':'使用屏幕按钮或键盘 · Use the button or keyboard';
 if(s!=='FLOATING')$('finger').style.display='none';
 sound.scene(s);
 if(s==='COMPLETE'){hands.stop();cameraCup=false;updateSound();}
}
story.onChange=render;
const hands=new HandInput({onStream(stream){$('camera-placeholder').hidden=Boolean(stream);$('camera-enable').textContent=stream?'重新连接摄像头 · Reconnect':'开启摄像头 · Enable camera';document.body.classList.add('camera-active');},onFrame(frame){
 drawCameraHands(frame.hands);
 lastCameraFrame=performance.now();cameraCup=frame.cup;
 if(story.paused||starting)return;
 const {gate}=hands;
 const current=story.state;
 // 每帧只接受该剧情阶段的一项动作，禁止同一帧跨多个阶段。
 const half=gate.accept('half',frame.half,frame.time,300);
 depth.input(frame.spread,frame.hands.length?1-frame.hands.reduce((n,h)=>n+h.c.x,0)/frame.hands.length:.5,frame.hands.length?frame.hands.reduce((n,h)=>n+h.c.y,0)/frame.hands.length:.5,frame.open);
 const ok=gate.accept('ok',frame.ok,frame.time,200);
 const cup=gate.accept('cup',frame.cup,frame.time,180);
 const open=gate.accept('open',frame.open,frame.time,300);
 if(current==='INTRO'&&half)story.act('half');
 else if(current==='TREE'&&ok){depth.decorate('palette');}
 else if(current==='WALL'&&ok)story.act('ok');
 else if(current==='FINAL_READY'&&open)story.act('open');
 else if(['GRANDMOTHER','FLOATING'].includes(current)&&cup)story.act('cup');
 const task={INTRO:'双手半握 50% → 开始',WALL:'OK → 领取火柴',FLOATING:'双手捧住 → 蓄光点火',CUPPING:'持续捧住 1.8 秒 → 点亮',FIREPLACE:'第一根 · 温暖火炉',GOOSE:'第二根 · 魔法烤鹅',TREE:'第三根 · 圣诞树',GRANDMOTHER:'捧手守护 4 秒 / 张掌拨动光粒',HELD:'保持捧手，完成后可点亮全部',READY:'张开双手 → 点燃全部',FINAL_READY:'张开双手 → 点燃全部'};
 $('camera-task').textContent=task[story.state]||'正在播放故事 · Story';
 const recognized=frame.half?'双手半握 · Half closed':frame.ok?'OK · 领取火柴':frame.open?'双手张开 · Open palms':frame.cup?'双手捧起 · Cupped hands':frame.hands.length===2?'已看到双手，请按提示移动':'请让两只手完整入镜 · Both hands in view';
 $('camera-feedback').textContent=current==='INTRO'&&frame.hands.length===2?`双手握合 ${frame.hands.map(h=>Math.round(h.closure*100)+'%').join(' / ')} · 约 50% 即可`:recognized;
 $('finger').style.display='none';
 const sorted=[...frame.hands].sort((a,b)=>b.c.x-a.c.x);
 for(let i=0;i<2;i++){const h=sorted[i],side=i?'r':'l';$('hands').style.setProperty(`--${side}x`,h?`${((1-h.c.x)-(i?.7:.3))*70}px`:'0px');$('hands').style.setProperty(`--${side}y`,h?`${(h.c.y-.6)*55}px`:'0px');}
 $('tracking').textContent=frame.hands.length===0?'没有检测到手 · Bring your hands into view':frame.cup?'正在捧住温暖 · Cupped hands detected':`已识别 ${frame.hands.length} 只手 · ${frame.hands.length} hand(s) in view`;
 },onError(error){mode='touch';cameraCup=false;render();cameraError(error);}});
function updateSound(){$('sound').innerHTML=`声音 <span>${sound.enabled?'ON':'OFF'}</span>`;$('sound').setAttribute('aria-pressed',String(sound.enabled));$('sound').setAttribute('aria-label',sound.enabled?'关闭声音':'开启声音');}
async function preload(){const paths=['wall','fireplace','feast','goose','tree','grandmother','embrace','hand','hand-cupped','basket','heaven'];await Promise.all(paths.map(name=>new Promise((resolve,reject)=>{const i=new Image();i.onload=resolve;i.onerror=()=>reject(new Error('素材加载失败：'+name));i.src=`assets/art/${name}.png`;})));}
const assetsReady=preload();assetsReady.catch(()=>{});
async function begin(useCamera){
 if(starting)return;starting=true;const token=++startToken;$('loading').hidden=false;$('loading-text').textContent=useCamera?'正在准备画面与摄像头… Preparing your camera…':'正在展开绘本… Opening your story…';
 try{
  try{await sound.start();updateSound();}catch{toast("声音暂不可用，仍可开启摄像头。Sound unavailable.");}await assetsReady;
  if(token!==startToken)return;
  if(useCamera){let cameraTimeout;const timeout=new Promise((_,reject)=>{cameraTimeout=setTimeout(()=>reject(new Error('摄像头准备超时。Camera setup timed out.')),25000);});try{const ok=await Promise.race([hands.start(),timeout]);if(token!==startToken||!ok)return;mode='camera';}catch(e){hands.stop({keepCamera:true});mode='touch';cameraError(e);}finally{clearTimeout(cameraTimeout);}}
  else mode='touch';
  if(token!==startToken)return;
  if(story.state==='TITLE')story.start();else render();
 }catch(e){toast(e.message||'准备失败，请刷新重试。');}
 finally{if(token===startToken){starting=false;$('loading').hidden=true;}}
}
function cameraMessage(e){if(e.name==='NotAllowedError')return '未获得摄像头权限；仍可完整体验。Camera permission was not granted.';if(e.name==='NotFoundError')return '没有找到摄像头。No camera found.';if(e.name==='NotReadableError')return '摄像头可能被其他程序占用。Camera is busy.';return e.message||'摄像头不可用。';}
function switchTouch(){depth.input(false);hands.stop();mode='touch';cameraCup=false;lastCameraFrame=0;render();}
document.body.classList.add('camera-active');
$('camera-enable').onclick=()=>begin(true);
function cameraError(e){const message=hands.stream?'摄像头画面已开启，手势识别暂不可用；可使用下方按钮。':cameraMessage(e);$('camera-feedback').textContent=message;if(!hands.stream)$('camera-placeholder').innerHTML='未连接摄像头<br>Camera unavailable';toast(message);}
$('begin').onclick=()=>begin(true);$('begin-touch').onclick=()=>begin(false);
$('cancel-camera').onclick=()=>{startToken++;starting=false;$('loading').hidden=true;switchTouch();begin(false);};
$('mode').onclick=()=>{if(mode==='camera')switchTouch();else begin(true);};
$('sound').onclick=async()=>{try{await sound.toggle();updateSound();}catch{toast('浏览器暂时无法播放声音。Sound unavailable.');}};
function release(){manualCup=false;keyHeld=false;manualOpen=false;if(mode==='touch')depth.input(false);}
function act(){switch(story.state){case 'INTRO':story.act('half');break;case 'WALL':story.act('ok');break;case 'FLOATING':manualCup=true;story.act('cup');break;case 'CUPPING':manualCup=true;break;case 'GRANDMOTHER':manualCup=true;story.act('cup');break;case 'HELD':manualCup=true;break;case 'FIREPLACE':$('hands').style.filter='drop-shadow(0 0 25px #ffbd66)';break;case 'FINAL_READY':story.act('open');}}
for(const button of document.querySelectorAll('[data-decoration]'))button.onclick=()=>{const a=button.dataset.decoration;depth.decorate(a);if(a==='ornaments')button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));};
$('tree-scatter').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);depth.input(true,.5,.5,true);};
$('tree-scatter').onpointerup=$('tree-scatter').onpointercancel=()=>depth.input(false);
$('dream-control').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);manualOpen=true;depth.input(true,.5,.5);};
$('dream-control').onpointerup=$('dream-control').onpointercancel=()=>{manualOpen=false;depth.input(false);};
$('app').addEventListener('pointermove',e=>{if(mode==='touch'&&manualOpen)depth.input(true,e.clientX/innerWidth,e.clientY/innerHeight);});
$('finish-action').onclick=()=>story.act('open');
$('action').addEventListener('pointerdown',e=>{e.preventDefault();$('action').setPointerCapture(e.pointerId);act();});
$('action').addEventListener('pointerup',release);$('action').addEventListener('pointercancel',release);$('action').addEventListener('lostpointercapture',release);
// 无指针设备的辅助技术仍然能够激活按钮。
$('action').addEventListener('click',e=>{if(e.detail===0)act();});
window.addEventListener('keydown',e=>{if(e.repeat||story.paused||starting||['TITLE','COMPLETE'].includes(story.state)||document.querySelector('dialog[open]'))return;
 const key=e.code;if(['Space','KeyR','KeyO','KeyI','KeyF'].includes(key)){e.preventDefault();if(key==='Space'){if(!keyHeld){keyHeld=true;manualCup=true;story.act('cup');}}else{story.act({KeyR:'half',KeyO:'ok',KeyI:'cup',KeyF:'open'}[key]);}}
});window.addEventListener('keyup',e=>{if(e.code==='Space')release();});window.addEventListener('blur',()=>{release();if(!['TITLE','COMPLETE'].includes(story.state)&&!starting)pause('blur');});
function pause(reason){if(story.paused)return;story.paused=true;pauseReason=reason;release();cameraCup=false;document.body.classList.add('paused');sound.suspend();if(reason!=='guide'&&!$('paused').open)$('paused').showModal();}
async function resume(){story.paused=false;pauseReason='';document.body.classList.remove('paused');if($('paused').open)$('paused').close();await sound.resume();}
$('pause').onclick=()=>pause('manual');$('resume').onclick=resume;
$('paused').addEventListener('cancel',e=>{e.preventDefault();resume();});
$('help').onclick=()=>{if(!['TITLE','COMPLETE'].includes(story.state))pause('guide');$('guide').showModal();};
$('guide').querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$('guide').close());$('guide').addEventListener('close',()=>{if(pauseReason==='guide')resume();});
function home(){startToken++;starting=false;hands.stop();sound.fade();release();cameraCup=false;document.body.classList.remove('paused');$('loading').hidden=true;for(const d of document.querySelectorAll('dialog[open]'))d.close();pauseReason='';story.reset();updateSound();}
$('exit').onclick=home;$('paused-exit').onclick=home;$('restart').onclick=home;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!['TITLE','COMPLETE'].includes(story.state))pause('hidden');});
window.addEventListener('pagehide',()=>{hands.stop();sound.suspend();});
let previous=performance.now();function loop(now){const dt=Math.min(now-previous,100);previous=now;const cup=manualCup||(mode==='camera'&&cameraCup&&now-lastCameraFrame<450);if(mode==='camera'&&now-lastCameraFrame>450)depth.input(false);story.tick(dt,cup);if(['HELD','CUPPING'].includes(story.state))$('hold-fill').style.width=Math.min(100,story.held/(story.state==='CUPPING'?CONFIG.chargeMs:CONFIG.cupMs)*100)+'%';if(['FIREPLACE','GOOSE','TREE'].includes(story.state))$('hold-fill').style.width=Math.max(0,100-story.elapsed/(story.state==='FIREPLACE'?CONFIG.fireplaceMs:story.state==='TREE'?CONFIG.treeMs:CONFIG.visionMs)*100)+'%';if(!story.paused){effects.draw(dt,story.state);depth.draw(dt);}requestAnimationFrame(loop);}render();requestAnimationFrame(loop);

function drawCameraHands(hands){
 const canvas=$('camera-landmarks'),ctx=canvas.getContext('2d');ctx.clearRect(0,0,320,240);
 const chains=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]];
 ctx.strokeStyle='#f5d79a';ctx.fillStyle='#fff3cd';ctx.lineWidth=2;
 for(const h of hands){for(const chain of chains){ctx.beginPath();chain.forEach((id,i)=>{const p=h.p[id];i?ctx.lineTo(p.x*320,p.y*240):ctx.moveTo(p.x*320,p.y*240);});ctx.stroke();}for(const p of h.p){ctx.beginPath();ctx.arc(p.x*320,p.y*240,2.3,0,Math.PI*2);ctx.fill();}}
}
