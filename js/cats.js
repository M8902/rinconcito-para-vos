import { getLevelConfig } from './progress.js';
import { createEffects } from './sound-effects.js';

const BASE = new URL('../', import.meta.url);
const TYPES = ['naranja', 'gris', 'carey'];
const LABELS = { naranja: 'Gatito naranja', gris: 'Gatito gris', carey: 'Gatito tricolor' };
const PALETTES = [
  { sky: '#f8edf5', meadow: '#e8efde', lawn: '#dfebd4', grass: '#d1dfbc', flowerA: '#d9b8e8', flowerB: '#edb1c5' },
  { sky: '#edf3fb', meadow: '#e6efec', lawn: '#d8e9df', grass: '#bfd8c5', flowerA: '#efbed2', flowerB: '#e8ca96' },
  { sky: '#fbefe5', meadow: '#eff0dc', lawn: '#e5ebd0', grass: '#cbd9b2', flowerA: '#d2b6e8', flowerB: '#efb4bb' }
];
const PET_COOLDOWN = 300;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
let instance = 0;

const CSS = `
.cats-game{position:relative;display:block;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;border-radius:inherit;background:#f0f2e8;isolation:isolate}
.cats-game canvas{display:block;width:100%;height:100%;touch-action:none;image-rendering:pixelated;outline:none;cursor:none}
.cats-game canvas:focus-visible{outline:3px solid #b88ac7;outline-offset:-6px;border-radius:inherit}
.cats-game .cats-instructions{position:absolute;z-index:1;left:16px;right:16px;top:13px;margin:0;color:#6c5873;font:inherit;font-size:11px;line-height:1.5;text-align:center;pointer-events:none;text-wrap:balance}
.cats-game .cats-instructions span{display:inline-block;padding:5px 12px;border:1px solid #fff9;border-radius:14px;background:#fff8f1df;box-shadow:0 2px 8px #8a688410}
.cats-game .cats-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.cats-game[data-paused=true] canvas{cursor:default}
@media(max-width:480px){.cats-game .cats-instructions{left:9px;right:9px;top:10px;font-size:10px}}
`;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No se pudieron cargar los gatitos.'));
    image.src = new URL(src, BASE).href;
  });
}

// Runtime texture preparation only; the original PNG files stay unchanged.
function textureFrame(image, entry, fallback) {
  const proposed = entry?.frame || fallback;
  const valid = proposed && ['x','y','w','h'].every(key => Number.isFinite(proposed[key])) && proposed.w > 0 && proposed.h > 0 && proposed.x >= 0 && proposed.y >= 0 && proposed.x + proposed.w <= image.naturalWidth && proposed.y + proposed.h <= image.naturalHeight;
  const frame = valid ? proposed : fallback;
  const texture = document.createElement('canvas');
  texture.width = Math.round(frame.w); texture.height = Math.round(frame.h);
  const context = texture.getContext('2d', { willReadFrequently: true });
  context.imageSmoothingEnabled = false;
  context.drawImage(image, frame.x, frame.y, frame.w, frame.h, 0, 0, texture.width, texture.height);
  const pixels = context.getImageData(0, 0, texture.width, texture.height);
  for (let index = 3; index < pixels.data.length; index += 4) pixels.data[index] = pixels.data[index] < 128 ? 0 : 255;
  context.putImageData(pixels, 0, 0);
  return { image: texture, w: texture.width, h: texture.height, pivot: { x: clamp(Number(entry?.pivot?.x) || .5, 0, 1), y: clamp(Number(entry?.pivot?.y) || .99, 0, 1) } };
}

