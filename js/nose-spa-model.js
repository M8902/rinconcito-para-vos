// The small, deterministic state machine behind Dante's pixel spa.
export const SPA_STAGES = Object.freeze(['face', 'apply', 'fan', 'wait', 'peel', 'tool', 'fingers', 'done']);
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const makeRng = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };

function makeMask() {
  const cells = [];
  for (let row = 0; row < 7; row++) for (let column = 0; column < 11; column++) {
    const x = (column + .5) / 11, y = (row + .5) / 7;
    if (((x - .5) / .52) ** 2 + ((y - .51) / .56) ** 2 <= 1) cells.push({ x, y, painted: false });
  }
  return cells;
}

function prepareRoutine(state) {
  const random = makeRng(73841 + state.round * 977);
  const jitter = () => (random() - .5) * .055;
  const cheekJitter = () => (random() - .5) * .02;
  state.stage = 'face';
  // Face points are portrait-relative; nose points are nose-relative.
  state.face = [
    { id: 'cheek-left', name: 'Granito de la mejilla', x: .352 + cheekJitter(), y: .590 + cheekJitter(), progress: 0, done: false },
    { id: 'cheek-right', name: 'Granito de la otra mejilla', x: .637 + cheekJitter(), y: .606 + cheekJitter(), progress: 0, done: false }
  ];
  state.tool = [
    { id: 'tool-left', name: 'Punto de la izquierda', x: .24 + jitter(), y: .56 + jitter(), progress: 0, done: false },
    { id: 'tool-center', name: 'Punto del centro', x: .51 + jitter(), y: .30 + jitter(), progress: 0, done: false },
    { id: 'tool-right', name: 'Punto de la derecha', x: .77 + jitter(), y: .62 + jitter(), progress: 0, done: false }
  ];
  state.fingers = [
    { id: 'fingers-left', name: 'Punto de la izquierda', x: .23 + jitter(), y: .34 + jitter(), progress: 0, done: false },
    { id: 'fingers-center', name: 'Punto del centro', x: .49 + jitter(), y: .68 + jitter(), progress: 0, done: false },
    { id: 'fingers-right', name: 'Punto de la derecha', x: .77 + jitter(), y: .31 + jitter(), progress: 0, done: false }
  ];
  state.mask = makeMask();
  state.selected = 0;
  state.fan = 0;
  state.peel = 0;
  state.autoPaint = 0;
  state.doneTime = 0;
  state.routinePoints = 0;
  state.events = [{ type: 'stage', stage: 'face' }];
}

export function createSpaSession() {
  const state = { level: 1, target: 10, total: 0, pointsInLevel: 0, round: 1, elapsed: 0 };
  prepareRoutine(state);
  return state;
}

export function spaTargets(state) {
  return state.stage === 'face' ? state.face : state.stage === 'tool' ? state.tool : state.stage === 'fingers' ? state.fingers : [];
}

export const maskCoverage = state => state.mask.filter(cell => cell.painted).length / state.mask.length;

function setStage(state, stage) {
  state.stage = stage;
  state.selected = 0;
  state.events.push({ type: 'stage', stage });
}

function award(state, points, detail = {}) {
  state.total += points;
  state.pointsInLevel += points;
  state.routinePoints += points;
  state.events.push({ type: 'points', points, ...detail });
}

export function selectSpaTarget(state, index) {
  const targets = spaTargets(state);
  if (!Number.isInteger(index) || index < 0 || index >= targets.length || targets[index].done) return false;
  state.selected = index;
  return true;
}

export function paintMask(state, x, y, radius = .17) {
  if (state.stage !== 'apply' || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  let changed = false;
  for (const cell of state.mask) {
    if (!cell.painted && Math.hypot(cell.x - x, (cell.y - y) * .65) <= radius) { cell.painted = true; changed = true; }
  }
  if (maskCoverage(state) >= .91) {
    for (const cell of state.mask) cell.painted = true;
    setStage(state, 'fan');
  }
  return changed;
}

export function skipDrying(state) {
  if (state.stage !== 'wait') return false;
  state.events.push({ type: 'skip' });
  setStage(state, 'peel');
  return true;
}

export function peelMask(state, distance) {
  if (state.stage !== 'peel' || !Number.isFinite(distance) || distance <= 0) return false;
  state.peel = clamp(state.peel + distance, 0, 1);
  if (state.peel >= 1) {
    award(state, 2, { part: 'mask' });
    setStage(state, 'tool');
  }
  return true;
}

export function nextSpaRoutine(state) {
  if (state.stage !== 'done') return false;
  while (state.pointsInLevel >= state.target) {
    state.pointsInLevel -= state.target;
    state.level += 1;
    state.target = state.level * 10;
  }
  state.round += 1;
  prepareRoutine(state);
  state.events.push({ type: 'routine', round: state.round, level: state.level });
  return true;
}

/** All duration-based input is advanced by the host's pausable animation clock. */
export function stepSpa(state, milliseconds, input = {}) {
  const dt = clamp(Number(milliseconds) || 0, 0, 50);
  state.elapsed += dt;
  if (state.stage === 'done') {
    state.doneTime += dt;
    if (state.doneTime >= 2200) nextSpaRoutine(state);
    return;
  }
  if (!input.held || dt <= 0) return;
  if (state.stage === 'apply' && input.accessible) {
    state.autoPaint += dt;
    while (state.autoPaint >= 75 && state.stage === 'apply') {
      state.autoPaint -= 75;
      const cell = state.mask.find(item => !item.painted);
      if (cell) paintMask(state, cell.x, cell.y, .12);
    }
    return;
  }
  if (state.stage === 'fan') {
    state.fan = clamp(state.fan + dt / 1800, 0, 1);
    if (state.fan >= 1) setStage(state, 'wait');
    return;
  }
  if (state.stage === 'peel' && input.accessible) { peelMask(state, dt / 1250); return; }
  const targets = spaTargets(state), target = targets[state.selected];
  if (!target || target.done || input.target !== state.selected) return;
  const duration = state.stage === 'tool' ? 650 : state.stage === 'fingers' ? 800 : 850;
  target.progress = clamp(target.progress + dt / duration, 0, 1);
  if (target.progress < 1) return;
  target.done = true;
  award(state, 1, { part: state.stage, target: { ...target } });
  const next = targets.findIndex(item => !item.done);
  if (next >= 0) state.selected = next;
  else if (state.stage === 'face') setStage(state, 'apply');
  else if (state.stage === 'tool') setStage(state, 'fingers');
  else { setStage(state, 'done'); state.events.push({ type: 'complete' }); }
}

export function spaProgress(state) {
  if (state.stage === 'apply') return maskCoverage(state);
  if (state.stage === 'fan') return state.fan;
  if (state.stage === 'wait') return 0;
  if (state.stage === 'peel') return state.peel;
  if (state.stage === 'done') return 1;
  const targets = spaTargets(state);
  return targets.reduce((sum, target) => sum + target.progress, 0) / Math.max(1, targets.length);
}
