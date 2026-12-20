import {createSpaSession,spaTargets,stepSpa,paintMask,maskCoverage,skipDrying,peelMask,nextSpaRoutine,setBeautyColor} from '../js/nose-spa-model.js';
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
 assert(s.stage==='tool'&&s.peel===1,'peel');extractStage();assert(s.stage==='fingers','fingers');extractStage();assert(s.stage==='clean','clean');for(const station of ['clean','makeup','hair','care']){assert(s.stage===station,'station '+station);if(station==='hair')assert(setBeautyColor(s,'#9b77c8'),'tint');extractStage();}assert(s.stage==='done','finish');
 assert(s.total-before===goal&&s.routinePoints===goal,'exact scoring');assert(flinches>oldF,'flinch per round');assert(s.extracted===s.face.length+s.tool.length+s.fingers.length,'extraction count');assert(s.beauty.hair.every(p=>p.done&&p.color==='#9b77c8'),'all hair tinted');
 for(let i=0;i<160;i++)advance({held:false});assert(s.stage==='done','results persist');assert(nextSpaRoutine(s),'next routine');
}
const result={rounds:5,flinches,extractions};
console.log('SPA checks passed:',result);
