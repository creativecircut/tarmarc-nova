'use strict';
/* ---------- HUD and minimap ---------- */
const HUD={fmt:t=>t==null?'--:--.---':`${Math.floor(t/60)}:${(t%60).toFixed(3).padStart(6,'0')}`,
 init(){const xs=Track.pts.map(p=>p.x),zs=Track.pts.map(p=>p.z),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs),k=150/Math.max(maxX-minX,maxZ-minZ);
  this.pt=(x,z)=>[10+(maxX-x)*k,160-(z-minZ)*k];this.ctx=$('map').getContext('2d')},
 update(){const g=this.ctx,r=Race;g.clearRect(0,0,170,170);g.strokeStyle='#f4f7fb';g.lineWidth=4;g.beginPath();
  Track.pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](...this.pt(p.x,p.z)));g.closePath();g.stroke();
  for(const a of AI.cars){g.fillStyle=a.driver.team.c1;g.beginPath();g.arc(...this.pt(a.x,a.z),3,0,7);g.fill()}
  g.fillStyle=Car.colour;g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(...this.pt(Car.x,Car.z),5,0,7);g.fill();g.stroke();
  const pos=AI.order().findIndex(e=>e.driver===r.driver)+1;
  $('speed').textContent=Math.round(Math.abs(Car.f||0)*3.6)+' km/h';
  $('gear').textContent=`Gear ${Car.rev?'R':Car.gear}, ${Math.round(Car.rpm)} rpm`;
  $('rpm').style.width=(Car.rpm/120)+'%';
  $('timing').textContent=`P${pos}/22 ${r.driver.name}\nLap ${Math.min(r.lap,+Settings.laps)}/${r.laps}\nTime ${this.fmt(r.lapTime)}\nLast ${this.fmt(r.last)}\nBest ${this.fmt(r.best)}`;
  $('msg').textContent=r.count>0?Math.ceil(r.count):r.count>-1?'Go':Car.off?'Off track':''}};

