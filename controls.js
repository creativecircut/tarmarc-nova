// All controls: keyboard (changeable), touch wheel and pedals, controller, settings screen
const ACTIONS = { left: 'Steer left', right: 'Steer right', gas: 'Accelerate', brake: 'Brake / reverse', hand: 'Handbrake', up: 'Gear up', down: 'Gear down', camera: 'Camera', reset: 'Back to track' };
const DEFAULTS = () => ({ manual: false, mode: 'wheel', touch: 'auto', swap: false, size: 1, opacity: 0.85, lift: 0, sens: 1, dead: 0.12,
  keys: { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], gas: ['ArrowUp', 'KeyW'], brake: ['ArrowDown', 'KeyS'], hand: ['Space'], up: ['KeyE'], down: ['KeyQ'], camera: ['KeyC'], reset: ['KeyR'] } });
let SET = DEFAULTS(), paused = false, waiting = null, shiftQ = 0, wheelTurn = 0, wheelHeld = false, pad = null, padWas = [];
try { Object.assign(SET, JSON.parse(localStorage.getItem('tn-ctl'))); } catch (e) {}
const keys = {}, touch = {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const changeView = () => view = (view + 1) % 3;
function toggleAssist() { assist = !assist; $('aid').textContent = `Assists: ${assist ? 'on' : 'off'}`; }
function resetCar() { const p = at(player.i, 0); Object.assign(player, { x: p.x, z: p.z, vx: 0, vz: 0, r: 0, h: heading(player.i) }); }
function release() { for (const o of [keys, touch]) for (const k in o) o[k] = 0; wheelHeld = false; }

// Called by the game every frame while racing
function input() {
  const held = a => SET.keys[a].some(k => keys[k]) ? 1 : 0;
  let analog = SET.mode === 'wheel' ? -wheelTurn / 2 : (touch.left || 0) - (touch.right || 0);
  const stick = pad?.axes[0] || 0;
  if (Math.abs(stick) > SET.dead) analog = -Math.sign(stick) * (Math.abs(stick) - SET.dead) / (1 - SET.dead);
  const c = { steer: clamp(held('left') - held('right') + analog * SET.sens, -1, 1),
    gas: Math.max(held('gas'), touch.gas || 0, pad?.buttons[7]?.value || 0),
    brake: Math.max(held('brake'), touch.brake || 0, pad?.buttons[6]?.value || 0),
    hand: held('hand') || touch.hand || pad?.buttons[0]?.pressed, manual: SET.manual, shift: shiftQ };
  shiftQ = 0; return c;
}
function press(a) { if (a === 'up') shiftQ = 1; if (a === 'down') shiftQ = -1; if (a === 'camera') changeView(); if (a === 'reset') resetCar(); }

addEventListener('keydown', e => {
  if (waiting) {
    e.preventDefault();
    if (!['Escape', 'Enter', 'KeyT', 'KeyG'].includes(e.code)) {
      for (const a in SET.keys) SET.keys[a] = SET.keys[a].filter(k => k !== e.code);
      SET.keys[waiting] = [e.code];
    }
    waiting = null; apply(); return showOptions();
  }
  if (e.code === 'Escape') return openOptions(!paused);
  if (paused) return;
  keys[e.code] = 1;
  if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Enter') e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Enter') setMenu(false);
  if (e.code === 'KeyG') setMenu(true);
  if (e.code === 'KeyT') toggleAssist();
  if (!menu) for (const a in SET.keys) if (SET.keys[a].includes(e.code)) press(a);
});
addEventListener('keyup', e => keys[e.code] = 0);
addEventListener('blur', release);

