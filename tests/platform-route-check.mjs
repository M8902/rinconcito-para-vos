import {PHYSICS,generatePlatformWorld,createRunner,stepRunner,createCompanion,stepCompanion,overlap,runnerBox,platformDistrict} from '../js/platformer-world.js';
const assert=(v,m)=>{if(!v)throw Error(m)};
function testRoute(level,seed,profile){
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const world=generatePlatformWorld(level,rnd),p=createRunner(profile),c=createCompanion(world,p);let points=0,respawns=0,frames=0,stuck=0,lastX=0;
 assert(world.postcards.length===3&&world.springs.length>0,'bonus content');
 assert(new Set(world.districts.map(d=>d.name)).size===5,'five districts');
 for(frames=0;frames<Math.ceil(world.width/PHYSICS.speed*60*4);frames++){
  const gate=world.gates.find(g=>!g.broken&&g.x>=p.x-p.w/2&&g.x-p.x<92);
  const crate=world.crates.find(g=>g.x>=p.x-p.w/2&&g.x-p.x<63&&p.y>g.y+5&&g.y<world.floor);
  const gap=world.gaps.find(g=>g.x>=p.x-10&&g.x-p.x<54);
  let jump=false,power=false;
  if(profile==='ella'&&gate&&p.y>=gate.y&&gate.x-p.x<85&&p.cooldown===0)power=true;
  if(p.grounded){
    if(profile==='dante'&&gate&&gate.x-p.x<65&&p.y>gate.y)jump=true;
    else if(crate&&crate.x-p.x<43)jump=true;
    else if(gap&&gap.x-p.x<40&&p.y>world.floor-5)jump=true;
  }else if(profile==='dante'&&p.jumps===1&&p.vy>-80&&gate&&p.y>gate.y-4)power=true;
  if(Math.abs(p.x-lastX)<.05)stuck++;else stuck=0;lastX=p.x;
  if(stuck>50&&p.grounded){jump=true;if(profile==='ella')power=true;}
  const events=stepRunner(world,p,{move:1,jump,power},1/60);stepCompanion(c,world,p,1/60);
  for(const e of events){if(['coin','break','memory','album'].includes(e.type))points+=e.value||0;if(e.type==='respawn')respawns++;}
  assert([p.x,p.y,c.x,c.y].every(Number.isFinite),'finite poses');
  if(overlap(runnerBox(p),world.portal))return {passed:points>=level*10,points,respawns,frames};
 }
 return {passed:false,points,respawns,frames,x:Math.round(p.x),y:Math.round(p.y)};
}
const routes=[];for(const level of [1,4,6,12])for(const profile of ['ella','dante'])for(let seed=1;seed<=8;seed++)routes.push({level,profile,seed,...testRoute(level,seed,profile)});
assert(routes.every(r=>r.passed),'route failures '+JSON.stringify(routes.filter(r=>!r.passed)));
for(const profile of ['ella','dante']){
 const world=generatePlatformWorld(1),spring=world.springs[0],p=createRunner(profile,spring.x+spring.w/2,spring.y);
 const e=stepRunner(world,p,{jump:true,move:0},.016);assert(e.some(x=>x.type==='spring')&&p.vy<-600,'spring for both');
 for(const card of world.postcards){Object.assign(p,{x:card.x,y:card.y+10,vx:0,vy:0,grounded:false});const e=stepRunner(world,p,{move:0},.016);assert(e.filter(x=>x.type==='memory').length===1,'card collection');}
 assert(world.postcardBonus,'album reward');
}
const result={routes:routes.length,passed:routes.filter(x=>x.passed).length,profiles:2,districts:5,spring:true,album:true};console.log('Platform route checks passed:',result);
