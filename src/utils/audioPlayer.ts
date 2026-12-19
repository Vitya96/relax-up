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
export const AMBIENT_RETENTION_VOLUME = 0.25;
export const AMBIENT_VOICE_DUCK_VOLUME = 0.05;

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
  private ambientSourceNode: MediaElementAudioSourceNode | null = null;
  private ambientGainNode: GainNode | null = null;
  private ambientFadeTimer: ReturnType<typeof setInterval> | null = null;

  private enabled = true;
  private isUnlocked = false;
  private isInitializingUnlock = false;
  private isVoiceSpeakingLock = false;
  private ambientBaseVolume = AMBIENT_NORMAL_VOLUME;
  private activeChimeNodes: { osc: OscillatorNode; gain: GainNode }[] = [];
  private activeProceduralBreath: {
    source: AudioBufferSourceNode;
    gain: GainNode;
    cleanupTimer: ReturnType<typeof setTimeout>;
  } | null = null;

  constructor() {
    voiceGuide.setSpeakingListener((speaking, duckDurationMs) => {
      this.isVoiceSpeakingLock = speaking;
      if (speaking) {
        this.stopAllChimesAndBell();
        this.duckForVoice(true, duckDurationMs ?? 120);
      } else {
        this.duckForVoice(false, 450);
      }
    });
  }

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
      this.ensureAmbientGainGraph();
    } catch {
      // Safe fallback when Audio API is restricted
    }
  }

  private ensureAmbientGainGraph(): GainNode | null {
    if (Platform.OS !== 'web' || !this.ambientEl) return null;
    if (this.ambientGainNode) return this.ambientGainNode;

    const ctx = this.getAudioContext();
    if (!ctx || typeof ctx.createMediaElementSource !== 'function') return null;

    try {
      this.ambientEl.volume = 1.0;
      const src = ctx.createMediaElementSource(this.ambientEl);
      const gain = ctx.createGain();
      const initialGain =
        this.ambientBaseVolume * (this.getIsVoiceSpeaking() ? 0.2 : 1.0);
      gain.gain.setValueAtTime(initialGain, ctx.currentTime);
      src.connect(gain);
      gain.connect(ctx.destination);
      this.ambientSourceNode = src;
      this.ambientGainNode = gain;
      return gain;
    } catch {
      return null;
    }
  }

  private applyAmbientGain(targetGain: number, timeConstant: number = 0.03): void {
    if (!this.ambientEl || Platform.OS !== 'web') return;
    const clamped = Number.isFinite(targetGain)
      ? Math.max(0, Math.min(1, targetGain))
      : 0;

    const ctx = this.getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const gainNode = this.ensureAmbientGainGraph();
    if (gainNode && ctx) {
      try {
        const now = ctx.currentTime;
        this.ambientEl.volume = 1.0;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setTargetAtTime(clamped, now, Math.max(0.01, timeConstant));
        return;
      } catch {
        // Fall through to HTMLAudioElement.volume
      }
    }

    try {
      this.ambientEl.volume = clamped;
    } catch {}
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
        if (el !== this.ambientEl || !this.ambientGainNode) {
          el.volume = targetVolume;
        } else {
          el.volume = 1.0;
        }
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
    this.stopProceduralBreath(80);
  }

  /**
   * Fade out and stop any active procedural inhale/exhale oscillator/noise node cleanly
   */
  public stopProceduralBreath(fadeMs: number = 100): void {
    const active = this.activeProceduralBreath;
    if (!active) return;
    this.activeProceduralBreath = null;
    clearTimeout(active.cleanupTimer);

    const ctx = this.ctx;
    if (ctx) {
      try {
        const now = ctx.currentTime;
        const tc = Math.max(0.015, fadeMs / 3000);
        active.gain.gain.cancelScheduledValues(now);
        active.gain.gain.setTargetAtTime(0.0001, now, tc);
        active.source.stop(now + fadeMs / 1000 + 0.04);
        return;
      } catch {}
    }

    try {
      active.source.stop();
      active.source.disconnect();
      active.gain.disconnect();
    } catch {}
  }

  /**
   * Synthesize smooth rising inhale / descending exhale air-flow sweep matching exact phase duration.
   * Resumes suspended AudioContext immediately on user touch and avoids stuck loops.
   */
  public playProceduralBreath(
    direction: 'inhale' | 'exhale',
    durationSeconds: number
  ): void {
    if (!this.enabled || Platform.OS !== 'web') return;
    this.stopProceduralBreath(50);

    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const dur = Math.max(0.5, durationSeconds);
      const sampleRate = ctx.sampleRate || 44100;
      const frameCount = Math.floor(sampleRate * dur);
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);

      // Gentle pink/brown filtered noise curve
      let lastOut = 0;
      for (let i = 0; i < frameCount; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = lastOut * 3.2;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.5, ctx.currentTime);

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      const peakGain = this.getIsVoiceSpeaking() ? 0.05 : 0.16;

      if (direction === 'inhale') {
        filter.frequency.setValueAtTime(180, now);
        filter.frequency.exponentialRampToValueAtTime(540, now + dur);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(peakGain * 0.72, now + Math.min(0.45, dur * 0.2));
        gain.gain.linearRampToValueAtTime(peakGain, now + dur * 0.88);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      } else {
        filter.frequency.setValueAtTime(440, now);
        filter.frequency.exponentialRampToValueAtTime(135, now + dur);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(peakGain * 0.88, now + Math.min(0.28, dur * 0.15));
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      }

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      const cleanupTimer = setTimeout(() => {
        if (this.activeProceduralBreath?.source === source) {
          this.activeProceduralBreath = null;
        }
        try {
          source.disconnect();
          filter.disconnect();
          gain.disconnect();
        } catch {}
      }, dur * 1000 + 120);

      this.activeProceduralBreath = { source, gain, cleanupTimer };
      source.start(now);
      source.stop(now + dur + 0.04);
    } catch {}
  }

  /**
   * Immediately cancel transition bell and any active Web Audio singing-bowl/tick oscillators
   * so voice prompts always play completely in isolation.
   */
  public stopAllChimesAndBell(): void {
    this.stopElement(this.bellEl);
    for (const node of this.activeChimeNodes) {
      try {
        node.osc.onended = null;
        node.osc.stop();
        node.osc.disconnect();
        node.gain.disconnect();
      } catch {}
    }
    this.activeChimeNodes = [];
  }

  public getIsVoiceSpeaking(): boolean {
    return this.isVoiceSpeakingLock || voiceGuide.isVoiceSpeaking;
  }

  /**
   * 1a. Trigger inhale.mp3 balanced at volume = 0.85 (ducks softly if voice cue speaks)
   */
  public playInhale(_durationSeconds?: number): void {
    this.ensureElements();
    this.stopElement(this.exhaleEl);
    const breathVol = this.getIsVoiceSpeaking() ? 0.28 : BREATH_VOLUME;
    this.playOneShot(this.inhaleEl, breathVol);
  }

  /**
   * 1b. Trigger exhale.mp3 balanced at volume = 0.85 (ducks softly if voice cue speaks)
   */
  public playExhale(_durationSeconds?: number): void {
    this.ensureElements();
    this.stopElement(this.inhaleEl);
    const breathVol = this.getIsVoiceSpeaking() ? 0.28 : BREATH_VOLUME;
    this.playOneShot(this.exhaleEl, breathVol);
  }

  /**
   * Trigger bell.mp3 chime (suppressed while global voice speaking lock is held)
   */
  public playBell(): void {
    if (!this.enabled || this.getIsVoiceSpeaking()) return;
    this.ensureElements();
    this.playOneShot(this.bellEl, BELL_VOLUME);
  }

  /**
   * Smoothly interpolate ambient.mp3 volume via Web Audio GainNode (or HTMLAudioElement fallback)
   */
  public fadeAmbientVolume(targetVolume: number, durationMs: number = 700): void {
    if (this.ambientFadeTimer) {
      clearInterval(this.ambientFadeTimer);
      this.ambientFadeTimer = null;
    }
    if (!this.ambientEl || Platform.OS !== 'web') return;

    const raw = Number(targetVolume);
    const clampedTarget = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0;

    // Prefer hardware-smooth Web Audio GainNode when attached
    const ctx = this.getAudioContext();
    const gainNode = this.ensureAmbientGainGraph();
    if (gainNode && ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const tc = durationMs <= 0 ? 0.01 : Math.max(0.02, durationMs / 3000);
      this.applyAmbientGain(clampedTarget, tc);
      return;
    }

    const startVol = this.ambientEl.volume;
    const diff = clampedTarget - startVol;

    if (Math.abs(diff) < 0.005 || durationMs <= 0) {
      try {
        this.ambientEl.volume = clampedTarget;
      } catch {}
      return;
    }

    const steps = Math.max(1, Math.round(durationMs / 16));
    const stepMs = Math.max(12, Math.round(durationMs / steps));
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
   * Start looped ambient.mp3 at normal breathing volume (0.25), or 0.2x ducked if voice lock is active
   */
  public startAmbient(volume?: number): void {
    if (!this.enabled) return;
    this.ensureElements();

    const requestedVol =
      typeof volume === 'number' && Number.isFinite(volume)
        ? Math.max(0, Math.min(1, volume))
        : this.ambientBaseVolume;
    const targetVol = this.getIsVoiceSpeaking()
      ? requestedVol * 0.2
      : requestedVol;

    if (this.ambientFadeTimer) {
      clearInterval(this.ambientFadeTimer);
      this.ambientFadeTimer = null;
    }

    if (this.ambientEl && Platform.OS === 'web') {
      try {
        this.ambientEl.muted = false;
        this.ambientEl.loop = true;
        this.applyAmbientGain(targetVol, 0.02);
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
    const raw = Number(volume);
    const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0;
    this.ambientBaseVolume = clamped;

    if (this.ambientFadeTimer) {
      clearInterval(this.ambientFadeTimer);
      this.ambientFadeTimer = null;
    }

    const duckMultiplier = this.getIsVoiceSpeaking() ? 0.2 : 1.0;
    const targetGain = Math.max(0, Math.min(1, clamped * duckMultiplier));
    this.applyAmbientGain(targetGain, 0.03);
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
   * Duck ambient to 0.2x (5% at 0.25 default) while voice speaks,
   * then restore to calibrated baseline (1.0x) once finished.
   */
  public duckForVoice(
    isSpeaking: boolean,
    fadeDurationMs?: number,
    targetAfterVoice?: number
  ): void {
    if (!this.enabled || !this.ambientEl || Platform.OS !== 'web') return;
    if (isSpeaking) {
      const duckedGain = Math.min(
        this.ambientBaseVolume * 0.2,
        AMBIENT_VOICE_DUCK_VOLUME
      );
      this.fadeAmbientVolume(duckedGain, fadeDurationMs ?? 150);
    } else {
      const restoreVol =
        typeof targetAfterVoice === 'number' && Number.isFinite(targetAfterVoice)
          ? targetAfterVoice
          : this.ambientBaseVolume;
      this.fadeAmbientVolume(restoreVol, fadeDurationMs ?? 450);
    }
  }

  /**
   * 2. Transition strictly AFTER Retention Voice Intro `onended`:
   * - Stop active breath files
   * - Play bell.mp3
   * - Fade ambient.mp3 smoothly up to calibrated baseline (25% default) for retention hold
   */
  public startRetentionHold(): void {
    this.stopActiveBreath();
    if (!this.enabled || this.getIsVoiceSpeaking()) return;
    this.ensureElements();

    this.playBell();

    if (this.ambientEl && Platform.OS === 'web') {
      try {
        if (this.ambientEl.paused) {
          this.ambientEl.muted = false;
          this.ambientEl.loop = true;
          this.applyAmbientGain(this.ambientBaseVolume * 0.2, 0.02);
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
   * 4a. Transition strictly AFTER Recovery Voice Intro `onended`:
   * - Play bell.mp3
   * - Restore ambient.mp3 smoothly back to calibrated baseline (25% default)
   */
  public startRecoveryPhase(): void {
    if (!this.enabled || this.getIsVoiceSpeaking()) return;
    this.ensureElements();

    this.playBell();

    if (this.ambientEl && Platform.OS === 'web') {
      try {
        if (this.ambientEl.paused) {
          this.ambientEl.muted = false;
          this.ambientEl.loop = true;
          this.applyAmbientGain(this.ambientBaseVolume * 0.2, 0.02);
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
   * Suppressed automatically whenever global voice speaking lock is active.
   */
  public playRetentionTick(): void {
    if (!this.enabled || this.getIsVoiceSpeaking() || Platform.OS !== 'web') return;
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
    if (!this.enabled || this.getIsVoiceSpeaking() || Platform.OS !== 'web') return;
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

        const entry = { osc, gain };
        this.activeChimeNodes.push(entry);
        osc.onended = () => {
          this.activeChimeNodes = this.activeChimeNodes.filter((n) => n !== entry);
        };

        osc.start(now);
        osc.stop(now + 2.45);
      });
    } catch {}
  }

  /**
   * 4b. Soft release chime after recovery/completion voice finishes
   */
  public playSoftReleaseChime(): void {
    if (!this.enabled || this.getIsVoiceSpeaking() || Platform.OS !== 'web') return;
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

        const entry = { osc, gain };
        this.activeChimeNodes.push(entry);
        osc.onended = () => {
          this.activeChimeNodes = this.activeChimeNodes.filter((n) => n !== entry);
        };

        osc.start(start);
        osc.stop(start + dur + 0.05);
      });
    } catch {}
  }
}

export const audioPlayer = new LocalAudioPlayer();
