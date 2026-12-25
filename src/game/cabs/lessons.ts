/**
 * Being shown how to play. One step at a time, in the real game, and it waits until you've done the thing. Nothing you
 * do in here can go wrong: if a run ends, the step sets itself up again.
 *
 * A step is one thing to do and one sentence or two about it. If it needs more than that, it's two steps.
 */
import { bare, spot, type Plot } from "./plot";
import { type Bowl } from "./bowl";
import { type Catch, makeBoard } from "./catch";
import { type Delay, settle } from "./delay";
import { type Fish } from "./fish";
import { type Golf, HOLES } from "./golf";
import { H, W } from "./hordeDraw";
import { take } from "./hordeGuns";
import { type Horde, make, send } from "./hordePlay";
import { WALL_GUNS } from "./hordeWorld";
import type { Fresh, Lesson } from "./kit";
import { type Load } from "./load";
import { N } from "../loadRules";
import { PUFF, type Pebble } from "./pebble";
import { BAND, type Phys, board } from "./phys";
import { type Rods } from "./rods";

type Box = [number, number, number, number];

// -- Rods -------------------------------------------------------------------------------------------------------------
const bank = (k: number): Box => [14 + k * 40, 44, 34, 104];
/** The same boron every time in here: critical with D a bit past half way. */
const plain = (s: Rods) => { s.boron = 0; s.guess = { bank: 3, at: 120 }; };
const RODS: Lesson<Rods>[] = [
  { read: true, set: plain, at: () => [12, 22, 160, 128], say: "Four banks of rods, and they soak up neutrons. Pull them out in order and the reactor wakes up. Your job's to stop it just where it's critical." },
  { set: plain, at: () => bank(0), say: "Hold up, or W, to pull bank A. The number under it is how far out it's come.", touch: "Hold the top half of bank A to pull it. The number under it is how far out it's come.", done: (s) => s.steps[0] >= 80 },
  { set: (s) => { plain(s); s.steps = [196, 0, 0, 0]; }, at: (s) => bank(s.pick), say: "Keep holding. When one's all the way out, it moves on to the next by itself.", touch: "When A's all the way out, hold the top half of B.", done: (s) => s.steps[1] >= 40 },
  { set: (s) => { plain(s); s.steps = [228, 228, 228, 40]; s.pick = 3; s.n = 9; }, at: (s) => [132, 50 + 92 * (1 - s.guess.at / 228) - 5, 40, 12], say: "I've done B and C. That yellow mark's our estimate of where it goes critical. Pull D up to it, and let go.", done: (s) => s.steps[3] >= 112 },
  { set: (s) => { plain(s); if (s.steps[3] < 104 || s.steps[3] > 132) { s.steps = [228, 228, 228, 112]; s.n = 30; } s.pick = 3; s.hold = 0; }, at: () => [202, 18, 96, 52], say: "Now watch the needle. It lags, so pull a little, wait, and pull a little more until it's in the green.", done: (s) => s.hold > 0.6 },
  { set: (s) => { plain(s); s.pick = 3; if (s.sur < 0.2) { s.steps = [228, 228, 228, 136]; s.n = 40; } }, at: () => [200, 86, 100, 14], say: "That's critical, and rising slowly. Hold it in the green. If it creeps up at the red, put a little back.", done: (s) => s.hold >= 4 },
  { read: true, at: () => [202, 18, 96, 52], say: "Ten seconds of that and you've done it. It goes critical somewhere different every time, and in the red, the trip puts every rod in." },
];

