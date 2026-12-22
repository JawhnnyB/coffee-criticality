/**
 * Each reactor at three zoom levels, in the 3D core's colours: its fuel, a block of it, the whole core. One renderer
 * draws all three and copies each to its card. Colours are power from the 20 December OpenMC runs: the hottest
 * assembly, channel or pebble, times the height curve. There is no pin-by-pin data, so pins in one slice are alike.
 */
import * as T from "three";
import { CORES, heat, pieces, type CoreKind } from "./core3dModel";
import type { DesignScale } from "./plant";

const DARK = 0x100c14;
const STEEL = 0xb8b0a4;
const WHITE = 0xf6efe2;
const CUT = Math.PI / 2; // the wedge taken out, as in the core view
const PHI = Math.PI / 4;
/** Guide tubes in a standard 17x17 assembly, counted from the middle. The middle one is for instruments. */
const GUIDES = new Set(["0,0", "0,3", "0,6", "3,0", "3,3", "3,6", "6,0", "6,3", "5,5"]);
/** The two water rods in the 8x8 bundle, by row and column. */
const WATER = new Set(["3,3", "4,4"]);

/** The state the 3D view opens on: rods out, or the pebble bed as it goes critical. */
const stateOf = (k: CoreKind) => CORES[k].states[k === "pebble" ? 2 : 0];
/** Power in the hottest column at a height, 0 (bottom) to 1 (top). */
function at(kind: CoreKind, u: number) {
  const { a, r, p } = stateOf(kind);
  const x = Math.max(0, Math.min(a.length - 1, u * a.length - 0.5));
  const i = Math.min(a.length - 2, Math.floor(x));
  return Math.max(...(r ?? p ?? [1])) * (a[i] + (a[i + 1] - a[i]) * (x - i));
}
const lambert = (color: number, o: T.MeshLambertMaterialParameters = {}) => new T.MeshLambertMaterial({ color, ...o });
const inCut = (x: number, z: number) => {
  const d = Math.atan2(z, x) - PHI;
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < CUT / 2;
};

function many(geo: T.BufferGeometry, spots: { x: number; y: number; z: number; v?: number }[], color = 0xffffff) {
  const m = new T.InstancedMesh(geo, lambert(color), Math.max(1, spots.length));
  m.count = spots.length;
  const m4 = new T.Matrix4();
  const c = new T.Color();
  spots.forEach((p, i) => {
    m.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z));
    if (p.v !== undefined) m.setColorAt(i, c.setRGB(...heat(p.v)));
  });
  m.frustumCulled = false;
  return m;
}

/** A shortened fuel rod: a stack of pellets, the cladding cut open, a spring on top and a plug at each end. */
function rod(kind: CoreKind) {
  const g = new T.Group();
  const n = 12;
  const h = 0.44;
  const H = n * h;
  const gas = 0.95;
  const pellets = Array.from({ length: n }, (_, i) => ({ x: 0, y: (i + 0.5) * h, z: 0, v: at(kind, (i + 0.5) / n) }));
  g.add(many(new T.CylinderGeometry(0.4, 0.4, h * 0.86, 28), pellets));
  g.add(many(new T.CylinderGeometry(0.36, 0.36, h, 28), pellets.map((p) => ({ ...p, v: p.v * 0.9 }))));
  const open = 2.2;
  const wall = (r: number, side: T.Side, color: number) => {
    const m = new T.Mesh(new T.CylinderGeometry(r, r, H + gas, 48, 1, true, open / 2, 2 * Math.PI - open), lambert(color, { side }));
    m.position.y = (H + gas) / 2;
    g.add(m);
  };
  wall(0.52, T.FrontSide, STEEL);
  wall(0.45, T.BackSide, 0x6d665f);
  for (const a of [open / 2, -open / 2]) {
    const lip = new T.Mesh(new T.BoxGeometry(0.02, H + gas, 0.075), lambert(0xe2dacd));
    lip.position.set(Math.sin(a) * 0.485, (H + gas) / 2, Math.cos(a) * 0.485);
    lip.rotation.y = a;
    g.add(lip);
  }
  const coil = Array.from({ length: 121 }, (_, i) => new T.Vector3(0.3 * Math.cos(i * 0.36), H + 0.05 + (i / 120) * (gas - 0.1), 0.3 * Math.sin(i * 0.36)));
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(coil), 240, 0.045, 6), lambert(WHITE)));
  for (const [y, s] of [[-0.16, -1], [H + gas + 0.16, 1]]) {
    const plug = new T.Mesh(new T.CylinderGeometry(s > 0 ? 0.3 : 0.52, s > 0 ? 0.52 : 0.3, 0.34, 32), lambert(STEEL));
    plug.position.y = y;
    g.add(plug);
  }
  g.position.y = -(H + gas) / 2;
  const roll = new T.Group();
  roll.add(g);
  return roll;
}

