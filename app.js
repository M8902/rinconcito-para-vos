// Con amor para vos - navegador independiente de imports estaticos.
const GAME_NAMES = Object.freeze({
  grab: 'Mano larga simulator',
  shoot: 'Caga a tiros al novio',
  buddy: 'Desquitate con el novio',
  cats: 'Acaricia al gatito',
  platform: 'Plataformero 2D',
  spa: 'Sacale los puntos negros'
});

const PREFIX = 'rinconcito-record-v1:';
const memory = new Map();
const PROFILE_NAMES = Object.freeze({ dante: 'Dante', ella: 'Ella' });

function validGame(gameId) {
  if (!Object.hasOwn(GAME_NAMES, gameId)) throw new TypeError('Juego desconocido');
}
function recordKey(gameId, profile) {
  validGame(gameId);
  if (!Object.hasOwn(PROFILE_NAMES, profile)) throw new TypeError('Personaje desconocido');
  return `${profile}:${gameId}`;
}
function integer(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(number))) : fallback;
}
function cleanRecord(record) {
  return { score: integer(record?.score), level: Math.max(1, integer(record?.level, 1)) };
}
function getRecord(gameId, profile = 'dante') {
  const key = recordKey(gameId, profile);
  try {
    const saved = globalThis.localStorage?.getItem(PREFIX + key);
    if (saved) {
      const record = cleanRecord(JSON.parse(saved));
      memory.set(key, record);
      return { ...record };
    }
  } catch { /* Se conserva la partida aunque el navegador no permita guardar. */ }
  return { ...(memory.get(key) || { score: 0, level: 1 }) };
}
function recordResult(gameId, state, profile = 'dante') {
  const key = recordKey(gameId, profile);
  const previous = getRecord(gameId, profile);
  const candidate = cleanRecord({ score: state?.total, level: state?.level });
  const improved = candidate.score > previous.score ||
    (candidate.score === previous.score && candidate.level > previous.level);
  if (!improved) return previous;
  memory.set(key, candidate);
  try { globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(candidate)); } catch { }
  return { ...candidate };
}
function getShareMessage(gameId, record, profile = 'dante') {
  recordKey(gameId, profile);
  const clean = cleanRecord(record ?? getRecord(gameId, profile));
  const characters = gameId === 'platform' ? 'Jugando con Dante y Ella' : `Jugando como ${PROFILE_NAMES[profile]}`;
  return `Llegué a ${clean.score} puntos en ${GAME_NAMES[gameId]} y alcancé el nivel ${clean.level} 😎 ${characters}. ¡Este es mi récord, Dante!`;
}
function getShareURL(gameId, record, profile = 'dante') {
  return `https://wa.me/?text=${encodeURIComponent(getShareMessage(gameId, record, profile))}`;
}
function getLevelConfig(level) {
  const n = Math.max(1, integer(level, 1));
  return { level: n, target: n * 10, mapSize: n <= 3 ? 8 : n <= 5 ? 10 : 12 };
}



// Original, small chiptune arrangements for this gift. No recordings or samples.
const REST = null;
const MELODY = [
  [72, REST, 76, 79, REST, 76, 74, REST],
  [72, 74, 76, REST, 79, REST, 77, 76],
  [74, REST, 77, 76, REST, 72, 69, REST],
  [71, 74, REST, 79, 77, REST, 74, REST],
  [76, REST, 79, 81, REST, 79, 76, REST],
  [77, 76, 74, REST, 72, REST, 74, 76],
  [74, REST, 72, 69, REST, 72, 74, REST],
  [71, REST, 74, 77, 76, 74, 72, REST],
  [79, REST, 76, 74, 72, REST, 76, REST],
  [81, 79, REST, 76, REST, 74, 72, REST],
  [77, REST, 76, 72, 74, REST, 77, REST],
  [79, 77, 74, REST, 71, REST, 74, 76],
  [76, 79, REST, 81, 79, REST, 76, 74],
  [77, REST, 76, 74, REST, 72, 69, REST],
  [72, 74, 76, REST, 77, 76, 74, REST],
  [71, REST, 74, 77, REST, 74, 72, REST],
];

// A slower answering melody leaves room for the spa's brush, air and pops.
const SPA_MELODY = [
  [76, REST, 79, REST, 76, REST, 74, REST],
  [72, REST, REST, 76, REST, 74, 72, REST],
  [69, REST, 72, REST, 76, REST, 72, REST],
  [71, REST, REST, 74, REST, 72, 71, REST],
  [76, REST, 79, REST, 81, REST, 79, REST],
  [77, REST, REST, 76, REST, 72, 74, REST],
  [76, REST, 72, REST, 69, REST, 72, REST],
  [74, REST, REST, 71, REST, 74, 72, REST],
  [79, REST, 76, REST, 74, REST, 72, REST],
  [76, REST, REST, 81, REST, 79, 76, REST],
  [77, REST, 76, REST, 72, REST, 69, REST],
  [74, REST, REST, 79, REST, 77, 74, REST],
  [76, REST, 72, REST, 69, REST, 72, REST],
  [77, REST, REST, 76, REST, 74, 72, REST],
  [74, REST, 71, REST, 74, REST, 77, REST],
  [76, REST, REST, 74, REST, 72, REST, REST],
];

// Four warm diatonic colors, expressed as bass note plus chord tones.
const HARMONY = [
  { bass: 48, chord: [60, 64, 67] }, // C
  { bass: 45, chord: [57, 60, 64] }, // Am
  { bass: 41, chord: [57, 60, 65] }, // F
  { bass: 43, chord: [59, 62, 67] }, // G
];
const PROGRESSION = [0, 1, 2, 3, 0, 2, 1, 3, 0, 1, 2, 3, 1, 2, 3, 0];

const MUSIC_SCENES = Object.freeze({
  home: Object.freeze({ name: 'Un lugarcito', bpm: 84, transpose: 0, lead: 'triangle', pulse: 0, softness: 1 }),
  grab: Object.freeze({ name: 'Pasitos y pavadas', bpm: 112, transpose: 2, lead: 'square', pulse: 1, softness: 0.84 }),
  shoot: Object.freeze({ name: '¿Dónde se metió?', bpm: 120, transpose: 2, lead: 'triangle', pulse: 1, softness: 0.9 }),
  buddy: Object.freeze({ name: 'Dante de resorte', bpm: 102, transpose: -2, lead: 'square', pulse: 1, softness: 0.85 }),
  cats: Object.freeze({ name: 'Siesta entre mimos', bpm: 72, transpose: -5, lead: 'sine', pulse: 0, softness: 0.76 }),
  platform: Object.freeze({ name: 'Un salto más', bpm: 116, transpose: 5, lead: 'square', pulse: 1, softness: 0.82 }),
  spa: Object.freeze({ name: 'Un mimo más', bpm: 76, transpose: 0, lead: 'triangle', pulse: 0, softness: 0.62 }),
});

