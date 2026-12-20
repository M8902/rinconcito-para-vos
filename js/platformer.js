import {ellaFrameEntry,createRunnerAnimation,updateRunnerAnimation,ellaAnimationFrame} from './platformer-animation.js?v=20261220-ella';
import { createEffects } from './sound-effects.js?v=20261218-c';
import { getLevelConfig } from './progress.js?v=20261220-name';
import { loadWorldProps, drawWorldProp } from './world-props.js?v=20261219-g';
import { PHYSICS, clamp, overlap, runnerBox, generatePlatformWorld, districtAt, createRunner, stepRunner, createCompanion, stepCompanion } from './platformer-world.js?v=20261220-expansion';

const BASE = new URL('../', import.meta.url);
const CSS = `
.platform-game{position:relative;width:100%;height:100%;min-height:0;overflow:hidden;border-radius:inherit;isolation:isolate;background:#141a2b;color:#f4e8d2;touch-action:none}
.platform-game *{box-sizing:border-box}.platform-game [hidden]{display:none!important}
.platform-game canvas{display:block;width:100%;height:100%;image-rendering:pixelated;touch-action:none;outline:none}
.platform-game canvas:focus-visible{outline:3px solid #e5bd80;outline-offset:-4px}
.platform-game .platform-top{position:absolute;left:12px;right:12px;top:12px;display:flex;justify-content:space-between;align-items:start;gap:10px;pointer-events:none}
.platform-game .platform-badge{border:1px solid #6f5a72;background:#1b2235f2;border-radius:14px;padding:9px 12px;box-shadow:0 3px 0 #080d193d;max-width:63%;line-height:1.25}
.platform-game .platform-badge strong{display:block;font-size:12px}.platform-game .platform-power-status{display:block;font-size:10px;margin-top:4px;color:#d3b6aa}
.platform-game .platform-goal{font-size:10px;max-width:155px;text-align:right;background:#1b2235ed;border-radius:12px;padding:8px 10px;color:#e6cbb1;line-height:1.4}
.platform-game .platform-help{position:absolute;top:74px;left:12px;right:12px;margin:0;text-align:center;font-size:10px;line-height:1.5;pointer-events:none}
.platform-game .platform-help span{display:inline-block;padding:5px 10px;border-radius:14px;background:#1a2235e8;max-width:420px}
.platform-game .platform-move,.platform-game .platform-actions{position:absolute;bottom:16px;display:flex;gap:7px;align-items:end}
.platform-game .platform-move{left:13px}.platform-game .platform-actions{right:13px}
.platform-game .platform-control{border:1px solid #74657c;border-radius:16px;min-width:50px;width:50px;height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px;background:#1b2235ed;color:#f2dfbc;box-shadow:0 4px 0 #070c195c;font:600 10px/1.2 inherit;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.platform-game .platform-control b{font-size:19px;font-weight:650;line-height:1}.platform-game .platform-control span{font-size:9px;line-height:1.2}
.platform-game .platform-control.is-held,.platform-game .platform-control:active{transform:translateY(2px);box-shadow:0 2px 0 #070c195c;background:#574050}
.platform-game .platform-control:focus-visible{outline:3px solid #e5bd80;outline-offset:2px}
.platform-game .platform-switch{position:absolute;right:0;bottom:64px;width:62px;min-width:62px;background:#263f39;border-color:#769681}.platform-game .platform-switch:disabled{opacity:.55;cursor:default}
.platform-game .platform-special{background:#4c304a;border-color:#ab6b88;min-width:62px;width:62px}.platform-game .platform-special:disabled{opacity:.55;cursor:default}
.platform-game .platform-transition{position:absolute;inset:0;display:grid;place-content:center;text-align:center;background:#101727de;color:#f3dbb8;pointer-events:none;z-index:3;font-size:16px;backdrop-filter:blur(1px)}
.platform-game .platform-transition strong{font-size:28px;display:block;margin-bottom:8px;font-family:Georgia,serif}
.platform-game .platform-route{position:absolute;left:50%;bottom:9px;transform:translateX(-50%);width:min(34%,215px);background:#1b2235eb;padding:5px 8px;border:1px solid #72617d;border-radius:8px;text-align:center;pointer-events:none}
.platform-game .platform-route span{display:block;font:600 9px/1.45 monospace;color:#efd3bc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.platform-game .platform-route-track{height:4px;border-radius:4px;background:#3b394d;margin-top:4px;overflow:hidden}.platform-game .platform-route-track i{display:block;background:#e2ad9b;height:100%;width:0}
@media(max-width:550px){.platform-game .platform-route{bottom:73px;max-width:46%;width:140px}.platform-game .platform-route span{font-size:8px}}
.platform-game .platform-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
@media(max-width:480px){.platform-game .platform-top{left:8px;right:8px;top:8px;gap:6px}.platform-game .platform-badge{padding:8px 9px;max-width:64%}.platform-game .platform-badge strong{font-size:11px}.platform-game .platform-power-status{font-size:9px}.platform-game .platform-goal{font-size:9px;padding:8px;max-width:105px}.platform-game .platform-help{top:72px;font-size:9px;left:8px;right:8px}.platform-game .platform-move{left:9px}.platform-game .platform-actions{right:9px}.platform-game .platform-move,.platform-game .platform-actions{gap:6px;bottom:11px}.platform-game .platform-control{width:46px;min-width:46px;height:50px}.platform-game .platform-special{width:60px;min-width:60px}}
@media(max-height:480px) and (orientation:landscape){.platform-game .platform-top{top:7px}.platform-game .platform-badge{padding:5px 9px}.platform-game .platform-help{top:55px;font-size:9px}.platform-game .platform-goal{padding:6px 9px}.platform-game .platform-move,.platform-game .platform-actions{bottom:8px}}
`;

function image(path) {
  return new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error('No se pudo cargar el personaje del plataformero.')); img.src = new URL(path, BASE).href; });
}
function crop(img, entry) {
  const { x, y, w, h } = entry.frame, result = document.createElement('canvas'); result.width = w; result.height = h;
  const context = result.getContext('2d'); context.imageSmoothingEnabled = false; context.drawImage(img, x, y, w, h, 0, 0, w, h);
  return { image: result, w, h, pivot: entry.pivot || { x: .5, y: 1 } };
}

