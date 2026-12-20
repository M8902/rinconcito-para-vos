import {createSpaSession,spaTargets,stepSpa,paintMask,maskCoverage,skipDrying,peelMask,nextSpaRoutine,setBeautyColor,closestSpaTarget,isSpaTap} from '../js/nose-spa-model.js';
const assert=(c,msg)=>{if(!c)throw Error(msg)};
const s=createSpaSession();let flinches=0,extractions=0;
const advance=input=>{stepSpa(s,25,input);const es=s.events.splice(0);flinches+=es.filter(e=>e.type==='flinch').length;extractions+=es.filter(e=>e.type==='points'&&['face','tool','fingers'].includes(e.part)).length;return es;};
function extractStage(){const stage=s.stage;let guard=0;while(s.stage===stage&&guard++<3000){
 const point=spaTargets(s)[s.selected],es=advance({held:true,target:s.selected,intensity:1.2});
 if(es.some(e=>e.type==='flinch')){const progress=point.progress;for(let i=0;i<20;i++)advance({held:true,target:s.selected});assert(point.progress===progress,'progress frozen during reaction');}
 }assert(guard<3000,'extraction completes '+stage);}
for(let round=1;round<=5;round++){
 assert(s.round===round,'round progression');const goal=s.routineGoal,before=s.total,oldF=flinches;
 extractStage();assert(s.stage==='apply','apply');
 if(round%2){for(let guard=0;s.stage==='apply'&&guard<1000;guard++)advance({held:true,accessible:true});}
 else{for(const cell of [...s.mask])if(s.stage==='apply')paintMask(s,cell.x,cell.y,.11);}
 assert(s.stage==='fan'&&maskCoverage(s)===1,'full mask');for(let i=0;s.stage==='fan'&&i<100;i++)advance({held:true});
 assert(s.stage==='wait','fan');assert(skipDrying(s),'skip');
 if(round===2){for(let i=0;i<12;i++)peelMask(s,.095,-1);assert(s.peelSide===-1,'right edge');}
 else if(round===3){for(let i=0;s.stage==='peel'&&i<100;i++)advance({held:true,accessible:true});}
 else{for(let i=0;i<12;i++)peelMask(s,.095,1);assert(s.peelSide===1,'left edge');}
 assert(s.stage==='tool'&&s.peel===1,'peel');extractStage();assert(s.stage==='fingers','fingers');extractStage();assert(s.stage==='clean','skincare');for(const station of ['clean','care','makeup','hair']){assert(s.stage===station,'station '+station);if(station==='hair')assert(setBeautyColor(s,'#9b77c8'),'tint');extractStage();}assert(s.stage==='done','finish');
 assert(s.total-before===goal&&s.routinePoints===goal,'exact scoring');assert(flinches>oldF,'flinch per round');assert(s.extracted===s.face.length+s.tool.length+s.fingers.length,'extraction count');assert(s.beauty.hair.every(p=>p.done&&p.color==='#9b77c8'),'all hair tinted');
 for(let i=0;i<160;i++)advance({held:false});assert(s.stage==='done','results persist');assert(nextSpaRoutine(s),'next routine');
}
const result={rounds:5,flinches,extractions};
console.log('SPA checks passed:',result);

// Test hit areas and tap-vs-drag at desktop and mobile scales.
for(const size of [180,320,640,900]){
 const points=[{x:.35,y:.59,done:false},{x:.64,y:.60,done:false},{x:.50,y:.70,done:true}],project=p=>({x:19+p.x*size,y:24+p.y*size});
 const radius=Math.max(30,Math.min(54,size*.105));
 for(let i=0;i<2;i++){const at=project(points[i]);assert(closestSpaTarget(points,at,project,radius)===i,'exact hit '+size);assert(closestSpaTarget(points,{x:at.x+12,y:at.y+9},project,radius)===i,'forgiving hit '+size);}
 assert(closestSpaTarget(points,{x:-100,y:-100},project,radius)===-1,'reject outside');
}
assert(isSpaTap({target:0,start:{x:30,y:20},began:0},{x:31,y:22},110),'simple click');assert(!isSpaTap({target:0,start:{x:30,y:20},began:0},{x:60,y:20},110),'drag');assert(!isSpaTap({target:0,start:{x:30,y:20},began:0},{x:30,y:20},500),'long hold');
console.log('Hit-testing and click tests passed');

assert(s.beauty.makeup.length===14,'expanded makeup');