const frequency = midi => 440 * 2 ** ((midi - 69) / 12);

/** One lazily created music context, independent of each game's sound effects. */
function createMusic({ muted = false, onStateChange = () => {} } = {}) {
  let context = null;
  let master = null;
  let filter = null;
  let scene = 'home';
  let wanted = false;
  let unlocked = false;
  let playing = false;
  let disposed = false;
  let supported = Boolean(globalThis.AudioContext || globalThis.webkitAudioContext);
  let timer = null;
  let suspendTimer = null;
  let step = 0;
  let nextAt = 0;
  let generation = 0;
  let starting = false;
  const voices = new Set();
  const hidden = () => typeof document !== 'undefined' && document.hidden;
  const enabled = () => !disposed && supported && unlocked && !muted && wanted && !hidden();

  function getState() {
    return { scene, muted, unlocked, playing, supported, bpm: MUSIC_SCENES[scene].bpm, bars: 16 };
  }

  function announce() {
    try { onStateChange(getState()); } catch { /* Interface errors cannot stop audio cleanup. */ }
  }

  function createContext() {
    if (context || disposed || !supported) return Boolean(context);
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    try {
      context = new Context({ latencyHint: 'interactive' });
      filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2450;
      filter.Q.value = 0.45;
      master = context.createGain();
      master.gain.value = 0;
      filter.connect(master);
      master.connect(context.destination);
      context.addEventListener?.('statechange', () => {
        if (!disposed && context.state === 'interrupted') stopTransport();
      });
      return true;
    } catch {
      supported = false;
      announce();
      return false;
    }
  }

  function cleanVoice(voice) {
    voices.delete(voice);
    try { voice.oscillator.disconnect(); voice.gain.disconnect(); } catch { }
  }

  function note(midi, start, duration, volume, type = 'triangle', detune = 0) {
    if (!context || voices.size >= 32) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const end = start + duration;
    const attack = Math.min(0.018, duration * 0.15);
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency(midi), start);
    oscillator.detune.value = detune;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.setValueAtTime(volume * 0.75, start + Math.max(attack, duration * 0.55));
    gain.gain.linearRampToValueAtTime(0, end);
    oscillator.connect(gain);
    gain.connect(filter);
    const voice = { oscillator, gain };
    voices.add(voice);
    oscillator.onended = () => cleanVoice(voice);
    oscillator.start(start);
    oscillator.stop(end + 0.015);
  }

  function softBeat(start, strong) {
    if (!context || voices.size >= 30) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(strong ? 135 : 340, start);
    oscillator.frequency.exponentialRampToValueAtTime(strong ? 62 : 210, start + 0.055);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(strong ? 0.065 : 0.017, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.085);
    oscillator.connect(gain);
    gain.connect(filter);
    const voice = { oscillator, gain };
    voices.add(voice);
    oscillator.onended = () => cleanVoice(voice);
    oscillator.start(start);
    oscillator.stop(start + 0.1);
  }

  function scheduleStep(index, start) {
    const theme = MUSIC_SCENES[scene];
    const bar = Math.floor(index / 8) % 16;
    const beat = index % 8;
    const eighth = 30 / theme.bpm;
    const chord = HARMONY[PROGRESSION[bar]];
    const calm = scene === 'cats' || scene === 'spa';
    let lead = (scene === 'spa' ? SPA_MELODY : MELODY)[bar][beat];
    // The cat variation leaves more air, with a different answering phrase.
    if (scene === 'cats' && beat === 3 && bar % 2 === 0) lead = REST;
    if (scene === 'cats' && beat === 7 && bar % 4 === 1) lead = chord.chord[1] + 12;
    if (scene === 'shoot' && beat === 7 && bar % 2 === 0) lead = chord.chord[2] + 12;
    if (lead !== REST) {
      const level = theme.lead === 'square' ? 0.035 : 0.095;
      const length = eighth * (calm ? 1.32 : scene === 'buddy' ? 0.66 : 0.88);
      note(lead + theme.transpose, start, length, level * theme.softness, theme.lead);
    }

    if (beat === 0 || beat === 4) {
      const bass = chord.bass + theme.transpose + (beat === 4 && theme.pulse ? 7 : 0);
      note(bass, start, eighth * (calm ? 3.3 : 1.5), 0.085 * theme.softness, 'triangle');
    } else if (theme.pulse && (beat === 2 || beat === 6)) {
      note(chord.bass + 12 + theme.transpose, start, eighth * 0.8, 0.038, 'triangle');
    }

    // Soft staggered chords avoid a hard attack beneath the melody.
    if (beat === 0 || (beat === 4 && theme.pulse)) {
      const length = eighth * (theme.pulse ? 3.1 : 6.5);
      for (let tone = 0; tone < chord.chord.length; tone++) {
        note(chord.chord[tone] + theme.transpose, start + tone * 0.018, length,
          0.023 * theme.softness, 'sine', tone === 1 ? 2 : -1);
      }
    }
    if (theme.pulse && beat % 2 === 0) softBeat(start, beat === 0 || beat === 4);
  }

  function tick() {
    if (!playing || !enabled() || context?.state !== 'running') return;
    // If a page was throttled, skip stale notes instead of playing a backlog.
    if (nextAt < context.currentTime - 0.08) nextAt = context.currentTime + 0.04;
    while (nextAt < context.currentTime + 0.16) {
      scheduleStep(step, nextAt);
      nextAt += 30 / MUSIC_SCENES[scene].bpm;
      step = (step + 1) % 128;
    }
  }

  function stopTransport({ suspend = true } = {}) {
    generation += 1;
    starting = false;
    clearInterval(timer);
    timer = null;
    clearTimeout(suspendTimer);
    suspendTimer = null;
    const wasPlaying = playing;
    playing = false;
    if (context) {
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 0.035);
      for (const voice of voices) {
        try {
          voice.gain.gain.cancelScheduledValues(now);
          voice.gain.gain.setValueAtTime(voice.gain.gain.value, now);
          voice.gain.gain.linearRampToValueAtTime(0, now + 0.025);
          voice.oscillator.stop(now + 0.03);
        } catch { cleanVoice(voice); }
      }
      if (suspend && context.state === 'running') {
        suspendTimer = setTimeout(() => {
          if (!enabled() && !disposed && context?.state === 'running') context.suspend().catch(() => {});
        }, 50);
      }
    }
    if (wasPlaying) announce();
  }

  function sync() {
    if (!enabled() || !context) { stopTransport(); return; }
    if (playing || starting) return;
    clearTimeout(suspendTimer);
    suspendTimer = null;
    const token = ++generation;
    starting = true;
    const ready = context.state === 'running' ? Promise.resolve() : context.resume();
    ready.then(() => {
      if (disposed || token !== generation || !enabled() || context.state !== 'running') return;
      starting = false;
      playing = true;
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(0, now);
      master.gain.linearRampToValueAtTime(0.2, now + 0.18);
      filter.frequency.setTargetAtTime(scene === 'cats' || scene === 'spa' ? 1700 : 2450, now, 0.1);
      nextAt = now + 0.06;
      tick();
      timer = setInterval(tick, 25);
      announce();
    }).catch(() => { starting = false; playing = false; announce(); });
  }

  function unlock() {
    if (disposed) return;
    unlocked = true;
    if (!muted) createContext();
    sync();
    announce();
  }

  function play(nextScene = scene) {
    const safeScene = Object.hasOwn(MUSIC_SCENES, nextScene) ? nextScene : 'home';
    if (safeScene !== scene) {
      stopTransport({ suspend: false });
      scene = safeScene;
      step = 0;
    }
    wanted = true;
    sync();
  }

  function pause() { wanted = false; stopTransport(); }

  function setMuted(value) {
    muted = Boolean(value);
    // setMuted never creates a context: an explicit gesture calls unlock().
    sync();
    announce();
  }

  function onVisibilityChange() { sync(); }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibilityChange);

  function dispose() {
    if (disposed) return;
    stopTransport({ suspend: false });
    disposed = true;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibilityChange);
    clearTimeout(suspendTimer);
    for (const voice of voices) cleanVoice(voice);
    try { filter?.disconnect(); master?.disconnect(); } catch { }
    context?.close().catch(() => {});
    context = null;
  }

  return { unlock, play, pause, setMuted, getState, dispose };
}


