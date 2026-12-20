import {neighborhoodTheme,catName,neighborhoodMission,claimNeighborhoodMission,needsNewBlock} from './cats-neighborhood.js?v=1';
import {ellaFrameEntry} from './platformer-animation.js?v=20261220-ella';
import { getLevelConfig } from './progress.js?v=20261219-e';
import { createCatsGame as createCareGame } from './cats.js?v=20261219-e';
import { loadWorldProps, drawWorldProp } from './world-props.js?v=20261219-g';
import { createEffects } from './sound-effects.js?v=20261218-c';

const BASE = new URL('../', import.meta.url);
const TILE = 32;
const TYPES = ['naranja', 'gris', 'carey'];
const NAMES = { naranja: 'Gatito naranja', gris: 'Gatito gris', carey: 'Gatito tricolor' };
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const DIRECTIONS = [[1,0],[-1,0],[0,1],[0,-1]];
const CSS = `
.cats-walk{position:relative;width:100%;height:100%;min-height:0;overflow:hidden;isolation:isolate;background:#141a2b;border-radius:inherit;color:#f1e1d0}
.cats-walk *{box-sizing:border-box}
.cats-walk [hidden]{display:none!important}
.cats-walk .walk-map,.cats-walk .walk-encounter{position:absolute;inset:0;min-width:0;min-height:0}
.cats-walk .walk-canvas{display:block;width:100%;height:100%;image-rendering:pixelated;touch-action:none;outline:none;cursor:pointer}
.cats-walk .walk-canvas:focus-visible{outline:3px solid #edbc78;outline-offset:-5px}
.cats-walk .walk-top{position:absolute;left:12px;right:12px;top:12px;display:flex;align-items:start;justify-content:space-between;gap:8px;pointer-events:none}
.cats-walk .walk-badge{padding:8px 11px;border:1px solid #66506a;border-radius:13px;background:#1b2233f2;box-shadow:0 3px 0 #080d1960;line-height:1.35;max-width:65%}
.cats-walk .walk-badge strong{display:block;font-size:12px}.cats-walk .walk-badge span{display:block;color:#c9c2cc;font-size:10px;margin-top:3px}
.cats-walk .walk-badge .walk-yarn-count{color:#edbc78;font-weight:750;font-size:10px}.cats-walk .walk-yarn-count::before{content:'◉ ';color:#d47b99}
.cats-walk .walk-new,.cats-walk .walk-greet{pointer-events:auto;font:inherit;font-weight:650;color:#f7e7d0;background:#3d2548f2;border:1px solid #806075;border-radius:13px;min-height:44px;padding:8px 12px;cursor:pointer;box-shadow:0 3px 0 #9f7b911a}
.cats-walk button:focus-visible{outline:3px solid #edbc78;outline-offset:2px}
.cats-walk .walk-new{font-size:10px;max-width:115px}
.cats-walk .walk-greet{position:absolute;right:14px;bottom:15px;font-size:12px;background:#472d4f;min-width:108px}
.cats-walk .walk-greet:disabled{opacity:.55;cursor:default}
.cats-walk .walk-help{position:absolute;left:12px;right:12px;top:94px;text-align:center;pointer-events:none;margin:0;font-size:10px;line-height:1.5;color:#efe1d1}
.cats-walk .walk-help span{display:inline-block;background:#151d2cdb;padding:4px 9px;border-radius:20px}
.cats-walk .walk-loading{position:absolute;inset:0;z-index:4;background:#141a2bf2;display:grid;place-items:center;text-align:center;font:600 14px inherit;color:#f2d9b2;padding:25px}
.cats-walk .walk-top-actions{display:flex;flex-direction:column;gap:5px}.cats-walk .walk-top-actions button{min-height:34px}
.cats-walk .walk-badge .walk-mission{font-weight:700;color:#dbb5cf;max-width:240px}
.cats-walk .walk-journal{position:absolute;inset:0;z-index:5;display:grid;place-items:center;padding:12px;background:#141a2be8;touch-action:pan-y}
.cats-walk .walk-journal-card{width:min(100%,450px);max-height:100%;overflow:auto;padding:16px;border:1px solid #84657d;border-radius:16px;background:#282b40;box-shadow:0 4px 0 #111726;touch-action:pan-y}
.cats-walk .walk-journal h3{margin:0 0 6px;font:700 23px Georgia,serif;color:#f2cfbd}.cats-walk .walk-journal p{font-size:11px;color:#ccbcca;line-height:1.5}
.cats-walk .walk-journal-checks,.cats-walk .walk-journal-cats{display:grid;gap:5px;margin:10px 0}.cats-walk .walk-journal-row{display:flex;justify-content:space-between;gap:10px;padding:7px 9px;border:1px solid #51465d;border-radius:7px;font-size:11px;background:#343448}
.cats-walk .walk-journal-row span:last-child{color:#e6c08d;text-align:right}.cats-walk .walk-journal-row.is-done span:last-child{color:#b7d9ad}
.cats-walk .walk-journal-close,.cats-walk .walk-journal-guide{width:100%;max-width:none;margin-top:8px;min-height:44px}
@media(max-width:480px){.cats-walk .walk-top-actions button{font-size:9px;padding:5px 7px}.cats-walk .walk-badge .walk-mission{font-size:8px}.cats-walk .walk-journal-card{padding:12px}.cats-walk .walk-help{top:103px}}
@media(max-height:480px){.cats-walk .walk-badge .walk-mission{display:block;font-size:8px}}
.cats-walk .walk-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
@media(max-width:480px){.cats-walk .walk-top{left:8px;right:8px;top:8px}.cats-walk .walk-badge{padding:7px 9px}.cats-walk .walk-badge strong{font-size:11px}.cats-walk .walk-badge span{font-size:9px}.cats-walk .walk-new{font-size:9px;padding:7px 9px;max-width:91px}.cats-walk .walk-help{top:87px;font-size:9px}.cats-walk .walk-greet{right:9px;bottom:10px;min-width:100px}}
@media(max-height:480px) and (orientation:landscape){.cats-walk .walk-help{display:none}.cats-walk .walk-top{top:7px}.cats-walk .walk-badge{padding:5px 9px}.cats-walk .walk-badge span{display:none}.cats-walk .walk-badge .walk-yarn-count{display:block}}
`;

