"""The crew's places, painted with scenekit.py (built out of Mabel's cafe painter).

Three sets, in the order the owner asked for them (28 Nov 2026):
    flash-<npc>   a memory a gift brings back (sepia, dithered, darker at the edges)
    place-<npc>   where each person's close (tier 3) scene happens
    home-<npc>    the evening you're invited round
    crew-together the scrapbook's last page: everyone at the cafe
    locked/<id>   each one as a dark 32x18 mosaic, for the scrapbook before it's earned

    python3 tools/roomkit/social_scenes.py                 # all of them, into public/art/scenes
    python3 tools/roomkit/social_scenes.py flash-mabel     # just one
    python3 tools/roomkit/social_scenes.py --check         # repaint into a temp dir and fail if a pixel differs
                                                           # (painted scenes: palette, size and locked mosaic instead)
    python3 tools/roomkit/social_scenes.py --from PAINTING.png place-mabel   # snap a painting in (see PAINTED below)
    SCENES_OUT=dir SCENES_PREVIEW=4                        # write elsewhere, and/or 4x previews beside them
"""
import os, sys, math, random, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenekit import *

OUT = os.environ.get('SCENES_OUT', f'{REPO}/public/art/scenes')
PREVIEW = int(os.environ.get('SCENES_PREVIEW', '0')) or None

def stack(*parts, w=None):
    """A stamp made of stamps: [(stamp, x, y)], so a kettle can stand on a cabinet and sort as one thing."""
    ww = w or max(st.w + x for st, x, y in parts); hh = max(st.h + y for st, x, y in parts)
    c = C(ww, hh)
    for st, x, y in parts: c.paste(st, x, y)
    return c

def drawn(w, h, fn):
    c = C(w, h); fn(c); c.outline(); return c

# =====================================================================================================================
# 1. Gift flashbacks
# =====================================================================================================================
def flash_mabel():
    """Her first winter on the floor: the old control room at three in the morning, the boards quiet, the kettle on."""
    R = Room(wall=70, seed=1)
    c = R.c
    wall_paint(c, 70, '#a4b4a8', texture=60)
    panel_board(R, 8, 10, 240, 50, seed=3, lit_tiles=2)
    clock(R, 282, 22, 8, 3, 0)
    c.r(266, 38, 34, 22, '#3b2318'); c.r(267, 39, 32, 20, '#d8c8a0')                  # shift roster on a board
    for k in range(5): c.r(269, 41 + k * 3, 14 + (k * 5) % 12, 1, '#7a6a5a')
    c.r(292, 40, 4, 4, '#c84040')
    floor_check(c, 70, '#ddd6c0', '#b4b8a8', 10)
    con = console_old(224, '#94aa9c')
    logbook(con, 40, 13); phone_old(con, 150, 10)
    for x in (92, 190): mug(con, x, 13)
    R.add(con, 16, 70, 108)
    plate = cabinet(26, 22, '#6a5a4a', drawers=2, top='#5a5a5a')
    kt = C(26, 18); kettle_dented(kt, 4, 4)
    R.add(stack((kt, 0, 0), (plate, 0, 16)), 262, 70, 108)
    R.add(coat_rack('#5a4a6a'), 300, 66, 120)
    R.add(binders(36, 42), 6, 112, 154)
    sd = desk(62, '#8a7a68', drawers=True); logbook(sd, 6, 3); mug(sd, 30, 4)
    R.add(sd, 232, 124, 154)
    R.add(office_chair('#4a5a6a'), 248, 108, 128)
    R.person('mabel', 'up', 132, 124, recolor=YOUNG_MABEL)
    R.ambient('#7a8494', .9)
    R.light(150, 40, 130, '#c8d0d8', .38, 1.3)                                        # the board lights
    R.light(276, 84, 46, '#ffc070', .75)                                               # the hot plate and the kettle
    R.light(132, 112, 40, '#fff0d0', .2)
    return grade_memory(R.render())

def flash_jordan():
    """His last night at the old plant: the locker room at two in the morning, one locker open and empty, four years
    of stuff in one grocery bag."""
    R = Room(wall=74, seed=2)
    c = R.c
    wall_block(c, 74, '#aab8bc')
    fluoro(R, 110, 7, 70)
    clock(R, 196, 22, 7, 2, 5)
    c.r(222, 12, 44, 30, '#3b2318'); c.r(223, 13, 42, 28, '#c8b890')                   # a cork board, one notice
    c.r(228, 16, 16, 20, '#f6f2e4'); txt(c, 229, 18, 'LOG', '#c04a38')
    for k in range(4): c.r(230, 25 + k * 3, 12, 1, '#8a8478')
    c.r(248, 18, 12, 10, '#f4ecd8'); c.r(250, 21, 8, 1, '#8a8478'); c.px(253, 17, '#3e6a9a')
    c.r(276, 10, 30, 62, '#3b2318'); c.r(277, 11, 28, 61, '#7a8a94'); c.r(279, 13, 24, 26, '#6a7a84'); c.r(279, 42, 24, 26, '#6a7a84')
    c.r(299, 42, 3, 2, '#c8ccd0')                                                        # the door out
    R.glow(282, 3, 18, 5, '#2a1a1a'); txt(R.e, 283, 3, 'EXIT', '#f05040'); txt(c, 283, 3, 'EXIT', '#f05040')
    floor_vinyl(c, 74, '#bcbcb4', 18)
    lk = lockers(9, open_i=6, col='#6a8aa0')
    R.add(lk, 16, 18, 76)
    R.add(locker_door('#6a8aa0'), 16 + 6 * 13 - 6, 20, 78)
    R.add(lockers(3, col='#6a8aa0', seed=7), 140, 18, 76)
    b = bench(120, '#c89a60')
    R.add(b, 40, 104, 118)
    R.add(paper_bag(('#e0b030', '#f4ecd8', '#3e6a9a')), 140, 92, 119)
    hat = drawn(12, 7, lambda h: (h.ellipse(6, 4, 6, 3, '#f4ecd8'), h.r(1, 4, 11, 2, '#f4ecd8'), h.r(2, 2, 4, 1, '#ffffff')))
    R.add(hat, 70, 98, 119)
    can = drawn(14, 16, lambda h: (h.r(0, 0, 14, 3, '#5a6068'), h.r(1, 3, 12, 13, '#7a8288'), h.r(1, 3, 1, 13, '#9aa2a8'), h.r(2, 1, 4, 2, '#f4ecd8')))
    R.add(can, 186, 82, 98)
    R.person('jordan', 'leftstill', 108, 100)
    R.ambient('#7a8494', .8)
    R.light(145, 30, 150, '#e8f0f4', .42, 1.2)
    R.light(102, 60, 34, '#c8d0e0', .15)
    return grade_memory(R.render())

def flash_elena():
    """Five-twenty in the morning: her daughter left asleep at her sister's, the van in the plant lot, the night log
    under a flashlight, the child seat empty behind her."""
    R = Room(wall=58, seed=3)
    c = R.c
    sk = SKIES['predawn']
    for y in range(0, 46):
        for x in range(W):
            t = y / 45 * 5 + (BAYER[y % 4, x % 4] - .5) * .9
            R.glowpx(x, y, sk[max(0, min(5, round(t)))])
    rnd = random.Random(4)
    for _ in range(60): R.glowpx(rnd.randrange(W), rnd.randrange(26), '#e8e8f8' if rnd.random() < .6 else '#a8b0d8')
    dome(R, 230, 46, 18, 'predawn')
    c.r(20, 30, 96, 16, '#1e2238')                                                      # the admin building, lit
    for wy in range(33, 44, 4):
        for wx in range(24, 112, 7):
            if rnd.random() < .45: R.glow(wx, wy, 3, 2, '#f4d080')
    for x in range(0, W):                                                               # the fence
        for y in range(46, 58):
            if (x + y) % 4 == 0 or (x - y) % 4 == 0: c.px(x, y, '#5a6070')
            else: c.px(x, y, '#2a3040')
    for x in range(4, W, 40): c.r(x, 42, 2, 16, '#4a5060'); c.px(x, 42, '#7a8090')
    c.r(0, 44, W, 1, '#6a7080'); c.r(0, 57, W, 1, '#3b2318')
    floor_concrete(c, 58, '#4e5258', stains=14, seed=7)
    for x in (62, 212, 312):
        c.r(x, 62, 2, 80, '#c8c8b8')
    ln = lamp_post(96)
    R.add(ln, 26, 34, 130)
    R.glow(29, 36, 12, 3, '#ffe0a0', top=True)
    v = van()
    vw = v.w
    # Through the windows: the empty child seat in the back, Elena in the driver's seat with the log and a torch.
    v.r(10, 15, 16, 10, '#3a3448'); v.r(13, 16, 8, 9, '#d86a7a'); v.r(14, 17, 6, 3, '#f09aa8'); v.r(15, 20, 1, 5, '#3b2318'); v.r(18, 20, 1, 5, '#3b2318')
    v.r(56, 15, 14, 10, '#2a2838'); v.line([(56, 24), (70, 16)], '#8a6a4a')
    v.r(vw - 23, 13, 16, 12, '#2a2838')
    v.r(vw - 21, 15, 7, 8, '#6a4030'); v.r(vw - 20, 18, 5, 5, '#e0a878'); v.px(vw - 17, 19, '#2a1810')
    v.r(vw - 13, 20, 5, 4, '#f6f2e4')
    R.add(v, 104, 64, 118)
    R.glow(vw - 13 + 104, 20 + 64, 5, 4, '#fff8e0', top=True); R.glow(vw - 20 + 104, 18 + 64, 5, 3, '#f0c090', top=True)
    R.light(18 + 104, 84, 18, '#fff0d0', .3)
    R.ambient('#5a6488', .9)
    R.light(36, 120, 64, '#ffb060', .8)
    R.light(vw - 12 + 104, 84, 30, '#fff4d0', .55)
    R.shaft([(0, 46), (W, 46), (W, 58), (0, 58)], '#b07a80', .1)
    return grade_memory(R.render(), vig=.6)