// -- Load -------------------------------------------------------------------------------------------------------------
const cell = (r: number, c: number): Box => [40 + c * 40, 30 + r * 33, 37, 30];
/** One turn, set out so there's one thing to see in it. */
function table(s: Load, hot: number[], ask: Load["ask"][number], next: Load["ask"][number], leak = -1): void {
  s.cells = Array.from({ length: N * N }, (_, k) => ({ p: hot.includes(k) ? 2 : [5, 6, 9, 10].includes(k) ? 1 : 0, xe: 0, leak: k === leak ? 3 : 0 }));
  s.ask = s.ask.map((q, k) => (k === 0 ? ask : k === 1 ? next : q)); s.turn = 0; s.phase = "choose"; s.act = null; s.out = null; s.wait = 0; s.was = null; s.undo = 1; s.caught = 0; s.warm = 0; s.sel = null;
}
const LOAD: Lesson<Load>[] = [
  { read: true, set: (s) => table(s, [4, 5, 6, 7], [{ axis: "row", i: 1 }], [{ axis: "col", i: 1 }]), at: () => [36, 26, 164, 136], say: "This is a core, looking down on it. The number on each one is how hot it's running. If any of them gets to 4, you've lost it." },
  { read: true, at: () => [208, 70, 92, 32], say: "The town wants power, and it says here where from. Everything on that row or column gets one hotter, every turn." },
  { read: true, at: () => cell(1, 1), say: "It wants row 2. That's at 2 already, so it'd go to 3 all the way along. You get one move first." },
  { at: () => [8, 63, 26, 30], say: "Press the 2 beside that row. Rods go in along it, and it comes down instead of going up.", touch: "Tap the 2 beside that row. Rods go in along it, and it comes down instead of going up.", done: (s) => s.phase === "rest" || (s.phase === "choose" && s.turn > 0) },
  { read: true, set: (s) => { s.phase = "choose"; }, at: () => [208, 126, 100, 32], say: "This is what it wants after that. Where this turn's line and the next one cross gets it twice, so look there first." },
  { set: (s) => table(s, [], [{ axis: "col", i: 3 }], [{ axis: "row", i: 0 }], 9), at: () => cell(2, 1), say: "The white drop's a leak. It waits three turns and then you've lost, wherever it is. Press it to fix it.", touch: "The white drop's a leak. It waits three turns and then you've lost, wherever it is. Tap it to fix it.", done: (s) => s.caught > 0 },
  { read: true, say: "Fixing one's your move for that turn, so do it when the core's cool. Eight turns, and you can take one move back." },
];

// -- Phys -------------------------------------------------------------------------------------------------------------
const quiet = (s: Phys) => { s.bt = Math.max(1.6, Math.min(s.bt, 2)); s.bad = 0; };
const PHYS: Lesson<Phys>[] = [
  { read: true, set: (s) => { s.bt = 1.6; s.cell.insert = 0.5; }, at: () => [10, 18, 148, 148], say: "One pin of fuel in its water, and the neutrons going round it. k is how many you get back for each one you had. At 1, it keeps itself going." },
  { set: (s) => { s.cell.insert = 0.55; }, keep: quiet, at: () => [26, 18, 116, 60], say: "Hold up, or W, to lift the rods out. They stop eating neutrons, and k goes over 1.", touch: "Drag up on the picture to lift the rods out. They stop eating neutrons, and k goes over 1.", done: (s) => s.cell.insert < 0.25 && s.k > 1.07 },
  { set: (s) => { s.hold = 0; }, keep: quiet, at: () => [182, 40, 130, 84], say: "Now put them back in until the line's in the green, and hold it there.", done: (s) => s.hold > 3 },
  { read: true, say: "Then things go wrong: xenon, hot fuel, steam. If k drops, rods out. If it climbs, rods in. Ten seconds in the green does it." },
  { set: (s) => { board(s, "core"); s.bt = 1.6; s.ev = 1; s.slab.xeL = 0.8; s.says.length = 0; }, keep: (s) => { s.bt = 2; s.ev = 1; s.bad = 0; }, at: (s) => [16 + s.slab.absorber * 288 - 8, 24, 16, 102], say: "Second board. Now it's the whole core, and it's making more on one side. Move this toward the side with too much.", done: (s) => s.hold > 2.5 && Math.abs(s.lean) < BAND.core },
  { set: (s) => { board(s, "mc"); s.bt = 1.6; s.cell.insert = 0.75; s.at = 0.75; s.says.length = 0; }, keep: (s) => { s.bt = 2; s.fired = 0; }, at: () => [184, 126, 124, 26], say: "Last board. You can't watch k any more, you have to count it. Press Fire to send out 240 neutrons.", done: (s) => s.gens.length > 0 },
  { set: (s) => { if (!s.gens.length) { s.gens = [0.86]; s.at = s.cell.insert; } }, keep: (s) => { s.bt = 2; s.fired = 0; }, at: () => [184, 24, 124, 96], say: "Each dot's a count. You want them on the green line. Under it, rods out a bit. Over it, rods in. Then fire again.", done: (s) => s.gens.length > 0 && Math.abs(s.gens[s.gens.length - 1] - 1) < 0.1 },
  { read: true, at: () => [184, 24, 124, 96], say: "One dot could be luck. Fire a few in the same place, and when they agree, that's your answer. You get eighteen." },
];

