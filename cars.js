// The eight cars: their numbers (used by the physics) and their 3D models
const CLASSES = ['Sports', 'Supercar', 'GT', 'Formula'];
// name, class, hp, kg, top km/h, braking m/s², grip m/s², downforce, steering, paint
const CARS = [
  ['Vireo S', 0, 300, 1250, 250, 13.5, 17, 0.0004, 2.0, 0xff6a1a],
  ['Brisk 370', 0, 370, 1450, 270, 13, 16, 0.0006, 1.8, 0x1f9e89],
  ['Halcyon V10', 1, 640, 1500, 325, 16, 20, 0.0012, 1.95, 0xd81f3c],
  ['Obsidian X', 1, 780, 1620, 345, 15.5, 19, 0.001, 1.75, 0x35245e],
  ['Tempest GT', 2, 550, 1270, 290, 19, 23, 0.0025, 2.1, 0x2257d6],
  ['Rampart RS', 2, 590, 1350, 302, 18, 22, 0.003, 1.95, 0xf2c200],
  ['Zephyr FR', 3, 700, 800, 315, 27, 27, 0.0038, 2.5, 0xe8e8ee],
  ['Pulsar FX', 3, 950, 790, 345, 29, 28, 0.0045, 2.6, 0x101014]
].map(([name, cls, hp, kg, top, brake, grip, df, turn, color], id) =>
  ({ id, name, cls, hp, kg, top, brake, grip, df, turn, color, drag: hp * 634 / (kg * (top / 3.6) ** 3) }));

// Forward acceleration at speed v: engine power, limited by tyre grip, minus air drag
const accel = (s, v) => Math.min((s.grip + s.df * v * v) * 0.65, s.hp * 634 / (s.kg * Math.max(v, 1))) - 0.15 - s.drag * v * v;
function zeroTo100(s) { let v = 0, t = 0; while (v < 27.78 && t < 30) { v += accel(s, v) * 0.01; t += 0.01; } return t; }

// side outline [z, y], cabin outline, roof [y, z, length]
const BODIES = [
  [[[-2.1,.4],[2.1,.4],[2.2,.65],[1.7,.88],[.75,1],[-1.7,1.05],[-2.15,.95]], [[-1.5,1],[.8,1],[.1,1.55],[-.8,1.55]], [1.66,-.35,.9]],
  [[[-2.2,.36],[2.2,.36],[2.25,.5],[1.1,.8],[.6,.86],[-1,1.05],[-2.2,1]], [[-1.1,.95],[1,.86],[.1,1.3],[-.5,1.3]], [1.41,-.2,.6]],
  [[[-2.2,.36],[2.2,.36],[2.3,.55],[1.7,.82],[.6,.95],[-1.6,1],[-2.2,.95]], [[-1.4,.96],[.65,.96],[-.1,1.4],[-.9,1.4]], [1.51,-.5,.8]]];

