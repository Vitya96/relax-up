import { Platform } from 'react-native';

export type VoiceCueId = 'start' | 'retention' | 'recovery' | 'finish';

interface VoiceCueConfig {
  mp3Path: string;
  fallbackText: string;
}

const VOICE_CUES: Record<VoiceCueId, VoiceCueConfig> = {
  start: {
    mp3Path: 'assets/audio/voice/01_start.mp3',
    fallbackText:
      'Приготуйтеся... Займіть зручне положення. Починаємо практику: тридцять глибоких вдихів та спокійних видихів.',
  },
  retention: {
    mp3Path: 'assets/audio/voice/02_retention.mp3',
    fallbackText:
      'Останній глибокий вдих... повністю видихніть повітря і затримайте дихання. Розслабте тіло.',
  },
  recovery: {
    mp3Path: 'assets/audio/voice/03_recovery.mp3',
    fallbackText:
      "Час вийшов. Зробіть глибокий, повний вдих і затримайте дихання на п'ятнадцять секунд.",
  },
  finish: {
    mp3Path: 'assets/audio/voice/04_finish.mp3',
    fallbackText:
      'Плавно видихніть. Вправу завершено, відчуйте спокій у тілі.',
  },
};

const MAX_CUE_TIMEOUT_MS = 12000;

class VoiceGuideEngine {
  private enabled = true;
  private isUnlocked = false;
  private isUnlocking = false;
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private listenerAttached = false;

  private audioEl: HTMLAudioElement | null = null;
  private mp3Available: Partial<Record<VoiceCueId, boolean>> = {};
  private probePromise: Promise<void> | null = null;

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

      // Prioritize natural studio-like neural voices (Google, Microsoft Natural, Lesya)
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

  private probeVoiceAssets(): Promise<void> {
    if (this.probePromise) return this.probePromise;
    if (Platform.OS !== 'web' || typeof fetch === 'undefined') {
      return Promise.resolve();
    }

    this.probePromise = Promise.all(
      (Object.keys(VOICE_CUES) as VoiceCueId[]).map(async (cueId) => {
        try {
          const res = await fetch(VOICE_CUES[cueId].mp3Path, { method: 'HEAD' });
          const contentType = res.headers.get('content-type') || '';
          this.mp3Available[cueId] = res.ok && !contentType.includes('text/html');
        } catch {
          this.mp3Available[cueId] = false;
        }
      })
    ).then(() => {});

    return this.probePromise;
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
   * Unlock both HTML5 Audio element and Web Speech Synthesis on the first Play tap
   * to comply with iOS Safari / Mobile PWA autoplay policies.
   */
  public async unlockVoice(): Promise<void> {
    if (Platform.OS !== 'web') return;
    this.ensureVoiceListener();

    if (this.isUnlocked || this.isUnlocking) return;
    this.isUnlocking = true;

    try {
      // 1. Unlock HTML5 Audio element for studio MP3 playback
      if (typeof Audio !== 'undefined') {
        if (!this.audioEl) {
          this.audioEl = new Audio();
          this.audioEl.preload = 'auto';
          this.audioEl.volume = 0.92;
        }
        try {
          this.audioEl.muted = true;
          const p = this.audioEl.play();
          if (p && typeof p.then === 'function') {
            await p;
          }
          this.audioEl.pause();
          this.audioEl.currentTime = 0;
        } catch {
          // Empty src throws benignly until first src is set; keep element initialized
        } finally {
          this.audioEl.muted = false;
          this.audioEl.volume = 0.92;
        }
      }

      // 2. Warm Web Speech API fallback
      if (this.isSpeechSupported()) {
        try {
          const silent = new SpeechSynthesisUtterance('');
          silent.lang = 'uk-UA';
          silent.volume = 0;
          window.speechSynthesis.speak(silent);
        } catch {}
      }

      void this.probeVoiceAssets();
      this.isUnlocked = true;
    } catch {
      // Non-blocking fallback
    } finally {
      this.isUnlocking = false;
    }
  }

  public stop(): void {
    this.activeToken += 1;

    if (this.audioEl) {
      try {
        this.audioEl.onended = null;
        this.audioEl.onerror = null;
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {}
    }

    if (this.isSpeechSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  }

  /**
   * Strict sequential cue playback:
   * 1. Attempts studio MP3 (`assets/audio/voice/*.mp3`) and awaits `audio.onended`.
   * 2. On missing file (`onerror` or probe false), falls back cleanly to warmest `uk-UA` speechSynthesis and awaits `utterance.onend`.
   * 3. Always resolves within 12s safety timeout guard and cancels cleanly if `stop()` is invoked.
   */
  public async playSequentialCue(
    cueId: VoiceCueId,
    onSpeakingChange?: (speaking: boolean) => void
  ): Promise<{ completed: boolean; cancelled: boolean }> {
    if (!this.enabled || Platform.OS !== 'web') {
      return { completed: true, cancelled: false };
    }

    const token = ++this.activeToken;
    const config = VOICE_CUES[cueId];

    onSpeakingChange?.(true);

    try {
      await this.probeVoiceAssets();
      if (token !== this.activeToken || !this.enabled) {
        onSpeakingChange?.(false);
        return { completed: false, cancelled: true };
      }

      // Try Studio MP3 first if available
      if (this.mp3Available[cueId] === true && typeof Audio !== 'undefined') {
        const mp3Success = await this.playMp3WithTimeout(config.mp3Path, token);
        if (token !== this.activeToken) {
          onSpeakingChange?.(false);
          return { completed: false, cancelled: true };
        }
        if (mp3Success) {
          onSpeakingChange?.(false);
          return { completed: true, cancelled: false };
        }
        // If MP3 failed at runtime (`onerror`), mark unavailable & fall back to TTS
        this.mp3Available[cueId] = false;
      }

      // Smart Fallback: Natural/Neural uk-UA SpeechSynthesis
      await this.playTtsWithTimeout(config.fallbackText, token);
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

  private playMp3WithTimeout(src: string, token: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.audioEl) {
        this.audioEl = new Audio();
      }
      const el = this.audioEl;
      let settled = false;

      const finish = (success: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(guardTimer);
        el.onended = null;
        el.onerror = null;
        resolve(success);
      };

      const guardTimer = setTimeout(() => {
        try {
          el.pause();
          el.currentTime = 0;
        } catch {}
        finish(true);
      }, MAX_CUE_TIMEOUT_MS);

      el.onended = () => finish(true);
      el.onerror = () => finish(false);

      try {
        el.muted = false;
        el.volume = 0.92;
        el.src = src;
        el.currentTime = 0;
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => finish(false));
        }
      } catch {
        finish(false);
      }

      // Check immediate cancellation
      if (token !== this.activeToken) {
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

      // 12-second safety timeout guard so interrupted browsers never hang
      const guardTimer = setTimeout(() => {
        try {
          window.speechSynthesis.cancel();
        } catch {}
        finish();
      }, MAX_CUE_TIMEOUT_MS);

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

  /**
   * Optional quick fire-and-forget cue for standard breathing techniques
   */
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