/** A calm garden, initially paused. One valid stroke or tap equals one mimo. */
export async function createCatsGame(container, { profile = 'dante', onUpdate = () => {}, onToast = () => {} } = {}) {
  const selectedProfile = profile === 'ella' ? 'ella' : 'dante';
  const atlas = await fetch(new URL('assets/atlas.json', BASE)).then(response => response.ok ? response.json() : {}).catch(() => ({}));
  const catSheet = atlas.sheets?.gatitos;
  const handSheet = atlas.sheets?.[selectedProfile === 'ella' ? 'controles' : 'controles_dante'];
  const images = await Promise.allSettled([
    loadImage(catSheet?.image || 'assets/gatitos-8bit.png'),
    loadImage(handSheet?.image || `assets/controles-${selectedProfile}-8bit.png`)
  ]);
  if (images[0].status !== 'fulfilled') throw images[0].reason;
  const sheet = images[0].value, sprites = {};
  for (let index = 0; index < TYPES.length; index++) {
    const type = TYPES[index], w = sheet.naturalWidth / 3, h = sheet.naturalHeight / 2;
    sprites[type] = {
      idle: textureFrame(sheet, catSheet?.frames?.[type], { x: index*w, y: 0, w, h }),
      happy: textureFrame(sheet, catSheet?.frames?.[`${type}_mimos`], { x: index*w, y: h, w, h })
    };
  }
  const handFallback = selectedProfile === 'ella' ? { x: 161, y: 140, w: 396, h: 413 } : { x: 161, y: 168, w: 401, h: 385 };
  const hand = images[1].status === 'fulfilled' ? textureFrame(images[1].value, handSheet?.frames?.mano_reposo, handFallback) : null;
  const effects = createEffects({ muted: true });
  const root = document.createElement('section');
  const descriptionId = `cats-help-${++instance}`;
  root.className = 'cats-game'; root.dataset.paused = 'true';
  root.setAttribute('aria-label', 'Jardín de gatitos');
  root.innerHTML = `<style>${CSS}</style><canvas tabindex="0" role="application" aria-label="Acariciar gatitos. Flechas para elegir un gato; Enter o Espacio para acariciarlo." aria-describedby="${descriptionId}"></canvas><p class="cats-instructions" id="${descriptionId}"><span>Tocá un michi o pasá la mano con el botón apretado ♡</span></p><p class="cats-sr-only" aria-live="polite" aria-atomic="true"></p>`;
  container.append(root);
  const canvas = root.querySelector('canvas'), context = canvas.getContext('2d');
  const live = root.querySelector('[aria-live]');
  const events = new AbortController();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 480, height = 360, columns = 2, cats = [], selected = 0, hearts = [];
  let level = 1, pointsInLevel = 0, total = 0, paused = true, started = false, destroyed = false;
  let muted = false, raf = 0, lastFrame = 0, time = 0, lastPetAt = -Infinity, lastPurrAt = -Infinity;
  let pointer = null, activePointer = null, lastStroke = null, keyboardSelection = false;
  const on = (target, name, handler, options = {}) => target.addEventListener(name, handler, { ...options, signal: events.signal });
  const getState = () => ({ mode: 'cats', profile: selectedProfile, level, pointsInLevel, target: getLevelConfig(level).target, total, ammo: null, mapSize: null, catCount: cats.length, started, paused });
  const publish = () => onUpdate(getState());

  function layoutCats() {
    if (!cats.length) return;
    columns = width >= 610 ? Math.min(3, cats.length) : Math.min(2, cats.length);
    if (cats.length === 4) columns = 2;
    const rows = Math.ceil(cats.length / columns);
    const side = Math.min(28, width * .06), top = Math.min(66, height * .18), bottom = Math.min(33, height * .09);
    const cellW = (width - side*2) / columns, cellH = (height - top - bottom) / rows;
    const frames = Object.values(sprites).flatMap(value => [value.idle, value.happy]);
    const sourceW = Math.max(...frames.map(frame => frame.w)), sourceH = Math.max(...frames.map(frame => frame.h));
    // Equal source-pixel scale keeps the reclining grey cat naturally shorter.
    const scale = Math.max(.01, Math.min(cellW*.76/sourceW, cellH*.78/sourceH, 164/sourceH));
    cats.forEach((cat, index) => {
      const row = Math.floor(index / columns), column = index % columns;
      const rowCount = Math.min(columns, cats.length - row*columns);
      cat.x = side + (column + .5 + (columns-rowCount)/2)*cellW;
      cat.y = top + (row+1)*cellH - cellH*.1;
      cat.scale = scale;
      const variants = [sprites[cat.type].idle, sprites[cat.type].happy];
      const left = Math.min(...variants.map(frame => -frame.pivot.x*frame.w*scale));
      const right = Math.max(...variants.map(frame => (1-frame.pivot.x)*frame.w*scale));
      const above = Math.min(...variants.map(frame => -frame.pivot.y*frame.h*scale));
      const below = Math.max(...variants.map(frame => (1-frame.pivot.y)*frame.h*scale));
      cat.bounds = { left: cat.x+left, right: cat.x+right, top: cat.y+above, bottom: cat.y+below };
    });
  }

  function newGarden() {
    const count = level <= 3 ? 3 : level <= 5 ? 4 : 5;
    const order = [...TYPES];
    for (let index = order.length-1; index > 0; index--) {
      const other = Math.floor(Math.random()*(index+1));
      [order[index],order[other]] = [order[other],order[index]];
    }
    cats = Array.from({ length: count }, (_, index) => ({ type: order[index%order.length], happyUntil: 0, phase: index*1.7, scale: 1 }));
    selected = Math.min(selected, cats.length-1);
    layoutCats();
  }

  function releasePointer() {
    const id = activePointer; activePointer = null; lastStroke = null;
    if (id !== null && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  }

  function resize() {
    const rect = root.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    width = rect.width; height = rect.height;
    canvas.width = Math.max(1, Math.round(width/2)); canvas.height = Math.max(1, Math.round(height/2));
    context.setTransform(canvas.width/width, 0, 0, canvas.height/height, 0, 0);
    context.imageSmoothingEnabled = false;
    releasePointer(); pointer = null; layoutCats(); draw();
  }

  function unlockSound() {
    if (!muted && !paused && !destroyed) Promise.resolve(effects.unlock()).catch(() => {});
  }

  function addHearts(cat, count = 4) {
    const b = cat.bounds;
    for (let index = 0; index < count; index++) hearts.push({ x: cat.x + (Math.random()-.5)*(b.right-b.left)*.55, y: b.top+8, vx: (Math.random()-.5)*.025, vy: -.025-Math.random()*.018, age: 0, life: 700+Math.random()*300, color: ['#e7a2b9','#bfa0cf','#eabf83'][index%3], size: 1.2+Math.random()*.6 });
    if (hearts.length > 60) hearts.splice(0, hearts.length-60);
  }

  function pet(cat, position) {
    if (paused || !started || destroyed || !cat || time-lastPetAt < PET_COOLDOWN) return false;
    lastPetAt = time; lastStroke = { ...position }; selected = cats.indexOf(cat);
    cat.happyUntil = time+1150; addHearts(cat);
    unlockSound();
    const pan = clamp(cat.x/width*2-1, -.8, .8);
    effects.play('pet', { pan });
    if (time-lastPurrAt > 1800) { effects.play('purr', { pan }); lastPurrAt = time; }
    pointsInLevel++; total++;
    live.textContent = `${LABELS[cat.type]} está contento. ${pointsInLevel} de ${getLevelConfig(level).target} mimos.`;
    if (pointsInLevel >= getLevelConfig(level).target) {
      level++; pointsInLevel = 0; newGarden(); effects.play('level');
      const message = `¡Nivel ${level}! ${getLevelConfig(level).target} mimos para nuestros michis ♡`;
      live.textContent = message; onToast(message);
    }
    publish(); return true;
  }

  function catAt(x, y) {
    return cats.find(cat => {
      const b = cat.bounds, rx = (b.right-b.left)*.53, ry = (b.bottom-b.top)*.52;
      return ((x-(b.left+b.right)/2)/rx)**2 + ((y-(b.top+b.bottom)/2)/ry)**2 <= 1;
    });
  }

  function positionOf(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX-rect.left)*width/rect.width, y: (event.clientY-rect.top)*height/rect.height };
  }

  on(canvas, 'pointerdown', event => {
    if (paused || destroyed || activePointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault(); keyboardSelection = false; unlockSound(); canvas.focus({ preventScroll: true });
    pointer = { ...positionOf(event), expires: Infinity }; activePointer = event.pointerId; lastStroke = { ...pointer };
    canvas.setPointerCapture(event.pointerId);
    pet(catAt(pointer.x,pointer.y), pointer);
  });
  on(canvas, 'pointermove', event => {
    if (paused || destroyed || (activePointer !== null && activePointer !== event.pointerId)) return;
    pointer = { ...positionOf(event), expires: Infinity };
    if (activePointer !== event.pointerId) return;
    event.preventDefault();
    if (event.pointerType === 'mouse' && !(event.buttons & 1)) { releasePointer(); return; }
    const cat = catAt(pointer.x,pointer.y);
    if (!cat) return;
    const needed = clamp((cat.bounds.right-cat.bounds.left)*.08, 8, 16);
    if (!lastStroke || Math.hypot(pointer.x-lastStroke.x,pointer.y-lastStroke.y) >= needed) pet(cat, pointer);
  });
  on(canvas, 'pointerup', event => {
    if (activePointer !== event.pointerId) return;
    releasePointer(); if (event.pointerType !== 'mouse' && pointer) pointer.expires = time+450;
  });
  on(canvas, 'pointercancel', () => { releasePointer(); pointer = null; });
  on(canvas, 'lostpointercapture', event => { if (activePointer === event.pointerId) { activePointer = null; lastStroke = null; } });
  on(canvas, 'pointerleave', () => { if (activePointer === null) pointer = null; });
  on(canvas, 'contextmenu', event => event.preventDefault());
  on(canvas, 'keydown', event => {
    if (paused || !started || destroyed || event.repeat) return;
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
    if (delta !== undefined) {
      event.preventDefault(); keyboardSelection = true; selected = (selected+delta+cats.length)%cats.length;
      live.textContent = `${LABELS[cats[selected].type]}, ${selected+1} de ${cats.length}. Enter para acariciar.`;
    } else if (event.key === 'Enter' || event.code === 'Space') {
      event.preventDefault(); keyboardSelection = true;
      const cat = cats[selected], b = cat.bounds;
      pointer = { x: cat.x, y: b.top+(b.bottom-b.top)*.35, expires: time+650 };
      pet(cat, pointer);
    }
  });

  function pixelHeart(x,y,size,color) {
    context.fillStyle = color;
    ['0110110','1111111','1111111','0111110','0011100','0001000'].forEach((row,yy) => {
      for (let xx = 0; xx < row.length; xx++) if (row[xx] === '1') context.fillRect(x+(xx-3.5)*size, y+(yy-3)*size, size, size);
    });
  }

  function flower(x,y,color,size=2) {
    context.fillStyle='#aac39f'; context.fillRect(x-1,y,2,9);
    context.fillStyle=color;context.fillRect(x-size*1.5,y-size*2,size*3,size);context.fillRect(x-size*2.5,y-size,size*5,size*2);context.fillRect(x-size*1.5,y+size,size*3,size);
    context.fillStyle='#f7df9e';context.fillRect(x-size*.5,y-size*.5,size,size);
  }

  function drawGarden() {
    const palette = PALETTES[(level-1)%PALETTES.length];
    context.fillStyle=palette.sky;context.fillRect(0,0,width,height);
    context.fillStyle=palette.meadow;context.fillRect(0,height*.24,width,height*.76);
    context.fillStyle=palette.lawn;context.fillRect(0,height*.46,width,height*.54);
    const fenceY=Math.max(42,height*.17),fenceH=Math.min(48,height*.14);
    context.fillStyle='#fff8ed';
    for (let x=-5;x<width;x+=34) {context.fillRect(x,fenceY,19,fenceH);context.fillRect(x+4,fenceY-5,11,5);}
    context.fillRect(0,fenceY+13,width,7);context.fillRect(0,fenceY+fenceH-12,width,6);
    context.fillStyle='#e0cfdd';context.fillRect(0,fenceY+fenceH,width,3);
    context.fillStyle=palette.grass;
    for(let i=0;i<9;i++) {const x=(i*.119+.03)*width,y=height*.41+(i%3)*height*.17;context.fillRect(x,y,5,2);context.fillRect(x+6,y-3,2,5);}
    flower(15,height*.49,palette.flowerA,2);flower(width-16,height*.58,palette.flowerB,2.2);
    flower(width*.13,height-18,palette.flowerB,1.8);flower(width*.86,height-14,palette.flowerA,2);
    context.fillStyle='#d8b1a7';context.fillRect(width-38,height-42,24,23);
    context.fillStyle='#e6c2b5';context.fillRect(width-42,height-46,32,7);
    context.fillStyle='#a0bd95';context.fillRect(width-28,height-60,4,17);context.fillRect(width-36,height-57,12,6);context.fillRect(width-26,height-65,12,7);
  }

  function drawCat(cat,index) {
    const happy = time < cat.happyUntil, frame = sprites[cat.type][happy ? 'happy' : 'idle'];
    const w = frame.w*cat.scale, h = frame.h*cat.scale;
    const bounce = reducedMotion ? 0 : Math.sin(time*.002+cat.phase)*.65;
    context.fillStyle='#bac9b14d';context.beginPath();context.ellipse(cat.x,cat.y+1,w*.4,Math.max(3,w*.05),0,0,Math.PI*2);context.fill();
    if (keyboardSelection && selected === index) {
      context.strokeStyle='#ad82b6';context.lineWidth=2;context.setLineDash([4,4]);context.strokeRect(cat.bounds.left-5,cat.bounds.top-5,cat.bounds.right-cat.bounds.left+10,cat.bounds.bottom-cat.bounds.top+10);context.setLineDash([]);
    }
    context.drawImage(frame.image,cat.x-frame.pivot.x*w,cat.y-frame.pivot.y*h+bounce,w,h);
    if (happy) pixelHeart(cat.x,cat.bounds.top-8,1.25,'#d98cae');
  }

  function drawHand() {
    if (!hand || !pointer || paused || time > pointer.expires) return;
    const size = clamp(width*.15,53,82),h = size*hand.h/hand.w;
    const stroking = activePointer !== null || time-lastPetAt<280;
    const angle = reducedMotion ? -.15 : -.15+(stroking?Math.sin(time*.012)*.09:0);
    context.save();context.translate(pointer.x+size*.12,pointer.y+size*.2);context.rotate(angle);
    context.globalAlpha=.96;
    context.drawImage(hand.image,-size*.35,-h*.35,size,h);
    context.restore();
  }

  function draw() {
    if (destroyed) return;
    context.clearRect(0,0,width,height);drawGarden();cats.forEach(drawCat);
    for(const heart of hearts) {context.globalAlpha=clamp(1-heart.age/heart.life,0,1);pixelHeart(heart.x,heart.y,heart.size,heart.color);}
    context.globalAlpha=1;drawHand();
  }

  function tick(now) {
    if (paused || destroyed) return;
    const elapsed = Math.min(50,Math.max(0,now-lastFrame));lastFrame=now;time+=elapsed;
    for (const heart of hearts) {heart.age+=elapsed;if(!reducedMotion){heart.x+=heart.vx*elapsed;heart.y+=heart.vy*elapsed;}}
    hearts=hearts.filter(heart=>heart.age<heart.life);draw();raf=requestAnimationFrame(tick);
  }

  function setMuted(value) {muted=Boolean(value);effects.setMuted(muted||paused);}
  function pause() {
    if (destroyed) return;
    paused=true;root.dataset.paused='true';cancelAnimationFrame(raf);releasePointer();pointer=null;
    effects.setMuted(true);draw();publish();
  }
  function resume() {
    if (destroyed || !paused) return;
    paused=false;started=true;root.dataset.paused='false';effects.setMuted(muted);unlockSound();
    lastFrame=performance.now();raf=requestAnimationFrame(tick);publish();
  }
  function restart() {
    if (destroyed) return;
    releasePointer();pointer=null;hearts=[];level=1;pointsInLevel=0;total=0;time=0;
    lastPetAt=-Infinity;lastPurrAt=-Infinity;selected=0;newGarden();draw();publish();
  }
  function destroy() {
    if (destroyed) return;
    destroyed=true;cancelAnimationFrame(raf);releasePointer();events.abort();observer.disconnect();effects.dispose();
    root.remove();cats=[];hearts=[];pointer=null;
  }

  newGarden();
  canvas.width=240;canvas.height=180;context.setTransform(.5,0,0,.5,0,0);context.imageSmoothingEnabled=false;
  const observer = new ResizeObserver(resize);observer.observe(root);
  resize();draw();publish();
  return { pause, resume, restart, destroy, getState, setMuted };
}
