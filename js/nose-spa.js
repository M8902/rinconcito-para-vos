import { loadPlayerHands } from './player-hands.js?v=20261218-c';
import { createSpaAudio } from './spa-audio.js?v=20261219-a';
import { loadWorldProps, drawWorldProp } from './world-props.js?v=20261219-e';
import { SPA_STAGES, clamp, createSpaSession, spaTargets, selectSpaTarget, paintMask, skipDrying, peelMask, nextSpaRoutine, stepSpa, spaProgress, maskCoverage } from './nose-spa-model.js?v=20261219-a';

const PORTRAIT_URL = new URL('../assets/dante-spa-8bit.png', import.meta.url).href;
// Portrait-relative overlay geometry, aligned to the custom sprite.
const NOSE = { x: .414, y: .555, w: .176, h: .093 };
const MASK_DOTS = [[.18,.38],[.29,.67],[.38,.25],[.48,.52],[.59,.34],[.66,.71],[.75,.48],[.84,.3]].map(([x,y]) => ({x,y,done:false,progress:0}));
const COPY = Object.freeze({
  face: { name: 'Dos granitos', short: 'Granitos', hint: 'Mantené sobre cada granito para sacarlo.', action: 'Presionar', tool: 'Tus dedos', icon: 'fingers' },
  apply: { name: 'Aplicá la mascarilla', short: 'Aplicar', hint: 'Pintá la nariz con el pincel hasta cubrirla.', action: 'Aplicar', tool: 'Mascarilla', icon: 'brush' },
  fan: { name: 'Un poquito de aire', short: 'Ventilar', hint: 'Mové el abanico o mantené para ventilar.', action: 'Ventilar', tool: 'Abanico', icon: 'fan' },
  wait: { name: 'A esperar que se seque', short: 'Esperar', hint: 'Podés adelantar los 10 minutos con el botón.', action: 'Saltar 10 minutos', tool: 'Reloj', icon: 'clock' },
  peel: { name: 'Despegá la mascarilla', short: 'Despegar', hint: 'Agarrá un borde y arrastrá hacia afuera.', action: 'Despegar', tool: 'Mascarilla seca', icon: 'mask' },
  tool: { name: 'Ahora, la herramienta', short: 'Herramienta', hint: 'Centrala sobre un punto y mantené.', action: 'Extraer', tool: 'Herramienta', icon: 'loop' },
  fingers: { name: 'Los últimos, con los dedos', short: 'Dedos', hint: 'Mantené sobre un punto para juntar los dedos.', action: 'Apretar', tool: 'Tus dedos', icon: 'fingers' },
  done: { name: 'Rutina completa', short: 'Listo', hint: 'Diez puntos más. Ya preparamos otra ronda.', action: 'Otra ronda', tool: '¡Listo!', icon: 'spark' }
});

const ICONS = {
  brush: '<path d="m11 17 12-13 5 5-13 12Z" fill="#b9c9b6"/><path d="M7 16 16 24l-6 6-8-2 1-8Z" fill="#66566f"/><path d="m9 18 5 5" stroke="#c7b8d2" stroke-width="2"/>',
  fan: '<path d="m16 27-14-14C3 0 29 0 30 13Z" fill="#e6a6bb"/><path d="m16 27-7-19m7 19V5m0 22 7-19" stroke="#fff0e7" stroke-width="2"/><path d="m16 26-1 6" stroke="#aa7692" stroke-width="4"/>',
  clock: '<circle cx="16" cy="17" r="12" fill="#f1d9b0"/><circle cx="16" cy="17" r="9" fill="#fff9ef"/><path d="M16 10v8l5 3M12 2h8" fill="none" stroke="#9c718c" stroke-width="2.5"/>',
  mask: '<path d="m2 12 8-4 6 3 6-3 8 4-3 12-11 4-11-4Z" fill="#544a60"/><path d="m8 14 5 2m6 2 5-2M12 23h8" stroke="#d8c9ba" stroke-width="2"/>',
  loop: '<path d="m17 18 10 12" stroke="#a0a6b7" stroke-width="5"/><ellipse cx="12" cy="11" rx="6" ry="8" transform="rotate(-40 12 11)" fill="none" stroke="#a0a6b7" stroke-width="3"/><path d="m19 22 5 6" stroke="#e1e9ec" stroke-width="2"/>',
  fingers: '<path d="m1 21 8-7 6 2-1 5-8 8-5-3Zm30 0-8-7-6 2 1 5 8 8 5-3Z" fill="#efbfa4"/><path d="m7 16 4-3 4 3-4 3Zm18 0-4-3-4 3 4 3Z" fill="#b96388"/>',
  spark: '<path d="m16 1 4 11 11 4-11 4-4 11-4-11-11-4 11-4Z" fill="#e5b872"/><path d="m27 1 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#eaa8bc"/>'
};
const icon = name => `<svg viewBox="0 0 32 34" aria-hidden="true">${ICONS[name]}</svg>`;

