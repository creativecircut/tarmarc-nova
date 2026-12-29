// Driving physics: two axles, tyre slip, weight transfer, suspension, aerodynamics
// Setup per car: front drive share, front weight share, centre of gravity height (m),
// tyre friction, front downforce share, suspension Hz, tyre sharpness, front anti-roll share
const SETUP = [
  [0, .50, .48, 1.05, .45, 1.8, 11, .55],  // Vireo S: balanced
  [0, .55, .50, 1.00, .42, 1.6, 10, .61],  // Brisk 370: nose-heavy, understeers
  [.3, .43, .45, 1.25, .42, 2.2, 13, .52], // Halcyon V10: all-wheel drive, stable
  [0, .41, .45, 1.20, .38, 2.0, 12, .47],  // Obsidian X: tail-happy
  [0, .47, .40, 1.50, .44, 2.8, 15, .50],  // Tempest GT: neutral
  [0, .39, .40, 1.45, .36, 2.7, 15, .50],  // Rampart RS: rear-engined
  [0, .45, .30, 1.75, .43, 3.8, 18, .54],  // Zephyr FR: planted
  [0, .46, .30, 1.85, .44, 4.0, 19, .52]]; // Pulsar FX: razor sharp
CARS.forEach(s => s.grip = s.brake = SETUP[s.id][3] * 9.81);
let assist = true;   // traction control, anti-lock brakes and countersteer help

