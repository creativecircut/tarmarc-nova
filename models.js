'use strict';
/* ---------- Car builder: lofted bodywork, PBR materials, merged per material ---------- */
const weave=tex(64,(g,s)=>{g.fillStyle='#fff';g.fillRect(0,0,s,s);g.fillStyle='#999';for(let y=0;y<s;y+=4)for(let x=(y%8);x<s;x+=8)g.fillRect(x,y,4,4)},6,6);
const MAT={
 paint:new THREE.MeshPhysicalMaterial({vertexColors:true,metalness:.35,roughness:.3,clearcoat:1,clearcoatRoughness:.08}),
 carbon:new THREE.MeshStandardMaterial({vertexColors:true,map:weave,metalness:.45,roughness:.42}),
 metal:new THREE.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:.25}),
 rubber:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88}),
 disc:new THREE.MeshStandardMaterial({color:0x222222,metalness:.7,roughness:.4}),
 ao:new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(64,(g,s)=>{const r=g.createRadialGradient(32,32,6,32,32,32);r.addColorStop(0,'rgba(0,0,0,.75)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,s,s)})})};
function merge(parts,mat){const P=[],N=[],C=[],U=[],c=new THREE.Color();
 for(const [geo,col,x=0,y=0,z=0] of parts){const q=(geo.index?geo.toNonIndexed():geo.clone()).translate(x,y,z),a=q.attributes.position;
  P.push(...a.array);N.push(...q.attributes.normal.array);U.push(...q.attributes.uv.array);
  for(let i=0;i<a.count;i++){c.set(typeof col==='function'?col(a.getX(i),a.getY(i),a.getZ(i)):col).convertSRGBToLinear();C.push(c.r,c.g,c.b)}}
 const g=new THREE.BufferGeometry();[['position',P,3],['normal',N,3],['color',C,3],['uv',U,2]].forEach(([k,a,s])=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,s)));
 const m=new THREE.Mesh(g,mat);m.castShadow=true;return m}
// smooth body section: list of [z, half width, bottom, top]
function loft(list){const n=24,P=[],U=[],I=[],secs=[];
 list.slice(1).forEach((b,i)=>{const a=list[i];for(let t=0;t<4;t++)secs.push(a.map((v,k)=>v+(b[k]-v)*t/4))});secs.push(list[list.length-1]);
 const e=v=>Math.sign(v)*Math.abs(v)**.65;
 secs.forEach(([z,w,y0,y1],s)=>{for(let k=0;k<=n;k++){const a=k/n*Math.PI*2;P.push(w*e(Math.cos(a)),(y0+y1)/2+(y1-y0)/2*e(Math.sin(a)),z);U.push(k/n,s/8)}});
 for(let s=0;s<secs.length-1;s++)for(let k=0;k<n;k++){const a=s*(n+1)+k,b=a+n+1;I.push(a,a+1,b,a+1,b+1,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
function decal(text,w,h,fg,bg){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');
 if(bg){g.fillStyle=bg;g.fillRect(64,0,128,64)}g.fillStyle=fg;g.font='italic 800 40px sans-serif';g.textAlign='center';g.fillText(text,128,46,250);
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.3}))}
const modelCache={}; // geometry is built once per car, then shared by clones
function carModel(team,num,main=team.c1){
 const key=num+main,g=(modelCache[key]||(modelCache[key]=buildCar(team,num,main))).clone();
 return{group:g,body:g.children[0],wheels:g.children.slice(1)}}
function buildCar(team,num,main){
 const [nose,pod,wing,fin]=team.design,c2=team.c2,k='#17191e',v=team.id%4,second=team.drivers[1][1]===num;
 const box=(w,h,l,c,x,y,z,tilt=0)=>[new THREE.BoxGeometry(w,h,l).rotateX(tilt),c,x,y,z];
 const livery=(x,y,z)=>(v===0?Math.abs(x)<.13:v===1?y<.45:v===2?z>2.1||z<-1.6:(z*1.2+Math.abs(x)*3+9)%2.4<.55)?c2:main;
 const paint=[[loft([[-1.6,.2,.3,.68],[-.8,.38,.26,.76],[.2,.36,.3,.78],[.9,.3,.34,.76],[1.5,.22,.36,.68],[1.4+nose,.06,.34,.46]]),livery],
  [loft([[-2,.05,.52,.7],[-1.4,.18,.6,.95],[-.7,.24,.65,1.2],[-.35,.13,.75,1.18],[-.25,.02,.9,1]]),livery],
  box(.04,fin*.55,.85,c2,0,1.02+fin*.2,-1.35),box(.3,.06,.1,second?'#ffd400':'#111111',0,1.25,-.5),
  [new THREE.SphereGeometry(.17,14,10),`hsl(${num*47%360},85%,55%)`,0,.91,.02],box(.3,.06,.04,'#0b0d12',0,.92,.19)];
 const carbon=[box(pod+.3,.05,3.1,k,0,.2,-.25),box(pod,.16,.45,k,0,.27,-1.9,-.3),box(wing,.035,.42,k,0,.18,1.45+nose),
  box(.5,.06,.95,'#08090b',0,.775,.2),[new THREE.TorusGeometry(.42,.05,6,20,Math.PI).rotateX(Math.PI/2),k,0,1.07,.05],box(.07,.34,.09,k,0,.92,.47,.25),box(.1,.55,.3,k,0,.85,-2)];
 for(const s of [-1,1]){
  paint.push([loft([[-1.55,.08,.3,.46],[-.6,.27,.24,.66],[.35,.3,.28,.73],[.62,.22,.46,.7]]).translate(s*pod*.36,0,0),livery],
   box(wing*.46,.03,.2,c2,s*wing*.26,.26,1.33+nose,-.3),box(wing*.42,.03,.15,main,s*wing*.28,.34,1.2+nose,-.5),
   box(.045,.3,.65,main,s*wing/2,.3,1.38+nose),box(.05,.62,.68,c2,s*wing*.43,1.06,-2.05),box(.22,.12,.08,main,s*.56,.9,.62));
  carbon.push(box(.24,.025,.05,k,s*.42,.85,.63),box(.3,.03,.05,k,s*.3,1.06,.05),
   box(.62,.035,.07,k,s*.62,.56,1.7),box(.62,.035,.07,k,s*.62,.38,1.55),box(.62,.035,.07,k,s*.62,.56,-1.4),box(.62,.035,.07,k,s*.62,.36,-1.58),box(.1,.3,.34,k,s*.76,.46,1.7))}
 paint.push(box(wing*.86,.05,.42,main,0,1.14,-2.05,-.18),box(wing*.86,.04,.24,c2,0,1.3,-2.22,-.45));
 const body=new THREE.Group();body.add(merge(paint,MAT.paint),merge(carbon,MAT.carbon),merge([[new THREE.CylinderGeometry(.1,.12,.35,12).rotateX(Math.PI/2),'#8f8778',0,.52,-2.05]],MAT.metal));
 const steer=merge([[new THREE.TorusGeometry(.14,.025,6,18),k],box(.22,.08,.03,'#2a2f38',0,0,0)],MAT.carbon);steer.position.set(0,.84,.46);steer.name='steer';body.add(steer);
 for(const s of [-1,1]){const d=decal(team.name.toUpperCase(),1.1,.27,c2);d.position.set(s*(pod*.36+.31),.5,-.15);d.rotation.y=s*Math.PI/2;body.add(d)}
 const tag=decal(num,1,.25,'#000',"#fff");tag.position.set(0,.72,1.75);tag.rotation.set(-Math.PI/2+.12,0,0);tag.scale.set(.7,1.2,1);body.add(tag);
 const ao=new THREE.Mesh(new THREE.PlaneGeometry(2.8,6).rotateX(-Math.PI/2),MAT.ao);ao.position.set(0,.05,.1);body.add(ao);
 const group=new THREE.Group();group.add(body);
 const profile=[[.27,-.21],[.4,-.235],[.45,-.2],[.465,-.1],[.465,.1],[.45,.2],[.4,.235],[.27,.21]].map(p=>new THREE.Vector2(...p));
 const tyre=new THREE.LatheGeometry(profile,24).rotateZ(Math.PI/2),band=new THREE.TorusGeometry(.36,.014,4,28).rotateY(Math.PI/2);
 [[-1,1.7],[1,1.7],[-1,-1.4],[1,-1.4]].forEach(([x,z])=>{const w=new THREE.Group(),spin=new THREE.Group(),rear=z<0?1.14:1;
  const rim=[[new THREE.CylinderGeometry(.27,.27,.4,20,1,true).rotateZ(Math.PI/2),'#70757f'],[new THREE.CylinderGeometry(.07,.07,.48,8).rotateZ(Math.PI/2),c2]];
  for(let i=0;i<3;i++)rim.push([new THREE.BoxGeometry(.42,.52,.05).rotateX(i*Math.PI/3),'#2c3038']);
  spin.add(merge([[tyre,'#1b1c1f'],[band,'#ffcf1a',.237,0,0],[band,'#ffcf1a',-.237,0,0]],MAT.rubber),merge(rim,MAT.metal));
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.04,20).rotateZ(Math.PI/2),MAT.disc);disc.position.x=-x*.25;
  w.add(spin,disc);w.scale.x=rear;w.position.set(x,.465,z);group.add(w)});
 return group}
