import { Platform } from 'react-native';
import { CALM_VOICE_ASSETS } from './calmVoiceAssets';

export type VoiceCueId =
  | 'start'
  | 'rhythm'
  | 'tenLeft'
  | 'retention'
  | 'preRecovery'
  | 'recovery'
  | 'finish'
  | 'nextRound'
  | 'boxStart'
  | 'relax478Start'
  | 'extendedStart'
  | 'calmStart';

// Static Metro/Expo requires so all Wim Hof & calm breathing voice MP3 files are bundled into dist/
const VOICE_ASSETS: Record<VoiceCueId, unknown> = {
  start: require('../../assets/audio/voice/01_start.mp3'),
  rhythm: require('../../assets/audio/voice/01b_rhythm.mp3'),
  tenLeft: require('../../assets/audio/voice/01c_ten_left.mp3'),
  retention: require('../../assets/audio/voice/02_retention.mp3'),
  preRecovery: require('../../assets/audio/voice/02b_pre_recovery.mp3'),
  recovery: require('../../assets/audio/voice/03_recovery.mp3'),
  finish: require('../../assets/audio/voice/04_finish.mp3'),
  nextRound: require('../../assets/audio/voice/05_next_round.mp3'),
  boxStart: CALM_VOICE_ASSETS.boxStart,
  relax478Start: CALM_VOICE_ASSETS.relax478Start,
  extendedStart: CALM_VOICE_ASSETS.extendedStart,
  calmStart: CALM_VOICE_ASSETS.calmStart,
};

// Non-Wim-Hof modes strictly never fall back to robotic window.speechSynthesis
const MP3_ONLY_CUES = new Set<VoiceCueId>([
  'boxStart',
  'relax478Start',
  'extendedStart',
  'calmStart',
]);

export function getCalmIntroCueId(patternId: string): VoiceCueId {
  switch (patternId) {
    case 'box-breathing':
      return 'boxStart';
    case 'relax-478':
      return 'relax478Start';
    case 'extended-exhale':
      return 'extendedStart';
    default:
      return 'calmStart';
  }
}

const FALLBACK_TEXTS: Record<VoiceCueId, string> = {
  start:
    'Приготуйтеся... Займіть зручне положення. Починаємо практику: тридцять глибоких вдихів та спокійних видихів.',
  rhythm: 'Тримайте плавний, глибокий ритм.',
  tenLeft: 'Залишилось десять вдихів.',
  retention:
    'Останній глибокий вдих... повністю видихніть повітря і затримайте дихання. Розслабте тіло.',
  preRecovery: 'Приготуйтеся... видихніть залишок повітря.',
  recovery:
    "Час вийшов. Зробіть глибокий, повний вдих і затримайте дихання на п'ятнадцять секунд.",
  finish:
    'Плавно видихніть. Вправу завершено, відчуйте спокій у тілі.',
  nextRound:
    'Чудово. Починаємо наступний раунд, тридцять глибоких вдихів.',
  boxStart: '',
  relax478Start: '',
  extendedStart: '',
  calmStart: '',
};

const DEFAULT_SAFETY_TIMEOUT_MS = 28000;
export const VOICE_VOLUME = 1.0;

export type VoiceSpeakingListener = (speaking: boolean, duckDurationMs?: number) => void;

function resolveAssetUri(assetModule: unknown): string {
  if (typeof assetModule === 'string') return assetModule;
  if (assetModule && typeof assetModule === 'object') {
    const mod = assetModule as { uri?: string; default?: string };
    if (typeof mod.uri === 'string') return mod.uri;
    if (typeof mod.default === 'string') return mod.default;
  }
  return '';
}

class VoiceGuideEngine {
  private enabled = true;
  private isUnlocked = false;
  private isUnlocking = false;
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private listenerAttached = false;

  private audioElements: Partial<Record<VoiceCueId, HTMLAudioElement>> = {};
  private activeElement: HTMLAudioElement | null = null;
  private activeOverlayElement: HTMLAudioElement | null = null;
  private _isVoiceSpeaking = false;
  private speakingListener: VoiceSpeakingListener | null = null;

