export interface PreviewPlaybackState {
  trackKey: string | null;
  isPlaying: boolean;
  elapsedSeconds: number;
  durationSeconds: number;
}

type Listener = (state: PreviewPlaybackState) => void;

const PREVIEW_DURATION = 30;

class AudioPreviewManager {
  private audio: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private synthTimer: number | null = null;
  private progressTimer: number | null = null;
  private activeTrackKey: string | null = null;
  private isPlaying = false;
  private elapsedSeconds = 0;
  private listeners = new Set<Listener>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): PreviewPlaybackState {
    return {
      trackKey: this.activeTrackKey,
      isPlaying: this.isPlaying,
      elapsedSeconds: this.elapsedSeconds,
      durationSeconds: PREVIEW_DURATION,
    };
  }

  private emit() {
    const state = this.getState();
    this.listeners.forEach((l) => l(state));
  }

  stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
      this.audio = null;
    }
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => undefined);
      this.audioCtx = null;
    }
    this.activeTrackKey = null;
    this.isPlaying = false;
    this.elapsedSeconds = 0;
    this.emit();
  }

  async toggle(trackKey: string, previewUrl?: string, trackTitle = 'Track') {
    if (this.activeTrackKey === trackKey && this.isPlaying) {
      this.stop();
      return;
    }

    this.stop();
    this.activeTrackKey = trackKey;
    this.isPlaying = true;
    this.elapsedSeconds = 0;
    this.emit();

    if (previewUrl) {
      try {
        const audio = new Audio(previewUrl);
        this.audio = audio;

        audio.addEventListener('timeupdate', () => {
          if (this.activeTrackKey !== trackKey) return;
          this.elapsedSeconds = Math.min(PREVIEW_DURATION, Math.floor(audio.currentTime));
          this.emit();
          if (audio.currentTime >= PREVIEW_DURATION) {
            this.stop();
          }
        });

        audio.addEventListener('ended', () => {
          if (this.activeTrackKey === trackKey) {
            this.stop();
          }
        });

        audio.addEventListener('error', () => {
          if (this.activeTrackKey === trackKey) {
            this.startSynthFallback(trackKey, trackTitle);
          }
        });

        await audio.play();
        return;
      } catch {
        if (this.activeTrackKey === trackKey) {
          this.startSynthFallback(trackKey, trackTitle);
        }
        return;
      }
    }

    this.startSynthFallback(trackKey, trackTitle);
  }

  private startSynthFallback(trackKey: string, seedTitle: string) {
    if (this.audio) {
      this.audio.pause();
      this.audio = null;
    }
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (!AudioContextClass) {
      // Timer-only fallback if browser blocks Web Audio
      this.progressTimer = window.setInterval(() => {
        if (this.activeTrackKey !== trackKey) return;
        this.elapsedSeconds += 1;
        if (this.elapsedSeconds >= PREVIEW_DURATION) {
          this.stop();
        } else {
          this.emit();
        }
      }, 1000);
      return;
    }

    const ctx = new AudioContextClass();
    this.audioCtx = ctx;

    // Derive deterministic musical chord progression from track title
    let hash = 0;
    for (let i = 0; i < seedTitle.length; i++) {
      hash = (hash * 31 + seedTitle.charCodeAt(i)) % 997;
    }
    const scales = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ];
    const baseOffset = (hash % 5) - 2;
    const transpose = Math.pow(2, baseOffset / 12);

    let step = 0;
    const playStep = () => {
      if (!this.audioCtx || this.activeTrackKey !== trackKey) return;
      const chord = scales[Math.floor(step / 4) % scales.length];
      const freq = chord[step % chord.length] * transpose;

      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);

      gain.gain.setValueAtTime(0.001, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.07, this.audioCtx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.55);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start();
      osc.stop(this.audioCtx.currentTime + 0.6);
      step += 1;
    };

    playStep();
    this.synthTimer = window.setInterval(playStep, 500);
    this.progressTimer = window.setInterval(() => {
      if (this.activeTrackKey !== trackKey) return;
      this.elapsedSeconds += 1;
      if (this.elapsedSeconds >= PREVIEW_DURATION) {
        this.stop();
      } else {
        this.emit();
      }
    }, 1000);
  }
}

export const audioPreviewManager = new AudioPreviewManager();
