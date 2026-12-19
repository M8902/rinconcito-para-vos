import { getLevelConfig } from './progress.js?v=20261218-c';
import { createEffects } from './sound-effects.js?v=20261218-c';
import { loadPlayerHands } from './player-hands.js?v=20261218-c';

const BASE = new URL('../', import.meta.url);
const TYPES = ['naranja', 'gris', 'carey'];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const random = (a, b) => a + Math.random() * (b - a);
const TOOLS = [
  { id: 'pet', label: 'Caricia', request: 'caricias', hint: 'Tocá o deslizá la mano sobre un gatito.', need: 3, cooldown: 300, joy: 7 },
  { id: 'brush', label: 'Cepillo', request: 'cepillo', hint: 'Pasá el cepillo por su lomo, de un lado al otro.', need: 3, cooldown: 370, joy: 9 },
  { id: 'toy', label: 'Pelotita', request: 'jugar', hint: 'Tocá el piso o arrastrá y soltá la pelotita.', need: 1, cooldown: 650, joy: 12 },
  { id: 'snack', label: 'Premio', request: 'un premio', hint: 'Dejá un premio cerca de un michi: va a buscarlo.', need: 1, cooldown: 750, joy: 11 }
];
const TOOL = Object.fromEntries(TOOLS.map(value => [value.id, value]));
// Descriptive names are easy to replace with the couple's own names later.
const RESIDENTS = [
  { name: 'Naranjita', type: 'naranja', personality: 'mimoso', favorite: 'pet', speed: 27 },
  { name: 'Gris', type: 'gris', personality: 'tranquilo', favorite: 'brush', speed: 20 },
  { name: 'Tricolor', type: 'carey', personality: 'juguetona', favorite: 'toy', speed: 34 },
  { name: 'Rayitas', type: 'naranja', personality: 'curioso', favorite: 'snack', speed: 29 },
  { name: 'Manchitas', type: 'carey', personality: 'dormilona', favorite: 'brush', speed: 23 }
];
const PALETTES = [
  { sky: '#f8edf3', meadow: '#e8eedc', lawn: '#e0e9d5', grass: '#cbdcbd', flowers: '#e4afc3', shade: '#f3d7df' },
  { sky: '#edf3f8', meadow: '#e7efea', lawn: '#dbe9de', grass: '#bfd6c2', flowers: '#d2b4e7', shade: '#dde1f2' },
  { sky: '#fbefe4', meadow: '#eef0dc', lawn: '#e4ebd1', grass: '#d0ddb9', flowers: '#e1b4cc', shade: '#f1dfcc' }
];
const ICONS = {
  pet: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 27 5 16C-2 7 8 1 16 9 24 1 34 7 27 16Z" fill="#dd91aa" stroke="#73495d" stroke-width="2"/></svg>',
  brush: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M14 17h5v13h-5z" fill="#c89873" stroke="#745064" stroke-width="2"/><rect x="6" y="3" width="21" height="15" rx="4" fill="#c0a4d5" stroke="#745064" stroke-width="2"/><path d="M10 17v4m5-4v4m5-4v4m5-4v4" stroke="#745064" stroke-width="2"/></svg>',
  toy: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="17" r="12" fill="#e6b1c5" stroke="#745064" stroke-width="2"/><path d="M6 10c9 8 11 14 10 19M21 6C14 11 10 19 9 25" fill="none" stroke="#fff6e8" stroke-width="3"/><path d="m19 2 2-2m5 5 3-1" stroke="#b89ac7" stroke-width="2"/></svg>',
  snack: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 20h22l-3 9H8z" fill="#d7a3b8" stroke="#745064" stroke-width="2"/><path d="m10 9 6-5 7 7-5 7-8-3z" fill="#ddb578" stroke="#745064" stroke-width="2"/><path d="m14 10 4 3" stroke="#f8e5b4" stroke-width="2"/></svg>'
};
const CSS = [
  '.cats-game{position:relative;display:block;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;border-radius:inherit;background:#e8eedc;isolation:isolate}',
  '.cats-game canvas{display:block;width:100%;height:100%;touch-action:none;image-rendering:pixelated;outline:none;cursor:none}',
  '.cats-game canvas:focus-visible{outline:3px solid #b88ac7;outline-offset:-5px;border-radius:inherit}',
  '.cats-game[data-paused=true] canvas{cursor:default}',
  '.cats-game .cats-top{position:absolute;left:12px;right:88px;top:11px;z-index:2;pointer-events:none;color:#563d52}',
  '.cats-game .cats-mission{display:flex;gap:9px;align-items:center;padding:8px 11px;border:1px solid #eed9df;border-radius:14px;background:#fff8f0ed;box-shadow:0 3px 0 #d8bfc42b;min-height:41px}',
  '.cats-game .cats-mission-copy{flex:1;min-width:0}.cats-game .cats-mission-kicker{display:block;font-size:7px;font-weight:800;letter-spacing:1px;color:#a66d82;text-transform:uppercase;margin-bottom:2px}',
  '.cats-game .cats-task-title{font-size:11px;font-weight:700;line-height:1.35}.cats-game .cats-task-count{font:700 10px monospace;color:#aa5778;margin-left:5px;white-space:nowrap}',
  '.cats-game .cats-combo{flex:none;text-align:center;padding-left:8px;border-left:1px solid #ebd5dd;line-height:1.2}.cats-game .cats-combo-label{display:block;font-size:7px;letter-spacing:.5px;color:#a66d82}.cats-game .cats-combo-hearts{display:block;font:700 14px monospace;color:#bd6b8c;letter-spacing:1px}',
  '.cats-game .cats-detail{margin:6px 3px 0;font-size:10px;font-weight:700;line-height:1.35;color:#684b60}.cats-game .cats-help{margin:4px 3px 0;font-size:10px;line-height:1.35;color:#7c6672;max-width:430px}',
  '.cats-game .cats-return{display:inline-flex;align-items:center;gap:7px;min-height:44px;margin:0 0 6px;padding:8px 12px;border:1px solid #dec5d1;border-radius:12px;background:#fff8f0ed;color:#684b60;font:700 11px sans-serif;pointer-events:auto;cursor:pointer;touch-action:manipulation}.cats-game .cats-return:focus-visible{outline:3px solid #8c67ac;outline-offset:1px}.cats-game .cats-return:disabled{cursor:default;opacity:.65}.cats-game .cats-return span{font-size:17px}',
  '.cats-game .cats-visit{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:0 0 6px;padding:7px 9px;border-radius:11px;background:#fff5e8eb;color:#78516c;border:1px solid #e8cbd8;font:700 10px sans-serif}.cats-game .cats-visit-count{white-space:nowrap}.cats-game .cats-yarn{pointer-events:auto;min-height:44px;padding:5px 8px;border:1px solid #c49bc9;border-radius:10px;background:#f3e1f2;color:#765080;font:700 9px sans-serif;cursor:pointer;touch-action:manipulation}.cats-game .cats-yarn:disabled{opacity:.65;cursor:default}.cats-game .cats-yarn:focus-visible{outline:3px solid #8c67ac;outline-offset:1px}.cats-game .cats-goodbye{position:absolute;left:12px;right:88px;bottom:12px;z-index:5;padding:12px 15px;border:1px solid #dbb7c9;border-radius:14px;background:#fff4f4f2;color:#815c76;text-align:center;font:700 12px sans-serif;pointer-events:none}.cats-game [hidden]{display:none!important}.cats-game[data-leaving=true] .cats-visit{background:#f4e1eb}',
  '.cats-game .cats-tools{position:absolute;right:10px;top:12px;bottom:12px;z-index:4;width:62px;display:flex;flex-direction:column;gap:7px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;padding:1px 2px 6px;overscroll-behavior:contain}',
  '.cats-game .cats-tools-label{font-size:7px;letter-spacing:.7px;font-weight:800;color:#997184;text-align:center;line-height:1.5;margin-bottom:1px}',
  '.cats-game .cats-tool{position:relative;flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:100%;min-height:59px;padding:6px 2px;border:1px solid #dfc6d5;border-radius:13px;background:#fff9f2f5;color:#735266;font:700 9px inherit;box-shadow:0 3px 0 #d7bdca66;cursor:pointer;touch-action:manipulation}',
  '.cats-game .cats-tool svg,.cats-game .cats-tool img{display:block;width:27px;height:27px;object-fit:contain;image-rendering:pixelated}.cats-game .cats-tool-label{font:700 9px sans-serif}.cats-game .cats-tool-key{position:absolute;top:3px;left:5px;font:8px monospace;color:#b38a9e}',
  '.cats-game .cats-tool[aria-pressed=true]{background:#f6dfe9;border:2px solid #b96385;box-shadow:0 3px 0 #d69bb3}.cats-game .cats-tool:focus-visible{outline:3px solid #8c67ac;outline-offset:1px}.cats-game .cats-tool:disabled{cursor:default;opacity:.65}',
  '.cats-game .cats-sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}',
  '.cats-game.is-short .cats-top{top:7px}.cats-game.is-short .cats-mission{padding:5px 8px;min-height:35px}.cats-game.is-short .cats-help{display:none}.cats-game.is-short .cats-tool{min-height:46px}.cats-game.is-short .cats-tool svg,.cats-game.is-short .cats-tool img{width:21px;height:21px}',
  '@media(max-width:480px){.cats-game .cats-top{left:8px;right:76px;top:8px}.cats-game .cats-mission{padding:7px 8px;gap:4px}.cats-game .cats-mission-kicker{font-size:6px;letter-spacing:.6px}.cats-game .cats-task-title{font-size:10px}.cats-game .cats-combo{padding-left:5px}.cats-game .cats-combo-hearts{font-size:12px;letter-spacing:0}.cats-game .cats-combo-label{font-size:6px}.cats-game .cats-tools{right:5px;width:59px;gap:6px;top:9px}.cats-game .cats-tool{min-height:55px}.cats-game .cats-detail,.cats-game .cats-help{font-size:9px}}',
  '@media(prefers-reduced-motion:reduce){.cats-game *{scroll-behavior:auto}}'
].join('\n');
let instance = 0;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No se pudieron cargar los gatitos.'));
    image.src = new URL(src, BASE).href;
  });
}
function textureFrame(image, entry, fallback) {
  const proposed = entry?.frame || fallback;
  const valid = proposed && ['x', 'y', 'w', 'h'].every(key => Number.isFinite(proposed[key])) && proposed.w > 0 && proposed.h > 0 && proposed.x >= 0 && proposed.y >= 0 && proposed.x + proposed.w <= image.naturalWidth && proposed.y + proposed.h <= image.naturalHeight;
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

/** A gentle neighborhood encounter. Requests never expire and cats cannot be harmed. */
export async function createCatsGame(container, { profile = 'dante', onUpdate = () => {}, onToast = () => {}, encounterType = null, encounterName = '', onReturn = null, encounterUsed = 0, encounterExtended = false, extensionAvailable = 0, onUseExtension = null } = {}) {
  const selectedProfile = profile === 'ella' ? 'ella' : 'dante';
  const oneCat = TYPES.includes(encounterType);
  const canReturn = typeof onReturn === 'function';
  const limitedEncounter = oneCat && canReturn;
  const atlas = await fetch(new URL('assets/atlas.json', BASE)).then(response => response.ok ? response.json() : {}).catch(() => ({}));
  const catSheet = atlas.sheets?.gatitos;
  const [sheet, playerHands] = await Promise.all([loadImage(catSheet?.image || 'assets/gatitos-8bit.png'), loadPlayerHands(selectedProfile, atlas)]);
  const sprites = {};
  for (let index = 0; index < TYPES.length; index++) {
    const type = TYPES[index], w = sheet.naturalWidth / 3, h = sheet.naturalHeight / 2;
    sprites[type] = {
      idle: textureFrame(sheet, catSheet?.frames?.[type], { x: index * w, y: 0, w, h }),
      happy: textureFrame(sheet, catSheet?.frames?.[type + '_mimos'], { x: index * w, y: h, w, h })
    };
  }
  const effects = createEffects({ muted: true });
  const root = document.createElement('section');
  const descriptionId = 'cats-help-' + (++instance);
  root.className = 'cats-game' + (oneCat ? ' is-encounter' : ''); root.dataset.paused = 'true';
  root.dataset.handProfile = playerHands.profile; root.dataset.handSource = playerHands.source;
  root.setAttribute('aria-label', 'Los gatitos que nos cruzamos cuando caminamos');
  root.innerHTML = '<style>' + CSS + '</style><canvas tabindex="0" role="application" aria-label="Gatitos. Flechas para elegir un gato. Teclas 1 a 4 para cambiar de cuidado. Enter o Espacio para usarlo." aria-describedby="' + descriptionId + '"></canvas>' +
    '<div class="cats-top">' + (canReturn ? '<button class="cats-return" type="button" disabled><span aria-hidden="true">‹</span> Volver al paseo</button>' : '') + (limitedEncounter ? '<div class="cats-visit"><span class="cats-visit-count" role="status"></span><button type="button" class="cats-yarn" disabled aria-label="Usar un ovillo de cariño para sumar ocho mimos a este gatito">Ovillo +8</button></div>' : '') + '<div class="cats-mission"><div class="cats-mission-copy"><span class="cats-mission-kicker">Pequeño encargo</span><span class="cats-task-title"></span><span class="cats-task-count"></span></div><div class="cats-combo"><span class="cats-combo-label">VARIEDAD</span><span class="cats-combo-hearts" aria-label="Combo de cuidados"></span></div></div><p class="cats-detail"></p><p class="cats-help" id="' + descriptionId + '"></p></div>' +
    '<div class="cats-tools" role="group" aria-label="Cuidados de los gatitos"><span class="cats-tools-label">CUIDADOS</span>' + TOOLS.map((tool, index) =>
      '<button type="button" class="cats-tool" data-cat-tool="' + tool.id + '" aria-pressed="' + (index === 0) + '" aria-label="' + tool.label + '. Tecla ' + (index + 1) + '" title="' + tool.hint + '" disabled><span class="cats-tool-key" aria-hidden="true">' + (index + 1) + '</span><span class="cats-tool-art">' + ICONS[tool.id] + '</span><span class="cats-tool-label">' + tool.label + '</span></button>'
    ).join('') + '</div><div class="cats-goodbye" role="status" hidden>¡Mimos completos! Volvemos al paseo…</div><p class="cats-sr-only" aria-live="polite" aria-atomic="true"></p>';
  container.append(root);
  const canvas = root.querySelector('canvas'), context = canvas.getContext('2d');
  const live = root.querySelector('[aria-live]');
  const detail = root.querySelector('.cats-detail'), help = root.querySelector('.cats-help');
  const taskTitle = root.querySelector('.cats-task-title'), taskCount = root.querySelector('.cats-task-count'), comboHearts = root.querySelector('.cats-combo-hearts');
  const toolButtons = [...root.querySelectorAll('[data-cat-tool]')];
  const returnButton = root.querySelector('.cats-return');
  const visitCount = root.querySelector('.cats-visit-count'), yarnButton = root.querySelector('.cats-yarn'), goodbye = root.querySelector('.cats-goodbye');
  const handIcon = document.createElement('img');
  handIcon.src = playerHands.frames.mano_reposo.image.toDataURL(); handIcon.alt = '';
  root.querySelector('[data-cat-tool="pet"] .cats-tool-art').replaceChildren(handIcon);
  const events = new AbortController();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 480, height = 390, playWidth = 400, headerHeight = 105, columns = 2, cats = [], selected = 0;
  let level = 1, pointsInLevel = 0, total = 0, paused = true, started = false, destroyed = false;
  let muted = false, raf = 0, lastFrame = 0, time = 0, lastCareAt = -Infinity, lastPurrAt = -Infinity;
  let tool = 'pet', pointer = null, activePointer = null, gesture = null, keyboardSelection = false;
  let particles = [], items = [], nextItem = 0, lastPlacedAt = -Infinity, infoAt = 0;
  let combo = 0, previousComboTool = null, taskIndex = 0, task;
  let visitExtended = Boolean(encounterExtended), visitUsed = Math.max(0, Math.floor(Number(encounterUsed) || 0));
  let yarnStock = Math.max(0, Math.floor(Number(extensionAvailable) || 0)), leaving = false, returnPending = false, goodbyeRemaining = 0;
  const visitLimit = () => 8 + (visitExtended ? 8 : 0);
  visitUsed = Math.min(visitUsed, visitLimit());
  const on = (target, name, handler, options = {}) => target.addEventListener(name, handler, { ...options, signal: events.signal });
  const getState = () => ({
    mode: 'cats', profile: selectedProfile, level, pointsInLevel, target: getLevelConfig(level).target, total, ammo: null, mapSize: null,
    catCount: cats.length, started, paused, tool, combo, encounterType: oneCat ? encounterType : null,
    encounterCare: limitedEncounter ? { used: visitUsed, limit: visitLimit(), extended: visitExtended, exhausted: visitUsed >= visitLimit(), leaving } : null,
    task: task ? { title: task.title, progress: task.progress, target: task.target } : null,
    cats: cats.map(cat => ({ name: cat.name, personality: cat.personality, favorite: cat.favorite, request: cat.request, requestProgress: cat.requestProgress, requestTarget: TOOL[cat.request].need, happiness: Math.round(cat.happiness), mood: cat.state }))
  });
  const publish = () => onUpdate(getState());
  const unlockSound = () => { if (!muted && !paused && !destroyed) Promise.resolve(effects.unlock()).catch(() => {}); };

  function createTask(index) {
    const definitions = oneCat ? [
      ['requests', 'Atendé 3 pedidos', 3],
      ['variety', 'Probá 3 cuidados', 3],
      ['gentle', 'Dale 4 cuidados suaves', 4],
      ['favorites', 'Su favorito 3 veces', 3]
    ] : [
      ['requests', 'Atendé 3 pedidos', 3],
      ['variety', 'Probá 3 cuidados', 3],
      ['everyone', 'Mimá a 3 gatitos', Math.min(3, cats.length || 3)],
      ['favorites', 'Descubrí 2 favoritos', 2]
    ];
    const [kind, title, target] = definitions[index % definitions.length];
    return { kind, title, target, progress: 0, seen: new Set() };
  }
  function updateInfo() {
    if (!task) return;
    taskTitle.textContent = task.title; taskCount.textContent = task.progress + '/' + task.target;
    comboHearts.textContent = '♥'.repeat(combo) + '♡'.repeat(3 - combo);
    comboHearts.setAttribute('aria-label', combo + ' de 3 cuidados distintos para un bonus');
    const cat = cats[selected];
    if (cat) detail.textContent = cat.name + ' · ' + cat.personality + ' · ♥ ' + TOOL[cat.favorite].label;
    help.textContent = TOOL[tool].hint;
    root.dataset.tool = tool;
    for (const button of toolButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.catTool === tool));
      button.disabled = paused || leaving || returnPending;
    }
    if (returnButton) returnButton.disabled = paused || returnPending;
    if (visitCount) visitCount.textContent = 'Mimos: ' + visitUsed + ' / ' + visitLimit();
    if (yarnButton) {
      yarnButton.disabled = paused || returnPending || visitExtended || yarnStock < 1 || typeof onUseExtension !== 'function';
      yarnButton.textContent = visitExtended ? 'Ovillo usado ♡' : yarnStock > 0 ? 'Ovillo +8 · ' + yarnStock : 'Sin ovillos';
      yarnButton.title = visitExtended ? 'Este gatito ya tuvo ocho mimos extra.' : yarnStock > 0 ? 'Consumí un ovillo para agregar ocho mimos a este encuentro. Tecla O.' : 'Buscá ovillos de cariño por el barrio.';
    }
    root.dataset.leaving = String(leaving); goodbye.hidden = !leaving;
  }
  function beginGoodbye() {
    if (!limitedEncounter || leaving || returnPending || destroyed) return;
    leaving = true; goodbyeRemaining = 1200; releasePointer(); items = [];
    for (const cat of cats) { cat.itemId = null; cat.state = 'cozy'; cat.stateUntil = time + 1500; cat.happyUntil = time + 1500; }
    live.textContent = 'Este gatito ya recibió ' + visitLimit() + ' mimos. Volvemos al paseo.';
    updateInfo();
  }
  function leaveEncounter(reason) {
    if (!canReturn || destroyed || returnPending || paused) return;
    returnPending = true;
    const state = getState(); pause();
    Promise.resolve().then(() => { if (!destroyed) return onReturn(state, reason); }).catch(() => {
      if (!destroyed) { returnPending = false; if (reason === 'limit') goodbyeRemaining = 1200; resume(); onToast('No se pudo volver al paseo. Probá de nuevo.'); }
    });
  }
  function useYarn() {
    if (!limitedEncounter || paused || destroyed || returnPending || visitExtended || yarnStock < 1 || typeof onUseExtension !== 'function') return false;
    if (onUseExtension() !== true) { onToast('No quedan ovillos de cariño. Buscá otro en el barrio.'); return false; }
    visitExtended = true; yarnStock--; leaving = false; goodbyeRemaining = 0;
    unlockSound(); effects.play('pickup');
    live.textContent = 'Ovillo de cariño usado. Podés dar ocho mimos más a este gatito.';
    onToast('Ovillo de cariño: +8 mimos con este gatito.');
    updateInfo(); publish(); canvas.focus({ preventScroll: true }); return true;
  }
  function updateBounds(cat) {
    const frames = Object.values(sprites[cat.type]);
    const left = Math.min(...frames.map(frame => -frame.pivot.x * frame.w * cat.scale));
    const right = Math.max(...frames.map(frame => (1 - frame.pivot.x) * frame.w * cat.scale));
    const above = Math.min(...frames.map(frame => -frame.pivot.y * frame.h * cat.scale));
    cat.bounds = { left: cat.x + left, right: cat.x + right, top: cat.y + above, bottom: cat.y + 5 };
  }
  function limits(cat) {
    const frames = Object.values(sprites[cat.type]);
    const half = Math.max(...frames.map(frame => frame.w)) * cat.scale * .52;
    const tall = Math.max(...frames.map(frame => frame.h)) * cat.scale;
    return { left: half + 9, right: Math.max(half + 9, playWidth - half - 9), top: Math.min(height - 31, headerHeight + tall + 31), bottom: height - 28 };
  }
  function layoutCats() {
    if (!cats.length) return;
    columns = oneCat ? 1 : playWidth >= 565 ? 3 : 2;
    const rows = Math.ceil(cats.length / columns), cellW = (playWidth - 16) / columns, cellH = Math.max(90, height - headerHeight - 21) / rows;
    const allFrames = Object.values(sprites).flatMap(value => [value.idle, value.happy]);
    const sourceW = Math.max(...allFrames.map(frame => frame.w)), sourceH = Math.max(...allFrames.map(frame => frame.h));
    const scale = Math.max(.075, Math.min(cellW * .69 / sourceW, cellH * (oneCat ? .63 : .55) / sourceH, (oneCat ? 200 : 135) / sourceH));
    cats.forEach((cat, index) => {
      cat.scale = scale;
      const row = Math.floor(index / columns), col = index % columns, rowCount = Math.min(columns, cats.length - row * columns);
      const bounds = limits(cat);
      cat.x = clamp(8 + (col + .5 + (columns - rowCount) / 2) * cellW, bounds.left, bounds.right);
      cat.y = clamp(headerHeight + (row + .95) * cellH, bounds.top, bounds.bottom);
      cat.tx = cat.x; cat.ty = cat.y; cat.state = 'idle'; cat.stateUntil = time + 2400 + index * 500; cat.itemId = null;
      updateBounds(cat);
    });
    items = [];
  }
  function ensureResidents() {
    const count = oneCat ? 1 : level <= 3 ? 3 : level <= 5 ? 4 : 5;
    const changed = cats.length !== count;
    while (cats.length < count) {
      const index = cats.length, base = oneCat ? RESIDENTS.find(resident => resident.type === encounterType) : RESIDENTS[index];
      const resident = oneCat ? { ...base, name: String(encounterName || base.name).trim().slice(0, 28) || base.name } : base;
      cats.push({ ...resident, id: index, request: resident.favorite, requestProgress: 0, requestIndex: TOOLS.findIndex(value => value.id === resident.favorite),
        happiness: 38 + index * 5, giftLevel: 0, happyUntil: 0, rewardUntil: 0, jumpUntil: 0, phase: index * 1.7, direction: 1, scale: 1, state: 'idle', stateUntil: 0, itemId: null });
    }
    selected = Math.min(selected, cats.length - 1);
    if (changed) layoutCats();
  }
  function releasePointer() {
    const id = activePointer; activePointer = null; gesture = null;
    if (id !== null && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  }
  function resize() {
    const rect = root.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    width = rect.width; height = rect.height; playWidth = Math.max(130, width - (width <= 480 ? 74 : 88));
    headerHeight = (height < 350 ? 76 : 105) + (canReturn ? 50 : 0) + (limitedEncounter ? 58 : 0); root.classList.toggle('is-short', height < 350);
    canvas.width = Math.max(1, Math.round(width / 2)); canvas.height = Math.max(1, Math.round(height / 2));
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0); context.imageSmoothingEnabled = false;
    releasePointer(); pointer = null; layoutCats(); draw();
  }
  function puff(cat, kind = 'heart', amount = 5) {
    for (let index = 0; index < amount; index++) particles.push({
      kind, x: cat.x + random(-22, 22), y: cat.bounds.top + 14 + random(-8, 12), vx: random(-.025, .025), vy: random(-.05, -.022),
      age: 0, life: random(750, 1200), color: ['#d58baa', '#b99acc', '#d9b873'][index % 3], size: random(1, 1.6)
    });
    if (particles.length > 90) particles.splice(0, particles.length - 90);
  }
  function floatingText(cat, text) {
    particles.push({ kind: 'text', text, x: cat.x, y: cat.bounds.top - 16, vx: 0, vy: -.03, age: 0, life: 1400, color: '#aa5375', size: 1 });
  }
  function advanceTask(cat, action, completed) {
    if (task.kind === 'requests' && completed) task.progress++;
    if (task.kind === 'variety') { task.seen.add(action); task.progress = task.seen.size; }
    if (task.kind === 'everyone') { task.seen.add(cat.id); task.progress = task.seen.size; }
    if (task.kind === 'gentle' && (action === 'pet' || action === 'brush')) task.progress++;
    if (task.kind === 'favorites' && action === cat.favorite) {
      if (oneCat) task.progress++;
      else { task.seen.add(cat.id); task.progress = task.seen.size; }
    }
    if (task.progress < task.target) return 0;
    task = createTask(++taskIndex);
    effects.play('pickup'); onToast('¡Encargo completado! +3 corazones. Hay uno nuevo.');
    return 3;
  }
  function score(points) {
    pointsInLevel += points; total += points;
    let advanced = false;
    while (pointsInLevel >= getLevelConfig(level).target) {
      pointsInLevel -= getLevelConfig(level).target; level++; advanced = true;
    }
    if (advanced) {
      const previousCount = cats.length; ensureResidents();
      if (!oneCat) {
        effects.play('level');
        onToast('¡Nivel ' + level + '! ' + getLevelConfig(level).target + ' corazones.' + (cats.length > previousCount ? ' Llegó otro gatito.' : ''));
      }
    }
  }
  function care(cat, action, position, fromItem = false) {
    if (paused || !started || destroyed || leaving || returnPending || !cat || !TOOL[action]) return false;
    if (!fromItem && time - lastCareAt < TOOL[action].cooldown) return false;
    lastCareAt = time; selected = cats.indexOf(cat);
    if (cat.itemId !== null) items = items.filter(item => item.id !== cat.itemId);
    cat.state = action === 'toy' ? 'play' : 'cozy'; cat.stateUntil = time + 1800; cat.itemId = null;
    cat.tx = cat.x; cat.ty = cat.y; cat.happyUntil = time + 1250;
    if (action === 'toy') cat.jumpUntil = time + 600;
    const favorite = action === cat.favorite;
    cat.happiness = clamp(cat.happiness + TOOL[action].joy + (favorite ? 5 : 0), 0, 100);
    let points = 1, completed = false;
    if (action === cat.request) {
      cat.requestProgress++;
      if (cat.requestProgress >= TOOL[action].need) {
        completed = true; points += favorite ? 3 : 2; cat.rewardUntil = time + 1300;
        cat.requestIndex = (cat.requestIndex + 1) % TOOLS.length; cat.request = TOOLS[cat.requestIndex].id; cat.requestProgress = 0;
        if (previousComboTool !== action) combo++;
        previousComboTool = action;
        if (combo >= 3) { combo = 0; previousComboTool = null; points += 2; effects.play('combo'); floatingText(cat, 'VARIEDAD +2'); }
      }
    }
    if (cat.happiness >= 100 && cat.giftLevel !== level) {
      cat.giftLevel = level; points += 3; cat.jumpUntil = time + 650; puff(cat, 'heart', 10);
      floatingText(cat, '¡FELIZ! +3');
    }
    points += advanceTask(cat, action, completed);
    puff(cat, action === 'brush' ? 'sparkle' : action === 'snack' ? 'crumb' : 'heart', favorite ? 6 : 4);
    floatingText(cat, '+' + points + (completed ? ' ♥' : ''));
    unlockSound(); const pan = clamp(cat.x / Math.max(1, playWidth) * 2 - 1, -.75, .75);
    effects.play(action === 'pet' ? 'pet' : action, { pan });
    if (time - lastPurrAt > 1800) { effects.play('purr', { pan }); lastPurrAt = time; }
    score(points); if (limitedEncounter) visitUsed++; updateInfo();
    live.textContent = cat.name + ': ' + (completed ? 'pedido cumplido. ' : 'contento. ') + '+' + points + ' corazones. Ahora pide ' + TOOL[cat.request].request + '.';
    if (gesture && position) { gesture.lastCare = { ...position }; gesture.didCare = true; }
    if (limitedEncounter && visitUsed >= visitLimit()) beginGoodbye();
    publish(); return true;
  }
  function catAt(x, y) {
    return [...cats].sort((a, b) => b.y - a.y).find(cat => {
      const b = cat.bounds, rx = Math.max(24, (b.right - b.left) * .53), ry = Math.max(24, (b.bottom - b.top) * .52);
      return ((x - (b.left + b.right) / 2) / rx) ** 2 + ((y - (b.top + b.bottom) / 2) / ry) ** 2 <= 1;
    });
  }
  function placeItem(action, point, chosen = null) {
    if (paused || !started || destroyed || leaving || returnPending || !['toy', 'snack'].includes(action) || time - lastPlacedAt < TOOL[action].cooldown) return false;
    const available = cats.filter(cat => cat.itemId === null);
    const interested = chosen || [...(available.length ? available : cats)].sort((a, b) =>
      (Math.hypot(a.x - point.x, a.y - point.y) - (a.request === action ? 70 : 0)) - (Math.hypot(b.x - point.x, b.y - point.y) - (b.request === action ? 70 : 0))
    )[0];
    if (!interested) return false;
    const limit = limits(interested), x = clamp(point.x, limit.left, limit.right), y = clamp(point.y, limit.top, limit.bottom);
    const old = items.filter(item => item.type === action || item.catId === interested.id);
    items = items.filter(item => !old.includes(item));
    for (const cat of cats) if (old.some(item => item.id === cat.itemId)) { cat.itemId = null; cat.state = 'idle'; cat.stateUntil = time + 700; }
    const item = { id: ++nextItem, type: action, x, y, catId: interested.id, created: time };
    items.push(item); interested.itemId = item.id; interested.state = 'chase'; interested.tx = x; interested.ty = y;
    selected = cats.indexOf(interested); lastPlacedAt = time;
    unlockSound(); effects.play(action === 'toy' ? 'toy' : 'pickup', { intensity: .6 });
    updateInfo(); live.textContent = interested.name + (action === 'toy' ? ' va a buscar la pelotita.' : ' va a buscar el premio.');
    publish(); return true;
  }
  function setTool(next) {
    if (!TOOL[next] || paused || destroyed || leaving || returnPending) return;
    releasePointer(); tool = next; unlockSound(); updateInfo();
    live.textContent = TOOL[tool].label + '. ' + TOOL[tool].hint;
    canvas.focus({ preventScroll: true }); publish();
  }
  function positionOf(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * width / rect.width, y: (event.clientY - rect.top) * height / rect.height };
  }
  on(canvas, 'pointerdown', event => {
    if (paused || !started || destroyed || leaving || returnPending || activePointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault(); keyboardSelection = false; unlockSound(); canvas.focus({ preventScroll: true });
    pointer = { ...positionOf(event), expires: Infinity }; activePointer = event.pointerId;
    gesture = { start: { ...pointer }, lastCare: { ...pointer }, didCare: false };
    const cat = catAt(pointer.x, pointer.y); if (cat) { selected = cats.indexOf(cat); cat.state = 'cozy'; cat.stateUntil = time + 1200; updateInfo(); }
    canvas.setPointerCapture(event.pointerId);
  });
  on(canvas, 'pointermove', event => {
    if (paused || destroyed || (activePointer !== null && activePointer !== event.pointerId)) return;
    pointer = { ...positionOf(event), expires: Infinity };
    if (activePointer !== event.pointerId || !gesture) return;
    event.preventDefault();
    if (event.pointerType === 'mouse' && !(event.buttons & 1)) { releasePointer(); return; }
    if (tool !== 'pet' && tool !== 'brush') return;
    const cat = catAt(pointer.x, pointer.y); if (!cat) return;
    const needed = clamp((cat.bounds.right - cat.bounds.left) * .12, 8, 18);
    if (Math.hypot(pointer.x - gesture.lastCare.x, pointer.y - gesture.lastCare.y) >= needed) care(cat, tool, pointer);
  });
  on(canvas, 'pointerup', event => {
    if (activePointer !== event.pointerId || !gesture) return;
    const position = positionOf(event), current = gesture;
    if (!paused && !destroyed) {
      if (tool === 'toy' || tool === 'snack') placeItem(tool, position);
      else if (!current.didCare && Math.hypot(position.x - current.start.x, position.y - current.start.y) < 9) care(catAt(position.x, position.y), tool, position);
    }
    releasePointer(); if (event.pointerType !== 'mouse' && pointer) pointer.expires = time + 650;
  });
  on(canvas, 'pointercancel', () => { releasePointer(); pointer = null; });
  on(canvas, 'lostpointercapture', event => { if (activePointer === event.pointerId) { activePointer = null; gesture = null; } });
  on(canvas, 'pointerleave', () => { if (activePointer === null) pointer = null; });
  on(canvas, 'contextmenu', event => event.preventDefault());
  on(canvas, 'keydown', event => {
    if (paused || !started || destroyed || event.repeat || document.activeElement !== canvas) return;
    if (event.key.toLowerCase() === 'o') { event.preventDefault(); useYarn(); return; }
    if (leaving || returnPending) return;
    if (/^[1-4]$/.test(event.key)) { event.preventDefault(); setTool(TOOLS[Number(event.key) - 1].id); return; }
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
    if (delta !== undefined) {
      event.preventDefault(); unlockSound(); keyboardSelection = true; selected = (selected + delta + cats.length) % cats.length; updateInfo();
      const cat = cats[selected]; live.textContent = cat.name + '. Pide ' + TOOL[cat.request].request + '. Su favorito: ' + TOOL[cat.favorite].label + '.';
    } else if (event.key === 'Enter' || event.code === 'Space') {
      event.preventDefault(); keyboardSelection = true; unlockSound();
      const cat = cats[selected], b = cat.bounds;
      pointer = { x: cat.x, y: b.top + (b.bottom - b.top) * .34, expires: time + 800 };
      if (tool === 'toy' || tool === 'snack') placeItem(tool, { x: cat.x + (cat.x < playWidth / 2 ? 42 : -42), y: cat.y + 7 }, cat);
      else care(cat, tool, pointer);
    }
  });
  for (const button of toolButtons) on(button, 'click', () => setTool(button.dataset.catTool));
  if (returnButton) on(returnButton, 'click', () => leaveEncounter('manual'));
  if (yarnButton) on(yarnButton, 'click', useYarn);

  function roam(cat) {
    const bound = limits(cat);
    let tx = cat.x, ty = cat.y;
    for (let attempt = 0; attempt < 8; attempt++) {
      tx = random(bound.left, bound.right); ty = random(bound.top, bound.bottom);
      if (!cats.some(other => other !== cat && Math.hypot(other.x - tx, (other.y - ty) * 1.4) < 56)) break;
    }
    cat.tx = tx; cat.ty = ty; cat.state = 'walk'; cat.stateUntil = time + 7000;
  }
  function updateCats(elapsed) {
    for (const cat of cats) {
      const item = items.find(value => value.id === cat.itemId);
      if (cat.itemId !== null && !item) { cat.itemId = null; cat.state = 'idle'; cat.stateUntil = time + 1200; }
      if (item) { cat.state = 'chase'; cat.tx = item.x; cat.ty = item.y; }
      if ((cat.state === 'idle' || cat.state === 'cozy' || cat.state === 'play' || cat.state === 'sleep') && time > cat.stateUntil && !item) {
        if (Math.random() < (cat.personality === 'tranquilo' || cat.personality === 'dormilona' ? .48 : .2)) {
          cat.state = 'sleep'; cat.stateUntil = time + random(3000, 6200);
        } else roam(cat);
      }
      if (cat.state === 'walk' || cat.state === 'chase') {
        const dx = cat.tx - cat.x, dy = cat.ty - cat.y, distance = Math.hypot(dx, dy);
        const speed = cat.speed * (item?.type === 'toy' ? 1.8 : 1) * elapsed / 1000;
        if (distance > 1) {
          cat.x += dx / distance * Math.min(speed, distance); cat.y += dy / distance * Math.min(speed, distance);
          if (Math.abs(dx) > 2) cat.direction = dx < 0 ? -1 : 1;
        } else if (!item) { cat.state = 'idle'; cat.stateUntil = time + random(1400, 3300); }
        if (item && distance < 6 && time - item.created > 440) {
          items = items.filter(value => value !== item); cat.itemId = null;
          updateBounds(cat); care(cat, item.type, { x: cat.x, y: cat.y }, true);
        }
      }
      updateBounds(cat);
    }
    items = items.filter(item => time - item.created < 24000);
    if (time > infoAt) { updateInfo(); infoAt = time + 800; }
  }
  function pixelHeart(x, y, size, color) {
    context.fillStyle = color;
    ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((row, yy) => {
      for (let xx = 0; xx < row.length; xx++) if (row[xx] === '1') context.fillRect(x + (xx - 3.5) * size, y + (yy - 3) * size, size, size);
    });
  }
  function flower(x, y, color, size = 2) {
    context.fillStyle = '#aac39f'; context.fillRect(x - 1, y, 2, 9);
    context.fillStyle = color; context.fillRect(x - size * 1.5, y - size * 2, size * 3, size); context.fillRect(x - size * 2.5, y - size, size * 5, size * 2); context.fillRect(x - size * 1.5, y + size, size * 3, size);
    context.fillStyle = '#f7df9e'; context.fillRect(x - size * .5, y - size * .5, size, size);
  }
  function ball(x, y, size = 8) {
    context.fillStyle = '#806078'; context.fillRect(x - size, y - size * .6, size * 2, size * 1.2); context.fillRect(x - size * .6, y - size, size * 1.2, size * 2);
    context.fillStyle = '#d9a6c1'; context.fillRect(x - size + 2, y - size * .6 + 1, size * 2 - 4, size * 1.2 - 2); context.fillRect(x - size * .6 + 1, y - size + 2, size * 1.2 - 2, size * 2 - 4);
    context.fillStyle = '#fff1db'; context.fillRect(x - 2, y - size + 2, 3, size * 2 - 4); context.fillRect(x - size + 2, y - 1, size * 2 - 4, 3);
  }
  function brush(x, y, size = 1) {
    context.fillStyle = '#785264'; context.fillRect(x - 12 * size, y - 10 * size, 25 * size, 15 * size);
    context.fillStyle = '#baa0cf'; context.fillRect(x - 10 * size, y - 8 * size, 21 * size, 10 * size);
    context.fillStyle = '#b58a68'; context.fillRect(x - 2 * size, y + 5 * size, 5 * size, 15 * size);
    context.fillStyle = '#74566e'; for (let i = 0; i < 6; i++) context.fillRect(x - 10 * size + i * 4 * size, y + 4 * size, 2 * size, 5 * size);
  }
  function treat(x, y, scale = 1) {
    context.fillStyle = '#a47755'; context.fillRect(x - 6 * scale, y - 4 * scale, 12 * scale, 8 * scale);
    context.fillStyle = '#e1b979'; context.fillRect(x - 4 * scale, y - 5 * scale, 8 * scale, 9 * scale);
    context.fillStyle = '#f7dba1'; context.fillRect(x - 2 * scale, y - 3 * scale, 3 * scale, 3 * scale);
  }
  function drawStreet() {
    const palette = PALETTES[Math.floor((level - 1) / 2) % PALETTES.length];
    context.fillStyle = palette.sky; context.fillRect(0, 0, width, height);
    const horizon = Math.max(headerHeight + 12, height * .4);
    // A calm neighborhood doorway opens onto a broad, tiled sidewalk.
    context.fillStyle = palette.shade; context.fillRect(playWidth * .54, 0, width * .5, horizon);
    context.fillStyle = '#e2cfd5';
    for (let y = horizon - 68; y < horizon; y += 22) {
      context.fillRect(0, y, width, 1);
      for (let x = (Math.round(y / 22) % 2) * 39; x < width; x += 78) context.fillRect(x, y, 1, 22);
    }
    const doorX = playWidth * .65, doorW = clamp(playWidth * .16, 39, 69);
    context.fillStyle = '#c3a8b9'; context.fillRect(doorX - 5, horizon - 83, doorW + 10, 85);
    context.fillStyle = '#b6cbbf'; context.fillRect(doorX, horizon - 78, doorW, 78);
    context.fillStyle = '#d4e1d5'; context.fillRect(doorX + 6, horizon - 72, doorW - 12, 24);
    context.fillStyle = '#f2d8a0'; context.fillRect(doorX + doorW - 9, horizon - 33, 4, 5);
    context.fillStyle = '#fff6e9'; context.fillRect(doorX - 9, horizon - 2, doorW + 18, 7);
    const windowX = Math.max(18, playWidth * .19 - 21);
    context.fillStyle = '#cdb8ca'; context.fillRect(windowX - 4, horizon - 72, 49, 41);
    context.fillStyle = '#dce7ea'; context.fillRect(windowX, horizon - 68, 41, 33);
    context.fillStyle = '#fff6e9'; context.fillRect(windowX + 18, horizon - 68, 4, 33); context.fillRect(windowX, horizon - 53, 41, 3);
    context.fillRect(windowX - 7, horizon - 34, 55, 5);
    context.fillStyle = '#d8c5c9'; context.fillRect(0, horizon + 5, width, 4);
    context.fillStyle = '#f1e8df'; context.fillRect(0, horizon + 9, width, height - horizon - 9);
    context.fillStyle = '#dfd6cf';
    for (let y = horizon + 35, row = 0; y < height - 8; y += 38, row++) {
      context.fillRect(0, y, width, 1);
      for (let x = row % 2 ? 28 : 0; x < width; x += 57) context.fillRect(x, y, 1, Math.min(38, height - y));
    }
    context.fillStyle = '#cec8c7'; context.fillRect(0, height - 9, width, 3);
    context.fillStyle = '#dce2df'; context.fillRect(0, height - 6, width, 6);
    // Bench, lamp, plant pots and an empty cardboard box are ordinary street details.
    const benchX = 13, benchW = clamp(playWidth * .22, 43, 91), benchY = horizon + 29;
    context.fillStyle = '#ab9188'; context.fillRect(benchX + 5, benchY - 8, 4, 26); context.fillRect(benchX + benchW - 9, benchY - 8, 4, 26);
    context.fillStyle = '#d5b4a0'; context.fillRect(benchX, benchY - 15, benchW, 7); context.fillRect(benchX, benchY - 5, benchW, 6); context.fillRect(benchX - 3, benchY + 4, benchW + 6, 6);
    const lampX = playWidth - 20;
    context.fillStyle = '#998a9a'; context.fillRect(lampX - 2, horizon - 86, 4, 109); context.fillRect(lampX - 7, horizon + 21, 14, 4);
    context.fillStyle = '#b49eb4'; context.fillRect(lampX - 11, horizon - 103, 22, 4); context.fillRect(lampX - 8, horizon - 99, 16, 18);
    context.fillStyle = '#fae9bc'; context.fillRect(lampX - 5, horizon - 96, 10, 12);
    const potX = playWidth * .5;
    context.fillStyle = '#d2a990'; context.fillRect(potX - 10, horizon + 10, 20, 18);
    context.fillStyle = '#e8c3aa'; context.fillRect(potX - 13, horizon + 8, 26, 5);
    context.fillStyle = '#a6bd98'; context.fillRect(potX - 1, horizon - 16, 3, 24); context.fillRect(potX - 10, horizon - 10, 10, 5); context.fillRect(potX + 1, horizon - 18, 10, 6);
    flower(potX + 5, horizon - 15, palette.flowers, 1.5);
    context.fillStyle = '#c6a484'; context.fillRect(17, height - 34, 38, 20);
    context.fillStyle = '#e3c8a7'; context.fillRect(14, height - 37, 44, 6); context.fillRect(21, height - 30, 30, 4);
    context.fillStyle = '#b18d70'; context.fillRect(33, height - 27, 8, 3);
    context.fillStyle = '#b9c9a6'; context.fillRect(playWidth - 13, height - 15, 3, 7); context.fillRect(playWidth - 19, height - 12, 7, 3);
  }
  function drawRequest(cat) {
    const b = cat.bounds, x = cat.x, y = Math.max(headerHeight + 7, b.top - 22);
    const selectedCat = cats[selected] === cat;
    context.fillStyle = selectedCat ? '#b57394' : '#d1b7c8'; context.fillRect(x - 24, y - 12, 48, 22); context.fillRect(x - 3, y + 10, 6, 4);
    context.fillStyle = '#fff9f0'; context.fillRect(x - 22, y - 10, 44, 18);
    if (time < cat.rewardUntil) pixelHeart(x, y - 2, 1.5, '#d080a1');
    else if (cat.state === 'sleep' && !selectedCat) {
      context.fillStyle = '#9f82b4'; context.font = 'bold 10px monospace'; context.textAlign = 'center'; context.fillText('zzz', x, y + 2);
    } else {
      if (cat.request === 'pet') pixelHeart(x - 6, y - 1, 1.15, '#d68aa6');
      else if (cat.request === 'brush') brush(x - 6, y - 2, .48);
      else if (cat.request === 'toy') ball(x - 6, y - 2, 6);
      else treat(x - 6, y - 1, .9);
      context.fillStyle = '#a8849e';
      for (let i = 0; i < TOOL[cat.request].need; i++) { context.fillStyle = i < cat.requestProgress ? '#ba6284' : '#e8d5de'; context.fillRect(x + 8 + i * 4, y + 1, 3, 3); }
    }
  }
  function drawCat(cat) {
    const sleepy = cat.state === 'sleep', happy = time < cat.happyUntil || sleepy;
    const frame = sprites[cat.type][happy ? 'happy' : 'idle'];
    const w = frame.w * cat.scale, h = frame.h * cat.scale;
    const walking = cat.state === 'walk' || cat.state === 'chase';
    const bob = reducedMotion ? 0 : walking ? Math.abs(Math.sin(time * .013 + cat.phase)) * 3 : Math.sin(time * .002 + cat.phase) * .65;
    const jump = !reducedMotion && time < cat.jumpUntil ? Math.sin(clamp((cat.jumpUntil - time) / 650, 0, 1) * Math.PI) * 12 : 0;
    context.fillStyle = '#a9bc9a42'; context.beginPath(); context.ellipse(cat.x, cat.y + 2, w * .39, Math.max(3, w * .045), 0, 0, Math.PI * 2); context.fill();
    if (cats[selected] === cat) {
      context.strokeStyle = '#b47b9c'; context.lineWidth = 2; context.setLineDash(keyboardSelection ? [4, 3] : []);
      context.beginPath(); context.ellipse(cat.x, cat.y + 3, Math.max(25, w * .5), Math.max(7, w * .075), 0, 0, Math.PI * 2); context.stroke(); context.setLineDash([]);
    }
    context.save(); context.translate(cat.x, cat.y - bob - jump);
    if (walking && cat.direction < 0) context.scale(-1, 1);
    context.drawImage(frame.image, -frame.pivot.x * w, -frame.pivot.y * h, w, h); context.restore();
    context.font = 'bold 10px sans-serif'; context.textAlign = 'center'; context.fillStyle = '#70536a';
    context.fillText(cat.name, cat.x, Math.min(height - 7, cat.y + 17));
    drawRequest(cat);
    if (cats[selected] === cat || happy) {
      const y = Math.max(headerHeight + 21, cat.bounds.top - 5);
      for (let i = 0; i < 5; i++) pixelHeart(cat.x - 17 + i * 8, y, .65, i < Math.ceil(cat.happiness / 20) ? '#cf8da8' : '#e5cdd9');
    }
  }
  function drawItems() {
    for (const item of items) {
      const t = clamp((time - item.created) / 420, 0, 1);
      const y = reducedMotion ? item.y : item.y - Math.sin(t * Math.PI) * 40 - (1 - t) * 25;
      context.fillStyle = '#a9bda24a'; context.fillRect(item.x - 11, item.y + 5, 22, 3);
      if (item.type === 'toy') ball(item.x, y, 8);
      else { context.fillStyle = '#d8a4b8'; context.fillRect(item.x - 11, y + 2, 22, 7); treat(item.x, y - 3); }
    }
  }
  function drawHand() {
    if (paused) return;
    const pointing = pointer && time <= pointer.expires;
    const frame = playerHands.frames[(tool !== 'pet' && pointing) ? 'mano_agarrando' : 'mano_reposo'];
    const size = clamp(playWidth * .16, 52, 78), h = size * frame.h / frame.w;
    const x = pointing ? pointer.x - size * .22 : playWidth - size - 6;
    const y = pointing ? pointer.y - h * .17 : height - h + 10;
    context.save();
    const sway = !reducedMotion && activePointer !== null && tool === 'pet' ? Math.sin(time * .014) * .04 : 0;
    context.translate(x + size * .5, y + h * .5); context.rotate(sway);
    context.drawImage(frame.image, -size * .5, -h * .5, size, h); context.restore();
    if (pointing && tool === 'brush') brush(pointer.x - 3, pointer.y - 2, .78);
    if (pointing && tool === 'toy') ball(pointer.x - 3, pointer.y, 7);
    if (pointing && tool === 'snack') treat(pointer.x - 3, pointer.y, 1.1);
  }
  function draw() {
    if (destroyed) return;
    context.clearRect(0, 0, width, height); drawStreet(); drawItems();
    [...cats].sort((a, b) => a.y - b.y).forEach(drawCat);
    for (const particle of particles) {
      context.globalAlpha = clamp(1 - particle.age / particle.life, 0, 1);
      if (particle.kind === 'heart') pixelHeart(particle.x, particle.y, particle.size, particle.color);
      else if (particle.kind === 'text') { context.font = 'bold 12px sans-serif'; context.textAlign = 'center'; context.fillStyle = particle.color; context.fillText(particle.text, particle.x, particle.y); }
      else if (particle.kind === 'crumb') { context.fillStyle = '#d7b582'; context.fillRect(particle.x, particle.y, 3, 3); }
      else { context.fillStyle = '#f9dca3'; context.fillRect(particle.x - 3, particle.y - 1, 6, 2); context.fillRect(particle.x - 1, particle.y - 3, 2, 6); }
    }
    context.globalAlpha = 1; drawHand();
  }
  function tick(now) {
    if (paused || destroyed) return;
    const elapsed = Math.min(50, Math.max(0, now - lastFrame)); lastFrame = now; time += elapsed;
    if (leaving) { goodbyeRemaining -= elapsed; if (goodbyeRemaining <= 0) { leaveEncounter('limit'); return; } }
    else updateCats(elapsed);
    for (const particle of particles) { particle.age += elapsed; if (!reducedMotion) { particle.x += particle.vx * elapsed; particle.y += particle.vy * elapsed; } }
    particles = particles.filter(particle => particle.age < particle.life); draw(); raf = requestAnimationFrame(tick);
  }
  function setMuted(value) { muted = Boolean(value); effects.setMuted(muted || paused); }
  function pause() {
    if (destroyed) return;
    paused = true; root.dataset.paused = 'true'; cancelAnimationFrame(raf); releasePointer(); pointer = null;
    items = []; particles = [];
    for (const cat of cats) {
      cat.itemId = null;
      if (cat.state === 'chase') { cat.state = 'idle'; cat.stateUntil = time + 1000; cat.tx = cat.x; cat.ty = cat.y; }
    }
    effects.setMuted(true); updateInfo(); draw(); publish();
  }
  function resume() {
    if (destroyed || !paused) return;
    paused = false; started = true; root.dataset.paused = 'false'; effects.setMuted(muted); unlockSound();
    lastFrame = performance.now(); canvas.focus({ preventScroll: true }); updateInfo(); raf = requestAnimationFrame(tick); publish();
  }
  function restart() {
    if (destroyed) return;
    releasePointer(); pointer = null; particles = []; items = []; cats = []; selected = 0; tool = 'pet';
    level = 1; pointsInLevel = 0; total = 0; time = 0; combo = 0; previousComboTool = null; taskIndex = 0;
    visitUsed = Math.min(Math.max(0, Math.floor(Number(encounterUsed) || 0)), visitLimit()); leaving = false; returnPending = false; goodbyeRemaining = 0;
    lastCareAt = -Infinity; lastPurrAt = -Infinity; lastPlacedAt = -Infinity;
    ensureResidents(); task = createTask(0); updateInfo(); draw(); publish();
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true; cancelAnimationFrame(raf); releasePointer(); events.abort(); observer.disconnect(); effects.dispose();
    root.remove(); cats = []; particles = []; items = []; pointer = null;
  }
  ensureResidents(); task = createTask(0);
  if (limitedEncounter && visitUsed >= visitLimit()) beginGoodbye();
  canvas.width = 240; canvas.height = 195; context.setTransform(.5, 0, 0, .5, 0, 0); context.imageSmoothingEnabled = false;
  const observer = new ResizeObserver(resize); observer.observe(root);
  resize(); updateInfo(); draw(); publish();
  return { pause, resume, restart, destroy, getState, setMuted };
}
