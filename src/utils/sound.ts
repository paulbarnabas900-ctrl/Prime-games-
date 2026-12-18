class SoundEngine {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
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

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration);
    } catch {
      // Ignore audio errors if blocked by browser autoplay policy
    }
  }

  click(enabled: boolean) {
    if (!enabled) return;
    this.playTone(520, 0.05, 'triangle', 0.05);
  }

  pop(enabled: boolean) {
    if (!enabled) return;
    this.playTone(440, 0.08, 'sine', 0.08);
    this.playTone(660, 0.09, 'sine', 0.06, 0.03);
  }

  match(enabled: boolean) {
    if (!enabled) return;
    this.playTone(523.25, 0.09, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.08, 0.06);
    this.playTone(783.99, 0.14, 'triangle', 0.08, 0.12);
  }

  score(enabled: boolean) {
    if (!enabled) return;
    this.playTone(587.33, 0.08, 'sine', 0.07, 0);
    this.playTone(880, 0.12, 'sine', 0.07, 0.05);
  }

  jump(enabled: boolean) {
    if (!enabled) return;
    this.playTone(280, 0.08, 'sine', 0.07, 0);
    this.playTone(480, 0.1, 'sine', 0.06, 0.04);
  }

  boost(enabled: boolean) {
    if (!enabled) return;
    this.playTone(220, 0.14, 'sawtooth', 0.05, 0);
    this.playTone(440, 0.16, 'triangle', 0.06, 0.05);
  }

  shot(enabled: boolean) {
    if (!enabled) return;
    this.playTone(170, 0.07, 'sawtooth', 0.09, 0);
    this.playTone(95, 0.09, 'square', 0.05, 0.02);
  }

  hit(enabled: boolean) {
    if (!enabled) return;
    this.playTone(860, 0.06, 'triangle', 0.08, 0);
  }

  piano(freq: number, enabled: boolean) {
    if (!enabled) return;
    this.playTone(freq, 0.28, 'triangle', 0.1, 0);
    this.playTone(freq * 2, 0.16, 'sine', 0.03, 0);
  }

  gameOver(enabled: boolean) {
    if (!enabled) return;
    this.playTone(320, 0.14, 'sawtooth', 0.05, 0);
    this.playTone(220, 0.22, 'sawtooth', 0.05, 0.12);
  }
}

export const soundEngine = new SoundEngine();