/** A bundle of rods with a corner cut away. PWR: 17x17, control rods drawn out of the top. BWR: 8x8 in a box, with a blade beside it. */
function assembly(kind: "pwr" | "bwr") {
  const g = new T.Group();
  const lev = stateOf(kind).a.length;
  const H = 24;
  const n = kind === "pwr" ? 17 : 8;
  const step = 16 / (n - 1);
  const fuel: { x: number; y: number; z: number; v: number }[] = [];
  const guide: { x: number; y: number; z: number }[] = [];
  for (let a = 0; a < n; a += 1)
    for (let b = 0; b < n; b += 1) {
      const i = -8 + a * step;
      const j = -8 + b * step;
      if (i > 0 && j > 0) continue;
      if (kind === "pwr" ? GUIDES.has(`${Math.abs(i)},${Math.abs(j)}`) : WATER.has(`${a},${b}`)) guide.push({ x: i, y: H / 2, z: j });
      else for (let k = 0; k < lev; k += 1) fuel.push({ x: i, y: ((k + 0.5) * H) / lev, z: j, v: at(kind, (k + 0.5) / lev) });
    }
  const fat = step * 0.4;
  g.add(many(new T.CylinderGeometry(fat, fat, (H / lev) * 0.94, kind === "pwr" ? 10 : 18), fuel));
  g.add(many(new T.CylinderGeometry(fat * 1.15, fat * 1.15, H + 0.6, 16), guide, 0x8f98a3));
  if (kind === "pwr") {
    const rods = guide.filter((p) => p.x || p.z);
    g.add(many(new T.CylinderGeometry(0.34, 0.34, 5, 12), rods.map((p) => ({ ...p, y: H + 2.6 })), WHITE));
  }
  const e = kind === "pwr" ? 8.7 : 9.3;
  const c = kind === "pwr" ? 0.5 : 0.05;
  const wall = (x: number, z: number, x2: number, z2: number, y: number, h: number, thick: number, o: T.MeshLambertMaterialParameters = {}) => {
    const m = new T.Mesh(new T.BoxGeometry(Math.hypot(x2 - x, z2 - z), h, thick), lambert(STEEL, o));
    m.position.set((x + x2) / 2, y, (z + z2) / 2);
    m.rotation.y = Math.atan2(-(z2 - z), x2 - x);
    g.add(m);
  };
  // Spacer grids: thin bands that follow the cut.
  const pts = [[-e, -e], [e, -e], [e, c], [c, c], [c, e], [-e, e]];
  for (const y of [0.5, H * 0.34, H * 0.67, H - 0.5]) pts.forEach(([x, z], i) => wall(x, z, ...(pts[(i + 1) % 6] as [number, number]), y, 0.55, 0.12));
  if (kind === "bwr") {
    // The channel box, clear so the rods show, and the cross-shaped blade part way up beside its corner.
    const clear = { transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide };
    wall(-e, -e, -e, e, H / 2, H, 0.15, clear);
    wall(-e, -e, e, -e, H / 2, H, 0.15, clear);
    const x = e + 1;
    const z = -e - 1;
    for (const [w, d] of [[13, 0.7], [0.7, 13]]) {
      const m = new T.Mesh(new T.BoxGeometry(w, 15, d), lambert(WHITE));
      m.position.set(x, 3, z);
      g.add(m);
    }
  }
  g.position.y = kind === "pwr" ? -(H + 4) / 2 : -(H - 2) / 2;
  const spin = new T.Group();
  spin.add(g);
  return spin;
}

