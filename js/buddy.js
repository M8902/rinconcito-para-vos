import {createBuddyChallenge,advanceBuddyChallenge} from './buddy-challenges.js?v=1';
import { createEffects } from './sound-effects.js?v=20261218-c';
import { loadPlayerHands } from './player-hands.js?v=20261218-c';
import { getRecord } from './progress.js?v=20261218-c';
import { loadWorldProps, drawWorldProp } from './world-props.js?v=20261219-g';

const FACE_URL = new URL('../assets/dante-caras-8bit.png', import.meta.url).href;
const BONK_URL = new URL('../assets/dante-eliminado-8bit.png', import.meta.url).href;
const BONK_FACE_FRAME = { x: 113, y: 32, w: 720, h: 834 };
const ROOM_SCALE = 1.22;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const loadImage = src => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('No se pudo cargar la cara de Dante.'));
  img.src = src;
});

const CSS = `
.buddy-game{--buddy-ink:#eee0d8;display:grid;grid-template-columns:minmax(0,1fr) 78px;gap:10px;width:100%;color:var(--buddy-ink);font:inherit}
.buddy-game *{box-sizing:border-box}
.buddy-game .buddy-stage{position:relative;overflow:hidden;min-width:0;height:clamp(320px,58vh,520px);border:2px solid #42435b;border-radius:22px;background:#171d2b;box-shadow:inset 0 0 0 4px #a5adc00a}
.buddy-game canvas{display:block;width:100%;height:100%;image-rendering:pixelated;touch-action:none;cursor:none;outline:none}
.buddy-game canvas:focus-visible{outline:3px solid #a66bcd;outline-offset:-6px;border-radius:20px}
.buddy-game .buddy-tip{position:absolute;top:41px;left:12px;right:12px;margin:0;pointer-events:none;font-size:10px;line-height:1.4;letter-spacing:.01em;color:#d2c4cf;text-wrap:balance;text-align:center}
.buddy-game .buddy-chips{position:absolute;top:11px;left:11px;right:11px;display:flex;align-items:center;justify-content:space-between;gap:5px;pointer-events:none}
.buddy-game .buddy-chip{padding:4px 8px;border:1px solid #51506a;border-radius:15px;background:#23283aeb;color:#edd6c4;font-size:9px;font-weight:800;line-height:1.25}
.buddy-game .buddy-combo{background:#563449;color:#f4bfce;transition:transform .15s}
.buddy-game .buddy-combo.is-active{transform:scale(1.08);border-color:#b97c90}
.buddy-game .buddy-mission{position:absolute;left:10px;right:10px;top:69px;text-align:center;pointer-events:none;margin:0;font:700 10px/1.4 monospace;color:#e6c3a3}
.buddy-game .buddy-mission span{display:inline-block;background:#202638db;border:1px solid #65516a;border-radius:8px;padding:5px 8px}.buddy-game .buddy-mission.is-done span{color:#c9dfab}
.buddy-game .buddy-room-next{min-height:44px;background:#394249;color:#efdbb4;font-size:9px}
@media(max-width:600px){.buddy-game .buddy-mission{top:66px;font-size:8px}.buddy-game .buddy-mission span{padding:4px 6px}}
.buddy-game .buddy-tools{display:flex;flex-direction:column;gap:7px;align-self:stretch;min-height:0;max-height:520px;overflow-y:auto;overscroll-behavior:contain;padding:3px 2px 7px;scrollbar-width:thin;scrollbar-color:#64536c transparent}
.buddy-game .buddy-tools-label{font-size:9px;letter-spacing:.12em;text-align:center;text-transform:uppercase;font-weight:800;color:#c6b0c4}
.buddy-game .buddy-tool{display:flex;flex:none;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:62px;padding:6px 3px;border:1px solid #48445e;border-radius:14px;background:#24283b;color:var(--buddy-ink);font:inherit;font-size:10px;font-weight:700;cursor:pointer;transition:transform .15s,background .15s,border-color .15s;box-shadow:0 3px 0 #0e1422}
.buddy-game .buddy-tool:hover{transform:translateY(-2px);background:#303348}
.buddy-game .buddy-tool:active{transform:translateY(1px);box-shadow:0 1px 0 #0e1422}
.buddy-game .buddy-tool[aria-pressed=true]{background:#50344f;border-color:#b77d9b;box-shadow:0 3px 0 #251c35}
.buddy-game .buddy-tool:focus-visible{outline:3px solid #a66bcd;outline-offset:3px}
.buddy-game .buddy-tool svg{width:27px;height:27px;overflow:visible}
.buddy-game .buddy-tool img{width:30px;height:30px;object-fit:contain;image-rendering:pixelated}
.buddy-game .buddy-tool:disabled{opacity:.47;cursor:default;transform:none;box-shadow:none}
.buddy-game .buddy-tool-lock{font-size:8px;font-weight:650;line-height:1.2;color:#b8a3b7}
.buddy-game .buddy-tool-lock[hidden]{display:none}
.buddy-game .buddy-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.buddy-game .buddy-mimos{margin-top:8px;background:#3f3043;border-color:#6c4c64}
.buddy-game .buddy-sound{min-height:44px;padding:5px;font-size:10px;box-shadow:none;background:transparent;border-color:transparent;color:#c0a9c3}
.buddy-game .buddy-tidy{min-height:44px;background:#2b3044;font-size:10px}
.buddy-game[data-paused=true] canvas{cursor:default}
@media(max-width:600px){.buddy-game{grid-template-columns:minmax(0,1fr) 62px;gap:7px}.buddy-game .buddy-stage{height:clamp(320px,57vh,460px);border-radius:17px}.buddy-game .buddy-tool{min-height:55px;border-radius:11px;font-size:9px}.buddy-game .buddy-tool svg{width:23px;height:23px}.buddy-game .buddy-tip{font-size:9px;top:39px;left:7px;right:7px}.buddy-game .buddy-tools{gap:6px}.buddy-game .buddy-chip{font-size:8px;padding:4px 6px}.buddy-game .buddy-chips{left:7px;right:7px}}
@media(prefers-reduced-motion:reduce){.buddy-game .buddy-tool{transition:none}}
`;

const ICONS = {
  dedo: '<path d="M11 25V7a3 3 0 0 1 6 0v9l3-2 6 5v7l-5 5h-8l-7-8a3 3 0 0 1 4-4l1 1" fill="#efb18f" stroke="#634358" stroke-width="2" stroke-linejoin="round"/>',
  guante: '<path d="M8 22C1 21 2 10 7 7c3-3 15-3 18 1 3 4 2 11-2 14v6H10v-6Z" fill="#eb84a3" stroke="#634358" stroke-width="2"/><path d="M10 23h13M7 14l5 3v5" fill="none" stroke="#a84d77" stroke-width="2"/>',
  martillo: '<path d="m14 14 6 2-5 15-5-2Z" fill="#dfab76" stroke="#634358" stroke-width="2"/><path d="M3 5 27 11 24 21 1 15Z" fill="#ac8fda" stroke="#634358" stroke-width="2"/><path d="m5 7 1 6m18 0-2 5" stroke="#d7c6f2" stroke-width="2"/>',
  pelota: '<circle cx="16" cy="17" r="12" fill="#eeb98d" stroke="#634358" stroke-width="2"/><path d="M4 17h24M16 5c-7 5-7 19 0 24M16 5c7 5 7 19 0 24" fill="none" stroke="#be7c95" stroke-width="2"/>',
  resorte: '<path d="M5 28h22M9 24l14-4-14-4 14-4-14-4" fill="none" stroke="#9a7ab7" stroke-width="3" stroke-linejoin="round"/><path d="M5 4h22v5H5Z" fill="#eab4c8" stroke="#634358" stroke-width="2"/>',
  iman: '<path d="M5 6h8v14c0 5 6 5 6 0V6h8v14c0 16-22 16-22 0Z" fill="#db84aa" stroke="#634358" stroke-width="2"/><path d="M5 6h8v8H5Zm14 0h8v8h-8Z" fill="#a8c2dd" stroke="#634358" stroke-width="2"/>',
  confeti: '<path d="m4 28 7-19 13 13Z" fill="#edb472" stroke="#634358" stroke-width="2"/><path d="m7 21 8 5m-5-11 10 9" stroke="#d58db6" stroke-width="3"/><path d="m20 3 2 6m6-1-3 5M15 2l-2 4m15 13-5-1" stroke="#a080c3" stroke-width="3"/>',
  burbujas:'<circle cx="12" cy="20" r="8" fill="#79a6bc66" stroke="#c1e2e2" stroke-width="2"/><circle cx="22" cy="9" r="6" fill="#a9b9e366" stroke="#d6ecdf" stroke-width="2"/><path d="M7 18l3-3M19 7l2-2" stroke="#fff2df" stroke-width="2"/>',
  mimos: '<path d="M16 29 4 17C-3 8 7 0 16 9 25 0 35 8 28 17Z" fill="#ee94ae" stroke="#a55576" stroke-width="2"/><path d="m8 8 3-1" stroke="#fff0f5" stroke-width="3"/>'
};

