export type ChronoVoiceMood = 'briefing' | 'glitch' | 'clue' | 'happy' | 'oops';

export type FigureStingerId =
  | 'king_john'
  | 'langton'
  | 'fitzwalter'
  | 'king_james'
  | 'jamestown_settler'
  | 'mason'
  | 'jefferson'
  | 'shays'
  | 'dickinson'
  | 'washington'
  | 'franklin'
  | 'patrick_henry'
  | 'madison'
  | 'royal_magistrate'
  | 'civic_scribe'
  | 'chrono';

export function resolveFigureStinger(speakerName = '', eraId?: number): FigureStingerId {
  const s = speakerName.toLowerCase();
  if (s.includes('chrono')) return 'chrono';
  if (s.includes('king john')) return 'king_john';
  if (s.includes('langton') || s.includes('archbishop')) return 'langton';
  if (s.includes('fitzwalter') || s.includes('baron')) return 'fitzwalter';
  if (s.includes('king james')) return 'king_james';
  if (s.includes('colonist') || s.includes('settler') || s.includes('virginia company') || s.includes('captain')) {
    return 'jamestown_settler';
  }
  if (s.includes('mason')) return 'mason';
  if (s.includes('jefferson')) return 'jefferson';
  if (s.includes('shays')) return 'shays';
  if (s.includes('dickinson')) return 'dickinson';
  if (s.includes('washington')) return 'washington';
  if (s.includes('franklin')) return 'franklin';
  if (s.includes('patrick henry') || s.includes('henry')) return 'patrick_henry';
  if (s.includes('madison') || s.includes('hamilton') || s.includes('paterson') || s.includes('sherman')) {
    return 'madison';
  }
  if (s.includes('magistrate')) return 'royal_magistrate';
  if (s.includes('morris') || s.includes('lee') || s.includes('printer') || s.includes('clerk')) {
    return 'civic_scribe';
  }

  switch (eraId) {
    case 1:
      return 'royal_magistrate';
    case 2:
      return 'jamestown_settler';
    case 3:
      return 'mason';
    case 4:
      return 'dickinson';
    case 5:
      return 'madison';
    case 6:
      return 'washington';
    default:
      return 'civic_scribe';
  }
}

interface VoiceProfile {
  pitch: number;
  rate: number;
  preferAccent: 'en-GB' | 'en-US';
  timbre: 'bright' | 'deep' | 'neutral';
}

function getVoiceProfile(speaker = '', mood: ChronoVoiceMood = 'briefing'): VoiceProfile {
  const s = speaker.toLowerCase();
  if (s.includes('chrono')) {
    const pitchByMood: Record<ChronoVoiceMood, number> = {
      briefing: 1.04,
      glitch: 1.07,
      clue: 1.05,
      happy: 1.08,
      oops: 0.98,
    };
    const rateByMood: Record<ChronoVoiceMood, number> = {
      briefing: 1.02,
      glitch: 1.04,
      clue: 1.01,
      happy: 1.03,
      oops: 0.98,
    };
    return {
      pitch: pitchByMood[mood] ?? 1.04,
      rate: rateByMood[mood] ?? 1.02,
      preferAccent: 'en-US',
      timbre: 'bright',
    };
  }
  if (s.includes('king john') || s.includes('king james')) {
    return { pitch: 0.95, rate: 0.96, preferAccent: 'en-GB', timbre: 'deep' };
  }
  if (s.includes('langton') || s.includes('archbishop') || s.includes('baron') || s.includes('fitzwalter') || s.includes('magistrate')) {
    return { pitch: 0.97, rate: 0.98, preferAccent: 'en-GB', timbre: 'deep' };
  }
  if (s.includes('washington')) {
    return { pitch: 0.95, rate: 0.96, preferAccent: 'en-US', timbre: 'deep' };
  }
  if (s.includes('patrick henry') || s.includes('henry')) {
    return { pitch: 0.99, rate: 1.04, preferAccent: 'en-US', timbre: 'deep' };
  }
  if (s.includes('franklin')) {
    return { pitch: 0.97, rate: 0.97, preferAccent: 'en-US', timbre: 'deep' };
  }
  if (s.includes('shays')) {
    return { pitch: 0.96, rate: 1.02, preferAccent: 'en-US', timbre: 'deep' };
  }
  if (s.includes('dickinson')) {
    return { pitch: 0.98, rate: 0.99, preferAccent: 'en-US', timbre: 'deep' };
  }
  if (s.includes('colonist') || s.includes('settler') || s.includes('virginia company')) {
    return { pitch: 1.03, rate: 1.01, preferAccent: 'en-US', timbre: 'bright' };
  }
  if (
    s.includes('jefferson') ||
    s.includes('mason') ||
    s.includes('madison') ||
    s.includes('hamilton') ||
    s.includes('paterson') ||
    s.includes('sherman')
  ) {
    return { pitch: 1.0, rate: 1.0, preferAccent: 'en-US', timbre: 'deep' };
  }
  return { pitch: 1.0, rate: 1.0, preferAccent: 'en-US', timbre: 'neutral' };
}