// Native fullscreen for the game only. The layout fallback remains available
// on browsers that do not expose element fullscreen.
function createGameFullscreen({ element, button, onLayout = () => {}, onExit = () => {}, onUnavailable = () => {} }) {
  const doc = element.ownerDocument || document;
  let mode = 'off', wanted = false, pending = false, disposed = false, generation = 0, suppressExit = false;
  const activeElement = () => doc.fullscreenElement || doc.webkitFullscreenElement || null;
  const request = element.requestFullscreen || element.webkitRequestFullscreen;
  const nativeExit = async () => {
    const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
    if (exit) await exit.call(doc);
  };
  function render() {
    const active = mode !== 'off';
    element.dataset.fullscreen = mode;
    button.disabled = pending;
    button.setAttribute('aria-pressed', String(active));
    const label = mode === 'native' ? 'Salir de pantalla completa' : mode === 'fallback' ? 'Salir de vista ampliada' : 'Pantalla completa';
    button.setAttribute('aria-label', label);
    button.title = `${label} · F`;
    onLayout(active, mode === 'native');
  }
  function sync() {
    if (disposed) return;
    const native = activeElement() === element;
    const previouslyNative = mode === 'native';
    if (native && !wanted) { void nativeExit().catch(() => {}); return; }
    if (native) mode = 'native';
    else if (previouslyNative) { mode = 'off'; wanted = false; }
    render();
    if (previouslyNative && !native) {
      const shouldPause = !suppressExit;
      suppressExit = false;
      if (shouldPause) onExit();
    }
  }
  async function enter() {
    if (disposed || pending || mode === 'native') return;
    wanted = true; suppressExit = false;
    const token = ++generation;
    if (!request) {
      mode = 'fallback'; render();
      onUnavailable('Este navegador no permite pantalla completa para juegos. Activé la vista ampliada.');
      return;
    }
    pending = true; render();
    try {
      // Must stay in the original click handler's user activation.
      const result = element.requestFullscreen
        ? request.call(element, { navigationUI: 'hide' })
        : request.call(element);
      await result;
      if (disposed || token !== generation || !wanted) {
        if (activeElement() === element) await nativeExit();
        return;
      }
      sync();
    } catch {
      if (!disposed && token === generation && wanted) {
        mode = 'fallback'; render();
        onUnavailable('No se pudo activar la pantalla completa. Quedó la vista ampliada; podés salir y volver a intentarlo.');
      }
    } finally {
      pending = false;
      if (!disposed) render();
    }
  }
  async function exit() {
    if (disposed) return;
    ++generation; wanted = false; suppressExit = true;
    try {
      if (activeElement() === element) await nativeExit();
      if (disposed) return;
      mode = 'off'; render();
    } catch {
      if (disposed) return;
      suppressExit = false;
      if (activeElement() === element) { wanted = true; mode = 'native'; render(); onUnavailable('Presioná Escape para salir de pantalla completa.'); }
    }
  }
  function toggle() { return mode !== 'off' ? exit() : enter(); }
  function destroy() {
    if (disposed) return;
    void exit(); disposed = true; ++generation;
    doc.removeEventListener('fullscreenchange', sync);
    doc.removeEventListener('webkitfullscreenchange', sync);
  }
  doc.addEventListener('fullscreenchange', sync);
  doc.addEventListener('webkitfullscreenchange', sync);
  render();
  return { toggle, exit, getState: () => ({ mode, pending }), destroy };
}



const $ = (selector) => document.querySelector(selector);
const homeView = $('#home-view');
const gameView = $('#game-view');
const gameMount = $('#game-mount');
const gameOverlay = $('#game-overlay');
const overlayTitle = $('#overlay-title');
const overlayDescription = $('#overlay-description');
const overlayEyebrow = $('#overlay-eyebrow');
const overlayFace = $('#overlay-face');
const controlsGuide = $('#game-controls-guide');
const progression = $('#game-progression');
const startButton = $('#start-button');
const pauseButton = $('#pause-button');
const restartButton = $('#restart-button');
const expandButton = $('#expand-button');
const soundButton = $('#sound-button');
const shareLink = $('#share-link');
const overlayExit = $('#overlay-exit');
const toast = $('#game-toast');
const photoDialog = $('#photo-dialog');
const profileDialog = $('#profile-dialog');

