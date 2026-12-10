import { Platform } from 'react-native';

class VoiceGuidanceService {
  private enabled = true;
  private isUnlocked = false;
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private listenerAttached = false;

  private isSupported(): boolean {
    return (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  }

  private selectBestUkrainianVoice(): SpeechSynthesisVoice | null {
    if (!this.isSupported()) return null;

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

      // Prefer natural/neural/Lesya/Google voices for soft warm tone
      const preferred = ukVoices.find((v) => {
        const name = v.name.toLowerCase();
        return (
          name.includes('natural') ||
          name.includes('neural') ||
          name.includes('lesya') ||
          name.includes('леся') ||
          name.includes('google') ||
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
    if (this.listenerAttached || !this.isSupported()) return;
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
   * Unlocks Web Speech API on the first Play tap for iOS Safari / Mobile PWA
   */
  public unlockVoice(): void {
    if (!this.isSupported()) return;
    this.ensureVoiceListener();

    if (this.isUnlocked) return;
    try {
      const silent = new SpeechSynthesisUtterance('');
      silent.lang = 'uk-UA';
      silent.volume = 0;
      window.speechSynthesis.speak(silent);
      this.isUnlocked = true;
    } catch {}
  }

  public speak(text: string, interrupt: boolean = true): void {
    if (!this.enabled || !this.isSupported() || !text) return;

    this.ensureVoiceListener();

    try {
      if (interrupt) {
        window.speechSynthesis.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'uk-UA';
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.volume = 0.9;

      const voice = this.cachedVoice || this.selectBestUkrainianVoice();
      if (voice) {
        utterance.voice = voice;
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      // Safe fallback when speech synthesis is blocked or unsupported
    }
  }

  public stop(): void {
    if (!this.isSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }

  // --- Key Wim Hof Voice Cues ---

  public speakExerciseStart(): void {
    this.speak('Починаємо практику. Приготуйтесь до глибоких вдихів.');
  }

  public speakBeforeFinalBreaths(): void {
    this.speak('Залишилось три вдихи... тримайте темп.');
  }

  public speakLastBreathAndRetention(): void {
    this.speak('Останній глибокий вдих... повний видих, і затримайте дихання.');
  }

  public speakRetentionFinishRecovery(): void {
    this.speak(
      "Час вийшов. Зробіть глибокий вдих і затримайте на п'ятнадцять секунд."
    );
  }

  public speakExerciseFinish(): void {
    this.speak('Плавно видихніть. Вправу завершено, відпочиньте.');
  }

  public speakStandardStart(): void {
    this.speak('Починаємо практику. Приготуйтесь до спокійного дихання.');
  }
}

export const voiceGuidance = new VoiceGuidanceService();
