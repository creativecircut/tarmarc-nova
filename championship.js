'use strict';
/* ---------- Championship: drivers and constructors points ---------- */
const Champ={ROUNDS:6,POINTS:[25,18,15,12,10,8,6,4,2,1],data:null,
 fresh:()=>({round:0,pts:Array(22).fill(0)}),
 load(){this.data=this.fresh();try{const s=JSON.parse(localStorage.getItem('tr-champ'));if(s&&s.pts.length===22)this.data=s}catch(e){}},
 save(){try{localStorage.setItem('tr-champ',JSON.stringify(this.data))}catch(e){}},
 add(order){if(this.data.round>=this.ROUNDS)this.data=this.fresh();order.forEach((e,i)=>this.data.pts[e.driver.id]+=this.POINTS[i]||0);this.data.round++;this.save()},
 reset(){this.data=this.fresh();this.save()},
 drivers(){return[...DRIVERS].sort((a,b)=>this.data.pts[b.id]-this.data.pts[a.id])},
 teams(){return TEAMS.map(t=>({t,pts:DRIVERS.filter(d=>d.team===t).reduce((s,d)=>s+this.data.pts[d.id],0)})).sort((a,b)=>b.pts-a.pts)}};

