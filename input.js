'use strict';
/* ---------- Input: keyboard and gamepad ---------- */
const Input={keys:{},prev:[],
 init(){addEventListener('keydown',e=>{if(Game.state==='race'&&(e.code.startsWith('Arrow')||e.code==='Space'))e.preventDefault();
   this.keys[e.code]=true;if(!e.repeat)this.action(e.code)});
  addEventListener('keyup',e=>this.keys[e.code]=false);
  addEventListener('blur',()=>{this.keys={};Game.pause()})},
 action(code){if(code==='Escape'||code==='KeyP'){Game.state==='paused'?Game.resume():Game.pause()}
  if(Game.state!=='race')return;
  if(code==='KeyC'){Settings.cam=String((+Settings.cam+1)%6);UI.refresh()}
  if(code==='KeyR')Car.reset(Car.idx);
  if(code==='KeyE')Car.shift(1);if(code==='KeyQ')Car.shift(-1)},
 read(){const k=this.keys,on=(...a)=>a.some(x=>k[x])?1:0;
  const c={gas:on('KeyW','ArrowUp'),brake:on('KeyS','ArrowDown','Space'),steer:on('KeyD','ArrowRight')-on('KeyA','ArrowLeft')};
  const p=[...(navigator.getGamepads?navigator.getGamepads():[])].find(Boolean);
  if(p){const b=i=>p.buttons[i]?p.buttons[i].value:0;
   c.gas=Math.max(c.gas,b(7));c.brake=Math.max(c.brake,b(6));if(Math.abs(p.axes[0])>.12)c.steer=p.axes[0];
   for(const [i,code] of [[9,'Escape'],[3,'KeyC'],[1,'KeyR'],[5,'KeyE'],[4,'KeyQ']]){if(b(i)&&!this.prev[i])this.action(code);this.prev[i]=b(i)}
   // A button clicks the focused menu item, d-pad moves focus
   const menu=[...document.querySelectorAll('.screen.on button,.screen.on select')],at=menu.indexOf(document.activeElement);
   for(const [i,d] of [[12,-1],[13,1],[14,0],[15,0],[0,0]]){const v=b(i);if(v&&!this.prev[i]&&menu.length){const el=menu[at];
     if(d)menu[(at+d+menu.length)%menu.length].focus();
     else if(el&&el.tagName==='SELECT'&&i){el.selectedIndex=clamp(el.selectedIndex+(i===15?1:-1),0,el.length-1);el.dispatchEvent(new Event('change'))}
     else if(el&&i===0)el.click()}this.prev[i]=v}}
  return c}};

