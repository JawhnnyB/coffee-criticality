// The spots a viewer could trip on. Warps are setup; every press after them is a real key.
import {chromium} from "/opt/npm-tools/node_modules/playwright/index.mjs";
const U="http://127.0.0.1:8093/";const b=await chromium.launch();const S="/tmp/chk/shots/";
const boot=async(w=1440,h=900)=>{const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();p.errs=[];p.on("pageerror",e=>p.errs.push(e.message));await p.goto(U);await p.waitForTimeout(800);
 p.T=(f,...a)=>p.evaluate(([f,a])=>window.__controlsTest[f](...a),[f,a]);await p.T("bootPlay");await p.waitForTimeout(300);return p};
const body=p=>p.locator("body").innerText().then(t=>t.replace(/\n+/g," | "));
// 1 Board A with Holt in the room: E, from several spots, ten times
{const p=await boot();for(const f of ["holtTalked","elenaTalked","jordanTalked","priyaTalked","marcusTalked","tommyTalked"])await p.T("setFlag",f,true);
 let r={};for(let i=0;i<12;i++){const x=[70,80,90,172,100,60][i%6],y=[140,140,140,127,140,140][i%6];await p.T("warp","control",x,y);await p.waitForTimeout(250);await p.keyboard.down("ArrowUp");await p.waitForTimeout(150);await p.keyboard.up("ArrowUp");await p.waitForTimeout(60);await p.keyboard.press("KeyE");await p.waitForTimeout(500);
 const m=await p.T("getMode");const l=m==="dialogue"?(await p.T("getLines"))[0]?.slice?.(0,40)??"":"";(r[`${x},${y}`]??=[]).push(m+(l?`(${l})`:""));if(i===1)await p.screenshot({path:S+"boardA.png"});
 for(let k=0;k<12&&await p.T("getMode")!=="play";k++){await p.keyboard.press("Escape");await p.waitForTimeout(150);if(await p.T("getMode")!=="play"){await p.keyboard.press("Space");await p.waitForTimeout(150)}}}
 console.log("BOARD A",JSON.stringify(r,null,1));await p.context().close()}
// 2 dose sticker day 3, from tiles around it
{const p=await boot();await p.T("setDay",3);await p.waitForTimeout(500);const r=[];for(const [x,y] of [[216,150],[232,150],[248,150],[232,118],[216,136],[200,136],[256,136],[232,165]]){await p.T("warp","maintenance",x,y);await p.waitForTimeout(250);const key=y>145?"ArrowUp":y<125?"ArrowDown":x<232?"ArrowRight":"ArrowLeft";await p.keyboard.down(key);await p.waitForTimeout(120);await p.keyboard.up(key);await p.waitForTimeout(250);
 const chip=await p.evaluate(()=>[...document.querySelectorAll("[data-testid*=hint],[data-testid*=prompt],[data-testid*=chip]")].map(e=>e.dataset.testid+":"+e.innerText.replace(/\n/g," ")).join(" ; "));r.push(`(${x},${y}) ${key} at ${Math.round(await p.T("getX"))},${Math.round(await p.T("getY"))}: ${chip}`);if(x===216&&y===150)await p.screenshot({path:S+"dose.png"})}
 console.log("DOSE\n"+r.join("\n"));await p.context().close()}
// 3 day 4, Holt's afternoon: after the log, set 14:00 and walk to him
{const p=await boot();await p.T("setDay",4);await p.waitForTimeout(500);await p.T("setResidue","log","caught");await p.T("warp","control",112,190);for(const m of [14*60+5,15*60,16*60+25]){await p.T("setMinutes",m);await p.waitForTimeout(500);console.log("DAY4",m,"obj:",await p.T("getObjective"),"| canClose",await p.T("canClose"),"| npcs",JSON.stringify((await p.T("getNpcs")).filter?.(n=>n.id==="holt")??""))}
 await p.screenshot({path:S+"day4.png"});await p.context().close()}
// 4 Friday, unsigned map: objective and chip on each reactor? PWR here
{const p=await boot();await p.T("setDay",5);await p.waitForTimeout(600);console.log("FRI obj:",await p.T("getObjective"),"canClose",await p.T("canClose"));await p.T("setMinutes",16*60+30);await p.waitForTimeout(300);console.log("FRI late obj:",await p.T("getObjective"),"canClose",await p.T("canClose"));await p.context().close()}
await b.close();
