// A small, original sound palette for Dante's pixel-art nose spa.
// No samples, voices or realistic extraction sounds. One lazy effects context.
const MASTER_LEVEL = 0.18;
const MAX_GROUPS = 6;
const COOLDOWN=Object.freeze({pop:.12,popDeep:.18,complain:.55,brush:.16, fan: .32, skip: 1, peel: .18, stage: .55, complete: 1, tap: .1 });
export const SPA_SOUNDS = Object.freeze(Object.keys(COOLDOWN));

export function createSpaAudio({ muted: initialMuted = false } = {}) {
  let context = null;
  let output = null;
  let lowpass = null;
  let limiter = null;
  let airBuffer = null;
  let muted = Boolean(initialMuted);
  let disposed = false;
  const groups = new Set();
  const lastPlayed = new Map();

  function release(group) {
    if (group.released) return;
    group.released = true;
    groups.delete(group);
    for (const source of group.sources) {
      source.onended = null;
      try { source.stop(); } catch { }
    }
    for (const node of group.nodes) {
      try { node.disconnect(); } catch { }
    }
  }

  function silence() {
    for (const group of [...groups]) release(group);
  }

  async function unlock() {
    if (disposed || muted) return false;
    if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.isActive) return false;
    try {
      if (!context) {
        const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Context) return false;
        context = new Context({ latencyHint: 'interactive' });
        lowpass = context.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 2300;
        lowpass.Q.value = .4;
        output = context.createGain();
        output.gain.value = MASTER_LEVEL;
        limiter = context.createDynamicsCompressor();
        limiter.threshold.value = -14;
        limiter.knee.value = 14;
        limiter.ratio.value = 3;
        limiter.attack.value = .005;
        limiter.release.value = .12;
        lowpass.connect(output);
        output.connect(limiter);
        limiter.connect(context.destination);
      }
      if (context.state === 'suspended') await context.resume();
      return !disposed && !muted && context?.state === 'running';
    } catch { return false; }
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (!context || disposed) return;
    output.gain.cancelScheduledValues(context.currentTime);
    output.gain.setValueAtTime(muted ? 0 : MASTER_LEVEL, context.currentTime);
    if (muted) silence();
    // Unmute never creates audio. The next real click/resume calls unlock().
  }

  function air() {
    if (airBuffer) return airBuffer;
    airBuffer = context.createBuffer(1, Math.ceil(context.sampleRate), context.sampleRate);
    const data = airBuffer.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < data.length; i++) {
      smooth = (smooth + (Math.random() * 2 - 1) * .08) / 1.025;
      data[i] = smooth;
    }
    return airBuffer;
  }

  function play(name) {
    if (disposed || muted || !context || context.state !== 'running' || !Object.hasOwn(COOLDOWN, name)) return false;
    const now = context.currentTime;
    if (now - (lastPlayed.get(name) ?? -Infinity) < COOLDOWN[name]) return false;
    if (groups.size >= MAX_GROUPS) release(groups.values().next().value);
    lastPlayed.set(name, now);
    const group = { sources: [], nodes: [], pending: 0, released: false };
    groups.add(group);
    const at = now + .004;

    function source(node, start, end) {
      group.nodes.push(node);
      group.sources.push(node);
      group.pending++;
      node.onended = () => {
        if (!group.released && --group.pending <= 0) release(group);
      };
      node.start(start);
      node.stop(end + .012);
    }

    function envelope(start, duration, peak, attack = .008) {
      const gain = context.createGain();
      gain.gain.setValueAtTime(.00001, start);
      gain.gain.linearRampToValueAtTime(peak, start + Math.min(attack, duration * .3));
      gain.gain.exponentialRampToValueAtTime(.00001, start + duration);
      gain.connect(lowpass);
      group.nodes.push(gain);
      return gain;
    }

    function tone(from, to, duration, delay = 0, peak = .12, type = 'sine') {
      const start = at + delay;
      const oscillator = context.createOscillator();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(from, start);
      oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
      oscillator.connect(envelope(start, duration, peak));
      source(oscillator, start, start + duration);
    }

    function breath(duration, from, to, peak = .18, delay = 0) {
      const start = at + delay;
      const buffer = context.createBufferSource();
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(from, start);
      filter.frequency.exponentialRampToValueAtTime(to, start + duration);
      filter.Q.value = .5;
      group.nodes.push(filter);
      buffer.buffer = air();
      buffer.connect(filter);
      filter.connect(envelope(start, duration, peak, .045));
      source(buffer, start, start + duration);
    }

    try {
      switch (name) {
        case 'pop':
          tone(310,800,.035,0,.17);tone(740,230,.115,.024,.18,'triangle');breath(.065,1700,650,.12,.018);break;
        case 'popDeep':
          tone(270,460,.07,0,.15,'triangle');tone(810,190,.135,.055,.2,'triangle');breath(.11,1700,390,.2,.045);break;
        case 'complain':
          tone(570,370,.12,0,.11,'triangle');tone(400,260,.12,.095,.075,'triangle');break;
        case 'brush':
          breath(.14, 1000, 780, .25);
          tone(570, 650, .09, .02, .018);
          break;
        case 'fan':
          breath(.34, 480, 820, .38);
          breath(.25, 700, 410, .22, .12);
          break;
        case 'skip':
          // A tiny accelerating clock, scheduled in audio time without timers.
          [0, .13, .24, .33, .40, .45].forEach((delay, i) => tone(620 + i * 42, 620 + i * 42, .04, delay, .06, 'triangle'));
          tone(1046.5, 1046.5, .22, .52, .09);
          break;
        case 'peel':
          breath(.29,1700,440,.35);tone(210,340,.14,.015,.065);
          break;
        case 'stage':
          tone(523.25, 523.25, .15, 0, .085, 'triangle');
          tone(659.25, 659.25, .23, .09, .09);
          break;
        case 'complete':
          [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => tone(note, note, i === 3 ? .42 : .18, i * .095, .10));
          tone(523.25, 523.25, .38, .285, .045, 'triangle');
          break;
        case 'tap':
          tone(390, 220, .055, 0, .075);
          break;
      }
      return true;
    } catch {
      release(group);
      return false;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    silence();
    lastPlayed.clear();
    try { lowpass?.disconnect(); output?.disconnect(); limiter?.disconnect(); } catch { }
    try { context?.close().catch(() => {}); } catch { }
    context = null;
    lowpass = null;
    output = null;
    limiter = null;
    airBuffer = null;
  }

  return Object.freeze({ unlock, play, setMuted, dispose });
}
