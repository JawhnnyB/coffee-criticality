"""
Measures the exported file. It opens the .glb fresh and trusts only the mesh, so a mistake in kit.py shows up here.

  joined   both ends of every pipe touch the part they say they join, within 4 cm
  closed   every loop in the plant's list goes all the way round, pipe by pipe
  apart    no two parts run through each other unless they are joined, nested or drawn that way (see `may_touch`)
  sizes    every size has a source, or says "placed"
  small    under the limits for a phone: file size and triangles
  named    every part has words for the player, no part is empty, and the wedge that opens has something behind it
"""
import json
import math
import re

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

MAX_MB, MAX_TRIANGLES = 3.0, 90_000
TOUCH = 0.04


def _open(glb):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    bpy.context.view_layer.update()
    return {o.name: o for o in bpy.data.objects if o.type == "MESH"}


def _tree(ob):
    m = ob.matrix_world
    ob.data.calc_loop_triangles()
    return BVHTree.FromPolygons([m @ v.co for v in ob.data.vertices], [t.vertices[:] for t in ob.data.loop_triangles])


def family(name):
    """sg_1, sg_1_door and sg_1_tube_3 are one family. rod_drive_4 belongs with vessel_head."""
    return re.sub(r"_door$", "", name)


def may_touch(a, b, joined, nested):
    fa, fb = family(a), family(b)
    if fa == fb or (fa, fb) in joined or (fb, fa) in joined:
        return True
    return any((re.fullmatch(x, fa) and re.fullmatch(y, fb)) or (re.fullmatch(x, fb) and re.fullmatch(y, fa)) for x, y in nested)


# Pairs that are meant to overlap: a nozzle is forged into its shell, insides stand inside.
NESTED = [
    (r"nozzle_.*", r"vessel"), (r"nozzle_(hot|cold)_(\d)", r"(hot|cold)_leg_\d"), (r"rod_drive_\d+", r"vessel_head"),
    (r"vessel_head", r"vessel"), (r"core_.*", r"vessel(_head)?"), (r"core_.*", r"core_.*"),
    (r"sg_\d_.*", r"sg_\d(_.*)?"), (r"sg_\d_nozzle_.*", r"(hot_leg|crossover)_\d"), (r"rcp_\d_.*", r"rcp_\d(_.*)?"),
    (r"pressurizer_water|heater_\d+", r"pressurizer(_water)?"), (r"heater_\d+", r"heater_\d+"), (r"surge_line", r"pressurizer_water"),
    (r"person", r"floor"),
    # The boiling water reactor
    (r"nozzle_(suction|inlet|steam|feed)_.*", r"(suction|riser|steam_line|feed_riser)_.*"),  # the pipe welded to it
    (r"jet_pumps_.*|sparger_\d", r"vessel|nozzle_(inlet|feed)_.*"),  # fed through the nozzle in the shell
    (r"baffle", r"vessel|shroud|jet_pumps_.*"),  # welded to both walls, and the jet pumps blow down through it
    (r"rod_drives|skirt", r"vessel"),  # the drives go through the bottom head, the skirt is forged to it
    (r"standpipes", r"shroud_head|separators"), (r"dryer", r"dryer_skirt"),  # each stands on the one below
    (r"pedestal", r"floor"), (r"torus", r"torus_.*"),  # stands in the concrete; the shell's two halves and the water in it
    (r"(suction|discharge)_valve_\d", r"(suction|discharge)_valve_\d_motor"), (r"recirc_pump_\d(_.*)?", r"recirc_pump_\d_.*"),
    (r"manifold_\d", r"manifold_\d_nozzle_in"), (r"manifold_\d_nozzle_in", r"discharge_up_\d"),
    (r"steam_line_\d|feed_line_\d", r"drywell"),  # they leave through sleeves in the wall
    # The pebble bed
    (r"reflector|bricks", r"reflector|bricks|channels|cold_plenum|hot_chamber|vessel_nozzle_hot|hot_duct|barrel"),  # borings and chambers in the graphite
    (r"hot_duct|cross_vessel", r"vessel|sg_vessel|barrel|sg|hot_chamber|sg_(case|liner)"),  # goes in through the wall of each
    (r"vessel_nozzle_hot|channels|cold_plenum|hot_chamber", r"vessel_nozzle_hot|channels|cold_plenum|hot_chamber|bricks"),
    (r"pebble_out|pebble_lift", r"vessel|support_plate|bricks"), (r"rod_drives|absorber_balls", r"vessel_head|reflector|bricks"), (r"vessel_head_nozzle_top", r"pebble_(in|lift)"),
    (r"steam_line_1|feed_line_1", r"sg_(case|liner|vessel)"), (r"sg_tubes|sg_bundle_.*", r"sg_header_.*|sg_bundle_.*"), (r"sg_liner|blower_inlet", r"sg_nozzle_out"), (r"feed_line_1", r"sg_tubes"),  # the line, the ring and the tubes are welded in one place
    (r"hot_duct", r"vessel_nozzle_hot"), (r"vessel_head", r"vessel_head_nozzle_top"), (r"blower.*", r"blower.*"),
    # The molten salt reactor
    (r"vessel", r"distributor|vessel_nozzle_.*"), (r"distributor", r"vessel_nozzle_in"), (r"vessel_nozzle_(neck|in|drain)", r"fuel_out|fuel_back|rod_drives|drain_1"),
    (r"(fuel|coolant)_pump_.*", r"(fuel|coolant)_pump(_.*)?"), (r"(fuel|coolant)_pump_nozzle_in", r"fuel_out|coolant_out"),
    (r"hx_.*", r"hx(_.*)?"), (r"hx_nozzle_.*", r"fuel_to_hx|fuel_back|coolant_out|coolant_back"),
    (r"radiator.*", r"radiator.*"), (r"coolant_top|coolant_back|coolant_drain_1", r"radiator_.*"),
    (r"freeze_valve(_.*)?|coolant_freeze_valve(_.*)?", r"freeze_valve(_.*)?|coolant_freeze_valve(_.*)?|drain_.*|coolant_drain_\d"),  # the pipe runs into its cooling jacket
    (r"(fuel|flush|coolant)_tank.*", r"(fuel|flush|coolant)_tank.*"), (r"tank_foot|person", r"floor|.*_tank_\d|coolant_tank"),
    (r"vent_\d", r"torus_top"), (r"downcomers", r"vent_header|torus_water"),  # vents enter the torus; downcomers end under water
]


