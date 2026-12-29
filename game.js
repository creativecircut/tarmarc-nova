// Racing: garage, driving physics, AI, controls, HUD and cameras
let player, rivals, time, count, view = 0, choice = 0, menu = true, orbit = 0.6, steering = 0;
try { choice = CARS[+localStorage.getItem('tn-car')]?.id ?? 0; } catch (e) {}

function restart() {
  if (player) for (const c of [player.car, ...rivals.map(r => r.car)]) { c.traverse(o => o.geometry?.dispose()); scene.remove(c); }
  paints.length = blobs.length = 0;
  const i = N - 14, p = at(i, -3), spec = CARS[choice];
  player = { spec, car: makeCar(spec), x: p.x, z: p.z, h: heading(i), vx: 0, vz: 0, speed: 0, i, lap: -1, counted: 0, best: 0, lapStart: 0, done: 0 };
  rivals = [0x3ddc97, 0xb13bd6, 0x39b7ff].map((c, k) => {
    const s = CARS[spec.cls * 2 + (k + 1) % 2];   // rivals drive the same class as you
    return { spec: s, car: makeCar(s, c), s: N - 10 + k * 3, lap: -1, v: 0, off: [3, -3, 3][k], skill: 0.86 + k * 0.045 };
  });
  time = 0; count = 3.5;
}

// Garage screen
function garage() {
  const s = CARS[choice];
  const rows = [['Power', `${s.hp} hp`], ['Weight', `${s.kg} kg`], ['Top speed', `${s.top} km/h`], ['0 to 100', `${zeroTo100(s).toFixed(1)} s`],
    ['Braking 100 to 0', `${Math.round(27.78 ** 2 / 2 / s.brake)} m`], ['Cornering grip', `${(s.grip / 9.8).toFixed(1)} g`], ['Downforce at 200', `${(s.df * 3086 / 9.8).toFixed(1)} g`]];
  $('garage').innerHTML = CLASSES.map((c, k) => `<div><b>${c}</b>${CARS.filter(a => a.cls === k).map(a => `<button data-i="${a.id}" class="${a.id === choice ? 'on' : ''}">${a.name}</button>`).join('')}</div>`).join('')
    + `<p>${rows.map(r => `<span>${r[0]}: <b>${r[1]}</b></span>`).join('')}</p><button id="go">Race the ${s.name}</button>`;
}
function setMenu(open) { menu = open; document.body.classList.toggle('menu', open); $('garage').hidden = !open; restart(); if (open) garage(); }
$('garage').onclick = e => {
  if (e.target.id === 'go') return setMenu(false);
  if (e.target.dataset.i === undefined) return;
  choice = +e.target.dataset.i; try { localStorage.setItem('tn-car', choice); } catch (x) {}
  setMenu(true);
};

function moveAlong(o, i) { if (o.i > N * 0.8 && i < N * 0.2) o.lap++; else if (o.i < N * 0.2 && i > N * 0.8) o.lap--; o.i = i; }

function drive(dt) {
  const P = player, c = P.done ? { steer: 0, gas: 0, brake: player.speed > 1 ? 0.4 : 0 } : input();
  let near = P.i, bd = 1e9;
  for (let k = -15; k <= 15; k++) { const j = (P.i + k + N) % N, d = (pts[j].x - P.x) ** 2 + (pts[j].z - P.z) ** 2; if (d < bd) { bd = d; near = j; } }
  moveAlong(P, near);
  if (P.lap > P.counted) { const t = time - P.lapStart; P.best = P.best ? Math.min(P.best, t) : t; P.lapStart = time; P.counted = P.lap; }
  const off = (P.x - pts[near].x) * dirs[near].z - (P.z - pts[near].z) * dirs[near].x;
  const grass = Math.abs(off) > WIDTH / 2 + 1.4;
  const edge = Math.abs(off) - WIDTH / 2;
  stepCar(P, c, dt, grass, edge > 0 && edge < 1.4);
  const wall = WIDTH / 2 + 7.5;
  if (Math.abs(off) > wall) { const push = off - Math.sign(off) * wall; P.x -= dirs[near].z * push; P.z += dirs[near].x * push; P.vx *= 0.96; P.vz *= 0.96; }
  if (P.lap >= LAPS && !P.done) P.done = position();
}