const NOVELTY_VOICE_TOKENS = [
  'espeak',
  'festival',
  'albert',
  'bad news',
  'bahh',
  'bells',
  'boing',
  'bubbles',
  'cellos',
  'deranged',
  'good news',
  'hysterical',
  'junior',
  'organ',
  'superstar',
  'trinoids',
  'whisper',
  'wobble',
  'zarvox',
  'fred',
  'ralph',
  'kathy',
];

const HIGH_QUALITY_OS_VOICES = [
  'samantha',
  'daniel',
  'alex',
  'karen',
  'moira',
  'tessa',
  'serena',
  'oliver',
  'arthur',
  'jamie',
  'aaron',
  'nicky',
  'ava',
  'allison',
  'zoe',
  'evan',
  'aria',
  'jenny',
  'guy',
  'ryan',
  'sonia',
  'libby',
];

const DEEP_VOICE_HINTS = [
  'male',
  'daniel',
  'alex',
  'guy',
  'ryan',
  'george',
  'arthur',
  'oliver',
  'aaron',
  'evan',
  'david',
  'mark',
  'james',
  'christopher',
  'eric',
  'andrew',
];

const BRIGHT_VOICE_HINTS = [
  'samantha',
  'aria',
  'jenny',
  'ava',
  'allison',
  'zoe',
  'serena',
  'karen',
  'moira',
  'sonia',
  'libby',
  'zira',
  'hazel',
  'female',
  'google us english',
];