// -- Pebble -----------------------------------------------------------------------------------------------------------
const PEBBLE: Lesson<Pebble>[] = [
  { read: true, at: () => [26, 30, 242, 142], say: "The fuel here's in balls, and they roll down through each other. The middle of the bed is where the neutrons are, so that's where you want one to finish." },
  { keep: (s) => { while (s.hand.length < 4) s.hand.push({ pass: 0, hot: 0 }); s.most = 1.2; }, at: (s) => [s.gateX, 14, s.gateW, 18], say: "Point to line it up. Press when the gate slides open under it.", touch: "Tap when the gate slides open under it. It goes where you tap.", done: (s) => s.balls.some((b) => b.lift < 0 && b.y > 36 && b.x > s.gateX - 30 && Math.abs(b.vx) < 90) },
  { keep: (s) => { while (s.hand.length < 4) s.hand.push({ pass: 0, hot: 0 }); s.most = 1.2; }, at: (s) => (s.at ? [s.at.x - 9, s.at.y - 9, 18, 18] : null), say: "Drop another, and hold while it's falling. That's helium, and it blows it toward where you're pointing.", done: (s) => !!s.at && s.at.gas < s.most - 0.35 },
  { set: (s) => { s.core = 0; }, keep: (s) => { while (s.hand.length < 4) s.hand.push({ pass: 0, hot: 0 }); s.most = 1.2; }, at: () => [130, 152, 34, 22], say: "Now get one into the 8. If it's close, it comes back up the tube and you get to try it again.", done: (s) => s.core > 0 },
  { read: true, set: (s) => { s.most = PUFF[0]; }, say: "In a real go there's a lot less helium than that. Save it for the last few bounces, because the early ones will only undo it." },
];

// -- Fish -------------------------------------------------------------------------------------------------------------
const out = (s: Fish, phase: Fish["phase"]) => { s.phase = phase; s.wait = 0; s.casts = 0; s.kind = 2; s.power = 0.5; s.bx = 190; s.by = 78; s.near = 2.6; s.nibbles = [1.1]; };
const hook = (s: Fish) => { out(s, "reel"); s.far = 190; s.start = 190; s.tight = 0.3; s.running = 0; s.rest = 1.6; s.tired = 0; s.inch = 9; s.by = 90; };
const FISH: Lesson<Fish>[] = [
  { keep: (s) => { s.casts = 0; }, at: () => [44, 12, 52, 64], say: "Hold to wind up, and let go to cast. Further out they're bigger, and they fight harder.", done: (s) => s.phase === "fly" },
  { keep: (s) => { s.casts = 0; if (s.phase === "lost" && s.wait > 1) out(s, "wait"); if (s.phase === "wait" && !s.kind) s.kind = 2; }, set: (s) => { if (s.phase !== "fly" && s.phase !== "wait") out(s, "wait"); }, at: (s) => [s.bx - 9, 66, 18, 18], say: "Watch the float. A twitch is only a nibble. When it goes right under, press.", done: (s) => s.phase === "reel" },
  { set: hook, keep: (s) => { s.casts = 0; if (s.phase === "lost" && s.wait > 1) hook(s); }, at: () => [140, 4, 132, 16], say: "It's on. Hold to pull it in. When it runs, let go, or this bar fills up and the line breaks.", done: (s) => s.phase === "land" },
  { read: true, say: "You get six casts. The big ones count for two, so it's worth a long cast if you can hold on to what you get." },
];

