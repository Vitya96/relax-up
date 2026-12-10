import { Platform } from 'react-native';
import { voiceGuide } from './voiceGuide';

// Static Metro/Expo asset requires for Web & PWA bundling
const INHALE_ASSET = require('../../assets/audio/inhale.mp3');
const EXHALE_ASSET = require('../../assets/audio/exhale.mp3');
const BELL_ASSET = require('../../assets/audio/bell.mp3');
const AMBIENT_ASSET = require('../../assets/audio/ambient.mp3');

export const BREATH_VOLUME = 0.85;
export const BELL_VOLUME = 0.72;
export const AMBIENT_NORMAL_VOLUME = 0.25;
export const AMBIENT_RETENTION_VOLUME = 0.20;
export const AMBIENT_VOICE_DUCK_VOLUME = 0.10;

function resolveAssetUri(assetModule: unknown): string {
  if (typeof assetModule === 'string') return assetModule;
  if (assetModule && typeof assetModule === 'object') {
    const mod = assetModule as { uri?: string; default?: string };
    if (typeof mod.uri === 'string') return mod.uri;
    if (typeof mod.default === 'string') return mod.default;
  }
  return '';
}

class LocalAudioPlayer {
  private inhaleEl: HTMLAudioElement | null = null;
  private exhaleEl: HTMLAudioElement | null = null;
  private bellEl: HTMLAudioElement | null = null;
  private ambientEl: HTMLAudioElement | null = null;

  private ctx: AudioContext | null = null;
  private ambientFadeTimer: ReturnType<typeof setInterval> | null = null;

  private enabled = true;
  private isUnlocked = false;
  private isInitializingUnlock = false;
  private ambientBaseVolume = AMBIENT_NORMAL_VOLUME;

