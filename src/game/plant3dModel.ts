/**
 * The plant round the core: the model tools/plant3d built, its colors, its flow, and what a part is when you tap it.
 * core3dScene.ts puts it round the core it already draws. Loaded only when somebody asks for the whole plant.
 */
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { heat, type CoreKind } from "./core3dModel";
import type { PlantNow } from "./plant3dTemps";

type Vec = [number, number, number];
type Meta = {
  about: string;
  loops: string[][];
  inside: Record<string, Vec[]>;
  /** How fast a loop runs beside the others, by its number. Pebbles are slower than helium. */
  pace?: Record<string, number>;
  /** `flow` is where the flow is drawn, when that is not the middle of the pipe. */
  pipes: { name: string; role: string; od: number; line: Vec[]; flow?: Vec[] }[];
};
type Part = { role: string; part: string; tell: string; door: number };
type Path = { pts: T.Vector3[]; at: number[]; len: number; n: number; of: "loop" | "steam" | "feed"; gone: number; pace: number };
export type PlantLook = { open: boolean; heat: boolean; flow: boolean };
export type PlantTap = { part: string; tell: string; temp: number | [number, number] | null };

/** Bare metal and standing water, for parts with no temperature. */
const BARE: Record<string, number> = { steel: 0xa8a29c, dark: 0x3a3440, cream: 0xe2cfae, person: 0xe8a35a, water: 0x2f7fc4 };
/** The model file is z up, three is y up. */
const up = ([x, y, z]: Vec) => new T.Vector3(x, z, -y);

export class PlantModel {
  /** Goes inside the core's own group: the origin of both is the middle of the bottom of the fuel. */
  readonly group = new T.Group();
  /** The middle of the plant seen from above, beside the core's. A plant with one steam generator stands to one side. */
  readonly mid = { x: 0, z: 0 };
  /** [radius, height] rings round everything, about that middle, for placing the camera. */
  readonly rings: [number, number][] = [];
  readonly about: string;
  private readonly parts: { mesh: T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>; info: Part }[] = [];
  private readonly paths: Path[] = [];
  private readonly dots: T.InstancedMesh;
  private readonly level: T.Object3D | null;
  private look: PlantLook = { open: true, heat: true, flow: true };
  private now: PlantNow | null = null;
  private readonly m4 = new T.Matrix4();