// -- Bowl -------------------------------------------------------------------------------------------------------------
const BOWL: Lesson<Bowl>[] = [
  { at: (s) => [160 + s.x * 118 - 16, 130, 32, 34], say: "Point along the line to pick your spot, and press.", touch: "Tap where along the line you want to stand.", done: (s) => s.phase === "aim" },
  { set: (s) => { s.phase = "aim"; s.x = 0; s.clock = 0; }, at: () => [124, 58, 72, 46], say: "The arrow swings on its own. Press when it's pointing just to one side of the front pin.", done: (s) => s.phase === "power" },
  { set: (s) => { s.phase = "power"; s.x = 0; s.angle = 0.012; s.clock = 0; }, at: () => [286, 50, 18, 104], say: "Now how hard. Press while the marker's in the green, and it goes where you aimed.", done: (s) => s.phase === "roll" },
  { say: "That's all you do. The pins do the rest.", keep: (s) => { if (s.frames.length > 1) s.frames = [[]]; }, done: (s) => s.phase === "sweep" },
  { read: true, say: "Three frames, two balls each. All ten with the first ball's a strike, and your next two balls count twice. That's where the points are." },
];

// -- Golf, Catch and Plot: these only want a minute -------------------------------------------------------------------
const GOLF: Lesson<Golf>[] = [
  { keep: (s) => { s.intro = 0; }, at: (s) => [HOLES[s.at].cup[0] - 8, HOLES[s.at].cup[1] - 34, 28, 40], say: "That's the hole. Point at it, hold to wind up, and let go. The ring round the ball's how hard.", done: (s) => s.phase === "roll" },
  { keep: (s) => { if (s.strokes > 5) s.strokes = 2; }, at: (s) => (s.phase === "aim" ? [s.x - 8, s.y - 8, 16, 16] : null), say: "Go on until it's in. It has to be going slowly enough to drop.", done: (s) => s.phase === "sunk" },
  { read: true, say: "Five holes. You can bounce it off the walls, and you'll need to. Ten points for par, and one off for every stroke over." },
];
const only = (s: Catch, kind: Parameters<typeof makeBoard>[0], clean: boolean) => { s.deck = [makeBoard(kind, clean, s.rnd), ...s.deck.slice(1)]; s.at = 0; s.slide = 1; s.caught = 0; s.busy = 0; s.stamp = null; s.away = null; };
const CATCH: Lesson<Catch>[] = [
  { read: true, set: (s) => { only(s, "valve", false); s.clock = 44; }, at: () => [36, 20, 248, 20], say: "The rule for the board's along the top. It's the same for every one of them, and one of them might not be keeping to it." },
  { keep: (s) => { s.clock = 44; if (s.at > 0) only(s, "valve", false); }, at: (s, t) => { const q = t > 7 ? s.deck[0].items.find((k) => k.odd) : null; return q ? [q.x, q.y, q.w, q.h] : null; }, say: "Find the valve that isn't shut, and press it.", touch: "Find the valve that isn't shut, and tap it.", done: (s) => s.caught > 0 },
  { set: (s) => only(s, "tag", true), keep: (s) => { s.clock = 44; if (s.at > 0) only(s, "tag", true); }, say: "Now this one. They've all got names, so there's nothing wrong with it. Say so, with Space or the button.", touch: "Now this one. They've all got names, so there's nothing wrong with it. Say so, with the button.", done: (s) => s.caught > 0 },
  { read: true, say: "Five boards, and a clock. A wrong press takes four seconds off it, so look first. One or two of them will be fine." },
];
const row = (n: number): Box => { const [x, y] = spot(n); return [x - 22, y - 16, 44, 30]; };
const calmBed = (s: Plot) => { s.clock = 40; s.pests = 0; };
const PLOT: Lesson<Plot>[] = [
  { keep: calmBed, at: () => row(4), say: "Press a bed, and your hand goes over and does whatever it needs. This one wants a seed.", touch: "Tap a bed, and your hand goes over and does whatever it needs. This one wants a seed.", done: (s) => s.beds.some((b) => b.stage === "sown") },
  { keep: calmBed, at: (s) => row(Math.max(0, s.beds.findIndex((b) => b.stage === "sown"))), say: "Same again, to water it. It won't grow dry.", done: (s) => s.beds.some((b) => b.stage === "growing") },
  { set: (s) => { s.beds[4] = { ...bare(), stage: "ripe", crop: 1, grow: 1, wet: 1 }; }, keep: (s) => { calmBed(s); if (s.beds[4].stage === "gone" || s.beds[4].stage === "bare") s.beds[4] = { ...bare(), stage: "ripe", crop: 1, grow: 1, wet: 1 }; }, at: () => row(4), say: "That one's ripe. Pick it, before it goes over.", done: (s) => s.cut > 0 },
  { set: (s) => { s.beds[4] = { ...bare(), stage: "growing", crop: 2, grow: 0.7, wet: 1, bug: 0.01 }; }, keep: (s) => { calmBed(s); if (s.beds[4].bug > 3) s.beds[4].bug = 1.2; }, at: () => row(4), say: "A beetle. Shoo it off, or it'll have the lot.", done: (s) => s.beds[4].bug === 0 },
  { set: (s) => { s.can = 0; }, keep: calmBed, at: () => [20, 84, 44, 54], say: "And the can runs out. Fill it at the barrel when you've a second.", done: (s) => s.can > 0 },
];

