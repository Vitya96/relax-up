import { Platform } from 'react-native';

class WimHofAudioEngine {
  private ctx: any = null;
  private masterGain: any = null;
  private isUnlocked = false;

  // Retention drone oscillators & nodes
  private droneOsc1: any = null;
  private droneOsc2: any = null;
  private droneFilter: any = null;
  private droneGain: any = null;
  private isDronePlaying = false;

  public getAudioContext(): any {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          // Calibrated baseline master level (-25% volume reduction for smooth comfort)
          this.masterGain.gain.setValueAtTime(0.75, this.ctx.currentTime);
          this.masterGain.connect(this.ctx.destination);
        }
      } catch {
        // Safe fallback
      }
    }
    return this.ctx;
  }

  // Direct unlock on user click/tap
  public async unlockAudio(): Promise<void> {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
      const ctx = this.getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        await ctx.resume();
        this.isUnlocked = true;
      } else if (ctx) {
        this.isUnlocked = true;
      }
    } catch {}
  }

  // Generate gentle pink noise buffer for warm breath sweeps
  private createNoiseBuffer(seconds: number = 2.5): any {
    const ctx = this.getAudioContext();
    if (!ctx) return null;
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
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  /**
   * Phase 1 - Inhale Sound:
   * Soft, airy rising pitch sweep (band-pass filtered white/pink noise rising from 180 Hz to 420 Hz over 1.8s)
   */
  public playInhale(durationSeconds: number = 1.8): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const buffer = this.createNoiseBuffer(durationSeconds + 0.2);
      if (!buffer) return;

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      // Band-pass filter for airy breath tone
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(2.2, ctx.currentTime);
      filter.frequency.setValueAtTime(180, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + durationSeconds);

      // Smooth gain envelope (soft attack, sustained swell, smooth release)
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.075, ctx.currentTime + durationSeconds * 0.65);
      gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + durationSeconds);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain || ctx.destination);

      source.start();
      source.stop(ctx.currentTime + durationSeconds);
    } catch {}
  }

  /**
   * Phase 1 - Exhale Sound:
   * Gentle warm falling whoosh (filtering down from 320 Hz to 120 Hz over 1.4s)
   */
  public playExhale(durationSeconds: number = 1.4): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const buffer = this.createNoiseBuffer(durationSeconds + 0.2);
      if (!buffer) return;

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      // Lowpass / bandpass falling sweep
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.8, ctx.currentTime);
      filter.frequency.setValueAtTime(320, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + durationSeconds);

      // Smooth gain envelope (immediate soft release, tapering off)
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.07, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSeconds);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain || ctx.destination);

      source.start();
      source.stop(ctx.currentTime + durationSeconds);
    } catch {}
  }

  /**
   * Phase 1 - 30th Breath Cue:
   * Double chime / harmonic singing bowl tone (528 Hz / 432 Hz) announcing final breath before retention
   */
  public playFinalBreathCue(): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const playTone = (freq: number, startDelay: number, dur: number = 2.4) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + startDelay);

        gain.gain.setValueAtTime(0.001, ctx.currentTime + startDelay);
        gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + startDelay + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startDelay + dur);

        osc.connect(gain);
        gain.connect(this.masterGain || ctx.destination);

        osc.start(ctx.currentTime + startDelay);
        osc.stop(ctx.currentTime + startDelay + dur);
      };

      // 432 Hz followed by 528 Hz transformation chime
      playTone(432, 0.0, 2.2);
      playTone(528, 0.28, 2.8);
    } catch {}
  }

  /**
   * Phase 2 - Retention Ambience:
   * Very quiet, ultra-low theta frequency drone (~6 Hz binaural hum at -25% volume)
   * 108 Hz base + 114 Hz binaural offset = 6 Hz theta entrainment
   */
  public startRetentionDrone(): void {
    const ctx = this.getAudioContext();
    if (!ctx || this.isDronePlaying) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      this.stopRetentionDrone();

      this.droneGain = ctx.createGain();
      this.droneGain.gain.setValueAtTime(0.001, ctx.currentTime);
      this.droneGain.gain.linearRampToValueAtTime(0.038, ctx.currentTime + 1.8);

      this.droneFilter = ctx.createBiquadFilter();
      this.droneFilter.type = 'lowpass';
      this.droneFilter.frequency.setValueAtTime(180, ctx.currentTime);

      // Base oscillator: 108 Hz
      this.droneOsc1 = ctx.createOscillator();
      this.droneOsc1.type = 'sine';
      this.droneOsc1.frequency.setValueAtTime(108, ctx.currentTime);

      // Binaural offset oscillator: 114 Hz (+6 Hz theta beat)
      this.droneOsc2 = ctx.createOscillator();
      this.droneOsc2.type = 'sine';
      this.droneOsc2.frequency.setValueAtTime(114, ctx.currentTime);

      this.droneOsc1.connect(this.droneFilter);
      this.droneOsc2.connect(this.droneFilter);
      this.droneFilter.connect(this.droneGain);
      this.droneGain.connect(this.masterGain || ctx.destination);

      this.droneOsc1.start();
      this.droneOsc2.start();
      this.isDronePlaying = true;
    } catch {}
  }

  public stopRetentionDrone(): void {
    if (!this.isDronePlaying || !this.ctx) return;
    try {
      if (this.droneGain) {
        this.droneGain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.6);
      }
      setTimeout(() => {
        try {
          if (this.droneOsc1) {
            this.droneOsc1.stop();
            this.droneOsc1.disconnect();
          }
          if (this.droneOsc2) {
            this.droneOsc2.stop();
            this.droneOsc2.disconnect();
          }
        } catch {}
        this.droneOsc1 = null;
        this.droneOsc2 = null;
        this.droneGain = null;
        this.droneFilter = null;
        this.isDronePlaying = false;
      }, 650);
    } catch {
      this.isDronePlaying = false;
    }
  }

  /**
   * Phase 3 - Recovery Bell:
   * Clear Tibetan singing bowl resonance (528 Hz, 1056 Hz, 264 Hz sub-octave with exponential decay)
   * Marks both the start and finish of the 15-second recovery breath
   */
  public playRecoveryBell(): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const harmonics = [264, 528, 792, 1056];
      const durations = [3.8, 4.2, 2.6, 2.0];
      const weights = [0.12, 0.16, 0.05, 0.035];

      harmonics.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        const dur = durations[idx];
        const weight = weights[idx];

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(weight, ctx.currentTime + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);

        osc.connect(gain);
        gain.connect(this.masterGain || ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + dur);
      });
    } catch {}
  }
}

export const wimHofAudioEngine = new WimHofAudioEngine();