/** Side-scrolling platformer. The host owns records, menus, music and sharing. */
export async function createPlatformerGame(container, { profile = 'dante', onUpdate = () => {}, onToast = () => {} } = {}) {
  const startingProfile = profile === 'ella' ? 'ella' : 'dante';
  let selectedProfile = startingProfile;
  const response = await fetch(new URL('assets/atlas.json', BASE));
  if (!response.ok) throw new Error('No se pudo cargar el atlas del plataformero.');
  const atlas=await response.json(),danteSheet=atlas.sheets.personajes;
  const [danteImage,ellaImage,worldArt]=await Promise.all([image(danteSheet.image),image('assets/ella-platformer-animated.png?v=20261220-ella'),loadWorldProps()]);
  if(ellaImage.naturalWidth!==192||ellaImage.naturalHeight!==192)throw new Error('El atlas animado de Ella no tiene las dimensiones correctas.');
  const sprites = {
    dante: { idle: crop(danteImage, danteSheet.frames.distraido), move: crop(danteImage, danteSheet.frames.corriendo), power: crop(danteImage, danteSheet.frames.alerta), air: crop(danteImage, danteSheet.frames.corriendo) },
    ella: Array.from({length:12},(_,i)=>crop(ellaImage,ellaFrameEntry(i)))
  };
  const root = document.createElement('section'); root.className = 'platform-game'; root.dataset.profile = selectedProfile; root.dataset.paused = 'true';
  root.setAttribute('aria-label', 'Aventura de a dos con Dante y Ella. E para cambiar quién va adelante.');
  root.innerHTML = `<style>${CSS}</style><canvas tabindex="0" role="application" aria-label="Aventura de a dos. Flechas o A y D para moverte. Espacio, W o flecha arriba para saltar. E para cambiar de personaje y X para usar el poder. El otro personaje te sigue. Juntá corazones y llegá al portal."></canvas><div class="platform-top"><div class="platform-badge"><strong>${selectedProfile === 'ella' ? 'Ella · fuerza' : 'Dante · doble salto'}</strong><span class="platform-power-status"></span></div><div class="platform-goal"></div></div><p class="platform-help"><span></span></p><div class="platform-move" aria-label="Movimiento"><button class="platform-control" data-control="left" type="button" aria-label="Moverse a la izquierda, mantener presionado"><b aria-hidden="true">←</b><span>Izquierda</span></button><button class="platform-control" data-control="right" type="button" aria-label="Moverse a la derecha, mantener presionado"><b aria-hidden="true">→</b><span>Derecha</span></button></div><div class="platform-actions" aria-label="Cambiar de personaje, salto y poder"><button class="platform-control platform-switch" data-control="swap" type="button" aria-label="Cambiar de personaje, tecla E"><b aria-hidden="true">⇄</b><span>Cambiar</span></button><button class="platform-control" data-control="jump" type="button" aria-label="Saltar"><b aria-hidden="true">↑</b><span>Salto</span></button><button class="platform-control platform-special" data-control="power" type="button" aria-label="${selectedProfile === 'ella' ? 'Usar fuerza para romper un muro o empujar una caja' : 'Usar el segundo salto en el aire'}"><b aria-hidden="true">${selectedProfile === 'ella' ? '✦' : '↑↑'}</b><span>${selectedProfile === 'ella' ? 'Fuerza' : '2.º salto'}</span></button></div><div class="platform-transition" hidden><strong></strong><span>Otra parte del barrio…</span></div><div class="platform-route" aria-label="Recorrido y recuerdos"><span></span><div class="platform-route-track"><i></i></div></div><p class="platform-sr" aria-live="polite"></p>`;
  container.append(root);
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d'), statusLabel = root.querySelector('.platform-power-status'), goalLabel = root.querySelector('.platform-goal'), helper = root.querySelector('.platform-help span'), live = root.querySelector('.platform-sr'), special = root.querySelector('[data-control="power"]'), swapButton = root.querySelector('[data-control="swap"]'), leaderLabel = root.querySelector('.platform-badge strong'), transitionLabel=root.querySelector('.platform-transition'),routeLabel=root.querySelector('.platform-route span'),routeFill=root.querySelector('.platform-route-track i');
  const listeners = new AbortController(), effects = createEffects({ muted: true }), keys = new Set(), heldPointers = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animations=new WeakMap();
  function animationFor(runner){let state=animations.get(runner);if(!state){state=createRunnerAnimation(runner);animations.set(runner,state);}return state;}
  const on = (target, event, fn, options = {}) => target.addEventListener(event, fn, { ...options, signal: listeners.signal });
  let level = 1, total = 0, pointsInLevel = 0, world = generatePlatformWorld(1), player = createRunner(selectedProfile), companion = createCompanion(world, player);
  let width = 640, height = 430, viewWidth = 640, viewHeight = 430, scale = 1, camera = { x: 0, y: 0 };
  let paused = true, started = false, destroyed = false, muted = false, raf = 0, lastTime = 0, time = 0, lastPublish = 0, lastLabelUpdate = 0;
  let queuedJump = false, queuedPower = false, swapVisual = null, swapCooldown = 0, transition = 0, portalNotified = false, particles = [], floaters = [], rings = [], shake = 0;
  const getState = () => ({ mode: 'platform', profile: selectedProfile, startingProfile, companionProfile: companion.profile, canSwap: started && !destroyed && transition <= 0 && (paused || swapCooldown <= 0), started, paused, level, pointsInLevel, target: getLevelConfig(level).target, total, ammo: null, mapSize: getLevelConfig(level).mapSize, jumpsAvailable: player.grounded ? (selectedProfile === 'ella' ? 1 : 2) : Math.max(0, (selectedProfile === 'ella' ? 1 : 2) - player.jumps), powerReady: selectedProfile === 'ella' ? player.cooldown <= 0 : !player.grounded && player.jumps < 2, portalReady:pointsInLevel>=getLevelConfig(level).target,district:districtAt(world,player.x).name,memories:world.postcards.filter(c=>c.collected).length,memoryGoal:world.postcards.length,routeProgress:player.x/world.width });
  const publish = () => { if (!destroyed) onUpdate(getState()); };
  const unlock = () => { if (!muted && !paused && !destroyed) effects.unlock().catch(() => {}); };
  function clearInputs() {
    keys.clear(); queuedJump = false; queuedPower = false;
    for (const [id, { element }] of heldPointers) { if (element.hasPointerCapture?.(id)) element.releasePointerCapture(id); element.classList.remove('is-held'); }
    heldPointers.clear();
  }
  function announce(message, toast = false) { live.textContent = message; if (toast) onToast(message); }
  function addPoints(value) { const amount = Math.max(0, Math.floor(Number(value) || 0)); if (!amount) return; total += amount; pointsInLevel += amount; publish(); }
  function spray(x, y, colors, number = 10, speed = 90) {
    if (reducedMotion) number = Math.min(4, number);
    for (let i = 0; i < number; i++) { const angle = Math.random() * Math.PI * 2; particles.push({ x, y, vx: Math.cos(angle) * speed * (.4 + Math.random()), vy: Math.sin(angle) * speed - 45, life: .5 + Math.random() * .4, color: colors[i % colors.length], size: 2 + Math.floor(Math.random() * 3) }); }
    if (particles.length > 90) particles.splice(0, particles.length - 90);
  }
  function processEvents(events) {
    for (const event of events) {
      if (event.type === 'coin') { addPoints(event.value); effects.play('pickup', { intensity: .65 }); spray(event.x, event.y, ['#d78fa8', '#f0c3d5', '#f9df9d'], 7, 60); floaters.push({ x: event.x, y: event.y, text: `+${event.value}`, life: .9 }); }
      else if (event.type === 'break') { addPoints(event.value); effects.play('hammer', { intensity: .8 }); spray(event.x, event.y, ['#c99da8', '#e8c1c9', '#a97f9e'], 20, 120); floaters.push({ x: event.x, y: event.y - 15, text: '¡CRAC! +2', life: 1 }); announce('La fuerza rompió el muro. Ahora podés pasar.'); if (!reducedMotion) shake = .12; }
      else if (event.type === 'force') { effects.play('glove', { intensity: .75 }); rings.push({ ...event, kind: 'force', life: .28, max: .28 }); }
      else if (event.type === 'push') { effects.play('ball', { intensity: .65 }); spray(event.x, event.y, ['#c1a5ce', '#ecd5eb'], 6, 65); floaters.push({ x: event.x, y: event.y - 15, text: '¡FUERZA!', life: .75 }); }
      else if (event.type === 'doublejump') { effects.play('spring', { intensity: .65 }); spray(event.x, event.y, ['#b3a2e1', '#dfb7e4', '#fff0c2'], 13, 95); rings.push({ ...event, kind: 'jump', life: .4, max: .4 }); floaters.push({ x: event.x, y: event.y + 10, text: '¡DOBLE SALTO!', life: .8 }); announce('Segundo salto: impulso extra.'); }
      else if(event.type==='memory'||event.type==='album'){
        addPoints(event.value);effects.play('pickup',{intensity:.8});spray(event.x,event.y,['#f7dfb3','#e3a8c4','#afc8e6'],12,75);
        floaters.push({x:event.x,y:event.y-10,text:event.type==='album'?'¡ÁLBUM COMPLETO! +5':'RECUERDO +'+event.value,life:1.2});
        announce(event.type==='album'?'¡Encontraron todos los recuerdos del barrio!':event.label+' ♡',true);
      }else if(event.type==='spring'){effects.play('spring',{intensity:.8});rings.push({...event,kind:'jump',life:.4,max:.4});spray(event.x,event.y,['#ecd0a0','#bc9ee4'],9,80);}
      else if (event.type === 'jump') effects.play('jump', { intensity: .5 });
      else if (event.type === 'land') { effects.play('land', { intensity: .28 }); spray(event.x, event.y, ['#d3b6b3', '#eadbd0'], 4, 35); }
      else if (event.type === 'checkpoint') { effects.play('notice', { intensity: .45 }); announce('Punto de regreso guardado.'); }
      else if (event.type === 'respawn') { effects.play('notice', { intensity: .55 }); announce('Volvieron a la bandera. Conservás todos tus puntos.', true); companion = createCompanion(world, player); swapVisual = null; centerCamera(true); }
      else if (event.type === 'hint') announce(event.message, true);
    }
    if (floaters.length > 10) floaters.splice(0, floaters.length - 10);
    if (rings.length > 6) rings.splice(0, rings.length - 6);
  }
  function updateLabels() {
    const state = getState(), jumps = state.jumpsAvailable;
    leaderLabel.textContent = `${selectedProfile === 'ella' ? 'Ella' : 'Dante'} adelante · ${selectedProfile === 'ella' ? 'Dante' : 'Ella'} te sigue`;
    swapButton.disabled = paused || !state.canSwap;
    swapButton.setAttribute('aria-label', `Cambiar a ${companion.profile === 'ella' ? 'Ella' : 'Dante'}, tecla E`);
    special.querySelector('b').textContent = selectedProfile === 'ella' ? '✦' : '↑↑';
    special.querySelector('span').textContent = selectedProfile === 'ella' ? 'Fuerza' : '2.º salto';
    special.setAttribute('aria-label', selectedProfile === 'ella' ? 'Usar fuerza para romper un muro o empujar una caja, tecla X' : 'Usar el segundo salto en el aire, tecla X');
    statusLabel.textContent = selectedProfile === 'ella' ? (player.cooldown > 0 ? 'Recargando fuerza…' : 'Fuerza lista · X') : `${jumps} de 2 saltos disponibles`;
    special.disabled = paused || transition > 0 || !state.powerReady;
    goalLabel.textContent=state.portalReady?'Portal abierto →':`♡ ${Math.max(0,state.target-pointsInLevel)} puntos para abrir el portal`;
    routeLabel.textContent=state.district+' · '+state.memories+'/'+state.memoryGoal+' recuerdos';routeFill.style.width=Math.round(state.routeProgress*100)+'%';
    const gate = world.gates.find(g => !g.broken && g.x > player.x - 45 && g.x < player.x + 240);
    const box = world.crates.find(c => c.x > player.x - 55 && c.x < player.x + 100 && Math.abs(c.y + c.h - player.y) < 80);
    helper.textContent = gate ? (selectedProfile === 'ella' ? 'Acercate al muro y usá Fuerza (X) para romperlo.' : 'Ese muro es alto: saltá y volvé a saltar en el aire.')
      : box ? (selectedProfile === 'ella' ? 'Usá Fuerza para lanzar la caja; caminando también la empujás.' : 'La caja es pesada. Saltá por arriba.')
      : state.portalReady ? 'Llegá al portal luminoso a la derecha para pasar de nivel.'
      : player.x < 220 ? 'Van juntos. E cambia quién va adelante; X usa su poder.'
      : 'Juntá postales doradas. Saltá sobre los resortes para alcanzar balcones. Las banderas guardan tu lugar.';
    root.dataset.profile = selectedProfile; root.dataset.companion = companion.profile; root.dataset.jumps = String(jumps); root.dataset.powerReady = String(state.powerReady); root.dataset.level = String(level); root.dataset.portalReady = String(state.portalReady);
  }
  function centerCamera(instant = false) {
    const desiredX = clamp(player.x - viewWidth * .37, 0, Math.max(0, world.width - viewWidth));
    const desiredY = viewHeight >= 570 ? PHYSICS.floor - viewHeight + 95 : clamp(player.y - viewHeight * .70, -150, Math.max(120, world.height - viewHeight));
    if (instant || reducedMotion) { camera.x = desiredX; camera.y = desiredY; }
    else { camera.x += (desiredX - camera.x) * .14; camera.y += (desiredY - camera.y) * .10; }
  }
  function makeLevel() {
    world = generatePlatformWorld(level); player = createRunner(selectedProfile); companion = createCompanion(world, player); swapVisual = null; swapCooldown = 0; particles = []; rings = []; floaters = []; portalNotified = false; shake = 0; clearInputs(); centerCamera(true); updateLabels(); draw(); publish();
  }
  function resize() {
    const rect = root.getBoundingClientRect(); if (rect.width < 1 || rect.height < 1) return;
    width = rect.width; height = rect.height; scale = clamp(width / 700, .82, 1.25); viewWidth = width / scale; viewHeight = height / scale;
    const ratio = Math.min(1.5, window.devicePixelRatio || 1); canvas.width = Math.max(1, Math.round(width * ratio)); canvas.height = Math.max(1, Math.round(height * ratio));
    ctx.setTransform(canvas.width / viewWidth, 0, 0, canvas.height / viewHeight, 0, 0); ctx.imageSmoothingEnabled = false; centerCamera(true); draw();
  }
  function heart(x, y, size = 2, color = '#cf789f') {
    ctx.fillStyle = color; for (const [yy, row] of ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].entries()) for (let xx = 0; xx < row.length; xx++) if (row[xx] === '1') ctx.fillRect(Math.round(x + (xx - 3) * size), Math.round(y + (yy - 3) * size), size, size);
  }
  function worldNoise(index, salt = 0) { return ((Math.imul(index + 31, 1597334677) ^ world.seed ^ salt) >>> 0) % 1000 / 1000; }
  function pixelLampGlow(x, y, size = 1) {
    ctx.fillStyle = '#f6be6310'; ctx.fillRect(x - 30 * size, y - 20 * size, 60 * size, 40 * size);
    ctx.fillStyle = '#f6be6312'; ctx.fillRect(x - 20 * size, y - 30 * size, 40 * size, 60 * size);
    ctx.fillStyle = '#f6be6318'; ctx.fillRect(x - 13 * size, y - 17 * size, 26 * size, 34 * size);
  }
  function background() {
    const sky=world.theme.sky;
    for (let band = 0; band < sky.length; band++) { ctx.fillStyle = sky[band]; ctx.fillRect(0, Math.floor(band * viewHeight / sky.length), viewWidth, Math.ceil(viewHeight / sky.length) + 1); }
    for (let i = 0; i < 46; i++) {
      const x = (worldNoise(i, 213) * (viewWidth + 30) - camera.x * .035 % (viewWidth + 30) + viewWidth + 30) % (viewWidth + 30) - 10;
      const y = worldNoise(i, 771) * Math.min(260, viewHeight * .6) - camera.y * .025, bright = i % 7 === 0;
      ctx.fillStyle = bright ? '#eed8a8' : '#74758e'; ctx.fillRect(Math.round(x), Math.round(y), bright ? 2 : 1, bright ? 2 : 1);
      if (bright && i % 3 === 0) { ctx.fillStyle = '#b6a68c'; ctx.fillRect(Math.round(x) - 2, Math.round(y) + 1, 6, 1); ctx.fillRect(Math.round(x) + 1, Math.round(y) - 2, 1, 6); }
    }
    const mx = viewWidth - 97, my = 81 - camera.y * .035;
    ctx.fillStyle = '#f1d6a4'; ctx.fillRect(mx + 9, my, 24, 43); ctx.fillRect(mx, my + 9, 43, 25); ctx.fillRect(mx + 4, my + 4, 35, 35);
    ctx.fillStyle = '#d8b88d'; ctx.fillRect(mx + 10, my + 29, 7, 6); ctx.fillRect(mx + 6, my + 14, 4, 5);
    ctx.fillStyle = '#192034'; ctx.fillRect(mx + 21, my - 2, 25, 34); ctx.fillRect(mx + 28, my + 6, 20, 32);
    const cloudShift = camera.x * .1 + (reducedMotion ? 0 : time * 1.5);
    for (let i = -1; i < Math.ceil(viewWidth / 210) + 1; i++) {
      const x = i * 210 - cloudShift % 210, y = 54 + (i + 5) % 3 * 32 - camera.y * .06;
      ctx.fillStyle=world.theme.cloud;ctx.fillRect(x,y+7,96,11); ctx.fillRect(x + 12, y, 70, 18); ctx.fillRect(x + 32, y - 7, 32, 23);
      ctx.fillStyle=world.theme.light;ctx.fillRect(x+17,y,13,3); ctx.fillRect(x + 34, y - 7, 24, 3);
    }
    const base = PHYSICS.floor - camera.y + 18;
    const farStart = Math.floor(camera.x * .16 / 92) - 1;
    for (let id = farStart; id < farStart + Math.ceil(viewWidth / 92) + 3; id++) {
      const x = Math.round(id * 92 - camera.x * .16), h = 150 + Math.floor(worldNoise(id, 318) * 120);
      ctx.fillStyle = '#20263a'; ctx.fillRect(x, base - h, 82, h); ctx.fillRect(x + 8, base - h - 9, 61, 10);
      ctx.fillStyle = '#594254'; for (let row = 0; row < Math.floor((h - 38) / 26); row++) for (let col = 0; col < 3; col++) if ((row + id + col) % 4 !== 0) ctx.fillRect(x + 13 + col * 24, base - h + 18 + row * 26, 5, 9);
    }
    const nearStart = Math.floor(camera.x * .36 / 136) - 1;
    for (let id = nearStart; id < nearStart + Math.ceil(viewWidth / 136) + 3; id++) {
      const x = Math.round(id * 136 - camera.x * .36), h = 116 + Math.floor(worldNoise(id, 649) * 95), y = base - h;
      const colors = ['#303345', '#3a2f41', '#283c3c', '#303b4a'];
      ctx.fillStyle = '#141d2b'; ctx.fillRect(x - 3, y - 5, 126, h + 5);
      ctx.fillStyle = colors[Math.abs(id) % colors.length]; ctx.fillRect(x, y, 120, h);
      ctx.fillStyle = '#58505c'; ctx.fillRect(x - 5, y - 7, 130, 6); ctx.fillStyle = '#74615f'; ctx.fillRect(x - 3, y - 7, 126, 2);
      ctx.fillStyle = '#1b2635'; ctx.fillRect(x + 9, y - 19, 19, 12); ctx.fillRect(x + 7, y - 21, 23, 4);
      for (let row = 0; row < Math.floor((h - 30) / 39); row++) for (let col = 0; col < 3; col++) {
        const wx = x + 12 + col * 35, wy = y + 19 + row * 39, lit = worldNoise(id * 17 + row * 3 + col, 384) > .28;
        ctx.fillStyle = '#101b2a'; ctx.fillRect(wx - 2, wy - 3, 24, 27);
        ctx.fillStyle = lit ? '#ba7e55' : '#354351'; ctx.fillRect(wx, wy, 20, 20);
        if (lit) { ctx.fillStyle = '#edba77'; ctx.fillRect(wx + 2, wy + 1, 16, 12); ctx.fillStyle = '#f5d19b'; ctx.fillRect(wx + 3, wy + 2, 5, 3); }
        ctx.fillStyle = '#60464b'; ctx.fillRect(wx + 9, wy, 2, 21); ctx.fillRect(wx, wy + 10, 20, 2);
        ctx.fillStyle = '#827069'; ctx.fillRect(wx - 3, wy + 23, 26, 3);
        if (row === 0 && col === 1) { ctx.fillStyle = '#182a2d'; ctx.fillRect(wx - 6, wy + 24, 32, 14); ctx.fillStyle = '#405f4c'; for (let n = 0; n < 5; n++) ctx.fillRect(wx - 4 + n * 6, wy + 21 - n % 2 * 3, 5, 8); ctx.fillStyle = '#b3647c'; ctx.fillRect(wx + 2, wy + 19, 4, 4); ctx.fillRect(wx + 14, wy + 18, 3, 3); }
      }
      ctx.fillStyle = '#172431'; ctx.fillRect(x + 46, base - 34, 27, 34); ctx.fillStyle = '#806051'; ctx.fillRect(x + 50, base - 31, 19, 30); ctx.fillStyle = '#f4c987'; ctx.fillRect(x + 64, base - 16, 2, 2);
      for (let row = 0; row < 3; row++) { ctx.fillStyle = '#ffffff06'; ctx.fillRect(x + 4, base - 11 - row * 9, 32, 1); ctx.fillRect(x + 81, base - 7 - row * 9, 30, 1); }
    }
    for (const decoration of world.decorations) {
      const x = Math.round(decoration.x - camera.x), y = PHYSICS.floor - camera.y; if (x < -180 || x > viewWidth + 180) continue;
      if (decoration.type === 'tree' || decoration.type === 'tree-wine') drawWorldProp(ctx, worldArt, decoration.type === 'tree' ? 'tree' : 'cypress', x, y, decoration.type === 'tree' ? 164 : 139, { opacity: .94 });
      else if (decoration.type === 'lamp') { pixelLampGlow(x - 5, y - 116); drawWorldProp(ctx, worldArt, 'lamp', x, y, 132); ctx.fillStyle = '#edbc7811'; ctx.fillRect(x - 31, y - 3, 62, 3); }
      else if (decoration.type === 'flowers') drawWorldProp(ctx, worldArt, 'flowers', x, y, 35);
      else if (decoration.type === 'bench') { drawWorldProp(ctx, worldArt, 'bench', x, y, 48); drawWorldProp(ctx, worldArt, 'flowers', x + 46, y, 29); }
      else { drawWorldProp(ctx, worldArt, 'cafe', x, y, 128); pixelLampGlow(x - 39, y - 72, .65); }
    }
    for (let i = 0; i < 12; i++) {
      const x = (worldNoise(i, 933) * world.width - camera.x * .95 + (reducedMotion ? 0 : Math.sin(time * .7 + i) * 12)), y = PHYSICS.floor - camera.y - 25 - worldNoise(i, 713) * 80;
      if (x > 0 && x < viewWidth) { ctx.fillStyle = '#dbc47b75'; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); }
    }
  }
  function drawPlatforms() {
    for (const platform of world.platforms) {
      const x = Math.round(platform.x - camera.x), y = Math.round(platform.y - camera.y), w = platform.w; if (x + w < 0 || x > viewWidth || y > viewHeight) continue;
      if (platform.kind === 'ground') {
        ctx.fillStyle = '#272635'; ctx.fillRect(x, y, w, Math.max(0, viewHeight - y)); ctx.fillStyle = '#182c2c'; ctx.fillRect(x, y + 5, w, 7); ctx.fillStyle = '#426e52'; ctx.fillRect(x, y, w, 6); ctx.fillStyle = '#a5b889'; ctx.fillRect(x, y, w, 2);
        const start = Math.max(0, Math.floor((camera.x - platform.x) / 32)), end = Math.min(Math.ceil(w / 32), start + Math.ceil(viewWidth / 32) + 2);
        for (let row = 0; row < Math.ceil((viewHeight - y) / 22); row++) for (let col = start; col < end; col++) {
          const xx = x + col * 32 + row % 2 * 13, yy = y + 15 + row * 22, pattern = (col + row * 7) % 5; if (xx >= x + w) continue;
          ctx.fillStyle = pattern === 1 ? '#3f3544' : '#34303d'; ctx.fillRect(xx, yy, Math.min(28, x + w - xx), 17);
          ctx.fillStyle = '#514353'; ctx.fillRect(xx + 3, yy + 2, 13, 1); ctx.fillStyle = '#1c2330'; ctx.fillRect(xx + 3, yy + 16, 18, 1);
          if (pattern === 2) { ctx.fillStyle = '#767066'; ctx.fillRect(xx + 8, yy + 6, 3, 2); ctx.fillStyle = '#4b6251'; ctx.fillRect(xx + 20, yy + 2, 5, 3); }
        }
        for (let col = start; col < end; col++) { const xx = x + col * 32; if (xx + 20 > x + w) continue; ctx.fillStyle = '#6b8c61'; ctx.fillRect(xx + 7, y - 3, 2, 4); ctx.fillRect(xx + 15, y - 4, 2, 5); if (col % 4 === 0) { ctx.fillStyle = '#ba7893'; ctx.fillRect(xx + 11, y - 3, 3, 3); } }
      } else {
        const garden = platform.kind === 'flower' || platform.kind === 'garden';
        ctx.fillStyle = '#101c2b'; ctx.fillRect(x - 2, y - 1, w + 4, platform.h + 3);
        ctx.fillStyle = garden ? '#4b3c49' : '#4e3d55'; ctx.fillRect(x, y + 3, w, platform.h - 2);
        ctx.fillStyle = garden ? '#68845f' : '#9e7884'; ctx.fillRect(x - 2, y, w + 4, 4); ctx.fillStyle = garden ? '#b2ba85' : '#d6a47e'; ctx.fillRect(x, y, w, 1);
        ctx.fillStyle = '#2b2d3c'; for (let n = 4; n < w - 12; n += 23) { ctx.fillRect(x + n, y + 7, 18, 2); ctx.fillRect(x + n + 16, y + 8, 2, 6); }
        if (garden) {
          for (let n = 12; n < w; n += 24) { ctx.fillStyle = '#305340'; ctx.fillRect(x + n, y + 8, 3, 25 + n % 9); ctx.fillStyle = '#638561'; ctx.fillRect(x + n - 3, y + 13, 5, 3); ctx.fillRect(x + n + 1, y + 21, 4, 3); }
          if (platform.kind === 'garden') { drawWorldProp(ctx, worldArt, 'flowers', x + 16, y, 27); drawWorldProp(ctx, worldArt, 'flowers', x + w - 15, y, 25); }
          else { ctx.fillStyle = '#c57b95'; for (let n = 16; n < w - 9; n += 28) { ctx.fillRect(x + n, y - 4, 4, 4); ctx.fillStyle = '#e8c487'; ctx.fillRect(x + n + 1, y - 3, 2, 2); ctx.fillStyle = '#c57b95'; } }
        } else {
          ctx.fillStyle = '#465361'; ctx.fillRect(x + 9, y + platform.h, 4, 14); ctx.fillRect(x + w - 13, y + platform.h, 4, 14);
          ctx.fillStyle = '#d7b47d'; ctx.fillRect(x + 8, y + platform.h + 10, 6, 3); ctx.fillRect(x + w - 14, y + platform.h + 10, 6, 3);
        }
      }
    }
    for (const gate of world.gates) {
      const x = Math.round(gate.x - camera.x), y = Math.round(gate.y - camera.y); if (x + gate.w < 0 || x > viewWidth) continue;
      if (gate.broken) { ctx.fillStyle = '#694656'; ctx.fillRect(x - 6, y + gate.h - 5, 13, 5); ctx.fillRect(x + 13, y + gate.h - 9, 11, 9); ctx.fillRect(x + gate.w - 7, y + gate.h - 4, 15, 4); continue; }
      ctx.fillStyle = '#101a28'; ctx.fillRect(x - 2, y - 2, gate.w + 4, gate.h + 2); ctx.fillStyle = '#75485e'; ctx.fillRect(x, y, gate.w, gate.h);
      for (let yy = 0; yy < gate.h; yy += 20) {
        ctx.fillStyle = yy % 40 ? '#81516a' : '#674255'; ctx.fillRect(x + 3, y + yy + 3, gate.w - 6, 15);
        ctx.fillStyle = '#a87178'; ctx.fillRect(x + 3, y + yy + 3, gate.w - 6, 2); ctx.fillStyle = '#3c2e40'; ctx.fillRect(x, y + yy + 18, gate.w, 2); ctx.fillRect(x + (yy % 40 ? 13 : 25), y + yy, 2, 19);
      }
      ctx.fillStyle = '#deb686'; ctx.fillRect(x - 1, y - 3, gate.w + 2, 4); ctx.fillStyle = '#273f38'; ctx.fillRect(x + 3, y, 10, 8); ctx.fillStyle = '#67805b'; ctx.fillRect(x + 4, y, 7, 3);
      ctx.fillStyle = '#e4bd83'; ctx.fillRect(x + gate.w / 2 - 9, y + 45, 18, 21); ctx.fillStyle = '#593c50'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center'; ctx.fillText(selectedProfile === 'ella' ? '✦' : '↑↑', x + gate.w / 2, y + 60);
      ctx.fillStyle = '#392e3f'; ctx.fillRect(x + gate.w / 2 + 2, y + 69, 3, 16); ctx.fillRect(x + gate.w / 2 - 1, y + 82, 3, 10); ctx.fillRect(x + gate.w / 2 + 2, y + 89, 3, 13);
    }
    for (const crate of world.crates) {
      const x = Math.round(crate.x - camera.x), y = Math.round(crate.y - camera.y); if (x + crate.w < 0 || x > viewWidth || y > viewHeight) continue;
      drawWorldProp(ctx, worldArt, 'crate', x + crate.w / 2, y + crate.h, crate.h + 2, { width: crate.w + 2 });
    }
  }
  function drawObjects() {
    for(const spring of world.springs){
      const x=Math.round(spring.x-camera.x),y=Math.round(spring.y-camera.y);
      if(x+spring.w<0||x>viewWidth)continue;
      ctx.fillStyle='#242436';ctx.fillRect(x-2,y-8,spring.w+4,10);ctx.fillStyle='#e5b584';ctx.fillRect(x,y-8,spring.w,3);
      ctx.fillStyle='#ae85c4';for(let i=0;i<4;i++)ctx.fillRect(x+2+i*7,y-5,4,5);
    }
    for(const card of world.postcards){
      if(card.collected)continue;const x=Math.round(card.x-camera.x),y=Math.round(card.y-camera.y+(reducedMotion?0:Math.sin(time*3+card.id)*2));
      if(x<-25||x>viewWidth+25||y<-25||y>viewHeight+25)continue;
      ctx.fillStyle='#f0c68a22';ctx.fillRect(x-17,y-13,34,26);
      ctx.fillStyle='#2c233c';ctx.fillRect(x-14,y-10,28,20);ctx.fillStyle='#efd0a1';ctx.fillRect(x-12,y-8,24,16);
      ctx.fillStyle='#bb8a9e';ctx.fillRect(x-10,y-6,11,12);heart(x-5,y,1,'#e8c29c');
      ctx.fillStyle='#ab7b89';ctx.fillRect(x+3,y-3,7,1);ctx.fillRect(x+3,y,6,1);ctx.fillRect(x+3,y+3,5,1);
      ctx.fillStyle='#fce7b8';ctx.fillRect(x+11,y-11,3,3);
    }
    for (let i = 0; i < world.checkpoints.length; i++) {
      const flag = world.checkpoints[i], x = flag.x - camera.x, y = flag.y - camera.y; if (x < -25 || x > viewWidth + 25) continue;
      ctx.fillStyle = '#1a2533'; ctx.fillRect(x - 2, y - 59, 6, 59); ctx.fillStyle = '#aa8e70'; ctx.fillRect(x, y - 59, 2, 59);
      ctx.fillStyle = i <= player.checkpointIndex ? '#ae657e' : '#596473'; ctx.fillRect(x + 3, y - 56, 25, 16); ctx.fillRect(x + 3, y - 40, 21, 3); heart(x + 15, y - 48, 1, '#f6dab0');
      ctx.fillStyle = '#ead09a'; ctx.fillRect(x - 1, y - 62, 4, 4); ctx.fillStyle = '#405e45'; ctx.fillRect(x - 6, y - 4, 16, 4);
    }
    for (const coin of world.coins) {
      if (coin.collected) continue; const x = coin.x - camera.x, y = coin.y - camera.y + (reducedMotion ? 0 : Math.sin(time * 3 + coin.id) * 3); if (x < -20 || x > viewWidth + 20 || y < -20 || y > viewHeight + 20) continue;
      ctx.fillStyle = coin.high ? '#f0c57315' : '#e68c9f12'; ctx.fillRect(x - 10, y - 10, 20, 20); heart(x + 1, y + 1, 2, '#182232'); heart(x, y, 2, coin.high ? '#efbd72' : '#e18f9f'); ctx.fillStyle = '#fff1cb'; ctx.fillRect(x - 4, y - 4, 3, 2);
      if (coin.high) { ctx.fillStyle = '#f2d491'; ctx.fillRect(x + 10, y - 8, 2, 2); }
      if (coin.value > 1) { ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#f1d3a2'; ctx.fillText(`+${coin.value}`, x, y + 19); }
    }
    const portal = world.portal, x = portal.x - camera.x, y = portal.y - camera.y, ready = getState().portalReady;
    if (x > -90 && x < viewWidth + 90) {
      ctx.fillStyle = ready ? '#668a8059' : '#182334'; ctx.fillRect(x + 3, y + 10, portal.w - 6, portal.h - 10);
      if (ready) { ctx.fillStyle = '#839b822e'; ctx.fillRect(x - 5, y, portal.w + 10, portal.h); ctx.fillStyle = '#c6d1a44a'; ctx.fillRect(x + 16, y + 20, portal.w - 32, portal.h - 20); }
      drawWorldProp(ctx, worldArt, 'arch', x + portal.w / 2, y + portal.h + 2, portal.h + 17, { width: portal.w + 39 });
      heart(x + portal.w / 2, y + 47, 2, ready ? '#f1c981' : '#736b7e');
      ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#152031e0'; ctx.fillRect(x - 28, y - 31, portal.w + 56, 18); ctx.fillStyle = ready ? '#efd0a0' : '#a4a2ad'; ctx.fillText(ready ? 'SIGUIENTE →' : 'PORTAL', x + portal.w / 2, y - 18);
      if (ready && !reducedMotion) for (let i = 0; i < 6; i++) { ctx.fillStyle = '#f3d698'; ctx.fillRect(x + 5 + (i * 13) % 48, y + portal.h - ((time * 32 + i * 17) % portal.h), 2, 3); }
    }
  }
  function drawCharacter(runner, leading) {
    const sprite = sprites[runner.profile];
    let px = runner.x, py = runner.y;
    if (swapVisual && !reducedMotion) {
      const raw = clamp(1 - swapVisual.remaining / swapVisual.duration, 0, 1), t = raw * raw * (3 - 2 * raw);
      const from = leading ? swapVisual.leaderFrom : swapVisual.companionFrom;
      px = from.x + (px - from.x) * t; py = from.y + (py - from.y) * t - Math.sin(raw * Math.PI) * (leading ? 7 : 2);
    }
    const x=Math.round(px-camera.x),y=Math.round(py-camera.y),isElla=runner.profile==='ella';
    const frame=isElla?sprite[ellaAnimationFrame(runner,animationFor(runner),reducedMotion)]:runner.powerTime>0?sprite.power:!runner.grounded?sprite.air:Math.abs(runner.vx)>15?sprite.move:sprite.idle;
    const h=isElla?67:65,w=h*frame.w/frame.h,bob=!isElla&&runner.grounded&&Math.abs(runner.vx)>15&&!reducedMotion?Math.sin(time*19+(leading?0:1.3))*1.4:0;
    ctx.fillStyle = '#080f1d70'; ctx.beginPath(); ctx.ellipse(x, PHYSICS.floor - camera.y - 2, Math.max(7, 17 - (PHYSICS.floor - py) / 18), 4, 0, 0, Math.PI * 2); ctx.fill();
    if (runner.airTrail > 0 && !reducedMotion) { ctx.fillStyle = '#cdb4df66'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 9 + i * 5, y + 5 + i % 2 * 7, 3, 12 * runner.airTrail / .42); }
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(runner.facing, 1); if (runner.respawnTime > 0 && Math.floor(time * 12) % 2) ctx.globalAlpha = .6;
    ctx.drawImage(frame.image, -w * frame.pivot.x, -h * frame.pivot.y, w, h); ctx.restore();
    if (leading) { ctx.fillStyle = '#efc586'; ctx.fillRect(x - 4, y - h - 9, 8, 3); ctx.fillRect(x - 2, y - h - 6, 4, 2); }
  }
  function draw() {
    if (destroyed) return; ctx.clearRect(0, 0, viewWidth, viewHeight); ctx.save(); if (shake > 0 && !reducedMotion) ctx.translate(Math.sin(time * 100) * 2, Math.cos(time * 90));
    background(); drawPlatforms(); drawObjects(); drawCharacter(companion, false); drawCharacter(player, true);
    for (const ring of rings) { const ratio = 1 - ring.life / ring.max, x = ring.x - camera.x, y = ring.y - camera.y; ctx.strokeStyle = ring.kind === 'force' ? `rgba(224,146,170,${1 - ratio})` : `rgba(201,186,237,${1 - ratio})`; ctx.lineWidth = ring.kind === 'force' ? 5 : 3; ctx.beginPath(); if (ring.kind === 'force') ctx.arc(x, y, 10 + ratio * 39, ring.direction > 0 ? -1.1 : 2.04, ring.direction > 0 ? 1.1 : 4.24); else ctx.ellipse(x, y, 12 + ratio * 22, 5 + ratio * 7, 0, 0, Math.PI * 2); ctx.stroke(); }
    for (const p of particles) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x - camera.x), Math.round(p.y - camera.y), p.size, p.size); } ctx.globalAlpha = 1;
    ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; for (const floater of floaters) { ctx.globalAlpha = Math.min(1, floater.life * 2); ctx.fillStyle = '#f2d7ad'; ctx.fillText(floater.text, floater.x - camera.x, floater.y - camera.y); } ctx.globalAlpha = 1; ctx.restore();
  }
  function step(dt) {
    time += dt; swapCooldown = Math.max(0, swapCooldown - dt);
    if (swapVisual) { swapVisual.remaining -= dt; if (swapVisual.remaining <= 0) swapVisual = null; }
    if (transition > 0) {
      transition -= dt;
      if (transition <= 0) { pointsInLevel -= getLevelConfig(level).target; level++; transitionLabel.hidden = true; makeLevel(); announce(`Nivel ${level}. Tu poder sigue listo.`, true); }
      return;
    }
    const left = keys.has('a') || keys.has('ArrowLeft') || [...heldPointers.values()].some(p => p.control === 'left');
    const right = keys.has('d') || keys.has('ArrowRight') || [...heldPointers.values()].some(p => p.control === 'right');
    const events = stepRunner(world, player, { move: Number(right) - Number(left), jump: queuedJump, power: queuedPower }, dt); queuedJump = false; queuedPower = false; processEvents(events); stepCompanion(companion, world, player, dt);
    updateRunnerAnimation(animationFor(player),player,dt);updateRunnerAnimation(animationFor(companion),companion,dt);
    if (!portalNotified && getState().portalReady) { portalNotified = true; effects.play('level', { intensity: .6 }); announce('¡Portal abierto! Llegá al final a la derecha.', true); }
    if (getState().portalReady && overlap(runnerBox(player), world.portal)) { transition = .95; clearInputs(); transitionLabel.querySelector('strong').textContent = `¡Nivel ${level} completo!`; transitionLabel.hidden = false; effects.play('level'); }
    for (const p of particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; } particles = particles.filter(p => p.life > 0);
    for (const floater of floaters) { floater.life -= dt; floater.y -= 19 * dt; } floaters = floaters.filter(f => f.life > 0);
    for (const ring of rings) ring.life -= dt; rings = rings.filter(r => r.life > 0); shake = Math.max(0, shake - dt); centerCamera();
    if (time - lastLabelUpdate > .1) { updateLabels(); lastLabelUpdate = time; }
    if (time - lastPublish > .35) { publish(); lastPublish = time; }
  }
  function advanceTo(now) {
    if (paused || destroyed) return;
    const at = Math.max(lastTime, now);
    let remaining = Math.min(1.2, Math.max(0, (at - lastTime) / 1000)); lastTime = at;
    while (remaining > 0 && !paused && !destroyed) { const dt = Math.min(.04, remaining); step(dt); remaining -= dt; }
  }
  function frame(now) { if (paused || destroyed) return; advanceTo(now); draw(); if (!paused && !destroyed) raf = requestAnimationFrame(frame); }
  function startLoop() { cancelAnimationFrame(raf); lastTime = performance.now(); if (!paused && !destroyed) raf = requestAnimationFrame(frame); }
  function queue(control) { if (paused || destroyed || transition > 0) return; unlock(); if (control === 'jump') queuedJump = true; if (control === 'power') queuedPower = true; if (control === 'swap') switchCharacter(); }
  for (const button of root.querySelectorAll('[data-control]')) {
    const control = button.dataset.control;
    on(button, 'pointerdown', event => { if (paused || destroyed || (event.pointerType === 'mouse' && event.button !== 0)) return; event.preventDefault(); advanceTo(performance.now()); button.setPointerCapture?.(event.pointerId); heldPointers.set(event.pointerId, { element: button, control }); button.classList.add('is-held'); canvas.focus({ preventScroll: true }); queue(control); });
    const release = event => { if (heldPointers.get(event.pointerId)?.element !== button) return; advanceTo(performance.now()); heldPointers.delete(event.pointerId); button.classList.remove('is-held'); if (button.hasPointerCapture?.(event.pointerId)) button.releasePointerCapture(event.pointerId); draw(); };
    on(button, 'pointerup', release); on(button, 'pointercancel', release); on(button, 'lostpointercapture', release);
    on(button, 'click', event => { if (event.detail === 0) queue(control); });
    on(button, 'contextmenu', event => event.preventDefault());
  }
  on(canvas, 'pointerdown', event => { if (event.pointerType !== 'mouse' || event.button === 0) { canvas.focus({ preventScroll: true }); unlock(); } });
  on(canvas, 'keydown', event => {
    if (paused || destroyed || transition > 0) return; const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['a', 'd', 'ArrowLeft', 'ArrowRight', 'w', 'ArrowUp', 'e', 'x'].includes(key) || event.code === 'Space') advanceTo(performance.now());
    if (['a', 'd', 'ArrowLeft', 'ArrowRight'].includes(key)) { event.preventDefault(); keys.add(key); unlock(); }
    else if (key === 'w' || key === 'ArrowUp' || event.code === 'Space') { event.preventDefault(); if (!event.repeat) queue('jump'); }
    else if (key === 'e') { event.preventDefault(); if (!event.repeat) queue('swap'); }
    else if (key === 'x') { event.preventDefault(); if (!event.repeat) queue('power'); }
  });
  on(window, 'keyup', event => { const key = event.key.length === 1 ? event.key.toLowerCase() : event.key; if (keys.has(key)) { advanceTo(performance.now()); keys.delete(key); draw(); } });
  on(window, 'blur', () => { advanceTo(performance.now()); clearInputs(); }); on(canvas, 'blur', () => { advanceTo(performance.now()); keys.clear(); }); on(canvas, 'contextmenu', event => event.preventDefault());
  function switchCharacter() {
    advanceTo(performance.now());
    if (destroyed || !started || transition > 0 || (!paused && swapCooldown > 0)) return false;
    const oldLeader = { x: player.x, y: player.y }, oldCompanion = { x: companion.x, y: companion.y };
    selectedProfile = selectedProfile === 'ella' ? 'dante' : 'ella'; player.profile = selectedProfile; companion.profile = selectedProfile === 'ella' ? 'dante' : 'ella';
    // Roles change; the shared body, momentum and already-used air jumps do not.
    queuedPower=false;animations.set(player,createRunnerAnimation(player));animations.set(companion,createRunnerAnimation(companion));
    swapCooldown = paused ? 0 : .34;
    swapVisual = paused || reducedMotion ? null : { leaderFrom: oldCompanion, companionFrom: oldLeader, duration: .3, remaining: .3 };
    if (!paused) { effects.play('notice', { intensity: .4 }); spray(player.x - player.facing * 20, player.y - 38, ['#d9acc6', '#eee1a9', '#c3cfad'], 6, 40); }
    announce(`${selectedProfile === 'ella' ? 'Ella va adelante con su fuerza. Dante la sigue.' : 'Dante va adelante con su doble salto. Ella lo sigue.'}`);
    updateLabels(); draw(); publish(); return true;
  }
  function pause() { if (destroyed) return; paused = true; root.dataset.paused = 'true'; clearInputs(); cancelAnimationFrame(raf); effects.setMuted(true); updateLabels(); draw(); publish(); }
  function resume() { if (destroyed || !paused) return; started = true; paused = false; root.dataset.paused = 'false'; effects.setMuted(muted); unlock(); updateLabels(); startLoop(); publish(); }
  function restart() { if (destroyed) return; pause(); selectedProfile = startingProfile; level = 1; total = 0; pointsInLevel = 0; time = 0; lastPublish = 0; lastLabelUpdate = 0; transition = 0; transitionLabel.hidden = true; makeLevel(); }
  function setMuted(value) { muted = Boolean(value); effects.setMuted(muted || paused); if (!muted && !paused) unlock(); }
  function destroy() { if (destroyed) return; destroyed = true; cancelAnimationFrame(raf); clearInputs(); listeners.abort(); observer.disconnect(); effects.dispose(); root.remove(); particles = []; floaters = []; rings = []; companion.trail = []; swapVisual = null; }
  const observer = new ResizeObserver(resize); observer.observe(root); resize(); updateLabels(); publish();
  return { getState, pause, resume, restart, setMuted, switchCharacter, destroy };
}