def flash_tommy():
    """The kitchen, his birthday, years back: a present wrapped in the Sunday comics, and a little plastic wrench."""
    R = Room(wall=66, seed=4)
    c = R.c
    wall_paint(c, 66, '#e8d6a8', rail=44, lower='#c8a878')
    tiles(c, 14, 20, 80, 24, '#f4ecd8', '#e4d8bc', 6)                                    # backsplash over the counter
    window(R, 32, 6, 40, 16, 'evening', frame='#f4ecd8', panes=2, sill=False, curtains='#c84040')
    clock(R, 150, 14, 6, 6, 40)
    c.r(178, 8, 22, 28, '#3b2318'); c.r(179, 9, 20, 26, '#f6f2e4'); c.r(179, 9, 20, 6, '#c84040')   # a calendar
    for k in range(12): c.px(181 + (k % 4) * 5, 18 + (k // 4) * 5, '#8a8478')
    c.r(196, 23, 3, 3, '#c84040')
    floor_check(c, 66, '#e4d8c0', '#c8b898', 8)
    R.add(kcounter(84, '#e0d0b0', '#c8a070', sink=True), 12, 34, 68)
    R.add(fridge('#ece8dc', drawings=True), 224, 18, 72)
    R.add(cabinet(34, 30, '#a86a3a', 3), 256, 42, 72)
    back, seat = dchair('#a86a3a')
    R.add(back, 142, 70, 90)
    R.person('tommy', 'sit', 150, 104)
    tb = table(90, 18, '#a86a3a', 10, cloth='#f0e8d8')
    # On the table: a little cake, the comics paper torn open, the keychain with its plastic wrench.
    tb.r(14, 3, 12, 7, '#3b2318'); tb.r(15, 4, 10, 5, '#f4ecd8'); tb.r(15, 4, 10, 2, '#e8a0a8')
    for k in range(3): tb.r(17 + k * 3, 1, 1, 3, '#e0b030')
    for (x, y, col) in ((48, 3, '#e8d088'), (56, 6, '#a8c8e8'), (50, 9, '#e8a0a8'), (60, 2, '#f4ecd8'), (44, 7, '#a8e0c0')):
        tb.r(x, y, 7, 4, col); tb.px(x + 1, y + 1, '#3b2318'); tb.px(x + 4, y + 2, '#c84040')
    tb.r(70, 5, 4, 1, '#9aa4ac'); tb.r(73, 4, 1, 3, '#9aa4ac'); tb.r(74, 6, 5, 2, '#c84040'); tb.px(78, 5, '#c84040')
    R.add(tb, 104, 92, 120)
    for k in range(3): R.glowpx(104 + 17 + k * 3, 92, '#fff0a0', top=True)
    R.child(206, 116, '#3e8ac8')
    R.add(pendant(), 142, -56, 30); R.glow(147, 19, 6, 2, '#fff2c0')
    R.ambient('#8a7a88', .85)
    R.light(150, 40, 90, '#ffd890', .55, 1.3)
    R.light(124, 94, 22, '#ffe0a0', .4)
    return grade_memory(R.render())

def flash_marcus():
    """His first year as senior: eleven slides, ten of them good news, and the bad number on slide nine. Holt read
    ahead."""
    R = Room(wall=70, seed=5)
    c = R.c
    wall_paint(c, 70, '#c8ccc4', rail=46, lower='#a8aca4')
    def slide(room, x, y, w, h):
        e = room.e
        for cv in (room.c, e):
            cv.r(x, y, w, 7, '#2e4a7a'); txt(cv, x + 3, y + 1, 'Q3 REVIEW', '#f4ecd8')
            for k, bh in enumerate((10, 14, 17, 21, 24)):
                cv.r(x + 8 + k * 12, y + h - 8 - bh, 8, bh, '#5a9a5a'); cv.r(x + 8 + k * 12, y + h - 8 - bh, 8, 1, '#8ac88a')
            cv.r(x + 6, y + h - 8, 62, 1, '#3b2318')
            for k in range(3): cv.r(x + 74, y + 12 + k * 5, 20, 1, '#8a8478')
            cv.r(x + 74, y + h - 9, 9, 1, '#c84040')                                     # the number, in small type
            txt(cv, x + w - 6, y + h - 7, '9', '#3b2318')
    projector_screen(R, 40, 10, 104, 46, slide)
    window(R, 196, 8, 72, 30, 'day', frame='#e8ece8', panes=3)
    for y in range(8, 38, 3): c.r(196, y, 72, 1, '#d8dcd4')                             # blinds, half down
    floor_carpet(c, 70, '#4a5a72', '#5a6a82')
    tbl = long_table(196, 24, '#7a5a3a')
    for x, col in ((24, '#f4ecd8'), (70, '#f4ecd8'), (150, '#f4ecd8')): tbl.r(x, 8, 12, 8, '#3b2318'); tbl.r(x + 1, 9, 10, 6, col)
    for x in (44, 116, 170): mug(tbl, x, 6)
    carafe(tbl, 96, 4)
    tbl.r(124, 10, 10, 7, '#3b2318'); tbl.r(125, 11, 8, 5, '#5a6068')                   # the projector
    R.add(tbl, 62, 86, 126)
    R.glow(62 + 125, 86 + 12, 2, 2, '#ffffff', top=True)
    for cx_, who in ((96, None), (150, 'holt'), (200, None)):
        back, seat = dchair('#3a4a5a', '#5a6a7a')
        R.add(back, cx_ - 8, 66, 84)
        if who: R.person(who, 'sit', cx_, 102)
    for cx_ in (100, 160, 220):
        R.add(chair_back('#3a4a5a'), cx_ - 8, 112, 140)
    R.person('marcus', 'rightstill', 36, 104)
    R.shaft([(187, 98), (190, 98), (140, 56), (40, 56)], '#f8f8f0', .12)
    R.shaft([(196, 38), (268, 38), (300, 120), (220, 120)], '#fff4d8', .18)
    R.ambient('#8a8c98', .85)
    R.light(92, 40, 90, '#e8f0ff', .3)
    return grade_memory(R.render())

def flash_priya():
    """Her first walkdown, boots so new they squeaked: the drawing said left. The valve was on the right, behind a
    pipe, painted over."""
    R = Room(wall=84, seed=6)
    c = R.c
    wall_block(c, 84, '#8e9898', courses=7)
    pipe_h(c, 0, 12, W, '#6a8a72', 6, 52)
    pipe_h(c, 0, 26, 190, '#a8a49c', 4, 44)
    pipe_h(c, 226, 30, 94, '#a8a49c', 4, 44)
    pipe_v(c, 196, 4, 80, '#a8a49c', 9)
    c.r(208, 46, 6, 10, '#3b2318'); c.r(209, 47, 4, 8, '#8a9494')                         # valve body, behind
    handwheel(c, 222, 50, 7, '#8a9494', painted=True)
    pipe_v(c, 214, 36, 48, '#a8a49c', 5)                                                  # ...and the pipe in front of it
    c.r(206, 76, 22, 8, '#3b2318'); c.r(207, 77, 20, 6, '#c8c0a0'); txt(c, 208, 78, '2-107', '#3b2318')   # its tag, on the floor plate
    pipe_v(c, 60, 32, 52, '#6a8a72', 6)
    handwheel(c, 52, 58, 6, '#c84040')
    fluoro(R, 108, 40, 30)
    floor_concrete(c, 84, '#8a8a84', stains=6, seed=9)
    for y in range(86, H, 1):
        if 98 <= y < 101 or 146 <= y < 149: c.r(0, y, W, 1, '#c8a030')                   # the walkway lines
    sheet = drawn(12, 14, lambda h: (h.r(0, 0, 12, 14, '#f6f2e4'), h.r(1, 2, 8, 1, '#3e6a9a'), h.r(1, 5, 10, 1, '#3e6a9a'),
                                     h.ellipse(3, 9, 2, 2, '#c84040'), h.r(5, 9, 6, 1, '#3e6a9a')))
    R.person('priya', 'rightstill', 150, 124)
    R.add(sheet, 138, 98, 125)
    R.glow(160, 102, 2, 2, '#fffbe8', top=True)
    R.shaft([(161, 101), (162, 104), (232, 64), (214, 40)], '#fff8e0', .7)
    R.ambient('#5a6070', .8)
    R.light(123, 46, 60, '#e8f0f4', .35)
    R.light(222, 52, 22, '#fff8e0', .6)
    return grade_memory(R.render())

# =====================================================================================================================
# 2. The close scenes (tier 3), each somewhere that means something
# =====================================================================================================================
def string_lights(R, y0=4, x0=0, x1=W, cols=('#ffd890', '#f4a0b0', '#a8e0c8', '#f8e08a')):
    c = R.c
    for x in range(x0, x1):
        sag = round(y0 + 2.5 * math.sin(math.pi * ((x - x0) % 48) / 48))
        c.px(x, sag, '#2a1c14')
        if (x - x0) % 12 == 6:
            col = cols[((x - x0) // 12) % len(cols)]
            R.glow(x, sag + 1, 2, 2, col); R.light(x + 1, sag + 2, 16, col, .18, 1)

def jar_shelves(c, x, y, w, rows=2, seed=3):
    rnd = random.Random(seed)
    for k in range(rows):
        sy = y + k * 13
        c.r(x, sy, w, 2, '#8a5030'); c.r(x, sy, w, 1, '#c88a50'); c.r(x + 2, sy + 2, 2, 3, '#6a3c24'); c.r(x + w - 4, sy + 2, 2, 3, '#6a3c24')
        xx = x + 2
        while xx < x + w - 6:
            col = rnd.choice(['#e8c060', '#c8645a', '#f4ecd8', '#7ab88a', '#e8a060', '#a8c8e8', '#f0b0b8'])
            jw, jh = rnd.randrange(4, 6), rnd.randrange(5, 9)
            c.r(xx, sy - jh, jw, jh, '#3b2318'); c.r(xx + 1, sy - jh + 1, jw - 2, jh - 1, col); c.r(xx + 1, sy - jh + 1, 1, jh - 2, lit(col, .4))
            c.r(xx, sy - jh - 1, jw, 1, '#8a6242'); xx += jw + 1

def step_stool():
    def f(h):
        h.r(1, 0, 14, 3, '#c88a50'); h.r(1, 0, 14, 1, '#e8b078'); h.r(1, 9, 14, 3, '#b07a44'); h.r(1, 9, 14, 1, '#d8a068')
        h.r(1, 3, 2, 15, '#8a5030'); h.r(13, 3, 2, 15, '#8a5030'); h.r(3, 13, 10, 1, '#8a5030')
    return drawn(16, 18, f)

def place_mabel():
    """Closing time at the cafe, the north wall: a mark for every catch said out loud. She holds out the chalk."""
    R = Room(wall=66, seed=11)
    c = R.c
    wall_paper(c, 66)
    window(R, 14, 8, 60, 36, 'night', panes=2, curtains='#c8645a', horizon='hills')
    cat = drawn(14, 7, lambda h: (h.ellipse(7, 4, 6, 3, '#e8a060'), h.ellipse(3, 2, 2, 2, '#e8a060'), h.px(2, 0, '#e8a060'), h.px(4, 0, '#e8a060'),
                                   h.r(6, 3, 5, 1, '#c87a40'), h.r(11, 5, 3, 1, '#e8a060')))
    c.paste(cat, 30, 40)                                                                  # the cat, asleep on the sill
    chalkboard(c, 92, 6, 150, 46, tallies=73, title='SAID OUT LOUD', seed=5)
    c.r(160, 2, 14, 3, '#3b2318'); c.r(161, 2, 12, 2, '#e0b030'); c.r(166, 4, 2, 2, '#a87a20')   # a picture light over the wall
    R.glow(162, 5, 10, 1, '#fff4c8')
    jar_shelves(c, 254, 20, 58, 2)
    clock(R, 283, 46, 6, 9, 50)
    string_lights(R, 4)
    floor_planks(c, 66, '#c88a50', seed=5)
    rug(c, 96, 118, 150, 56, '#a03a40', '#f0e0c0', '#e0b030')
    R.add(step_stool(), 112, 58, 80)
    R.add(monstera(), 270, 58, 112)
    R.add(floor_lamp(), 6, 64, 116)
    R.glow(12, 75, 14, 2, '#fff2c0')
    back, seat = armchair('#3e8a86')
    R.add(back, 30, 120, 132); R.add(seat, 30, 144, 156)
    bt = bistro_table(); R.add(bt, 250, 118, 140)
    R.person('mabel', 'rightstill', 150, 98)
    R.person('player', 'leftstill', 180, 100)
    chalk = drawn(5, 3, lambda h: h.r(0, 0, 4, 2, '#fffaf0'))
    R.add(chalk, 158, 80, 101)
    R.ambient('#8a7a98', .82)
    R.light(166, 22, 70, '#fff0c8', .55, 1.4)
    R.light(18, 86, 50, '#ffd890', .5)
    R.light(166, 100, 60, '#ffd890', .2)
    R.shaft([(14, 44), (74, 44), (86, 70), (6, 70)], '#a8b8e8', .08)
    return R.render()

def board_room(time='dusk'):
    """The board room: walnut panelling, the long table, the plant through the big window."""
    R = Room(wall=70, seed=12)
    c = R.c
    wall_wood(c, 70, '#6e4228', 10)
    window(R, 92, 6, 136, 42, time, frame='#3e2a1c', panes=4, horizon='plant')
    frame_pic(c, 20, 14, 34, 26, '#c8a040', '#3a5a4a', lambda cv, x, y, w, h: (cv.r(x + 3, y + 3, w - 6, h - 6, '#5a7a6a'), dome_icon(cv, x + w // 2, y + h - 4)))
    clock(R, 270, 22, 8, 6 if time == 'dusk' else 10, 15, face='#f6f0e0', rim='#c8a040')
    frame_pic(c, 286, 12, 22, 30, '#c8a040', '#e8dcc0', lambda cv, x, y, w, h: [cv.r(x + 2, y + 3 + k * 4, w - 4, 1, '#8a7a5a') for k in range(6)])
    floor_carpet(c, 70, '#3a5248', '#46604f')
    rug(c, 30, 74, 260, 104, '#4a3048', '#c8a040', '#c8a040', fringe=False)
    return R

def dome_icon(cv, cx, base):
    for yy in range(6):
        hw = int(math.sqrt(max(0, 36 - yy * yy)))
        cv.r(cx - hw, base - yy, 2 * hw, 1, '#e8dcc0')

def place_holt():
    """Dusk, after Thursday's agenda went out: seven places at the table, and the last one is yours."""
    R = board_room('dusk')
    c = R.c
    tbl = long_table(236, 26, '#5a321e')
    for k in range(6):
        nameplate(tbl, 16 + k * 38, 18, 'xxxxxxx'[:4 + k % 3])
        tbl.r(10 + k * 38, 4, 14, 9, '#3b2318'); tbl.r(11 + k * 38, 5, 12, 7, '#e8dcc0' if k % 2 else '#c8d8e8')
    nameplate(tbl, 16 + 5 * 38 + 14, 18, '')                                                # the last seat: no name yet
    carafe(tbl, 118, 4)
    R.add(tbl, 42, 90, 128)
    for k in range(6):
        back, seat = dchair('#3a2418', '#7a2e3a')
        R.add(back, 50 + k * 38, 70, 88)
    for k in range(6):
        R.add(chair_back('#3a2418'), 50 + k * 38, 118, 146)
    R.person('holt', 'rightstill', 26, 108)
    R.person('player', 'leftstill', 294, 110)
    R.ambient('#7a6a90', .78)
    R.shaft([(92, 48), (228, 48), (262, 126), (66, 126)], '#ffb070', .28)
    R.light(160, 30, 120, '#ff9a60', .3, 1.2)
    R.light(26, 100, 26, '#ffd8a0', .12)
    return R.render()

def place_marcus():
    """The board room the morning after: he said the whole number, how long it had been wrong. Holt said thank you."""
    R = board_room('day')
    c = R.c
    whiteboard(c, 236, 10, 44, 34, [('text', 3, 3, 'FW FLOW', '#3e6a9a'), ('line', [(3, 10), (36, 10)], '#3e6a9a'),
                                     ('text', 3, 13, '-1.3 PCT', '#c84040'), ('text', 3, 21, 'SINCE', '#3b2318'), ('text', 3, 27, 'MAY', '#3b2318')])
    tbl = long_table(236, 26, '#5a321e')
    for k, x in enumerate((12, 60, 104, 150, 196)):
        tbl.r(x, 5 + k % 3, 14, 9, '#3b2318'); tbl.r(x + 1, 6 + k % 3, 12, 7, '#f6f2e4')
        mug(tbl, x + 20, 8, '#f4ecd8')
    tbl.r(90, 14, 30, 8, '#3b2318'); tbl.r(91, 15, 28, 6, '#f6f2e4'); txt(tbl, 93, 16, 'ITEM 4', '#3e6a9a')
    R.add(tbl, 42, 90, 128)
    for k in range(6):
        back, seat = dchair('#3a2418', '#7a2e3a')
        R.add(back, 50 + k * 38 + (k * 7) % 9 - 4, 70 + (k % 2) * 3, 88)
    for k in (0, 2, 3, 5):
        R.add(chair_back('#3a2418'), 50 + k * 38 + (k * 5) % 7, 120 + (k % 2) * 4, 148)
    R.person('marcus', 'leftstill', 300, 140)
    R.person('player', 'rightstill', 270, 142)
    R.ambient('#c8c4c0', .95)
    R.shaft([(92, 48), (228, 48), (250, 130), (78, 130)], '#fff4d8', .28)
    return R.render()

def place_elena():
    """The pipe gallery, before the lineup. Her card says fourteen and forty-one, swapped. Forty-one drains to the sump."""
    R = Room(wall=82, seed=13)
    c = R.c
    wall_block(c, 82, '#c8ccc0', courses=7)
    c.r(0, 58, W, 24, '#5a8a6a'); c.r(0, 58, W, 1, '#7aaa8a')                              # painted dado band
    pipe_h(c, 0, 12, W, '#5a8a6a', 6, 56)
    pipe_h(c, 0, 26, W, '#9aa4ac', 4, 48)
    for x, tag, col in ((96, '14', '#c84040'), (196, '41', '#e0b030')):
        pipe_v(c, x, 30, 52, '#9aa4ac', 6)
        c.r(x - 4, 44, 14, 8, '#3b2318'); c.r(x - 3, 45, 12, 6, '#7a8288')
        handwheel(c, x + 3, 40, 7, col, tag=tag)
    pipe_h(c, 202, 66, 50, '#9aa4ac', 4, 60)                                               # 41's drain line...
    pipe_v(c, 250, 66, 16, '#9aa4ac', 4)
    c.r(230, 62, 30, 8, '#3b2318'); c.r(231, 63, 28, 6, '#f4ecd8'); txt(c, 233, 64, 'DRAIN', '#c04a38')
    fluoro(R, 30, 46, 40); fluoro(R, 130, 46, 40)
    floor_concrete(c, 82, '#9a9e98', stains=4, seed=14)
    for y in (96, 97, 98, 150, 151, 152): c.r(0, y, W, 1, '#d8b030')
    gx, gy = 238, 84                                                                        # ...to the sump
    c.r(gx, gy, 30, 14, '#3b2318')
    for yy in range(gy + 1, gy + 13):
        for xx in range(gx + 1, gx + 29): c.px(xx, yy, '#2a2a2a' if (xx + yy) % 3 else '#6a6a6a')
    txt(c, gx + 4, gy + 15, 'SUMP', '#3b2318')
    card = drawn(13, 16, lambda h: (h.r(0, 0, 13, 16, '#c8a070'), h.r(1, 2, 11, 13, '#f6f2e4'), h.r(4, 0, 5, 2, '#9aa4ac'),
                                    h.r(2, 4, 3, 1, '#3e6a9a'), h.r(6, 4, 5, 1, '#c84040'), h.r(2, 7, 3, 1, '#3e6a9a'), h.r(6, 7, 5, 1, '#c84040'),
                                    h.r(2, 10, 8, 1, '#8a8478'), h.r(2, 12, 6, 1, '#8a8478')))
    R.person('elena', 'rightstill', 130, 118)
    R.person('player', 'leftstill', 162, 120)
    R.add(card, 140, 90, 121)
    R.add(drawn(16, 14, lambda h: (h.r(0, 0, 16, 3, '#e0b030'), h.r(1, 3, 14, 11, '#c89a20'), h.r(3, 5, 10, 1, '#3b2318'))), 60, 102, 116)   # a tool bag
    R.ambient('#b8bcc0', .9)
    R.light(50, 52, 70, '#f0f8f8', .32); R.light(150, 52, 70, '#f0f8f8', .32)
    return R.render()

def place_tommy():
    """The shop after shift, the bench light on, the board full of everybody's locks and one empty peg."""
    R = Room(wall=72, seed=14)
    c = R.c
    wall_block(c, 72, '#b8b0a0')
    lockboard(R, 16, 10, 112, 50, rows=3, cols=8, mine=(2, 7))
    window(R, 142, 10, 40, 24, 'dusk', frame='#8a9098', panes=2, sill=True, horizon='street')
    pegboard(c, 196, 8, 112, 42)
    fluoro(R, 150, 50, 40)
    floor_concrete(c, 72, '#a8a49a', stains=10, seed=15)
    for y in (140, 141): c.r(0, y, W, 1, '#d8b030')
    can = lambda h: (h.r(6, 1, 8, 7, '#9aa4ac'), h.r(6, 1, 8, 1, '#c8ccd0'), h.px(8, 0, '#c84040'), h.px(11, 0, '#3e6a9a'))
    lockt = lambda h: (h.r(30, 3, 2, 2, '#9aa4ac'), h.r(33, 3, 2, 2, '#9aa4ac'), h.r(30, 2, 5, 1, '#9aa4ac'),
                       h.r(29, 5, 7, 5, '#c84040'), h.r(29, 5, 7, 1, '#e87070'), h.px(32, 7, '#3b2318'),
                       h.r(37, 4, 6, 8, '#f6f2e4'), h.r(37, 4, 6, 2, '#c04a38'))
    wb = workbench(96, '#a86a3a', vice=True, items=(can, lockt))
    R.add(wb, 112, 70, 104)
    chest = drawn(34, 40, lambda h: (h.r(0, 0, 34, 40, '#c84040'), h.r(0, 0, 34, 2, '#e87070'), h.r(31, 0, 3, 40, '#9a2e2e'),
                                      [h.r(3, 5 + k * 7, 28, 1, '#9a2e2e') or h.r(12, 7 + k * 7, 10, 1, '#c8ccd0') for k in range(5)],
                                      h.r(2, 38, 4, 2, '#2a2a2a'), h.r(28, 38, 4, 2, '#2a2a2a')))
    R.add(chest, 268, 66, 106)
    R.add(stool('#3e6a9a'), 84, 96, 114)
    R.person('tommy', 'rightstill', 140, 118)
    R.person('player', 'leftstill', 172, 120)
    R.ambient('#8a8494', .78)
    R.light(170, 64, 80, '#f4f8f0', .45, 1.3)
    R.light(162, 26, 40, '#ffb070', .25)
    return R.render()

def place_priya():
    """Engineering at night. She ran your Cycle 2 loading on her own desk: same answer, two decimals apart."""
    R = Room(wall=68, seed=15)
    c = R.c
    wall_paint(c, 68, '#b8c4c8', rail=48, lower='#98a4a8')
    whiteboard(c, 14, 8, 78, 38, [('text', 3, 3, 'CYCLE 2', '#3e6a9a'), ('line', [(3, 10), (30, 10)], '#3e6a9a')])
    for j in range(5):
        for i in range(5):
            if i + j < 1 or (4 - i) + j < 1: continue
            c.r(14 + 40 + i * 6, 8 + 6 + j * 6, 5, 5, ['#5a9ac8', '#e0b030', '#e88a60', '#7ab88a'][(i * 3 + j) % 4])
    c.r(14 + 4, 8 + 16, 22, 1, '#3b2318'); c.r(14 + 4, 8 + 22, 18, 1, '#3b2318'); c.r(14 + 4, 8 + 28, 20, 1, '#3b2318')
    window(R, 236, 8, 70, 36, 'night', frame='#d8dcd8', panes=2, horizon='plant')
    floor_vinyl(c, 68, '#8a94a0', 20)
    R.add(bookshelf(40, 54, '#8a8478', seed=4), 100, 18, 72)
    dk = desk(120, '#c8b090')
    dk.r(6, 3, 20, 7, '#f6f2e4'); txt(dk, 8, 4, '1.38', '#3e6a9a')                     # her run...
    dk.r(28, 4, 20, 7, '#f6f2e4'); txt(dk, 30, 5, '1.36', '#c84040')                   # ...and yours
    mug(dk, 92, 4, '#e0b030', steam=True)
    R.add(dk, 140, 50, 80)
    def screen(room, x, y, w, h): core_map(room, x + 2, y, w - 4, h, seed=x)
    monitor(R, 150, 34, 26, 16, screen); monitor(R, 182, 34, 26, 16, screen)
    lamp_desk(R, 226, 36)
    R.add(office_chair('#3a4a5a'), 182, 70, 94)
    R.person('priya', 'sit', 190, 100)
    R.person('player', 'leftstill', 236, 106)
    R.add(plant_small('#c4643a', 3), 290, 56, 76)
    R.ambient('#5a6280', .78)
    R.light(234, 60, 50, '#ffe0a0', .7)
    R.light(180, 50, 46, '#a8d0f0', .35)
    return R.render()

def lane(c, x, y0, y1, lit_=True):
    """One lane, top to bottom: the maple boards, the arrows, the foul line."""
    wood = '#e0b070' if lit_ else '#a88050'
    c.r(x - 6, y0, 6, y1 - y0, '#3a3a44'); c.r(x + 44, y0, 6, y1 - y0, '#3a3a44')            # gutters
    c.r(x - 5, y0, 4, y1 - y0, '#5a5a66'); c.r(x + 45, y0, 4, y1 - y0, '#5a5a66')
    for k in range(11):
        col = wood if k % 2 else lit(wood, .06)
        c.r(x + k * 4, y0, 4, y1 - y0, col); c.r(x + k * 4, y0, 1, y1 - y0, shd(wood, .1))
    for k, ax in enumerate(range(x + 6, x + 42, 8)):                                        # the arrows
        ay = y1 - 34 - abs(k - 2) * 4
        c.px(ax, ay, '#7a4a2a'); c.px(ax - 1, ay + 1, '#7a4a2a'); c.px(ax + 1, ay + 1, '#7a4a2a')
    for ax in range(x + 6, x + 42, 8): c.px(ax, y1 - 14, '#7a4a2a')
    c.r(x - 6, y1, 56, 2, '#c84040')

def settee_back(w, col):
    """A settee seen from behind, facing the lanes."""
    def f(h):
        h.r(0, 0, w, 14, col); h.r(0, 0, w, 2, lit(col, .3))
        for k in range(1, 4): h.r(k * w // 4, 3, 1, 10, shd(col, .2))
        h.r(0, 14, w, 3, shd(col, .35)); h.r(3, 17, 3, 3, '#2a1810'); h.r(w - 6, 17, 3, 3, '#2a1810')
    return drawn(w, 20, f)

def place_jordan():
    """The lanes after close. He oiled lane two for you. It drifts left. Everyone hates it."""
    R = Room(wall=40, seed=16)
    c = R.c
    c.r(0, 0, W, 40, '#3a2a5a')
    for x in range(0, W, 6): c.r(x, 0, 3, 40, '#40305f')
    LX = (50, 138, 226)
    for k, lx in enumerate(LX):                                                              # the masking units and scoreboards
        on = k == 1
        c.r(lx - 8, 12, 60, 28, '#2a1e44'); c.r(lx - 8, 12, 60, 1, '#5a4a7a')
        for st in range(5): c.px(lx + 2 + st * 10, 18 + (st % 2) * 4, '#f4d080' if on else '#6a5a8a')
        sx, sy = lx + 8, 2
        c.r(sx - 1, sy - 1, 30, 9, '#3b2318')
        if on:
            R.glow(sx, sy, 28, 7, '#1a2a3a'); txt(R.e, sx + 2, sy + 1, f'LANE {k + 1}', '#f4d080'); txt(c, sx + 2, sy + 1, f'LANE {k + 1}', '#f4d080')
        else:
            c.r(sx, sy, 28, 7, '#1a2a3a'); txt(c, sx + 2, sy + 1, f'LANE {k + 1}', '#4a5a6a')
    R.glow(0, 38, W, 1, '#e86aa0')                                                           # a neon strip, like the parlor
    c.r(0, 40, W, 70, '#5a3a2a')                                                             # cappings between the lanes
    for x in range(0, W, 4): c.r(x, 40, 1, 70, '#4e3224')
    for k, lx in enumerate(LX):
        c.r(lx - 6, 40, 56, 12, '#2a2a34')
        lane(c, lx, 52, 108, lit_=(k == 1))
    for x in (8, 98, 186, 274):                                                              # ball-return tracks in the cappings
        c.r(x + 8, 44, 6, 64, '#3a3a44'); c.r(x + 9, 44, 4, 64, '#5a5a66')
    c.r(0, 110, W, 70, '#8a5a34')                                                            # the approach
    for y in range(110, H, 6): c.r(0, y, W, 1, '#7a4a2a')
    for x in range(0, W, 23): c.r(x, 110, 1, H - 110, '#6a3e22')
    c.r(0, 150, W, 30, '#4a3058')                                                            # the settee area, carpet
    for y in range(152, H, 6):
        for x in range((y // 6) % 2 * 6, W, 12): c.px(x, y, '#e86aa0'); c.px(x + 1, y + 1, '#5ac8c8')
    for lx in LX:
        R.add(pins(), lx + 5, 38, 52)
    for x in (98, 186):
        ret = drawn(26, 20, lambda h: (h.r(0, 4, 26, 16, '#5a5a66'), h.r(0, 4, 26, 2, '#8a8a96'), h.ellipse(13, 6, 10, 5, '#3a3a44'),
                                        h.ellipse(8, 5, 3, 3, '#c84040'), h.ellipse(16, 5, 3, 3, '#3e8ac8'), h.px(7, 4, '#f08080'), h.px(15, 4, '#80b0f0')))
        R.add(ret, x, 104, 124)
    R.add(settee_back(90, '#c84070'), 40, 156, 176)
    R.add(settee_back(90, '#3a9aa0'), 196, 156, 176)
    R.person('jordan', 'rightstill', 150, 128)
    R.person('player', 'leftstill', 176, 130)
    rnd = random.Random(21)
    for y in range(58, 104, 3):
        for x in range(142, 180, 6):
            if rnd.random() < .45: c.px(x + rnd.randrange(3), y, '#fff2d0')
    R.ambient('#5a4a7a', .72)
    R.light(160, 80, 62, '#fff0c8', .75, 1.0)
    R.light(160, 30, 40, '#f4d080', .3)
    R.light(162, 124, 46, '#ffd8a0', .35)
    return R.render()

# =====================================================================================================================
# 3. Homes: one evening each, once you're close and they have your gift
# =====================================================================================================================
def dresser(wood='#8a5a38'):
    """A kitchen dresser: plates on the rack, cups on hooks, cupboards below."""
    def f(h):
        h.r(0, 0, 44, 4, shd(wood, .2)); h.r(2, 4, 40, 30, shd(wood, .35))
        for sy in (14, 26): h.r(2, sy, 40, 2, wood); h.r(2, sy, 40, 1, lit(wood, .3))
        for k in range(5):
            h.ellipse(7 + k * 8, 9, 3, 4, '#f4f0e8'); h.ellipse(7 + k * 8, 9, 2, 3, '#3e6a9a'); h.px(7 + k * 8, 9, '#f4f0e8')
        for k in range(6):
            col = ['#c84040', '#f4ecd8', '#e0b030', '#3e6a9a', '#f4ecd8', '#5a9a5a'][k]
            h.r(5 + k * 6, 20, 4, 4, col); h.r(5 + k * 6, 20, 4, 1, lit(col, .3))
        h.r(0, 34, 44, 4, lit(wood, .15)); h.r(0, 34, 44, 1, lit(wood, .35))
        h.r(0, 38, 44, 20, wood)
        for x0 in (2, 23):
            h.r(x0, 40, 19, 16, shd(wood, .12)); h.r(x0, 40, 19, 1, lit(wood, .2)); h.r(x0 + (16 if x0 == 2 else 2), 47, 1, 3, '#e0b030')
        h.r(0, 0, 44, 1, lit(wood, .3))
    return drawn(44, 58, f)

def wingback(col='#5a7a5a', paper=True):
    back = C(30, 30)
    back.r(4, 0, 22, 16, col); back.r(4, 0, 22, 2, lit(col, .3)); back.r(0, 4, 6, 14, col); back.r(24, 4, 6, 14, shd(col, .25))
    back.r(0, 4, 6, 2, lit(col, .3)); back.r(3, 16, 24, 12, lit(col, .08)); back.r(3, 16, 24, 2, shd(col, .3))
    back.r(0, 14, 4, 16, col); back.r(26, 14, 4, 16, shd(col, .25))
    if paper:
        back.r(8, 18, 14, 8, '#e8e4d8'); back.r(8, 18, 14, 1, '#f8f4ec'); back.r(10, 20, 9, 1, '#8a8478'); back.r(10, 22, 6, 1, '#8a8478')
        back.r(22, 13, 6, 2, '#3b2318'); back.px(24, 13, '#c8e8f0'); back.px(26, 13, '#c8e8f0')       # his reading glasses on the arm
    back.r(2, 28, 2, 2, '#4a2c1a'); back.r(26, 28, 2, 2, '#4a2c1a')
    back.outline()
    return back

def teapot(c, x, y, cosy='#c84040'):
    c.ellipse(x + 6, y + 5, 6, 5, cosy); c.ellipse(x + 5, y + 3, 3, 2, lit(cosy, .3)); c.r(x + 5, y - 1, 2, 2, lit(cosy, .4))
    for k in range(0, 12, 3): c.px(x + k, y + 7, shd(cosy, .3))
    c.r(x + 12, y + 3, 3, 1, '#f4ecd8'); c.px(x + 14, y + 2, '#f4ecd8')

def home_mabel():
    """Mabel's kitchen, after supper. His armchair by the window, the paper folded, his glasses on the arm."""
    R = Room(wall=64, seed=21)
    c = R.c
    wall_paper(c, 64, '#e8c4b0', '#e2b8a4', sprig=True, rail=44)
    window(R, 196, 8, 56, 30, 'night', frame='#f6f0e0', panes=2, curtains='#7a9a6a', horizon='hills')
    c.paste(plant_small('#c4643a', 5), 216, 24)
    frame_pic(c, 104, 10, 34, 22, '#c8a040', '#f4ecd8', lambda cv, x, y, w, h: (cv.r(x, y, w, h * 2 // 3, '#8aa898'),
                                                                                     [cv.r(x + 2 + k * 5, y + 3, 3, 2, '#f4ecd8') for k in range(6)],
                                                                                     photo_people(cv, x + 1, y + 6, w - 2, h - 6, 6, '#8aa898', '#c8c0a8', 3)))
    frame_pic(c, 146, 14, 18, 14, '#7e4628', '#f4ecd8', lambda cv, x, y, w, h: photo_people(cv, x, y, w, h, 2, '#a8c8d8', '#7a9a6a', 8))
    c.r(272, 10, 26, 30, '#3b2318'); c.r(273, 11, 24, 28, '#8a5a38'); c.r(275, 13, 20, 24, '#2e3a34')    # a slate by the pantry door
    txt(c, 277, 15, 'MILK', '#f4ecd8'); txt(c, 277, 22, 'BREAD', '#f4ecd8'); txt(c, 277, 29, 'SEEDS', '#a8e0c8')
    clock(R, 176, 18, 5, 8, 20)
    floor_planks(c, 64, '#b07a48', seed=21)
    rug(c, 70, 112, 170, 60, '#3e6a7a', '#f0e0c0', '#e8a060')
    R.add(dresser(), 10, 8, 68)
    stv = stove('#c4783a', '#4a7a8a', aga=True)
    R.add(stv, 60, 34, 74)
    R.add(wingback('#5a7a5a'), 214, 60, 92)
    back, seat = dchair('#8a5a38', '#c8645a')
    R.add(back, 112, 70, 90); R.add(back, 150, 70, 90)
    R.person('mabel', 'sit', 120, 104)
    R.person('player', 'sit', 158, 104)
    tb = table(96, 16, '#a86a3a', 10, cloth='#f4ecd8')
    for x in range(2, 96, 6): tb.r(x, 0, 3, 16, '#e8a0a8', 60)
    teapot(tb, 40, 2); mug(tb, 18, 5, '#f4f0e8', steam=True); mug(tb, 66, 5, '#f4f0e8', steam=True)
    tb.r(76, 7, 10, 4, '#f4ecd8'); tb.px(78, 8, '#e8a060'); tb.px(81, 8, '#c87a40'); tb.px(83, 8, '#e8a060')
    R.add(tb, 92, 92, 120)
    R.add(pendant(), 132, -54, 30); R.glow(137, 21, 6, 2, '#fff2c0')
    R.glow(66, 54, 10, 2, '#ffb060')
    R.ambient('#7a6a8a', .78)
    R.light(140, 50, 84, '#ffd890', .6, 1.3)
    R.light(76, 62, 34, '#ff9a50', .35)
    R.light(226, 80, 30, '#ffd8a0', .15)
    return R.render()

def trophy(c, x, y, col='#e0b030'):
    c.r(x, y, 6, 4, col); c.r(x, y, 6, 1, lit(col, .4)); c.px(x - 1, y + 1, col); c.px(x + 6, y + 1, col)
    c.r(x + 2, y + 4, 2, 2, col); c.r(x + 1, y + 6, 4, 2, '#5a3a2a')

def home_jordan():
    """His flat: the brick wall, the fairy lights, this crew's photo on the wall, and one box from the old plant he
    still hasn't opened."""
    R = Room(wall=62, seed=22)
    c = R.c
    wall_brick(c, 62, '#a85a40')
    string_lights(R, 6, cols=('#ffd890', '#f8e08a'))
    window(R, 20, 12, 52, 30, 'night', frame='#2a2a34', panes=2, horizon='street')
    frame_pic(c, 128, 12, 44, 26, '#3b2318', '#f4ecd8', lambda cv, x, y, w, h: photo_people(cv, x, y, w, h, 7, '#a8c8d8', '#7a6a8a', 11))
    c.r(186, 28, 48, 2, '#6a3c24'); c.r(186, 28, 48, 1, '#a86a3a')
    for k, x in enumerate((190, 200, 212, 222)): trophy(c, x, 20 + (k % 2), '#e0b030' if k != 2 else '#c8ccd0')
    floor_planks(c, 62, '#9a6a44', seed=22, plank=6)
    rug(c, 92, 118, 140, 56, '#3e5a7a', '#c8d0d8', '#e0b030', fringe=False)
    back, seat = sofa(96, '#c86a3a', 3)
    R.add(back, 112, 64, 88)
    R.person('jordan', 'sit', 140, 100)
    R.person('player', 'sit', 176, 100)
    R.add(seat, 112, 88, 101)
    ct = table(70, 14, '#6a3c24', 6)
    ct.r(6, 2, 24, 10, '#3b2318'); ct.r(7, 3, 22, 8, '#e8c898'); ct.r(9, 4, 6, 3, '#c84040'); ct.r(17, 6, 5, 3, '#e0b030')   # pizza box, open
    for x, col in ((40, '#c84040'), (48, '#3e8ac8')): ct.r(x, 3, 4, 7, '#3b2318'); ct.r(x + 1, 4, 2, 5, col); ct.px(x + 1, 4, lit(col, .4))
    R.add(ct, 124, 108, 130)
    R.add(tv(38), 246, 34, 66)
    R.add(moving_box(34, 22, 'OLD JOB'), 272, 80, 102)
    bag = drawn(22, 14, lambda h: (h.ellipse(11, 8, 11, 6, '#2e4a7a'), h.r(4, 3, 14, 2, '#c8ccd0'), h.r(8, 0, 6, 3, '#2e4a7a'), h.r(3, 8, 16, 1, '#e0b030')))
    R.add(bag, 20, 96, 110)
    R.add(plant_small('#3e6a7a', 7), 78, 48, 68)
    R.add(floor_lamp(), 86, 54, 104)
    R.glow(92, 65, 14, 2, '#fff2c0')
    R.ambient('#6a6488', .76)
    R.light(98, 78, 56, '#ffd890', .6)
    R.light(160, 20, 110, '#ffd890', .18, 1)
    return R.render()

def home_elena():
    """Her kitchen at seven: tomorrow's lunchbox half packed, the schedule on the wall, a toy van on the table that a
    six-year-old has clearly claimed."""
    R = Room(wall=64, seed=23)
    c = R.c
    wall_paint(c, 64, '#ece2c8', rail=44, lower='#d8c8a0')
    tiles(c, 8, 22, 96, 22, '#f4f0e4', '#dce8ec', 6)
    window(R, 32, 6, 48, 16, 'evening', frame='#f6f0e0', panes=2, sill=False)
    whiteboard(c, 108, 8, 70, 32, [('text', 3, 2, 'THIS WEEK', '#3b2318')])
    for d in range(5):
        x0 = 108 + 4 + d * 13
        txt(c, x0 + 3, 8 + 9, 'MTWTF'[d], '#3e6a9a')
        for k in range(3):
            col = ['#c84040', '#5a9a5a', '#e0b030', '#3e6a9a'][(d + k) % 4]
            c.r(x0, 8 + 16 + k * 5, 11, 3, col)
    clock(R, 196, 18, 6, 7, 0)
    floor_check(c, 64, '#e8e0cc', '#c8d0c8', 10)
    lunch = lambda h: (h.r(10, 1, 16, 6, '#3b2318'), h.r(11, 2, 14, 4, '#e86aa0'), h.r(13, 3, 4, 2, '#f4ecd8'), h.r(18, 3, 4, 2, '#e8c060'),
                       h.r(11, -2, 14, 2, '#f090b8'), h.r(36, 2, 8, 4, '#e8c898'), h.r(36, 2, 8, 1, '#c8a070'), h.ellipse(52, 4, 2, 2, '#c84040'))
    R.add(kcounter(98, '#e0d8c0', '#c8b090', sink=True, items=(lunch,)), 8, 32, 66)
    R.add(fridge('#f0ece4', drawings=True), 228, 16, 70)
    rod = drawn(6, 50, lambda h: (h.line([(1, 49), (4, 0)], '#c84040'), h.ellipse(2, 40, 2, 2, '#3a3a3a')))
    R.add(rod, 262, 22, 72)
    R.add(boots(False, '#e86aa0', mud=False), 292, 60, 70)
    R.add(boots(False, '#3e6a5a', mud=True), 280, 62, 71)
    back, seat = dchair('#c8a070', '#5a9ac8')
    R.add(back, 150, 74, 92); R.add(back, 186, 74, 92)
    R.person('player', 'sit', 194, 106)
    tb = table(84, 16, '#c8a070', 10)
    vn = Image.open(f'{REPO}/public/art/ui/toys/toy-elena.png').convert('RGBA').resize((16, 16), Image.NEAREST)
    tb.im.alpha_composite(vn, (6, 0)); tb.p = tb.im.load()
    tb.r(30, 4, 14, 9, '#3b2318'); tb.r(31, 5, 12, 7, '#f4ecd8'); tb.r(32, 6, 4, 3, '#5a9ac8'); tb.r(37, 7, 4, 3, '#e0b030')   # a colouring book
    for k, col in enumerate(('#c84040', '#3e8ac8', '#5a9a5a', '#e0b030')): tb.r(48 + k * 3, 6 + k % 2, 1, 5, col)
    mug(tb, 66, 5, '#3e6a9a', steam=True)
    R.add(tb, 142, 94, 122)
    R.person('elena', 'leftstill', 118, 104)
    R.add(pendant(), 176, -52, 30); R.glow(181, 23, 6, 2, '#fff2c0')
    R.ambient('#7a7090', .8)
    R.light(184, 54, 80, '#ffd890', .6, 1.3)
    R.light(56, 40, 50, '#ffe8c0', .25)
    return R.render()

def keyhooks(c, x, y):
    """The key hooks by the garage door, and on Tommy's keychain, a brass toy padlock."""
    c.r(x, y, 30, 6, '#3b2318'); c.r(x + 1, y + 1, 28, 4, '#a86a3a')
    for k in range(4): c.r(x + 4 + k * 7, y + 5, 1, 3, '#9aa4ac')
    c.r(x + 3, y + 8, 3, 6, '#c8ccd0'); c.r(x + 10, y + 8, 4, 3, '#e0b030'); c.r(x + 10, y + 11, 4, 4, '#c8a030'); c.r(x + 11, y + 8, 2, 1, '#3b2318')
    c.r(x + 14, y + 11, 3, 1, '#9aa4ac'); c.r(x + 16, y + 10, 1, 3, '#c84040')

def home_tommy():
    """His garage: the radio on low, his kid's bike upside down on the bench, a beer for him and a root beer for you."""
    R = Room(wall=70, seed=24)
    c = R.c
    wall_block(c, 70, '#b8b4a8', courses=7)
    pegboard(c, 20, 8, 100, 40, seed=9)
    for sy in (14, 30):                                                                    # shelves of tins and jars of screws
        c.r(136, sy, 70, 2, '#8a5030'); c.r(136, sy, 70, 1, '#c88a50')
        for k in range(8):
            col = ['#9aa4ac', '#c84040', '#e8e4d8', '#5a9a5a', '#e0b030', '#c8e8f0', '#3e6a9a', '#9aa4ac'][(k + sy) % 8]
            c.r(138 + k * 8, sy - 7, 6, 7, '#3b2318'); c.r(139 + k * 8, sy - 6, 4, 6, col); c.r(139 + k * 8, sy - 6, 1, 6, lit(col, .3))
    c.r(140, 40, 26, 14, '#3b2318'); c.r(141, 41, 24, 12, '#c84040'); c.r(143, 43, 10, 8, '#2a2a2a'); c.r(156, 43, 7, 2, '#e0b030')   # radio
    R.glow(157, 47, 5, 2, '#f4d080')
    c.r(220, 8, 92, 58, '#3b2318')                                                          # the roller door, shut for the night
    for y in range(9, 66, 6): c.r(221, y, 90, 5, '#c8ccc8'); c.r(221, y, 90, 1, '#e8ece8'); c.r(221, y + 4, 90, 1, '#a8aca8')
    keyhooks(c, 186, 46)
    c.r(126, 50, 12, 14, '#f6f2e4'); c.r(128, 53, 2, 8, '#9aa4ac'); c.r(127, 52, 4, 2, '#9aa4ac')   # his kid's drawing of a wrench
    floor_concrete(c, 70, '#9a968c', stains=12, seed=25)
    R.add(workbench(110, '#a86a3a', vice=True), 16, 52, 88)
    R.add(bike_upside('#3e8ac8'), 40, 38, 89)
    mf = drawn(22, 26, lambda h: (h.r(0, 0, 22, 26, '#e8e4dc'), h.r(0, 0, 22, 2, '#f8f6f0'), h.r(19, 0, 3, 26, '#c8c4bc'), h.r(3, 6, 1, 8, '#9aa4ac')))
    R.add(mf, 132, 64, 92)
    fold = lambda col: drawn(16, 24, lambda h: (h.r(1, 0, 14, 8, col), h.r(1, 0, 14, 1, lit(col, .3)), h.r(0, 10, 16, 3, col),
                                                h.line([(2, 13), (13, 23)], '#9aa4ac'), h.line([(13, 13), (2, 23)], '#9aa4ac')))
    R.add(fold('#3e6a5a'), 182, 82, 108)
    R.person('tommy', 'sit', 158, 112)
    R.person('player', 'sit', 190, 114)
    R.add(stool('#c84040'), 152, 102, 113)
    for x, col in ((172, '#c88a30'), (176, '#6a3a20')):
        b = drawn(4, 9, lambda h, col=col: (h.r(1, 0, 2, 3, col), h.r(0, 3, 4, 6, col), h.px(0, 4, lit(col, .4))))
        R.add(b, x, 106, 116)
    bulb = drawn(6, 50, lambda h: (h.r(2, 0, 1, 44, '#2a1c14'), h.r(1, 44, 4, 5, '#fff2c0')))
    R.add(bulb, 158, -10, 30); R.glow(159, 34, 4, 5, '#fff2c0')
    R.ambient('#6a7088', .72)
    R.light(162, 70, 96, '#ffe8b0', .7, 1.2)
    R.light(150, 47, 20, '#f4d080', .2)
    return R.render()

def home_marcus():
    """His flat, very tidy. The whiteboard has the heat balance on it. On the wall, framed: slide nine."""
    R = Room(wall=66, seed=25)
    c = R.c
    wall_paint(c, 66, '#e4e8e6', rail=None, texture=20)
    whiteboard(c, 16, 8, 96, 44, [('text', 3, 3, 'Q = M CP DT', '#3e6a9a'), ('line', [(3, 10), (50, 10)], '#3e6a9a'),
                                    ('text', 3, 14, 'M FW: -1.3 PCT', '#c84040'), ('text', 3, 22, 'SAY IT FIRST', '#3b2318'),
                                    ('line', [(3, 28), (48, 28)], '#3b2318'), ('scrawl', 3, 33, 40, '#8a8478'), ('scrawl', 3, 37, 30, '#8a8478')])
    def nine(cv, x, y, w, h):
        cv.r(x, y, w, h, '#f6f8f8'); cv.r(x, y, w, 4, '#2e4a7a')
        for k, bh in enumerate((4, 6, 8, 10)): cv.r(x + 3 + k * 5, y + h - 4 - bh, 3, bh, '#5a9a5a')
        cv.r(x + w - 10, y + h - 6, 6, 1, '#c84040'); txt(cv, x + w - 5, y + 6, '9', '#3b2318')
    frame_pic(c, 170, 12, 36, 28, '#2a2a2a', '#f6f6f2', nine)
    window(R, 214, 8, 84, 38, 'night', frame='#d8dcd8', panes=3, horizon='street')
    floor_planks(c, 66, '#c8b090', seed=25, plank=6)
    rug(c, 96, 112, 140, 60, '#5a6a7a', '#e8ecea', '#e8ecea', fringe=False)
    R.add(bookshelf(46, 56, '#e8e4dc', seed=8, full=.85), 118, 12, 70)
    R.add(desk(64, '#e8e4dc', drawers=False), 238, 52, 84)
    R.add(plant_small('#e8e4dc', 4), 290, 38, 58)
    back, seat = dchair('#3a3a3a', '#5a6a7a')
    R.add(back, 126, 76, 94); R.add(back, 176, 76, 94)
    R.person('marcus', 'sit', 134, 108)
    R.person('player', 'sit', 184, 108)
    rt = table(72, 16, '#e8e4dc', 10)
    for j in range(4):                                                                       # a chess game, mid-way
        for i in range(6): rt.r(22 + i * 4, 1 + j * 3, 4, 3, '#3b2318' if (i + j) % 2 else '#f4ecd8')
    for (i, j, col) in ((1, 0, '#2a2a2a'), (3, 1, '#f8f8f8'), (4, 2, '#2a2a2a'), (2, 3, '#f8f8f8')):
        rt.r(23 + i * 4, j * 3 - 1, 2, 3, col)
    mug(rt, 6, 6, '#f4ecd8', steam=True); mug(rt, 58, 6, '#3e6a9a', steam=True)
    R.add(rt, 124, 96, 124)
    R.add(floor_lamp(), 92, 54, 104); R.glow(98, 65, 14, 2, '#fff2c0')
    R.ambient('#6a7090', .78)
    R.light(104, 70, 64, '#ffe0a0', .55)
    R.light(160, 100, 60, '#ffe0a0', .2)
    return R.render()

def home_priya():
    """Her flat is mostly books. A plant drawing pinned to the wall, red circles on it. Big muddy boots by the door."""
    R = Room(wall=66, seed=26)
    c = R.c
    wall_paint(c, 66, '#d8b094', rail=None, texture=40)
    c.r(118, 8, 92, 46, '#3b2318'); c.r(119, 9, 90, 44, '#3e6aa8')                         # a plant drawing, blueprint blue
    for k in range(9): c.r(121 + k * 10, 11, 1, 40, '#5a8ac8')
    for k in range(4): c.r(121, 14 + k * 10, 86, 1, '#5a8ac8')
    c.line([(126, 40), (150, 40), (150, 20), (190, 20), (190, 44)], '#f4f8fc'); c.line([(150, 30), (170, 30)], '#f4f8fc')
    for (x, y) in ((150, 30), (190, 34), (128, 40)): c.ellipse(x, y, 4, 4, '#e84040'); c.ellipse(x, y, 3, 3, '#3e6aa8')
    for x in (121, 205): c.r(x, 9, 2, 2, '#e0b030')
    window(R, 226, 10, 50, 34, 'night', frame='#f0e8dc', panes=2, horizon='plant')
    floor_planks(c, 66, '#a87a50', seed=26, plank=6)
    rug(c, 70, 104, 150, 70, '#7a4a6a', '#e8d8b8', '#e0b030')
    R.add(bookshelf(46, 62, '#6a4a32', seed=11), 10, 4, 66)
    R.add(bookshelf(46, 62, '#6a4a32', seed=12), 60, 4, 66)
    R.add(coat_rack('#e8c030'), 290, 40, 96)
    R.add(boots(True, '#5a4030', mud=True), 284, 92, 106)
    stacks = drawn(30, 22, lambda h: [h.r(x0, 22 - (k + 1) * 3, 10, 3, ['#c84040', '#3e6a9a', '#e0b030', '#5a8a5a', '#f4ecd8', '#8a4a7a'][(k + x0) % 6])
                                      for x0, n in ((0, 6), (12, 4), (20, 7)) for k in range(n)])
    R.add(stacks, 232, 84, 106)
    back, seat = armchair('#c87a3a')
    R.add(back, 132, 72, 84)
    R.person('priya', 'sit', 147, 100)
    R.add(seat, 132, 96, 108)
    pouf = drawn(26, 14, lambda h: (h.ellipse(13, 6, 13, 6, '#5a9a90'), h.ellipse(11, 4, 8, 3, '#7ab8a8'), h.r(1, 7, 24, 5, '#3e7a70')))
    R.add(pouf, 176, 98, 114)
    R.person('player', 'sit', 189, 106)
    st = table(20, 10, '#6a4a32', 10)
    mug(st, 3, 2, '#f4ecd8', steam=True); st.r(11, 3, 7, 5, '#c84040'); st.r(11, 3, 7, 1, '#e87070')
    R.add(st, 106, 96, 118)
    R.add(floor_lamp(), 106, 50, 100); R.glow(112, 61, 14, 2, '#fff2c0')
    R.ambient('#6a6080', .76)
    R.light(118, 72, 60, '#ffd890', .62)
    R.light(164, 32, 50, '#c8d8f8', .12)
    return R.render()

# =====================================================================================================================
# 4. The last page: everyone at the cafe after shift, once the other nineteen are in the scrapbook
# =====================================================================================================================
def crew_together():
    """The cafe after closing, two tables pushed together under the string lights, the whole crew round them."""
    R = Room(wall=66, seed=31)
    c = R.c
    wall_paper(c, 66)
    window(R, 14, 8, 52, 36, 'night', panes=2, curtains='#c8645a', horizon='hills')
    cat = drawn(14, 7, lambda h: (h.ellipse(7, 4, 6, 3, '#e8a060'), h.ellipse(3, 2, 2, 2, '#e8a060'), h.px(2, 0, '#e8a060'), h.px(4, 0, '#e8a060'),
                                   h.r(6, 3, 5, 1, '#c87a40'), h.r(11, 5, 3, 1, '#e8a060')))
    c.paste(cat, 26, 40)
    chalkboard(c, 84, 6, 158, 46, tallies=124, title='SAID OUT LOUD', seed=9)
    jar_shelves(c, 254, 20, 58, 2, seed=8)
    string_lights(R, 4)
    floor_planks(c, 66, '#c88a50', seed=31)
    rug(c, 60, 128, 200, 50, '#a03a40', '#f0e0c0', '#e0b030')
    R.add(monstera(), 276, 58, 112)
    R.add(floor_lamp(), 4, 64, 116); R.glow(10, 75, 14, 2, '#fff2c0')
    seats = [('elena', 94), ('holt', 120), ('mabel', 146), ('player', 172), ('marcus', 198), ('priya', 224)]
    for who, cx_ in seats:
        back, _ = dchair('#8a5030', '#c8645a')
        R.add(back, cx_ - 8, 74, 92)
        R.person(who, 'sit', cx_, 108)
    tb = table(156, 18, '#a86a3a', 10, cloth='#f4ecd8')
    for x in range(2, 156, 6): tb.r(x, 0, 3, 18, '#e8a0a8', 50)
    for k, x in enumerate((10, 36, 62, 92, 118, 142)): mug(tb, x, 6, ['#f4f0e8', '#3e6a9a', '#e0b030', '#c84040', '#f4f0e8', '#5a9a5a'][k], steam=k % 2 == 0)
    teapot(tb, 72, 3, '#3e8a86')
    tb.r(44, 9, 14, 6, '#3b2318'); tb.r(45, 10, 12, 4, '#f4ecd8'); tb.px(47, 11, '#e8a060'); tb.px(50, 11, '#c87a40'); tb.px(53, 11, '#e8a060')   # pastries
    tb.ellipse(106, 11, 7, 4, '#3b2318'); tb.ellipse(106, 11, 6, 3, '#e8b060'); tb.r(103, 10, 6, 1, '#c84040')                               # a pie
    R.add(tb, 82, 94, 124)
    R.person('tommy', 'rightstill', 66, 120)
    R.person('jordan', 'leftstill', 256, 120)
    camera_ = drawn(9, 7, lambda h: (h.r(0, 1, 9, 6, '#2a2a2a'), h.r(1, 0, 3, 1, '#2a2a2a'), h.ellipse(4, 4, 2, 2, '#9aa4ac'), h.px(7, 2, '#e8e4d8')))
    R.add(camera_, 242, 96, 121)
    R.ambient('#8a7a98', .8)
    R.light(160, 70, 110, '#ffd890', .62, 1.4)
    R.light(166, 24, 80, '#fff0c8', .3, 1.4)
    R.light(14, 86, 44, '#ffd890', .4)
    return R.render()

def locked(img):
    """The scrapbook's locked page: the painting as a dark mosaic, its colours and nothing else."""
    a = np.asarray(img.convert('RGB').resize((32, 18), Image.BOX)).astype(float) / 255
    lum = a.mean(axis=-1, keepdims=True)
    a = a * .45 + lum * .55
    dark = np.array(hx('#2a1c14'), dtype=float) / 255
    a = a * .5 + dark * .5
    a = np.round(a * 12) / 12
    return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGB')

# The café evening is a painted plate (30 November 2026). The PNG is the source.
# Running this script must not repaint it, and --check does not compare it.
PAINTED = {'crew-together', 'flash-mabel', 'flash-jordan', 'flash-elena', 'flash-tommy', 'flash-marcus', 'flash-priya'}

# ---------------------------------------------------------------------------------------------------------------------
# Painted scenes (6 December 2026, docs/grok/2026-12-06-week-brief.md).
#
#   python3 tools/roomkit/social_scenes.py --from path/to/painting.png place-mabel
#
# takes a painting of any size, crops it to 16:9 from the centre, box-samples it to 320x180 and snaps every pixel to
# the scene palette (the face masters' colours, PAL, the outline #3b2318 and #fff8e4). A flash-* scene is graded to
# the sepia ramp instead (no dither, no vignette, a worn 1px border). Then the words in WORDS[id] are stamped in the 3x5 pixel
# font, so no sign carries a model's lettering. It writes the scene and its locked mosaic, and keeps a copy of the
# painting under reference/painted/scenes/. The id must be in PAINTED first.
#
# --check holds every painted scene except LEGACY to: 320x180 RGB, every colour on the scene palette (on the sepia
# ramp for a memory), at most MAX_COLOURS colours, and a locked mosaic made from the PNG on disk. LEGACY scenes were
# painted before the palette rule, so only their mosaic is checked.
LEGACY = {'crew-together'}
MAX_COLOURS = 64
# id -> list of (x, y, text, colour, scale). x, y is the top-left of the first letter, in scene pixels.
# A letter is 3x5 at scale 1 and steps 4 pixels. Every colour must be on the palette (on SEPIA for a memory).
WORDS = {
    # Slide nine's corner. Dark sepia on the pale screen. Scale 2 so the digit reads.
    'flash-marcus': [(232, 20, '9', '#1c120c', 2)],
}

def scene_colours():
    import glob, re
    cols = set()
    for f in sorted(glob.glob(f'{REPO}/tools/artkit/masters/*.png')):
        a = np.asarray(Image.open(f).convert('RGBA')).reshape(-1, 4)
        cols |= {tuple(int(v) for v in p[:3]) for p in a[a[:, 3] == 255]}
    text = open(f'{REPO}/src/game/palette.ts').read()
    block = text[text.index('export const PAL'): text.index('} as const')]
    cols |= {hx('#' + h) for k, h in re.findall(r'(\w+):\s*"#([0-9a-fA-F]{6})"', block) if not k.startswith('cherenkov')}
    cols |= {hx('#3b2318'), hx('#fff8e4')}
    cols -= {(0, 0, 0), (255, 255, 255)}
    return sorted(cols)

def fit_169(img):
    img = img.convert('RGB')
    w, h = img.size
    if w * 9 > h * 16:
        nw = h * 16 // 9; img = img.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    elif w * 9 < h * 16:
        nh = w * 9 // 16; img = img.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    return img.resize((W, H), Image.BOX)

def snap_to(img, cols):
    a = np.asarray(img.convert('RGB')).astype(np.int32)
    p = np.array(cols, dtype=np.int32)
    wt = np.array([2, 4, 3], dtype=np.int32)
    d = (((a[:, :, None, :] - p[None, None, :, :]) ** 2) * wt).sum(-1)
    return Image.fromarray(p[d.argmin(-1)].astype(np.uint8), 'RGB')

def stamp_words(img, words):
    a = np.asarray(img).copy()
    for x, y, s, col, k in words:
        c = np.array(hx(col), dtype=np.uint8)
        for ch in s.upper():
            g = GLYPH.get(ch, GLYPH[' '])
            for i, b in enumerate(g):
                if b == '1':
                    px, py = x + (i % 3) * k, y + (i // 3) * k
                    a[max(py, 0):min(py + k, H), max(px, 0):min(px + k, W)] = c
            x += 4 * k
    return Image.fromarray(a, 'RGB')

def from_painting(src, n):
    if n not in SCENES: sys.exit(f'unknown scene {n}')
    if n not in PAINTED: sys.exit(f'add {n!r} to PAINTED in this file first, then run --from again')
    if n in LEGACY: sys.exit(f'{n} is a legacy painting; it is not re-snapped')
    small = fit_169(Image.open(src))
    if n.startswith('flash-'):
        # No vignette: without dither, the code-drawn memories' oval falloff snaps into hard rings on a painting
        # (6 December review of batch B1). The sepia steps and the worn 1px border carry the memory.
        img = grade_memory(small, warmth=0, vig=0, dither=0)
    else:
        img = snap_to(small, scene_colours())
        used = sorted(img.getcolors(1 << 16), reverse=True)
        if len(used) > MAX_COLOURS:  # keep the most-used colours and snap again to just those
            img = snap_to(small, sorted(c for _, c in used[:MAX_COLOURS]))
    img = stamp_words(img, WORDS.get(n, []))
    keep = os.environ.get('SCENES_KEEP', f'{REPO}/reference/painted/scenes')
    os.makedirs(keep, exist_ok=True)
    ext = os.path.splitext(src)[1].lower() or '.png'
    with open(src, 'rb') as fi, open(f'{keep}/{n}{ext}', 'wb') as fo: fo.write(fi.read())
    save(img, f'{OUT}/{n}.png', PREVIEW)
    save(locked(img), f'{OUT}/locked/{n}.png')
    print('snapped', n, 'colours', len(img.getcolors(1 << 16)), 'source kept as', os.path.relpath(f'{keep}/{n}{ext}', REPO))

def check_painted(names):
    from PIL import ImageChops
    bad = []
    pal = set(scene_colours()); sep = {hx(c) for c in SEPIA}
    for n in names:
        img = Image.open(f'{OUT}/{n}.png')
        lk = Image.open(f'{OUT}/locked/{n}.png').convert('RGB')
        if ImageChops.difference(locked(img), lk).getbbox(): bad.append(f'{n}: locked mosaic is not made from the painting')
        if n in LEGACY: continue
        if img.size != (W, H) or img.mode != 'RGB': bad.append(f'{n}: {img.size} {img.mode}, want (320, 180) RGB'); continue
        cs = {c for _, c in img.getcolors(1 << 16) or []}
        allowed = sep if n.startswith('flash-') else pal
        off = cs - allowed
        if off: bad.append(f'{n}: {len(off)} colours off the {"sepia ramp" if n.startswith("flash-") else "scene palette"}')
        if len(cs) > MAX_COLOURS: bad.append(f'{n}: {len(cs)} colours, at most {MAX_COLOURS}')
    return bad

SCENES = {
    'flash-mabel': flash_mabel,
    'flash-jordan': flash_jordan,
    'flash-elena': flash_elena,
    'flash-tommy': flash_tommy,
    'flash-marcus': flash_marcus,
    'flash-priya': flash_priya,
    'place-mabel': place_mabel,
    'place-holt': place_holt,
    'place-elena': place_elena,
    'place-tommy': place_tommy,
    'place-marcus': place_marcus,
    'place-priya': place_priya,
    'place-jordan': place_jordan,
    'home-mabel': home_mabel,
    'home-jordan': home_jordan,
    'home-elena': home_elena,
    'home-tommy': home_tommy,
    'home-marcus': home_marcus,
    'home-priya': home_priya,
    'crew-together': crew_together,
}

def paint(names, out):
    for n in names:
        if n in PAINTED:
            print('kept', n)
            continue
        img = SCENES[n]()
        save(img, f'{out}/{n}.png', PREVIEW)
        save(locked(img), f'{out}/locked/{n}.png')
        print('painted', n)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--from' in sys.argv:
        if len(args) != 2: sys.exit('usage: social_scenes.py --from PAINTING.png SCENE-ID')
        from_painting(args[0], args[1]); sys.exit(0)
    names = args or list(SCENES)
    if '--check' in sys.argv:
        from PIL import ImageChops
        pbad = check_painted([n for n in names if n in PAINTED])
        if pbad: print('painted:', '; '.join(pbad)); sys.exit(1)
        names = [n for n in names if n not in PAINTED]
        with tempfile.TemporaryDirectory() as td:
            PREVIEW = None
            paint(names, td)
            bad = []
            for n in names:
                for f in (f'{n}.png', f'locked/{n}.png'):
                    a = Image.open(f'{OUT}/{f}').convert('RGB'); b = Image.open(f'{td}/{f}').convert('RGB')
                    if a.size != b.size or ImageChops.difference(a, b).getbbox(): bad.append(f)
            if bad: print('differs:', ' '.join(bad)); sys.exit(1)
            print('ok', len(names))
    else:
        paint(names, OUT)