/** One fuel pebble with a wedge out: a graphite shell round thousands of coated specks, and one speck enlarged. */
function pebble() {
  const g = new T.Group();
  const v = Math.max(...stateOf("pebble").a.map((_, i, a) => at("pebble", (i + 0.5) / a.length)));
  const hot = new T.Color().setRGB(...heat(v));
  const ball = (r: number, color: T.ColorRepresentation, cut: number, side: T.Side = T.DoubleSide) =>
    new T.Mesh(new T.SphereGeometry(r, 48, 32, Math.PI / 2 + cut / 2, 2 * Math.PI - cut), new T.MeshLambertMaterial({ color, side }));
  const face = (r0: number, r1: number, color: T.ColorRepresentation, a: number) => {
    const m = new T.Mesh(new T.RingGeometry(r0, r1, 40, 1, -Math.PI / 2, Math.PI), new T.MeshLambertMaterial({ color, side: T.DoubleSide }));
    m.rotation.y = a;
    return m;
  };
  const cutaway = (at0: T.Vector3, shells: [number, T.ColorRepresentation][], cut: number) => {
    const b = new T.Group();
    b.add(ball(shells[0][0], shells[0][1], cut));
    shells.forEach(([r, color], i) => {
      const inner = shells[i + 1]?.[0] ?? 0;
      for (const s of [-1, 1]) b.add(face(inner, r, color, -Math.PI / 2 + (s * cut) / 2));
    });
    b.position.copy(at0);
    return b;
  };
  const cut = 2.0;
  const big = cutaway(new T.Vector3(0, 0, 0), [[1, 0x5b5560], [0.84, 0x37323d]], cut);
  const specks: { x: number; y: number; z: number }[] = [];
  for (const s of [-1, 1])
    for (let i = 0; i < 110; i += 1) {
      // A sunflower spread on each cut face, so the specks look scattered but never overlap.
      const r = 0.8 * Math.sqrt((i + 0.5) / 110);
      const t = -Math.PI / 2 + (((i * 0.618034) % 1) * Math.PI);
      const a = -Math.PI / 2 + (s * cut) / 2;
      specks.push({ x: r * Math.cos(t) * Math.cos(a), y: r * Math.sin(t), z: -r * Math.cos(t) * Math.sin(a) });
    }
  big.add(many(new T.SphereGeometry(0.034, 10, 8), specks.map((p) => ({ ...p, v }))));
  g.add(big);
  g.add(cutaway(new T.Vector3(1.95, 0.1, 0.1), [[0.62, 0x4a444f], [0.55, 0xd8c9a2], [0.48, 0x5f5866], [0.41, 0x2a2630], [0.29, hot]], cut));
  g.position.x = -0.8;
  const spin = new T.Group();
  spin.add(g);
  return spin;
}

/** A scoop of the bed: fuel pebbles in their own colours and plain graphite ones in grey, a corner cut away. */
function pack() {
  const g = new T.Group();
  const s = stateOf("pebble");
  const mid = (s.h ?? 100) / 2;
  const list = pieces("pebble", 2).filter((c) => Math.abs(c.x) < 21 && Math.abs(c.y) < 21 && Math.abs(c.z - mid) < 21 && !(c.x > -1 && -c.y > -1));
  const put = (fuel: boolean) => list.filter((c) => c.fuel === fuel).map((c) => ({ x: c.x, y: c.z - mid, z: -c.y, v: fuel ? c.v : undefined }));
  g.add(many(new T.SphereGeometry(3, 20, 14), put(true)));
  g.add(many(new T.SphereGeometry(3, 20, 14), put(false), 0x4a434e));
  const spin = new T.Group();
  spin.add(g);
  return spin;
}

