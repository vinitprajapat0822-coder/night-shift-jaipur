import { Howl, Howler } from 'howler';

export type SoundId = 'engine' | 'nitro' | 'collision' | 'ui';

class AudioManager {
  private sounds = new Map<SoundId, Howl>();
  private muted = false;

  register(id: SoundId, sources: string | string[]): void {
    this.sounds.get(id)?.unload();
    this.sounds.set(id, new Howl({ src: Array.isArray(sources) ? sources : [sources], preload: false, volume: 0.65 }));
  }

  play(id: SoundId): number | undefined {
    if (this.muted) return undefined;
    const sound = this.sounds.get(id);
    return sound?.play();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    Howler.mute(muted);
  }

  dispose(): void {
    this.sounds.forEach((sound) => sound.unload());
    this.sounds.clear();
  }
}

export const audioManager = new AudioManager();
