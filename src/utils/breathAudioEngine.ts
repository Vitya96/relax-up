import { Platform } from 'react-native';

export type WimHofVoiceCueId =
  | 'approach_start'
  | 'last_10'
  | 'hold_breath'
  | 'recovery_hold'
  | 'exhale_relax';

const VOICE_CUE_PATHS: Record<WimHofVoiceCueId, string> = {
  approach_start: 'assets/audio/voice/approach_start.mp3',
  last_10: 'assets/audio/voice/last_10.mp3',
  hold_breath: 'assets/audio/voice/hold_breath.mp3',
  recovery_hold: 'assets/audio/voice/recovery_hold.mp3',
  exhale_relax: 'assets/audio/voice/exhale_relax.mp3',
};

class BreathAudioEngine {
  private ctx: any = null;
  private masterGain: any = null;
  private ambientGain: any = null;
  private breathNoiseBuffer: any = null;
  private enabled = true;

  // Reusable HTMLAudioElement & availability cache for pre-recorded MP3 cues
  private voiceAudioEl: HTMLAudioElement | null = null;
  private cueAvailability: Partial<Record<WimHofVoiceCueId, boolean>> = {};
  private availabilityProbed = false;

  // Track currently playing breath nodes so pause/reset stops them cleanly
  private activeBreathSource: any = null;
  private activeBreathGain: any = null;

  // Retention space drone oscillators & nodes (432 Hz & 108 Hz binaural chord)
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
   * Probe optional MP3 cues once so missing files never stall or spam console during sessions.
   */
  private async probeVoiceAssets(): Promise<void> {
    if (this.availabilityProbed || Platform.OS !== 'web' || typeof fetch === 'undefined') {
      return;
    }
    this.availabilityProbed = true;

    const entries = Object.entries(VOICE_CUE_PATHS) as [WimHofVoiceCueId, string][];
    await Promise.all(
      entries.map(async ([cueId, relativePath]) => {
        try {
          const res = await fetch(relativePath, { method: 'HEAD' });
          const contentType = res.headers.get('content-type') || '';
          // Ensure static SPA 404.html fallback (text/html) isn't mistaken for an MP3
          this.cueAvailability[cueId] = res.ok && !contentType.includes('text/html');
        } catch {
          this.cueAvailability[cueId] = false;
        }
      })
    );
  }

  /**
   * Safely unlock AudioContext and warm HTMLAudioElement on user tap (iOS Safari / PWA policy)
   */
  public async unlockAudio(): Promise<void> {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    try {
      const audioCtx = this.getAudioContext();
      if (audioCtx && audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
    } catch {}

    try {
      if (!this.voiceAudioEl && typeof Audio !== 'undefined') {
        this.voiceAudioEl = new Audio();
        this.voiceAudioEl.preload = 'auto';
        this.voiceAudioEl.volume = 0.75;
      }
      // Probe optional pre-recorded voice assets silently in background
      void this.probeVoiceAssets();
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
      this.stopVoiceCue();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public stopVoiceCue(): void {
    try {
      if (this.voiceAudioEl) {
        this.voiceAudioEl.pause();
        this.voiceAudioEl.currentTime = 0;
      }
    } catch {}
  }

  /**
   * Multi-texture oceanic pink noise buffer blending warm chest body
   * with subtle airy ocean surf crispness.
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

      // Soft oceanic breath texture
      data[i] = pink * 0.82 + white * 0.015;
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
   * 1. Oceanic Inhale Wave (Вдих ~1.8s):
   * - Band-pass filtered pink noise sweeping 180 Hz -> 500 Hz (Q = 1.6)
   * - Warm chest-depth lowshelf (~120 Hz) + gentle volume swell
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

      // Band-pass oceanic wave sweep (180 Hz -> 500 Hz, Q = 1.6)
      const bandPass = ctx.createBiquadFilter();
      bandPass.type = 'bandpass';
      bandPass.Q.setValueAtTime(1.6, now);
      bandPass.frequency.setValueAtTime(180, now);
      bandPass.frequency.exponentialRampToValueAtTime(500, now + durationSeconds);

      // Warm low-frequency depth (~120 Hz)
      const warmthShelf = ctx.createBiquadFilter();
      warmthShelf.type = 'lowshelf';
      warmthShelf.frequency.setValueAtTime(120, now);
      warmthShelf.gain.setValueAtTime(5.5, now);

      // Gentle volume swell reaching peak near top of inhale
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.002, now);
      gain.gain.exponentialRampToValueAtTime(0.105, now + durationSeconds * 0.78);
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
   * 2. Relaxing Exhale Wave Release (Видих ~1.4s):
   * - Band-pass filter falling 420 Hz -> 120 Hz
   * - Natural decrescendo sigh without tension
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

      // Falling wave sigh (420 Hz -> 120 Hz)
      const bandPass = ctx.createBiquadFilter();
      bandPass.type = 'bandpass';
      bandPass.Q.setValueAtTime(1.4, now);
      bandPass.frequency.setValueAtTime(420, now);
      bandPass.frequency.exponentialRampToValueAtTime(120, now + durationSeconds);

      const warmthShelf = ctx.createBiquadFilter();
      warmthShelf.type = 'lowshelf';
      warmthShelf.frequency.setValueAtTime(120, now);
      warmthShelf.gain.setValueAtTime(4.5, now);

      // Soft sigh release with natural decrescendo
      const gain = ctx.createGain();
      const attackDur = Math.min(0.16, durationSeconds * 0.12);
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
   * Play pre-recorded natural voice MP3 if present in assets/audio/voice/,
   * otherwise fall back smoothly to a warm 432 Hz singing bowl chime.
   */
  public playMilestoneCue(cueId: WimHofVoiceCueId): void {
    if (!this.enabled) return;

    const triggerFallbackChime = () => {
      switch (cueId) {
        case 'approach_start':
          this.playHarmonicTone([216, 432, 648], [0.06, 0.08, 0.03], 2.8);
          break;
        case 'last_10':
          this.playHarmonicTone([432, 648], [0.075, 0.03], 2.4);
          break;
        case 'hold_breath':
          this.playDoubleChime();
          break;
        case 'recovery_hold':
          this.playRecoveryStartChime();
          break;
        case 'exhale_relax':
          this.playRecoveryEndChime();
          break;
      }
    };

    if (
      Platform.OS === 'web' &&
      this.voiceAudioEl &&
      this.cueAvailability[cueId] === true
    ) {
      try {
        this.voiceAudioEl.src = VOICE_CUE_PATHS[cueId];
        this.voiceAudioEl.volume = 0.75;
        this.voiceAudioEl.currentTime = 0;
        const playPromise = this.voiceAudioEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            triggerFallbackChime();
          });
        }
        return;
      } catch {
        triggerFallbackChime();
        return;
      }
    }

    triggerFallbackChime();
  }