/** Graphite blocks with a groove of fuel salt down each side. One block, or a stack of them with a corner cut away. */
function graphite(n: number, H: number) {
  const g = new T.Group();
  const lev = 32;
  const salt: Record<"x" | "z", { x: number; y: number; z: number; v: number }[]> = { x: [], z: [] };
  const blocks: { x: number; y: number; z: number }[] = [];
  const o = (n - 1) / 2;
  for (let a = 0; a < n; a += 1)
    for (let b = 0; b < n; b += 1) {
      const x = a - o;
      const z = b - o;
      if (n > 1 && x > 0 && z > 0) continue;
      blocks.push({ x, y: H / 2, z });
      for (let k = 0; k < lev; k += 1) {
        const y = ((k + 0.5) * H) / lev;
        const v = at("msr", (k + 0.5) / lev);
        for (const s of [-0.41, 0.41]) {
          salt.x.push({ x: x + s, y, z, v });
          salt.z.push({ x, y, z: z + s, v });
        }
      }
    }
  g.add(many(new T.BoxGeometry(0.97, H * 0.998, 0.97), blocks, 0x575060));
  g.add(many(new T.BoxGeometry(0.2, (H / lev) * 0.97, 0.6), salt.x));
  g.add(many(new T.BoxGeometry(0.6, (H / lev) * 0.97, 0.2), salt.z));
  // The salt runs through, so it shows a little at each end.
  for (const y of [-0.02, H + 0.02]) {
    const v = at("msr", y > 1 ? 1 : 0);
    g.add(many(new T.BoxGeometry(0.2, 0.06, 0.6), blocks.flatMap((c) => [-0.41, 0.41].map((s) => ({ x: c.x + s, y, z: c.z, v })))));
    g.add(many(new T.BoxGeometry(0.6, 0.06, 0.2), blocks.flatMap((c) => [-0.41, 0.41].map((s) => ({ x: c.x, y, z: c.z + s, v })))));
  }
  g.position.y = -H / 2;
  const spin = new T.Group();
  spin.add(g);
  return spin;
}

/** The whole core, as the 3D view draws it. */
function core(kind: CoreKind) {
  const g = new T.Group();
  const p = CORES[kind];
  const s = stateOf(kind);
  const ph = PHI;
  const near = (x: number, z: number) => [1, -1].some((q) => Math.abs(-x * Math.sin(ph + (q * CUT) / 2) + z * Math.cos(ph + (q * CUT) / 2)) < 0.09);
  const all = pieces(kind, kind === "pebble" ? 2 : 0)
    .map((c) => ({ x: c.x / 100, y: c.z / 100, z: -c.y / 100, v: c.fuel ? c.v : undefined, edge: c.edge }))
    .filter((c) => !inCut(c.x, c.z) && (c.edge || near(c.x, c.z)));
  const H = (s.h ?? p.h) / 100;
  if (kind === "pebble") {
    g.add(many(new T.IcosahedronGeometry(0.03, 1), all.filter((c) => c.v !== undefined)));
    g.add(many(new T.IcosahedronGeometry(0.03, 1), all.filter((c) => c.v === undefined), 0x42393f));
  } else {
    const w = ((p.w ?? 21) * 0.93) / 100;
    g.add(many(new T.BoxGeometry(w, ((p.h / s.a.length) * 0.95) / 100, w), all));
    const up = kind === "msr" ? 0.3 : 0.9;
    const spots = (p.rods ?? []).map(([x, y]) => ({ x: x / 100, y: kind === "bwr" ? -up / 2 : H + up / 2, z: -y / 100 })).filter((c) => !inCut(c.x, c.z));
    const shapes =
      kind === "pwr" ? [new T.BoxGeometry(0.11, up, 0.11)] : kind === "msr" ? [new T.CylinderGeometry(0.02, 0.02, up, 12)] : [new T.BoxGeometry(0.248, up, 0.016), new T.BoxGeometry(0.016, up, 0.248)];
    for (const q of shapes) g.add(many(q, spots, WHITE));
  }
  g.position.y = kind === "bwr" ? -(H - 0.6) / 2 : -(H + (kind === "pwr" ? 0.6 : kind === "msr" ? 0.2 : 0)) / 2;
  const spin = new T.Group();
  spin.add(g);
  return spin;
}

