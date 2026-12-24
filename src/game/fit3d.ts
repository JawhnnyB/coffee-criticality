/** Places a camera so that every given point is in the picture, whatever shape the card is. No drawing here. */
import * as T from "three";

const RAD = Math.PI / 180;

/**
 * The camera looks down by `tilt` degrees. Each point keeps inside the four edges of the view, so the nearest distance
 * that holds them all, and the middle to look at, come out in one step. `pad` is the empty margin (1.12 is 6% on each side).
 */
export function fitCam(cam: T.PerspectiveCamera, pts: readonly T.Vector3[], tilt: number, pad = 1.12, zoom = 1): number {
  const e = tilt * RAD;
  const back = new T.Vector3(0, Math.sin(e), Math.cos(e));
  const up = new T.Vector3(0, Math.cos(e), -Math.sin(e));
  const tv = Math.tan((cam.fov * RAD) / 2) / pad;
  const th = tv * cam.aspect;
  let top = -Infinity, bot = -Infinity, right = -Infinity, left = -Infinity;
  for (const p of pts) {
    const f = p.dot(back);
    const u = p.dot(up);
    top = Math.max(top, u + tv * f);
    bot = Math.max(bot, tv * f - u);
    right = Math.max(right, p.x + th * f);
    left = Math.max(left, th * f - p.x);
  }
  const d = Math.max((top + bot) / (2 * tv), (right + left) / (2 * th)) * zoom;
  const at = up.clone().multiplyScalar((top - bot) / 2);
  at.x = (right - left) / 2;
  cam.up.copy(up);
  cam.position.copy(at).addScaledVector(back, d);
  cam.lookAt(at);
  cam.near = Math.max(0.01, d / 200);
  cam.far = d * 6 + 10;
  cam.updateProjectionMatrix();
  return d;
}

/** The corners of everything drawn under `root`, each copy of a repeated piece included, where they are right now. */
export function cornersOf(root: T.Object3D): T.Vector3[] {
  root.updateWorldMatrix(true, true);
  const out: T.Vector3[] = [];
  const m = new T.Matrix4();
  root.traverse((o) => {
    const mesh = o as T.Mesh;
    if (!mesh.geometry) return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const b = mesh.geometry.boundingBox;
    if (!b) return;
    const put = (at: T.Matrix4) => {
      for (let i = 0; i < 8; i += 1) out.push(new T.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(at));
    };
    if (o instanceof T.InstancedMesh)
      for (let i = 0; i < o.count; i += 1) {
        o.getMatrixAt(i, m);
        put(m.premultiply(o.matrixWorld));
      }
    else put(o.matrixWorld);
  });
  return out;
}
