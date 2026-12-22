/** Draws a core with three.js. Loaded only when the 3D view opens. One scene unit is a metre; the core's z is up. */
import * as T from "three";
import { CORES, heat, pieces, power, type CoreKind, type Piece } from "./core3dModel";

export type Axis = "x" | "y" | "z";
export type Turn = Record<Axis, number>;
export type CoreScene = {
  show: (kind: CoreKind, si: number) => void;
  shape: (o: { cut: number; hot: number; top: number; vessel: boolean }) => void;
  pose: (turn: Turn, tilt: number, zoom: number) => void;
  pick: (px: number, py: number) => Piece | null;
  resize: () => void;
  dispose: () => void;
};

const RADIUS: Record<CoreKind, number> = { pwr: 2.195, bwr: 2.75, msr: 0.75, pebble: 0.9 };
const PHI = Math.PI / 4;
const RAD = Math.PI / 180;

export function createCoreScene(canvas: HTMLCanvasElement, calm: boolean): CoreScene {
  const ren = new T.WebGLRenderer({ canvas, antialias: true });
  ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  ren.setClearColor(0x100c14);
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(36, 1, 0.05, 80);
  scene.add(new T.HemisphereLight(0xffffff, 0x554a60, 0.85));
  const sun = new T.DirectionalLight(0xffffff, 0.55);
  scene.add(sun);
  const turner = new T.Group(); // turns about the core's middle
  const core = new T.Group(); // origin at the bottom of the fuel
  turner.add(core);
  scene.add(turner);

  let kind: CoreKind = "pwr";
  let si = 0;
  let list: Piece[] = [];
  let ids: number[] = [];
  let mesh: T.InstancedMesh | null = null;
  let rods: { m: T.InstancedMesh; ghost: boolean }[] = [];
  let shell: T.Mesh[] = [];
  let look = { cut: 90, hot: 0, top: 100, vessel: true };
  let rodNow = 0;
  let zoomNow = 1;
  let tiltNow = 24;
  let raf = 0;
  let morph = 0;
  const m4 = new T.Matrix4();
  const col = new T.Color();

  const draw = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      ren.render(scene, cam);
    });
  };
  const free = (o: T.Object3D) => {
    o.traverse((x) => {
      const q = x as T.Mesh;
      q.geometry?.dispose();
      (q.material as T.Material | undefined)?.dispose();
      if (x instanceof T.InstancedMesh) x.dispose();
    });
    o.removeFromParent();
  };
  const fuelH = () => (CORES[kind].states[si].h ?? CORES[kind].h) / 100;
  const half = () => (look.cut * RAD) / 2;
  const slice = () => (look.top >= 100 ? Infinity : (fuelH() * look.top) / 100);
  /** Is this spot (three's x and z, metres) inside the wedge that is cut away? */
  const inCut = (x: number, z: number) => {
    const d = Math.atan2(z, x) - PHI;
    return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < half();
  };
  const nearCut = (x: number, z: number) => {
    const h = half();
    if (h < 0.02) return false;
    return [1, -1].some((s) => Math.abs(-x * Math.sin(PHI + s * h) + z * Math.cos(PHI + s * h)) < 0.09);
  };

  function fill() {
    if (!mesh) return;
    let n = 0;
    ids = [];
    const top = slice();
    list.forEach((c, i) => {
      const x = c.x / 100;
      const y = c.z / 100;
      const z = -c.y / 100;
      if (y > top || inCut(x, z) || c.v < look.hot || (look.hot > 0 && !c.fuel)) return;
      if (!c.edge && !look.hot && y < top - 0.09 && !nearCut(x, z)) return; // buried pebbles
      mesh!.setMatrixAt(n, m4.makeTranslation(x, y, z));
      if (c.fuel) col.setRGB(...heat(c.v));
      else col.setRGB(0.26, 0.23, 0.28);
      mesh!.setColorAt(n, col);
      ids[n] = i;
      n += 1;
    });
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    draw();
  }

  function rodSpots(): number[][] {
    if (kind !== "pebble") return CORES[kind].rods ?? [];
    return Array.from({ length: 10 }, (_, k) => [102.1 * Math.cos((18 + 36 * k) * RAD), 102.1 * Math.sin((18 + 36 * k) * RAD)]);
  }

  function placeRods(f: number) {
    rodNow = f;
    const H = kind === "pebble" ? 2 : CORES[kind].h / 100;
    const ex = kind === "msr" || kind === "pebble" ? 0.3 : 0.9;
    const top = kind === "pebble" ? Infinity : slice() + 0.04;
    rods.forEach(({ m, ghost }) => {
      let n = 0;
      rodSpots().forEach(([px, py]) => {
        const x = px / 100;
        const z = -py / 100;
        if (inCut(x, z) && (kind === "bwr" || ghost)) return;
        const lo = kind === "bwr" ? -ex : H * (1 - f) + 0.03;
        const hi = Math.min(kind === "bwr" ? H * f - 0.03 : H + ex, top);
        if (hi <= lo) return;
        m4.makeScale(1, hi - lo, 1);
        m4.setPosition(x, (lo + hi) / 2, z);
        m.setMatrixAt(n, m4);
        n += 1;
      });
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
    });
    draw();
  }

  function placeShell() {
    shell.forEach(free);
    shell = [];
    if (look.vessel) {
      const h = half();
      const start = PHI + h;
      const len = 2 * Math.PI - 2 * h;
      // Only the far wall is drawn, so the near one never hazes the colours.
      const add = (g: T.BufferGeometry, y: number, opacity: number, side: T.Side = T.BackSide) => {
        const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0xc9b79c, transparent: true, opacity, side, depthWrite: false }));
        m.position.y = y;
        core.add(m);
        shell.push(m);
        return m;
      };
      if (kind === "pebble") add(new T.RingGeometry(0.9, 1.9, 64, 1, start - Math.PI / 2, len), -0.04, 0.25, T.DoubleSide).rotation.x = -Math.PI / 2;
      else {
        const H = CORES[kind].h / 100 + 0.7;
        for (const [r, o] of [[1, 0.2], [1.05, 0.13]]) add(new T.CylinderGeometry(RADIUS[kind] * r, RADIUS[kind] * r, H, 72, 1, true, start, len), H / 2 - 0.35, o);
      }
    }
    draw();
  }

  function build() {
    cancelAnimationFrame(morph);
    if (mesh) free(mesh);
    rods.forEach((r) => free(r.m));
    const p = CORES[kind];
    list = pieces(kind, si);
    const w = ((p.w ?? 6) * 0.93) / 100;
    const g = kind === "pebble" ? new T.IcosahedronGeometry(0.03, 1) : new T.BoxGeometry(w, ((p.h / p.states[0].a.length) * 0.95) / 100, w);
    mesh = new T.InstancedMesh(g, new T.MeshLambertMaterial(), list.length);
    mesh.frustumCulled = false;
    core.add(mesh);
    rods = [];
    const blades = [[0.248, 0.016], [0.016, 0.248]];
    const n = rodSpots().length;
    for (const ghost of kind === "pwr" || kind === "msr" ? [false, true] : [false]) {
      const shapes =
        kind === "bwr"
          ? blades.map(([a, b]) => new T.BoxGeometry(a, 1, b))
          : kind === "pwr"
            ? [new T.BoxGeometry(0.11, 1, 0.11)]
            : [new T.CylinderGeometry(kind === "msr" ? 0.02 : 0.0545, kind === "msr" ? 0.02 : 0.0545, 1, 14)];
      for (const geo of shapes) {
        const m = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ color: 0xf6efe2, transparent: ghost, opacity: ghost ? 0.16 : 1, depthTest: !ghost, depthWrite: !ghost }), n);
        m.frustumCulled = false;
        rods.push({ m, ghost });
        core.add(m);
      }
    }
    core.position.y = -fuelH() / 2;
    placeShell();
    placeRods(p.states[si].rod);
    fill();
  }

  const pose = (turn: Turn, tilt: number, zoom: number) => {
    const q = (x: number, y: number, z: number, a: number) => new T.Quaternion().setFromAxisAngle(new T.Vector3(x, y, z), a * RAD);
    // The core spins about its own z first; x (left to right) and y (front to back) then tip it over.
    turner.quaternion.copy(q(0, 0, -1, turn.y)).multiply(q(1, 0, 0, turn.x)).multiply(q(0, 1, 0, turn.z));
    tiltNow = tilt;
    zoomNow = zoom;
    const H = (kind === "pebble" ? 1.75 : CORES[kind].h / 100) / 2;
    const size = kind === "pebble" ? 1.35 : Math.hypot(RADIUS[kind], H + 0.35);
    const d = (size / Math.sin(Math.atan(Math.tan((cam.fov * RAD) / 2) * Math.min(1, cam.aspect)))) * zoom * 0.95;
    const e = tilt * RAD;
    cam.up.set(0, Math.cos(e), -Math.sin(e));
    cam.position.set(0, d * Math.sin(e), d * Math.cos(e));
    cam.lookAt(0, 0, 0);
    sun.position.copy(cam.position).add(new T.Vector3(-2, 4, 1));
    draw();
    last = turn;
  };
  let last: Turn = { x: 0, y: 0, z: 0 };

  return {
    show(k, i) {
      const same = mesh && k === kind && CORES[k].states[i].h === CORES[k].states[si].h;
      kind = k;
      si = i;
      if (!same) {
        build();
        pose(last, tiltNow, zoomNow);
        return;
      }
      cancelAnimationFrame(morph);
      const s = CORES[k].states[i];
      const from = list.map((c) => c.v);
      const to = list.map((c) => power(c, s));
      const rod0 = rodNow;
      const t0 = performance.now();
      const step = () => {
        const u = calm ? 1 : Math.min(1, (performance.now() - t0) / 600);
        const e = u * u * (3 - 2 * u);
        list.forEach((c, j) => (c.v = from[j] + (to[j] - from[j]) * e));
        placeRods(rod0 + (s.rod - rod0) * e);
        fill();
        if (u < 1) morph = requestAnimationFrame(step);
      };
      step();
    },
    shape(o) {
      const shellToo = o.cut !== look.cut || o.vessel !== look.vessel;
      look = o;
      if (!mesh) return;
      if (shellToo) placeShell();
      placeRods(rodNow);
      fill();
    },
    pose,
    pick(px, py) {
      if (!mesh) return null;
      const r = canvas.getBoundingClientRect();
      const ray = new T.Raycaster();
      scene.updateMatrixWorld();
      ray.setFromCamera(new T.Vector2(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2), cam);
      const hit = ray.intersectObject(mesh)[0];
      return hit?.instanceId === undefined ? null : list[ids[hit.instanceId]];
    },
    resize() {
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      ren.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      pose(last, tiltNow, zoomNow);
    },
    dispose() {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(morph);
      raf = -1;
      free(turner);
      ren.dispose();
    },
  };
}
