import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { MaterialId, StepId, VariantId } from './data';

// The Forge's 3D stage. One sample piece, a rook shaped like a Svan tower, goes through every step:
// painted, plain clay, gaps filled, inside its two-part mold, printed, and cast.

export interface ForgeView {
  step: StepId;
  variant: VariantId;
  overhangFilled: boolean;
  windowsFilled: boolean;
  /** 0 = mold closed, 1 = open */
  moldOpen: number;
  /** 0..1, how much of the mold is printed */
  printed: number;
  /** 0..1, how full the mold is */
  poured: number;
  unmolded: boolean;
  material: MaterialId;
}

const SHAFT_TOP = 3.95; // where the filler under the overhang starts
const CORBELS = 4.46; // underside of the corbels
const DECK = 4.95; // underside of the overhanging top
const DECK_TOP = 5.55;
const SHAFT_R = 0.95; // half width of the shaft at the top
const DECK_R = 1.4;
const BASE: [number, number][] = [[1.8, 0], [1.8, 0.35], [1.62, 0.5], [1.62, 0.72], [1.32, 0.95]];

const roofTop = (v: VariantId) => (v === 'gable' ? 6.7 : v === 'crown' ? 6.45 : 6.2);

/** Half width of the piece (with its gaps filled) at height y; drives the mold cavity and the fill level. */
function halfWidth(v: VariantId, y: number): number {
  for (let i = 1; i < BASE.length; i++) {
    const [r0, y0] = BASE[i - 1]!;
    const [r1, y1] = BASE[i]!;
    if (y < y1) return THREE.MathUtils.mapLinear(y, y0, y1, r0, r1);
  }
  if (y < SHAFT_TOP) return THREE.MathUtils.mapLinear(y, 0.95, DECK, 1.25, SHAFT_R);
  if (y < CORBELS) return THREE.MathUtils.mapLinear(y, SHAFT_TOP, CORBELS, 1.02, DECK_R);
  if (y < DECK_TOP || v !== 'gable') return DECK_R;
  return Math.max(0.05, THREE.MathUtils.mapLinear(y, DECK_TOP, roofTop(v), DECK_R, 0.05));
}

const CAST: Record<MaterialId, THREE.MeshPhysicalMaterialParameters> = {
  plaster: { color: '#f4efe4', roughness: 0.95 },
  stone: { color: '#a59a8b', roughness: 0.8 },
  epoxy: { color: '#1f6f8f', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.86 },
  silicone: { color: '#e27d6c', roughness: 0.5, sheen: 0.6 },
};

type Mats = Record<'wall' | 'trim' | 'dark' | 'vine', THREE.Material>;

