import { GAME_NAMES, getRecord, recordResult, getShareURL } from './js/progress.js';
import { createMusic } from './js/music.js';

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
    tagline: 'Un Dante. Una mano. Una misión muy importante.',
    description: 'Encontrá a los Dantes de espaldas y agarrales el jean. Acercate, apuntá con la mano y hacé clic. Ellos van a intentar escaparse.',
    face: 'face-smile',
    progress: 'AGARRADOS',
    desktop: '<kbd>WASD</kbd> moverte · mouse mirar · clic agarrar · <kbd>Espacio</kbd> saltar dos veces.',
    mobile: 'Joystick para moverte, arrastrá la pantalla para mirar y usá los botones para agarrar y saltar.',
    progression: 'Nivel 1: 10. Nivel 2: 20. Nivel 3: 30… Mapas de 4×4 al empezar, 5×5 desde el nivel 4 y 6×6 desde el 6.',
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
    progression: 'Sumás 10 objetivos por nivel. Los mapas pasan de 4×4 a 5×5 y después a 6×6. La próxima ronda empieza sola.',
    helper: 'Buscá munición en el mapa. En compu, clic en el escenario para mirar y Esc para pausar.'
  },
  buddy: {
    title: GAME_NAMES.buddy,
    tagline: 'Tu muñeco de confianza. Yo me la banco.',
    description: 'Tocá, arrastrá y soltá a tu Dante de goma. Hacé pavadas con él, probá las herramientas y sumá puntos.',
    face: 'face-silly',
    progress: 'PUNTOS',
    desktop: 'Arrastrá el muñeco con el mouse y soltalo. Elegí una herramienta y hacé clic para usarla.',
    mobile: 'Tocá o arrastrá el muñeco con el dedo. Las herramientas están dentro del juego.',
    progression: 'Cada nuevo nivel te pide 10 puntos más. Tu mejor puntaje queda guardado para seguir superándolo.',
    helper: 'Arrastrá, soltá y probá las herramientas. Podés pausar y compartir tu récord cuando quieras.'
  },
  cats: {
    title: GAME_NAMES.cats,
    tagline: 'Un jardincito lleno de cariño y ronroneos.',
    description: 'Pasá tu mano sobre los gatitos para acariciarlos. Cada mimo suma un corazoncito. Ellos ponen los ronroneos; vos, todo el cariño.',
    face: 'cat-face',
    progress: 'MIMOS',
    desktop: 'Hacé clic y deslizá la mano sobre un gatito. Con teclado: flechas para elegir y <kbd>Enter</kbd> para acariciar.',
    mobile: 'Apoyá el dedo y deslizalo sobre los gatitos para darles mimos.',
    progression: 'Primero 10 mimos, después 20, 30… Los gatitos siempre tienen ganas de un ratito más.',
    helper: 'Deslizá la mano con suavidad. También podés elegir un gatito con las flechas y acariciarlo con Enter.'
  }
};

let currentMode = null;
let currentGame = null;
let status = 'home';
let session = 0;
let toastTimer = null;
let expanded = false;
let currentState = { level: 1, pointsInLevel: 0, target: 10, total: 0, ammo: 0, mapSize: 4 };
let recordAtStart = 0;
let lastSaved = { total: -1, level: -1 };
let muted = false;
try { muted = localStorage.getItem('rinconcito-muted') === 'true'; } catch { }
let musicMuted = false;
try { musicMuted = localStorage.getItem('rinconcito-music-muted-v1') === 'true'; } catch { }
const music = createMusic({ muted: musicMuted, onStateChange: updateMusicButtons });
let selectedProfile = null;
let profileWasPlaying = false;
let lastPhotoTrigger = null;
try {
  const saved = localStorage.getItem('rinconcito-profile-v1');
  if (saved === 'dante' || saved === 'ella') selectedProfile = saved;
} catch { }
const profileId = () => selectedProfile || 'dante';
const profileName = () => profileId() === 'ella' ? 'Ella' : 'Dante';

