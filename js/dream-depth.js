// Star-point glow and gentle position interpolation adapted from
// Caleb-Freya/diamond-starlight-tree (MIT, Mian & ShenYan, 2026).
// This lightweight layer preserves the painted scenes; it is not a full 3D reconstruction.
import * as THREE from '../vendor/three/three.module.js';
import {ParticleVisions} from './particle-visions.js';
import {ParticleTree} from './particle-tree.js';
const ACTIVE=['FIREPLACE','GOOSE','TREE','GRANDMOTHER','HELD','FINAL_READY','FINAL_LIGHT','EMBRACE','ASCENT'];
export class DreamDepth {
 constructor(host){
  this.host=host;this.time=0;this.spread=0;this.target=0;this.x=0;this.y=0;this.tx=0;this.ty=0;this.state='TITLE';this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  try{
   this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});this.renderer.setClearColor(0,0);this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));host.append(this.renderer.domElement);
   this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(45,1,.1,80);this.camera.position.z=12;
   const count=innerWidth<600?1600:3200;this.count=count;this.seeds=Array.from({length:count},()=>[Math.random(),Math.random(),Math.random(),Math.random()*Math.PI*2]);
   this.positions=new Float32Array(count*3);this.geo=new THREE.BufferGeometry();this.geo.setAttribute('position',new THREE.BufferAttribute(this.positions,3));
   this.geo.setAttribute('aPhase',new THREE.BufferAttribute(Float32Array.from(this.seeds,s=>s[3]),1));
   this.material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0},uGain:{value:.5},uColor:{value:new THREE.Color('#ffca78')}},vertexShader:`attribute float aPhase;uniform float uTime;varying float vAlpha;void main(){vAlpha=.35+.65*pow(.5+.5*sin(uTime*1.8+aPhase),4.);vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp((2.+vAlpha*3.)*12./max(1.,-mv.z),1.,10.);gl_Position=projectionMatrix*mv;}`,fragmentShader:`uniform float uGain;uniform vec3 uColor;varying float vAlpha;void main(){vec2 uv=gl_PointCoord-.5;float d=length(uv);if(d>.5)discard;float core=exp(-d*d*34.);float rays=(exp(-abs(uv.x)*44.)*exp(-abs(uv.y)*6.)+exp(-abs(uv.y)*44.)*exp(-abs(uv.x)*6.))*vAlpha*.45;gl_FragColor=vec4(mix(uColor,vec3(1.),core*.4),(core+rays)*vAlpha*uGain);}`});
   this.points=new THREE.Points(this.geo,this.material);this.points.frustumCulled=false;this.scene.add(this.points);this.tree=new ParticleTree();this.scene.add(this.tree.root);this.visions=new ParticleVisions();this.scene.add(this.visions.root);this.resize();window.addEventListener('resize',()=>this.resize());
   this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.failed=true;host.hidden=true;document.body.classList.add('depth-fallback');});
  }catch{this.failed=true;host.hidden=true;document.body.classList.add('depth-fallback');}
 }
 resize(){const w=this.host.clientWidth||innerWidth,h=this.host.clientHeight||innerHeight;this.width=w;this.height=h;this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
 setScene(state){this.state=state;this.localTime=0;this.target=0;this.treeTarget=0;this.treeSpread=0;this.x=0;this.y=0;this.tx=0;this.ty=0;this.host.style.opacity=ACTIVE.includes(state)?'1':'0';document.body.classList.toggle('dream-active',ACTIVE.includes(state));}
 decorate(action){this.tree?.decorate(action);}
 input(open,x=.5,y=.5,both=false){this.target=open?1:0;this.treeTarget=both?1:0;if(open){this.tx=Math.max(-1,Math.min(1,(x-.5)*2));this.ty=Math.max(-1,Math.min(1,(y-.5)*2));}}
 draw(dt){
  if(!ACTIVE.includes(this.state))return;
  const k=1-Math.exp(-dt/220);this.treeSpread=(this.treeSpread||0)+((this.treeTarget||0)-(this.treeSpread||0))*k;this.spread+=(this.target-this.spread)*k;this.x+=(this.tx-this.x)*k;this.y+=(this.ty-this.y)*k;
  this.time+=this.reduced?0:dt/1000;this.localTime+=dt/1000;
  document.documentElement.style.setProperty('--dream-x',`${this.reduced?0:this.x*10}px`);document.documentElement.style.setProperty('--dream-y',`${this.reduced?0:this.y*7}px`);document.documentElement.style.setProperty('--dream-glow',String(this.spread));
  if(this.failed)return;
  if(this.width!==this.host.clientWidth||this.height!==this.host.clientHeight)this.resize();
  this.tree.root.visible=this.state==='TREE';const special=['FIREPLACE','GOOSE','FINAL_LIGHT','EMBRACE','ASCENT'].includes(this.state);this.visions.root.visible=special;this.points.visible=this.state!=='TREE'&&!special;
  this.host.dataset.controlX=this.x.toFixed(3);this.host.dataset.controlY=this.y.toFixed(3);
  if(special){this.visions.update(this.state,dt,this.spread,this.x,this.y,this.reduced);this.renderer.render(this.scene,this.camera);return;}
  if(this.state==='TREE'){this.tree.update(this.localTime,this.treeSpread,this.x,this.y,dt,this.reduced);this.renderer.render(this.scene,this.camera);this.host.dataset.treeSpread=this.tree.mix.toFixed(3);this.host.dataset.treeTime=this.localTime.toFixed(2);return;}
  const t=this.time,open=this.reduced?0:this.spread,final=['FINAL_LIGHT','EMBRACE','ASCENT'].includes(this.state);
  for(let i=0;i<this.count;i++){
   const [a,b,c,phase]=this.seeds[i];let x,y,z;
   if(this.state==='TREE') {const h=a*5.5,r=(1-a)*2.1*Math.sqrt(b),theta=phase+t*.035;x=Math.cos(theta)*r;y=h-2.7;z=Math.sin(theta)*r*.5;}
   else if(this.state==='FIREPLACE'){const h=(a+t*(.16+b*.12))%1;x=(b-.5)*(1-h)*2.8+Math.sin(t*1.2+phase)*.15;y=h*3.5-1.8;z=(c-.5)*1.4;}
   else if(this.state==='GOOSE'){const h=(a+t*.12)%1;x=Math.cos(phase+h*4+t*.3)*(.4+h*.6);y=h*2.5-.4;z=Math.sin(phase+h*4)*.6;}
   else if(final){const angle=phase+t*.04,r=1.5+b*5;x=Math.cos(angle)*r;y=Math.sin(angle)*r;z=((a*22+t*(this.state==='ASCENT'?1.5:.3))%22)-12;}
   else {const angle=phase+t*.06,r=1.8+b*.8;x=Math.cos(angle)*r;y=Math.sin(angle)*r;z=(c-.5)*2;}
   x+=Math.cos(phase)*open*(.4+b*.8);y+=Math.sin(phase)*open*.65;z+=open*c*.8;
   const j=i*3;this.positions[j]=x;this.positions[j+1]=y;this.positions[j+2]=z;
  }
  this.geo.attributes.position.needsUpdate=true;this.points.rotation.y=this.reduced?0:this.x*.14;this.points.rotation.x=this.reduced?0:this.y*.08;
  this.material.uniforms.uTime.value=t;this.material.uniforms.uGain.value=(this.state==='GOOSE'?.35:.65)+this.spread*.45;this.renderer.render(this.scene,this.camera);
 }
}
