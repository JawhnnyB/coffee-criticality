// Every quarter-symmetric 12/12/12 fuel map, checked against src/game/shuffleModel.ts at 4.5 %.
// Bundle the model first: esbuild src/game/shuffleModel.ts --bundle --platform=node --format=esm --outfile=sm.mjs
// then run this next to sm.mjs. Output: fuel-maps.txt.
import { fluxOf, passes, isRim } from "./sm.mjs";
const res=[];
const perm=(arr,k,acc)=>{ if(acc.length===9){res.push(acc.slice());return;} for(const v of [0,1,2]){ if(arr[v]===0)continue; arr[v]--; acc.push(v); perm(arr,k,acc); acc.pop(); arr[v]++; } };
perm([3,3,3],0,[]);
const out=[];
for (const q of res){ // q is 3x3 top-left quadrant, row-major; mirror to 6x6
  const m=[]; for(let y=0;y<6;y++)for(let x=0;x<6;x++){const qx=x<3?x:5-x, qy=y<3?y:5-y; m.push(q[qy*3+qx]);}
  const f=fluxOf(m,4.5); if(!passes(f,3)) continue;
  const fr=m.filter((v,i)=>isRim(i)&&v===0).length, tw=m.filter((v,i)=>isRim(i)&&v===2).length;
  const diag = q[0]===q[0]; 
  out.push({s:m.join("").replace(/0/g,"F"), fq:+f.fq.toFixed(3), rim:+f.rim.toFixed(3), freshRim:fr, twiceRim:tw, oct: q[1]===q[3]&&q[2]===q[6]&&q[5]===q[7]});
}
out.sort((a,b)=>a.freshRim-b.freshRim||b.twiceRim-a.twiceRim||a.fq-b.fq);
console.log("passing quarter-symmetric:", out.length);
for (const x of out.slice(0,6)){ console.log(x.fq,x.rim,"fresh on rim",x.freshRim,"twice on rim",x.twiceRim,"octant",x.oct); for(let y=0;y<6;y++)console.log("   ",x.s.slice(y*6,y*6+6)); }
