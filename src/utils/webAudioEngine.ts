import { Platform } from 'react-native';
import { SoundItem } from '../types/soundscapes';

interface ActiveSoundInstance {
  gainNode: any;
  stop: () => void;
  setVolume: (v: number) => void;
}

class WebAudioEngine {
  private ctx: any = null;
  private masterGain: any = null;
  private activeSounds = new Map<string, ActiveSoundInstance>();
  private isUnlocked = false;

  private getAudioContext(): any {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    return this.ctx;
  }

  // iOS Safari requires audio context resume on user touch
  public unlockAudio(): void {
    if (this.isUnlocked || Platform.OS !== 'web') return;
    const ctx = this.getAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().then(() => {
          this.isUnlocked = true;
        }).catch(() => {});
      } else {
        this.isUnlocked = true;
      }
    }
  }

  public setMasterVolume(volume: number, fadeSeconds: number = 0): void {
    const ctx = this.getAudioContext();
    if (!ctx || !this.masterGain) return;
    try {
      const target = Math.max(0, Math.min(1, volume));
      if (fadeSeconds > 0) {
        this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, ctx.currentTime);
        this.masterGain.gain.linearRampToValueAtTime(target, ctx.currentTime + fadeSeconds);
      } else {
        this.masterGain.gain.setValueAtTime(target, ctx.currentTime);
      }
    } catch {
      // Safe fallback
    }
  }

  // Generate a looping white/pink/brown noise buffer
  private createNoiseBuffer(ctx: any, seconds: number = 5, type: 'white' | 'pink' | 'brown' = 'pink'): any {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let lastOut = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;

      if (type === 'pink') {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      } else if (type === 'brown') {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.5;
      } else {
        data[i] = white * 0.25;
      }
    }
    return buffer;
  }

  public startSound(sound: SoundItem, initialVolume: number): void {
    if (this.activeSounds.has(sound.id)) {
      this.setSoundVolume(sound.id, initialVolume);
      return;
    }

    const ctx = this.getAudioContext();
    if (!ctx) return;
    this.unlockAudio();

    try {
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(initialVolume, ctx.currentTime);
      gainNode.connect(this.masterGain);

      let stopFn = () => {};

      // 1. Binaural Beats (Alpha, Theta, Delta)
      if (sound.type === 'synth-binaural' && sound.synthConfig?.binauralOffset) {
        const baseFreq = sound.synthConfig.baseFreq || 200;
        const offset = sound.synthConfig.binauralOffset;

        const oscL = ctx.createOscillator();
        const oscR = ctx.createOscillator();
        oscL.type = 'sine';
        oscR.type = 'sine';
        oscL.frequency.setValueAtTime(baseFreq, ctx.currentTime);
        oscR.frequency.setValueAtTime(baseFreq + offset, ctx.currentTime);

        // Stereo split
        if (ctx.createStereoPanner) {
          const panL = ctx.createStereoPanner();
          const panR = ctx.createStereoPanner();
          panL.pan.value = -1;
          panR.pan.value = 1;
          oscL.connect(panL);
          oscR.connect(panR);
          panL.connect(gainNode);
          panR.connect(gainNode);
        } else {
          oscL.connect(gainNode);
          oscR.connect(gainNode);
        }

        oscL.start();
        oscR.start();

        stopFn = () => {
          try {
            oscL.stop();
            oscR.stop();
            oscL.disconnect();
            oscR.disconnect();
          } catch {}
        };
      }
      // 2. Bells, Bowls, Chimes (multi-harmonic resonant sine waves)
      else if (sound.type === 'synth-bell') {
        const baseFreq = sound.synthConfig?.baseFreq || 432;
        const harmonics = sound.synthConfig?.harmonics || [baseFreq * 2, baseFreq * 3];
        const freqs = [baseFreq, ...harmonics];

        const oscillators = freqs.map((f, idx) => {
          const osc = ctx.createOscillator();
          const hGain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, ctx.currentTime);
          const weight = idx === 0 ? 0.6 : 0.35 / idx;
          hGain.gain.setValueAtTime(weight, ctx.currentTime);
          osc.connect(hGain);
          hGain.connect(gainNode);
          osc.start();
          return { osc, hGain };
        });

        // Gentle resonant singing amplitude modulation (0.2 Hz)
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.2, ctx.currentTime);
        lfoGain.gain.setValueAtTime(0.12, ctx.currentTime);
        lfo.connect(lfoGain.gain);
        lfo.start();

        stopFn = () => {
          try {
            oscillators.forEach(({ osc, hGain }) => {
              osc.stop();
              osc.disconnect();
              hGain.disconnect();
            });
            lfo.stop();
            lfo.disconnect();
          } catch {}
        };
      }
      // 3. Tones (432Hz healing tone, ambient pad, flute, whale)
      else if (sound.type === 'synth-tone') {
        const baseFreq = sound.synthConfig?.baseFreq || 432;
        const osc = ctx.createOscillator();
        osc.type = sound.id === 'cat_purr' ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(sound.id === 'cat_purr' ? 120 : 800, ctx.currentTime);

        osc.connect(filter);
        filter.connect(gainNode);
        osc.start();

        stopFn = () => {
          try {
            osc.stop();
            osc.disconnect();
            filter.disconnect();
          } catch {}
        };
      }
      // 4. Nature & Water & Noise (Rain, Wind, Waves, Pink/Brown noise, Waterfall)
      else {
        const noiseType = sound.id === 'brown_noise' ? 'brown' : 'pink';
        const noiseBuffer = this.createNoiseBuffer(ctx, 6, noiseType);
        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = noiseBuffer;
        noiseSource.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = sound.id.includes('wind') ? 'bandpass' : 'lowpass';
        filter.frequency.setValueAtTime(sound.synthConfig?.filterFreq || 1200, ctx.currentTime);
        filter.Q.setValueAtTime(sound.id.includes('wind') ? 2.5 : 1, ctx.currentTime);

        // Ocean waves or wind modulation
        let lfo: any = null;
        if (sound.id === 'ocean_surf' || sound.id === 'wind_leaves') {
          lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(sound.id === 'ocean_surf' ? 0.09 : 0.15, ctx.currentTime);
          lfoGain.gain.setValueAtTime(0.4, ctx.currentTime);

          lfo.connect(lfoGain);
          lfoGain.connect(gainNode.gain);
          lfo.start();
        }

        noiseSource.connect(filter);
        filter.connect(gainNode);
        noiseSource.start();

        stopFn = () => {
          try {
            noiseSource.stop();
            noiseSource.disconnect();
            filter.disconnect();
            if (lfo) {
              lfo.stop();
              lfo.disconnect();
            }
          } catch {}
        };
      }

      const instance: ActiveSoundInstance = {
        gainNode,
        stop: () => {
          stopFn();
          try {
            gainNode.disconnect();
          } catch {}
        },
        setVolume: (v: number) => {
          try {
            gainNode.gain.cancelScheduledValues(ctx.currentTime);
            gainNode.gain.setValueAtTime(v, ctx.currentTime);
          } catch {}
        },
      };

      this.activeSounds.set(sound.id, instance);
    } catch {
      // Safe fallback
    }
  }

  public setSoundVolume(soundId: string, volume: number): void {
    const inst = this.activeSounds.get(soundId);
    if (inst) {
      inst.setVolume(Math.max(0, Math.min(1, volume)));
    }
  }

  public stopSound(soundId: string): void {
    const inst = this.activeSounds.get(soundId);
    if (inst) {
      inst.stop();
      this.activeSounds.delete(soundId);
    }
  }

  public stopAll(): void {
    this.activeSounds.forEach((inst) => inst.stop());
    this.activeSounds.clear();
  }

  public playGentleChime(): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    this.unlockAudio();
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.8);
      osc.connect(gain);
      gain.connect(this.masterGain || ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.8);
    } catch {}
  }
}

export const webAudioEngine = new WebAudioEngine();
