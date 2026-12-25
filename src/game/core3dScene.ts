/** Draws a core with three.js. Loaded only when the 3D view opens. One scene unit is a metre; the core's z is up. */
import * as T from "three";
import { CORES, heat, pieces, power, type CoreKind, type Piece } from "./core3dModel";
import { fitCam } from "./fit3d";
import type { PlantModel, PlantTap } from "./plant3dModel";

export type Axis = "x" | "y" | "z";
export type Turn = Record<Axis, number>;
export type CoreScene = {
  show: (kind: CoreKind, si: number) => void;
  shape: (o: { cut: number; hot: number; top: number; vessel: boolean }) => void;
  /** `snug` fits the camera to an upright core. Without it the core has room to tumble any way round. */
  pose: (turn: Turn, tilt: number, zoom: number, snug?: boolean) => void;
  /** Live plant: how bright the power is (1 is full power) and how far the rods are in, or null for the run's own. */
  live: (level: number, rods: number | null) => void;
  /** Coolant specks: moves them on by `dt` seconds. `steam` is the share of the way up that is steam (BWR). */
  flow: (dt: number, speed: number, count: number, steam: number) => void;
  pick: (px: number, py: number) => Piece | null;
  /** Puts the whole plant round the core, or takes it away. `back` is how far the camera has stepped back, 0 to 1. */
  plant: (p: PlantModel | null, back: number) => void;
  /** Draw again: something in the plant has changed. */
  touch: () => void;
  /** The nearest part of the plant under the pointer, unless a piece of the core is in front of it. */
  pickPart: (px: number, py: number) => PlantTap | null;
  resize: () => void;
  dispose: () => void;
};

const RADIUS: Record<CoreKind, number> = { pwr: 2.195, bwr: 2.75, msr: 0.75, pebble: 0.9 };
const RAD = Math.PI / 180;

