'use strict';
/* ---------- Game loop and camera ---------- */
const Game={state:'loading',spin:0,
 init(){Settings.load();Champ.load();if(!DRIVERS[+Settings.driver])Settings.driver='0';
  this.renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power'});this.renderer.domElement.id='view';document.body.prepend(this.renderer.domElement);
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x8cc4ee);this.scene.fog=new THREE.Fog(0x8cc4ee,200,650);
  this.camera=new THREE.PerspectiveCamera(65,1,.1,900);
  
  Gfx.mount();Track.build(this.scene);Car.build(this.scene);Car.reset();HUD.init();Input.init();Gfx.init();UI.init();Gfx.bind();
  addEventListener('pointermove',e=>{if(e.buttons&&this.state!=='race')this.spin+=e.movementX*.01});
  addEventListener('resize',()=>this.resize());this.menu();
  let last=performance.now();const loop=now=>{requestAnimationFrame(loop);const cap=+Settings.fps;if(cap&&now-last<1000/cap-2)return;const dt=Math.min(.05,(now-last)/1000);last=now;this.tick(dt)};requestAnimationFrame(loop)},
 resize(){if(this.renderer)Gfx.apply()},
 race(){this.state='race';Input.keys={};Race.start();this.snap=true;UI.show(null)},
 pause(){if(this.state==='race'){this.state='paused';UI.show('pause')}},
 resume(){if(this.state==='paused'){this.state='race';Input.keys={};UI.show(null)}},
 menu(){this.state='menu';AI.clear(this.scene);Car.f=0;Car.reset();UI.show('menu')},
 finish(){this.state='finished';const order=AI.order();Champ.add(order);
  const pos=order.findIndex(e=>e.driver===Race.driver)+1;
  $('result').innerHTML=`<p>You finished P${pos}. Total ${HUD.fmt(Race.total)}, best lap ${HUD.fmt(Race.best)}</p><table>`+order.map((e,i)=>Roster.row([i+1,e.driver.name,e.driver.team.name,'+'+(Champ.POINTS[i]||0)],e.driver===Race.driver)).join('')+'</table>';
  UI.show('finish')},
 tick(dt){const c=Input.read();
  if(this.state==='race'){Race.update(dt,c);HUD.update()}
  this.view(dt);Gfx.render(dt,c)},
 view(dt){const cam=this.camera,s=Math.sin(Car.h),c=Math.cos(Car.h),at=(back,y)=>new THREE.Vector3(Car.x-s*back,y,Car.z-c*back);
  const preview=this.state==='menu'||(this.state==='garage'||this.state==='finished'),w=innerWidth;
  preview&&w>800?cam.setViewOffset(w,innerHeight,-w*.22,0,w,innerHeight):cam.clearViewOffset();
  if(this.state==='menu'||(this.state==='garage'||this.state==='finished')){const t=performance.now()*.0003+this.spin;cam.position.set(Car.x+Math.sin(t)*8,3,Car.z+Math.cos(t)*8);cam.lookAt(Car.x,.6,Car.z);return}
  if(Gfx.camera(cam,at,s,c)){}
  else if(Settings.cam==='1'){cam.position.copy(at(-.3,1.35));cam.lookAt(at(-12,1))}
  else if(Settings.cam==='2'){cam.position.copy(at(8,55));cam.lookAt(at(-12,0))}
  else{const want=at(8.5,3.4);this.snap?cam.position.copy(want):cam.position.lerp(want,1-Math.exp(-dt*9));cam.lookAt(at(-5,.8))}
  this.snap=false}};

addEventListener('load',()=>{try{Game.init()}catch(e){console.error(e);$('loading').innerHTML='<h2>The game could not start</h2><p>Check that WebGL is enabled and your connection is on, then reload.</p>'}});
