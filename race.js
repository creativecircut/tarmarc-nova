'use strict';
/* ---------- Race rules ---------- */
const Race={best:null,
 start(){const driver=DRIVERS[+Settings.driver],g=slot(AI.PLAYER_SLOT);
  Object.assign(this,{driver,prog:g.prog,done:0,laps:+Settings.laps,lap:1,lapTime:0,total:0,time:null,last:null,count:3});
  Car.reset((Track.N+g.prog)%Track.N,g.d);AI.create(Game.scene,driver)},
 update(dt,c){
  if(this.count>-1)this.count-=dt;
  if(this.count>0)return;
  const prev=Car.idx;Car.update(dt,c);this.prog+=wrap(Car.idx-prev);
  this.total+=dt;this.lapTime+=dt;AI.update(dt,this.total,this.laps);
  const done=Math.floor(this.prog/Track.N);
  if(done>this.done){this.done=done;this.last=this.lapTime;this.best=Math.min(this.best??1e9,this.last);this.lapTime=0;this.lap=done+1;
   if(done>=this.laps){this.time=this.total;Game.finish()}}}};

