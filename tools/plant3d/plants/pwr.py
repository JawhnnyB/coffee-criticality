"""
The pressurized water reactor's primary side: vessel, four steam generators, four pumps, one pressurizer, and the pipes
that close the four loops. The example for the other three plants.

Sizes come from public documents:
  [WTSM 3.2]  NRC, Westinghouse Technology Systems Manual, section 3.2, tables 3.2-1, -2, -7 and -8 (ML11223A213)
  [W PWR]     Westinghouse, The Westinghouse Pressurized Water Reactor Nuclear Power Plant, tables 3.1-1, 3.3-1, 3.4-1, 3.5-1
  [game]      the core the game already draws (BEAVRS sizes, src/game/core3dData.json)
"placed" is where a thing stands or how a detail is shaped. Nobody published it, so the game must never print it as a number.
"""
import math

from kit import FT, IN, Plant, Vector, dome, on, person

ABOUT = "Teaching model. Main sizes from public documents, layout by eye. Not a real plant's drawing."
W, S = "WTSM 3.2 (ML11223A213)", "Westinghouse PWR Nuclear Power Plant"


def build():
    p = Plant("pwr")
    size = p.size

    # --- sizes -------------------------------------------------------------------------------------------------------
    hot = size("Hot leg, outside", (29.0 + 2 * 2.84) * IN, f"{W}, table 3.2-1")
    cross = size("Crossover leg, outside", (31.0 + 2 * 2.99) * IN, f"{W}, table 3.2-1")
    cold = size("Cold leg, outside", (27.5 + 2 * 2.69) * IN, f"{W}, table 3.2-1")
    surge = size("Surge line, outside", (14.0 + 2 * 1.40) * IN, f"{W}, table 3.2-2")
    v_in = size("Vessel shell, inside radius", 173 * IN / 2, f"{S}, table 3.1-1")
    v_len = size("Vessel, overall length", 44 * FT + 7 * IN, f"{S}, table 3.1-1")
    r_out = size("Vessel middle to outlet nozzle face", 10 * FT + 3 * IN, f"{S}, table 3.1-1")
    r_in = size("Vessel middle to inlet nozzle face", 10 * FT + 11 * IN, f"{S}, table 3.1-1")
    sg_h = size("Steam generator, overall height", 67 * FT + 8 * IN, f"{S}, table 3.4-1; {W} says 67.75 ft")
    sg_up = size("Steam generator, upper shell radius", (14 * FT + 7.75 * IN) / 2, f"{S}, table 3.4-1")
    sg_lo = size("Steam generator, lower shell radius", 11.25 * FT / 2, f"{S}, table 3.4-1")
    rcp_h = size("Reactor coolant pump, overall height", 28.5 * FT, f"{W}, table 3.2-8; {S} says 28 ft")
    pz_h = size("Pressurizer, overall height", 52 * FT + 9 * IN, f"{S}, table 3.5-1")
    pz_r = size("Pressurizer, radius", (7 * FT + 8 * IN) / 2, f"{S}, table 3.5-1")
    pz_water = size("Pressurizer water at full power, share of the volume", 1080 / 1800, f"{W}, table 3.2-2")
    core_h = size("Fuel height", 3.6576, "game: core3dData.json")

    wall = size("Vessel wall", 0.22, "placed")
    zn = size("Nozzle middle above the bottom of the fuel", 5.3, "placed")
    top = size("Top of the vessel head", zn + 4.7, "placed")
    a_hot, a_cold = 22.0, 67.0  # degrees round the vessel, mirrored for the other three loops
    d_sg = size("Vessel middle to steam generator", 10.6, "placed")
    d_rcp = size("Vessel middle to pump", 8.6, "placed")
    v_out = v_in + wall

    # --- the reactor vessel ------------------------------------------------------------------------------------------
    bottom = top - v_len
    flange = top - v_out - 0.25
    body = dome(v_out, bottom + v_out, up=False) + [(v_out, zn - 1.0), (v_out + 0.12, zn - 0.8), (v_out + 0.12, flange - 0.75), (v_out + 0.32, flange - 0.6), (v_out + 0.32, flange)]
    p.turned("vessel", body, (0, 0, 0), "steel", "Reactor vessel", "Holds the core. Water comes in at the cold nozzles, goes down the outside of the barrel, and up through the fuel.", wall=wall, door=(90, 100), seg=48)
    head = [(v_out + 0.32, flange + 0.02), (v_out + 0.32, flange + 0.55), (v_out + 0.02, flange + 0.65)] + dome(v_out, top - v_out)[1:]
    p.turned("vessel_head", head, (0, 0, 0), "steel", "Vessel head", "Bolted on. It comes off at every refueling.", wall=wall, door=(90, 100), seg=48)
    barrel = v_in - 0.32
    p.turned("core_barrel", [(barrel, -0.45), (barrel, flange - 0.35)], (0, 0, 0), "dark", "Core barrel", "Keeps the water going down apart from the water going up.", wall=0.06, door=(90, 100), seg=48)
    p.turned("core_plate", [(barrel - 0.08, -0.32), (barrel - 0.08, -0.12)], (0, 0, 0), "dark", "Lower core plate", "The fuel stands on it.", seg=48)
    # Control rod drives: the pattern is placed, not a real rod map.
    n = 0
    for i in range(-3, 4):
        for j in range(-3, 4):
            r = math.hypot(i, j) * 0.6
            if (i + j) % 2 == 0 and r < v_in - 0.45:
                n += 1
                z = top - v_out + math.sqrt(v_out**2 - r**2)
                p.turned(f"rod_drive_{n}", [(0.10, -0.15), (0.10, 0.5), (0.14, 0.55), (0.14, 1.6), (0.07, 1.65), (0.07, 2.5)], (i * 0.6, j * 0.6, z), "cream", "Control rod drive", "Lifts one cluster of control rods. Cut its power and the rods fall in.", seg=10)
    size("Control rod drives, how many are drawn and where", n, "placed")

    # --- the four loops ----------------------------------------------------------------------------------------------
    loops = []
    quads = {1: (1, 1), 2: (-1, 1), 3: (-1, -1), 4: (1, -1)}
    for k, (sx, sy) in quads.items():
        flip = lambda v, sx=sx, sy=sy: Vector((v.x * sx, v.y * sy, v.z))
        way_hot, way_cold = flip(on(a_hot, 1)), flip(on(a_cold, 1))
        for tag, way, reach, od in (("hot", way_hot, r_out, hot), ("cold", way_cold, r_in, cold)):
            # A forged nozzle from the shell to its published face
            p.turned(f"nozzle_{tag}_{k}", [(od / 2 + 0.22, 0), (od / 2 + 0.16, 0.3), (od / 2 + 0.03, reach - v_out + 0.1)], way * (v_out - 0.1) + Vector((0, 0, zn)), "steel", "Vessel nozzle", "Where a pipe joins the vessel.", axis=way, seg=20)
        out_port = p.port("vessel", f"hot{k}", way_hot * r_out + Vector((0, 0, zn)), way_hot, hot)
        in_port = p.port("vessel", f"cold{k}", way_cold * r_in + Vector((0, 0, zn)), way_cold, cold)

        # Steam generator
        c = way_hot * d_sg
        z0 = zn + 1.55
        rcp = way_cold * d_rcp
        side = (rcp - c).normalized()
        ball = Vector((c.x, c.y, z0 + sg_lo))
        body = dome(sg_lo, sg_lo, up=False) + [(sg_lo, 11.2), (sg_up, 13.4), (sg_up, sg_h - 2.5)] + [(r, z) for r, z in dome(sg_up, sg_h - 2.5, squash=(2.5 - 0.55) / sg_up)[1:-1]] + [(0.42, sg_h - 0.55), (0.42, sg_h)]
        face = math.degrees(math.atan2(sy, sx))  # the wedge that opens faces out, away from the vessel
        name = f"sg_{k}"
        p.turned(name, body, (c.x, c.y, z0), "steel", "Steam generator", "Hot water from the core runs through thousands of thin tubes. The water outside them boils. The two never mix.", wall=0.09, door=(face, 120), seg=36)
        p.turned(f"sg_{k}_tubesheet", [(sg_lo - 0.1, 0), (sg_lo - 0.1, 0.53)], (c.x, c.y, z0 + sg_lo + 0.02), "dark", "Tubesheet", "Every tube ends here. Below it is the core's water, above it is the water that boils.", seg=36)
        # The plate that parts the bowl under it: hot on one side, cooled on the other
        across = (side + way_hot).normalized()
        p.half_disc(f"sg_{k}_divider", sg_lo - 0.12, 0.05, ball, across, "dark", "Divider plate", "Hot water comes in on one side and leaves on the other. The only way across is through the tubes.")
        _tubes(p, k, c, z0 + sg_lo + 0.5, sg_lo, (side + way_hot).normalized())
        d_in = (-way_hot * math.sin(math.radians(50)) + Vector((0, 0, -math.cos(math.radians(50))))).normalized()
        d_out = (side * math.sin(math.radians(50)) + Vector((0, 0, -math.cos(math.radians(50))))).normalized()
        for tag, d, od in (("in", d_in, hot), ("out", d_out, cross)):
            p.turned(f"sg_{k}_nozzle_{tag}", [(od / 2 + 0.16, 0), (od / 2 + 0.03, 0.42)], ball + d * (sg_lo - 0.08), "steel", "Steam generator nozzle", "Where a pipe joins the bowl at the bottom.", axis=d, seg=20)
        sg_in = p.port(name, "in", ball + d_in * (sg_lo + 0.34), d_in, hot)
        sg_out = p.port(name, "out", ball + d_out * (sg_lo + 0.34), d_out, cross)

        # Pump: water comes in from underneath and leaves at the side
        zc = zn
        p.turned(f"rcp_{k}", [(cross / 2 + 0.05, -1.25), (cross / 2 + 0.1, -0.85), (0.95, -0.6), (1.12, 0.0), (0.95, 0.6), (0.62, 0.85), (0.62, 1.3)], (rcp.x, rcp.y, zc), "steel", "Reactor coolant pump", "Pushes the water round the loop.", door=None, seg=28)
        h0 = -1.25
        p.turned(f"rcp_{k}_stand", [(0.72, 1.3), (0.72, 1.42), (0.55, 1.5), (0.55, 3.1), (0.85, 3.2), (0.85, 3.35)], (rcp.x, rcp.y, zc), "dark", "Pump seals and coupling", "The shaft runs up through here. Its seals are cooled all the time.", seg=24)
        p.turned(f"rcp_{k}_motor", [(0.98, 3.35), (0.98, rcp_h + h0 - 0.7), (0.7, rcp_h + h0 - 0.55), (0.7, rcp_h + h0)], (rcp.x, rcp.y, zc), "cream", "Pump motor", "A heavy flywheel on top keeps the water moving for a while if the power is lost.", seg=28)
        suck = p.port(f"rcp_{k}", "in", (rcp.x, rcp.y, zc - 1.25), (0, 0, -1), cross)
        push = p.port(f"rcp_{k}", "out", rcp - way_cold * 1.12 + Vector((0, 0, zc)), -way_cold, cold)

        # Pipes
        reach = (ball.z + d_in.z * (sg_lo + 0.34) - zn) / -d_in.z
        p.pipe(f"hot_leg_{k}", out_port, sg_in, "hot", "Hot leg", "Water straight from the core, on its way to the steam generator.", via=[sg_in.at + d_in * reach], bend=1.4)
        z_low = zc - 3.0
        knee = sg_out.at + d_out * 1.15
        p.pipe(f"crossover_{k}", sg_out, suck, "cross", "Crossover leg", "Cooled water, dipping down on its way to the pump.", via=[knee, (knee.x, knee.y, z_low), (rcp.x, rcp.y, z_low)], bend=1.3)
        p.pipe(f"cold_leg_{k}", push, in_port, "cold", "Cold leg", "Back to the vessel.")
        # The way through the parts themselves, for drawing the flow
        low = Vector((0, 0, -1.35))
        gap = way_cold * (v_in - 0.17)
        p.through(k, "vessel", [in_port.at, gap + Vector((0, 0, zn)), gap + Vector((0, 0, -0.8)), way_cold * 0.9 + low, way_hot * 0.7 + Vector((0, 0, -0.5)), way_hot * 0.7 + Vector((0, 0, zn - 0.6)), way_hot * v_in + Vector((0, 0, zn)), out_port.at])
        ax, zt = (side + way_hot).normalized() * 0.95, z0 + sg_lo + 0.5
        p.through(k, name, [sg_in.at, ball - ax - Vector((0, 0, 0.6)), Vector((c.x, c.y, zt)) - ax, Vector((c.x, c.y, zt + 8.6)) - ax, Vector((c.x, c.y, zt + 9.5)), Vector((c.x, c.y, zt + 8.6)) + ax, Vector((c.x, c.y, zt)) + ax, ball + ax - Vector((0, 0, 0.6)), sg_out.at])
        p.through(k, f"rcp_{k}", [suck.at, rcp + Vector((0, 0, zc)), push.at])
        steam = p.port(name, "steam", (c.x, c.y, z0 + sg_h), (0, 0, 1), 0.82)
        away = p.leaves(f"steam{k}", (sx * 17.5, c.y, z0 + sg_h + 1.7), (-sx, 0, 0), 0.82)
        p.pipe(f"steam_line_{k}", steam, away, "steam", "Main steam line", "Steam to the turbine.", via=[(c.x, c.y, z0 + sg_h + 1.7)], bend=1.2)
        size(f"Steam line {k}, outside", 0.82, "placed")
        feed_at = c + way_hot * sg_up + Vector((0, 0, z0 + 14.6))
        feed = p.port(name, "feed", feed_at, way_hot, 0.42)
        come = p.leaves(f"feed{k}", (sx * 17.5, feed_at.y + sy * 1.0, feed_at.z), (-sx, 0, 0), 0.42)
        p.pipe(f"feed_line_{k}", come, feed, "feed", "Feedwater line", "The turbine's steam, turned back into water, coming home to boil again.", via=_feed(feed_at, way_hot, sx, come.at), bend=0.7)
        loops.append(["vessel", f"hot_leg_{k}", name, f"crossover_{k}", f"rcp_{k}", f"cold_leg_{k}", "vessel"])

    # --- the pressurizer, on loop 2's hot leg --------------------------------------------------------------------------
    way = Vector((-on(a_hot, 1).x, on(a_hot, 1).y, 0))
    spot = Vector((-8.4, 9.6, 0))
    zb = zn + 2.2
    r = pz_r
    body = dome(r, r, up=False) + [(r, pz_h - r)] + dome(r, pz_h - r)[1:]
    p.turned("pressurizer", body, (spot.x, spot.y, zb), "steel", "Pressurizer", "The one place in the loops where water is let boil. The steam at the top is a spring that holds the pressure.", wall=0.1, door=(80, 130), seg=32)
    # Water to the published share of the volume. The heads are left out of the sum, which shifts the level by a few centimetres.
    vol = math.pi * r * r * (pz_h - 2 * r) + 4 / 3 * math.pi * r**3
    level = r + (pz_water * vol - 2 / 3 * math.pi * r**3) / (math.pi * r * r)
    ri = r - 0.13
    p.turned("pressurizer_water", dome(ri, r, up=False) + [(ri, level)], (spot.x, spot.y, zb), "pzr", "Water in the pressurizer", "Kept just at boiling by heaters at the bottom.", seg=32)
    for i in range(10):
        q = spot + on(36 * i, 0.62)
        p.turned(f"heater_{i + 1}", [(0.045, 0.2), (0.045, 2.6)], (q.x, q.y, zb), "dark", "Pressurizer heater", "On when the pressure is low.", seg=8)
    base = p.port("pressurizer", "surge", (spot.x, spot.y, zb), (0, 0, -1), surge)
    # The surge line joins the top of the hot leg part way along
    tee = way * 6.3 + Vector((0, 0, zn + hot / 2 - 0.03))
    tap = p.port("hot_leg_2", "surge", tee, (0, 0, 1), surge)
    p.pipe("surge_line", base, tap, "pzr", "Surge line", "When the water in the loops swells, it goes up this pipe.", via=[(spot.x, spot.y, zn + 1.25), (tee.x, tee.y, zn + 1.25)], bend=0.6)
    spray_top = p.port("pressurizer", "spray", (spot.x, spot.y, zb + pz_h), (0, 0, 1), 0.17)
    way_c = Vector((-on(a_cold, 1).x, on(a_cold, 1).y, 0))
    s_at = way_c * 5.6 + Vector((0, 0, zn + cold / 2 - 0.02))
    s_tap = p.port("cold_leg_2", "spray", s_at, (0, 0, 1), 0.17)
    size("Spray line, outside", 0.17, "placed")
    side = Vector((spot.x + 1.9, spot.y, 0))
    p.pipe("spray_line", s_tap, spray_top, "cold", "Spray line", "Cold water sprayed into the steam, to bring the pressure down.", via=[(s_at.x, s_at.y, zn + 1.5), (side.x, side.y, zn + 1.5), (side.x, side.y, zb + pz_h + 0.8), (spot.x, spot.y, zb + pz_h + 0.8)], bend=0.4, seg=10)

    p.turned("floor", [(0.9, -0.12), (0.9, 0)], (5.6, 10.4, zn - 3.4), "dark", "Floor", "A piece of it, to stand on.", seg=24)
    person(p, (5.6, 10.4, zn - 3.395))
    # Full power in the game's own live plant (src/game/plantModel/model.ts, presetHfp). The pressurizer is water boiling
    # at 2235 psig. That model has no feedwater temperature, so the feed line shows none.
    p.temps({"hot": 325, "cross": 292, "cold": 292, "steam": 285, "pzr": 345, "tubes": [325, 292]}, "the game's live plant model at full power")
    return p, loops, ABOUT


