// Real clicks: a new game for each reactor, every builder step, sign, then the cold open. Prints every line of text.
import {chromium} from "/opt/npm-tools/node_modules/playwright/index.mjs";
const U="http://127.0.0.1:8093/";const CARD={pwr:/^PWR/,bwr:/^BWR/,pebble:/^Pebble/,msr:/^MSR/};
const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]});
for(const k of ["pwr","bwr","pebble","msr"]){
 const c=await b.newContext({viewport:{width:1280,height:720}}),p=await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(e.message));
 const g=i=>p.getByTestId(i),click=async i=>{if(await g(i).count())await g(i).first().click()};
 await p.goto(U);await p.waitForTimeout(900);await click("boot-log");await g("new-shift").click();await click("wipe-confirm-yes");await g("setup-continue").click();await g("desktop").waitFor();
 await g("icon-design").first().click();await g("reactor-builder").waitFor();
 for(let i=0;i<8;i++){
  if(i===1){await p.locator("[data-testid=reactor-builder] button",{has:p.locator("img"),hasText:CARD[k]}).first().click();}
  await p.waitForTimeout(i===1?7000:3500);
  const t=(await g("reactor-builder").innerText()).replace(/\n+/g," | ");
  console.log(`\n== ${k} step ${i}: ${t.slice(0,1500)}`);
  await p.screenshot({path:`/tmp/chk/shots/b-${k}-${i}.png`});
  const sign=p.getByRole("button",{name:/Sign the unit/i});
  if(await sign.count()){await sign.click();break}
  if(!(await g("builder-continue").count()))break;
  await g("builder-continue").first().click();
 }
 await p.waitForTimeout(1500);await p.screenshot({path:`/tmp/chk/shots/b-${k}-signed.png`});
 console.log(`\n== ${k} after sign: mode ${await p.evaluate(()=>__controlsTest.getMode())} ${(await p.locator("body").innerText()).replace(/\n+/g," | ").slice(0,900)}`);
 console.log("errors",errs.length);await c.close()}
await b.close();