function buildPiece(v: VariantId, m: Mats): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const round = v === 'round';
  const sides = round ? 40 : 4;
  const k = round ? 1 : Math.SQRT2; // a 4-sided cylinder is measured to its corners
  const prism = (rt: number, rb: number, h: number) => {
    const geo = new THREE.CylinderGeometry(rt * k, rb * k, h, sides);
    if (!round) geo.rotateY(Math.PI / 4);
    return geo;
  };

  add(new THREE.LatheGeometry([[0, 0], ...BASE, [0, 0.95]].map(([x, y]) => new THREE.Vector2(x, y)), 56), m.trim);
  add(prism(SHAFT_R, 1.25, DECK - 0.95), m.wall, 0, (0.95 + DECK) / 2);
  add(prism(1.16, 1.2, 0.16), m.trim, 0, 2.75);
  add(prism(DECK_R, DECK_R, DECK_TOP - DECK), m.wall, 0, (DECK + DECK_TOP) / 2);

  // corbels hold the top up; the gaps between them are what trap plaster
  const corbel = new THREE.BoxGeometry(0.2, 0.5, 0.42);
  for (let side = 0; side < 4; side++) {
    for (const o of [-0.72, 0, 0.72]) {
      const c = add(corbel, m.trim);
      const a = (side * Math.PI) / 2 + (round ? o * 0.75 : 0);
      const off = round ? 0 : o;
      c.position.set(Math.cos(a) * 1.13 - Math.sin(a) * off, DECK - 0.24, Math.sin(a) * 1.13 + Math.cos(a) * off);
      c.rotation.y = Math.PI / 2 - a;
    }
  }

  // windows: two in front, one on each side, and a door
  const win = new THREE.BoxGeometry(0.26, 0.5, 0.12);
  add(win, m.dark, 0, 3.55, 1.03);
  add(win, m.dark, 0, 2.2, 1.14);
  add(new THREE.BoxGeometry(0.5, 0.75, 0.12), m.dark, 0, 1.35, 1.2);
  for (const s of [-1, 1]) add(win, m.dark, s * 1.03, 3.55, 0).rotation.y = Math.PI / 2;

  if (v === 'gable') {
    const h = roofTop(v) - DECK_TOP;
    const tri = new THREE.Shape([new THREE.Vector2(-1.55, 0), new THREE.Vector2(1.55, 0), new THREE.Vector2(0, h)]);
    const geo = new THREE.ExtrudeGeometry(tri, { depth: 3, bevelEnabled: false });
    geo.translate(0, 0, -1.5);
    add(geo, m.dark, 0, DECK_TOP, 0);
  } else {
    const n = round ? 8 : 4;
    const mh = roofTop(v) - DECK_TOP;
    const merlon = new THREE.BoxGeometry(round ? 0.55 : 0.8, mh, round ? 0.4 : 0.8);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / 4;
      const r = round ? 1.18 : Math.SQRT2;
      const q = add(merlon, m.wall, Math.cos(a) * r, DECK_TOP + mh / 2 - 0.02, Math.sin(a) * r);
      if (round) q.rotation.y = Math.PI / 2 - a;
      else q.position.set(Math.sign(Math.cos(a)) * 1, q.position.y, Math.sign(Math.sin(a)) * 1);
    }
    if (v === 'crown') add(new THREE.ConeGeometry(0.62, 0.95, 4), m.dark, 0, DECK_TOP + 0.45).rotation.y = Math.PI / 4;
  }

  if (v === 'crown') {
    // a grapevine climbing the front corner
    const pts = Array.from({ length: 26 }, (_, i) => {
      const y = 1 + i * 0.135;
      const r = halfWidth('crown', y) + 0.04;
      const t = i / 25;
      return new THREE.Vector3(r - 0.75 * (1 - Math.cos(t * 7)) * 0.6, y, r + 0.03);
    });
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 70, 0.055, 7), m.vine);
    const berry = new THREE.SphereGeometry(0.1, 12, 10);
    for (const i of [6, 13, 20]) {
      const p = pts[i]!;
      [[0, 0], [0.15, 0], [0.07, -0.13], [0.22, -0.12], [0.14, -0.25]].forEach(([dx, dy]) =>
        add(berry, m.trim, p.x - 0.2 + dx!, p.y + dy!, p.z + 0.06),
      );
    }
  }
  return g;
}

/** What closes the gap under the overhang, and what plugs the side windows. */
function buildFillers(v: VariantId, mat: THREE.Material) {
  const round = v === 'round';
  const k = round ? 1 : Math.SQRT2;
  const overhang = new THREE.Group();
  for (const [y0, y1, r0] of [[SHAFT_TOP, CORBELS, 1.03], [CORBELS, DECK, DECK_R - 0.005]] as const) {
    const geo = new THREE.CylinderGeometry((DECK_R - 0.005) * k, r0 * k, y1 - y0, round ? 40 : 4);
    if (!round) geo.rotateY(Math.PI / 4);
    const part = new THREE.Mesh(geo, mat);
    part.position.y = (y0 + y1) / 2;
    overhang.add(part);
  }
  const windows = new THREE.Group();
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.34), mat);
    w.position.set(s * 1.04, 3.55, 0);
    windows.add(w);
  }
  return { overhang, windows };
}

