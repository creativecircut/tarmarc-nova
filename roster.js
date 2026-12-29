'use strict';
/* ---------- Team, driver and standings screens ---------- */
const Roster={
 card(parent,html,colour,on,selected){const b=document.createElement('button');b.className='card';b.style.borderColor=colour;b.innerHTML=html;b.setAttribute('aria-pressed',selected);b.onclick=on;parent.append(b);return b},
 pick(id){Settings.driver=String(id);Settings.livery='team';UI.refresh()},
 current(){return DRIVERS[+Settings.driver]},
 teams(){const g=$('teamList');g.innerHTML='';
  TEAMS.forEach(t=>this.card(g,`${logo(t)}<b>${t.name}</b><br>${t.drivers.map(d=>d[0]).join(', ')}`,t.c1,()=>{this.pick(t.id*2);this.drivers();UI.show('drivers')},this.current().team===t))},
 drivers(){const me=this.current(),t=me.team,g=$('driverList');g.innerHTML='';
  $('teamName').innerHTML=logo(t)+' '+t.name;
  DRIVERS.filter(d=>d.team===t).forEach(d=>this.card(g,`<b>#${d.num} ${d.name}</b><br>${d.persona}, skill ${d.skill}`,t.c1,()=>{this.pick(d.id);this.drivers();g.querySelector('[aria-pressed=true]').focus()},d===me));
  const [aggr,cons,,text]=PERSONAS[me.persona],place=Champ.drivers().indexOf(me)+1;
  $('profile').innerHTML=`<p><b>${me.name}</b>: ${text}<br>Aggression ${aggr*100|0}, consistency ${cons*100|0}. ${Champ.data.pts[me.id]} points, P${place} in the standings.</p>`+
   ['Acceleration','Top speed','Braking','Downforce','Handling'].map((n,i)=>`<span class="stat">${n} ${t.r[i]}<i style="width:${t.r[i]}%"></i></span>`).join('')},
 row(cells,mine){return`<tr class="${mine?'me':''}">${cells.map(c=>`<td>${c}</td>`).join('')}</tr>`},
 standings(){const me=this.current(),r=Champ.data.round,teams=Champ.teams();
  $('season').textContent=r>=Champ.ROUNDS?`Season complete. Champions: ${teams[0].t.name} and ${Champ.drivers()[0].name}. Your next race starts a new season.`:`${r} of ${Champ.ROUNDS} rounds raced.`;
  $('tables').innerHTML='<h3>Constructors championship</h3><table>'+teams.map((e,i)=>this.row([i+1,e.t.name,e.pts],e.t===me.team)).join('')+
   '</table><h3>Drivers championship</h3><table>'+Champ.drivers().map((d,i)=>this.row([i+1,d.name,d.team.name,Champ.data.pts[d.id]],d===me)).join('')+'</table>'}};

