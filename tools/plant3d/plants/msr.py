"""
The molten salt reactor: the MSRE at Oak Ridge, 1965 to 1969, which the owner's OpenMC runs are built on. The fuel is
dissolved in the salt, so the fuel itself goes round the loop. A second loop of clean salt takes the heat to a radiator,
and tanks below catch the fuel when a plug of frozen salt melts.

Sizes come from ORNL-TM-728, MSRE Design and Operations Report, Part I (link in SIZES.md), by table and page.
"placed" is where a thing stands or how a detail is shaped. The game must never print it as a number. Where things stand
follows the report's figures 4.5 and 5.2, with the drain tanks brought closer to the reactor.

Left out, so that a player can see: the steel cell, the thermal shield, heaters and insulation, the freeze flanges, the
baffles in the heat exchanger, the off-gas system, the blowers and air ducts, and the fuel processing tank.
"""
import math

from bwr import _many, _put, _ring
from kit import FT, IN, Matrix, Plant, Vector, _spin, _sweep, bmesh, dome, on, person

ABOUT = "Teaching model. Main sizes from public documents, layout by eye. Not a real plant's drawing."
R = "ORNL-TM-728, "
W = (90, 100)  # the side that opens: middle and width, in degrees


def build():
    p = Plant("msr")
    size = p.size
    # --- sizes -------------------------------------------------------------------------------------------------------
    v_in = size("Reactor vessel, inside radius", 58 * IN / 2, R + "table 5.2")
    v_out = size("Reactor vessel, outside radius", 59.125 * IN / 2, R + "table 5.2")
    v_tall = size("Reactor vessel, bottom to the middle of the outlet nozzle", 100.75 * IN, R + "table 5.2")
    can_h = size("Core can, height", 68 * IN, R + "table 5.2")
    d5 = size("Salt pipes, 5 in sched 40, outside", 5.563 * IN, R + "table 5.2; 5 in pipe is 5.563 in outside")
    d8 = size("Fuel pump inlet, 8 in sched 40, outside", 8.625 * IN, R + "table 5.5; 8 in pipe is 8.625 in outside")
    neck = size("Reactor access nozzle, 10 in sched 40, outside radius", 10.75 * IN / 2, R + "section 5.3; 10 in pipe is 10.75 in outside")
    bowl_r, bowl_h = size("Pump bowl, radius", 18 * IN, R + "table 5.5"), size("Pump bowl, height", 15 * IN, R + "table 5.5")
    pump_h = size("Pump and motor, height", 8.6 * FT, R + "table 5.5")
    ov = [size(f"Overflow tank, {w}", n * IN, R + "section 5.4.7") for w, n in (("outside radius", 15), ("inside radius", 9), ("height", 27.75))]
    hx_r, hx_l = size("Heat exchanger, outside radius", 8 * IN, R + "table 5.9"), size("Heat exchanger, length", 8.25 * FT, R + "page 163")
    hx_head = size("Heat exchanger, coolant header length", 8.75 * IN, R + "page 163")
    n_u, u_r = size("Heat exchanger, U-tubes", 159, R + "table 5.9"), size("Heat exchanger tube, radius", 0.25 * IN, R + "table 5.9")
    t_r, t_h = size("Drain tank, radius", 25 * IN, R + "table 6.1"), size("Drain tank, height", 86 * IN, R + "table 6.1")
    fl_h = size("Flush tank, height", 84 * IN, R + "table 6.3")
    n_th = size("Cooling thimbles in a drain tank", 32, R + "table 6.1")
    ct_r, ct_h = size("Coolant drain tank, radius", 20 * IN, R + "table 9.1"), size("Coolant drain tank, height", 78 * IN, R + "table 9.1")
    d_w, d_h = size("Radiator door, width", 11 * FT, R + "section 8.4.1.3"), size("Radiator door, height", 8 * FT, R + "section 8.4.1.3")
    rows, deep = size("Radiator tubes, high", 12, R + "table 8.2"), size("Radiator tubes, deep", 10, R + "table 8.2")
    r_t, gap = size("Radiator tube, radius", 0.375 * IN, R + "table 8.2"), size("Radiator tube spacing", 1.5 * IN, R + "table 8.2")
    main = size("Radiator main header, outside radius", 4.5 * IN, R + "table 8.2")

    bottom = size("Bottom of the reactor vessel", -0.45, "placed")
    pitch = math.radians(size("Slope of the salt pipes, degrees", 3, R + "section 5.1"))
    slim = size("Drain pipes, drawn thicker than they are", 0.09, "placed")
    can_r = size("Core can, drawn wider to clear the game's blocks", 0.7265, "placed")
    P = Vector((1.25, -1.15, size("Fuel pump bowl, height", 3.36, "placed")))
    C = Vector((-4.96, -1.15, size("Coolant pump bowl, height", 7.25, "placed")))
    z_rad = size("Middle of the radiator", 3.66, "placed")
    z_tank = size("Bottom of the drain tanks", -4.1, "placed")

    # --- the reactor -------------------------------------------------------------------------------------------------
    top, z_out = 1.94, bottom + v_tall
    k = 0.25 / v_out
    p.turned("vessel", dome(v_out, bottom + 0.25, up=False, squash=k) + dome(v_out, top - 0.25, squash=k), (0, 0, 0), "steel", "Reactor vessel", "The fuel is liquid. It comes in near the top, runs down inside the wall, and rises through the graphite, where it makes its heat.", wall=v_out - v_in, door=W, seg=48)
    p.turned("core_can", [(can_r, -0.08), (can_r, -0.08 + can_h)], (0, 0, 0), "steel", "Core can", "Keeps the salt going down apart from the salt coming up.", wall=0.005, door=W, seg=48)
    _ring(p, "core_grid", 0.0, 0.68, -0.13, -0.05, "dark", "Graphite grid", "The graphite bars stand on this.", hole=False)
    z_in = 1.42
    p._add("distributor", _spin([(v_out - 0.004 + 4 * IN * math.cos(t), z_in + 4 * IN * math.sin(t)) for t in (math.radians(20 * n - 90) for n in range(10))], 0, 360, 40, Matrix()), "cold", "Flow distributor", "Spreads the salt evenly round the vessel. Holes at a slant make it spiral down the wall.")
    p.turned("vessel_nozzle_neck", [(neck, top - 0.05), (neck, 2.72), (neck + 0.07, 2.74), (neck + 0.07, 2.86)], (0, 0, 0), "hot", "Access nozzle", "The way in for control rods and graphite samples. The hot salt leaves through its side.", seg=24)
    _many(p, "rod_drives", [(0.0508, 0.0508, 0), (-0.0508, 0.0508, 0), (0.0508, -0.0508, 0)], [(0.025, 2.84), (0.025, 3.2), (0.042, 3.22), (0.042, 4.2)], 10, "cream", "Control rod drives", "Three rods, close to the middle. If the power falls they are not needed much: hot salt spreads out and slows the reaction by itself.")

    # --- the fuel pump -----------------------------------------------------------------------------------------------
    def pump(name, at, role, part, tell, motor):
        h = bowl_h / 2
        p.turned(name, dome(bowl_r, -0.06, up=False, squash=(h - 0.06) / bowl_r) + dome(bowl_r, 0.06, squash=(h - 0.06) / bowl_r), at, role, part, tell, seg=32)
        t = pump_h - h
        p.turned(f"{name}_stand", [(0.27, h - 0.05), (0.27, h + 0.5), (0.17, h + 0.56), (0.17, h + 0.95), (0.3, h + 0.98), (0.3, h + 1.08)], at, "dark", "Shield and bearings", "A long shaft keeps the motor away from the heat and the radiation.", seg=20)
        p.turned(f"{name}_motor", [(0.29, h + 1.08), (0.29, t - 0.12), (0.18, t)], at, "cream", "Pump motor", motor, seg=24)
        p.turned(f"{name}_nozzle_in", [(d5 / 2 + 0.01, -h - 0.16), (d8 / 2, -h - 0.02), (d8 / 2, -h + 0.05)], at, role, "Pump inlet", "Salt is drawn in from below.", seg=20)
        return p.port(name, "in", at + Vector((0, 0, -h - 0.16)), (0, 0, -1), d5)

    f_in = pump("fuel_pump", P, "hot", "Fuel pump", "The highest point of the fuel loop. The bowl gives the salt room to swell, and gas made by fission bubbles out here.", "Turns the pump. Stop it, and more neutrons are born in the core instead of out in the pipes.")
    p.turned("overflow_tank", [(ov[0], 0), (ov[0], ov[2])], (P.x, P.y, 2.27), "steel", "Overflow tank", "A ring round the pipe. It catches salt if the pump bowl gets too full.", wall=ov[0] - ov[1], seg=28)
    aim = math.degrees(math.atan2(P.y, P.x))
    a = p.port("vessel", "out", on(aim, neck - 0.01, z_out), on(aim, 1), d5)
    p.pipe("fuel_out", a, f_in, "hot", "Fuel salt, hot leg", "Fuel salt straight from the core. It is still making delayed neutrons as it flows.", via=[(P.x, P.y, z_out + 0.02)], bend=0.2)

    # --- the heat exchanger ------------------------------------------------------------------------------------------
    ax, up = Vector((math.cos(pitch), 0, -math.sin(pitch))), Vector((math.sin(pitch), 0, math.cos(pitch)))
    H = Vector((2.25, -1.15, size("Heat exchanger, height", 2.7, "placed")))
    h = lambda s, u=0.0, y=0.0: H + ax * s + up * u + Vector((0, y, 0))
    s_ts, kk = hx_l - hx_head - 0.07, 0.07 / hx_r
    p.turned("hx", dome(hx_r, 0.07, up=False, squash=kk) + [(hx_r, s_ts)], H, "steel", "Heat exchanger", "Fuel salt flows round the tubes and clean salt flows inside them. The heat crosses, and the fuel stays behind.", wall=0.5 * IN, door=W, axis=ax, seg=36)
    p.turned("hx_header", [(hx_r, s_ts + 0.045), (hx_r, hx_l - 0.07)] + dome(hx_r, hx_l - 0.07, squash=kk)[1:], H, "steel", "Coolant header", "Clean salt comes in at the top half, goes out and back through the tubes, and leaves by the bottom half.", wall=0.5 * IN, door=W, axis=ax, seg=36)
    p.turned("hx_tubesheet", [(hx_r + 0.03, s_ts), (hx_r + 0.03, s_ts + 1.5 * IN)], H, "dark", "Tubesheet", "Holds the ends of all the tubes.", axis=ax, seg=36)
    spots = sorted(((i + (j % 2) / 2) * 0.0197, 0.014 + j * 0.0197 * math.sqrt(3) / 2) for i in range(-12, 13) for j in range(12))
    spots = sorted(spots, key=lambda q: math.hypot(*q))[:n_u]
    bm = bmesh.new()
    for y, u in spots:
        s0 = 0.30
        line = [h(s_ts + 0.005, u, y)] + [h(s0 - u * math.sin(t), u * math.cos(t), y) for t in (i * math.pi / 6 for i in range(7))] + [h(s_ts + 0.005, -u, y)]
        _put(bm, _sweep(line, u_r, 5))
    p._add("hx_tubes", bm, "tubes", "Heat exchanger tubes", "159 tubes, each bent like a hairpin. Clean salt warms up inside them.")

    def nozzle(name, s, way, part, tell, role):
        at = h(s, way * (hx_r - 0.03))
        p.turned(name, [(d5 / 2 + 0.02, 0), (d5 / 2 + 0.02, 0.09)], at, role, part, tell, axis=up * way, seg=18)
        return at + up * way * 0.09

    f_at = nozzle("hx_nozzle_fuel_in", 0.24, 1, "Fuel inlet", "Hot fuel salt comes in at the high end.", "hot")
    b_at = nozzle("hx_nozzle_fuel_out", s_ts - 0.14, -1, "Fuel outlet", "Fuel salt leaves at the low end, so that it drains by itself.", "cold")
    ci_at = nozzle("hx_nozzle_salt_in", hx_l - 0.17, 1, "Coolant inlet", "Clean salt comes in from the radiator.", "cross")
    co_at = nozzle("hx_nozzle_salt_out", hx_l - 0.17, -1, "Coolant outlet", "Clean salt goes off to the radiator.", "salt")
    push = p.port("fuel_pump", "out", P + Vector((bowl_r - 0.005, 0, 0)), (1, 0, 0), d5)
    p.pipe("fuel_to_hx", push, p.port("hx", "fuel_in", f_at, up, d5), "hot", "Fuel salt, pump to heat exchanger", "At its hottest and its highest pressure.", via=[(f_at.x + 0.02, P.y, P.z)], bend=0.2)
    q = math.degrees(math.atan2(b_at.y, b_at.x))
    v_at = v_out + 0.32
    p.turned("vessel_nozzle_in", [(d5 / 2 + 0.02, 0), (d5 / 2 + 0.02, 0.32)], on(q, v_out, z_in), "cold", "Vessel inlet", "Cooler fuel salt comes back in here.", axis=on(q, 1), seg=18)
    p.pipe("fuel_back", p.port("hx", "fuel_out", b_at, -up, d5), p.port("vessel", "in", on(q, v_at, z_in), on(q, 1), d5), "cold", "Fuel salt, cold leg", "Not cold at all: it is hot enough to glow a dull red. The core only adds about 20 degrees each time round.", via=[(b_at.x - 0.04, b_at.y, z_in + 0.12)], bend=0.25)

    # --- the radiator ------------------------------------------------------------------------------------------------
    y0 = -1.15
    x_r = -5.2
    xa, xb = x_r + 1.5, x_r - 1.52  # where the salt comes in, and where it goes out
    ys = [y0 + (j - (deep - 1) / 2) * gap for j in range(deep)]
    za = z_rad + 0.44  # lowest tube of the top pass
    tight = 0.07
    wide = tight + (rows - 1) * gap
    bm = bmesh.new()
    for j, y in enumerate(ys):
        for i in range(rows):
            e = i * gap
            r1, r2 = tight + e, tight + (rows - 1) * gap - e
            c1, c2 = za - tight, za - tight - tight - wide
            turn1 = [(x_r - 0.95 - r1 * math.sin(t), c1 + r1 * math.cos(t)) for t in (n * math.pi / 5 for n in range(6))]
            turn2 = [(x_r + 0.95 + (r2 + 0.02) * math.sin(t), c2 + r2 * math.cos(t)) for t in (n * math.pi / 5 for n in range(6))]
            line = [(xa, za + e), *turn1, *turn2, (xb, turn2[-1][1])]
            _put(bm, _sweep([Vector((x, y, z)) for x, z in line], r_t, 5))
    p._add("radiator", bm, "tubes", "Radiator tubes", "120 tubes in the shape of an S. Air is blown between them. The MSRE made no electricity: all its heat went up a stack.")
    z_low = c2 - wide
    z_hi, z_lo = za + (rows - 1) * gap + 0.17, z_low - 0.2
    for name, x, za_, zb_, zm, role, part, tell in (("in", xa, za - 0.02, z_hi, z_hi, "salt", "Radiator header, in", "Shares the hot clean salt between 120 tubes."), ("out", xb, z_lo, c2 - tight + 0.02, z_lo, "cross", "Radiator header, out", "Gathers the cooled salt.")):
        bm = bmesh.new()
        _put(bm, _spin([(0, -0.3), (main, -0.3), (main, 0.3), (0, 0.3)], 0, 360, 20, Matrix.Translation((x, y0, zm)) @ Matrix.Rotation(math.radians(90), 4, "X")))
        for y in ys:
            _put(bm, _spin([(0, za_), (0.0175, za_), (0.0175, zb_), (0, zb_)], 0, 360, 8, Matrix.Translation((x, y, 0))))
        p._add(f"radiator_nozzle_{name}", bm, role, part, tell)
    t, wy = 0.1, 1.1
    say = "Insulated all round. If the fuel stops making heat, the doors drop and keep the salt from freezing in the tubes."
    for name, s, at in (("top", (d_w + 2 * t, wy, t), (x_r, y0, z_rad + d_h / 2 + t / 2)), ("bottom", (d_w + 2 * t, wy, t), (x_r, y0, z_rad - d_h / 2 - t / 2)),
                        ("side_1", (t, wy, d_h), (x_r - d_w / 2 - t / 2, y0, z_rad)), ("side_2", (t, wy, d_h), (x_r + d_w / 2 + t / 2, y0, z_rad))):
        p.box(f"radiator_case_{name}", s, at, "steel", "Radiator housing", say)
    p.box("radiator_front_door", (d_w, 0.09, d_h), (x_r, y0 + wy / 2 + 0.06, z_rad), "cream", "Radiator door", "Slides up and down. How far it is open sets how much heat the plant gives away, and the reactor follows.")
    p.parts["radiator_front_door"]["door"] = 1
    p.box("radiator_shutter", (d_w, 0.09, d_h), (x_r, y0 - wy / 2 - 0.06, z_rad + 1.35), "cream", "Radiator door", "The one at the back, part of the way up.")

    # --- the clean salt loop -----------------------------------------------------------------------------------------
    c_in = pump("coolant_pump", C, "salt", "Coolant pump", "Moves the clean salt. It sits at the top of its loop, above the radiator.", "The same 75 horsepower motor as the fuel pump has.")
    y1, y2 = -2.3, -2.62
    x_up = -2.95
    p.pipe("coolant_out", p.port("hx", "salt_out", co_at, -up, d5), c_in, "salt", "Clean salt, hot side", "The same kind of salt without the uranium. It carries the heat out of the reactor's room.", via=[(co_at.x - 0.03, y0, 2.02), (co_at.x, y1, 2.02), (x_up, y1, 2.02), (x_up, y1, 6.42), (C.x, y1, 6.42), (C.x, C.y, 6.42)], bend=0.3)
    p.pipe("coolant_top", p.port("coolant_pump", "out", C + Vector((bowl_r - 0.005, 0, 0)), (1, 0, 0), d5), p.port("radiator", "in", (xa, y0, z_hi + main - 0.01), (0, 0, 1), d5), "salt", "Clean salt to the radiator", "Goes in at the top and runs down through the tubes.", via=[(xa, y0, C.z)], bend=0.3)
    p.pipe("coolant_back", p.port("radiator", "out", (xb, y0 - 0.3, z_lo), (0, -1, 0), d5), p.port("hx", "salt_in", ci_at, up, d5), "cross", "Clean salt, cool side", "Back to the heat exchanger for more. It must never get cold enough to freeze.", via=[(xb, y2, z_lo), (ci_at.x, y2, z_lo), (ci_at.x, y2, 3.45), (ci_at.x + 0.03, y0, 3.45)], bend=0.3)

    # --- the way down to the tanks -----------------------------------------------------------------------------------
    def frozen(name, at, way, tell):
        """A freeze valve: the pipe itself, squeezed flat, in a jacket that cold gas is blown through."""
        way, long = Vector(way).normalized(), 0.34
        side = way.orthogonal().normalized()
        bm = _sweep([at + way * (long * (i / 10 - 0.5)) for i in range(11)], slim / 2, 14)
        for v in bm.verts:
            d = v.co - at
            s = d.dot(way)
            flat = max(0.0, 1 - max(0.0, abs(s) - 0.05) / 0.07) if abs(s) < 0.12 else 0.0
            n = way.cross(side)
            v.co = at + way * s + side * d.dot(side) * (1 - 0.6 * flat) + n * d.dot(n) * (1 + 0.4 * flat)
        p._add(name, bm, "cream", "Freeze valve", tell)
        p.turned(f"{name}_jacket", [(0.115, -0.11), (0.115, 0.11)], at, "steel", "Cooling jacket", "Cold gas blown through here keeps the plug frozen.", wall=0.012, door=W if abs(way.z) < 0.5 else (90, 180), axis=way, seg=24)
        return [p.port(name, w, at + way * long / 2 * g, way * g, slim) for w, g in (("in", -1), ("out", 1))]

    plug = "The pipe squeezed flat, with a plug of frozen salt in it. Stop the cold gas and it melts in about five minutes, and all the fuel runs down to the tanks. No motor and no operator needed."
    d1 = p.port("vessel", "drain", (0, 0, bottom), (0, 0, -1), slim)
    p.turned("vessel_nozzle_drain", [(slim / 2 + 0.02, -0.07), (slim / 2 + 0.05, 0.02)], (0, 0, bottom), "steel", "Drain nozzle", "The lowest point of the vessel.", seg=14)
    drop = lambda x: bottom - 0.42 - x * math.tan(pitch)
    fall = Vector((math.cos(pitch), 0, -math.sin(pitch)))
    i, o = frozen("freeze_valve", Vector((1.55, 0, drop(1.55))), fall, plug)
    p.pipe("drain_1", d1, i, "steel", "Drain line", "The only way out of the bottom of the reactor.", via=[(0, 0, drop(0))], bend=0.2, seg=12)
    xs, y_t = (6.4, 8.2, 10.0), -0.55
    z_h = drop(5.6)
    p._add("drain_header", _sweep([Vector((5.6, y_t, z_h)), Vector((xs[-1] + 0.08, y_t, z_h))], slim / 2, 12), "steel", "Drain header", "Leads to three tanks.")
    p.pipe("drain_2", o, p.port("drain_header", "in", (5.6, y_t, z_h), (-1, 0, 0), slim), "steel", "Drain line", "Slopes down all the way, so that gravity does the work.", via=[(4.7, 0, drop(4.7)), (4.95, y_t, z_h)], bend=0.25, seg=12)
    kt = 0.2 / t_r
    for n, (x, name, tall) in enumerate(zip(xs, ("fuel_tank_1", "fuel_tank_2", "flush_tank_1"), (t_h, t_h, fl_h))):
        z1 = z_tank + tall
        flush = n == 2
        p.turned(name, dome(t_r, z_tank + 0.2, up=False, squash=kt) + dome(t_r, z1 - 0.2, squash=kt), (x, 0, 0), "steel", "Flush tank" if flush else "Fuel drain tank", "Holds plain salt that rinses the loop before people work on it." if flush else "Empty while the reactor runs. Either tank can hold all the fuel. There is no graphite in it, so the chain reaction can't go on.", wall=0.5 * IN, door=W, seg=32)
        i, o = frozen(f"freeze_valve_{n + 2}", Vector((x, y_t, z_h - 0.32)), (0, 0, -1), "Chooses the tank. A second plug of frozen salt, like the one under the reactor.")
        p.pipe(f"drain_{n + 3}", p.port("drain_header", f"tank{n + 1}", (x, y_t, z_h - slim / 2 + 0.01), (0, 0, -1), slim), i, "steel", "Drain line", "Down to one tank.", seg=12)
        z_d = z1 - 0.2 + 0.2 * math.sqrt(1 - (y_t / t_r) ** 2)
        p.pipe(f"drain_{n + 6}", o, p.port(name, "in", (x, y_t, z_d), (0, 0, 1), slim), "steel", "Drain line", "Into the top of the tank.", seg=12)
        p.turned(f"{name}_foot", [(0.45, z_tank - 0.14), (0.45, z_tank + 0.06)], (x, 0, 0), "dark", "Tank support", "Scales here weigh the salt.", wall=0.03, seg=24)
        if not flush:
            th = [on(18 * m + 9, 0.36) for m in range(20)] + [on(30 * m, 0.2) for m in range(12)]
            assert len(th) == n_th
            _many(p, f"{name}_thimbles", [(x + v.x, v.y, 0) for v in th], [(0.95 * IN, z_tank + 0.3), (0.95 * IN, z1 + 0.32)], 7, "dark", "Cooling thimbles", "Fuel stays hot after it stops making power. Water boils inside these and takes the heat away.")
            p.turned(f"{name}_drum", [(0.4, z1 + 0.3), (0.43, z1 + 0.36), (0.43, z1 + 0.62), (0.3, z1 + 0.7)], (x, 0, 0), "cream", "Steam drum", "Feeds water to the thimbles and collects the steam.", seg=28)
    zc = -1.08
    p.turned("coolant_tank", dome(ct_r, zc + 0.17, up=False, squash=0.17 / ct_r) + dome(ct_r, zc + ct_h - 0.17, squash=0.17 / ct_r), (x_r, y0, 0), "steel", "Coolant drain tank", "The clean salt drains down here when the plant is shut down for long.", wall=0.375 * IN, door=W, seg=28)
    i, o = frozen("coolant_freeze_valve", Vector((xb, y0, 1.95)), (0, 0, -1), "Another plug of frozen salt. This one holds the clean salt up.")
    p.pipe("coolant_drain_1", p.port("radiator", "drain", (xb, y0, z_lo - main + 0.01), (0, 0, -1), slim), i, "steel", "Coolant drain line", "From the low end of the radiator.", seg=12)
    p.pipe("coolant_drain_2", o, p.port("coolant_tank", "in", (x_r - 0.1, y0, zc + ct_h - 0.005), (0, 0, 1), slim), "steel", "Coolant drain line", "Down to its own tank.", via=[(xb, y0, 1.35), (x_r - 0.1, y0, 1.35)], bend=0.2, seg=12)

    # --- the ways through --------------------------------------------------------------------------------------------
    f = 84
    p.through(1, "vessel", [on(q, v_out + 0.03, z_in), on(q / 2 + 40, v_out + 0.03, z_in), on(f, v_out + 0.03, z_in), on(f, 0.731, z_in - 0.1), on(f, 0.731, -0.12), on(f, 0.3, -0.2), on(f, 0.3, 1.7), (0, 0, 1.9), (0, 0, z_out), on(aim, neck, z_out)])
    p.through(1, "fuel_pump", [P])
    p.through(1, "hx", [f_at, h(0.24, 0.08, 0.19), h(s_ts - 0.14, -0.05, 0.19), b_at])
    p.through(2, "hx", [ci_at, h(hx_l - 0.17, 0.09), h(s_ts, 0.09, 0.05), h(0.2, 0.09, 0.05), h(0.2, -0.09, 0.05), h(hx_l - 0.17, -0.09, 0.05), co_at])
    p.through(2, "coolant_pump", [C])
    mid = (rows // 2) * gap
    p.through(2, "radiator", [(xa, y0, z_hi), (xa, y0 + 0.22, za + mid), (x_r - 1.25, y0 + 0.22, za + mid), (x_r - 1.25, y0 + 0.22, za - 2 * tight - mid), (x_r + 1.2, y0 + 0.22, za - 2 * tight - mid), (x_r + 1.2, y0 + 0.22, z_low + mid), (xb, y0 + 0.22, z_low + mid), (xb, y0, z_lo)])
    loops = [["vessel", "fuel_out", "fuel_pump", "fuel_to_hx", "hx", "fuel_back", "vessel"],
             ["hx", "coolant_out", "coolant_pump", "coolant_top", "radiator", "coolant_back", "hx"]]

    p.box("floor", (6.2, 2.6, 0.12), (8.0, 0.35, z_tank - 0.2), "dark", "Floor of the drain tank cell", "Nobody comes in here once the plant has run. Repairs are done from above, with long tools.")
    person(p, (7.3, 1.2, z_tank - 0.135))
    p.temps({"hot": 654, "cold": 635, "salt": 576, "cross": 543, "tubes": [543, 576]}, "the game's live plant model at full power")
    return p, loops, ABOUT
