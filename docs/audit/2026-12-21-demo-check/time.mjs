import {chromium} from "/opt/npm-tools/node_modules/playwright/index.mjs";
const U="http://127.0.0.1:8093/";const b=await chromium.launch();const S="/tmp/chk/shots/";
const boot=async(w=1440,h=900)=>{const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();await p.goto(U);await p.waitForTimeout(800);
 p.T=(f,...a)=>p.evaluate(([f,a])=>window.__controlsTest[f](...a),[f,a]);await p.T("bootPlay");await p.waitForTimeout(300);
 p.chip=()=>p.evaluate(()=>[...document.querySelectorAll(".pixel-chip")].map(e=>(e.textContent||"").replace(/\s+/g," ").trim()).filter(Boolean).join(" ; "));return p};
// clock: standing, and sitting
{const p=await boot();const m0=await p.T("getMinutes");await p.waitForTimeout(20000);const m1=await p.T("getMinutes");console.log("clock standing: ",((m1-m0)/20).toFixed(3),"game min per real second");
 await p.T("warp","cafe",206,196);await p.waitForTimeout(300);await p.keyboard.press("ArrowUp");await p.waitForTimeout(200);console.log("chip",await p.chip());await p.keyboard.press("KeyE");await p.waitForTimeout(800);const s=await p.T("getSitting");const a=await p.T("getMinutes");await p.waitForTimeout(10000);console.log("sitting",s,"rate",((await p.T("getMinutes")-a)/10).toFixed(3),"mode",await p.T("getMode"));await p.screenshot({path:S+"sit.png"});await p.context().close()}
// day 1 after jobs: what the card says, when close opens, what K and the bar offer
{const p=await boot();await p.T("setFlag","academy",true);await p.T("setResidue","valve","caught");
 await p.T("setDay",3);await p.waitForTimeout(400);const near=[];for(let x=184;x<=272;x+=8)for(let y=104;y<=176;y+=8){await p.T("warp","maintenance",x,y);await p.waitForTimeout(90);const c=await p.chip();const gx=Math.round(await p.T("getX")),gy=Math.round(await p.T("getY"));near.push([gx,gy,/DOSE/i.test(c)?"D":/Tommy|Reyes/i.test(c)?"t":/Marcus|Hale/i.test(c)?"m":/LOTO/i.test(c)?"L":"."])}
 const ys=[...new Set(near.map(n=>n[1]))].sort((a,b)=>a-b);const xs=[...new Set(near.map(n=>n[0]))].sort((a,b)=>a-b);console.log("dose map, rows y, cols x",xs.join(" "));for(const y of ys)console.log(y,xs.map(x=>near.find(n=>n[0]===x&&n[1]===y)?.[2]??" ").join(" "));
 await p.T("warp","maintenance",216,144);await p.waitForTimeout(300);await p.keyboard.press("KeyR");await p.waitForTimeout(700);console.log("R at the sticker → mode",await p.T("getMode"),"residue",JSON.stringify(await p.T("getResidue")),"obj",await p.T("getObjective"));await p.screenshot({path:S+"dose-after.png"});
 // day 3 job done: when can the day close
 for(const m of [8*60,11*60+40,13*60+59,14*60+1,15*60+21,16*60+20]){await p.T("setMinutes",m);await p.waitForTimeout(250);console.log("  day3 done, clock",m/60|0,":",m%60,"canClose",await p.T("canClose"),"|",(await p.T("getObjective")).slice(0,90))}
 await p.context().close()}
await b.close();