// -- Horde ------------------------------------------------------------------------------------------------------------
const seen = (s: Horde, x: number, y: number, w: number, h: number): Box | null => { const b: Box = [x - Math.round(s.cam[0]), y - Math.round(s.cam[1]), w, h]; return b[0] > W - 6 || b[1] > H - 6 || b[0] + b[2] < 6 || b[1] + b[3] < 6 ? null : b; };
/** Nobody comes unless a step sends them, and nobody dies of learning. */
const alone = (s: Horde) => { s.due = 1; s.wait = 9; s.quiet = 0; s.round = 1; s.hp = s.most; s.dogs = false; s.drops = []; s.banner = 0; };
const put = (s: Horde, n: number, far: number) => {
  s.zeds = [];
  for (let k = 0; k < n; k++) { send(s, false); const z = s.zeds[s.zeds.length - 1]; if (!z) return; z.gap = -1; z.enter = 0; z.kind = "wander"; z.crawl = false; z.v = 17; z.hp = z.full = 3; z.x = s.x + far + (k % 3) * 9 - 9; z.y = s.y + Math.floor(k / 3) * 9; z.px = z.x; z.py = z.y; }
};
const mid = (s: Horde) => { s.x = s.arena.start.x; s.y = s.arena.start.y + 6; };
const HORDE: Lesson<Horde>[] = [
  { keep: (s) => { alone(s); s.zeds = []; }, set: (s) => { s.told.x = false; s.opened = 0; }, say: "WASD or the arrows to walk. Have a wander, nobody's here yet.", touch: "The round pad's for walking. Have a wander, nobody's here yet.", done: (s) => Math.hypot(s.x - s.arena.start.x, s.y - s.arena.start.y) > 58 },
  { set: (s) => { mid(s); put(s, 1, 92); s.kills = 0; }, keep: (s) => { alone(s); if (!s.zeds.length && !s.kills) put(s, 1, 92); }, at: (s) => (s.zeds[0] ? seen(s, s.zeds[0].x - 9, s.zeds[0].y - 44, 18, 46) : null), say: "There's one. Point at it with the mouse and hold to fire. What's in the gun is bottom left, and R loads it.", touch: "There's one. You aim and fire by yourself, so all you do is keep away from it. What's in the gun is bottom left.", done: (s) => s.kills > 0 },
  { set: (s) => { mid(s); put(s, 6, 88); s.bombs = 3; s.blasts = []; s.thrown = []; }, keep: (s) => { alone(s); if (!s.bombs && !s.thrown.length) s.bombs = 2; if (!s.zeds.length && !s.blasts.length) put(s, 6, 88); }, at: (s) => (s.zeds[0] ? seen(s, s.zeds[0].x - 14, s.zeds[0].y - 44, 36, 56) : null), say: "That's a crowd. G throws a grenade where you're pointing, and so does the right button. You get two more every round.", touch: "That's a crowd. Press Grenade, and it goes to the nearest. You get two more every round.", done: (s) => s.blasts.length > 0 },
  { read: true, set: (s) => { s.zeds = []; }, say: "That's all you need for One night. Endless is the same, and everything in it costs points. You get those for hitting things." },
  { set: (s) => { mid(s); s.zeds = []; s.points = 500; s.guns = [take("pistol")]; s.at = 0; }, keep: (s) => { alone(s); s.points = Math.max(200, s.points); }, at: (s) => seen(s, WALL_GUNS[0].x - 20, WALL_GUNS[0].y - 10, 40, 22), say: "A gun with chalk round it is for sale. Stand under this rifle and press E.", touch: "A gun with chalk round it is for sale. Stand under this rifle, and a button comes up.", done: (s) => s.guns.some((g) => g.id === "bolt") },
  { set: (s) => { mid(s); s.points = 750; s.opened = 0; }, keep: (s) => { alone(s); s.points = Math.max(750, s.points); }, at: (s) => { const d = s.doors[1]; return d.open ? null : seen(s, d.pile.x, d.pile.y - 22, d.pile.w, d.pile.h + 24); }, say: "Doors too. Walk down to that pile, and press E to clear it.", touch: "Doors too. Walk down to that pile, and press the button to clear it.", done: (s) => s.opened > 0 },
  { set: (s) => { const g = s.gaps[1]; g.boards = 1; s.x = g.x; s.y = g.y - 20; }, keep: (s) => { alone(s); }, at: (s) => seen(s, s.gaps[1].x - 22, s.gaps[1].y - 14, 44, 30), say: "This is how they get in. Stand by it and hold E to put the boards back. It pays, a bit.", touch: "This is how they get in. Stand by it and hold the button to put the boards back. It pays, a bit.", done: (s) => s.gaps[1].boards >= 3 },
  { read: true, set: (s) => { s.t = Math.floor(s.t) + 0.6; s.points = 500; }, at: () => [W - 66, 18, 62, 54], say: "The green light on the map is the lock board. Put the power on there, and the reactor hall opens. The big gun's in it." },
  { read: true, say: "Every fifth round's dogs. They're quick, and boards don't stop them. The last one always drops ammo for everything you've got." },
];

