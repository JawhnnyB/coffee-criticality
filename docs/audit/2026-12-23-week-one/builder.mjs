import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
const KINDS = (process.env.KINDS ?? "pwr,bwr,pebble,msr").split(",");
const b = await chromium.launch({ args: ["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"] });
let bad = 0; const ok=(n,v,x="")=>{ if(!v) bad++; console.log(v?"PASS":"FAIL",n,x); };
for (const [w,h] of [[1280,720],[390,844]]) for (const kind of KINDS) {
  const phone = w<720; const ctx = await b.newContext({viewport:{width:w,height:h},hasTouch:phone,isMobile:phone}); const page = await ctx.newPage(); const id=(t)=>page.getByTestId(t); const er=[]; page.on("pageerror",e=>er.push(e.message));
  await page.goto("http://127.0.0.1:8131/"); await page.waitForTimeout(700);
  await page.evaluate(()=>localStorage.setItem("cc.profile",JSON.stringify({desk:{early:true}}))); await page.reload(); await page.waitForTimeout(1000);
  if (await id("boot-log").count()) await id("boot-log").click();
  await id("menu-desk").click(); await id("desktop").waitFor();
  await (phone ? page.getByRole("button",{name:"Reactor Design",exact:true}) : id("icon-design")).first().click(); await id("reactor-builder").waitFor();
  if (!phone) await id("max-design").click();
  const tag=`${w}-${kind}`; const shot=async(n)=>page.screenshot({path:`/tmp/flow/bld2/${tag}-${n}.png`});
  const measure=()=>page.evaluate(()=>{const s=document.querySelector("[data-testid=reactor-builder] > div"); return {scroll:s.scrollHeight, view:s.clientHeight, side:s.scrollWidth-s.clientWidth, words:s.innerText.split(/\s+/).length};});
  await page.waitForTimeout(1500);
  const names={pwr:"PWR",bwr:"BWR",pebble:"Pebble bed",msr:"Molten salt"};
  await page.getByRole("button",{name:new RegExp("^"+names[kind])}).first().click(); await page.waitForTimeout(700); await shot(1); console.log(tag,1,JSON.stringify(await measure()));
  await id("builder-continue").click(); await page.waitForTimeout(700); await shot(2); console.log(tag,2,JSON.stringify(await measure()));
  await id("builder-continue").click(); await page.waitForTimeout(1500); await shot(3); const m=await measure(); console.log(tag,3,JSON.stringify(m)); ok(tag+" nothing hangs off the side", m.side<=0);
  ok(tag+" Continue waits for a core that holds", await id("builder-continue").isDisabled(), await id("builder-why").innerText());
  await id("knob").focus(); let n=0; while (await id("builder-continue").isDisabled() && n<9) { await page.keyboard.press("ArrowRight"); n++; await page.waitForTimeout(80);} if (await id("builder-continue").isDisabled()) { for(let i=0;i<9;i++){await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(60); if(!(await id("builder-continue").isDisabled())) break;} }
  ok(tag+" the slider finds it", !(await id("builder-continue").isDisabled()), (await id("hold-k").innerText()).replace(/\n/g," "));
  const pages=Math.ceil(m.scroll/m.view); for(let q=0;q<pages;q++){ await page.evaluate((y)=>document.querySelector("[data-testid=reactor-builder] > div").scrollTo(0,y), q*m.view*0.95); await page.waitForTimeout(350); await shot("3-"+q);} 
  await id("builder-continue").click(); await page.waitForTimeout(900); await shot(4); console.log(tag,4,(await id("signed-k").innerText()));
  await id("builder-sign").click(); await page.waitForTimeout(1500); await shot(5); ok(tag+" signed: the design page opens", await id("design-edit").count()===1, (await id("hold-k").innerText()).replace(/\n/g," "));
  ok(tag+" no errors", er.length===0, er.join("|")); await ctx.close();
}
await b.close(); console.log("bad",bad);