const gameCopy = {
  grab: {
    title: GAME_NAMES.grab,
    tagline: 'Buscá a Dante y agarralo del jean.',
    description: 'Encontrá a los Dantes de espaldas y agarrales el jean. Acercate, apuntá con la mano y hacé clic. Ellos van a intentar escaparse.',
    face: 'face-smile',
    progress: 'AGARRADOS',
    desktop: '<kbd>WASD</kbd> moverte · mouse mirar · clic agarrar · <kbd>Espacio</kbd> saltar dos veces.',
    mobile: 'Joystick para moverte, arrastrá la pantalla para mirar y usá los botones para agarrar y saltar.',
    progression: 'Nivel 1: 10. Nivel 2: 20. Nivel 3: 30… Mapas de 8×8 al empezar, 10×10 desde el nivel 4 y 12×12 desde el 6. Nuevos caminos y alturas en cada ronda.',
    helper: 'En compu, hacé clic en el escenario para mirar con el mouse. Esc para pausar.'
  },
  shoot: {
    title: GAME_NAMES.shoot,
    tagline: 'Se esconden, hacen ruido y se creen muy vivos.',
    description: 'Buscá a los Dantes escondidos. Algunos aguantan dos o tres tiros. Juntá munición y escuchá dónde están: ellos nunca te hacen daño.',
    face: 'face-surprise',
    progress: 'ENCONTRADOS',
    desktop: '<kbd>WASD</kbd> moverte · mouse apuntar · clic disparar · <kbd>Espacio</kbd> saltar dos veces.',
    mobile: 'Joystick para moverte, arrastrá la pantalla para apuntar y usá los botones de disparo y salto.',
    progression: 'Sumás 10 objetivos por nivel. Empezás en un mapa de 8×8, que crece a 10×10 y después a 12×12. Caminos y plataformas nuevos en cada ronda.',
    helper: 'Buscá munición en el mapa. En compu, clic en el escenario para mirar y Esc para pausar.'
  },
  buddy: {
    title: GAME_NAMES.buddy,
    tagline: 'Herramientas, lanzamientos y combos.',
    description: 'Agarrá a Dante de una mano, un pie o la cabeza y lanzalo por el cuarto. Probá las herramientas, encadená rebotes y sumá puntos para desbloquear nuevos inventos.',
    face: 'face-silly',
    progress: 'PUNTOS',
    desktop: 'Elegí una herramienta al costado. Con la mano, arrastrá una parte del muñeco y soltala para lanzarlo.',
    mobile: 'Elegí una herramienta y tocá el escenario. Con la mano, mantené el dedo sobre Dante, arrastrá y soltá.',
    progression: '10 puntos, después 20, 30… Nuevas herramientas, escenarios y combos. El muñeco siempre se recupera para seguir haciendo pavadas.',
    helper: 'Probá distintas herramientas y encadená los rebotes. La mano te permite agarrar y lanzar a Dante.'
  },
  cats: {
    title: GAME_NAMES.cats,
    tagline: 'Los gatitos que nos cruzamos cuando caminamos.',
    description: 'Recorré el barrio y tocá un gatito para acercarte. Después de 8 mimos vuelve a descansar y vos seguís el paseo. Juntá un ovillo de cariño para darle 8 mimos extra.',
    face: 'cat-face',
    progress: 'MIMOS',
    desktop: '<kbd>WASD</kbd> o flechas para caminar. Clic en un gatito para acercarte; <kbd>Enter</kbd> para saludar al más cercano.',
    mobile: 'Tocá el mapa para caminar y un gatito para acercarte. En el encuentro, elegí mano, cepillo, juguete o snack.',
    progression: 'Cada gato acepta 8 cuidados, o 16 si usás un ovillo. Los puntos se conservan al volver al mapa. Metas de 10, 20, 30… y nuevos barrios para seguir paseando.',
    helper: 'Buscá gatos y ovillos por el barrio. Usá un ovillo durante el encuentro para extender los mimos.'
  },
  spa: {
    title: GAME_NAMES.spa,
    tagline: 'Dos granitos, una mascarilla y una nariz para dejar impecable.',
    description: 'Primero sacale dos granitos de la cara a Dante. Después aplicá la mascarilla negra en la nariz, ventilala, saltá los 10 minutos y despegala. Terminá con la herramienta y con los dedos.',
    face: 'spa-face',
    progress: 'PUNTOS',
    desktop: 'Mantené el clic para apretar y arrastrá para pintar y despegar. También podés usar los botones de cada paso con <kbd>Tab</kbd>, <kbd>Enter</kbd> o <kbd>Espacio</kbd>.',
    mobile: 'Tocá y mantené sobre los granitos. Deslizá el dedo para aplicar la mascarilla y después arrancarla. Cada paso muestra su herramienta.',
    progression: 'Cada limpieza completa suma 10 puntos. Las metas suben a 10, 20, 30… y aparecen nuevos puntitos para seguir jugando. El botón «Saltar 10 minutos» seca la mascarilla sin esperar.',
    helper: 'Seguí los pasos de arriba. Jugás con las manos de Ella y la cara siempre es Dante.'
  },
  platform: {
    title: GAME_NAMES.platform,
    tagline: 'Los dos juntos, cada uno con su poder.',
    description: 'Recorran las plataformas juntos, junten corazones y lleguen al portal. El que elegís va adelante y el otro lo sigue. Podés cambiar entre el doble salto de Dante y la fuerza de Ella durante la partida.',
    face: 'face-smile',
    progress: 'CORAZONES',
    desktop: '<kbd>A D</kbd> o flechas para moverte · <kbd>Espacio</kbd> saltar · <kbd>E</kbd> cambiar quién va adelante · <kbd>X</kbd> usar el poder.',
    mobile: 'Usá las flechas para caminar, Salto para saltar, el botón de poder para tu habilidad y Cambiar para intercambiar personajes.',
    progression: 'Juntá 10 corazones, después 20, 30… El portal te lleva a otro recorrido generado. Si caés, volvés al último punto de control y conservás los corazones.',
    helper: 'E cambia quién va adelante. Dante tiene doble salto; Ella rompe muros y mueve cajas con X. Los banderines guardan su lugar.'
  }
};

let currentMode = null;
let currentGame = null;
let status = 'home';
let session = 0;
let toastTimer = null;
let expanded = false;
let currentState = { level: 1, pointsInLevel: 0, target: 10, total: 0, ammo: 0, mapSize: getLevelConfig(1).mapSize };
let recordAtStart = 0;
let lastSaved = { total: -1, level: -1 };
let muted = false;
try { muted = localStorage.getItem('rinconcito-muted') === 'true'; } catch { }
let musicMuted = false;
try { musicMuted = localStorage.getItem('rinconcito-music-muted-v1') === 'true'; } catch { }
const music = createMusic({ muted: musicMuted, onStateChange: updateMusicButtons });
let selectedProfile = null;
let profileWasPlaying = false;
let profileStartsGame = false;
let lastPhotoTrigger = null;
try {
  const saved = localStorage.getItem('rinconcito-profile-v1');
  if (saved === 'dante' || saved === 'ella') selectedProfile = saved;
} catch { }
const usesElla = mode => mode === 'grab' || mode === 'spa';
// A duo run keeps its initial record owner while the on-screen lead can change.
const profileId = () => usesElla(currentMode) ? 'ella' : selectedProfile || 'dante';
const activeProfileId = () => currentMode === 'platform' && currentState.started === true && ['dante', 'ella'].includes(currentState.profile) ? currentState.profile : profileId();
const profileName = () => activeProfileId() === 'ella' ? 'Ella' : 'Dante';

