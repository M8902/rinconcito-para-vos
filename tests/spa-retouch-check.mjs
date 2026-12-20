import assert from 'node:assert/strict';
import {createSpaSession,beginSpaRetouch,recolorSpaTarget,endSpaRetouch,stepSpa,closestSpaTarget,nextSpaRoutine,setBeautyColor} from '../js/nose-spa-model.js';
import {BEAUTY_PALETTES} from '../js/spa-salon.js';
const s=createSpaSession();
assert.equal(beginSpaRetouch(s,'hair'),false);
s.stage='done';s.total=41;s.routinePoints=41;s.pointsInLevel=41;
const baseline=[s.total,s.routinePoints,s.pointsInLevel,s.round,s.level];
for(const stage of ['makeup','hair']){
 assert.equal(beginSpaRetouch(s,stage),true);
 assert.equal(setBeautyColor(s,BEAUTY_PALETTES[stage][4]),true);
 assert.equal(recolorSpaTarget(s,0),true);
 assert.equal(recolorSpaTarget(s,0,true),true);
 assert.equal(s.beauty[stage].every(p=>p.color===BEAUTY_PALETTES[stage][4]&&p.progress===1),true);
 for(let i=0;i<50;i++)stepSpa(s,50,{held:true,target:0,accessible:true});
 assert.deepEqual([s.total,s.routinePoints,s.pointsInLevel,s.round,s.level],baseline);
 assert.equal(endSpaRetouch(s),true);
}
assert.equal(closestSpaTarget([{done:true,x:1,y:1}],{x:1,y:1},p=>p,10,true),0);
assert.equal(closestSpaTarget([{done:true,x:1,y:1}],{x:1,y:1},p=>p,10,false),-1);
assert.equal(nextSpaRoutine(s),true);assert.equal(s.retouch,false);
console.log('Free styling, reselecting completed areas and no duplicate points: OK');

const uniform=createSpaSession();uniform.stage='done';beginSpaRetouch(uniform,'hair');setBeautyColor(uniform,'#e779ad');recolorSpaTarget(uniform);setBeautyColor(uniform,'#4d6cda');assert.equal(uniform.beauty.hair.length,1);assert.equal(uniform.beauty.hair[0].color,'#4d6cda');assert.equal(uniform.beauty.hair[0].progress,1);
