// Generated WebAudio: a soft marimba-and-pad loop for the vale, plus small
// chimes for pickups, tasks and the runabout. No audio files, no network.

export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.step = 0;
    this.timer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startMusic();
  }

  tone(freq, dur, type = 'sine', vol = 0.16, when = 0, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // A lazy pentatonic wander over a warm pad: the vale at walking pace.
  startMusic() {
    const scale = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3];
    const chords = [[130.8, 196.0, 261.6], [110.0, 164.8, 220.0], [87.3, 130.8, 174.6], [98.0, 146.8, 196.0]];
    const tick = () => {
      if (!this.ctx) return;
      const s = this.step++;
      if (s % 8 === 0) {
        const chord = chords[(s / 8) % chords.length | 0];
        for (const f of chord) this.tone(f, 3.4, 'triangle', 0.045);
      }
      if (s % 2 === 0) {
        const note = scale[(s * 3 + ((s / 8) | 0)) % scale.length];
        this.tone(note, 0.55, 'sine', 0.07);
        this.tone(note * 2, 0.3, 'sine', 0.02);
      }
      this.timer = setTimeout(tick, 340);
    };
    tick();
  }

  pickup() { this.tone(880, 0.18, 'sine', 0.14); this.tone(1318, 0.28, 'sine', 0.12, 0.07); }
  mote() { this.tone(1568, 0.22, 'sine', 0.1); this.tone(2093, 0.3, 'sine', 0.07, 0.05); }
  taskDone() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.14, i * 0.09)); }
  talk() { this.tone(660, 0.12, 'triangle', 0.08); this.tone(880, 0.16, 'triangle', 0.08, 0.08); }
  door() { this.tone(220, 0.16, 'square', 0.05, 0, -60); this.tone(440, 0.2, 'triangle', 0.09, 0.1); }
  engine(speed01) {
    if (!this.ctx || this.muted || speed01 < 0.05) return;
    this.tone(70 + speed01 * 90, 0.16, 'sawtooth', 0.028, 0, speed01 * 30);
  }
  splash() { this.tone(320, 0.25, 'sine', 0.06, 0, -180); }
  festival() {
    [392, 523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.15, i * 0.13));
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
