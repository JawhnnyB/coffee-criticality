import {chromium} from "/opt/npm-tools/node_modules/playwright/index.mjs";
const U="http://127.0.0.1:8093/",S="/tmp/chk/shots/";const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-unsafe-swiftshader"]});
for(const [w,h] of [[1280,720],[1440,900],[1920,1080],[390,844]]){
 const p=await (await b.newContext({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500})).newPage();const g=i=>p.getByTestId(i),click=async i=>{if(await g(i).count())await g(i).first().click()};
 await p.goto(U);await p.waitForTimeout(900);await p.screenshot({path:`${S}title-${w}.png`});await click("boot-log");await g("new-shift").click();await click("wipe-confirm-yes");await p.waitForTimeout(400);await p.screenshot({path:`${S}badge-${w}.png`});await g("setup-continue").click();await g("desktop").waitFor();
 await (w<700?p.getByRole("button",{name:"Reactor Design"}):g("icon-design")).first().click();await g("reactor-builder").waitFor();
 for(let i=0;i<7;i++){await p.waitForTimeout(700);
  const r=await p.evaluate(()=>{const box=document.querySelector("[data-testid=reactor-builder]"),bt=[...box.querySelectorAll("button")].find(x=>/^(Continue|Sign the unit)$/.test(x.innerText.trim()));const r=bt.getBoundingClientRect(),bar=bt.parentElement.getBoundingClientRect(),v=box.getBoundingClientRect();
   const cx=[bar.left+bar.width*.75,bar.top+bar.height/2];const under=document.elementsFromPoint(...cx).slice(0,6).map(e=>e.tagName+"."+String(e.className).slice(0,18));
   // text lines whose box sits under the bar
   const tw=document.createTreeWalker(box,4);let hid=[];while(tw.nextNode()){const n=tw.currentNode;if(!n.data.trim()||bt.parentElement.contains(n))continue;const ra=document.createRange();ra.selectNodeContents(n);for(const q of ra.getClientRects())if(q.top<bar.bottom&&q.bottom>bar.top&&q.left<bar.right&&q.right>bar.left){hid.push(n.data.trim().slice(0,30));break}}
   return{btn:[Math.round(r.top),Math.round(r.bottom)],view:[Math.round(v.top),Math.round(v.bottom)],pos:getComputedStyle(bt.parentElement).position,bottom:getComputedStyle(bt.parentElement).bottom,covers:hid.slice(0,5)}});
  console.log(w+"x"+h,"step",i,JSON.stringify(r),r.btn[1]>h?"BELOW FOLD":"");if(i===5||i===1)await p.screenshot({path:`${S}fit-${w}-${i}.png`});
  if(i<6)await g("builder-continue").first().click()}
 await p.context().close()}
await b.close();
