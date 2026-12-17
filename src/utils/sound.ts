class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'triangle', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playCardPlace() {
    this.playTone(190, 0.12, 'triangle', 0.09);
    this.playTone(280, 0.08, 'sine', 0.05, 0.03);
  }

  playClashHit(killed: boolean) {
    if (killed) {
      this.playTone(140, 0.18, 'sawtooth', 0.08);
      this.playTone(110, 0.22, 'triangle', 0.07, 0.06);
    } else {
      this.playTone(392, 0.14, 'sine', 0.07);
      this.playTone(523.25, 0.18, 'triangle', 0.07, 0.07);
    }
  }

  playPackOpen() {
    this.playTone(330, 0.12, 'sine', 0.07, 0);
    this.playTone(440, 0.14, 'sine', 0.07, 0.07);
    this.playTone(659.25, 0.22, 'triangle', 0.08, 0.14);
  }

  playRarePull(tierOrder: number) {
    if (tierOrder >= 7) {
      // Celestial / Divino / Secreto chord
      this.playTone(523.25, 0.35, 'triangle', 0.08, 0);
      this.playTone(659.25, 0.35, 'triangle', 0.07, 0.06);
      this.playTone(783.99, 0.4, 'sine', 0.08, 0.12);
      this.playTone(1046.5, 0.5, 'sine', 0.08, 0.2);
    } else if (tierOrder >= 4) {
      this.playTone(440, 0.2, 'triangle', 0.07, 0);
      this.playTone(659.25, 0.25, 'sine', 0.07, 0.08);
    } else {
      this.playTone(392, 0.12, 'sine', 0.05, 0);
    }
  }

  playVictory() {
    this.playTone(523.25, 0.18, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.08, 0.12);
    this.playTone(783.99, 0.22, 'triangle', 0.08, 0.24);
    this.playTone(1046.5, 0.45, 'sine', 0.09, 0.36);
  }
}

export const soundFX = new SoundFX();
