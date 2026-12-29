// Everything you SEE: renderer, sky, lights, textures, scenery, car models, quality levels
const $ = id => document.getElementById(id);
if (!window.THREE) { $('msg').textContent = 'Connect to the internet and reload'; throw Error('no three.js'); }
const T = THREE, LAPS = 3, N = 600, WIDTH = 14;

const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
document.body.prepend(renderer.domElement);
const scene = new T.Scene();
scene.fog = new T.Fog(0xbdd3e8, 250, 1500);
const camera = new T.PerspectiveCamera(65, 1, 0.3, 1500);

// Sky with sun and moving clouds (drawn by a tiny graphics-card program)
const sunDir = new T.Vector3(40, 60, 20).normalize();
const skyU = { t: { value: 0 }, c: { value: 1 }, s: { value: sunDir } };
const skyMat = new T.ShaderMaterial({ uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform float t,c; uniform vec3 s; varying vec3 v;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){ vec3 d=normalize(v); float y=max(d.y,0.0);
    vec3 col=mix(vec3(0.76,0.85,0.93),vec3(0.20,0.45,0.82),pow(y,0.55));
    vec2 p=d.xz/(y+0.18)*1.6+t*0.008;
    float f=0.5*n(p)+0.25*n(p*2.1)+0.15*n(p*4.3)+0.1*n(p*8.7);
    col=mix(col,vec3(1.0,0.98,0.95),c*smoothstep(0.5,0.75,f)*smoothstep(0.02,0.2,y));
    float a=max(dot(d,s),0.0); col+=vec3(1.0,0.85,0.55)*(pow(a,900.0)*2.0+pow(a,12.0)*0.18);
    gl_FragColor=vec4(col,1.0); }` });
const skyGeo = new T.SphereGeometry(900, 32, 16);
const sky = new T.Mesh(skyGeo, skyMat); sky.renderOrder = -1; scene.add(sky);

// Reflections: take a "photo" of the sky for shiny surfaces to mirror
const studio = new T.Scene();
studio.add(new T.Mesh(skyGeo, skyMat));
const floor = new T.Mesh(new T.CircleGeometry(800, 24), new T.MeshBasicMaterial({ color: 0x34452a }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -5; studio.add(floor);
scene.environment = new T.PMREMGenerator(renderer).fromScene(studio, 0, 0.1, 2000).texture;

scene.add(new T.HemisphereLight(0xcfe4ff, 0x4a5a32, 0.6));
const sun = new T.DirectionalLight(0xffe9c4, 2.6);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 250 });
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

const mat = (color, rough = 0.8, metal = 0) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
function mesh(geo, m, x = 0, y = 0, z = 0, parent = scene) {
  const o = new T.Mesh(geo, m); o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
// Many copies of one shape drawn in a single step (fast on phones)
function copies(geo, m, list, shadow = true) {
  const o = new T.InstancedMesh(geo, m, list.length), d = new T.Object3D(), col = new T.Color();
  list.forEach(([x, y, z, ry = 0, s = 1, color], i) => {
    d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.scale.set(s, s, s); d.updateMatrix(); o.setMatrixAt(i, d.matrix);
    if (color !== undefined) o.setColorAt(i, col.set(color));
  });
  o.userData = { total: list.length }; o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o;
}
let seed = 7;
const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// Textures painted by code, so there are no image files to download
function speckle(base, dots, repeat = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < dots; i++) {
    g.fillStyle = rand() < 0.5 ? `rgba(0,0,0,${rand() * 0.35})` : `rgba(255,255,230,${rand() * 0.22})`;
    const s = 1 + rand() * 3; g.fillRect(rand() * 512, rand() * 512, s, s);
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat, repeat); t.colorSpace = T.SRGBColorSpace; return t;
}

// Track: "Kestrel Bay"
const curve = new T.CatmullRomCurve3([[0,0],[0,160],[60,250],[170,230],[190,130],[120,70],[170,-10],[260,-60],[220,-160],[80,-170],[10,-110]]
  .map(p => new T.Vector3(p[0], 0, p[1])), true);
const pts = curve.getSpacedPoints(N).slice(0, N);
const dirs = pts.map((p, i) => pts[(i + 1) % N].clone().sub(pts[(i + N - 1) % N]).normalize());
const at = (i, off, y = 0) => { i = ((Math.floor(i) % N) + N) % N; return new T.Vector3(pts[i].x + dirs[i].z * off, y, pts[i].z - dirs[i].x * off); };
const heading = i => Math.atan2(dirs[i].x, dirs[i].z);

function ribbon(from, to, y, m, colorAt) {
  const v = [], uv = [], c = [], step = curve.getLength() / N / 8;
  for (let i = 0; i < N; i++) {
    const col = colorAt && new T.Color(colorAt(i));
    for (const [j, off] of [[i, from], [i, to], [i + 1, from], [i, to], [i + 1, to], [i + 1, from]]) {
      const p = at(j, off, y); v.push(p.x, p.y, p.z); uv.push(off / 8, j * step);
      if (col) c.push(col.r, col.g, col.b);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (colorAt) g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  m.side = T.DoubleSide; mesh(g, m).castShadow = false;
}
const grassTex = speckle('#4d7d33', 14000, 220), tarTex = speckle('#4a4c52', 26000);
mesh(new T.PlaneGeometry(2400, 2400), new T.MeshStandardMaterial({ map: grassTex, roughness: 1 }), 0, -0.05, 0).rotation.x = -Math.PI / 2;
const tar = new T.MeshStandardMaterial({ map: tarTex, roughness: 0.75 });
ribbon(-WIDTH / 2, WIDTH / 2, 0.02, tar);
ribbon(-3, 3, 0.025, new T.MeshStandardMaterial({ color: 0x08080a, transparent: true, opacity: 0.18, roughness: 0.5 }));  // rubber on racing line
for (const s of [-1, 1]) {
  ribbon(s * (WIDTH / 2 - 0.5), s * (WIDTH / 2 - 0.25), 0.03, mat(0xf4f4f4, 0.6));
  ribbon(s * WIDTH / 2, s * (WIDTH / 2 + 1.4), 0.035, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), i => (i >> 2) % 2 ? 0xc92a22 : 0xf2f2f2);
}
for (let k = 0; k < 28; k++) { const p = at(2 + (k % 2), (Math.floor(k / 2) - 6.5), 0.04); mesh(new T.PlaneGeometry(1, 2.4), mat((Math.floor(k / 2) + k) % 2 ? 0x111111 : 0xffffff), p.x, p.y, p.z).rotation.set(-Math.PI / 2, 0, heading(2)); }

// Barriers, lamp posts, trees, grandstand, pit building, mountains
const walls = [], posts = [], lamps = [];
for (let i = 0; i < N; i += 3) for (const s of [-1, 1]) { const p = at(i, s * 16, 0.55); walls.push([p.x, p.y, p.z, heading(i), 1, i % 2 ? 0xe6e9ee : 0x1f5fa8]); }
for (let i = 10; i < N; i += 24) { const p = at(i, -19); posts.push([p.x, 4, p.z]); lamps.push([p.x, 8.1, p.z, heading(i)]); }
copies(new T.BoxGeometry(0.4, 1.1, 4.2), mat(0xffffff, 0.5, 0.2), walls);
copies(new T.CylinderGeometry(0.12, 0.2, 8, 8), mat(0x59616b, 0.4, 0.8), posts);
copies(new T.BoxGeometry(1.6, 0.3, 0.6), mat(0xdfe8f0, 0.2, 0.6), lamps);

const trunks = [], pines = [], crowns = [];
while (pines.length + crowns.length < 420) {
  const x = -110 + rand() * 480, z = -270 + rand() * 620, s = 0.7 + rand() * 0.8;
  if ((Math.abs(x) < 48 && z > -10 && z < 140) || pts.some(q => Math.hypot(q.x - x, q.z - z) < 23)) continue;
  trunks.push([x, 1.5 * s, z, 0, s]);
  if (rand() < 0.5) pines.push([x, 6.5 * s, z, 0, s, rand() < 0.5 ? 0x2c5e31 : 0x1f4a2c]);
  else crowns.push([x, 5 * s, z, rand() * 6, s, rand() < 0.5 ? 0x4d8a34 : 0x6a9a38]);
}
const forest = [copies(new T.CylinderGeometry(0.4, 0.6, 3, 7), mat(0x5a3d28), trunks),
  copies(new T.ConeGeometry(3, 9, 9), mat(0xffffff, 0.9), pines), copies(new T.IcosahedronGeometry(3.2, 1), mat(0xffffff, 0.9), crowns)];

const crowd = [], palette = [0xe8433a, 0xffcc33, 0x3a7be8, 0xffffff, 0x2bb673, 0x222831];
for (let row = 0; row < 5; row++) {
  mesh(new T.BoxGeometry(2.4, 1 + row * 1.1, 100), mat(0x9aa3ad), -20 - row * 2.4, (1 + row * 1.1) / 2, 65);
  for (let z = 16; z < 114; z += 0.9) if (rand() < 0.85) crowd.push([-20 - row * 2.4, 1.45 + row * 1.1, z, 0, 1, palette[Math.floor(rand() * 6)]]);
}
const people = copies(new T.BoxGeometry(0.5, 0.9, 0.5), mat(0xffffff), crowd, false);
mesh(new T.BoxGeometry(14, 0.35, 102), mat(0x1f5fa8, 0.35, 0.5), -25, 10.5, 65);
for (let z = 15; z <= 115; z += 25) mesh(new T.BoxGeometry(0.4, 10.5, 0.4), mat(0x59616b, 0.4, 0.8), -32, 5.25, z);
mesh(new T.BoxGeometry(10, 6, 80), mat(0xe9edf1, 0.6), 27, 3, 65);
mesh(new T.BoxGeometry(10.3, 1.8, 76), mat(0x14283d, 0.05, 0.9), 27, 4.2, 65);
for (let z = 30; z <= 100; z += 10) mesh(new T.BoxGeometry(0.2, 2.6, 6), mat(0x2b3036), 21.95, 1.3, z);
for (const s of [-1, 1]) mesh(new T.BoxGeometry(0.6, 8, 0.6), mat(0x222831, 0.3, 0.8), s * 10, 4, pts[8].z);
mesh(new T.BoxGeometry(21, 1.6, 0.8), mat(0xffcc33, 0.4, 0.3), 0, 8, pts[8].z);
const hills = [];
for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; hills.push([80 + Math.cos(a) * 720, 30, 40 + Math.sin(a) * 720, rand() * 6, 0.7 + rand() * 0.8, k % 2 ? 0x55715f : 0x66808a]); }
copies(new T.ConeGeometry(130, 120, 7), new T.MeshStandardMaterial({ roughness: 1, flatShading: true }), hills, false);

// Cars
const paints = [], blobs = [];
// Low / Medium / High
const LEVELS = [
  { name: 'Low', pixels: 1, shadow: 0, trees: 0.3, clouds: 0 },
  { name: 'Medium', pixels: 1.5, shadow: 1024, trees: 0.65, clouds: 1 },
  { name: 'High', pixels: 2, shadow: 2048, trees: 1, clouds: 1 }];
let level = matchMedia('(pointer:coarse)').matches ? 1 : 2;
try { const v = localStorage.getItem('tn-gfx'); if (v !== null && LEVELS[v]) level = +v; } catch (e) {}
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
function applyQuality() {
  const q = LEVELS[level];
  renderer.setPixelRatio(Math.min(devicePixelRatio, q.pixels)); resize();
  sun.castShadow = q.shadow > 0;
  if (q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  forest.forEach(f => f.count = Math.floor((+f.userData.total || 0) * q.trees));
  people.visible = level > 0;
  skyU.c.value = q.clouds;
  tarTex.anisotropy = grassTex.anisotropy = level === 2 ? 8 : 1; tarTex.needsUpdate = grassTex.needsUpdate = true;
  tar.bumpMap = level === 2 ? tarTex : null; tar.bumpScale = 1.5; tar.needsUpdate = true;
  paints.forEach(p => p.clearcoat = level ? 1 : 0);
  blobs.forEach(b => b.visible = !level);
  $('gfx').textContent = `Graphics: ${q.name}`;
}
addEventListener('resize', resize);
$('gfx').onclick = e => { level = (level + 1) % 3; try { localStorage.setItem('tn-gfx', level); } catch (x) {} applyQuality(); e.target.blur(); };
applyQuality();

let frames = 0, since = performance.now();
function gfx(dt) {
  skyU.t.value += dt; sky.position.copy(camera.position);
  const now = performance.now(); frames++;
  if (now - since > 1000) { $('gfx').textContent = `Graphics: ${LEVELS[level].name}, ${Math.round(frames * 1000 / (now - since))} fps`; frames = 0; since = now; }
}
