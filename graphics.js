'use strict';
/* ---------- Graphics settings, lighting, weather, effects, cameras, post-processing ---------- */
const OPTIONS=`preset|Quality preset|low:Low,medium:Medium,high:High,ultra:Ultra,custom:Custom
gfx|Resolution|0.6:60%,0.8:80%,1:100%,1.5:150%
shadow|Shadow quality|0:Off,1024:Medium,2048:High,4096:Ultra
aniso|Texture quality|1:Low,4:Medium,16:High
aa|Anti-aliasing|0:Off,1:Edge smoothing
reflect|Reflections|0:Off,1:On
ao|Contact ambient occlusion|0:Off,1:On
bloom|Bloom|0:Off,1:On
blur|Motion blur|0:Off,1:On
fx|Effects quality|0.3:Low,0.6:Medium,1:High
crowd|Crowd density|0.15:Low,0.5:Medium,1:High
veg|Vegetation|0.2:Low,0.5:Medium,1:High
dist|Draw distance|450:Short,800:Medium,1400:Far,2000:Maximum
drs|Dynamic resolution|0:Off,1:On
fps|Frame limit (VSync is set by the browser)|0:Display rate,60:60 fps,30:30 fps
weather|Weather|dry:Dry,rain:Rain,dynamic:Changing`.split('\n').map(l=>l.split('|'));
const KEYS='gfx shadow aniso aa reflect ao bloom blur fx crowd veg dist drs'.split(' ');
const PRESETS=Object.fromEntries(Object.entries({low:'0.6 0 1 0 0 1 0 0 0.3 0.15 0.2 450 1',medium:'0.8 1024 4 1 1 1 0 0 0.6 0.5 0.5 800 1',high:'1 2048 16 1 1 1 1 1 1 0.5 1 1400 1',ultra:'1.5 4096 16 1 1 1 1 1 1 1 1 2000 0'}).map(([n,v])=>[n,Object.fromEntries(v.split(' ').map((x,i)=>[KEYS[i],x]))]));
Object.assign(Settings,{preset:'',aniso:'4',aa:'1',reflect:'1',ao:'1',bloom:'0',blur:'0',fx:'0.6',crowd:'0.5',veg:'0.5',dist:'800',drs:'1',shadow:'1024',fps:'0',weather:'dry'});
const Weather={wet:0,rain:0,grip:1,mode:'',timer:0,target:0,
 update(dt){const m=Settings.weather;
  if(m!==this.mode){this.mode=m;this.timer=20;this.target=m==='rain'?1:0;if(m!=='dynamic')this.wet=this.rain=this.target}
  if(m==='dynamic'&&Game.state==='race'&&(this.timer-=dt)<0){this.target=1-this.target;this.timer=35}
  this.rain+=clamp(this.target-this.rain,-dt/6,dt/6);this.wet+=clamp(this.target-this.wet,-dt/20,dt/10);this.grip=1-.28*this.wet}};
