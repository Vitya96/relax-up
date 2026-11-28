import { Platform } from 'react-native';

class NatureAudioEngine {
  private ctx: any = null;
  private masterGain: any = null;
  private ambientGain: any = null;
  private isUnlocked = false;
  private ambientOscillators: any[] = [];
  private ambientNoiseSource: any = null;
  private isAmbientPlaying = false;

  private getAudioContext(): any {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          // Calibrated baseline master level (-25% volume reduction for gentle comfort)
          this.masterGain.gain.setValueAtTime(0.75, this.ctx.currentTime);
          this.masterGain.connect(this.ctx.destination);

          this.ambientGain = this.ctx.createGain();
          this.ambientGain.gain.setValueAtTime(0.22, this.ctx.currentTime);
          this.ambientGain.connect(this.masterGain);
        }
      } catch {
        // Safe fallback
      }
    }
    return this.ctx;
  }

  // iOS Safari requires audio context resume on user touch
  public unlockAudio(): void {
    if (this.isUnlocked || Platform.OS !== 'web') return;
    const ctx = this.getAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().then(() => {
          this.isUnlocked = true;
        }).catch(() => {});
      } else {
        this.isUnlocked = true;
      }
    }
  }

  // Generate gentle 1/f pink noise buffer for warm nature rain/wind (calibrated -25% softer)
  private createWarmPinkNoiseBuffer(ctx: any, seconds: number = 5): any {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      // Calibrated -25% level: 0.06 instead of 0.08
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  // Start soothing procedural ambient nature soundscape (-25% calibrated volume)
  public startAmbient(volume: number = 0.26): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    this.unlockAudio();

    if (this.isAmbientPlaying) {
      this.setAmbientVolume(volume);
      return;
    }

    try {
      this.stopAmbient();

      // 1. Warm harmonic pad (432Hz fundamental + warm fifth & sub)
      const frequencies = [108, 162, 216];
      this.ambientOscillators = frequencies.map((freq, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        // Calibrated -25% softer weights
        const weight = idx === 0 ? 0.05 : 0.03 / (idx + 1);
        oscGain.gain.setValueAtTime(weight, ctx.currentTime);

        osc.connect(oscGain);
        oscGain.connect(this.ambientGain);
        osc.start();
        return osc;
      });

      // 2. Soft filtered pink noise (resembling gentle forest rustle)
      const noiseBuffer = this.createWarmPinkNoiseBuffer(ctx, 4);
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, ctx.currentTime);

      noiseSource.connect(filter);
      filter.connect(this.ambientGain);
      noiseSource.start();
      this.ambientNoiseSource = noiseSource;

      this.ambientGain.gain.setValueAtTime(Math.max(0, Math.min(1, volume * 0.75)), ctx.currentTime);
      this.isAmbientPlaying = true;
    } catch {
      // Safe fallback
    }
  }

  public setAmbientVolume(volume: number): void {
    const ctx = this.getAudioContext();
    if (!ctx || !this.ambientGain) return;
    try {
      this.ambientGain.gain.setValueAtTime(Math.max(0, Math.min(1, volume * 0.75)), ctx.currentTime);
    } catch {}
  }

  public stopAmbient(): void {
    try {
      this.ambientOscillators.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {}
      });
      this.ambientOscillators = [];

      if (this.ambientNoiseSource) {
        try {
          this.ambientNoiseSource.stop();
          this.ambientNoiseSource.disconnect();
        } catch {}
        this.ambientNoiseSource = null;
      }
      this.isAmbientPlaying = false;
    } catch {}
  }

  public setMasterVolume(vol: number, fadeSeconds: number = 0): void {
    const ctx = this.getAudioContext();
    if (!ctx || !this.masterGain) return;
    try {
      const target = Math.max(0, Math.min(1, vol * 0.75));
      if (fadeSeconds > 0) {
        this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, ctx.currentTime);
        this.masterGain.gain.linearRampToValueAtTime(target, ctx.currentTime + fadeSeconds);
      } else {
        this.masterGain.gain.setValueAtTime(target, ctx.currentTime);
      }
    } catch {}
  }

  // Soft Tibetan singing bowl chime on breath phase change (calibrated -25% lower gain)
  public playPhaseChime(): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    this.unlockAudio();

    try {
      const fundamental = 432;
      const harmonics = [fundamental, fundamental * 2.02, fundamental * 3.01];

      harmonics.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, ctx.currentTime);

        // Calibrated 25% lower than previous 0.16 and 0.06
        const initialVol = i === 0 ? 0.12 : 0.045;
        gain.gain.setValueAtTime(initialVol, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.8);

        osc.connect(gain);
        gain.connect(this.masterGain || ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 1.8);
      });
    } catch {}
  }

  // Wim Hof breath whoosh sound (gentle filtered white/pink sweep)
  public playBreathWhoosh(type: 'inhale' | 'exhale'): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    this.unlockAudio();

    try {
      const buffer = this.createWarmPinkNoiseBuffer(ctx, 1.2);
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';

      const gain = ctx.createGain();
      const dur = type === 'inhale' ? 1.6 : 1.2;

      if (type === 'inhale') {
        filter.frequency.setValueAtTime(250, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(750, ctx.currentTime + dur);
        gain.gain.setValueAtTime(0.01, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + dur * 0.7);
        gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + dur);
      } else {
        filter.frequency.setValueAtTime(650, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + dur);
        gain.gain.setValueAtTime(0.07, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      }

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain || ctx.destination);

      source.start();
      source.stop(ctx.currentTime + dur);
    } catch {}
  }

  // Wim Hof distinct double chime on breath #30
  public playDoubleChime(): void {
    this.playPhaseChime();
    setTimeout(() => {
      this.playPhaseChime();
    }, 280);
  }

  // Resonant Singing Bowl completion tone (end of 15s recovery breath)
  public playSingingBowl(): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    this.unlockAudio();

    try {
      const frequencies = [216, 432, 648];
      frequencies.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, ctx.currentTime);

        const initGain = i === 0 ? 0.15 : 0.06;
        gain.gain.setValueAtTime(initGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3.2);

        osc.connect(gain);
        gain.connect(this.masterGain || ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 3.2);
      });
    } catch {}
  }
}

export const natureAudioEngine = new NatureAudioEngine();
