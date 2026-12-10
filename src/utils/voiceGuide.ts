import { Platform } from 'react-native';

export type VoiceCueId = 'start' | 'retention' | 'recovery' | 'finish';

// Static Metro/Expo requires so all 4 voice MP3 files are bundled into dist/
const VOICE_ASSETS: Record<VoiceCueId, unknown> = {
  start: require('../../assets/audio/voice/01_start.mp3'),
  retention: require('../../assets/audio/voice/02_retention.mp3'),
  recovery: require('../../assets/audio/voice/03_recovery.mp3'),
  finish: require('../../assets/audio/voice/04_finish.mp3'),
};

const FALLBACK_TEXTS: Record<VoiceCueId, string> = {
  start:
    'Приготуйтеся... Займіть зручне положення. Починаємо практику: тридцять глибоких вдихів та спокійних видихів.',
  retention:
    'Останній глибокий вдих... повністю видихніть повітря і затримайте дихання. Розслабте тіло.',
  recovery:
    "Час вийшов. Зробіть глибокий, повний вдих і затримайте дихання на п'ятнадцять секунд.",
  finish:
    'Плавно видихніть. Вправу завершено, відчуйте спокій у тілі.',
};

const DEFAULT_SAFETY_TIMEOUT_MS = 28000;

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

  // Token incremented on stop()/cancel() so interrupted cues never trigger next phases
  private activeToken = 0;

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
   * Pre-load and unlock all 4 bundled MP3 HTMLAudioElements + SpeechSynthesis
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
        el.volume = 0.95;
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

  public stop(): void {
    this.activeToken += 1;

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
  }

  /**
   * Strictly sequential cue playback:
   * Plays bundled studio MP3 (`01_start.mp3`, `02_retention.mp3`, `03_recovery.mp3`, `04_finish.mp3`)
   * and strictly awaits `onended` before returning. Falls back gracefully to uk-UA speechSynthesis on error.
   */
  public async playSequentialCue(
    cueId: VoiceCueId,
    onSpeakingChange?: (speaking: boolean) => void
  ): Promise<{ completed: boolean; cancelled: boolean }> {
    if (!this.enabled || Platform.OS !== 'web') {
      return { completed: true, cancelled: false };
    }

    this.ensureElements();
    const token = ++this.activeToken;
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
          onSpeakingChange?.(false);
          return { completed: true, cancelled: false };
        }
      }

      // Fallback cleanly to natural uk-UA speechSynthesis if MP3 element errored
      await this.playTtsWithTimeout(FALLBACK_TEXTS[cueId], token);
      if (token !== this.activeToken) {
        onSpeakingChange?.(false);
        return { completed: false, cancelled: true };
      }

      onSpeakingChange?.(false);
      return { completed: true, cancelled: false };
    } catch {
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

      // Use actual audio duration + 3s cushion when known, else safe 28s ceiling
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
        el.volume = 0.95;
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
