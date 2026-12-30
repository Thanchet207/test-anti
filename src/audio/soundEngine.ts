import type { FactionType, Rarity } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(val: boolean): void {
    this.enabled = val;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    delay = 0
  ): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.02, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Never allow Web Audio restrictions to interrupt UI click handlers
    }
  }

  private playNoiseBurst(duration: number, volume = 0.12, filterFreq = 1200, delay = 0): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);
      noise.stop(now + duration);
    } catch {
      // Never allow Web Audio restrictions to interrupt UI click handlers
    }
  }

  public playClick(): void {
    this.playTone(580, 740, 0.055, 'sine', 0.08);
  }

  public playNormalHit(): void {
    this.playNoiseBurst(0.09, 0.13, 1400);
    this.playTone(220, 95, 0.11, 'triangle', 0.15);
  }

  public playCritHit(): void {
    this.playNoiseBurst(0.14, 0.18, 2200);
    this.playTone(480, 140, 0.16, 'sawtooth', 0.15);
    this.playTone(920, 620, 0.12, 'triangle', 0.12, 0.03);
  }

  public playHeal(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.14, 'sine', 0.1, idx * 0.05);
    });
  }

  public playUltimate(faction: FactionType): void {
    const baseMap: Record<FactionType, number> = {
      NHANH_NHEN: 320,
      BEN_BI: 210,
      CHINH_XAC: 280,
      SINH_KHI: 250,
      THONG_MINH: 420,
      MINH_MAN: 190,
    };
    const base = baseMap[faction] ?? 260;
    this.playTone(base, base * 2.25, 0.25, 'sawtooth', 0.15, 0);
    this.playNoiseBurst(0.3, 0.17, 1700, 0.11);
    this.playTone(base * 1.5, base * 0.65, 0.32, 'triangle', 0.17, 0.18);
  }

  public playWarshipFire(): void {
    this.playNoiseBurst(0.38, 0.2, 850, 0);
    this.playTone(130, 55, 0.42, 'sawtooth', 0.18, 0);
    this.playTone(330, 660, 0.24, 'triangle', 0.14, 0.12);
  }

  public playUpgrade(): void {
    this.playTone(440, 554.37, 0.09, 'triangle', 0.12, 0);
    this.playTone(554.37, 659.25, 0.1, 'triangle', 0.12, 0.07);
    this.playTone(659.25, 880, 0.18, 'sine', 0.14, 0.14);
  }

  public playGachaOpen(highestRarity: Rarity): void {
    this.playTone(180, 290, 0.15, 'sawtooth', 0.1, 0);
    this.playNoiseBurst(0.16, 0.1, 1800, 0.08);

    if (highestRarity === 'SP' || highestRarity === 'UR' || highestRarity === 'SSS') {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      fanfare.forEach((f, i) => {
        this.playTone(f, f, 0.22, 'triangle', 0.14, 0.15 + i * 0.07);
      });
    } else {
      const chime = [392, 493.88, 587.33];
      chime.forEach((f, i) => {
        this.playTone(f, f, 0.16, 'sine', 0.11, 0.15 + i * 0.06);
      });
    }
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.2, 'triangle', 0.13, i * 0.09);
    });
  }

  public playDefeat(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      this.playTone(n, n * 0.96, 0.22, 'sine', 0.12, i * 0.11);
    });
  }
}

export const soundEngine = new SoundEngine();