const TOOLS = Object.freeze([
  { id: 'dedo', name: 'Mano', unlock: 0, tip: 'Agarrá una parte, arrastrá y soltá para lanzarlo.' },
  { id: 'guante', name: 'Guante', unlock: 0, tip: 'Mantené apretado sobre Dante para cargar el golpe.' },
  { id: 'pelota', name: 'Pelota', unlock: 5, tip: 'Apuntá y soltá: la pelota rebota contra el muñeco.' },
  { id: 'martillo', name: 'Martillo', unlock: 10, tip: 'Un golpe hacia abajo; probalo mientras está en el aire.' },
  { id: 'resorte', name: 'Resorte', unlock: 20, tip: 'Ponelo en el piso y tirá a Dante encima.' },
  { id: 'iman', name: 'Imán', unlock: 35, tip: 'Mantené apretado y mové el imán para atraerlo.' },
  { id: 'confeti', name: 'Confeti', unlock: 55, tip: 'Soltá una bomba de confeti cerca de Dante.' },
  {id:'burbujas',name:'Burbujas',unlock:15,tip:'Creá burbujas debajo de Dante. Estallan al rozar el muñeco.'}
]);
const SCENES = Object.freeze([
  { id: 'cuarto', name: 'Cuarto', gravity: .34, bounce: .42, wall: '#242337', floor: '#493635', ink: '#956b55' },
  { id: 'jardin', name: 'Jardín', gravity: .36, bounce: .36, wall: '#141f2e', floor: '#243d34', ink: '#57795b' },
  { id: 'arcade', name: 'Arcade · piso elástico', gravity: .34, bounce: .72, wall: '#1d1c32', floor: '#302940', ink: '#93637f' },
  { id: 'luna', name: 'Luna · poca gravedad', gravity: .115, bounce: .53, wall: '#141a2b', floor: '#333b50', ink: '#66738c' },
  {id:'cojines',name:'Sala de almohadones',gravity:.31,bounce:.64,wall:'#362b42',floor:'#71516a',ink:'#c38fa7'},
  {id:'azotea',name:'Azotea de neón',gravity:.24,bounce:.48,wall:'#19182e',floor:'#38354c',ink:'#a785c8'}
]);

