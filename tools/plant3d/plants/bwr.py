"""
The boiling water reactor: a Mark I plant like Peach Bottom, which the game's core is built on. The vessel with everything
that stands in it, two recirculation loops, four steam lines, the feedwater, the drywell, the torus and the eight vents.

Sizes come from public documents (links in SIZES.md):
  [K.III]   Peach Bottom UFSAR appendix K, exhibit III, the vessel's stress report (ML23110A248)
  [M.3.1]   Peach Bottom UFSAR appendix M, table M.3.1, the drywell and torus (ML23173A038)
  [4.3.1]   Peach Bottom UFSAR chapter 4, table 4.3.1, recirculation (ML23172A270)
  [SLRA]    Peach Bottom's second license renewal application (ML18193A773)
  [R-304B]  NRC course outline for a BWR/4 with a 251 inch vessel and 764 bundles (ML023040322)
  [GE 2.1]  NRC, GE Systems Technology Manual 2.1 (ML11271A022). Its vessel is smaller: used for parts that are the same
  [game]    the core the game already draws (src/game/core3dData.json)
"placed" is where a thing stands or how a detail is shaped. The game must never print it as a number.

Left out, so that a player can see: the concrete shield round the vessel, the platforms, relief valves, isolation valves,
core spray, instrument lines and the reactor building.
"""
import json
import math
from pathlib import Path

from kit import FT, IN, Matrix, Plant, Vector, _rounded, _spin, _sweep, bmesh, dome, on, person

ABOUT = "Teaching model. Main sizes from public documents, layout by eye. Not a real plant's drawing."
K, M, R = "Peach Bottom UFSAR app. K, exhibit III (ML23110A248)", "Peach Bottom UFSAR table M.3.1 (ML23173A038)", "Peach Bottom UFSAR table 4.3.1 (ML23172A270)"
SL, C, G = "Peach Bottom SLRA, section 4.2 (ML18193A773)", "NRC R-304B course outline (ML023040322)", "GE manual 2.1 (ML11271A022)"
P5 = "Peach Bottom UFSAR table 5.2.1 (ML23110A257)"
CORE = json.loads((Path(__file__).resolve().parents[3] / "src" / "game" / "core3dData.json").read_text())["bwr"]
WEDGE = (90, 100)  # the side that opens: middle and width, in degrees