function updatePlatformHelper() {
  if (currentMode !== 'platform') return;
  const ella = activeProfileId() === 'ella';
  $('#game-helper').textContent = `${ella ? 'Ella va adelante · Dante la sigue.' : 'Dante va adelante · Ella lo sigue.'} E para cambiar. ${ella ? 'X para romper muros o mover cajas.' : 'Volvé a saltar en el aire para llegar más alto.'}`;
}

function integer(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : fallback;
}

function displayNumber(value) {
  return integer(value).toLocaleString('es-UY');
}

function updateRecordCards() {
  document.querySelectorAll('[data-record-label]').forEach((element) => {
    const gameId = element.dataset.recordLabel;
    const record = getRecord(gameId, usesElla(gameId) ? 'ella' : profileId());
    element.textContent = record.score > 0
      ? `Tu récord: ${displayNumber(record.score)} · nivel ${record.level}`
      : 'Tu primer récord te espera';
  });
}

function updateShareLink() {
  if (!currentMode) return;
  const record = getRecord(currentMode, profileId());
  shareLink.href = getShareURL(currentMode, record, profileId());
  const unit = currentMode === 'cats' ? (record.score === 1 ? 'mimo' : 'mimos') : (record.score === 1 ? 'punto' : 'puntos');
  shareLink.setAttribute('aria-label', `Compartir mi récord de ${record.score} ${unit} en ${GAME_NAMES[currentMode]} por WhatsApp y elegir el chat`);
}

function saveProgress() {
  if (!currentMode) return;
  if (lastSaved.total !== currentState.total || lastSaved.level !== currentState.level) {
    const record = recordResult(currentMode, currentState, profileId());
    lastSaved = { total: currentState.total, level: currentState.level };
    $('#hud-record').textContent = displayNumber(record.score);
    updateRecordCards();
    updateShareLink();
  }
}

function updateGameState(next = {}) {
  if (!currentMode) return;
  const previousLead = activeProfileId();
  currentState = {
    ...currentState,
    ...next,
    level: Math.max(1, integer(next.level, currentState.level)),
    pointsInLevel: integer(next.pointsInLevel, currentState.pointsInLevel),
    target: Math.max(1, integer(next.target, currentState.target)),
    total: integer(next.total, currentState.total)
  };
  $('#hud-level').textContent = displayNumber(currentState.level);
  $('#hud-points').textContent = displayNumber(currentState.pointsInLevel);
  $('#hud-target').textContent = displayNumber(currentState.target);
  $('#hud-total').textContent = displayNumber(currentState.total);
  $('#hud-ammo').textContent = currentState.ammo == null ? '—' : displayNumber(currentState.ammo);
  $('#hud-progress-fill').style.width = `${Math.min(100, currentState.pointsInLevel / currentState.target * 100)}%`;
  if (currentMode === 'platform' && previousLead !== activeProfileId()) {
    updateProfileUI();
    updatePlatformHelper();
  }
  saveProgress();
  if (next.paused === true && next.started !== false && status === 'playing') showPause();
}

function setStartButton(label, icon = 'play') {
  startButton.replaceChildren(document.createTextNode(label + ' '));
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#icon-${icon}`);
  svg.append(use);
  startButton.append(svg);
}

function setPauseButton(paused) {
  pauseButton.setAttribute('aria-label', paused ? 'Continuar partida' : 'Pausar partida');
  pauseButton.title = paused ? 'Continuar' : 'Pausar';
  pauseButton.querySelector('use').setAttribute('href', paused ? '#icon-play' : '#icon-pause');
}

function setSoundButton() {
  soundButton.setAttribute('aria-pressed', String(muted));
  soundButton.setAttribute('aria-label', muted ? 'Activar efectos' : 'Silenciar efectos');
  soundButton.title = muted ? 'Activar efectos' : 'Silenciar efectos';
  soundButton.classList.toggle('is-muted', muted);
}

function updateMusicButtons() {
  const state = music.getState();
  const label = !state.supported ? 'Música no disponible en este navegador'
    : musicMuted ? 'Activar música' : !state.unlocked ? 'Escuchar música' : 'Silenciar música';
  document.querySelectorAll('[data-music-toggle]').forEach((button) => {
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', String(!musicMuted && state.unlocked));
    button.title = label;
    button.disabled = !state.supported;
    button.classList.toggle('is-muted', musicMuted);
    button.classList.toggle('is-playing', state.playing);
  });
}

function syncMusic() {
  if (!document.hidden && !profileDialog.open && (status === 'home' || status === 'playing')) {
    music.play(currentMode || 'home');
  } else music.pause();
}

function unlockMusic() {
  music.unlock();
  syncMusic();
}

function toggleMusic() {
  // A returning visitor can start the opted-in music with the first tap.
  if (!music.getState().unlocked && !musicMuted) { unlockMusic(); return; }
  musicMuted = !musicMuted;
  music.setMuted(musicMuted);
  if (!musicMuted) music.unlock();
  try { localStorage.setItem('rinconcito-music-muted-v1', String(musicMuted)); } catch { }
  syncMusic();
  updateMusicButtons();
}

function setGameOverlayVisible(visible) {
  gameOverlay.hidden = !visible;
  gameMount.inert = visible;
  if (visible) gameOverlay.scrollTop = 0;
}

function focusGameSurface() {
  if (status !== 'playing') return;
  const surface = gameMount.querySelector('canvas') || gameMount;
  surface.focus({ preventScroll: true });
}

function focusOverlay(element = overlayTitle) {
  if (document.hidden || profileDialog.open || photoDialog.open || gameOverlay.hidden) return;
  element.focus({ preventScroll: true });
}

function showToast(message) {
  if (!message || !currentMode) return;
  clearTimeout(toastTimer);
  toast.textContent = typeof message === 'string' ? message : String(message.message || message.text || '¡Bien ahí!');
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2900);
}

function setExpanded(value) {
  expanded = Boolean(value);
  document.body.classList.toggle('game-expanded', expanded);
  document.querySelectorAll('.sidebar, .topbar, .site-footer, .skip-link').forEach((element) => { element.inert = expanded; });
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}

const gameFullscreen = createGameFullscreen({
  element: gameView,
  button: expandButton,
  onLayout: (value, native) => {
    setExpanded(value);
    document.body.classList.toggle('game-fullscreen', native);
  },
  onExit: () => pauseGame(),
  onUnavailable: showToast
});

function destroyGame() {
  void gameFullscreen.exit();
  music.pause();
  session += 1;
  clearTimeout(toastTimer);
  toast.hidden = true;
  saveProgress();
  if (currentGame) {
    try { currentGame.destroy(); } catch (error) { console.error('No se pudo cerrar la partida:', error); }
  }
  currentGame = null;
  currentMode = null;
  gameMount.replaceChildren();
  pauseButton.disabled = true;
  restartButton.disabled = true;
  setExpanded(false);
}