  private getAudioContext(): AudioContext | null {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      } catch {
        // Safe fallback when Web Audio is unavailable
      }
    }
    return this.ctx;
  }

  private ensureElements(): void {
    if (Platform.OS !== 'web' || typeof Audio === 'undefined') return;

    try {
      if (!this.inhaleEl) {
        const uri = resolveAssetUri(INHALE_ASSET);
        if (uri) {
          this.inhaleEl = new Audio(uri);
          this.inhaleEl.preload = 'auto';
          this.inhaleEl.volume = BREATH_VOLUME;
        }
      }
      if (!this.exhaleEl) {
        const uri = resolveAssetUri(EXHALE_ASSET);
        if (uri) {
          this.exhaleEl = new Audio(uri);
          this.exhaleEl.preload = 'auto';
          this.exhaleEl.volume = BREATH_VOLUME;
        }
      }
      if (!this.bellEl) {
        const uri = resolveAssetUri(BELL_ASSET);
        if (uri) {
          this.bellEl = new Audio(uri);
          this.bellEl.preload = 'auto';
          this.bellEl.volume = BELL_VOLUME;
        }
      }
      if (!this.ambientEl) {
        const uri = resolveAssetUri(AMBIENT_ASSET);
        if (uri) {
          this.ambientEl = new Audio(uri);
          this.ambientEl.preload = 'auto';
          this.ambientEl.loop = true;
          this.ambientEl.volume = AMBIENT_NORMAL_VOLUME;
        }
      }
    } catch {
      // Safe fallback when Audio API is restricted
    }
  }

  /**
   * Pre-load and unlock HTML5 Audio elements + Web Audio context on first user tap
   * to satisfy iOS Safari / Mobile PWA autoplay policies.
   */
  public async unlockAudio(): Promise<void> {
    void voiceGuide.unlockVoice();
    if (Platform.OS !== 'web' || typeof Audio === 'undefined') return;

    try {
      const ctx = this.getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {}

    if (this.isUnlocked || this.isInitializingUnlock) return;

    this.isInitializingUnlock = true;
    this.ensureElements();

    const primeElement = async (
      el: HTMLAudioElement | null,
      targetVolume: number
    ): Promise<void> => {
      if (!el) return;
      try {
        el.load();
        el.muted = true;
        const playPromise = el.play();
        if (playPromise && typeof playPromise.then === 'function') {
          await playPromise;
        }
        el.pause();
        el.currentTime = 0;
      } catch {
        // Ignore if priming fails before user gesture settles
      } finally {
        el.muted = false;
        el.volume = targetVolume;
      }
    };

    try {
      await Promise.all([
        primeElement(this.inhaleEl, BREATH_VOLUME),
        primeElement(this.exhaleEl, BREATH_VOLUME),
        primeElement(this.bellEl, BELL_VOLUME),
        primeElement(this.ambientEl, AMBIENT_NORMAL_VOLUME),
      ]);
      this.isUnlocked = true;
    } catch {
      // Non-blocking fallback
    } finally {
      this.isInitializingUnlock = false;
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopActiveBreath();
      this.stopAmbient();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private playOneShot(el: HTMLAudioElement | null, targetVolume: number): void {
    if (!this.enabled || Platform.OS !== 'web' || !el) return;
    try {
      el.muted = false;
      el.volume = targetVolume;
      el.currentTime = 0;
      const promise = el.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
    } catch {}
  }

  private stopElement(el: HTMLAudioElement | null): void {
    if (!el) return;
    try {
      el.pause();
      el.currentTime = 0;
    } catch {}
  }

  public stopActiveBreath(): void {
    this.stopElement(this.inhaleEl);
    this.stopElement(this.exhaleEl);
  }

  /**
   * 1a. Trigger inhale.mp3 balanced at volume = 0.85
   */
  public playInhale(_durationSeconds?: number): void {
    this.ensureElements();
    this.stopElement(this.exhaleEl);
    this.playOneShot(this.inhaleEl, BREATH_VOLUME);
  }

  /**
   * 1b. Trigger exhale.mp3 balanced at volume = 0.85
   */
  public playExhale(_durationSeconds?: number): void {
    this.ensureElements();
    this.stopElement(this.inhaleEl);
    this.playOneShot(this.exhaleEl, BREATH_VOLUME);
  }

  /**
   * Trigger bell.mp3 chime
   */
  public playBell(): void {
    this.ensureElements();
    this.playOneShot(this.bellEl, BELL_VOLUME);
  }

  /**
   * Smoothly interpolate ambient.mp3 volume (e.g. 0.30 <-> 0.10)
   */
  public fadeAmbientVolume(targetVolume: number, durationMs: number = 700): void {
    if (this.ambientFadeTimer) {
      clearInterval(this.ambientFadeTimer);
      this.ambientFadeTimer = null;
    }
    if (!this.ambientEl || Platform.OS !== 'web') return;

    const clampedTarget = Math.max(0, Math.min(1, targetVolume));
    const startVol = this.ambientEl.volume;
    const diff = clampedTarget - startVol;

    if (Math.abs(diff) < 0.005 || durationMs <= 0) {
      try {
        this.ambientEl.volume = clampedTarget;
      } catch {}
      return;
    }

    const steps = 20;
    const stepMs = Math.max(16, Math.round(durationMs / steps));
    let currentStep = 0;

    this.ambientFadeTimer = setInterval(() => {
      currentStep += 1;
      const progress = Math.min(1, currentStep / steps);
      try {
        if (this.ambientEl) {
          this.ambientEl.volume = Math.max(
            0,
            Math.min(1, startVol + diff * progress)
          );
        }
      } catch {}
      if (progress >= 1 && this.ambientFadeTimer) {
        clearInterval(this.ambientFadeTimer);
        this.ambientFadeTimer = null;
      }
    }, stepMs);
  }

  /**
   * Start looped ambient.mp3 at normal breathing volume (0.30)
   */
  public startAmbient(volume?: number): void {
    if (!this.enabled) return;
    this.ensureElements();

    const targetVol =
      typeof volume === 'number'
        ? Math.max(0, Math.min(1, volume))
        : this.ambientBaseVolume;

    if (this.ambientFadeTimer) {
      clearInterval(this.ambientFadeTimer);
      this.ambientFadeTimer = null;
    }

    if (this.ambientEl && Platform.OS === 'web') {
      try {
        this.ambientEl.muted = false;
        this.ambientEl.loop = true;
        this.ambientEl.volume = targetVol;
        if (this.ambientEl.paused) {
          const promise = this.ambientEl.play();
          if (promise && typeof promise.catch === 'function') {
            promise.catch(() => {});
          }
        }
      } catch {}
    }
  }

  public setAmbientVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.ambientBaseVolume = clamped;
    this.fadeAmbientVolume(clamped, 120);
  }

  public getAmbientVolume(): number {
    return this.ambientBaseVolume;
  }

  public stopAmbient(): void {
    if (this.ambientFadeTimer) {
      clearInterval(this.ambientFadeTimer);
      this.ambientFadeTimer = null;
    }
    this.stopElement(this.ambientEl);
  }

  /**
   * Duck ambient down to 10% while a voice instruction is speaking,
   * then restore to calibrated baseline (or custom level) once finished.
   */
  public duckForVoice(isSpeaking: boolean, targetAfterVoice?: number): void {
    if (!this.enabled || !this.ambientEl || Platform.OS !== 'web') return;
    if (isSpeaking) {
      this.fadeAmbientVolume(
        Math.min(this.ambientBaseVolume, AMBIENT_VOICE_DUCK_VOLUME),
        300
      );
    } else {
      const restoreVol =
        typeof targetAfterVoice === 'number'
          ? targetAfterVoice
          : this.ambientBaseVolume;
      this.fadeAmbientVolume(restoreVol, 450);
    }
  }

  /**
   * 2. Transition after Retention Voice Intro finishes:
   * - Stop active breath files
   * - Play bell.mp3
   * - Lower ambient.mp3 to 20% for focused retention hold
   */
  public startRetentionHold(): void {
    this.stopActiveBreath();
    if (!this.enabled) return;
    this.ensureElements();

    this.playBell();

    if (this.ambientEl && Platform.OS === 'web') {
      try {
        if (this.ambientEl.paused) {
          this.ambientEl.muted = false;
          this.ambientEl.loop = true;
          this.ambientEl.volume = this.ambientBaseVolume;
          const p = this.ambientEl.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {});
          }
        }
        const retentionVol = Math.min(this.ambientBaseVolume, AMBIENT_RETENTION_VOLUME);
        this.fadeAmbientVolume(retentionVol, 550);
      } catch {}
    }
  }

  /**
   * 4a. Transition into 15-second Recovery Breath:
   * - Play bell.mp3
   * - Return ambient.mp3 volume smoothly back to calibrated baseline (25%)
   */
  public startRecoveryPhase(): void {
    if (!this.enabled) return;
    this.ensureElements();

    this.playBell();

    if (this.ambientEl && Platform.OS === 'web') {
      try {
        if (this.ambientEl.paused) {
          this.ambientEl.muted = false;
          this.ambientEl.loop = true;
          this.ambientEl.volume = Math.min(this.ambientBaseVolume, AMBIENT_RETENTION_VOLUME);
          const p = this.ambientEl.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {});
          }
        }
        this.fadeAmbientVolume(this.ambientBaseVolume, 550);
      } catch {}
    }
  }

  public stopRetentionHold(): void {
    this.stopAmbient();
  }

  /**
   * 3a. Soft rhythmic pulse / gentle clock tick every 1 second during retention hold
   * Synthesized softly via Web Audio API so user hears active countdown with eyes closed.
   */
  public playRetentionTick(): void {
    if (!this.enabled || Platform.OS !== 'web') return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Gentle warm wooden clock tick (subtle pitch drop 280 -> 140 Hz in 38ms)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.038);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.06);
    } catch {}
  }

  /**
   * 3b. Every 30-second milestone chime during retention (soft pleasant singing bowl harmonic)
   */
  public playMilestoneChime(): void {
    if (!this.enabled || Platform.OS !== 'web') return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const freqs = [432, 648, 864];
      const weights = [0.09, 0.04, 0.02];

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(weights[idx], now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 2.45);
      });
    } catch {}
  }

  /**
   * 4b. Soft release chime at 0s of 15s recovery signalling full exhale & round completion
   */
  public playSoftReleaseChime(): void {
    if (!this.enabled || Platform.OS !== 'web') return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const notes = [
        { freq: 528, delay: 0, dur: 1.8 },
        { freq: 432, delay: 0.22, dur: 2.4 },
      ];

      notes.forEach(({ freq, delay, dur }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + delay;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.08, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        osc.stop(start + dur + 0.05);
      });
    } catch {}
  }
}

export const audioPlayer = new LocalAudioPlayer();
