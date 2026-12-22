/**
 * The PWR at three zoom levels, in the 3D core's colours: one fuel rod, one 17x17 assembly, the whole core. One renderer
 * draws all three and copies each to its card. The rod and the assembly use the hottest assembly's power times the
 * height curve from the 20 December OpenMC runs; there is no pin-by-pin data, so pins in one slice are alike.
 */
import * as T from "three";
import { CORES, heat, pieces } from "./core3dModel";
import type { DesignScale } from "./plant";

const DARK = 0x100c14;
const STEEL = 0xb8b0a4;
const WHITE = 0xf6efe2;
const CUT = Math.PI / 2; // the wedge taken out, as in the core view
const PHI = Math.PI / 4;
/** Guide tubes in a standard 17x17 assembly, counted from the middle. The middle one is for instruments. */
const GUIDES = new Set(["0,0", "0,3", "0,6", "3,0", "3,3", "3,6", "6,0", "6,3", "5,5"]);

const s0 = CORES.pwr.states[0];
const peak = Math.max(...(s0.r ?? [1]));
/** Power at a height, 0 (bottom) to 1 (top). */
function at(u: number) {
  const x = Math.max(0, Math.min(s0.a.length - 1, u * s0.a.length - 0.5));
  const i = Math.min(s0.a.length - 2, Math.floor(x));
  return peak * (s0.a[i] + (s0.a[i + 1] - s0.a[i]) * (x - i));
}
const lambert = (color: number, o: T.MeshLambertMaterialParameters = {}) => new T.MeshLambertMaterial({ color, ...o });
const inCut = (x: number, z: number) => {
  const d = Math.atan2(z, x) - PHI;
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < CUT / 2;
};

function many(geo: T.BufferGeometry, spots: { x: number; y: number; z: number; v?: number }[], color = 0xffffff) {
  const m = new T.InstancedMesh(geo, lambert(color), spots.length);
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
function rod() {
  const g = new T.Group();
  const n = 12;
  const h = 0.44;
  const H = n * h;
  const gas = 0.95;
  const pellets = Array.from({ length: n }, (_, i) => ({ x: 0, y: (i + 0.5) * h, z: 0, v: at((i + 0.5) / n) }));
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

/** One 17x17 assembly with a corner cut away, its control rods partly drawn out of the top. */
function assembly() {
  const g = new T.Group();
  const lev = s0.a.length;
  const H = 24;
  const fuel: { x: number; y: number; z: number; v: number }[] = [];
  const guide: { x: number; y: number; z: number }[] = [];
  for (let i = -8; i <= 8; i += 1)
    for (let j = -8; j <= 8; j += 1) {
      if (inCut(i, j) && i > 0 && j > 0) continue;
      if (GUIDES.has(`${Math.abs(i)},${Math.abs(j)}`)) guide.push({ x: i, y: H / 2, z: j });
      else for (let k = 0; k < lev; k += 1) fuel.push({ x: i, y: ((k + 0.5) * H) / lev, z: j, v: at((k + 0.5) / lev) });
    }
  g.add(many(new T.CylinderGeometry(0.4, 0.4, (H / lev) * 0.94, 10), fuel));
  g.add(many(new T.CylinderGeometry(0.46, 0.46, H + 0.6, 12), guide, 0x8f98a3));
  const rods = guide.filter((p) => p.x || p.z);
  g.add(many(new T.CylinderGeometry(0.34, 0.34, 5, 12), rods.map((p) => ({ ...p, y: H + 2.6 })), WHITE));
  for (const y of [0.5, H * 0.34, H * 0.67, H - 0.5]) {
    // A spacer grid: a thin band that follows the cut.
    const pts = [[-8.7, -8.7], [8.7, -8.7], [8.7, 0.5], [0.5, 0.5], [0.5, 8.7], [-8.7, 8.7]];
    pts.forEach(([x, z], i) => {
      const [x2, z2] = pts[(i + 1) % pts.length];
      const len = Math.hypot(x2 - x, z2 - z);
      const m = new T.Mesh(new T.BoxGeometry(len, 0.55, 0.12), lambert(STEEL));
      m.position.set((x + x2) / 2, y, (z + z2) / 2);
      m.rotation.y = Math.atan2(-(z2 - z), x2 - x);
      g.add(m);
    });
  }
  g.position.y = -(H + 4) / 2;
  const spin = new T.Group();
  spin.add(g);
  return spin;
}

/** The whole core, as the 3D view draws it. */
function core() {
  const g = new T.Group();
  const p = CORES.pwr;
  const list = pieces("pwr", 0).map((c) => ({ x: c.x / 100, y: c.z / 100, z: -c.y / 100, v: c.v })).filter((c) => !inCut(c.x, c.z));
  const w = ((p.w ?? 21) * 0.93) / 100;
  g.add(many(new T.BoxGeometry(w, ((p.h / s0.a.length) * 0.95) / 100, w), list));
  const rods = (p.rods ?? []).map(([x, y]) => ({ x: x / 100, y: p.h / 100 + 0.45, z: -y / 100 })).filter((c) => !inCut(c.x, c.z));
  g.add(many(new T.BoxGeometry(0.11, 0.9, 0.11), rods, WHITE));
  g.position.y = -(p.h / 100 + 0.6) / 2;
  const spin = new T.Group();
  spin.add(g);
  return spin;
}

type View = { scene: T.Scene; w: number; h: number; tilt: number; pose: (swing: number, tall: boolean) => void };

export function createScaleScene() {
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
  // The rod lies across a wide card and stands up in a narrow one, rolling a little; the other two stand and turn.
  add("rod", rod(), 7.3, 3.3, 0, (b, s, tall) => {
    b.rotation.set(0, 0, 0);
    b.rotateZ(tall ? -0.3 : -1.2);
    b.rotateX(0.12);
    b.rotateY(-0.35 + s * 0.45);
  });
  add("assembly", assembly(), 27, 35, 24, (b, s) => b.rotation.set(0, -PHI + 0.1 + s * 0.5, 0));
  add("core", core(), 4.6, 5.7, 24, (b, s) => b.rotation.set(0, -PHI + 0.1 + s * 0.5, 0));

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
      const [vw, vh] = tall && id === "rod" ? [v.h, v.w] : [v.w, v.h];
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