function race(dt) {
  const ds = curve.getLength() / N;
  for (const r of rivals) {
    const S = r.spec, i = Math.floor(r.s) % N;
    let target = S.top / 3.6;
    for (let k = 0; k <= 60; k += 6) {   // look ahead and brake in time for corners
      const bend = dirs[(i + k) % N].angleTo(dirs[(i + k + 10) % N]) + 0.001, G = S.grip + S.df * r.v * r.v;
      target = Math.min(target, Math.sqrt(G * 10 * ds / bend + 2 * S.brake * k * ds));
    }
    r.v += Math.max(-S.brake * dt, Math.min(Math.max(accel(S, r.v), 0) * dt, target * r.skill - r.v));
    const old = r.s; r.s = (r.s + r.v * dt / ds) % N;
    if (r.s < old) r.lap++;
    const p = at(r.s, r.off), dx = player.x - p.x, dz = player.z - p.z, d = Math.hypot(dx, dz);
    if (d < 2.8 && d > 0.01) { const k = (2.8 - d) / d; player.x += dx * k; player.z += dz * k; player.vx *= 0.97; player.vz *= 0.97; r.v *= 0.98; }
  }
}
const position = () => 1 + rivals.filter(r => r.lap * N + r.s > player.lap * N + player.i).length;

const map = $('map').getContext('2d');
const dot = (x, z, color, r) => { map.fillStyle = color; map.beginPath(); map.arc(225 - (x + 20) * 0.7, 120 - (z - 40) * 0.5, r, 0, 7); map.fill(); };
const clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
function hud() {
  const P = player, v = Math.abs(P.speed) * 3.6;
  $('spd').textContent = Math.round(v);
  $('gear').textContent = `km/h  gear ${P.speed < -0.5 ? 'R' : P.gear || 1} ${SET.manual ? 'M' : 'A'}  ${P.state || ''}`;
  $('rev').style.width = Math.min(100, (P.rpm || 0) * 100) + '%';
  $('rev').style.background = P.rpm > 0.92 ? '#ff3b30' : '#ffcc33';
  $('info').innerHTML = `Position ${P.done || position()} / 4<br>Lap ${Math.min(LAPS, Math.max(1, P.lap + 1))} / ${LAPS}<br>Time ${clock(time)}<br>Best ${P.best ? clock(P.best) : '-'}`;
  $('msg').textContent = menu ? '' : count > 0.5 ? Math.ceil(count - 0.5) : count > -0.5 ? 'Go!' : P.done ? `Finished P${P.done}. Tap or press Enter` : '';
  $('msg').style.pointerEvents = P.done ? 'auto' : 'none';
  map.clearRect(0, 0, 240, 240);
  for (let i = 0; i < N; i += 5) dot(pts[i].x, pts[i].z, '#fff', 3);
  for (const r of rivals) dot(r.car.position.x, r.car.position.z, '#4aa3ff', 7);
  dot(P.x, P.z, '#ff6a1a', 9);
}

const want = new T.Vector3();
const spin = (car, v, dt, steer) => { car.userData.wheels.forEach(w => w.rotation.x += v * dt / 0.46); car.userData.front.forEach(f => f.rotation.y = steer * 0.4); };
function frame(dt) {
  if (!menu && !paused) { count -= dt; if (count <= 0.5) { if (!player.done) time += dt; drive(dt); race(dt); } }
  const P = player, fx = Math.sin(P.h), fz = Math.cos(P.h);
  P.car.position.set(P.x, 0, P.z); P.car.rotation.y = P.h; spin(P.car, P.speed, dt, (P.delta || 0) / 0.4); pose(P);
  for (const r of rivals) { r.car.position.copy(at(r.s, r.off)).lerp(at(r.s + 1, r.off), r.s % 1); r.car.rotation.y = heading(Math.floor(r.s) % N); spin(r.car, r.v, dt, 0); }
  if (menu) {
    orbit += dt * 0.35;
    camera.position.set(P.x + Math.sin(orbit) * 8, 3, P.z + Math.cos(orbit) * 8);
    camera.lookAt(P.x, -1, P.z);
  } else {
    const [back, up] = [[10, 4], [-0.4, 1.75], [1, 60]][view];
    want.set(P.x - fx * back, up, P.z - fz * back);
    if (view === 0) camera.position.lerp(want, 1 - Math.exp(-10 * dt)); else camera.position.copy(want);
    camera.lookAt(P.x + fx * (view === 2 ? 1 : 14), view === 2 ? 0 : 1, P.z + fz * (view === 2 ? 1 : 14));
  }
  sun.position.set(P.x + 40, 60, P.z + 20); sun.target.position.set(P.x, 0, P.z);
  hud(); gfx(dt); renderer.render(scene, camera);
}
setMenu(true);
let last = performance.now();
renderer.setAnimationLoop(now => { frame(Math.max(0, Math.min((now - last) / 1000, 0.05))); last = now; });
