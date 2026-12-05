import { Platform } from 'react-native';

// Static Metro/Expo asset requires for Web & PWA bundling
const INHALE_ASSET = require('../../assets/audio/inhale.mp3');
const EXHALE_ASSET = require('../../assets/audio/exhale.mp3');
const BELL_ASSET = require('../../assets/audio/bell.mp3');
const AMBIENT_ASSET = require('../../assets/audio/ambient.mp3');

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

  private enabled = true;
  private isUnlocked = false;
  private isInitializingUnlock = false;

  private ensureElements(): void {
    if (Platform.OS !== 'web' || typeof Audio === 'undefined') return;

    try {
      if (!this.inhaleEl) {
        const uri = resolveAssetUri(INHALE_ASSET);
        if (uri) {
          this.inhaleEl = new Audio(uri);
          this.inhaleEl.preload = 'auto';
          this.inhaleEl.volume = 0.75;
        }
      }
      if (!this.exhaleEl) {
        const uri = resolveAssetUri(EXHALE_ASSET);
        if (uri) {
          this.exhaleEl = new Audio(uri);
          this.exhaleEl.preload = 'auto';
          this.exhaleEl.volume = 0.75;
        }
      }
      if (!this.bellEl) {
        const uri = resolveAssetUri(BELL_ASSET);
        if (uri) {
          this.bellEl = new Audio(uri);
          this.bellEl.preload = 'auto';
          this.bellEl.volume = 0.65;
        }
      }
      if (!this.ambientEl) {
        const uri = resolveAssetUri(AMBIENT_ASSET);
        if (uri) {
          this.ambientEl = new Audio(uri);
          this.ambientEl.preload = 'auto';
          this.ambientEl.loop = true;
          this.ambientEl.volume = 0.25;
        }
      }
    } catch {
      // Safe fallback when Audio API is restricted
    }
  }

  /**
   * Pre-load and unlock all HTML5 Audio elements on the user's first tap
   * to satisfy iOS Safari / Mobile PWA autoplay policies.
   */
  public async unlockAudio(): Promise<void> {
    if (Platform.OS !== 'web' || typeof Audio === 'undefined') return;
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
        // Ignore if autoplay priming fails before interaction completes
      } finally {
        el.muted = false;
        el.volume = targetVolume;
      }
    };

    try {
      await Promise.all([
        primeElement(this.inhaleEl, 0.75),
        primeElement(this.exhaleEl, 0.75),
        primeElement(this.bellEl, 0.65),
        primeElement(this.ambientEl, 0.25),
      ]);
      this.isUnlocked = true;
    } catch {
      // Keep non-blocking
    } finally {
      this.isInitializingUnlock = false;
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopActiveBreath();
      this.stopRetentionHold();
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
   * Trigger inhale.mp3 at the start of each Inhale phase
   */
  public playInhale(_durationSeconds?: number): void {
    this.ensureElements();
    this.stopElement(this.exhaleEl);
    this.playOneShot(this.inhaleEl, 0.75);
  }

  /**
   * Trigger exhale.mp3 at the start of each Exhale phase
   */
  public playExhale(_durationSeconds?: number): void {
    this.ensureElements();
    this.stopElement(this.inhaleEl);
    this.playOneShot(this.exhaleEl, 0.75);
  }

  /**
   * Trigger bell.mp3 for milestone transitions (30th breath, retention start, 15s recovery)
   */
  public playBell(): void {
    this.ensureElements();
    this.playOneShot(this.bellEl, 0.65);
  }

  /**
   * Start looped ambient.mp3 gently during retention holds (volume: 0.25)
   * and chime bell.mp3 at the start of retention.
   */
  public startRetentionHold(): void {
    this.stopActiveBreath();
    if (!this.enabled) return;
    this.ensureElements();

    // Bell marks the exact start of retention hold
    this.playBell();

    if (this.ambientEl && Platform.OS === 'web') {
      try {
        this.ambientEl.muted = false;
        this.ambientEl.loop = true;
        this.ambientEl.volume = 0.25;
        this.ambientEl.currentTime = 0;
        const promise = this.ambientEl.play();
        if (promise && typeof promise.catch === 'function') {
          promise.catch(() => {});
        }
      } catch {}
    }
  }

  public stopRetentionHold(): void {
    this.stopElement(this.ambientEl);
  }

  // --- Ambient helpers for standard breathing modes (Box, 4-7-8, 4-6) ---

  public startAmbient(volume: number = 0.25): void {
    if (!this.enabled) return;
    this.ensureElements();
    if (this.ambientEl && Platform.OS === 'web') {
      try {
        this.ambientEl.muted = false;
        this.ambientEl.loop = true;
        this.ambientEl.volume = Math.max(0, Math.min(1, volume));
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
    if (!this.ambientEl) return;
    try {
      this.ambientEl.volume = Math.max(0, Math.min(1, volume));
    } catch {}
  }

  public stopAmbient(): void {
    this.stopElement(this.ambientEl);
  }
}

export const audioPlayer = new LocalAudioPlayer();
