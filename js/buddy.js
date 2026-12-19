import { createEffects } from './sound-effects.js';

const FACE_URL = new URL('../assets/dante-caras-8bit.png', import.meta.url).href;
const BONK_URL = new URL('../assets/dante-eliminado-8bit.png', import.meta.url).href;
const BONK_FACE_FRAME = { x: 113, y: 32, w: 720, h: 834 };
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const loadImage = src => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('No se pudo cargar la cara de Dante.'));
  img.src = src;
});

const CSS = `
.buddy-game{--buddy-ink:#45324e;display:grid;grid-template-columns:minmax(0,1fr) 90px;gap:12px;width:100%;color:var(--buddy-ink);font:inherit}
.buddy-game *{box-sizing:border-box}
.buddy-game .buddy-stage{position:relative;overflow:hidden;min-width:0;height:clamp(320px,58vh,520px);border:2px solid #eadbf1;border-radius:22px;background:#f8f0fc;box-shadow:inset 0 0 0 4px #fff8}
.buddy-game canvas{display:block;width:100%;height:100%;image-rendering:pixelated;touch-action:none;cursor:grab;outline:none}
.buddy-game canvas:active{cursor:grabbing}
.buddy-game canvas:focus-visible{outline:3px solid #a66bcd;outline-offset:-6px;border-radius:20px}
.buddy-game .buddy-tip{position:absolute;top:12px;left:12px;right:12px;margin:0;pointer-events:none;font-size:11px;line-height:1.5;letter-spacing:.015em;color:#72587e}
.buddy-game .buddy-tools{display:flex;flex-direction:column;gap:9px;align-self:start;padding-top:3px}
.buddy-game .buddy-tools-label{font-size:9px;letter-spacing:.12em;text-align:center;text-transform:uppercase;font-weight:800;color:#8f739a}
.buddy-game .buddy-tool{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:70px;padding:8px 5px;border:1px solid #eadbee;border-radius:16px;background:#fff9fd;color:var(--buddy-ink);font:inherit;font-size:11px;font-weight:700;cursor:pointer;transition:transform .15s,background .15s,border-color .15s;box-shadow:0 3px 0 #eddff1}
.buddy-game .buddy-tool:hover{transform:translateY(-2px);background:#fff}
.buddy-game .buddy-tool:active{transform:translateY(1px);box-shadow:0 1px 0 #eddff1}
.buddy-game .buddy-tool[aria-pressed=true]{background:#f0ddff;border-color:#ae7bc7;box-shadow:0 3px 0 #d5b5e8}
.buddy-game .buddy-tool:focus-visible{outline:3px solid #a66bcd;outline-offset:3px}
.buddy-game .buddy-tool svg{width:27px;height:27px;overflow:visible}
.buddy-game .buddy-mimos{margin-top:8px;background:#ffeef3;border-color:#f3d4df}
.buddy-game .buddy-sound{min-height:32px;padding:5px;font-size:10px;box-shadow:none;background:transparent;border-color:transparent;color:#80678c}
.buddy-game[data-paused=true] canvas{cursor:default}
@media(max-width:600px){.buddy-game{grid-template-columns:minmax(0,1fr) 69px;gap:8px}.buddy-game .buddy-stage{height:clamp(320px,57vh,460px);border-radius:17px}.buddy-game .buddy-tool{min-height:62px;border-radius:13px;font-size:10px}.buddy-game .buddy-tool svg{width:24px;height:24px}.buddy-game .buddy-tip{font-size:10px;top:10px;left:10px}.buddy-game .buddy-tools{gap:8px}}
@media(prefers-reduced-motion:reduce){.buddy-game .buddy-tool{transition:none}}
`;

