'use strict';
/* ---------- Menus ---------- */
const UI={back:'menu',
 show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));
  $('hud').style.display=['race','paused'].includes(Game.state)?'block':'none';
  const b=id&&document.querySelector(`#${id} button,#${id} select`);if(b)b.focus();else document.activeElement.blur()},
 refresh(){document.querySelectorAll('[data-set]').forEach(el=>el.value=Settings[el.dataset.set]);
  Car.skin();Game.resize();Settings.save()},
 init(){document.querySelectorAll('[data-set]').forEach(el=>el.onchange=()=>{Settings[el.dataset.set]=el.value;this.refresh()});
  const acts={race:()=>Game.race(),resume:()=>Game.resume(),menu:()=>Game.menu(),
   teams:()=>{Game.state='garage';this.back='menu';Roster.teams();this.show('teams')},
   pickTeam:()=>{Roster.teams();this.show('teams')},
   standings:()=>{Game.state='garage';this.back='menu';Roster.standings();this.show('standings')},
   newSeason:()=>{Champ.reset();Roster.standings()},
   garage:()=>{Game.state='garage';this.back='menu';this.show('garage')},
   settings:()=>{this.back=Game.state==='paused'?'pause':'menu';this.show('settings')},
   back:()=>{if(this.back==='menu')Game.menu();else this.show('pause')}};
  document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>acts[b.dataset.act]());this.refresh()}};

