import {chromium} from "/opt/npm-tools/node_modules/playwright/index.mjs";
const CARD={pwr:/^PWR/,bwr:/^BWR/,pebble:/^Pebble/,msr:/^MSR/};
const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]});
for(const [w,h] of [[1440,900],[390,844]]){const p=await (await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2})).newPage();const e=[];p.on("pageerror",x=>e.push(x.message));const g=i=>p.getByTestId(i),c=async i=>{if(await g(i).count())await g(i).first().click()};
await p.goto("http://127.0.0.1:8106/");await p.waitForTimeout(900);await c("boot-log");await g("new-shift").click();await c("wipe-confirm-yes");await g("setup-continue").click();await g("desktop").waitFor();await p.getByRole("button",{name:/Start shift/}).first().click();await p.waitForTimeout(1200);await p.getByText(/engineer/i).last().click({timeout:2500}).catch(()=>{});await p.waitForTimeout(500);if(!(await g("reactor-builder").count()))await p.mouse.click(815,370);await g("reactor-builder").waitFor();
await g("builder-continue").first().click();await p.waitForTimeout(300);
for(const k of ["bwr","pebble","msr","pwr"]){await p.locator("[data-testid=reactor-builder] button",{has:p.locator("img"),hasText:CARD[k]}).first().click();await p.waitForTimeout(200);await g("builder-continue").first().click();const t=Date.now();await p.waitForFunction(()=>{const c=document.querySelector("[data-testid=scale3d-core]");return c&&c.clientWidth>0&&c.width>10},null,{timeout:30000});await p.waitForTimeout(3000);
const cards=g("scale3d-rod").locator("xpath=ancestor::div[contains(@class,'grid-cols-3')]");await cards.evaluate(e=>e.scrollIntoView({block:"center"}));await p.waitForTimeout(500);await cards.screenshot({path:`/tmp/promo/k-${w}-${k}.png`});
console.log(w,k,(await cards.innerText()).replace(/\n+/g," | "));await p.getByRole("button",{name:/^Back$/}).first().click();await p.waitForTimeout(300)}
console.log(w,"errors",e.length,e[0]||"");await p.context().close()}
await b.close();