function makeCar(spec, color = spec.color) {
  const car = new T.Group(), wheels = [], front = [];
  const paint = new T.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.6, clearcoat: level ? 1 : 0, clearcoatRoughness: 0.05 });
  const black = mat(0x14161a, 0.5, 0.3), glass = mat(0x16263a, 0.03, 0.95), silver = mat(0xc9ced6, 0.2, 1), white = mat(0xffffff, 0.3);
  const head = new T.MeshBasicMaterial({ color: 0xfff6d8 }), tail = new T.MeshBasicMaterial({ color: 0xff2a1e });
  paints.push(paint);
  const box = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z, car);
  const tube = (r, len, m, x, y, z, parent = car, n = 20) => mesh(new T.CylinderGeometry(r, r, len, n).rotateZ(Math.PI / 2), m, x, y, z, parent);
  function shape(outline, width, m) {
    const g = new T.ExtrudeGeometry(new T.Shape(outline.map(p => new T.Vector2(...p))), { depth: width, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 3 });
    g.rotateY(-Math.PI / 2); g.translate(width / 2, 0, 0); mesh(g, m, 0, 0, 0, car);
  }
  const variant = spec.id % 2;
  if (spec.cls < 3) {
    const [body, cabin, [ry, rz, rl]] = BODIES[spec.cls];
    shape(body, 1.8, paint); shape(cabin, 1.4, glass);
    box(1.45, 0.08, rl, paint, 0, ry, rz);
    if (variant) for (const x of [-0.22, 0.22]) box(0.18, 0.02, rl, white, x, ry + 0.05, rz);
    for (const x of [-1, 1]) {
      box(0.28, 0.14, 0.2, paint, x * 1.12, 1.14, 0.6);             // mirrors
      box(0.45, 0.1, 0.08, head, x * 0.65, spec.cls === 1 ? 0.55 : 0.68, 2.36);
      box(0.6, 0.09, 0.08, tail, x * 0.55, 0.82, -2.35);
      box(0.06, 0.14, 2, black, x * 1.03, 0.4, 0);                   // side skirts
      tube(0.09, 0.1, silver, x * 0.45, 0.45, -2.33).rotation.y = Math.PI / 2;
      if (spec.cls === 1) box(0.08, 0.3, 0.7, black, x * 1.04, 0.72, -0.6);   // air intakes
      if (spec.cls === 2) { box(0.08, 0.5, 0.2, black, x * 0.65, 1.35, -2.1); box(0.06, 0.35, 0.6, paint, x * 1.12, 1.62, -2.15); tube(0.3, 0.02, white, x * 1.035, 0.72, -0.1); }
    }
    box(2.05, 0.08, 0.45, black, 0, 0.32, 2.15);                     // front splitter
    if (spec.cls === 0) box(1.6, 0.08, 0.25, variant ? black : paint, 0, 1.14, -2.12);
    if (spec.cls === 1) box(1.8, 0.07, 0.35, variant ? paint : black, 0, 1.18, -2.1);
    if (spec.cls === 2) box(2.2, 0.08, 0.55, black, 0, 1.62, -2.15);
  } else {
    shape([[-1.9,.35],[2.4,.3],[2.4,.4],[.7,.8],[-.5,.85],[-1.1,1.15],[-1.9,.7]], 0.55, paint);
    for (const x of [-1, 1]) {
      box(0.5, 0.38, 1.6, paint, x * 0.62, 0.52, -0.25);             // side pods
      box(0.4, 0.22, 0.05, black, x * 0.62, 0.55, 0.57);
      box(0.06, 0.25, 0.55, paint, x, 0.33, 2.45);
      box(0.06, 0.6, 0.55, paint, x * 0.78, 1.05, -2.05);
      for (const z of [-1.4, 1.4]) box(0.9, 0.05, 0.08, black, x * 0.6, 0.52, z);
    }
    box(2, 0.06, 0.45, variant ? black : paint, 0, 0.25, 2.45);      // front wing
    box(1.5, 0.08, 0.45, black, 0, 1.28, -2.05);                     // rear wing
    box(0.1, 0.6, 0.15, black, 0, 0.95, -2.0);
    box(0.14, 0.02, 0.9, variant ? tail : black, 0, 0.73, 1.5).rotation.x = 0.23;
    mesh(new T.SphereGeometry(0.22, 16, 12), white, 0, 1.08, -0.25, car);   // driver helmet
    mesh(new T.TorusGeometry(0.4, 0.05, 8, 20, Math.PI), black, 0, 1.2, -0.2, car).rotation.x = Math.PI / 2;
    box(0.06, 0.45, 0.06, black, 0, 1.02, 0.2);
    box(0.5, 0.08, 0.1, tail, 0, 0.55, -2.05);
  }
  for (const z of [-1.4, 1.4]) for (const x of [-1.02, 1.02]) {
    const pivot = new T.Group(), wheel = new T.Group(); pivot.position.set(x, 0.46, z); pivot.add(wheel); car.add(pivot);
    tube(0.46, spec.cls === 3 && z < 0 ? 0.55 : 0.4, black, 0, 0, 0, wheel, 24);
    tube(0.29, 0.02, silver, Math.sign(x) * (spec.cls === 3 && z < 0 ? 0.28 : 0.21), 0, 0, wheel);
    for (let k = 0; k < 3; k++) mesh(new T.BoxGeometry(0.03, 0.54, 0.07), black, Math.sign(x) * (spec.cls === 3 && z < 0 ? 0.3 : 0.23), 0, 0, wheel).rotation.x = k * Math.PI / 3;
    wheels.push(wheel); if (z > 0) front.push(pivot);
  }
  const blob = box(2.4, 0.01, 4.6, new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false }), 0, 0.06, 0);
  blob.castShadow = false; blob.visible = !level; blobs.push(blob);
  const body = new T.Group(), pivots = wheels.map(w => w.parent);
  [...car.children].filter(o => o !== blob && !pivots.includes(o)).forEach(o => body.add(o)); car.add(body);
  car.userData = { wheels, front, body }; scene.add(car); return car;
}
