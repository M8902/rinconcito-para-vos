import {ellaFrameEntry,createRunnerAnimation,updateRunnerAnimation,ellaAnimationFrame,ELLA_POSES} from '../js/platformer-animation.js';
import {generatePlatformWorld,createRunner,stepRunner,createCompanion,stepCompanion} from '../js/platformer-world.js';
const assert=(v,m)=>{if(!v)throw Error(m);};
for(let i=0;i<12;i++){const {frame,pivot}=ellaFrameEntry(i);assert(frame.x>=0&&frame.y>=0&&frame.x+frame.w<=192&&frame.y+frame.h<=192,'atlas bounds');assert(pivot.y===62/64,'foot anchor');}
const runner={profile:'ella',grounded:true,vx:0,vy:0,powerTime:0},anim=createRunnerAnimation(runner);
assert(ellaAnimationFrame(runner,anim)===0,'idle');
runner.vx=205;const visited=new Set();
for(let i=0;i<100;i++){updateRunnerAnimation(anim,runner,.016);visited.add(ellaAnimationFrame(runner,anim));}
assert(ELLA_POSES.run.every(i=>visited.has(i)),'all six running frames');
runner.grounded=false;runner.vy=-200;updateRunnerAnimation(anim,runner,.016);assert(ellaAnimationFrame(runner,anim)===8,'rising');
runner.vy=200;assert(ellaAnimationFrame(runner,anim)===9,'falling');
runner.grounded=true;runner.vy=0;updateRunnerAnimation(anim,runner,.016);assert(ellaAnimationFrame(runner,anim)===10,'landing');
runner.powerTime=.28;assert(ellaAnimationFrame(runner,anim)===11,'force');
runner.powerTime=0;runner.vx=0;for(let i=0;i<30;i++)updateRunnerAnimation(anim,runner,.016);assert(ellaAnimationFrame(runner,anim)===0,'idle after landing');
const w=generatePlatformWorld(1),p=createRunner('dante'),c=createCompanion(w,p),ap=createRunnerAnimation(p),ac=createRunnerAnimation(c);
let followerFrames=new Set();
for(let i=0;i<120;i++){stepRunner(w,p,{move:1,jump:false,power:false},.016);stepCompanion(c,w,p,.016);updateRunnerAnimation(ap,p,.016);updateRunnerAnimation(ac,c,.016);if(c.grounded&&Math.abs(c.vx)>15)followerFrames.add(ellaAnimationFrame(c,ac));}
assert(followerFrames.size>=3,'animated follower');
p.profile='ella';c.profile='dante';updateRunnerAnimation(ap,p,.016);updateRunnerAnimation(ac,c,.016);assert(ap.profile==='ella'&&ac.profile==='dante','swap');
const result={poses:12,runFrames:visited.size,companionFrames:followerFrames.size,jump:true,land:true,power:true,swap:true};
console.log('Platform animation checks passed:',result);
