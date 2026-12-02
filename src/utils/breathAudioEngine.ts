import { Platform } from 'react-native';

class BreathAudioEngine {
  private ctx: any = null;
  private masterGain: any = null;
  private ambientGain: any = null;
  private breathNoiseBuffer: any = null;
  private enabled = true;

  // Track currently playing breath nodes so pause/reset stops them cleanly
  private activeBreathSource: any = null;
  private activeBreathGain: any = null;

  // Retention theta binaural pad nodes (432 Hz)
  private retentionOscillators: any[] = [];
  private retentionFilter: any = null;
  private retentionGain: any = null;
  private isRetentionPlaying = false;

  // Standard session ambient nodes
  private ambientOscillators: any[] = [];
  private ambientNoiseSource: any = null;
  private isAmbientPlaying = false;

  public getAudioContext(): any {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          // Calibrated -25% comfortable master output
          this.masterGain.gain.setValueAtTime(this.enabled ? 0.75 : 0.0, this.ctx.currentTime);
          this.masterGain.connect(this.ctx.destination);

          this.ambientGain = this.ctx.createGain();
          this.ambientGain.gain.setValueAtTime(0.18, this.ctx.currentTime);
          this.ambientGain.connect(this.masterGain);
        }
      } catch {
        // Safe fallback when Web Audio is unavailable
      }
    }
    return this.ctx;
  }

  /**
   * Create and resume AudioContext on the user's first tap (Web & Mobile Safari safe)
   */
  public async unlockAudio(): Promise<void> {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
      const ctx = this.getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {}
  }

  public setEnabled(enabled: boolean): void {
    try {
      this.enabled = enabled;
      const ctx = this.getAudioContext();
      if (ctx && this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(enabled ? 0.75 : 0.0, now + 0.15);
      }
      if (!enabled) {
        this.stopActiveBreath();
        this.stopRetentionHold();
        this.stopAmbient();
      }
    } catch {}
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Multi-texture pink/oceanic noise buffer for smooth, click-free breathing synthesis
   */
  private getBreathNoiseBuffer(): any {
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return null;
      if (this.breathNoiseBuffer) return this.breathNoiseBuffer;

      const seconds = 8;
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
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
        b6 = white * 0.115926;

        data[i] = pink * 0.82 + white * 0.014;
      }

      this.breathNoiseBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  public stopActiveBreath(): void {
    try {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (this.activeBreathGain) {
        this.activeBreathGain.gain.cancelScheduledValues(now);
        this.activeBreathGain.gain.setValueAtTime(this.activeBreathGain.gain.value, now);
        this.activeBreathGain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
      }
      const oldSource = this.activeBreathSource;
      this.activeBreathSource = null;
      this.activeBreathGain = null;
      setTimeout(() => {
        try {
          oldSource?.stop();
          oldSource?.disconnect();
        } catch {}
      }, 90);
    } catch {}
  }

  /**
   * Helper to synthesize harmonic chimes / bowls safely
   */
  private playHarmonicTone(
    frequencies: number[],
    weights: number[],
    duration: number,
    delaySeconds: number = 0
  ): void {
    try {
      if (!this.enabled) return;
      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const startTime = ctx.currentTime + delaySeconds;
      frequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        const peak = weights[idx] ?? 0.05;
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(peak, startTime + 0.045);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(gain);
        gain.connect(this.masterGain || ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.05);
      });
    } catch {}
  }

  /**
   * 1. Round Announcement via Harmonic Tibetan Bowl Gongs (432 Hz):
   * - Round 1: 1 deep strike
   * - Round 2: 2 consecutive strikes
   * - Round 3+: 3+ consecutive strikes
   */
  public playRoundAnnouncement(roundNumber: number): void {
    try {
      if (!this.enabled) return;
      const count = Math.max(1, Math.min(5, roundNumber));
      for (let i = 0; i < count; i++) {
        this.playHarmonicTone(
          [216, 432, 864],
          [0.075, 0.11, 0.032],
          2.6,
          i * 0.44
        );
      }
    } catch {}
  }

  /**
   * 2a. Paced Inhale (~1.8s):
   * Band-pass filtered air/ocean swell sweeping smoothly upward 160 Hz -> 480 Hz
   * with natural volume crescendo.
   */
  public playInhale(durationSeconds: number = 1.8): void {
    try {
      if (!this.enabled) return;
      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      this.stopActiveBreath();

      const buffer = this.getBreathNoiseBuffer();
      if (!buffer) return;

      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      // Band-pass sweep 160 Hz -> 480 Hz (Q = 1.6)
      const bandPass = ctx.createBiquadFilter();
      bandPass.type = 'bandpass';
      bandPass.Q.setValueAtTime(1.6, now);
      bandPass.frequency.setValueAtTime(160, now);
      bandPass.frequency.exponentialRampToValueAtTime(480, now + durationSeconds);

      // Warm chest-depth lowshelf (~120 Hz)
      const warmthShelf = ctx.createBiquadFilter();
      warmthShelf.type = 'lowshelf';
      warmthShelf.frequency.setValueAtTime(120, now);
      warmthShelf.gain.setValueAtTime(5.0, now);

      // Natural crescendo peaking near end of inhale
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.002, now);
      gain.gain.exponentialRampToValueAtTime(0.105, now + durationSeconds * 0.8);
      gain.gain.linearRampToValueAtTime(0.001, now + durationSeconds);

      source.connect(bandPass);
      bandPass.connect(warmthShelf);
      warmthShelf.connect(gain);
      gain.connect(this.masterGain || ctx.destination);

      source.start(now);
      source.stop(now + durationSeconds + 0.04);

      this.activeBreathSource = source;
      this.activeBreathGain = gain;
    } catch {}
  }

  /**
   * 2b. Paced Exhale (~1.4s):
   * Gentle warm falling release sweeping 400 Hz -> 110 Hz with soft volume fade.
   */
  public playExhale(durationSeconds: number = 1.4): void {
    try {
      if (!this.enabled) return;
      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      this.stopActiveBreath();

      const buffer = this.getBreathNoiseBuffer();
      if (!buffer) return;

      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      // Falling airway filter sweep 400 Hz -> 110 Hz
      const bandPass = ctx.createBiquadFilter();
      bandPass.type = 'bandpass';
      bandPass.Q.setValueAtTime(1.4, now);
      bandPass.frequency.setValueAtTime(400, now);
      bandPass.frequency.exponentialRampToValueAtTime(110, now + durationSeconds);

      const warmthShelf = ctx.createBiquadFilter();
      warmthShelf.type = 'lowshelf';
      warmthShelf.frequency.setValueAtTime(120, now);
      warmthShelf.gain.setValueAtTime(4.5, now);

      const gain = ctx.createGain();
      const attackDur = Math.min(0.15, durationSeconds * 0.12);
      gain.gain.setValueAtTime(0.002, now);
      gain.gain.linearRampToValueAtTime(0.095, now + attackDur);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSeconds);

      source.connect(bandPass);
      bandPass.connect(warmthShelf);
      warmthShelf.connect(gain);
      gain.connect(this.masterGain || ctx.destination);

      source.start(now);
      source.stop(now + durationSeconds + 0.04);

      this.activeBreathSource = source;
      this.activeBreathGain = gain;
    } catch {}
  }

  /**
   * 3a. Breath #29 Shimmer:
   * Ethereal harmonic shimmer behind the inhale signalling 1 breath remaining
   */
  public playBreath29Shimmer(): void {
    try {
      this.playHarmonicTone([648, 864, 1296], [0.032, 0.025, 0.015], 1.8, 0.15);
    } catch {}
  }

  /**
   * 3b. Breath #30 Final Retention Cue:
   * Bright, crystalline double chime / koshi bell tone right as exhale finishes
   */
  public playKoshiDoubleChime(): void {
    try {
      this.playHarmonicTone([864, 1296, 1728], [0.075, 0.045, 0.02], 2.4, 0);
      this.playHarmonicTone([1056, 1584, 2112], [0.085, 0.05, 0.022], 2.8, 0.22);
    } catch {}
  }

  /**
   * 4. Breath Retention Atmosphere (1–5 min):
   * Complete silence for breath sounds, ultra-subtle warm 432 Hz theta binaural pad (-25% volume)
   */
  public startRetentionHold(): void {
    try {
      this.stopActiveBreath();
      if (!this.enabled) return;

      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      if (this.isRetentionPlaying) return;
      this.stopRetentionHold();

      const now = ctx.currentTime;
      this.retentionGain = ctx.createGain();
      // Calibrated ultra-subtle theta pad at -25% master level
      this.retentionGain.gain.setValueAtTime(0.0001, now);
      this.retentionGain.gain.linearRampToValueAtTime(0.03, now + 2.5);

      this.retentionFilter = ctx.createBiquadFilter();
      this.retentionFilter.type = 'lowpass';
      this.retentionFilter.frequency.setValueAtTime(520, now);

      // Warm 432 Hz theta binaural pad (6 Hz beat: 108/114 Hz & 432/438 Hz)
      const chordSpecs: { freq: number; weight: number; pan: number }[] = [
        { freq: 108, weight: 0.45, pan: -0.35 },
        { freq: 114, weight: 0.35, pan: 0.35 },
        { freq: 216, weight: 0.22, pan: 0 },
        { freq: 432, weight: 0.16, pan: -0.4 },
        { freq: 438, weight: 0.12, pan: 0.4 },
      ];

      this.retentionOscillators = chordSpecs.map(({ freq, weight, pan }) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        const oscGain = ctx.createGain();
        oscGain.gain.setValueAtTime(weight, now);
        osc.connect(oscGain);

        if (typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner();
          panner.pan.setValueAtTime(pan, now);
          oscGain.connect(panner);
          panner.connect(this.retentionFilter);
        } else {
          oscGain.connect(this.retentionFilter);
        }

        osc.start(now);
        return osc;
      });

      this.retentionFilter.connect(this.retentionGain);
      this.retentionGain.connect(this.masterGain || ctx.destination);
      this.isRetentionPlaying = true;
    } catch {}
  }

  public stopRetentionHold(): void {
    try {
      if (!this.isRetentionPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (this.retentionGain) {
        this.retentionGain.gain.cancelScheduledValues(now);
        this.retentionGain.gain.setValueAtTime(this.retentionGain.gain.value, now);
        this.retentionGain.gain.linearRampToValueAtTime(0.0001, now + 0.6);
      }

      const oldOscs = [...this.retentionOscillators];
      this.retentionOscillators = [];
      this.retentionGain = null;
      this.retentionFilter = null;
      this.isRetentionPlaying = false;

      setTimeout(() => {
        oldOscs.forEach((osc) => {
          try {
            osc?.stop();
            osc?.disconnect();
          } catch {}
        });
      }, 650);
    } catch {
      this.isRetentionPlaying = false;
    }
  }

  /**
   * 5a. Recovery Breath Signal:
   * Clear, resonant singing bowl strike (528 Hz transformation frequency)
   */
  public playRecovery528Bowl(): void {
    try {
      this.playHarmonicTone([264, 528, 1056], [0.085, 0.135, 0.045], 4.0);
    } catch {}
  }

  /**
   * 5b. End of 15-Second Recovery Hold:
   * Gentle descending triad chime (648 Hz -> 528 Hz -> 432 Hz) signaling release & relax
   */
  public playDescendingTriadChime(): void {
    try {
      this.playHarmonicTone([648, 1296], [0.075, 0.025], 2.2, 0.0);
      this.playHarmonicTone([528, 1056], [0.08, 0.025], 2.4, 0.24);
      this.playHarmonicTone([432, 864], [0.09, 0.03], 3.0, 0.48);
    } catch {}
  }

  public playHoldTransitionChime(): void {
    try {
      this.playHarmonicTone([432, 648], [0.07, 0.025], 2.4);
    } catch {}
  }

  // --- Background stillness pad for standard sessions ---

  public startAmbient(volume: number = 0.20): void {
    try {
      if (!this.enabled) return;
      const ctx = this.getAudioContext();
      if (!ctx) return;

      if (this.isAmbientPlaying) {
        this.setAmbientVolume(volume);
        return;
      }

      this.stopAmbient();
      const now = ctx.currentTime;

      const frequencies = [108, 216, 432];
      this.ambientOscillators = frequencies.map((freq, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        const weight = idx === 0 ? 0.04 : 0.02 / (idx + 1);
        oscGain.gain.setValueAtTime(weight, now);

        osc.connect(oscGain);
        oscGain.connect(this.ambientGain);
        osc.start(now);
        return osc;
      });

      const noiseBuffer = this.getBreathNoiseBuffer();
      if (noiseBuffer) {
        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = noiseBuffer;
        noiseSource.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(400, now);

        noiseSource.connect(filter);
        filter.connect(this.ambientGain);
        noiseSource.start(now);
        this.ambientNoiseSource = noiseSource;
      }

      this.ambientGain.gain.setValueAtTime(Math.max(0, Math.min(1, volume * 0.75)), now);
      this.isAmbientPlaying = true;
    } catch {}
  }

  public setAmbientVolume(volume: number): void {
    try {
      const ctx = this.getAudioContext();
      if (!ctx || !this.ambientGain) return;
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
}

export const breathAudioEngine = new BreathAudioEngine();
