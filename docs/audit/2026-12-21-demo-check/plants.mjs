import {chromium} from "/opt/npm-tools/node_modules/playwright/index.mjs";
const U="http://127.0.0.1:8093/",S="/tmp/chk/shots/";const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]});
const CARD={pwr:/^PWR/,bwr:/^BWR/,pebble:/^Pebble/,msr:/^MSR/};
for(const k of ["pebble","msr","bwr"]){
 const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();const errs=[];p.on("pageerror",e=>errs.push(e.message));const g=i=>p.getByTestId(i),click=async i=>{if(await g(i).count())await g(i).first().click()};
 const T=(f,...a)=>p.evaluate(([f,a])=>window.__controlsTest[f](...a),[f,a]);const txt=()=>p.locator("body").innerText().then(t=>t.replace(/\n+/g," | "));
 const chip=()=>p.evaluate(()=>[...document.querySelectorAll(".pixel-chip")].map(e=>(e.textContent||"").replace(/\s+/g," ").trim()).filter(Boolean).join(" ; "));
 await p.goto(U);await p.waitForTimeout(900);await click("boot-log");await g("new-shift").click();await click("wipe-confirm-yes");await g("setup-continue").click();await g("desktop").waitFor();
 await g("icon-design").first().click();await g("reactor-builder").waitFor();await g("builder-continue").first().click();await p.waitForTimeout(500);
 await p.locator("[data-testid=reactor-builder] button",{has:p.locator("img"),hasText:CARD[k]}).first().click();await p.waitForTimeout(500);
 await g("builder-continue").first().click();await p.waitForTimeout(400);await g("builder-continue").first().click();await p.waitForTimeout(600);
 const sl=p.locator("[data-testid=reactor-builder] input[type=range]").first();const lab=()=>p.locator("[data-testid=reactor-builder] label").first().innerText();
 const before=await lab();await sl.focus();await p.keyboard.press("ArrowLeft");await p.waitForTimeout(200);console.log(k,"ΔT slider max",await sl.getAttribute("max"),"| before:",before.trim(),"| one key left:",(await lab()).trim());
 if(k!=="pebble"){}else await p.screenshot({path:S+"pebble-slider.png"});
 for(let i=0;i<3;i++){await g("builder-continue").first().click();await p.waitForTimeout(300)}
 await p.getByRole("button",{name:"Sign the unit"}).click();await p.waitForTimeout(700);
 await p.getByRole("button",{name:/Start shift/}).first().click();await p.waitForTimeout(3500);console.log(k,"after Start shift: mode",await T("getMode"),"|",(await txt()).slice(0,420));await p.screenshot({path:S+`cold-${k}.png`});
 for(let i=0;i<12&&!["play"].includes(await T("getMode"));i++){await p.keyboard.press("Enter");await p.waitForTimeout(350)}
 await T("setDay",5);await p.waitForTimeout(700);console.log(k,"Friday card:",(await txt()).slice(0,600));
 for(let i=0;i<8&&(await T("getMode"))!=="play";i++){await p.keyboard.press("Enter");await p.waitForTimeout(400)}
 console.log(k,"Friday next step:",await T("getObjective"));
 await T("warp","reactor",80,190);await p.waitForTimeout(300);let hit="";for(let x=40;x<=330&&!hit;x+=16)for(let y=110;y<=230&&!hit;y+=16){await T("warp","reactor",x,y);await p.waitForTimeout(70);const c=await chip();if(/desk/i.test(c))hit=`${c} at ${x},${y}`}
 console.log(k,"desk chip:",hit);await p.screenshot({path:S+`fri-${k}.png`});if(hit){await p.keyboard.press("KeyE");await p.waitForTimeout(1200);console.log(k,"E opens:",await T("getMode"),(await txt()).slice(0,260));await p.screenshot({path:S+`fri-open-${k}.png`})}
 console.log(k,"errors",errs.length);await p.context().close()}
const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();await p.goto(U);await p.waitForTimeout(800);const T=(f,...a)=>p.evaluate(([f,a])=>window.__controlsTest[f](...a),[f,a]);
await T("bootPlay");await T("setDay",2);await p.waitForTimeout(400);await T("warp","maintenance",150,176);await p.waitForTimeout(900);await p.screenshot({path:S+"tommy.png"});await T("setDay",1);await T("warp","gate",400,250);await p.waitForTimeout(900);await p.screenshot({path:S+"van.png"});
await b.close();
