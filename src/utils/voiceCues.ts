import { Platform } from 'react-native';

const UKRAINIAN_ORDINALS: Record<number, string> = {
  1: 'перший',
  2: 'другий',
  3: 'третій',
  4: 'четвертий',
  5: "п'ятий",
};

class VoiceGuidanceEngine {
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

      // Filter Ukrainian voices
      const ukVoices = voices.filter(
        (v) =>
          v.lang.toLowerCase().startsWith('uk') ||
          v.name.toLowerCase().includes('ukrain') ||
          v.name.toLowerCase().includes('україн')
      );

      if (ukVoices.length === 0) return null;

      // Prefer natural/neural/Google/Lesya voices for warm meditative delivery
      const preferred = ukVoices.find((v) => {
        const name = v.name.toLowerCase();
        return (
          name.includes('natural') ||
          name.includes('neural') ||
          name.includes('google') ||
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
   * Unlocks Web Speech API on first user tap/click (critical for iOS Safari)
   */
  public unlockVoice(): void {
    if (!this.isSupported()) return;
    this.ensureVoiceListener();

    if (this.isUnlocked) return;
    try {
      const silentUtterance = new SpeechSynthesisUtterance('');
      silentUtterance.lang = 'uk-UA';
      silentUtterance.volume = 0;
      window.speechSynthesis.speak(silentUtterance);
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
      utterance.rate = 0.9; // Relaxed, calm cadence (0.88 - 0.92)
      utterance.pitch = 1.0; // Gentle, warm tone
      utterance.volume = 0.85;

      const voice = this.cachedVoice || this.selectBestUkrainianVoice();
      if (voice) {
        utterance.voice = voice;
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      // Safe fallback when speech synthesis is unavailable
    }
  }

  public stop(): void {
    if (!this.isSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }

  // --- Wim Hof Voice Triggers ---

  public speakWimHofRoundStart(roundNumber: number): void {
    const ordinal = UKRAINIAN_ORDINALS[roundNumber] || `${roundNumber}`;
    this.speak(`Раунд ${ordinal}. Починаємо тридцять глибоких вдихів.`);
  }

  public speakWimHofBreath28(): void {
    this.speak('Ще два вдихи');
  }

  public speakWimHofBreath29(): void {
    this.speak('Ще один вдих');
  }

  public speakWimHofBreath30(): void {
    this.speak('Останній глибокий вдих... і повний видих. Затримайте дихання.');
  }

  public speakWimHofRetentionMilestone(): void {
    this.speak('Одна хвилина. Тіло повністю розслаблене.');
  }

  public speakWimHofRecoveryStart(): void {
    this.speak('Глибокий вдих на повні груди... затримайте на 15 секунд.');
  }

  public speakWimHofRecoveryEnd(): void {
    this.speak('Плавно видихніть. Відпочиньте.');
  }

  // --- Standard Breathing Modes (Box, 4-7-8, 4-6) ---

  public speakStandardCycleIntro(hasHold: boolean): void {
    if (hasHold) {
      this.speak('Вдих... затримка... спокійний видих.');
    } else {
      this.speak('Вдих... спокійний видих.');
    }
  }
}

export const voiceCues = new VoiceGuidanceEngine();