  // Tokens incremented on stop()/cancel() so interrupted cues never overlap or trigger next phases
  private activeToken = 0;
  private activeOverlayToken = 0;

  public get isVoiceSpeaking(): boolean {
    return this._isVoiceSpeaking;
  }

  public setSpeakingListener(listener: VoiceSpeakingListener | null): void {
    this.speakingListener = listener;
  }

  private setVoiceSpeakingState(speaking: boolean, duckDurationMs?: number): void {
    this._isVoiceSpeaking = speaking;
    this.speakingListener?.(speaking, duckDurationMs);
  }

  private isSpeechSupported(): boolean {
    return (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  }

  private ensureElements(): void {
    if (Platform.OS !== 'web' || typeof Audio === 'undefined') return;

    (Object.keys(VOICE_ASSETS) as VoiceCueId[]).forEach((cueId) => {
      if (!this.audioElements[cueId]) {
        try {
          const uri = resolveAssetUri(VOICE_ASSETS[cueId]);
          if (uri) {
            const el = new Audio(uri);
            el.preload = 'auto';
            el.volume = 0.95;
            this.audioElements[cueId] = el;
          }
        } catch {
          // Safe fallback
        }
      }
    });
  }

  private selectBestUkrainianVoice(): SpeechSynthesisVoice | null {
    if (!this.isSpeechSupported()) return null;

    try {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return null;

      const ukVoices = voices.filter(
        (v) =>
          v.lang.toLowerCase().startsWith('uk') ||
          v.name.toLowerCase().includes('ukrain') ||
          v.name.toLowerCase().includes('україн')
      );

      if (ukVoices.length === 0) return null;

      const preferred = ukVoices.find((v) => {
        const name = v.name.toLowerCase();
        return (
          name.includes('google') ||
          name.includes('microsoft') ||
          name.includes('natural') ||
          name.includes('neural') ||
          name.includes('lesya') ||
          name.includes('леся') ||
          name.includes('online')
        );
      });

      this.cachedVoice = preferred || ukVoices[0];
      return this.cachedVoice;
    } catch {
      return null;
    }
  }

  private ensureVoiceListener(): void {
    if (this.listenerAttached || !this.isSpeechSupported()) return;
    try {
      this.selectBestUkrainianVoice();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', () => {
          this.selectBestUkrainianVoice();
        });
      }
      this.listenerAttached = true;
    } catch {}
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Pre-load and unlock all 8 bundled MP3 HTMLAudioElements + SpeechSynthesis
   * on the user's initial Play tap for iOS Safari / Mobile PWA compatibility.
   */
  public async unlockVoice(): Promise<void> {
    if (Platform.OS !== 'web') return;
    this.ensureVoiceListener();
    this.ensureElements();

    if (this.isUnlocked || this.isUnlocking) return;
    this.isUnlocking = true;

    const primeEl = async (el?: HTMLAudioElement): Promise<void> => {
      if (!el) return;
      try {
        el.load();
        el.muted = true;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          await p;
        }
        el.pause();
        el.currentTime = 0;
      } catch {
        // Ignore if priming fails before gesture settles
      } finally {
        el.muted = false;
        el.volume = VOICE_VOLUME;
      }
    };

    try {
      await Promise.all(
        (Object.keys(VOICE_ASSETS) as VoiceCueId[]).map((cueId) =>
          primeEl(this.audioElements[cueId])
        )
      );

      if (this.isSpeechSupported()) {
        try {
          const silent = new SpeechSynthesisUtterance('');
          silent.lang = 'uk-UA';
          silent.volume = 0;
          window.speechSynthesis.speak(silent);
        } catch {}
      }

      this.isUnlocked = true;
    } catch {
      // Keep non-blocking
    } finally {
      this.isUnlocking = false;
    }
  }

  public stopOverlay(keepLock: boolean = false): void {
    this.activeOverlayToken += 1;
    if (this.activeOverlayElement) {
      try {
        this.activeOverlayElement.onended = null;
        this.activeOverlayElement.onerror = null;
        this.activeOverlayElement.pause();
        this.activeOverlayElement.currentTime = 0;
      } catch {}
      this.activeOverlayElement = null;
    }
    if (!keepLock && !this.activeElement && this._isVoiceSpeaking) {
      this.setVoiceSpeakingState(false);
    }
  }

  public stop(): void {
    this.activeToken += 1;
    this.stopOverlay(true);

    if (this.activeElement) {
      try {
        this.activeElement.onended = null;
        this.activeElement.onerror = null;
        this.activeElement.onloadedmetadata = null;
        this.activeElement.pause();
        this.activeElement.currentTime = 0;
      } catch {}
      this.activeElement = null;
    }

    if (this.isSpeechSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }

    if (this._isVoiceSpeaking) {
      this.setVoiceSpeakingState(false);
    }
  }

  /**
   * Non-blocking overlay cue (01b_rhythm, 01c_ten_left, 02b_pre_recovery)
   * Acquires global isVoiceSpeaking lock to silence chimes & duck ambient to 5% while speaking.
   */
  public playOverlayCue(
    cueId: VoiceCueId,
    onEnded?: () => void,
    volume: number = VOICE_VOLUME
  ): void {
    if (!this.enabled || Platform.OS !== 'web') {
      onEnded?.();
      return;
    }

    // Never interrupt an active sequential instruction
    if (this.activeElement) {
      onEnded?.();
      return;
    }

    this.ensureElements();
    this.stopOverlay(true);

    const el = this.audioElements[cueId];
    if (!el) {
      onEnded?.();
      return;
    }

    const overlayToken = ++this.activeOverlayToken;
    this.activeOverlayElement = el;
    this.setVoiceSpeakingState(true, 120);

    const completeOverlay = () => {
      el.onended = null;
      el.onerror = null;
      if (this.activeOverlayElement === el) {
        this.activeOverlayElement = null;
      }
      if (overlayToken !== this.activeOverlayToken) {
        return;
      }
      if (!this.activeElement) {
        this.setVoiceSpeakingState(false);
      }
      onEnded?.();
    };

    el.onended = completeOverlay;
    el.onerror = completeOverlay;

    try {
      el.muted = false;
      el.volume = Math.max(0, Math.min(1, volume));
      el.currentTime = 0;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          completeOverlay();
        });
      }
    } catch {
      completeOverlay();
    }
  }

  /**
   * Strictly sequential cue playback (01_start, 02_retention, 03_recovery, 04_finish, 05_next_round):
   * Acquires global voice lock, ducks ambient to 5%, plays bundled studio MP3 at 100%,
   * and strictly awaits `onended` before resolving and restoring ambient.
   */
  public async playSequentialCue(
    cueId: VoiceCueId,
    onSpeakingChange?: (speaking: boolean) => void,
    duckDurationMs: number = 120
  ): Promise<{ completed: boolean; cancelled: boolean }> {
    if (!this.enabled || Platform.OS !== 'web') {
      return { completed: true, cancelled: false };
    }

    this.ensureElements();
    this.stopOverlay(true);
    if (this.activeElement) {
      try {
        this.activeElement.onended = null;
        this.activeElement.onerror = null;
        this.activeElement.onloadedmetadata = null;
        this.activeElement.pause();
        this.activeElement.currentTime = 0;
      } catch {}
      this.activeElement = null;
    }

    const token = ++this.activeToken;
    this.setVoiceSpeakingState(true, duckDurationMs);
    onSpeakingChange?.(true);

    try {
      const mp3El = this.audioElements[cueId];
      if (mp3El) {
        const mp3Success = await this.playAudioElementSequential(mp3El, token);
        if (token !== this.activeToken) {
          onSpeakingChange?.(false);
          return { completed: false, cancelled: true };
        }
        if (mp3Success) {
          this.setVoiceSpeakingState(false);
          onSpeakingChange?.(false);
          return { completed: true, cancelled: false };
        }
      }

      // If a calm mode MP3 failed or wasn't present, try calmStart MP3 and never fall back to robotic TTS
      if (MP3_ONLY_CUES.has(cueId)) {
        const fallbackEl = cueId !== 'calmStart' ? this.audioElements.calmStart : undefined;
        if (fallbackEl) {
          await this.playAudioElementSequential(fallbackEl, token);
          if (token !== this.activeToken) {
            onSpeakingChange?.(false);
            return { completed: false, cancelled: true };
          }
        }
        this.setVoiceSpeakingState(false);
        onSpeakingChange?.(false);
        return { completed: true, cancelled: false };
      }

      await this.playTtsWithTimeout(FALLBACK_TEXTS[cueId], token);
      if (token !== this.activeToken) {
        onSpeakingChange?.(false);
        return { completed: false, cancelled: true };
      }

      this.setVoiceSpeakingState(false);
      onSpeakingChange?.(false);
      return { completed: true, cancelled: false };
    } catch {
      if (token === this.activeToken) {
        this.setVoiceSpeakingState(false);
      }
      onSpeakingChange?.(false);
      return { completed: true, cancelled: token !== this.activeToken };
    }
  }

  private playAudioElementSequential(
    el: HTMLAudioElement,
    token: number
  ): Promise<boolean> {
    return new Promise((resolve) => {
      if (token !== this.activeToken) {
        resolve(false);
        return;
      }

      this.activeElement = el;
      let settled = false;
      let guardTimer: ReturnType<typeof setTimeout> | null = null;

      const scheduleGuard = (ms: number) => {
        if (guardTimer) clearTimeout(guardTimer);
        guardTimer = setTimeout(() => {
          try {
            el.pause();
            el.currentTime = 0;
          } catch {}
          finish(true);
        }, ms);
      };

      const finish = (success: boolean) => {
        if (settled) return;
        settled = true;
        if (guardTimer) clearTimeout(guardTimer);
        el.onended = null;
        el.onerror = null;
        el.onloadedmetadata = null;
        if (this.activeElement === el) {
          this.activeElement = null;
        }
        resolve(success);
      };

      const initialGuardMs =
        Number.isFinite(el.duration) && el.duration > 0
          ? Math.ceil((el.duration + 3) * 1000)
          : DEFAULT_SAFETY_TIMEOUT_MS;
      scheduleGuard(initialGuardMs);

      el.onloadedmetadata = () => {
        if (!settled && Number.isFinite(el.duration) && el.duration > 0) {
          scheduleGuard(Math.ceil((el.duration + 3) * 1000));
        }
      };

      el.onended = () => finish(true);
      el.onerror = () => finish(false);

      try {
        el.muted = false;
        el.volume = VOICE_VOLUME;
        el.currentTime = 0;
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => finish(false));
        }
      } catch {
        finish(false);
      }
    });
  }

  private playTtsWithTimeout(text: string, token: number): Promise<void> {
    return new Promise((resolve) => {
      if (!this.isSpeechSupported() || token !== this.activeToken) {
        resolve();
        return;
      }

      this.ensureVoiceListener();
      let settled = false;

      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(guardTimer);
        resolve();
      };

      const guardTimer = setTimeout(() => {
        try {
          window.speechSynthesis.cancel();
        } catch {}
        finish();
      }, 15000);

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'uk-UA';
        utterance.rate = 0.88;
        utterance.pitch = 0.96;
        utterance.volume = 0.92;

        const voice = this.cachedVoice || this.selectBestUkrainianVoice();
        if (voice) {
          utterance.voice = voice;
        }

        utterance.onend = () => finish();
        utterance.onerror = () => finish();

        window.speechSynthesis.speak(utterance);
      } catch {
        finish();
      }
    });
  }

  public speakQuickCue(text: string): void {
    if (!this.enabled || !this.isSpeechSupported()) return;
    this.ensureVoiceListener();
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'uk-UA';
      utterance.rate = 0.88;
      utterance.pitch = 0.96;
      utterance.volume = 0.9;
      const voice = this.cachedVoice || this.selectBestUkrainianVoice();
      if (voice) utterance.voice = voice;
      window.speechSynthesis.speak(utterance);
    } catch {}
  }
}

export const voiceGuide = new VoiceGuideEngine();
