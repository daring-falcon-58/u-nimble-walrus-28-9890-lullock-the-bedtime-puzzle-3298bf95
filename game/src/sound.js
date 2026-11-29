// The night hum: a soft pad and a settle chime, both generated with the
// Web Audio API. No audio files, no network: every sound is synthesized
// in the browser. The hum starts only after the player's first gesture
// (browsers block sound before that) and quiets gradually as the scene
// dims — the volume follows the ring's own volumeLevel(), so the
// quieting is smooth by construction, never a sudden drop.
import { DIM } from './config.js';

export function createSound() {
  let context = null;
  let master = null;
  let padGain = null;
  let started = false;

  /** Build the audio graph on the player's first gesture. Safe to call twice. */
  function ensure() {
    if (started) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);

      // The pad: two low sines a fifth apart, breathing through a slow
      // filter wobble — a hum, not a melody, so it never demands attention.
      padGain = context.createGain();
      padGain.gain.value = 0.16;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.6;
      const lfo = context.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      padGain.connect(filter);
      filter.connect(master);
      for (const [frequency, gain] of [[110, 0.5], [164.81, 0.35], [220, 0.12]]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        const voice = context.createGain();
        voice.gain.value = gain;
        osc.connect(voice);
        voice.connect(padGain);
        osc.start();
      }
      started = true;
      if (context.state === 'suspended') void context.resume();
      // Fade the hum in over four slow seconds: it arrives, it never pops.
      master.gain.linearRampToValueAtTime(DIM.volumeStart, context.currentTime + 4);
    } catch {
      // No audio on this machine: the game stays silent and still plays.
      context = null;
    }
  }

  /** Follow the session's dimming: quieter, gradually, over two seconds. */
  function setVolume(level) {
    if (!context || !master) return;
    try {
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setValueAtTime(master.gain.value, context.currentTime);
      master.gain.linearRampToValueAtTime(Math.max(0, level), context.currentTime + 2);
    } catch {
      // The graph went away: ignore it, the game goes on.
    }
  }

  /** A soft bell when a petal settles: one note, a long slow decay. */
  function chime() {
    if (!context || !master) return;
    try {
      const now = context.currentTime;
      for (const [frequency, gain] of [[660, 0.22], [990, 0.1]]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        const voice = context.createGain();
        voice.gain.setValueAtTime(gain, now);
        voice.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
        osc.connect(voice);
        voice.connect(master);
        osc.start(now);
        osc.stop(now + 2.6);
      }
    } catch {
      // A missed chime is nothing: the glow still shows the settle.
    }
  }

  /** During the breathing cue the hum swells with the in-breath. */
  function setBreathSwell(amount) {
    if (!context || !padGain) return;
    try {
      padGain.gain.cancelScheduledValues(context.currentTime);
      padGain.gain.setValueAtTime(padGain.gain.value, context.currentTime);
      padGain.gain.linearRampToValueAtTime(0.16 + 0.1 * amount, context.currentTime + 1.5);
    } catch {
      // Ignore it; the cue is visual first.
    }
  }

  return { ensure, setVolume, chime, setBreathSwell, isStarted: () => started };
}
