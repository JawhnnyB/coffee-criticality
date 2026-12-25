"""Pictures of a finished model, from the exported file. For looking at it, and as an exact guide for a painted scene."""
import math

import bpy
from mathutils import Vector

# name: (degrees round, degrees up, how close, wedge off?)
SHOTS = {
    "front": (72, 14, 1.0, False), "open": (72, 14, 1.0, True), "side": (170, 8, 1.0, False),
    "top": (90, 80, 1.0, False), "low": (110, -14, 1.0, False), "near": (80, 16, 0.45, True),
}


def _set(glb):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 24
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 3
    # A graphics card if there is one, otherwise every core of the processor
    try:
        pref = bpy.context.preferences.addons["cycles"].preferences
        for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
            try:
                pref.compute_device_type = kind
            except TypeError:
                continue
            pref.get_devices()
            if any(x.type == kind for x in pref.devices):
                for x in pref.devices:
                    x.use = x.type == kind
                sc.cycles.device = "GPU"
                print("  drawing on", kind)
                break
    except KeyError:
        pass
    sc.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.045, 0.035, 0.05, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 6
    for rot, power in (((50, 0, -20), 2.6), ((65, 0, 150), 0.9)):
        sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
        sun.data.energy, sun.data.angle = power, 0.2
        sun.rotation_euler = [math.radians(a) for a in rot]
        sc.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.angle = math.radians(32)
    sc.collection.objects.link(cam)
    sc.camera = cam
    return sc, cam


def take(name, glb, out, size=(800, 640), shots=SHOTS):
    sc, cam = _set(glb)
    sc.render.resolution_x, sc.render.resolution_y = size
    obs = [o for o in bpy.data.objects if o.type == "MESH"]
    pts = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]
    lo, hi = (Vector(f(p[i] for p in pts) for i in range(3)) for f in (min, max))
    mid, reach = (lo + hi) / 2, max((p - (lo + hi) / 2).length for p in pts)
    made = []
    for shot, (round_, up, close, opened) in shots.items():
        for o in obs:
            o.hide_render = opened and o.name.endswith("_door")
        look = mid if close == 1 else Vector((0, 0, 4))
        a, e = math.radians(round_), math.radians(up)
        way = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
        cam.location = look + way * reach * 3.5 * close
        cam.rotation_euler = (-way).to_track_quat("-Z", "Y").to_euler()
        path = out / f"{name}-{shot}.png"
        sc.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        made.append(path)
    _sheet(made, out / f"{name}-sheet.png", size)
    print(f"  pictures in {out}")


def _sheet(paths, to, size, cols=3):
    import numpy as np

    w, h = size
    rows = -(-len(paths) // cols)
    big = np.zeros((rows * h, cols * w, 4), np.float32)
    for i, p in enumerate(paths):
        im = bpy.data.images.load(str(p))
        a = np.empty(w * h * 4, np.float32)
        im.pixels.foreach_get(a)
        r, c = divmod(i, cols)
        big[(rows - 1 - r) * h:(rows - r) * h, c * w:(c + 1) * w] = a.reshape(h, w, 4)
    im = bpy.data.images.new("sheet", cols * w, rows * h)
    im.pixels.foreach_set(big.ravel())
    im.filepath_raw, im.file_format = str(to), "PNG"
    im.save()
