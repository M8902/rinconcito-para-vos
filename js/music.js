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

export const MUSIC_SCENES = Object.freeze({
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
export function createMusic({ muted = false, onStateChange = () => {} } = {}) {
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