const BOX = 2.5; // half width of the mold
const BOX_DEPTH = 2.15;
const FLOOR = -0.4;
const boxTop = (v: VariantId) => roofTop(v) + 0.8;

/** One half of the mold: a block with the piece's outline sunk into its inner face, and a pour channel on top. */
function buildMoldHalf(v: VariantId, mat: THREE.Material, pinMat: THREE.Material, pins: boolean) {
  const top = boxTop(v);
  const right: [number, number][] = [];
  const peak = roofTop(v);
  right.push([0.75, top], [0.38, peak - 0.02]);
  for (let y = peak - 0.03; y > 0; y -= 0.06) right.push([Math.max(0.38, halfWidth(v, y)), y]);
  right.push([1.8, 0]);
  const s = new THREE.Shape();
  s.moveTo(-BOX, FLOOR);
  s.lineTo(BOX, FLOOR);
  s.lineTo(BOX, top);
  right.forEach(([x, y]) => s.lineTo(x, y));
  [...right].reverse().forEach(([x, y]) => s.lineTo(-x, y));
  s.lineTo(-BOX, top);
  const g = new THREE.Group();
  const walls = new THREE.ExtrudeGeometry(s, { depth: 1.85, bevelEnabled: false });
  walls.translate(0, 0, -1.85);
  g.add(new THREE.Mesh(walls, mat));
  const back = new THREE.Mesh(new THREE.BoxGeometry(BOX * 2, top - FLOOR, BOX_DEPTH - 1.85), mat);
  back.position.set(0, (top + FLOOR) / 2, -(BOX_DEPTH + 1.85) / 2);
  g.add(back);
  for (const x of [-2.15, 2.15])
    for (const y of [0.3, 3, top - 0.6]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.3, 20), pinMat);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(x, y, pins ? 0.14 : -0.14);
      g.add(pin);
    }
  return g;
}

const dispose = (o: THREE.Object3D) =>
  o.traverse((c) => {
    if (c instanceof THREE.Mesh) c.geometry.dispose();
  });