function setNav(route) {
  const active = ['grab', 'shoot', 'buddy', 'cats', 'platform', 'spa', 'recuerdos', 'carta'].includes(route) ? route : 'inicio';
  document.querySelectorAll('.nav-link[data-route]').forEach((link) => {
    const selected = link.dataset.route === active;
    link.classList.toggle('is-active', selected);
    if (selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function scrollToSection(id, smooth = true) {
  requestAnimationFrame(() => {
    const target = document.getElementById(id);
    if (id === 'inicio' || !target) {
      window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'instant' });
    } else {
      target.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'start' });
    }
  });
}

function closeProfilePickerForNavigation() {
  profileWasPlaying = false;
  profileStartsGame = false;
  if (profileDialog.open) profileDialog.close();
}

function showHome(section = 'inicio', smooth = true) {
  closeProfilePickerForNavigation();
  if (currentMode) destroyGame();
  status = 'home';
  homeView.hidden = false;
  gameView.hidden = true;
  document.title = 'Con amor para vos ♡';
  updateProfileUI();
  updateRecordCards();
  setNav(section);
  scrollToSection(section, smooth);
  syncMusic();
}

function showIntro(mode) {
  const copy = gameCopy[mode];
  status = 'intro';
  music.pause();
  setGameOverlayVisible(true);
  gameOverlay.classList.remove('is-paused');
  overlayEyebrow.textContent = usesElla(mode) ? 'JUGÁS COMO ELLA' : 'ELEGÍ TU PERSONAJE AL EMPEZAR';
  overlayTitle.textContent = copy.title;
  overlayDescription.textContent = copy.description;
  overlayFace.className = `overlay-face mini-face ${copy.face}`;
  const desktop = !selectedProfile || profileId() === 'ella' ? copy.desktop.replace('saltar dos veces.', 'saltar.') : copy.desktop;
  let ability;
  if (mode === 'spa') ability = 'Sus manos, la mascarilla y las herramientas para cuidar la cara de Dante.';
  else if (mode === 'grab') ability = 'Salto simple y un 25 % más de alcance para agarrar a Dante.';
  else if (mode === 'platform') ability = profileId() === 'ella'
    ? 'Ella va adelante y Dante la sigue. X usa su fuerza; E pone a Dante adelante para usar el doble salto.'
    : 'Dante va adelante y Ella lo sigue. Volvé a tocar Salto en el aire. E pone a Ella adelante para usar su fuerza.';
  else if (mode === 'cats') ability = 'Tu propia mano para acariciar. Acá sólo se suman mimos.';
  else if (mode === 'buddy') ability = profileId() === 'ella' ? 'Doble fuerza. El muñeco siempre es Dante.' : 'Fuerza normal. El muñeco siempre es Dante.';
  else ability = profileId() === 'ella'
    ? 'Salto simple, doble fuerza y más alcance. Un traguito de Coca o Nix y seguimos.'
    : 'Doble salto y fuerza normal. Un traguito de Coca o Nix y seguimos.';
  if (!selectedProfile && !usesElla(mode)) ability = mode === 'platform' ? 'Elegís quién empieza adelante. El otro te sigue y podés intercambiarlos con E: Dante tiene doble salto y Ella tiene fuerza.' : mode === 'cats' ? 'Cada personaje usa su propia mano para cuidar a los michis.' : mode === 'buddy' ? 'Ella tiene doble fuerza; Dante, fuerza normal. Elegís al tocar A jugar.' : 'Dante tiene doble salto; Ella, más fuerza. Elegís al tocar A jugar.';
  controlsGuide.innerHTML = `<div class="control-row"><span class="control-device">COMPU</span><span>${desktop} <kbd>F</kbd> pantalla completa.</span></div><div class="control-row"><span class="control-device">CELU</span><span>${copy.mobile}</span></div><div class="control-row"><span class="control-device">${selectedProfile || usesElla(mode) ? profileName().toUpperCase() : 'PERSONAJES'}</span><span>${ability}</span></div>`;
  controlsGuide.hidden = false;
  progression.textContent = copy.progression;
  progression.hidden = false;
  shareLink.hidden = true;
  overlayExit.hidden = true;
  startButton.disabled = false;
  setStartButton('A jugar');
  setPauseButton(false);
  const helper = mode === 'platform' && selectedProfile
    ? profileId() === 'ella' ? 'Dante te sigue. Usá X para romper muros y E para intercambiarse.' : 'Ella te sigue. Volvé a saltar en el aire y usá E para intercambiarse.'
    : copy.helper;
  $('#game-helper').textContent = selectedProfile || usesElla(mode) ? `${profileName()} · ${helper}` : helper;
  updateShareLink();
  focusOverlay();
}

function openGame(mode) {
  if (currentMode === mode) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  closeProfilePickerForNavigation();
  destroyGame();
  currentMode = mode;
  lastSaved = { total: -1, level: -1 };
  currentState = { level: 1, pointsInLevel: 0, target: 10, total: 0, ammo: 0, mapSize: getLevelConfig(1).mapSize };
  updateProfileUI();
  recordAtStart = getRecord(mode, profileId()).score;
  homeView.hidden = true;
  gameView.hidden = false;
  gameView.dataset.mode = mode;
  $('#game-title').textContent = gameCopy[mode].title;
  $('#game-tagline').textContent = gameCopy[mode].tagline;
  const headingFace = gameView.querySelector('.game-heading-face');
  headingFace.className = `game-heading-face mini-face ${gameCopy[mode].face}`;
  $('#hud-progress-label').textContent = gameCopy[mode].progress;
  $('#hud-ammo-wrap').hidden = mode !== 'shoot';
  $('#hud-record').textContent = displayNumber(getRecord(mode, profileId()).score);
  document.title = `${GAME_NAMES[mode]} · Con amor para vos`;
  updateGameState(currentState);
  showIntro(mode);
  setNav(mode);
  window.scrollTo({ top: 0, behavior: 'instant' });
  return prepareGame();
}

function showGameError(error) {
  console.error('No se pudo abrir el juego:', error);
  status = 'error';
  music.pause();
  setGameOverlayVisible(true);
  gameOverlay.classList.remove('is-paused');
  overlayEyebrow.textContent = 'DANTE SE TROPEZÓ';
  overlayTitle.textContent = 'Probamos de nuevo.';
  overlayDescription.textContent = `No se pudo abrir esta partida. ${error?.message ? 'Detalle: ' + String(error.message).slice(0, 180) + '. ' : ''}Tocá el botón para intentarlo otra vez.`;
  controlsGuide.hidden = true;
  progression.hidden = true;
  shareLink.hidden = true;
  overlayExit.hidden = false;
  startButton.disabled = false;
  pauseButton.disabled = true;
  restartButton.disabled = true;
  setStartButton('Volver a intentar', 'restart');
  focusOverlay();
}