def build():
    p = Plant("bwr")
    size = p.size

    # --- sizes -------------------------------------------------------------------------------------------------------
    core_h = size("Fuel height", CORE["h"] / 100, "game: core3dData.json")
    zero = core_h - size("Top of the fuel above vessel zero, the lowest point inside", 360 * IN, C)
    up = lambda what, feet, inches: zero + size(f"{what}, above vessel zero", feet * FT + inches * IN, K)
    v_in = size("Vessel shell, inside radius", 251 * IN / 2, f"{C}; {SL}")
    wall = size("Vessel shell, thickness", (6 + 7 / 16) * IN, C)
    v_out = v_in + wall
    fl_out = size("Vessel flange, outside radius", 139.625 * IN, K)
    fl_v = size("Vessel flange, height", 36 * IN, K)
    fl_h = size("Head flange, height", 31 * IN, K)
    z_suck, z_inlet = up("Recirculation outlet nozzles", 13, 5.5), up("Recirculation inlet nozzles", 15, 1)
    z_steam, z_feed = up("Steam nozzles", 54, 10.5), up("Feedwater nozzles", 41, 6.5)
    skirt_r = size("Support skirt, inside radius", 113.75 * IN, K)
    d28 = size("Recirculation suction and discharge pipes, outside", 28 * IN, R)
    d22 = size("Recirculation manifold, outside", 22 * IN, R)
    d12 = size("Jet pump risers, nominal 12 in", 12.75 * IN, f"{R}; 12 in pipe is 12.75 in outside")
    d_steam = size("Steam lines, nominal 26 in", 26 * IN, K)
    d_feed = size("Feedwater nozzles, nominal 12 in", 12.75 * IN, f"{K}; 12 in pipe is 12.75 in outside")
    throat = size("Jet pump throat, inside", 8.18 * IN, R)
    diff = size("Jet pump diffuser, inside", 19.0 * IN, R)
    jet_top = size("Top of the jet pump mixers, two thirds of the way up the core", core_h * 2 / 3, G)
    sh_out = size("Core shroud, outside radius", 207.125 * IN / 2, SL)
    sh_wall = size("Core shroud, thickness", 2 * IN, f"{C}; {G}")
    guide_d = size("Control rod guide tube, across", 11 * IN, G)
    guide_h = size("Control rod guide tube, length", 13 * FT, f"{G}: slightly over 13 ft")
    house_h = size("Control rod drive housing, length", 14 * FT, f"{G}; {C}: 14 ft or a little more")
    size("Control rod drives, how many", len(CORE["rods"]), "Peach Bottom UFSAR table 4.2.2 (ML23172A270)")
    dw_r = size("Drywell ball, inside radius", 67 * FT / 2, M)
    dw_ball = size("Drywell ball, height of that section", 58 * FT + 4.375 * IN, M)
    dw_knuckle = size("Drywell knuckle, height", 5 * FT + 10.375 * IN, M)
    dw_c0 = size("Drywell cylinder, radius at the bottom", 38.5 * FT / 2, M)
    dw_c1 = size("Drywell cylinder, radius at the top", (32 * FT + 4 * IN) / 2, M)
    dw_ch = size("Drywell cylinder, height", 34 * FT + 2.25 * IN, M)
    dh_s = size("Drywell head, straight part", 6 * FT + 9.875 * IN, M)
    dh_d = size("Drywell head, dished part", 8 * FT + 2.1875 * IN, M)
    tor_R = size("Torus ring, radius to the middle of the tube", 111.5 * FT / 2, M)
    tor_r = size("Torus tube, inside radius", 31 * FT / 2, M)
    vent_d = size("Vents, inside", 6.75 * FT, M)
    down_d = size("Downcomers, inside", 1 * FT + 11.625 * IN, M)
    under = size("Downcomer ends, below the water", 4 * FT, M)

    flange = size("Top of the vessel flange", zero + 735 * IN, "placed")
    base = size("Bottom of the drywell", -16.6, "placed")
    floor = size("Drywell floor", -13.4, "placed")
    zt = size("Middle of the torus tube", -14.6, "placed")
    pool = size("Water in the torus, cubic metres, middle of the allowed range", (122_900 + 127_300) / 2 * FT**3, P5)
    depth = size("Water in the torus, depth worked out from that volume", _depth(pool, tor_R, tor_r), f"{P5}; {M}")
    level = size("Water in the vessel, normal level", zero + (528 + 37) * IN, "placed")
    r_ring = size("Recirculation manifold, radius of its ring", 5.06, "placed")
    z_ring = size("Recirculation manifold, height", -3.6, "placed")
    z_pump = size("Recirculation pump, height", -9.8, "placed")
    shell = size("Drywell and torus walls, drawn thicker than they are", 0.08, "placed")

    # --- the vessel --------------------------------------------------------------------------------------------------
    ball = zero + v_in
    body = dome(v_out, ball, up=False) + [(v_out, flange - fl_v - 0.15), (fl_out, flange - fl_v), (fl_out, flange)]
    p.turned("vessel", body, (0, 0, 0), "steel", "Reactor vessel", "The core boils water right in here. There is no steam generator: this steam goes straight to the turbine.", wall=wall, door=WEDGE, seg=48)
    head = [(fl_out, flange + 0.02), (fl_out, flange + fl_h), (v_out, flange + fl_h + 0.1)] + dome(v_out, flange + fl_h + 0.1)[1:]
    p.turned("vessel_head", head, (0, 0, 0), "steel", "Vessel head", "Bolted on. It comes off at every refueling, and then the dryer and separators are lifted out.", wall=wall, door=WEDGE, seg=48)

    # --- what stands in it, from the bottom up ------------------------------------------------------------------------
    rods = [(x / 100, y / 100) for x, y in CORE["rods"]]
    z_house = -0.35 - guide_h
    _many(p, "guide_tubes", [(x, y, 0) for x, y in rods], [(guide_d / 2, z_house), (guide_d / 2, -0.35)], 8, "dark", "Control rod guide tubes", "A rod pulled out of the core comes down into one of these. Each one also holds up four fuel bundles.")
    _many(p, "rod_drives", [(x, y, 0) for x, y in rods], [(0.076, z_house - house_h), (0.076, z_house - 0.01)], 6, "cream", "Control rod drives", "There are 185. In a boiling water reactor they push the rods up from below, because the steam equipment is on top.")
    base_plate = -2.33
    sh_in = sh_out - sh_wall
    p.turned("shroud", [(sh_out, base_plate), (sh_out, 4.9)], (0, 0, 0), "dark", "Core shroud", "Keeps the water going down outside it apart from the water coming up through the core.", wall=sh_wall, door=WEDGE, seg=48)
    _ring(p, "baffle", sh_out - 0.02, v_in + 0.02, base_plate - 0.06, base_plate, "dark", "Baffle plate", "The jet pumps stand on it and blow through it, into the space under the core.")
    _ring(p, "core_plate", 0.3, sh_in - 0.02, -0.33, -0.28, "dark", "Core plate", "Holds the bottom of the core in line.", hole=False)
    _ring(p, "top_guide", sh_in - 0.22, sh_in - 0.01, 4.05, 4.15, "dark", "Top guide", "Holds the top of the fuel in line. Only its rim is drawn, so that you can see the core.")
    lid = dome(sh_out, 4.92, squash=0.28)
    p.turned("shroud_head", lid, (0, 0, 0), "dark", "Shroud head", "The lid over the core. Steam and water leave through the pipes on top.", wall=sh_wall, door=WEDGE, seg=48)
    pitch, seps = 0.33, []
    for i in range(-9, 10):
        for j in range(-9, 10):
            x, y = (i + j / 2) * pitch, j * pitch * math.sqrt(3) / 2
            if math.hypot(x, y) < 2.36:
                seps.append((x, y, 4.92 + 0.28 * math.sqrt(sh_out**2 - x * x - y * y) - 0.06))
    size("Steam separators, how many are drawn", len(seps), "placed")
    z_sep = 7.55
    _many(p, "standpipes", seps, None, 6, "tubes", "Standpipes", "Steam and water ride up these together, from the core to the separators.", top=z_sep, r=0.075)
    _many(p, "separators", [(x, y, 0) for x, y, _ in seps], [(0.08, z_sep - 0.05), (0.14, z_sep + 0.15), (0.14, z_sep + 1.6), (0.085, z_sep + 1.95)], 6, "steam", "Steam separators", "Fixed blades spin the mix. Water is thrown to the wall and drains back down. Steam goes on up.")
    z_dry = 10.05
    p.turned("dryer_skirt", [(2.92, level - 0.55), (2.92, z_dry)], (0, 0, 0), "dark", "Dryer skirt", "Its edge hangs below the water, so steam can't slip round the dryer.", wall=0.03, door=WEDGE, seg=48)
    _dryer(p, z_dry)
    _ring(p, "water_line", 2.95, v_in - 0.02, level - 0.05, level, "water", "Water level", "Operators watch this level more than anything else. Feedwater holds it steady.")

    # --- the jet pumps -----------------------------------------------------------------------------------------------
    r_jet = (sh_out + v_in) / 2
    for k in (1, 2):
        for i in range(5):
            _jets(p, k, i + 1, 30 + 30 * i + 180 * (k - 1), r_jet, z_inlet, jet_top, base_plate, throat, diff, d12, v_in)
    size("Jet pumps, how many", 20, R)

    # --- what holds it up --------------------------------------------------------------------------------------------
    p.turned("skirt", [(skirt_r + 0.05, -6.3), (skirt_r + 0.05, ball - math.sqrt(v_out**2 - skirt_r**2) + 0.05)], (0, 0, 0), "steel", "Support skirt", "The whole vessel stands on this ring.", wall=0.05, door=WEDGE, seg=48)
    p.turned("pedestal", [(3.75, floor), (3.75, -6.32)], (0, 0, 0), "dark", "Pedestal", "Concrete. Workers go in underneath to look after the rod drives.", wall=0.9, door=WEDGE, seg=48)

    # --- the two recirculation loops ----------------------------------------------------------------------------------
    loops = []
    for k in (1, 2):
        turn = 180 * (k - 1)
        t = lambda x, y, z, turn=turn: Matrix.Rotation(math.radians(turn), 3, "Z") @ Vector((x, y, z))
        way = lambda x, y, z, t=t: t(x, y, z)
        face = v_out + 0.62
        _nozzle(p, f"nozzle_suction_{k}", turn, z_suck, v_out, face, d28)
        out_port = p.port("vessel", f"suction{k}", t(face, 0, z_suck), way(1, 0, 0), d28)
        # Down, along the floor through its valve, and up into the bottom of the pump
        px, z_low = 4.35, -12.15
        s_y, s_in, s_out = 2.5, 1.95, 3.05
        _valve(p, f"suction_valve_{k}", t(r_ring, s_y, z_low), way(0, 1, 0), 1.1, d28, "Suction valve", "Closes so that the pump can be worked on.")
        a = p.port(f"suction_valve_{k}", "in", t(r_ring, s_in, z_low), way(0, -1, 0), d28)
        b = p.port(f"suction_valve_{k}", "out", t(r_ring, s_out, z_low), way(0, 1, 0), d28)
        p.pipe(f"suction_{k}", out_port, a, "cold", "Recirculation suction line", "About a third of the core's flow goes out this way, to the pump.", via=[t(r_ring, 0, z_suck), t(r_ring, 0, z_low)], bend=0.75)
        at = t(px, r_ring + 1.1, 0)
        p.turned(f"recirc_pump_{k}", [(d28 / 2 + 0.05, -1.15), (d28 / 2 + 0.1, -0.8), (0.86, -0.55), (1.0, 0.0), (0.86, 0.55), (0.55, 0.8), (0.55, 1.1)], (at.x, at.y, z_pump), "steel", "Recirculation pump", "Changing its speed changes the reactor's power. More flow sweeps out steam bubbles, and power goes up.", seg=28)
        p.turned(f"recirc_pump_{k}_stand", [(0.62, 1.1), (0.62, 1.2), (0.46, 1.28), (0.46, 2.2), (0.72, 2.3), (0.72, 2.42)], (at.x, at.y, z_pump), "dark", "Pump seals and coupling", "The shaft runs up through here.", seg=20)
        p.turned(f"recirc_pump_{k}_motor", [(0.84, 2.42), (0.84, 4.7), (0.6, 4.85), (0.6, 5.2)], (at.x, at.y, z_pump), "cream", "Pump motor", "Runs at the speed the operator asks for.", seg=24)
        suck = p.port(f"recirc_pump_{k}", "in", (at.x, at.y, z_pump - 1.15), (0, 0, -1), d28)
        push = p.port(f"recirc_pump_{k}", "out", t(px - 1.0, r_ring + 1.1, z_pump), way(-1, 0, 0), d28)
        p.pipe(f"suction_low_{k}", b, suck, "cold", "Recirculation suction line", "Into the bottom of the pump.", via=[t(r_ring, 4.3, z_low), t(px, r_ring + 1.1, z_low)], bend=0.6)
        _valve(p, f"discharge_valve_{k}", t(2.05, r_ring + 1.1, z_pump), way(-1, 0, 0), 1.1, d28, "Discharge valve", "Closes in an accident, so that emergency water goes into the vessel and not out of a broken pipe.")
        c = p.port(f"discharge_valve_{k}", "in", t(2.6, r_ring + 1.1, z_pump), way(1, 0, 0), d28)
        d = p.port(f"discharge_valve_{k}", "out", t(1.5, r_ring + 1.1, z_pump), way(-1, 0, 0), d28)
        p.pipe(f"discharge_{k}", push, c, "cold", "Recirculation discharge line", "Out of the pump at high pressure.")
        ring = f"manifold_{k}"
        arc = [on(q + turn, r_ring, z_ring) for q in range(24, 157, 4)]
        p._add(ring, _sweep(arc, d22 / 2, 16), "cold", "Recirculation manifold", "Shares the pump's water between five risers.")
        tee = p.port(ring, "in", t(0, r_ring + 0.0, z_ring - d22 / 2 - 0.12), way(0, 0, -1), d28)
        p.turned(f"{ring}_nozzle_in", [(d28 / 2 + 0.05, 0), (d28 / 2 + 0.05, 0.12), (d22 / 2, 0.42)], t(0, r_ring, z_ring - d22 / 2 - 0.12), "steel", "Tee", "Where the discharge line joins the manifold.", seg=20)
        p.pipe(f"discharge_up_{k}", d, tee, "cold", "Recirculation discharge line", "Up to the manifold round the vessel.", via=[t(0, r_ring + 1.1, z_pump), t(0, r_ring + 1.1, -6.3), t(0, r_ring, -5.2)], bend=0.7)
        for i in range(5):
            q = 30 + 30 * i + turn
            f = v_out + 0.42
            _nozzle(p, f"nozzle_inlet_{k}_{i + 1}", q, z_inlet, v_out, f, d12)
            low = p.port(ring, f"riser{i + 1}", on(q, r_ring, z_ring + d22 / 2 - 0.02), (0, 0, 1), d12)
            to = p.port("vessel", f"inlet{k}{i + 1}", on(q, f, z_inlet), on(q, 1), d12)
            p.pipe(f"riser_{k}_{i + 1}", low, to, "cold", "Riser", "Drives two jet pumps inside the vessel.", via=[on(q, r_ring, z_inlet)], bend=0.5, seg=12)
        in_ = lambda r, z, q=90 + turn: on(q, r, z)
        p.through(k, "vessel", [in_(v_out + 0.42, z_inlet), in_(r_jet, z_inlet), in_(r_jet, jet_top + 0.3), on(98 + turn, r_jet, jet_top + 0.3), on(98 + turn, r_jet, -2.6), in_(2.0, -3.4), in_(1.0, -1.0), in_(1.0, 7.6), in_(1.4, 9.4), on(45 + turn, 3.05, level - 0.3), on(10 + turn, 3.05, 5.0), t(3.05, 0, z_suck), t(face, 0, z_suck)])
        p.through(k, f"suction_valve_{k}", [a.at, b.at])
        p.through(k, f"recirc_pump_{k}", [suck.at, Vector((at.x, at.y, z_pump)), push.at])
        p.through(k, f"discharge_valve_{k}", [c.at, d.at])
        p.through(k, ring, [tee.at, on(90 + turn, r_ring, z_ring + d22 / 2 - 0.02)])
        loops.append(["vessel", f"suction_{k}", f"suction_valve_{k}", f"suction_low_{k}", f"recirc_pump_{k}", f"discharge_{k}", f"discharge_valve_{k}", f"discharge_up_{k}", ring, f"riser_{k}_3", "vessel"])

    # --- steam out, feedwater back --------------------------------------------------------------------------------------
    z_out, y_far = 0.35, -23.5
    for i, q in enumerate((228, 255, 285, 312)):
        f = v_out + 0.45
        _nozzle(p, f"nozzle_steam_{i + 1}", q, z_steam, v_out, f, d_steam)
        a = p.port("vessel", f"steam{i + 1}", on(q, f, z_steam), on(q, 1), d_steam)
        foot = on(q, v_out + 1.02)
        away = p.leaves(f"steam{i + 1}", (foot.x, y_far, z_out), (0, 1, 0), d_steam)
        p.pipe(f"steam_line_{i + 1}", a, away, "steam", "Main steam line", "Steam straight from the core to the turbine. It is slightly radioactive, so the turbine hall is closed off while it runs.", via=[(foot.x, foot.y, z_steam), (foot.x, foot.y, z_out)], bend=0.5)
    big = size("Feedwater lines, outside", 18 * IN, "placed")
    for k, sx in ((1, 1), (2, -1)):
        mid = 0 if sx > 0 else 180
        r_f, z_f = v_out + 1.2, z_feed - 1.5
        side = lambda q, sx=sx: q if sx > 0 else 180 - q
        ring = f"feed_header_{k}"
        p._add(ring, _sweep([on(side(q), r_f, z_f) for q in range(-34, 35, 4)], big / 2, 12), "feed", "Feedwater header", "Shares the feedwater between three nozzles.")
        for i, q in enumerate((-30, 0, 30)):
            f = v_out + 0.42
            _nozzle(p, f"nozzle_feed_{k}_{i + 1}", side(q), z_feed, v_out, f, d_feed)
            low = p.port(ring, f"up{i + 1}", on(side(q), r_f, z_f + big / 2 - 0.02), (0, 0, 1), d_feed)
            to = p.port("vessel", f"feed{k}{i + 1}", on(side(q), f, z_feed), on(side(q), 1), d_feed)
            p.pipe(f"feed_riser_{k}_{i + 1}", low, to, "feed", "Feedwater line", "Into the vessel, above the core.", via=[on(side(q), r_f, z_feed)], bend=0.4, seg=12)
        _sparger(p, k, side, z_feed, v_in)
        q = side(-15)
        come = on(q, r_f)
        tap = p.port(ring, "in", on(q, r_f, z_f - big / 2 + 0.02), (0, 0, -1), big)
        far = p.leaves(f"feed{k}", (come.x, y_far, z_out), (0, 1, 0), big)
        p.pipe(f"feed_line_{k}", far, tap, "feed", "Feedwater line", "The turbine's steam, turned back into water, coming home to boil again.", via=[(come.x, come.y, z_out)], bend=0.7)

    # --- the drywell -------------------------------------------------------------------------------------------------
    zc = base + dw_r  # middle of the ball
    a0, a1 = -math.pi / 2, math.asin((dw_ball - dw_r) / dw_r)
    s = shell
    prof = [((dw_r + s) * math.cos(a0 + (a1 - a0) * i / 16), zc + (dw_r + s) * math.sin(a0 + (a1 - a0) * i / 16)) for i in range(17)]
    prof[0] = (0.0, prof[0][1])
    z_cyl = base + dw_ball + dw_knuckle
    r_top = prof[-1][0]
    # The knuckle: a curve from the slope of the ball to the straight wall of the cylinder
    prof += [(dw_c0 + s + (r_top - dw_c0 - s) * (1 - u) ** 2, base + dw_ball + dw_knuckle * u) for u in (0.25, 0.5, 0.75, 1.0)]
    z_top = z_cyl + dw_ch
    prof += [(dw_c1 + s, z_top)]
    p.turned("drywell", prof, (0, 0, 0), "steel", "Drywell", "A steel shell shaped like a light bulb. If a pipe breaks, the steam is caught in here and pushed down the vents.", wall=s, door=WEDGE, seg=56)
    r_h = size("Drywell head, inside radius", (32 * FT + 4.0625 * IN) / 2, M) + s
    p.turned("drywell_head", [(r_h, z_top + 0.02), (r_h, z_top + dh_s)] + dome(r_h, z_top + dh_s, squash=dh_d / r_h)[1:], (0, 0, 0), "cream", "Drywell head", "Lifted off by crane to refuel.", wall=s, door=WEDGE, seg=56)
    r_in = dw_r - 0.06
    b0, b1 = -math.pi / 2, math.asin((floor - zc) / r_in)
    fill = [(r_in * math.cos(b0 + (b1 - b0) * i / 7), zc + r_in * math.sin(b0 + (b1 - b0) * i / 7)) for i in range(8)]
    fill[0] = (0.0, fill[0][1])
    p.turned("floor", fill, (0, 0, 0), "dark", "Drywell floor", "Concrete fills the bottom of the ball.", seg=56)
    foot = on(68, 6.9)
    person(p, (foot.x, foot.y, floor + 0.005))

    # --- the torus and its vents --------------------------------------------------------------------------------------
    t_door = (90, 74)
    o, n = tor_r + s, 12
    half = lambda r, a, b: [(tor_R + r * math.cos(math.radians(a + (b - a) * i / n)), zt + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
    words = "A steel ring, half full of water. Steam pushed down the vents bubbles into the water and turns back to water, so the pressure stays low."
    _wedge(p, "torus", half(o, 180, 360) + half(tor_r, 180, 360)[::-1], t_door, "steel", "Torus", words)
    _wedge(p, "torus_top", half(o, 0, 180) + half(tor_r, 0, 180)[::-1], t_door, "steel", "Torus", words)
    r_w = tor_r - 0.04
    z_w = zt - tor_r + depth
    e = math.degrees(math.asin((z_w - zt) / r_w))
    _wedge(p, "torus_water", half(r_w, 180 - e, 360 + e), t_door, "water", "Water in the torus", "It catches steam in an accident. The emergency pumps can also send it back to the core.")
    r_v = vent_d / 2 + 0.03
    hd = size("Vent header, across", 4 * FT + 10 * IN, "Peach Bottom UFSAR 5.2.3.3 (ML23110A257)")
    z_h = size("Vent header, height above the middle of the torus tube", 1.0, "placed") + zt
    ring = [on(q * 7.5, tor_R, z_h) for q in range(49)]
    p._add("vent_header", _sweep(ring, hd / 2, 14), "steel", "Vent header", "A second ring inside the torus. It shares steam from the eight vents between the 96 downcomers.")
    axis = Vector((tor_R, 0, z_h - zc)).normalized()
    size("Vents, how many", 8, M)
    for i in range(8):
        q = 22.5 + 45 * i
        rot = Matrix.Rotation(math.radians(q), 3, "Z")
        d = rot @ axis
        mid = Vector((0, 0, zc))
        a = p.port("drywell", f"vent{i + 1}", mid + d * (dw_r + s * 0.5), d, 2 * r_v)
        b = p.port("vent_header", f"vent{i + 1}", on(q, tor_R, z_h) - d * (hd / 2 - 0.02), -d, 2 * r_v)
        p.pipe(f"vent_{i + 1}", a, b, "steel", "Vent", "Joins the drywell to the torus. It is wide enough to stand up in.", seg=24)
    # 96 downcomers in 48 pairs, straddling the header. They miss the places where a vent comes in.
    spots, z_end = [], z_w - under
    for i in range(48):
        q = (i + 0.5) * 7.5
        for side in (-1, 1):
            spots.append((on(q, tor_R + side * 0.15, z_h - hd / 2 + 0.25), on(q, tor_R + side * 0.95, z_h - hd / 2 - 0.45), on(q, tor_R + side * 0.95, z_end)))
    size("Downcomers, how many", len(spots), M)
    _tubes(p, "downcomers", spots, down_d / 2 + 0.01, 8, "steel", "Downcomers", "They end four feet under the water, so steam has to bubble through it.", bend=0.35)
    z_g = zt - o - 0.9
    leg = [(0.32, z_g), (0.32, z_g + 0.08), (0.17, z_g + 0.09), (0.17, zt - math.sqrt(o * o - 3.7**2) - 0.1)]
    for name, off in (("torus_columns", False), ("torus_columns_door", True)):  # the ones under the wedge come off with it
        at = [on(q * 22.5 + 11.25, tor_R + side * 3.7) for q in range(16) for side in (-1, 1) if (abs(q * 22.5 + 11.25 - t_door[0]) < t_door[1] / 2) == off]
        _many(p, name, at, leg, 6, "dark", "Torus columns", "Sixteen pairs. Their feet can slide, because the steel grows when it is warm.", door=off)
    size("Torus columns, pairs", 16, "Peach Bottom UFSAR appendix M.3.2 (ML23173A038)")

    # Full power in the game's own live plant (src/game/plantModel/bwr.ts, bwrPresetFull): the boiling temperature at the
    # dome's pressure, the feedwater, and the water that goes into the core.
    p.temps({"steam": 286, "tubes": 286, "cold": 275, "feed": 191}, "the game's live plant model at full power")
    return p, loops, ABOUT


# ---------------------------------------------------------------------------------------------------------------------
def _depth(volume, ring, r):
    """How deep the water stands in a ring-shaped tube, for a volume. The vents' own metal in the water is left out."""
    lo, hi = 0.0, 2 * r
    for _ in range(50):
        h = (lo + hi) / 2
        area = r * r * math.acos((r - h) / r) - (r - h) * math.sqrt(2 * r * h - h * h)
        lo, hi = (h, hi) if area * 2 * math.pi * ring < volume else (lo, h)
    return h


def _put(bm, other):
    """Adds one mesh to another, so that 185 tubes are one part."""
    old = {v: bm.verts.new(v.co) for v in other.verts}
    for f in other.faces:
        bm.faces.new([old[v] for v in f.verts])
    other.free()


def _many(p, name, spots, profile, seg, role, part, tell, top=None, r=None, door=False):
    """The same turned piece at many places, as one part. With `top` each one runs from its own height up to there."""
    bm = bmesh.new()
    for x, y, z in spots:
        prof = profile or [(r, z), (r, top)]
        _put(bm, _spin([(0.0, prof[0][1])] + prof + [(0.0, prof[-1][1])], 0, 360, seg, Matrix.Translation((x, y, 0))))
    return p._add(name, bm, role, part, tell, door)


def _tubes(p, name, lines, r, seg, role, part, tell, bend):
    bm = bmesh.new()
    for line in lines:
        _put(bm, _sweep(_rounded(list(line), bend, n=2), r, seg))
    return p._add(name, bm, role, part, tell)


def _ring(p, name, r0, r1, z0, z1, role, part, tell, hole=True):
    loop = [(r1, z0), (r1, z1), (r0, z1), (r0, z0)] if hole else [(0.0, z0), (r1, z0), (r1, z1), (0.0, z1)]
    return p._add(name, _spin(loop, 0, 360, 48, Matrix()), role, part, tell)


def _wedge(p, name, loop, door, role, part, tell, seg=72):
    """A ring with any cross section, and the wedge of it that comes off."""
    mid, wide = door
    for n, start, sweep, off in ((name, mid + wide / 2, 360 - wide, False), (name + "_door", mid - wide / 2, wide, True)):
        p._add(n, _spin(loop, start, sweep, round(seg * sweep / 360), Matrix()), role, part, tell, off)


def _nozzle(p, name, angle, z, r0, r1, od):
    way = on(angle, 1)
    p.turned(name, [(od / 2 + 0.16, 0), (od / 2 + 0.11, 0.2), (od / 2 + 0.03, r1 - r0 + 0.1)], on(angle, r0 - 0.1, z), "steel", "Vessel nozzle", "Where a pipe joins the vessel.", axis=way, seg=20)


def _valve(p, name, at, way, length, od, part, tell):
    h = length / 2
    p.turned(name, [(od / 2 + 0.03, -h), (od / 2 + 0.03, -0.38), (od / 2 + 0.16, -0.34), (od / 2 + 0.16, 0.34), (od / 2 + 0.03, 0.38), (od / 2 + 0.03, h)], at, "steel", part, tell, axis=way, seg=20)
    p.turned(f"{name}_motor", [(0.34, 0.3), (0.34, 0.75), (0.13, 0.8), (0.13, 1.35), (0.24, 1.4), (0.24, 1.85)], at, "cream", "Valve motor", "Turns the valve when the control room asks.", seg=14)


def _jets(p, k, i, q, r, z_in, top, plate, throat, diff, d12, v_in):
    """One riser and its two jet pumps: up the middle, over, and down both sides."""
    bm = bmesh.new()
    over = top + 0.3
    _put(bm, _sweep(_rounded([on(q, v_in + 0.1, z_in), on(q, r, z_in), on(q, r, over + 0.1)], 0.22), d12 / 2 * 0.9, 12))
    for side in (-8.5, 8.5):
        spot = on(q + side, r)
        _put(bm, _sweep(_rounded([on(q, r, over), Vector((spot.x, spot.y, over)), Vector((spot.x, spot.y, top - 0.1))], 0.18), 0.075, 8))
        w = 0.015
        prof = [(diff / 2 + w, plate - 0.02), (diff / 2 + w, plate + 0.75), (throat / 2 + 0.04, -0.15), (throat / 2 + w, -0.1), (throat / 2 + w, top - 0.2), (throat / 2 + 0.07, top)]
        _put(bm, _spin([(0.0, prof[0][1])] + prof + [(0.0, prof[-1][1])], 0, 360, 14, Matrix.Translation((spot.x, spot.y, 0))))
    p._add(f"jet_pumps_{k}_{i}", bm, "cold", "Jet pumps", "A fast jet from the riser drags in the water round it. So two pumps outside can move three times their own flow through the core.")


def _dryer(p, z):
    """Banks of bent plates, standing on a ring. Real ones have many thin plates in each bank."""
    bm = bmesh.new()
    n, wide, gap = 6, 0.62, 0.3
    for i in range(n):
        x = (i - (n - 1) / 2) * (wide + gap)
        long = 2 * math.sqrt(2.86**2 - (abs(x) + wide / 2) ** 2)
        box = bmesh.new()
        bmesh.ops.create_cube(box, size=1.0)
        bmesh.ops.transform(box, verts=box.verts, matrix=Matrix.Translation((x, 0, z + 0.95)) @ Matrix.Diagonal((wide, long, 1.8, 1)))
        _put(bm, box)
    _put(bm, _spin([(2.55, z), (2.95, z), (2.95, z + 0.08), (2.55, z + 0.08)], 0, 360, 48, Matrix()))
    p._add("dryer", bm, "steam", "Steam dryer", "Steam turns sharp corners between bent plates. The last drops can't, so they stay behind.", smooth=False)


def _sparger(p, k, side, z, v_in):
    bm = bmesh.new()
    for q in (-30, 0, 30):
        _put(bm, _sweep([on(side(q + a), v_in - 0.13, z) for a in range(-13, 14, 2)], 0.075, 8))
        _put(bm, _sweep([on(side(q), v_in + 0.1, z), on(side(q), v_in - 0.13, z)], 0.075, 8))
    p._add(f"sparger_{k}", bm, "feed", "Feedwater sparger", "A pipe with holes. It mixes the cooler feedwater in all the way round.")