const ICONS = {
  dedo: '<path d="M11 25V7a3 3 0 0 1 6 0v9l3-2 6 5v7l-5 5h-8l-7-8a3 3 0 0 1 4-4l1 1" fill="#efb18f" stroke="#634358" stroke-width="2" stroke-linejoin="round"/>',
  guante: '<path d="M8 22C1 21 2 10 7 7c3-3 15-3 18 1 3 4 2 11-2 14v6H10v-6Z" fill="#eb84a3" stroke="#634358" stroke-width="2"/><path d="M10 23h13M7 14l5 3v5" fill="none" stroke="#a84d77" stroke-width="2"/>',
  martillo: '<path d="m14 14 6 2-5 15-5-2Z" fill="#dfab76" stroke="#634358" stroke-width="2"/><path d="M3 5 27 11 24 21 1 15Z" fill="#ac8fda" stroke="#634358" stroke-width="2"/><path d="m5 7 1 6m18 0-2 5" stroke="#d7c6f2" stroke-width="2"/>',
  mimos: '<path d="M16 29 4 17C-3 8 7 0 16 9 25 0 35 8 28 17Z" fill="#ee94ae" stroke="#a55576" stroke-width="2"/><path d="m8 8 3-1" stroke="#fff0f5" stroke-width="3"/>'
};

