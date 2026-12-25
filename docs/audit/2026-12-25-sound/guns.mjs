import { launch, open, cab, take } from "./rec.mjs"; const D = "/tmp/cabs/new";
const b = await launch(), page = await open(b), w = (ms) => page.waitForTimeout(ms), st = () => page.evaluate(() => { const s = window.__cab().s, a = window.__controlsTest.getAudio(); return `hp ${s.hp} dead ${s.dead} round ${s.round} gun ${s.guns[s.at].id} ${s.guns[s.at].ammo} bombs ${s.bombs} made ${a.made} song ${a.song}`; });
const say = async (n, q) => console.log(n.padEnd(30), "loudness", q.loudness, "peak", q.peak, "  ", await st());
await cab(page, "horde"); for (let i = 0; i < 300 && (await page.T("getAudio")).song !== "horde"; i++) await w(100);
await page.getByTestId("cab-mode-endless").click(); await w(800); const r = await page.getByTestId("cab-canvas").boundingBox(); await page.mouse.move(r.x + r.width * 0.7, r.y + r.height * 0.5);
await page.evaluate(() => { const s = window.__cab().s; s.hp = 99; s.most = 99; });
for (const [id, ms, bench] of [["pistol", 0], ["mp40", 1500], ["bolt", 0], ["carbine", 0], ["m16", 1200], ["ak", 1200], ["db", 0], ["steam", 0], ["pump", 0], ["lmg", 2500], ["lmg", 2500, true]]) { await page.evaluate(([id, bench]) => { const s = window.__cab().s; s.hp = 99; s.guns = [{ id, ammo: 60, spare: 200, bench: !!bench }]; s.at = 0; s.reload = 0; s.cool = 0; s.zeds.length = 0; }, [id, bench]); await w(300);
  await say(`${bench ? "uranium " : ""}${id}`, await take(page, `${D}/g-${id}${bench ? "-u" : ""}.wav`, 900, async () => { if (ms) { await page.mouse.down(); await w(ms); await page.mouse.up(); } else for (let k = 0; k < 3; k++) { await page.mouse.down(); await w(60); await page.mouse.up(); await w(900); } })); }
await say("grenade", await take(page, `${D}/bomb.wav`, 2500, async () => { await page.keyboard.press("KeyG"); }));
console.log("page errors", page.errs.length); await b.close();