def _feed(at, way, sx, end):
    """Straight out of the shell, then along to the edge of the scene."""
    knee = at + way * ((end.y - at.y) / way.y if abs(way.y) > 1e-6 else 1.0)
    return [Vector((knee.x, end.y, end.z))]


def _tubes(p, k, c, z, r, across):
    """A few of the thousands of U-tubes, as nested hoops. `across` points from the hot side of the bowl to the cool side."""
    from kit import _rounded, _sweep

    along = Vector((-across.y, across.x, 0))
    n = 0
    for row in (-0.75, -0.25, 0.25, 0.75):
        for hoop in (0.35, 0.65, 0.95, 1.25):
            if math.hypot(row, hoop) > r - 0.28:
                continue
            n += 1
            a = Vector((c.x, c.y, z)) + along * row - across * hoop
            b = Vector((c.x, c.y, z)) + along * row + across * hoop
            up = Vector((0, 0, 8.6))
            line = _rounded([a, a + up + Vector((0, 0, hoop)), b + up + Vector((0, 0, hoop)), b], hoop * 0.98, n=5)
            p._add(f"sg_{k}_tube_{n}", _sweep(line, 0.055, 8), "tubes", "Steam generator tubes", "A few of the 3,388 in each one. All the heat goes through their walls.")