const skyMaterial=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{cover:{value:.3},time:{value:0}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform float cover,time;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
 float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 n=normalize(d);float y=max(n.y,0.),s=max(dot(n,normalize(vec3(.5,.6,.35))),0.);
 vec3 c=mix(vec3(.76,.83,.91),vec3(.2,.43,.78),pow(y,.5))+vec3(1.,.82,.55)*(pow(s,900.)*3.+pow(s,8.)*.2)*(1.-cover);
 vec2 p=n.xz/(y+.18)*2.+time*.015;float q=ns(p)*.6+ns(p*3.1)*.28+ns(p*8.)*.12;
 c=mix(c,vec3(.96-cover*.4),smoothstep(.85-cover*.7,1.,q)*smoothstep(0.,.15,y));
 gl_FragColor=vec4(pow(mix(c,vec3(.4,.44,.5),cover*cover*.85),vec3(2.2)),1.);
 #include <encodings_fragment>
}`});
const POST=`uniform sampler2D t;uniform vec2 px;uniform float bloom,aa,blur,drops,time;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){vec2 uv=v;
 if(drops>0.){vec2 g=uv*vec2(17.,10.),id=floor(g),f=fract(g)-.5;float r=h(id+floor(time*.8+h(id)*7.));if(r<drops*.14&&length(f)<.2)uv-=f*.045;}
 vec2 d=uv-.5;vec3 c=texture2D(t,uv).rgb;
 if(aa>0.){vec3 n=(texture2D(t,uv+vec2(px.x,0)).rgb+texture2D(t,uv-vec2(px.x,0)).rgb+texture2D(t,uv+vec2(0,px.y)).rgb+texture2D(t,uv-vec2(0,px.y)).rgb)*.25;c=mix(c,n,smoothstep(.08,.3,length(n-c))*.6);}
 if(blur>0.){vec3 s=c;for(int i=1;i<6;i++)s+=texture2D(t,uv-d*dot(d,d)*blur*float(i)*.03).rgb;c=s/6.;}
 if(bloom>0.){vec3 b=vec3(0);for(int i=0;i<3;i++){float l=2.+float(i);vec2 o=px*pow(2.,l)*.6;
  b+=max(texture2D(t,uv+o,l).rgb-.78,0.)+max(texture2D(t,uv-o,l).rgb-.78,0.)+max(texture2D(t,uv+vec2(o.x,-o.y),l).rgb-.78,0.)+max(texture2D(t,uv+vec2(-o.x,o.y),l).rgb-.78,0.);}c+=b*.3;}
 c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12);c=(c-.5)*1.06+.5;c*=1.-dot(d,d)*.35;
 gl_FragColor=vec4(c,1.);}`;
function pool(scene,n,size,color,opacity,blending=THREE.NormalBlending){
 const pos=new Float32Array(n*3).fill(-999),vel=new Float32Array(n*3),life=new Float32Array(n),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const map=tex(32,(c)=>{const r=c.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=r;c.fillRect(0,0,32,32)});
 const pts=new THREE.Points(g,new THREE.PointsMaterial({size,color,map,opacity,transparent:true,depthWrite:false,blending}));pts.frustumCulled=false;scene.add(pts);let i=0;
 return{emit(x,y,z,s,up,t){const k=i++%n;pos.set([x+Math.random()-.5,y,z+Math.random()-.5],k*3);vel.set([(Math.random()-.5)*s,Math.random()*up,(Math.random()-.5)*s],k*3);life[k]=t},
  update(dt,grav){for(let k=0;k<n;k++){if(life[k]<=0)continue;life[k]-=dt;vel[k*3+1]-=grav*dt;for(let a=0;a<3;a++)pos[k*3+a]+=vel[k*3+a]*dt;if(life[k]<=0)pos[k*3+1]=-999}g.attributes.position.needsUpdate=true}}}
const Gfx={scale:1,time:0,acc:0,frames:0,towerT:0,key:'',
 mount(){const back=document.querySelector('#settings [data-act=back]');
  for(const [key,label,opts] of OPTIONS){const l=document.createElement('label');l.textContent=label;const s=document.createElement('select');s.dataset.set=key;
   for(const o of opts.split(',')){const [v,n]=o.split(':');s.add(new Option(n,v))}l.append(s);back.before(l)}
  const p=document.createElement('p');p.id='rec';back.before(p)},
 detect(){const gl=this.r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info'),name=e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'';
  const rec=/swiftshader|llvmpipe|HD Graphics|UHD Graphics [1-6]|Mali|Adreno/i.test(name)||navigator.hardwareConcurrency<=4?'low':/RTX|RX [5-9]\d{3}|Apple M/i.test(name)?'high':'medium';
  $('rec').textContent=`Recommended for this computer: ${rec}.`;return rec},
 init(){const r=this.r=Game.renderer,scene=Game.scene;r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.shadowMap.type=THREE.PCFSoftShadowMap;
  this.hemi=new THREE.HemisphereLight(0xcfe2ff,0x56603f,.3);this.sun=new THREE.DirectionalLight(0xfff0d8,2.2);
  const c=this.sun.shadow.camera;c.left=c.bottom=-45;c.right=c.top=45;c.far=220;this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.03;scene.add(this.hemi,this.sun,this.sun.target);
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),skyMaterial);this.sky.frustumCulled=false;scene.add(this.sky);scene.background=null;scene.fog=new THREE.Fog(0xbccbdc,120,800);
  const probe=new THREE.Scene();probe.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),skyMaterial));this.env=new THREE.PMREMGenerator(r).fromScene(probe).texture;
  this.rt=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true});this.rt.texture.encoding=THREE.sRGBEncoding;
  this.post=new THREE.ShaderMaterial({uniforms:{t:{value:this.rt.texture},px:{value:new THREE.Vector2()},bloom:{value:0},aa:{value:0},blur:{value:0},drops:{value:0},time:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:POST,depthTest:false});
  this.quad=new THREE.Scene();this.quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.post));this.ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const n=2500,rain=new Float32Array(n*6);for(let i=0;i<n;i++){const x=Math.random()*50-25,y=Math.random()*20-8,z=Math.random()*50-25;rain.set([x,y,z,x+.04,y+.7,z],i*6)}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rain,3));this.drops=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xcfe0f5,transparent:true,opacity:.45}));this.drops.frustumCulled=false;scene.add(this.drops);
  this.spray=pool(scene,700,2.2,0xdfe8f2,.22);this.smoke=pool(scene,200,1.6,0xb9b2a6,.3);this.spark=pool(scene,160,.16,0xffa629,1,THREE.AdditiveBlending);
  const tower=document.createElement('div');tower.id='tower';tower.className='box';$('hud').append(tower);
  const rec=this.detect();if(!PRESETS[Settings.preset]&&Settings.preset!=='custom')this.use(rec)},
 use(name){Settings.preset=name;Object.assign(Settings,PRESETS[name])},
 bind(){document.querySelectorAll('[data-set]').forEach(el=>{const k=el.dataset.set;if(k!=='preset'&&!KEYS.includes(k))return;
   el.onchange=()=>{if(k==='preset'){if(PRESETS[el.value])this.use(el.value);else Settings.preset='custom'}else{Settings[k]=el.value;Settings.preset='custom'}this.scale=1;UI.refresh()}})},
 apply(){const r=this.r,s=Settings,w=innerWidth,h=innerHeight,cam=Game.camera,sh=+s.shadow;
  r.setPixelRatio(+s.gfx*this.scale);r.setSize(w,h);const v=r.getDrawingBufferSize(new THREE.Vector2());this.rt.setSize(v.x,v.y);this.post.uniforms.px.value.set(1/v.x,1/v.y);
  cam.aspect=w/h;cam.far=+s.dist;cam.updateProjectionMatrix();this.sky.scale.setScalar(+s.dist*.9);
  r.shadowMap.enabled=sh>0;this.sun.castShadow=sh>0;if(sh&&this.sun.shadow.mapSize.x!==sh){this.sun.shadow.mapSize.set(sh,sh);if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null}}
  Game.scene.environment=+s.reflect?this.env:null;MAT.ao.visible=!!+s.ao;
  Track.crowd.count=Math.floor(Track.crowd.userData.max*s.crowd);Track.trees.count=Math.floor(Track.trees.userData.max*s.veg);
  for(const t of [...Track.textures,weave]){const a=Math.min(+s.aniso,r.capabilities.getMaxAnisotropy());if(t.anisotropy!==a){t.anisotropy=a;t.minFilter=a>1?THREE.LinearMipmapLinearFilter:THREE.LinearMipmapNearestFilter;t.needsUpdate=true}}
  const key=s.shadow+s.reflect;if(key!==this.key){this.key=key;Game.scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}},
 camera(cam,at,s,c){const m=Settings.cam,right=(v,d)=>v.add(new THREE.Vector3(-c*d,0,s*d));
  if(Game.state==='race'&&Race.count>0){const k=clamp(Race.count/3,0,1);cam.position.copy(right(at(8.5-k*14,3.4+k*7),k*11));cam.lookAt(at(-5*(1-k),.8));return true}
  if(m==='3'){cam.position.copy(right(at(.05,1.22),Math.sin(this.time*7)*.008));cam.lookAt(at(-10,.95))}
  else if(m==='4'){cam.position.copy(right(at(-.2,.85),1.75));cam.lookAt(right(at(-6,.55),.7))}
  else if(m==='5'){const i=(Math.floor(Car.idx/40)*40+30)%Track.N,p=Track.pts[i],n=Track.nor[i];cam.position.set(p.x+n.x*13,6,p.z+n.z*13);cam.lookAt(Car.x,.6,Car.z)}
  else return false;return true},
 effects(dt,c){const wet=Weather.wet,fx=+Settings.fx,cam=Game.camera.position,v=Math.abs(Car.f||0),s=Math.sin(Car.h),co=Math.cos(Car.h),bx=Car.x-s*2,bz=Car.z-co*2,chance=p=>Math.random()<p*fx;
  if(Game.state==='race'){
   if(wet>.3&&v>18&&chance(1))this.spray.emit(bx,.5,bz,5,3,.6);
   for(const a of AI.cars){const near=(a.x-cam.x)**2+(a.z-cam.z)**2<8100;a.m.wheels.forEach(w=>{w.children[1].visible=near;w.children[0].children[1].visible=near});
    if(near&&wet>.3&&a.v>18&&chance(.35))this.spray.emit(a.x-Math.sin(a.h)*2,.5,a.z-Math.cos(a.h)*2,5,3,.6)}
   const kerb=Math.abs(Car.d)>Track.W/2-.6&&v>20;
   if(wet<.5&&v>25&&(c.brake>.5||Math.abs(Car.steer)>.75)&&chance(.6))this.smoke.emit(bx,.3,bz,2,1.5,.7);
   if(Car.off&&v>8&&chance(.8))this.smoke.emit(bx,.3,bz,4,2.5,.8);
   if((kerb&&v>45&&wet<.5&&chance(.5))||Car.hit>.25)for(let i=0;i<3;i++)this.spark.emit(bx,.2,bz,10,4,.35);
   const shake=(Car.hit||0)*.25+(kerb?.025:0);Game.camera.position.x+=(Math.random()-.5)*shake;Game.camera.position.y+=(Math.random()-.5)*shake}
  Car.hit=Math.max(0,(Car.hit||0)-dt*2);
  const heat=Game.state==='race'&&c.brake>0&&v>20?1:0;this.disc.emissiveIntensity+=(heat-this.disc.emissiveIntensity)*Math.min(1,dt*(heat?5:1.5));
  const wheel=Car.body.getObjectByName('steer');if(wheel)wheel.rotation.z=(Car.steer||0)*1.7;
  this.spray.update(dt,3);this.smoke.update(dt,-.5);this.spark.update(dt,14)},
 tower(dt){if((this.towerT-=dt)>0)return;this.towerT=.4;const o=AI.order(),lead=o[0];
  $('tower').innerHTML=`<b>Lap ${Math.min(Race.lap,Race.laps)}/${Race.laps}</b>`+o.map((e,i)=>`<span class="${e.driver===Race.driver?'me':''}" style="border-color:${e.driver.team.c1}">${i+1} ${e.driver.name.split(' ').pop().slice(0,3).toUpperCase()}<i>${i?'+'+Math.max(0,(lead.prog-e.prog)*Track.L).toFixed(0)+' m':'Leader'}</i></span>`).join('')},
 render(dt,c){const r=this.r,scene=Game.scene,cam=Game.camera,w=Weather;this.time+=dt;w.update(dt);
  Track.road.roughness=.92-.62*w.wet;Track.road.metalness=.35*w.wet;Track.road.color.setScalar(1-.45*w.wet);
  const puddle=w.wet>.35?Track.puddles:null;if(Track.road.roughnessMap!==puddle){Track.road.roughnessMap=puddle;Track.road.needsUpdate=true}
  skyMaterial.uniforms.cover.value=.3+.65*w.rain;skyMaterial.uniforms.time.value=this.time;
  this.sun.intensity=2.2-1.7*w.rain;this.hemi.intensity=.3+.25*w.rain;r.toneMappingExposure=.85-.05*w.rain;
  scene.fog.color.set(0xbccbdc).lerp(new THREE.Color(0x737f8d),w.rain);scene.fog.far=+Settings.dist*(1-.5*w.rain);scene.fog.near=120-80*w.rain;
  this.sun.target.position.set(Car.x,0,Car.z);this.sun.position.set(Car.x+50,60,Car.z+35);this.sky.position.copy(cam.position);
  const fov=Settings.cam==='5'&&Game.state==='race'&&Race.count<=0?40:62+Math.min(Math.abs(Car.f||0),90)*.12;if(Math.abs(cam.fov-fov)>.1){cam.fov=fov;cam.updateProjectionMatrix()}
  this.effects(dt,c);
  const d=this.drops,p=d.geometry.attributes.position;d.visible=w.rain>.05;
  if(d.visible){d.position.copy(cam.position);const count=Math.floor(2500*w.rain*Settings.fx)*2;d.geometry.setDrawRange(0,count);for(let i=0;i<count;i+=2){let y=p.getY(i)-22*dt;if(y<-8)y+=20;p.setY(i,y);p.setY(i+1,y+.7)}p.needsUpdate=true}
  if(Game.state==='race')this.tower(dt);
  const u=this.post.uniforms;u.bloom.value=+Settings.bloom;u.aa.value=+Settings.aa;u.blur.value=+Settings.blur*clamp((Math.abs(Car.f||0)-35)/45,0,1)*(Game.state==='race'?1:0);u.drops.value=+Settings.fx>.5?w.rain:0;u.time.value=this.time;
  if(u.bloom.value||u.aa.value||u.blur.value||u.drops.value){r.setRenderTarget(this.rt);r.render(scene,cam);r.setRenderTarget(null);r.render(this.quad,this.ortho)}else r.render(scene,cam);
  // dynamic resolution
  this.acc+=dt;if(++this.frames>=45){const f=this.frames/this.acc,target=+Settings.fps===30?27:45;this.acc=this.frames=0;
   if(+Settings.drs&&Game.state==='race'){const s=clamp(this.scale+(f<target?-.1:f>target+12?.1:0),.6,1);if(s!==this.scale){this.scale=s;this.apply()}}}}};
Gfx.disc=new THREE.MeshStandardMaterial({color:0x2a2a2a,emissive:0xff4a0a,emissiveIntensity:0,metalness:.6,roughness:.4});
