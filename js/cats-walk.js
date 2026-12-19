import { getLevelConfig } from './progress.js?v=20261218-c';
import { createCatsGame as createCareGame } from './cats.js?v=20261218-e';
import { createEffects } from './sound-effects.js?v=20261218-c';

const BASE = new URL('../', import.meta.url);
const TILE = 32;
const TYPES = ['naranja', 'gris', 'carey'];
const NAMES = { naranja: 'Gatito naranja', gris: 'Gatito gris', carey: 'Gatito tricolor' };
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const DIRECTIONS = [[1,0],[-1,0],[0,1],[0,-1]];
const CSS = `
.cats-walk{position:relative;width:100%;height:100%;min-height:0;overflow:hidden;isolation:isolate;background:#d6e3ca;border-radius:inherit;color:#51485a}
.cats-walk *{box-sizing:border-box}
.cats-walk [hidden]{display:none!important}
.cats-walk .walk-map,.cats-walk .walk-encounter{position:absolute;inset:0;min-width:0;min-height:0}
.cats-walk .walk-canvas{display:block;width:100%;height:100%;image-rendering:pixelated;touch-action:none;outline:none;cursor:pointer}
.cats-walk .walk-canvas:focus-visible{outline:3px solid #b67d9c;outline-offset:-5px}
.cats-walk .walk-top{position:absolute;left:12px;right:12px;top:12px;display:flex;align-items:start;justify-content:space-between;gap:8px;pointer-events:none}
.cats-walk .walk-badge{padding:8px 11px;border:1px solid #e5d7cb;border-radius:13px;background:#fffaf2ed;box-shadow:0 3px 0 #8c77751a;line-height:1.35;max-width:65%}
.cats-walk .walk-badge strong{display:block;font-size:12px}.cats-walk .walk-badge span{display:block;color:#817583;font-size:10px;margin-top:3px}
.cats-walk .walk-badge .walk-yarn-count{color:#99709b;font-weight:750;font-size:10px}.cats-walk .walk-yarn-count::before{content:'◉ ';color:#bf8ec5}
.cats-walk .walk-new,.cats-walk .walk-greet{pointer-events:auto;font:inherit;font-weight:650;color:#71566f;background:#fffaf1f2;border:1px solid #dfcdd5;border-radius:13px;min-height:44px;padding:8px 12px;cursor:pointer;box-shadow:0 3px 0 #9f7b911a}
.cats-walk button:focus-visible{outline:3px solid #bd8bae;outline-offset:2px}
.cats-walk .walk-new{font-size:10px;max-width:115px}
.cats-walk .walk-greet{position:absolute;right:14px;bottom:15px;font-size:12px;background:#ffeef3;min-width:108px}
.cats-walk .walk-greet:disabled{opacity:.55;cursor:default}
.cats-walk .walk-help{position:absolute;left:12px;right:12px;top:94px;text-align:center;pointer-events:none;margin:0;font-size:10px;line-height:1.5;color:#665a69}
.cats-walk .walk-help span{display:inline-block;background:#fffaf1dc;padding:4px 9px;border-radius:20px}
.cats-walk .walk-loading{position:absolute;inset:0;z-index:4;background:#fff7ece0;display:grid;place-items:center;text-align:center;font:600 14px inherit;color:#725b73;padding:25px}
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
  const [catImage,playerImage]=await Promise.all([loadImage(atlas.sheets.gatitos.image),loadImage(playerSheet.image)]);
  const catSprites=Object.fromEntries(TYPES.map(type=>[type,crop(catImage,atlas.sheets.gatitos.frames[type])]));
  const playerSprite=crop(playerImage,playerSheet.frames[selectedProfile==='ella'?'reposo':'distraido']);
  const root=document.createElement('section');root.className='cats-walk';root.dataset.paused='true';root.dataset.scene='walk';
  root.setAttribute('aria-label','Paseo por el barrio: Acaricia al gatito');
  root.innerHTML=`<style>${CSS}</style><div class="walk-map"><canvas class="walk-canvas" tabindex="0" role="application" aria-label="Mapa del barrio. Flechas o WASD para caminar. Enter para saludar a un gato cercano. Tocá un camino para caminar o un gato para acercarte."></canvas><div class="walk-top"><div class="walk-badge"><strong>Los gatos del barrio</strong><span class="walk-count"></span><span class="walk-yarn-count" role="status"></span></div><button class="walk-new" type="button" aria-label="Generar otra cuadra para pasear">Otra cuadra ↗</button></div><p class="walk-help"><span>Tocá un gato para acercarte · juntá ovillos para sumar 8 mimos extra</span></p><button class="walk-greet" type="button" disabled>Saludar ♡</button></div><div class="walk-encounter" hidden></div><div class="walk-loading" role="status" hidden>Acercándonos al gatito…</div><p class="walk-sr" aria-live="polite"></p>`;
  container.append(root);
  const mapPane=root.querySelector('.walk-map'),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
  const careMount=root.querySelector('.walk-encounter'),loading=root.querySelector('.walk-loading');
  const countLabel=root.querySelector('.walk-count'),yarnLabel=root.querySelector('.walk-yarn-count'),greet=root.querySelector('.walk-greet'),live=root.querySelector('.walk-sr');
  const listeners=new AbortController(),keys=new Set(),effects=createEffects({muted:true});
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const on=(target,name,fn,options={})=>target.addEventListener(name,fn,{...options,signal:listeners.signal});
  let width=600,height=430,cols=33,grid=[],walkable=[],blocks=[],cats=[],yarns=[],yarnStock=0,seed=1,generation=0;
  let level=1,pointsInLevel=0,total=0,started=false,paused=true,destroyed=false,muted=false;
  let player={x:0,y:0,facing:1,moving:false},camera={x:0,y:0},path=[],targetCat=null;
  let phase='walk',care=null,activeCat=null,encounterToken=0,lastCareTotal=0,pendingRegeneration=false;
  let raf=0,lastTime=0,time=0,lastPublish=0,pointerDown=null,nearest=null,marker=null;
  const getState=()=>({mode:'cats',profile:selectedProfile,level,pointsInLevel,target:getLevelConfig(level).target,total,ammo:null,mapSize:getLevelConfig(level).mapSize,catCount:cats.length,started,paused,scene:phase,yarnStock,restingCats:cats.filter(cat=>cat.exhausted).length,encounterCare:activeCat?{used:activeCat.careUsed,limit:activeCat.extended?16:8,extended:activeCat.extended,exhausted:activeCat.exhausted}:null});
  const publish=()=>{if(!destroyed)onUpdate(getState());};
  const cell=(x,y)=>({x:Math.floor(x/TILE),y:Math.floor(y/TILE)});
  const index=(x,y)=>y*cols+x;
  const isWalkable=(x,y)=>x>=1&&y>=1&&x<cols-1&&y<cols-1&&grid[index(x,y)]===1;
  const hash=(x,y)=>{let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);n=(n^(n>>>13))>>>0;return (Math.imul(n,1274126177)>>>0)/4294967296;};

  function makeMap() {
    generation++;seed=Math.floor(Math.random()*1000000)+generation;cols=getLevelConfig(level).mapSize*5+3;
    grid=new Uint8Array(cols*cols);walkable=[];blocks=[];path=[];targetCat=null;marker=null;keys.clear();
    for(let y=1;y<cols-1;y++)for(let x=1;x<cols-1;x++){
      if(x%5===1||x%5===2||y%5===1||y%5===2){grid[index(x,y)]=1;walkable.push({x,y});}
    }
    for(let y=3;y<cols-1;y+=5)for(let x=3;x<cols-1;x+=5){
      const park=Math.random()<.30;
      const block={x,y,w:Math.min(3,cols-1-x),h:Math.min(3,cols-1-y),park,palette:Math.floor(Math.random()*4)};blocks.push(block);
      if(park)for(let yy=y;yy<y+block.h;yy++)for(let xx=x;xx<x+block.w;xx++){grid[index(xx,yy)]=1;walkable.push({x:xx,y:yy});}
    }
    const mid=Math.floor(cols/2/5)*5+1;
    player={x:(mid+.5)*TILE,y:(mid+.5)*TILE,facing:1,moving:false};
    const count=Math.min(5+Math.floor((level-1)/2),9),chosen=[];
    const nearby=walkable.filter(c=>Math.abs(c.x-mid)+Math.abs(c.y-mid)>=2&&Math.abs(c.x-mid)+Math.abs(c.y-mid)<=5);
    chosen.push(nearby[Math.floor(Math.random()*nearby.length)]||walkable[0]);
    for(let n=1;n<count;n++){
      let choice;
      for(let attempt=0;attempt<100;attempt++){
        const test=walkable[Math.floor(Math.random()*walkable.length)];
        if(chosen.every(c=>Math.abs(c.x-test.x)+Math.abs(c.y-test.y)>4)){choice=test;break;}
      }
      chosen.push(choice||walkable[(n*97+generation)%walkable.length]);
    }
    cats=chosen.map((c,i)=>({id:i,type:TYPES[(i+generation)%3],name:NAMES[TYPES[(i+generation)%3]],x:(c.x+.5)*TILE,y:(c.y+.5)*TILE,facing:Math.random()<.5?-1:1,met:false,careUsed:0,extended:false,exhausted:false,locked:false,target:null,wait:time+2+i*.6,phase:Math.random()*6}));
    const yarnCells=[{x:mid+1,y:mid}];
    for(let n=0;n<2;n++){
      const candidates=walkable.filter(c=>Math.abs(c.x-mid)+Math.abs(c.y-mid)>4&&yarnCells.every(p=>Math.abs(p.x-c.x)+Math.abs(p.y-c.y)>3)&&chosen.every(p=>Math.abs(p.x-c.x)+Math.abs(p.y-c.y)>1));
      if(candidates.length)yarnCells.push(candidates[Math.floor(Math.random()*candidates.length)]);
    }
    yarns=yarnCells.map((c,i)=>({id:i,x:(c.x+.5)*TILE,y:(c.y+.5)*TILE,collected:false}));
    root.dataset.mapSize=String(cols);root.dataset.mapGeneration=String(generation);pendingRegeneration=false;
    updateCount();centerCamera(true);updateNearest();draw();
  }

  function updateCount(){countLabel.textContent=`${cats.filter(cat=>cat.met).length} de ${cats.length} gatitos saludados`;yarnLabel.textContent=`Ovillos de cariño: ${yarnStock}/3`;root.dataset.yarnStock=String(yarnStock);}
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
    if(level!==before){pendingRegeneration=true;onToast(`¡Nivel ${level}! Al volver al paseo te espera otra cuadra.`);}
    publish();
  }
  async function enterEncounter(cat){
    if(paused||destroyed||phase!=='walk'||!cat)return;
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
    if(pendingRegeneration)makeMap();updateCount();updateNearest();effects.setMuted(muted||paused);
    if(!paused){unlock();startLoop();canvas.focus({preventScroll:true});}draw();publish();
  }

  function resize(){
    const rect=root.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
    width=rect.width;height=rect.height;canvas.width=Math.max(1,Math.round(width/2));canvas.height=Math.max(1,Math.round(height/2));
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);ctx.imageSmoothingEnabled=false;centerCamera(true);draw();
  }
  function pixelHeart(x,y,size=2){ctx.fillStyle='#cb7597';for(const [yy,row]of ['0110110','1111111','1111111','0111110','0011100','0001000'].entries())for(let xx=0;xx<row.length;xx++)if(row[xx]==='1')ctx.fillRect(x+(xx-3)*size,y+(yy-3)*size,size,size);}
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
      if(Math.hypot(yarn.x-player.x,yarn.y-player.y)<TILE*2.4){ctx.fillStyle='#fff7f2e8';ctx.fillRect(x-39,y-31,78,14);ctx.fillStyle='#84618b';ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillText(yarnStock>=3?'Mochila llena':'Ovillo · +8',x,y-21);}
    }
  }
  function collectYarn(){
    if(yarnStock>=3)return;
    for(const yarn of yarns){
      if(yarn.collected||Math.hypot(yarn.x-player.x,yarn.y-player.y)>18)continue;
      yarn.collected=true;yarnStock++;effects.play('pickup');updateCount();
      live.textContent='Juntaste un ovillo de cariño. Usalo en un encuentro para dar ocho mimos extra.';
      onToast('Ovillo de cariño guardado. Usalo con un gatito para +8 mimos.');publish();
      if(yarnStock>=3)break;
    }
  }
  function drawMap(){
    ctx.fillStyle='#c8d9ba';ctx.fillRect(0,0,width,height);
    const startX=Math.max(0,Math.floor(camera.x/TILE)-1),endX=Math.min(cols-1,Math.ceil((camera.x+width)/TILE)+1),startY=Math.max(0,Math.floor(camera.y/TILE)-1),endY=Math.min(cols-1,Math.ceil((camera.y+height)/TILE)+1);
    for(let y=startY;y<=endY;y++)for(let x=startX;x<=endX;x++){
      const sx=Math.round(x*TILE-camera.x),sy=Math.round(y*TILE-camera.y),road=x%5===1||x%5===2||y%5===1||y%5===2;
      if(!x||!y||x===cols-1||y===cols-1){ctx.fillStyle='#a8bd9b';ctx.fillRect(sx,sy,TILE,TILE);ctx.fillStyle='#bdcdaa';ctx.fillRect(sx+4,sy+4,24,24);continue;}
      if(road){ctx.fillStyle=hash(x,y)<.5?'#ddd5ca':'#e3d9ce';ctx.fillRect(sx,sy,TILE,TILE);ctx.fillStyle='#cfc6bd';ctx.fillRect(sx,sy,1,TILE);ctx.fillRect(sx,sy,TILE,1);if(hash(x+2,y)>.8){ctx.fillStyle='#c5bdb5';ctx.fillRect(sx+7,sy+12,4,2);}}
      else{ctx.fillStyle='#cadcba';ctx.fillRect(sx,sy,TILE,TILE);ctx.fillStyle='#adc399';ctx.fillRect(sx+8,sy+15,2,5);ctx.fillRect(sx+12,sy+12,2,7);if(hash(x,y)>.66){ctx.fillStyle=['#e8c1d4','#f1dfab','#e4c6e6'][Math.floor(hash(y,x)*3)];ctx.fillRect(sx+20,sy+7,6,6);ctx.fillStyle='#fff2c1';ctx.fillRect(sx+22,sy+9,2,2);}}
    }
    const palettes=[['#cdaaaa','#e9cbc2','#aa7686'],['#b4becd','#e4e1e8','#8593ad'],['#c5b499','#eee0c5','#ad9278'],['#b8b99a','#e4e3c7','#929775']];
    for(const block of blocks){
      const x=Math.round(block.x*TILE-camera.x),y=Math.round(block.y*TILE-camera.y),w=block.w*TILE,h=block.h*TILE;
      if(x+w<0||y+h<0||x>width||y>height)continue;
      if(block.park){
        ctx.fillStyle='#b2c39f';ctx.fillRect(x+7,y+h-13,w-14,6);ctx.fillStyle='#a78b78';ctx.fillRect(x+12,y+15,Math.min(w-24,47),12);ctx.fillStyle='#705e5e';ctx.fillRect(x+15,y+27,3,6);ctx.fillRect(x+Math.min(w-15,51),y+27,3,6);
        ctx.fillStyle='#bd8e83';ctx.fillRect(x+w-19,y+12,12,13);ctx.fillStyle='#8fae88';ctx.fillRect(x+w-22,y+7,17,10);ctx.fillStyle='#a9c299';ctx.fillRect(x+w-18,y+3,10,9);
      }else{
        const [roof,wall,edge]=palettes[block.palette];ctx.fillStyle='#8d7d7626';ctx.fillRect(x+7,y+8,w-7,h-6);ctx.fillStyle=wall;ctx.fillRect(x+4,y+8,w-10,h-12);
        ctx.fillStyle=edge;ctx.fillRect(x,y+3,w-5,7);ctx.fillStyle=roof;ctx.fillRect(x+3,y,w-11,h*.49);ctx.fillStyle=edge;for(let yy=12;yy<h*.45;yy+=13)ctx.fillRect(x+3,y+yy,w-11,2);
        const front=y+h*.55;ctx.fillStyle='#827987';ctx.fillRect(x+w*.48,front+7,17,h*.35);ctx.fillStyle='#aeb8bb';ctx.fillRect(x+12,front+8,18,18);ctx.fillStyle='#f7e9d1';ctx.fillRect(x+20,front+8,2,18);ctx.fillRect(x+12,front+16,18,2);
        ctx.fillStyle='#c59185';ctx.fillRect(x+w-23,y+h-19,13,10);ctx.fillStyle='#8ba37e';ctx.fillRect(x+w-26,y+h-26,18,10);
      }
    }
  }
  function sprite(frame,x,y,h,facing=1,bob=0){
    const w=h*frame.w/frame.h;ctx.save();ctx.translate(Math.round(x-camera.x),Math.round(y-camera.y+bob));ctx.scale(facing,1);ctx.drawImage(frame.image,-w*frame.pivot.x,-h*frame.pivot.y,w,h);ctx.restore();
  }
  function draw(){
    if(destroyed||!grid.length)return;ctx.clearRect(0,0,width,height);drawMap();drawYarns();
    if(marker&&time<marker.until){const x=Math.round(marker.x-camera.x),y=Math.round(marker.y-camera.y);ctx.strokeStyle='#b2819e';ctx.lineWidth=2;ctx.strokeRect(x-8,y-5,16,10);}
    if(path.length){ctx.fillStyle='#bd8ba582';for(let i=0;i<Math.min(path.length,14);i+=2)ctx.fillRect(path[i].x-camera.x-2,path[i].y-camera.y-2,4,4);}
    const actors=[...cats.map(cat=>({kind:'cat',y:cat.y,cat})),{kind:'player',y:player.y}].sort((a,b)=>a.y-b.y);
    for(const actor of actors){
      const cat=actor.cat,x=(cat?cat.x:player.x)-camera.x,y=(cat?cat.y:player.y)-camera.y;
      if(x< -60||y< -60||x>width+60||y>height+60)continue;
      ctx.fillStyle='#70697525';ctx.beginPath();ctx.ellipse(x,y-2,cat?16:13,5,0,0,Math.PI*2);ctx.fill();
      if(cat){
        const h=cat.type==='gris'?27:35,bob=cat.target&&!reducedMotion?Math.sin(time*11+cat.phase)*1.2:0;sprite(catSprites[cat.type],cat.x,cat.y,h,cat.facing,bob);
        if(cat.exhausted){ctx.fillStyle='#8b749a';ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.fillText('z Z',x+14,y-h-7);}
        else if(cat.met)pixelHeart(x+16,y-h-5,1);
        else if(!reducedMotion||Math.sin(time*2+cat.phase)>-.3){ctx.fillStyle='#fff8ea';ctx.fillRect(x-6,y-h-18,12,12);ctx.fillStyle='#a77f96';ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.fillText('♡',x,y-h-9);}
        if(cat===nearest){ctx.strokeStyle='#bc87a5';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,21,8,0,0,Math.PI*2);ctx.stroke();ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff8f0';ctx.fillRect(x-41,y+9,82,16);ctx.fillStyle='#73586c';ctx.fillText(cat.name.replace('Gatito ','')+' · tocar',x,y+20);}
      }else sprite(playerSprite,player.x,player.y,selectedProfile==='ella'?44:48,player.facing,player.moving&&!reducedMotion?Math.sin(time*15)*1.2:0);
    }
    // A small edge marker keeps a first encounter discoverable without a minimap.
    const awake=cats.filter(cat=>!cat.exhausted);
    if(!nearest&&awake.length){const candidate=awake.reduce((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)<Math.hypot(b.x-player.x,b.y-player.y)?a:b);const sx=candidate.x-camera.x,sy=candidate.y-camera.y;if(sx<16||sx>width-16||sy<130||sy>height-32){const x=clamp(sx,20,width-20),y=clamp(sy,135,height-62);ctx.fillStyle='#fff7eae8';ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.fill();pixelHeart(x,y,1.5);}}
  }

  function step(dt){
    time+=dt;let dx=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0),dy=(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0);
    const speed=105;player.moving=false;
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
  function frame(now){if(paused||destroyed||phase!=='walk')return;const dt=Math.min(.04,Math.max(0,(now-lastTime)/1000));lastTime=now;step(dt);draw();if(phase==='walk')raf=requestAnimationFrame(frame);}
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
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d'].includes(key)){event.preventDefault();keys.add(key);unlock();}
    else if((key==='Enter'||event.code==='Space'||key==='e')&&!event.repeat){event.preventDefault();unlock();if(nearest)void enterEncounter(nearest);else onToast('Caminá hasta un gatito o tocá uno en el mapa.');}
  });
  on(window,'keyup',event=>keys.delete(event.key.length===1?event.key.toLowerCase():event.key));
  on(canvas,'blur',()=>keys.clear());on(window,'blur',()=>{keys.clear();pointerDown=null;});
  on(greet,'click',()=>{if(nearest&&!paused){unlock();void enterEncounter(nearest);}});
  on(root.querySelector('.walk-new'),'click',()=>{if(paused||phase!=='walk')return;unlock();makeMap();effects.play('notice');onToast('Otra cuadra para recorrer. Tus puntos siguen sumando.');publish();canvas.focus({preventScroll:true});});
  function pause(){if(destroyed)return;paused=true;root.dataset.paused='true';keys.clear();pointerDown=null;cancelAnimationFrame(raf);care?.pause();effects.setMuted(true);updateNearest();draw();publish();}
  function resume(){if(destroyed||!paused)return;started=true;paused=false;root.dataset.paused='false';effects.setMuted(muted||phase!=='walk');unlock();if(care)care.resume();else startLoop();updateNearest();publish();}
  function restart(){if(destroyed)return;pause();encounterToken++;const previous=care;care=null;activeCat=null;previous?.destroy();careMount.replaceChildren();careMount.hidden=true;mapPane.hidden=false;mapPane.removeAttribute('aria-busy');loading.hidden=true;phase='walk';root.dataset.scene=phase;delete root.dataset.encounterCat;level=1;pointsInLevel=0;total=0;lastCareTotal=0;yarnStock=0;time=0;lastPublish=0;makeMap();publish();}
  function setMuted(value){muted=Boolean(value);effects.setMuted(muted||paused||phase!=='walk');care?.setMuted(muted);if(!muted&&!paused&&phase==='walk')unlock();}
  function destroy(){if(destroyed)return;encounterToken++;destroyed=true;cancelAnimationFrame(raf);listeners.abort();observer.disconnect();care?.destroy();care=null;activeCat=null;effects.dispose();root.remove();cats=[];yarns=[];grid=[];path=[];}
  const observer=new ResizeObserver(resize);observer.observe(root);makeMap();resize();publish();
  return{getState,pause,resume,restart,setMuted,destroy};
}