  constructor(root: T.Group, meta: Meta) {
    this.about = meta.about;
    root.updateMatrixWorld(true);
    const most = new Map<number, number>();
    let lo = 0;
    let hi = 0;
    const v = new T.Vector3();
    const each = (f: (p: T.Vector3) => void) =>
      this.parts.forEach(({ mesh }) => {
        const pos = mesh.geometry.getAttribute("position");
        for (let i = 0; i < pos.count; i += 1) f(v.fromBufferAttribute(pos as T.BufferAttribute, i).applyMatrix4(mesh.matrixWorld));
      });
    const found: T.Mesh[] = [];
    root.traverse((o) => o instanceof T.Mesh && found.push(o));
    for (const old of found) {
      (old.material as T.Material).dispose();
      const mesh = old as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>;
      mesh.material = new T.MeshLambertMaterial({ side: T.DoubleSide });
      this.parts.push({ mesh, info: mesh.userData as Part });
    }
    const box = new T.Box3();
    each((p) => box.expandByPoint(p));
    lo = box.min.y;
    hi = box.max.y;
    const cx = (box.min.x + box.max.x) / 2;
    const cz = (box.min.z + box.max.z) / 2;
    // Turned half round, like the group below
    this.mid.x = -cx;
    this.mid.z = -cz;
    const N = 14;
    each((p) => {
      const k = Math.round(((p.y - lo) / (hi - lo)) * N);
      most.set(k, Math.max(most.get(k) ?? 0, Math.hypot(p.x - cx, p.z - cz)));
    });
    most.forEach((r, k) => this.rings.push([r, lo + ((hi - lo) * k) / N]));
    this.level = root.getObjectByName("water_line") ?? null;
    this.group.add(root);
    // The side that opens is at the back of the model file. Turned round, it lines up with the core's cut.
    this.group.rotation.y = Math.PI;

    const line = Object.fromEntries(meta.pipes.map((p) => [p.name, p.flow ?? p.line]));
    meta.loops.forEach((loop, k) => {
      const pts = loop.slice(0, -1).flatMap((n) => line[n] ?? meta.inside[`${k + 1}:${n}`] ?? []).map(up);
      if (pts.length) this.paths.push(measured([...pts, pts[0].clone()], "loop", hi - lo, meta.pace?.[k + 1]));
    });
    for (const p of meta.pipes) if (p.role === "steam" || p.role === "feed") this.paths.push(measured(p.line.map(up), p.role, hi - lo));
    const size = (hi - lo) * 0.0042;
    const paint = new T.MeshBasicMaterial({ color: 0xfff3d6, depthWrite: false, transparent: true, opacity: 0.8 });
    // A dot rides in the middle of its pipe. Its depth is taken a pipe's half width nearer, so it shows through the pipe's
    // own wall but not through a building or a tank in front.
    const lift = Math.max(...meta.pipes.filter((p) => !p.flow && (p.role === "steam" || p.role === "feed" || meta.loops.flat().includes(p.name))).map((p) => p.od)) * 0.75;
    paint.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>\nvec4 nearer = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + ${lift.toFixed(3)}, 1.0);\ngl_Position.z = nearer.z / nearer.w * gl_Position.w;`,
      );
    };
    paint.customProgramCacheKey = () => `plant-dots-${lift.toFixed(3)}`;
    this.dots = new T.InstancedMesh(
      new T.SphereGeometry(size, 8, 6),
      paint,
      Math.max(1, this.paths.reduce((n, p) => n + p.n, 0)),
    );
    this.dots.renderOrder = 9;
    this.dots.frustumCulled = false;
    this.group.add(this.dots);
    this.run(0);
  }

  set(look: PlantLook) {
    this.look = look;
    this.paint();
  }

  /** The live plant: colors, flow and the water level follow it. */
  live(now: PlantNow) {
    const was = this.now;
    this.now = now;
    if (this.level) this.level.position.y = now.level;
    // Repaint only when a color would change, not on every beat of the clock.
    if (!was || JSON.stringify([was.temps, was.range]) !== JSON.stringify([now.temps, now.range])) this.paint();
  }

  private paint() {
    const { open, heat: warm, flow } = this.look;
    const [lo, hi] = this.now?.range ?? [0, 1];
    for (const { mesh, info } of this.parts) {
      const t = this.now?.temps[info.role];
      const on = warm && t !== undefined;
      const c = mesh.material.color;
      if (on) c.setRGB(...heat((2 * ((Array.isArray(t) ? (t[0] + t[1]) / 2 : t) - lo)) / (hi - lo)));
      else c.setHex(BARE[info.role] ?? BARE.steel);
      mesh.material.emissive.copy(c).multiplyScalar(on ? 0.14 : 0.04);
      const rise = on ? this.now?.rise?.[info.role] : undefined;
      if (rise) {
        shade(mesh.geometry, rise, lo, hi);
        c.setHex(0xffffff);
      }
      if (mesh.material.vertexColors !== !!rise) {
        mesh.material.vertexColors = !!rise;
        mesh.material.needsUpdate = true;
      }
      mesh.visible = !(open && info.door);
    }
    this.dots.visible = flow;
  }

  /** Moves the flow on by `dt` seconds. */
  run(dt: number) {
    let i = 0;
    const p = new T.Vector3();
    for (const w of this.paths) {
      w.gone = (w.gone + dt * (w.len / w.n) * 1.5 * w.pace * (this.now?.flow[w.of] ?? 1)) % w.len;
      for (let k = 0; k < w.n; k += 1) {
        const s = ((k / w.n) * w.len + w.gone) % w.len;
        let j = 1;
        while (j < w.at.length - 1 && w.at[j] < s) j += 1;
        p.copy(w.pts[j - 1]).lerp(w.pts[j], (s - w.at[j - 1]) / (w.at[j] - w.at[j - 1] || 1));
        this.dots.setMatrixAt(i, this.m4.makeTranslation(p.x, p.y, p.z));
        i += 1;
      }
    }
    this.dots.instanceMatrix.needsUpdate = true;
  }

  /** What is under the ray, if a part of the plant is nearer than `before`. */
  tap(ray: T.Raycaster, before: number): PlantTap | null {
    const hit = ray.intersectObjects(this.parts.filter((p) => p.mesh.visible).map((p) => p.mesh), false)[0];
    if (!hit || hit.distance > before) return null;
    const u = hit.object.userData as Part;
    return { part: u.part, tell: u.tell, temp: this.now?.temps[u.role] ?? null };
  }
}

/** Colors a part from its bottom to its top. */
function shade(geo: T.BufferGeometry, rise: [number, number][], lo: number, hi: number) {
  const at = geo.getAttribute("position") as T.BufferAttribute;
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  const rgb = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i += 1) {
    const h = (at.getY(i) - min.y) / (max.y - min.y || 1);
    let k = 1;
    while (k < rise.length - 1 && rise[k][0] < h) k += 1;
    const [h0, t0] = rise[k - 1];
    const [h1, t1] = rise[k];
    rgb.set(heat((2 * (t0 + ((t1 - t0) * (h - h0)) / (h1 - h0) - lo)) / (hi - lo)), i * 3);
  }
  geo.setAttribute("color", new T.BufferAttribute(rgb, 3));
}

function measured(pts: T.Vector3[], of: Path["of"], tall: number, pace = 1): Path {
  const at = [0];
  for (let i = 1; i < pts.length; i += 1) at.push(at[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const len = at[at.length - 1];
  return { pts, at, len, n: Math.max(2, Math.round((len / tall) * 20)), of, gone: 0, pace };
}

const kept = new Map<string, Promise<ArrayBuffer>>();
/** The file is fetched once a visit. Each view gets its own copy of the model, since each frees its own. */
function fetched(url: string): Promise<ArrayBuffer> {
  let p = kept.get(url);
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.arrayBuffer();
    });
    p.catch(() => kept.delete(url));
    kept.set(url, p);
  }
  return p;
}

export async function loadPlant(kind: CoreKind): Promise<PlantModel> {
  const [glb, info] = await Promise.all([fetched(`/models/${kind}.glb`), fetched(`/models/${kind}.json`)]);
  const gltf = await new GLTFLoader().parseAsync(glb.slice(0), "");
  return new PlantModel(gltf.scene, JSON.parse(new TextDecoder().decode(info)) as Meta);
}
