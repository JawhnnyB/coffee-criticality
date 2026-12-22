import {chromium} from "/opt/npm-tools/node_modules/playwright/index.mjs";
const b=await chromium.launch();const r=[];
for(let n=0;n<10;n++){const phone=n%2;const p=await (await b.newContext({viewport:phone?{width:390,height:844}:{width:1440,height:900},hasTouch:!!phone,isMobile:!!phone})).newPage();await p.goto("http://127.0.0.1:8093/");await p.waitForTimeout(700);
const T=(f,...a)=>p.evaluate(([f,a])=>window.__controlsTest[f](...a),[f,a]);await T("bootPlay");await T("setFlag","holtTalked",true);await T("setFlag","elenaTalked",true);await T("warp","control",80,140);await p.waitForTimeout(300);
await p.keyboard.press("KeyE");await p.waitForTimeout(500);const m1=await T("getMode");const btn=p.getByTestId("call-hide");if(await btn.count())await (phone?btn.tap():btn.click());await p.waitForTimeout(600);r.push(`${phone?"phone":"desk"}:${m1}>${await T("getMode")}>${(await T("getResidue")).valve}`);await p.context().close()}
console.log(r.join("\n"));await b.close();
