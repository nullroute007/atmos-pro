/**
 * ATMOS PRO — Spatial Web Audio API Engine
 * - Muted UI click (no-op)
 * - Smoothed, ~40% softer rain & wind ambience
 * - Procedural warm ambient lo-fi / pad & major-7th chord synth with feedback delay
 */

const AMBIENT_CHORDS = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0],  // Am7
  [174.61, 220.0, 261.63, 349.23], // Fmaj7
  [196.0, 246.94, 293.66, 392.0]   // G6
];

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambienceGain = null;
    this.musicGain = null;
    this.uiGain = null;
    this.reverbSend = null;

    this.isUnlocked = false;
    this.masterOn = true;
    this.musicOn = true;
    this.ambienceVol = 0.5;
    this.musicVol = 0.35;
    this.uiVol = 0.4;

    this.activeNodes = [];
    this.thunderTimer = null;
    this.chordTimer = null;
    this.chordIndex = 0;
    this.currentCondition = { code: 95, windSpeed: 19, isDay: true };
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.uiGain = this.ctx.createGain();

      // Gentle stereo-like feedback delay wash for pads
      const delay = this.ctx.createDelay(1.2);
      delay.delayTime.value = 0.34;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.32;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1800;

      delay.connect(delayFilter).connect(feedback).connect(delay);
      delayFilter.connect(this.masterGain);

      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.28;
      this.reverbSend.connect(delay);

      this.ambienceGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.musicGain.connect(this.reverbSend);
      this.uiGain.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isUnlocked = true;
    this.updateSoundscape(this.currentCondition);
    this.startAmbientMusic();
  }

  setMixer({ masterOn, musicOn, ambienceVol, musicVol, uiVol }) {
    if (typeof masterOn === 'boolean') this.masterOn = masterOn;
    if (typeof musicOn === 'boolean') this.musicOn = musicOn;
    if (typeof ambienceVol === 'number') this.ambienceVol = ambienceVol;
    if (typeof musicVol === 'number') this.musicVol = musicVol;
    if (typeof uiVol === 'number') this.uiVol = uiVol;
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.masterOn ? 1 : 0, now, 0.12);
    // ~40% softer ambience curve than earlier build
    this.ambienceGain.gain.setTargetAtTime(this.ambienceVol * 0.27, now, 0.35);
    this.musicGain.gain.setTargetAtTime(this.musicOn ? this.musicVol * 0.32 : 0, now, 0.4);
    this.uiGain.gain.setTargetAtTime(0, now, 0.05);
  }

  stopAmbience() {
    if (this.thunderTimer) {
      clearInterval(this.thunderTimer);
      this.thunderTimer = null;
    }
    this.activeNodes.forEach((node) => {
      try {
        node.stop?.();
        node.disconnect?.();
      } catch {
        // Already stopped
      }
    });
    this.activeNodes = [];
  }

  updateSoundscape({ code = 0, windSpeed = 10, isDay = true } = {}) {
    this.currentCondition = { code, windSpeed, isDay };
    if (!this.isUnlocked || !this.ctx) return;

    this.stopAmbience();

    const isStorm = [95, 96, 99].includes(code);
    const isRain = [51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code);

    const windIntensity = Math.min(0.85, Math.max(0.1, windSpeed / 55));
    this.startWindLayer(windIntensity);

    if (isRain || isStorm) {
      this.startRainLayer(isStorm ? 0.55 : 0.35);
    }

    if (isStorm) {
      this.thunderTimer = setInterval(() => {
        if (this.masterOn && Math.random() > 0.45) {
          this.playThunderRumble();
        }
      }, 14000);
    }

    if (!isDay && !isRain && !isStorm) {
      this.startNightCrickets();
    }
  }

  createNoiseBuffer(type = 'pink', seconds = 4) {
    const bufferSize = this.ctx.sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = buffer.getChannelData(0);

    let lastOut = 0;
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'brown') {
        output[i] = (lastOut + 0.015 * white) / 1.015;
        lastOut = output[i];
        output[i] *= 2.4;
      } else {
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
      }
    }
    return buffer;
  }

  startWindLayer(intensity = 0.3) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer('brown', 5);
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 160 + intensity * 220;
    filter.Q.value = 0.9;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.09 + intensity * 0.08;
    lfoGain.gain.value = 45 + intensity * 65;
    lfo.connect(lfoGain).connect(filter.frequency);

    const gain = this.ctx.createGain();
    gain.gain.value = intensity * 0.35;

    source.connect(filter).connect(gain).connect(this.ambienceGain);
    source.start();
    lfo.start();
    this.activeNodes.push(source, lfo, filter, gain);
  }

  startRainLayer(intensity = 0.35) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer('pink', 4);
    source.loop = true;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1150;
    bandpass.Q.value = 0.65;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2350;

    const gain = this.ctx.createGain();
    gain.gain.value = intensity * 0.22;

    source.connect(bandpass).connect(lowpass).connect(gain).connect(this.ambienceGain);
    source.start();
    this.activeNodes.push(source, bandpass, lowpass, gain);
  }

  startNightCrickets() {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 3400;
    gain.gain.value = 0.004;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 2.4;
    lfoGain.gain.value = 0.003;
    lfo.connect(lfoGain).connect(gain.gain);

    osc.connect(gain).connect(this.ambienceGain);
    osc.start();
    lfo.start();
    this.activeNodes.push(osc, lfo, gain);
  }

  playThunderRumble() {
    if (!this.isUnlocked || !this.ctx || !this.masterOn) return;
    const now = this.ctx.currentTime;

    const source = this.ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer('brown', 4.5);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(105, now);
    filter.frequency.exponentialRampToValueAtTime(34, now + 4.2);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.32 * this.ambienceVol, now + 0.9);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);

    source.connect(filter).connect(gain).connect(this.ambienceGain);
    source.start(now);
    source.stop(now + 4.5);
  }

  /** Procedural Lo-Fi / Warm Pad & Rhodes Major-7th Synth */
  startAmbientMusic() {
    if (!this.ctx || this.chordTimer) return;
    this.triggerChord(AMBIENT_CHORDS[0]);
    this.chordTimer = setInterval(() => {
      if (!this.isUnlocked || !this.masterOn || !this.musicOn) return;
      this.chordIndex = (this.chordIndex + 1) % AMBIENT_CHORDS.length;
      this.triggerChord(AMBIENT_CHORDS[this.chordIndex]);
    }, 6400);
  }

  triggerChord(freqs) {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(520, now);
    padFilter.frequency.linearRampToValueAtTime(980, now + 3.1);
    padFilter.frequency.linearRampToValueAtTime(460, now + 6.3);

    const chordEnvelope = this.ctx.createGain();
    chordEnvelope.gain.setValueAtTime(0.0001, now);
    chordEnvelope.gain.linearRampToValueAtTime(0.24, now + 1.6);
    chordEnvelope.gain.exponentialRampToValueAtTime(0.001, now + 6.35);

    padFilter.connect(chordEnvelope).connect(this.musicGain);

    freqs.forEach((freq, idx) => {
      [-5, 5].forEach((detuneCents) => {
        const osc = this.ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = detuneCents;

        const voiceGain = this.ctx.createGain();
        voiceGain.gain.value = 0.08;

        osc.connect(voiceGain).connect(padFilter);
        osc.start(now + idx * 0.09);
        osc.stop(now + 6.5);
      });

      if (idx >= 2) {
        const bell = this.ctx.createOscillator();
        const bellGain = this.ctx.createGain();
        bell.type = 'sine';
        bell.frequency.value = freq * 2;
        bellGain.gain.setValueAtTime(0.0001, now + idx * 0.45);
        bellGain.gain.linearRampToValueAtTime(0.035, now + idx * 0.45 + 0.04);
        bellGain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.45 + 2.4);
        bell.connect(bellGain).connect(this.musicGain);
        bell.start(now + idx * 0.45);
        bell.stop(now + idx * 0.45 + 2.5);
      }
    });
  }

  /** Completely muted UI click (no-op) */
  playUiClick() {
    return;
  }
}