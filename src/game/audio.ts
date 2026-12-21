export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noiseBuffer: AudioBuffer | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 0.6;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, volume: number, delay = 0): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public playSpinStart(): void {
    this.unlock();
    this.playTone(210, 420, 0.09, 'triangle', 0.08);
    this.playNoise(0.08, 1200, 0.04);
  }

  public playReelStop(reelIndex: number): void {
    const base = 300 + reelIndex * 75;
    this.playTone(base, base * 0.62, 0.07, 'square', 0.05);
    this.playNoise(0.04, 1800, 0.035);
  }

  public playPairChime(): void {
    this.playTone(523.25, 523.25, 0.14, 'triangle', 0.09, 0);
    this.playTone(659.25, 659.25, 0.18, 'triangle', 0.09, 0.08);
  }

  public playTripleJackpot(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.28, 'sawtooth', 0.055, i * 0.07);
      this.playTone(n * 0.5, n * 0.5, 0.32, 'triangle', 0.07, i * 0.07);
    });
  }

  public playCoinBonus(): void {
    this.playTone(987.77, 1318.51, 0.14, 'sine', 0.07, 0);
    this.playTone(1318.51, 1567.98, 0.18, 'sine', 0.07, 0.09);
  }

  public playUpgrade(): void {
    this.playTone(392, 523.25, 0.12, 'triangle', 0.08, 0);
    this.playTone(523.25, 659.25, 0.14, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 1046.5, 0.22, 'triangle', 0.09, 0.16);
  }

  public playMeleeHit(heavy = false): void {
    if (heavy) {
      this.playNoise(0.11, 700, 0.08);
      this.playTone(145, 55, 0.14, 'triangle', 0.1);
    } else {
      this.playNoise(0.05, 1600, 0.03);
      this.playTone(220, 120, 0.05, 'square', 0.02);
    }
  }

  public playArrowShoot(): void {
    this.playTone(620, 260, 0.07, 'triangle', 0.025);
  }

  public playExplosion(big = false): void {
    this.playNoise(big ? 0.38 : 0.22, big ? 580 : 820, big ? 0.16 : 0.09);
    this.playTone(big ? 110 : 150, 34, big ? 0.32 : 0.18, 'sine', big ? 0.18 : 0.11);
  }

  public playCannonFire(): void {
    this.playNoise(0.45, 920, 0.18);
    this.playTone(130, 36, 0.4, 'sawtooth', 0.12);
  }

  public playCastleHit(): void {
    this.playNoise(0.16, 480, 0.1);
    this.playTone(95, 42, 0.18, 'triangle', 0.11);
  }

  public playVictory(): void {
    const melody = [392, 523.25, 659.25, 783.99, 659.25, 1046.5];
    const times = [0, 0.12, 0.24, 0.36, 0.5, 0.62];
    melody.forEach((freq, i) => {
      this.playTone(freq, freq, i === melody.length - 1 ? 0.65 : 0.18, 'triangle', 0.1, times[i]);
      this.playTone(freq * 0.5, freq * 0.5, i === melody.length - 1 ? 0.65 : 0.18, 'sawtooth', 0.035, times[i]);
    });
  }

  public playDenied(): void {
    this.playTone(170, 125, 0.09, 'square', 0.045);
  }

  public playMagicTransition(): void {
    this.unlock();
    // Rising mystical harmonic swell
    this.playTone(196, 392, 0.55, 'sine', 0.06, 0);
    this.playTone(293.66, 587.33, 0.58, 'triangle', 0.045, 0.05);
    this.playNoise(0.5, 1400, 0.045, 0.04);
    // Midpoint portal chime
    this.playTone(587.33, 880, 0.35, 'triangle', 0.06, 0.42);
    this.playTone(783.99, 1046.5, 0.45, 'sine', 0.055, 0.48);
    // Opening airy shimmer
    this.playNoise(0.45, 2200, 0.04, 0.55);
  }
}
