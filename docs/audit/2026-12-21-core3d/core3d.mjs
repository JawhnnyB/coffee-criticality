import {chromium} from "/opt/npm-tools/node_modules/playwright/index.mjs";
const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]});let bad=0;
const ok=(n,c,x="")=>{if(!c)bad++;console.log(c?"PASS":"FAIL",n,x)};
for(const [w,h] of [[1280,720],[390,844],[375,667]]){
 const p=await b.newPage({viewport:{width:w,height:h}});const errs=[];p.on("pageerror",e=>errs.push(e.message));
 const js=[];p.on("response",r=>r.url().endsWith(".js")&&js.push(r.url()));
 await p.goto("http://127.0.0.1:8093/");await p.waitForFunction(()=>window.__controlsTest?.bootPlay);
 await p.evaluate(()=>{__controlsTest.bootPlay();__controlsTest.setAcademy(3)});await p.waitForTimeout(600);
 const n0=js.length;await p.screenshot({path:`/tmp/c3/lesson-${w}.png`});
 await p.getByTestId("academy-3d").click();await p.getByTestId("core3d").waitFor();await p.waitForTimeout(1500);
 ok(`${w} opens, chunk loads late`,js.length>n0);
 const tid=i=>p.getByTestId("core3d-"+i),z=()=>tid("turn-z").inputValue().then(Number);
 const z0=await z();await p.waitForTimeout(700);ok(`${w} auto-turns`,await z()!==z0);
 await tid("auto-z").click();const z1=await z();await p.waitForTimeout(500);ok(`${w} auto stops`,await z()===z1);
 const title=await p.getByTestId("academy-title").textContent();
 await tid("turn-z").focus();await p.keyboard.press("ArrowRight");ok(`${w} arrow moves the slider, not the lesson`,await z()===z1+1&&await p.getByTestId("academy-title").textContent()===title);
 await p.screenshot({path:`/tmp/c3/angle-${w}.png`});
 await tid("turn-x").fill("40");await tid("turn-y").fill("25");await p.waitForTimeout(400);await p.screenshot({path:`/tmp/c3/tip-${w}.png`});
 await tid("view-top").click();await p.waitForTimeout(500);ok(`${w} top down resets tips`,await tid("turn-x").inputValue()==="0"&&await tid("view-top").getAttribute("aria-pressed")==="true");await p.screenshot({path:`/tmp/c3/top-${w}.png`});
 await tid("view-side").click();await tid("state-2").click();await p.waitForTimeout(1500);ok(`${w} k changes`,(await tid("k").textContent()).includes("1.0683"));await p.screenshot({path:`/tmp/c3/side-${w}.png`});
 for(const k of ["bwr","msr","pebble"]){await tid("kind-"+k).click();await tid("view-"+(k==="msr"?"top":"angle")).click();await p.waitForTimeout(1200);await p.screenshot({path:`/tmp/c3/${k}-${w}.png`})}
 await tid("canvas").scrollIntoViewIfNeeded();const q=await tid("canvas").boundingBox();await p.mouse.click(q.x+q.width*.42,q.y+q.height*.56);await p.waitForTimeout(300);ok(`${w} tap reads`,/pebble/i.test(await tid("line").textContent())&&!/^Drag/.test(await tid("line").textContent()),await tid("line").textContent());
 ok(`${w} no sideways scroll`,await p.evaluate(()=>{const e=document.querySelector("[data-testid=core3d]");return e.scrollWidth<=e.clientWidth&&e.clientWidth===innerWidth}));
 await p.keyboard.press("Escape");await p.waitForTimeout(400);ok(`${w} Esc returns to the lesson`,await tid("canvas").count()===0&&await p.evaluate(()=>__controlsTest.getMode())==="academy");
 for(let i=0;i<4;i++){await p.getByTestId("academy-3d").click();await tid("canvas").waitFor();await p.waitForTimeout(300);await tid("close").click()}
 ok(`${w} reopens 4 times, no errors`,!errs.length,errs.slice(0,2).join("|"));await p.close()}
await b.close();console.log("bad",bad);