export function createForge(host: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.55;
  const sun = new THREE.DirectionalLight('#ffe2b8', 2.6);
  sun.position.set(5, 10, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 8, bottom: -4, near: 1, far: 26 });
  const fire = new THREE.PointLight('#ff7a2a', 60, 20);
  fire.position.set(-5, 1.5, -3);
  scene.add(sun, fire);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.enableDamping = true;
  controls.minPolarAngle = 0.7;
  controls.maxPolarAngle = 1.6;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const std = (color: string, roughness = 0.75, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, flatShading: false, ...extra });
  const painted: Mats = { wall: std('#c9b48c', 0.85), trim: std('#8d6b45', 0.8), dark: std('#3d2b22', 0.7), vine: std('#4d7a35', 0.7) };
  const crownPaint: Mats = { ...painted, trim: std('#6d3b67', 0.45) };
  const clayMat = std('#bcb4aa', 0.8);
  const clay: Mats = { wall: clayMat, trim: clayMat, dark: std('#8c857c', 0.85), vine: clayMat };
  const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const castMat = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, clippingPlanes: [cut] });
  const cast: Mats = { wall: castMat, trim: castMat, dark: castMat, vine: castMat };
  const capMat = new THREE.MeshPhysicalMaterial();
  const badMat = std('#e5372b', 0.4, { emissive: '#c81e12', emissiveIntensity: 0.5, transparent: true, opacity: 0.55, depthWrite: false });
  const goodMat = std('#4fae3f', 0.5, { emissive: '#2a7a1e', emissiveIntensity: 0.25 });
  const fillMat = std('#bcb4aa', 0.8);
  const moldMat = new THREE.MeshPhysicalMaterial({ color: '#e59a35', roughness: 0.28, clearcoat: 0.6, side: THREE.DoubleSide, clippingPlanes: [cut] });
  const pinMat = std('#7d4310', 0.4, { clippingPlanes: [cut] });

  const stump = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.3, 0.7, 64), [std('#7b4a26', 0.95), std('#c08a52', 0.9), std('#7b4a26')]);
  stump.position.y = -0.78;
  stump.receiveShadow = true;
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 0.12, 64), std('#4a4f57', 0.6, { metalness: 0.4 }));
  plate.position.y = -0.4;
  plate.receiveShadow = true;
  const square = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.36, 4.6), std('#ead9b4', 0.6));
  square.position.y = -0.2;
  square.receiveShadow = true;
  scene.add(stump, plate, square);

  const rig = new THREE.Group();
  scene.add(rig);
  let parts: null | {
    key: VariantId;
    paint: THREE.Group;
    clay: THREE.Group;
    cast: THREE.Group;
    fill: ReturnType<typeof buildFillers>;
    castFill: ReturnType<typeof buildFillers>;
    front: THREE.Group;
    back: THREE.Group;
    /** surface of the poured material: square in the tower, round in the base */
    cap: THREE.Mesh;
    roundCap: THREE.Mesh;
  } = null;

  const build = (v: VariantId) => {
    if (parts?.key === v) return parts;
    dispose(rig);
    rig.clear();
    const paint = buildPiece(v, v === 'crown' ? crownPaint : painted);
    const c = buildPiece(v, clay);
    const k = buildPiece(v, cast);
    const fill = buildFillers(v, badMat);
    const castFill = buildFillers(v, castMat);
    k.add(castFill.overhang, castFill.windows);
    const front = buildMoldHalf(v, moldMat, pinMat, true);
    const back = buildMoldHalf(v, moldMat, pinMat, false);
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), capMat);
    const roundCap = new THREE.Mesh(new THREE.CircleGeometry(1, 56), capMat);
    cap.rotation.x = roundCap.rotation.x = -Math.PI / 2;
    rig.add(paint, c, k, fill.overhang, fill.windows, front, back, cap, roundCap);
    rig.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = o.material !== badMat;
    });
      parts = { key: v, paint, clay: c, cast: k, fill, castFill, front, back, cap, roundCap };
    return parts;
  };

  let lastW = 0;
  let lastH = 0;
  let lastStep: StepId | null = null;
  const aim = (step: StepId) => {
    const wide = step === 'mold' || step === 'print';
    const dist = wide ? 29 : 22.5;
    const dir = step === 'fill' ? new THREE.Vector3(0.75, 0.08, 1) : wide ? new THREE.Vector3(0.15, 0.42, 1) : new THREE.Vector3(0.5, 0.3, 1);
    controls.target.set(0, 2.9, 0);
    camera.position.copy(dir.normalize().multiplyScalar(dist)).add(controls.target);
    controls.autoRotate = !calm && (step === 'sculpt' || step === 'materials');
    controls.autoRotateSpeed = 1.6;
  };

  function show(s: ForgeView) {
    const p = build(s.variant);
    const top = boxTop(s.variant);
    if (s.step !== lastStep) aim(s.step);
    lastStep = s.step;
    const inMold = s.step === 'cast' && !s.unmolded;

    p.paint.visible = s.step === 'imagine';
    p.clay.visible = s.step === 'sculpt' || s.step === 'fill' || s.step === 'mold';
    p.cast.visible = s.step === 'materials' || (s.step === 'cast' && s.poured > 0);
    for (const [mesh, done] of [[p.fill.overhang, s.overhangFilled], [p.fill.windows, s.windowsFilled]] as const) {
      mesh.visible = s.step === 'fill' || (s.step === 'mold' && done);
      const mat = !done ? badMat : s.step === 'fill' ? goodMat : fillMat;
      mesh.traverse((o) => {
        if (o instanceof THREE.Mesh) o.material = mat;
      });
    }
    p.castFill.overhang.visible = s.overhangFilled;
    p.castFill.windows.visible = s.windowsFilled;

    const printing = s.step === 'print';
    p.back.visible = s.step === 'mold' || printing || inMold;
    p.front.visible = s.step === 'mold' || printing;
    const gap = s.step === 'mold' ? s.moldOpen : 0;
    if (printing) {
      // both halves stand on the build plate with their insides facing out
      p.back.position.set(-2.75, 0, 0.6);
      p.front.position.set(2.75, 0, 0.6);
      p.back.rotation.y = 0;
      p.front.rotation.y = 0;
    } else {
      p.back.position.set(0, 0, -gap * 1.7);
      p.back.rotation.y = 0;
      // the front half swings open like a book cover
      const turn = gap * 2.6;
      p.front.rotation.y = Math.PI + turn;
      p.front.position.set(BOX - BOX * Math.cos(turn), 0, BOX * Math.sin(turn));
    }

    const h = printing
      ? THREE.MathUtils.lerp(FLOOR + 0.02, top + 0.1, s.printed)
      : inMold
        ? s.poured * roofTop(s.variant)
        : 50;
    cut.constant = h;
    // the back half stays whole while the plaster rises in front of it
    moldMat.clippingPlanes = printing ? [cut] : [];
    pinMat.clippingPlanes = printing ? [cut] : [];

    const { transparent = false, opacity = 1, clearcoat = 0, sheen = 0, ...look } = CAST[s.material];
    for (const mat of [castMat, capMat]) {
      mat.setValues({ ...look, transparent, opacity, clearcoat, sheen });
      mat.needsUpdate = true;
    }
    const w = halfWidth(s.variant, h);
    const filling = inMold && s.poured > 0.01 && s.poured < 1;
    const roundHere = s.variant === 'round' || h < 0.95;
    p.cap.visible = filling && !roundHere;
    p.roundCap.visible = filling && roundHere;
    for (const c of [p.cap, p.roundCap]) {
      c.position.y = h - 0.005;
      c.scale.set(w, w, 1);
    }

    square.visible = s.step === 'sculpt' || s.step === 'materials' || (s.step === 'cast' && s.unmolded);
    plate.visible = !square.visible;
    const bench = s.step === 'mold' || printing ? 1.5 : 1;
    stump.scale.set(bench, 1, bench);
    plate.scale.set(bench, 1, bench);
    rig.position.x = -gap * 2.1;
    rig.position.y = s.step === 'mold' || printing || inMold ? 0.08 : square.visible ? 0 : -0.34;
  }

  /** Four pictures for the Imagine step, one per variant. */
  function pictures(variants: VariantId[], px = 420): Record<string, string> {
    const out: Record<string, string> = {};
    const cam = new THREE.PerspectiveCamera(27, 1, 0.1, 100);
    cam.position.set(6, 6.2, 15.5);
    cam.lookAt(0, 3.05, 0);
    const ratio = renderer.getPixelRatio();
    renderer.setPixelRatio(1);
    renderer.setSize(px, px, false);
    for (const v of variants) {
      show({ step: 'imagine', variant: v, overhangFilled: false, windowsFilled: false, moldOpen: 0, printed: 0, poured: 0, unmolded: false, material: 'plaster' });
      plate.visible = square.visible = stump.visible = false;
      renderer.render(scene, cam);
      out[v] = renderer.domElement.toDataURL('image/png');
    }
    stump.visible = true;
    renderer.setPixelRatio(ratio);
    lastStep = null;
    lastW = 0;
    sizeStage();
    return out;
  }

  function sizeStage() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h || (w === lastW && h === lastH)) return;
    lastW = w;
    lastH = h;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // keep the whole mold in view on narrow stages
    camera.fov = w / h < 1.15 ? 30 * Math.min(1.6, 1.15 / (w / h)) : 30;
    camera.updateProjectionMatrix();
  }
  const watch = new ResizeObserver(sizeStage);
  watch.observe(host);

  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    controls.update();
    renderer.render(scene, camera);
  };
  loop();

  return {
    show,
    pictures,
    destroy() {
      cancelAnimationFrame(raf);
      watch.disconnect();
      controls.dispose();
      dispose(scene);
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