async function prepareGame() {
  if (!currentMode) return;
  const mode = currentMode;
  const token = ++session;
  startButton.disabled = true;
  setStartButton(mode === 'cats' ? 'Preparando a los michis…' : 'Preparando a Dante…');
  recordAtStart = getRecord(mode, profileId()).score;
  try {
    if (currentGame) currentGame.destroy();
    currentGame = null;
    gameMount.replaceChildren();
    const options = {
      mode,
      profile: profileId(),
      externalUI: true,
      onUpdate: (state) => { if (token === session && currentMode === mode) updateGameState(state); },
      onToast: (message) => { if (token === session && currentMode === mode) showToast(message); }
    };
    const module = mode === 'spa' ? await import('./js/nose-spa.js?v=20261219-j') : mode === 'platform' ? await import('./js/platformer.js?v=20261219-j') : mode === 'buddy' ? await import('./js/buddy.js?v=20261219-j') : mode === 'cats' ? await import('./js/cats-walk.js?v=20261219-j') : await import('./js/arena.js?v=20261219-j');
    if (token !== session || currentMode !== mode) return;
    const factory = mode === 'spa' ? module.createNoseSpaGame : mode === 'platform' ? module.createPlatformerGame : mode === 'buddy' ? module.createBuddyGame : mode === 'cats' ? module.createCatsGame : module.createArenaGame;
    const handle = await factory(gameMount, options);
    if (token !== session || currentMode !== mode) {
      handle?.destroy();
      return;
    }
    currentGame = handle;
    currentGame.pause();
    if (typeof currentGame.setMuted === 'function') currentGame.setMuted(muted);
    startButton.disabled = false;
    setStartButton('A jugar');
    setPauseButton(false);
    if (typeof currentGame.getState === 'function') updateGameState(currentGame.getState());
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    return handle;
  } catch (error) {
    if (token === session && currentMode === mode) showGameError(error);
  }
}

function startGame() {
  if (!currentMode) return;
  if (status === 'paused') { resumeGame(); return; }
  if (!currentGame) {
    showIntro(currentMode);
    prepareGame();
    return;
  }
  if (usesElla(currentMode)) playPreparedGame();
  else openProfilePicker(true);
}

function playPreparedGame() {
  if (!currentMode || !currentGame || (!selectedProfile && !usesElla(currentMode))) return;
  status = 'playing';
  unlockMusic();
  setGameOverlayVisible(false);
  pauseButton.disabled = false;
  restartButton.disabled = false;
  setPauseButton(false);
  currentGame.resume();
  updateGameState(currentGame.getState());
  updateProfileUI();
  updatePlatformHelper();
  focusGameSurface();
}

function showPause() {
  if (!currentMode || !currentGame || status === 'home' || status === 'intro') return;
  status = 'paused';
  music.pause();
  saveProgress();
  setGameOverlayVisible(true);
  gameOverlay.classList.add('is-paused');
  const isNewRecord = currentState.total > recordAtStart && currentState.total > 0;
  overlayEyebrow.textContent = isNewRecord ? '¡NUEVO RÉCORD! BIEN AHÍ.' : 'UN RESPIRO ENTRE PAVADAS';
  overlayTitle.textContent = currentMode === 'cats' ? 'Los michis te esperan.' : currentMode === 'platform' ? 'Los dos te esperan.' : 'Dante te espera.';
  const unit = currentMode === 'cats' ? (currentState.total === 1 ? 'mimo' : 'mimos') : (currentState.total === 1 ? 'punto' : 'puntos');
  overlayDescription.textContent = `Llevás ${displayNumber(currentState.total)} ${unit} y vas por el nivel ${currentState.level}. Cuando quieras, seguimos.`;
  overlayFace.className = `overlay-face mini-face ${currentMode === 'cats' ? 'cat-face' : 'face-smile'}`;
  controlsGuide.hidden = true;
  progression.hidden = true;
  shareLink.hidden = false;
  overlayExit.hidden = false;
  startButton.disabled = false;
  setStartButton('Seguir jugando');
  setPauseButton(true);
  updateShareLink();
  focusOverlay(startButton);
}

function pauseGame() {
  if (!currentGame || status !== 'playing') return;
  currentGame.pause();
  showPause();
}

function resumeGame() {
  if (!currentGame || status !== 'paused') return;
  status = 'playing';
  unlockMusic();
  setGameOverlayVisible(false);
  setPauseButton(false);
  currentGame.resume();
  focusGameSurface();
}

function restartGame() {
  if (!currentGame || status === 'loading') return;
  saveProgress();
  recordAtStart = getRecord(currentMode, profileId()).score;
  currentGame.restart();
  status = 'playing';
  unlockMusic();
  setGameOverlayVisible(false);
  toast.hidden = true;
  clearTimeout(toastTimer);
  setPauseButton(false);
  currentGame.resume();
  updateGameState(currentGame.getState());
  focusGameSurface();
}

function routeFromHash(smooth = true) {
  const route = location.hash.slice(1) || 'inicio';
  if (Object.hasOwn(gameCopy, route)) openGame(route);
  else showHome(['inicio', 'recuerdos', 'carta', 'juegos'].includes(route) ? route : 'inicio', smooth);
}

function goTo(route) {
  if (location.hash === `#${route}`) routeFromHash();
  else location.hash = route;
}

function updateProfileUI() {
  $('#profile-button').hidden = !currentMode || usesElla(currentMode);
  $('#profile-button-name').textContent = selectedProfile ? profileName() : 'Elegir personaje';
  $('#active-profile-avatar').className = `active-profile-avatar avatar-${activeProfileId()}`;
  $('#profile-button').setAttribute('aria-label', currentMode === 'platform' && currentState.started === true ? `${profileName()} va adelante. Intercambiar personajes sin reiniciar` : selectedProfile ? `Jugando como ${profileName()}. Cambiar personaje` : 'Elegir personaje');
  const abilities = currentMode === 'platform'
    ? {dante:['Doble salto ↑↑', 'Ella te sigue · E para cambiar'], ella:['Romper y empujar ✦', 'Dante te sigue · Fuerza con X']}
    : currentMode === 'cats'
    ? {dante:['Su mano para cuidar', 'Caricia, cepillo, juego y premio'], ella:['Su mano para cuidar', 'Caricia, cepillo, juego y premio']}
    : currentMode === 'buddy'
    ? {dante:['Agarrar y lanzar', 'Fuerza normal'], ella:['Agarrar y lanzar', 'Doble fuerza']}
    : {dante:['Doble salto ↑↑', 'Fuerza normal'], ella:['Doble fuerza ✦', 'Más alcance · salto simple']};
  for (const [profile, lines] of Object.entries(abilities)) {
    $(`[data-profile-ability="${profile}-primary"]`).textContent = lines[0];
    $(`[data-profile-ability="${profile}-secondary"]`).textContent = lines[1];
  }
  document.querySelectorAll('.profile-choice[data-profile]').forEach((button) => {
    const chosen = button.dataset.profile === (currentMode === 'platform' && currentState.started === true ? activeProfileId() : selectedProfile);
    button.classList.toggle('is-selected', chosen);
    button.setAttribute('aria-pressed', String(chosen));
  });
}

