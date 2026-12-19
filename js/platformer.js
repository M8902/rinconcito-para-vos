import { createEffects } from './sound-effects.js?v=20261218-c';
import { getLevelConfig } from './progress.js?v=20261218-c';
import { PHYSICS, clamp, overlap, runnerBox, generatePlatformWorld, createRunner, stepRunner, createCompanion, stepCompanion } from './platformer-world.js?v=20261219-c';

const BASE = new URL('../', import.meta.url);
const CSS = `
.platform-game{position:relative;width:100%;height:100%;min-height:0;overflow:hidden;border-radius:inherit;isolation:isolate;background:#f4e9e8;color:#66536d;touch-action:none}
.platform-game *{box-sizing:border-box}.platform-game [hidden]{display:none!important}
.platform-game canvas{display:block;width:100%;height:100%;image-rendering:pixelated;touch-action:none;outline:none}
.platform-game canvas:focus-visible{outline:3px solid #aa80b4;outline-offset:-4px}
.platform-game .platform-top{position:absolute;left:12px;right:12px;top:12px;display:flex;justify-content:space-between;align-items:start;gap:10px;pointer-events:none}
.platform-game .platform-badge{border:1px solid #e6d4dc;background:#fff9f1ef;border-radius:14px;padding:9px 12px;box-shadow:0 3px 0 #8b64871a;max-width:63%;line-height:1.25}
.platform-game .platform-badge strong{display:block;font-size:12px}.platform-game .platform-power-status{display:block;font-size:10px;margin-top:4px;color:#9a6b97}
.platform-game .platform-goal{font-size:10px;max-width:125px;text-align:right;background:#fff9f1e8;border-radius:12px;padding:8px 10px;color:#826a84;line-height:1.4}
.platform-game .platform-help{position:absolute;top:74px;left:12px;right:12px;margin:0;text-align:center;font-size:10px;line-height:1.5;pointer-events:none}
.platform-game .platform-help span{display:inline-block;padding:5px 10px;border-radius:14px;background:#fffaf1e6;max-width:420px}
.platform-game .platform-move,.platform-game .platform-actions{position:absolute;bottom:16px;display:flex;gap:7px;align-items:end}
.platform-game .platform-move{left:13px}.platform-game .platform-actions{right:13px}
.platform-game .platform-control{border:1px solid #d7bfda;border-radius:16px;min-width:50px;width:50px;height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px;background:#fff9f1e8;color:#765780;box-shadow:0 4px 0 #9d73903b;font:600 10px/1.2 inherit;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.platform-game .platform-control b{font-size:19px;font-weight:650;line-height:1}.platform-game .platform-control span{font-size:9px;line-height:1.2}
.platform-game .platform-control.is-held,.platform-game .platform-control:active{transform:translateY(2px);box-shadow:0 2px 0 #9d73903b;background:#efdaee}
.platform-game .platform-control:focus-visible{outline:3px solid #aa80b4;outline-offset:2px}
.platform-game .platform-switch{position:absolute;right:0;bottom:64px;width:62px;min-width:62px;background:#e4e8d7;border-color:#bec8ac}.platform-game .platform-switch:disabled{opacity:.55;cursor:default}
.platform-game .platform-special{background:#f4dced;border-color:#cb9fbe;min-width:62px;width:62px}.platform-game .platform-special:disabled{opacity:.55;cursor:default}
.platform-game .platform-transition{position:absolute;inset:0;display:grid;place-content:center;text-align:center;background:#fff8f0c2;color:#795b80;pointer-events:none;z-index:3;font-size:16px;backdrop-filter:blur(1px)}
.platform-game .platform-transition strong{font-size:28px;display:block;margin-bottom:8px;font-family:Georgia,serif}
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
  const atlas = await response.json(), danteSheet = atlas.sheets.personajes, ellaSheet = atlas.sheets.ella;
  const [danteImage, ellaImage] = await Promise.all([image(danteSheet.image), image(ellaSheet.image)]);
  const sprites = {
    dante: { idle: crop(danteImage, danteSheet.frames.distraido), move: crop(danteImage, danteSheet.frames.corriendo), power: crop(danteImage, danteSheet.frames.alerta), air: crop(danteImage, danteSheet.frames.corriendo) },
    ella: { idle: crop(ellaImage, ellaSheet.frames.reposo), move: crop(ellaImage, ellaSheet.frames.reposo), power: crop(ellaImage, ellaSheet.frames.fuerza), air: crop(ellaImage, ellaSheet.frames.reposo) }
  };
  const root = document.createElement('section'); root.className = 'platform-game'; root.dataset.profile = selectedProfile; root.dataset.paused = 'true';
  root.setAttribute('aria-label', 'Plataformero 2D con Dante y Ella. E para cambiar quién va adelante.');
  root.innerHTML = `<style>${CSS}</style><canvas tabindex="0" role="application" aria-label="Plataformero 2D. Flechas o A y D para moverte. Espacio, W o flecha arriba para saltar. E para cambiar de personaje y X para usar el poder. El otro personaje te sigue. Juntá corazones y llegá al portal."></canvas><div class="platform-top"><div class="platform-badge"><strong>${selectedProfile === 'ella' ? 'Ella · fuerza' : 'Dante · doble salto'}</strong><span class="platform-power-status"></span></div><div class="platform-goal"></div></div><p class="platform-help"><span></span></p><div class="platform-move" aria-label="Movimiento"><button class="platform-control" data-control="left" type="button" aria-label="Moverse a la izquierda, mantener presionado"><b aria-hidden="true">←</b><span>Izquierda</span></button><button class="platform-control" data-control="right" type="button" aria-label="Moverse a la derecha, mantener presionado"><b aria-hidden="true">→</b><span>Derecha</span></button></div><div class="platform-actions" aria-label="Cambiar de personaje, salto y poder"><button class="platform-control platform-switch" data-control="swap" type="button" aria-label="Cambiar de personaje, tecla E"><b aria-hidden="true">⇄</b><span>Cambiar</span></button><button class="platform-control" data-control="jump" type="button" aria-label="Saltar"><b aria-hidden="true">↑</b><span>Salto</span></button><button class="platform-control platform-special" data-control="power" type="button" aria-label="${selectedProfile === 'ella' ? 'Usar fuerza para romper un muro o empujar una caja' : 'Usar el segundo salto en el aire'}"><b aria-hidden="true">${selectedProfile === 'ella' ? '✦' : '↑↑'}</b><span>${selectedProfile === 'ella' ? 'Fuerza' : '2.º salto'}</span></button></div><div class="platform-transition" hidden><strong></strong><span>Otra parte del barrio…</span></div><p class="platform-sr" aria-live="polite"></p>`;
  container.append(root);
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d'), statusLabel = root.querySelector('.platform-power-status'), goalLabel = root.querySelector('.platform-goal'), helper = root.querySelector('.platform-help span'), live = root.querySelector('.platform-sr'), special = root.querySelector('[data-control="power"]'), swapButton = root.querySelector('[data-control="swap"]'), leaderLabel = root.querySelector('.platform-badge strong'), transitionLabel = root.querySelector('.platform-transition');
  const listeners = new AbortController(), effects = createEffects({ muted: true }), keys = new Set(), heldPointers = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const on = (target, event, fn, options = {}) => target.addEventListener(event, fn, { ...options, signal: listeners.signal });
  let level = 1, total = 0, pointsInLevel = 0, world = generatePlatformWorld(1), player = createRunner(selectedProfile), companion = createCompanion(world, player);
  let width = 640, height = 430, viewWidth = 640, viewHeight = 430, scale = 1, camera = { x: 0, y: 0 };
  let paused = true, started = false, destroyed = false, muted = false, raf = 0, lastTime = 0, time = 0, lastPublish = 0, lastLabelUpdate = 0;
  let queuedJump = false, queuedPower = false, swapVisual = null, swapCooldown = 0, transition = 0, portalNotified = false, particles = [], floaters = [], rings = [], shake = 0;
  const getState = () => ({ mode: 'platform', profile: selectedProfile, startingProfile, companionProfile: companion.profile, canSwap: started && !destroyed && transition <= 0 && (paused || swapCooldown <= 0), started, paused, level, pointsInLevel, target: getLevelConfig(level).target, total, ammo: null, mapSize: getLevelConfig(level).mapSize, jumpsAvailable: player.grounded ? (selectedProfile === 'ella' ? 1 : 2) : Math.max(0, (selectedProfile === 'ella' ? 1 : 2) - player.jumps), powerReady: selectedProfile === 'ella' ? player.cooldown <= 0 : !player.grounded && player.jumps < 2, portalReady: pointsInLevel >= getLevelConfig(level).target });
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
    goalLabel.textContent = state.portalReady ? 'Portal abierto →' : `♡ ${Math.max(0, state.target - pointsInLevel)} puntos para abrir el portal`;
    const gate = world.gates.find(g => !g.broken && g.x > player.x - 45 && g.x < player.x + 240);
    const box = world.crates.find(c => c.x > player.x - 55 && c.x < player.x + 100 && Math.abs(c.y + c.h - player.y) < 80);
    helper.textContent = gate ? (selectedProfile === 'ella' ? 'Acercate al muro y usá Fuerza (X) para romperlo.' : 'Ese muro es alto: saltá y volvé a saltar en el aire.')
      : box ? (selectedProfile === 'ella' ? 'Usá Fuerza para lanzar la caja; caminando también la empujás.' : 'La caja es pesada. Saltá por arriba.')
      : state.portalReady ? 'Llegá al portal luminoso a la derecha para pasar de nivel.'
      : player.x < 220 ? 'Van juntos. E cambia quién va adelante; X usa su poder.'
      : 'Las banderas guardan tu lugar. Si caés, conservás los puntos.';
    root.dataset.profile = selectedProfile; root.dataset.companion = companion.profile; root.dataset.jumps = String(jumps); root.dataset.powerReady = String(state.powerReady); root.dataset.level = String(level); root.dataset.portalReady = String(state.portalReady);
  }
  function centerCamera(instant = false) {
    const desiredX = clamp(player.x - viewWidth * .37, 0, Math.max(0, world.width - viewWidth));
    const desiredY = viewHeight >= 570 ? PHYSICS.floor - viewHeight + 95 : clamp(player.y - viewHeight * .72, 120, Math.max(120, world.height - viewHeight));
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
  function tree(x, y, color = '#b9cba3') {
    ctx.fillStyle = '#bc9a98'; ctx.fillRect(x - 5, y - 66, 10, 66); ctx.fillStyle = color; ctx.fillRect(x - 35, y - 100, 70, 43); ctx.fillRect(x - 26, y - 123, 52, 70); ctx.fillStyle = '#d2dbba'; ctx.fillRect(x - 21, y - 115, 28, 12); ctx.fillStyle = '#ddb0c1'; ctx.fillRect(x + 13, y - 86, 6, 6); ctx.fillRect(x - 17, y - 67, 5, 5);
  }
  function background() {
    ctx.fillStyle = ['#f0e5e9', '#e7e6f3', '#f1e6dd'][Math.floor((level - 1) / 2) % 3]; ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.fillStyle = '#fff2d0'; ctx.fillRect(viewWidth - 110, 50, 44, 44); ctx.fillRect(viewWidth - 118, 58, 60, 28);
    for (let i = -1; i < 9; i++) { const x = i * 160 - (camera.x * .13 % 160), y = 70 + (i % 3) * 27 - camera.y * .05; ctx.fillStyle = '#fff9f1bd'; ctx.fillRect(x, y, 65, 15); ctx.fillRect(x + 14, y - 10, 37, 12); }
    const base = PHYSICS.floor - camera.y + 6;
    for (let i = -1; i < Math.ceil(viewWidth / 104) + 2; i++) { const x = i * 104 - (camera.x * .35 % 104), h = 95 + ((i + 500 + world.seed) % 4) * 22; ctx.fillStyle = ['#ded1de', '#d9cedd', '#e3d4df'][Math.abs(i) % 3]; ctx.fillRect(x, base - h, 91, h); ctx.fillStyle = '#cfbfd4'; ctx.fillRect(x - 4, base - h, 99, 7); ctx.fillStyle = '#f1e6e7'; for (let yy = base - h + 20; yy < base - 10; yy += 30) { ctx.fillRect(x + 14, yy, 18, 16); ctx.fillRect(x + 55, yy, 18, 16); } }
    for (const decoration of world.decorations) { const x = decoration.x - camera.x, y = PHYSICS.floor - camera.y; if (x < -100 || x > viewWidth + 100) continue; if (decoration.type !== 1) tree(x, y, decoration.type === 2 ? '#c9b8d4' : '#b9cba3'); else { ctx.fillStyle = '#b99496'; ctx.fillRect(x - 29, y - 26, 63, 8); ctx.fillRect(x - 29, y - 44, 63, 13); ctx.fillRect(x - 24, y - 18, 6, 18); ctx.fillRect(x + 23, y - 18, 6, 18); } }
  }
  function drawPlatforms() {
    for (const platform of world.platforms) {
      const x = Math.round(platform.x - camera.x), y = Math.round(platform.y - camera.y), w = platform.w; if (x + w < 0 || x > viewWidth || y > viewHeight) continue;
      if (platform.kind === 'ground') {
        ctx.fillStyle = '#dbb7bb'; ctx.fillRect(x, y, w, Math.max(0, viewHeight - y)); ctx.fillStyle = '#b3c197'; ctx.fillRect(x, y, w, 10); ctx.fillStyle = '#cfdbaf'; ctx.fillRect(x, y, w, 4); ctx.fillStyle = '#cba2ac';
        const start = Math.max(0, Math.floor((camera.x - platform.x) / 28)); for (let row = 0; row < 8; row++) for (let col = start; col < Math.min(Math.ceil(w / 28), start + Math.ceil(viewWidth / 28) + 2); col++) ctx.fillRect(x + col * 28 + (row % 2) * 8, y + 22 + row * 22, 2, 12);
      } else {
        ctx.fillStyle = platform.kind === 'roof' ? '#a992bf' : '#bc969d'; ctx.fillRect(x, y, w, platform.h); ctx.fillStyle = platform.kind === 'roof' ? '#d0b9df' : '#cdd9ae'; ctx.fillRect(x - 3, y, w + 6, 5); ctx.fillStyle = '#f2d0da'; if (platform.kind === 'flower') for (let n = 12; n < w; n += 27) { ctx.fillRect(x + n, y - 5, 5, 5); ctx.fillRect(x + n + 1, y - 7, 3, 3); }
      }
    }
    for (const gate of world.gates) {
      if (gate.broken) continue; const x = Math.round(gate.x - camera.x), y = Math.round(gate.y - camera.y); if (x + gate.w < 0 || x > viewWidth) continue;
      ctx.fillStyle = '#b58eaa'; ctx.fillRect(x, y, gate.w, gate.h); ctx.fillStyle = '#dfb2c4'; ctx.fillRect(x + 3, y + 3, gate.w - 6, gate.h - 6); ctx.fillStyle = '#b58eaa';
      for (let yy = 20; yy < gate.h; yy += 20) { ctx.fillRect(x, y + yy, gate.w, 2); ctx.fillRect(x + (yy % 40 ? 14 : 27), y + yy - 17, 2, 17); }
      ctx.fillStyle = '#fff2e4'; ctx.fillRect(x + gate.w / 2 - 7, y + 47, 14, 16); ctx.fillStyle = '#ad749b'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText(selectedProfile === 'ella' ? '✦' : '↑↑', x + gate.w / 2, y + 60);
    }
    for (const crate of world.crates) {
      const x = Math.round(crate.x - camera.x), y = Math.round(crate.y - camera.y); if (x + crate.w < 0 || x > viewWidth || y > viewHeight) continue;
      ctx.fillStyle = '#a585a3'; ctx.fillRect(x, y, crate.w, crate.h); ctx.fillStyle = '#cfb1bd'; ctx.fillRect(x + 3, y + 3, crate.w - 6, crate.h - 6); ctx.strokeStyle = '#aa899f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 5, y + 5); ctx.lineTo(x + crate.w - 5, y + crate.h - 5); ctx.moveTo(x + crate.w - 5, y + 5); ctx.lineTo(x + 5, y + crate.h - 5); ctx.stroke(); ctx.fillStyle = '#f9e6e7'; ctx.fillRect(x + 13, y + 14, 16, 13); heart(x + 21, y + 21, 1, '#a479a1');
    }
  }
  function drawObjects() {
    for (let i = 0; i < world.checkpoints.length; i++) { const flag = world.checkpoints[i], x = flag.x - camera.x, y = flag.y - camera.y; if (x < -25 || x > viewWidth + 25) continue; ctx.fillStyle = '#a18a9e'; ctx.fillRect(x, y - 57, 3, 57); ctx.fillStyle = i <= player.checkpointIndex ? '#bf93bf' : '#d9cbd8'; ctx.fillRect(x + 3, y - 56, 23, 16); heart(x + 15, y - 48, 1, '#fff2df'); }
    for (const coin of world.coins) { if (coin.collected) continue; const x = coin.x - camera.x, y = coin.y - camera.y + (reducedMotion ? 0 : Math.sin(time * 3 + coin.id) * 3); if (x < -20 || x > viewWidth + 20 || y < -20 || y > viewHeight + 20) continue; heart(x, y, 2, coin.high ? '#aa84bf' : '#ce7a9f'); ctx.fillStyle = '#fff0e4'; ctx.fillRect(x - 4, y - 4, 2, 2); if (coin.value > 1) { ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#87648b'; ctx.fillText(`+${coin.value}`, x, y + 19); } }
    const portal = world.portal, x = portal.x - camera.x, y = portal.y - camera.y, ready = getState().portalReady;
    ctx.fillStyle = ready ? '#e8c8ed' : '#e2d9e1'; ctx.fillRect(x - 5, y + 8, portal.w + 10, portal.h - 8); ctx.fillRect(x + 4, y, portal.w - 8, portal.h); ctx.fillStyle = ready ? '#b69ccf' : '#c6b9cd'; ctx.fillRect(x + 5, y + 12, portal.w - 10, portal.h - 12); ctx.fillStyle = ready ? '#f8e4f4' : '#ddd0df'; ctx.fillRect(x + 12, y + 18, portal.w - 24, portal.h - 18); heart(x + portal.w / 2, y + 40, 3, ready ? '#bc7dab' : '#bea9bc');
    ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#7f618c'; ctx.fillText(ready ? 'SIGUIENTE →' : 'PORTAL', x + portal.w / 2, y - 13);
    if (ready && !reducedMotion) for (let i = 0; i < 5; i++) { ctx.fillStyle = '#f9f0b7'; ctx.fillRect(x + 5 + (i * 13) % 48, y + portal.h - ((time * 32 + i * 17) % portal.h), 3, 3); }
  }
  function drawCharacter(runner, leading) {
    const sprite = sprites[runner.profile];
    let px = runner.x, py = runner.y;
    if (swapVisual && !reducedMotion) {
      const raw = clamp(1 - swapVisual.remaining / swapVisual.duration, 0, 1), t = raw * raw * (3 - 2 * raw);
      const from = leading ? swapVisual.leaderFrom : swapVisual.companionFrom;
      px = from.x + (px - from.x) * t; py = from.y + (py - from.y) * t - Math.sin(raw * Math.PI) * (leading ? 7 : 2);
    }
    const x = Math.round(px - camera.x), y = Math.round(py - camera.y), frame = runner.powerTime > 0 ? sprite.power : !runner.grounded ? sprite.air : Math.abs(runner.vx) > 15 ? sprite.move : sprite.idle;
    const h = runner.profile === 'ella' ? 61 : 65, w = h * frame.w / frame.h, bob = runner.grounded && Math.abs(runner.vx) > 15 && !reducedMotion ? Math.sin(time * 19 + (leading ? 0 : 1.3)) * 1.4 : 0;
    ctx.fillStyle = '#8e739126'; ctx.beginPath(); ctx.ellipse(x, PHYSICS.floor - camera.y - 2, Math.max(7, 17 - (PHYSICS.floor - py) / 18), 4, 0, 0, Math.PI * 2); ctx.fill();
    if (runner.airTrail > 0 && !reducedMotion) { ctx.fillStyle = '#cdb4df66'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 9 + i * 5, y + 5 + i % 2 * 7, 3, 12 * runner.airTrail / .42); }
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(runner.facing, 1); if (runner.respawnTime > 0 && Math.floor(time * 12) % 2) ctx.globalAlpha = .6;
    ctx.drawImage(frame.image, -w * frame.pivot.x, -h * frame.pivot.y, w, h); ctx.restore();
    if (leading) { ctx.fillStyle = '#9a759f'; ctx.fillRect(x - 4, y - h - 9, 8, 3); ctx.fillRect(x - 2, y - h - 6, 4, 2); }
  }
  function draw() {
    if (destroyed) return; ctx.clearRect(0, 0, viewWidth, viewHeight); ctx.save(); if (shake > 0 && !reducedMotion) ctx.translate(Math.sin(time * 100) * 2, Math.cos(time * 90));
    background(); drawPlatforms(); drawObjects(); drawCharacter(companion, false); drawCharacter(player, true);
    for (const ring of rings) { const ratio = 1 - ring.life / ring.max, x = ring.x - camera.x, y = ring.y - camera.y; ctx.strokeStyle = ring.kind === 'force' ? `rgba(190,119,170,${1 - ratio})` : `rgba(166,139,208,${1 - ratio})`; ctx.lineWidth = ring.kind === 'force' ? 5 : 3; ctx.beginPath(); if (ring.kind === 'force') ctx.arc(x, y, 10 + ratio * 39, ring.direction > 0 ? -1.1 : 2.04, ring.direction > 0 ? 1.1 : 4.24); else ctx.ellipse(x, y, 12 + ratio * 22, 5 + ratio * 7, 0, 0, Math.PI * 2); ctx.stroke(); }
    for (const p of particles) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x - camera.x), Math.round(p.y - camera.y), p.size, p.size); } ctx.globalAlpha = 1;
    ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; for (const floater of floaters) { ctx.globalAlpha = Math.min(1, floater.life * 2); ctx.fillStyle = '#8c6096'; ctx.fillText(floater.text, floater.x - camera.x, floater.y - camera.y); } ctx.globalAlpha = 1; ctx.restore();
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
    queuedPower = false;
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
