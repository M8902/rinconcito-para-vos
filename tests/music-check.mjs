import assert from 'node:assert/strict';
import { createMusic, MUSIC_SCENES } from '../js/music.js';

let id = 0;
const intervals = new Map();
const timeouts = new Map();
let time = 0;
globalThis.setInterval = fn => { intervals.set(++id, fn); return id; };
globalThis.clearInterval = handle => intervals.delete(handle);
globalThis.setTimeout = (fn, delay) => { timeouts.set(++id, { fn, at: time + delay / 1000 }); return id; };
globalThis.clearTimeout = handle => timeouts.delete(handle);
const listeners = new Set();
globalThis.document = { hidden: false, addEventListener: (_, fn) => listeners.add(fn), removeEventListener: (_, fn) => listeners.delete(fn) };

class Param {
  constructor(value = 0) { this.value = value; }
  setValueAtTime(value, at) { assert.ok(Number.isFinite(value) && Number.isFinite(at)); this.value = value; }
  linearRampToValueAtTime(value, at) { this.setValueAtTime(value, at); }
  exponentialRampToValueAtTime(value, at) { assert.ok(value > 0); this.setValueAtTime(value, at); }
  setTargetAtTime(value, at) { this.setValueAtTime(value, at); }
  cancelScheduledValues() {}
}
class Node { connect() {} disconnect() { this.disconnected = true; } }
class Oscillator extends Node {
  constructor(context) { super(); this.context = context; this.frequency = new Param(); this.detune = new Param(); this.startAt = Infinity; this.stopAt = Infinity; }
  start(at) { this.startAt = at; this.context.oscillators.add(this); }
  stop(at) { this.stopAt = at; }
}
const contexts = [];
class Context {
  constructor() { this.currentTime = time; this.state = 'running'; this.destination = new Node(); this.oscillators = new Set(); this.peak = 0; contexts.push(this); }
  createGain() { const node = new Node(); node.gain = new Param(); return node; }
  createBiquadFilter() { const node = new Node(); node.frequency = new Param(); node.Q = new Param(); return node; }
  createOscillator() { return new Oscillator(this); }
  addEventListener() {}
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
}
globalThis.AudioContext = Context;
async function flush() { await Promise.resolve(); await Promise.resolve(); }
function advance(seconds) {
  for (let elapsed = 0; elapsed < seconds; elapsed += 0.025) {
    time += 0.025;
    for (const context of contexts) {
      if (context.state === 'running') context.currentTime = time;
      for (const oscillator of context.oscillators) {
        if (oscillator.stopAt <= context.currentTime) { oscillator.onended?.(); context.oscillators.delete(oscillator); }
      }
      context.peak = Math.max(context.peak, context.oscillators.size);
    }
    for (const tick of [...intervals.values()]) tick();
    for (const [handle, timeout] of timeouts) if (timeout.at <= time) { timeouts.delete(handle); timeout.fn(); }
  }
}

const music = createMusic();
music.play('home');
assert.equal(contexts.length, 0, 'No AudioContext before user gesture');
music.unlock();
await flush();
assert.equal(contexts.length, 1);
assert.equal(music.getState().playing, true);
assert.equal(intervals.size, 1);
for (const scene of Object.keys(MUSIC_SCENES)) {
  music.play(scene);
  await flush();
  advance(16 * 4 * 60 / MUSIC_SCENES[scene].bpm + 1);
  assert.equal(intervals.size, 1, `One scheduler in ${scene}`);
  assert.ok(contexts[0].peak <= 32, 'Bounded polyphony');
}
music.pause();
advance(0.15);
assert.equal(music.getState().playing, false);
assert.equal(intervals.size, 0);
assert.equal(contexts[0].state, 'suspended');
assert.equal(contexts[0].oscillators.size, 0, 'No ringing voices after pause');
music.play('home');
await flush();
music.setMuted(true);
advance(0.15);
assert.equal(intervals.size, 0);
music.setMuted(false);
music.unlock();
for (let change = 0; change < 20; change++) music.play(change % 2 ? 'cats' : 'grab');
await flush();
assert.equal(intervals.size, 1, 'Rapid scene changes do not stack tracks');
document.hidden = true;
for (const listener of listeners) listener();
advance(0.15);
assert.equal(intervals.size, 0);
assert.equal(contexts[0].state, 'suspended');
document.hidden = false;
for (const listener of listeners) listener();
await flush();
assert.equal(intervals.size, 1);
music.dispose();
assert.equal(intervals.size, 0);
assert.equal(listeners.size, 0);
assert.equal(contexts[0].state, 'closed');
assert.equal(contexts.length, 1, 'Exactly one musical context');
console.log(`Music OK: 5 full 16-bar cycles, peak ${contexts[0].peak} voices, gesture gate, mute, pause, visibility and disposal.`);
