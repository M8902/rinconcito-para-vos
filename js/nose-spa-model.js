import {BEAUTY_STAGES,BEAUTY_PALETTES,createBeauty} from './spa-salon.js?v=20261220-uniform';
// The small, deterministic state machine behind Dante's pixel spa.
export const SPA_STAGES = Object.freeze(['face', 'apply', 'fan', 'wait', 'peel', 'tool', 'fingers', 'clean', 'care', 'makeup', 'hair', 'done']);
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const makeRng = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };

export const MASK_GRID=Object.freeze({columns:23,rows:15});
function makeMask(){
 const cells=[];
 for(let row=0;row<MASK_GRID.rows;row++)for(let col=0;col<MASK_GRID.columns;col++){
  const x=(col+.5)/MASK_GRID.columns,y=(row+.5)/MASK_GRID.rows;
  if(((x-.5)/.51)**2+((y-.51)/.54)**2<=1)cells.push({x,y,painted:false});
 }
 return cells;
}
function prepareRoutine(state){
 const rng=makeRng(73841+state.round*977),extra=Math.floor((state.round-1)/2);
 const make=(stage,positions,count)=>positions.slice(0,count).map(([x,y],i)=>{
  const stubborn=(stage==='face'&&i===0)||(stage==='tool'&&i===2)||(stage==='fingers'&&i===1)||(i>3&&rng()<.24);
  const kind=stubborn?'stubborn':rng()<.45?'deep':'easy',j=stage==='face'?.008:.028;
  return {id:stage+'-'+i,name:(stage==='face'?'Granito ':'Punto negro ')+(i+1),x:x+(rng()-.5)*j,y:y+(rng()-.5)*j,kind,
   length:(kind==='stubborn'?1.55:kind==='deep'?1.1:.7)+rng()*.45,duration:(kind==='stubborn'?1100:kind==='deep'?810:490)+Math.round(rng()*120),
   progress:0,done:false,flinched:false};
 });
 state.stage='face';state.retouch=false;
 state.face=make('face',[[.352,.590],[.637,.606],[.359,.681],[.640,.681]],Math.min(4,2+extra));
 state.tool=make('tool',[[.17,.43],[.35,.25],[.52,.55],[.69,.30],[.82,.61],[.30,.76],[.62,.80],[.48,.13]],Math.min(8,5+extra));
 state.fingers=make('fingers',[[.19,.63],[.35,.35],[.48,.76],[.60,.26],[.77,.49],[.71,.80],[.49,.47],[.29,.17]],Math.min(8,6+extra));
 state.mask=makeMask();
 state.maskPlugs=[[.18,.38],[.29,.67],[.38,.25],[.48,.52],[.59,.34],[.66,.71],[.75,.48],[.84,.30],[.50,.82],[.39,.44],[.72,.25],[.57,.15]]
  .slice(0,Math.min(12,9+state.round)).map(([x,y])=>({x,y,length:.6+rng()*1.1,done:false,progress:0}));
 state.beauty=createBeauty();state.beautyColor={makeup:BEAUTY_PALETTES.makeup[0],hair:BEAUTY_PALETTES.hair[3],care:BEAUTY_PALETTES.care[0]};
 Object.assign(state,{selected:0,fan:0,peel:0,peelSide:0,autoPaint:0,doneTime:0,routinePoints:0,routineGoal:state.face.length+state.tool.length+state.fingers.length+2+BEAUTY_STAGES.reduce((n,k)=>n+state.beauty[k].reduce((sum,p)=>sum+(p.value||1),0),0),extracted:0,flinchUntil:0});
 state.events=[{type:'stage',stage:'face'}];
}

export function createSpaSession() {
  const state = { level: 1, target: 10, total: 0, pointsInLevel: 0, round: 1, elapsed: 0 };
  prepareRoutine(state);
  return state;
}

export function spaTargets(state) {
  return state.stage === 'face' ? state.face : state.stage === 'tool' ? state.tool : state.stage === 'fingers' ? state.fingers : state.beauty?.[state.stage] || [];
}

export const maskCoverage = state => state.mask.filter(cell => cell.painted).length / state.mask.length;

function setStage(state, stage) {
  state.stage = stage;
  state.selected = 0;
  state.events.push({ type: 'stage', stage });
}

function award(state, points, detail = {}) {
  state.total += points;
  state.pointsInLevel += points;
  state.routinePoints += points;
  state.events.push({ type: 'points', points, ...detail });
}

// Hit-testing uses the same logical coordinates as the renderer.
export function closestSpaTarget(targets,position,project,radius,includeDone=false){
 let selected=-1,closest=Infinity;
 for(const [i,target] of targets.entries()){
  if(target.done&&!includeDone)continue;
  const at=project(target),distance=Math.hypot(at.x-position.x,at.y-position.y);
  if(distance<=radius&&distance<closest){closest=distance;selected=i;}
 }
 return selected;
}
export function isSpaTap(press,position,now){
 return !!press&&press.target>=0&&now-press.began<=300&&Math.hypot(position.x-press.start.x,position.y-press.start.y)<=14&&press.secondId==null;
}
export function selectSpaTarget(state, index) {
  const targets = spaTargets(state);
  if (!Number.isInteger(index) || index < 0 || index >= targets.length || (targets[index].done&&!state.retouch)) return false;
  state.selected = index;
  return true;
}

