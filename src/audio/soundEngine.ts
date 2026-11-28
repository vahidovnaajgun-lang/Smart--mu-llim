import type { SceneId } from '../data/videoScript';

export type VoiceMood = 'bright' | 'warning' | 'celebration';
export type SpeechPhase = 'idle' | 'loading' | 'playing' | 'blocked';

export interface SpeechStateSnapshot {
  phase: SpeechPhase;
  progress: number | null;
  endedAt: number;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private audioCache = new Map<string, string>();
  private inFlight = new Map<string, Promise<string | null>>();
  private activeAudio: HTMLAudioElement | null = null;
  private activeRequestToken = 0;
  private autoplayBlocked = false;
  private autoplayBlockedListener: ((blocked: boolean) => void) | null = null;
  private pendingReplay: { text: string; mood: VoiceMood } | null = null;
  private ttsQuotaExhausted = false;
  private speechPhase: SpeechPhase = 'idle';
  private speechEndedAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private async tryResumeContext(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return true;
    if (ctx.state === 'running') return true;
    try {
      await Promise.race([
        ctx.resume(),
        new Promise<void>((resolve) => window.setTimeout(resolve, 40)),
      ]);
    } catch {
      // Ignore resume error
    }
    return (ctx.state as AudioContextState) === 'running';
  }

  private setAutoplayBlocked(blocked: boolean): void {
    this.autoplayBlocked = blocked;
    this.autoplayBlockedListener?.(blocked);
  }

  public onAutoplayBlockedChange(cb: ((blocked: boolean) => void) | null): void {
    this.autoplayBlockedListener = cb;
  }

  public isAutoplayBlocked(): boolean {
    return this.autoplayBlocked;
  }

  public hasPendingReplay(): boolean {
    return this.pendingReplay !== null;
  }

  public getSpeechState(): SpeechStateSnapshot {
    let progress: number | null = null;
    if (
      this.speechPhase === 'playing' &&
      this.activeAudio &&
      Number.isFinite(this.activeAudio.duration) &&
      this.activeAudio.duration > 0
    ) {
      progress = Math.min(
        1,
        Math.max(0, this.activeAudio.currentTime / this.activeAudio.duration),
      );
    }
    return {
      phase: this.speechPhase,
      progress,
      endedAt: this.speechEndedAt,
    };
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      this.ensureContext();
    } else {
      this.pendingReplay = null;
      this.setAutoplayBlocked(false);
      this.stopSpeech();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public playTone(
    freq: number,
    duration = 0.18,
    type: OscillatorType = 'sine',
    gainLevel = 0.06,
    delay = 0,
  ): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const startAt = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(gainLevel, startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startAt);
    osc.stop(startAt + duration + 0.02);
  }

  public playSceneCue(sceneId: SceneId): void {
    if (!this.enabled) return;
    if (sceneId === 'intro') {
      this.playTone(523.25, 0.16, 'sine', 0.06, 0);
      this.playTone(659.25, 0.22, 'sine', 0.06, 0.09);
    } else if (sceneId === 'rules') {
      this.playTone(587.33, 0.15, 'triangle', 0.055, 0);
      this.playTone(783.99, 0.22, 'triangle', 0.055, 0.08);
    } else if (sceneId === 'warning') {
      this.playTone(349.23, 0.22, 'triangle', 0.065, 0);
      this.playTone(293.66, 0.28, 'triangle', 0.06, 0.14);
    } else if (sceneId === 'finale') {
      this.playTone(523.25, 0.15, 'sine', 0.06, 0);
      this.playTone(659.25, 0.15, 'sine', 0.06, 0.09);
      this.playTone(783.99, 0.18, 'sine', 0.06, 0.18);
      this.playTone(1046.5, 0.36, 'sine', 0.07, 0.27);
    }
  }

  public playSparkle(): void {
    if (!this.enabled) return;
    this.playTone(880, 0.12, 'sine', 0.045, 0);
    this.playTone(1174.66, 0.16, 'sine', 0.045, 0.06);
  }