const CSS = `
.spa-game{display:grid;grid-template-rows:auto minmax(0,1fr);width:100%;height:100%;min-height:0;overflow:hidden;background:#1b2733;color:#eadcd1;font:inherit;isolation:isolate;touch-action:none}
.spa-game *{box-sizing:border-box}.spa-game [hidden]{display:none!important}
.spa-game .spa-heading{padding:12px 15px 10px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px 12px;background:#1b2233;border-bottom:1px solid #46505c}
.spa-game .spa-heading h2{font:600 19px/1.2 Georgia,serif;letter-spacing:-.25px;margin:0;color:#f1dfcc}.spa-game .spa-hint{font-size:10px;line-height:1.45;margin:0;grid-column:1/-1;color:#c5b7be;min-height:15px}
.spa-game .spa-round{align-self:center;padding:5px 8px;border-radius:20px;background:#35413e;font-size:9px;white-space:nowrap}
.spa-game .spa-steps{display:flex;gap:4px;grid-column:1/-1;align-items:center}.spa-game .spa-step{height:5px;flex:1;border-radius:4px;background:#3c414f;transition:background .2s}.spa-game .spa-step.is-done{background:#87a28b}.spa-game .spa-step.is-current{background:#cd8b9e}
.spa-game .spa-body{display:grid;grid-template-columns:minmax(0,1fr) 136px;min-height:0;gap:0;overflow:hidden}
.spa-game .spa-scene{position:relative;min-width:0;min-height:0;overflow:hidden;background:#1e3037}
.spa-game canvas{width:100%;height:100%;display:block;image-rendering:pixelated;touch-action:none;cursor:none;outline:none}
.spa-game canvas:focus-visible{outline:3px solid #b686ab;outline-offset:-4px}
.spa-game .spa-tray{display:flex;flex-direction:column;align-items:stretch;gap:9px;min-width:0;min-height:0;padding:13px 12px 12px;background:#222d39;border-left:1px solid #42525b;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.spa-game .spa-tool{display:grid;place-items:center;border-radius:17px;background:#2a3541;border:1px solid #4b5260;padding:11px 4px 9px;gap:7px;box-shadow:0 3px 0 #111b29}
.spa-game .spa-tool svg{width:39px;height:41px}.spa-game .spa-tool strong{font-size:10px;text-align:center;line-height:1.3}
.spa-game .spa-progress-label{font-size:9px;font-weight:700;line-height:1.4;text-align:center;min-height:13px}
.spa-game .spa-progress{height:6px;border-radius:7px;background:#3c414f;overflow:hidden;flex:none}.spa-game .spa-progress>span{display:block;height:100%;background:#c7869a;border-radius:inherit;width:0}
.spa-game .spa-targets{position:absolute;top:10px;left:10px;display:flex;gap:6px;justify-content:flex-start;flex-wrap:wrap}.spa-game .spa-target{width:44px;min-height:44px;display:grid;place-items:center;border:1px solid #626276;border-radius:9px;color:#dec7d2;background:#293143;font-family:inherit;font-size:11px;font-weight:600;line-height:1;cursor:pointer}.spa-game .spa-target[aria-pressed=true]{border-color:#d69bab;background:#674050;color:#fff0da}.spa-game .spa-target:disabled{border-color:#677e70;background:#344d40;color:#c5dcc1;opacity:1}
.spa-game .spa-action{margin-top:auto;min-height:46px;flex:none;padding:9px 7px;border:1px solid #c2879b;border-radius:12px;background:#92506c;color:#fffaf4;font-family:inherit;font-size:11px;font-weight:650;line-height:1.35;box-shadow:0 3px 0 #4a2e46;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
.spa-game .spa-action.is-working{background:#a45a76;box-shadow:0 1px 0 #42283b;transform:translateY(2px)}.spa-game .spa-action:disabled{opacity:.5;cursor:default}.spa-game button:focus-visible{outline:3px solid #a278b3;outline-offset:2px}
.spa-game .spa-access-hint{font-size:8px;line-height:1.4;color:#bda9b9;text-align:center;margin:2px 0 0}
.spa-game .spa-dialog{position:absolute;inset:0;z-index:4;display:grid;place-items:center;padding:14px;background:#0f172bd1;backdrop-filter:blur(2px)}
.spa-game .spa-dialog-card{max-width:280px;padding:23px 19px;text-align:center;border:1px solid #655265;border-radius:23px;background:#252a3bf5;box-shadow:0 8px 0 #070b1626}.spa-game .spa-dialog-card svg{width:42px;height:44px}.spa-game .spa-dialog-card h3{font:600 23px/1.1 Georgia,serif;margin:10px 0;color:#f1d9c1}.spa-game .spa-dialog-card p{font-size:11px;line-height:1.6;color:#cab8c5;margin:8px 0 15px}.spa-game .spa-dialog-card .spa-skip{border:1px solid #bd829a;border-radius:12px;min-height:46px;background:#9c536f;color:#fffaf4;padding:11px 16px;font-family:inherit;font-size:11px;font-weight:600;line-height:1.3;cursor:pointer}.spa-game .spa-clock{font:600 30px/1 Georgia,serif;letter-spacing:2px;color:#e8c8a1}
.spa-game .spa-caption{position:absolute;left:10px;bottom:10px;max-width:calc(100% - 20px);padding:5px 9px;border-radius:14px;background:#21293ce8;font-size:9px;color:#d3b1c3;pointer-events:none;line-height:1.3}
.spa-game .spa-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.spa-game.is-compact .spa-heading{padding:9px 9px 8px;gap:6px}.spa-game.is-compact .spa-heading h2{font-size:16px}.spa-game.is-compact .spa-round{font-size:8px;padding:4px 6px}.spa-game.is-compact .spa-hint{font-size:9px;line-height:1.45;min-height:26px}.spa-game.is-compact .spa-body{grid-template-columns:minmax(0,1fr) 71px}.spa-game.is-compact .spa-tray{padding:9px 5px;gap:8px}.spa-game.is-compact .spa-tool{border-radius:12px;padding:9px 3px;gap:5px}.spa-game.is-compact .spa-tool svg{width:29px;height:31px}.spa-game.is-compact .spa-tool strong{font-size:8px;line-height:1.35;overflow-wrap:anywhere}.spa-game.is-compact .spa-progress-label{font-size:8px}.spa-game.is-compact .spa-action{font-size:9px;padding:8px 3px;border-radius:10px;min-height:48px}.spa-game.is-compact .spa-targets{gap:4px;top:8px;left:8px}.spa-game.is-compact .spa-target{width:44px;min-height:44px;font-size:10px}.spa-game.is-compact .spa-access-hint{font-size:7px}.spa-game.is-compact .spa-caption{font-size:8px;left:7px;bottom:8px;max-width:calc(100% - 14px);padding:5px 7px}.spa-game.is-compact .spa-dialog{padding:8px}.spa-game.is-compact .spa-dialog-card{padding:16px 11px;border-radius:18px}.spa-game.is-compact .spa-dialog-card h3{font-size:20px}.spa-game.is-compact .spa-dialog-card p{font-size:10px}.spa-game.is-compact .spa-dialog-card .spa-skip{padding:10px 11px;font-size:10px}.spa-game.is-compact .spa-clock{font-size:27px}
.spa-game.is-short .spa-heading{padding-top:7px;padding-bottom:6px}.spa-game.is-short .spa-hint{min-height:0}.spa-game.is-short .spa-tool{padding:5px 3px;gap:3px}.spa-game.is-short .spa-tool svg{width:24px;height:26px}.spa-game.is-short .spa-tray{gap:6px;padding-top:7px}.spa-game.is-short .spa-access-hint{display:none}.spa-game.is-short .spa-dialog-card{padding:12px 15px}.spa-game.is-short .spa-dialog-card svg{display:none}.spa-game.is-short .spa-dialog-card h3{margin:4px 0;font-size:20px}.spa-game.is-short .spa-dialog-card p{margin:6px 0 9px}
.spa-game[data-paused=true] canvas{cursor:default}
@media(prefers-reduced-motion:reduce){.spa-game .spa-step{transition:none}}
`;