export function paintMask(state, x, y, radius = .17) {
  if (state.stage !== 'apply' || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  let changed = false;
  for (const cell of state.mask) {
    if (!cell.painted && Math.hypot(cell.x - x, (cell.y - y) * .65) <= radius) { cell.painted = true; changed = true; }
  }
  if (maskCoverage(state) >= .91) {
    for (const cell of state.mask) cell.painted = true;
    setStage(state, 'fan');
  }
  return changed;
}

export function skipDrying(state) {
  if (state.stage !== 'wait') return false;
  state.events.push({ type: 'skip' });
  setStage(state, 'peel');
  return true;
}

export function peelMask(state, distance, side=state.peelSide||1) {
  if (state.stage !== 'peel' || !Number.isFinite(distance) || distance <= 0) return false;
  if(!state.peelSide)state.peelSide=side===-1?-1:1;
  state.peel = clamp(state.peel + distance, 0, 1);
  if (state.peel >= 1) {
    award(state, 2, { part: 'mask' });
    setStage(state, 'tool');
  }
  return true;
}

export function setBeautyColor(state,color){if(!BEAUTY_PALETTES[state.stage]?.includes(color))return false;state.beautyColor[state.stage]=color;if(state.stage==='hair'&&state.beauty.hair[0].progress>0)state.beauty.hair[0].color=color;return true;}
export function skipBeautyStation(state){if(!BEAUTY_STAGES.includes(state.stage))return false;setStage(state,BEAUTY_STAGES[BEAUTY_STAGES.indexOf(state.stage)+1]||'done');if(state.stage==='done')state.events.push({type:'complete'});return true;}
// Free styling is unlocked after the routine. It cannot award points or change
// the round/level, even when a product was skipped during the scored routine.
export function beginSpaRetouch(state,stage){
  if(state.stage!=='done'||!['makeup','hair'].includes(stage))return false;
  state.retouch=true;setStage(state,stage);return true;
}
export function recolorSpaTarget(state,index=state.selected,all=false){
  if(!state.retouch||!['makeup','hair'].includes(state.stage))return false;
  const points=spaTargets(state),color=state.beautyColor[state.stage];
  if(!BEAUTY_PALETTES[state.stage]?.includes(color))return false;
  if(!all&&!selectSpaTarget(state,index))return false;
  for(const target of all?points:[points[index]]){target.color=color;target.progress=1;}
  return true;
}
export function endSpaRetouch(state){
  if(!state.retouch)return false;state.retouch=false;setStage(state,'done');return true;
}
export function nextSpaRoutine(state) {
  if (state.stage !== 'done') return false;
  while (state.pointsInLevel >= state.target) {
    state.pointsInLevel -= state.target;
    state.level += 1;
    state.target = state.level * 10;
  }
  state.round += 1;
  prepareRoutine(state);
  state.events.push({ type: 'routine', round: state.round, level: state.level });
  return true;
}

/** All duration-based input is advanced by the host's pausable animation clock. */
export function stepSpa(state, milliseconds, input = {}) {
  const dt = clamp(Number(milliseconds) || 0, 0, 50);
  state.elapsed += dt;
  if (state.stage === 'done') {
    state.doneTime += dt;
    return;
  }
  if (state.retouch || !input.held || dt <= 0 || state.elapsed<state.flinchUntil) return;
  if (state.stage === 'apply' && input.accessible) {
    state.autoPaint += dt;
    while (state.autoPaint >= 75 && state.stage === 'apply') {
      state.autoPaint -= 75;
      const cell = state.mask.find(item => !item.painted);
      if (cell) paintMask(state, cell.x, cell.y, .12);
    }
    return;
  }
  if (state.stage === 'fan') {
    state.fan = clamp(state.fan + dt / 1800, 0, 1);
    if (state.fan >= 1) setStage(state, 'wait');
    return;
  }
  if (state.stage === 'peel' && input.accessible) { peelMask(state, dt / 1250); return; }
  const targets = spaTargets(state), target = targets[state.selected];
  if (!target || target.done || input.target !== state.selected) return;
  if(BEAUTY_STAGES.includes(state.stage)){
    target.color=state.beautyColor[state.stage]||'#f1e4cf';target.progress=clamp(target.progress+dt/target.duration,0,1);if(target.progress<1)return;
    target.done=true;award(state,target.value||1,{part:state.stage,target:{...target}});const next=targets.findIndex(p=>!p.done);if(next>=0)state.selected=next;else skipBeautyStation(state);return;
  }
  const intensity=clamp(Number(input.intensity)||1,.7,1.6),duration=target.duration*(state.stage==='tool'?.85:1);
  target.progress=clamp(target.progress+dt*intensity/duration,0,1);
  if(target.kind==='stubborn'&&!target.flinched&&target.progress>=.48){
   target.progress=.48;target.flinched=true;state.flinchUntil=state.elapsed+690;
   state.events.push({type:'flinch',part:state.stage,target:{...target}});return;
  }
  if(target.progress<1)return;
  target.done=true;state.extracted++;
  award(state, 1, { part: state.stage, target: { ...target } });
  const next = targets.findIndex(item => !item.done);
  if (next >= 0) state.selected = next;
  else if (state.stage === 'face') setStage(state, 'apply');
  else if (state.stage === 'tool') setStage(state, 'fingers');
  else setStage(state,'clean');
}

export function spaProgress(state) {
  if (state.stage === 'apply') return maskCoverage(state);
  if (state.stage === 'fan') return state.fan;
  if (state.stage === 'wait') return 0;
  if (state.stage === 'peel') return state.peel;
  if (state.stage === 'done') return 1;
  const targets = spaTargets(state);
  return targets.reduce((sum, target) => sum + target.progress, 0) / Math.max(1, targets.length);
}
