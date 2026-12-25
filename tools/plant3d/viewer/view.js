// Shows a plant made by build.py. It reads only the exported files, so it is also a last look at what the game would get.
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const $ = (id) => document.getElementById(id);
const TITLES = { pwr: "Pressurized water reactor", bwr: "Boiling water reactor", msr: "Molten salt reactor", pebble: "Pebble bed reactor" };
// The game's own color ramp (src/game/core3dModel.ts): green is coldest, then blue, purple and red
const RAMP = [[0, [30, 255, 70]], [0.35, [24, 225, 80]], [0.8, [36, 92, 255]], [1.35, [160, 50, 255]], [2, [255, 30, 45]]];
function heat(v) {
  const x = Math.max(0, Math.min(2, v));
  let i = 1;
  while (x > RAMP[i][0]) i += 1;
  const [a, p] = RAMP[i - 1], [b, q] = RAMP[i], t = (x - a) / (b - a);
  return new T.Color(...[0, 1, 2].map((j) => (p[j] + (q[j] - p[j]) * t) / 255));
}
const METAL = { steel: 0xa8a29c, dark: 0x3a3440, cream: 0xe2cfae, person: 0xe8a35a, water: 0x2f7fc4 };
const up = ([x, y, z]) => new T.Vector3(x, z, -y); // the model file is z up, three is y up

const canvas = $("c");
const ren = new T.WebGLRenderer({ canvas, antialias: true });
ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
ren.setClearColor(0x100c14);
const scene = new T.Scene();
scene.add(new T.HemisphereLight(0xffffff, 0x554a60, 0.8));
const sun = new T.DirectionalLight(0xffffff, 0.7);
scene.add(sun);
const cam = new T.PerspectiveCamera(34, 1, 0.1, 400);
const orbit = new OrbitControls(cam, canvas);
orbit.enableDamping = true;
orbit.enablePan = false;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let meta, model, mid = new T.Vector3(), reach = 10, dots, paths = [], state = { open: false, temps: true, flow: !calm };

function size() {
  const w = innerWidth, h = innerHeight;
  ren.setSize(w, h, false);
  cam.aspect = w / h;
  // Keep the plant clear of the card: under it on a phone, beside it on a wide screen
  const card = $("card").getBoundingClientRect();
  if (w < 900) cam.setViewOffset(w, h, 0, (h - card.top) / 2 - 24, w, h);
  else cam.setViewOffset(w, h, (w - card.left) / 4, 0, w, h);
  cam.updateProjectionMatrix();
}
function home() {
  const w = innerWidth, h = innerHeight, tv = Math.tan((cam.fov * Math.PI) / 360);
  const card = $("card").getBoundingClientRect();
  const share = w < 900 ? { h: (card.top - 50) / h, w: 0.96 } : { h: 0.9, w: 0.66 };
  const d = Math.max(reach.y / (tv * share.h), reach.r / (tv * cam.aspect * share.w));
  const a = (86 * Math.PI) / 180, e = 0.2;
  cam.position.copy(mid).add(new T.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e)).multiplyScalar(d + reach.r * 0.6));
  orbit.target.copy(mid);
  orbit.minDistance = 4;
  orbit.maxDistance = d * 2.2;
  orbit.update();
}

function paint() {
  const C = meta.temps.C ?? {}, all = Object.values(C).flat(), lo = Math.min(...all) - 5, hi = Math.max(...all);
  model.traverse((o) => {
    if (!o.isMesh || !o.userData.role) return;
    const { role, door } = o.userData;
    const t = Array.isArray(C[role]) ? (C[role][0] + C[role][1]) / 2 : C[role];
    const c = state.temps && t !== undefined ? heat(((t - lo) / (hi - lo)) * 2) : new T.Color(METAL[role] ?? 0xa8a29c);
    o.material.color.copy(c);
    o.material.emissive.copy(c).multiplyScalar(state.temps && t !== undefined ? 0.12 : 0.04);
    o.visible = !(state.open && door);
  });
  if (dots) dots.visible = state.flow;
  for (const k of ["open", "temps", "flow"]) $(k).setAttribute("aria-pressed", String(state[k]));
  $("open").textContent = state.open ? "Close it" : "Open it";
  $("scale").hidden = !state.temps;
  $("lo").textContent = `${Math.round(lo)} °C`;
  $("hi").textContent = `${Math.round(hi)} °C`;
}

