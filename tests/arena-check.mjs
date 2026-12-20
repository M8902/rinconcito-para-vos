import {arenaTheme,sectorPlan,activeEffects,applyPickup,nextStreak,directionLabel,paintArenaSky} from '../js/arena-expansion.js';
const assert=(v,msg)=>{if(!v)throw Error(msg)};
let seed=9381;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
let maps=0,skyDraws=0;
for(const mode of ['grab','shoot'])for(let level=1;level<=15;level++)for(let repeat=0;repeat<12;repeat++){
 const size=level<=3?8:level<=5?10:12,plan=sectorPlan(size,level,mode,random);
 assert(plan.sectors.length===size*size,'sector count');assert(plan.sectors[plan.landmark]===5,'landmark');
 assert(new Set(plan.lookouts).size===plan.lookouts.length,'unique lookouts');assert(plan.lookouts.every(i=>plan.sectors[i]===5),'lookouts');
 for(const kind of [1,2,5,6,7,8])assert(plan.sectors.includes(kind),'guaranteed variation '+kind);
 assert(plan.sectors.every(v=>Number.isInteger(v)&&v>=0&&v<=8),'valid tile type');maps++;
}
for(const mode of ['grab','shoot'])for(let level=1;level<=5;level++){
 let calls=0;const ctx={globalAlpha:1,createLinearGradient:()=>({addColorStop:(f,c)=>assert(f>=0&&f<=1&&typeof c==='string','gradient')}),fillRect:(...a)=>{assert(a.every(Number.isFinite)&&a[2]>0&&a[3]>0,'sky geometry');calls++;}};
 paintArenaSky(ctx,arenaTheme(level,mode));assert(calls>400&&ctx.globalAlpha===1,'complete sky');skyDraws++;
}
const timers={};for(const [i,type]of ['coca_original','heart','nix_pomelo','coca_zero','star'].entries())applyPickup(timers,type,i);
assert(activeEffects(timers,5).length===5,'stacking');assert(timers.speed===10,'Nix extends speed');const nixOnly={};applyPickup(nixOnly,'nix_pomelo',0);assert(nixOnly.jump===8&&nixOnly.speed===8,'Nix gives speed and jump');assert(activeEffects(timers,12).length===0,'expiration');assert(applyPickup(timers,'ammo',5)===null,'ammo separate');
assert(nextStreak(3,10,20)===4&&nextStreak(3,10,22)===1,'streak timing');
assert(directionLabel(0)==='N'&&directionLabel(-Math.PI/2)==='E'&&directionLabel(Math.PI)==='S','compass');
const result={maps,skyDraws,items:5};
console.log('Arena checks passed:',result);
