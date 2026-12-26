// Synthesized Web Audio sound effects inspired by Bejeweled 3
class ElementalAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    // Major pentatonic + octave notes for escalating cascades
    this.cascadeNotes = [
      523.25, // C5
      587.33, // D5
      659.25, // E5
      783.99, // G5
      880.00, // A5
      1046.50, // C6
      1174.66, // D6
      1318.51, // E6
      1567.98, // G6
      1760.00  // A6
    ];
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'sine', volume = 0.14, delay = 0, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration, volume = 0.16, filterFreq = 700, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  playSelect() {
    this.playTone(620, 0.06, 'triangle', 0.08, 0, 740);
  }

  playSwap() {
    this.playTone(340, 0.09, 'sine', 0.09, 0, 520);
  }

  playInvalid() {
    this.playTone(210, 0.11, 'sawtooth', 0.07, 0, 150);
    this.playTone(165, 0.12, 'sawtooth', 0.06, 0.07, 120);
  }

  playMatch(cascadeIndex = 1, count = 3) {
    const idx = Math.min(Math.max(0, cascadeIndex - 1), this.cascadeNotes.length - 1);
    const base = this.cascadeNotes[idx];
    // Crystal triad
    this.playTone(base, 0.28, 'triangle', 0.14, 0);
    this.playTone(base * 1.25, 0.26, 'sine', 0.10, 0.035);
    this.playTone(base * 1.5, 0.30, 'sine', 0.09, 0.07);
    if (count >= 4) {
      this.playTone(base * 2, 0.34, 'triangle', 0.11, 0.10);
    }
  }

  playFlameExplosion() {
    this.playNoise(0.38, 0.24, 900);
    this.playTone(140, 0.34, 'sine', 0.22, 0, 42);
    this.playTone(280, 0.22, 'triangle', 0.12, 0.02, 70);
  }

  playStarBlast() {
    this.playNoise(0.32, 0.16, 2200);
    this.playTone(440, 0.35, 'sawtooth', 0.09, 0, 1320);
    this.playTone(660, 0.35, 'triangle', 0.12, 0.03, 1760);
    this.playTone(880, 0.30, 'sine', 0.11, 0.06, 2200);
  }

  playHypercube() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    chord.forEach((f, i) => {
      this.playTone(f, 0.45, 'sine', 0.10, i * 0.045);
      this.playTone(f * 1.5, 0.35, 'triangle', 0.06, i * 0.045 + 0.02);
    });
    this.playNoise(0.45, 0.14, 1800, 0.08);
  }

  playTimeBonus() {
    this.playTone(880, 0.16, 'triangle', 0.13, 0);
    this.playTone(1318.5, 0.26, 'sine', 0.14, 0.09);
  }

  playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this.playTone(f, 0.36, 'triangle', 0.13, i * 0.07);
    });
  }

  playGameOver() {
    const notes = [523.25, 440, 349.23, 261.63];
    notes.forEach((f, i) => {
      this.playTone(f, 0.4, 'sine', 0.12, i * 0.12);
    });
  }
}

window.ElementalAudio = ElementalAudio;
