"""
The building blocks for a plant in 3D: turned shapes, pipes that run from one nozzle to another, and the record of what
joins what. Runs inside Blender's Python (setup.sh installs it). One unit is a metre, z is up, and the origin is the
middle of the bottom of the fuel, so the game's own core drops straight in.

A pipe can only be made between two ports, so nothing can end in the air by accident. check.py then measures the exported
file again, without trusting anything recorded here.
"""
import json
import math

import bpy  # first: it brings bmesh and mathutils with it
import bmesh
from mathutils import Matrix, Vector

SEG = 32
IN = 0.0254
FT = 0.3048

# What a part carries. The game colours by this from the live plant; these colours are only for looking at in Blender.
ROLES = {
    "steel": (0.62, 0.60, 0.58),     # vessels, casings: no temperature shown
    "dark": (0.20, 0.18, 0.22),      # supports, motors, hidden inner walls
    "cream": (0.90, 0.82, 0.68),     # motors and covers a player should notice
    "hot": (0.95, 0.20, 0.25),       # coolant leaving the core
    "cold": (0.25, 0.45, 0.95),      # coolant going back to the core
    "cross": (0.35, 0.40, 0.95),     # between the heat exchanger and the pump
    "pzr": (0.80, 0.25, 0.75),       # pressurizer water and its surge line
    "steam": (0.55, 0.85, 0.75),     # steam to the turbine
    "feed": (0.20, 0.80, 0.45),      # feedwater coming back
    "tubes": (0.60, 0.30, 0.75),     # where one thing cools and another warms: a temperature range
    "water": (0.20, 0.55, 0.90),     # a pool or a level you can see
    "gas": (0.70, 0.85, 0.60),       # helium
    "salt": (0.95, 0.55, 0.20),      # fuel or coolant salt
    "person": (0.93, 0.62, 0.30),
}


class Port:
    def __init__(self, part, name, at, out, od):
        self.part, self.name, self.at, self.out, self.od = part, name, Vector(at), Vector(out).normalized(), od