/** The core the game already draws: every assembly in slices, colored by the power OpenMC gave it. */
function addCore(core) {
  if (!core?.xy) return;
  const n = core.a.length, box = new T.BoxGeometry((core.w / 100) * 0.94, core.h / 100 / n, (core.w / 100) * 0.94);
  const mesh = new T.InstancedMesh(box, new T.MeshLambertMaterial(), core.xy.length * n), m = new T.Matrix4();
  let i = 0;
  core.xy.forEach(([x, y], col) => core.a.forEach((a, lev) => {
    mesh.setMatrixAt(i, m.makeTranslation(x / 100, ((lev + 0.5) * core.h) / 100 / n, -y / 100));
    mesh.setColorAt(i++, heat(core.r[col] * a));
  }));
  mesh.name = "core";
  mesh.userData = { part: "The core", tell: `Your OpenMC run, ${core.label.toLowerCase()}. Each block is colored by its power, not its temperature: green is lowest and red is twice the average or more.` };
  model.add(mesh);
}

/** One long line per loop, through the pipes and the parts, back to where it began. */
function addFlow() {
  const pipe = Object.fromEntries(meta.pipes.map((p) => [p.name, p.flow ?? p.line]));
  meta.loops.forEach((loop, k) => {
    const pts = loop.slice(0, -1).flatMap((n) => pipe[n] ?? meta.inside[`${k + 1}:${n}`] ?? []).map(up);
    pts.push(pts[0].clone());
    paths.push(measured(pts));
  });
  for (const p of meta.pipes) if (p.role === "steam" || p.role === "feed") paths.push(measured(p.line.map(up), false));
  const total = paths.reduce((n, p) => n + p.n, 0);
  dots = new T.InstancedMesh(new T.SphereGeometry(0.15, 8, 6), new T.MeshBasicMaterial({ color: 0xfff3d6, depthTest: false, transparent: true, opacity: 0.8 }), total);
  dots.renderOrder = 9;
  dots.frustumCulled = false;
  scene.add(dots);
}
function measured(pts, round = true) {
  const at = [0];
  for (let i = 1; i < pts.length; i += 1) at.push(at[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { pts, at, len: at.at(-1), n: Math.max(2, Math.round(at.at(-1) / 1.6)), round };
}
const spot = new T.Vector3(), mat = new T.Matrix4();
function flow(sec) {
  let i = 0;
  for (const p of paths) for (let k = 0; k < p.n; k += 1) {
    const s = (((k / p.n) * p.len + sec * 2.4) % p.len);
    let j = 1;
    while (p.at[j] < s) j += 1;
    spot.copy(p.pts[j - 1]).lerp(p.pts[j], (s - p.at[j - 1]) / (p.at[j] - p.at[j - 1] || 1));
    dots.setMatrixAt(i++, mat.makeTranslation(spot.x, spot.y, spot.z));
  }
  dots.instanceMatrix.needsUpdate = true;
}

const ray = new T.Raycaster();
let down = null;
canvas.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
canvas.addEventListener("pointerup", (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || !model) return;
  ray.setFromCamera(new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), cam);
  const hit = ray.intersectObject(model, true).find((h) => h.object.visible && h.object.userData.part);
  if (!hit) return;
  const u = hit.object.userData, t = meta.temps.C?.[u.role];
  $("name").textContent = t === undefined ? u.part : `${u.part}, ${[t].flat().join(" to ")} °C`;
  $("tell").textContent = u.tell;
});
for (const k of ["open", "temps", "flow"]) $(k).addEventListener("click", () => { state[k] = !state[k]; paint(); });
$("home").addEventListener("click", home);
addEventListener("resize", size);

async function show(name) {
  const [gltf, info, core] = await Promise.all([new GLTFLoader().loadAsync(`models/${name}.glb`), fetch(`models/${name}.json`).then((r) => r.json()), fetch(`models/${name}-core.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)]);
  meta = info;
  model = gltf.scene;
  model.traverse((o) => { if (o.isMesh) o.material = new T.MeshLambertMaterial({ side: T.DoubleSide, flatShading: false }); });
  scene.add(model);
  const b = new T.Box3().setFromObject(model);
  b.getCenter(mid);
  const half = b.getSize(new T.Vector3()).multiplyScalar(0.5);
  reach = { y: half.y, r: Math.max(half.x, half.z) };
  addCore(core);
  addFlow();
  $("title").textContent = TITLES[name] ?? name;
  $("about").textContent = meta.about;
  $("from").textContent = "from " + (meta.temps.source ?? "");
  paint();
  size();
  home();
}
const tick = (ms) => {
  orbit.update();
  sun.position.copy(cam.position).add(new T.Vector3(0, 14, 0));
  if (dots && state.flow) flow(calm ? 0 : ms / 1000);
  ren.render(scene, cam);
  requestAnimationFrame(tick);
};
window.plantView = { state, paint, cam, orbit, get meta() { return meta; }, get model() { return model; } };
size();
show(new URLSearchParams(location.search).get("plant") ?? "pwr").then(() => (document.body.dataset.ready = "1"), (e) => { $("title").textContent = "The model didn't load"; $("about").textContent = String(e.message ?? e); });
requestAnimationFrame(tick);
