'use strict';
/* ---------- AI drivers ---------- */
const wrap=x=>((x%Track.N)+Track.N*1.5)%Track.N-Track.N/2;
const slot=k=>({prog:Math.round(Track.N-4-k*1.7)-Track.N,d:k%2?3.5:-3.5});
const AI={cars:[],PLAYER_SLOT:11,
 create(scene,player){this.clear(scene);
  const rank=d=>d.skill+d.team.r.reduce((a,b)=>a+b)/10+Math.random()*4;
  const field=DRIVERS.filter(d=>d!==player).map(d=>[rank(d),d]).sort((a,b)=>b[0]-a[0]);
  this.cars=field.map(([,driver],n)=>{const m=carModel(driver.team,driver.num);scene.add(m.group);
   const [aggr,cons,def]=PERSONAS[driver.persona];
   const a=Object.assign({driver,m,aggr,cons,def,p:perf(driver.team),v:0,slip:0,time:null,wait:(100-driver.skill)*.012,line:(Math.random()-.5)*6},slot(n<this.PLAYER_SLOT?n:n+1));
   this.place(a,0);return a})},
 clear(scene){this.cars.forEach(a=>{scene.remove(a.m.group)});this.cars=[]},
 update(dt,total,laps){const N=Track.N,L=Track.L,all=[...this.cars,{prog:Race.prog,d:Car.d,v:Car.f||0}];
  for(const a of this.cars){
   if((a.wait-=dt)>0)continue;
   const i=Math.floor(((a.prog%N)+N)%N),cdf=.0022*a.p.df,brake=30*a.p.brk;
   let limit=99;                                   // fastest speed that still makes the corners ahead
   for(let j=0;j<60;j+=3){const k=Track.curv[(i+j)%N];if(k>cdf)limit=Math.min(limit,Math.sqrt(20*a.p.han/(k-cdf)+2*brake*j*L))}
   limit*=(.8+a.driver.skill*.002)*+Settings.diff*Math.sqrt(Weather.grip);
   if(Math.random()<dt*(1-a.cons)*.12)a.slip=1.2;    // driver mistake
   if((a.slip-=dt)>0)limit*=.82;
   if(a.time!==null)limit=35;
   let target=a.line;
   for(let n=0;n<all.length;n++){const o=all[n];if(o===a)continue;const gap=wrap(o.prog-a.prog)*L,side=Math.abs(o.d-a.d);
    if(gap>0&&gap<8+a.v*.25*a.aggr){if(side<2.8){target=o.d+(o.d>0?-3.4:3.4);if(gap<7&&side<2.2)limit=Math.min(limit,Math.max(0,o.v*.98))}}
    else if(gap<0&&gap>-14&&a.def>.7)target=o.d}
   a.d+=clamp(clamp(target,-6,6)-a.d,-1,1)*dt*(3+3*a.aggr);
   const acc=Math.min(16,650/Math.max(a.v,1))*a.p.acc*+Settings.diff-(.00085*a.v*a.v+.02*a.v)/a.p.top**3;
   a.v=a.v>limit?Math.max(limit,a.v-brake*1.5*dt):Math.min(limit,a.v+acc*dt);
   a.prog+=a.v*dt/L;
   if(a.time===null&&a.prog>=laps*N)a.time=total;
   this.place(a,dt)}
  this.collide()},
 place(a,dt){const N=Track.N,u=((a.prog%N)+N)%N,i=Math.floor(u)%N,f=u-Math.floor(u),p=Track.pts[i],q=Track.pts[(i+1)%N],n=Track.nor[i];
  a.x=p.x+(q.x-p.x)*f+n.x*a.d;a.z=p.z+(q.z-p.z)*f+n.z*a.d;a.h=Track.heading(i);
  a.m.group.position.set(a.x,0,a.z);a.m.group.rotation.y=a.h;a.m.wheels.forEach(w=>w.children[0].rotation.x+=a.v/.45*dt)},
 collide(){const c=this.cars;
  for(let i=0;i<c.length;i++){const a=c[i];
   for(let j=i+1;j<c.length;j++){const b=c[j],gap=wrap(b.prog-a.prog)*Track.L,side=b.d-a.d;
    if(Math.abs(gap)<4.8&&Math.abs(side)<2.1){const push=(2.1-Math.abs(side))/2*(Math.sign(side)||1);a.d=clamp(a.d-push,-7,7);b.d=clamp(b.d+push,-7,7);(gap>0?a:b).v*=.995}}
   const dx=Car.x-a.x,dz=Car.z-a.z,s=Math.sin(a.h),co=Math.cos(a.h),long=dx*s+dz*co,lat=-dx*co+dz*s;
   if(Math.abs(long)<4.8&&Math.abs(lat)<2.1){const push=(2.1-Math.abs(lat))*(Math.sign(lat)||1),rel=Car.vx*s+Car.vz*co-a.v;
    Car.x-=co*push*.6;Car.z+=s*push*.6;a.d=clamp(a.d-push*.4,-7,7);
    if(rel*long<0&&Math.abs(lat)<1.7){Car.vx-=s*rel*.6;Car.vz-=co*rel*.6;a.v=Math.max(0,a.v+rel*.4)}
    Car.hit=Math.max(Car.hit||0,.3);Car.sync(0)}}},
 order(){return[...this.cars,{driver:Race.driver,prog:Race.prog,time:Race.time}].sort((a,b)=>(a.time??1e9)-(b.time??1e9)||b.prog-a.prog)}};

