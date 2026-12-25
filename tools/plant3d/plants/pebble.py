"""
The pebble bed: the HTR-10 at Tsinghua University, which the owner's OpenMC runs are built on. Two steel vessels side by
side, with one pipe inside another between them. Hot helium goes out through the middle and cool helium comes back round it.

Sizes come from IAEA-TECDOC-1382 part 2, chapter 4 (link in SIZES.md). Heights inside the core come from its figure 4.10,
which counts down from the top of the brick. The bottom of the full cylinder of pebbles, 351.818 cm down, is zero here,
as it is in the game.
"placed" is where a thing stands or how a detail is shaped. The game must never print it as a number.

Left out, so that a player can see: the concrete rooms, the four brackets that hold the vessels, the heat exchanger for the
gas turbine that may be added later (its place is empty), the helium cleaning system, and the panels that cool the room.
"""
import math

from bwr import _many, _put, _ring, _wedge
from kit import Plant, Vector, _rounded, _sweep, bmesh, dome, on, person, _spin, Matrix

ABOUT = "Teaching model. Main sizes from public documents, layout by eye. Not a real plant's drawing."
T = "IAEA-TECDOC-1382 part 2, "
F, W = T + "figure 4.10", (90, 100)  # the side that opens: middle and width, in degrees


def build():
    p = Plant("pebble")
    size = p.size
    # --- sizes -------------------------------------------------------------------------------------------------------
    at = lambda cm: (351.818 - cm) / 100
    core_r = size("Core, radius", 0.90, T + "table 4-1")
    ref_r = size("Graphite and brick, outside radius", 1.90, F)
    brick_r = size("Where the bricks begin, radius", 1.67793, F)
    top, cave = size("Top of the brick", at(0), F), size("Top of the space over the pebbles", at(130), F)
    plen0, plen1 = size("Cold helium chamber, bottom", at(105), F), size("Cold helium chamber, top", at(95), F)
    cone = size("Bottom of the cone", at(388.764), F)
    hot0, hot1 = size("Hot helium chamber, bottom", at(495), F), size("Hot helium chamber, top", at(465), F)
    bottom = size("Bottom of the brick", at(610), F)
    tube_r = size("Tube that lets the pebbles out, inside radius", 0.25, F)
    ch_r, ch_at = size("Helium channel, radius", 0.04, T + "page 241"), size("Helium channels, distance out", 1.446, T + "page 241")
    size("Helium channels, how many", 20, T + "page 241")
    rod_at = size("Control rods, distance out", 1.021, T + "figure 4.7")
    size("Control rods, how many", 10, T + "table 4-1")
    ball_at = size("Absorber ball channels, distance out", 0.986, T + "figure 4.7")
    size("Absorber ball units, how many", 7, T + "table 4-1")
    v_in, v_tall = size("Reactor vessel, inside radius", 2.1, T + "4.1.1.6"), size("Reactor vessel, height", 11.1, T + "4.1.1.6")
    s_in, s_tall = size("Steam generator vessel, inside radius", 1.25, T + "4.1.1.6"), size("Steam generator vessel, height", 11.3, T + "4.1.1.6")
    hole = size("Opening in the vessel for the hot gas duct, across", 0.9, T + "4.1.1.6")
    n_mod = size("Steam generator modules, how many", 30, T + "4.1.1.7")

    wall = size("Vessel walls", 0.08, "placed")
    v_bot = size("Bottom of the reactor vessel", -5.3, "placed")
    flange = size("Reactor vessel flange, height", 3.55, "placed")
    x0 = size("Steam generator, distance from the reactor", 7.1, "placed")
    s_bot = size("Bottom of the steam generator vessel", -3.4, "placed")
    duct = size("Hot gas duct, outside", 0.5, "placed")
    lift = size("Pebble lift pipe, drawn thicker than it is", 0.13, "placed")
    ground = size("Floor", -6.7, "placed")
    z_d = (hot0 + hot1) / 2
    v_out, s_out = v_in + wall, s_in + wall
    sx = lambda angle, r, z: on(angle, r, z) + Vector((x0, 0, 0))

    # --- the reactor -------------------------------------------------------------------------------------------------
    low = v_bot + v_out
    p.turned("vessel", dome(v_out, low, up=False) + [(v_out, flange - 0.4), (v_out + 0.16, flange - 0.34), (v_out + 0.16, flange)], (0, 0, 0), "steel", "Reactor vessel", "Cool helium runs down inside this wall, so the steel never sees the heat of the core.", wall=wall, door=W, seg=48)
    h_top = v_bot + v_tall
    h0 = h_top - v_out
    p.turned("vessel_head", [(v_out + 0.16, flange + 0.02), (v_out + 0.16, flange + 0.3), (v_out, flange + 0.34), *dome(v_out, max(h0, flange + 0.36), squash=(h_top - max(h0, flange + 0.36)) / v_out)], (0, 0, 0), "steel", "Vessel head", "Bolted on. It stays on for refueling, because pebbles go in and out while the reactor runs.", wall=wall, door=W, seg=48)
    c = core_r + 0.02  # a finger of room for the game's own pebbles
    _wedge(p, "reflector", [(brick_r, bottom), (brick_r, top), (0.07, top), (0.07, cave), (c, cave), (c, 0.0), (tube_r, cone), (tube_r, bottom)], W, "dark", "Graphite reflector", "A meter of graphite and brick all round. It bounces neutrons back into the pebbles, and it soaks up heat if the cooling stops.", seg=48)
    _wedge(p, "bricks", [(ref_r, bottom), (ref_r, top), (brick_r + 0.004, top), (brick_r + 0.004, bottom)], W, "cream", "Carbon bricks", "Boron in the bricks catches the neutrons that get through the graphite.", seg=48)
    p.turned("barrel", [(ref_r + 0.05, bottom - 0.12), (ref_r + 0.05, top + 0.1)], (0, 0, 0), "steel", "Core barrel", "A steel can that holds the graphite together.", wall=0.03, door=W, seg=48)
    _ring(p, "support_plate", tube_r + 0.1, v_in - 0.03, bottom - 0.3, bottom - 0.14, "steel", "Support plate", "The graphite stands on this.")
    # Evenly round, but for the two beside the hot gas duct, which stand aside for it
    _many(p, "channels", [on({0: 13, 19: 347}.get(k, 9 + 18 * k), ch_at) for k in range(20)], [(ch_r, bottom), (ch_r, plen0)], 8, "cold", "Helium channels", "Twenty holes in the graphite. Cool helium goes up them to the top.")
    inner = (90, 96)  # a little narrower than the opening, so that the chambers show on the cut
    _wedge(p, "cold_plenum", [(ch_at + 0.04, plen0), (ch_at + 0.04, plen1), (0.09, plen1), (0.09, plen0)], inner, "cold", "Cold helium chamber", "The helium turns round here, and goes down through the pebbles.", seg=48)
    _wedge(p, "hot_chamber", [(core_r, hot0), (core_r, hot1), (0.42, hot1), (0.42, hot0)], inner, "hot", "Hot helium chamber", "Helium drops out of the pebbles into here, at its hottest.", seg=48)
    p.turned("vessel_nozzle_hot", [(duct / 2 + 0.05, 0), (duct / 2 + 0.05, 0.3)], (0.8, 0, z_d), "hot", "Way out for the hot helium", "Where the hot chamber opens into the duct.", axis=(1, 0, 0), seg=20)
    _many(p, "rod_drives", [on(18 + 36 * k, rod_at) for k in range(10)], [(0.05, top - 0.02), (0.05, 5.9), (0.1, 5.95), (0.1, 7.9)], 10, "cream", "Control rod drives", "Ten rods. They go down into the graphite beside the pebbles, never into the pebbles.")
    _many(p, "absorber_balls", [on(a, ball_at + 0.25) for a in (0, 36, 144, 180, 216, 252, 324)], [(0.06, top - 0.02), (0.06, top + 0.25), (0.15, top + 0.4), (0.15, top + 1.0), (0.05, top + 1.05)], 12, "cream", "Absorber balls", "The second way to shut down. Small balls that eat neutrons drop into holes in the graphite.")

    # --- the pebbles' own way round ----------------------------------------------------------------------------------
    m_top, m_bot = -3.95, -4.65
    out = p.port("reflector", "pebbles", (0, 0, bottom), (0, 0, -1), 2 * tube_r + 0.06)
    p.turned("pebble_machine", [(0.4, m_bot), (0.55, m_bot + 0.12), (0.55, m_top - 0.12), (0.4, m_top)], (0, 0, 0), "cream", "Pebble machine", "Lets out one pebble at a time. Each one is checked. A worn pebble leaves for good, and a good one is blown back to the top.", seg=24)
    p.pipe("pebble_out", out, p.port("pebble_machine", "in", (0, 0, m_top), (0, 0, 1), 2 * tube_r + 0.06), "steel", "Pebble outlet tube", "Pebbles sink slowly through the core and leave down here.", seg=20)
    z_low, z_high, side = v_bot - 0.55, 8.6, -3.1
    a = p.port("pebble_machine", "out", (0, 0, m_bot), (0, 0, -1), lift)
    crown = h_top + 0.35
    p.turned("vessel_head_nozzle_top", [(0.16, h_top - 0.12), (0.16, crown)], (0, 0, 0), "steel", "Pebble inlet", "Where pebbles come back into the vessel.", seg=16)
    b = p.port("vessel_head", "pebbles", (0, 0, crown), (0, 0, 1), lift)
    p.pipe("pebble_lift", a, b, "cream", "Pebble lift", "Helium blows the pebbles back up this pipe, one by one. A pebble goes round about five times before it is used up.", via=[(0, 0, z_low), (side, 0, z_low), (side, 0, z_high), (0, 0, z_high)], bend=0.5, seg=12)
    under = p.port("vessel_head", "charge", (0, 0, h_top - 0.12), (0, 0, -1), lift)
    p.pipe("pebble_in", under, p.port("reflector", "charge", (0, 0, top), (0, 0, 1), lift), "cream", "Pebble inlet tube", "Drops pebbles onto the top of the pile.", seg=12)

    # --- the steam generator -----------------------------------------------------------------------------------------
    s_top = s_bot + s_tall
    s_fl = s_top - s_out - 0.95
    p.turned("sg_vessel", dome(s_out, s_bot + s_out, up=False) + [(s_out, s_fl - 0.24), (s_out + 0.13, s_fl - 0.2), (s_out + 0.13, s_fl + 0.2), (s_out, s_fl + 0.24)] + dome(s_out, s_top - s_out), (x0, 0, 0), "steel", "Steam generator vessel", "The heat leaves the helium here. The helium stays in its own closed loop, and only heat crosses into the water.", wall=wall, door=W, seg=40)
    t0, t1 = -0.35, 3.75
    p.turned("sg", [(0.34, z_d - 0.4), (0.4, z_d - 0.3), (0.4, z_d + 0.3), (0.24, z_d + 0.55), (0.24, t1 + 0.35)], (x0, 0, 0), "hot", "Center tube", "Hot helium goes up the middle first, then down over the tubes.", seg=24)
    p.turned("sg_case", [(0.98, t0 - 0.1), (0.98, t1 + 0.55), *dome(0.98, t1 + 0.55, squash=0.3)[1:]], (x0, 0, 0), "steel", "Tube case", "Turns the hot helium round at the top, and keeps it against the tubes on the way down.", wall=0.03, door=W, seg=40)
    l_top = t1 + 1.05
    p.turned("sg_liner", [(0.3, t0 - 0.36), (1.1, t0 - 0.36), (1.1, l_top), (0.36, l_top + 0.42)], (x0, 0, 0), "cold", "Inner shell", "Cooled helium turns round at the bottom, and rises between this shell and the tube case.", wall=0.025, door=W, seg=40)
    z_n = l_top + 0.38
    p.turned("sg_nozzle_out", [(0.33, z_n), (0.33, z_n + 0.12)], (x0, 0, 0), "steel", "Way to the blower", "All the helium goes through here.", seg=24)
    # Thirty bundles in a ring, each a coil round its own pipe inside its own case. Four stand open. The three in front
    # come off with the opening, so that the center tube shows.
    turns = size("Turns in each steam generator tube", 92, T + "4.1.1.7")
    r_mod = size("Ring of tube bundles, radius", 0.80, "placed")
    r_case, coil, thin = size("Tube bundle case, radius", 0.077, "placed"), size("Tube coil, radius", 0.054, "placed"), 0.0125
    c0, c1, n = t0 + 0.14, t1 - 0.17, 10
    shut, front, tubes, cores = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()
    for k in range(n_mod):
        q = 6 + 12 * k
        m = sx(q, r_mod, 0)
        here = Matrix.Translation(m)
        stub = lambda bm: [_put(bm, _sweep([m + Vector((0, 0, a)), m + Vector((0, 0, b))], 0.03, 8)) for a, b in ((t0, c0 + 0.02), (c1 - 0.02, t1))]
        if q in (54, 66, 114, 126):
            _put(shut, _spin([(r_case - 0.006, c0), (r_case, c0), (r_case, c1), (r_case - 0.006, c1)], 180, 180, 12, here))
            _put(cores, _sweep([m + Vector((0, 0, t0)), m + Vector((0, 0, t1))], 0.028, 10))
            _put(tubes, _sweep([m + Vector((coil * math.cos(j * math.tau / n), coil * math.sin(j * math.tau / n), c0 + 0.03 + (c1 - c0 - 0.06) * j / (n * turns))) for j in range(n * turns + 1)], thin, 4))
        else:
            bm = front if q in (78, 90, 102) else shut
            _put(bm, _spin([(0, c0), (r_case - 0.02, c0), (r_case, c0 + 0.03), (r_case, c1 - 0.03), (r_case - 0.02, c1), (0, c1)], 0, 360, 14, here))
            stub(bm)
    say = "One of thirty. Each holds a coil of tube, and hot helium flows down through it. A few are open, and three are taken away, so that you can see in."
    p._add("sg_bundle_cases", shut, "steel", "Tube bundle", say)
    p._add("sg_bundle_cases_door", front, "steel", "Tube bundle", say, door=True)
    p._add("sg_bundle_pipes", cores, "dark", "Bundle's central pipe", "The tube is wound round this, and it holds the coil up.")
    p._add("sg_tubes", tubes, "tubes", "Steam generator tubes", "Each tube makes 92 turns. Coiling fits a long tube into a short vessel. Water goes in cool at the bottom, boils on the way, and leaves at the top as hot steam.")
    d_f, d_s = size("Feedwater pipe, outside", 0.12, "placed"), size("Steam pipe, outside", 0.18, "placed")
    for name, z, od, role, part, tell in (("sg_header_feed", t0, d_f, "feed", "Feedwater ring", "Shares the water between the thirty bundles."), ("sg_header_steam", t1, d_s, "steam", "Steam ring", "Gathers the steam from the thirty bundles.")):
        p._add(name, _sweep([sx(k * 9, r_mod, z) for k in range(41)], od / 2, 10), role, part, tell)
    far = x0 + 3.6
    p.pipe("steam_line_1", p.port("sg_header_steam", "out", (x0 + r_mod + d_s / 2 - 0.01, 0, t1), (1, 0, 0), d_s), p.leaves("steam", (far, 0, t1), (-1, 0, 0), d_s), "steam", "Steam line", "Steam to the turbine. No helium goes with it.")
    p.pipe("feed_line_1", p.leaves("feed", (far, 0, t0), (-1, 0, 0), d_f), p.port("sg_header_feed", "in", (x0 + r_mod + d_f / 2 - 0.01, 0, t0), (1, 0, 0), d_f), "feed", "Feedwater line", "Water coming back from the turbine to be boiled again.")

    # --- the blower --------------------------------------------------------------------------------------------------
    b0 = z_n + 0.32
    p.turned("blower", [(0.34, b0), (0.78, b0 + 0.1), (0.78, b0 + 0.42), (0.4, b0 + 0.55)], (x0, 0, 0), "cold", "Helium blower", "The only pump in the loop. Slow it down and the core gets hotter, so its power falls by itself.", seg=32)
    p.turned("blower_motor", [(0.42, b0 + 0.56), (0.42, b0 + 1.4), (0.2, b0 + 1.48)], (x0, 0, 0), "cream", "Blower motor", "Sits inside the vessel, in the helium, so no shaft has to pass through the wall.", seg=24)
    d_in = 0.62
    p.pipe("blower_inlet", p.port("sg", "out", (x0, 0, z_n + 0.12), (0, 0, 1), d_in), p.port("blower", "in", (x0, 0, b0), (0, 0, -1), d_in), "cold", "Blower inlet", "Cool helium going into the blower.", seg=20)
    r_gap, d_o = (1.1 + s_in) / 2, 0.13
    for k, q in enumerate((60, 120, 240, 300)):
        way = on(q, 1)
        o = p.port("blower", f"out{k + 1}", sx(q, 0.77, b0 + 0.26), way, d_o)
        i = p.port("sg_vessel", f"gap{k + 1}", sx(q, r_gap, l_top - 0.15), (0, 0, 1), d_o)
        p.pipe(f"blower_outlet_{k + 1}", o, i, "cold", "Blower outlet", "Helium goes back down the inside of the vessel wall and keeps the steel cool.", via=[sx(q, r_gap, b0 + 0.26)], bend=0.12, seg=10)

    # --- the pipe in a pipe ------------------------------------------------------------------------------------------
    d_x = hole + 2 * 0.04
    e0, e1 = v_out - 0.07, x0 - s_out + 0.09
    mid = (hole / 2 + duct / 2) / 2
    ring = lambda x: (x, mid, z_d)
    p.sleeve("cross_vessel", p.port("sg_vessel", "duct", (e1, 0, z_d), (-1, 0, 0), d_x), p.port("vessel", "duct", (e0, 0, z_d), (1, 0, 0), d_x), "cold", "Connecting vessel", "Cool helium goes back to the reactor in the gap between this pipe and the hot one inside it. If the hot one leaks, it leaks into cool helium.", wall=0.04, door=(90, 150), flow=[ring(e1), ring(e0)])
    p.pipe("hot_duct", p.port("vessel", "hot", (1.1, 0, z_d), (1, 0, 0), duct), p.port("sg", "in", (x0 - 0.39, 0, z_d), (-1, 0, 0), duct), "hot", "Hot gas duct", "Hot helium on its way to the steam generator, inside the cool helium coming back.", seg=24)

    # --- the ways through --------------------------------------------------------------------------------------------
    f = 81  # the channel that the drawn flow goes up: one that stands in the opening
    p.through(1, "vessel", [(2.02, mid, z_d), on(40, 2.02, z_d - 0.3), on(f, 2.02, bottom - 0.05), on(f, ch_at, bottom - 0.05), on(f, ch_at, plen1 - 0.05), on(f, 0.45, plen1 - 0.05), on(f, 0.45, cone), on(f, 0.65, z_d), on(45, 0.65, z_d), (0.8, 0, z_d)])
    p.through(1, "sg", [(x0, 0, z_d), (x0, 0, t1 + 0.6), sx(90, 0.5, t1 + 0.6), sx(90, 0.5, t0 - 0.2), sx(90, 1.04, t0 - 0.2), sx(90, 1.04, l_top), (x0, 0, z_n)])
    p.through(1, "blower", [(x0, 0, b0 + 0.26)])
    p.through(1, "sg_vessel", [sx(60, r_gap, l_top - 0.15), sx(60, r_gap, z_d + 0.2), sx(140, r_gap, z_d)])
    p.through(2, "reflector", [(0, 0, top), (0, 0, bottom)])
    p.through(2, "pebble_machine", [(0, 0, m_top), (0, 0, m_bot)])
    p.through(2, "vessel_head", [(0, 0, crown), (0, 0, h_top - 0.12)])
    p.pace = {"2": 0.2}
    loops = [["vessel", "hot_duct", "sg", "blower_inlet", "blower", "blower_outlet_1", "sg_vessel", "cross_vessel", "vessel"],
             ["reflector", "pebble_out", "pebble_machine", "pebble_lift", "vessel_head", "pebble_in", "reflector"]]

    p.box("floor", (5.2, 3.2, 0.12), (3.6, 1.6, ground - 0.06), "dark", "Floor", "Both vessels hang in concrete rooms, which are not drawn.")
    person(p, (4.0, 2.2, ground + 0.005))
    # Helium: the game's own live plant (src/game/plantModel/pebble.ts, htrPresetFull). Steam and feedwater are not in that
    # model, so they are the design's.
    p.temps({"hot": 693, "cold": 250, "steam": 440, "feed": 104, "tubes": [104, 440]}, "the game's live plant model at full power; steam and feedwater from IAEA-TECDOC-1382, table 4-1")
    return p, loops, ABOUT
