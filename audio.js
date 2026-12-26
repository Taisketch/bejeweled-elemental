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

  playNoise(duration, volume = 0.16, filterFreq = 700, delay = 0, filterType = 'lowpass', q = 1, endFreq = 120) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(filterFreq, now);
    if (endFreq && endFreq !== filterFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.025, duration * 0.25));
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
    this.playTone(base, 0.26, 'triangle', 0.11, 0);
    this.playTone(base * 1.25, 0.24, 'sine', 0.08, 0.035);
    this.playTone(base * 1.5, 0.28, 'sine', 0.07, 0.07);
    if (count >= 4) {
      this.playTone(base * 2, 0.32, 'triangle', 0.09, 0.10);
    }
  }

  // Element-specific combo sound effects:
  // 0: Fuego (whoosh + ember crackle), 1: Agua (droplet bloops + splash),
  // 2: Tierra (stone thud + gravel crunch), 3: Viento (whistling breeze),
  // 4: Hojas (crisp leaf rustle + natural wood pluck)
  playElementSound(elementType, cascadeIndex = 1) {
    const intensity = Math.min(1.45, 0.9 + (cascadeIndex - 1) * 0.12);
    const pitchBoost = 1 + Math.min(6, cascadeIndex - 1) * 0.06;

    switch (elementType) {
      case 0: // FUEGO — Llamarada cálida y chispas crepitantes
        this.playNoise(0.30, 0.16 * intensity, 380 * pitchBoost, 0, 'bandpass', 1.4, 1500 * pitchBoost);
        this.playNoise(0.18, 0.10 * intensity, 1400, 0.09, 'bandpass', 2.2, 480);
        // Subtle ember crackle pops
        this.playNoise(0.035, 0.13 * intensity, 2800, 0.04, 'highpass', 1.5, 1800);
        this.playNoise(0.03, 0.11 * intensity, 3400, 0.11, 'highpass', 1.8, 2000);
        this.playTone(135 * pitchBoost, 0.20, 'sawtooth', 0.045 * intensity, 0, 75);
        break;

      case 1: // AGUA — Gotas resonantes (bloop) y suave salpicadura
        this.playTone(430 * pitchBoost, 0.11, 'sine', 0.13 * intensity, 0, 960 * pitchBoost);
        this.playTone(580 * pitchBoost, 0.10, 'sine', 0.11 * intensity, 0.06, 1280 * pitchBoost);
        if (cascadeIndex >= 2) {
          this.playTone(760 * pitchBoost, 0.11, 'sine', 0.10 * intensity, 0.12, 1620 * pitchBoost);
        }
        this.playNoise(0.16, 0.07 * intensity, 2600, 0.02, 'bandpass', 1.6, 1100);
        break;

      case 2: // TIERRA — Golpe de piedra/tierra y crujido de cubitos
        this.playTone(145, 0.19, 'triangle', 0.18 * intensity, 0, 52);
        this.playTone(95, 0.22, 'sine', 0.16 * intensity, 0.01, 42);
        this.playNoise(0.11, 0.16 * intensity, 520, 0, 'lowpass', 1.2, 160);
        this.playNoise(0.09, 0.12 * intensity, 900, 0.06, 'bandpass', 1.8, 300);
        this.playNoise(0.07, 0.09 * intensity, 750, 0.12, 'bandpass', 2.0, 260);
        break;

      case 3: // VIENTO — Ráfaga silbante y brisa envolvente
        this.playNoise(0.36, 0.14 * intensity, 620 * pitchBoost, 0, 'bandpass', 4.2, 1850 * pitchBoost);
        this.playNoise(0.24, 0.09 * intensity, 1650 * pitchBoost, 0.12, 'bandpass', 3.5, 760 * pitchBoost);
        this.playTone(720 * pitchBoost, 0.28, 'sine', 0.055 * intensity, 0.03, 1140 * pitchBoost);
        break;

      case 4: // HOJAS — Susurro fresco de hojas y toque natural de madera
        this.playNoise(0.10, 0.11 * intensity, 3200, 0, 'bandpass', 2.2, 2200);
        this.playNoise(0.11, 0.10 * intensity, 3800, 0.065, 'bandpass', 2.4, 2600);
        this.playNoise(0.12, 0.08 * intensity, 2900, 0.13, 'bandpass', 2.0, 1900);
        // Crisp organic marimba/wood pluck
        this.playTone(698 * pitchBoost, 0.10, 'triangle', 0.09 * intensity, 0.02, 523 * pitchBoost);
        this.playTone(1046 * pitchBoost, 0.09, 'sine', 0.06 * intensity, 0.07, 880 * pitchBoost);
        break;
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