class Plant:
    def __init__(self, name):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.name, self.parts, self.pipes, self.sizes, self.ports = name, {}, [], [], {}
        self.inside, self.heat, self.pace = {}, {}, {}

    # --- sizes -------------------------------------------------------------------------------------------------------
    def size(self, what, value, source):
        """A size in metres and where it came from. `source` is a document, or "placed" for a layout choice nobody published."""
        if not source:
            raise ValueError(f"{what}: every size needs a source, or the word 'placed'")
        self.sizes.append({"what": what, "m": round(value, 4), "source": source})
        return value

    # --- parts -------------------------------------------------------------------------------------------------------
    def _add(self, name, bm, role, part, tell="", door=False, smooth=True):
        if name in self.parts:
            raise ValueError(f"two parts called {name}")
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        mat = bpy.data.materials.get(role) or bpy.data.materials.new(role)
        r, g, b = ROLES[role]
        mat.diffuse_color = (r, g, b, 1)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = (r, g, b, 1)
        bsdf.inputs["Roughness"].default_value = 0.65
        me.materials.append(mat)
        if smooth:
            me.shade_smooth()
            me.set_sharp_from_angle(angle=math.radians(35))
        ob["role"], ob["part"], ob["tell"], ob["door"] = role, part, tell, int(door)
        self.parts[name] = ob
        return ob

    def turned(self, name, profile, at, role, part, tell="", wall=None, door=None, axis=(0, 0, 1), seg=SEG):
        """
        A shape turned on a lathe. `profile` is [(radius, height)] from bottom to top, outside. With `wall` it is hollow.
        `door` = (middle angle, width) in degrees makes a wedge of it a separate piece, name + "_door", that the game can
        take off to show the inside.
        """
        out = [(max(r, 0.0), z) for r, z in profile]
        if wall:
            inner = _inset(out, wall)
            loop = out + inner[::-1]
        else:
            loop = ([(0.0, out[0][1])] if out[0][0] > 1e-6 else []) + out + ([(0.0, out[-1][1])] if out[-1][0] > 1e-6 else [])
        turn = Vector((0, 0, 1)).rotation_difference(Vector(axis)).to_matrix().to_4x4()
        place = Matrix.Translation(Vector(at)) @ turn
        spans = [(name, 0.0, 360.0, False)]
        if door:
            mid, wide = door
            spans = [(name, mid + wide / 2, 360.0 - wide, False), (name + "_door", mid - wide / 2, wide, True)]
        made = []
        for n, start, sweep, is_door in spans:
            made.append(self._add(n, _spin(loop, start, sweep, max(3, round(seg * sweep / 360)), place), role, part, tell, is_door))
        return made[0]

    def box(self, name, size, at, role, part, tell="", turn=0.0):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.transform(bm, verts=bm.verts, matrix=Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Diagonal((*size, 1)))
        return self._add(name, bm, role, part, tell, smooth=False)

    def half_disc(self, name, radius, thick, at, facing, role, part, tell="", n=16):
        """The lower half of an upright round plate, such as the one that parts a bowl. `facing` is the way it looks."""
        f = Vector((facing[0], facing[1], 0)).normalized()
        s = Vector((-f.y, f.x, 0))
        bm = bmesh.new()
        rim = [s * radius * math.cos(math.pi * i / n) - Vector((0, 0, radius * math.sin(math.pi * i / n))) for i in range(n + 1)]
        faces = [[bm.verts.new(Vector(at) + q + f * side * thick / 2) for q in rim] for side in (-1, 1)]
        bm.faces.new(faces[0][::-1])
        bm.faces.new(faces[1])
        for i in range(n + 1):
            j = (i + 1) % (n + 1)
            bm.faces.new([faces[0][i], faces[0][j], faces[1][j], faces[1][i]])
        return self._add(name, bm, role, part, tell, smooth=False)

    # --- nozzles and pipes -------------------------------------------------------------------------------------------
    def port(self, part, name, at, out, od):
        """Where a pipe may join a part: a point on its surface, the way out of it, and the pipe size it takes."""
        p = Port(part, name, at, out, od)
        self.ports[f"{part}.{name}"] = p
        return p

    def leaves(self, name, at, out, od):
        """The edge of the scene: a line that goes on to something not modelled, such as the turbine."""
        return self.port("LEAVES", name, at, out, od)

    def pipe(self, name, a, b, role, part, tell="", via=(), bend=None, od=None, seg=16):
        """A pipe from port a to port b, through the corners in `via`, with every corner rounded."""
        od = od or a.od
        for p in (a, b):
            if abs(p.od - od) > 0.12 * od:
                raise ValueError(f"{name}: a {od:.3f} m pipe on a {p.od:.3f} m nozzle ({p.part}.{p.name})")
        line = _rounded([a.at, *map(Vector, via), b.at], bend or 1.5 * od)
        for p, d in ((a, line[1] - line[0]), (b, line[-2] - line[-1])):
            if d.normalized().dot(p.out) < 0.97:
                raise ValueError(f"{name}: leaves {p.part}.{p.name} at an angle ({math.degrees(math.acos(max(-1, min(1, d.normalized().dot(p.out))))):.0f} degrees off its nozzle)")
        self._add(name, _sweep(line, od / 2, seg), role, part, tell)
        length = sum((q - p).length for p, q in zip(line, line[1:]))
        self.pipes.append({"name": name, "from": a.part, "to": b.part, "role": role, "od": round(od, 4), "length": round(length, 2), "line": [[round(c, 3) for c in p] for p in line]})

    def sleeve(self, name, a, b, role, part, tell="", wall=0.04, door=None, flow=None, seg=SEG):
        """
        A straight hollow pipe from port a to port b, for a pipe that carries another one inside it. `door` opens it as in
        `turned`. `flow` is the line the flow is drawn on, because its middle belongs to the pipe inside.
        """
        way = b.at - a.at
        for p, d in ((a, way), (b, -way)):
            if d.normalized().dot(p.out) < 0.97 or abs(p.od - a.od) > 0.12 * a.od:
                raise ValueError(f"{name}: does not fit {p.part}.{p.name}")
        self.turned(name, [(a.od / 2, 0), (a.od / 2, way.length)], a.at, role, part, tell, wall=wall, door=door, axis=way.normalized(), seg=seg)
        line = lambda pts: [[round(c, 3) for c in Vector(q)] for q in pts]
        self.pipes.append({"name": name, "from": a.part, "to": b.part, "role": role, "od": round(a.od, 4), "length": round(way.length, 2), "line": line((a.at, b.at)), **({"flow": line(flow)} if flow else {})})

    def through(self, loop, part, points):
        """The way the flow goes inside a part, from the pipe that brings it to the pipe that takes it on. Only drawn, never checked."""
        self.inside[f"{loop}:{part}"] = [[round(c, 3) for c in Vector(q)] for q in points]

    def temps(self, by_role, source):
        """Temperatures by role, in Celsius, and where they come from. Two numbers are a range, in and out. A role left out shows bare metal."""
        self.heat = {"C": by_role, "source": source}

    # --- out ---------------------------------------------------------------------------------------------------------
    def export(self, glb, meta, loops, about):
        bpy.ops.export_scene.gltf(filepath=str(glb), export_format="GLB", export_extras=True, export_yup=True, export_apply=True, export_texcoords=False, export_tangents=False, export_animations=False, export_cameras=False, export_lights=False)
        meta.write_text(json.dumps({"plant": self.name, "about": about, "loops": loops, "inside": self.inside, "pace": self.pace, "temps": self.heat, "pipes": self.pipes, "sizes": self.sizes, "parts": {n: {k: o[k] for k in ("role", "part", "tell", "door")} for n, o in self.parts.items()}}, indent=1) + "\n")