function integer(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : fallback;
}

function displayNumber(value) {
  return integer(value).toLocaleString('es-UY');
}

function updateRecordCards() {
  document.querySelectorAll('[data-record-label]').forEach((element) => {
    const record = getRecord(element.dataset.recordLabel, profileId());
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
  expandButton.setAttribute('aria-pressed', String(expanded));
  expandButton.setAttribute('aria-label', expanded ? 'Volver al tamaño normal' : 'Expandir juego');
  expandButton.title = expanded ? 'Achicar' : 'Expandir';
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}

function destroyGame() {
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
  const active = ['grab', 'shoot', 'buddy', 'cats', 'recuerdos'].includes(route) ? route : 'inicio';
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

function showHome(section = 'inicio', smooth = true) {
  if (currentMode) destroyGame();
  status = 'home';
  homeView.hidden = false;
  gameView.hidden = true;
  document.title = 'Un rinconcito para vos ♡';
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
  overlayEyebrow.textContent = `JUGANDO COMO ${profileName().toUpperCase()}`;
  overlayTitle.textContent = copy.title;
  overlayDescription.textContent = copy.description;
  overlayFace.className = `overlay-face mini-face ${copy.face}`;
  const desktop = profileId() === 'ella' ? copy.desktop.replace('saltar dos veces.', 'saltar.') : copy.desktop;
  let ability;
  if (mode === 'cats') ability = 'Tu propia mano para acariciar. Acá sólo se suman mimos.';
  else if (mode === 'buddy') ability = profileId() === 'ella' ? 'Doble fuerza. El muñeco siempre es Dante.' : 'Fuerza normal. El muñeco siempre es Dante.';
  else ability = profileId() === 'ella'
    ? 'Salto simple, doble fuerza y más alcance. Un traguito de Coca o Nix y seguimos.'
    : 'Doble salto y fuerza normal. Un traguito de Coca o Nix y seguimos.';
  controlsGuide.innerHTML = `<div class="control-row"><span class="control-device">COMPU</span><span>${desktop}</span></div><div class="control-row"><span class="control-device">CELU</span><span>${copy.mobile}</span></div><div class="control-row"><span class="control-device">${profileName().toUpperCase()}</span><span>${ability}</span></div>`;
  controlsGuide.hidden = false;
  progression.textContent = copy.progression;
  progression.hidden = false;
  shareLink.hidden = true;
  overlayExit.hidden = true;
  startButton.disabled = false;
  setStartButton('A jugar');
  setPauseButton(false);
  $('#game-helper').textContent = `${profileName()} · ${copy.helper}`;
  updateShareLink();
  focusOverlay();
}

function openGame(mode) {
  if (currentMode === mode) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  destroyGame();
  currentMode = mode;
  lastSaved = { total: -1, level: -1 };
  currentState = { level: 1, pointsInLevel: 0, target: 10, total: 0, ammo: 0, mapSize: 4 };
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
  document.title = `${GAME_NAMES[mode]} · Un rinconcito para vos`;
  updateGameState(currentState);
  showIntro(mode);
  setNav(mode);
  window.scrollTo({ top: 0, behavior: 'instant' });
  prepareGame();
}

function showGameError(error) {
  console.error('No se pudo abrir el juego:', error);
  status = 'error';
  music.pause();
  setGameOverlayVisible(true);
  gameOverlay.classList.remove('is-paused');
  overlayEyebrow.textContent = 'DANTE SE TROPEZÓ';
  overlayTitle.textContent = 'Probamos de nuevo.';
  overlayDescription.textContent = 'No se pudo abrir esta partida. Tocá el botón para intentarlo otra vez.';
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
    const module = mode === 'buddy' ? await import('./js/buddy.js') : mode === 'cats' ? await import('./js/cats.js') : await import('./js/arena.js');
    if (token !== session || currentMode !== mode) return;
    const factory = mode === 'buddy' ? module.createBuddyGame : mode === 'cats' ? module.createCatsGame : module.createArenaGame;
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
  } catch (error) {
    if (token === session && currentMode === mode) showGameError(error);
  }
}

function startGame() {
  if (!currentMode || !selectedProfile) return;
  if (status === 'paused') { resumeGame(); return; }
  if (!currentGame) {
    showIntro(currentMode);
    prepareGame();
    return;
  }
  status = 'playing';
  unlockMusic();
  setGameOverlayVisible(false);
  pauseButton.disabled = false;
  restartButton.disabled = false;
  setPauseButton(false);
  currentGame.resume();
  updateGameState(currentGame.getState());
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
  overlayTitle.textContent = currentMode === 'cats' ? 'Los michis te esperan.' : 'Dante te espera.';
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
  $('#profile-button-name').textContent = selectedProfile ? profileName() : 'Elegir personaje';
  $('#active-profile-avatar').className = `active-profile-avatar avatar-${profileId()}`;
  $('#profile-button').setAttribute('aria-label', selectedProfile ? `Jugando como ${profileName()}. Cambiar personaje` : 'Elegir personaje');
  document.querySelectorAll('[data-profile]').forEach((button) => {
    const chosen = button.dataset.profile === selectedProfile;
    button.classList.toggle('is-selected', chosen);
    button.setAttribute('aria-pressed', String(chosen));
  });
}

function openProfilePicker() {
  profileWasPlaying = status === 'playing';
  if (profileWasPlaying) pauseGame();
  $('#profile-close').hidden = !selectedProfile;
  $('#profile-note').textContent = currentGame
    ? 'Cambiar de personaje empieza otra partida. Tu récord queda guardado.'
    : 'Podés cambiar de personaje arriba, cuando quieras.';
  updateProfileUI();
  profileDialog.showModal();
  music.pause();
  (profileDialog.querySelector('.profile-choice.is-selected') || profileDialog.querySelector('.profile-choice')).focus();
}

function selectProfile(profile) {
  if (profile !== 'dante' && profile !== 'ella') return;
  music.unlock();
  const previousMode = currentMode;
  const shouldResume = profileWasPlaying;
  profileWasPlaying = false;
  if (profile === selectedProfile) {
    profileDialog.close();
    if (shouldResume) resumeGame();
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
  if (previousMode) openGame(previousMode);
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
    if (['inicio', 'recuerdos', 'carta', 'juegos', 'grab', 'shoot', 'buddy', 'cats'].includes(route)) {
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
    $('#photo-dialog-caption').textContent = memory.dataset.memoryCaption;
    photoDialog.showModal();
  }
  const profileChoice = event.target.closest('[data-profile]');
  if (profileChoice) selectProfile(profileChoice.dataset.profile);
});

startButton.addEventListener('click', startGame);
pauseButton.addEventListener('click', () => status === 'paused' ? resumeGame() : pauseGame());
restartButton.addEventListener('click', restartGame);
$('#exit-button').addEventListener('click', () => goTo('inicio'));
overlayExit.addEventListener('click', () => goTo('inicio'));
expandButton.addEventListener('click', () => setExpanded(!expanded));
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
$('#profile-button').addEventListener('click', openProfilePicker);
$('#profile-close').addEventListener('click', () => profileDialog.close());
profileDialog.addEventListener('cancel', (event) => { if (!selectedProfile) event.preventDefault(); });
profileDialog.addEventListener('close', () => {
  if (profileWasPlaying && status === 'paused') resumeGame();
  profileWasPlaying = false;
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
  if (event.key !== 'Escape' || photoDialog.open || profileDialog.open || event.repeat) return;
  if (status === 'playing') { event.preventDefault(); pauseGame(); }
  else if (expanded) { event.preventDefault(); setExpanded(false); }
});

setSoundButton();
updateMusicButtons();
updateProfileUI();
updateRecordCards();
routeFromHash(false);
if (!selectedProfile) openProfilePicker();