// -- Delay ------------------------------------------------------------------------------------------------------------
const DELAY: Lesson<Delay>[] = [
  { read: true, at: () => [38, 146, 244, 28], say: "This bar's the whole game. At zero it's steady. In the green it climbs slowly enough to live with. At a dollar it doesn't wait for you." },
  { set: (s) => settle(s, 0.34), at: () => [146, 20, 24, 120], say: "S lets the rod out, and the bar goes up. Let it out until you're in the green.", touch: "Drag up on the picture to let the rod out, and the bar goes up. Get it in the green.", done: (s) => s.good && s.hold > 0.5 },
  { keep: (s) => { if (s.n > 7) s.n = 7; }, at: () => [38, 146, 244, 28], say: "Leave it there. It's climbing, and it's allowed to. The colored ones in the core are the slow neutrons, and they're what gives you time.", done: (s) => s.hold > 5 },
  { set: (s) => { s.n = 2; s.insert = Math.min(0.6, s.insert + 0.26); s.told = "Bank drop"; s.tell = 1.6; s.hold = 0; s.cues.push("tock"); }, keep: (s) => { if (s.n > 7) s.n = 7; if (s.n < 0.5) s.n = 0.5; }, at: () => [38, 146, 244, 28], say: "A bank dropped in. That's the rod further in than you left it. Let it out again, back to the green.", done: (s) => s.hold > 2 },
  { set: (s) => { s.n = 2; s.insert = 0.07; s.told = "Rod out"; s.tell = 1.6; s.hold = 0; s.cues.push("tock"); }, keep: (s) => { if (s.n > 7) s.n = 7; }, at: () => [38, 146, 244, 28], say: "And that's one going the other way. W puts it in. Don't hang about on this one.", touch: "And that's one going the other way. Drag down to put it in. Don't hang about on this one.", done: (s) => s.dollars < 0.62 && s.hold > 2 },
  { read: true, say: "The real one does all of that, with xenon in the middle, and then does it again. Eighteen seconds in the green and it's yours." },
];

export const LESSONS = {
  rods: { steps: RODS }, load: { steps: LOAD }, phys: { steps: PHYS }, pebble: { steps: PEBBLE }, fish: { steps: FISH }, bowl: { steps: BOWL }, golf: { steps: GOLF }, catch: { steps: CATCH }, plot: { steps: PLOT }, delay: { steps: DELAY },
  horde: { steps: HORDE, fresh: (o: Fresh) => make({ level: 1, rnd: o.rnd, mode: "endless" as const }) },
};