// Touch: buttons, analog pedals (slide up for more) and a turning wheel
const hold = (el, down, move, up) => {
  el.onpointerdown = e => { el.setPointerCapture(e.pointerId); down(e); };
  el.onpointermove = e => el.hasPointerCapture(e.pointerId) && move?.(e);
  el.onpointerup = el.onpointercancel = up;
};
document.querySelectorAll('[data-k]').forEach(b => hold(b, () => { touch[b.dataset.k] = 1; press(b.dataset.k); }, null, () => touch[b.dataset.k] = 0));
document.querySelectorAll('.pedal').forEach(p => {
  const set = e => { const r = p.getBoundingClientRect(), v = clamp((r.bottom - e.clientY) / (r.height * 0.7), 0.3, 1); touch[p.dataset.p] = v; p.style.setProperty('--v', v); };
  hold(p, set, set, () => { touch[p.dataset.p] = 0; p.style.setProperty('--v', 0); });
});
let lastAngle = 0;
const angle = e => { const r = $('wheel').getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
hold($('wheel'), e => { wheelHeld = true; lastAngle = angle(e); },
  e => { const a = angle(e), d = Math.atan2(Math.sin(a - lastAngle), Math.cos(a - lastAngle)); wheelTurn = clamp(wheelTurn + d, -2, 2); lastAngle = a; },
  () => wheelHeld = false);

// Controller and wheel spring-back (runs all the time)
function watch() {
  pad = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean) || null;
  const now = pad ? pad.buttons.map(b => b.pressed) : [];
  const hit = i => now[i] && !padWas[i];
  if (!paused) {
    if (hit(9)) setMenu(!menu);
    if (!menu) { if (hit(5)) press('up'); if (hit(4)) press('down'); if (hit(3)) press('camera'); if (hit(1)) press('reset'); }
  }
  padWas = now;
  if (!wheelHeld) wheelTurn *= 0.82;
  $('wheel').style.transform = `rotate(${wheelTurn}rad)`;
  requestAnimationFrame(watch);
}

// Settings screen
const CYCLES = { manual: ['Transmission', [false, true], ['Automatic', 'Manual']], mode: ['Touch steering', ['wheel', 'buttons'], ['Wheel', 'Buttons']],
  touch: ['Touch controls', ['auto', 'on', 'off'], ['Auto', 'On', 'Off']], swap: ['Pedals on the', [false, true], ['Right', 'Left']] };
const SLIDERS = { size: ['Touch size', 0.7, 1.3], opacity: ['Touch visibility', 0.3, 1], lift: ['Touch height', 0, 100], sens: ['Steering sensitivity', 0.5, 1.5], dead: ['Stick dead zone', 0, 0.3] };
function apply() {
  const s = document.documentElement.style;
  s.setProperty('--s', SET.size); s.setProperty('--o', SET.opacity); s.setProperty('--lift', SET.lift + 'px');
  const c = document.body.classList;
  c.toggle('touch', SET.touch === 'on' || (SET.touch === 'auto' && matchMedia('(pointer:coarse)').matches));
  c.toggle('swap', SET.swap); c.toggle('buttons', SET.mode === 'buttons'); c.toggle('manual', SET.manual);
  try { localStorage.setItem('tn-ctl', JSON.stringify(SET)); } catch (e) {}
}
function showOptions() {
  $('opts').innerHTML = '<button data-x="close">Done</button> <button data-x="defaults">Reset all</button>'
    + Object.entries(CYCLES).map(([k, [label, values, names]]) => `<label>${label}<button data-c="${k}">${names[values.indexOf(SET[k])]}</button></label>`).join('')
    + Object.entries(SLIDERS).map(([k, [label, min, max]]) => `<label>${label}<input type="range" data-s="${k}" min="${min}" max="${max}" step="${max > 2 ? 5 : 0.02}" value="${SET[k]}"></label>`).join('')
    + '<b>Keyboard: tap a box, then press a key</b>'
    + Object.entries(ACTIONS).map(([a, label]) => `<label>${label}<button data-a="${a}">${waiting === a ? 'Press a key' : SET.keys[a].join(' or ').replace(/Key|Arrow/g, '') || 'None'}</button></label>`).join('');
}
function openOptions(open) { paused = open; waiting = null; release(); $('opts').hidden = !open; document.body.classList.toggle('opts', open); if (open) showOptions(); }
$('opts').onclick = e => {
  const { x, c, a } = e.target.dataset;
  if (x === 'close') return openOptions(false);
  if (x === 'defaults') SET = DEFAULTS();
  if (c) { const values = CYCLES[c][1]; SET[c] = values[(values.indexOf(SET[c]) + 1) % values.length]; }
  if (a) waiting = a;
  if (x || c || a) { apply(); showOptions(); }
};
$('opts').oninput = e => { SET[e.target.dataset.s] = +e.target.value; apply(); };
$('ctl').onclick = () => openOptions(!paused);
$('aid').onclick = toggleAssist;
$('cam').onclick = changeView;
$('cars').onclick = () => setMenu(true);
$('msg').onclick = () => player.done && setMenu(false);
addEventListener('click', e => e.target.blur?.());
apply(); requestAnimationFrame(watch);