function loadImage(path) {
  return new Promise((resolve,reject) => {
    const image = new Image(); image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No se pudo cargar el paseo de los gatitos.'));
    image.src = new URL(path, BASE).href;
  });
}

function crop(image, entry) {
  const { x, y, w, h } = entry.frame;
  const canvas = document.createElement('canvas'); canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,x,y,w,h,0,0,w,h);
  return { image:canvas,w,h,pivot:entry.pivot || {x:.5,y:1} };
}

/** A walkable, connected neighbourhood. Care scenes report only score deltas. */
export async function createCatsGame(container, { profile='dante', onUpdate=()=>{}, onToast=()=>{} }={}) {
  const selectedProfile=profile==='ella'?'ella':'dante';
  const response=await fetch(new URL('assets/atlas.json',BASE));
  if(!response.ok)throw new Error('No se pudo cargar el mapa de sprites.');
  const atlas=await response.json();
  const playerSheet=atlas.sheets[selectedProfile==='ella'?'ella':'personajes'];
  const [catImage,playerImage,worldProps,ellaAtlas]=await Promise.all([loadImage(atlas.sheets.gatitos.image),loadImage(playerSheet.image),loadWorldProps(),selectedProfile==='ella'?loadImage('assets/ella-platformer-animated.png?v=20261220-ella').catch(()=>null):Promise.resolve(null)]);
  const catSprites=Object.fromEntries(TYPES.map(type=>[type,crop(catImage,atlas.sheets.gatitos.frames[type])]));
  const playerSprite=crop(playerImage,playerSheet.frames[selectedProfile==='ella'?'reposo':'distraido']);
  const ellaFrames=ellaAtlas&&ellaAtlas.naturalWidth===192&&ellaAtlas.naturalHeight===192?Array.from({length:12},(_,i)=>crop(ellaAtlas,ellaFrameEntry(i))):null;
  const root=document.createElement('section');root.className='cats-walk';root.dataset.paused='true';root.dataset.scene='walk';
  root.setAttribute('aria-label','Paseo por el barrio: Acaricia al gatito');
  root.innerHTML=`<style>${CSS}</style><div class="walk-map"><canvas class="walk-canvas" tabindex="0" role="application" aria-label="Mapa del barrio. Flechas o WASD para caminar. Enter para saludar a un gato cercano. Tocá un camino para caminar o un gato para acercarte."></canvas><div class="walk-top"><div class="walk-badge"><strong class="walk-district">Los gatos del barrio</strong><span class="walk-count"></span><span class="walk-yarn-count" role="status"></span><span class="walk-mission"></span></div><div class="walk-top-actions"><button class="walk-new" type="button" aria-label="Generar otra cuadra para pasear">Otra cuadra ↗</button><button class="walk-new walk-journal-open" type="button">Diario ♡</button></div></div><p class="walk-help"><span>Tocá un gato para acercarte · juntá ovillos para sumar 8 mimos extra</span></p><button class="walk-greet" type="button" disabled>Saludar ♡</button></div><div class="walk-encounter" hidden></div><div class="walk-loading" role="status" hidden>Acercándonos al gatito…</div><div class="walk-journal" role="dialog" aria-modal="true" aria-label="Diario de gatitos" hidden><div class="walk-journal-card"><h3>Diario de gatitos ♡</h3><p class="walk-journal-summary"></p><div class="walk-journal-checks"></div><div class="walk-journal-cats"></div><button type="button" class="walk-new walk-journal-guide">Ir al próximo gatito</button><button type="button" class="walk-new walk-journal-close">Volver al paseo</button></div></div><p class="walk-sr" aria-live="polite"></p>`;
  container.append(root);
  const mapPane=root.querySelector('.walk-map'),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
  const careMount=root.querySelector('.walk-encounter'),loading=root.querySelector('.walk-loading');
  const countLabel=root.querySelector('.walk-count'),yarnLabel=root.querySelector('.walk-yarn-count'),greet=root.querySelector('.walk-greet'),live=root.querySelector('.walk-sr'),districtLabel=root.querySelector('.walk-district'),missionLabel=root.querySelector('.walk-mission'),journal=root.querySelector('.walk-journal'),journalOpen=root.querySelector('.walk-journal-open'),journalClose=root.querySelector('.walk-journal-close'),journalGuide=root.querySelector('.walk-journal-guide');
  const listeners=new AbortController(),keys=new Set(),effects=createEffects({muted:true});
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const on=(target,name,fn,options={})=>target.addEventListener(name,fn,{...options,signal:listeners.signal});
  let width=600,height=430,cols=33,grid=[],walkable=[],blocks=[],cats=[],yarns=[],yarnStock=0,seed=1,generation=0;
  let level=1,pointsInLevel=0,total=0,started=false,paused=true,destroyed=false,muted=false;
  let player={x:0,y:0,facing:1,moving:false},camera={x:0,y:0},path=[],targetCat=null;
  let phase='walk',care=null,activeCat=null,encounterToken=0,lastCareTotal=0,pendingRegeneration=false,district=neighborhoodTheme(1),mission={rewarded:false};
  let raf=0,lastTime=0,time=0,lastPublish=0,pointerDown=null,nearest=null,marker=null;
  const getState=()=>({mode:'cats',profile:selectedProfile,level,pointsInLevel,target:getLevelConfig(level).target,total,ammo:null,mapSize:getLevelConfig(level).mapSize,catCount:cats.length,started,paused,scene:phase,yarnStock,restingCats:cats.filter(cat=>cat.exhausted).length,district:district.name,neighborhoodMission:neighborhoodMission(cats,yarns),missionRewarded:mission.rewarded,encounterCare:activeCat?{used:activeCat.careUsed,limit:activeCat.extended?16:8,extended:activeCat.extended,exhausted:activeCat.exhausted}:null});
  const publish=()=>{if(!destroyed)onUpdate(getState());};
  const cell=(x,y)=>({x:Math.floor(x/TILE),y:Math.floor(y/TILE)});
  const index=(x,y)=>y*cols+x;
  const isWalkable=(x,y)=>x>=1&&y>=1&&x<cols-1&&y<cols-1&&grid[index(x,y)]===1;
  const hash=(x,y)=>{let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);n=(n^(n>>>13))>>>0;return (Math.imul(n,1274126177)>>>0)/4294967296;};

  function makeMap() {
    generation++;district=neighborhoodTheme(generation,level);mission={rewarded:false};journal.hidden=true;mapPane.inert=false;seed=Math.floor(Math.random()*1000000)+generation;cols=getLevelConfig(level).mapSize*5+3;
    grid=new Uint8Array(cols*cols);walkable=[];blocks=[];path=[];targetCat=null;marker=null;keys.clear();
    const mid=Math.floor(cols/2/5)*5+1;
    for(let y=1;y<cols-1;y++)for(let x=1;x<cols-1;x++){
      if(x%5===1||x%5===2||y%5===1||y%5===2){grid[index(x,y)]=1;walkable.push({x,y});}
    }
    for(let y=3;y<cols-1;y+=5)for(let x=3;x<cols-1;x+=5){
      const park=(Math.abs(x-mid)<4&&Math.abs(y-mid)<4)||Math.random()<district.parkChance;
      const block={x,y,w:Math.min(3,cols-1-x),h:Math.min(3,cols-1-y),park,palette:Math.floor(Math.random()*6),variant:Math.floor(Math.random()*3)};blocks.push(block);
      if(park)for(let yy=y;yy<y+block.h;yy++)for(let xx=x;xx<x+block.w;xx++){grid[index(xx,yy)]=1;walkable.push({x:xx,y:yy});}
    }
    player={x:(mid+.5)*TILE,y:(mid+.5)*TILE,facing:1,moving:false};
    const count=Math.min(7+Math.floor((level-1)/2),13),chosen=[];
    const nearby=walkable.filter(c=>Math.abs(c.x-mid)+Math.abs(c.y-mid)>=2&&Math.abs(c.x-mid)+Math.abs(c.y-mid)<=5);
    chosen.push(nearby[Math.floor(Math.random()*nearby.length)]||walkable[0]);
    for(let n=1;n<count;n++){
      let choice;
      for(let attempt=0;attempt<100;attempt++){
        const pool=n===1?nearby:walkable;
        const test=pool[Math.floor(Math.random()*pool.length)];
        if(chosen.every(c=>Math.abs(c.x-test.x)+Math.abs(c.y-test.y)>4)){choice=test;break;}
      }
      chosen.push(choice||walkable[(n*97+generation)%walkable.length]);
    }
    cats=chosen.map((c,i)=>({id:i,type:TYPES[(i+generation)%3],name:catName(TYPES[(i+generation)%3],i,generation),x:(c.x+.5)*TILE,y:(c.y+.5)*TILE,facing:Math.random()<.5?-1:1,met:false,careUsed:0,extended:false,exhausted:false,locked:false,target:null,wait:time+2+i*.6,phase:Math.random()*6}));
    const yarnCells=[{x:mid+1,y:mid}];
    for(let n=0;n<2;n++){
      const candidates=walkable.filter(c=>Math.abs(c.x-mid)+Math.abs(c.y-mid)>4&&yarnCells.every(p=>Math.abs(p.x-c.x)+Math.abs(p.y-c.y)>3)&&chosen.every(p=>Math.abs(p.x-c.x)+Math.abs(p.y-c.y)>1));
      if(candidates.length)yarnCells.push(candidates[Math.floor(Math.random()*candidates.length)]);
    }
    yarns=yarnCells.map((c,i)=>({id:i,x:(c.x+.5)*TILE,y:(c.y+.5)*TILE,collected:false}));
    root.dataset.mapSize=String(cols);root.dataset.mapGeneration=String(generation);pendingRegeneration=false;
    updateCount();centerCamera(true);updateNearest();draw();
  }

  function updateCount(){
    const info=neighborhoodMission(cats,yarns);
    districtLabel.textContent=district.name;countLabel.textContent=info.greeted+' de '+cats.length+' gatitos saludados';yarnLabel.textContent='Ovillos de cariño: '+yarnStock+'/3';root.dataset.yarnStock=String(yarnStock);
    missionLabel.textContent=mission.rewarded?'Encargo completo ♡':info.checks.filter(c=>c.count>=c.goal).length+'/3 encargos · Diario';
  }
  function rewardMission(){
    const points=claimNeighborhoodMission(mission,cats,yarns);
    if(points){addPoints(points);onToast('¡Encargo del barrio completo! +5 corazones ♡');effects.play('pickup');}
    updateCount();
  }
  function renderJournal(){
    const summary=root.querySelector('.walk-journal-summary'),checks=root.querySelector('.walk-journal-checks'),list=root.querySelector('.walk-journal-cats');
    summary.textContent=district.name+' · '+(mission.rewarded?'Encargo completado.':'Completá los tres encargos y ganá 5 corazones.');
    checks.replaceChildren();list.replaceChildren();
    const row=(parent,label,status,done)=>{const el=document.createElement('div'),a=document.createElement('span'),b=document.createElement('span');el.className='walk-journal-row'+(done?' is-done':'');a.textContent=label;b.textContent=status;el.append(a,b);parent.append(el);};
    for(const item of neighborhoodMission(cats,yarns).checks)row(checks,item.name,item.count+'/'+item.goal,item.count===item.goal);
    for(const cat of cats)row(list,cat.met?cat.name:'Gatito por conocer',cat.exhausted?'Descansando':cat.met?cat.careUsed+'/8 mimos':'Por descubrir',cat.exhausted);
    journalGuide.disabled=cats.every(cat=>cat.exhausted);
  }
  function closeJournal(){journal.hidden=true;mapPane.inert=false;canvas.focus({preventScroll:true});}
  function openJournal(){if(paused||phase!=='walk')return;keys.clear();cancelDestination();renderJournal();journal.hidden=false;mapPane.inert=true;journalClose.focus({preventScroll:true});}
  function centerCamera(instant=false){
    const x=clamp(player.x-width/2,0,Math.max(0,cols*TILE-width)),y=clamp(player.y-height*.57,0,Math.max(0,cols*TILE-height));
    if(instant||reducedMotion){camera.x=x;camera.y=y;}else{camera.x+=(x-camera.x)*.16;camera.y+=(y-camera.y)*.16;}
  }
  function closestWalkable(x,y){
    const c=cell(x,y);if(isWalkable(c.x,c.y))return c;
    let best=null,distance=Infinity;
    for(const candidate of walkable){const d=(candidate.x-c.x)**2+(candidate.y-c.y)**2;if(d<distance){distance=d;best=candidate;}}
    return best;
  }
  function findPath(start,end){
    if(!start||!end||!isWalkable(start.x,start.y)||!isWalkable(end.x,end.y))return[];
    const from=index(start.x,start.y),to=index(end.x,end.y),previous=new Int32Array(cols*cols).fill(-1),queue=[from];previous[from]=from;
    for(let at=0;at<queue.length&&previous[to]===-1;at++){
      const current=queue[at],x=current%cols,y=Math.floor(current/cols);
      for(const [dx,dy]of DIRECTIONS){const xx=x+dx,yy=y+dy,ii=index(xx,yy);if(isWalkable(xx,yy)&&previous[ii]===-1){previous[ii]=current;queue.push(ii);}}
    }
    if(previous[to]===-1)return[];const result=[];let current=to;
    while(current!==from){result.push({x:(current%cols+.5)*TILE,y:(Math.floor(current/cols)+.5)*TILE});current=previous[current];}
    result.reverse();
    result.unshift({x:(start.x+.5)*TILE,y:(start.y+.5)*TILE});
    return result;
  }
  function cancelDestination(){path=[];if(targetCat)targetCat.locked=false;targetCat=null;marker=null;}
  function walkTo(x,y,cat=null){
    cancelDestination();targetCat=cat;if(cat)cat.locked=true;
    const destination=closestWalkable(x,y);path=findPath(cell(player.x,player.y),destination);
    marker=destination?{x:(destination.x+.5)*TILE,y:(destination.y+.5)*TILE,until:time+4}:null;
    if(cat&&Math.hypot(cat.x-player.x,cat.y-player.y)<TILE*1.65)void enterEncounter(cat);
  }
  function canStand(x,y){const r=7;return [[-r,-r],[r,-r],[-r,r],[r,r]].every(([dx,dy])=>{const c=cell(x+dx,y+dy);return isWalkable(c.x,c.y);});}
  function movePlayer(dx,dy){
    if(canStand(player.x+dx,player.y))player.x+=dx;
    if(canStand(player.x,player.y+dy))player.y+=dy;
    if(Math.abs(dx)>.05)player.facing=dx<0?-1:1;
  }
  function updateNearest(){
    nearest=cats.filter(cat=>!cat.exhausted).reduce((best,cat)=>Math.hypot(cat.x-player.x,cat.y-player.y)<(best?Math.hypot(best.x-player.x,best.y-player.y):TILE*2.05)?cat:best,null);
    greet.disabled=!nearest||paused||phase!=='walk';
    const label=nearest?'Saludar ♡':'Buscá un gato';if(greet.textContent!==label)greet.textContent=label;
  }
  function unlock(){if(!muted&&!paused&&!destroyed)effects.unlock().catch(()=>{});}

  function addPoints(amount){
    const delta=Math.max(0,Math.floor(Number(amount)||0));if(!delta)return;
    total+=delta;pointsInLevel+=delta;const before=level;
    while(pointsInLevel>=getLevelConfig(level).target){pointsInLevel-=getLevelConfig(level).target;level++;}
    if(level!==before){pendingRegeneration=true;onToast(`¡Nivel ${level}! Seguí explorando o cambiá de barrio cuando quieras.`);}
    publish();
  }
  async function enterEncounter(cat){
    if(paused||destroyed||phase!=='walk'||!cat||!journal.hidden)return;
    if(cat.exhausted){cancelDestination();onToast('Este gatito está descansando. Buscá otro o paseá por otra cuadra.');return;}
    const token=++encounterToken;phase='loading';root.dataset.scene=phase;root.dataset.encounterCat=cat.name;
    keys.clear();path=[];cat.locked=true;cancelAnimationFrame(raf);effects.setMuted(true);loading.hidden=false;mapPane.setAttribute('aria-busy','true');
    lastCareTotal=0;activeCat=cat;publish();
    try{
      const handle=await createCareGame(careMount,{
        profile:selectedProfile,encounterType:cat.type,encounterName:cat.name,
        encounterUsed:cat.careUsed,encounterExtended:cat.extended,extensionAvailable:yarnStock,
        onUseExtension:()=>{
          if(token!==encounterToken||destroyed||paused||phase!=='encounter'||cat.extended||yarnStock<1)return false;
          yarnStock--;cat.extended=true;cat.exhausted=false;updateCount();publish();return true;
        },
        onReturn:(state,reason)=>{if(token===encounterToken&&!destroyed){saveCatVisit(cat,state);returnToWalk(token,reason);}},
        onToast:message=>{if(token===encounterToken&&!destroyed&&!/nivel\s+\d/i.test(String(message)))onToast(message);},
        onUpdate:state=>{
          if(token!==encounterToken||destroyed)return;
          saveCatVisit(cat,state);
          const next=Math.max(0,Math.floor(Number(state.total)||0)),delta=Math.max(0,next-lastCareTotal);lastCareTotal=next;
          if(delta)addPoints(delta);
        }
      });
      if(token!==encounterToken||destroyed){handle.destroy();return;}
      care=handle;care.setMuted(muted);cat.met=true;updateCount();
      phase='encounter';root.dataset.scene=phase;mapPane.hidden=true;careMount.hidden=false;loading.hidden=true;mapPane.removeAttribute('aria-busy');
      if(paused)care.pause();else{care.resume();careMount.querySelector('canvas')?.focus({preventScroll:true});}
      live.textContent=`Encuentro con ${cat.name}. Elegí una herramienta para cuidarlo.`;publish();
    }catch(error){
      if(token!==encounterToken||destroyed)return;
      careMount.replaceChildren();loading.hidden=true;mapPane.removeAttribute('aria-busy');phase='walk';root.dataset.scene=phase;cat.locked=false;activeCat=null;
      onToast('No se pudo abrir el encuentro. Tocá al gatito para reintentar.');console.error(error);
      effects.setMuted(muted||paused);if(!paused){unlock();startLoop();}publish();
    }
  }
  function saveCatVisit(cat,state){
    if(!cat||!state?.encounterCare)return;
    const visit=state.encounterCare;
    cat.extended=cat.extended||visit.extended===true;
    cat.careUsed=Math.max(cat.careUsed,Math.min(cat.extended?16:8,Math.floor(Number(visit.used)||0)));
    cat.exhausted=cat.careUsed>=(cat.extended?16:8);
  }
  function returnToWalk(token=encounterToken,reason='manual'){
    if(destroyed||token!==encounterToken)return;
    saveCatVisit(activeCat,care?.getState());
    encounterToken++;const previous=care;care=null;lastCareTotal=0;previous?.destroy();careMount.replaceChildren();
    careMount.hidden=true;mapPane.hidden=false;loading.hidden=true;mapPane.removeAttribute('aria-busy');phase='walk';root.dataset.scene=phase;delete root.dataset.encounterCat;
    cancelDestination();activeCat=null;cats.forEach(cat=>cat.locked=false);live.textContent=reason==='limit'?'El gatito se quedó descansando. Tus puntos siguen guardados. Buscá otro gatito.':'Volviste al paseo. Tus puntos siguen guardados. Buscá otro gatito.';
    if(reason==='limit')onToast('Mimos completos. ¡A buscar otro gatito!');
    rewardMission();if((pendingRegeneration&&mission.rewarded)||needsNewBlock(cats)){if(!pendingRegeneration)onToast('Todos descansan. Paseamos a otro barrio ♡');makeMap();}updateCount();updateNearest();effects.setMuted(muted||paused);
    if(!paused){unlock();startLoop();canvas.focus({preventScroll:true});}draw();publish();
  }

  function resize(){
    const rect=root.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
    width=rect.width;height=rect.height;canvas.width=Math.max(1,Math.round(width/2));canvas.height=Math.max(1,Math.round(height/2));
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);ctx.imageSmoothingEnabled=false;centerCamera(true);draw();
  }
  function pixelHeart(x,y,size=2){ctx.fillStyle='#e69bac';for(const [yy,row]of ['0110110','1111111','1111111','0111110','0011100','0001000'].entries())for(let xx=0;xx<row.length;xx++)if(row[xx]==='1')ctx.fillRect(x+(xx-3)*size,y+(yy-3)*size,size,size);}
  function drawYarns(){
    for(const yarn of yarns){
      if(yarn.collected)continue;
      const x=Math.round(yarn.x-camera.x),y=Math.round(yarn.y-camera.y),bob=reducedMotion?0:Math.sin(time*3+yarn.id)*2;
      if(x< -20||x>width+20||y< -25||y>height+25)continue;
      ctx.fillStyle='#74657e24';ctx.fillRect(x-12,y+7,24,4);
      ctx.fillStyle='#9a709c';ctx.fillRect(x-10,y-7+bob,20,14);ctx.fillRect(x-6,y-11+bob,12,22);
      ctx.fillStyle='#d3a8d2';ctx.fillRect(x-8,y-5+bob,16,10);ctx.fillRect(x-4,y-9+bob,8,18);
      ctx.strokeStyle='#f4dff1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-7,y-4+bob);ctx.lineTo(x+6,y+5+bob);ctx.moveTo(x-4,y-8+bob);ctx.lineTo(x+7,y+bob);ctx.moveTo(x-6,y+5+bob);ctx.lineTo(x+4,y-7+bob);ctx.stroke();
      ctx.strokeStyle='#a47aa8';ctx.beginPath();ctx.moveTo(x+8,y+3+bob);ctx.lineTo(x+15,y+8);ctx.lineTo(x+20,y+4);ctx.stroke();
      if(Math.hypot(yarn.x-player.x,yarn.y-player.y)<TILE*2.4){ctx.fillStyle='#172134ed';ctx.fillRect(x-39,y-31,78,14);ctx.fillStyle='#f0d3a8';ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillText(yarnStock>=3?'Mochila llena':'Ovillo · +8',x,y-21);}
    }
  }
  function collectYarn(){
    if(yarnStock>=3)return;
    for(const yarn of yarns){
      if(yarn.collected||Math.hypot(yarn.x-player.x,yarn.y-player.y)>18)continue;
      yarn.collected=true;yarnStock++;effects.play('pickup');rewardMission();
      live.textContent='Juntaste un ovillo de cariño. Usalo en un encuentro para dar ocho mimos extra.';
      onToast('Ovillo de cariño guardado. Usalo con un gatito para +8 mimos.');publish();
      if(yarnStock>=3)break;
    }
  }
  function nightGlow(x,y,w=48,h=34){
    ctx.fillStyle='#edbc7808';ctx.fillRect(x-w*.8,y-h*.65,w*1.6,h*1.3);
    ctx.fillStyle='#edbc7810';ctx.fillRect(x-w*.6,y-h*.5,w*1.2,h);
    ctx.fillStyle='#edbc7816';ctx.fillRect(x-w*.4,y-h*.35,w*.8,h*.7);
  }
  function streetLamp(x,y){nightGlow(x,y+2,63,43);drawWorldProp(ctx,worldProps,'lamp',x,y+13,64);}
  function nightTree(x,y,size=1,tint=0){drawWorldProp(ctx,worldProps,tint?'cypress':'tree',x,y+3,76*size);}
  function streetPlanter(x,y,w=23){drawWorldProp(ctx,worldProps,'flowers',x+w/2,y+14,w*1.1);}
  function streetBench(x,y,w=42){drawWorldProp(ctx,worldProps,'bench',x+w/2,y+17,w*.64);}
  function drawMap(){
    ctx.fillStyle='#141a2b';ctx.fillRect(0,0,width,height);
    const startX=Math.max(0,Math.floor(camera.x/TILE)-2),endX=Math.min(cols-1,Math.ceil((camera.x+width)/TILE)+2),startY=Math.max(0,Math.floor(camera.y/TILE)-2),endY=Math.min(cols-1,Math.ceil((camera.y+height)/TILE)+2);
    for(let y=startY;y<=endY;y++)for(let x=startX;x<=endX;x++){
      const sx=Math.round(x*TILE-camera.x),sy=Math.round(y*TILE-camera.y),road=x%5===1||x%5===2||y%5===1||y%5===2,v=hash(x,y);
      if(!x||!y||x===cols-1||y===cols-1){ctx.fillStyle='#172f31';ctx.fillRect(sx,sy,TILE,TILE);ctx.fillStyle='#264b40';ctx.fillRect(sx+2,sy+4,28,23);ctx.fillStyle='#3c6351';ctx.fillRect(sx+5,sy+5,19,5);continue;}
      if(road){
        ctx.fillStyle=district.road[v<.5?0:1];ctx.fillRect(sx,sy,TILE,TILE);ctx.fillStyle='#222c3b';ctx.fillRect(sx,sy,1,TILE);ctx.fillRect(sx,sy,TILE,1);
        ctx.fillStyle='#43505a';ctx.fillRect(sx+2,sy+2,27,1);if(v>.73){ctx.fillStyle='#202b3b';ctx.fillRect(sx+9,sy+19,9,3);ctx.fillStyle='#58606a';ctx.fillRect(sx+10,sy+18,7,1);}
        if(x%5===1&&y%5===1&&hash(y,x)>.55){ctx.fillStyle='#62605f';ctx.fillRect(sx+5,sy+6,21,2);ctx.fillStyle='#253241';for(let n=5;n<26;n+=4)ctx.fillRect(sx+n,sy+7,2,6);}
        if(v>.94){ctx.fillStyle='#a77d68';ctx.fillRect(sx+22,sy+9,4,2);ctx.fillStyle='#77644f';ctx.fillRect(sx+20,sy+12,3,2);}
      }else{
        ctx.fillStyle=district.grass[v<.5?0:1];ctx.fillRect(sx,sy,TILE,TILE);ctx.fillStyle='#3a5d45';ctx.fillRect(sx+8,sy+15,2,5);ctx.fillRect(sx+12,sy+12,2,7);ctx.fillRect(sx+23,sy+24,3,2);
        if(v>.65){ctx.fillStyle=['#c77b91','#c7a064','#758cad'][Math.floor(hash(y,x)*3)];ctx.fillRect(sx+20,sy+7,4,4);ctx.fillStyle='#efc985';ctx.fillRect(sx+21,sy+8,1,1);}
      }
    }
    const palettes=[['#683747','#4c3b4c','#301e32'],['#344461','#394455','#1c2941'],['#675348','#4c4344','#352c36'],['#334e49','#3d4b4b','#1d3037'],['#503d61','#494256','#2a253c'],['#824b4d','#57404a','#3c2936']];
    for(const block of blocks){
      const x=Math.round(block.x*TILE-camera.x),y=Math.round(block.y*TILE-camera.y),w=block.w*TILE,h=block.h*TILE;
      if(x+w+35<0||y+h+20<0||x-35>width||y-60>height)continue;
      if(block.park){
        ctx.fillStyle=district.park;ctx.fillRect(x+4,y+5,w-8,h-10);ctx.fillStyle='#476356';ctx.fillRect(x+5,y+6,w-10,2);
        ctx.fillStyle='#293b3c';ctx.fillRect(x+8,y+h-27,w-16,17);ctx.fillStyle='#677262';ctx.fillRect(x+8,y+h-27,w-16,2);
        if(block.variant===0){streetBench(x+9,y+27,Math.min(44,w-25));nightTree(x+w-23,y+h-23,.66,block.palette%2);streetPlanter(x+10,y+h-18,22);}
        else if(block.variant===1){
          nightTree(x+24,y+h-30,.77,block.palette%2);streetBench(x+w-48,y+29,37);streetPlanter(x+w-30,y+h-17,20);
          ctx.fillStyle='#8e6276';ctx.fillRect(x+11,y+12,4,4);ctx.fillRect(x+17,y+10,3,3);
        }else{
          streetBench(x+11,y+h-26,w-25);streetPlanter(x+9,y+27,24);streetPlanter(x+w-32,y+27,24);
          ctx.fillStyle='#39444d';ctx.fillRect(x+34,y+14,26,27);ctx.fillStyle='#59727a';ctx.fillRect(x+38,y+18,18,20);ctx.fillStyle='#92a6a2';ctx.fillRect(x+41,y+21,12,2);
        }
        streetLamp(x+w-7,y+h-4);
      }else{
        if(block.variant===2&&block.palette%2===0){nightGlow(x+w/2,y+h-6,w,45);drawWorldProp(ctx,worldProps,'cafe',x+w/2,y+h-2,h+4);continue;}
        const [roof,wall,edge]=palettes[block.palette],roofH=Math.floor(h*.48),front=y+roofH+5;
        ctx.fillStyle='#080e227a';ctx.fillRect(x+7,y+10,w-1,h-3);ctx.fillStyle=edge;ctx.fillRect(x+2,y+roofH,w-6,h-roofH-3);ctx.fillStyle=wall;ctx.fillRect(x+5,y+roofH+3,w-12,h-roofH-9);
        ctx.fillStyle=roof;ctx.fillRect(x+1,y+2,w-5,roofH);ctx.fillStyle='#a3757566';ctx.fillRect(x+3,y+3,w-9,3);ctx.fillStyle=edge;ctx.fillRect(x-2,y+roofH,w+1,5);
        for(let yy=11;yy<roofH;yy+=10){ctx.fillStyle='#19213670';ctx.fillRect(x+2,y+yy,w-7,2);for(let xx=9+(yy%20?0:8);xx<w-7;xx+=17)ctx.fillRect(x+xx,y+yy-7,1,7);}
        ctx.fillStyle='#3b303d';ctx.fillRect(x+w-25,y-4,12,20);ctx.fillStyle='#7d6661';ctx.fillRect(x+w-27,y-5,16,5);ctx.fillStyle='#a68a7277';ctx.fillRect(x+w-24,y-4,9,1);
        const doorX=x+w*.48;ctx.fillStyle='#1b2032';ctx.fillRect(doorX,front+8,17,h*.33);ctx.fillStyle='#7d5c61';ctx.fillRect(doorX+2,front+10,13,h*.30);ctx.fillStyle='#edbc78';ctx.fillRect(doorX+11,front+23,2,2);
        const windowY=front+7;nightGlow(x+22,windowY+16,28,20);ctx.fillStyle='#1b2131';ctx.fillRect(x+9,windowY-2,26,22);ctx.fillStyle=block.variant===1?'#bd9b7c':'#e2b576';ctx.fillRect(x+12,windowY,20,17);ctx.fillStyle='#f8d99b';ctx.fillRect(x+14,windowY+2,6,12);ctx.fillStyle='#674957';ctx.fillRect(x+20,windowY,2,17);ctx.fillRect(x+12,windowY+8,20,2);ctx.fillStyle='#c6a077';ctx.fillRect(x+8,windowY+18,28,3);
        ctx.fillStyle='#192637';ctx.fillRect(doorX-4,y+h-8,25,5);ctx.fillStyle='#807373';ctx.fillRect(doorX-4,y+h-8,25,1);
        streetPlanter(x+w-27,y+h-17,17);
        if(block.variant===2){ctx.fillStyle='#43604f';ctx.fillRect(x+5,front,3,31);ctx.fillRect(x+8,front+9,3,16);ctx.fillStyle='#70916b';ctx.fillRect(x+7,front+4,4,3);ctx.fillRect(x+3,front+15,4,3);}
        if((block.x+block.y)%10===6)streetLamp(x-8,y+h-3);
      }
    }
    // Deliberate, tiny warm specks keep the night alive without hiding the cats.
    if(!reducedMotion){for(let n=0;n<9;n++){const wx=(n*137+seed%127)%(cols*TILE),wy=(n*229+seed%191)%(cols*TILE);const x=wx-camera.x,y=wy-camera.y;if(x>0&&x<width&&y>0&&y<height&&Math.sin(time*1.4+n)>.15){ctx.fillStyle='#edbc7890';ctx.fillRect(Math.round(x),Math.round(y+Math.sin(time+n)*3),2,2);}}}
  }
  function sprite(frame,x,y,h,facing=1,bob=0){
    const w=h*frame.w/frame.h;ctx.save();ctx.translate(Math.round(x-camera.x),Math.round(y-camera.y+bob));ctx.scale(facing,1);ctx.drawImage(frame.image,-w*frame.pivot.x,-h*frame.pivot.y,w,h);ctx.restore();
  }
  function draw(){
    if(destroyed||!grid.length)return;ctx.clearRect(0,0,width,height);drawMap();drawYarns();
    if(marker&&time<marker.until){const x=Math.round(marker.x-camera.x),y=Math.round(marker.y-camera.y);ctx.strokeStyle='#e4b476';ctx.lineWidth=2;ctx.strokeRect(x-8,y-5,16,10);}
    if(path.length){ctx.fillStyle='#e7bf807a';for(let i=0;i<Math.min(path.length,14);i+=2)ctx.fillRect(path[i].x-camera.x-2,path[i].y-camera.y-2,4,4);}
    const actors=[...cats.map(cat=>({kind:'cat',y:cat.y,cat})),{kind:'player',y:player.y}].sort((a,b)=>a.y-b.y);
    for(const actor of actors){
      const cat=actor.cat,x=(cat?cat.x:player.x)-camera.x,y=(cat?cat.y:player.y)-camera.y;
      if(x< -60||y< -60||x>width+60||y>height+60)continue;
      ctx.fillStyle='#050b185e';ctx.beginPath();ctx.ellipse(x,y-2,cat?16:13,5,0,0,Math.PI*2);ctx.fill();
      if(cat){
        const h=cat.type==='gris'?27:35,bob=cat.target&&!reducedMotion?Math.sin(time*11+cat.phase)*1.2:0;sprite(catSprites[cat.type],cat.x,cat.y,h,cat.facing,bob);
        if(cat.exhausted){ctx.fillStyle='#c4b7d3';ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.fillText('z Z',x+14,y-h-7);}
        else if(cat.met)pixelHeart(x+16,y-h-5,1);
        else if(!reducedMotion||Math.sin(time*2+cat.phase)>-.3){ctx.fillStyle='#fff8ea';ctx.fillRect(x-6,y-h-18,12,12);ctx.fillStyle='#a77f96';ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.fillText('♡',x,y-h-9);}
        if(cat===nearest){ctx.strokeStyle='#efc58c';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,21,8,0,0,Math.PI*2);ctx.stroke();ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillStyle='#172134ed';ctx.fillRect(x-41,y+9,82,16);ctx.fillStyle='#f3dfbf';ctx.fillText(cat.name.replace('Gatito ','')+' · tocar',x,y+20);}
      }else{const frame=ellaFrames?ellaFrames[player.moving?2+Math.floor(time*11)%6:time%3>2.35&&!reducedMotion?1:0]:playerSprite;sprite(frame,player.x,player.y,selectedProfile==='ella'?47:48,player.facing,!ellaFrames&&player.moving&&!reducedMotion?Math.sin(time*15)*1.2:0);}
    }
    // A small edge marker keeps a first encounter discoverable without a minimap.
    const awake=cats.filter(cat=>!cat.exhausted);
    if(!nearest&&awake.length){const candidate=awake.reduce((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)<Math.hypot(b.x-player.x,b.y-player.y)?a:b);const sx=candidate.x-camera.x,sy=candidate.y-camera.y;if(sx<16||sx>width-16||sy<130||sy>height-32){const x=clamp(sx,20,width-20),y=clamp(sy,135,height-62);ctx.fillStyle='#273246ed';ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.fill();pixelHeart(x,y,1.5);}}
  }

  function step(dt){
    if(!journal.hidden)return;
    time+=dt;let dx=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0),dy=(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0);
    const speed=132;player.moving=false;
    if(dx||dy){cancelDestination();const norm=Math.hypot(dx,dy);movePlayer(dx/norm*speed*dt,dy/norm*speed*dt);player.moving=true;}
    else if(path.length){const next=path[0],dist=Math.hypot(next.x-player.x,next.y-player.y);if(dist<speed*dt+1){movePlayer(next.x-player.x,next.y-player.y);path.shift();}else{movePlayer((next.x-player.x)/dist*speed*dt,(next.y-player.y)/dist*speed*dt);}player.moving=true;}
    collectYarn();
    for(const cat of cats){
      if(cat.exhausted||cat.locked||Math.hypot(cat.x-player.x,cat.y-player.y)<TILE*1.5){cat.target=null;continue;}
      if(!cat.target&&time>cat.wait){const here=cell(cat.x,cat.y),choices=DIRECTIONS.map(([x,y])=>({x:here.x+x,y:here.y+y})).filter(c=>isWalkable(c.x,c.y));if(choices.length){const c=choices[Math.floor(Math.random()*choices.length)];cat.target={x:(c.x+.5)*TILE,y:(c.y+.5)*TILE};}cat.wait=time+3+Math.random()*4;}
      if(cat.target){const dist=Math.hypot(cat.target.x-cat.x,cat.target.y-cat.y);if(dist<1){cat.target=null;continue;}const dx=(cat.target.x-cat.x)/dist*Math.min(dist,19*dt),dy=(cat.target.y-cat.y)/dist*Math.min(dist,19*dt);cat.x+=dx;cat.y+=dy;if(Math.abs(dx)>.01)cat.facing=dx<0?-1:1;}
    }
    updateNearest();centerCamera();
    if(targetCat&&Math.hypot(targetCat.x-player.x,targetCat.y-player.y)<TILE*1.65){const cat=targetCat;targetCat=null;void enterEncounter(cat);}
    if(time-lastPublish>1){lastPublish=time;updateCount();}
  }
  function advanceTo(now){if(paused||destroyed||phase!=='walk')return;const at=Math.max(lastTime,now);let remaining=Math.min(1.2,Math.max(0,(at-lastTime)/1000));lastTime=at;while(remaining>0&&!paused&&!destroyed&&phase==='walk'){const dt=Math.min(.04,remaining);step(dt);remaining-=dt;}}
  function frame(now){if(paused||destroyed||phase!=='walk')return;advanceTo(now);draw();if(!paused&&!destroyed&&phase==='walk')raf=requestAnimationFrame(frame);}
  function startLoop(){cancelAnimationFrame(raf);lastTime=performance.now();if(!paused&&!destroyed&&phase==='walk')raf=requestAnimationFrame(frame);}
  function position(event){const r=canvas.getBoundingClientRect();return{x:(event.clientX-r.left)*width/r.width+camera.x,y:(event.clientY-r.top)*height/r.height+camera.y};}
  function activateMap(event){
    if(paused||destroyed||phase!=='walk')return;unlock();canvas.focus({preventScroll:true});const p=position(event);
    const cat=[...cats].reverse().find(c=>Math.abs(p.x-c.x)<25&&p.y>c.y-48&&p.y<c.y+16);
    if(cat?.exhausted){cancelDestination();onToast('Este gatito está descansando. Buscá otro o paseá por otra cuadra.');}
    else if(cat){effects.play('notice',{intensity:.65});walkTo(cat.x,cat.y,cat);}else walkTo(p.x,p.y);draw();
  }
  on(canvas,'pointerdown',event=>{if(paused||phase!=='walk'||(event.pointerType==='mouse'&&event.button!==0)||pointerDown)return;event.preventDefault();pointerDown={id:event.pointerId,x:event.clientX,y:event.clientY};canvas.setPointerCapture?.(event.pointerId);});
  on(canvas,'pointerup',event=>{if(!pointerDown||pointerDown.id!==event.pointerId)return;const tap=Math.hypot(event.clientX-pointerDown.x,event.clientY-pointerDown.y)<16;pointerDown=null;if(canvas.hasPointerCapture?.(event.pointerId))canvas.releasePointerCapture(event.pointerId);if(tap)activateMap(event);});
  on(canvas,'pointercancel',()=>{pointerDown=null;});on(canvas,'lostpointercapture',()=>{pointerDown=null;});
  on(canvas,'contextmenu',event=>event.preventDefault());
  on(canvas,'keydown',event=>{
    if(paused||phase!=='walk'||destroyed)return;const key=event.key.length===1?event.key.toLowerCase():event.key;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d'].includes(key)){event.preventDefault();advanceTo(performance.now());if(phase==='walk'){keys.add(key);unlock();}}
    else if((key==='Enter'||event.code==='Space'||key==='e')&&!event.repeat){event.preventDefault();unlock();if(nearest)void enterEncounter(nearest);else onToast('Caminá hasta un gatito o tocá uno en el mapa.');}
  });
  on(window,'keyup',event=>{const key=event.key.length===1?event.key.toLowerCase():event.key;if(keys.has(key)){advanceTo(performance.now());keys.delete(key);draw();}});
  on(canvas,'blur',()=>{advanceTo(performance.now());keys.clear();});on(window,'blur',()=>{advanceTo(performance.now());keys.clear();pointerDown=null;});
  on(greet,'click',()=>{if(nearest&&!paused){unlock();void enterEncounter(nearest);}});
  on(journalOpen,'click',openJournal);on(journalClose,'click',closeJournal);on(journalGuide,'click',()=>{const next=cats.filter(c=>!c.exhausted).sort((a,b)=>Number(a.met)-Number(b.met)||Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];closeJournal();if(next)walkTo(next.x,next.y,next);});
  on(root.querySelector('.walk-new'),'click',()=>{if(paused||phase!=='walk')return;unlock();makeMap();effects.play('notice');onToast('Otra cuadra para recorrer. Tus puntos siguen sumando.');publish();canvas.focus({preventScroll:true});});
  function pause(){if(destroyed)return;paused=true;root.dataset.paused='true';journal.hidden=true;mapPane.inert=false;keys.clear();pointerDown=null;cancelAnimationFrame(raf);care?.pause();effects.setMuted(true);updateNearest();draw();publish();}
  function resume(){if(destroyed||!paused)return;started=true;paused=false;root.dataset.paused='false';effects.setMuted(muted||phase!=='walk');unlock();if(care)care.resume();else startLoop();updateNearest();publish();}
  function restart(){if(destroyed)return;pause();encounterToken++;const previous=care;care=null;activeCat=null;previous?.destroy();careMount.replaceChildren();careMount.hidden=true;mapPane.hidden=false;mapPane.removeAttribute('aria-busy');loading.hidden=true;phase='walk';root.dataset.scene=phase;delete root.dataset.encounterCat;level=1;pointsInLevel=0;total=0;lastCareTotal=0;yarnStock=0;generation=0;time=0;lastPublish=0;makeMap();publish();}
  function setMuted(value){muted=Boolean(value);effects.setMuted(muted||paused||phase!=='walk');care?.setMuted(muted);if(!muted&&!paused&&phase==='walk')unlock();}
  function destroy(){if(destroyed)return;encounterToken++;destroyed=true;cancelAnimationFrame(raf);listeners.abort();observer.disconnect();care?.destroy();care=null;activeCat=null;effects.dispose();root.remove();cats=[];yarns=[];grid=[];path=[];}
  const observer=new ResizeObserver(resize);observer.observe(root);makeMap();resize();publish();
  return{getState,pause,resume,restart,setMuted,destroy};
}