/** A self-contained, touch-friendly rag doll. No score is awarded for mimos. */
export async function createBuddyGame(container, { onUpdate = () => {}, onToast = () => {}, profile = 'dante' } = {}) {
  const playerProfile = profile === 'ella' ? 'ella' : 'dante';
  const hitForceMultiplier = playerProfile === 'ella' ? 2.0 : 1;
  const faces = await loadImage(FACE_URL);
  let bonkFaces = null;
  let destroyed = false;
  loadImage(BONK_URL).then(img => { if (!destroyed) bonkFaces = img; }).catch(() => {});
  const root = document.createElement('section');
  root.className = 'buddy-game';
  root.setAttribute('aria-label', 'Dante de goma');
  root.innerHTML = `<style>${CSS}</style><div class="buddy-stage"><canvas tabindex="0" role="application" aria-label="Dante de goma. Arrastrá cualquier parte del muñeco. Enter para un toque; M para mimos."></canvas><p class="buddy-tip">Arrastrá, soltá… o probá una herramienta ♡</p></div><div class="buddy-tools" role="group" aria-label="Herramientas"><span class="buddy-tools-label">Probá</span>${['dedo','guante','martillo','mimos'].map(name => `<button type="button" class="buddy-tool${name === 'mimos' ? ' buddy-mimos' : ''}" data-tool="${name}"${name === 'mimos' ? '' : ` aria-pressed="${name === 'dedo'}"`} title="${name === 'mimos' ? 'Mimos: acomodar a Dante' : `Usar ${name}`}"><svg viewBox="0 0 32 34" aria-hidden="true">${ICONS[name]}</svg><span>${name === 'dedo' ? 'Dedito' : name[0].toUpperCase() + name.slice(1)}</span></button>`).join('')}<button type="button" class="buddy-tool buddy-sound" aria-pressed="true" aria-label="Silenciar efectos de sonido">Sonido: sí</button></div>`;
  container.append(root);
  const canvas = root.querySelector('canvas');
  const stage = root.querySelector('.buddy-stage');
  const soundButton = root.querySelector('.buddy-sound');
  const ctx = canvas.getContext('2d');
  const listeners = new AbortController();
  let width = 600, height = 430, unit = 1, points = [], links = [], pose = [];
  let level = 1, pointsInLevel = 0, total = 0, tool = 'dedo';
  let paused = false, raf = 0, lastTime = 0, accumulator = 0, simTime = 0;
  let drag = null, hover = null, faceFrame = 1, faceUntil = 0, useBonk = false, recoverAt = 0;
  let particles = [], muted = false;
  const gameSounds = createEffects();
  const HEAD = 0, NECK = 1, SL = 2, SR = 3, EL = 4, ER = 5, HL = 6, HR = 7;
  const PL = 8, PR = 9, KL = 10, KR = 11, FL = 12, FR = 13;
  const limbs = [[SL,EL],[EL,HL],[SR,ER],[ER,HR],[PL,KL],[KL,FL],[PR,KR],[KR,FR]];
  const getState = () => ({ level, pointsInLevel, target: level * 10, total, ammo: null, mapSize: null, profile: playerProfile });
  const publish = () => onUpdate(getState());
  const on = (el, type, fn, options = {}) => el.addEventListener(type, fn, { ...options, signal: listeners.signal });

  function createPose() {
    unit = clamp(Math.min(width / 345, height / 375), .65, 1.38);
    const cx = width * .51, floor = height - 30;
    const coords = [[0,-207],[0,-164],[-31,-153],[31,-153],[-46,-114],[46,-114],[-49,-76],[49,-76],[-20,-82],[20,-82],[-23,-42],[23,-42],[-25,-8],[25,-8]];
    pose = coords.map(([x,y]) => ({ x: cx + x * unit, y: floor + y * unit }));
    points = pose.map((p, i) => ({ ...p, px: p.x, py: p.y, radius: (i === HEAD ? 39 : i >= FL ? 10 : 8) * unit }));
    const pairs = [[HEAD,NECK,.8],[NECK,SL,1],[NECK,SR,1],[SL,SR,1],[SL,PL,1],[SR,PR,1],[SL,PR,.85],[SR,PL,.85],[PL,PR,1],[NECK,PL,.85],[NECK,PR,.85],[HEAD,SL,.24],[HEAD,SR,.24],...limbs.map(([a,b]) => [a,b,.92])];
    links = pairs.map(([a,b,stiffness]) => ({ a, b, stiffness, length: Math.hypot(points[a].x-points[b].x, points[a].y-points[b].y) }));
  }

  function releaseDrag() {
    if (drag && canvas.hasPointerCapture?.(drag.id)) canvas.releasePointerCapture(drag.id);
    drag = null;
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    const nextWidth = Math.max(140, rect.width - 4), nextHeight = Math.max(250, rect.height - 4);
    if (Math.abs(nextWidth-width)<1 && Math.abs(nextHeight-height)<1 && points.length) return;
    width = nextWidth; height = nextHeight;
    // The deliberate low resolution keeps generated art and drawn limbs pixelated.
    canvas.width = Math.max(1, Math.round(width / 2));
    canvas.height = Math.max(1, Math.round(height / 2));
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.imageSmoothingEnabled = false;
    releaseDrag(); createPose(); particles = [];
    draw();
  }

  function unlockAudio() {
    if (muted || destroyed) return;
    gameSounds.setMuted(muted || paused);
    return gameSounds.unlock();
  }

  function sound(kind) {
    if (muted || paused || destroyed) return;
    const event = kind === 'hit' ? ({ dedo: 'tap', guante: 'glove', martillo: 'hammer' }[tool]) : kind === 'mimos' ? 'cuddle' : kind;
    gameSounds.play(event);
  }

  function setMuted(value) {
    muted = Boolean(value);
    soundButton.textContent = `Sonido: ${muted ? 'no' : 'sí'}`;
    soundButton.setAttribute('aria-pressed', String(!muted));
    soundButton.setAttribute('aria-label', muted ? 'Activar efectos de sonido' : 'Silenciar efectos de sonido');
    gameSounds.setMuted(muted || paused);
    if (!muted && !paused) unlockAudio();
  }

  function emit(x, y, kind = 'star', count = 7) {
    for (let i = 0; i < count; i++) particles.push({ x, y, vx: (Math.random()-.5)*4, vy: -1-Math.random()*3, life: 50+Math.random()*15, type: kind, color: ['#d58db6','#ae8bc6','#f2bd71'][i%3] });
    if (particles.length > 100) particles.splice(0, particles.length - 100);
  }

  function countAction(x, y) {
    total++; pointsInLevel++;
    particles.push({ x, y: y-15, vx: 0, vy: -.8, life: 46, type: 'point', color: '#7b4c94' });
    if (pointsInLevel >= level * 10) {
      level++; pointsInLevel = 0;
      emit(width*.5, height*.3, 'heart', 18); sound('level');
      onToast(`¡Nivel ${level}! Ahora son ${level * 10} toques ♡`);
    }
    publish();
  }

  function mimos() {
    if (paused || destroyed) return;
    releaseDrag(); createPose(); recoverAt = simTime;
    faceFrame = 5; faceUntil = simTime + 2300; useBonk = false;
    emit(points[HEAD].x, points[HEAD].y, 'heart', 10); unlockAudio(); sound('mimos');
  }

  function hit(index, x, y) {
    const p = points[index], strength = { dedo: 7, guante: 15, martillo: 21 }[tool] * unit * hitForceMultiplier;
    const direction = x <= width*.51 ? 1 : -1;
    for (let i = 0; i < points.length; i++) {
      const q = points[i], distance = Math.hypot(q.x-p.x, q.y-p.y);
      const influence = Math.max(.1, 1-distance/(140*unit));
      q.px -= direction*strength*influence; q.py += strength*.65*influence;
    }
    recoverAt = simTime + 2400;
    faceFrame = tool === 'dedo' ? 3 : 4; faceUntil = simTime + 850;
    useBonk = tool === 'martillo' && Boolean(bonkFaces);
    emit(x,y); sound('hit'); countAction(x,y);
  }

  function segmentDistance(x, y, a, b) {
    const dx = b.x-a.x, dy = b.y-a.y, t = clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy || 1),0,1);
    return { distance: Math.hypot(x-a.x-t*dx,y-a.y-t*dy), t };
  }

  function pick(x,y) {
    if (Math.hypot(x-points[HEAD].x,y-points[HEAD].y)<46*unit) return HEAD;
    let inside = false;
    const polygon = [points[SL],points[SR],points[PR],points[PL]];
    for (let i=0,j=3;i<4;j=i++) {
      const a=polygon[i], b=polygon[j];
      if ((a.y>y)!==(b.y>y) && x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x) inside=!inside;
    }
    let closest = -1, best = Infinity;
    for (const [a,b] of limbs) {
      const test=segmentDistance(x,y,points[a],points[b]);
      if (test.distance<19*unit && test.distance<best) { best=test.distance; closest=test.t<.5?a:b; }
    }
    if (inside) return [NECK,PL,PR].reduce((a,b)=>Math.hypot(points[a].x-x,points[a].y-y)<Math.hypot(points[b].x-x,points[b].y-y)?a:b);
    return closest;
  }

  function pointerPosition(event) {
    const rect=canvas.getBoundingClientRect();
    return { x:(event.clientX-rect.left)*width/rect.width, y:(event.clientY-rect.top)*height/rect.height };
  }

  on(canvas,'pointerdown',event => {
    if (paused || destroyed || drag || (event.pointerType==='mouse' && event.button!==0)) return;
    unlockAudio(); const {x,y}=pointerPosition(event), index=pick(x,y); hover={x,y};
    if(index<0) return;
    event.preventDefault(); canvas.focus({preventScroll:true});
    const p=points[index];
    drag={id:event.pointerId,index,startX:x,startY:y,x,y,dx:p.x-x,dy:p.y-y,moved:false,vx:0,vy:0,lastAt:event.timeStamp};
    canvas.setPointerCapture(event.pointerId);
  });

  on(canvas,'pointermove',event => {
    if(paused || destroyed) return;
    const {x,y}=pointerPosition(event); hover={x,y};
    if(!drag || drag.id!==event.pointerId) return;
    event.preventDefault();
    const elapsed=Math.max(8,event.timeStamp-drag.lastAt);
    drag.vx=clamp((x-drag.x)*16.67/elapsed,-24,24); drag.vy=clamp((y-drag.y)*16.67/elapsed,-24,24);
    drag.x=x; drag.y=y; drag.lastAt=event.timeStamp;
    if(Math.hypot(x-drag.startX,y-drag.startY)>5) { drag.moved=true; recoverAt=simTime+2400; faceFrame=3; faceUntil=simTime+700; useBonk=false; }
  });

  on(canvas,'pointerup',event => {
    if(!drag || drag.id!==event.pointerId) return;
    const current=drag; releaseDrag();
    if(paused || destroyed) return;
    if(current.moved) {
      const p=points[current.index];
      const fresh=event.timeStamp-current.lastAt<100;
      p.px=p.x-(fresh?current.vx:0); p.py=p.y-(fresh?current.vy:0);
      faceFrame=4; faceUntil=simTime+800; recoverAt=simTime+2400;
      emit(p.x,p.y); sound('hit'); countAction(p.x,p.y);
    } else hit(current.index,current.x,current.y);
    if(event.pointerType==='touch') hover=null;
  });
  on(canvas,'pointercancel',() => { releaseDrag(); hover=null; });
  on(canvas,'lostpointercapture',event => { if(drag?.id===event.pointerId) drag=null; });
  on(canvas,'pointerleave',() => { if(!drag) hover=null; });
  on(canvas,'contextmenu',event => event.preventDefault());
  on(canvas,'keydown',event => {
    if(paused || destroyed || event.repeat) return;
    if(event.key==='Enter' || event.code==='Space') { event.preventDefault(); unlockAudio(); hit(NECK,points[NECK].x-1,points[NECK].y); }
    if(event.key.toLowerCase()==='m') { event.preventDefault(); mimos(); }
  });
  for(const button of root.querySelectorAll('[data-tool]')) on(button,'click',() => {
    if(button.dataset.tool==='mimos') { mimos(); return; }
    tool=button.dataset.tool;
    for(const candidate of root.querySelectorAll('[aria-pressed][data-tool]')) candidate.setAttribute('aria-pressed',String(candidate===button));
  });
  on(soundButton,'click',() => { setMuted(!muted); if(!muted) { unlockAudio(); sound('mimos'); } });

  function constrainBounds(p) {
    const velocityX=p.x-p.px, velocityY=p.y-p.py, floor=height-23;
    const boundedX=clamp(p.x,p.radius+8,width-p.radius-8), boundedY=clamp(p.y,p.radius+12,floor-p.radius);
    if(boundedX!==p.x) { p.x=boundedX; p.px=p.x+velocityX*.5; }
    if(boundedY!==p.y) { p.y=boundedY; p.py=p.y+velocityY*.43; p.px=p.x-velocityX*.86; }
  }

  function step() {
    simTime += 1000/60;
    for(let i=0;i<points.length;i++) {
      const p=points[i], vx=clamp((p.x-p.px)*.984,-32,32), vy=clamp((p.y-p.py)*.984,-32,32);
      p.px=p.x; p.py=p.y; p.x+=vx; p.y+=vy+.34*unit;
      if(!drag && simTime>recoverAt) { p.x+=(pose[i].x-p.x)*.018; p.y+=(pose[i].y-p.y)*.027; }
    }
    for(let iteration=0;iteration<9;iteration++) {
      for(const {a,b,length,stiffness} of links) {
        const p=points[a],q=points[b],dx=q.x-p.x,dy=q.y-p.y,distance=Math.hypot(dx,dy)||.01;
        const correction=(distance-length)/distance*.5*stiffness;
        p.x+=dx*correction;p.y+=dy*correction;q.x-=dx*correction;q.y-=dy*correction;
      }
      if(drag?.moved) {
        const p=points[drag.index];
        p.x=clamp(drag.x+drag.dx,p.radius+8,width-p.radius-8);
        p.y=clamp(drag.y+drag.dy,p.radius+12,height-23-p.radius);
        p.px=p.x; p.py=p.y;
      }
      for(const p of points) constrainBounds(p);
    }
    for(const p of particles) { p.x+=p.vx;p.y+=p.vy;p.vy+=.035;p.life--; }
    particles=particles.filter(p=>p.life>0);
  }

  function heart(x,y,size,color) {
    ctx.fillStyle=color;
    const pattern=['0110110','1111111','1111111','0111110','0011100','0001000'];
    pattern.forEach((row,yy)=>[...row].forEach((cell,xx)=>{if(cell==='1') ctx.fillRect(x+(xx-3.5)*size,y+(yy-3)*size,size,size);}));
  }

  function drawRoom() {
    ctx.fillStyle='#faf2fc';ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#f2e6f7';
    for(let x=20;x<width;x+=68) ctx.fillRect(x,0,2,height*.83);
    const floor=height*.83;
    ctx.fillStyle='#e9d9ee';ctx.fillRect(0,floor,width,height-floor);
    ctx.fillStyle='#d9c4e0';ctx.fillRect(0,floor, width,4);
    ctx.fillStyle='#efdfeb';ctx.fillRect(width*.19,height-28,width*.62,10);
    ctx.fillStyle='#e5ccdf';ctx.fillRect(width*.22,height-25,width*.56,4);
    const wx=width-82,wy=height*.17;
    ctx.fillStyle='#ddcae9';ctx.fillRect(wx-4,wy-4,62,74);
    ctx.fillStyle='#e7e9ff';ctx.fillRect(wx,wy,54,66);
    ctx.fillStyle='#fff9ff';ctx.fillRect(wx+24,wy,5,66);ctx.fillRect(wx,wy+28,54,5);
    heart(width*.12,height*.25,2.2,'#eeb8cd');
    ctx.fillStyle='#d5bddf';ctx.fillRect(width*.15,height*.43,4,12);ctx.fillRect(width*.15-4,height*.43+4,12,4);
    ctx.fillStyle='#c7a9d9';ctx.fillRect(13,height-53,35,25);
    ctx.fillStyle='#dec6ea';ctx.fillRect(10,height-58,41,8);
    heart(30,height-40,1,'#fff0f6');
  }

  function strokeLimb(a,b,size,color) {
    ctx.lineCap='square';ctx.lineJoin='bevel';
    ctx.beginPath();ctx.moveTo(points[a].x,points[a].y);ctx.lineTo(points[b].x,points[b].y);
    ctx.strokeStyle='#38253d';ctx.lineWidth=(size+5)*unit;ctx.stroke();
    ctx.strokeStyle=color;ctx.lineWidth=size*unit;ctx.stroke();
  }

  function drawDante() {
    strokeLimb(PL,KL,22,'#5b668f');strokeLimb(KL,FL,20,'#4b567e');
    strokeLimb(PR,KR,22,'#5b668f');strokeLimb(KR,FR,20,'#4b567e');
    for(const index of [FL,FR]) { const p=points[index];ctx.fillStyle='#382b43';ctx.fillRect(p.x-13*unit,p.y-4*unit,27*unit,12*unit);ctx.fillStyle='#726276';ctx.fillRect(p.x-11*unit,p.y+3*unit,23*unit,4*unit); }
    for(const [a,b] of limbs.slice(0,4)) strokeLimb(a,b,14,'#e9ab87');
    for(const index of [HL,HR]) { const p=points[index];ctx.fillStyle='#38253d';ctx.fillRect(p.x-9*unit,p.y-9*unit,18*unit,18*unit);ctx.fillStyle='#e9ab87';ctx.fillRect(p.x-6*unit,p.y-6*unit,12*unit,12*unit); }
    ctx.beginPath();[SL,SR,PR,PL].forEach((index,i)=>{const p=points[index];i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);});ctx.closePath();
    ctx.strokeStyle='#38253d';ctx.lineWidth=6*unit;ctx.lineJoin='bevel';ctx.stroke();ctx.fillStyle='#e9ab87';ctx.fill();
    const a=points[SL],b=points[PL],r=points[SR];
    ctx.strokeStyle='#65505e';ctx.lineWidth=2.6*unit;ctx.beginPath();ctx.moveTo(a.x+(r.x-a.x)*.18,a.y+(r.y-a.y)*.18+6*unit);ctx.lineTo(a.x+14*unit,a.y+16*unit);ctx.lineTo(a.x+6*unit,a.y+28*unit);ctx.moveTo(a.x+14*unit,a.y+16*unit);ctx.lineTo(a.x+24*unit,a.y+27*unit);ctx.stroke();
    ctx.strokeStyle='#37415f';ctx.lineWidth=7*unit;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(points[PR].x,points[PR].y);ctx.stroke();
    strokeLimb(NECK,HEAD,20,'#e9ab87');
    const head=points[HEAD],neck=points[NECK],size=91*unit;
    const angle=Math.atan2(head.y-neck.y,head.x-neck.x)+Math.PI/2;
    ctx.save();ctx.translate(head.x,head.y);ctx.rotate(angle);
    const special=useBonk && simTime<faceUntil && bonkFaces;
    if(special) {
      // This sheet contains a head and a body, not equally sized animation cells.
      const {x,y,w,h}=BONK_FACE_FRAME,drawWidth=size*w/h;
      ctx.drawImage(bonkFaces,x,y,w,h,-drawWidth/2,-size/2,drawWidth,size);
    } else {
      const frame=simTime<faceUntil?faceFrame:1,sw=faces.naturalWidth/3,sh=faces.naturalHeight/2;
      ctx.drawImage(faces,(frame%3)*sw,Math.floor(frame/3)*sh,sw,sh,-size/2,-size/2,size,size);
    }
    ctx.restore();
  }

  function draw() {
    if(destroyed || !points.length) return;
    ctx.clearRect(0,0,width,height);drawRoom();drawDante();
    for(const p of particles) {
      ctx.globalAlpha=Math.min(1,p.life/18);
      if(p.type==='heart') heart(p.x,p.y,1.5,p.color);
      else if(p.type==='point') {ctx.fillStyle=p.color;ctx.font='bold 17px monospace';ctx.textAlign='center';ctx.fillText('+1',p.x,p.y);}
      else {ctx.fillStyle=p.color;ctx.fillRect(p.x-2,p.y-6,4,12);ctx.fillRect(p.x-6,p.y-2,12,4);}
    }
    ctx.globalAlpha=1;
    if(hover && !drag && !paused) {
      const {x,y}=hover;ctx.globalAlpha=.85;
      if(tool==='martillo') {ctx.fillStyle='#704d65';ctx.fillRect(x+12,y-8,6,24);ctx.fillStyle='#ad8bd5';ctx.fillRect(x+2,y-17,27,13);}
      else if(tool==='guante') {ctx.fillStyle='#91516c';ctx.fillRect(x+7,y-12,24,24);ctx.fillStyle='#ed8eaa';ctx.fillRect(x+5,y-14,23,19);ctx.fillStyle='#f9b3c9';ctx.fillRect(x+9,y-11,7,5);}
      else {ctx.fillStyle='#8b5b65';ctx.fillRect(x+9,y-13,8,24);ctx.fillRect(x+9,y+2,18,15);ctx.fillStyle='#f2b99a';ctx.fillRect(x+11,y-11,4,21);ctx.fillRect(x+11,y+4,14,11);}
      ctx.globalAlpha=1;
    }
  }

  function frame(now) {
    if(paused || destroyed) return;
    accumulator += Math.min((now-lastTime)/1000,.05);lastTime=now;
    while(accumulator>=1/60) {step();accumulator-=1/60;}
    draw();raf=requestAnimationFrame(frame);
  }

  function pause() {
    paused=true;root.dataset.paused='true';cancelAnimationFrame(raf);releaseDrag();hover=null;
    gameSounds.setMuted(true);
    draw();
  }

  function resume() {
    if(destroyed || !paused) return;
    paused=false;root.dataset.paused='false';lastTime=performance.now();accumulator=0;
    gameSounds.setMuted(muted); unlockAudio();
    raf=requestAnimationFrame(frame);
  }

  function restart() {
    if(destroyed) return;
    releaseDrag();level=1;pointsInLevel=0;total=0;simTime=0;recoverAt=0;
    particles=[];faceFrame=1;faceUntil=0;useBonk=false;createPose();publish();draw();
  }

  function destroy() {
    if(destroyed) return;
    pause();destroyed=true;listeners.abort();observer.disconnect();
    gameSounds.dispose();
    root.remove();points=[];links=[];particles=[];
  }

  const observer=new ResizeObserver(resize);observer.observe(stage);
  resize();publish();lastTime=performance.now();raf=requestAnimationFrame(frame);
  return { pause, resume, destroy, restart, getState, setMuted };
}