type View = { scene: T.Scene; w: number; h: number; tilt: number; pose: (swing: number, tall: boolean) => void };

export function createScaleScene(kind: CoreKind) {
  const ren = new T.WebGLRenderer({ antialias: true });
  ren.setClearColor(DARK);
  const cam = new T.PerspectiveCamera(24, 1, 0.1, 400);
  const views = {} as Record<DesignScale, View>;
  const add = (id: DesignScale, body: T.Group, w: number, h: number, tilt: number, pose: (b: T.Group, s: number, tall: boolean) => void) => {
    const scene = new T.Scene();
    scene.add(new T.HemisphereLight(0xffffff, 0x554a60, 0.85), body);
    const sun = new T.DirectionalLight(0xffffff, 0.55);
    sun.position.set(-2, 6, 6);
    scene.add(sun);
    views[id] = { scene, w, h, tilt, pose: (s, tall) => pose(body, s, tall) };
  };
  const across = (b: T.Group, s: number, tall: boolean, roll: number) => {
    b.rotation.set(0, 0, 0);
    b.rotateZ(tall ? -0.3 : -1.2);
    b.rotateX(0.12);
    b.rotateY(roll + s * 0.45);
  };
  const stand = (b: T.Group, s: number) => void b.rotation.set(0, -PHI + 0.1 + s * 0.5, 0);
  // Long things lie across a wide card and stand up in a narrow one, rolling a little; the rest stand and turn.
  if (kind === "pwr" || kind === "bwr") {
    add("rod", rod(kind), 7.3, 3.3, 0, (b, s, tall) => across(b, s, tall, -0.35));
    add("assembly", assembly(kind), 27, kind === "pwr" ? 35 : 34, 24, stand);
  } else if (kind === "msr") {
    add("rod", graphite(1, 6.4), 7.4, 3.3, 0, (b, s, tall) => across(b, s, tall, 0.5));
    add("assembly", graphite(6, 7.4), 9.4, 11.4, 24, stand);
  } else {
    add("rod", pebble(), 4.1, 2.3, 8, (b, s) => void b.rotation.set(0, s * 0.35, 0));
    add("assembly", pack(), 62, 62, 24, stand);
  }
  const [w, h] = { pwr: [4.6, 5.7], bwr: [5.7, 6.4], msr: [1.75, 2.35], pebble: [2.1, 1.75] }[kind];
  add("core", core(kind), w, h, 24, stand);

  return {
    draw(id: DesignScale, to: HTMLCanvasElement, swing: number) {
      const v = views[id];
      const px = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(to.clientWidth * px));
      const h = Math.max(1, Math.round(to.clientHeight * px));
      if (to.width !== w || to.height !== h) Object.assign(to, { width: w, height: h });
      ren.setSize(w, h, false);
      cam.aspect = w / h;
      const tall = cam.aspect < 1;
      const [vw, vh] = tall && id === "rod" && kind !== "pebble" ? [v.h, v.w] : [v.w, v.h];
      const need = Math.max(vh, vw / cam.aspect);
      const d = need / 2 / Math.tan((cam.fov * Math.PI) / 360);
      const e = (v.tilt * Math.PI) / 180;
      cam.position.set(0, d * Math.sin(e), d * Math.cos(e));
      cam.lookAt(0, 0, 0);
      cam.updateProjectionMatrix();
      v.pose(swing, tall);
      ren.render(v.scene, cam);
      to.getContext("2d")?.drawImage(ren.domElement, 0, 0);
    },
    dispose() {
      for (const v of Object.values(views))
        v.scene.traverse((o) => {
          const m = o as T.Mesh;
          m.geometry?.dispose();
          (m.material as T.Material | undefined)?.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        });
      ren.dispose();
    },
  };
}
