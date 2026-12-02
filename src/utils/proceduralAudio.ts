import { Platform } from 'react-native';
import { voiceCues } from './voiceCues';

class ProceduralAudioEngine {
  private ctx: any = null;
  private masterGain: any = null;
  private ambientGain: any = null;
  private pinkNoiseBuffer: any = null;
  private isUnlocked = false;

  // Retention harmonic singing bowl drone nodes (432 Hz / 528 Hz)
  private retentionOsc1: any = null;
  private retentionOsc2: any = null;
  private retentionOscSub: any = null;
  private retentionFilter: any = null;
  private retentionGain: any = null;
  private isRetentionDronePlaying = false;

  // Background nature pad for standard sessions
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
          // Calibrated baseline master level (-25% volume reduction for gentle comfort)
          this.masterGain.gain.setValueAtTime(0.75, this.ctx.currentTime);
          this.masterGain.connect(this.ctx.destination);

          this.ambientGain = this.ctx.createGain();
          this.ambientGain.gain.setValueAtTime(0.20, this.ctx.currentTime);
          this.ambientGain.connect(this.masterGain);
        }
      } catch {
        // Safe fallback when Web Audio is unavailable
      }
    }
    return this.ctx;
  }

  /**
   * Always unlock AudioContext and SpeechSynthesis on first user tap (iOS Safari requirement)
   */
  public async unlockAudio(): Promise<void> {
    voiceCues.unlockVoice();

    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    try {
      const ctx = this.getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (ctx) {
        this.isUnlocked = true;
      }
    } catch {}
  }

  // Generate reusable warm 1/f pink noise buffer (6 seconds, seamless loop)
  private getNoiseBuffer(): any {
    const ctx = this.getAudioContext();
    if (!ctx) return null;
    if (this.pinkNoiseBuffer) return this.pinkNoiseBuffer;

    const seconds = 6;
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
      // Softened amplitude calibrated for warmth
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;
    }

    this.pinkNoiseBuffer = buffer;
    return buffer;
  }

  /**
   * Inhale Sound (Вдих):
   * Soft, soothing rising whoosh (bandpass-filtered pink noise with smooth Q-factor,
   * frequency ascending from 180 Hz to 460 Hz matching the exact duration of the inhale)
   */
  public playInhale(durationSeconds: number = 1.8): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const buffer = this.getNoiseBuffer();
      if (!buffer) return;

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.8, ctx.currentTime);
      filter.frequency.setValueAtTime(180, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(460, ctx.currentTime + durationSeconds);

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + durationSeconds * 0.65);
      gain.gain.linearRampToValueAtTime(0.001, now + durationSeconds);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain || ctx.destination);

      source.start(now);
      source.stop(now + durationSeconds + 0.05);
    } catch {}
  }

  /**
   * Exhale Sound (Видих):
   * Warm descending gentle sigh (noise frequency sweeping down from 380 Hz to 110 Hz
   * with gradual volume decrescendo matching the exact exhale duration)
   */
  public playExhale(durationSeconds: number = 1.4): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const buffer = this.getNoiseBuffer();
      if (!buffer) return;

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.5, ctx.currentTime);
      filter.frequency.setValueAtTime(380, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + durationSeconds);

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + Math.min(0.18, durationSeconds * 0.15));
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSeconds);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain || ctx.destination);

      source.start(now);
      source.stop(now + durationSeconds + 0.05);
    } catch {}
  }

  /**
   * Retention Phase (Затримка):
   * Complete silence for breath, overlaid with an ultra-subtle, harmonic
   * 432 Hz / 528 Hz singing bowl drone at -25% volume for deep relaxation.
   */
  public startRetentionDrone(): void {
    const ctx = this.getAudioContext();
    if (!ctx || this.isRetentionDronePlaying) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      this.stopRetentionDrone();

      const now = ctx.currentTime;
      this.retentionGain = ctx.createGain();
      // Ultra-subtle soothing gain (calibrated -25% via masterGain 0.75 * 0.032)
      this.retentionGain.gain.setValueAtTime(0.0001, now);
      this.retentionGain.gain.linearRampToValueAtTime(0.032, now + 2.2);

      this.retentionFilter = ctx.createBiquadFilter();
      this.retentionFilter.type = 'lowpass';
      this.retentionFilter.frequency.setValueAtTime(620, now);

      // Harmonic singing bowl tones: 216 Hz warmth + 432 Hz + 528 Hz Solfeggio
      this.retentionOscSub = ctx.createOscillator();
      this.retentionOscSub.type = 'sine';
      this.retentionOscSub.frequency.setValueAtTime(216, now);

      this.retentionOsc1 = ctx.createOscillator();
      this.retentionOsc1.type = 'sine';
      this.retentionOsc1.frequency.setValueAtTime(432, now);

      this.retentionOsc2 = ctx.createOscillator();
      this.retentionOsc2.type = 'sine';
      this.retentionOsc2.frequency.setValueAtTime(528, now);

      const gSub = ctx.createGain();
      gSub.gain.setValueAtTime(0.55, now);
      const g1 = ctx.createGain();
      g1.gain.setValueAtTime(0.30, now);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.18, now);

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
      this.isRetentionDronePlaying = true;
    } catch {}
  }

  public stopRetentionDrone(): void {
    if (!this.isRetentionDronePlaying || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.retentionGain) {
        this.retentionGain.gain.cancelScheduledValues(now);
        this.retentionGain.gain.setValueAtTime(this.retentionGain.gain.value, now);
        this.retentionGain.gain.linearRampToValueAtTime(0.0001, now + 0.6);
      }
      const oscSub = this.retentionOscSub;
      const osc1 = this.retentionOsc1;
      const osc2 = this.retentionOsc2;

      this.retentionOscSub = null;
      this.retentionOsc1 = null;
      this.retentionOsc2 = null;
      this.retentionGain = null;
      this.retentionFilter = null;
      this.isRetentionDronePlaying = false;

      setTimeout(() => {
        try {
          oscSub?.stop();
          oscSub?.disconnect();
          osc1?.stop();
          osc1?.disconnect();
          osc2?.stop();
          osc2?.disconnect();
        } catch {}
      }, 650);
    } catch {
      this.isRetentionDronePlaying = false;
    }
  }

  /**
   * Gentle harmonic singing bowl bell (no jarring beeps)
   */
  public playSingingBowl(fundamental: number = 432, duration: number = 3.2): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const now = ctx.currentTime;
      const harmonics = [fundamental, fundamental * 1.222, fundamental * 2];
      const weights = [0.11, 0.05, 0.03];

      harmonics.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(weights[idx], now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(this.masterGain || ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.05);
      });
    } catch {}
  }

  // --- Standard Breathing Ambient Soundscape ---

  public startAmbient(volume: number = 0.24): void {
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

        const weight = idx === 0 ? 0.045 : 0.025 / (idx + 1);
        oscGain.gain.setValueAtTime(weight, now);

        osc.connect(oscGain);
        oscGain.connect(this.ambientGain);
        osc.start(now);
        return osc;
      });

      const noiseBuffer = this.getNoiseBuffer();
      if (noiseBuffer) {
        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = noiseBuffer;
        noiseSource.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(480, now);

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

export const proceduralAudio = new ProceduralAudioEngine();