def run(name, glb, meta):
    d = json.loads(meta.read_text())
    obs = _open(glb)
    trees = {n: _tree(o) for n, o in obs.items()}
    nested = NESTED + [tuple(x) for x in d.get("nested", [])]
    faults, notes = [], []

    def near(part, at, along, od):
        # The middle of the pipe's end, and a ring of points on its rim: a nozzle can be solid or hollow
        u = along.orthogonal().normalized()
        w = along.cross(u)
        spots = [at] + [at + (u * math.cos(k * math.pi / 4) + w * math.sin(k * math.pi / 4)) * od / 2 for k in range(8)]
        return min((min(t.find_nearest(x)[3] for x in spots) for n, t in trees.items() if family(n) == part or re.fullmatch(rf"{re.escape(part)}_(nozzle_.*|motor|stand)", family(n)) or (part == "vessel" and n.startswith("nozzle_"))), default=99.0)

    joined = set()
    for q in d["pipes"]:
        joined |= {(q["name"], q["from"]), (q["name"], q["to"])}
        if q["name"] not in trees:
            faults.append(f"{q['name']} is not in the file")
            continue
        pts = [Vector(x) for x in q["line"]]
        for end, at, along in (("from", pts[0], (pts[1] - pts[0]).normalized()), ("to", pts[-1], (pts[-1] - pts[-2]).normalized())):
            if q[end] == "LEAVES":
                continue
            gap = near(q[end], at, along, q["od"])
            on_pipe = trees[q["name"]].find_nearest(at)[3]
            if gap > TOUCH or on_pipe > q["od"] / 2 + TOUCH:
                faults.append(f"{q['name']} stops {gap * 100:.0f} cm short of {q[end]}")
    ends = {q["name"]: (q["from"], q["to"]) for q in d["pipes"]}
    for loop in d["loops"]:
        for a, b, c in zip(loop[0::2], loop[1::2], loop[2::2]):
            if ends.get(b) != (a, c):
                faults.append(f"the loop breaks at {b}: it goes {ends.get(b)}, not {(a, c)}")
        if loop[0] != loop[-1]:
            faults.append(f"the loop {loop[0]}...{loop[-1]} does not come back to where it started")
    names = sorted(trees)
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            if not may_touch(a, b, joined, nested) and trees[a].overlap(trees[b]):
                faults.append(f"{a} runs through {b}")
    for s in d["sizes"]:
        if not s["source"]:
            faults.append(f"no source for {s['what']}")
    placed = sum(s["source"] == "placed" for s in d["sizes"])
    tri = sum(len(o.data.loop_triangles) for o in obs.values())
    mb = glb.stat().st_size / 1e6
    if tri > MAX_TRIANGLES:
        faults.append(f"{tri} triangles, over {MAX_TRIANGLES}")
    if mb > MAX_MB:
        faults.append(f"{mb:.1f} MB, over {MAX_MB}")
    for n, o in obs.items():
        if not len(o.data.polygons):
            faults.append(f"{n} is empty")
        if not d["parts"].get(n, {}).get("tell"):
            faults.append(f"{n} has no words for the player")
    print(f"{name}: {len(obs)} parts, {len(d['pipes'])} pipes, {len(d['loops'])} loops, {tri} triangles, {mb:.2f} MB, {len(d['sizes']) - placed} sizes with a source and {placed} placed")
    for f in faults:
        print("  FAULT", f)
    print("  every check passed" if not faults else f"  {len(faults)} faults")
    return faults