const loadImage = src => new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error('No se pudo cargar la cara de Dante para este juego.')); image.src = src; });

/** Pixel spa: one pausable clock, direct gestures and equivalent accessible actions. */
export async function createNoseSpaGame(container, { onUpdate = () => {}, onToast = () => {} } = {}) {
  const [portrait, hands, worldProps] = await Promise.all([loadImage(PORTRAIT_URL), loadPlayerHands('ella'), loadWorldProps()]);
  const root = document.createElement('section'); root.className = 'spa-game'; root.dataset.paused = 'true'; root.dataset.profile = 'ella'; root.dataset.handSource = hands.source;
  root.setAttribute('aria-label', 'Sacale los puntos negros a Dante');
  root.innerHTML = `<style>${CSS}</style><header class="spa-heading"><h2></h2><span class="spa-round"></span><div class="spa-steps" aria-label="Etapas de la rutina">${SPA_STAGES.slice(0, 7).map((stage, i) => `<span class="spa-step" data-step="${stage}" title="${i + 1}. ${COPY[stage].short}"></span>`).join('')}</div><p class="spa-hint"></p></header><div class="spa-body"><div class="spa-scene"><canvas tabindex="0" role="application" aria-label="Cara de Dante. Mantené o arrastrá sobre los puntos marcados. Con teclado: flechas para elegir un punto y mantener Espacio o Enter para actuar. También podés usar los botones laterales."></canvas><div class="spa-targets" role="group" aria-label="Elegir un punto"></div><span class="spa-caption"></span><div class="spa-dialog" hidden><div class="spa-dialog-card"><div class="spa-dialog-icon"></div><h3></h3><div class="spa-clock">10:00</div><p></p><button class="spa-skip" type="button">Saltar 10 minutos</button></div></div></div><aside class="spa-tray" aria-label="Herramienta de esta etapa"><div class="spa-tool"><span></span><strong></strong></div><div class="spa-progress-label"></div><div class="spa-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Progreso de la etapa"><span></span></div><button type="button" class="spa-action"></button><p class="spa-access-hint">Tocá el botón o usá la cara.</p></aside><span class="spa-live" role="status" aria-live="polite"></span>`;
  container.append(root);
  const $ = selector => root.querySelector(selector), canvas = $('canvas'), scene = $('.spa-scene'), ctx = canvas.getContext('2d');
  const title = $('.spa-heading h2'), hint = $('.spa-hint'), roundLabel = $('.spa-round'), toolArt = $('.spa-tool span'), toolName = $('.spa-tool strong'), progressLabel = $('.spa-progress-label'), progressBar = $('.spa-progress'), progressFill = $('.spa-progress>span'), targetList = $('.spa-targets'), action = $('.spa-action'), dialog = $('.spa-dialog'), dialogTitle = $('.spa-dialog h3'), dialogText = $('.spa-dialog p'), dialogIcon = $('.spa-dialog-icon'), clock = $('.spa-clock'), skipButton = $('.spa-skip'), live = $('.spa-live'), caption = $('.spa-caption');
  const listeners = new AbortController(), audio = createSpaAudio({ muted: true });
  const on = (element, event, handler, options = {}) => element.addEventListener(event, handler, { ...options, signal: listeners.signal });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state = createSpaSession(), paused = true, started = false, destroyed = false, muted = false;
  let width = 500, height = 370, screenScale = 1, portraitRect = { x: 0, y: 0, size: 300 }, noseRect = { x: 0, y: 0, w: 100, h: 70 };
  let raf = 0, lastTime = 0, clockTime = 0, renderStage = '', renderRound = 0, lastPercent = -1, pointer = null, hold = null, keyboardHeld = false, targetButtons = [], particles = [], pointerVisibleUntil = 0, maskReceipt = 0;
  const getState = () => ({ mode: 'spa', profile: 'ella', started, paused, level: state.level, total: state.total, pointsInLevel: state.pointsInLevel, target: state.target, ammo: null, mapSize: 1, round: state.round, stage: state.stage, stageName: COPY[state.stage].name, stageProgress: spaProgress(state), maskCoverage: maskCoverage(state), routinePoints: state.routinePoints, selectedTarget: state.selected, remainingTargets: spaTargets(state).filter(point => !point.done).length });
  const publish = () => { if (!destroyed) onUpdate(getState()); };
  const unlock = () => { if (!muted && !paused && !destroyed) Promise.resolve(audio.unlock()).catch(() => {}); };
  const say = message => { live.textContent = message; };

  function releaseHold() {
    const previous = hold; hold = null; keyboardHeld = false;
    if (previous?.pointerId != null && canvas.hasPointerCapture?.(previous.pointerId)) canvas.releasePointerCapture(previous.pointerId);
    action.classList.remove('is-working');
  }
  function targetPosition(point, stage = state.stage) {
    return stage === 'face' ? { x: portraitRect.x + point.x * portraitRect.size, y: portraitRect.y + point.y * portraitRect.size }
      : { x: noseRect.x + point.x * noseRect.w, y: noseRect.y + point.y * noseRect.h };
  }
  function updateGeometry() {
    const noseStage = !['face', 'done'].includes(state.stage), size = noseStage ? Math.min(width * 4.15, height * 5.8) : Math.min(width * 1.27, height * 1.15);
    portraitRect = noseStage ? { x: width * .5 - size * (NOSE.x + NOSE.w * .5), y: height * .50 - size * (NOSE.y + NOSE.h * .5), size }
      : { x: (width - size) / 2, y: height * .52 - size * .57, size };
    noseRect = { x: portraitRect.x + NOSE.x * size, y: portraitRect.y + NOSE.y * size, w: NOSE.w * size, h: NOSE.h * size };
  }
  function resize() {
    if (destroyed) return;
    const outer = root.getBoundingClientRect();
    root.classList.toggle('is-compact', outer.width < 530); root.classList.toggle('is-short', outer.height < 330);
    const bounds = scene.getBoundingClientRect(); width = Math.max(100, bounds.width || 500); height = Math.max(120, bounds.height || 370);
    // A bounded backing canvas keeps the pixel art crisp on mobile and large displays.
    screenScale = Math.min(1, 740 / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * screenScale)); canvas.height = Math.max(1, Math.round(height * screenScale));
    ctx.setTransform(screenScale, 0, 0, screenScale, 0, 0); ctx.imageSmoothingEnabled = false;
    updateGeometry(); draw();
  }
  function updateLabels(force = false) {
    const changed = renderStage !== state.stage || renderRound !== state.round;
    if (changed) {
      renderStage = state.stage; renderRound = state.round; root.dataset.stage = state.stage;
      const copy = COPY[state.stage]; title.textContent = copy.name; hint.textContent = copy.hint; roundLabel.textContent = `Ronda ${state.round}`;
      toolArt.innerHTML = icon(copy.icon); toolName.textContent = copy.tool; action.textContent = copy.action; action.setAttribute('aria-label', `${copy.action}: ${copy.hint}`);
      root.querySelectorAll('.spa-step').forEach((element, index) => { const at = SPA_STAGES.indexOf(state.stage); element.classList.toggle('is-done', index < at); element.classList.toggle('is-current', index === at); if (index === at) element.setAttribute('aria-current', 'step'); else element.removeAttribute('aria-current'); });
      targetList.replaceChildren();
      targetButtons = spaTargets(state).map((point, i) => { const button = document.createElement('button'); button.type = 'button'; button.className = 'spa-target'; button.dataset.target = String(i); button.textContent = String(i + 1); button.setAttribute('aria-label', `Elegir ${point.name.toLowerCase()}`); targetList.append(button); return button; });
      targetList.hidden = targetButtons.length === 0;
      dialog.hidden = !['wait', 'done'].includes(state.stage);
      dialogTitle.textContent = state.stage === 'done' ? 'Rutina completa' : 'Que se seque…';
      dialogIcon.innerHTML = icon(state.stage === 'done' ? 'spark' : 'clock');
      dialogText.textContent = state.stage === 'done' ? '+10 puntos. En un ratito empezamos otra.' : 'Adelantá el reloj y la mascarilla va a quedar seca.';
      clock.hidden = state.stage !== 'wait'; skipButton.textContent = state.stage === 'done' ? 'Otra ronda' : 'Saltar 10 minutos';
      caption.textContent = state.stage === 'face' ? 'Ella cuida a Dante ♡' : state.stage === 'apply' ? 'Cubriendo la nariz…' : state.stage === 'fan' ? 'Airecito para la mascarilla' : state.stage === 'peel' ? 'Arrastrá hacia afuera ↗' : state.stage === 'tool' ? 'Herramienta sobre el puntito' : state.stage === 'fingers' ? 'Un punto a la vez' : '';
      updateGeometry();
    }
    const targets = spaTargets(state), percent = Math.round(spaProgress(state) * 100);
    if (lastPercent !== percent || changed || force) { progressFill.style.width = `${percent}%`; progressBar.setAttribute('aria-valuenow', String(percent)); progressBar.setAttribute('aria-valuetext', `${COPY[state.stage].short}: ${percent} %`); lastPercent = percent; }
    progressLabel.textContent = targets.length ? `${targets.filter(point => point.done).length} de ${targets.length}` : state.stage === 'wait' ? '10 minutos' : state.stage === 'done' ? '+10 puntos' : `${percent} %`;
    for (let i = 0; i < targetButtons.length; i++) { targetButtons[i].disabled = paused || targets[i].done; targetButtons[i].textContent = targets[i].done ? '✓' : String(i + 1); targetButtons[i].setAttribute('aria-pressed', String(i === state.selected && !targets[i].done)); }
    action.disabled = paused || state.stage === 'wait'; skipButton.disabled = paused;
    action.classList.toggle('is-working', Boolean(hold));
  }
  function spray(x, y, type = 'point') {
    const count = reducedMotion ? 3 : type === 'complete' ? 20 : 9;
    for (let i = 0; i < count; i++) particles.push({ x, y, vx: (Math.random() - .5) * 75, vy: -25 - Math.random() * 70, life: 600 + Math.random() * 400, age: 0, bornAt: state.elapsed, kind: i % 3 === 0 ? 'heart' : 'spark', color: ['#d18ba8', '#ead19c', '#bdc9a9'][i % 3] });
    if (particles.length > 60) particles.splice(0, particles.length - 60);
  }
  function consumeEvents() {
    const events = state.events.splice(0);
    for (const event of events) {
      if (event.type === 'points') {
        audio.play(event.part === 'mask' ? 'peel' : 'pop');
        if (event.part === 'mask') { maskReceipt = state.elapsed + 2200; spray(width * .65, height * .58); }
        else { const position = targetPosition(event.target, event.part); spray(position.x, position.y); }
        releaseHold(); say(`+${event.points} ${event.points === 1 ? 'punto' : 'puntos'}. ${state.routinePoints} de 10 en esta rutina.`);
      } else if (event.type === 'stage') {
        releaseHold(); audio.play('stage'); say(`${COPY[event.stage].name}. ${COPY[event.stage].hint}`);
      } else if (event.type === 'skip') { audio.play('skip'); say('Pasaron los 10 minutos. La mascarilla ya está seca.'); }
      else if (event.type === 'complete') { audio.play('complete'); spray(width * .5, height * .35, 'complete'); }
      else if (event.type === 'routine') { maskReceipt = 0; particles = []; onToast(`Ronda ${state.round} · Nivel ${state.level}`); }
    }
    if (events.length) { updateLabels(true); publish(); }
  }
  function pointAt(event) {
    const bounds = canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * width / Math.max(1, bounds.width), y: (event.clientY - bounds.top) * height / Math.max(1, bounds.height) };
  }
  function targetAt(position) {
    const targets = spaTargets(state), radius = Math.max(22, Math.min(28, noseRect.w * .115));
    let selected = -1, closest = Infinity;
    targets.forEach((target, i) => { if (target.done) return; const at = targetPosition(target), distance = Math.hypot(at.x - position.x, at.y - position.y); if (distance < radius && distance < closest) { selected = i; closest = distance; } });
    return selected;
  }
  const inNose = position => position.x >= noseRect.x - 16 && position.x <= noseRect.x + noseRect.w + 16 && position.y >= noseRect.y - 18 && position.y <= noseRect.y + noseRect.h + 18;
  function paintStroke(from, to) {
    const distance = Math.hypot(to.x - from.x, to.y - from.y), steps = Math.min(40, Math.max(1, Math.ceil(distance / Math.max(3, noseRect.w * .06))));
    let painted = false;
    for (let step = 0; step <= steps && state.stage === 'apply'; step++) {
      const f = step / steps, x = from.x + (to.x - from.x) * f, y = from.y + (to.y - from.y) * f;
      painted = paintMask(state, (x - noseRect.x) / noseRect.w, (y - noseRect.y) / noseRect.h) || painted;
    }
    if (painted) audio.play('brush'); consumeEvents(); updateLabels();
  }
  function beginPointer(event) {
    if (paused || destroyed || event.button !== 0 || hold || ['wait', 'done'].includes(state.stage)) return;
    event.preventDefault(); unlock(); canvas.focus({ preventScroll: true }); pointer = pointAt(event); pointerVisibleUntil = clockTime + 1800;
    const target = targetAt(pointer);
    if (spaTargets(state).length && target < 0) { say('Mantené sobre uno de los puntitos marcados.'); draw(); return; }
    if (['apply', 'peel'].includes(state.stage) && !inNose(pointer)) { say('La mascarilla va sobre la nariz.'); return; }
    if (target >= 0) selectSpaTarget(state, target);
    hold = { pointerId: event.pointerId, stage: state.stage, target, accessible: false, start: { ...pointer }, last: { ...pointer }, furthest: 0 };
    canvas.setPointerCapture?.(event.pointerId);
    if (state.stage === 'apply') paintStroke(pointer, pointer);
    updateLabels(); draw();
  }
  function movePointer(event) {
    if (paused || destroyed) return;
    const next = pointAt(event), previous = pointer || next; pointer = next; pointerVisibleUntil = clockTime + 1400;
    if (hold?.pointerId !== event.pointerId) { draw(); return; }
    event.preventDefault();
    if (state.stage === 'apply') paintStroke(previous, next);
    else if (state.stage === 'peel') {
      const pull = Math.hypot(next.x - hold.start.x, next.y - hold.start.y) / Math.max(28, Math.min(noseRect.w * .68, height * .32));
      const delta = Math.max(0, pull - hold.furthest); hold.furthest = Math.max(hold.furthest, pull);
      if (delta) { peelMask(state, delta); audio.play('peel'); consumeEvents(); updateLabels(); }
    } else if (spaTargets(state).length) hold.target = targetAt(next);
    if (hold) hold.last = next;
    draw();
  }
  function endPointer(event) { if (hold?.pointerId === event.pointerId) { event.preventDefault(); releaseHold(); updateLabels(); draw(); } }
  on(canvas, 'pointerdown', beginPointer); on(canvas, 'pointermove', movePointer); on(canvas, 'pointerup', endPointer); on(canvas, 'pointercancel', endPointer); on(canvas, 'lostpointercapture', () => { if (hold?.pointerId != null) { hold = null; updateLabels(); } });
  on(canvas, 'contextmenu', event => event.preventDefault());
  on(canvas, 'pointerleave', () => { if (!hold) { pointer = null; draw(); } });
  function accessibleAction() {
    if (paused || destroyed) return;
    unlock();
    if (state.stage === 'wait') { skipDrying(state); consumeEvents(); draw(); return; }
    if (state.stage === 'done') { nextSpaRoutine(state); consumeEvents(); draw(); return; }
    if (hold?.accessible) { releaseHold(); updateLabels(); return; }
    releaseHold(); hold = { accessible: true, stage: state.stage, target: state.selected };
    updateLabels();
  }
  on(action, 'click', accessibleAction);
  on(targetList, 'click', event => { const button = event.target.closest?.('[data-target]'); if (!button || paused || destroyed) return; const index = Number(button.dataset.target); if (selectSpaTarget(state, index)) { releaseHold(); audio.play('tap'); updateLabels(); draw(); canvas.focus({ preventScroll: true }); } });
  on(skipButton, 'click', () => { if (paused || destroyed) return; unlock(); if (state.stage === 'wait') skipDrying(state); else if (state.stage === 'done') nextSpaRoutine(state); consumeEvents(); draw(); canvas.focus({ preventScroll: true }); });
  on(canvas, 'keydown', event => {
    if (paused || destroyed) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault(); if (event.repeat) return; releaseHold();
      const targets = spaTargets(state), direction = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
      for (let offset = 1; offset <= targets.length; offset++) { const next = (state.selected + offset * direction + targets.length * 2) % targets.length; if (selectSpaTarget(state, next)) break; }
      updateLabels(); draw();
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault(); if (event.repeat || keyboardHeld) return;
      if (state.stage === 'wait' || state.stage === 'done') accessibleAction();
      else { releaseHold(); keyboardHeld = true; unlock(); hold = { accessible: true, stage: state.stage, target: state.selected, keyboard: true }; updateLabels(); }
    }
  });
  on(window, 'keyup', event => { if (keyboardHeld && (event.key === ' ' || event.key === 'Enter')) { releaseHold(); updateLabels(); } });
  on(window, 'blur', () => { releaseHold(); pointer = null; draw(); });
  on(canvas, 'blur', () => { if (keyboardHeld) { releaseHold(); draw(); } });

  function roundedRect(x, y, w, h, radius, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, Math.max(1, w), Math.max(1, h), radius); ctx.fill(); }
  function heart(x, y, size, color) { ctx.fillStyle = color; const unit = size / 7; for (const [row, cells] of ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].entries()) for (let col = 0; col < cells.length; col++) if (cells[col] === '1') ctx.fillRect(Math.round(x + col * unit - size / 2), Math.round(y + row * unit - size / 2), Math.ceil(unit), Math.ceil(unit)); }
  function drawRoom() {
    const pixel=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
    pixel(0,0,width,height,'#1c3037');
    const tile=Math.max(29,Math.min(48,width/8));
    for(let row=0;row<height/tile;row++)for(let col=-1;col<width/tile+1;col++){
      const x=col*tile+(row%2)*tile/2,y=row*tile;
      pixel(x+1,y+1,tile-2,tile-2,(row+col)%4===0?'#2a4145':'#22393d');pixel(x+3,y+3,tile-7,1,'#355050');
    }
    pixel(0,height*.84,width,height*.16,'#3d3033');pixel(0,height*.84,width,5,'#8d6a52');
    for(let x=0;x<width;x+=53)pixel(x,height*.87,1,height*.13,'#594039');
    ctx.save();ctx.translate(width/2,height*.51);ctx.scale(1,1.1);
    ctx.fillStyle='#29313c';ctx.beginPath();ctx.ellipse(0,0,width*.43,Math.max(height*.42,width*.45),0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#9c7a5a';ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle='#d0aa73';ctx.lineWidth=2;ctx.stroke();ctx.restore();
    for(const side of [.06,.94]){
      const x=width*side,y=height*.23;
      ctx.save();ctx.globalAlpha=.07;for(let i=3;i>0;i--)pixel(x-18*i,y-25*i,36*i,50*i,'#f0bd75');ctx.restore();
      pixel(x-3,y-2,6,40,'#9c7754');pixel(x-9,y-16,18,25,'#c18e58');pixel(x-6,y-13,12,18,'#f0c88a');pixel(x-3,y-11,5,14,'#ffe7b3');
    }
    drawWorldProp(ctx,worldProps,'flowers',width*.08,height*.91,Math.min(85,width*.25));
    const shelfY=height*.78,shelfX=width*.81,shelfW=width*.16;
    pixel(shelfX,shelfY,shelfW,5,'#9b7657');
    for(let i=0;i<3;i++){const bx=shelfX+3+i*shelfW/3;pixel(bx,shelfY-21-i%2*6,Math.max(7,shelfW/4),21+i%2*6,['#7d4662','#4f716d','#8b7355'][i]);pixel(bx+2,shelfY-25-i%2*6,Math.max(3,shelfW/4-4),5,'#c8b499');pixel(bx+2,shelfY-12,Math.max(3,shelfW/4-4),5,'#ded0b5');}
    for(const [x,y]of[[.12,.18],[.86,.14],[.89,.81]]){pixel(width*x,height*y,2,9,'#d9b985');pixel(width*x-3,height*y+3,8,2,'#d9b985');}
  }
  function drawPortrait() { ctx.drawImage(portrait, portraitRect.x, portraitRect.y, portraitRect.size, portraitRect.size); }
  function drawPores() {
    let points = spaTargets(state), onFace = state.stage === 'face';
    if (['apply', 'fan', 'wait', 'peel'].includes(state.stage)) points = MASK_DOTS.filter(point => state.stage !== 'peel' || point.x >= state.peel);
    for (let i = 0; i < points.length; i++) {
      const point = points[i], position = targetPosition(point, onFace ? 'face' : 'tool');
      if (point.done) { if (state.stage === 'tool' || state.stage === 'fingers') { ctx.fillStyle = '#eebeb1'; ctx.fillRect(position.x - 3, position.y - 2, 6, 3); } continue; }
      const size = onFace ? clamp(portraitRect.size * .021, 4, 9) : clamp(noseRect.w * .025, 3, 5);
      ctx.fillStyle = onFace ? '#d58c92' : '#9e776e'; ctx.fillRect(Math.round(position.x - size), Math.round(position.y - size * .7), Math.round(size * 2), Math.round(size * 1.4));
      ctx.fillStyle = onFace ? '#f9e2bf' : '#594955'; ctx.fillRect(Math.round(position.x - size * .4), Math.round(position.y - size * .4), Math.ceil(size * .8), Math.ceil(size * .8));
      if (spaTargets(state).length && i === state.selected) {
        ctx.strokeStyle = '#fff9e8'; ctx.lineWidth = 2; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(position.x, position.y, size + 10, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        if (point.progress) { ctx.strokeStyle = '#bd7f9b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(position.x, position.y, size + 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * point.progress); ctx.stroke(); }
      }
    }
  }
  function drawMask() {
    if (!['apply', 'fan', 'wait', 'peel'].includes(state.stage)) return;
    const { x, y, w, h } = noseRect, peel = state.stage === 'peel' ? state.peel : 0, dry = state.stage === 'peel';
    if (state.stage === 'apply') { ctx.save(); ctx.strokeStyle = '#faf0df'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w * .5, h * .52, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    for (const cell of state.mask) {
      if (!cell.painted || cell.x < peel) continue;
      ctx.fillStyle = dry ? '#53495a' : '#3f3a4c';
      ctx.fillRect(Math.floor(x + (cell.x - .5 / 11) * w), Math.floor(y + (cell.y - .5 / 7) * h), Math.ceil(w / 11 + .3), Math.ceil(h / 7 + .3));
      if (!dry && cell.y < .25 && cell.x > .3 && cell.x < .7) { ctx.fillStyle = '#7c6c87'; ctx.fillRect(x + cell.x * w - 2, y + cell.y * h, w / 20, 3); }
      if (dry && ((Math.round(cell.x * 11) + Math.round(cell.y * 7)) % 4 === 0)) { ctx.fillStyle = '#6d6077'; ctx.fillRect(x + cell.x * w, y + cell.y * h, 2, 2); }
    }
    if (peel > .02) {
      const px = x + w * peel, py = y + h * .8 + peel * 22;
      ctx.save(); ctx.translate(px, py); ctx.rotate(-.18 - peel * .4); roundedRect(-w * peel, -h * .7, Math.max(8, w * peel), h * .78, 5, '#736278');
      ctx.fillStyle = '#efdab9'; for (let i = 0; i < 8; i++) { const pointX = -w * peel + (i + .5) / 8 * w * peel; ctx.fillRect(pointX, -h * (.31 + (i % 3) * .1), 3, 6); } ctx.restore();
    }
    if (dry && !hold && peel < .1) { ctx.fillStyle = '#f7ddbb'; ctx.beginPath(); ctx.moveTo(x + 4, y + h * .48); ctx.lineTo(x + 19, y + h * .75); ctx.lineTo(x + 2, y + h * .91); ctx.closePath(); ctx.fill(); }
  }
  function drawTool(x, y, active) {
    if (state.stage === 'apply') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-.5); roundedRect(-4, 0, 8, 42, 3, '#b1c2a8'); ctx.fillStyle = '#473d52'; ctx.fillRect(-10, -10, 20, 20); ctx.fillStyle = '#8e7b99'; ctx.fillRect(-7, -8, 4, 16); ctx.restore();
    } else if (state.stage === 'tool') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-.45); ctx.strokeStyle = '#a3adbe'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 9, 13, 0, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = '#d6dfdf'; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = '#a3adbe'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, 57); ctx.stroke(); ctx.restore();
    } else if (state.stage === 'fan') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(active && !reducedMotion ? Math.sin(clockTime * .018) * .36 : -.15); ctx.fillStyle = '#dca0b8'; ctx.beginPath(); ctx.moveTo(0, 30); ctx.arc(0, 0, 34, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fbe3d7'; ctx.lineWidth = 2; for (let angle = -2.75; angle < -.3; angle += .48) { ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(Math.cos(angle) * 31, Math.sin(angle) * 31); ctx.stroke(); } ctx.strokeStyle = '#b38099'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, 48); ctx.stroke(); ctx.restore();
      if (active) { ctx.strokeStyle = '#fff6e9'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const wave = reducedMotion ? 0 : Math.sin(clockTime * .008 + i) * 6; ctx.beginPath(); ctx.moveTo(x - 55, y - 24 + i * 15); ctx.quadraticCurveTo(x - 30, y - 35 + i * 15 + wave, x - 5, y - 25 + i * 15); ctx.stroke(); } }
    }
  }
  function drawHands() {
    if (paused || ['wait', 'done'].includes(state.stage)) return;
    const targets = spaTargets(state), target = targets[state.selected], position = hold?.accessible && target ? targetPosition(target) : pointer && pointerVisibleUntil > clockTime ? pointer : null;
    const active = Boolean(hold), showTool = ['apply', 'fan', 'tool'].includes(state.stage);
    let x = position?.x ?? width * .76, y = position?.y ?? height * .73;
    if (hold?.accessible && !target) { x = noseRect.x + noseRect.w * (.2 + (state.stage === 'apply' ? (Math.floor(clockTime / 110) % 7) / 10 : .5)); y = noseRect.y + noseRect.h * (state.stage === 'apply' ? .2 + (Math.floor(clockTime / 550) % 4) / 5 : .65); }
    const frame = hands.frames[active ? 'mano_agarrando' : 'mano_reposo'], handSize = clamp(width * .29, 54, 112), handHeight = handSize * frame.h / frame.w;
    if ((state.stage === 'face' || state.stage === 'fingers') && active && target) {
      const center = targetPosition(target), gap = 34 - target.progress * 17;
      for (const direction of [-1, 1]) { ctx.save(); ctx.translate(center.x + direction * gap, center.y + 9); ctx.scale(direction === 1 ? -1 : 1, 1); ctx.rotate(-.42); ctx.drawImage(frame.image, -handSize * .24, 0, handSize, handHeight); ctx.restore(); }
    } else {
      ctx.save(); ctx.translate(x + (showTool ? 24 : 9), y + (showTool ? 30 : 10)); ctx.rotate(showTool ? -.4 : -.18); ctx.drawImage(frame.image, -handSize * .3, 0, handSize, handHeight); ctx.restore();
    }
    if (showTool) drawTool(x, y, active);
  }
  function drawReceipt() {
    if (maskReceipt <= state.elapsed || state.stage !== 'tool') return;
    const w = Math.min(98, width * .42), x = width - w - 10, y = 12;
    roundedRect(x, y, w, 53, 10, '#fff8efed'); ctx.save(); ctx.translate(x + w / 2, y + 25); ctx.rotate(-.1); roundedRect(-w * .34, -12, w * .68, 24, 5, '#6a5a71'); ctx.fillStyle = '#e5d2b6'; for (let i = 0; i < 7; i++) ctx.fillRect(-w * .25 + i * w * .08, -5 + (i % 2) * 5, 2, 5); ctx.restore();
    ctx.fillStyle = '#98738a'; ctx.font = '8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('¡Salieron!', x + w / 2, y + 46);
  }
  function draw() {
    if (destroyed) return;
    ctx.clearRect(0, 0, width, height); drawRoom(); drawPortrait(); drawPores(); drawMask(); drawReceipt();
    for (const particle of particles) { ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life); if (particle.kind === 'heart') heart(particle.x, particle.y, 10, particle.color); else { ctx.fillStyle = particle.color; ctx.fillRect(particle.x - 4, particle.y - 1, 8, 2); ctx.fillRect(particle.x - 1, particle.y - 4, 2, 8); } } ctx.globalAlpha = 1; drawHands();
  }
  function tick(now) {
    if (paused || destroyed) return;
    const elapsed = Math.min(1500, Math.max(0, now - lastTime)), visualStep = Math.min(50, elapsed);
    lastTime = now; clockTime += elapsed;
    const sounds = new Set();
    // Keep real interaction time when a browser renders slowly. Event handling
    // between bounded steps releases the gesture before another target or stage.
    for (let remaining = elapsed; remaining > 0;) {
      const dt = Math.min(50, remaining);
      if (hold && state.stage === 'fan') sounds.add('fan');
      if (hold?.accessible && state.stage === 'apply') sounds.add('brush');
      if (hold?.accessible && state.stage === 'peel') sounds.add('peel');
      stepSpa(state, dt, { held: Boolean(hold), accessible: Boolean(hold?.accessible), target: hold?.target ?? -1 });
      consumeEvents();
      remaining -= dt;
    }
    for (const sound of sounds) audio.play(sound);
    for (const particle of particles) {
      const previousAge = particle.age;
      particle.age = Math.max(0, state.elapsed - particle.bornAt);
      const dt = Math.min(visualStep, Math.max(0, particle.age - previousAge));
      if (!reducedMotion) { particle.x += particle.vx * dt / 1000; particle.y += particle.vy * dt / 1000; particle.vy += dt * .04; }
    }
    particles = particles.filter(particle => particle.age < particle.life);
    updateLabels(); draw(); raf = requestAnimationFrame(tick);
  }
  function pause() { if (destroyed) return; paused = true; root.dataset.paused = 'true'; cancelAnimationFrame(raf); releaseHold(); pointer = null; audio.setMuted(true); updateLabels(); draw(); publish(); }
  function resume() { if (destroyed || !paused) return; paused = false; started = true; root.dataset.paused = 'false'; audio.setMuted(muted); unlock(); lastTime = performance.now(); updateLabels(); canvas.focus({ preventScroll: true }); raf = requestAnimationFrame(tick); publish(); }
  function restart() { if (destroyed) return; audio.setMuted(true); releaseHold(); state = createSpaSession(); state.events = []; clockTime = 0; pointer = null; particles = []; maskReceipt = 0; renderStage = ''; audio.setMuted(muted || paused); updateLabels(true); draw(); publish(); }
  function setMuted(value) { muted = Boolean(value); audio.setMuted(muted || paused); }
  function destroy() { if (destroyed) return; destroyed = true; cancelAnimationFrame(raf); releaseHold(); listeners.abort(); observer.disconnect(); audio.dispose(); root.remove(); particles = []; pointer = null; }
  const observer = new ResizeObserver(resize); observer.observe(root); observer.observe(scene);
  state.events = []; updateLabels(true); resize(); draw(); publish();
  return { pause, resume, restart, destroy, getState, setMuted };
}
