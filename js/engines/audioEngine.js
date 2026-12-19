/**
 * ATMOS PRO — Soulful Solo Violin + Warm String Pad Synthesizer (Web Audio API)
 */

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.violinBus = null;
    this.padBus = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.isPlaying = false;
    this.noteTimer = null;
    this.padTimer = null;
    this.stepIndex = 0;

    // Soulful cinematic D-minor / A-minor solo violin phrase (Hz)
    this.melody = [
      { freq: 293.66, dur: 1.55, glide: 277.18 }, // D4
      { freq: 349.23, dur: 1.25, glide: 329.63 }, // F4
      { freq: 440.00, dur: 1.85, glide: 466.16 }, // A4
      { freq: 392.00, dur: 1.15, glide: 440.00 }, // G4
      { freq: 349.23, dur: 1.45, glide: 329.63 }, // F4
      { freq: 329.63, dur: 1.75, glide: 293.66 }, // E4
      { freq: 261.63, dur: 1.35, glide: 293.66 }, // C4
      { freq: 220.00, dur: 2.15, glide: 246.94 }, // A3
      { freq: 293.66, dur: 1.45, glide: 349.23 }, // D4
      { freq: 440.00, dur: 1.50, glide: 493.88 }, // A4
      { freq: 523.25, dur: 1.90, glide: 587.33 }, // C5
      { freq: 440.00, dur: 2.30, glide: 392.00 }  // A4
    ];

    // Warm string orchestra chords (Dm9 -> Bbmaj7 -> Gm7 -> A7sus4)
    this.chords = [
      [146.83, 220.00, 261.63, 329.63],
      [116.54, 174.61, 220.00, 293.66],
      [196.00, 233.08, 293.66, 349.23],
      [110.00, 164.81, 220.00, 293.66]
    ];
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;

    const ctx = new Ctx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.24;

    // Stereo delay / lush hall echo
    const delayNode = ctx.createDelay(1.2);
    delayNode.delayTime.value = 0.34;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.32;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 2600;

    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(masterGain);

    // Violin formant / body resonance bus
    const violinBus = ctx.createBiquadFilter();
    violinBus.type = 'bandpass';
    violinBus.frequency.value = 1480;
    violinBus.Q.value = 0.95;

    const violinGain = ctx.createGain();
    violinGain.gain.value = 0.55;
    violinBus.connect(violinGain);
    violinGain.connect(masterGain);
    violinGain.connect(delayNode);

    // String pad bus
    const padBus = ctx.createBiquadFilter();
    padBus.type = 'lowpass';
    padBus.frequency.value = 1150;
    padBus.Q.value = 0.6;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.22;
    padBus.connect(padGain);
    padGain.connect(masterGain);
    padGain.connect(delayNode);

    masterGain.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.violinBus = violinBus;
    this.padBus = padBus;
    this.delayNode = delayNode;
    this.delayFeedback = delayFeedback;
    return ctx;
  }

  unlock() {
    this.ensureContext();
  }

  playClick() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playThunder() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const len = Math.floor(ctx.sampleRate * 1.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.45));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 140;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.35);
    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    src.start();
  }

  triggerViolinNote(note) {
    const ctx = this.ensureContext();
    if (!ctx || !this.violinBus || !this.isPlaying) return;
    const now = ctx.currentTime;
    const dur = note.dur;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const sub = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    sub.type = 'sine';

    // Expressive portamento + 5.2 Hz vibrato LFO
    osc1.frequency.setValueAtTime(note.glide, now);
    osc1.frequency.exponentialRampToValueAtTime(note.freq, now + 0.24);
    osc2.frequency.setValueAtTime(note.glide * 1.002, now);
    osc2.frequency.exponentialRampToValueAtTime(note.freq * 1.002, now + 0.24);
    sub.frequency.setValueAtTime(note.freq * 0.5, now);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 5.2;
    lfoGain.gain.setValueAtTime(0.4, now);
    lfoGain.gain.linearRampToValueAtTime(5.2, now + Math.min(0.9, dur * 0.5));
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    const formant = ctx.createBiquadFilter();
    formant.type = 'peaking';
    formant.frequency.value = 2150;
    formant.Q.value = 2.4;
    formant.gain.value = 5.5;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.32, now + 0.8); // slow bow swell
    env.gain.setValueAtTime(0.28, now + Math.max(0.85, dur - 0.55));
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.35);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.08;

    osc1.connect(formant);
    osc2.connect(formant);
    formant.connect(env);
    sub.connect(subGain);
    subGain.connect(env);
    env.connect(this.violinBus);

    lfo.start(now);
    osc1.start(now);
    osc2.start(now);
    sub.start(now);

    const stopAt = now + dur + 0.4;
    lfo.stop(stopAt);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    sub.stop(stopAt);
  }

  triggerStringChord(chord) {
    const ctx = this.ensureContext();
    if (!ctx || !this.padBus || !this.isPlaying) return;
    const now = ctx.currentTime;
    chord.forEach((freq) => {
      const osc = ctx.createOscillator();
      const detune = ctx.createOscillator();
      osc.type = 'sawtooth';
      detune.type = 'sawtooth';
      osc.frequency.value = freq;
      detune.frequency.value = freq * 1.006;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.09, now + 1.4);
      env.gain.setValueAtTime(0.08, now + 4.4);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 6.4);

      osc.connect(env);
      detune.connect(env);
      env.connect(this.padBus);

      osc.start(now);
      detune.start(now);
      osc.stop(now + 6.5);
      detune.stop(now + 6.5);
    });
  }

  startMusic() {
    if (this.isPlaying) return;
    this.ensureContext();
    this.isPlaying = true;
    let chordIdx = 0;

    const runMelody = () => {
      if (!this.isPlaying) return;
      const note = this.melody[this.stepIndex % this.melody.length];
      this.stepIndex++;
      this.triggerViolinNote(note);
      this.noteTimer = setTimeout(runMelody, Math.round(note.dur * 1000));
    };

    const runPad = () => {
      if (!this.isPlaying) return;
      this.triggerStringChord(this.chords[chordIdx % this.chords.length]);
      chordIdx++;
    };

    runPad();
    runMelody();
    this.padTimer = setInterval(runPad, 5600);
  }

  stopMusic() {
    this.isPlaying = false;
    clearTimeout(this.noteTimer);
    clearInterval(this.padTimer);
    this.noteTimer = null;
    this.padTimer = null;
  }

  setMusicEnabled(enabled) {
    if (enabled) this.startMusic();
    else this.stopMusic();
  }
}
