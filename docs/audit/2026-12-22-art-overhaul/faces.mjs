import {chromium} from "/opt/npm-tools/node_modules/playwright/index.mjs";
const b=await chromium.launch();const S="/tmp/promo/f-";
const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();const e=[];p.on("pageerror",x=>e.push(x.message));p.on("response",r=>r.status()>=400&&!/api/.test(r.url())&&e.push(r.status()+r.url()));const T=(f,...a)=>p.evaluate(([f,a])=>{try{return window.__controlsTest[f](...a)}catch(x){return"ERR "+x}},[f,a]);const g=i=>p.getByTestId(i),c=async i=>{if(await g(i).count())await g(i).first().click()};
await p.goto("http://127.0.0.1:8106/");await p.waitForTimeout(900);await c("boot-log");await g("new-shift").click();await c("wipe-confirm-yes");await p.waitForTimeout(500);await p.screenshot({path:S+"setup.png"});await g("setup-continue").click();await g("desktop").waitFor();await p.getByRole("button",{name:/Start shift/}).first().click();await p.waitForTimeout(1500);await p.screenshot({path:S+"badge.png"});
await T("bootPlay");await p.waitForTimeout(300);
for(const id of ["mabel","holt","priya","door"]){await T("setRoomIntro",id,id==="mabel"?1:0);await p.waitForTimeout(3500);await p.screenshot({path:`${S}intro-${id}.png`})}
await T("bootPlay");for(const id of ["mabel","tommy","marcus","jordan","holt","priya"]){await T("startTalk",id);await p.waitForTimeout(3000);await p.screenshot({path:`${S}talk-${id}.png`});await p.keyboard.press("Escape");await p.waitForTimeout(200);await T("bootPlay");await p.waitForTimeout(200)}
await T("openDesk");await p.waitForTimeout(500);await T("deskLaunch","scrapbook");await p.waitForTimeout(1200);await p.screenshot({path:S+"scrapbook.png"});
await T("bootPlay");await T("forceEod");await p.waitForTimeout(1500);await p.screenshot({path:S+"eod.png"});
console.log("mode",await T("getMode"),"errors",e.length,e.slice(0,3));await b.close();
