// Fully synthesized spatial-ish SFX via Web Audio API. No external files.

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.ambientNodes = null;
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? 0.85 : 0;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(on ? 0.85 : 0, this.ctx.currentTime, 0.05);
    }
  }

  now() { return this.ctx.currentTime; }

  // ---------- primitives ----------
  _noiseBuffer(dur = 1) {
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    return buf;
  }

  _env(gainNode, t0, peak, attack, hold, decay) {
    const g = gainNode.gain;
    g.cancelScheduledValues(t0);
    g.setValueAtTime(0.0001, t0);
    g.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + attack);
    g.setValueAtTime(peak, t0 + attack + hold);
    g.exponentialRampToValueAtTime(0.0001, t0 + attack + hold + decay);
  }

  _noise({ t = 0, dur = 0.3, type = 'bandpass', freq = 800, q = 1, gain = 0.5, attack = 0.005 }) {
    const t0 = this.now() + t;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(dur + 0.05);
    const filt = this.ctx.createBiquadFilter();
    filt.type = type; filt.frequency.value = freq; filt.Q.value = q;
    const g = this.ctx.createGain();
    src.connect(filt); filt.connect(g); g.connect(this.master);
    this._env(g, t0, gain, attack, 0.01, dur);
    src.start(t0); src.stop(t0 + dur + 0.1);
    return filt;
  }

  _tone({ t = 0, freq = 220, type = 'sine', dur = 0.3, gain = 0.3, attack = 0.008, sweepTo = null, sweepTime = null }) {
    const t0 = this.now() + t;
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (sweepTo) o.frequency.exponentialRampToValueAtTime(sweepTo, t0 + (sweepTime || dur));
    const g = this.ctx.createGain();
    o.connect(g); g.connect(this.master);
    this._env(g, t0, gain, attack, dur * 0.25, dur);
    o.start(t0); o.stop(t0 + dur + 0.3);
  }

  // ---------- composite effects ----------
  boxOpen() {
    if (!this.ctx) return;
    this._noise({ t: 0, dur: 0.5, type: 'bandpass', freq: 320, q: 0.8, gain: 0.9, attack: 0.02 });
    this._noise({ t: 0.22, dur: 0.22, type: 'bandpass', freq: 900, q: 2, gain: 0.35 });
    this._tone({ t: 0.05, freq: 68, type: 'sine', dur: 0.5, gain: 0.5, sweepTo: 48 });
  }

  chassisLift() {
    if (!this.ctx) return;
    this._tone({ t: 0, freq: 52, type: 'sine', dur: 1.1, gain: 0.55, sweepTo: 84, sweepTime: 1.0 });
    this._noise({ t: 0.1, dur: 0.9, type: 'lowpass', freq: 240, q: 0.7, gain: 0.28, attack: 0.15 });
    this._tone({ t: 1.02, freq: 190, type: 'triangle', dur: 0.16, gain: 0.32 });       // settle thunk
    this._noise({ t: 1.0, dur: 0.09, type: 'bandpass', freq: 1400, q: 3, gain: 0.14 });
  }

  glassSlide() {
    if (!this.ctx) return;
    this._noise({ t: 0, dur: 0.7, type: 'highpass', freq: 2600, q: 0.6, gain: 0.06, attack: 0.12 });
    this._tone({ t: 0.62, freq: 2400, type: 'sine', dur: 0.09, gain: 0.1 });
  }

  metalSeat() {
    if (!this.ctx) return;
    this._tone({ t: 0, freq: 95, type: 'sine', dur: 0.28, gain: 0.55, sweepTo: 61 });
    this._tone({ t: 0.02, freq: 1180, type: 'triangle', dur: 0.12, gain: 0.14 });
    this._noise({ t: 0, dur: 0.08, type: 'bandpass', freq: 1500, q: 2.5, gain: 0.3 });
  }

  click() {
    if (!this.ctx) return;
    this._noise({ t: 0, dur: 0.03, type: 'bandpass', freq: 2600, q: 5, gain: 0.5 });
    this._tone({ t: 0, freq: 1900, type: 'square', dur: 0.035, gain: 0.06 });
  }

  retentionClick() {
    if (!this.ctx) return;
    this._noise({ t: 0, dur: 0.025, type: 'bandpass', freq: 3400, q: 6, gain: 0.55 });
    this._tone({ t: 0.012, freq: 1300, type: 'triangle', dur: 0.08, gain: 0.28 });
  }

  ramClick() {
    if (!this.ctx) return;
    this._noise({ t: 0, dur: 0.03, type: 'bandpass', freq: 2100, q: 4, gain: 0.5 });
    this._tone({ t: 0.02, freq: 640, type: 'sine', dur: 0.09, gain: 0.3, sweepTo: 480 });
  }

  screwTighten(turns = 5) {
    if (!this.ctx) return;
    for (let i = 0; i < turns; i++) {
      const t = i * 0.115 + Math.random() * 0.02;
      this._noise({ t, dur: 0.03, type: 'bandpass', freq: 3000 + Math.random() * 900, q: 6, gain: 0.34 });
    }
    this._tone({ t: turns * 0.115 + 0.06, freq: 980, type: 'triangle', dur: 0.1, gain: 0.14 });
  }

  gpuSeat() {
    if (!this.ctx) return;
    this._tone({ t: 0, freq: 74, type: 'sine', dur: 0.34, gain: 0.6, sweepTo: 47 });
    this._noise({ t: 0.02, dur: 0.12, type: 'bandpass', freq: 900, q: 2, gain: 0.32 });
    this._tone({ t: 0.3, freq: 1560, type: 'triangle', dur: 0.1, gain: 0.2 });  // bracket latch
  }

  cablePlug() {
    if (!this.ctx) return;
    this._noise({ t: 0, dur: 0.04, type: 'bandpass', freq: 1750, q: 3.5, gain: 0.42 });
    this._tone({ t: 0.03, freq: 420, type: 'sine', dur: 0.07, gain: 0.2 });
  }

  fanSpinUp() {
    if (!this.ctx) return;
    const t0 = this.now();
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(2.6); src.loop = true;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass'; filt.Q.value = 1.1;
    filt.frequency.setValueAtTime(120, t0);
    filt.frequency.exponentialRampToValueAtTime(900, t0 + 2.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.16, t0 + 1.9);
    g.gain.setTargetAtTime(0.05, t0 + 2.2, 0.6);
    src.connect(filt); filt.connect(g); g.connect(this.master);
    src.start(t0); src.stop(t0 + 4);
    this._tone({ t: 0.1, freq: 55, type: 'sine', dur: 2.2, gain: 0.22, sweepTo: 88, sweepTime: 2.0 });
  }

  powerOn() {
    if (!this.ctx) return;
    this._tone({ t: 0, freq: 60, type: 'sine', dur: 1.6, gain: 0.5, sweepTo: 121, sweepTime: 1.3 });
    this._tone({ t: 0.25, freq: 880, type: 'sine', dur: 0.7, gain: 0.055 });
    this._tone({ t: 0.3, freq: 1320, type: 'sine', dur: 0.8, gain: 0.035 });
    this._noise({ t: 0.05, dur: 0.4, type: 'lowpass', freq: 320, gain: 0.3 });
    this._relay(0.0); this._relay(0.42);
  }

  _relay(t) {
    this._noise({ t, dur: 0.025, type: 'bandpass', freq: 2200, q: 7, gain: 0.4 });
  }

  chime() {
    if (!this.ctx) return;
    this._tone({ t: 0, freq: 523.25, type: 'sine', dur: 1.4, gain: 0.12 });
    this._tone({ t: 0.16, freq: 783.99, type: 'sine', dur: 1.6, gain: 0.09 });
  }

  uiTick() {
    if (!this.ctx) return;
    this._tone({ t: 0, freq: 1500, type: 'sine', dur: 0.04, gain: 0.08 });
  }

  startAmbient() {
    if (!this.ctx || this.ambientNodes) return;
    const t0 = this.now();
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(4); src.loop = true;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = 420; filt.Q.value = 0.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.setTargetAtTime(0.045, t0, 1.2);
    const hum = this.ctx.createOscillator();
    hum.type = 'sine'; hum.frequency.value = 58;
    const hg = this.ctx.createGain();
    hg.gain.setValueAtTime(0.0001, t0);
    hg.gain.setTargetAtTime(0.018, t0, 1.5);
    src.connect(filt); filt.connect(g); g.connect(this.master);
    hum.connect(hg); hg.connect(this.master);
    src.start(t0); hum.start(t0);
    this.ambientNodes = { src, hum, g, hg };
  }

  stopAmbient() {
    if (!this.ctx || !this.ambientNodes) return;
    const t0 = this.now();
    const { src, hum, g, hg } = this.ambientNodes;
    g.gain.setTargetAtTime(0.0001, t0, 0.3);
    hg.gain.setTargetAtTime(0.0001, t0, 0.3);
    src.stop(t0 + 2); hum.stop(t0 + 2);
    this.ambientNodes = null;
  }
}

export const audio = new AudioEngine();