function scoreVoice(voice: SpeechSynthesisVoice, profile: VoiceProfile): number {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase();
  let score = 0;

  if (NOVELTY_VOICE_TOKENS.some((tok) => name.includes(tok))) {
    return -200;
  }

  // Strongly prefer natural / neural / enhanced / Google / curated realistic OS voices
  if (name.includes('natural')) score += 62;
  else if (name.includes('neural') || name.includes('enhanced') || name.includes('premium')) score += 52;

  if (name.includes('google')) score += 48;
  if (HIGH_QUALITY_OS_VOICES.some((tok) => name.includes(tok))) score += 42;
  if (name.includes('microsoft')) score += 26;

  // Accent preference
  const targetLang = profile.preferAccent.toLowerCase();
  if (lang === targetLang || lang.startsWith(`${targetLang}-`)) {
    score += 26;
  } else if (lang.startsWith('en-us') || lang.startsWith('en-gb')) {
    score += 12;
  } else if (lang.startsWith('en')) {
    score += 6;
  }

  // Subtle character timbre distinction so historical figures and CHRONO-9 sound distinct
  if (profile.timbre === 'deep' && DEEP_VOICE_HINTS.some((tok) => name.includes(tok))) {
    score += 12;
  } else if (profile.timbre === 'bright' && BRIGHT_VOICE_HINTS.some((tok) => name.includes(tok))) {
    score += 12;
  }

  return score;
}

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/[•★✓✗🔥⚡📜🗺️👑⛵🖋️⚠️🏛️📰⚖️🎒🗣️🕊️🌾🎖️📖✍️🛡️⛪🏡📣📚📦🔍⚙️💬🔊🔇⏱️🏆🎉]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgm: HTMLAudioElement | null = null;
  private muted = false;
  private voiceEnabled = true;
  private volume = 0.42;
  private unlocked = false;
  private activeStingerBus: GainNode | null = null;
  private activeStingerNodes: AudioScheduledSourceNode[] = [];
  private noiseBuffer: AudioBuffer | null = null;
  private lastFigureStinger: FigureStingerId | null = null;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private speechTimer: number | null = null;

  constructor() {
    this.initVoices();
  }

  private initVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      const load = () => {
        const list = synth.getVoices();
        if (list && list.length > 0) {
          this.cachedVoices = list;
        }
      };
      load();
      if (typeof synth.addEventListener === 'function') {
        synth.addEventListener('voiceschanged', load);
      } else if ('onvoiceschanged' in synth) {
        synth.onvoiceschanged = load;
      }
    } catch {
      // Ignore speechSynthesis initialization errors
    }
  }

  private pickVoice(profile: VoiceProfile): SpeechSynthesisVoice | null {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const fresh = window.speechSynthesis.getVoices();
        if (fresh && fresh.length > 0) {
          this.cachedVoices = fresh;
        }
      } catch {
        // Keep cachedVoices as-is
      }
    }
    if (this.cachedVoices.length === 0) return null;

    const english = this.cachedVoices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const pool = english.length > 0 ? english : this.cachedVoices;

    let best: SpeechSynthesisVoice | null = null;
    let bestScore = -Infinity;
    for (const v of pool) {
      const sc = scoreVoice(v, profile);
      if (sc > bestScore) {
        bestScore = sc;
        best = v;
      }
    }
    return best;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.bgm) {
      this.bgm.muted = muted;
    }
    if (muted) {
      this.stopSpeech();
      this.stopFigureIntro();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stopSpeech();
    }
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public getLastFigureStinger(): FigureStingerId | null {
    return this.lastFigureStinger;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.bgm) {
      this.bgm.volume = this.volume * 0.36;
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  /**
   * Cancels any queued or currently playing Web Speech API voiceover.
   */
  public stopSpeech(): void {
    if (this.speechTimer !== null) {
      window.clearTimeout(this.speechTimer);
      this.speechTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speechSynthesis cancel errors
      }
    }
    if (this.bgm) {
      this.bgm.volume = this.volume * 0.36;
    }
  }

  /**
   * Speaks dialogue aloud via the Web Speech API using the most natural available English voice.
   * Cancels any in-progress line first so voices never overlap.
   */
  public speak(
    text: string,
    speaker = 'CHRONO-9',
    mood: ChronoVoiceMood = 'briefing',
    delayMs = 0
  ): void {
    this.stopSpeech();
    if (this.muted || !this.voiceEnabled) return;

    const cleaned = cleanTextForSpeech(text);
    if (!cleaned) return;

    const profile = getVoiceProfile(speaker, mood);

    const runSpeak = () => {
      if (this.muted || !this.voiceEnabled) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

      try {
        const synth = window.speechSynthesis;
        synth.cancel();
        const utter = new SpeechSynthesisUtterance(cleaned);
        utter.lang = profile.preferAccent;
        utter.pitch = profile.pitch;
        utter.rate = profile.rate;
        utter.volume = Math.min(1, Math.max(0.78, this.volume * 2.1));

        const chosenVoice = this.pickVoice(profile);
        if (chosenVoice) {
          utter.voice = chosenVoice;
          if (chosenVoice.lang) {
            utter.lang = chosenVoice.lang;
          }
        }

        // Duck BGM gently while speaking so voices stay clear and natural
        if (this.bgm) {
          this.bgm.volume = this.volume * 0.14;
        }
        const restoreBgm = () => {
          if (this.bgm) {
            this.bgm.volume = this.volume * 0.36;
          }
        };
        utter.onend = restoreBgm;
        utter.onerror = restoreBgm;

        synth.speak(utter);
      } catch {
        // Gracefully ignore speech synthesis errors
      }
    };

    if (delayMs > 0) {
      this.speechTimer = window.setTimeout(() => {
        this.speechTimer = null;
        runSpeak();
      }, delayMs);
    } else {
      runSpeak();
    }
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.bgm && this.bgm.paused && !this.muted) {
        this.bgm.play().catch(() => {});
      }
      return;
    }

    this.unlocked = true;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      }
    } catch {
      this.ctx = null;
    }

    try {
      this.bgm = new Audio('assets/audio/bgm_adventure.mp3');
      this.bgm.loop = true;
      this.bgm.volume = this.volume * 0.36;
      this.bgm.muted = this.muted;
      this.bgm.play().catch(() => {
        // Autoplay policy may wait for next click
      });
    } catch {
      this.bgm = null;
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.12,
    delay = 0,
    endFreq?: number
  ): void {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      const peak = gainPeak * this.volume;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio scheduling errors
    }
  }

  private playWav(path: string, fallback: () => void): void {
    if (this.muted) return;
    try {
      const a = new Audio(path);
      a.volume = Math.min(1, this.volume * 0.9);
      a.play().catch(() => fallback());
    } catch {
      fallback();
    }
  }

  public playClick(): void {
    this.playWav('assets/audio/sfx_click.wav', () => {
      this.tone(540, 0.06, 'triangle', 0.14, 0, 680);
    });
  }

  public playParchment(): void {
    this.tone(240, 0.09, 'sine', 0.08, 0, 320);
    this.tone(420, 0.07, 'triangle', 0.05, 0.03, 520);
  }

  public playTick(urgent = false): void {
    this.tone(urgent ? 880 : 620, 0.045, urgent ? 'square' : 'triangle', urgent ? 0.08 : 0.05);
  }

  public playCombo(streak: number): void {
    const base = 523.25 * Math.pow(1.06, Math.min(streak, 6));
    this.tone(base, 0.1, 'triangle', 0.14, 0);
    this.tone(base * 1.25, 0.12, 'triangle', 0.14, 0.06);
    this.tone(base * 1.5, 0.18, 'sine', 0.16, 0.12);
  }

  public playTimeUp(): void {
    this.tone(440, 0.16, 'sawtooth', 0.1, 0, 330);
    this.tone(330, 0.24, 'triangle', 0.12, 0.14, 220);
  }

  public playCorrect(): void {
    this.playWav('assets/audio/sfx_correct.wav', () => {
      this.tone(523.25, 0.14, 'triangle', 0.14, 0);
      this.tone(659.25, 0.16, 'triangle', 0.14, 0.09);
      this.tone(783.99, 0.28, 'sine', 0.16, 0.18);
    });
  }

  public playIncorrect(): void {
    this.tone(240, 0.16, 'sawtooth', 0.09, 0, 190);
    this.tone(185, 0.22, 'triangle', 0.1, 0.11, 145);
  }

  public playDocCollected(): void {
    this.playWav('assets/audio/sfx_doc.wav', () => {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, i) => {
        this.tone(n, 0.24, 'triangle', 0.12, i * 0.07);
      });
    });
  }

  public playArtifactFanfare(): void {
    const chord = [392, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((n, i) => {
      this.tone(n, 0.42, 'triangle', 0.14, i * 0.09);
    });
  }

  public playTimeWarp(): void {
    this.playWav('assets/audio/sfx_warp.wav', () => {
      this.tone(160, 0.9, 'sawtooth', 0.09, 0, 720);
      this.tone(320, 0.85, 'sine', 0.12, 0.05, 1180);
      this.tone(980, 0.45, 'triangle', 0.1, 0.72, 240);
    });
  }

  public playVictory(): void {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.12, 0.24, 0.36, 0.56, 0.72];
    fanfare.forEach((n, i) => {
      this.tone(n, i === 5 ? 0.7 : 0.22, 'triangle', 0.15, delays[i]);
    });
  }

  /**
   * Celebratory fanfare played when a Speed Trivia Blitz round is won.
   * Respects mute and volume settings and cancels cleanly if muted.
   */
  public playTriviaVictory(isPerfect = false): void {
    if (this.muted) return;
    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const bus = this.createStingerBus();
    if (!bus) return;

    // Bright brassy + sparkling chime arcade-historical celebration
    const notes = isPerfect
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];
    const times = isPerfect
      ? [0, 0.08, 0.16, 0.25, 0.35, 0.46]
      : [0, 0.09, 0.18, 0.29];

    notes.forEach((freq, idx) => {
      const isLast = idx === notes.length - 1;
      this.stingerTone(bus, freq, isLast ? 0.58 : 0.18, 'triangle', 0.17, times[idx]);
      this.stingerTone(bus, freq * 0.5, isLast ? 0.52 : 0.15, 'sawtooth', 0.06, times[idx], undefined, 1600);
      if (isLast || idx === notes.length - 2) {
        this.stingerBell(bus, freq, 0.65, 0.09, times[idx] + 0.01);
      }
    });

    // Subtle celebratory confetti pop noise burst
    this.stingerNoise(bus, 0.08, 0.09, 0.02, 'bandpass', 2400, 1.4, 4800);
    if (isPerfect) {
      this.stingerNoise(bus, 0.09, 0.08, 0.28, 'highpass', 3200, 1.2, 6000);
    }
  }

  /**
   * Immediately stops and fades out any currently playing figure intro stinger.
   */
  public stopFigureIntro(): void {
    if (this.activeStingerBus && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.activeStingerBus.gain.cancelScheduledValues(now);
        this.activeStingerBus.gain.setTargetAtTime(0.0001, now, 0.015);
      } catch {
        // Ignore cleanup errors
      }
    }
    for (const node of this.activeStingerNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.activeStingerNodes = [];
    this.activeStingerBus = null;
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    try {
      const length = Math.floor(this.ctx.sampleRate * 0.5);
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
      return buf;
    } catch {
      return null;
    }
  }

  private createStingerBus(): GainNode | null {
    if (!this.ctx || this.muted) return null;
    this.stopFigureIntro();
    try {
      const bus = this.ctx.createGain();
      bus.gain.setValueAtTime(Math.max(0.01, this.volume), this.ctx.currentTime);
      bus.connect(this.ctx.destination);
      this.activeStingerBus = bus;
      return bus;
    } catch {
      return null;
    }
  }

  private stingerTone(
    bus: GainNode,
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay: number,
    endFreq?: number,
    lowpassHz?: number
  ): void {
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, freq), now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
      }

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.018, duration * 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      if (lowpassHz) {
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(lowpassHz, now);
        osc.connect(filter);
        filter.connect(env);
      } else {
        osc.connect(env);
      }

      env.connect(bus);
      osc.start(now);
      osc.stop(now + duration + 0.03);
      this.activeStingerNodes.push(osc);
    } catch {
      // Ignore WebAudio scheduling errors
    }
  }

  private stingerBell(
    bus: GainNode,
    baseFreq: number,
    duration: number,
    gainPeak: number,
    delay: number
  ): void {
    // Classic resonant bell partial ratios
    const partials: [number, number, number][] = [
      [1.0, 1.0, duration],
      [2.0, 0.42, duration * 0.72],
      [2.756, 0.24, duration * 0.55],
      [4.07, 0.12, duration * 0.35],
    ];
    for (const [ratio, amp, dur] of partials) {
      this.stingerTone(bus, baseFreq * ratio, dur, 'sine', gainPeak * amp, delay);
    }
  }

  private stingerPluck(
    bus: GainNode,
    freq: number,
    duration: number,
    gainPeak: number,
    delay: number,
    brightness = 3200
  ): void {
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(brightness, now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), now + duration);
      filter.Q.setValueAtTime(1.5, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(env);
      env.connect(bus);
      osc.start(now);
      osc.stop(now + duration + 0.025);
      this.activeStingerNodes.push(osc);
    } catch {
      // Ignore WebAudio scheduling errors
    }
  }

  private stingerNoise(
    bus: GainNode,
    duration: number,
    gainPeak: number,
    delay: number,
    filterType: BiquadFilterType,
    filterFreq: number,
    q = 1.5,
    endFreq?: number
  ): void {
    if (!this.ctx) return;
    const buf = this.getNoiseBuffer();
    if (!buf) return;
    try {
      const now = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(q, now);
      if (endFreq !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);
      }

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.008, duration * 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(env);
      env.connect(bus);
      src.start(now);
      src.stop(now + duration + 0.02);
      this.activeStingerNodes.push(src);
    } catch {
      // Ignore WebAudio scheduling errors
    }
  }

  /**
   * Plays a distinctive, period-appropriate introductory chime for a historical figure or CHRONO-9.
   */
  public playFigureIntro(speakerName: string, eraId?: number): number {
    const id = resolveFigureStinger(speakerName, eraId);
    this.lastFigureStinger = id;

    if (this.muted) return 0;
    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx) return 0;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const bus = this.createStingerBus();
    if (!bus) return 0;

    switch (id) {
      case 'chrono': {
        // Gentle, warm crystalline chime (G5 -> B5 -> D6)
        this.stingerBell(bus, 783.99, 0.34, 0.09, 0.0);
        this.stingerBell(bus, 987.77, 0.36, 0.09, 0.09);
        this.stingerBell(bus, 1174.66, 0.44, 0.1, 0.18);
        return 360;
      }

      case 'king_john': {
        // Royal medieval brass horn fanfare + kettle drum thump (D4 -> A4 -> D5)
        this.stingerTone(bus, 98, 0.16, 'sine', 0.24, 0, 68);
        this.stingerNoise(bus, 0.05, 0.08, 0, 'lowpass', 360, 1.0);
        this.stingerTone(bus, 293.66, 0.16, 'sawtooth', 0.11, 0.02, undefined, 1350);
        this.stingerTone(bus, 293.66, 0.16, 'triangle', 0.13, 0.02);
        this.stingerTone(bus, 440.0, 0.16, 'sawtooth', 0.11, 0.16, undefined, 1550);
        this.stingerTone(bus, 440.0, 0.16, 'triangle', 0.13, 0.16);
        this.stingerTone(bus, 587.33, 0.42, 'sawtooth', 0.12, 0.30, undefined, 1850);
        this.stingerTone(bus, 587.33, 0.44, 'triangle', 0.15, 0.30);
        this.stingerBell(bus, 587.33, 0.48, 0.06, 0.32);
        return 560;
      }

      case 'langton': {
        // Serene cathedral cloister chimes (E4 -> B4 -> E5)
        this.stingerBell(bus, 329.63, 0.55, 0.14, 0.0);
        this.stingerBell(bus, 493.88, 0.50, 0.12, 0.15);
        this.stingerBell(bus, 659.25, 0.62, 0.13, 0.30);
        return 520;
      }

      case 'fitzwalter': {
        // Armored shield clink + bold medieval baron horn (G3 -> C4 -> G4)
        this.stingerNoise(bus, 0.045, 0.14, 0.0, 'bandpass', 4200, 3.2, 2600);
        this.stingerBell(bus, 1180, 0.16, 0.09, 0.0);
        this.stingerTone(bus, 196.0, 0.16, 'sawtooth', 0.11, 0.09, undefined, 1100);
        this.stingerTone(bus, 261.63, 0.16, 'sawtooth', 0.12, 0.22, undefined, 1300);
        this.stingerTone(bus, 392.0, 0.36, 'sawtooth', 0.13, 0.34, undefined, 1600);
        this.stingerTone(bus, 392.0, 0.38, 'triangle', 0.13, 0.34);
        return 540;
      }

      case 'king_james': {
        // Jacobean court lute arpeggio + dignified royal chime (G3 + G4-B4-D5-G5)
        this.stingerPluck(bus, 196.0, 0.48, 0.16, 0.0, 1400);
        this.stingerPluck(bus, 392.0, 0.32, 0.14, 0.04, 2400);
        this.stingerPluck(bus, 493.88, 0.32, 0.14, 0.13, 2600);
        this.stingerPluck(bus, 587.33, 0.34, 0.14, 0.22, 2900);
        this.stingerPluck(bus, 783.99, 0.44, 0.14, 0.31, 3200);
        this.stingerBell(bus, 783.99, 0.45, 0.07, 0.32);
        return 540;
      }

      case 'jamestown_settler': {
        // Nautical brass ship's bell double-strike ("ding-ding!") + harbor breeze shimmer
        this.stingerNoise(bus, 0.28, 0.045, 0.0, 'bandpass', 900, 0.9, 1500);
        this.stingerBell(bus, 740.0, 0.42, 0.16, 0.02);
        this.stingerBell(bus, 740.0, 0.56, 0.18, 0.22);
        this.stingerTone(bus, 554.37, 0.34, 'sine', 0.06, 0.25);
        return 520;
      }

      case 'mason': {
        // Crisp quill-on-parchment scratch + refined Virginian harpsichord (A4-C#5-E5-A5)
        this.stingerNoise(bus, 0.09, 0.11, 0.0, 'bandpass', 2800, 2.2, 4200);
        this.stingerPluck(bus, 440.0, 0.28, 0.14, 0.09, 3600);
        this.stingerPluck(bus, 554.37, 0.28, 0.14, 0.17, 3800);
        this.stingerPluck(bus, 659.25, 0.30, 0.14, 0.25, 4000);
        this.stingerPluck(bus, 880.0, 0.40, 0.15, 0.33, 4200);
        return 540;
      }

      case 'jefferson': {
        // Monticello violin double-stop swell + sparkling harpsichord flourish
        this.stingerTone(bus, 293.66, 0.42, 'sawtooth', 0.08, 0.0, 294.5, 1600);
        this.stingerTone(bus, 440.0, 0.42, 'triangle', 0.12, 0.02, 587.33);
        this.stingerPluck(bus, 587.33, 0.28, 0.13, 0.14, 3800);
        this.stingerPluck(bus, 739.99, 0.32, 0.13, 0.24, 4100);
        this.stingerPluck(bus, 880.0, 0.42, 0.14, 0.34, 4400);
        return 560;
      }

      case 'shays': {
        // Frontier militia snare drumroll + resolute fife pickup
        const rollTimes = [0.0, 0.065, 0.13, 0.195];
        rollTimes.forEach((t, idx) => {
          this.stingerNoise(bus, 0.04, idx === 3 ? 0.16 : 0.11, t, 'bandpass', 1800, 1.8);
          this.stingerTone(bus, 175, 0.04, 'triangle', 0.09, t, 125);
        });
        this.stingerTone(bus, 587.33, 0.13, 'sine', 0.14, 0.24);
        this.stingerTone(bus, 698.46, 0.14, 'sine', 0.14, 0.34);
        this.stingerTone(bus, 880.0, 0.28, 'sine', 0.15, 0.44);
        return 560;
      }

      case 'dickinson': {
        // Wooden desk knock + urgent parliamentary dispatch chime (C4 -> Eb4 -> G4 -> C5)
        this.stingerTone(bus, 145, 0.08, 'sine', 0.22, 0.0, 72);
        this.stingerNoise(bus, 0.03, 0.10, 0.0, 'bandpass', 750, 2.0);
        this.stingerBell(bus, 261.63, 0.30, 0.11, 0.08);
        this.stingerBell(bus, 311.13, 0.30, 0.11, 0.18);
        this.stingerBell(bus, 392.0, 0.34, 0.12, 0.28);
        this.stingerBell(bus, 523.25, 0.42, 0.13, 0.37);
        return 540;
      }

      case 'washington': {
        // Presidential field drum double-tap + noble brass/fife cadence (Bb3 -> F4 -> Bb4 -> D5)
        this.stingerTone(bus, 118, 0.09, 'sine', 0.22, 0.0, 75);
        this.stingerNoise(bus, 0.045, 0.12, 0.0, 'bandpass', 1400, 1.5);
        this.stingerTone(bus, 118, 0.09, 'sine', 0.22, 0.10, 75);
        this.stingerNoise(bus, 0.045, 0.13, 0.10, 'bandpass', 1500, 1.5);
        this.stingerTone(bus, 233.08, 0.14, 'sawtooth', 0.10, 0.17, undefined, 1300);
        this.stingerTone(bus, 349.23, 0.14, 'sawtooth', 0.11, 0.27, undefined, 1550);
        this.stingerTone(bus, 466.16, 0.16, 'triangle', 0.14, 0.37);
        this.stingerTone(bus, 587.33, 0.36, 'triangle', 0.16, 0.46);
        this.stingerBell(bus, 587.33, 0.40, 0.07, 0.46);
        return 600;
      }

      case 'franklin': {
        // Ben Franklin's Glass Armonica: ethereal crystal-glass shimmering arpeggio
        const glassNotes = [523.25, 659.25, 783.99, 987.77, 1046.5];
        glassNotes.forEach((f, idx) => {
          const t = idx * 0.075;
          this.stingerTone(bus, f, 0.46, 'sine', 0.12, t);
          this.stingerTone(bus, f * 2.0, 0.30, 'sine', 0.04, t + 0.01);
        });
        return 560;
      }

      case 'patrick_henry': {
        // Fiery orator's double gavel strike + dramatic rising brass call (E4 -> G#4 -> B4 -> E5)
        this.stingerTone(bus, 180, 0.06, 'sine', 0.22, 0.0, 90);
        this.stingerNoise(bus, 0.03, 0.14, 0.0, 'bandpass', 1200, 2.2);
        this.stingerTone(bus, 180, 0.06, 'sine', 0.22, 0.11, 90);
        this.stingerNoise(bus, 0.03, 0.15, 0.11, 'bandpass', 1300, 2.2);
        this.stingerTone(bus, 329.63, 0.12, 'sawtooth', 0.11, 0.20, undefined, 1700);
        this.stingerTone(bus, 415.30, 0.12, 'sawtooth', 0.12, 0.29, undefined, 1900);
        this.stingerTone(bus, 659.25, 0.34, 'sawtooth', 0.12, 0.38, undefined, 2200);
        this.stingerTone(bus, 659.25, 0.36, 'triangle', 0.14, 0.38);
        return 560;
      }

      case 'madison': {
        // Independence Hall gavel tap-tap + articulate neoclassical chamber chime (F4-A4-C5-F5)
        this.stingerTone(bus, 168, 0.065, 'sine', 0.20, 0.0, 88);
        this.stingerNoise(bus, 0.028, 0.12, 0.0, 'bandpass', 1100, 2.4);
        this.stingerTone(bus, 168, 0.065, 'sine', 0.18, 0.09, 88);
        this.stingerNoise(bus, 0.028, 0.11, 0.09, 'bandpass', 1150, 2.4);
        this.stingerPluck(bus, 349.23, 0.24, 0.13, 0.17, 3200);
        this.stingerPluck(bus, 440.0, 0.24, 0.13, 0.25, 3400);
        this.stingerPluck(bus, 523.25, 0.28, 0.14, 0.33, 3600);
        this.stingerBell(bus, 698.46, 0.42, 0.11, 0.40);
        return 560;
      }

      case 'royal_magistrate': {
        // Medieval court bell chime (D4 -> A4 -> F#5)
        this.stingerBell(bus, 293.66, 0.42, 0.13, 0.0);
        this.stingerBell(bus, 440.0, 0.42, 0.12, 0.14);
        this.stingerBell(bus, 739.99, 0.48, 0.11, 0.28);
        return 480;
      }

      case 'civic_scribe':
      default: {
        // Crisp quill scratch + warm colonial parchment chime (G4 -> B4 -> D5)
        this.stingerNoise(bus, 0.08, 0.10, 0.0, 'bandpass', 2600, 2.0, 3900);
        this.stingerPluck(bus, 392.0, 0.26, 0.13, 0.08, 3200);
        this.stingerPluck(bus, 493.88, 0.26, 0.13, 0.17, 3500);
        this.stingerBell(bus, 587.33, 0.42, 0.11, 0.26);
        return 480;
      }
    }
  }
}

export const sound = new SoundEngine();