const gearCount = S => S.cls === 3 ? 8 : 6;
const gearTop = (S, g) => S.top / 3.6 * 1.03 * (g / gearCount(S)) ** 0.7;   // top speed of each gear
function gearbox(P, c, u, dt) {
  const S = P.spec, spd = Math.max(u, 0); P.gear ||= 1; P.cut = Math.max(0, (P.cut || 0) - dt);
  let step = 0;
  if (c.manual) step = c.shift || 0;
  else if (!P.cut) step = spd > 0.96 * gearTop(S, P.gear) ? 1 : P.gear > 1 && spd < 0.82 * gearTop(S, P.gear - 1) ? -1 : 0;
  const next = P.gear + step;   // a downshift that would over-rev the engine is refused
  if (step && next >= 1 && next <= gearCount(S) && !(step < 0 && spd > gearTop(S, next) * 1.02)) { P.gear = next; P.cut = 0.12; }
  P.rpm = Math.max(0.15, spd / gearTop(S, P.gear), c.gas && P.gear === 1 ? 0.4 : 0);
}
function stepCar(P, c, dt, grass, kerb) {
  const S = P.spec, [drive, wf, cg, mu0, aeroF, hz, B, rollF] = SETUP[S.id];
  const L = S.cls === 3 ? 3.2 : 2.7, a = L * (1 - wf), b = L * wf, m = S.kg, g = 9.81, Iz = m * a * b * 1.1;
  let fx = Math.sin(P.h), fz = Math.cos(P.h), u = P.vx * fx + P.vz * fz, v = P.vx * fz - P.vz * fx, r = P.r || 0;
  for (const k of ['p', 'pv', 'q', 'qv', 'ax', 'ay', 'delta', 'hy', 'hv']) P[k] ||= 0;

  // Steering: less lock at speed; assist turns the wheels into a slide
  const lock = Math.min(0.55, L * (mu0 * g + S.df * u * u) / Math.max(u * u, 1) + 0.08);
  let target = c.steer * lock + (assist && u > 6 ? 0.7 * Math.atan2(v, u) : 0);
  target = Math.max(-0.6, Math.min(0.6, target));
  P.delta += Math.max(-2.5 * dt, Math.min(2.5 * dt, target - P.delta));
  gearbox(P, c, u, dt);
  const d = P.delta, ht = dt / 8;
  let slipF = 0, slipR = 0;

  for (let n = 0; n < 8; n++) {
    fx = Math.sin(P.h); fz = Math.cos(P.h);
    // Suspension: the body takes time to pitch and roll, so weight moves gradually
    const w = 2 * Math.PI * hz;
    P.pv += (w * w * (P.ax - P.p) - 1.2 * w * P.pv) * ht; P.p += P.pv * ht;
    P.qv += (w * w * (P.ay - P.q) - 1.2 * w * P.qv) * ht; P.q += P.qv * ht;
    const road = kerb ? Math.sin((P.x + P.z) * 4) * 0.04 : 0;
    P.hv += (w * w * (road - P.hy) - 0.8 * w * P.hv) * ht; P.hy += P.hv * ht;

    // Load on each axle: static weight + braking/accelerating transfer + downforce
    const aero = m * S.df * u * u, shift = m * P.p * cg / L;
    const Nf = Math.max(m * g * wf - shift + aero * aeroF, m), Nr = Math.max(m * g * (1 - wf) + shift + aero * (1 - aeroF), m);
    const side = Math.abs(m * P.q * cg / 1.7);   // left to right transfer costs grip
    const grip = (N, share) => N * mu0 * (grass ? 0.55 : 1) * (1 - 0.15 * Math.min(1, (2 * side * share / N) ** 2));
    const Df = grip(Nf, rollF), Dr = grip(Nr, 1 - rollF);

    // Engine and brakes
    const vg = gearTop(S, P.gear), x = Math.max(u, 0) / vg, e = Math.max(x, 0.45);
    const out = P.cut || x >= 1 ? 0 : S.hp * 634 * (0.45 + 1.1 * e - 0.55 * e * e);   // rev limiter and shift pause
    const power = c.gas * Math.min(out / Math.max(Math.abs(u), 0.45 * vg), m * 30);
    let Fxf = power * drive, Fxr = power * (1 - drive);
    if (c.brake && u > 1) { const F = c.brake * mu0 * (m * g + aero) * 1.15; Fxf -= F * 0.62; Fxr -= F * 0.38; }
    else if (c.brake && u > -8) Fxr -= c.brake * m * 5;   // reverse
    if (c.hand) Fxr = -Math.sign(u) * 0.8 * Dr;

    // Friction circle: grip used for speeding up or braking is not available for turning
    const limit = (F, D, locked) => {
      const max = assist ? D * (0.95 - 0.35 * Math.min(1, Math.abs(d) * 5)) : D;
      if (!locked && Math.abs(F) > max) F = Math.sign(F) * (assist ? max : 0.85 * D);
      const over = !assist && Math.abs(F) >= 0.85 * D;   // wheelspin or lock-up
      return [F, locked ? 0.35 * D : over ? 0.4 * D : Math.sqrt(Math.max(D * D - F * F, 0.04 * D * D))];
    };
    const [xf, Yf] = limit(Fxf, Df), [xr, Yr] = limit(Fxr, Dr, c.hand);

    // Tyres: sideways force rises with slip angle, peaks, then falls away
    const den = Math.max(Math.abs(u), 4);
    slipF = d - Math.atan2(v + a * r, den); slipR = -Math.atan2(v - b * r, den);
    const Fyf = Yf * Math.sin(1.4 * Math.atan(B * slipF)), Fyr = Yr * Math.sin(1.4 * Math.atan(B * slipR));
    const drag = m * (S.drag * u * Math.abs(u) + (grass ? 0.12 * u : 0.15 * Math.max(-1, Math.min(1, u))));
    const ax = (xf * Math.cos(d) - Fyf * Math.sin(d) + xr - drag) / m;
    let ay = (Fyf * Math.cos(d) + xf * Math.sin(d) + Fyr) / m;
    const slow = Math.hypot(u, v) < 4 || (u < 0 && Math.hypot(u, v) < 10);
    if (slow) { u += ax * ht; r = u * Math.tan(d) / L; v *= 0.9; ay = u * r; }
    else {
      const du = ax + v * r, dv = ay - u * r;
      r += (a * (Fyf * Math.cos(d) + xf * Math.sin(d)) - b * Fyr) / Iz * ht; u += du * ht; v += dv * ht;
    }
    P.ax = ax; P.ay = ay;
    P.h += r * ht; P.x += (u * fx + v * fz) * ht; P.z += (u * fz - v * fx) * ht;
  }
  if (!c.gas && !c.brake && Math.abs(u) < 0.2) u = v = r = 0;
  fx = Math.sin(P.h); fz = Math.cos(P.h);
  P.vx = u * fx + v * fz; P.vz = u * fz - v * fx; P.r = r; P.speed = u;
  const f = Math.abs(slipF), rr = Math.abs(slipR);
  P.state = Math.abs(u) < 8 ? '' : rr > f + 0.03 && rr > 0.09 ? 'Oversteer' : f > rr + 0.04 && f > 0.11 ? 'Understeer' : '';
}
// Body movement you can see: dive, squat, roll and kerb bumps
function pose(P) {
  const body = P.car.userData.body, k = 0.012 / SETUP[P.spec.id][5];
  body.rotation.x = -(P.p || 0) * k; body.rotation.z = (P.q || 0) * k; body.position.y = P.hy || 0;
}
// Garage 0-100 time, measured with the same physics
zeroTo100 = spec => {
  const P = { spec, h: 0, vx: 0, vz: 0, x: 0, z: 0 }; let t = 0;
  while ((P.speed || 0) < 27.78 && t < 20) { stepCar(P, { gas: 1, brake: 0, steer: 0 }, 1 / 60); t += 1 / 60; }
  return t;
};