# ---------------------------------------------------------------------------------------------------------------------
def dome(radius, z0, up=True, squash=1.0, n=7, start=None):
    """Points of a rounded head, for a turned profile. squash 1 is half a ball, 0.5 a flat dish."""
    pts = [(radius * math.cos(t * math.pi / 2 / n), z0 + (1 if up else -1) * radius * squash * math.sin(t * math.pi / 2 / n)) for t in range(n + 1)]
    pts[-1] = (0.0, pts[-1][1])
    return pts if up else pts[::-1]


def _inset(prof, w):
    """The inside of a turned wall, `w` thick, for a profile that starts and ends on the axis or is open at the ends."""
    out = []
    for i, (r, z) in enumerate(prof):
        a, b = prof[max(0, i - 1)], prof[min(len(prof) - 1, i + 1)]
        dr, dz = b[0] - a[0], b[1] - a[1]
        k = math.hypot(dr, dz) or 1
        nr, nz = -dz / k, dr / k  # to the left of travel: inward for a profile that runs upward
        q = (r + nr * w, z + nz * w)
        if r < 1e-6:
            q = (0.0, z + (w if i == 0 else -w))
        out.append((max(0.0, q[0]), q[1]))
    return out


def _spin(loop, start, sweep, n, place):
    bm = bmesh.new()
    full = sweep >= 359.99
    rings = []
    for k in range(n if full else n + 1):
        t = math.radians(start + sweep * k / n)
        rings.append([bm.verts.new(place @ Vector((r * math.cos(t), r * math.sin(t), z))) for r, z in loop])
    m = len(loop)
    for k in range(n):
        A, B = rings[k], rings[(k + 1) % len(rings)]
        for i in range(m):
            j = (i + 1) % m
            if loop[i][0] < 1e-6 and loop[j][0] < 1e-6:
                continue
            q = [A[i], A[j], B[j], B[i]]
            if loop[i][0] < 1e-6:
                q = [A[i], A[j], B[j]]
            elif loop[j][0] < 1e-6:
                q = [A[i], A[j], B[i]]
            bm.faces.new(q)
    if not full:
        for ring in (rings[0], rings[-1]):
            bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=[e for e in (bm.edges.get((ring[i], ring[(i + 1) % m])) or bm.edges.new((ring[i], ring[(i + 1) % m])) for i in range(m))])
    return bm


def _rounded(pts, bend, n=6):
    """Rounds each corner of a line with an arc. Short legs get a tighter bend, never one that overshoots."""
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        p, a, b = pts[i], (pts[i - 1] - pts[i]), (pts[i + 1] - pts[i])
        la, lb = a.length, b.length
        a, b = a.normalized(), b.normalized()
        ang = a.angle(b)
        if ang > math.radians(178):
            continue
        half = ang / 2
        room = min(la * (1 if i == 1 else 0.5), lb * (1 if i == len(pts) - 2 else 0.5)) * 0.95
        cut = min(bend / math.tan(half), room)
        r = cut * math.tan(half)
        mid = p + (a + b).normalized() * (r / math.sin(half))
        s, e = p + a * cut - mid, p + b * cut - mid
        steps = max(2, round(n * (math.pi - ang) / (math.pi / 2)))
        ax = s.cross(e).normalized()
        tot = s.angle(e)
        out += [mid + Matrix.Rotation(tot * k / steps, 3, ax) @ s for k in range(steps + 1)]
    out.append(pts[-1])
    keep = [out[0]]
    for q in out[1:]:
        if (q - keep[-1]).length > 1e-4:
            keep.append(q)
    return keep


def _sweep(line, r, seg):
    bm = bmesh.new()
    d0 = (line[1] - line[0]).normalized()
    u = d0.orthogonal().normalized()
    rings = []
    for i, p in enumerate(line):
        d = ((line[min(i + 1, len(line) - 1)] - p).normalized() + (p - line[max(i - 1, 0)]).normalized()).normalized() if 0 < i < len(line) - 1 else ((line[1] - line[0]) if i == 0 else (line[-1] - line[-2])).normalized()
        u = (u - d * u.dot(d)).normalized()
        w = d.cross(u)
        rings.append([bm.verts.new(p + (u * math.cos(2 * math.pi * k / seg) + w * math.sin(2 * math.pi * k / seg)) * r) for k in range(seg)])
    for A, B in zip(rings, rings[1:]):
        for k in range(seg):
            bm.faces.new([A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]])
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    return bm


def person(plant, at):
    """A 1.75 m person, so that a player can feel how big the rest is."""
    x, y, z = at
    plant.turned("person", [(0.16, 0), (0.19, 0.8), (0.24, 1.35), (0.10, 1.46), (0.13, 1.52), (0.15, 1.63), (0.09, 1.75)], (x, y, z), "person", "A person, 1.75 m tall", "For size.", seg=12)


def on(angle, radius, z=0.0):
    a = math.radians(angle)
    return Vector((radius * math.cos(a), radius * math.sin(a), z))
