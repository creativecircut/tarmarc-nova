'use strict';
const PERSONAS={ // aggression, consistency, defending, profile
 Aggressive:[.9,.65,.5,'Brakes late and goes for every gap.'],Smooth:[.4,.95,.3,'Tidy lines and very few mistakes.'],
 Defender:[.5,.8,1,'Covers the line when you close in.'],Charger:[.8,.75,.2,'Always attacking the car ahead.'],
 Tactician:[.55,.9,.6,'Patient, then decisive.'],Wildcard:[1,.4,.4,'Brilliant one lap, ragged the next.']};
// name, colour, accent, [accel, top, braking, downforce, handling], [nose, pod width, wing width, fin], drivers
const TEAMS=[
['Apex Vortex','#e32636','#ffffff',[95,92,91,90,92],[1.4,1.6,2,.5],[['Leo Marant',4,96,'Aggressive'],['Ishan Rao',17,91,'Tactician']]],
['Nimbus GP','#1677ff','#c8f000',[91,95,89,88,90],[1.9,1.35,1.8,.3],[['Kai Brenner',9,94,'Smooth'],['Mateo Silva',23,87,'Charger']]],
['Solaris Motorsport','#ffb000','#1a1a1a',[92,90,94,91,89],[1.2,1.8,2.2,.6],[['Nia Okafor',11,93,'Charger'],['Dario Conti',55,88,'Defender']]],
['Verdant Racing','#0f9d6b','#f4f7fb',[87,88,90,95,93],[1.5,1.5,2.3,.7],[['Elin Solberg',7,92,'Tactician'],['Ravi Menon',33,86,'Smooth']]],
['Obsidian Works','#2b2f38','#d4af37',[90,93,87,89,88],[2.1,1.2,1.7,.45],[['Viktor Hale',2,91,'Defender'],['Yuki Arata',88,85,'Wildcard']]],
['Polar Dynamics','#e8eef5','#008aa8',[88,89,93,90,87],[1.3,1.95,1.9,.25],[['Freya Lindqvist',6,90,'Smooth'],['Omar Haddad',21,84,'Aggressive']]],
['Ember Falcon','#ff5e1a','#2b1a5e',[93,87,86,85,90],[1.7,1.4,2.1,.8],[['Jax Mercer',13,89,'Wildcard'],['Lucía Ferrer',29,86,'Charger']]],
['Violet Arc','#7a3fe0','#ff9ad5',[85,86,88,91,91],[1.6,1.7,1.75,.55],[['Theo Laurent',5,88,'Tactician'],['Priya Nair',41,85,'Smooth']]],
['Monsoon Speedworks','#0a8f9c','#ffd23f',[86,85,87,87,92],[1.25,1.3,2.25,.4],[['Kabir Sethi',8,89,'Charger'],['Hana Park',64,82,'Defender']]],
['Kestrel Engineering','#7a1f2b','#9fd3ff',[83,90,84,83,85],[2.3,1.45,1.95,.35],[['Anders Voss',3,85,'Defender'],['Zara Quinn',77,83,'Aggressive']]],
['Neon Lynx','#ff2e88','#14f1d9',[84,83,82,84,86],[1.8,1.85,1.65,.9],[['Rio Tanaka',10,84,'Wildcard'],['Sam Okoye',99,80,'Tactician']]]
].map(([name,c1,c2,r,design,d],id)=>({id,name,c1,c2,r,design,drivers:d}));
const DRIVERS=TEAMS.flatMap(t=>t.drivers.map(([name,num,skill,persona])=>({name,num,skill,persona,team:t}))).map((d,id)=>Object.assign(d,{id}));
const perf=t=>{const [a,s,b,d,h]=t.r.map(v=>v-89);return{acc:1+a*.006,top:1+s*.0015,brk:1+b*.008,df:1+d*.008,han:1+h*.005}};
const SHAPES=['50,4 96,94 4,94','4,28 96,28 50,98','50,2 98,50 50,98 2,50','8,8 92,8 92,92 8,92','27,6 73,6 98,50 73,94 27,94 2,50','30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30','50,2 98,38 80,96 20,96 2,38','4,10 96,10 82,80 50,98 18,80','20,8 98,8 80,92 2,92','50,2 66,32 98,36 80,66 82,96 50,86 18,96 20,66 2,36 34,32','4,4 50,22 96,4 84,70 50,98 16,70'];
const logo=t=>`<svg viewBox="0 0 100 100" width="44" height="44" aria-label="${t.name} logo"><polygon points="${SHAPES[t.id]}" fill="${t.c1}" stroke="${t.c2}" stroke-width="7"/><text x="50" y="68" text-anchor="middle" font-size="34" font-weight="800" fill="${t.c2}">${t.name.split(' ').map(w=>w[0]).join('')}</text></svg>`;
