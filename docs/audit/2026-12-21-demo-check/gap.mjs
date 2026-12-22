import {chromium} from "/opt/npm-tools/node_modules/playwright/index.mjs";
const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1280,height:720}})).newPage();await p.goto("http://127.0.0.1:8093/");await p.waitForTimeout(800);
const T=(f,...a)=>p.evaluate(([f,a])=>window.__controlsTest[f](...a),[f,a]);const txt=()=>p.locator("body").innerText().then(t=>t.replace(/\n+/g," | "));
await T("bootPlay");for(const n of ["holt","elena","jordan","priya","marcus","tommy"])await T("setFlag",n+"Talked",true);await T("setFlag","plantEntered",true);await T("setFlag","academy",true);
await T("warp","control",172,127);await p.waitForTimeout(300);await p.keyboard.press("KeyP");await p.waitForTimeout(600);await p.keyboard.press("KeyP");await p.waitForTimeout(600);
for(let i=0;i<40&&await T("getMode")!=="play";i++){await p.keyboard.press("Space");await p.waitForTimeout(150)}
await T("setMinutes",8*60+4);await p.waitForTimeout(400);console.log("08:04 jobs done. valve",(await T("getResidue")).valve,"canClose",await T("canClose"),"next:",await T("getObjective"));
await p.keyboard.press("KeyK");await p.waitForTimeout(400);console.log("K at 08:04 → mode",await T("getMode"),"|",(await txt()).match(/Not yet[^|]*/)?.[0]);
await p.screenshot({path:"/tmp/chk/shots/gap-k.png"});
await T("warp","corridor",120,150);const a=await T("getMinutes"),t=Date.now();for(let i=0;i<10;i++){await p.keyboard.down(i%2?"ArrowLeft":"ArrowRight");await p.waitForTimeout(1500);await p.keyboard.up(i%2?"ArrowLeft":"ArrowRight")}
const r=((await T("getMinutes"))-a)/((Date.now()-t)/1000);console.log("walking rate",r.toFixed(3),"min/s → 08:04 to 14:00 =",(356/r/60).toFixed(1),"real minutes of non-stop walking;",(356/0.05/60).toFixed(0),"standing");
await T("setMinutes",14*60+1);await p.waitForTimeout(300);console.log("14:01 canClose",await T("canClose"),"next:",await T("getObjective"));
await p.keyboard.press("Escape");await p.waitForTimeout(500);await p.screenshot({path:"/tmp/chk/shots/gap-map.png"});console.log("Esc sheet:",(await txt()).slice(0,500));
await b.close();
