// 所有声音由 Web Audio 原创合成，不使用第三方录音，也不采集麦克风。
export class Soundscape {
 constructor(){this.enabled=false;this.warm=false;this.step=0;}
 async start(){
  if(!this.ctx){this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.master=this.ctx.createGain();this.master.gain.value=0;this.master.connect(this.ctx.destination);this.makeWind();}
  await this.ctx.resume();this.enabled=true;this.master.gain.setTargetAtTime(.22,this.ctx.currentTime,.5);
  if(!this.timer)this.timer=setInterval(()=>this.note(),1800);
 }
 makeWind(){const c=this.ctx,b=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<d.length;i++){v=(v+(Math.random()*2-1)*.02)/1.02;d[i]=v;}
  const n=c.createBufferSource();n.buffer=b;n.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=500;const g=c.createGain();g.gain.value=.27;n.connect(f).connect(g).connect(this.master);n.start();this.wind=g;
 }
 note(){if(!this.enabled||!this.ctx||this.ctx.state!=='running')return;const notes=this.warm?[261.63,329.63,392,523.25,392,329.63]:[220,261.63,329.63,293.66,261.63,196];this.tone(notes[this.step++%notes.length],3.2,.12);}
 tone(f,duration,volume){if(!this.ctx||!this.enabled)return;const c=this.ctx,t=c.currentTime;const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+duration);g.connect(this.master);for(const [multiple,level] of [[1,1],[2,.2],[3,.06]]){const o=c.createOscillator(),a=c.createGain();o.type='sine';o.frequency.value=f*multiple;a.gain.value=level;o.connect(a).connect(g);o.start();o.stop(t+duration+.1);}}
 ignite(){this.tone(1200,.18,.15);this.tone(740,.3,.08);}
 scene(state){this.warm=['FIREPLACE','GOOSE','TREE','GRANDMOTHER','HELD','READY','FINAL_READY','FINAL_LIGHT','EMBRACE','ASCENT','COMPLETE'].includes(state);if(this.wind)this.wind.gain.setTargetAtTime(this.warm?.08:.27,this.ctx.currentTime,1);if(state==='IGNITING')this.ignite();if(state==='FINAL_LIGHT'){this.tone(523.25,6,.15);this.tone(659.25,6,.09);this.tone(783.99,6,.08);}if(state==='COMPLETE')this.fade();}
 fade(){if(this.ctx)this.master.gain.setTargetAtTime(0,this.ctx.currentTime,1.5);clearInterval(this.timer);this.timer=null;this.enabled=false;}
 async toggle(){if(this.enabled)this.fade();else await this.start();return this.enabled;}
 suspend(){this.ctx?.suspend();}
 async resume(){if(this.enabled)await this.ctx?.resume();}
}
