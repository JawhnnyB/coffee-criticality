import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
const b = await chromium.launch({ args: ["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"] });
for (const [w,h] of [[1280,800],[390,844]]) {
  const phone=w<720; const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:phone,isMobile:phone}); const page=await ctx.newPage(); const id=(t)=>page.getByTestId(t); const er=[]; page.on("pageerror",e=>er.push(e.message));
  await page.goto("http://127.0.0.1:8131/"); await page.waitForTimeout(700);
  await page.evaluate(()=>localStorage.setItem("cc.profile",JSON.stringify({desk:{early:true}}))); await page.reload(); await page.waitForTimeout(1000);
  if (await id("boot-log").count()) await id("boot-log").click();
  await id("menu-desk").click(); await id("desktop").waitFor();
  await (phone ? page.getByRole("button",{name:/Academy/}) : id("icon-academy")).first().click(); await id("academy-stage").waitFor(); if(!phone && await id("max-academy").count()) await id("max-academy").click();
  let seen=0, bad=[];
  for (let p=0;p<16;p++) {
    await page.waitForTimeout(400);
    const n = await page.locator("details[data-testid^=desk-]").count();
    for (let i=0;i<n;i++) { const d=page.locator("details[data-testid^=desk-]").nth(i); const t=await d.getAttribute("data-testid"); await d.locator("summary").first().click(); await page.waitForTimeout(t.match(/k∞/)?1500:350); seen++; const o=await d.evaluate(e=>e.scrollWidth-e.clientWidth); if(o>1) bad.push([t,o]); if (["desk-k","desk-B²","desk-six","desk-k∞","desk-Σ_s1→2","desk-Fq","desk-νΣ_f","desk-MTC"].includes(t)) await d.screenshot({path:`/tmp/flow/bld2/ac-${w}-${seen}.png`}); await d.locator("summary").first().click(); }
    const next = page.getByRole("button",{name:/Next/}); if (!(await next.count()) || await next.first().isDisabled()) break; await next.first().click();
  }
  console.log(w,"lessons opened",seen,"overflow",JSON.stringify(bad),"errors",er.length,er.slice(0,3)); await ctx.close();
}
await b.close();
