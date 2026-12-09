// Shape sampling and tree/nebula morph inspired by diamond-starlight-tree,
// MIT © 2026 Mian & ShenYan. Shader animation and timeline adapted for A Little Light.
import * as THREE from '../vendor/three/three.module.js';
export const TREE_SECONDS=24;
export function treeEnvelope(seconds,reduced=false){return {grow:reduced?1:Math.max(0,Math.min(1,(seconds-1)/5)),dissolve:Math.max(0,Math.min(1,(seconds-20)/4))};}
export class ParticleTree {
 constructor(){
  this.root=new THREE.Group();this.root.visible=false;this.mix=0;this.root.scale.setScalar(innerWidth<600?1.08:.88);this.root.position.y=innerWidth<600?0:.55;
  const mobile=innerWidth<600,n=mobile?11000:26000,positions=[],nebula=[],colors=[],data=[];
  const palette=['#47efb6','#51bbff','#ae82ff','#ff72b1','#ffce57','#fff0c3'].map(c=>new THREE.Color(c));
  const add=(x,y,z,h,type,accent,tint=null)=>{const angle=Math.random()*Math.PI*2,r=3+Math.random()*4;positions.push(x,y,z);nebula.push(Math.cos(angle)*r,(Math.random()-.5)*8,Math.sin(angle)*r);const c=tint||palette[Math.floor(Math.random()*palette.length)];colors.push(c.r,c.g,c.b);data.push(h,type,accent,Math.random()*Math.PI*2);};
  for(let i=0;i<n;i++){
   const ribbon=i<n*.17,h=ribbon?i/(n*.17):1-Math.pow(Math.random(),.58),a=ribbon?h*Math.PI*2*4.8+(Math.random()-.5)*.06:Math.random()*Math.PI*2;
   const radius=(1-h)*2.3*(1+.075*Math.sin(h*17*Math.PI)),r=radius*(ribbon?1.025:.72+Math.random()*.28);
   add(Math.cos(a)*r,h*6.2-3.1,Math.sin(a)*r,h,ribbon?1:0,ribbon?.8:Math.random()<.035?1:.15);
  }
  // Low, elliptical pool of reflected stardust beneath the tree.
  for(let i=0;i<(mobile?1800:4200);i++){const a=Math.random()*Math.PI*2,r=Math.pow(Math.random(),.6)*4.8;add(Math.cos(a)*r,-3.2+Math.sin(r*4-a*2)*.06,Math.sin(a)*r,0,2,.1);}
  // A tiny jewel-heart echoes the supplied recording without overpowering the crown.
  for(let i=0;i<650;i++){const a=Math.random()*Math.PI*2,s=.017+Math.random()*.002;add(16*Math.pow(Math.sin(a),3)*s,3.45+(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*s,(Math.random()-.5)*.08,1,3,.9);}
  // Jewel-like spherical ornaments, each retaining its own saturated colour.
  for(let j=0;j<38;j++){const h=.12+(j/38)*.76,a=j*2.39996,r=(1-h)*2.35,c=palette[j%palette.length];for(let k=0;k<(mobile?70:150);k++){const u=Math.random()*Math.PI*2,v=Math.acos(2*Math.random()-1),rr=.09+(j%3)*.025;add(Math.cos(a)*r+Math.sin(v)*Math.cos(u)*rr,h*6.2-3.1+Math.cos(v)*rr,Math.sin(a)*r+Math.sin(v)*Math.sin(u)*rr,h,4,1,c);}}
  // An on-demand shower of jewel stars around the whole tree.
  for(let i=0;i<(mobile?700:1600);i++){const a=Math.random()*Math.PI*2,r=2+Math.random()*3;add(Math.cos(a)*r,Math.random()*7-3,Math.sin(a)*r,.1,5,.9);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('aCloud',new THREE.Float32BufferAttribute(nebula,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setAttribute('aData',new THREE.Float32BufferAttribute(data,4));
  this.uniforms={uTime:{value:0},uGrow:{value:0},uSpread:{value:0},uFade:{value:1},uDpr:{value:Math.min(devicePixelRatio,1.5)},uReduced:{value:0},uPalette:{value:0},uOrnaments:{value:1},uBurst:{value:0}};
  this.material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,blending:THREE.AdditiveBlending,uniforms:this.uniforms,vertexShader:`
   attribute vec3 aCloud;attribute vec4 aData;uniform float uTime,uGrow,uSpread,uFade,uDpr,uReduced,uPalette,uOrnaments,uBurst;varying vec3 vColor;varying float vAlpha,vAccent;
   void main(){float h=aData.x;float kind=aData.y;float phase=aData.w;float reveal=smoothstep(h-.055,h+.045,uGrow);if(kind>.5&&kind<1.5)reveal=smoothstep(h-.035,h+.035,min(1.,uGrow+.25));if(kind>1.5&&kind<2.5)reveal=smoothstep(0.,.2,uGrow);if(kind>2.5&&kind<3.5)reveal=smoothstep(.93,1.,uGrow);if(kind>3.5&&kind<4.5)reveal*=uOrnaments;if(kind>4.5)reveal=uBurst;
    vec3 p=position;float swirl=(1.-reveal)*2.+uSpread*.8;float cs=cos(swirl),sn=sin(swirl);p.xz=mat2(cs,-sn,sn,cs)*p.xz;p=mix(p,aCloud,uSpread);p.x+=sin(uTime*.55+phase)*.028*(1.-uReduced);p.y+=sin(uTime*.7+phase)*.03*(1.-uReduced);
    float twinkle=.55+.45*sin(uTime*1.4+phase);float flash=pow(max(0.,sin(uTime*2.+phase)),16.);vAccent=aData.z;vColor=mix(color,mix(color.gbr,color.brg,step(1.5,uPalette)),step(.5,uPalette));if(kind>.5&&kind<1.5)vColor=mix(color,vec3(1.,.78,.35),.55);
    vAlpha=reveal*(.4+twinkle*.55+flash*.25)*uFade;if(kind>1.5&&kind<2.5)vAlpha*=.38;float edge=exp(-pow((h-uGrow)*22.,2.))*step(uGrow,.98);vAlpha+=edge*.4*uFade;
    vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp((2.0+vAccent*2.6+flash)*uDpr*12./max(2.,-mv.z),.8,7.);gl_Position=projectionMatrix*mv;
   }`,fragmentShader:`varying vec3 vColor;varying float vAlpha,vAccent;void main(){vec2 uv=gl_PointCoord-.5;float d=length(uv);if(d>.5)discard;float core=exp(-d*d*30.);float rays=(exp(-abs(uv.x)*48.)*exp(-abs(uv.y)*7.)+exp(-abs(uv.y)*48.)*exp(-abs(uv.x)*7.))*vAccent*.4;gl_FragColor=vec4(vColor,(core+rays)*vAlpha);}`});
  this.points=new THREE.Points(geo,this.material);this.points.frustumCulled=false;this.root.add(this.points);
  this.root.userData.particleCount=positions.length/3;
 }
 decorate(action){if(action==='palette')this.uniforms.uPalette.value=(this.uniforms.uPalette.value+1)%3;if(action==='ornaments')this.uniforms.uOrnaments.value=1-this.uniforms.uOrnaments.value;if(action==='shower')this.uniforms.uBurst.value=1;}
 update(seconds,open,x,y,dt,reduced){
  this.root.scale.setScalar(innerWidth<600?1.08:.88);this.root.position.x=reduced?0:x*(innerWidth<600?.65:1.45);this.root.position.y=(innerWidth<600?0:.55)-(reduced?0:y*.65);
  this.uniforms.uBurst.value=Math.max(0,this.uniforms.uBurst.value-dt/2400);
  const e=treeEnvelope(seconds,reduced);const target=Math.max(e.dissolve,reduced?0:open*.92);this.mix+=(target-this.mix)*(1-Math.exp(-dt/800));
  const u=this.uniforms;u.uDpr.value=Math.min(devicePixelRatio,1.5)*(innerWidth<600?.52:1);u.uTime.value=reduced?0:seconds;u.uGrow.value=e.grow;u.uSpread.value=this.mix;u.uFade.value=1-e.dissolve;u.uReduced.value=reduced?1:0;
  this.root.rotation.y=reduced?0:seconds*.035+x*.3;this.root.rotation.x=reduced?0:y*.08;
 }
}