/** How far each core reaches with its rods and vessel: [radius, height] rings, metres, up from the bottom of the fuel. */
function reach(kind: CoreKind): [number, number][] {
  const H = CORES[kind].h / 100;
  const r = RADIUS[kind];
  if (kind === "pebble") return [[1.32, -0.04], [1.16, 2.3]];
  if (kind === "bwr") return [[r, -0.95], [r * 1.05, -0.35], [r * 1.05, H + 0.35]];
  return [[r * 1.05, -0.35], [r * 1.05, H + 0.35], [r * 0.75, H + (kind === "msr" ? 0.35 : 0.95)]];
}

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
  let snugNow = false;
  let glow = 1;
  let rodLive: number | null = null;
  let specks: { m: T.InstancedMesh; at: Float32Array } | null = null;
  let raf = 0;
  let morph = 0;
  let plant: PlantModel | null = null;
  let back = 0;
  /** Which way the core's cut faces. With the plant round it, the cut looks out of the side of the plant that opens. */
  let phi = Math.PI / 4;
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
    const d = Math.atan2(z, x) - phi;
    return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < half();
  };
  const nearCut = (x: number, z: number) => {
    const h = half();
    if (h < 0.02) return false;
    return [1, -1].some((s) => Math.abs(-x * Math.sin(phi + s * h) + z * Math.cos(phi + s * h)) < 0.09);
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
      if (c.fuel) col.setRGB(...heat(c.v * glow));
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
    if (look.vessel && !plant) {
      const h = half();
      const start = phi + h;
      const len = 2 * Math.PI - 2 * h;
      // Only the far wall is drawn, so the near one never hazes the colours.
      const add = (g: T.BufferGeometry, y: number, opacity: number, side: T.Side = T.BackSide) => {
        const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0xc9b79c, transparent: true, opacity, side, depthWrite: false }));
        m.position.y = y;
        core.add(m);
        shell.push(m);
        return m;
      };
      if (kind === "pebble") add(new T.RingGeometry(0.9, 1.3, 64, 1, start - Math.PI / 2, len), -0.04, 0.25, T.DoubleSide).rotation.x = -Math.PI / 2;
      else {
        const H = CORES[kind].h / 100 + 0.7;
        for (const [r, o] of [[1, 0.2], [1.05, 0.13]]) add(new T.CylinderGeometry(RADIUS[kind] * r, RADIUS[kind] * r, H, 72, 1, true, start, len), H / 2 - 0.35, o);
      }
    }
    draw();
  }

  /** The middle of everything drawn, rods included, sits on the turning point. */
  const middleOf = (rings: [number, number][]) => -(Math.min(...rings.map(([, y]) => y)) + Math.max(...rings.map(([, y]) => y))) / 2;
  const middle = () => {
    const here = middleOf(reach(kind));
    return plant ? here + (middleOf(plant.rings) - here) * back : here;
  };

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
    if (specks) free(specks.m);
    specks = null;
    core.position.y = middle();
    placeShell();
    placeRods(rodLive ?? p.states[si].rod);
    fill();
  }

  /** Specks of coolant in the open wedge, where they can be seen. Helium goes down through the pebbles, the rest go up. */
  function flow(dt: number, speed: number, count: number, steam: number) {
    const H = kind === "pebble" ? 1.75 : CORES[kind].h / 100;
    const R = RADIUS[kind];
    const N = 160;
    if (!specks) {
      const size = R * 0.013;
      const m = new T.InstancedMesh(new T.BoxGeometry(size, size, size), new T.MeshBasicMaterial(), N);
      m.frustumCulled = false;
      const at = new Float32Array(N * 3);
      for (let i = 0; i < N; i += 1) {
        // Spread evenly over the wedge; the golden ratio keeps any two apart.
        const r = R * 0.97 * Math.sqrt(((i * 0.618034) % 1) * 0.9 + 0.08);
        const a = phi + (((i * 0.754878) % 1) - 0.5) * half() * 1.7;
        at.set([r * Math.cos(a), ((i * 0.569841) % 1) * H, r * Math.sin(a)], i * 3);
      }
      specks = { m, at };
      core.add(m);
    }
    const { m, at } = specks;
    const dir = kind === "pebble" ? -1 : 1;
    const n = Math.max(0, Math.min(N, Math.round(count)));
    for (let i = 0; i < n; i += 1) {
      let y = at[i * 3 + 1] + dir * speed * dt * H;
      if (y > H) y -= H;
      if (y < 0) y += H;
      at[i * 3 + 1] = y;
      const up = kind === "pebble" ? 1 - y / H : y / H;
      const gas = kind === "bwr" && up > 1 - steam;
      const s = gas ? 1.6 + 1.6 * ((up - 1 + steam) / Math.max(steam, 0.01)) : 1;
      m4.makeScale(s, s, s);
      m4.setPosition(at[i * 3], y, at[i * 3 + 2]);
      m.setMatrixAt(i, m4);
      // Steam is white. Everything else warms on the way through, blue to purple to red.
      if (gas) col.setHex(0xf6efe2);
      else col.setRGB(...heat(0.8 + up * 0.9 * Math.min(1, glow + 0.15)));
      m.setColorAt(i, col);
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    draw();
  }

  const pose = (turn: Turn, tilt: number, zoom: number, snug = false) => {
    const q = (x: number, y: number, z: number, a: number) => new T.Quaternion().setFromAxisAngle(new T.Vector3(x, y, z), a * RAD);
    // The core spins about its own z first; x (left to right) and y (front to back) then tip it over.
    turner.quaternion.copy(q(0, 0, -1, turn.y)).multiply(q(1, 0, 0, turn.x)).multiply(q(0, 1, 0, turn.z));
    tiltNow = tilt;
    zoomNow = zoom;
    snugNow = snug;
    const rings = reach(kind);
    const pts: T.Vector3[] = [];
    const aside = plant ? back * (1 - Math.min(1, Math.max(0, 1 - zoom) / 0.6)) : 0;
    core.position.set(-(plant?.mid.x ?? 0) * aside, middle(), -(plant?.mid.z ?? 0) * aside);
    if (plant) {
      // Room for the plant however it is tipped, but not for its spin, so the camera holds still while it turns.
      const tip = q(0, 0, -1, turn.y).multiply(q(1, 0, 0, turn.x));
      const mid = middle();
      const near = Math.max(...rings.map(([r, y]) => Math.hypot(r, y + mid)));
      const ring = (r: number, y: number) => {
        for (let i = 0; i < 24; i += 1) pts.push(new T.Vector3(r * Math.cos((i * Math.PI) / 12), y, r * Math.sin((i * Math.PI) / 12)).applyQuaternion(tip));
      };
      // From the core's own reach out to the plant's
      for (const [r, y] of plant.rings) ring(near + (r - near) * back, (y + core.position.y) * back);
      for (const [r, y] of rings) ring(r, y + core.position.y);
    } else if (snug) {
      for (const [r, y] of rings)
        for (let i = 0; i < 24; i += 1) pts.push(new T.Vector3(r * Math.cos((i * Math.PI) / 12), y + core.position.y, r * Math.sin((i * Math.PI) / 12)));
    } else {
      // Room to tumble: a ball round the whole thing.
      const ball = Math.max(...rings.map(([r, y]) => Math.hypot(r, y + core.position.y)));
      const e = tilt * RAD;
      for (let i = 0; i < 24; i += 1) {
        const a = (i * Math.PI) / 12;
        pts.push(new T.Vector3(ball * Math.cos(a), ball * Math.sin(a) * Math.cos(e), -ball * Math.sin(a) * Math.sin(e)));
      }
    }
    const far = fitCam(cam, pts, tilt, 1.08, zoom);
    // Coming closer comes to the core, not to the middle of the plant: the core moves to the turning point, and the
    // camera looks there.
    if (plant && zoom < 1) {
      const u = Math.min(1, (1 - zoom) / 0.6);
      core.position.y += (middleOf(reach(kind)) - core.position.y) * u;
      const at = cam.getWorldDirection(new T.Vector3()).multiplyScalar(far).add(cam.position);
      cam.position.addScaledVector(at, -u);
      cam.updateMatrixWorld();
    }
    sun.position.copy(cam.position).add(new T.Vector3(-2, 4, 1));
    draw();
    last = turn;
  };
  let last: Turn = { x: 0, y: 0, z: 0 };
  const aim = (px: number, py: number) => {
    const r = canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    scene.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2), cam);
    return ray;
  };

  return {
    show(k, i) {
      const same = mesh && k === kind && CORES[k].states[i].h === CORES[k].states[si].h;
      kind = k;
      si = i;
      if (!same) {
        build();
        pose(last, tiltNow, zoomNow, snugNow);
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
        placeRods(rod0 + ((rodLive ?? s.rod) - rod0) * e);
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
    live(level, rods) {
      const moved = rods !== rodLive && rods !== null && Math.abs(rods - rodNow) > 0.004;
      rodLive = rods;
      if (!mesh) return;
      if (moved) placeRods(rods as number);
      if (Math.abs(level - glow) > 0.004) {
        glow = level;
        fill();
      }
    },
    flow,
    pick(px, py) {
      if (!mesh) return null;
      const hit = aim(px, py).intersectObject(mesh)[0];
      return hit?.instanceId === undefined ? null : list[ids[hit.instanceId]];
    },
    plant(p, b) {
      if (p !== plant) {
        if (plant) free(plant.group);
        plant = p;
        phi = p ? Math.PI / 2 : Math.PI / 4;
        if (specks) free(specks.m);
        specks = null;
        if (p) core.add(p.group);
        if (mesh) {
          placeShell();
          placeRods(rodNow);
          fill();
        }
      }
      back = b;
      core.position.y = middle();
      pose(last, tiltNow, zoomNow, snugNow);
    },
    touch: draw,
    pickPart(px, py) {
      if (!plant || !mesh) return null;
      const ray = aim(px, py);
      return plant.tap(ray, ray.intersectObject(mesh)[0]?.distance ?? Infinity);
    },
    resize() {
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      ren.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      pose(last, tiltNow, zoomNow, snugNow);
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
