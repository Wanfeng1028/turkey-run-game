// Synthesized sound for Turkey Run: WebAudio music and effects, no audio files.
// One clear job: everything the player hears, made from oscillators.

const NOTE = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0,
  B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
  A5: 880.0, E3: 164.81, G3: 196.0, A3: 220.0, B3: 246.94, C3: 130.81,
  D3: 146.83, F3: 174.61,
};

// A breezy autumn walk: A-minor pentatonic melody over a root-fifth bass.
const MELODY = [
  'A4', 'C5', 'E5', 'D5', 'C5', 'A4', 'G4', 'E4',
  'A4', 'C5', 'E5', 'G5', 'E5', 'D5', 'C5', 'A4',
  'F4', 'A4', 'C5', 'A4', 'G4', 'E4', 'D4', 'E4',
  'G4', 'A4', 'C5', 'D5', 'E5', 'D5', 'C5', 'A4',
];
const BASS = ['A3', 'A3', 'F3', 'G3', 'A3', 'A3', 'F3', 'E3'];
const BEAT = 60 / 116 / 2;

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.step = 0;
    this.nextTime = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return true;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.5;
    this.sfxGain.connect(this.master);
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  tone(freq, at, dur, type, gain, dest) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  slideTone(from, to, at, dur, type, gain, dest) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  noise(at, dur, gain, lowpass) {
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(at);
  }

  startMusic() {
    if (!this.ensure() || this.musicTimer !== null) return;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 90);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  scheduleMusic() {
    if (!this.ctx) return;
    while (this.nextTime < this.ctx.currentTime + 0.35) {
      const i = this.step % MELODY.length;
      const bar = Math.floor(this.step / 8) % BASS.length;
      const at = this.nextTime;
      this.tone(NOTE[MELODY[i]], at, BEAT * 1.8, 'triangle', 0.5, this.musicGain);
      if (this.step % 2 === 0) {
        this.tone(NOTE[BASS[bar]] / 2, at, BEAT * 3.4, 'sine', 0.55, this.musicGain);
      }
      if (this.step % 8 === 4) {
        this.tone(NOTE[BASS[bar]] * 1.5, at, BEAT * 1.6, 'sine', 0.22, this.musicGain);
      }
      this.nextTime += BEAT;
      this.step++;
    }
  }

  sfx(name) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    if (name === 'jump') {
      this.slideTone(280, 640, t, 0.16, 'sine', 0.5, this.sfxGain);
    } else if (name === 'land') {
      this.noise(t, 0.08, 0.25, 500);
    } else if (name === 'gobble') {
      this.slideTone(520, 300, t, 0.09, 'sawtooth', 0.16, this.sfxGain);
      this.slideTone(520, 300, t + 0.11, 0.09, 'sawtooth', 0.16, this.sfxGain);
      this.slideTone(660, 380, t + 0.22, 0.14, 'sawtooth', 0.18, this.sfxGain);
    } else if (name === 'pickup') {
      this.tone(NOTE.E5, t, 0.1, 'sine', 0.5, this.sfxGain);
      this.tone(NOTE.G5, t + 0.07, 0.14, 'sine', 0.5, this.sfxGain);
    } else if (name === 'feather') {
      const seq = ['C5', 'E5', 'G5', 'C5', 'E5', 'G5'];
      seq.forEach((n, i) => this.tone(NOTE[n], t + i * 0.06, 0.12, 'triangle', 0.45, this.sfxGain));
    } else if (name === 'hit') {
      this.noise(t, 0.22, 0.6, 900);
      this.slideTone(220, 60, t, 0.3, 'sawtooth', 0.4, this.sfxGain);
    } else if (name === 'shield') {
      this.tone(NOTE.A5, t, 0.12, 'sine', 0.4, this.sfxGain);
      this.tone(NOTE.E5, t + 0.08, 0.18, 'sine', 0.4, this.sfxGain);
    } else if (name === 'slide') {
      this.noise(t, 0.12, 0.18, 1400);
    } else if (name === 'caught') {
      const seq = ['E5', 'D5', 'C5', 'A4', 'E4'];
      seq.forEach((n, i) => this.tone(NOTE[n], t + i * 0.16, 0.22, 'sawtooth', 0.3, this.sfxGain));
    } else if (name === 'escaped') {
      const seq = ['C5', 'E5', 'G5', 'C5', 'E5', 'G5', 'A5', 'C5'];
      seq.forEach((n, i) => this.tone(NOTE[n], t + i * 0.09, 0.2, 'triangle', 0.45, this.sfxGain));
    } else if (name === 'click') {
      this.tone(NOTE.G4, t, 0.06, 'square', 0.18, this.sfxGain);
    } else if (name === 'knife') {
      this.slideTone(1400, 300, t, 0.28, 'sawtooth', 0.22, this.sfxGain);
      this.noise(t + 0.26, 0.1, 0.4, 700);
    }
  }
}