  /**
   * 3. Ambient Space Drone During Retention (Затримка 1–5 хв):
   * - Warm low-pass filtered binaural chord at 432 Hz and 108 Hz at -25% volume
   */
  public startRetentionHold(): void {
    this.stopActiveBreath();
    if (!this.enabled) return;

    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (this.isRetentionPlaying) return;
    try {
      this.stopRetentionHold();

      const now = ctx.currentTime;
      this.retentionGain = ctx.createGain();
      // Calibrated -25% gentle space drone level
      this.retentionGain.gain.setValueAtTime(0.0001, now);
      this.retentionGain.gain.linearRampToValueAtTime(0.032, now + 2.6);

      this.retentionFilter = ctx.createBiquadFilter();
      this.retentionFilter.type = 'lowpass';
      this.retentionFilter.frequency.setValueAtTime(520, now);

      // Binaural space chord at 108 Hz (warmth) & 432 Hz (celestial resonance)
      // Slight 4 Hz theta binaural shimmer (108+112 Hz, 432+436 Hz)
      const chordSpecs: { freq: number; weight: number; pan: number }[] = [
        { freq: 108, weight: 0.48, pan: -0.35 },
        { freq: 112, weight: 0.36, pan: 0.35 },
        { freq: 216, weight: 0.24, pan: 0 },
        { freq: 432, weight: 0.16, pan: -0.4 },
        { freq: 436, weight: 0.12, pan: 0.4 },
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
    if (!this.isRetentionPlaying || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.retentionGain) {
        this.retentionGain.gain.cancelScheduledValues(now);
        this.retentionGain.gain.setValueAtTime(this.retentionGain.gain.value, now);
        this.retentionGain.gain.linearRampToValueAtTime(0.0001, now + 0.65);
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
      }, 700);
    } catch {
      this.isRetentionPlaying = false;
    }
  }

  /**
   * Shared harmonic 432 Hz / 528 Hz singing bowl synthesizer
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

  public playDoubleChime(): void {
    this.playHarmonicTone([432, 864], [0.095, 0.035], 2.4, 0);
    this.playHarmonicTone([528, 1056], [0.105, 0.04], 2.8, 0.28);
  }

  public playRecoveryStartChime(): void {
    this.playHarmonicTone([216, 432, 864], [0.08, 0.125, 0.04], 3.8);
  }

  public playRecoveryEndChime(): void {
    this.playHarmonicTone([216, 432, 648], [0.07, 0.085, 0.025], 3.2);
  }

  public playHoldTransitionChime(): void {
    this.playHarmonicTone([432, 648], [0.07, 0.025], 2.4);
  }

  // --- Background stillness pad for standard sessions ---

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
