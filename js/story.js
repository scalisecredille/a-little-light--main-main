export const CONFIG = Object.freeze({totalMatches:5,fireplaceMs:4000,visionMs:8000,treeMs:24000,cupMs:4000,chargeMs:1800,releaseGraceMs:650,ignitionMs:1800,finalLightMs:4200,embraceMs:4000,ascentMs:12000});
export class Story {
 constructor(onChange=()=>{},config=CONFIG){this.config=config;this.onChange=onChange;this.reset();}
 reset(){this.completed=0;this.elapsed=0;this.held=0;this.lost=0;this.paused=false;this.state='TITLE';this.onChange(this);}
 enter(state){this.state=state;this.elapsed=0;this.lost=0;if(['CUPPING','GRANDMOTHER'].includes(state))this.held=0;this.onChange(this);}
 start(){if(this.state==='TITLE')this.enter('INTRO');}
 act(action){
  if(this.paused)return;
  if(this.state==='INTRO'&&action==='half')this.enter('WALL');
  else if(this.state==='WALL'&&action==='ok')this.enter('FLOATING');
  else if(this.state==='FLOATING'&&action==='cup')this.enter('CUPPING');
  else if(this.state==='GRANDMOTHER'&&action==='cup')this.enter('HELD');
  else if(this.state==='FINAL_READY'&&action==='open'){this.completed=5;this.enter('FINAL_LIGHT');}
 }
 tick(dt,cupping=false){
  if(this.paused||dt<=0)return;this.elapsed+=dt;const c=this.config;
  if(['CUPPING','HELD'].includes(this.state)){
   if(cupping){this.lost=0;this.held+=dt;}else this.lost+=dt;
   if(this.lost>c.releaseGraceMs){this.held=0;this.enter(this.state==='CUPPING'?'FLOATING':'WALL');}
   else if(this.held>=(this.state==='CUPPING'?c.chargeMs:c.cupMs)){if(this.state==='CUPPING')this.enter('IGNITING');else{this.completed=4;this.enter('FINAL_READY');}}
  }else if(this.state==='IGNITING'&&this.elapsed>=c.ignitionMs)this.enter(['FIREPLACE','GOOSE','TREE','GRANDMOTHER'][Math.min(this.completed,3)]);
  else if(['FIREPLACE','GOOSE','TREE'].includes(this.state)&&this.elapsed>=(this.state==='FIREPLACE'?c.fireplaceMs:this.state==='TREE'?c.treeMs:c.visionMs)){this.completed++;this.enter('WALL');}
  else if(this.state==='FINAL_LIGHT'&&this.elapsed>=c.finalLightMs)this.enter('EMBRACE');
  else if(this.state==='EMBRACE'&&this.elapsed>=c.embraceMs)this.enter('ASCENT');
  else if(this.state==='ASCENT'&&this.elapsed>=c.ascentMs)this.enter('COMPLETE');
 }
}
