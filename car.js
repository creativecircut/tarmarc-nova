'use strict';
/* ---------- Car model and physics ---------- */
const Car={gears:[0,22,34,45,56,67,77,86,98],
 build(scene){this.scene=scene;this.skin()},
 skin(){const d=DRIVERS[+Settings.driver];this.colour=Settings.livery==='team'?d.team.c1:Settings.livery;
  if(this.mesh)this.scene.remove(this.mesh);
  const m=carModel(d.team,d.num,this.colour);this.mesh=m.group;this.body=m.body;this.wheels=m.wheels;this.perf=perf(d.team);this.wheels.forEach(w=>w.children[1].material=Gfx.disc);this.scene.add(this.mesh);
  $('who').textContent=`Driving: #${d.num} ${d.name}, ${d.team.name}`;if(this.x!==undefined)this.sync(0)},
 reset(i=Track.N-6,d=0){const p=Track.pts[i],n=Track.nor[i];Object.assign(this,{x:p.x+n.x*d,z:p.z+n.z*d,d,f:0,h:Track.heading(i),vx:0,vz:0,gear:1,rpm:4000,steer:0,idx:i,off:false,pitch:0,roll:0,rev:false});this.sync(0)},
 update(dt,c){
  const s=Math.sin(this.h),co=Math.cos(this.h);
  let f=this.vx*s+this.vz*co, l=this.vx*-co+this.vz*s;   // forward and rightward speed
  const wing=+Settings.wing,speed=Math.abs(f),auto=Settings.box==='auto';
  const P=this.perf,grip=(20*P.han+speed*speed*[.0014,.0022,.0031][wing]*P.df)*(this.off?.45:1)*Weather.grip;
  if(auto){while(this.gear<8&&f>this.gears[this.gear])this.gear++;while(this.gear>1&&f<this.gears[this.gear-1]-3)this.gear--}
  const lo=this.gears[this.gear-1],hi=this.gears[this.gear];
  if(c.brake>0&&f<.5&&c.gas===0)this.rev=true;if(c.gas>0||f>1)this.rev=false;
  let a=0;
  if(c.gas>0&&(auto||f<hi)){a=c.gas*Math.min(16,650/Math.max(speed,1))*P.acc;if(!auto&&f<lo*.7)a*=.35}
  if(this.rev){if(f>-10)a-=6*c.brake}else if(c.brake>0&&f>0)a-=c.brake*Math.min(grip*1.5,55)*P.brk;
  const drag=([.0007,.00085,.00105][wing]*f*speed+f*(this.off?.35:.02))/P.top**3;
  const before=f;f+=(a-drag)*dt;if(c.brake>0&&!this.rev&&before>0&&f<0)f=0;
  l-=clamp(l,-grip*dt,grip*dt);
  this.steer+=(c.steer-this.steer)*Math.min(1,dt*9);
  let yaw=f/3.1*Math.tan(this.steer*.42*+Settings.sens/(1+speed/70))*P.han;
  const max=grip/Math.max(speed,6);yaw=clamp(yaw,-max,max);
  this.vx=s*f-co*l;this.vz=co*f+s*l;this.h-=yaw*dt;
  this.x+=this.vx*dt;this.z+=this.vz*dt;
  this.idx=Track.nearest(this.x,this.z);
  const p=Track.pts[this.idx],n=Track.nor[this.idx],d=(this.x-p.x)*n.x+(this.z-p.z)*n.z;
  this.d=clamp(d,-Track.WALL,Track.WALL);this.off=Math.abs(d)>Track.W/2+1.4;
  if(Math.abs(d)>Track.WALL){const side=Math.sign(d),push=d-side*Track.WALL,vn=(this.vx*n.x+this.vz*n.z)*side;
   this.x-=n.x*push;this.z-=n.z*push;
   if(vn>0){this.hit=Math.min(1,vn/10);this.vx-=n.x*side*vn*1.3;this.vz-=n.z*side*vn*1.3;const keep=1-Math.min(.5,vn/60);this.vx*=keep;this.vz*=keep}}
  this.rpm=4000+8000*clamp((Math.abs(f)-lo)/(hi-lo),0,1);
  this.f=f;this.brk=c.brake;this.pitch+=(clamp(-a*.0022,-.04,.08)-this.pitch)*dt*8;this.roll+=(clamp(-yaw*f*.0018,-.07,.07)-this.roll)*dt*8;
  this.sync(dt);
 },
 shift(d){if(Settings.box==='manual')this.gear=clamp(this.gear+d,1,8)},
 sync(dt){
  this.mesh.position.set(this.x,0,this.z);this.mesh.rotation.y=this.h;
  this.body.rotation.set(this.pitch,0,this.roll);
  this.body.position.y=Math.sin(performance.now()*.04)*Math.min(Math.abs(this.f||0),60)*(this.off?.002:.0002);
  this.wheels.forEach((g,i)=>{g.rotation.y=i<2?-this.steer*.35:0;g.children[0].rotation.x+=(this.f||0)/.45*dt})}};

