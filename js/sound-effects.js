// Original, small Web Audio sound palette. No recordings or spoken voices.
// Audio is created only by unlock(), called from a real play/click gesture.
const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));
const MASTER_LEVEL = 0.24;
const MAX_VOICES = 8;
const ALIASES = Object.freeze({ scream: 'alert', chirp: 'notice', can: 'sip', doublejump: 'jump', empty: 'empty', mimos: 'cuddle' });
const COOLDOWN = Object.freeze({ purr: 1.8, alert: 0.55, notice: 0.35, sip: 0.35, level: 0.65, pickup: 0.1, ammo: 0.1, pet: 0.12, land: 0.15 });
export const EFFECT_NAMES = Object.freeze(['grab', 'miss', 'shoot', 'hit', 'defeat', 'jump', 'land', 'pickup', 'ammo', 'alert', 'level', 'tap', 'glove', 'hammer', 'cuddle', 'pet', 'purr', 'notice', 'sip', 'empty']);

/**
 * Each active game owns one lazily created context. Music uses its own bus.
 * unlock(): Promise<boolean>; play(): boolean. Both fail quietly if unavailable.
 */
export function createEffects({ muted: initialMuted = false } = {}) {
  let context = null;
  let master = null;
  let limiter = null;
  let muted = Boolean(initialMuted);
  let disposed = false;
  let noiseBuffer = null;
  const voices = new Set();
  const lastPlayed = new Map();

  function release(voice) {
    if (voice.released) return;
    voice.released = true;
    voices.delete(voice);
    for (const source of voice.sources) {
      source.onended = null;
      try { source.stop(); } catch { }
    }
    for (const node of voice.nodes) {
      try { node.disconnect(); } catch { }
    }
  }

  function silence() {
    for (const voice of [...voices]) release(voice);
  }

  async function unlock() {
    if (disposed || muted) return false;
    // Do not create or resume an audio context from loading or a render loop.
    if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.isActive) return false;
    try {
      if (!context) {
        const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AudioContext) return false;
        context = new AudioContext({ latencyHint: 'interactive' });
        master = context.createGain();
        master.gain.value = muted ? 0 : MASTER_LEVEL;
        limiter = context.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.knee.value = 12;
        limiter.ratio.value = 4;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.12;
        master.connect(limiter);
        limiter.connect(context.destination);
      }
      if (context.state === 'suspended') await context.resume();
      return !disposed && !muted && context.state === 'running';
    } catch { return false; }
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (!context || disposed) return;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setValueAtTime(muted ? 0 : MASTER_LEVEL, context.currentTime);
    if (muted) silence();
    // Unmuting deliberately does not create or resume audio. The click handler
    // or the game's next resume calls unlock() while it has user activation.
  }

  function noise() {
    if (noiseBuffer) return noiseBuffer;
    noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    let previous = 0;
    for (let i = 0; i < samples.length; i++) {
      previous = (previous + (Math.random() * 2 - 1) * 0.12) / 1.03;
      samples[i] = previous * 2.4;
    }
    return noiseBuffer;
  }

  function play(requestedName, options = {}) {
    if (disposed || muted || !context || context.state !== 'running') return false;
    const name = ALIASES[requestedName] || requestedName;
    if (!EFFECT_NAMES.includes(name)) return false;
    const now = context.currentTime;
    if (now - (lastPlayed.get(name) ?? -Infinity) < (COOLDOWN[name] ?? 0.045)) return false;
    const intensity = options.intensity == null ? 1 : clamp(options.intensity, 0, 1.5);
    if (!intensity) return false;
    if (voices.size >= MAX_VOICES) release(voices.values().next().value);
    lastPlayed.set(name, now);

    const voice = { nodes: [], sources: [], pending: 0, released: false };
    voices.add(voice);
    const output = context.createGain();
    output.gain.value = intensity;
    voice.nodes.push(output);
    let destination = master;
    if (typeof context.createStereoPanner === 'function') {
      const panner = context.createStereoPanner();
      panner.pan.value = clamp(options.pan, -0.85, 0.85);
      panner.connect(master);
      voice.nodes.push(panner);
      destination = panner;
    }
    output.connect(destination);
    const t = now + 0.004;
    const pitch = (requestedName === 'doublejump' ? 1.42 : 1) * (options.pitch == null ? 1 : clamp(options.pitch, 0.6, 1.8));

    function source(node, start, stop) {
      voice.nodes.push(node);
      voice.sources.push(node);
      voice.pending++;
      node.onended = () => { if (!voice.released && --voice.pending <= 0) release(voice); };
      node.start(start);
      node.stop(stop);
    }

    function envelope(peak, start, duration, attack = 0.006) {
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.00001, start);
      gain.gain.linearRampToValueAtTime(peak, start + Math.min(attack, duration / 3));
      gain.gain.exponentialRampToValueAtTime(0.00001, start + duration);
      gain.connect(output);
      voice.nodes.push(gain);
      return gain;
    }

    function tone(from, to, duration, type = 'triangle', peak = 0.14, delay = 0) {
      const oscillator = context.createOscillator();
      oscillator.type = type;
      const start = t + delay;
      oscillator.frequency.setValueAtTime(Math.max(20, from * pitch), start);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to * pitch), start + duration);
      oscillator.connect(envelope(peak, start, duration));
      source(oscillator, start, start + duration + 0.012);
    }

    function breath(duration, frequency, peak = 0.08, delay = 0, tremolo = false) {
      const start = t + delay;
      const hiss = context.createBufferSource();
      hiss.buffer = noise();
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(frequency, start);
      filter.Q.value = tremolo ? 0.65 : 0.8;
      voice.nodes.push(filter);
      hiss.connect(filter);
      if (tremolo) {
        const pulse = context.createGain();
        pulse.gain.value = 0.58;
        filter.connect(pulse);
        pulse.connect(envelope(peak, start, duration, 0.08));
        const lfo = context.createOscillator();
        const depth = context.createGain();
        lfo.frequency.value = 24;
        depth.gain.value = 0.35;
        lfo.connect(depth);
        depth.connect(pulse.gain);
        voice.nodes.push(pulse, depth);
        source(lfo, start, start + duration + 0.012);
      } else filter.connect(envelope(peak, start, duration));
      source(hiss, start, start + duration + 0.012);
    }

    try {
      switch (name) {
        case 'grab':
          tone(340, 650, 0.075, 'sine', 0.18);
          tone(580, 350, 0.11, 'triangle', 0.10, 0.055);
          breath(0.055, 850, 0.045);
          break;
        case 'miss':
          breath(0.09, 1000, 0.075);
          tone(190, 110, 0.08, 'sine', 0.07);
          break;
        case 'shoot':
          tone(220, 68, 0.105, 'triangle', 0.20);
          tone(540, 180, 0.055, 'square', 0.045);
          breath(0.055, 1500, 0.09);
          break;
        case 'hit':
          tone(640, 260, 0.085, 'triangle', 0.16);
          tone(1050, 620, 0.045, 'sine', 0.055);
          break;
        case 'defeat':
          [440, 330, 220].forEach((n, i) => tone(n, n * 0.78, 0.14, 'triangle', 0.13, i * 0.07));
          break;
        case 'jump':
          tone(220, 510, 0.15, 'sine', 0.16);
          tone(440, 900, 0.09, 'triangle', 0.035);
          break;
        case 'land':
          tone(125, 65, 0.09, 'sine', 0.12);
          breath(0.07, 400, 0.045);
          break;
        case 'pickup':
          [523.25, 659.25, 783.99].forEach((n, i) => tone(n, n * 1.04, 0.14, 'sine', 0.13, i * 0.055));
          break;
        case 'ammo':
          tone(710, 510, 0.045, 'triangle', 0.12);
          tone(1060, 880, 0.065, 'triangle', 0.12, 0.075);
          breath(0.028, 2200, 0.065, 0.075);
          break;
        case 'alert':
          tone(370, 740, 0.12, 'triangle', 0.11);
          tone(740, 900, 0.11, 'triangle', 0.085, 0.13);
          break;
        case 'notice':
          tone(530, 680, 0.065, 'sine', 0.085);
          tone(610, 470, 0.075, 'sine', 0.065, 0.06);
          break;
        case 'sip':
          tone(330, 520, 0.06, 'sine', 0.09);
          tone(250, 400, 0.07, 'sine', 0.07, 0.085);
          break;
        case 'empty':
          tone(135, 100, 0.045, 'triangle', 0.10);
          breath(0.022, 1700, 0.05);
          break;
        case 'level':
          [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => tone(n, n, i === 3 ? 0.40 : 0.16, 'triangle', 0.13, i * 0.09));
          tone(523.25, 523.25, 0.32, 'sine', 0.075, 0.27);
          break;
        case 'tap':
          tone(340, 170, 0.08, 'sine', 0.18);
          break;
        case 'glove':
          tone(160, 65, 0.14, 'sine', 0.22);
          tone(350, 175, 0.09, 'triangle', 0.07);
          breath(0.06, 650, 0.065);
          break;
        case 'hammer':
          tone(185, 78, 0.18, 'triangle', 0.16);
          tone(395, 180, 0.11, 'sine', 0.09);
          breath(0.055, 1100, 0.065);
          break;
        case 'cuddle':
          [523.25, 659.25, 783.99].forEach((n, i) => tone(n, n * 1.008, 0.31, 'sine', 0.095, i * 0.07));
          break;
        case 'pet':
          tone(700, 940, 0.10, 'sine', 0.065);
          breath(0.12, 900, 0.045);
          break;
        case 'purr':
          // A low, modulated breath: no meow recording and no voice imitation.
          breath(1.10, 150, 0.10, 0, true);
          tone(83, 80, 0.72, 'sine', 0.045);
          break;
      }
      return true;
    } catch {
      release(voice);
      return false;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    silence();
    lastPlayed.clear();
    try { master?.disconnect(); limiter?.disconnect(); } catch { }
    if (context && context.state !== 'closed') context.close().catch(() => {});
    noiseBuffer = null;
    master = null;
    limiter = null;
    context = null;
  }

  return Object.freeze({ unlock, play, setMuted, dispose });
}
