const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const center=p=>({x:(p[0].x+p[5].x+p[9].x+p[17].x)/4,y:(p[0].y+p[5].y+p[9].y+p[17].y)/4});
const angle=(a,b,c)=>{const u={x:a.x-b.x,y:a.y-b.y,z:(a.z||0)-(b.z||0)},v={x:c.x-b.x,y:c.y-b.y,z:(c.z||0)-(b.z||0)};return Math.acos(Math.max(-1,Math.min(1,(u.x*v.x+u.y*v.y+u.z*v.z)/(Math.hypot(u.x,u.y,u.z)*Math.hypot(v.x,v.y,v.z)||1))))*180/Math.PI;};
export const halfClosedPair=hands=>hands.length===2&&hands.every(h=>h.closure>=.4&&!h.ok);
export function classify(p){
 const size=Math.max(dist(p[0],p[9]),.035);
 const extended=[8,12,16,20].map(t=>angle(p[t-2],p[t-1],p[t])>145&&dist(p[t],p[0])>dist(p[t-2],p[0])*1.08);
 const ok=dist(p[4],p[8])/size<.36&&extended.slice(1).filter(Boolean).length>=2;
 const closure=[8,12,16,20].reduce((sum,t)=>sum+Math.max(0,Math.min(1,(175-angle(p[t-3],p[t-2],p[t]))/100)),0)/4;
 return {p,c:center(p),size,closure,ok,open:extended.every(Boolean),bent:extended.filter(Boolean).length<=2};
}
// 稳定识别并在手势离开后才允许再次触发，避免跨剧情重复触发。
export class GestureGate {
 constructor(){this.since=new Map();this.latched=new Set();}
 reset(){this.since.clear();this.latched.clear();}
 accept(name,active,time,stable=500){
  if(!active){this.since.delete(name);this.latched.delete(name);return false;}
  if(this.latched.has(name))return false;
  if(!this.since.has(name))this.since.set(name,time);
  if(time-this.since.get(name)>=stable){this.latched.add(name);return true;}
  return false;
 }
}
export const HAND_OPTIONS = Object.freeze({maxNumHands:2,modelComplexity:1,minDetectionConfidence:.4,minTrackingConfidence:.8});
export const RUB_OPTIONS = Object.freeze({windowMs:400,maxGapMs:160,minCoverage:.75,minMotion:.6,minTravel:.55});
// 独立的规则型时序动作类别，不是微调后的神经网络标签。
export const RUB_ACTION = 'RUB_HANDS';
export class RubDetector {
 constructor(options=RUB_OPTIONS){this.options=options;this.reset();}
 reset(){this.samples=[];this.previous=null;this.lastSeen=null;this.progress=0;this.action=null;}
 update(hands,time){
  const o=this.options;
  if(this.lastSeen!==null&&(time-this.lastSeen>o.maxGapMs||time<this.lastSeen))this.reset();
  this.action=null;this.progress=0;
  if(hands.length!==2){this.samples.push({t:time,valid:false});this.previous=null;this.trim(time);return false;}
  const scale=Math.max((hands[0].size+hands[1].size)/2,.035);
  if(dist(hands[0].c,hands[1].c)>scale*3.8){this.reset();return false;}
  let pair=[hands[0].c,hands[1].c];
  if(this.previous&&dist(pair[0],this.previous[1])+dist(pair[1],this.previous[0])<dist(pair[0],this.previous[0])+dist(pair[1],this.previous[1]))pair.reverse();
  this.previous=pair;this.lastSeen=time;
  this.samples.push({t:time,valid:true,x:pair[0].x-pair[1].x,y:pair[0].y-pair[1].y,scale});
  this.trim(time);
  const start=time-o.windowMs;
  let coverage=0,motion=0,segments=0,lastMotion=-Infinity;
  const bins=new Set(),travel={x:0,y:0},sign={x:0,y:0},reversals={x:0,y:0};
  for(let i=1;i<this.samples.length;i++){
   const a=this.samples[i-1],b=this.samples[i],dt=b.t-a.t;
   if(!a.valid||!b.valid||dt<=0||dt>o.maxGapMs)continue;
   const from=Math.max(start,a.t),to=Math.min(time,b.t),covered=to-from;
   if(covered<=0)continue;
   const size=(a.scale+b.scale)/2,dx=(b.x-a.x)/size,dy=(b.y-a.y)/size;
   // 超过一次正常摩擦幅度的跳点不贡献识别证据。
   if(Math.hypot(dx,dy)>.8)continue;
   coverage+=covered;segments++;
   const moving=Math.hypot(dx,dy)/dt*1000>=.35;
   if(!moving)continue;
   motion+=covered;lastMotion=to;
   for(let bin=0;bin<4;bin++)if(Math.min(to,start+(bin+1)*o.windowMs/4)>Math.max(from,start+bin*o.windowMs/4))bins.add(bin);
   for(const [axis,delta] of [['x',dx],['y',dy]]){
    if(Math.abs(delta)<.018)continue;
    travel[axis]+=Math.abs(delta)*covered/dt;
    const next=Math.sign(delta);if(sign[axis]&&next!==sign[axis])reversals[axis]++;sign[axis]=next;
   }
  }
  const full=this.samples[0]?.t<=start;
  const reciprocal=['x','y'].some(axis=>reversals[axis]>=1&&travel[axis]>=o.minTravel);
  // 按时间覆盖率而非帧数投票，要求窗口前后都有运动，不能瞬间摆一下后静止等待。
  const sustained=coverage>=o.windowMs*o.minCoverage&&motion>=o.windowMs*o.minMotion&&bins.size>=3&&bins.has(0)&&bins.has(3)&&time-lastMotion<=100&&segments>=4;
  this.progress=Math.min(1,Math.max(0,(time-(this.samples[0]?.t??time))/o.windowMs),motion/(o.windowMs*o.minMotion));
  if(full&&reciprocal&&sustained){this.action=RUB_ACTION;this.progress=1;return true;}
  return false;
 }
 trim(time){
  // 保留窗口左边界前的一个样本，用插值覆盖计算适配不规则帧率。
  const start=time-this.options.windowMs;
  while(this.samples.length>1&&this.samples[1].t<=start)this.samples.shift();
 }
}
export class HandInput {
 constructor({onFrame,onError,onStream=()=>{}}){this.onFrame=onFrame;this.onError=onError;this.onStream=onStream;this.rubDetector=new RubDetector();this.gate=new GestureGate();this.running=false;this.epoch=0;this.history=[];}
 async start(){
  this.stop();
  const epoch=++this.epoch;
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('摄像头需要 HTTPS 或 localhost。Camera requires a secure connection.');
  const policy=document.permissionsPolicy||document.featurePolicy;if(policy?.allowsFeature&&!policy.allowsFeature('camera'))throw new Error('当前内嵌窗口禁止摄像头，请在 Chrome 或 Edge 新标签页直接打开网站。');
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
  if(epoch!==this.epoch){stream.getTracks().forEach(t=>t.stop());return false;}
  this.stream=stream;this.video=document.getElementById('camera-video')||document.createElement('video');this.video.muted=true;this.video.playsInline=true;this.video.srcObject=stream;this.onStream(stream);await this.video.play();
  if(epoch!==this.epoch)return false;
  if(!window.Hands){await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='vendor/hands/hands.js';s.onload=resolve;s.onerror=()=>reject(new Error('手势模型加载失败，请使用触屏模式。'));document.head.append(s);});}
  if(epoch!==this.epoch)return false;
  this.model=new window.Hands({locateFile:f=>new URL('vendor/hands/'+f,document.baseURI).href});
  this.model.setOptions(HAND_OPTIONS);
  this.model.onResults(r=>this.results(r));
  await this.model.initialize();
  if(epoch!==this.epoch){this.model?.close();return false;}
  this.running=true;this.last=0;this.loop();
  this.stream.getVideoTracks()[0].addEventListener('ended',()=>{if(this.running){this.stop();this.onError(new Error('摄像头已断开，已切换备用操作。Camera disconnected.'));}});
  return true;
 }
 async loop(){
  if(!this.running)return;
  try{await this.model.send({image:this.video});}catch(e){if(this.running){this.stop({keepCamera:true});this.onError(e);}return;}
  if(this.running)this.timer=setTimeout(()=>this.loop(),16);
 }
 results(r){
  if(!this.running)return;
  const now=performance.now();
  const hands=(r.multiHandLandmarks||[]).map((p,i)=>({...classify(p),label:r.multiHandedness?.[i]?.label}));
  const both=hands.length===2, near=both&&dist(hands[0].c,hands[1].c)<(hands[0].size+hands[1].size)*1.8;
  const half=halfClosedPair(hands);
  const cup=near&&hands.every(h=>(h.closure>=.25||h.bent)&&!h.ok);
  const open=both&&hands.every(h=>h.open);
  const rubbing=false; // v6 entry uses finger closure, not rubbing motion.
  // MediaPipe 的左右标签假定镜像输入。本项目原始视频未镜像，因此反转标签。
  const left=hands.find(h=>h.label==='Right');
  const finger=left?{x:1-left.p[8].x,y:left.p[8].y}:null;
  this.onFrame({hands,half,spread:hands.some(h=>h.open),cup,open,ok:hands.some(h=>h.ok),rubbing,rubProgress:this.rubDetector.progress,rubAction:this.rubDetector.action,finger,time:now});
 }
 stop({keepCamera=false}={}){this.epoch++;this.running=false;clearTimeout(this.timer);
  if(!keepCamera){this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;if(this.video){this.video.pause();this.video.srcObject=null;}}
  const model=this.model;this.model=null;if(model)Promise.resolve(model.close()).catch(()=>{});this.gate.reset();this.rubDetector.reset();this.history=[];this.onStream(keepCamera?this.stream:null);
 }
}
