'use strict';
/* ---------- Circuit and trackside environment ---------- */
const tex=(s,draw,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=c.height=s;draw(c.getContext('2d'),s);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.encoding=THREE.sRGBEncoding;return t};
const lin=c=>new THREE.Color(c).convertSRGBToLinear();
const std=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:lin(c),roughness:.85},o));
const speckle=(base,n,cols)=>(g,s)=>{g.fillStyle=base;g.fillRect(0,0,s,s);for(let i=0;i<n;i++){g.fillStyle=cols[i%cols.length];g.fillRect(Math.random()*s,Math.random()*s,2,2)}};
const Track={N:500,W:15,WALL:15,textures:[],
 build(scene){
  const curve=new THREE.CatmullRomCurve3([[0,0],[0,150],[40,220],[130,230],[180,170],[130,100],[170,30],[250,0],[240,-90],[140,-130],[40,-110]].map(p=>new THREE.Vector3(p[0]*1.6,0,p[1]*1.6)),true);
  const N=this.N,h=this.W/2;this.L=curve.getLength()/N;this.pts=curve.getSpacedPoints(N).slice(0,N);
  this.nor=this.pts.map((p,i)=>{const a=this.pts[(i+1)%N],b=this.pts[(i+N-1)%N];return new THREE.Vector3(-(a.z-b.z),0,a.x-b.x).normalize()});
  const turn=this.pts.map((p,i)=>{const e=this.heading((i+2)%N)-this.heading((i+N-2)%N);return Math.atan2(Math.sin(e),Math.cos(e))/(4*this.L)});this.curv=turn.map(Math.abs);
  const add=(geo,mat,x=0,y=0,z=0,ry=0,cast=false)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m};
  const map=(...a)=>{const t=tex(...a);this.textures.push(t);return t};
  const ribbon=(o1,o2,y1,y2,mat,color,when)=>{const v=[],uv=[],c=[],idx=[];
   for(let i=0;i<=N;i++){const k=i%N,p=this.pts[k],n=this.nor[k],col=lin(color?color(i):0xffffff);
    v.push(p.x+n.x*o1,y1,p.z+n.z*o1,p.x+n.x*o2,y2,p.z+n.z*o2);uv.push(0,i*this.L/8,1,i*this.L/8);c.push(col.r,col.g,col.b,col.r,col.g,col.b);
    if(i<N&&(!when||when(k))){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals();
   mat.side=THREE.DoubleSide;mat.vertexColors=true;return add(g,mat)};
  this.road=std('#ffffff',{map:map(256,speckle('#474b52',9000,['#2e3137','#62666d','#3b3f45']),2,1)});
  this.puddles=tex(256,(g,s)=>{g.fillStyle='#fff';g.fillRect(0,0,s,s);g.fillStyle='rgba(0,12,0,.8)';for(let i=0;i<22;i++){g.beginPath();g.ellipse(Math.random()*s,Math.random()*s,6+Math.random()*22,4+Math.random()*12,Math.random()*3,0,7);g.fill()}},1,.35);this.puddles.encoding=THREE.LinearEncoding;
  ribbon(-h,h,.02,.02,this.road);
  const gravel=std('#ffffff',{map:map(128,speckle('#b7a27a',2500,['#8f7b58','#d6c49b']),3,2)});
  for(const s of [-1,1]){
   ribbon(s*(h-.55),s*(h-.3),.03,.03,std('#ffffff',{roughness:.5}));
   ribbon(s*h,s*(h+1.4),.03,.09,std('#ffffff',{roughness:.55}),i=>(i>>1)%2?0xd5202f:0xf1f3f6);
   ribbon(s*(h+1.6),s*14,.01,.01,gravel,null,i=>turn[i]*s>.009);
   ribbon(s*16,s*16,0,1.2,std('#ffffff',{roughness:.4,metalness:.3}),i=>(i>>3)%2?0x24406b:0xc9d1dc);
   ribbon(s*16.05,s*16.05,2.7,2.85,std('#8a929e',{metalness:.8,roughness:.4}))}
  add(new THREE.PlaneGeometry(3000,3000).rotateX(-Math.PI/2),std('#ffffff',{map:map(128,speckle('#3f7f3a',3000,['#356d31','#4d9144','#5b8a3c']),250,250)}),0,-.06,0);
  const at=(i,d)=>{const p=this.pts[(i+N)%N],n=this.nor[(i+N)%N];return[p.x+n.x*d,p.z+n.z*d]};
  const clear=(x,z,r)=>this.pts.every(p=>(p.x-x)**2+(p.z-z)**2>r*r);
  add(new THREE.BoxGeometry(this.W,.02,1.6),std('#ffffff'),this.pts[0].x,.045,this.pts[0].z,this.heading(0));
  // start gantry
  const steel=std('#2a3342',{metalness:.7,roughness:.35});
  for(const s of [-1,1]){const [x,z]=at(2,s*16);add(new THREE.BoxGeometry(.6,8,.6),steel,x,4,z,0,true)}
  add(new THREE.BoxGeometry(33,1.4,.8),steel,this.pts[2].x,7.6,this.pts[2].z,this.heading(2),true);
  // fictional advertising boards
  const ads=[['KESTREL AIR','#0d2a52'],['VOLTA CELLS','#d98b00'],['NOVA BANK','#8a1030'],['ORBIT TYRES','#111111'],['ZEPHYR','#00706a']].map(([t,bg])=>std('#ffffff',{side:THREE.DoubleSide,roughness:.5,map:map(256,(g,s)=>{g.fillStyle=bg;g.fillRect(0,0,s,s);g.fillStyle='#fff';g.font='italic 800 34px sans-serif';g.textAlign='center';g.save();g.scale(1,3.2);g.fillText(t,s/2,52,s-12);g.restore()})}));
  for(let i=12,k=0;i<N;i+=17,k++){const s=k%2?1:-1,[x,z]=at(i,s*15.8);add(new THREE.PlaneGeometry(9,1.1),ads[k%5],x,.65,z,this.heading(i)-s*Math.PI/2)}
  // pit building and paddock
  const glass=std('#9fb4cc',{metalness:.9,roughness:.12}),white=std('#dfe3ea',{roughness:.6}),red=std('#b51e2d',{roughness:.5});
  for(let i=-30;i<=40;i+=5){const [x,z]=at(i,27),a=this.heading((i+N)%N);if(!clear(x,z,22))continue;
   add(new THREE.BoxGeometry(8,6,this.L*5-.6),white,x,3,z,a,true);add(new THREE.BoxGeometry(8.2,1.8,this.L*5-1.6),glass,x,4.4,z,a);add(new THREE.BoxGeometry(10,.4,this.L*5),red,x,6.3,z,a,true);
   const [px,pz]=at(i,42);if(i%10===0&&clear(px,pz,22))add(new THREE.BoxGeometry(7,4,9),i%20?glass:red,px,2,pz,a,true)}
  // grandstands with instanced crowd
  const seats=[],concrete=std('#8b919c');
  for(const start of [-24,-12,0,12,24,118,130,296,308,400]){const i=(start+N)%N,a=this.heading(i);
   const side=[-1,1].find(s=>[20,25,30].every(d=>clear(...at(i,s*d),18.5))&&!(s>0&&start>=-30&&start<=40));if(!side)continue;
   for(let r=0;r<5;r++){const [x,z]=at(i,side*(20+r*1.8));add(new THREE.BoxGeometry(1.8,1+r,18),concrete,x,(1+r)/2,z,a,true);
    for(let k=0;k<30;k++){const o=(Math.random()-.5)*17;seats.push([x+Math.sin(a)*o,1.4+r,z+Math.cos(a)*o])}}
   const [x,z]=at(i,side*25);add(new THREE.BoxGeometry(11,.3,19),red,x,9,z,a,true)}
  seats.sort(()=>Math.random()-.5);
  this.crowd=new THREE.InstancedMesh(new THREE.BoxGeometry(.4,.8,.4),std('#ffffff'),seats.length);const M=new THREE.Matrix4();
  seats.forEach((p,i)=>{this.crowd.setMatrixAt(i,M.makeTranslation(...p));this.crowd.setColorAt(i,lin(`hsl(${Math.random()*360|0},70%,${40+Math.random()*40|0}%)`))});this.crowd.userData.max=seats.length;scene.add(this.crowd);
  // trees
  this.trees=new THREE.InstancedMesh(new THREE.ConeGeometry(3,9,7),std('#ffffff',{flatShading:true}),800);
  let n=0;for(let i=0;i<9000&&n<800;i++){const x=-150+Math.random()*700,z=-360+Math.random()*890;
   if(clear(x,z,48)){const k=.6+Math.random()*.8;M.makeScale(k,k,k).setPosition(x,4.5*k,z);this.trees.setMatrixAt(n,M);this.trees.setColorAt(n++,lin(`hsl(${100+Math.random()*50|0},45%,${18+Math.random()*16|0}%)`))}}
  this.trees.userData.max=n;scene.add(this.trees);
 },
 heading(i){const a=this.pts[i],b=this.pts[(i+1)%this.N];return Math.atan2(b.x-a.x,b.z-a.z)},
 nearest(x,z){let best=0,d=1e12;this.pts.forEach((p,i)=>{const q=(p.x-x)**2+(p.z-z)**2;if(q<d){d=q;best=i}});return best}};