/** A bounded, fixed-step toy sandbox; mimos and cancelled gestures never score. */
export async function createBuddyGame(container, { onUpdate = () => {}, onToast = () => {}, profile = 'dante' } = {}) {
  const playerProfile = profile === 'ella' ? 'ella' : 'dante';
  const hitForceMultiplier = playerProfile === 'ella' ? 2 : 1;
  const [faces, playerHands, worldProps] = await Promise.all([loadImage(FACE_URL), loadPlayerHands(playerProfile), loadWorldProps()]);
  let bonkFaces = null, destroyed = false;
  loadImage(BONK_URL).then(img => { if (!destroyed) bonkFaces = img; }).catch(() => {});
  const root = document.createElement('section');
  root.className = 'buddy-game';
  root.dataset.paused = 'true';
  root.dataset.roomScale = String(ROOM_SCALE);
  root.dataset.handProfile = playerHands.profile;
  root.dataset.handSource = playerHands.source;
  root.setAttribute('aria-label', 'Desquitate con el novio');
  const buttons = TOOLS.map((entry, i) => '<button type="button" class="buddy-tool" data-tool="' + entry.id + '" aria-pressed="' + (i === 0) + '" title="' + entry.name + ' · tecla ' + (i + 1) + '"><svg viewBox="0 0 32 34" aria-hidden="true">' + ICONS[entry.id] + '</svg><span>' + entry.name + '</span><span class="buddy-tool-lock" hidden></span></button>').join('');
  root.innerHTML = '<style>' + CSS + '</style><div class="buddy-stage"><canvas tabindex="0" role="application" aria-label="Muñeco de Dante. Flechas para apuntar; Enter para usar; espacio para agarrar o soltar con la mano; teclas 1 a 8 para herramientas; M para mimos; R para ordenar."></canvas><div class="buddy-chips"><span class="buddy-chip buddy-scene"></span><span class="buddy-chip buddy-combo">Combo ×1</span></div><p class="buddy-tip"></p><p class="buddy-mission"><span></span></p><span class="buddy-live" role="status" aria-live="polite"></span></div><div class="buddy-tools" role="group" aria-label="Inventario de herramientas"><span class="buddy-tools-label">Inventario</span><button class="buddy-tool buddy-room-next" type="button" title="Cambiar sala sin perder puntos">Cambiar sala ↗</button>' + buttons + '<button type="button" class="buddy-tool buddy-mimos" data-tool="mimos" title="Mimos y reacomodar · tecla M"><svg viewBox="0 0 32 34" aria-hidden="true">' + ICONS.mimos + '</svg><span>Mimos</span></button><button type="button" class="buddy-tool buddy-tidy" title="Quitar juguetes y reacomodar · tecla R">Ordenar</button><button type="button" class="buddy-tool buddy-sound" data-sound aria-pressed="true" aria-label="Silenciar efectos de sonido">Sonido: sí</button></div>';
  container.append(root);
  const handIcon = document.createElement('img');
  handIcon.src = playerHands.frames.mano_reposo.image.toDataURL();
  handIcon.alt = '';
  root.querySelector('[data-tool="dedo"] svg').replaceWith(handIcon);
  const canvas = root.querySelector('canvas');
  const stage = root.querySelector('.buddy-stage');
  const soundButton = root.querySelector('[data-sound]');
  const tip = root.querySelector('.buddy-tip');
  const sceneChip = root.querySelector('.buddy-scene');
  const comboChip = root.querySelector('.buddy-combo');
  const live=root.querySelector('.buddy-live'),missionChip=root.querySelector('.buddy-mission'),missionText=root.querySelector('.buddy-mission span'),roomButton=root.querySelector('.buddy-room-next');
  const ctx = canvas.getContext('2d');
  const listeners = new AbortController();
  const gameSounds = createEffects();
  let width = 600, height = 430, unit = 1, points = [], links = [], bends = [], pose = [];
  let level = 1, pointsInLevel = 0, total = 0, tool = 'dedo', sceneIndex = 0;
  let unlockScore=getRecord('buddy',playerProfile).score,challenge=createBuddyChallenge(0,unlockScore),challengeCount=0,manualRoom=false;
  let paused = true, started = false, raf = 0, lastTime = 0, accumulator = 0, simTime = 0;
  let gesture = null, hover = null, keyboardAim = null, faceFrame = 1, faceUntil = 0;
  let useBonk = false, recoverAt = 0, handActionUntil = 0, muted = false;
  let particles = [], toys = [], springs = [], flashes = [];
  let combo = 0, multiplier = 1, comboUntil = 0, lastAwardAt = -Infinity, lastBounceAt = -Infinity;
  const HEAD = 0, NECK = 1, SL = 2, SR = 3, EL = 4, ER = 5, HL = 6, HR = 7;
  const PL = 8, PR = 9, KL = 10, KR = 11, FL = 12, FR = 13;
  const limbs = [[SL,EL],[EL,HL],[SR,ER],[ER,HR],[PL,KL],[KL,FL],[PR,KR],[KR,FR]];
  const getState = () => ({ mode: 'buddy', started, paused, level, pointsInLevel, target: level * 10, total, ammo: null, mapSize: null, profile: playerProfile, combo, multiplier,scene:SCENES[sceneIndex].id,challenge:{label:challenge.label,progress:challenge.progress,goal:challenge.goal,done:challenge.done},challengesCompleted:challengeCount });
  const publish = () => onUpdate(getState());
  const on = (el, type, fn, options = {}) => el.addEventListener(type, fn, { ...options, signal: listeners.signal });
  const floorY = () => height - 23;
  const scene = () => SCENES[sceneIndex];
  const bodyCenter = () => ({ x: (points[NECK].x + points[PL].x + points[PR].x) / 3, y: (points[NECK].y + points[PL].y + points[PR].y) / 3 });
  const allowed = id => TOOLS.find(entry => entry.id === id)?.unlock <= unlockScore;

  function announce(message) { live.textContent = message; }
  function createPose() {
    unit = clamp(Math.min(width / (300 * ROOM_SCALE), height / (315 * ROOM_SCALE)), .6, 1.45);
    const cx = width * .51, floor = height - 30;
    const coords = [[0,-207],[0,-164],[-31,-153],[31,-153],[-46,-114],[46,-114],[-49,-76],[49,-76],[-20,-82],[20,-82],[-23,-42],[23,-42],[-25,-8],[25,-8]];
    pose = coords.map(([x,y]) => ({ x: cx + x * unit, y: floor + y * unit }));
    points = pose.map((p, i) => ({ ...p, px: p.x, py: p.y, radius: (i === HEAD ? 39 : i >= FL ? 10 : 8) * unit, invMass: i === HEAD ? .65 : [NECK,SL,SR,PL,PR].includes(i) ? .8 : 1.15 }));
    const pairs = [[HEAD,NECK,.96],[NECK,SL,1],[NECK,SR,1],[SL,SR,1],[SL,PL,1],[SR,PR,1],[SL,PR,.9],[SR,PL,.9],[PL,PR,1],[NECK,PL,.9],[NECK,PR,.9],[HEAD,SL,.3],[HEAD,SR,.3],...limbs.map(([a,b]) => [a,b,1])];
    links = pairs.map(([a,b,stiffness]) => ({ a, b, stiffness, length: Math.hypot(points[a].x-points[b].x, points[a].y-points[b].y) }));
    bends = [[SL,EL,HL],[SR,ER,HR],[PL,KL,FL],[PR,KR,FR]].map(([a,b,c]) => {
      const span = Math.hypot(points[a].x-points[b].x,points[a].y-points[b].y) + Math.hypot(points[c].x-points[b].x,points[c].y-points[b].y);
      return { a, c, min: span * .23, max: span * .999 };
    });
  }

  function cancelGesture() {
    const previous = gesture; gesture = null;
    if (previous && typeof previous.id === 'number' && canvas.hasPointerCapture?.(previous.id)) canvas.releasePointerCapture(previous.id);
    return previous;
  }
  function resize() {
    const rect = stage.getBoundingClientRect();
    const nextWidth = Math.max(140, rect.width - 4) * ROOM_SCALE, nextHeight = Math.max(230, rect.height - 4) * ROOM_SCALE;
    if (Math.abs(nextWidth-width)<1 && Math.abs(nextHeight-height)<1 && points.length) return;
    width = nextWidth; height = nextHeight;
    canvas.width = Math.max(1, Math.round(width / 2));
    canvas.height = Math.max(1, Math.round(height / 2));
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.imageSmoothingEnabled = false;
    cancelGesture(); createPose();
    toys = []; springs = []; particles = []; flashes = []; keyboardAim = null; hover = null;
    draw();
  }
  function unlockAudio() {
    if (muted || destroyed) return;
    gameSounds.setMuted(muted || paused);
    return gameSounds.unlock();
  }
  function sound(kind, x = width / 2, intensity = 1, pitch = 1) {
    if (muted || paused || destroyed) return;
    gameSounds.play(kind, { pan: clamp((x / width - .5) * 1.5, -.75, .75), intensity, pitch });
  }
  function setMuted(value) {
    muted = Boolean(value);
    soundButton.textContent = 'Sonido: ' + (muted ? 'no' : 'sí');
    soundButton.setAttribute('aria-pressed', String(!muted));
    soundButton.setAttribute('aria-label', muted ? 'Activar efectos de sonido' : 'Silenciar efectos de sonido');
    gameSounds.setMuted(muted || paused);
    if (!muted && !paused) unlockAudio();
  }
  function emit(x, y, kind = 'star', count = 7) {
    for (let i = 0; i < count; i++) particles.push({ x, y, vx: (Math.random()-.5) * (kind === 'confetti' ? 9 : 4), vy: -1-Math.random() * (kind === 'confetti' ? 6 : 3), life: 42+Math.random()*25, type: kind, color: ['#d58db6','#ae8bc6','#f2bd71','#8ec6ba'][i%4] });
    trimParticles();
  }
  function trimParticles() { if (particles.length > 150) particles.splice(0, particles.length - 150); }
  function flash(kind, x, y, detail = {}) {
    flashes.push({ kind, x, y, start: simTime, duration: 320, ...detail });
    if (flashes.length > 9) flashes.shift();
  }
  function updateCombo() {
    comboChip.textContent = 'Combo ×' + multiplier + (combo > 1 ? ' · ' + combo : '');
    comboChip.classList.toggle('is-active',multiplier>1);
    missionText.textContent=challenge.done?'¡Desafío completo! +3 ♡':challenge.label+' · '+challenge.progress+'/'+challenge.goal;missionChip.classList.toggle('is-done',challenge.done);
  }
  function refreshInventory() {
    for (const entry of TOOLS) {
      const button = root.querySelector('[data-tool="' + entry.id + '"]');
      const locked = !allowed(entry.id);
      button.disabled = locked;
      button.setAttribute('aria-pressed', String(tool === entry.id));
      button.setAttribute('aria-label', entry.name + (locked ? ', disponible a ' + entry.unlock + ' puntos' : ''));
      const lock = button.querySelector('.buddy-tool-lock');
      lock.hidden = !locked; lock.textContent = entry.unlock + ' pts';
    }
    tip.textContent = TOOLS.find(entry => entry.id === tool).tip;
  }
  function updateScene() {
    if(!manualRoom)sceneIndex=Math.floor((level-1)/2)%SCENES.length;
    sceneChip.textContent = scene().name;
    root.dataset.scene = scene().id;
  }
  function countAction(x,y,base=1,source=tool){
    if (paused || destroyed || simTime - lastAwardAt < 105) return false;
    lastAwardAt = simTime;
    combo = simTime <= comboUntil ? combo + 1 : 1;
    const previousMultiplier = multiplier;
    multiplier = Math.min(4, 1 + Math.floor((combo - 1) / 4));
    comboUntil = simTime + 1900;
    const result=advanceBuddyChallenge(challenge,source,combo,unlockScore);challenge=result.state;
    if(result.reward){challengeCount++;emit(x,y,'heart',10);sound('combo',x,.65);onToast('¡Desafío completo! +3 puntos ♡');}
    const earned=base*multiplier+result.reward,previousUnlock=unlockScore,previousLevel=level;
    total += earned; pointsInLevel += earned;
    while (pointsInLevel >= level * 10) { pointsInLevel -= level * 10; level++; }
    unlockScore = Math.max(unlockScore, total);
    particles.push({ x, y: y-18, vx: 0, vy: -.75, life: 52, type: 'point', text: '+' + earned, color: '#7b4c94' });
    trimParticles(); updateCombo(); refreshInventory();
    const unlocked = TOOLS.filter(entry => entry.unlock > previousUnlock && entry.unlock <= unlockScore).map(entry => entry.name);
    if (level !== previousLevel) {
      updateScene(); emit(width * .5, height * .28, 'heart', 12); sound('level');
    } else if (multiplier > previousMultiplier) sound('combo', x, .8, 1 + multiplier * .05);
    const notice = [level !== previousLevel ? 'Nivel ' + level + ' · meta ' + level * 10 : '', unlocked.length ? unlocked.join(' y ') + ' disponible' : ''].filter(Boolean).join(' · ');
    if (notice) { onToast(notice); announce(notice); }
    publish(); return true;
  }
  function react(x, y, heavy = false) {
    recoverAt = simTime + 4200; faceFrame = heavy ? 4 : 3; faceUntil = simTime + 950;
    useBonk = heavy && Boolean(bonkFaces); handActionUntil = simTime + 230;
    emit(x, y, 'star', heavy ? 8 : 4);
  }
  function applyImpulse(index, vx, vy, spread = .28) {
    const origin = points[index];
    for (let i = 0; i < points.length; i++) {
      const p = points[i], distance = Math.hypot(p.x-origin.x,p.y-origin.y);
      const influence = i === index ? 1 : Math.max(0, 1 - distance / (175 * unit)) * spread;
      p.px -= vx * influence; p.py -= vy * influence;
    }
  }
  function poke(x,y) {
    const index = pick(x,y); if (index < 0) return false;
    applyImpulse(index, (x <= bodyCenter().x ? 1 : -1) * 5 * unit * hitForceMultiplier, -3 * unit, .35);
    react(x,y); sound('tap',x,.7); countAction(x,y,1,'dedo'); return true;
  }
  function punch(x,y,charge = .35) {
    const index = pick(x,y); if (index < 0) return;
    const direction = x <= bodyCenter().x ? 1 : -1;
    const strength = (9 + 14 * charge) * unit * hitForceMultiplier;
    applyImpulse(index, direction * strength, -strength * .22, .7);
    flash('punch', x, y, { direction, duration: 260, power: charge });
    react(x,y,charge > .5); sound('glove',x,.65 + charge * .65,.92 + charge * .12);
    countAction(x,y,charge>.7?2:1,'guante');
  }
  function hammer(x,y) {
    let index = pick(x,y);
    if (index < 0) index = nearestJoint(x,y,65 * unit);
    if (index < 0) return;
    const p = points[index], hitX = p.x, hitY = p.y;
    applyImpulse(index, (hitX < width / 2 ? 1 : -1) * 2.2 * unit, 19 * unit * hitForceMultiplier, .8);
    flash('hammer',hitX,hitY,{ duration: 300 }); react(hitX,hitY,true);
    sound('hammer',hitX,1.1,.9); countAction(hitX,hitY,2,'martillo');
  }
  function addToy(toy) {
    if (toys.length >= 8) toys.shift();
    toys.push(toy);
  }
  function spawnBall(x,y) {
    const side = x < width / 2 ? 1 : -1;
    const radius = 11 * unit, sx = side > 0 ? radius + 9 : width - radius - 9;
    const sy = clamp(y - 60 * unit, 80, height - 80);
    const dx = x - sx, dy = y - sy, distance = Math.hypot(dx,dy) || 1;
    addToy({ kind: 'ball', x: sx, y: sy, px: sx - dx/distance * 12*unit, py: sy - dy/distance * 12*unit, radius, until: simTime+12000, nextHitAt: simTime+40, hits: 0, color: ['#edb785','#d79bc6','#a1c8c2'][Math.floor(Math.random()*3)], angle: 0 });
    handActionUntil = simTime + 200; sound('ball',sx,.55,1.15);
  }
  function placeSpring(x) {
    if (springs.length >= 2) springs.shift();
    springs.push({ x: clamp(x,27*unit,width-27*unit), width: 48*unit, until: simTime+16000, nextAt: simTime+150, launchAt: 0, compression: 0, bounces: 0 });
    handActionUntil = simTime + 200; sound('tap',x,.5,1.3);
  }
  function spawnConfetti(x,y) {
    addToy({ kind: 'confetti', x, y: clamp(y-24*unit,45,height-50), px: x-(Math.random()-.5)*3*unit, py: clamp(y-24*unit,45,height-50)+4*unit, radius: 12*unit, fuse: simTime+850, until: simTime+1000, color: '#e6a7c2', angle: 0 });
    handActionUntil = simTime + 200; sound('tap',x,.45,1.35);
  }
  function spawnBubbles(x,y){
    for(let i=0;i<3;i++){
      const bx=clamp(x+(i-1)*15*unit,18,width-18),by=clamp(y+15*unit+i*6*unit,30,floorY()-16);
      addToy({kind:'bubble',x:bx,y:by,px:bx,py:by,radius:(8+i*2)*unit,until:simTime+7000,phase:i*2.1,angle:0,color:'#a4c5df'});
    }
    sound('tap',x,.35,1.5);handActionUntil=simTime+200;
  }
  function detonate(toy) {
    let hit = false;
    for (const p of points) {
      const dx = p.x-toy.x, dy = p.y-toy.y, distance = Math.hypot(dx,dy);
      if (distance >= 155*unit) continue;
      const force = (1-distance/(155*unit)) * 18 * unit * hitForceMultiplier;
      const safe = distance || 1;
      p.px -= (dx/safe || .2) * force; p.py -= (dy/safe - .35) * force; hit = true;
    }
    emit(toy.x,toy.y,'confetti',34); flash('confetti',toy.x,toy.y,{ duration: 440, radius: 155*unit });
    sound('confetti',toy.x,1.1);
    if (hit) { react(toy.x,toy.y,true); countAction(toy.x,toy.y,3,'confeti'); }
  }
  function mimos(tidy = false) {
    if (paused || destroyed) return;
    cancelGesture(); createPose(); recoverAt = simTime;
    if (tidy) { toys = []; springs = []; flashes = []; }
    faceFrame = 5; faceUntil = simTime + 2200; useBonk = false;
    emit(points[HEAD].x,points[HEAD].y,'heart',10); unlockAudio(); sound('cuddle');
    announce(tidy ? 'Juguetes guardados. Muñeco reacomodado.' : 'Muñeco reacomodado.');
  }
  function segmentDistance(x,y,a,b) {
    const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
    return { distance: Math.hypot(x-a.x-t*dx,y-a.y-t*dy), t, x: a.x+t*dx, y: a.y+t*dy };
  }
  function nearestJoint(x,y,maxDistance) {
    let index=-1,best=maxDistance;
    for(let i=0;i<points.length;i++) { const distance=Math.hypot(x-points[i].x,y-points[i].y); if(distance<best) {best=distance;index=i;} }
    return index;
  }
  function pick(x,y) {
    if (Math.hypot(x-points[HEAD].x,y-points[HEAD].y) < 46*unit) return HEAD;
    let inside=false;
    const polygon=[points[SL],points[SR],points[PR],points[PL]];
    for(let i=0,j=3;i<4;j=i++) {const a=polygon[i],b=polygon[j];if((a.y>y)!==(b.y>y) && x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x) inside=!inside;}
    if(inside) return nearestJoint(x,y,Infinity);
    let closest=-1,best=Infinity;
    for(const [a,b] of limbs) { const test=segmentDistance(x,y,points[a],points[b]);if(test.distance<19*unit && test.distance<best) {best=test.distance;closest=test.t<.5?a:b;} }
    return closest;
  }
  function selectTool(id, focus = false) {
    if (paused || destroyed) return;
    if (!allowed(id)) {
      const entry = TOOLS.find(item => item.id === id);
      if(entry) { const message = entry.name + ': faltan ' + Math.max(0,entry.unlock-unlockScore) + ' puntos.'; onToast(message); announce(message); }
      return;
    }
    cancelGesture(); tool=id; refreshInventory();
    if(focus) canvas.focus({preventScroll:true});
  }
  function pointerPosition(event) {
    const rect=canvas.getBoundingClientRect();
    return {x:clamp((event.clientX-rect.left)*width/rect.width,0,width),y:clamp((event.clientY-rect.top)*height/rect.height,0,height)};
  }
  function startGesture(id,x,y,timeStamp) {
    const index=pick(x,y), common={id,x,y,startX:x,startY:y,startedAt:simTime,lastAt:timeStamp,moved:false,vx:0,vy:0};
    if(tool==='dedo') {
      if(index<0) return false;
      const p=points[index]; gesture={...common,kind:'drag',index,dx:p.x-x,dy:p.y-y};
    } else if(tool==='guante') {
      if(index<0) return false;
      gesture={...common,kind:'charge'};
    } else if(tool==='iman') {
      const center=bodyCenter(); gesture={...common,kind:'magnet',origin:center,travel:0,nextSound:simTime+550};
      sound('magnet',x,.6);
    } else gesture={...common,kind:'action',tool};
    return true;
  }
  function moveGesture(x,y,timeStamp) {
    if(!gesture) return;
    const elapsed=Math.max(8,timeStamp-gesture.lastAt);
    gesture.vx=clamp((x-gesture.x)*16.67/elapsed,-26*unit,26*unit);
    gesture.vy=clamp((y-gesture.y)*16.67/elapsed,-26*unit,26*unit);
    gesture.x=x;gesture.y=y;gesture.lastAt=timeStamp;
    if(Math.hypot(x-gesture.startX,y-gesture.startY)>5) gesture.moved=true;
    if(gesture.kind==='drag' && gesture.moved) {recoverAt=simTime+4200;faceFrame=3;faceUntil=simTime+700;useBonk=false;}
  }
  function finishGesture(timeStamp) {
    const current=cancelGesture();
    if(!current || paused || destroyed) return;
    if(current.kind==='drag') {
      if(current.moved) {
        const p=points[current.index],fresh=timeStamp-current.lastAt<120;
        const vx=(fresh?current.vx:0)*hitForceMultiplier,vy=(fresh?current.vy:0)*hitForceMultiplier;
        applyImpulse(current.index,vx,vy,.85);
        react(p.x,p.y,true); sound('grab',p.x,.8); countAction(p.x,p.y,1,'dedo');
      } else poke(current.x,current.y);
    } else if(current.kind==='charge') punch(current.x,current.y,clamp((simTime-current.startedAt)/700,0,1));
    else if(current.kind==='magnet') {
      if(simTime-current.startedAt>300 && current.travel>20*unit) { const center=bodyCenter();react(center.x,center.y);countAction(center.x,center.y,2,'iman'); }
    } else if(current.tool==='martillo') hammer(current.x,current.y);
    else if(current.tool==='pelota') spawnBall(current.x,current.y);
    else if(current.tool==='resorte') placeSpring(current.x);
    else if(current.tool==='confeti')spawnConfetti(current.x,current.y);
    else if(current.tool==='burbujas')spawnBubbles(current.x,current.y);
  }
  on(canvas,'pointerdown',event => {
    if(paused || destroyed || gesture || (event.pointerType==='mouse' && event.button!==0)) return;
    const {x,y}=pointerPosition(event);hover={x,y};keyboardAim=null;unlockAudio();
    event.preventDefault();canvas.focus({preventScroll:true});
    if(startGesture(event.pointerId,x,y,event.timeStamp)) canvas.setPointerCapture(event.pointerId);
  });
  on(canvas,'pointermove',event => {
    if(paused || destroyed) return;
    const {x,y}=pointerPosition(event);hover={x,y};
    if(gesture?.id!==event.pointerId) return;
    event.preventDefault();moveGesture(x,y,event.timeStamp);
  });
  on(canvas,'pointerup',event => {
    if(gesture?.id!==event.pointerId) return;
    event.preventDefault();finishGesture(event.timeStamp);
    if(event.pointerType==='touch') hover=null;
  });
  on(canvas,'pointercancel',event => {if(gesture?.id===event.pointerId) cancelGesture();hover=null;});
  on(canvas,'lostpointercapture',event => {if(gesture?.id===event.pointerId) {gesture=null;hover=null;}});
  on(canvas,'pointerleave',() => {if(!gesture) hover=null;});
  on(canvas,'blur',() => {cancelGesture();keyboardAim=null;hover=null;});
  on(canvas,'contextmenu',event => event.preventDefault());
  on(canvas,'keydown',event => {
    if(paused || destroyed || document.activeElement!==canvas) return;
    if(event.key.startsWith('Arrow')) {
      event.preventDefault();
      if(!keyboardAim) keyboardAim={...bodyCenter()};
      const delta=event.shiftKey?22:12;
      keyboardAim.x=clamp(keyboardAim.x+(event.key==='ArrowRight'?delta:event.key==='ArrowLeft'?-delta:0),12,width-12);
      keyboardAim.y=clamp(keyboardAim.y+(event.key==='ArrowDown'?delta:event.key==='ArrowUp'?-delta:0),25,height-28);
      hover={...keyboardAim};
      if(gesture?.id==='keyboard') moveGesture(hover.x,hover.y,performance.now());
      return;
    }
    if(event.repeat) return;
    const key=event.key.toLowerCase();
    if(/^[1-8]$/.test(key)) {event.preventDefault();selectTool(TOOLS[Number(key)-1].id);return;}
    if(key==='m' || key==='r') {event.preventDefault();mimos(key==='r');return;}
    if(event.key!=='Enter' && event.code!=='Space') return;
    event.preventDefault();unlockAudio();
    const aim=keyboardAim||bodyCenter();hover={...aim};
    if(tool==='dedo' && event.key==='Enter') {cancelGesture();poke(aim.x,aim.y);return;}
    if(gesture?.id==='keyboard') {finishGesture(performance.now());return;}
    if(tool==='dedo' || tool==='iman') {startGesture('keyboard',aim.x,aim.y,performance.now());announce(tool==='dedo'?'Agarrado. Mové con flechas y soltá con espacio.':'Imán activo. Mové con flechas; Enter para soltar.');}
    else if(tool==='guante') punch(aim.x,aim.y,.6);
    else if(tool==='martillo') hammer(aim.x,aim.y);
    else if(tool==='pelota') spawnBall(aim.x,aim.y);
    else if(tool==='resorte') placeSpring(aim.x);
    else if(tool==='confeti')spawnConfetti(aim.x,aim.y);
    else if(tool==='burbujas')spawnBubbles(aim.x,aim.y);
  });
  for(const button of root.querySelectorAll('[data-tool]')) on(button,'click',() => {
    if(button.dataset.tool==='mimos') mimos();
    else selectTool(button.dataset.tool,true);
  });
  on(root.querySelector('.buddy-tidy'),'click',()=>mimos(true));
  on(roomButton,'click',()=>{if(paused||destroyed)return;manualRoom=true;sceneIndex=(sceneIndex+1)%SCENES.length;mimos(true);updateScene();publish();draw();canvas.focus({preventScroll:true});});
  on(soundButton,'click',() => {setMuted(!muted);if(!muted) sound('tap',width/2,.4,1.25);});

  function constrainBounds(p) {
    const vx=p.x-p.px,vy=p.y-p.py;
    const bx=clamp(p.x,p.radius+8,width-p.radius-8),by=clamp(p.y,p.radius+12,floorY()-p.radius);
    if(bx!==p.x) {p.x=bx;p.px=p.x+vx*.55;}
    if(by!==p.y) {p.y=by;p.py=p.y+vy*scene().bounce;p.px=p.x-vx*.86;}
  }
  function solvePair(a,b,length,stiffness=1) {
    const p=points[a],q=points[b],dx=q.x-p.x,dy=q.y-p.y,distance=Math.hypot(dx,dy)||.001;
    const pinned=gesture?.kind==='drag' && gesture.moved ? gesture.index : -1;
    const wa=a===pinned?0:p.invMass,wb=b===pinned?0:q.invMass,weight=wa+wb;
    if(!weight) return;
    const correction=(distance-length)/distance*stiffness;
    p.x+=dx*correction*wa/weight;p.y+=dy*correction*wa/weight;
    q.x-=dx*correction*wb/weight;q.y-=dy*correction*wb/weight;
  }
  function updateMagnet() {
    if(gesture?.kind!=='magnet') return;
    const radius=180*unit;
    for(const p of points) {
      const dx=gesture.x-p.x,dy=gesture.y-p.y,distance=Math.hypot(dx,dy)||1;
      if(distance<radius) {const strength=(1-distance/radius)*.8*unit*hitForceMultiplier;p.px-=dx/distance*strength;p.py-=dy/distance*strength;}
    }
    const center=bodyCenter();
    gesture.travel=Math.max(gesture.travel,Math.hypot(center.x-gesture.origin.x,center.y-gesture.origin.y));
    recoverAt=simTime+3500;faceFrame=3;faceUntil=simTime+300;useBonk=false;
    if(simTime>=gesture.nextSound) {gesture.nextSound=simTime+600;sound('magnet',gesture.x,.45,1.1);}
  }
  function bodyContact(toy) {
    let best=null;
    const test=(x,y,radius,index) => {
      const dx=toy.x-x,dy=toy.y-y,distance=Math.hypot(dx,dy),penetration=toy.radius+radius-distance;
      if(penetration>0 && (!best || penetration>best.penetration)) {
        const safe=distance||1;best={nx:distance?dx/safe:1,ny:distance?dy/safe:0,penetration,index};
      }
    };
    for(let i=0;i<points.length;i++) test(points[i].x,points[i].y,points[i].radius,i);
    for(const [a,b] of [...limbs,[NECK,PL],[NECK,PR]]) {
      const nearest=segmentDistance(toy.x,toy.y,points[a],points[b]);
      test(nearest.x,nearest.y,(a===NECK?23:9)*unit,nearest.t<.5?a:b);
    }
    return best;
  }
  function stepToys() {
    const alive=[];
    for(const toy of toys) {
      if(simTime>=toy.until)continue;
      if(toy.kind==='bubble'){
        toy.y-=.95*unit;toy.x=clamp(toy.x+Math.sin(simTime*.004+toy.phase)*.42*unit,toy.radius,width-toy.radius);
        if(toy.y<20)continue;
        if(bodyContact(toy)){emit(toy.x,toy.y,'heart',5);sound('tap',toy.x,.45,1.5);countAction(toy.x,toy.y,1,'burbujas');continue;}
        alive.push(toy);continue;
      }
      if(toy.kind==='confetti' && simTime>=toy.fuse) {detonate(toy);continue;}
      let vx=clamp((toy.x-toy.px)*.996,-24*unit,24*unit),vy=clamp((toy.y-toy.py)*.996,-24*unit,24*unit);
      toy.px=toy.x;toy.py=toy.y;toy.x+=vx;toy.y+=vy+scene().gravity*.72*unit;toy.angle+=vx*.025;
      if(toy.x<toy.radius+5 || toy.x>width-toy.radius-5) {toy.x=clamp(toy.x,toy.radius+5,width-toy.radius-5);toy.px=toy.x+vx*.83;}
      if(toy.y<toy.radius+10 || toy.y>floorY()-toy.radius) {
        toy.y=clamp(toy.y,toy.radius+10,floorY()-toy.radius);toy.py=toy.y+vy*.77;toy.px=toy.x-vx*.95;
        if(Math.abs(vy)>2.5*unit && simTime-lastBounceAt>160) {lastBounceAt=simTime;sound('ball',toy.x,.35,1.25);}
      }
      if(toy.kind==='ball') {
        const contact=bodyContact(toy);
        if(contact) {
          const p=points[contact.index],relative=(vx-(p.x-p.px))*contact.nx+(vy-(p.y-p.py))*contact.ny;
          toy.x+=contact.nx*contact.penetration;toy.y+=contact.ny*contact.penetration;
          if(relative<0) {
            vx-=contact.nx*relative*1.6;vy-=contact.ny*relative*1.6;
            const force=Math.min(12*unit,-relative*.6)*hitForceMultiplier;
            applyImpulse(contact.index,-contact.nx*force,-contact.ny*force,.28);
            toy.px=toy.x-vx;toy.py=toy.y-vy;
            if(-relative>1.7*unit && simTime>=toy.nextHitAt) {
              toy.nextHitAt=simTime+300;sound('ball',toy.x,.65,1.05);react(toy.x,toy.y);
              if(toy.hits<4 && countAction(toy.x,toy.y,1,'pelota')) toy.hits++;
            }
          } else {toy.px=toy.x-vx*.9;toy.py=toy.y-vy*.9;}
        }
      }
      alive.push(toy);
    }
    toys=alive;
  }
  function stepSprings() {
    springs=springs.filter(spring=>simTime<spring.until);
    for(const spring of springs) {
      spring.compression=Math.max(0,spring.compression-.055);
      if(spring.launchAt && simTime>=spring.launchAt) {
        spring.launchAt=0;spring.nextAt=simTime+1150;
        const touching=points.some(p=>Math.abs(p.x-spring.x)<spring.width*.8 && p.y+p.radius>floorY()-25*unit);
        if(touching) {
          const center=bodyCenter(),spread=clamp((center.x-spring.x)*.018,-2*unit,2*unit);
          for(const p of points) {p.px-=spread;p.py+=13.5*unit*hitForceMultiplier;}
          react(spring.x,floorY()-25*unit,true);sound('spring',spring.x,1,.95);
          if(spring.bounces<3) countAction(spring.x,floorY()-45*unit,2,'resorte');
          spring.bounces++;
        }
      }
      if(!spring.launchAt && simTime>=spring.nextAt && points.some(p=>Math.abs(p.x-spring.x)<spring.width/2+p.radius && p.y+p.radius>=floorY()-13*unit && p.y-p.py>=-1*unit)) {
        spring.compression=1;spring.launchAt=simTime+115;
      }
    }
  }
  function step() {
    simTime+=1000/60;updateMagnet();
    for(let i=0;i<points.length;i++) {
      const p=points[i],vx=clamp((p.x-p.px)*.985,-32*unit,32*unit),vy=clamp((p.y-p.py)*.985,-32*unit,32*unit);
      p.px=p.x;p.py=p.y;p.x+=vx;p.y+=vy+scene().gravity*unit;
      if(!gesture && simTime>recoverAt) {p.x+=(pose[i].x-p.x)*.015;p.y+=(pose[i].y-p.y)*.023;}
    }
    for(let iteration=0;iteration<9;iteration++) {
      if(gesture?.kind==='drag' && gesture.moved) {
        const p=points[gesture.index];
        p.x=clamp(gesture.x+gesture.dx,p.radius+8,width-p.radius-8);
        p.y=clamp(gesture.y+gesture.dy,p.radius+12,floorY()-p.radius);p.px=p.x;p.py=p.y;
      }
      for(const link of links) solvePair(link.a,link.b,link.length,link.stiffness);
      for(const bend of bends) {
        const distance=Math.hypot(points[bend.a].x-points[bend.c].x,points[bend.a].y-points[bend.c].y);
        if(distance<bend.min || distance>bend.max) solvePair(bend.a,bend.c,clamp(distance,bend.min,bend.max),.65);
      }
      // Keep the face outside the pelvis while allowing arms and legs to tumble freely.
      for(const hip of [PL,PR]) {
        const distance=Math.hypot(points[HEAD].x-points[hip].x,points[HEAD].y-points[hip].y);
        if(distance<67*unit) solvePair(HEAD,hip,67*unit,.75);
      }
      for(const p of points) constrainBounds(p);
    }
    stepToys();stepSprings();
    for(const p of particles) {p.x+=p.vx;p.y+=p.vy;p.vy+=p.type==='point'?0:.04;p.life--;}
    particles=particles.filter(p=>p.life>0);
    flashes=flashes.filter(item=>simTime-item.start<item.duration);
    if(combo && simTime>comboUntil) {combo=0;multiplier=1;updateCombo();}
  }

  function heart(x,y,size,color) {
    ctx.fillStyle=color;
    const pattern=['0110110','1111111','1111111','0111110','0011100','0001000'];
    pattern.forEach((row,yy)=>[...row].forEach((cell,xx)=>{if(cell==='1') ctx.fillRect(x+(xx-3.5)*size,y+(yy-3)*size,size,size);}));
  }

  function drawRoom() {
    const palette = scene(), floor = height * .83;
    const pixel = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const glow = (x, y, radius, color) => { ctx.save(); for (let i = 4; i > 0; i--) { ctx.globalAlpha = .025 + (5-i)*.012; pixel(x-radius*i/4,y-radius*i/4,radius*i/2,radius*i/2,color); } ctx.restore(); };
    pixel(0,0,width,height,palette.wall);
    if(['cuarto','arcade','cojines'].includes(palette.id)) {
      for (let row = 0; row < floor/28; row++) for (let col = -1; col < width/55; col++) {
        const x=col*55+(row%2)*27,y=row*28;
        pixel(x+2,y+2,51,24,(row+col)%3===0?'#2d293e':'#28273a');
        pixel(x+5,y+4,43,1,'#363047');
      }
      pixel(0,floor-43,width,43,'#302833');
      pixel(0,floor-45,width,4,'#775148');
      for(let x=10;x<width;x+=33)pixel(x,floor-39,2,38,'#49343c');
      const count=Math.max(4,Math.floor(width/82));
      for(let i=0;i<count;i++){const x=(i+.5)*width/count,y=70+Math.sin(i/(count-1)*Math.PI)*18;pixel(x,0,1,y,'#4e414c');glow(x,y,30,'#edbc78');pixel(x-3,y,6,7,'#f1c983');pixel(x-2,y+1,4,3,'#ffe5ac');}
    } else {
      for(let i=0;i<36;i++){const x=9+(i*83.7)%(width-18),y=56+(i*39.7)%Math.max(25,floor*.62-56);pixel(x,y,i%7===0?3:1,i%7===0?3:1,i%3?'#77849a':'#ead1a1');}
      pixel(width*.74,80,27,27,'#d7c9ae');pixel(width*.74-4,85,35,17,'#d7c9ae');pixel(width*.74+9,76,23,23,palette.wall);
      for(let i=-1;i<width/78+1;i++){const x=i*78,h=43+(i%4)*14;pixel(x,floor-h,72,h,'#172b31');pixel(x+6,floor-h+13,9,12,'#34453d');}
    }
    pixel(0,floor,width,height-floor,palette.floor);
    pixel(0,floor,width,4,palette.ink);
    if(palette.id==='cuarto') {
      for(let y=floor+8,row=0;y<height;y+=24,row++)for(let x=-70;x<width;x+=140){pixel(x+(row%2)*68,y,137,21,row%2?'#503a36':'#493332');pixel(x+(row%2)*68+8,y+5,61,1,'#735044');pixel(x+(row%2)*68+30,y+13,47,1,'#3c2c2e');}
      const ww=Math.min(160,width*.27),wh=Math.min(160,height*.30),wx=width-ww-25,wy=Math.max(97,height*.20);
      pixel(wx-8,wy-8,ww+16,wh+16,'#84654f');pixel(wx-5,wy-5,ww+10,wh+10,'#473b3e');pixel(wx,wy,ww,wh,'#111c30');
      for(let i=0;i<7;i++){const bx=wx+3+i*ww/7,bh=wh*(.25+(i%3)*.11);pixel(bx,wy+wh-bh,ww/7-2,bh,'#273044');pixel(bx+3,wy+wh-bh+9,4,7,i%2?'#c69460':'#526074');}
      pixel(wx+ww*.5-2,wy,4,wh,'#b88b66');pixel(wx,wy+wh*.48,ww,4,'#b88b66');pixel(wx-12,wy+wh+2,ww+24,8,'#916951');
      glow(width*.28,floor*.54,Math.min(190,width*.38),'#d7a26c');
      const sx=15,sy=floor*.49,sw=Math.min(142,width*.25);
      pixel(sx,sy,sw,7,'#936749');pixel(sx+4,sy+7,sw-8,4,'#1c1c2b');
      for(let i=0;i<5;i++){pixel(sx+7+i*12,sy-25-(i%2)*6,9,25+(i%2)*6,['#6f3e50','#425a64','#8d714d','#3d6657','#5f4e77'][i]);pixel(sx+9+i*12,sy-6,5,2,'#cfb17b');}
      drawWorldProp(ctx,worldProps,'flowers',Math.max(23,width*.08),floor+2,Math.min(100,width*.24));
      drawWorldProp(ctx,worldProps,'lamp',width-Math.max(20,width*.06),floor+2,Math.min(190,height*.36));
      const rugWidth=width*.43;pixel(width*.5-rugWidth*.5,floor+18,rugWidth,Math.max(16,height*.10),'#663647');
      for(let x=width*.5-rugWidth*.5+4;x<width*.5+rugWidth*.5;x+=13)pixel(x,floor+22,8,3,'#b27078');
    } else if(palette.id==='jardin') {
      for(let x=0;x<width;x+=18){pixel(x,floor-24,4,28,'#46534a');pixel(x+1,floor-28,2,5,'#61735b');}pixel(0,floor-18,width,3,'#53634f');
      drawWorldProp(ctx,worldProps,'tree',width*.09,floor+4,Math.min(255,width*.47));
      drawWorldProp(ctx,worldProps,'lamp',width*.88,floor+2,Math.min(208,height*.40));
      drawWorldProp(ctx,worldProps,'bench',width*.73,floor+3,Math.min(85,width*.24));
      for(let i=0;i<10;i++){const x=12+i*(width-24)/9,y=floor+10+(i%3)*9;pixel(x,y,2,11,'#537751');pixel(x-3,y-2,7,4,i%2?'#a95f74':'#c5965d');pixel(x-1,y-4,3,7,i%2?'#d28a91':'#e5b970');}
      for(let i=0;i<6;i++){const x=25+(i*89)%Math.max(30,width-50),y=floor-30-(i%3)*23;glow(x,y,15,'#dfbd78');pixel(x,y,2,2,'#e9ce87');}
    } else if(palette.id==='arcade') {
      for(let x=0;x<width;x+=31)for(let y=floor+5;y<height;y+=23)pixel(x,y,29,21,(Math.floor(x/31)+Math.floor((y-floor)/23))%2?'#362d47':'#232738');
      for(const [i,x] of [Math.max(8,width*.035),width-Math.max(52,width*.11)].entries()){
        const aw=Math.min(67,width*.16),ah=Math.min(153,height*.34);
        glow(x+aw/2,floor-ah*.65,85,i?'#75b8ad':'#cf7da2');
        pixel(x,floor-ah,aw,ah,i?'#284844':'#58354f');pixel(x-3,floor-ah-8,aw+6,14,'#9c637c');pixel(x+6,floor-ah+19,aw-12,ah*.40,'#101a2a');
        heart(x+aw/2,floor-ah*.66,Math.max(1,aw/28),i?'#83bdb4':'#dd8faf');pixel(x+7,floor-ah*.36,aw-14,8,'#76516c');
        pixel(x+10,floor-ah*.30,4,8,'#181e2f');pixel(x+8,floor-ah*.33,8,5,'#edbc78');pixel(x+aw-16,floor-ah*.30,5,4,'#81c1b4');
        pixel(x+8,floor-16,aw-16,5,'#151c2b');
      }
      pixel(width*.33,floor-50,width*.34,3,'#906078');
    }else if(palette.id==='cojines'){
      for(let x=0;x<width;x+=Math.max(40,width/9)){pixel(x,floor-22,Math.min(45,width/8),25,'#ae7896');pixel(x+3,floor-25,Math.min(39,width/8),5,'#e2b0c3');pixel(x+4,floor-8,Math.min(35,width/8),3,'#805c83');}
      for(let i=0;i<5;i++){const x=width*(i+1)/6,y=115+(i%2)*24;glow(x,y,45,'#f2c3b3');heart(x,y,2.5,'#d6a0b9');}
    }else if(palette.id==='azotea'){
      pixel(0,floor-36,width,36,'#252b42');pixel(0,floor-38,width,4,'#ab86c0');for(let x=0;x<width;x+=26){pixel(x,floor-35,3,34,'#615675');}
      for(let i=0;i<7;i++){const x=width*(i+.5)/7;glow(x,floor-48,45,i%2?'#82d1c9':'#d18ab8');pixel(x-2,floor-52,4,4,i%2?'#a6ebde':'#f3b2d2');}
      drawWorldProp(ctx,worldProps,'bench',width*.83,floor+2,Math.min(75,width*.21));
    } else {
      for(let i=0;i<10;i++){const x=10+i*(width-20)/10,y=floor+9+(i%3)*17;pixel(x,y,20+(i%3)*8,5,'#222a3e');pixel(x+3,y+5,16+(i%3)*8,3,'#526078');}
      pixel(width*.06,floor-42,34,42,'#45516b');pixel(width*.06+4,floor-48,21,8,'#596984');pixel(width*.85,floor-25,27,25,'#414a64');
      glow(width*.5,floor-8,width*.30,'#6f809f');
    }
    const center=bodyCenter(),shadowWidth=clamp(75*unit-(floorY()-center.y)*.1,35*unit,80*unit);
    ctx.save();ctx.globalAlpha=.38;pixel(clamp(center.x-shadowWidth/2,4,width-shadowWidth-4),floorY()-2,shadowWidth,5,'#080e19');ctx.restore();
  }

  function drawSprings(preview = false) {
    if(preview && (tool!=='resorte' || !hover)) return;
    const list=preview && tool==='resorte' && hover ? [{x:clamp(hover.x,27*unit,width-27*unit),width:48*unit,compression:0}] : springs;
    ctx.globalAlpha=preview?.35:1;
    for(const spring of list) {
      const bottom=floorY(),h=(19-10*spring.compression)*unit,w=spring.width;
      ctx.fillStyle='#9980b2';ctx.fillRect(spring.x-w*.55,bottom-3*unit,w*1.1,5*unit);
      ctx.strokeStyle='#9475ae';ctx.lineWidth=3*unit;ctx.beginPath();
      ctx.moveTo(spring.x-w*.23,bottom-4*unit);
      for(let i=0;i<5;i++) ctx.lineTo(spring.x+(i%2?.22:-.22)*w,bottom-4*unit-h*(i+1)/5);
      ctx.stroke();
      ctx.fillStyle='#785873';ctx.fillRect(spring.x-w*.5,bottom-h-8*unit,w,8*unit);
      ctx.fillStyle='#e7abc5';ctx.fillRect(spring.x-w*.5+2*unit,bottom-h-8*unit,w-4*unit,4*unit);
    }
    ctx.globalAlpha=1;
  }

  function drawToys() {
    for(const toy of toys) {
      if(toy.kind==='bubble'){ctx.save();ctx.globalAlpha=.28;ctx.fillStyle=toy.color;ctx.beginPath();ctx.arc(toy.x,toy.y,toy.radius,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.9;ctx.lineWidth=1.4*unit;ctx.strokeStyle='#d9e6ef';ctx.stroke();ctx.fillStyle='#fff0e5';ctx.fillRect(toy.x-toy.radius*.52,toy.y-toy.radius*.58,3*unit,2*unit);ctx.restore();continue;}
      ctx.globalAlpha=.12;ctx.fillStyle='#5a465f';
      ctx.fillRect(toy.x-toy.radius*.8,floorY()-2,toy.radius*1.6,4);ctx.globalAlpha=1;
      ctx.save();ctx.translate(toy.x,toy.y);ctx.rotate(toy.angle);
      ctx.fillStyle=toy.color;ctx.strokeStyle='#725272';ctx.lineWidth=2*unit;
      ctx.beginPath();ctx.arc(0,0,toy.radius,0,Math.PI*2);ctx.fill();ctx.stroke();
      if(toy.kind==='ball') {
        ctx.strokeStyle='#ffedda';ctx.beginPath();ctx.moveTo(-toy.radius,0);ctx.lineTo(toy.radius,0);ctx.moveTo(0,-toy.radius);ctx.lineTo(0,toy.radius);ctx.stroke();
        ctx.fillStyle='#fff3e3';ctx.fillRect(-toy.radius*.5,-toy.radius*.55,4*unit,3*unit);
      } else {
        ctx.fillStyle='#f7d091';ctx.fillRect(-4*unit,-4*unit,8*unit,8*unit);
        ctx.strokeStyle='#9c79c0';ctx.beginPath();ctx.moveTo(0,-toy.radius);ctx.lineTo(3*unit,-toy.radius-5*unit);ctx.stroke();
        ctx.fillStyle=Math.floor(simTime/100)%2?'#f8d483':'#fff6d9';ctx.fillRect(unit,-toy.radius-7*unit,4*unit,4*unit);
      }
      ctx.restore();
      if(toy.kind==='confetti') {
        ctx.strokeStyle='#be86ae';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(toy.x,toy.y,toy.radius+5*unit,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp((toy.fuse-simTime)/850,0,1));ctx.stroke();
      }
    }
  }

  function drawGlove(x,y,scale=1,direction=1) {
    ctx.save();ctx.translate(x,y);ctx.scale(direction*unit*scale,unit*scale);
    ctx.fillStyle='#7e4767';ctx.fillRect(-15,-13,28,25);ctx.fillRect(-19,0,11,13);
    ctx.fillStyle='#ed8eaa';ctx.fillRect(-13,-11,24,20);ctx.fillRect(-17,2,10,8);
    ctx.fillStyle='#fac4d2';ctx.fillRect(-8,-8,10,4);
    ctx.fillStyle='#cc6d95';ctx.fillRect(-12,12,22,6);ctx.restore();
  }
  function drawHammer(x,y,angle) {
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(unit,unit);
    ctx.fillStyle='#70516d';ctx.fillRect(-4,-32,9,44);
    ctx.fillStyle='#d9aa7e';ctx.fillRect(-2,-29,5,38);
    ctx.fillStyle='#6f587f';ctx.fillRect(-23,-46,46,22);
    ctx.fillStyle='#b397d5';ctx.fillRect(-21,-44,42,18);
    ctx.fillStyle='#ddccef';ctx.fillRect(-17,-42,8,12);ctx.restore();
  }
  function drawFlashes() {
    for(const item of flashes) {
      const t=clamp((simTime-item.start)/item.duration,0,1);
      ctx.globalAlpha=1-t*.8;
      if(item.kind==='punch') {
        drawGlove(item.x-item.direction*(1-t)*32*unit,item.y,1.1+item.power*.25,item.direction);
        ctx.strokeStyle='#e6a4bc';ctx.lineWidth=3*unit;ctx.beginPath();
        ctx.moveTo(item.x-item.direction*38*unit,item.y-10*unit);ctx.lineTo(item.x-item.direction*65*unit,item.y-10*unit);
        ctx.moveTo(item.x-item.direction*37*unit,item.y+10*unit);ctx.lineTo(item.x-item.direction*55*unit,item.y+10*unit);ctx.stroke();
      } else if(item.kind==='hammer') {
        drawHammer(item.x,item.y+12*unit,-1.1+t*1.7);
        ctx.strokeStyle='#c9addf';ctx.lineWidth=3*unit;ctx.beginPath();ctx.arc(item.x,item.y+15*unit,51*unit,-2.6,-.9);ctx.stroke();
      } else {
        ctx.strokeStyle='#cd90ba';ctx.lineWidth=(4-3*t)*unit;ctx.beginPath();ctx.arc(item.x,item.y,item.radius*t,0,Math.PI*2);ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }
  function drawField() {
    if(gesture?.kind!=='magnet') return;
    const pulse=(Math.sin(simTime*.007)+1)*.5;
    ctx.strokeStyle='#bb86c1';ctx.lineWidth=2*unit;ctx.globalAlpha=.24;
    ctx.beginPath();ctx.arc(gesture.x,gesture.y,(130+15*pulse)*unit,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.arc(gesture.x,gesture.y,(75+12*pulse)*unit,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha=.45;ctx.setLineDash([5*unit,7*unit]);
    for(const index of [HEAD,HL,HR,PL,FR]) {
      const p=points[index];if(Math.hypot(p.x-gesture.x,p.y-gesture.y)>180*unit) continue;
      ctx.beginPath();ctx.moveTo(gesture.x,gesture.y);ctx.lineTo(p.x,p.y);ctx.stroke();
    }
    ctx.setLineDash([]);ctx.globalAlpha=1;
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
    ctx.clearRect(0,0,width,height);drawRoom();drawSprings();drawDante();drawToys();drawField();drawFlashes();
    if(!paused) drawSprings(true);
    for(const p of particles) {
      ctx.globalAlpha=Math.min(1,p.life/18);
      if(p.type==='heart') heart(p.x,p.y,1.5,p.color);
      else if(p.type==='point') {ctx.fillStyle=p.color;ctx.font='bold 17px monospace';ctx.textAlign='center';ctx.fillText(p.text,p.x,p.y);}
      else if(p.type==='confetti') {ctx.fillStyle=p.color;ctx.fillRect(p.x-2,p.y-2,p.life%2>1?3:6,3);}
      else {ctx.fillStyle=p.color;ctx.fillRect(p.x-2,p.y-5,4,10);ctx.fillRect(p.x-5,p.y-2,10,4);}
    }
    ctx.globalAlpha=1;
    if(!paused) {
      const pointer=gesture||hover;
      const hand=playerHands.frames[gesture||simTime<handActionUntil?'mano_agarrando':'mano_reposo'];
      const size=clamp(width*.11,38,66),handHeight=size*hand.h/hand.w;
      const x=pointer?pointer.x-size*.2:width-size-13;
      const y=pointer?pointer.y-handHeight*.18:height-handHeight+10;
      if(pointer && tool==='guante') {
        const charge=gesture?.kind==='charge'?clamp((simTime-gesture.startedAt)/700,0,1):0;
        drawGlove(pointer.x+14*unit-charge*12*unit,pointer.y-13*unit,1+charge*.25);
        if(gesture?.kind==='charge') {
          ctx.strokeStyle='#bd759e';ctx.lineWidth=3*unit;ctx.beginPath();ctx.arc(pointer.x,pointer.y,29*unit,-Math.PI/2,-Math.PI/2+Math.PI*2*charge);ctx.stroke();
        }
      } else if(pointer && tool==='martillo') drawHammer(pointer.x+20*unit,pointer.y-8*unit,-.65);
      else if(pointer && tool==='iman') {
        ctx.strokeStyle='#805b83';ctx.lineWidth=13*unit;ctx.beginPath();ctx.arc(pointer.x+12*unit,pointer.y-20*unit,11*unit,0,Math.PI);ctx.stroke();
        ctx.strokeStyle='#da8ab4';ctx.lineWidth=9*unit;ctx.stroke();
        ctx.fillStyle='#a0bedb';ctx.fillRect(pointer.x-5*unit,pointer.y-26*unit,12*unit,10*unit);ctx.fillRect(pointer.x+17*unit,pointer.y-26*unit,12*unit,10*unit);
      }
      ctx.drawImage(hand.image,x,y,size,handHeight);
      if(keyboardAim) {
        ctx.strokeStyle='#9b72b8';ctx.lineWidth=1.5;ctx.strokeRect(keyboardAim.x-7,keyboardAim.y-7,14,14);
      }
    }
  }

  function frame(now) {
    if(paused || destroyed) return;
    accumulator+=Math.min(Math.max(0,(now-lastTime)/1000),.05);lastTime=now;
    while(accumulator>=1/60) {step();accumulator-=1/60;}
    draw();raf=requestAnimationFrame(frame);
  }
  function pause() {
    if(destroyed) return;
    paused=true;root.dataset.paused='true';cancelAnimationFrame(raf);raf=0;
    cancelGesture();hover=null;keyboardAim=null;accumulator=0;
    gameSounds.setMuted(true);draw();publish();
  }
  function resume() {
    if(destroyed || !paused) return;
    paused=false;started=true;root.dataset.paused='false';lastTime=performance.now();accumulator=0;
    gameSounds.setMuted(muted);unlockAudio();raf=requestAnimationFrame(frame);publish();
  }
  function restart() {
    if(destroyed) return;
    cancelGesture();level=1;pointsInLevel=0;total=0;simTime=0;recoverAt=0;
    combo=0;multiplier=1;comboUntil=0;lastAwardAt=-Infinity;lastBounceAt=-Infinity;
    particles=[];toys=[];springs=[];flashes=[];hover=null;keyboardAim=null;
    faceFrame=1;faceUntil=0;useBonk=false;handActionUntil=0;tool='dedo';
    unlockScore=Math.max(unlockScore,getRecord('buddy',playerProfile).score);challenge=createBuddyChallenge(0,unlockScore);challengeCount=0;manualRoom=false;
    lastTime=performance.now();accumulator=0;
    createPose();updateScene();updateCombo();refreshInventory();publish();draw();
  }
  function destroy() {
    if(destroyed) return;
    destroyed=true;cancelAnimationFrame(raf);raf=0;cancelGesture();listeners.abort();observer.disconnect();gameSounds.dispose();
    root.remove();points=[];links=[];bends=[];particles=[];toys=[];springs=[];flashes=[];
  }
  const observer=new ResizeObserver(resize);observer.observe(stage);
  gameSounds.setMuted(true);
  updateScene();updateCombo();refreshInventory();resize();publish();
  lastTime=performance.now();
  return { pause, resume, destroy, restart, getState, setMuted };
}