  private playRobotCadenceFallback(mood: VoiceMood): void {
    const base = mood === 'warning' ? 310 : mood === 'celebration' ? 540 : 440;
    const notes = [base, base * 1.18, base * 1.06, base * 1.28];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.11, 'triangle', 0.055, idx * 0.11);
    });
  }

  private speakViaBrowserFallback(text: string, mood: VoiceMood): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.playRobotCadenceFallback(mood);
      return;
    }
    try {
      const isAz = /[əğışöüçƏĞİŞÖÜÇ]/.test(text);
      const voices = window.speechSynthesis.getVoices();
      const enVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ??
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      const azVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith('az'),
      );
      const trVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith('tr'),
      );

      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const spokenText = isAz
        ? azVoice
          ? text
          : text.replace(/ə/g, 'e').replace(/Ə/g, 'E')
        : text;
      const utterance = new SpeechSynthesisUtterance(spokenText);

      if (!isAz) {
        if (enVoice) {
          utterance.voice = enVoice;
          utterance.lang = enVoice.lang;
        } else {
          utterance.lang = 'en-US';
        }
      } else if (azVoice) {
        utterance.voice = azVoice;
        utterance.lang = azVoice.lang;
      } else if (trVoice) {
        utterance.voice = trVoice;
        utterance.lang = trVoice.lang;
      } else {
        utterance.lang = 'tr-TR';
      }

      utterance.rate = 0.96;
      utterance.pitch = mood === 'warning' ? 0.95 : 1.06;
      utterance.volume = 1.0;

      utterance.onend = () => {
        if (this.speechPhase === 'playing') {
          this.speechPhase = 'idle';
          this.speechEndedAt = performance.now();
        }
      };

      utterance.onerror = (ev) => {
        if (ev.error === 'not-allowed') {
          this.pendingReplay = { text, mood };
          this.speechPhase = 'blocked';
          this.setAutoplayBlocked(true);
        } else {
          this.speechPhase = 'idle';
          this.speechEndedAt = performance.now();
          this.playRobotCadenceFallback(mood);
        }
      };

      // Subtle sci-fi chime cue before speech; fuller cadence if OS voices aren't populated yet
      if (voices.length === 0) {
        this.playRobotCadenceFallback(mood);
      } else {
        this.playTone(mood === 'warning' ? 392 : 660, 0.08, 'sine', 0.035, 0);
      }

      this.speechPhase = 'playing';
      window.speechSynthesis.speak(utterance);
    } catch {
      this.speechPhase = 'idle';
      this.speechEndedAt = performance.now();
      this.playRobotCadenceFallback(mood);
    }
  }

  private async fetchTtsUrl(
    text: string,
    mood: VoiceMood,
  ): Promise<string | null> {
    const lang: 'en' | 'az' = /[əğışöüçƏĞİŞÖÜÇ]/.test(text) ? 'az' : 'en';
    const key = `${lang}:${mood}:${text}`;
    const cached = this.audioCache.get(key);
    if (cached) return cached;

    if (this.ttsQuotaExhausted) return null;

    const existing = this.inFlight.get(key);
    if (existing) return existing;

    const promise = (async () => {
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, mood, lang }),
        });
        if (res.status === 429) {
          this.ttsQuotaExhausted = true;
          window.setTimeout(() => {
            this.ttsQuotaExhausted = false;
          }, 60_000);
          return null;
        }
        if (!res.ok) return null;
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
        };
        if (!data.audioBase64) return null;
        const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
        this.audioCache.set(key, dataUrl);
        return dataUrl;
      } catch {
        return null;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, promise);
    return promise;
  }

  public preloadLine(text: string, mood: VoiceMood = 'bright'): void {
    if (this.ttsQuotaExhausted) return;
    void this.fetchTtsUrl(text, mood);
  }

  public async preloadLineAsync(
    text: string,
    mood: VoiceMood = 'bright',
  ): Promise<void> {
    if (this.ttsQuotaExhausted) return;
    await this.fetchTtsUrl(text, mood);
  }

  public async speakLine(
    text: string,
    mood: VoiceMood = 'bright',
  ): Promise<void> {
    if (!this.enabled) return;
    this.ensureContext();
    const token = ++this.activeRequestToken;
    this.pendingReplay = { text, mood };
    this.speechPhase = 'loading';

    if (this.activeAudio) {
      this.activeAudio.onended = null;
      this.activeAudio.onerror = null;
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }

    const dataUrl = await this.fetchTtsUrl(text, mood);
    if (!this.enabled || token !== this.activeRequestToken) {
      return;
    }

    if (!dataUrl) {
      const ctxRunning = await this.tryResumeContext();
      if (!this.enabled || token !== this.activeRequestToken) {
        return;
      }
      if (!ctxRunning) {
        this.speechPhase = 'blocked';
        this.setAutoplayBlocked(true);
        return;
      }
      this.speakViaBrowserFallback(text, mood);
      this.pendingReplay = null;
      this.setAutoplayBlocked(false);
      return;
    }

    try {
      this.ensureContext();
      const audio = new Audio(dataUrl);
      audio.volume = 0.95;
      audio.onended = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.speechPhase = 'idle';
          this.speechEndedAt = performance.now();
        }
      };
      audio.onerror = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.speechPhase = 'idle';
          this.speechEndedAt = performance.now();
        }
      };
      this.activeAudio = audio;
      await audio.play();
      if (this.activeAudio === audio && token === this.activeRequestToken) {
        this.speechPhase = 'playing';
        this.pendingReplay = null;
        this.setAutoplayBlocked(false);
      }
    } catch {
      // Browser blocked autoplay before user gesture
      this.activeAudio = null;
      this.speechPhase = 'blocked';
      this.setAutoplayBlocked(true);
    }
  }

  public async unlockAndReplay(): Promise<void> {
    await this.tryResumeContext();
    if (!this.enabled || !this.pendingReplay) return;
    const { text, mood } = this.pendingReplay;
    await this.speakLine(text, mood);
  }

  public stopSpeech(): void {
    this.activeRequestToken++;
    this.speechPhase = 'idle';
    if (this.activeAudio) {
      this.activeAudio.onended = null;
      this.activeAudio.onerror = null;
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }
}

export const soundEngine = new SoundEngine();
