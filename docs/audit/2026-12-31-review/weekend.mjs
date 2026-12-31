/** The weekend, from the question to the last button. Every line of it is on the screen, and the button never moves. */
export const playWeekend = async ({ page, phone, id, tap, ok, shot, wide, wait }, how, label, pick = (k) => k % 2) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // the words are there at once, so one press is one line
  await id("weekend-ask").waitFor({ timeout: 8000 });
  await wait(500);
  await shot(`${label}-ask`);
  await wide(`${label} ask`);
  if (how === "stay") {
    await tap("weekend-stay");
    await wait(200);
    await shot(`${label}-home`);
    await wide(`${label} home`);
    await tap("weekend-done");
    await page.emulateMedia({ reducedMotion: null });
    return;
  }
  await tap("weekend-go");
  await wait(700);
  let foot = null, most = 0;
  const tops = new Set();
  for (let k = 0; k < 60; k++) {
    if (await id("weekend-say-0").count()) {
      await shot(`${label}-say-${k}`);
      await tap(`weekend-say-${pick(k)}`);
      continue;
    }
    await id("weekend-text").waitFor({ timeout: 4000 });
    const fit = await page.evaluate(() => {
      const p = document.querySelector("[data-testid=weekend-scene] .paper").getBoundingClientRect(), b = document.querySelector("[data-testid=weekend-next],[data-testid=weekend-done]").getBoundingClientRect(), t = document.querySelector("[data-testid=weekend-text]");
      return { top: Math.round(p.top), bottom: Math.round(p.bottom), h: innerHeight, y: Math.round(b.top), px: t.getBoundingClientRect().height, text: t.innerText };
    });
    ok(`${label} line ${k} on the screen`, fit.top >= 0 && fit.bottom <= fit.h + 1 && fit.text.length > 1, JSON.stringify(fit));
    if (foot !== null && Math.abs(foot - fit.y) > 1) ok(`${label} the button stays put`, false, `${foot} to ${fit.y}: ${fit.text.length} letters. ${fit.text}`);
    foot = fit.y; tops.add(fit.top);
    if (fit.px > most) { most = fit.px; await shot(`${label}-line-${k}`); }
    const last = await id("weekend-done").count();
    const btn = id(last ? "weekend-done" : "weekend-next").first();
    if (phone) await btn.tap(); else await btn.click();
    await wait(60);
    if (last) break;
  }
  if (tops.size > 1) console.log(`${label}: the box is ${[...tops].join(" or ")} from the top`);
  ok(`${label} ends`, !(await id("weekend-scene").count()));
  await page.emulateMedia({ reducedMotion: null });
};
