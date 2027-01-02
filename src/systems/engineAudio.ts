export class ProceduralEngineAudio {
  private context: AudioContext | null = null;
  private primary: OscillatorNode | null = null;
  private harmonic: OscillatorNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private output: GainNode | null = null;
  private enabled = true;

  start(): void {
    if (typeof window === 'undefined' || !('AudioContext' in window)) return;
    try {
      this.context ??= new AudioContext();
      if (!this.primary) {
        this.primary = this.context.createOscillator();
        this.harmonic = this.context.createOscillator();
        this.filter = this.context.createBiquadFilter();
        this.output = this.context.createGain();
        this.primary.type = 'sawtooth';
        this.harmonic.type = 'triangle';
        this.filter.type = 'lowpass';
        this.filter.frequency.value = 220;
        this.output.gain.value = 0;
        this.primary.connect(this.filter);
        this.harmonic.connect(this.filter);
        this.filter.connect(this.output);
        this.output.connect(this.context.destination);
        this.primary.start();
        this.harmonic.start();
      }
      void this.context.resume().catch(() => undefined);
    } catch {
      this.dispose();
    }
  }

  update(rpm: number, speedKmh: number): void {
    if (!this.context || !this.primary || !this.harmonic || !this.filter || !this.output) return;
    const safeRpm = Math.min(7200, Math.max(900, Number.isFinite(rpm) ? rpm : 900));
    const safeSpeed = Math.min(220, Math.max(0, Number.isFinite(speedKmh) ? speedKmh : 0));
    const frequency = 27 + (safeRpm / 7200) * 78;
    const targetVolume = this.enabled ? 0.006 + (safeSpeed / 220) * 0.012 : 0;
    this.primary.frequency.setTargetAtTime(frequency, this.context.currentTime, 0.08);
    this.harmonic.frequency.setTargetAtTime(frequency * 0.5, this.context.currentTime, 0.08);
    this.filter.frequency.setTargetAtTime(140 + safeRpm * 0.12, this.context.currentTime, 0.1);
    this.output.gain.setTargetAtTime(targetVolume, this.context.currentTime, 0.12);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.context && this.output) {
      const target = enabled ? 0.008 : 0;
      this.output.gain.setTargetAtTime(target, this.context.currentTime, 0.08);
    }
  }

  stop(): void {
    if (this.context && this.output) this.output.gain.setTargetAtTime(0, this.context.currentTime, 0.06);
  }

  dispose(): void {
    this.stop();
    this.primary?.stop();
    this.harmonic?.stop();
    void this.context?.close().catch(() => undefined);
    this.context = null;
    this.primary = null;
    this.harmonic = null;
    this.filter = null;
    this.output = null;
  }
}