function openProfilePicker(startOnSelect = false) {
  if (profileDialog.open || usesElla(currentMode)) return;
  profileStartsGame = startOnSelect === true;
  profileWasPlaying = status === 'playing';
  if (profileWasPlaying) pauseGame();
  $('#profile-close').hidden = false;
  $('#profile-note').textContent = profileStartsGame
    ? currentMode === 'platform' ? 'Elegí quién empieza adelante. El otro te sigue; con E o Cambiar se intercambian durante la partida.' : 'Elegí con quién jugar esta partida.'
    : currentGame
    ? 'Cambiar de personaje empieza otra partida. Tu récord queda guardado.'
    : 'Podés cambiar de personaje arriba, cuando quieras.';
  updateProfileUI();
  profileDialog.showModal();
  music.pause();
  (profileDialog.querySelector('.profile-choice.is-selected') || profileDialog.querySelector('.profile-choice')).focus();
}

async function selectProfile(profile) {
  if (profile !== 'dante' && profile !== 'ella') return;
  music.unlock();
  const previousMode = currentMode;
  const shouldResume = profileWasPlaying;
  const shouldStart = profileStartsGame;
  profileWasPlaying = false;
  profileStartsGame = false;
  if (profile === selectedProfile) {
    profileDialog.close();
    if (shouldStart) playPreparedGame();
    else if (shouldResume) resumeGame();
    syncMusic();
    return;
  }
  // Save before changing the profile so the previous player's score stays theirs.
  if (currentMode) destroyGame();
  selectedProfile = profile;
  try { localStorage.setItem('rinconcito-profile-v1', profile); } catch { }
  updateProfileUI();
  updateRecordCards();
  profileDialog.close();
  if (previousMode) {
    const preparedGame = await openGame(previousMode);
    if (shouldStart && preparedGame && currentGame === preparedGame && selectedProfile === profile && status === 'intro') playPreparedGame();
  }
  else $('#profile-button').focus({ preventScroll: true });
  syncMusic();
}

document.addEventListener('click', (event) => {
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor && !event.metaKey && !event.ctrlKey && !event.shiftKey && event.button === 0) {
    const route = anchor.getAttribute('href').slice(1);
    if (route === 'main-content') {
      event.preventDefault();
      const main = $('#main-content');
      main.focus({ preventScroll: true });
      main.scrollIntoView({ block: 'start', behavior: 'auto' });
      return;
    }
    if (['inicio', 'recuerdos', 'carta', 'juegos', 'grab', 'shoot', 'buddy', 'cats', 'platform', 'spa'].includes(route)) {
      event.preventDefault();
      music.unlock();
      goTo(route);
    }
  }
  const memory = event.target.closest('[data-memory-src]');
  if (memory) {
    lastPhotoTrigger = memory;
    const image = $('#photo-dialog-image');
    image.src = memory.dataset.memorySrc;
    image.alt = memory.querySelector('img')?.alt || 'Un recuerdo nuestro';
    image.classList.toggle('pixel-image', memory.querySelector('img')?.classList.contains('pixel-image'));
    photoDialog.showModal();
  }
  const profileChoice = event.target.closest('.profile-choice[data-profile]');
  if (profileChoice) selectProfile(profileChoice.dataset.profile);
});

startButton.addEventListener('click', startGame);
pauseButton.addEventListener('click', () => status === 'paused' ? resumeGame() : pauseGame());
restartButton.addEventListener('click', restartGame);
$('#exit-button').addEventListener('click', () => goTo('inicio'));
overlayExit.addEventListener('click', () => goTo('inicio'));
expandButton.addEventListener('click', () => { void gameFullscreen.toggle(); });
soundButton.addEventListener('click', () => {
  muted = !muted;
  setSoundButton();
  if (typeof currentGame?.setMuted === 'function') currentGame.setMuted(muted);
  try { localStorage.setItem('rinconcito-muted', String(muted)); } catch { }
});
document.querySelectorAll('[data-music-toggle]').forEach((button) => button.addEventListener('click', toggleMusic));
$('#photo-dialog-close').addEventListener('click', () => photoDialog.close());
photoDialog.addEventListener('click', (event) => { if (event.target === photoDialog) photoDialog.close(); });
photoDialog.addEventListener('close', () => { if (lastPhotoTrigger?.isConnected && !homeView.hidden) lastPhotoTrigger.focus({ preventScroll: true }); });
$('#profile-button').addEventListener('click', () => {
  if (currentMode === 'platform' && currentState.started === true && typeof currentGame?.switchCharacter === 'function') {
    currentGame.switchCharacter();
    updateGameState(currentGame.getState());
    if (status === 'playing') focusGameSurface();
  } else openProfilePicker();
});
$('#profile-close').addEventListener('click', () => profileDialog.close());
profileDialog.addEventListener('close', () => {
  if (profileWasPlaying && status === 'paused') resumeGame();
  profileWasPlaying = false;
  profileStartsGame = false;
  syncMusic();
});
window.addEventListener('hashchange', () => routeFromHash());
window.addEventListener('storage', (event) => {
  updateRecordCards();
  if (currentMode) { $('#hud-record').textContent = displayNumber(getRecord(currentMode, profileId()).score); updateShareLink(); }
  if (event.key === 'rinconcito-music-muted-v1') {
    musicMuted = event.newValue === 'true';
    music.setMuted(musicMuted);
    syncMusic();
    updateMusicButtons();
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); syncMusic(); });
window.addEventListener('pagehide', () => { saveProgress(); music.pause(); });
window.addEventListener('pageshow', syncMusic);
document.addEventListener('keydown', (event) => {
  if (event.key?.toLowerCase() === 'f' && currentMode && !photoDialog.open && !profileDialog.open && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey && !event.target?.closest?.('input, textarea, select, [contenteditable="true"]')) {
    event.preventDefault(); event.stopImmediatePropagation(); void gameFullscreen.toggle();
  }
}, true);
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || photoDialog.open || profileDialog.open || event.repeat) return;
  if (expanded) { event.preventDefault(); void gameFullscreen.exit(); if (status === 'playing') pauseGame(); }
  else if (status === 'playing') { event.preventDefault(); pauseGame(); }
});

setSoundButton();
updateMusicButtons();
updateProfileUI();
updateRecordCards();
routeFromHash(false);

window.__rinconcitoAppReady = true;
