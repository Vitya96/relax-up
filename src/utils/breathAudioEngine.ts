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

  // Retention stillness hum nodes
  private retentionOscSub: any = null;
  private retentionOsc1: any = null;
  private retentionOsc2: any = null;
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
   * Unlock AudioContext on first user interaction (iOS Safari / mobile requirement)
   */
  public async unlockAudio(): Promise<void> {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
      const audioCtx = this.getAudioContext();
      if (audioCtx && audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
    } catch {}
  }

  public setEnabled(enabled: boolean): void {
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
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Multi-texture breath noise buffer blending 1/f pink noise (chest body)
   * with subtle white air turbulence (throat/nasal airflow).
   */
  private getBreathNoiseBuffer(): any {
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

      // Natural human airflow blend: 78% warm pink chest texture + 22% gentle air white turbulence
      data[i] = pink * 0.78 + white * 0.018;
    }

    this.breathNoiseBuffer = buffer;
    return buffer;
  }

  public stopActiveBreath(): void {
    if (!this.ctx) return;
    try {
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
   * 1. Human Inhale (Глибокий вдих людини):
   * - Band-pass filter swept smoothly 200 Hz -> 650 Hz (Q = 1.8)
   * - Low-frequency warmth boost (~120 Hz) for chest body & depth
   * - Exponential attack curve peaking at top of inhale
   */
  public playInhale(durationSeconds: number = 1.8): void {
    if (!this.enabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      this.stopActiveBreath();

      const buffer = this.getBreathNoiseBuffer();
      if (!buffer) return;

      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      // Stage 1: Airway band-pass sweep (200 Hz -> 650 Hz, Q = 1.8)
      const bandPass = ctx.createBiquadFilter();
      bandPass.type = 'bandpass';
      bandPass.Q.setValueAtTime(1.8, now);
      bandPass.frequency.setValueAtTime(200, now);
      bandPass.frequency.exponentialRampToValueAtTime(650, now + durationSeconds);

      // Stage 2: Low-frequency chest warmth boost (~120 Hz)
      const warmthShelf = ctx.createBiquadFilter();
      warmthShelf.type = 'lowshelf';
      warmthShelf.frequency.setValueAtTime(120, now);
      warmthShelf.gain.setValueAtTime(6.5, now);

      // Stage 3: Soft throat/chest formant rounding
      const formantPeak = ctx.createBiquadFilter();
      formantPeak.type = 'peaking';
      formantPeak.frequency.setValueAtTime(310, now);
      formantPeak.Q.setValueAtTime(1.1, now);
      formantPeak.gain.setValueAtTime(2.5, now);

      // Exponential crescendo reaching peak right at top of inhale
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.002, now);
      gain.gain.exponentialRampToValueAtTime(0.115, now + durationSeconds * 0.82);
      gain.gain.linearRampToValueAtTime(0.001, now + durationSeconds);

      source.connect(bandPass);
      bandPass.connect(warmthShelf);
      warmthShelf.connect(formantPeak);
      formantPeak.connect(gain);
      gain.connect(this.masterGain || ctx.destination);

      source.start(now);
      source.stop(now + durationSeconds + 0.04);

      this.activeBreathSource = source;
      this.activeBreathGain = gain;
    } catch {}
  }

  /**
   * 2. Human Exhale (Природний м'який видих):
   * - Band-pass filter swept downwards 520 Hz -> 140 Hz (soft decelerating envelope)
   * - Natural decrescendo mimicking relaxed passive exhalation
   */
  public playExhale(durationSeconds: number = 1.4): void {
    if (!this.enabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      this.stopActiveBreath();

      const buffer = this.getBreathNoiseBuffer();
      if (!buffer) return;

      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      // Stage 1: Descending airway sweep (520 Hz -> 140 Hz)
      const bandPass = ctx.createBiquadFilter();
      bandPass.type = 'bandpass';
      bandPass.Q.setValueAtTime(1.5, now);
      bandPass.frequency.setValueAtTime(520, now);
      bandPass.frequency.exponentialRampToValueAtTime(140, now + durationSeconds);

      // Stage 2: Warm low-end body (~120 Hz)
      const warmthShelf = ctx.createBiquadFilter();
      warmthShelf.type = 'lowshelf';
      warmthShelf.frequency.setValueAtTime(120, now);
      warmthShelf.gain.setValueAtTime(5.0, now);

      // Natural soft attack & decelerating passive decrescendo
      const gain = ctx.createGain();
      const attackDur = Math.min(0.18, durationSeconds * 0.14);
      gain.gain.setValueAtTime(0.002, now);
      gain.gain.linearRampToValueAtTime(0.105, now + attackDur);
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
   * 3. Retention Phase (Затримка дихання):
   * - Stops breath noise completely
   * - Delicate warm 432 Hz / 528 Hz singing bowl resonance with long decay
   * - Ultra-subtle warm background stillness hum (-25% volume calibrated)
   */
  public startRetentionHold(): void {
    this.stopActiveBreath();
    if (!this.enabled) return;

    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // Play warm long-decay singing bowl marking start of breath hold
    this.playHarmonicTone([216, 432, 528], [0.09, 0.10, 0.06], 4.8);

    if (this.isRetentionPlaying) return;
    try {
      this.stopRetentionHold();

      const now = ctx.currentTime;
      this.retentionGain = ctx.createGain();
      // Ultra-subtle stillness hum (-25% master * 0.028)
      this.retentionGain.gain.setValueAtTime(0.0001, now);
      this.retentionGain.gain.linearRampToValueAtTime(0.028, now + 2.4);

      this.retentionFilter = ctx.createBiquadFilter();
      this.retentionFilter.type = 'lowpass';
      this.retentionFilter.frequency.setValueAtTime(480, now);

      this.retentionOscSub = ctx.createOscillator();
      this.retentionOscSub.type = 'sine';
      this.retentionOscSub.frequency.setValueAtTime(108, now);

      this.retentionOsc1 = ctx.createOscillator();
      this.retentionOsc1.type = 'sine';
      this.retentionOsc1.frequency.setValueAtTime(216, now);

      this.retentionOsc2 = ctx.createOscillator();
      this.retentionOsc2.type = 'sine';
      this.retentionOsc2.frequency.setValueAtTime(432, now);

      const gSub = ctx.createGain();
      gSub.gain.setValueAtTime(0.55, now);
      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.32, now);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.14, now);

      this.retentionOscSub.connect(gSub);
      this.retentionOsc1.connect(g1);
      this.retentionOsc2.connect(g2);

      gSub.connect(this.retentionFilter);
      g1.connect(this.retentionFilter);
      g2.connect(this.retentionFilter);

      this.retentionFilter.connect(this.retentionGain);
      this.retentionGain.connect(this.masterGain || ctx.destination);

      this.retentionOscSub.start(now);
      this.retentionOsc1.start(now);
      this.retentionOsc2.start(now);
      this.isRetentionPlaying = true;
    } catch {}
  }

  public stopRetentionHold(): void {
    if (!this.isRetentionPlaying || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.retentionGain) {
        this.retentionGain.gain.cancelScheduledValues(now);
        this.retentionGain.gain.setValueAtTime(this.retentionGain.gain.value, now);
        this.retentionGain.gain.linearRampToValueAtTime(0.0001, now + 0.55);
      }

      const oscSub = this.retentionOscSub;
      const osc1 = this.retentionOsc1;
      const osc2 = this.retentionOsc2;

      this.retentionOscSub = null;
      this.retentionOsc1 = null;
      this.retentionOsc2 = null;
      this.retentionGain = null;
      this.retentionFilter = null;
      this.isRetentionPlaying = false;

      setTimeout(() => {
        try {
          oscSub?.stop();
          oscSub?.disconnect();
          osc1?.stop();
          osc1?.disconnect();
          osc2?.stop();
          osc2?.disconnect();
        } catch {}
      }, 600);
    } catch {
      this.isRetentionPlaying = false;
    }
  }

  /**
   * Shared harmonic singing bowl synthesizer
   */
  private playHarmonicTone(
    frequencies: number[],
    weights: number[],
    duration: number,
    delaySeconds: number = 0
  ): void {
    if (!this.enabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const startTime = ctx.currentTime + delaySeconds;
      frequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        const peak = weights[idx] ?? 0.05;
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(peak, startTime + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(gain);
        gain.connect(this.masterGain || ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.05);
      });
    } catch {}
  }

  /**
   * Double harmonic chime on breath #30 signalling last breath before retention
   */
  public playDoubleChime(): void {
    this.playHarmonicTone([432, 864], [0.095, 0.035], 2.2, 0);
    this.playHarmonicTone([528, 1056], [0.105, 0.04], 2.6, 0.26);
  }

  /**
   * 4a. Recovery Breath Start: Clear pure singing bowl chime at recovery inhale
   */
  public playRecoveryStartChime(): void {
    this.playHarmonicTone([264, 528, 1056], [0.09, 0.13, 0.045], 3.8);
  }

  /**
   * 4b. Recovery Breath Finish (0s): Soft fading chime signalling "Relax and exhale"
   */
  public playRecoveryEndChime(): void {
    this.playHarmonicTone([216, 432, 648], [0.075, 0.085, 0.025], 3.2);
  }

  /**
   * Gentle transition chime for Box / 4-7-8 breath holds
   */
  public playHoldTransitionChime(): void {
    this.playHarmonicTone([432, 648], [0.07, 0.025], 2.4);
  }

  // --- Background nature stillness pad for standard sessions ---

  public startAmbient(volume: number = 0.20): void {
    if (!this.enabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    if (this.isAmbientPlaying) {
      this.setAmbientVolume(volume);
      return;
    }

    try {
      this.stopAmbient();
      const now = ctx.currentTime;

      const frequencies = [108, 162, 216];
      this.ambientOscillators = frequencies.map((freq, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        const weight = idx === 0 ? 0.04 : 0.022 / (idx + 1);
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
        filter.frequency.setValueAtTime(420, now);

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
}

export const breathAudioEngine = new BreathAudioEngine();
