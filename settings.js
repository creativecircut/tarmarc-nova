'use strict';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- Settings ---------- */
const Settings={livery:'team',driver:'0',diff:'0.88',wing:'1',laps:'3',box:'auto',sens:'1',cam:'0',gfx:'0.6',
 load(){try{Object.assign(this,JSON.parse(localStorage.getItem('tr-settings')||'{}'))}catch(e){}},
 save(){try{localStorage.setItem('tr-settings',JSON.stringify(this))}catch(e){}}};

