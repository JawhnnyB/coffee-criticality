// Real clicks and keys: new shift, desktop, Design, then each reactor. node core3d.mjs [url]
import {chromium} from "/opt/npm-tools/node_modules/playwright/index.mjs";
const URL=process.argv[2]||"http://127.0.0.1:8093/",ONLY=process.argv[3];
const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]});let bad=0;
const ok=(n,c,x="")=>{if(!c)bad++;console.log(c?"PASS":"FAIL",n,x)};
const NAME={pwr:"Pressurized water",bwr:"Boiling water",pebble:"Pebble bed",msr:"Molten salt"},CARD={pwr:/^PWR/,bwr:/^BWR/,pebble:/^Pebble/,msr:/^MSR/};
for(const [w,h] of [[1280,720],[390,844],[375,667]].filter(v=>!ONLY||v[0]==ONLY)){
 const p=await b.newPage({viewport:{width:w,height:h}});const errs=[];p.on("pageerror",e=>errs.push(e.message));const js=[];p.on("response",r=>r.url().includes("Core3D")&&js.push(r.url()));
 const g=i=>p.getByTestId(i),shot=n=>p.screenshot({path:`/tmp/c3/${n}-${w}.png`}),click=async i=>{if(await g(i).count())await g(i).first().click()};
 await p.goto(URL);await p.waitForTimeout(900);await click("boot-log");await g("new-shift").click();await click("wipe-confirm-yes");await g("setup-continue").click();await g("desktop").waitFor();
 ok(`${w} 3D code not loaded before design`,!js.length);
 await (w<700?p.getByRole("button",{name:"Reactor Design"}):g("icon-design")).first().click();await g("reactor-builder").waitFor();await p.waitForTimeout(1500);await shot("step1");
 await g("builder-continue").first().click();await p.waitForTimeout(700);
 for(const k of ["pwr","bwr","pebble","msr"]){
  await p.locator("[data-testid=reactor-builder] button",{has:p.locator("img"),hasText:CARD[k]}).first().click();await p.waitForTimeout(900);
  ok(`${w} ${k}: preview is that reactor`,await g("core-preview").getAttribute("data-kind")===k);
  if(k==="msr"||k==="pebble")await shot("pick-"+k);
  await g("core-preview").click();await g("core3d").waitFor();await p.waitForTimeout(900);
  ok(`${w} ${k}: full view opens on it`,(await p.locator("[data-testid=core3d] h2").textContent())===NAME[k]&&await g("core3d-kind-pwr").count()===0);
  await shot("full-"+k);
  if(k==="msr"){
   const z=()=>g("core3d-turn-z").inputValue().then(Number),z0=await z();await p.waitForTimeout(700);ok(`${w} auto-turns`,await z()!==z0);
   await g("core3d-auto-z").click();const z1=await z();await g("core3d-turn-z").focus();await p.keyboard.press("ArrowRight");ok(`${w} arrow moves the slider`,await z()===z1+1);
   await g("core3d-view-top").click();await p.waitForTimeout(300);ok(`${w} top down`,await g("core3d-view-top").getAttribute("aria-pressed")==="true");
   await p.keyboard.press("ArrowDown");ok(`${w} arrows keep focus in the view`,await p.evaluate(()=>!!document.activeElement.closest("[data-testid=core3d]")));
   await g("core3d-state-4").click();await p.waitForTimeout(1000);ok(`${w} rods in lowers k`,(await g("core3d-k").textContent()).includes("0.9481"));
   ok(`${w} no sideways scroll`,await p.evaluate(()=>{const e=document.querySelector("[data-testid=core3d]");return e.scrollWidth<=e.clientWidth&&e.clientWidth===innerWidth}));
   await p.keyboard.press("Escape")}else await g("core3d-close").click();
  await p.waitForTimeout(300);ok(`${w} ${k}: back on the builder`,await g("core3d").count()===0&&await g("reactor-builder").count()===1);
 }
 await g("builder-continue").first().click();await p.waitForTimeout(900);ok(`${w} next step still molten salt`,await g("core-preview").getAttribute("data-kind")==="msr");await shot("power");
 for(let i=0;i<4;i++){await g("builder-continue").first().click();await p.waitForTimeout(250)}
 await p.getByRole("button",{name:"Sign the unit"}).click();await p.waitForTimeout(900);
 const ed=await g("design-edit").count();if(!ed&&await g("icon-design").count())await g("icon-design").click();await p.waitForTimeout(1200);
 console.log("  after signing: design-edit",await g("design-edit").count(),"mode",await p.evaluate(()=>__controlsTest.getMode()));
 if(await g("design-edit").count()){ok(`${w} Design window shows the built reactor`,await g("core-preview").first().getAttribute("data-kind")==="msr");await shot("desk")}
 ok(`${w} no errors`,!errs.length,errs.slice(0,2).join("|"));await p.close()}
await b.close();console.log("bad",bad);process.exit(bad?1:0);
