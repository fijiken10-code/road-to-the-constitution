(() => {
  // src/canvasFx.ts
  var SceneCanvas = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    currentImg = null;
    nextImg = null;
    fadeProgress = 1;
    imageCache = /* @__PURE__ */ new Map();
    atmosphere = "timemachine";
    particles = [];
    time = 0;
    warpIntensity = 0;
    targetWarp = 0;
    paused = false;
    rafId = null;
    lastTs = 0;
    resizeHandler;
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = context;
      this.resizeHandler = () => this.resize();
      window.addEventListener("resize", this.resizeHandler);
      this.resize();
      this.initParticles();
      this.startLoop();
    }
    preload(paths) {
      for (const path of paths) {
        if (!this.imageCache.has(path)) {
          const img = new Image();
          img.src = path;
          this.imageCache.set(path, img);
        }
      }
    }
    setScene(bgPath, atmosphere) {
      this.atmosphere = atmosphere;
      let img = this.imageCache.get(bgPath);
      if (!img) {
        img = new Image();
        img.src = bgPath;
        this.imageCache.set(bgPath, img);
      }
      if (this.currentImg === img) return;
      if (!this.currentImg) {
        this.currentImg = img;
        this.fadeProgress = 1;
      } else {
        this.nextImg = img;
        this.fadeProgress = 0;
      }
      this.initParticles();
    }
    setWarp(active) {
      this.targetWarp = active ? 1 : 0;
    }
    pause() {
      this.paused = true;
    }
    resume() {
      this.paused = false;
      this.lastTs = performance.now();
    }
    step(dt) {
      this.time += dt;
      if (this.nextImg && this.fadeProgress < 1) {
        this.fadeProgress = Math.min(1, this.fadeProgress + dt * 2.2);
        if (this.fadeProgress >= 1) {
          this.currentImg = this.nextImg;
          this.nextImg = null;
        }
      }
      this.warpIntensity += (this.targetWarp - this.warpIntensity) * Math.min(1, dt * 4.5);
      for (const p of this.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.phase += dt * 1.6;
        if (p.x < -20) p.x = this.width + 20;
        if (p.x > this.width + 20) p.x = -20;
        if (p.y < -20) p.y = this.height + 20;
        if (p.y > this.height + 20) p.y = -20;
      }
      this.render();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    initParticles() {
      const count = 34;
      this.particles = [];
      const palette = {
        timemachine: ["rgba(94, 234, 212, ", "rgba(245, 197, 99, "],
        medieval: ["rgba(251, 211, 141, ", "rgba(226, 232, 240, "],
        harbor: ["rgba(253, 230, 138, ", "rgba(186, 230, 253, "],
        candlelight: ["rgba(251, 191, 36, ", "rgba(253, 186, 116, "],
        dusk: ["rgba(249, 115, 22, ", "rgba(251, 191, 36, "],
        sunbeams: ["rgba(254, 240, 138, ", "rgba(253, 230, 138, "],
        dawn: ["rgba(254, 215, 170, ", "rgba(253, 224, 71, "]
      };
      const colors = palette[this.atmosphere] || palette.timemachine;
      for (let i = 0; i < count; i++) {
        const isAutumn = this.atmosphere === "dusk";
        this.particles.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.35) * (isAutumn ? 28 : 14),
          vy: isAutumn ? 14 + Math.random() * 18 : -6 - Math.random() * 14,
          size: isAutumn ? 2.5 + Math.random() * 3.5 : 1.5 + Math.random() * 2.8,
          alpha: 0.25 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
          hue: colors[i % colors.length]
        });
      }
    }
    drawCoverImage(img, alpha) {
      if (!img.complete || img.naturalWidth === 0) return;
      const ctx = this.ctx;
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const viewRatio = this.width / this.height;
      const zoom = 1.04 + Math.sin(this.time * 0.22) * 0.015;
      const driftX = Math.sin(this.time * 0.17) * 10;
      const driftY = Math.cos(this.time * 0.13) * 6;
      let drawW;
      let drawH;
      if (viewRatio > imgRatio) {
        drawW = this.width * zoom;
        drawH = drawW / imgRatio;
      } else {
        drawH = this.height * zoom;
        drawW = drawH * imgRatio;
      }
      const dx = (this.width - drawW) * 0.5 + driftX;
      const dy = (this.height - drawH) * 0.5 + driftY;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();
    }
    render() {
      const ctx = this.ctx;
      ctx.fillStyle = "#130e0a";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.currentImg) {
        this.drawCoverImage(this.currentImg, 1);
      }
      if (this.nextImg && this.fadeProgress < 1) {
        this.drawCoverImage(this.nextImg, this.fadeProgress);
      }
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.48,
        Math.min(this.width, this.height) * 0.2,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.78
      );
      grad.addColorStop(0, "rgba(18, 12, 8, 0.06)");
      grad.addColorStop(1, "rgba(12, 8, 5, 0.58)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      for (const p of this.particles) {
        const pulse = 0.55 + 0.45 * Math.sin(p.phase);
        ctx.beginPath();
        ctx.fillStyle = `${p.hue}${(p.alpha * pulse).toFixed(3)})`;
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.warpIntensity > 0.02) {
        ctx.save();
        ctx.fillStyle = `rgba(8, 18, 26, ${(this.warpIntensity * 0.76).toFixed(3)})`;
        ctx.fillRect(0, 0, this.width, this.height);
        const cx = this.width * 0.5;
        const cy = this.height * 0.5;
        const maxR = Math.hypot(cx, cy);
        for (let i = 0; i < 8; i++) {
          const ringPhase = (this.time * 1.4 + i / 8) % 1;
          const radius = ringPhase * maxR;
          const alpha = (1 - ringPhase) * 0.65 * this.warpIntensity;
          ctx.beginPath();
          ctx.strokeStyle = i % 2 === 0 ? `rgba(79, 209, 197, ${alpha.toFixed(3)})` : `rgba(246, 196, 83, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 2 + (1 - ringPhase) * 5;
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    startLoop() {
      this.lastTs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastTs) / 1e3));
        this.lastTs = now;
        if (!this.paused) {
          this.step(dt);
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    destroy() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
      }
      window.removeEventListener("resize", this.resizeHandler);
    }
  };

  // src/audio.ts
  function resolveFigureStinger(speakerName = "", eraId) {
    const s = speakerName.toLowerCase();
    if (s.includes("chrono")) return "chrono";
    if (s.includes("king john")) return "king_john";
    if (s.includes("langton") || s.includes("archbishop")) return "langton";
    if (s.includes("fitzwalter") || s.includes("baron")) return "fitzwalter";
    if (s.includes("king james")) return "king_james";
    if (s.includes("colonist") || s.includes("settler") || s.includes("virginia company") || s.includes("captain")) {
      return "jamestown_settler";
    }
    if (s.includes("mason")) return "mason";
    if (s.includes("jefferson")) return "jefferson";
    if (s.includes("shays")) return "shays";
    if (s.includes("dickinson")) return "dickinson";
    if (s.includes("washington")) return "washington";
    if (s.includes("franklin")) return "franklin";
    if (s.includes("patrick henry") || s.includes("henry")) return "patrick_henry";
    if (s.includes("madison") || s.includes("hamilton") || s.includes("paterson") || s.includes("sherman")) {
      return "madison";
    }
    if (s.includes("magistrate")) return "royal_magistrate";
    if (s.includes("morris") || s.includes("lee") || s.includes("printer") || s.includes("clerk")) {
      return "civic_scribe";
    }
    switch (eraId) {
      case 1:
        return "royal_magistrate";
      case 2:
        return "jamestown_settler";
      case 3:
        return "mason";
      case 4:
        return "dickinson";
      case 5:
        return "madison";
      case 6:
        return "washington";
      default:
        return "civic_scribe";
    }
  }
  function getVoiceProfile(speaker = "", mood = "briefing") {
    const s = speaker.toLowerCase();
    if (s.includes("chrono")) {
      const pitchByMood = {
        briefing: 1.04,
        glitch: 1.07,
        clue: 1.05,
        happy: 1.08,
        oops: 0.98
      };
      const rateByMood = {
        briefing: 1.02,
        glitch: 1.04,
        clue: 1.01,
        happy: 1.03,
        oops: 0.98
      };
      return {
        pitch: pitchByMood[mood] ?? 1.04,
        rate: rateByMood[mood] ?? 1.02,
        preferAccent: "en-US",
        timbre: "bright"
      };
    }
    if (s.includes("king john") || s.includes("king james")) {
      return { pitch: 0.95, rate: 0.96, preferAccent: "en-GB", timbre: "deep" };
    }
    if (s.includes("langton") || s.includes("archbishop") || s.includes("baron") || s.includes("fitzwalter") || s.includes("magistrate")) {
      return { pitch: 0.97, rate: 0.98, preferAccent: "en-GB", timbre: "deep" };
    }
    if (s.includes("washington")) {
      return { pitch: 0.95, rate: 0.96, preferAccent: "en-US", timbre: "deep" };
    }
    if (s.includes("patrick henry") || s.includes("henry")) {
      return { pitch: 0.99, rate: 1.04, preferAccent: "en-US", timbre: "deep" };
    }
    if (s.includes("franklin")) {
      return { pitch: 0.97, rate: 0.97, preferAccent: "en-US", timbre: "deep" };
    }
    if (s.includes("shays")) {
      return { pitch: 0.96, rate: 1.02, preferAccent: "en-US", timbre: "deep" };
    }
    if (s.includes("dickinson")) {
      return { pitch: 0.98, rate: 0.99, preferAccent: "en-US", timbre: "deep" };
    }
    if (s.includes("colonist") || s.includes("settler") || s.includes("virginia company")) {
      return { pitch: 1.03, rate: 1.01, preferAccent: "en-US", timbre: "bright" };
    }
    if (s.includes("jefferson") || s.includes("mason") || s.includes("madison") || s.includes("hamilton") || s.includes("paterson") || s.includes("sherman")) {
      return { pitch: 1, rate: 1, preferAccent: "en-US", timbre: "deep" };
    }
    return { pitch: 1, rate: 1, preferAccent: "en-US", timbre: "neutral" };
  }
  var NOVELTY_VOICE_TOKENS = [
    "espeak",
    "festival",
    "albert",
    "bad news",
    "bahh",
    "bells",
    "boing",
    "bubbles",
    "cellos",
    "deranged",
    "good news",
    "hysterical",
    "junior",
    "organ",
    "superstar",
    "trinoids",
    "whisper",
    "wobble",
    "zarvox",
    "fred",
    "ralph",
    "kathy"
  ];
  var HIGH_QUALITY_OS_VOICES = [
    "samantha",
    "daniel",
    "alex",
    "karen",
    "moira",
    "tessa",
    "serena",
    "oliver",
    "arthur",
    "jamie",
    "aaron",
    "nicky",
    "ava",
    "allison",
    "zoe",
    "evan",
    "aria",
    "jenny",
    "guy",
    "ryan",
    "sonia",
    "libby"
  ];
  var DEEP_VOICE_HINTS = [
    "male",
    "daniel",
    "alex",
    "guy",
    "ryan",
    "george",
    "arthur",
    "oliver",
    "aaron",
    "evan",
    "david",
    "mark",
    "james",
    "christopher",
    "eric",
    "andrew"
  ];
  var BRIGHT_VOICE_HINTS = [
    "samantha",
    "aria",
    "jenny",
    "ava",
    "allison",
    "zoe",
    "serena",
    "karen",
    "moira",
    "sonia",
    "libby",
    "zira",
    "hazel",
    "female",
    "google us english"
  ];
  function scoreVoice(voice, profile) {
    const name = voice.name.toLowerCase();
    const lang = voice.lang.toLowerCase();
    let score = 0;
    if (NOVELTY_VOICE_TOKENS.some((tok) => name.includes(tok))) {
      return -200;
    }
    if (name.includes("natural")) score += 62;
    else if (name.includes("neural") || name.includes("enhanced") || name.includes("premium")) score += 52;
    if (name.includes("google")) score += 48;
    if (HIGH_QUALITY_OS_VOICES.some((tok) => name.includes(tok))) score += 42;
    if (name.includes("microsoft")) score += 26;
    const targetLang = profile.preferAccent.toLowerCase();
    if (lang === targetLang || lang.startsWith(`${targetLang}-`)) {
      score += 26;
    } else if (lang.startsWith("en-us") || lang.startsWith("en-gb")) {
      score += 12;
    } else if (lang.startsWith("en")) {
      score += 6;
    }
    if (profile.timbre === "deep" && DEEP_VOICE_HINTS.some((tok) => name.includes(tok))) {
      score += 12;
    } else if (profile.timbre === "bright" && BRIGHT_VOICE_HINTS.some((tok) => name.includes(tok))) {
      score += 12;
    }
    return score;
  }
  function cleanTextForSpeech(raw) {
    return raw.replace(/<[^>]*>/g, " ").replace(/[•★✓✗🔥⚡📜🗺️👑⛵🖋️⚠️🏛️📰⚖️🎒🗣️🕊️🌾🎖️📖✍️🛡️⛪🏡📣📚📦🔍⚙️💬🔊🔇⏱️🏆🎉]/g, " ").replace(/\s+/g, " ").trim();
  }
  var SoundEngine = class {
    ctx = null;
    bgm = null;
    muted = false;
    voiceEnabled = true;
    volume = 0.42;
    unlocked = false;
    activeStingerBus = null;
    activeStingerNodes = [];
    noiseBuffer = null;
    lastFigureStinger = null;
    cachedVoices = [];
    speechTimer = null;
    constructor() {
      this.initVoices();
    }
    initVoices() {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        const synth = window.speechSynthesis;
        const load = () => {
          const list = synth.getVoices();
          if (list && list.length > 0) {
            this.cachedVoices = list;
          }
        };
        load();
        if (typeof synth.addEventListener === "function") {
          synth.addEventListener("voiceschanged", load);
        } else if ("onvoiceschanged" in synth) {
          synth.onvoiceschanged = load;
        }
      } catch {
      }
    }
    pickVoice(profile) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          const fresh = window.speechSynthesis.getVoices();
          if (fresh && fresh.length > 0) {
            this.cachedVoices = fresh;
          }
        } catch {
        }
      }
      if (this.cachedVoices.length === 0) return null;
      const english = this.cachedVoices.filter((v) => v.lang.toLowerCase().startsWith("en"));
      const pool = english.length > 0 ? english : this.cachedVoices;
      let best = null;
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
    setMuted(muted) {
      this.muted = muted;
      if (this.bgm) {
        this.bgm.muted = muted;
      }
      if (muted) {
        this.stopSpeech();
        this.stopFigureIntro();
      }
    }
    isMuted() {
      return this.muted;
    }
    setVoiceEnabled(enabled) {
      this.voiceEnabled = enabled;
      if (!enabled) {
        this.stopSpeech();
      }
    }
    isVoiceEnabled() {
      return this.voiceEnabled;
    }
    getLastFigureStinger() {
      return this.lastFigureStinger;
    }
    setVolume(vol) {
      this.volume = Math.max(0, Math.min(1, vol));
      if (this.bgm) {
        this.bgm.volume = this.volume * 0.36;
      }
    }
    getVolume() {
      return this.volume;
    }
    /**
     * Cancels any queued or currently playing Web Speech API voiceover.
     */
    stopSpeech() {
      if (this.speechTimer !== null) {
        window.clearTimeout(this.speechTimer);
        this.speechTimer = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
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
    speak(text, speaker = "CHRONO-9", mood = "briefing", delayMs = 0) {
      this.stopSpeech();
      if (this.muted || !this.voiceEnabled) return;
      const cleaned = cleanTextForSpeech(text);
      if (!cleaned) return;
      const profile = getVoiceProfile(speaker, mood);
      const runSpeak = () => {
        if (this.muted || !this.voiceEnabled) return;
        if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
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
    unlock() {
      if (this.unlocked) {
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {
          });
        }
        if (this.bgm && this.bgm.paused && !this.muted) {
          this.bgm.play().catch(() => {
          });
        }
        return;
      }
      this.unlocked = true;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          if (this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {
            });
          }
        }
      } catch {
        this.ctx = null;
      }
      try {
        this.bgm = new Audio("assets/audio/bgm_adventure.mp3");
        this.bgm.loop = true;
        this.bgm.volume = this.volume * 0.36;
        this.bgm.muted = this.muted;
        this.bgm.play().catch(() => {
        });
      } catch {
        this.bgm = null;
      }
    }
    tone(freq, duration, type = "sine", gainPeak = 0.12, delay = 0, endFreq) {
      if (this.muted || !this.ctx) return;
      try {
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== void 0) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }
        const peak = gainPeak * this.volume;
        gain.gain.setValueAtTime(1e-4, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch {
      }
    }
    playWav(path, fallback) {
      if (this.muted) return;
      try {
        const a = new Audio(path);
        a.volume = Math.min(1, this.volume * 0.9);
        a.play().catch(() => fallback());
      } catch {
        fallback();
      }
    }
    playClick() {
      this.playWav("assets/audio/sfx_click.wav", () => {
        this.tone(540, 0.06, "triangle", 0.14, 0, 680);
      });
    }
    playParchment() {
      this.tone(240, 0.09, "sine", 0.08, 0, 320);
      this.tone(420, 0.07, "triangle", 0.05, 0.03, 520);
    }
    playTick(urgent = false) {
      this.tone(urgent ? 880 : 620, 0.045, urgent ? "square" : "triangle", urgent ? 0.08 : 0.05);
    }
    playCombo(streak) {
      const base = 523.25 * Math.pow(1.06, Math.min(streak, 6));
      this.tone(base, 0.1, "triangle", 0.14, 0);
      this.tone(base * 1.25, 0.12, "triangle", 0.14, 0.06);
      this.tone(base * 1.5, 0.18, "sine", 0.16, 0.12);
    }
    playTimeUp() {
      this.tone(440, 0.16, "sawtooth", 0.1, 0, 330);
      this.tone(330, 0.24, "triangle", 0.12, 0.14, 220);
    }
    playCorrect() {
      this.playWav("assets/audio/sfx_correct.wav", () => {
        this.tone(523.25, 0.14, "triangle", 0.14, 0);
        this.tone(659.25, 0.16, "triangle", 0.14, 0.09);
        this.tone(783.99, 0.28, "sine", 0.16, 0.18);
      });
    }
    playIncorrect() {
      this.tone(240, 0.16, "sawtooth", 0.09, 0, 190);
      this.tone(185, 0.22, "triangle", 0.1, 0.11, 145);
    }
    playDocCollected() {
      this.playWav("assets/audio/sfx_doc.wav", () => {
        const notes = [440, 554.37, 659.25, 880];
        notes.forEach((n, i) => {
          this.tone(n, 0.24, "triangle", 0.12, i * 0.07);
        });
      });
    }
    playArtifactFanfare() {
      const chord = [392, 493.88, 587.33, 783.99, 987.77];
      chord.forEach((n, i) => {
        this.tone(n, 0.42, "triangle", 0.14, i * 0.09);
      });
    }
    playTimeWarp() {
      this.playWav("assets/audio/sfx_warp.wav", () => {
        this.tone(160, 0.9, "sawtooth", 0.09, 0, 720);
        this.tone(320, 0.85, "sine", 0.12, 0.05, 1180);
        this.tone(980, 0.45, "triangle", 0.1, 0.72, 240);
      });
    }
    playVictory() {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const delays = [0, 0.12, 0.24, 0.36, 0.56, 0.72];
      fanfare.forEach((n, i) => {
        this.tone(n, i === 5 ? 0.7 : 0.22, "triangle", 0.15, delays[i]);
      });
    }
    /**
     * Celebratory fanfare played when a Speed Trivia Blitz round is won.
     * Respects mute and volume settings and cancels cleanly if muted.
     */
    playTriviaVictory(isPerfect = false) {
      if (this.muted) return;
      if (!this.ctx) {
        this.unlock();
      }
      if (!this.ctx) return;
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {
        });
      }
      const bus = this.createStingerBus();
      if (!bus) return;
      const notes = isPerfect ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98] : [523.25, 659.25, 783.99, 1046.5];
      const times = isPerfect ? [0, 0.08, 0.16, 0.25, 0.35, 0.46] : [0, 0.09, 0.18, 0.29];
      notes.forEach((freq, idx) => {
        const isLast = idx === notes.length - 1;
        this.stingerTone(bus, freq, isLast ? 0.58 : 0.18, "triangle", 0.17, times[idx]);
        this.stingerTone(bus, freq * 0.5, isLast ? 0.52 : 0.15, "sawtooth", 0.06, times[idx], void 0, 1600);
        if (isLast || idx === notes.length - 2) {
          this.stingerBell(bus, freq, 0.65, 0.09, times[idx] + 0.01);
        }
      });
      this.stingerNoise(bus, 0.08, 0.09, 0.02, "bandpass", 2400, 1.4, 4800);
      if (isPerfect) {
        this.stingerNoise(bus, 0.09, 0.08, 0.28, "highpass", 3200, 1.2, 6e3);
      }
    }
    /**
     * Immediately stops and fades out any currently playing figure intro stinger.
     */
    stopFigureIntro() {
      if (this.activeStingerBus && this.ctx) {
        try {
          const now = this.ctx.currentTime;
          this.activeStingerBus.gain.cancelScheduledValues(now);
          this.activeStingerBus.gain.setTargetAtTime(1e-4, now, 0.015);
        } catch {
        }
      }
      for (const node of this.activeStingerNodes) {
        try {
          node.stop();
          node.disconnect();
        } catch {
        }
      }
      this.activeStingerNodes = [];
      this.activeStingerBus = null;
    }
    getNoiseBuffer() {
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
    createStingerBus() {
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
    stingerTone(bus, freq, duration, type, gainPeak, delay, endFreq, lowpassHz) {
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(30, freq), now);
        if (endFreq !== void 0) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
        }
        env.gain.setValueAtTime(1e-4, now);
        env.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.018, duration * 0.25));
        env.gain.exponentialRampToValueAtTime(1e-4, now + duration);
        if (lowpassHz) {
          const filter = this.ctx.createBiquadFilter();
          filter.type = "lowpass";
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
      }
    }
    stingerBell(bus, baseFreq, duration, gainPeak, delay) {
      const partials = [
        [1, 1, duration],
        [2, 0.42, duration * 0.72],
        [2.756, 0.24, duration * 0.55],
        [4.07, 0.12, duration * 0.35]
      ];
      for (const [ratio, amp, dur] of partials) {
        this.stingerTone(bus, baseFreq * ratio, dur, "sine", gainPeak * amp, delay);
      }
    }
    stingerPluck(bus, freq, duration, gainPeak, delay, brightness = 3200) {
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(brightness, now);
        filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), now + duration);
        filter.Q.setValueAtTime(1.5, now);
        env.gain.setValueAtTime(1e-4, now);
        env.gain.linearRampToValueAtTime(gainPeak, now + 6e-3);
        env.gain.exponentialRampToValueAtTime(1e-4, now + duration);
        osc.connect(filter);
        filter.connect(env);
        env.connect(bus);
        osc.start(now);
        osc.stop(now + duration + 0.025);
        this.activeStingerNodes.push(osc);
      } catch {
      }
    }
    stingerNoise(bus, duration, gainPeak, delay, filterType, filterFreq, q = 1.5, endFreq) {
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
        if (endFreq !== void 0) {
          filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);
        }
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(1e-4, now);
        env.gain.linearRampToValueAtTime(gainPeak, now + Math.min(8e-3, duration * 0.25));
        env.gain.exponentialRampToValueAtTime(1e-4, now + duration);
        src.connect(filter);
        filter.connect(env);
        env.connect(bus);
        src.start(now);
        src.stop(now + duration + 0.02);
        this.activeStingerNodes.push(src);
      } catch {
      }
    }
    /**
     * Plays a distinctive, period-appropriate introductory chime for a historical figure or CHRONO-9.
     */
    playFigureIntro(speakerName, eraId) {
      const id = resolveFigureStinger(speakerName, eraId);
      this.lastFigureStinger = id;
      if (this.muted) return 0;
      if (!this.ctx) {
        this.unlock();
      }
      if (!this.ctx) return 0;
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {
        });
      }
      const bus = this.createStingerBus();
      if (!bus) return 0;
      switch (id) {
        case "chrono": {
          this.stingerBell(bus, 783.99, 0.34, 0.09, 0);
          this.stingerBell(bus, 987.77, 0.36, 0.09, 0.09);
          this.stingerBell(bus, 1174.66, 0.44, 0.1, 0.18);
          return 360;
        }
        case "king_john": {
          this.stingerTone(bus, 98, 0.16, "sine", 0.24, 0, 68);
          this.stingerNoise(bus, 0.05, 0.08, 0, "lowpass", 360, 1);
          this.stingerTone(bus, 293.66, 0.16, "sawtooth", 0.11, 0.02, void 0, 1350);
          this.stingerTone(bus, 293.66, 0.16, "triangle", 0.13, 0.02);
          this.stingerTone(bus, 440, 0.16, "sawtooth", 0.11, 0.16, void 0, 1550);
          this.stingerTone(bus, 440, 0.16, "triangle", 0.13, 0.16);
          this.stingerTone(bus, 587.33, 0.42, "sawtooth", 0.12, 0.3, void 0, 1850);
          this.stingerTone(bus, 587.33, 0.44, "triangle", 0.15, 0.3);
          this.stingerBell(bus, 587.33, 0.48, 0.06, 0.32);
          return 560;
        }
        case "langton": {
          this.stingerBell(bus, 329.63, 0.55, 0.14, 0);
          this.stingerBell(bus, 493.88, 0.5, 0.12, 0.15);
          this.stingerBell(bus, 659.25, 0.62, 0.13, 0.3);
          return 520;
        }
        case "fitzwalter": {
          this.stingerNoise(bus, 0.045, 0.14, 0, "bandpass", 4200, 3.2, 2600);
          this.stingerBell(bus, 1180, 0.16, 0.09, 0);
          this.stingerTone(bus, 196, 0.16, "sawtooth", 0.11, 0.09, void 0, 1100);
          this.stingerTone(bus, 261.63, 0.16, "sawtooth", 0.12, 0.22, void 0, 1300);
          this.stingerTone(bus, 392, 0.36, "sawtooth", 0.13, 0.34, void 0, 1600);
          this.stingerTone(bus, 392, 0.38, "triangle", 0.13, 0.34);
          return 540;
        }
        case "king_james": {
          this.stingerPluck(bus, 196, 0.48, 0.16, 0, 1400);
          this.stingerPluck(bus, 392, 0.32, 0.14, 0.04, 2400);
          this.stingerPluck(bus, 493.88, 0.32, 0.14, 0.13, 2600);
          this.stingerPluck(bus, 587.33, 0.34, 0.14, 0.22, 2900);
          this.stingerPluck(bus, 783.99, 0.44, 0.14, 0.31, 3200);
          this.stingerBell(bus, 783.99, 0.45, 0.07, 0.32);
          return 540;
        }
        case "jamestown_settler": {
          this.stingerNoise(bus, 0.28, 0.045, 0, "bandpass", 900, 0.9, 1500);
          this.stingerBell(bus, 740, 0.42, 0.16, 0.02);
          this.stingerBell(bus, 740, 0.56, 0.18, 0.22);
          this.stingerTone(bus, 554.37, 0.34, "sine", 0.06, 0.25);
          return 520;
        }
        case "mason": {
          this.stingerNoise(bus, 0.09, 0.11, 0, "bandpass", 2800, 2.2, 4200);
          this.stingerPluck(bus, 440, 0.28, 0.14, 0.09, 3600);
          this.stingerPluck(bus, 554.37, 0.28, 0.14, 0.17, 3800);
          this.stingerPluck(bus, 659.25, 0.3, 0.14, 0.25, 4e3);
          this.stingerPluck(bus, 880, 0.4, 0.15, 0.33, 4200);
          return 540;
        }
        case "jefferson": {
          this.stingerTone(bus, 293.66, 0.42, "sawtooth", 0.08, 0, 294.5, 1600);
          this.stingerTone(bus, 440, 0.42, "triangle", 0.12, 0.02, 587.33);
          this.stingerPluck(bus, 587.33, 0.28, 0.13, 0.14, 3800);
          this.stingerPluck(bus, 739.99, 0.32, 0.13, 0.24, 4100);
          this.stingerPluck(bus, 880, 0.42, 0.14, 0.34, 4400);
          return 560;
        }
        case "shays": {
          const rollTimes = [0, 0.065, 0.13, 0.195];
          rollTimes.forEach((t, idx) => {
            this.stingerNoise(bus, 0.04, idx === 3 ? 0.16 : 0.11, t, "bandpass", 1800, 1.8);
            this.stingerTone(bus, 175, 0.04, "triangle", 0.09, t, 125);
          });
          this.stingerTone(bus, 587.33, 0.13, "sine", 0.14, 0.24);
          this.stingerTone(bus, 698.46, 0.14, "sine", 0.14, 0.34);
          this.stingerTone(bus, 880, 0.28, "sine", 0.15, 0.44);
          return 560;
        }
        case "dickinson": {
          this.stingerTone(bus, 145, 0.08, "sine", 0.22, 0, 72);
          this.stingerNoise(bus, 0.03, 0.1, 0, "bandpass", 750, 2);
          this.stingerBell(bus, 261.63, 0.3, 0.11, 0.08);
          this.stingerBell(bus, 311.13, 0.3, 0.11, 0.18);
          this.stingerBell(bus, 392, 0.34, 0.12, 0.28);
          this.stingerBell(bus, 523.25, 0.42, 0.13, 0.37);
          return 540;
        }
        case "washington": {
          this.stingerTone(bus, 118, 0.09, "sine", 0.22, 0, 75);
          this.stingerNoise(bus, 0.045, 0.12, 0, "bandpass", 1400, 1.5);
          this.stingerTone(bus, 118, 0.09, "sine", 0.22, 0.1, 75);
          this.stingerNoise(bus, 0.045, 0.13, 0.1, "bandpass", 1500, 1.5);
          this.stingerTone(bus, 233.08, 0.14, "sawtooth", 0.1, 0.17, void 0, 1300);
          this.stingerTone(bus, 349.23, 0.14, "sawtooth", 0.11, 0.27, void 0, 1550);
          this.stingerTone(bus, 466.16, 0.16, "triangle", 0.14, 0.37);
          this.stingerTone(bus, 587.33, 0.36, "triangle", 0.16, 0.46);
          this.stingerBell(bus, 587.33, 0.4, 0.07, 0.46);
          return 600;
        }
        case "franklin": {
          const glassNotes = [523.25, 659.25, 783.99, 987.77, 1046.5];
          glassNotes.forEach((f, idx) => {
            const t = idx * 0.075;
            this.stingerTone(bus, f, 0.46, "sine", 0.12, t);
            this.stingerTone(bus, f * 2, 0.3, "sine", 0.04, t + 0.01);
          });
          return 560;
        }
        case "patrick_henry": {
          this.stingerTone(bus, 180, 0.06, "sine", 0.22, 0, 90);
          this.stingerNoise(bus, 0.03, 0.14, 0, "bandpass", 1200, 2.2);
          this.stingerTone(bus, 180, 0.06, "sine", 0.22, 0.11, 90);
          this.stingerNoise(bus, 0.03, 0.15, 0.11, "bandpass", 1300, 2.2);
          this.stingerTone(bus, 329.63, 0.12, "sawtooth", 0.11, 0.2, void 0, 1700);
          this.stingerTone(bus, 415.3, 0.12, "sawtooth", 0.12, 0.29, void 0, 1900);
          this.stingerTone(bus, 659.25, 0.34, "sawtooth", 0.12, 0.38, void 0, 2200);
          this.stingerTone(bus, 659.25, 0.36, "triangle", 0.14, 0.38);
          return 560;
        }
        case "madison": {
          this.stingerTone(bus, 168, 0.065, "sine", 0.2, 0, 88);
          this.stingerNoise(bus, 0.028, 0.12, 0, "bandpass", 1100, 2.4);
          this.stingerTone(bus, 168, 0.065, "sine", 0.18, 0.09, 88);
          this.stingerNoise(bus, 0.028, 0.11, 0.09, "bandpass", 1150, 2.4);
          this.stingerPluck(bus, 349.23, 0.24, 0.13, 0.17, 3200);
          this.stingerPluck(bus, 440, 0.24, 0.13, 0.25, 3400);
          this.stingerPluck(bus, 523.25, 0.28, 0.14, 0.33, 3600);
          this.stingerBell(bus, 698.46, 0.42, 0.11, 0.4);
          return 560;
        }
        case "royal_magistrate": {
          this.stingerBell(bus, 293.66, 0.42, 0.13, 0);
          this.stingerBell(bus, 440, 0.42, 0.12, 0.14);
          this.stingerBell(bus, 739.99, 0.48, 0.11, 0.28);
          return 480;
        }
        case "civic_scribe":
        default: {
          this.stingerNoise(bus, 0.08, 0.1, 0, "bandpass", 2600, 2, 3900);
          this.stingerPluck(bus, 392, 0.26, 0.13, 0.08, 3200);
          this.stingerPluck(bus, 493.88, 0.26, 0.13, 0.17, 3500);
          this.stingerBell(bus, 587.33, 0.42, 0.11, 0.26);
          return 480;
        }
      }
    }
  };
  var sound = new SoundEngine();

  // src/data/destinationsPart1.ts
  var DESTINATIONS_PART_1 = [
    {
      id: 1,
      yearLabel: "1215",
      locationTitle: "England, 1215",
      subtitle: "The Seeds of Liberty",
      backgroundPath: "assets/backgrounds/bg_1215_runnymede.png",
      atmosphere: "medieval",
      arrivalNarrative: "Armored barons face King John at Runnymede! Tap the markers to join the talks.",
      chronoBlunder: {
        blunderText: "BEEP! My glitchy memory says King John wrote Magna Carta himself because he LOVED sharing power!",
        correctionPrompt: "Fix CHRONO-9\u2019s glitch:",
        options: [
          {
            label: "No! Angry barons forced King John to seal it to limit his power.",
            isCorrect: true,
            chronoReply: "ZAP! Fixed! Barons forced King John to accept written limits on his power!"
          },
          {
            label: "George Washington mailed it to King John.",
            isCorrect: false,
            chronoReply: "WAIT! Washington wasn\u2019t born for 500 more years! Try again!"
          },
          {
            label: "King John invented the U.S. Constitution in 1215.",
            isCorrect: false,
            chronoReply: "BZZZT! That came 572 years later! Who pressured King John?"
          }
        ]
      },
      hotspots: [
        {
          id: "d1_runnymede_council",
          title: "The Runnymede Pavilion",
          shortLabel: "Talk to King John & Barons",
          icon: "\u{1F451}",
          xPercent: 72,
          yPercent: 56,
          speakerName: "King John, Langton & Barons",
          speakerRole: "Runnymede Talks (1215)",
          unlocksDocs: ["magna_carta"],
          challenge: {
            type: "dialogue",
            steps: [
              {
                speaker: "Archbishop Stephen Langton",
                role: "Mediator (1215)",
                avatarEmoji: "\u26EA",
                avatarColor: "#9f4a3c",
                text: "Time traveler! King John taxed nobles unfairly and seized land with no trial. Ask me why the barons marched here!",
                options: [
                  {
                    label: "Why are the barons wearing armor today?",
                    response: "They want King John to know they are serious about written rules!",
                    speaker: "Archbishop Stephen Langton",
                    feedback: "The barons demanded real limits on the King.",
                    advances: true
                  },
                  {
                    label: "Are they trying to fire the King?",
                    response: "No\u2014they still want a king, just one who obeys the law!",
                    speaker: "Archbishop Stephen Langton",
                    feedback: "Magna Carta limited royal power without ending the monarchy.",
                    advances: true
                  }
                ]
              },
              {
                speaker: "Baron Robert Fitzwalter",
                role: "Leader of the Barons",
                avatarEmoji: "\u{1F6E1}\uFE0F",
                avatarColor: "#3d5a80",
                text: "Read Clause 39! What big rule are we forcing King John to sign?",
                authenticQuote: {
                  text: '"No free man shall be seized or imprisoned... except by the lawful judgment of his equals or by the law of the land."',
                  citation: "Magna Carta, Clause 39 (1215)"
                },
                options: [
                  {
                    label: "Even the King must obey the law!",
                    response: "Yes! Nobody\u2014not even the crown\u2014stands above the law!",
                    speaker: "Baron Robert Fitzwalter",
                    isCorrect: true,
                    feedback: "Magna Carta planted the seed of rule of law!",
                    advances: true
                  },
                  {
                    label: "Everyone in England gets to vote today!",
                    response: "Not yet! In 1215 it mostly protected nobles\u2014limiting the king came first.",
                    speaker: "Baron Robert Fitzwalter",
                    isCorrect: false,
                    feedback: "Magna Carta limited royal power rather than creating instant democracy.",
                    advances: false
                  }
                ]
              },
              {
                speaker: "King John",
                role: "King of England",
                avatarEmoji: "\u{1F451}",
                avatarColor: "#b7791f",
                text: "Hmph! The barons cornered me. What do you have to say to a king, traveler?",
                options: [
                  {
                    label: "Seal the charter, Your Majesty\u2014fair laws protect everyone!",
                    response: "Fine! Take my wax seal\u2014just remember I was forced, not giving a gift!",
                    speaker: "King John",
                    feedback: "Magna Carta was sealed at Runnymede on June 15, 1215!",
                    advances: true
                  },
                  {
                    label: "Did you really think you could ignore the courts forever?",
                    response: "Grr... apparently not! Here is my royal seal. Take your charter!",
                    speaker: "King John",
                    feedback: "Rule of law won the day at Runnymede!",
                    advances: true
                  }
                ]
              }
            ]
          }
        },
        {
          id: "d1_document_id",
          title: "Medieval Legal Archives",
          shortLabel: "Match Legal Sources",
          icon: "\u{1F4DC}",
          xPercent: 28,
          yPercent: 52,
          speakerName: "CHRONO-9 Scanner",
          speakerRole: "Document Match Game",
          unlocksDocs: ["common_law"],
          challenge: {
            type: "match",
            intro: "Match Magna Carta and English Common Law to their big ideas!",
            instruction: "Tap left, then tap its match on the right.",
            pairs: [
              {
                id: "mc_origin",
                leftLabel: "Magna Carta (1215)",
                leftSub: "Runnymede Charter",
                rightId: "r_mc_origin",
                rightLabel: "Written agreement limiting King John\u2019s power",
                explanation: "Barons forced King John to accept written limits."
              },
              {
                id: "cl_origin",
                leftLabel: "English Common Law",
                leftSub: "No Single Author",
                rightId: "r_cl_origin",
                rightLabel: "Laws built from judges\u2019 court rulings over centuries",
                explanation: "Common Law grew from real court decisions."
              },
              {
                id: "mc_limit",
                leftLabel: "Rule of Law",
                leftSub: "Clause 39",
                rightId: "r_mc_limit",
                rightLabel: "Even a ruler must follow fair legal rules",
                explanation: "Nobody stands above the law!"
              },
              {
                id: "cl_precedent",
                leftLabel: "Precedent",
                leftSub: "Court Tradition",
                rightId: "r_cl_precedent",
                rightLabel: "Using past court rulings to keep new trials fair",
                explanation: "Precedent kept judges consistent and fair."
              }
            ],
            successFeedback: "Both Magna Carta and Common Law are locked into your Archive!"
          }
        },
        {
          id: "d1_rule_of_law",
          title: "Court of the Realm",
          shortLabel: "Rule of Law Trial",
          icon: "\u2696\uFE0F",
          xPercent: 50,
          yPercent: 38,
          speakerName: "Royal Magistrate",
          speakerRole: "Quick Court Challenge",
          challenge: {
            type: "quiz",
            intro: "You are the judge! Rule on 3 quick 1215 cases.",
            questions: [
              {
                prompt: "Case 1: The sheriff grabs a baker\u2019s grain with no trial. What does Magna Carta say?",
                options: [
                  {
                    label: "Unfair! Even the King\u2019s officers must obey the law.",
                    isCorrect: true,
                    feedback: "Right! Magna Carta stopped unfair royal seizures."
                  },
                  {
                    label: "Allowed! The King can ignore courts.",
                    isCorrect: false,
                    feedback: "Magna Carta stopped unfair royal seizures!"
                  }
                ]
              },
              {
                prompt: "Case 2: Three older cases already settled this land dispute. What does Common Law say?",
                options: [
                  {
                    label: "Flip a coin for a random winner.",
                    isCorrect: false,
                    feedback: "Common Law keeps courts consistent\u2014not random!"
                  },
                  {
                    label: "Follow past rulings (precedent) to stay fair.",
                    isCorrect: true,
                    feedback: "Spot on! Precedent is the heart of Common Law."
                  }
                ]
              },
              {
                prompt: 'Case 3: "Magna Carta created American democracy in 1215." True or false?',
                options: [
                  {
                    label: "False\u2014it planted the seed of limited government for later.",
                    isCorrect: true,
                    feedback: "Great catch! It inspired America centuries later."
                  },
                  {
                    label: "True\u2014King John built Congress in 1215.",
                    isCorrect: false,
                    feedback: "Way too early! Congress came 570+ years later."
                  }
                ]
              }
            ]
          }
        }
      ],
      artifactName: "The Runnymede Seal",
      artifactDescription: "Honors the rule of law.",
      passwordClueWord: "WE",
      passwordClueReflection: 'In 1215, people realized "WE" all stand under the same law.'
    },
    {
      id: 2,
      yearLabel: "1606\u20131612",
      locationTitle: "Jamestown & London, 1606\u20131612",
      subtitle: "A New World and New Ideas",
      backgroundPath: "assets/backgrounds/bg_1607_jamestown.png",
      atmosphere: "harbor",
      arrivalNarrative: "Ships bob beside Jamestown fort! Tap the markers to explore the Virginia Company Charters.",
      chronoBlunder: {
        blunderText: "BEEP! My radar says the Virginia Company Charters were pirate treasure maps that took away colonists\u2019 rights!",
        correctionPrompt: "Fix CHRONO-9\u2019s glitch:",
        options: [
          {
            label: "No! King James I granted them to start Jamestown and protect colonists\u2019 English rights!",
            isCorrect: true,
            chronoReply: "DING! Fixed! The Virginia Company Charters launched Jamestown and promised English rights!"
          },
          {
            label: "Yes, Blackbeard signed them on a pirate ship.",
            isCorrect: false,
            chronoReply: "ARRR\u2014nope! King James I issued these royal charters. Try again!"
          }
        ]
      },
      hotspots: [
        {
          id: "d2_london_jamestown",
          title: "Jamestown Pier",
          shortLabel: "Talk to King James & Settler",
          icon: "\u26F5",
          xPercent: 66,
          yPercent: 58,
          speakerName: "King James I & Colonist",
          speakerRole: "Royal Charter Talks",
          unlocksDocs: ["va_charters"],
          challenge: {
            type: "dialogue",
            steps: [
              {
                speaker: "King James I",
                role: "King of England",
                avatarEmoji: "\u{1F451}",
                avatarColor: "#8b5e34",
                text: "I grant the Charters of the Virginia Company of London! Sail west and build Jamestown. Have a question before you sail?",
                options: [
                  {
                    label: "Your Majesty, who will make local rules in Jamestown?",
                    response: "The Virginia Company leaders and councils will govern the settlement for me!",
                    speaker: "King James I",
                    feedback: "The charters set up colonial government.",
                    advances: true
                  },
                  {
                    label: "Will settlers still keep their English rights?",
                    response: "Yes! I wrote that promise right into the royal charters!",
                    speaker: "King James I",
                    feedback: "Colonists carried English liberties across the sea.",
                    advances: true
                  }
                ]
              },
              {
                speaker: "Jamestown Colonist",
                role: "Early Virginia Settler",
                avatarEmoji: "\u{1F3E1}",
                avatarColor: "#2f6f4e",
                text: "Crossing the Atlantic is scary! Read this line from our charter\u2014what does it guarantee us?",
                authenticQuote: {
                  text: '"All and every the Persons... within the said Colonies... shall have and enjoy all Liberties, Franchises, and Immunities... as if they had been abiding and born within England."',
                  citation: "Charters of the Virginia Company of London"
                },
                options: [
                  {
                    label: "You keep the same rights as citizens born in England!",
                    response: "Yes! We brought our English liberties right here to Virginia!",
                    speaker: "Jamestown Colonist",
                    isCorrect: true,
                    feedback: "The Virginia Company Charters extended English rights to colonists!",
                    advances: true
                  },
                  {
                    label: "Virginia is breaking away from England right now!",
                    response: "Whoa, not yet! Independence is still 170 years away!",
                    speaker: "Jamestown Colonist",
                    isCorrect: false,
                    feedback: "In 1607, Virginia was a loyal English colony.",
                    advances: false
                  }
                ]
              }
            ]
          }
        },
        {
          id: "d2_charter_powers",
          title: "Charter Power Sort",
          shortLabel: "Sort Charter Powers",
          icon: "\u{1F4E6}",
          xPercent: 28,
          yPercent: 48,
          speakerName: "Virginia Company Clerk",
          speakerRole: "3-Bucket Sorting Game",
          challenge: {
            type: "sort_buckets",
            intro: "The Virginia Company Charters did THREE big jobs!",
            instruction: "Sort each card into the right bucket:",
            buckets: [
              { id: "settle", label: "Start Jamestown", sub: "Build the Colony" },
              { id: "govern", label: "Set Up Government", sub: "Leaders & Laws" },
              { id: "rights", label: "Protect Rights", sub: "English Liberties" }
            ],
            items: [
              {
                id: "vc1",
                label: "Allowed the Virginia Company to sail west and found Jamestown",
                correctBucket: "settle",
                explanation: "Launched the first permanent English colony!"
              },
              {
                id: "vc2",
                label: "Promised colonists the same liberties as people born in England",
                correctBucket: "rights",
                explanation: "English rights became a cornerstone of American liberty!"
              },
              {
                id: "vc3",
                label: "Let company councils make local laws and run the colony",
                correctBucket: "govern",
                explanation: "Organized colonial government and self-rule!"
              },
              {
                id: "vc4",
                label: "Protected settlers\u2019 English legal rights across the ocean",
                correctBucket: "rights",
                explanation: "Colonists packed their rights along with supplies!"
              }
            ],
            successFeedback: "Awesome! You mastered the Virginia Company Charters!"
          }
        },
        {
          id: "d2_rights_match",
          title: "Harbor Trading Post",
          shortLabel: "Match Charter Clues",
          icon: "\u{1F50D}",
          xPercent: 48,
          yPercent: 64,
          speakerName: "Colonial Captain",
          speakerRole: "Quick Match Game",
          challenge: {
            type: "match",
            intro: "Connect each Jamestown term to what it did!",
            instruction: "Tap left, then tap its match on the right.",
            pairs: [
              {
                id: "jm_charters",
                leftLabel: "Virginia Company Charters",
                leftSub: "1606\u20131612",
                rightId: "r_jm_charters",
                rightLabel: "Founded Jamestown, set up government, and guaranteed English rights",
                explanation: "The written foundation of the Virginia colony."
              },
              {
                id: "jm_king",
                leftLabel: "King James I",
                leftSub: "English Monarch",
                rightId: "r_jm_king",
                rightLabel: "Granted the royal charters to the Virginia Company",
                explanation: "Settlers needed the King\u2019s royal charter."
              },
              {
                id: "jm_rights",
                leftLabel: "Rights of Englishmen",
                leftSub: "Lasting Legacy",
                rightId: "r_jm_rights",
                rightLabel: "Guaranteed colonists kept their legal liberties in America",
                explanation: "Later Americans defended these exact rights!"
              }
            ],
            successFeedback: "Great job! English rights took root in Jamestown!"
          }
        }
      ],
      artifactName: "The Jamestown Compass",
      artifactDescription: "Honors English rights carried across the sea.",
      passwordClueWord: "THE",
      passwordClueReflection: "THE Virginia Company Charters brought English rights to America."
    },
    {
      id: 3,
      yearLabel: "1776",
      locationTitle: "Virginia & Philadelphia, 1776",
      subtitle: "The Declaration of Independence",
      backgroundPath: "assets/backgrounds/bg_1776_philadelphia.png",
      atmosphere: "candlelight",
      arrivalNarrative: "Candlelight flickers over fresh ink! Tap the markers to meet Mason and Jefferson in 1776.",
      chronoBlunder: {
        blunderText: "ALERT! My wires say Thomas Jefferson wrote the Constitution in 1776, and George Mason copied him AFTER July 4!",
        correctionPrompt: "Fix CHRONO-9\u2019s double glitch:",
        options: [
          {
            label: "Backwards! George Mason wrote Virginia\u2019s Declaration FIRST (June 1776), then Jefferson drafted Independence (July 1776)!",
            isCorrect: true,
            chronoReply: "WHOA! Fixed! Mason came FIRST in June 1776\u2014and the Constitution came 11 years later!"
          },
          {
            label: "Ben Franklin wrote both alone in 1775.",
            isCorrect: false,
            chronoReply: "Franklin helped on the Committee of Five, but Mason and Jefferson were the main writers!"
          }
        ]
      },
      hotspots: [
        {
          id: "d3_mason_jefferson",
          title: "The Writing Desk",
          shortLabel: "Talk to Mason & Jefferson",
          icon: "\u{1F58B}\uFE0F",
          xPercent: 50,
          yPercent: 56,
          speakerName: "George Mason & Thomas Jefferson",
          speakerRole: "1776 Natural Rights Talks",
          unlocksDocs: ["va_declaration_rights", "declaration_independence"],
          challenge: {
            type: "dialogue",
            steps: [
              {
                speaker: "George Mason",
                role: "Virginia Declaration of Rights (June 1776)",
                avatarEmoji: "\u{1F4DC}",
                avatarColor: "#7b341e",
                text: "Hello, traveler! Virginia just passed my Declaration of Rights in June 1776. Ask me why I wrote it!",
                authenticQuote: {
                  text: '"All men are by nature equally free and independent, and have certain inherent rights... life and liberty..."',
                  citation: "Virginia Declaration of Rights (June 12, 1776)"
                },
                options: [
                  {
                    label: 'Mr. Mason, what are "inherent rights"?',
                    response: "Rights you are born with\u2014like life and liberty! No king can take them away!",
                    speaker: "George Mason",
                    feedback: "Mason\u2019s June 1776 words inspired both Jefferson and the Bill of Rights!",
                    advances: true
                  },
                  {
                    label: "Did you write this BEFORE July 4, 1776?",
                    response: "Yes! Three weeks earlier\u2014and my friend Thomas Jefferson is reading it right now!",
                    speaker: "George Mason",
                    feedback: "Virginia Declaration of Rights came FIRST!",
                    advances: true
                  }
                ]
              },
              {
                speaker: "Thomas Jefferson",
                role: "Declaration of Independence (July 1776)",
                avatarEmoji: "\u{1FAB6}",
                avatarColor: "#2b6cb0",
                text: "Mr. Mason\u2019s words inspired my draft! Help me check our core message to King George III:",
                authenticQuote: {
                  text: '"All men are created equal... endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness."',
                  citation: "Declaration of Independence (July 4, 1776)"
                },
                options: [
                  {
                    label: "Government gets power from the people\u2019s consent and must protect rights!",
                    response: "Spot on! If a government breaks that trust, the people can change it!",
                    speaker: "Thomas Jefferson",
                    isCorrect: true,
                    feedback: "Natural rights + consent of the governed = the heart of 1776!",
                    advances: true
                  },
                  {
                    label: "Kings hold all power, and citizens can never speak up.",
                    response: "No way! That\u2019s the exact royal idea we are rejecting!",
                    speaker: "Thomas Jefferson",
                    isCorrect: false,
                    feedback: "Government exists to protect natural rights with the people\u2019s consent.",
                    advances: false
                  }
                ]
              }
            ]
          }
        },
        {
          id: "d3_grievances",
          title: "Colonial Broadsides",
          shortLabel: "Spot Real Grievances",
          icon: "\u{1F4E3}",
          xPercent: 25,
          yPercent: 44,
          speakerName: "Richard Henry Lee",
          speakerRole: "Real vs. Fake Game",
          challenge: {
            type: "grievance_inspect",
            intro: "Spot the REAL 1776 complaints against King George III\u2014watch out for CHRONO-9\u2019s prank!",
            instruction: "Tap Real 1776 or Not 1776:",
            statements: [
              {
                id: "g1",
                text: "Taxing colonies without their consent.",
                isTrueGrievance: true,
                explanation: 'Real! "No taxation without representation!"'
              },
              {
                id: "g2",
                text: "Forcing colonists to house British soldiers in peacetime.",
                isTrueGrievance: true,
                explanation: "Real! Colonists hated forced quartering of troops."
              },
              {
                id: "g3",
                text: "Taking away the right to a fair jury trial.",
                isTrueGrievance: true,
                explanation: "Real! Denying jury trials broke English rights."
              },
              {
                id: "g4",
                text: "Shutting off colonial Wi-Fi and charging smartphone fees.",
                isTrueGrievance: false,
                explanation: "Fake! CHRONO-9 snuck that joke into 1776!"
              },
              {
                id: "g5",
                text: "Shutting down elected colonial assemblies.",
                isTrueGrievance: true,
                explanation: "Real! The King dissolved assemblies that spoke up."
              }
            ],
            successFeedback: "Sharp eyes! Those complaints later inspired the Bill of Rights!"
          }
        },
        {
          id: "d3_author_match",
          title: "Founders\u2019 Ledger",
          shortLabel: "Match Founders & Docs",
          icon: "\u{1F4DA}",
          xPercent: 76,
          yPercent: 48,
          speakerName: "Congress Clerk",
          speakerRole: "Quick Match Game",
          challenge: {
            type: "match",
            intro: "Match each 1776 hero to their role!",
            instruction: "Tap a person on the left, then their match on the right.",
            pairs: [
              {
                id: "m_mason",
                leftLabel: "George Mason",
                leftSub: "June 1776",
                rightId: "rm_mason",
                rightLabel: "Wrote the Virginia Declaration of Rights first",
                explanation: "Came three weeks before July 4!"
              },
              {
                id: "m_jefferson",
                leftLabel: "Thomas Jefferson",
                leftSub: "July 4, 1776",
                rightId: "rm_jefferson",
                rightLabel: "Main drafter of the Declaration of Independence",
                explanation: "Wrote Life, Liberty, and the pursuit of Happiness."
              },
              {
                id: "m_committee",
                leftLabel: "Committee of Five",
                leftSub: "Jefferson, Adams, Franklin...",
                rightId: "rm_committee",
                rightLabel: "Five-leader team picked to prepare the Declaration",
                explanation: "Worked together to present the Declaration."
              },
              {
                id: "m_lee",
                leftLabel: "Richard Henry Lee",
                leftSub: "Virginia Delegate",
                rightId: "rm_lee",
                rightLabel: "Proposed the resolution for independence",
                explanation: "Kicked off the vote for independence!"
              }
            ],
            successFeedback: "100% accurate! You mastered the heroes of 1776!"
          }
        }
      ],
      artifactName: "The Liberty Quill",
      artifactDescription: "Honors natural rights and consent of the governed.",
      passwordClueWord: "PEOPLE",
      passwordClueReflection: "Government gets its power from the PEOPLE."
    }
  ];

  // src/data/destinationsPart2.ts
  var DESTINATIONS_PART_2 = [
    {
      id: 4,
      yearLabel: "1781\u20131786",
      locationTitle: "The United States, 1781\u20131786",
      subtitle: "A Government in Trouble",
      backgroundPath: "assets/backgrounds/bg_1786_confederation.png",
      atmosphere: "dusk",
      arrivalNarrative: "America won the war, but the Articles of Confederation are too weak! Tap the markers to investigate.",
      chronoBlunder: {
        blunderText: "WARNING! My circuits say the Articles of Confederation gave the President WAY too much power to tax!",
        correctionPrompt: "CHRONO-9 has it backwards! Fix the glitch:",
        options: [
          {
            label: "No! There was NO President and NO power to tax\u2014Congress was too weak!",
            isCorrect: true,
            chronoReply: "BEEP! Fixed! Under the Articles, Congress couldn\u2019t tax, manage trade, or enforce laws!"
          },
          {
            label: "Yes, the Articles created a powerful king.",
            isCorrect: false,
            chronoReply: "ERROR! States feared a king, so they gave Congress almost no power! Try again."
          }
        ]
      },
      hotspots: [
        {
          id: "d4_crisis_sim",
          title: "Confederation Crisis Desk",
          shortLabel: "Solve 4 Crises",
          icon: "\u26A0\uFE0F",
          xPercent: 60,
          yPercent: 48,
          speakerName: "John Dickinson & James Madison",
          speakerRole: "Crisis Simulator",
          unlocksDocs: ["articles_confederation"],
          challenge: {
            type: "crisis_sim",
            intro: "Run Congress under the Articles! See what happens when 4 crises hit.",
            scenarios: [
              {
                title: "Crisis 1: War Debt",
                year: "1783",
                situation: "America owes millions to soldiers. How can Congress raise money?",
                options: [
                  {
                    label: "Politely ask states\u2014Congress cannot collect taxes.",
                    isCorrect: true,
                    outcome: "Right! Congress had NO power to tax, and states paid little."
                  },
                  {
                    label: "Send federal tax collectors everywhere.",
                    isCorrect: false,
                    outcome: "Blocked! The Articles banned Congress from taxing."
                  }
                ]
              },
              {
                title: "Crisis 2: Trade Battles",
                year: "1785",
                situation: "States tax each other\u2019s firewood and crops. Can Congress stop it?",
                options: [
                  {
                    label: "No\u2014Congress cannot regulate trade between states.",
                    isCorrect: true,
                    outcome: "Right! States acted like 13 rival countries."
                  },
                  {
                    label: "Ask the U.S. President to ban it.",
                    isCorrect: false,
                    outcome: "No luck! There was NO President under the Articles."
                  }
                ]
              },
              {
                title: "Crisis 3: Weak Defense",
                year: "1785",
                situation: "Foreign ships threaten U.S. trade. Why can\u2019t Congress build a defense?",
                options: [
                  {
                    label: "Congress cannot force states to send troops or money.",
                    isCorrect: true,
                    outcome: "Right! Without tax or enforcement power, defense was tough."
                  },
                  {
                    label: "Congress already owns a giant federal navy.",
                    isCorrect: false,
                    outcome: "Nope! Congress lacked steady money and enforcement power."
                  }
                ]
              },
              {
                title: "Crisis 4: State Disputes",
                year: "1786",
                situation: "States argue over borders and print different money. Why can\u2019t courts fix it?",
                options: [
                  {
                    label: "No national courts\u2014and changing the Articles takes all 13 states!",
                    isCorrect: true,
                    outcome: "Right! Needing all 13 states made fixing the Articles nearly impossible."
                  },
                  {
                    label: "The U.S. Supreme Court settles it immediately.",
                    isCorrect: false,
                    outcome: "There was no Supreme Court until the U.S. Constitution!"
                  }
                ]
              }
            ],
            closingNote: "Takeaway: The Articles helped win the war, but America needed a stronger national government."
          }
        },
        {
          id: "d4_shays_rebellion",
          title: "Courthouse Steps (1786)",
          shortLabel: "Talk to Shays & Washington",
          icon: "\u{1F525}",
          xPercent: 24,
          yPercent: 56,
          speakerName: "Daniel Shays & George Washington",
          speakerRole: "1786 Wake-Up Call",
          challenge: {
            type: "dialogue",
            steps: [
              {
                speaker: "Daniel Shays",
                role: "Veteran & Farmer (1786)",
                avatarEmoji: "\u{1F33E}",
                avatarColor: "#9c4221",
                text: "I fought for freedom, yet crushing debts are taking our farms! Farmers marched to shut down the courts.",
                options: [
                  {
                    label: "Why couldn\u2019t Congress step in to help you?",
                    response: "Congress is broke! Under the Articles, they have no money and no power to fix our crisis!",
                    speaker: "Daniel Shays",
                    feedback: "The weak Articles left both farmers and leaders frustrated.",
                    advances: true
                  },
                  {
                    label: "What did you hope shutting the courts would do?",
                    response: "Stop judges from taking our land until lawmakers helped struggling veterans!",
                    speaker: "Daniel Shays",
                    feedback: "Shays\u2019 Rebellion shocked leaders across all 13 states.",
                    advances: true
                  }
                ]
              },
              {
                speaker: "George Washington",
                role: "Mount Vernon (1786)",
                avatarEmoji: "\u{1F396}\uFE0F",
                avatarColor: "#2c5282",
                text: "Unrest broke out in Massachusetts and Congress was helpless! What does this crisis tell us, traveler?",
                authenticQuote: {
                  text: '"There are combustibles in every State, which a spark might set fire to."',
                  citation: "George Washington (1786)"
                },
                options: [
                  {
                    label: "America needs a stronger national government\u2014call a convention!",
                    response: "Exactly! I will head to Philadelphia in 1787 to help fix this!",
                    speaker: "George Washington",
                    isCorrect: true,
                    feedback: "Shays\u2019 Rebellion sparked the Constitutional Convention!",
                    advances: true
                  },
                  {
                    label: "Do nothing\u2014the Articles work with zero problems.",
                    response: "Not at all! Congress couldn\u2019t even keep order during an emergency.",
                    speaker: "George Washington",
                    isCorrect: false,
                    feedback: "Think about why Washington was so worried in 1786.",
                    advances: false
                  }
                ]
              }
            ]
          }
        },
        {
          id: "d4_religious_freedom",
          title: "Virginia Assembly Dispatch",
          shortLabel: "Talk to Jefferson & Madison",
          icon: "\u{1F54A}\uFE0F",
          xPercent: 80,
          yPercent: 60,
          speakerName: "Thomas Jefferson & James Madison",
          speakerRole: "Religious Freedom (1786)",
          unlocksDocs: ["va_statute_religion"],
          challenge: {
            type: "dialogue",
            steps: [
              {
                speaker: "Thomas Jefferson",
                role: "Virginia Statute for Religious Freedom",
                avatarEmoji: "\u{1FAB6}",
                avatarColor: "#2b6cb0",
                text: "In 1786, James Madison helped pass my law for religious freedom! Ask me why I\u2019m so proud of it.",
                authenticQuote: {
                  text: '"No man shall be compelled to frequent or support any religious worship... all men shall be free to profess... their opinion in matters of religion."',
                  citation: "Virginia Statute for Religious Freedom (1786)"
                },
                options: [
                  {
                    label: "What did your law change in Virginia?",
                    response: "It ended taxes for one official church\u2014people can choose their own faith freely!",
                    speaker: "Thomas Jefferson",
                    feedback: "Jefferson even had this law carved on his tombstone!",
                    advances: true
                  },
                  {
                    label: "Did this idea help the U.S. Constitution later?",
                    response: "Yes! It directly inspired the First Amendment\u2019s freedom of religion!",
                    speaker: "Thomas Jefferson",
                    feedback: "The 1786 statute shaped the First Amendment!",
                    advances: true
                  }
                ]
              },
              {
                speaker: "James Madison",
                role: "Virginia Legislator (1786)",
                avatarEmoji: "\u{1F4D6}",
                avatarColor: "#3b5998",
                text: "Quick check! What big principle did Jefferson\u2019s 1786 law establish?",
                options: [
                  {
                    label: "Freedom of religion\u2014government cannot force anyone\u2019s faith!",
                    response: "Yes! Faith must always be a free personal choice!",
                    speaker: "James Madison",
                    isCorrect: true,
                    feedback: "Inspired the First Amendment in the Bill of Rights!",
                    advances: true
                  },
                  {
                    label: "Every state must pick one official church paid by taxes.",
                    response: "No\u2014that\u2019s the old rule this law ended!",
                    speaker: "James Madison",
                    isCorrect: false,
                    feedback: "No one can be forced to support a church.",
                    advances: false
                  }
                ]
              }
            ]
          }
        }
      ],
      artifactName: "The Lantern of Conscience",
      artifactDescription: "Marks lessons learned and religious freedom.",
      passwordClueWord: "STAND",
      passwordClueReflection: "America needed a stronger union to STAND together."
    },
    {
      id: 5,
      yearLabel: "1787\u20131788",
      locationTitle: "Philadelphia, 1787\u20131788",
      subtitle: "The Constitutional Convention",
      backgroundPath: "assets/backgrounds/bg_1787_convention.png",
      atmosphere: "sunbeams",
      arrivalNarrative: "Blazing summer inside Independence Hall! Tap the markers to help 55 delegates build the Constitution.",
      chronoBlunder: {
        blunderText: "EASY PEASY! All 55 delegates agreed on the Constitution in ten minutes with ZERO arguments!",
        correctionPrompt: "Tell CHRONO-9 what really happened:",
        options: [
          {
            label: "They debated all summer and used tough compromises!",
            isCorrect: true,
            chronoReply: "FOUR MONTHS of debate?! Fixed! Compromise saved the Convention in 1787!"
          },
          {
            label: "They copied Magna Carta word for word before lunch.",
            isCorrect: false,
            chronoReply: "BZZZT! It was a brand-new plan forged through months of debate!"
          }
        ]
      },
      hotspots: [
        {
          id: "d5_plans_compromises",
          title: "Convention Debate Floor",
          shortLabel: "Plans & Compromises",
          icon: "\u{1F3DB}\uFE0F",
          xPercent: 25,
          yPercent: 56,
          speakerName: "Madison, Paterson & Sherman",
          speakerRole: "Compromise Quiz",
          unlocksDocs: ["virginia_plan", "new_jersey_plan"],
          challenge: {
            type: "quiz",
            intro: "Big states and small states are stuck! Solve 3 key 1787 debates.",
            questions: [
              {
                prompt: "1. How did the Virginia Plan and New Jersey Plan clash?",
                options: [
                  {
                    label: "Virginia: votes by population. New Jersey: equal votes for every state.",
                    isCorrect: true,
                    feedback: "Spot on! Big states wanted population; small states wanted equal votes."
                  },
                  {
                    label: "Virginia wanted a king; New Jersey wanted zero states.",
                    isCorrect: false,
                    feedback: "They clashed over how states got votes in Congress!"
                  }
                ]
              },
              {
                prompt: "2. How did the Great Compromise break the tie?",
                options: [
                  {
                    label: "Two houses: House (by population) + Senate (2 equal senators per state).",
                    isCorrect: true,
                    feedback: "Yes! Both big and small states got a fair voice!"
                  },
                  {
                    label: "Only the three biggest states get to vote.",
                    isCorrect: false,
                    feedback: "The Great Compromise built TWO houses in Congress."
                  }
                ]
              },
              {
                prompt: "3. What did the Three-Fifths Compromise do?",
                options: [
                  {
                    label: "Counted 3/5 of enslaved people for state votes & taxes\u2014an injustice that denied them freedom.",
                    isCorrect: true,
                    feedback: "Accurate. It stayed until the Civil War and 13th & 14th Amendments."
                  },
                  {
                    label: "Freed three-fifths of enslaved people in 1787.",
                    isCorrect: false,
                    feedback: "No\u2014it did NOT free anyone. It counted 3/5 for state representation."
                  }
                ]
              }
            ]
          }
        },
        {
          id: "d5_branches_checks",
          title: "Architecture of Power",
          shortLabel: "Sort 3 Branches",
          icon: "\u2699\uFE0F",
          xPercent: 50,
          yPercent: 44,
          speakerName: "James Madison",
          speakerRole: "3 Branches Sorting Game",
          unlocksDocs: ["us_constitution"],
          challenge: {
            type: "sort_buckets",
            intro: "Split power across 3 branches so no single leader becomes a tyrant!",
            instruction: "Sort each power into the right branch:",
            buckets: [
              { id: "legislative", label: "Legislative", sub: "Congress (Makes)" },
              { id: "executive", label: "Executive", sub: "President (Enforces)" },
              { id: "judicial", label: "Judicial", sub: "Courts (Interprets)" }
            ],
            items: [
              {
                id: "b1",
                label: "Writes laws, sets taxes, and can override a veto",
                correctBucket: "legislative",
                explanation: "Congress makes laws and checks the President!"
              },
              {
                id: "b2",
                label: "Enforces federal laws, leads the military, and can veto bills",
                correctBucket: "executive",
                explanation: "The President enforces laws and can veto!"
              },
              {
                id: "b3",
                label: "Interprets the Constitution and settles state disputes",
                correctBucket: "judicial",
                explanation: "Federal courts interpret laws!"
              },
              {
                id: "b4",
                label: "Picks federal judges and makes treaties",
                correctBucket: "executive",
                explanation: "The President nominates judges (Senate confirms)!"
              },
              {
                id: "b5",
                label: "Approves federal budgets and confirms appointments",
                correctBucket: "legislative",
                explanation: "Congress checks the other branches!"
              }
            ],
            successFeedback: "Power balanced! You mastered Separation of Powers!"
          }
        },
        {
          id: "d5_preamble",
          title: "Gouverneur Morris\u2019s Desk",
          shortLabel: "6 Preamble Goals",
          icon: "\u{1F4DC}",
          xPercent: 74,
          yPercent: 58,
          speakerName: "Gouverneur Morris",
          speakerRole: "Preamble Match Game",
          challenge: {
            type: "match",
            intro: 'Match all 6 goals of the Preamble: "We the People..."',
            instruction: "Tap a phrase on the left, then its meaning on the right.",
            pairs: [
              {
                id: "p1",
                leftLabel: "Form a more perfect Union",
                rightId: "rp1",
                rightLabel: "Unite the states stronger than before",
                explanation: "Brought rival states together!"
              },
              {
                id: "p2",
                leftLabel: "Establish Justice",
                rightId: "rp2",
                rightLabel: "Create fair laws and courts for all",
                explanation: "Kept disputes fair."
              },
              {
                id: "p3",
                leftLabel: "Ensure domestic Tranquility",
                rightId: "rp3",
                rightLabel: "Keep peace and order at home",
                explanation: "Prevented unrest like Shays\u2019 Rebellion."
              },
              {
                id: "p4",
                leftLabel: "Provide for the common defense",
                rightId: "rp4",
                rightLabel: "Protect the whole nation together",
                explanation: "Kept the country safe."
              },
              {
                id: "p5",
                leftLabel: "Promote the general Welfare",
                rightId: "rp5",
                rightLabel: "Support the well-being of citizens",
                explanation: "Helped the nation thrive."
              },
              {
                id: "p6",
                leftLabel: "Secure the Blessings of Liberty",
                rightId: "rp6",
                rightLabel: "Protect freedom for today and the future",
                explanation: "Guarded liberty for future generations!"
              }
            ],
            successFeedback: "All 6 Preamble goals unlocked!"
          }
        },
        {
          id: "d5_ratification",
          title: "Ratification Debate Hall",
          shortLabel: "Talk to Franklin, Henry & Madison",
          icon: "\u{1F5E3}\uFE0F",
          xPercent: 50,
          yPercent: 68,
          speakerName: "Franklin, Henry & Madison",
          speakerRole: "Ratification Talks (1787\u20131788)",
          unlocksDocs: ["federalist_papers"],
          challenge: {
            type: "dialogue",
            steps: [
              {
                speaker: "Benjamin Franklin",
                role: "Elder Statesman (1787)",
                avatarEmoji: "\u{1F453}",
                avatarColor: "#6b46c1",
                text: "We just finished signing the Constitution! A citizen outside asked what kind of government we built. Want to hear my famous reply?",
                options: [
                  {
                    label: "Dr. Franklin, did you build a monarchy or a republic?",
                    response: "A republic\u2014if you can keep it! Citizens must stay informed and involved!",
                    speaker: "Benjamin Franklin",
                    feedback: "Franklin reminded Americans that democracy depends on active citizens!",
                    advances: true
                  },
                  {
                    label: "Is the Constitution 100% perfect?",
                    response: "Nothing human is perfect, my young friend\u2014that is why we added a way to amend it!",
                    speaker: "Benjamin Franklin",
                    feedback: "The amendment process lets the Constitution grow and improve!",
                    advances: true
                  }
                ]
              },
              {
                speaker: "Patrick Henry",
                role: "Anti-Federalist Leader (1788)",
                avatarEmoji: "\u{1F525}",
                avatarColor: "#9b2c2c",
                text: "Hold on! This new government looks too strong\u2014where is a written Bill of Rights protecting our freedoms?!",
                options: [
                  {
                    label: "Mr. Henry, what freedoms are you most worried about?",
                    response: "Free speech, jury trials, and religious liberty! Put them in writing!",
                    speaker: "Patrick Henry",
                    feedback: "Anti-Federalists pushed hard for a written Bill of Rights.",
                    advances: true
                  },
                  {
                    label: "Don\u2019t checks and balances already limit power?",
                    response: "Checks help, traveler, but I won\u2019t trust government without written rights!",
                    speaker: "Patrick Henry",
                    feedback: "Both sides debated openly across the states.",
                    advances: true
                  }
                ]
              },
              {
                speaker: "Alexander Hamilton & James Madison",
                role: "Federalist Papers Authors",
                avatarEmoji: "\u270D\uFE0F",
                avatarColor: "#2b6cb0",
                text: "We wrote 85 Federalist Papers to explain checks and balances. How should we win over states that agree with Mr. Henry?",
                authenticQuote: {
                  text: '"Ambition must be made to counteract ambition... If men were angels, no government would be necessary."',
                  citation: "James Madison, Federalist No. 51"
                },
                options: [
                  {
                    label: "Promise to add a Bill of Rights right after ratification!",
                    response: "Brilliant! That promise won over key states in 1788!",
                    speaker: "James Madison",
                    isCorrect: true,
                    feedback: "Strong Constitution + Bill of Rights = American democracy!",
                    advances: true
                  },
                  {
                    label: "Ban Anti-Federalists from speaking.",
                    response: "Never! Open debate is how free people make decisions.",
                    speaker: "Alexander Hamilton",
                    isCorrect: false,
                    feedback: "Think of the famous promise Federalists made.",
                    advances: false
                  }
                ]
              }
            ]
          }
        }
      ],
      artifactName: "The Rising Sun Medallion",
      artifactDescription: 'Honors compromise and "We the People."',
      passwordClueWord: "UNITED",
      passwordClueReflection: "Compromise forged a Constitution to keep the states UNITED."
    },
    {
      id: 6,
      yearLabel: "1789\u20131791",
      locationTitle: "United States, 1789\u20131791",
      subtitle: "The Rights of a Nation",
      backgroundPath: "assets/backgrounds/bg_1791_billofrights.png",
      atmosphere: "dawn",
      arrivalNarrative: "Dawn over Federal Hall! Tap the markers to see President Washington and James Madison deliver the Bill of Rights.",
      chronoBlunder: {
        blunderText: "FINAL SCAN! My circuits say the Bill of Rights was written in 1776 and only has THREE amendments!",
        correctionPrompt: "One last time\u2014fix CHRONO-9:",
        options: [
          {
            label: "No! Madison proposed it in 1789, and states ratified the FIRST TEN in 1791!",
            isCorrect: true,
            chronoReply: "WOOHOO! Fixed! Proposed 1789, first TEN amendments ratified in 1791!"
          },
          {
            label: "King George III sent it as a gift in 1783.",
            isCorrect: false,
            chronoReply: "BZZZT! King George III definitely didn\u2019t write our Bill of Rights!"
          }
        ]
      },
      hotspots: [
        {
          id: "d6_madison_promise",
          title: "Federal Hall Steps",
          shortLabel: "Talk to Washington & Madison",
          icon: "\u{1F3DB}\uFE0F",
          xPercent: 48,
          yPercent: 48,
          speakerName: "George Washington & James Madison",
          speakerRole: "The Bill of Rights (1789\u20131791)",
          unlocksDocs: ["bill_of_rights"],
          challenge: {
            type: "dialogue",
            steps: [
              {
                speaker: "George Washington",
                role: "First U.S. President (1789)",
                avatarEmoji: "\u{1F396}\uFE0F",
                avatarColor: "#2c5282",
                text: "Welcome to the First Congress! I urged lawmakers to keep our promise and add written rights. Ask me anything!",
                options: [
                  {
                    label: "Mr. President, why add amendments so soon?",
                    response: "Keeping our promise to the states builds trust in our new Constitution!",
                    speaker: "George Washington",
                    feedback: "Washington backed the Bill of Rights from day one!",
                    advances: true
                  },
                  {
                    label: "Who is leading the Bill of Rights in Congress?",
                    response: "Representative James Madison\u2014he drew right from Virginia\u2019s Declaration of Rights!",
                    speaker: "George Washington",
                    feedback: "Madison introduced the amendments in 1789.",
                    advances: true
                  }
                ]
              },
              {
                speaker: "James Madison",
                role: "Architect of the Bill of Rights",
                avatarEmoji: "\u{1F4D6}",
                avatarColor: "#2b6cb0",
                text: "By 1791, the states ratified ten amendments! Tell me\u2014what is the Bill of Rights\u2019 main job?",
                authenticQuote: {
                  text: '"A bill of rights is what the people are entitled to against every government on earth."',
                  citation: "Thomas Jefferson to James Madison"
                },
                options: [
                  {
                    label: "Protect individual freedoms and limit government power!",
                    response: "Exactly! Now test all ten amendments in action!",
                    speaker: "James Madison",
                    isCorrect: true,
                    feedback: "The Bill of Rights guards personal liberties!",
                    advances: true
                  },
                  {
                    label: "Erase the Constitution and go back to the Articles.",
                    response: "Not at all! It strengthened the Constitution by protecting citizens.",
                    speaker: "James Madison",
                    isCorrect: false,
                    feedback: "The Bill of Rights adds written protections for liberty.",
                    advances: false
                  }
                ]
              }
            ]
          }
        },
        {
          id: "d6_amendments_1_5",
          title: "The Printing Press (1\u20135)",
          shortLabel: "Match Amendments 1\u20135",
          icon: "\u{1F4F0}",
          xPercent: 18,
          yPercent: 56,
          speakerName: "Broadside Printer",
          speakerRole: "Amendments 1\u20135 Match",
          challenge: {
            type: "match",
            intro: "Match Amendments 1\u20135 to the freedoms they protect!",
            instruction: "Tap an amendment on the left, then its protection on the right.",
            pairs: [
              {
                id: "a1",
                leftLabel: "1st Amendment",
                rightId: "ra1",
                rightLabel: "Religion, speech, press, assembly, and petition",
                explanation: "Five core freedoms of expression and faith!"
              },
              {
                id: "a2",
                leftLabel: "2nd Amendment",
                rightId: "ra2",
                rightLabel: "Right to keep and bear arms",
                explanation: "Addresses militias and bearing arms."
              },
              {
                id: "a3",
                leftLabel: "3rd Amendment",
                rightId: "ra3",
                rightLabel: "No forced housing of soldiers in peacetime",
                explanation: "Answered the 1776 complaint about British troops!"
              },
              {
                id: "a4",
                leftLabel: "4th Amendment",
                rightId: "ra4",
                rightLabel: "No unreasonable searches; warrants needed",
                explanation: "Protects privacy of homes and belongings!"
              },
              {
                id: "a5",
                leftLabel: "5th Amendment",
                rightId: "ra5",
                rightLabel: "Due process & right to stay silent",
                explanation: "Guarantees fair legal steps!"
              }
            ],
            successFeedback: "Amendments 1\u20135 mastered!"
          }
        },
        {
          id: "d6_amendments_6_10",
          title: "Civic Ledger (6\u201310)",
          shortLabel: "Match Amendments 6\u201310",
          icon: "\u2696\uFE0F",
          xPercent: 80,
          yPercent: 54,
          speakerName: "Federal Clerk",
          speakerRole: "Amendments 6\u201310 Match",
          challenge: {
            type: "match",
            intro: "Match Amendments 6\u201310 to their protections!",
            instruction: "Tap an amendment on the left, then its protection on the right.",
            pairs: [
              {
                id: "a6",
                leftLabel: "6th Amendment",
                rightId: "ra6",
                rightLabel: "Speedy, public criminal jury trial & lawyer",
                explanation: "Keeps criminal trials fair and public!"
              },
              {
                id: "a7",
                leftLabel: "7th Amendment",
                rightId: "ra7",
                rightLabel: "Jury trials in federal civil lawsuits",
                explanation: "Protects jury trials in property disputes!"
              },
              {
                id: "a8",
                leftLabel: "8th Amendment",
                rightId: "ra8",
                rightLabel: "No unfair fines or cruel punishments",
                explanation: "Keeps bail and punishments fair!"
              },
              {
                id: "a9",
                leftLabel: "9th Amendment",
                rightId: "ra9",
                rightLabel: "People still have unlisted rights too",
                explanation: "Listing some rights doesn\u2019t erase others!"
              },
              {
                id: "a10",
                leftLabel: "10th Amendment",
                rightId: "ra10",
                rightLabel: "Extra powers belong to states or the people",
                explanation: "Limits federal power!"
              }
            ],
            successFeedback: "All TEN amendments unlocked!"
          }
        },
        {
          id: "d6_student_scenarios",
          title: "Rights in Action",
          shortLabel: "Real-Life Scenarios",
          icon: "\u{1F392}",
          xPercent: 52,
          yPercent: 72,
          speakerName: "CHRONO-9 Civic Simulator",
          speakerRole: "Apply Rights Today",
          challenge: {
            type: "quiz",
            intro: "Pick the right amendment for 3 everyday scenes!",
            questions: [
              {
                prompt: "Scene 1: Students sign a peaceful petition for a school crosswalk. Which amendment protects them?",
                options: [
                  {
                    label: "1st Amendment (Assembly & petition)",
                    isCorrect: true,
                    feedback: "Right! Citizens of all ages can speak up peacefully!"
                  },
                  {
                    label: "3rd Amendment (Housing soldiers)",
                    isCorrect: false,
                    feedback: "Assembly and petition are in the 1st Amendment!"
                  }
                ]
              },
              {
                prompt: "Scene 2: Police want to search a house with no warrant or probable cause. Which amendment protects the family?",
                options: [
                  {
                    label: "4th Amendment (No unreasonable searches)",
                    isCorrect: true,
                    feedback: "Spot on! The 4th protects privacy and homes!"
                  },
                  {
                    label: "7th Amendment (Civil jury trials)",
                    isCorrect: false,
                    feedback: "The 4th Amendment shields against unreasonable searches!"
                  }
                ]
              },
              {
                prompt: "Scene 3: Someone accused of a crime asks for a lawyer and speedy jury trial. Which amendment guarantees this?",
                options: [
                  {
                    label: "6th Amendment (Criminal trial rights & lawyer)",
                    isCorrect: true,
                    feedback: "Correct! The 6th guarantees a lawyer and fair jury trial!"
                  },
                  {
                    label: "10th Amendment (Reserved state powers)",
                    isCorrect: false,
                    feedback: "Criminal trial rights are in the 6th Amendment!"
                  }
                ]
              }
            ]
          }
        }
      ],
      artifactName: "The Charter of Liberty",
      artifactDescription: "Unites six centuries of constitutional liberty.",
      passwordClueWord: "\u2605 COMPLETE",
      passwordClueReflection: "WE \u2022 THE \u2022 PEOPLE \u2022 STAND \u2022 UNITED \u2014 ready to power the return lock!"
    }
  ];

  // src/data/destinations.ts
  var DESTINATIONS = [
    ...DESTINATIONS_PART_1,
    ...DESTINATIONS_PART_2
  ];
  function getDestination(id) {
    return DESTINATIONS.find((d) => d.id === id) || DESTINATIONS[0];
  }

  // src/data/documents.ts
  var HISTORICAL_DOCUMENTS = [
    {
      id: "magna_carta",
      title: "Magna Carta",
      date: "June 15, 1215",
      destinationId: 1,
      authorshipLabel: "Negotiated by King John & English Barons",
      authorshipDetail: "English barons forced King John to seal this Great Charter at Runnymede. No single person wrote it.",
      background: "King John taxed nobles heavily and took property without fair trials. Armed barons met him in a meadow and demanded written limits on his power.",
      excerpt: '"No free man shall be seized or imprisoned... except by the lawful judgment of his equals or by the law of the land."',
      excerptSource: "Magna Carta, Clause 39 (1215)",
      significance: "It proved that even a king must obey the law. That big idea is called the rule of law.",
      constitutionalConnection: "Inspired limited government and fair legal trials (due process) in the U.S. Constitution."
    },
    {
      id: "common_law",
      title: "English Common Law",
      date: "From the 1100s Onward",
      destinationId: 1,
      authorshipLabel: "Built by English Judges Over Centuries",
      authorshipDetail: "No single author wrote Common Law. It grew over time from real court rulings.",
      background: "Traveling judges in England wrote down their decisions. Later judges used those past rulings\u2014called precedent\u2014to decide similar cases fairly.",
      excerpt: '"The law is built not upon the whim of a single ruler, but upon custom, reason, and the recorded judgments of courts."',
      excerptSource: "Common Law Principle of Precedent",
      significance: "Using past rulings made courts fair and predictable instead of letting rulers make up rules on the spot.",
      constitutionalConnection: "Shaped American courts, jury trials, and how U.S. judges use precedent today."
    },
    {
      id: "va_charters",
      title: "Charters of the Virginia Company of London",
      date: "1606\u20131612",
      destinationId: 2,
      authorshipLabel: "Issued by King James I of England",
      authorshipDetail: "Royal charters granted by King James I to the Virginia Company of London to build a colony in North America.",
      background: "English settlers sailed across the Atlantic and founded Jamestown in 1607. The charters gave the Virginia Company permission to build the colony and set up local rules.",
      excerpt: '"All and every the Persons... within the said Colonies... shall have and enjoy all Liberties, Franchises, and Immunities... as if they had been abiding and born within England."',
      excerptSource: "Charters of the Virginia Company of London",
      significance: "The charters established Jamestown, organized colonial government, and promised colonists the same rights as people living in England.",
      constitutionalConnection: "Planted the idea of guaranteed English rights and self-government in America."
    },
    {
      id: "va_declaration_rights",
      title: "Virginia Declaration of Rights",
      date: "June 12, 1776",
      destinationId: 3,
      authorshipLabel: "Author: George Mason",
      authorshipDetail: "Written by George Mason in Virginia\u2014three weeks BEFORE the Declaration of Independence.",
      background: "As Virginia broke away from Britain, leaders wanted a clear list of rights to protect citizens from unfair government.",
      excerpt: '"All men are by nature equally free and independent, and have certain inherent rights... life and liberty, property, and pursuing happiness and safety."',
      excerptSource: "Virginia Declaration of Rights, Section 1 (1776)",
      significance: "It declared that government power comes from the people and protected rights like jury trials and a free press.",
      constitutionalConnection: "Served as a model for both the Declaration of Independence and the U.S. Bill of Rights."
    },
    {
      id: "declaration_independence",
      title: "Declaration of Independence",
      date: "July 4, 1776",
      destinationId: 3,
      authorshipLabel: "Principal Drafter: Thomas Jefferson (Committee of Five)",
      authorshipDetail: "Drafted mainly by Thomas Jefferson with John Adams, Benjamin Franklin, Roger Sherman, and Robert Livingston.",
      background: "After years of unfair taxes and ignored petitions, the 13 colonies announced their break from King George III.",
      excerpt: '"All men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness."',
      excerptSource: "Declaration of Independence (July 4, 1776)",
      significance: "It stated that people have natural rights and that governments get their power from the consent of the governed.",
      constitutionalConnection: "Set the big American ideals of equality and liberty that the Constitution was built to protect."
    },
    {
      id: "articles_confederation",
      title: "Articles of Confederation",
      date: "Adopted 1777; Ratified 1781",
      destinationId: 4,
      authorshipLabel: "Principal Drafter: John Dickinson",
      authorshipDetail: "America\u2019s very first national constitution, written by the Continental Congress.",
      background: "Fearing another bossy king, the 13 states kept most power for themselves. The Articles helped win the Revolutionary War, but left Congress too weak.",
      excerpt: '"Each state retains its sovereignty, freedom, and independence..."',
      excerptSource: "Articles of Confederation, Article II",
      significance: "Congress could not collect taxes, regulate trade, or enforce laws\u2014and there was no President or national court.",
      constitutionalConnection: "Its weaknesses showed Americans why they needed to write the U.S. Constitution in 1787."
    },
    {
      id: "va_statute_religion",
      title: "Virginia Statute for Religious Freedom",
      date: "January 16, 1786",
      destinationId: 4,
      authorshipLabel: "Author: Thomas Jefferson (Passed with James Madison)",
      authorshipDetail: "Written by Thomas Jefferson and guided into Virginia law by James Madison.",
      background: "In colonial Virginia, people had to pay taxes to support one official church. Jefferson believed faith should always be a free choice.",
      excerpt: '"No man shall be compelled to frequent or support any religious worship... all men shall be free to profess their opinion in matters of religion."',
      excerptSource: "Virginia Statute for Religious Freedom (1786)",
      significance: "It ended state-funded churches in Virginia and protected every person\u2019s freedom of conscience.",
      constitutionalConnection: "Directly inspired freedom of religion in the First Amendment of the Bill of Rights."
    },
    {
      id: "virginia_plan",
      title: "The Virginia Plan",
      date: "May 29, 1787",
      destinationId: 5,
      authorshipLabel: "Designed by James Madison; Presented by Edmund Randolph",
      authorshipDetail: "Proposed at the start of the Constitutional Convention in Philadelphia.",
      background: "Large states like Virginia wanted a strong new national government with representation based on each state\u2019s population.",
      excerpt: '"A national Government ought to be established consisting of a supreme Legislative, Executive & Judiciary."',
      excerptSource: "Virginia Plan, Resolution 3 (1787)",
      significance: "Introduced the idea of three branches of government and a Congress where bigger states got more votes.",
      constitutionalConnection: "Gave the Constitution its three-branch design and shaped the House of Representatives."
    },
    {
      id: "new_jersey_plan",
      title: "The New Jersey Plan",
      date: "June 15, 1787",
      destinationId: 5,
      authorshipLabel: "Presented by William Paterson",
      authorshipDetail: "Created by smaller states worried that big states would outvote them.",
      background: "States like New Jersey and Delaware wanted to keep equal voting power for every state\u2014big or small.",
      excerpt: '"The Articles of Confederation ought to be so revised, corrected & enlarged..."',
      excerptSource: "New Jersey Plan, Resolution 1 (1787)",
      significance: "Called for a one-house Congress where every state had one equal vote.",
      constitutionalConnection: "Led to the Great Compromise and gave every state two equal votes in the U.S. Senate."
    },
    {
      id: "us_constitution",
      title: "United States Constitution",
      date: "Signed Sept. 17, 1787",
      destinationId: 5,
      authorshipLabel: "Constitutional Convention Delegates (Madison, Morris & Others)",
      authorshipDetail: "Hammered out through a summer of tough debates and compromises in Philadelphia.",
      background: "Fifty-five delegates met in Independence Hall to replace the weak Articles. Gouverneur Morris helped polish the famous Preamble.",
      excerpt: '"We the People of the United States, in Order to form a more perfect Union... do ordain and establish this Constitution."',
      excerptSource: "Preamble to the U.S. Constitution (1787)",
      significance: 'Created three balanced branches of government, shared power between states and the nation, and put "We the People" in charge.',
      constitutionalConnection: "Still serves as the supreme law of the United States today."
    },
    {
      id: "federalist_papers",
      title: "The Federalist Papers",
      date: "1787\u20131788",
      destinationId: 5,
      authorshipLabel: "Alexander Hamilton, James Madison & John Jay",
      authorshipDetail: '85 newspaper essays written under the pen name "Publius" to support ratifying the Constitution.',
      background: "Anti-Federalists worried the new government was too strong. The Federalist Papers explained how checks and balances would keep power fair.",
      excerpt: '"Ambition must be made to counteract ambition... If men were angels, no government would be necessary."',
      excerptSource: "Federalist No. 51, James Madison (1788)",
      significance: "Helped convince states to approve the Constitution and explained how the branches check each other.",
      constitutionalConnection: "Remains the best guide to why the Framers designed our Constitution the way they did."
    },
    {
      id: "bill_of_rights",
      title: "The Bill of Rights",
      date: "Proposed 1789; Ratified Dec. 15, 1791",
      destinationId: 6,
      authorshipLabel: "Proposed by James Madison; Ratified by the States",
      authorshipDetail: "The first ten amendments added to the U.S. Constitution to protect individual freedoms.",
      background: "Many states agreed to ratify the Constitution only after leaders promised to add a written list of citizens\u2019 rights.",
      excerpt: '"Congress shall make no law... abridging the freedom of speech, or of the press; or the right of the people peaceably to assemble..."',
      excerptSource: "First Amendment (1791)",
      significance: "Protects everyday freedoms like speech, religion, privacy, and fair jury trials, while limiting government power.",
      constitutionalConnection: "Keeps the promise of liberty alive for every American\u2014including kids and students\u2014every day."
    }
  ];
  function getDocumentById(id) {
    return HISTORICAL_DOCUMENTS.find((d) => d.id === id);
  }

  // src/platform.ts
  var SAVE_KEY = "road_to_constitution_save_v1";
  var memoryFallback = /* @__PURE__ */ new Map();
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    currentDestination: 1,
    completedHotspots: [],
    correctedBlunders: [],
    collectedDocs: [],
    earnedArtifacts: [],
    score: 0,
    gameCompleted: false,
    muted: false,
    voiceEnabled: true
  };
  function sanitizeSave(raw) {
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const obj = raw;
    const currentDestination = typeof obj.currentDestination === "number" && Number.isFinite(obj.currentDestination) && obj.currentDestination >= 1 && obj.currentDestination <= 6 ? Math.floor(obj.currentDestination) : 1;
    return {
      schemaVersion: 1,
      currentDestination,
      completedHotspots: Array.isArray(obj.completedHotspots) ? obj.completedHotspots.filter((x) => typeof x === "string") : [],
      correctedBlunders: Array.isArray(obj.correctedBlunders) ? obj.correctedBlunders.filter((x) => typeof x === "number") : [],
      collectedDocs: Array.isArray(obj.collectedDocs) ? Array.from(
        new Set(
          obj.collectedDocs.filter((x) => typeof x === "string").map(
            (id) => id === "va_charter_1" || id === "va_charter_2" || id === "va_charter_3" ? "va_charters" : id
          )
        )
      ) : [],
      earnedArtifacts: Array.isArray(obj.earnedArtifacts) ? obj.earnedArtifacts.filter((x) => typeof x === "number") : [],
      score: typeof obj.score === "number" && Number.isFinite(obj.score) ? obj.score : 0,
      gameCompleted: Boolean(obj.gameCompleted),
      muted: Boolean(obj.muted),
      voiceEnabled: obj.voiceEnabled === void 0 ? true : Boolean(obj.voiceEnabled)
    };
  }
  async function loadSave() {
    try {
      const pfStorage = window.pillowfort?.storage;
      if (pfStorage) {
        const data = await Promise.race([
          pfStorage.get(SAVE_KEY, void 0),
          new Promise((resolve) => setTimeout(() => resolve(null), 500))
        ]);
        return sanitizeSave(data);
      }
    } catch {
    }
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (raw) {
        return sanitizeSave(JSON.parse(raw));
      }
    } catch {
    }
    return sanitizeSave(memoryFallback.get(SAVE_KEY));
  }
  async function writeSave(state) {
    const copy = sanitizeSave(state);
    memoryFallback.set(SAVE_KEY, copy);
    try {
      const pfStorage = window.pillowfort?.storage;
      if (pfStorage) {
        await pfStorage.set(SAVE_KEY, copy);
        return;
      }
    } catch {
    }
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
    } catch {
    }
  }
  async function clearSave() {
    memoryFallback.delete(SAVE_KEY);
    try {
      const pfStorage = window.pillowfort?.storage;
      if (pfStorage) {
        await pfStorage.delete(SAVE_KEY);
        return;
      }
    } catch {
    }
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch {
    }
  }
  function registerAutoSave(getState) {
    try {
      const pfStorage = window.pillowfort?.storage;
      if (pfStorage?.onAutoSave) {
        return pfStorage.onAutoSave(
          () => ({ [SAVE_KEY]: sanitizeSave(getState()) }),
          { intervalMs: 12e3 }
        );
      }
    } catch {
    }
    return () => {
    };
  }

  // src/ui/archive.ts
  var ArchiveModal = class {
    overlay;
    listEl;
    detailEl;
    countBadgeEl;
    selectedId = null;
    collectedSet = /* @__PURE__ */ new Set();
    isOpen = false;
    onCloseCb;
    constructor(onClose) {
      this.onCloseCb = onClose;
      this.overlay = document.getElementById("archive-modal");
      this.listEl = document.getElementById("archive-list");
      this.detailEl = document.getElementById("archive-detail");
      this.countBadgeEl = document.getElementById("archive-modal-count");
      const closeBtn = document.getElementById("archive-close-btn");
      closeBtn?.addEventListener("click", () => {
        sound.playClick();
        this.close();
      });
      this.overlay.addEventListener("click", (e) => {
        if (e.target === this.overlay) {
          sound.playClick();
          this.close();
        }
      });
    }
    getIsOpen() {
      return this.isOpen;
    }
    open(collected, focusDocId) {
      this.collectedSet = new Set(collected);
      this.isOpen = true;
      this.overlay.classList.remove("hidden");
      this.countBadgeEl.textContent = `${this.collectedSet.size} / ${HISTORICAL_DOCUMENTS.length} Collected`;
      if (focusDocId && this.collectedSet.has(focusDocId)) {
        this.selectedId = focusDocId;
      } else if (!this.selectedId || !this.collectedSet.has(this.selectedId)) {
        const firstCollected = HISTORICAL_DOCUMENTS.find((d) => this.collectedSet.has(d.id));
        this.selectedId = firstCollected ? firstCollected.id : HISTORICAL_DOCUMENTS[0].id;
      }
      this.render();
    }
    close() {
      this.isOpen = false;
      this.overlay.classList.add("hidden");
      this.onCloseCb?.();
    }
    render() {
      this.listEl.innerHTML = "";
      for (const doc of HISTORICAL_DOCUMENTS) {
        const unlocked2 = this.collectedSet.has(doc.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `archive-item ${unlocked2 ? "unlocked" : "locked"} ${this.selectedId === doc.id ? "active" : ""}`;
        btn.innerHTML = `
        <span class="archive-item-era">Dest. ${doc.destinationId}</span>
        <span class="archive-item-title">${unlocked2 ? doc.title : "\u{1F512} Undiscovered Document"}</span>
        <span class="archive-item-date">${unlocked2 ? doc.date : "Complete Destination " + doc.destinationId + " to unlock"}</span>
      `;
        btn.addEventListener("click", () => {
          sound.playParchment();
          this.selectedId = doc.id;
          this.render();
        });
        this.listEl.appendChild(btn);
      }
      const activeDoc = HISTORICAL_DOCUMENTS.find((d) => d.id === this.selectedId);
      if (!activeDoc) return;
      const unlocked = this.collectedSet.has(activeDoc.id);
      if (!unlocked) {
        this.detailEl.innerHTML = `
        <div class="archive-locked-state">
          <div class="locked-icon">\u{1F512}</div>
          <h3>Document Not Yet Discovered</h3>
          <p>Explore <strong>Destination ${activeDoc.destinationId}</strong> and investigate its historical encounters to add this foundational document to your Time-Travel Archive.</p>
        </div>
      `;
        return;
      }
      this.detailEl.innerHTML = `
      <div class="archive-parchment">
        <div class="archive-doc-header">
          <span class="archive-doc-tag">Destination ${activeDoc.destinationId} \u2022 Collected Record</span>
          <h3>${activeDoc.title}</h3>
          <div class="archive-doc-meta">
            <div><strong>Date:</strong> ${activeDoc.date}</div>
            <div><strong>Authorship / Origin:</strong> ${activeDoc.authorshipLabel}</div>
          </div>
          <p class="archive-authorship-note">${activeDoc.authorshipDetail}</p>
        </div>

        <blockquote class="archive-excerpt">
          <p>${activeDoc.excerpt}</p>
          <footer>\u2014 ${activeDoc.excerptSource}</footer>
        </blockquote>

        <div class="archive-section">
          <h4>Historical Background</h4>
          <p>${activeDoc.background}</p>
        </div>

        <div class="archive-section">
          <h4>Historical Significance</h4>
          <p>${activeDoc.significance}</p>
        </div>

        <div class="archive-section archive-connection">
          <h4>Connection to American Constitutional Government</h4>
          <p>${activeDoc.constitutionalConnection}</p>
        </div>
      </div>
    `;
    }
  };

  // src/ui/challenges.ts
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function createGamifiedBar(done, total, streak, label) {
    const pct = total > 0 ? Math.min(100, Math.round(done / total * 100)) : 0;
    const bar = document.createElement("div");
    bar.className = "challenge-meter-bar";
    bar.innerHTML = `
    <div class="meter-left">
      <span class="step-pill">${label}: ${done} / ${total}</span>
      ${streak >= 2 ? `<span class="streak-pill pop-in">\u{1F525} ${streak}x Streak!</span>` : ""}
    </div>
    <div class="meter-track">
      <div class="meter-fill" style="width:${pct}%"></div>
    </div>
  `;
    return bar;
  }
  function spawnScorePop(container, text, isPositive = true) {
    const pop = document.createElement("div");
    pop.className = `score-pop ${isPositive ? "good" : "oops"}`;
    pop.textContent = text;
    container.appendChild(pop);
    window.setTimeout(() => pop.remove(), 900);
  }
  function renderChallenge(container, challenge, cb) {
    container.innerHTML = "";
    switch (challenge.type) {
      case "dialogue":
        renderDialogueChallenge(container, challenge, cb);
        break;
      case "quiz":
        renderQuizChallenge(container, challenge, cb);
        break;
      case "sequence":
        renderSequenceChallenge(container, challenge, cb);
        break;
      case "match":
        renderMatchChallenge(container, challenge, cb);
        break;
      case "grievance_inspect":
        renderGrievanceChallenge(container, challenge, cb);
        break;
      case "crisis_sim":
        renderCrisisSimChallenge(container, challenge, cb);
        break;
      case "sort_buckets":
        renderSortBucketsChallenge(container, challenge, cb);
        break;
    }
  }
  function renderDialogueChallenge(container, data, cb) {
    let stepIndex = 0;
    let extraReply = null;
    let lastPopText = "";
    let lastIntroStep = -1;
    const draw = (speakLine = true) => {
      const step = data.steps[stepIndex];
      if (speakLine) {
        if (extraReply) {
          sound.speak(
            extraReply.text,
            extraReply.speaker,
            extraReply.isCorrect ? "happy" : "oops",
            140
          );
        } else {
          let leadMs = 0;
          if (lastIntroStep !== stepIndex) {
            lastIntroStep = stepIndex;
            leadMs = sound.playFigureIntro(step.speaker, cb.eraId);
            cb.onStingerPlayed?.();
          }
          sound.speak(step.text, step.speaker, "briefing", leadMs);
        }
      }
      container.innerHTML = "";
      const wrap = document.createElement("div");
      wrap.className = "dialogue-flow";
      wrap.appendChild(createGamifiedBar(stepIndex + 1, data.steps.length, 0, "Chat"));
      const header = document.createElement("div");
      header.className = "speaker-card";
      header.innerHTML = `
      <div class="speaker-avatar" style="background:${step.avatarColor}">${step.avatarEmoji}</div>
      <div class="speaker-info">
        <div class="speaker-name">${step.speaker}</div>
        <div class="speaker-role">${step.role}</div>
      </div>
      <button type="button" class="replay-voice-btn" title="Hear Voice Again">\u{1F50A} Hear</button>
    `;
      header.querySelector(".replay-voice-btn")?.addEventListener("click", () => {
        const targetText = extraReply ? extraReply.text : step.text;
        const targetSpeaker = extraReply ? extraReply.speaker : step.speaker;
        sound.speak(targetText, targetSpeaker, "briefing");
      });
      wrap.appendChild(header);
      const speech = document.createElement("div");
      speech.className = "speech-bubble pop-in";
      speech.innerHTML = `<p>${step.text}</p>`;
      if (step.authenticQuote) {
        const q = document.createElement("blockquote");
        q.className = "authentic-quote";
        q.innerHTML = `
        <span class="quote-badge">Primary Source</span>
        <p>${step.authenticQuote.text}</p>
        <footer>\u2014 ${step.authenticQuote.citation}</footer>
      `;
        speech.appendChild(q);
      }
      wrap.appendChild(speech);
      if (extraReply) {
        const fb = document.createElement("div");
        fb.className = `feedback-box ${extraReply.isCorrect ? "correct pop-in" : "incorrect shake-no"}`;
        fb.innerHTML = `
        <strong>${extraReply.speaker}:</strong> "${extraReply.text}"
        ${extraReply.feedback ? `<div class="feedback-why">${extraReply.feedback}</div>` : ""}
      `;
        wrap.appendChild(fb);
      }
      const actions = document.createElement("div");
      actions.className = "challenge-actions";
      if (step.options && (!extraReply || !extraReply.canAdvance)) {
        const promptTag = document.createElement("div");
        promptTag.className = "reply-prompt-label";
        promptTag.textContent = `\u{1F4AC} Reply to ${step.speaker}:`;
        wrap.appendChild(promptTag);
        const list = document.createElement("div");
        list.className = "choice-list";
        step.options.forEach((opt) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-btn dialogue-choice-btn";
          btn.innerHTML = `<span class="chat-bubble-icon">\u{1F4AC}</span><span>${opt.label}</span>`;
          btn.addEventListener("click", () => {
            const isOpenChat = opt.isCorrect === void 0;
            const ok = opt.isCorrect !== false;
            if (ok) {
              sound.playCorrect();
              const pts = isOpenChat ? 15 : 25;
              cb.onScoreDelta(pts);
              lastPopText = `+${pts} pts!`;
            } else {
              sound.playIncorrect();
              lastPopText = "Try again!";
            }
            extraReply = {
              speaker: opt.speaker || step.speaker,
              text: opt.response,
              feedback: opt.feedback || "",
              isCorrect: ok,
              canAdvance: opt.advances !== false && ok
            };
            draw(true);
            if (lastPopText) {
              spawnScorePop(wrap, lastPopText, ok);
              lastPopText = "";
            }
          });
          list.appendChild(btn);
        });
        wrap.appendChild(list);
      } else {
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "primary-btn";
        const isLast = stepIndex >= data.steps.length - 1;
        nextBtn.textContent = isLast ? "Collect & Finish \u2713" : "Next \u2192";
        nextBtn.addEventListener("click", () => {
          sound.stopSpeech();
          sound.stopFigureIntro();
          if (isLast) {
            sound.playClick();
            cb.onComplete(50);
          } else {
            stepIndex++;
            extraReply = null;
            draw(true);
          }
        });
        actions.appendChild(nextBtn);
      }
      if (actions.childElementCount > 0) {
        wrap.appendChild(actions);
      }
      container.appendChild(wrap);
    };
    draw(true);
  }
  function renderQuizChallenge(container, data, cb) {
    let qIndex = 0;
    let answeredCorrect = false;
    let lastFeedback = "";
    let lastWasCorrect = false;
    let streak = 0;
    const draw = (popMsg, popGood = true) => {
      const q = data.questions[qIndex];
      container.innerHTML = "";
      const wrap = document.createElement("div");
      wrap.className = "quiz-flow";
      wrap.appendChild(
        createGamifiedBar(
          qIndex + (answeredCorrect ? 1 : 0),
          data.questions.length,
          streak,
          "Round"
        )
      );
      const intro = document.createElement("p");
      intro.className = "challenge-intro";
      intro.textContent = data.intro;
      wrap.appendChild(intro);
      const promptEl = document.createElement("div");
      promptEl.className = "question-prompt";
      promptEl.textContent = q.prompt;
      wrap.appendChild(promptEl);
      if (q.context) {
        const ctxEl = document.createElement("p");
        ctxEl.className = "question-context";
        ctxEl.textContent = q.context;
        wrap.appendChild(ctxEl);
      }
      const list = document.createElement("div");
      list.className = "choice-list";
      q.options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.textContent = opt.label;
        btn.disabled = answeredCorrect;
        btn.addEventListener("click", () => {
          lastFeedback = opt.feedback;
          lastWasCorrect = opt.isCorrect;
          if (opt.isCorrect) {
            answeredCorrect = true;
            streak++;
            const bonus = streak >= 2 ? 10 : 0;
            const pts = 30 + bonus;
            sound.playCorrect();
            cb.onScoreDelta(pts);
            draw(bonus > 0 ? `+${pts} pts \u{1F525}` : `+${pts} pts!`, true);
          } else {
            streak = 0;
            sound.playIncorrect();
            draw("Oops!", false);
          }
        });
        list.appendChild(btn);
      });
      wrap.appendChild(list);
      if (lastFeedback) {
        const fb = document.createElement("div");
        fb.className = `feedback-box ${lastWasCorrect ? "correct pop-in" : "incorrect shake-no"}`;
        fb.innerHTML = `<strong>${lastWasCorrect ? "\u2713 Spot On!" : "\u2717 Try Again:"}</strong> ${lastFeedback}`;
        wrap.appendChild(fb);
      }
      if (answeredCorrect) {
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "primary-btn";
        const isLast = qIndex >= data.questions.length - 1;
        nextBtn.textContent = isLast ? "Finish Challenge \u2713" : "Next Round \u2192";
        nextBtn.addEventListener("click", () => {
          sound.playClick();
          if (isLast) {
            cb.onComplete(60);
          } else {
            qIndex++;
            answeredCorrect = false;
            lastFeedback = "";
            draw();
          }
        });
        const act = document.createElement("div");
        act.className = "challenge-actions";
        act.appendChild(nextBtn);
        wrap.appendChild(act);
      }
      container.appendChild(wrap);
      if (popMsg) {
        spawnScorePop(wrap, popMsg, popGood);
      }
    };
    draw();
  }
  function renderSequenceChallenge(container, data, cb) {
    const pool = shuffle(data.items);
    let chosen = [];
    let feedback = "";
    let solved = false;
    const draw = (popMsg, popGood = true) => {
      container.innerHTML = "";
      const wrap = document.createElement("div");
      wrap.className = "sequence-flow";
      wrap.appendChild(createGamifiedBar(chosen.length, data.items.length, 0, "Placed"));
      const headerHtml = document.createElement("div");
      headerHtml.innerHTML = `
      <p class="challenge-intro">${data.intro}</p>
      <p class="challenge-instruction">${data.instruction}</p>
    `;
      wrap.appendChild(headerHtml);
      const timeline = document.createElement("div");
      timeline.className = "timeline-slots";
      for (let i = 0; i < data.items.length; i++) {
        const slot = document.createElement("div");
        slot.className = `timeline-slot ${chosen[i] ? "filled pop-in" : ""}`;
        if (chosen[i]) {
          slot.innerHTML = `<span class="slot-num">${i + 1}</span><div><strong>${chosen[i].label}</strong><div class="slot-detail">${chosen[i].detail}</div></div>`;
        } else {
          slot.innerHTML = `<span class="slot-num">${i + 1}</span><span class="slot-placeholder">Tap a card for slot #${i + 1}</span>`;
        }
        timeline.appendChild(slot);
      }
      wrap.appendChild(timeline);
      if (!solved) {
        const poolEl = document.createElement("div");
        poolEl.className = "sequence-pool";
        pool.forEach((item) => {
          const already = chosen.some((c) => c.id === item.id);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `choice-btn ${already ? "dimmed" : ""}`;
          btn.disabled = already;
          btn.innerHTML = `<strong>${item.label}</strong><div class="choice-sub">${item.detail}</div>`;
          btn.addEventListener("click", () => {
            sound.playClick();
            chosen.push(item);
            feedback = "";
            draw();
          });
          poolEl.appendChild(btn);
        });
        wrap.appendChild(poolEl);
      }
      if (feedback) {
        const fb = document.createElement("div");
        fb.className = `feedback-box ${solved ? "correct pop-in" : "incorrect shake-no"}`;
        fb.textContent = feedback;
        wrap.appendChild(fb);
      }
      const actions = document.createElement("div");
      actions.className = "challenge-actions";
      if (!solved) {
        if (chosen.length > 0) {
          const resetBtn = document.createElement("button");
          resetBtn.type = "button";
          resetBtn.className = "secondary-btn";
          resetBtn.textContent = "Reset Order";
          resetBtn.addEventListener("click", () => {
            sound.playClick();
            chosen = [];
            feedback = "";
            draw();
          });
          actions.appendChild(resetBtn);
        }
        if (chosen.length === data.items.length) {
          const checkBtn = document.createElement("button");
          checkBtn.type = "button";
          checkBtn.className = "primary-btn";
          checkBtn.textContent = "Check Order \u2713";
          checkBtn.addEventListener("click", () => {
            const allCorrect = chosen.every((item, idx) => item.correctOrder === idx);
            if (allCorrect) {
              solved = true;
              sound.playCorrect();
              cb.onScoreDelta(75);
              feedback = data.successFeedback;
              draw("+75 pts! \u{1F389}", true);
            } else {
              sound.playIncorrect();
              feedback = "Not quite in order! Check the dates and try again.";
              chosen = [];
              draw("Try again!", false);
            }
          });
          actions.appendChild(checkBtn);
        }
      } else {
        const doneBtn = document.createElement("button");
        doneBtn.type = "button";
        doneBtn.className = "primary-btn";
        doneBtn.textContent = "Finish Challenge \u2713";
        doneBtn.addEventListener("click", () => {
          sound.playClick();
          cb.onComplete(50);
        });
        actions.appendChild(doneBtn);
      }
      wrap.appendChild(actions);
      container.appendChild(wrap);
      if (popMsg) spawnScorePop(wrap, popMsg, popGood);
    };
    draw();
  }
  function renderMatchChallenge(container, data, cb) {
    const rightChoices = shuffle(data.pairs.map((p) => ({ rightId: p.rightId, label: p.rightLabel })));
    const matchedIds = /* @__PURE__ */ new Set();
    let selectedLeftId = null;
    let feedback = "";
    let feedbackOk = true;
    let streak = 0;
    const draw = (popMsg, popGood = true) => {
      container.innerHTML = "";
      const allDone = matchedIds.size === data.pairs.length;
      const wrap = document.createElement("div");
      wrap.className = "match-flow";
      wrap.appendChild(createGamifiedBar(matchedIds.size, data.pairs.length, streak, "Matched"));
      const headerHtml = document.createElement("div");
      headerHtml.innerHTML = `
      <p class="challenge-intro">${data.intro}</p>
      <p class="challenge-instruction">${data.instruction}</p>
    `;
      wrap.appendChild(headerHtml);
      const grid = document.createElement("div");
      grid.className = "match-grid";
      const leftCol = document.createElement("div");
      leftCol.className = "match-col";
      data.pairs.forEach((p) => {
        const isMatched = matchedIds.has(p.id);
        const isSelected = selectedLeftId === p.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `match-card ${isMatched ? "matched" : ""} ${isSelected ? "selected" : ""}`;
        btn.disabled = isMatched;
        btn.innerHTML = `<strong>${isMatched ? "\u2713 " : ""}${p.leftLabel}</strong>${p.leftSub ? `<span class="match-sub">${p.leftSub}</span>` : ""}`;
        btn.addEventListener("click", () => {
          sound.playClick();
          selectedLeftId = p.id;
          draw();
        });
        leftCol.appendChild(btn);
      });
      const rightCol = document.createElement("div");
      rightCol.className = "match-col";
      rightChoices.forEach((rc) => {
        const owner = data.pairs.find((p) => p.rightId === rc.rightId);
        const isMatched = matchedIds.has(owner.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `match-card right-card ${isMatched ? "matched" : ""}`;
        btn.disabled = isMatched || !selectedLeftId;
        btn.textContent = (isMatched ? "\u2713 " : "") + rc.label;
        btn.addEventListener("click", () => {
          if (!selectedLeftId) return;
          const leftPair = data.pairs.find((p) => p.id === selectedLeftId);
          if (leftPair.rightId === rc.rightId) {
            matchedIds.add(leftPair.id);
            selectedLeftId = null;
            streak++;
            const bonus = streak >= 2 ? 10 : 0;
            const pts = 25 + bonus;
            feedbackOk = true;
            feedback = `\u2713 Match! ${leftPair.explanation}`;
            sound.playCorrect();
            cb.onScoreDelta(pts);
            draw(bonus > 0 ? `+${pts} pts \u{1F525}` : `+${pts} pts!`, true);
          } else {
            streak = 0;
            feedbackOk = false;
            feedback = `\u2717 Not a match for "${leftPair.leftLabel}". Try another pair!`;
            sound.playIncorrect();
            draw("Try again!", false);
          }
        });
        rightCol.appendChild(btn);
      });
      grid.appendChild(leftCol);
      grid.appendChild(rightCol);
      wrap.appendChild(grid);
      if (feedback) {
        const fb = document.createElement("div");
        fb.className = `feedback-box ${feedbackOk ? "correct pop-in" : "incorrect shake-no"}`;
        fb.textContent = allDone ? data.successFeedback : feedback;
        wrap.appendChild(fb);
      }
      if (allDone) {
        const act = document.createElement("div");
        act.className = "challenge-actions";
        const doneBtn = document.createElement("button");
        doneBtn.type = "button";
        doneBtn.className = "primary-btn";
        doneBtn.textContent = "Finish Challenge \u2713";
        doneBtn.addEventListener("click", () => {
          sound.playClick();
          cb.onComplete(60);
        });
        act.appendChild(doneBtn);
        wrap.appendChild(act);
      }
      container.appendChild(wrap);
      if (popMsg) spawnScorePop(wrap, popMsg, popGood);
    };
    draw();
  }
  function renderGrievanceChallenge(container, data, cb) {
    const solvedIds = /* @__PURE__ */ new Set();
    let feedback = "";
    let feedbackOk = true;
    let streak = 0;
    const draw = (popMsg, popGood = true) => {
      container.innerHTML = "";
      const allDone = solvedIds.size === data.statements.length;
      const wrap = document.createElement("div");
      wrap.className = "grievance-flow";
      wrap.appendChild(createGamifiedBar(solvedIds.size, data.statements.length, streak, "Checked"));
      const headerHtml = document.createElement("div");
      headerHtml.innerHTML = `
      <p class="challenge-intro">${data.intro}</p>
      <p class="challenge-instruction">${data.instruction}</p>
    `;
      wrap.appendChild(headerHtml);
      const list = document.createElement("div");
      list.className = "grievance-list";
      data.statements.forEach((st) => {
        const isDone = solvedIds.has(st.id);
        const row = document.createElement("div");
        row.className = `grievance-row ${isDone ? "verified" : ""}`;
        row.innerHTML = `<div class="grievance-text">${st.text}</div>`;
        const btns = document.createElement("div");
        btns.className = "grievance-btns";
        if (isDone) {
          btns.innerHTML = `<span class="verified-badge">${st.isTrueGrievance ? "\u2713 Real 1776" : "\u2713 Fake!"}</span>`;
        } else {
          const realBtn = document.createElement("button");
          realBtn.type = "button";
          realBtn.className = "mini-btn";
          realBtn.textContent = "Real 1776";
          realBtn.addEventListener("click", () => {
            if (st.isTrueGrievance) {
              solvedIds.add(st.id);
              streak++;
              const pts = streak >= 2 ? 30 : 20;
              feedbackOk = true;
              feedback = st.explanation;
              sound.playCorrect();
              cb.onScoreDelta(pts);
              draw(streak >= 2 ? `+${pts} pts \u{1F525}` : `+${pts} pts!`, true);
            } else {
              streak = 0;
              feedbackOk = false;
              feedback = `Nope! ${st.explanation}`;
              sound.playIncorrect();
              draw("Nope!", false);
            }
          });
          const fakeBtn = document.createElement("button");
          fakeBtn.type = "button";
          fakeBtn.className = "mini-btn";
          fakeBtn.textContent = "Not 1776";
          fakeBtn.addEventListener("click", () => {
            if (!st.isTrueGrievance) {
              solvedIds.add(st.id);
              streak++;
              const pts = streak >= 2 ? 30 : 20;
              feedbackOk = true;
              feedback = st.explanation;
              sound.playCorrect();
              cb.onScoreDelta(pts);
              draw(streak >= 2 ? `+${pts} pts \u{1F525}` : `+${pts} pts!`, true);
            } else {
              streak = 0;
              feedbackOk = false;
              feedback = `That WAS real! ${st.explanation}`;
              sound.playIncorrect();
              draw("Oops!", false);
            }
          });
          btns.appendChild(realBtn);
          btns.appendChild(fakeBtn);
        }
        row.appendChild(btns);
        list.appendChild(row);
      });
      wrap.appendChild(list);
      if (feedback) {
        const fb = document.createElement("div");
        fb.className = `feedback-box ${feedbackOk ? "correct pop-in" : "incorrect shake-no"}`;
        fb.textContent = allDone ? data.successFeedback : feedback;
        wrap.appendChild(fb);
      }
      if (allDone) {
        const act = document.createElement("div");
        act.className = "challenge-actions";
        const doneBtn = document.createElement("button");
        doneBtn.type = "button";
        doneBtn.className = "primary-btn";
        doneBtn.textContent = "Finish Inspection \u2713";
        doneBtn.addEventListener("click", () => {
          sound.playClick();
          cb.onComplete(60);
        });
        act.appendChild(doneBtn);
        wrap.appendChild(act);
      }
      container.appendChild(wrap);
      if (popMsg) spawnScorePop(wrap, popMsg, popGood);
    };
    draw();
  }
  function renderCrisisSimChallenge(container, data, cb) {
    let idx = 0;
    let resolved = false;
    let outcomeText = "";
    let outcomeOk = false;
    let streak = 0;
    const draw = (popMsg, popGood = true) => {
      const sc = data.scenarios[idx];
      container.innerHTML = "";
      const wrap = document.createElement("div");
      wrap.className = "crisis-flow";
      wrap.appendChild(
        createGamifiedBar(idx + (resolved ? 1 : 0), data.scenarios.length, streak, "Crisis")
      );
      const cardHtml = document.createElement("div");
      cardHtml.innerHTML = `
      <p class="challenge-intro">${data.intro}</p>
      <div class="crisis-card pop-in">
        <div class="crisis-head">
          <span class="crisis-year">${sc.year}</span>
          <strong>${sc.title}</strong>
        </div>
        <p class="crisis-situation">${sc.situation}</p>
      </div>
    `;
      wrap.appendChild(cardHtml);
      const list = document.createElement("div");
      list.className = "choice-list";
      sc.options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.disabled = resolved;
        btn.textContent = opt.label;
        btn.addEventListener("click", () => {
          outcomeText = opt.outcome;
          outcomeOk = opt.isCorrect;
          if (opt.isCorrect) {
            resolved = true;
            streak++;
            const pts = streak >= 2 ? 40 : 30;
            sound.playCorrect();
            cb.onScoreDelta(pts);
            draw(streak >= 2 ? `+${pts} pts \u{1F525}` : `+${pts} pts!`, true);
          } else {
            streak = 0;
            sound.playIncorrect();
            draw("Blocked!", false);
          }
        });
        list.appendChild(btn);
      });
      wrap.appendChild(list);
      if (outcomeText) {
        const fb = document.createElement("div");
        fb.className = `feedback-box ${outcomeOk ? "correct pop-in" : "incorrect shake-no"}`;
        fb.textContent = outcomeText;
        wrap.appendChild(fb);
      }
      if (resolved) {
        const isLast = idx >= data.scenarios.length - 1;
        if (isLast) {
          const note = document.createElement("div");
          note.className = "closing-note";
          note.textContent = data.closingNote;
          wrap.appendChild(note);
        }
        const act = document.createElement("div");
        act.className = "challenge-actions";
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "primary-btn";
        nextBtn.textContent = isLast ? "Finish Crisis Sim \u2713" : "Next Crisis \u2192";
        nextBtn.addEventListener("click", () => {
          sound.playClick();
          if (isLast) {
            cb.onComplete(70);
          } else {
            idx++;
            resolved = false;
            outcomeText = "";
            draw();
          }
        });
        act.appendChild(nextBtn);
        wrap.appendChild(act);
      }
      container.appendChild(wrap);
      if (popMsg) spawnScorePop(wrap, popMsg, popGood);
    };
    draw();
  }
  function renderSortBucketsChallenge(container, data, cb) {
    let itemIdx = 0;
    let feedback = "";
    let feedbackOk = true;
    let finished = false;
    let streak = 0;
    const draw = (popMsg, popGood = true) => {
      container.innerHTML = "";
      const wrap = document.createElement("div");
      wrap.className = "sort-flow";
      wrap.appendChild(createGamifiedBar(itemIdx, data.items.length, streak, "Sorted"));
      const headHtml = document.createElement("div");
      headHtml.innerHTML = `
      <p class="challenge-intro">${data.intro}</p>
      <p class="challenge-instruction">${data.instruction}</p>
    `;
      wrap.appendChild(headHtml);
      if (!finished) {
        const item = data.items[itemIdx];
        const card = document.createElement("div");
        card.className = "sort-card pop-in";
        card.innerHTML = `<span class="sort-badge">Card ${itemIdx + 1} of ${data.items.length}</span><p>${item.label}</p>`;
        wrap.appendChild(card);
        const bucketsEl = document.createElement("div");
        bucketsEl.className = "bucket-grid";
        data.buckets.forEach((b) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "bucket-btn";
          btn.innerHTML = `<strong>${b.label}</strong>${b.sub ? `<span>${b.sub}</span>` : ""}`;
          btn.addEventListener("click", () => {
            if (item.correctBucket === b.id) {
              streak++;
              const pts = streak >= 2 ? 35 : 25;
              sound.playCorrect();
              cb.onScoreDelta(pts);
              feedbackOk = true;
              feedback = `\u2713 ${item.explanation}`;
              itemIdx++;
              if (itemIdx >= data.items.length) {
                finished = true;
              }
              draw(streak >= 2 ? `+${pts} pts \u{1F525}` : `+${pts} pts!`, true);
            } else {
              streak = 0;
              sound.playIncorrect();
              feedbackOk = false;
              feedback = `\u2717 Not quite\u2014try a different category!`;
              draw("Try again!", false);
            }
          });
          bucketsEl.appendChild(btn);
        });
        wrap.appendChild(bucketsEl);
      }
      if (feedback) {
        const fb = document.createElement("div");
        fb.className = `feedback-box ${feedbackOk ? "correct pop-in" : "incorrect shake-no"}`;
        fb.textContent = finished ? data.successFeedback : feedback;
        wrap.appendChild(fb);
      }
      if (finished) {
        const act = document.createElement("div");
        act.className = "challenge-actions";
        const doneBtn = document.createElement("button");
        doneBtn.type = "button";
        doneBtn.className = "primary-btn";
        doneBtn.textContent = "Finish Challenge \u2713";
        doneBtn.addEventListener("click", () => {
          sound.playClick();
          cb.onComplete(60);
        });
        act.appendChild(doneBtn);
        wrap.appendChild(act);
      }
      container.appendChild(wrap);
      if (popMsg) spawnScorePop(wrap, popMsg, popGood);
    };
    draw();
  }

  // src/ui/confetti.ts
  var CONFETTI_COLORS = [
    "#f2cb72",
    // Brass bright
    "#d4a448",
    // Brass gold
    "#4fd1c5",
    // Chrono teal
    "#fffaf0",
    // Parchment cream
    "#e05252",
    // Liberty crimson
    "#4c9aff",
    // Colonial blue
    "#48bb78"
    // Emerald
  ];
  var ConfettiOverlay = class {
    canvas;
    ctx;
    pieces = [];
    rafId = null;
    lastTime = 0;
    width = 0;
    height = 0;
    resizeHandler;
    constructor() {
      const existing = document.getElementById("confetti-canvas");
      if (existing) {
        this.canvas = existing;
      } else {
        this.canvas = document.createElement("canvas");
        this.canvas.id = "confetti-canvas";
        this.canvas.setAttribute("aria-hidden", "true");
        document.body.appendChild(this.canvas);
      }
      this.ctx = this.canvas.getContext("2d");
      this.resizeHandler = () => this.resize();
      window.addEventListener("resize", this.resizeHandler, { passive: true });
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    isActive() {
      return this.pieces.length > 0;
    }
    burst(intensity = "normal") {
      this.resize();
      const count = intensity === "perfect" ? 150 : 105;
      const w = this.width || 1280;
      const h = this.height || 720;
      const origins = [
        { x: w * 0.16, y: h * 0.62, angleMin: -1.28, angleMax: -0.52, speedMin: 460, speedMax: 840 },
        { x: w * 0.84, y: h * 0.62, angleMin: -2.62, angleMax: -1.86, speedMin: 460, speedMax: 840 },
        { x: w * 0.5, y: h * 0.28, angleMin: -Math.PI, angleMax: 0, speedMin: 180, speedMax: 460 }
      ];
      const shapes = ["rect", "ribbon", "diamond"];
      for (let i = 0; i < count; i++) {
        const origin = origins[i % origins.length];
        const angle = origin.angleMin + Math.random() * (origin.angleMax - origin.angleMin);
        const speed = origin.speedMin + Math.random() * (origin.speedMax - origin.speedMin);
        const shape = shapes[i % shapes.length];
        this.pieces.push({
          x: origin.x + (Math.random() - 0.5) * 42,
          y: origin.y + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          w: shape === "ribbon" ? 5 + Math.random() * 4 : 7 + Math.random() * 6,
          h: shape === "ribbon" ? 14 + Math.random() * 10 : 7 + Math.random() * 6,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
          tilt: Math.random() * Math.PI * 2,
          vTilt: 5 + Math.random() * 7,
          swayPhase: Math.random() * Math.PI * 2,
          swaySpeed: 2.5 + Math.random() * 3.5,
          shape,
          life: 0,
          maxLife: 2.4 + Math.random() * 1.4
        });
      }
      if (this.rafId === null) {
        this.lastTime = performance.now();
        this.rafId = window.requestAnimationFrame((t) => this.loop(t));
      }
    }
    stop() {
      this.pieces = [];
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
    loop(now) {
      const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastTime) / 1e3));
      this.lastTime = now;
      this.step(dt);
      if (this.pieces.length > 0) {
        this.rafId = window.requestAnimationFrame((t) => this.loop(t));
      } else {
        this.rafId = null;
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
    }
    step(dt) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      const gravity = 560;
      const drag = Math.pow(0.985, dt * 60);
      for (let i = this.pieces.length - 1; i >= 0; i--) {
        const p = this.pieces[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.y > this.height + 40) {
          this.pieces.splice(i, 1);
          continue;
        }
        p.vx *= drag;
        p.vy = p.vy * drag + gravity * dt;
        p.swayPhase += p.swaySpeed * dt;
        p.x += (p.vx + Math.sin(p.swayPhase) * 34) * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        p.tilt += p.vTilt * dt;
        const fadeStart = p.maxLife * 0.72;
        const alpha = p.life < fadeStart ? 1 : Math.max(0, 1 - (p.life - fadeStart) / (p.maxLife - fadeStart));
        const scaleY = Math.max(0.2, Math.abs(Math.cos(p.tilt)));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, scaleY);
        ctx.fillStyle = p.color;
        if (p.shape === "diamond") {
          const hw = p.w * 0.6;
          const hh = p.h * 0.6;
          ctx.beginPath();
          ctx.moveTo(0, -hh);
          ctx.lineTo(hw, 0);
          ctx.lineTo(0, hh);
          ctx.lineTo(-hw, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
        }
        ctx.restore();
      }
    }
  };
  var confetti = new ConfettiOverlay();

  // src/data/triviaData.ts
  var ERA_TRIVIA_SETS = [
    {
      afterDestId: 1,
      title: "Era 1 Speed Trivia!",
      subtitle: "Beat the 20s clock before warping to Jamestown!",
      durationSeconds: 20,
      questions: [
        {
          prompt: "Who forced King John to seal Magna Carta in 1215?",
          choices: ["Angry English barons", "George Washington", "Jamestown colonists", "Pirate captains"],
          correctIndex: 0,
          fact: "Barons marched to Runnymede to limit the King!"
        },
        {
          prompt: "What big idea did Magna Carta plant?",
          choices: ["Even a king must obey the law", "Everyone gets a free horse", "No more taxes ever", "Kings rule forever"],
          correctIndex: 0,
          fact: "Rule of law means nobody stands above the law!"
        },
        {
          prompt: "How did English Common Law grow?",
          choices: ["From judges\u2019 court rulings over centuries", "One king wrote it overnight", "From a 1776 newspaper", "By flipping coins"],
          correctIndex: 0,
          fact: "Past court rulings (precedent) kept trials fair!"
        },
        {
          prompt: "What was your Era 1 password clue word?",
          choices: ["WE", "KING", "GOLD", "CROWN"],
          correctIndex: 0,
          fact: "WE \u2014 the first word of the final password!"
        }
      ]
    },
    {
      afterDestId: 2,
      title: "Era 2 Speed Trivia!",
      subtitle: "Charge the Time Drive for 1776!",
      durationSeconds: 20,
      questions: [
        {
          prompt: "Who granted the Charters of the Virginia Company?",
          choices: ["King James I", "King John", "Thomas Jefferson", "Ben Franklin"],
          correctIndex: 0,
          fact: "King James I issued the royal charters for Virginia!"
        },
        {
          prompt: "Which settlement did the Virginia Company Charters start?",
          choices: ["Jamestown", "Philadelphia", "Boston", "Runnymede"],
          correctIndex: 0,
          fact: "Jamestown became the first permanent English colony!"
        },
        {
          prompt: "What huge promise did the charters give settlers?",
          choices: ["The same rights as English citizens", "Free castles", "Instant independence", "No local laws"],
          correctIndex: 0,
          fact: "Colonists carried English liberties across the sea!"
        },
        {
          prompt: "What was your Era 2 password clue word?",
          choices: ["THE", "SHIP", "FORT", "SEA"],
          correctIndex: 0,
          fact: "WE + THE \u2014 two clue words down!"
        }
      ]
    },
    {
      afterDestId: 3,
      title: "Era 3 Speed Trivia!",
      subtitle: "20-second blast before 1781!",
      durationSeconds: 20,
      questions: [
        {
          prompt: "Who wrote the Virginia Declaration of Rights FIRST in June 1776?",
          choices: ["George Mason", "King George III", "Daniel Shays", "King James I"],
          correctIndex: 0,
          fact: "Mason\u2019s June 1776 document inspired Jefferson!"
        },
        {
          prompt: "Who was the main writer of the Declaration of Independence?",
          choices: ["Thomas Jefferson", "King John", "Patrick Henry", "James Madison"],
          correctIndex: 0,
          fact: "Jefferson drafted it with the Committee of Five!"
        },
        {
          prompt: "Where does a fair government get its power?",
          choices: ["From the people\u2019s consent", "From royal crowns", "From secret wizards", "From big armies"],
          correctIndex: 0,
          fact: "Consent of the governed puts people in charge!"
        },
        {
          prompt: "Which was a REAL 1776 complaint against King George III?",
          choices: ["Taxing colonists without consent", "Turning off colonial Wi-Fi", "Banning skateboards", "Closing pizza shops"],
          correctIndex: 0,
          fact: '"No taxation without representation" sparked revolution!'
        }
      ]
    },
    {
      afterDestId: 4,
      title: "Era 4 Speed Trivia!",
      subtitle: "Power up for the 1787 Convention!",
      durationSeconds: 20,
      questions: [
        {
          prompt: "Why was Congress so weak under the Articles of Confederation?",
          choices: ["No power to tax and no President", "Too many presidents", "Too much gold", "A giant navy"],
          correctIndex: 0,
          fact: "States kept almost all power, leaving Congress broke!"
        },
        {
          prompt: "What 1786 protest was a wake-up call for a stronger government?",
          choices: ["Shays\u2019 Rebellion", "The Boston Tea Party", "Runnymede Fair", "Jamestown Feast"],
          correctIndex: 0,
          fact: "Shays\u2019 Rebellion showed Congress couldn\u2019t handle crises!"
        },
        {
          prompt: "What did Jefferson\u2019s 1786 Virginia Statute protect?",
          choices: ["Freedom of religion", "Free horses", "Royal taxes", "One official church"],
          correctIndex: 0,
          fact: "Government cannot force anyone\u2019s faith!"
        },
        {
          prompt: "How many states had to agree to change the Articles?",
          choices: ["All 13 states", "Just 2 states", "Only Virginia", "5 states"],
          correctIndex: 0,
          fact: "Needing all 13 states made changes almost impossible!"
        }
      ]
    },
    {
      afterDestId: 5,
      title: "Era 5 Speed Trivia!",
      subtitle: "Lightning round before 1789!",
      durationSeconds: 20,
      questions: [
        {
          prompt: "How did the Great Compromise build Congress?",
          choices: ["House (by population) + Senate (2 per state)", "Only 1 giant Senate", "Only big states vote", "A royal council"],
          correctIndex: 0,
          fact: "Both big and small states got a fair voice!"
        },
        {
          prompt: "Which branch of government MAKES the laws?",
          choices: ["Legislative (Congress)", "Executive (President)", "Judicial (Courts)", "Royal Guard"],
          correctIndex: 0,
          fact: "Congress writes laws; President enforces; Courts interpret!"
        },
        {
          prompt: "What are the famous first three words of the Constitution?",
          choices: ["We the People", "We the Kings", "Once Upon Time", "All the States"],
          correctIndex: 0,
          fact: '"We the People" means citizens hold the power!'
        },
        {
          prompt: "What did Federalists promise so states would ratify the Constitution?",
          choices: ["To add a Bill of Rights", "To crown a king", "To cancel taxes", "To erase Congress"],
          correctIndex: 0,
          fact: "That promise led straight to the Bill of Rights!"
        }
      ]
    },
    {
      afterDestId: 6,
      title: "Final Victory Blitz!",
      subtitle: "One last 20s sprint before the Final Password!",
      durationSeconds: 20,
      questions: [
        {
          prompt: "How many amendments make up the Bill of Rights?",
          choices: ["The first 10 amendments", "3 amendments", "50 amendments", "1 amendment"],
          correctIndex: 0,
          fact: "Proposed in 1789, ratified in 1791 \u2014 10 core rights!"
        },
        {
          prompt: "Which amendment protects speech, religion, press, assembly, and petition?",
          choices: ["1st Amendment", "3rd Amendment", "7th Amendment", "10th Amendment"],
          correctIndex: 0,
          fact: "The 1st Amendment guards five big everyday freedoms!"
        },
        {
          prompt: "Which amendment protects homes from unreasonable searches?",
          choices: ["4th Amendment", "2nd Amendment", "8th Amendment", "9th Amendment"],
          correctIndex: 0,
          fact: "Police need probable cause and a warrant!"
        },
        {
          prompt: "Who introduced the Bill of Rights in the First Congress?",
          choices: ["James Madison", "King John", "King James I", "Daniel Shays"],
          correctIndex: 0,
          fact: "Madison kept the ratification promise in 1789!"
        }
      ]
    }
  ];
  function getTriviaForEra(afterDestId) {
    return ERA_TRIVIA_SETS.find((t) => t.afterDestId === afterDestId) || ERA_TRIVIA_SETS[0];
  }

  // src/ui/triviaBlitz.ts
  var TriviaBlitzController = class {
    container;
    timerEl;
    timerFillEl;
    streakEl;
    scoreEl;
    titleEl;
    subEl;
    bodyEl;
    active = false;
    intervalId = null;
    nextQTimeout = null;
    timeLeft = 20;
    totalTime = 20;
    qIdx = 0;
    correctCount = 0;
    streak = 0;
    bestStreak = 0;
    earnedPoints = 0;
    locked = false;
    currentSet = null;
    callbacks = null;
    constructor() {
      this.container = document.getElementById("trivia-screen");
      this.timerEl = document.getElementById("trivia-timer-text");
      this.timerFillEl = document.getElementById("trivia-timer-fill");
      this.streakEl = document.getElementById("trivia-streak-badge");
      this.scoreEl = document.getElementById("trivia-score-badge");
      this.titleEl = document.getElementById("trivia-title");
      this.subEl = document.getElementById("trivia-sub");
      this.bodyEl = document.getElementById("trivia-body");
    }
    isActive() {
      return this.active;
    }
    stop() {
      this.active = false;
      if (this.intervalId !== null) {
        window.clearInterval(this.intervalId);
        this.intervalId = null;
      }
      if (this.nextQTimeout !== null) {
        window.clearTimeout(this.nextQTimeout);
        this.nextQTimeout = null;
      }
      confetti.stop();
      this.container.classList.add("hidden");
    }
    start(afterDestId, cb) {
      this.stop();
      const set = getTriviaForEra(afterDestId);
      this.currentSet = set;
      this.callbacks = cb;
      this.active = true;
      this.totalTime = set.durationSeconds;
      this.timeLeft = set.durationSeconds;
      this.qIdx = 0;
      this.correctCount = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.earnedPoints = 0;
      this.locked = false;
      this.titleEl.textContent = set.title;
      this.subEl.textContent = set.subtitle;
      this.container.classList.remove("hidden");
      this.updateHeader();
      this.renderQuestion();
      sound.speak(`${set.title} ${set.subtitle}`, "CHRONO-9", "happy", 60);
      this.intervalId = window.setInterval(() => {
        if (!this.active) return;
        this.timeLeft = Math.max(0, this.timeLeft - 1);
        this.updateHeader();
        if (this.timeLeft <= 5 && this.timeLeft > 0) {
          sound.playTick(true);
        }
        if (this.timeLeft <= 0) {
          sound.playTimeUp();
          this.finishRound(true);
        }
      }, 1e3);
    }
    updateHeader() {
      this.timerEl.textContent = `${this.timeLeft}s`;
      const pct = Math.max(0, Math.min(100, this.timeLeft / this.totalTime * 100));
      this.timerFillEl.style.width = `${pct}%`;
      this.timerFillEl.classList.toggle("warn", this.timeLeft <= 10 && this.timeLeft > 5);
      this.timerFillEl.classList.toggle("urgent", this.timeLeft <= 5);
      this.streakEl.textContent = this.streak >= 2 ? `\u{1F525} ${this.streak}x Combo` : `Streak: ${this.streak}`;
      this.streakEl.classList.toggle("hot", this.streak >= 2);
      this.scoreEl.textContent = `+${this.earnedPoints} pts`;
    }
    renderQuestion() {
      if (!this.currentSet) return;
      if (this.qIdx >= this.currentSet.questions.length) {
        this.finishRound(false);
        return;
      }
      this.locked = false;
      const q = this.currentSet.questions[this.qIdx];
      const total = this.currentSet.questions.length;
      const indexed = q.choices.map((label, idx) => ({
        label,
        isCorrect: idx === q.correctIndex
      }));
      for (let i = indexed.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
      }
      this.bodyEl.innerHTML = `
      <div class="trivia-q-meta">
        <span class="step-pill">Question ${this.qIdx + 1} / ${total}</span>
        <button type="button" id="trivia-skip-btn" class="trivia-skip-link">Skip to Warp \u2192</button>
      </div>
      <div class="trivia-prompt pop-in">${q.prompt}</div>
      <div class="trivia-grid" id="trivia-grid"></div>
      <div id="trivia-feedback" class="trivia-mini-fb hidden"></div>
    `;
      document.getElementById("trivia-skip-btn")?.addEventListener("click", () => {
        sound.playClick();
        sound.stopSpeech();
        const cb = this.callbacks;
        this.stop();
        cb?.onFinish();
      });
      const grid = document.getElementById("trivia-grid");
      const fb = document.getElementById("trivia-feedback");
      indexed.forEach((choice) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "trivia-choice-btn";
        btn.textContent = choice.label;
        btn.addEventListener("click", () => {
          if (this.locked || !this.active) return;
          this.locked = true;
          if (choice.isCorrect) {
            this.correctCount++;
            this.streak++;
            this.bestStreak = Math.max(this.bestStreak, this.streak);
            const pts = 25 + (this.streak >= 2 ? this.streak * 10 : 0);
            this.earnedPoints += pts;
            this.callbacks?.onScoreDelta(pts);
            btn.classList.add("correct");
            if (this.streak >= 2) {
              sound.playCombo(this.streak);
            } else {
              sound.playCorrect();
            }
            fb.className = "trivia-mini-fb good pop-in";
            fb.textContent = `\u2713 +${pts} pts! ${q.fact}`;
          } else {
            this.streak = 0;
            btn.classList.add("wrong");
            sound.playIncorrect();
            fb.className = "trivia-mini-fb bad shake-no";
            fb.textContent = `\u2717 ${q.fact}`;
          }
          this.updateHeader();
          this.nextQTimeout = window.setTimeout(() => {
            this.nextQTimeout = null;
            if (!this.active) return;
            this.qIdx++;
            this.renderQuestion();
          }, 780);
        });
        grid.appendChild(btn);
      });
    }
    finishRound(timedOut) {
      if (this.intervalId !== null) {
        window.clearInterval(this.intervalId);
        this.intervalId = null;
      }
      if (this.nextQTimeout !== null) {
        window.clearTimeout(this.nextQTimeout);
        this.nextQTimeout = null;
      }
      const total = this.currentSet?.questions.length || 4;
      const speedBonus = !timedOut && this.timeLeft > 0 ? this.timeLeft * 3 : 0;
      if (speedBonus > 0) {
        this.earnedPoints += speedBonus;
        this.callbacks?.onScoreDelta(speedBonus);
        this.updateHeader();
      }
      const isPerfect = !timedOut && this.correctCount === total;
      const isVictory = !timedOut && this.correctCount >= Math.ceil(total / 2);
      const cheer = isPerfect ? "PERFECT BLITZ! Time Drive is supercharged!" : isVictory ? "Awesome speed! Time Drive is charged and ready!" : "Time Drive charged! Ready for the next jump!";
      if (isVictory) {
        confetti.burst(isPerfect ? "perfect" : "normal");
        sound.playTriviaVictory(isPerfect);
      }
      sound.speak(cheer, "CHRONO-9", "happy", isVictory ? 540 : 80);
      const nextLabel = (this.currentSet?.afterDestId || 1) < 6 ? `Engage Time Jump to Era ${(this.currentSet?.afterDestId || 1) + 1} \u2192` : "Unlock the Final Password \u2192";
      const summaryBadge = timedOut ? "\u23F1\uFE0F Time\u2019s Up!" : isPerfect ? "\u{1F3C6} Perfect Blitz!" : isVictory ? "\u{1F389} Blitz Victory!" : "\u26A1 Blitz Complete!";
      this.bodyEl.innerHTML = `
      <div class="trivia-summary pop-in">
        <div class="trivia-summary-badge">${summaryBadge}</div>
        <p class="trivia-cheer">${cheer}</p>
        <div class="trivia-stats-row">
          <div class="trivia-stat"><strong>${this.correctCount}/${total}</strong><span>Correct</span></div>
          <div class="trivia-stat"><strong>${this.bestStreak}x</strong><span>Best Streak</span></div>
          <div class="trivia-stat"><strong>+${this.earnedPoints}</strong><span>Bonus Pts</span></div>
        </div>
        <div class="challenge-actions" style="justify-content:center; margin-top:16px;">
          <button type="button" id="trivia-continue-btn" class="primary-btn">${nextLabel}</button>
        </div>
      </div>
    `;
      document.getElementById("trivia-continue-btn")?.addEventListener("click", () => {
        sound.playClick();
        sound.stopSpeech();
        sound.stopFigureIntro();
        const cb = this.callbacks;
        this.stop();
        cb?.onFinish();
      });
    }
  };

  // src/ui/worldMap.ts
  var MAP_NODES = [
    {
      destId: 1,
      nx: 0.82,
      ny: 0.36,
      shortPlace: "England",
      shortYear: "1215",
      labelAlign: "center",
      labelDy: -26
    },
    {
      destId: 2,
      nx: 0.22,
      ny: 0.75,
      shortPlace: "Jamestown & London",
      shortYear: "1606\u20131612",
      labelAlign: "left",
      labelDy: 24
    },
    {
      destId: 3,
      nx: 0.36,
      ny: 0.62,
      shortPlace: "Virginia & Phila.",
      shortYear: "1776",
      labelAlign: "left",
      labelDy: 24
    },
    {
      destId: 4,
      nx: 0.17,
      ny: 0.44,
      shortPlace: "United States",
      shortYear: "1781\u20131786",
      labelAlign: "center",
      labelDy: -26
    },
    {
      destId: 5,
      nx: 0.35,
      ny: 0.42,
      shortPlace: "Philadelphia",
      shortYear: "1787\u20131788",
      labelAlign: "center",
      labelDy: -26
    },
    {
      destId: 6,
      nx: 0.48,
      ny: 0.24,
      shortPlace: "United States",
      shortYear: "1789\u20131791",
      labelAlign: "center",
      labelDy: -24
    }
  ];
  var NORTH_AMERICA_POLY = [
    [0, 0.08],
    [0.52, 0.08],
    [0.54, 0.16],
    [0.51, 0.25],
    [0.45, 0.33],
    [0.4, 0.42],
    [0.37, 0.5],
    [0.33, 0.59],
    [0.29, 0.68],
    [0.24, 0.79],
    [0.2, 0.9],
    [0.14, 0.95],
    [0, 0.95]
  ];
  var GREAT_BRITAIN_POLY = [
    [0.77, 0.13],
    [0.83, 0.12],
    [0.86, 0.2],
    [0.89, 0.29],
    [0.91, 0.38],
    [0.86, 0.44],
    [0.78, 0.45],
    [0.75, 0.39],
    [0.78, 0.31],
    [0.74, 0.22]
  ];
  var IRELAND_POLY = [
    [0.68, 0.25],
    [0.73, 0.24],
    [0.74, 0.33],
    [0.7, 0.37],
    [0.66, 0.32]
  ];
  var EUROPE_EDGE_POLY = [
    [0.93, 0.44],
    [1, 0.4],
    [1, 0.88],
    [0.89, 0.85],
    [0.87, 0.72],
    [0.91, 0.58]
  ];
  function quadPoint(p0, cp, p1, t) {
    const mt = 1 - t;
    return {
      x: mt * mt * p0.x + 2 * mt * t * cp.x + t * t * p1.x,
      y: mt * mt * p0.y + 2 * mt * t * cp.y + t * t * p1.y
    };
  }
  function getControlPoint(a, b, legIdx) {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    if (legIdx === 0) {
      return { x: mx + 10, y: my - 88 };
    }
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const curve = legIdx % 2 === 1 ? -0.26 : 0.24;
    return {
      x: mx - dy * curve,
      y: my + dx * curve
    };
  }
  var WorldMapModal = class {
    overlay;
    canvas;
    ctx;
    timelineEl;
    detailEl;
    statusBadgeEl;
    isOpen = false;
    rafId = null;
    lastTime = 0;
    elapsed = 0;
    routeReveal = 0;
    selectedDestId = 1;
    saveSnapshot = null;
    onCloseCb;
    onTravelCb;
    constructor(options) {
      this.onCloseCb = options.onClose;
      this.onTravelCb = options.onTravel;
      this.overlay = document.getElementById("world-map-modal");
      this.canvas = document.getElementById("world-map-canvas");
      this.ctx = this.canvas.getContext("2d");
      this.timelineEl = document.getElementById("world-map-timeline");
      this.detailEl = document.getElementById("world-map-detail");
      this.statusBadgeEl = document.getElementById("world-map-status");
      document.getElementById("world-map-close-btn")?.addEventListener("click", () => {
        sound.playClick();
        this.close();
      });
      document.getElementById("world-map-replay-btn")?.addEventListener("click", () => {
        sound.playParchment();
        this.routeReveal = 0;
        this.elapsed = 0;
      });
      this.overlay.addEventListener("click", (e) => {
        if (e.target === this.overlay) {
          sound.playClick();
          this.close();
        }
      });
      this.canvas.addEventListener("click", (e) => this.handleCanvasClick(e));
      window.addEventListener("resize", () => {
        if (this.isOpen) {
          this.resizeCanvas();
        }
      });
    }
    getIsOpen() {
      return this.isOpen;
    }
    open(save) {
      this.saveSnapshot = save;
      this.selectedDestId = save.currentDestination;
      this.isOpen = true;
      this.routeReveal = 0;
      this.elapsed = 0;
      this.overlay.classList.remove("hidden");
      const unlockedMax = this.getMaxUnlockedDestId();
      this.statusBadgeEl.textContent = `${save.earnedArtifacts.length} / 6 Eras Completed \u2022 ${unlockedMax} / 6 Unlocked`;
      this.resizeCanvas();
      this.renderTimeline();
      this.renderDetail();
      this.startLoop();
      sound.playParchment();
    }
    close() {
      this.isOpen = false;
      this.overlay.classList.add("hidden");
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      sound.stopSpeech();
      this.onCloseCb?.();
    }
    getMaxUnlockedDestId() {
      if (!this.saveSnapshot) return 1;
      const maxArtifact = this.saveSnapshot.earnedArtifacts.reduce((m, id) => Math.max(m, id), 0);
      return Math.min(6, Math.max(this.saveSnapshot.currentDestination, maxArtifact + 1));
    }
    resizeCanvas() {
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(210, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    handleCanvasClick(e) {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      let bestId = null;
      let bestDist = 34;
      for (const node of MAP_NODES) {
        const px = node.nx * rect.width;
        const py = node.ny * rect.height;
        const dist = Math.hypot(x - px, y - py);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = node.destId;
        }
      }
      if (bestId !== null) {
        this.selectDestination(bestId);
      }
    }
    selectDestination(destId) {
      this.selectedDestId = destId;
      sound.playClick();
      this.renderTimeline();
      this.renderDetail();
    }
    renderTimeline() {
      if (!this.saveSnapshot) return;
      const maxUnlocked = this.getMaxUnlockedDestId();
      this.timelineEl.innerHTML = "";
      for (const node of MAP_NODES) {
        const done = this.saveSnapshot.earnedArtifacts.includes(node.destId);
        const isCurrent = this.saveSnapshot.currentDestination === node.destId;
        const locked = node.destId > maxUnlocked;
        const selected = this.selectedDestId === node.destId;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `map-stop-btn ${done ? "done" : ""} ${isCurrent ? "current" : ""} ${locked ? "locked" : ""} ${selected ? "selected" : ""}`;
        btn.innerHTML = `
        <span class="map-stop-badge">${done ? "\u2713" : locked ? "\u{1F512}" : node.destId}</span>
        <span class="map-stop-year">${node.shortYear}</span>
        <span class="map-stop-place">${node.shortPlace}</span>
      `;
        btn.addEventListener("click", () => this.selectDestination(node.destId));
        this.timelineEl.appendChild(btn);
      }
    }
    renderDetail() {
      if (!this.saveSnapshot) return;
      const dest = DESTINATIONS.find((d) => d.id === this.selectedDestId) || DESTINATIONS[0];
      const maxUnlocked = this.getMaxUnlockedDestId();
      const done = this.saveSnapshot.earnedArtifacts.includes(dest.id);
      const isCurrent = this.saveSnapshot.currentDestination === dest.id;
      const locked = dest.id > maxUnlocked;
      const statusTag = done ? '<span class="map-status-pill done">Completed \u2713</span>' : isCurrent ? '<span class="map-status-pill current">Current Destination</span>' : locked ? '<span class="map-status-pill locked">Locked \u{1F512}</span>' : '<span class="map-status-pill unlocked">Unlocked</span>';
      const clueHtml = done ? `<div class="map-detail-clue">Artifact Earned: <strong>${dest.artifactName}</strong> \u2022 Clue: <strong>${dest.passwordClueWord}</strong></div>` : locked ? `<div class="map-detail-clue locked">Complete earlier historical destinations to unlock this chronal jump.</div>` : `<div class="map-detail-clue">Explore all ${dest.hotspots.length} historical encounters here to earn <strong>${dest.artifactName}</strong>.</div>`;
      const actionBtnHtml = !locked ? isCurrent ? `<button type="button" id="map-travel-btn" class="primary-btn map-action-btn">Resume Era ${dest.id}</button>` : `<button type="button" id="map-travel-btn" class="primary-btn map-action-btn">Jump to Era ${dest.id} \u2192</button>` : "";
      this.detailEl.innerHTML = `
      <div class="map-detail-text">
        <div class="map-detail-head">
          <strong>Destination ${dest.id}: ${dest.locationTitle}</strong>
          ${statusTag}
        </div>
        <div class="map-detail-sub">${dest.subtitle} \u2014 ${locked ? "Future chronal coordinates locked on CHRONO-9." : dest.arrivalNarrative}</div>
        ${clueHtml}
      </div>
      ${actionBtnHtml ? `<div class="map-detail-actions">${actionBtnHtml}</div>` : ""}
    `;
      document.getElementById("map-travel-btn")?.addEventListener("click", () => {
        if (isCurrent) {
          sound.playClick();
          this.close();
        } else {
          this.close();
          this.onTravelCb?.(dest.id);
        }
      });
    }
    startLoop() {
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
      this.lastTime = performance.now();
      const tick = (now) => {
        if (!this.isOpen) return;
        const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastTime) / 1e3));
        this.lastTime = now;
        this.elapsed += dt;
        const unlockedLegs = Math.max(1, this.getMaxUnlockedDestId() - 1);
        this.routeReveal = Math.min(unlockedLegs, this.routeReveal + dt * 1.65);
        this.draw();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    draw() {
      const ctx = this.ctx;
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(300, rect.width);
      const h = Math.max(210, rect.height);
      if (!this.saveSnapshot) return;
      const maxUnlocked = this.getMaxUnlockedDestId();
      const oceanGrad = ctx.createRadialGradient(w * 0.52, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.72);
      oceanGrad.addColorStop(0, "#223e4a");
      oceanGrad.addColorStop(0.65, "#172b35");
      oceanGrad.addColorStop(1, "#101d25");
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(212, 164, 72, 0.12)";
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const y = h / 6 * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let i = 1; i <= 7; i++) {
        const x = w / 8 * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      const drawLand = (poly) => {
        ctx.save();
        ctx.beginPath();
        poly.forEach(([nx, ny], idx) => {
          const px = nx * w;
          const py = ny * h;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        const landGrad = ctx.createLinearGradient(0, 0, 0, h);
        landGrad.addColorStop(0, "#5a4a33");
        landGrad.addColorStop(1, "#3d3020");
        ctx.fillStyle = landGrad;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "rgba(242, 203, 114, 0.55)";
        ctx.stroke();
        ctx.restore();
      };
      drawLand(NORTH_AMERICA_POLY);
      drawLand(GREAT_BRITAIN_POLY);
      drawLand(IRELAND_POLY);
      drawLand(EUROPE_EDGE_POLY);
      ctx.save();
      ctx.fillStyle = "rgba(242, 203, 114, 0.24)";
      ctx.font = "italic 700 15px Spectral, Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("ATLANTIC OCEAN", w * 0.61, h * 0.69);
      ctx.font = "700 11px Spectral, Georgia, serif";
      ctx.fillStyle = "rgba(246, 236, 214, 0.28)";
      ctx.fillText("NORTH AMERICA", w * 0.14, h * 0.18);
      ctx.fillText("ENGLAND", w * 0.83, h * 0.21);
      ctx.restore();
      this.drawCompassRose(ctx, w * 0.84, h * 0.78, Math.min(28, h * 0.1));
      const pts = MAP_NODES.map((n) => ({
        ...n,
        x: n.nx * w,
        y: n.ny * h
      }));
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const cp = getControlPoint(a, b, i);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(cp.x, cp.y, b.x, b.y);
        ctx.setLineDash([5, 6]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = "rgba(212, 164, 72, 0.25)";
        ctx.stroke();
        ctx.restore();
      }
      const unlockedLegs = Math.max(0, maxUnlocked - 1);
      for (let i = 0; i < unlockedLegs; i++) {
        const legProgress = Math.max(0, Math.min(1, this.routeReveal - i));
        if (legProgress <= 0) continue;
        const a = pts[i];
        const b = pts[i + 1];
        const cp = getControlPoint(a, b, i);
        ctx.save();
        ctx.beginPath();
        const steps = 28;
        const maxStep = Math.max(1, Math.floor(steps * legProgress));
        for (let s = 0; s <= maxStep; s++) {
          const t = s / steps * (maxStep === steps ? 1 : legProgress / (maxStep / steps));
          const p = quadPoint(a, cp, b, Math.min(1, t));
          if (s === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = "rgba(79, 209, 197, 0.32)";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -this.elapsed * 28;
        ctx.strokeStyle = "#68ece0";
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();
      }
      if (unlockedLegs > 0) {
        const cycle = this.elapsed * 0.42 % unlockedLegs;
        const legIdx = Math.min(unlockedLegs - 1, Math.floor(cycle));
        const t = cycle - legIdx;
        const a = pts[legIdx];
        const b = pts[legIdx + 1];
        const cp = getControlPoint(a, b, legIdx);
        const pos = quadPoint(a, cp, b, t);
        ctx.save();
        const sparkGrad = ctx.createRadialGradient(pos.x, pos.y, 1, pos.x, pos.y, 12);
        sparkGrad.addColorStop(0, "#ffffff");
        sparkGrad.addColorStop(0.4, "#4fd1c5");
        sparkGrad.addColorStop(1, "rgba(79, 209, 197, 0)");
        ctx.fillStyle = sparkGrad;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const pt of pts) {
        const done = this.saveSnapshot.earnedArtifacts.includes(pt.destId);
        const isCurrent = this.saveSnapshot.currentDestination === pt.destId;
        const locked = pt.destId > maxUnlocked;
        const selected = this.selectedDestId === pt.destId;
        if (isCurrent || selected) {
          const pulse = 1 + Math.sin(this.elapsed * 4.2) * 0.18;
          ctx.save();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, (isCurrent ? 19 : 16) * pulse, 0, Math.PI * 2);
          ctx.fillStyle = isCurrent ? "rgba(79, 209, 197, 0.24)" : "rgba(242, 203, 114, 0.22)";
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, selected ? 13 : 11, 0, Math.PI * 2);
        ctx.fillStyle = done ? "#2d5c3e" : isCurrent ? "#14585d" : locked ? "#232830" : "#3c2b19";
        ctx.fill();
        ctx.lineWidth = selected ? 3 : 2;
        ctx.strokeStyle = done ? "#f2cb72" : isCurrent ? "#68ece0" : locked ? "#69727e" : "#d4a448";
        ctx.stroke();
        ctx.fillStyle = locked ? "#9ca3af" : "#fff8e7";
        ctx.font = "700 11px Spectral, Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(done ? "\u2713" : `${pt.destId}`, pt.x, pt.y + 0.5);
        ctx.restore();
        ctx.save();
        const labelText = `${pt.shortYear} \u2022 ${pt.shortPlace}`;
        ctx.font = "700 11.5px Spectral, Georgia, serif";
        const tw = ctx.measureText(labelText).width;
        const padX = 7;
        const boxW = tw + padX * 2;
        const boxH = 20;
        let bx = pt.x - boxW / 2;
        if (pt.labelAlign === "left") bx = pt.x - 14;
        if (pt.labelAlign === "right") bx = pt.x - boxW + 14;
        bx = Math.max(6, Math.min(w - boxW - 6, bx));
        const by = Math.max(6, Math.min(h - boxH - 6, pt.y + pt.labelDy - boxH / 2));
        ctx.fillStyle = selected ? "rgba(34, 24, 14, 0.96)" : locked ? "rgba(18, 22, 28, 0.82)" : "rgba(20, 15, 11, 0.88)";
        ctx.strokeStyle = selected ? "#f2cb72" : isCurrent ? "#4fd1c5" : locked ? "rgba(140, 150, 165, 0.35)" : "rgba(212, 164, 72, 0.55)";
        ctx.lineWidth = selected ? 1.6 : 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = locked ? "#b2bac4" : "#f7efe0";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(labelText, bx + boxW / 2, by + boxH / 2 + 0.5);
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = "rgba(212, 164, 72, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.restore();
    }
    drawCompassRose(ctx, cx, cy, r) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = "rgba(242, 203, 114, 0.35)";
      ctx.fillStyle = "rgba(242, 203, 114, 0.22)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate(i * Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.2, 0);
        ctx.lineTo(0, r * 0.2);
        ctx.lineTo(-r * 0.2, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "rgba(242, 203, 114, 0.55)";
      ctx.font = "700 10px Spectral, Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("N", 0, -r - 8);
      ctx.restore();
    }
  };

  // src/main.ts
  var FINAL_PASSWORD = "WE THE PEOPLE STAND UNITED";
  var INTRO_SPEECH = "Whoops! My memory scrambled, and we are zooming back to England in 1215! Chat with historical heroes, beat Speed Trivia, and collect 6 artifacts to unlock the 5-word password home!";
  var RoadToConstitutionGame = class {
    canvas;
    archive;
    worldMap;
    triviaBlitz;
    save = structuredClone(DEFAULT_SAVE);
    screen = "title";
    activeHotspotId = null;
    toastTimer = null;
    warpTimeout = null;
    // Cached DOM references
    titleScreen = document.getElementById("title-screen");
    introScreen = document.getElementById("intro-screen");
    warpScreen = document.getElementById("warp-screen");
    finalScreen = document.getElementById("final-screen");
    endingScreen = document.getElementById("ending-screen");
    topHud = document.getElementById("top-hud");
    destStage = document.getElementById("destination-stage");
    bottomBar = document.getElementById("bottom-bar");
    encounterModal = document.getElementById("encounter-modal");
    encounterTitle = document.getElementById("encounter-title");
    encounterSub = document.getElementById("encounter-sub");
    encounterBody = document.getElementById("encounter-body");
    toastBanner = document.getElementById("toast-banner");
    hudDestText = document.getElementById("hud-dest-text");
    hudEraPips = document.getElementById("hud-era-pips");
    hudArtifactsText = document.getElementById("hud-artifacts-text");
    hudScoreText = document.getElementById("hud-score-text");
    hudDocsCount = document.getElementById("hud-docs-count");
    voiceBtn = document.getElementById("voice-btn");
    muteBtn = document.getElementById("mute-btn");
    bottomDestTitle = document.getElementById("bottom-dest-title");
    bottomDestSub = document.getElementById("bottom-dest-sub");
    chronoBtn = document.getElementById("chrono-blunder-btn");
    chronoBtnLabel = document.getElementById("chrono-btn-label");
    advanceEraBtn = document.getElementById("advance-era-btn");
    resumeBtn = document.getElementById("resume-game-btn");
    constructor() {
      const canvasEl = document.getElementById("scene-canvas");
      this.canvas = new SceneCanvas(canvasEl);
      this.canvas.preload([
        "assets/backgrounds/bg_timemachine.png",
        ...DESTINATIONS.map((d) => d.backgroundPath)
      ]);
      this.canvas.setScene("assets/backgrounds/bg_timemachine.png", "timemachine");
      this.archive = new ArchiveModal(() => this.syncWindowState());
      this.worldMap = new WorldMapModal({
        onClose: () => this.syncWindowState(),
        onTravel: (destId) => this.enterDestination(destId, true)
      });
      this.triviaBlitz = new TriviaBlitzController();
      this.bindUI();
      this.exposeWindowHandle();
      this.hydrateSave();
      this.syncWindowState();
    }
    async hydrateSave() {
      const loaded = await loadSave();
      this.save = loaded;
      sound.setMuted(this.save.muted);
      sound.setVoiceEnabled(this.save.voiceEnabled);
      this.updateMuteButton();
      this.updateVoiceButton();
      const hasProgress = this.save.completedHotspots.length > 0 || this.save.currentDestination > 1 || this.save.earnedArtifacts.length > 0;
      if (hasProgress && this.screen === "title") {
        this.resumeBtn.classList.remove("hidden");
        this.resumeBtn.textContent = `Continue Journey (Era ${this.save.currentDestination}/6)`;
      }
      registerAutoSave(() => this.save);
      this.syncWindowState();
    }
    persist() {
      writeSave(this.save).catch(() => {
      });
    }
    bindUI() {
      const unlockOnce = () => {
        sound.unlock();
        window.removeEventListener("pointerdown", unlockOnce);
        window.removeEventListener("keydown", unlockOnce);
      };
      window.addEventListener("pointerdown", unlockOnce, { passive: true });
      window.addEventListener("keydown", unlockOnce, { passive: true });
      document.getElementById("start-game-btn")?.addEventListener("click", () => {
        sound.unlock();
        sound.playTimeWarp();
        this.save = {
          ...structuredClone(DEFAULT_SAVE),
          muted: sound.isMuted(),
          voiceEnabled: sound.isVoiceEnabled()
        };
        clearSave().catch(() => {
        });
        this.showScreen("intro");
        sound.speak(INTRO_SPEECH, "CHRONO-9", "briefing", 260);
      });
      this.resumeBtn.addEventListener("click", () => {
        sound.unlock();
        sound.playClick();
        if (this.save.earnedArtifacts.length >= 6 && !this.save.gameCompleted) {
          this.openFinalChallenge();
        } else {
          this.enterDestination(this.save.currentDestination, false);
        }
      });
      document.getElementById("begin-era1-btn")?.addEventListener("click", () => {
        sound.unlock();
        sound.stopSpeech();
        this.enterDestination(1, true);
      });
      document.getElementById("open-map-btn")?.addEventListener("click", () => {
        sound.unlock();
        sound.stopSpeech();
        this.hideToast();
        if (this.archive.getIsOpen()) this.archive.close();
        this.worldMap.open(this.save);
        this.syncWindowState();
      });
      document.getElementById("open-archive-btn")?.addEventListener("click", () => {
        sound.playParchment();
        sound.stopSpeech();
        this.hideToast();
        if (this.worldMap.getIsOpen()) this.worldMap.close();
        this.archive.open(this.save.collectedDocs);
        this.syncWindowState();
      });
      this.voiceBtn.addEventListener("click", () => {
        sound.unlock();
        const next = !sound.isVoiceEnabled();
        sound.setVoiceEnabled(next);
        this.save.voiceEnabled = next;
        this.updateVoiceButton();
        this.persist();
        sound.playClick();
        if (next) {
          sound.speak("Voices on! CHRONO-9 ready!", "CHRONO-9", "happy", 40);
        }
        this.syncWindowState();
      });
      this.muteBtn.addEventListener("click", () => {
        sound.unlock();
        const next = !sound.isMuted();
        sound.setMuted(next);
        this.save.muted = next;
        this.updateMuteButton();
        this.persist();
        if (!next) sound.playClick();
      });
      this.chronoBtn.addEventListener("click", () => {
        this.openChronoBlunderModal(getDestination(this.save.currentDestination));
      });
      this.advanceEraBtn.addEventListener("click", () => {
        const dest = getDestination(this.save.currentDestination);
        if (!this.isDestinationComplete(dest)) return;
        this.startTriviaTransition(dest.id);
      });
      document.getElementById("encounter-close-btn")?.addEventListener("click", () => {
        sound.playClick();
        this.closeEncounterModal();
      });
      document.getElementById("submit-password-btn")?.addEventListener("click", () => {
        this.checkFinalPassword();
      });
      document.getElementById("final-password-input")?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          this.checkFinalPassword();
        }
      });
      document.getElementById("final-map-btn")?.addEventListener("click", () => {
        sound.unlock();
        sound.stopSpeech();
        if (this.archive.getIsOpen()) this.archive.close();
        this.worldMap.open(this.save);
        this.syncWindowState();
      });
      document.getElementById("final-archive-btn")?.addEventListener("click", () => {
        sound.playParchment();
        sound.stopSpeech();
        if (this.worldMap.getIsOpen()) this.worldMap.close();
        this.archive.open(this.save.collectedDocs);
        this.syncWindowState();
      });
      document.getElementById("ending-archive-btn")?.addEventListener("click", () => {
        sound.playParchment();
        sound.stopSpeech();
        if (this.worldMap.getIsOpen()) this.worldMap.close();
        this.archive.open(this.save.collectedDocs);
        this.syncWindowState();
      });
      document.getElementById("play-again-btn")?.addEventListener("click", () => {
        sound.playTimeWarp();
        this.save = {
          ...structuredClone(DEFAULT_SAVE),
          muted: sound.isMuted(),
          voiceEnabled: sound.isVoiceEnabled()
        };
        clearSave().catch(() => {
        });
        this.resumeBtn.classList.add("hidden");
        this.showScreen("intro");
        sound.speak(INTRO_SPEECH, "CHRONO-9", "briefing", 260);
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (this.worldMap.getIsOpen()) {
            this.worldMap.close();
          } else if (this.archive.getIsOpen()) {
            this.archive.close();
          } else if (!this.encounterModal.classList.contains("hidden")) {
            this.closeEncounterModal();
          }
        }
      });
    }
    updateVoiceButton() {
      const on = sound.isVoiceEnabled();
      this.voiceBtn.textContent = on ? "\u{1F5E3}\uFE0F Voice On" : "\u{1F507} Voice Off";
      this.voiceBtn.classList.toggle("voice-on", on);
      this.voiceBtn.classList.toggle("voice-off", !on);
    }
    updateMuteButton() {
      this.muteBtn.textContent = sound.isMuted() ? "\u{1F507} Muted" : "\u{1F50A} Sound On";
    }
    showScreen(mode) {
      sound.stopSpeech();
      if (mode !== "trivia") {
        this.triviaBlitz.stop();
      }
      this.screen = mode;
      this.titleScreen.classList.toggle("hidden", mode !== "title");
      this.introScreen.classList.toggle("hidden", mode !== "intro");
      this.warpScreen.classList.toggle("hidden", mode !== "warp");
      this.finalScreen.classList.toggle("hidden", mode !== "final_challenge");
      this.endingScreen.classList.toggle("hidden", mode !== "ending");
      const inDest = mode === "destination";
      this.topHud.classList.toggle("hidden", !inDest && mode !== "final_challenge" && mode !== "trivia");
      this.destStage.classList.toggle("hidden", !inDest);
      this.bottomBar.classList.toggle("hidden", !inDest);
      if (mode === "title" || mode === "intro" || mode === "final_challenge" || mode === "ending") {
        this.canvas.setScene("assets/backgrounds/bg_timemachine.png", "timemachine");
        this.canvas.setWarp(false);
      }
      this.syncWindowState();
    }
    startTriviaTransition(completedDestId) {
      this.closeEncounterModal();
      if (this.worldMap.getIsOpen()) this.worldMap.close();
      if (this.archive.getIsOpen()) this.archive.close();
      this.showScreen("trivia");
      this.canvas.setWarp(true);
      this.triviaBlitz.start(completedDestId, {
        onScoreDelta: (pts) => {
          this.save.score += pts;
          this.hudScoreText.textContent = `${this.save.score}`;
          this.persist();
          this.syncWindowState();
        },
        onFinish: () => {
          this.canvas.setWarp(false);
          if (completedDestId < 6) {
            this.enterDestination(completedDestId + 1, true);
          } else {
            this.openFinalChallenge();
          }
        }
      });
      this.syncWindowState();
    }
    enterDestination(destId, withWarp) {
      const dest = getDestination(destId);
      this.save.currentDestination = dest.id;
      this.closeEncounterModal();
      if (this.worldMap.getIsOpen()) this.worldMap.close();
      this.persist();
      if (withWarp) {
        if (this.warpTimeout !== null) {
          window.clearTimeout(this.warpTimeout);
        }
        sound.playTimeWarp();
        const warpTitle = document.getElementById("warp-title");
        const warpSub = document.getElementById("warp-sub");
        warpTitle.textContent = `Destination ${dest.id}: ${dest.locationTitle}`;
        warpSub.textContent = `${dest.subtitle} \u2014 Locking onto ${dest.yearLabel}...`;
        this.showScreen("warp");
        this.canvas.setWarp(true);
        this.warpTimeout = window.setTimeout(() => {
          this.warpTimeout = null;
          this.canvas.setWarp(false);
          this.canvas.setScene(dest.backgroundPath, dest.atmosphere);
          this.showScreen("destination");
          this.renderDestination(dest);
          sound.speak(dest.arrivalNarrative, "CHRONO-9", "briefing", 120);
        }, 900);
      } else {
        this.canvas.setWarp(false);
        this.canvas.setScene(dest.backgroundPath, dest.atmosphere);
        this.showScreen("destination");
        this.renderDestination(dest);
      }
    }
    isDestinationComplete(dest) {
      return dest.hotspots.every((h) => this.save.completedHotspots.includes(h.id));
    }
    renderHud(dest) {
      this.hudDestText.textContent = `${dest.id}/6 (${dest.yearLabel})`;
      this.hudArtifactsText.textContent = `${this.save.earnedArtifacts.length}/6`;
      this.hudScoreText.textContent = `${this.save.score}`;
      this.hudDocsCount.textContent = `${this.save.collectedDocs.length}`;
      this.hudEraPips.innerHTML = "";
      for (let i = 1; i <= 6; i++) {
        const pip = document.createElement("span");
        pip.className = "era-pip";
        if (this.save.earnedArtifacts.includes(i)) {
          pip.classList.add("done");
        }
        if (i === dest.id) {
          pip.classList.add("current");
        }
        pip.title = `Destination ${i}: ${getDestination(i).locationTitle}`;
        this.hudEraPips.appendChild(pip);
      }
    }
    renderDestination(dest) {
      this.renderHud(dest);
      const completedCount = dest.hotspots.filter(
        (h) => this.save.completedHotspots.includes(h.id)
      ).length;
      const allDone = completedCount === dest.hotspots.length;
      this.bottomDestTitle.textContent = `Era ${dest.id}: ${dest.locationTitle} \u2014 ${dest.subtitle}`;
      this.bottomDestSub.textContent = allDone ? `Era complete! Artifact earned: ${dest.artifactName}. Ready for Speed Trivia!` : `${dest.arrivalNarrative} (${completedCount}/${dest.hotspots.length} done)`;
      const blunderFixed = this.save.correctedBlunders.includes(dest.id);
      this.chronoBtnLabel.textContent = blunderFixed ? "CHRONO-9 Fixed \u2713" : "Fix CHRONO-9 Glitch!";
      this.advanceEraBtn.classList.toggle("hidden", !allDone);
      if (allDone) {
        this.advanceEraBtn.textContent = dest.id < 6 ? `Speed Trivia \u2192 Era ${dest.id + 1} \u26A1` : "Final Trivia \u2192 Return Home \u26A1";
      }
      this.destStage.innerHTML = "";
      dest.hotspots.forEach((h) => {
        const done = this.save.completedHotspots.includes(h.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `hotspot-marker ${done ? "completed" : ""}`;
        btn.style.left = `${h.xPercent}%`;
        btn.style.top = `${h.yPercent}%`;
        btn.setAttribute("data-hotspot-id", h.id);
        btn.innerHTML = `
        <span class="hotspot-icon">${done ? "\u2713" : h.icon}</span>
        <span>${h.shortLabel}</span>
      `;
        btn.addEventListener("click", () => {
          sound.unlock();
          this.openHotspot(dest, h);
        });
        this.destStage.appendChild(btn);
      });
      this.syncWindowState();
    }
    openChronoBlunderModal(dest) {
      this.activeHotspotId = `chrono_blunder_${dest.id}`;
      this.encounterTitle.textContent = "CHRONO-9 Memory Glitch!";
      this.encounterSub.textContent = `Fix your onboard computer in ${dest.locationTitle}`;
      this.encounterModal.classList.remove("hidden");
      const leadMs = sound.playFigureIntro("CHRONO-9", dest.id);
      sound.speak(dest.chronoBlunder.blunderText, "CHRONO-9", "glitch", Math.max(80, leadMs));
      const alreadyFixed = this.save.correctedBlunders.includes(dest.id);
      let replyText = "";
      let replyOk = false;
      const draw = () => {
        this.encounterBody.innerHTML = `
        <div class="chrono-row">
          <img class="chrono-avatar" src="assets/sprites/chrono_bot.png" alt="CHRONO-9" style="width:64px;height:64px;">
          <div class="speech-bubble" style="margin:0;flex:1;">
            <strong style="color:#164e52;">CHRONO-9:</strong> ${dest.chronoBlunder.blunderText}
          </div>
          <button type="button" id="chrono-hear-btn" class="replay-voice-btn" title="Hear Voice Again">\u{1F50A} Hear</button>
        </div>
        <p class="challenge-instruction">${dest.chronoBlunder.correctionPrompt}</p>
      `;
        document.getElementById("chrono-hear-btn")?.addEventListener("click", () => {
          sound.speak(
            replyText || dest.chronoBlunder.blunderText,
            "CHRONO-9",
            replyText ? replyOk ? "happy" : "oops" : "glitch"
          );
        });
        const list = document.createElement("div");
        list.className = "choice-list";
        dest.chronoBlunder.options.forEach((opt) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-btn";
          btn.disabled = replyOk;
          btn.textContent = opt.label;
          btn.addEventListener("click", () => {
            replyText = opt.chronoReply;
            replyOk = opt.isCorrect;
            if (opt.isCorrect) {
              sound.playCorrect();
              sound.speak(opt.chronoReply, "CHRONO-9", "happy", 80);
              if (!this.save.correctedBlunders.includes(dest.id)) {
                this.save.correctedBlunders.push(dest.id);
                this.save.score += 40;
                this.persist();
              }
            } else {
              sound.playIncorrect();
              sound.speak(opt.chronoReply, "CHRONO-9", "oops", 80);
            }
            draw();
          });
          list.appendChild(btn);
        });
        this.encounterBody.appendChild(list);
        if (replyText) {
          const fb = document.createElement("div");
          fb.className = `feedback-box ${replyOk ? "correct" : "incorrect"}`;
          fb.innerHTML = `<strong>CHRONO-9:</strong> ${replyText}`;
          this.encounterBody.appendChild(fb);
        } else if (alreadyFixed) {
          const fb = document.createElement("div");
          fb.className = "feedback-box correct";
          fb.textContent = "Already fixed\u2014replay anytime!";
          this.encounterBody.appendChild(fb);
        }
        if (replyOk) {
          const act = document.createElement("div");
          act.className = "challenge-actions";
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "primary-btn";
          btn.textContent = "Back to Scene \u2713";
          btn.addEventListener("click", () => {
            sound.playClick();
            this.closeEncounterModal();
            this.renderDestination(dest);
          });
          act.appendChild(btn);
          this.encounterBody.appendChild(act);
        }
      };
      draw();
      this.syncWindowState();
    }
    openHotspot(dest, hotspot) {
      this.activeHotspotId = hotspot.id;
      this.encounterTitle.textContent = hotspot.title;
      this.encounterSub.textContent = `${hotspot.speakerName} \u2022 ${hotspot.speakerRole}`;
      this.encounterModal.classList.remove("hidden");
      if (hotspot.challenge.type !== "dialogue") {
        const leadMs = sound.playFigureIntro(hotspot.speakerName, dest.id);
        if (hotspot.speakerName.toUpperCase().includes("CHRONO-9")) {
          sound.speak(
            hotspot.challenge.intro || hotspot.title,
            "CHRONO-9",
            "briefing",
            Math.max(80, leadMs)
          );
        }
      }
      renderChallenge(this.encounterBody, hotspot.challenge, {
        eraId: dest.id,
        onStingerPlayed: () => this.syncWindowState(),
        onScoreDelta: (pts) => {
          this.save.score += pts;
          this.hudScoreText.textContent = `${this.save.score}`;
        },
        onComplete: (bonus) => {
          const wasAlreadyDone = this.save.completedHotspots.includes(hotspot.id);
          if (!wasAlreadyDone) {
            this.save.completedHotspots.push(hotspot.id);
            this.save.score += bonus;
          }
          const newlyCollected = [];
          if (hotspot.unlocksDocs) {
            for (const docId of hotspot.unlocksDocs) {
              if (!this.save.collectedDocs.includes(docId)) {
                this.save.collectedDocs.push(docId);
                newlyCollected.push(docId);
              }
            }
          }
          if (newlyCollected.length > 0) {
            sound.playDocCollected();
            const titles = newlyCollected.map((id) => getDocumentById(id)?.title || id).join(" & ");
            this.showToast(`\u{1F4DC} Added to Archive: ${titles}`);
          }
          const destNowComplete = this.isDestinationComplete(dest);
          const earnedNow = destNowComplete && !this.save.earnedArtifacts.includes(dest.id);
          if (earnedNow) {
            this.save.earnedArtifacts.push(dest.id);
            this.save.score += 100;
          }
          this.persist();
          this.renderDestination(dest);
          if (earnedNow) {
            this.showArtifactModal(dest);
          } else {
            this.closeEncounterModal();
          }
        }
      });
      this.syncWindowState();
    }
    showArtifactModal(dest) {
      sound.playArtifactFanfare();
      sound.speak(
        `Artifact earned: ${dest.artifactName}! ${dest.passwordClueReflection}`,
        "CHRONO-9",
        "clue",
        380
      );
      this.activeHotspotId = `artifact_${dest.id}`;
      this.encounterTitle.textContent = `Artifact ${dest.id} of 6 Earned!`;
      this.encounterSub.textContent = `${dest.locationTitle} Complete`;
      this.encounterModal.classList.remove("hidden");
      const nextLabel = dest.id < 6 ? `Play Speed Trivia \u2192 Era ${dest.id + 1} \u26A1` : "Play Final Trivia \u2192 Return Home \u26A1";
      this.encounterBody.innerHTML = `
      <div class="artifact-celebration">
        <img src="assets/sprites/artifact_seal.png" alt="${dest.artifactName}">
        <h3 style="margin:0 0 6px 0;font-size:24px;color:#5c3410;">${dest.artifactName}</h3>
        <p style="margin:0 0 10px 0;font-size:15.5px;">${dest.artifactDescription}</p>
        <div class="clue-word-pill">Password Clue: ${dest.passwordClueWord}</div>
        <p style="font-size:14.5px;color:#5a4633;max-width:540px;margin:0 auto 16px auto;">
          ${dest.passwordClueReflection}
        </p>
        <div class="challenge-actions" style="justify-content:center;">
          <button type="button" id="artifact-stay-btn" class="secondary-btn">Stay in Scene</button>
          <button type="button" id="artifact-advance-btn" class="primary-btn">${nextLabel}</button>
        </div>
      </div>
    `;
      document.getElementById("artifact-stay-btn")?.addEventListener("click", () => {
        sound.playClick();
        this.closeEncounterModal();
      });
      document.getElementById("artifact-advance-btn")?.addEventListener("click", () => {
        sound.playClick();
        this.closeEncounterModal();
        this.startTriviaTransition(dest.id);
      });
      this.syncWindowState();
    }
    closeEncounterModal() {
      this.activeHotspotId = null;
      this.encounterModal.classList.add("hidden");
      sound.stopSpeech();
      sound.stopFigureIntro();
      this.syncWindowState();
    }
    openFinalChallenge() {
      this.closeEncounterModal();
      if (this.worldMap.getIsOpen()) this.worldMap.close();
      this.showScreen("final_challenge");
      this.renderHud(getDestination(6));
      sound.speak(
        "All six eras conquered! Type your five clue words in order to head home!",
        "CHRONO-9",
        "clue",
        120
      );
      const strip = document.getElementById("final-clue-strip");
      strip.innerHTML = "";
      const words = ["WE", "THE", "PEOPLE", "STAND", "UNITED"];
      words.forEach((w, idx) => {
        const chip = document.createElement("span");
        chip.className = "clue-chip";
        chip.textContent = `Artifact ${idx + 1}: ${w}`;
        strip.appendChild(chip);
      });
      const input = document.getElementById("final-password-input");
      const fb = document.getElementById("password-feedback");
      input.value = "";
      fb.classList.add("hidden");
      input.focus();
    }
    checkFinalPassword() {
      const input = document.getElementById("final-password-input");
      const fb = document.getElementById("password-feedback");
      const cleaned = input.value.trim().replace(/\s+/g, " ").toUpperCase();
      if (cleaned === FINAL_PASSWORD) {
        sound.playVictory();
        sound.speak(
          "We the People Stand United! Password unlocked! Welcome home, time traveler!",
          "CHRONO-9",
          "happy",
          420
        );
        this.save.gameCompleted = true;
        this.save.score += 250;
        this.persist();
        this.showEnding();
      } else {
        sound.playIncorrect();
        const hint = "Not quite! Put your five artifact clue words in order: WE THE PEOPLE STAND UNITED.";
        sound.speak(hint, "CHRONO-9", "oops", 100);
        fb.classList.remove("hidden", "correct");
        fb.classList.add("incorrect");
        fb.textContent = `CHRONO-9: "${hint}"`;
      }
    }
    showEnding() {
      this.showScreen("ending");
      const stats = document.getElementById("ending-stats");
      stats.textContent = `Final Score: ${this.save.score} \u2022 Artifacts: ${this.save.earnedArtifacts.length}/6 \u2022 Archive Docs: ${this.save.collectedDocs.length}/${HISTORICAL_DOCUMENTS.length}`;
    }
    hideToast() {
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
        this.toastTimer = null;
      }
      this.toastBanner.classList.add("hidden");
    }
    showToast(msg) {
      this.toastBanner.textContent = msg;
      this.toastBanner.classList.remove("hidden");
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.add("hidden");
        this.toastTimer = null;
      }, 3400);
    }
    syncWindowState() {
      if (!window.game) return;
      const mappedScreen = this.screen === "title" ? "title" : this.screen === "ending" ? "gameover" : "playing";
      window.game.state.screen = mappedScreen;
      window.game.state.score = this.save.score;
      window.game.state.destination = this.save.currentDestination;
      window.game.state.artifacts = this.save.earnedArtifacts.length;
      window.game.state.collectedDocs = this.save.collectedDocs.length;
      window.game.state.activeHotspot = this.activeHotspotId;
      window.game.state.archiveOpen = this.archive.getIsOpen();
      window.game.state.mapOpen = this.worldMap.getIsOpen();
      window.game.state.voiceEnabled = sound.isVoiceEnabled();
      window.game.state.triviaActive = this.triviaBlitz.isActive();
      window.game.state.lastFigureStinger = sound.getLastFigureStinger();
      window.game.state.confettiActive = confetti.isActive();
      window.game.state.player = {
        destination: this.save.currentDestination,
        artifacts: this.save.earnedArtifacts.length,
        docs: this.save.collectedDocs.length
      };
    }
    exposeWindowHandle() {
      window.game = {
        state: {
          screen: "title",
          score: 0,
          lives: 1,
          player: { destination: 1, artifacts: 0, docs: 0 },
          destination: 1,
          artifacts: 0,
          collectedDocs: 0,
          activeHotspot: null,
          archiveOpen: false,
          mapOpen: false,
          voiceEnabled: true,
          triviaActive: false,
          lastFigureStinger: null,
          confettiActive: false
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 30));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.canvas.step(dt);
            if (confetti.isActive()) {
              confetti.step(dt);
            }
          }
          this.syncWindowState();
        },
        pause: () => this.canvas.pause(),
        resume: () => this.canvas.resume(),
        jumpToDestination: (destId) => {
          this.enterDestination(destId, false);
        },
        openFinalChallenge: () => {
          this.openFinalChallenge();
        },
        openWorldMap: () => {
          this.worldMap.open(this.save);
          this.syncWindowState();
        },
        openTriviaBlitz: (destId) => {
          this.startTriviaTransition(destId);
        }
      };
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new RoadToConstitutionGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL2NhbnZhc0Z4LnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9kZXN0aW5hdGlvbnNQYXJ0MS50cyIsICIuLi9zcmMvZGF0YS9kZXN0aW5hdGlvbnNQYXJ0Mi50cyIsICIuLi9zcmMvZGF0YS9kZXN0aW5hdGlvbnMudHMiLCAiLi4vc3JjL2RhdGEvZG9jdW1lbnRzLnRzIiwgIi4uL3NyYy9wbGF0Zm9ybS50cyIsICIuLi9zcmMvdWkvYXJjaGl2ZS50cyIsICIuLi9zcmMvdWkvY2hhbGxlbmdlcy50cyIsICIuLi9zcmMvdWkvY29uZmV0dGkudHMiLCAiLi4vc3JjL2RhdGEvdHJpdmlhRGF0YS50cyIsICIuLi9zcmMvdWkvdHJpdmlhQmxpdHoudHMiLCAiLi4vc3JjL3VpL3dvcmxkTWFwLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJ0eXBlIEF0bW9zcGhlcmUgPSAndGltZW1hY2hpbmUnIHwgJ21lZGlldmFsJyB8ICdoYXJib3InIHwgJ2NhbmRsZWxpZ2h0JyB8ICdkdXNrJyB8ICdzdW5iZWFtcycgfCAnZGF3bic7XG5cbmludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIGh1ZTogc3RyaW5nO1xufVxuXG5leHBvcnQgY2xhc3MgU2NlbmVDYW52YXMge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIGN1cnJlbnRJbWc6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBuZXh0SW1nOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZmFkZVByb2dyZXNzID0gMTtcbiAgcHJpdmF0ZSBpbWFnZUNhY2hlID0gbmV3IE1hcDxzdHJpbmcsIEhUTUxJbWFnZUVsZW1lbnQ+KCk7XG4gIHByaXZhdGUgYXRtb3NwaGVyZTogQXRtb3NwaGVyZSA9ICd0aW1lbWFjaGluZSc7XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgd2FycEludGVuc2l0eSA9IDA7XG4gIHByaXZhdGUgdGFyZ2V0V2FycCA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcmFmSWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RUcyA9IDA7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcjogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY29udGV4dCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY29udGV4dCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGNvbnRleHQ7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB0aGlzLnJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgdGhpcy5pbml0UGFydGljbGVzKCk7XG4gICAgdGhpcy5zdGFydExvb3AoKTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKHBhdGhzOiBzdHJpbmdbXSk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcGF0aCBvZiBwYXRocykge1xuICAgICAgaWYgKCF0aGlzLmltYWdlQ2FjaGUuaGFzKHBhdGgpKSB7XG4gICAgICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgICAgICBpbWcuc3JjID0gcGF0aDtcbiAgICAgICAgdGhpcy5pbWFnZUNhY2hlLnNldChwYXRoLCBpbWcpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRTY2VuZShiZ1BhdGg6IHN0cmluZywgYXRtb3NwaGVyZTogQXRtb3NwaGVyZSk6IHZvaWQge1xuICAgIHRoaXMuYXRtb3NwaGVyZSA9IGF0bW9zcGhlcmU7XG4gICAgbGV0IGltZyA9IHRoaXMuaW1hZ2VDYWNoZS5nZXQoYmdQYXRoKTtcbiAgICBpZiAoIWltZykge1xuICAgICAgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgICBpbWcuc3JjID0gYmdQYXRoO1xuICAgICAgdGhpcy5pbWFnZUNhY2hlLnNldChiZ1BhdGgsIGltZyk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuY3VycmVudEltZyA9PT0gaW1nKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLmN1cnJlbnRJbWcpIHtcbiAgICAgIHRoaXMuY3VycmVudEltZyA9IGltZztcbiAgICAgIHRoaXMuZmFkZVByb2dyZXNzID0gMTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5uZXh0SW1nID0gaW1nO1xuICAgICAgdGhpcy5mYWRlUHJvZ3Jlc3MgPSAwO1xuICAgIH1cbiAgICB0aGlzLmluaXRQYXJ0aWNsZXMoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRXYXJwKGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudGFyZ2V0V2FycCA9IGFjdGl2ZSA/IDEgOiAwO1xuICB9XG5cbiAgcHVibGljIHBhdXNlKCk6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyByZXN1bWUoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcbiAgICBpZiAodGhpcy5uZXh0SW1nICYmIHRoaXMuZmFkZVByb2dyZXNzIDwgMSkge1xuICAgICAgdGhpcy5mYWRlUHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCB0aGlzLmZhZGVQcm9ncmVzcyArIGR0ICogMi4yKTtcbiAgICAgIGlmICh0aGlzLmZhZGVQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuY3VycmVudEltZyA9IHRoaXMubmV4dEltZztcbiAgICAgICAgdGhpcy5uZXh0SW1nID0gbnVsbDtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy53YXJwSW50ZW5zaXR5ICs9ICh0aGlzLnRhcmdldFdhcnAgLSB0aGlzLndhcnBJbnRlbnNpdHkpICogTWF0aC5taW4oMSwgZHQgKiA0LjUpO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAucGhhc2UgKz0gZHQgKiAxLjY7XG4gICAgICBpZiAocC54IDwgLTIwKSBwLnggPSB0aGlzLndpZHRoICsgMjA7XG4gICAgICBpZiAocC54ID4gdGhpcy53aWR0aCArIDIwKSBwLnggPSAtMjA7XG4gICAgICBpZiAocC55IDwgLTIwKSBwLnkgPSB0aGlzLmhlaWdodCArIDIwO1xuICAgICAgaWYgKHAueSA+IHRoaXMuaGVpZ2h0ICsgMjApIHAueSA9IC0yMDtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgzMjAsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3RoaXMud2lkdGh9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke3RoaXMuaGVpZ2h0fXB4YDtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdFBhcnRpY2xlcygpOiB2b2lkIHtcbiAgICBjb25zdCBjb3VudCA9IDM0O1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgY29uc3QgcGFsZXR0ZTogUmVjb3JkPEF0bW9zcGhlcmUsIHN0cmluZ1tdPiA9IHtcbiAgICAgIHRpbWVtYWNoaW5lOiBbJ3JnYmEoOTQsIDIzNCwgMjEyLCAnLCAncmdiYSgyNDUsIDE5NywgOTksICddLFxuICAgICAgbWVkaWV2YWw6IFsncmdiYSgyNTEsIDIxMSwgMTQxLCAnLCAncmdiYSgyMjYsIDIzMiwgMjQwLCAnXSxcbiAgICAgIGhhcmJvcjogWydyZ2JhKDI1MywgMjMwLCAxMzgsICcsICdyZ2JhKDE4NiwgMjMwLCAyNTMsICddLFxuICAgICAgY2FuZGxlbGlnaHQ6IFsncmdiYSgyNTEsIDE5MSwgMzYsICcsICdyZ2JhKDI1MywgMTg2LCAxMTYsICddLFxuICAgICAgZHVzazogWydyZ2JhKDI0OSwgMTE1LCAyMiwgJywgJ3JnYmEoMjUxLCAxOTEsIDM2LCAnXSxcbiAgICAgIHN1bmJlYW1zOiBbJ3JnYmEoMjU0LCAyNDAsIDEzOCwgJywgJ3JnYmEoMjUzLCAyMzAsIDEzOCwgJ10sXG4gICAgICBkYXduOiBbJ3JnYmEoMjU0LCAyMTUsIDE3MCwgJywgJ3JnYmEoMjUzLCAyMjQsIDcxLCAnXSxcbiAgICB9O1xuICAgIGNvbnN0IGNvbG9ycyA9IHBhbGV0dGVbdGhpcy5hdG1vc3BoZXJlXSB8fCBwYWxldHRlLnRpbWVtYWNoaW5lO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBpc0F1dHVtbiA9IHRoaXMuYXRtb3NwaGVyZSA9PT0gJ2R1c2snO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCkgKiB0aGlzLndpZHRoLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogdGhpcy5oZWlnaHQsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuMzUpICogKGlzQXV0dW1uID8gMjggOiAxNCksXG4gICAgICAgIHZ5OiBpc0F1dHVtbiA/IDE0ICsgTWF0aC5yYW5kb20oKSAqIDE4IDogLTYgLSBNYXRoLnJhbmRvbSgpICogMTQsXG4gICAgICAgIHNpemU6IGlzQXV0dW1uID8gMi41ICsgTWF0aC5yYW5kb20oKSAqIDMuNSA6IDEuNSArIE1hdGgucmFuZG9tKCkgKiAyLjgsXG4gICAgICAgIGFscGhhOiAwLjI1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIGh1ZTogY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvdmVySW1hZ2UoaW1nOiBIVE1MSW1hZ2VFbGVtZW50LCBhbHBoYTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCFpbWcuY29tcGxldGUgfHwgaW1nLm5hdHVyYWxXaWR0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IGltZ1JhdGlvID0gaW1nLm5hdHVyYWxXaWR0aCAvIGltZy5uYXR1cmFsSGVpZ2h0O1xuICAgIGNvbnN0IHZpZXdSYXRpbyA9IHRoaXMud2lkdGggLyB0aGlzLmhlaWdodDtcbiAgICBjb25zdCB6b29tID0gMS4wNCArIE1hdGguc2luKHRoaXMudGltZSAqIDAuMjIpICogMC4wMTU7XG4gICAgY29uc3QgZHJpZnRYID0gTWF0aC5zaW4odGhpcy50aW1lICogMC4xNykgKiAxMDtcbiAgICBjb25zdCBkcmlmdFkgPSBNYXRoLmNvcyh0aGlzLnRpbWUgKiAwLjEzKSAqIDY7XG5cbiAgICBsZXQgZHJhd1c6IG51bWJlcjtcbiAgICBsZXQgZHJhd0g6IG51bWJlcjtcbiAgICBpZiAodmlld1JhdGlvID4gaW1nUmF0aW8pIHtcbiAgICAgIGRyYXdXID0gdGhpcy53aWR0aCAqIHpvb207XG4gICAgICBkcmF3SCA9IGRyYXdXIC8gaW1nUmF0aW87XG4gICAgfSBlbHNlIHtcbiAgICAgIGRyYXdIID0gdGhpcy5oZWlnaHQgKiB6b29tO1xuICAgICAgZHJhd1cgPSBkcmF3SCAqIGltZ1JhdGlvO1xuICAgIH1cblxuICAgIGNvbnN0IGR4ID0gKHRoaXMud2lkdGggLSBkcmF3VykgKiAwLjUgKyBkcmlmdFg7XG4gICAgY29uc3QgZHkgPSAodGhpcy5oZWlnaHQgLSBkcmF3SCkgKiAwLjUgKyBkcmlmdFk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCBkeCwgZHksIGRyYXdXLCBkcmF3SCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzEzMGUwYSc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLmN1cnJlbnRJbWcpIHtcbiAgICAgIHRoaXMuZHJhd0NvdmVySW1hZ2UodGhpcy5jdXJyZW50SW1nLCAxKTtcbiAgICB9XG4gICAgaWYgKHRoaXMubmV4dEltZyAmJiB0aGlzLmZhZGVQcm9ncmVzcyA8IDEpIHtcbiAgICAgIHRoaXMuZHJhd0NvdmVySW1hZ2UodGhpcy5uZXh0SW1nLCB0aGlzLmZhZGVQcm9ncmVzcyk7XG4gICAgfVxuXG4gICAgLy8gV2FybSBwYWludGVybHkgdmlnbmV0dGUgZm9yIEhVRCAmIGhvdHNwb3QgY29udHJhc3RcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC40OCxcbiAgICAgIE1hdGgubWluKHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuMixcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNzhcbiAgICApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDE4LCAxMiwgOCwgMC4wNiknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxMiwgOCwgNSwgMC41OCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gU3VidGxlIGF0bW9zcGhlcmljIHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHAucGhhc2UpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGAke3AuaHVlfSR7KHAuYWxwaGEgKiBwdWxzZSkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBDaHJvbmFsIFRpbWUtV2FycCBWb3J0ZXggd2hlbiBqdW1waW5nIGJldHdlZW4gY2VudHVyaWVzXG4gICAgaWYgKHRoaXMud2FycEludGVuc2l0eSA+IDAuMDIpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoOCwgMTgsIDI2LCAkeyh0aGlzLndhcnBJbnRlbnNpdHkgKiAwLjc2KS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgICAgY29uc3QgY3ggPSB0aGlzLndpZHRoICogMC41O1xuICAgICAgY29uc3QgY3kgPSB0aGlzLmhlaWdodCAqIDAuNTtcbiAgICAgIGNvbnN0IG1heFIgPSBNYXRoLmh5cG90KGN4LCBjeSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgICAgICBjb25zdCByaW5nUGhhc2UgPSAoKHRoaXMudGltZSAqIDEuNCArIGkgLyA4KSAlIDEpO1xuICAgICAgICBjb25zdCByYWRpdXMgPSByaW5nUGhhc2UgKiBtYXhSO1xuICAgICAgICBjb25zdCBhbHBoYSA9ICgxIC0gcmluZ1BoYXNlKSAqIDAuNjUgKiB0aGlzLndhcnBJbnRlbnNpdHk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaSAlIDIgPT09IDBcbiAgICAgICAgICA/IGByZ2JhKDc5LCAyMDksIDE5NywgJHthbHBoYS50b0ZpeGVkKDMpfSlgXG4gICAgICAgICAgOiBgcmdiYSgyNDYsIDE5NiwgODMsICR7YWxwaGEudG9GaXhlZCgzKX0pYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDIgKyAoMSAtIHJpbmdQaGFzZSkgKiA1O1xuICAgICAgICBjdHguYXJjKGN4LCBjeSwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGFydExvb3AoKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBjb25zdCB0aWNrID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gdGhpcy5sYXN0VHMpIC8gMTAwMCkpO1xuICAgICAgdGhpcy5sYXN0VHMgPSBub3c7XG4gICAgICBpZiAoIXRoaXMucGF1c2VkKSB7XG4gICAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgICB9XG4gICAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHB1YmxpYyBkZXN0cm95KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnJhZklkICE9PSBudWxsKSB7XG4gICAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnJhZklkKTtcbiAgICB9XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gIH1cbn1cbiIsICJleHBvcnQgdHlwZSBDaHJvbm9Wb2ljZU1vb2QgPSAnYnJpZWZpbmcnIHwgJ2dsaXRjaCcgfCAnY2x1ZScgfCAnaGFwcHknIHwgJ29vcHMnO1xuXG5leHBvcnQgdHlwZSBGaWd1cmVTdGluZ2VySWQgPVxuICB8ICdraW5nX2pvaG4nXG4gIHwgJ2xhbmd0b24nXG4gIHwgJ2ZpdHp3YWx0ZXInXG4gIHwgJ2tpbmdfamFtZXMnXG4gIHwgJ2phbWVzdG93bl9zZXR0bGVyJ1xuICB8ICdtYXNvbidcbiAgfCAnamVmZmVyc29uJ1xuICB8ICdzaGF5cydcbiAgfCAnZGlja2luc29uJ1xuICB8ICd3YXNoaW5ndG9uJ1xuICB8ICdmcmFua2xpbidcbiAgfCAncGF0cmlja19oZW5yeSdcbiAgfCAnbWFkaXNvbidcbiAgfCAncm95YWxfbWFnaXN0cmF0ZSdcbiAgfCAnY2l2aWNfc2NyaWJlJ1xuICB8ICdjaHJvbm8nO1xuXG5leHBvcnQgZnVuY3Rpb24gcmVzb2x2ZUZpZ3VyZVN0aW5nZXIoc3BlYWtlck5hbWUgPSAnJywgZXJhSWQ/OiBudW1iZXIpOiBGaWd1cmVTdGluZ2VySWQge1xuICBjb25zdCBzID0gc3BlYWtlck5hbWUudG9Mb3dlckNhc2UoKTtcbiAgaWYgKHMuaW5jbHVkZXMoJ2Nocm9ubycpKSByZXR1cm4gJ2Nocm9ubyc7XG4gIGlmIChzLmluY2x1ZGVzKCdraW5nIGpvaG4nKSkgcmV0dXJuICdraW5nX2pvaG4nO1xuICBpZiAocy5pbmNsdWRlcygnbGFuZ3RvbicpIHx8IHMuaW5jbHVkZXMoJ2FyY2hiaXNob3AnKSkgcmV0dXJuICdsYW5ndG9uJztcbiAgaWYgKHMuaW5jbHVkZXMoJ2ZpdHp3YWx0ZXInKSB8fCBzLmluY2x1ZGVzKCdiYXJvbicpKSByZXR1cm4gJ2ZpdHp3YWx0ZXInO1xuICBpZiAocy5pbmNsdWRlcygna2luZyBqYW1lcycpKSByZXR1cm4gJ2tpbmdfamFtZXMnO1xuICBpZiAocy5pbmNsdWRlcygnY29sb25pc3QnKSB8fCBzLmluY2x1ZGVzKCdzZXR0bGVyJykgfHwgcy5pbmNsdWRlcygndmlyZ2luaWEgY29tcGFueScpIHx8IHMuaW5jbHVkZXMoJ2NhcHRhaW4nKSkge1xuICAgIHJldHVybiAnamFtZXN0b3duX3NldHRsZXInO1xuICB9XG4gIGlmIChzLmluY2x1ZGVzKCdtYXNvbicpKSByZXR1cm4gJ21hc29uJztcbiAgaWYgKHMuaW5jbHVkZXMoJ2plZmZlcnNvbicpKSByZXR1cm4gJ2plZmZlcnNvbic7XG4gIGlmIChzLmluY2x1ZGVzKCdzaGF5cycpKSByZXR1cm4gJ3NoYXlzJztcbiAgaWYgKHMuaW5jbHVkZXMoJ2RpY2tpbnNvbicpKSByZXR1cm4gJ2RpY2tpbnNvbic7XG4gIGlmIChzLmluY2x1ZGVzKCd3YXNoaW5ndG9uJykpIHJldHVybiAnd2FzaGluZ3Rvbic7XG4gIGlmIChzLmluY2x1ZGVzKCdmcmFua2xpbicpKSByZXR1cm4gJ2ZyYW5rbGluJztcbiAgaWYgKHMuaW5jbHVkZXMoJ3BhdHJpY2sgaGVucnknKSB8fCBzLmluY2x1ZGVzKCdoZW5yeScpKSByZXR1cm4gJ3BhdHJpY2tfaGVucnknO1xuICBpZiAocy5pbmNsdWRlcygnbWFkaXNvbicpIHx8IHMuaW5jbHVkZXMoJ2hhbWlsdG9uJykgfHwgcy5pbmNsdWRlcygncGF0ZXJzb24nKSB8fCBzLmluY2x1ZGVzKCdzaGVybWFuJykpIHtcbiAgICByZXR1cm4gJ21hZGlzb24nO1xuICB9XG4gIGlmIChzLmluY2x1ZGVzKCdtYWdpc3RyYXRlJykpIHJldHVybiAncm95YWxfbWFnaXN0cmF0ZSc7XG4gIGlmIChzLmluY2x1ZGVzKCdtb3JyaXMnKSB8fCBzLmluY2x1ZGVzKCdsZWUnKSB8fCBzLmluY2x1ZGVzKCdwcmludGVyJykgfHwgcy5pbmNsdWRlcygnY2xlcmsnKSkge1xuICAgIHJldHVybiAnY2l2aWNfc2NyaWJlJztcbiAgfVxuXG4gIHN3aXRjaCAoZXJhSWQpIHtcbiAgICBjYXNlIDE6XG4gICAgICByZXR1cm4gJ3JveWFsX21hZ2lzdHJhdGUnO1xuICAgIGNhc2UgMjpcbiAgICAgIHJldHVybiAnamFtZXN0b3duX3NldHRsZXInO1xuICAgIGNhc2UgMzpcbiAgICAgIHJldHVybiAnbWFzb24nO1xuICAgIGNhc2UgNDpcbiAgICAgIHJldHVybiAnZGlja2luc29uJztcbiAgICBjYXNlIDU6XG4gICAgICByZXR1cm4gJ21hZGlzb24nO1xuICAgIGNhc2UgNjpcbiAgICAgIHJldHVybiAnd2FzaGluZ3Rvbic7XG4gICAgZGVmYXVsdDpcbiAgICAgIHJldHVybiAnY2l2aWNfc2NyaWJlJztcbiAgfVxufVxuXG5pbnRlcmZhY2UgVm9pY2VQcm9maWxlIHtcbiAgcGl0Y2g6IG51bWJlcjtcbiAgcmF0ZTogbnVtYmVyO1xuICBwcmVmZXJBY2NlbnQ6ICdlbi1HQicgfCAnZW4tVVMnO1xuICB0aW1icmU6ICdicmlnaHQnIHwgJ2RlZXAnIHwgJ25ldXRyYWwnO1xufVxuXG5mdW5jdGlvbiBnZXRWb2ljZVByb2ZpbGUoc3BlYWtlciA9ICcnLCBtb29kOiBDaHJvbm9Wb2ljZU1vb2QgPSAnYnJpZWZpbmcnKTogVm9pY2VQcm9maWxlIHtcbiAgY29uc3QgcyA9IHNwZWFrZXIudG9Mb3dlckNhc2UoKTtcbiAgaWYgKHMuaW5jbHVkZXMoJ2Nocm9ubycpKSB7XG4gICAgY29uc3QgcGl0Y2hCeU1vb2Q6IFJlY29yZDxDaHJvbm9Wb2ljZU1vb2QsIG51bWJlcj4gPSB7XG4gICAgICBicmllZmluZzogMS4wNCxcbiAgICAgIGdsaXRjaDogMS4wNyxcbiAgICAgIGNsdWU6IDEuMDUsXG4gICAgICBoYXBweTogMS4wOCxcbiAgICAgIG9vcHM6IDAuOTgsXG4gICAgfTtcbiAgICBjb25zdCByYXRlQnlNb29kOiBSZWNvcmQ8Q2hyb25vVm9pY2VNb29kLCBudW1iZXI+ID0ge1xuICAgICAgYnJpZWZpbmc6IDEuMDIsXG4gICAgICBnbGl0Y2g6IDEuMDQsXG4gICAgICBjbHVlOiAxLjAxLFxuICAgICAgaGFwcHk6IDEuMDMsXG4gICAgICBvb3BzOiAwLjk4LFxuICAgIH07XG4gICAgcmV0dXJuIHtcbiAgICAgIHBpdGNoOiBwaXRjaEJ5TW9vZFttb29kXSA/PyAxLjA0LFxuICAgICAgcmF0ZTogcmF0ZUJ5TW9vZFttb29kXSA/PyAxLjAyLFxuICAgICAgcHJlZmVyQWNjZW50OiAnZW4tVVMnLFxuICAgICAgdGltYnJlOiAnYnJpZ2h0JyxcbiAgICB9O1xuICB9XG4gIGlmIChzLmluY2x1ZGVzKCdraW5nIGpvaG4nKSB8fCBzLmluY2x1ZGVzKCdraW5nIGphbWVzJykpIHtcbiAgICByZXR1cm4geyBwaXRjaDogMC45NSwgcmF0ZTogMC45NiwgcHJlZmVyQWNjZW50OiAnZW4tR0InLCB0aW1icmU6ICdkZWVwJyB9O1xuICB9XG4gIGlmIChzLmluY2x1ZGVzKCdsYW5ndG9uJykgfHwgcy5pbmNsdWRlcygnYXJjaGJpc2hvcCcpIHx8IHMuaW5jbHVkZXMoJ2Jhcm9uJykgfHwgcy5pbmNsdWRlcygnZml0endhbHRlcicpIHx8IHMuaW5jbHVkZXMoJ21hZ2lzdHJhdGUnKSkge1xuICAgIHJldHVybiB7IHBpdGNoOiAwLjk3LCByYXRlOiAwLjk4LCBwcmVmZXJBY2NlbnQ6ICdlbi1HQicsIHRpbWJyZTogJ2RlZXAnIH07XG4gIH1cbiAgaWYgKHMuaW5jbHVkZXMoJ3dhc2hpbmd0b24nKSkge1xuICAgIHJldHVybiB7IHBpdGNoOiAwLjk1LCByYXRlOiAwLjk2LCBwcmVmZXJBY2NlbnQ6ICdlbi1VUycsIHRpbWJyZTogJ2RlZXAnIH07XG4gIH1cbiAgaWYgKHMuaW5jbHVkZXMoJ3BhdHJpY2sgaGVucnknKSB8fCBzLmluY2x1ZGVzKCdoZW5yeScpKSB7XG4gICAgcmV0dXJuIHsgcGl0Y2g6IDAuOTksIHJhdGU6IDEuMDQsIHByZWZlckFjY2VudDogJ2VuLVVTJywgdGltYnJlOiAnZGVlcCcgfTtcbiAgfVxuICBpZiAocy5pbmNsdWRlcygnZnJhbmtsaW4nKSkge1xuICAgIHJldHVybiB7IHBpdGNoOiAwLjk3LCByYXRlOiAwLjk3LCBwcmVmZXJBY2NlbnQ6ICdlbi1VUycsIHRpbWJyZTogJ2RlZXAnIH07XG4gIH1cbiAgaWYgKHMuaW5jbHVkZXMoJ3NoYXlzJykpIHtcbiAgICByZXR1cm4geyBwaXRjaDogMC45NiwgcmF0ZTogMS4wMiwgcHJlZmVyQWNjZW50OiAnZW4tVVMnLCB0aW1icmU6ICdkZWVwJyB9O1xuICB9XG4gIGlmIChzLmluY2x1ZGVzKCdkaWNraW5zb24nKSkge1xuICAgIHJldHVybiB7IHBpdGNoOiAwLjk4LCByYXRlOiAwLjk5LCBwcmVmZXJBY2NlbnQ6ICdlbi1VUycsIHRpbWJyZTogJ2RlZXAnIH07XG4gIH1cbiAgaWYgKHMuaW5jbHVkZXMoJ2NvbG9uaXN0JykgfHwgcy5pbmNsdWRlcygnc2V0dGxlcicpIHx8IHMuaW5jbHVkZXMoJ3ZpcmdpbmlhIGNvbXBhbnknKSkge1xuICAgIHJldHVybiB7IHBpdGNoOiAxLjAzLCByYXRlOiAxLjAxLCBwcmVmZXJBY2NlbnQ6ICdlbi1VUycsIHRpbWJyZTogJ2JyaWdodCcgfTtcbiAgfVxuICBpZiAoXG4gICAgcy5pbmNsdWRlcygnamVmZmVyc29uJykgfHxcbiAgICBzLmluY2x1ZGVzKCdtYXNvbicpIHx8XG4gICAgcy5pbmNsdWRlcygnbWFkaXNvbicpIHx8XG4gICAgcy5pbmNsdWRlcygnaGFtaWx0b24nKSB8fFxuICAgIHMuaW5jbHVkZXMoJ3BhdGVyc29uJykgfHxcbiAgICBzLmluY2x1ZGVzKCdzaGVybWFuJylcbiAgKSB7XG4gICAgcmV0dXJuIHsgcGl0Y2g6IDEuMCwgcmF0ZTogMS4wLCBwcmVmZXJBY2NlbnQ6ICdlbi1VUycsIHRpbWJyZTogJ2RlZXAnIH07XG4gIH1cbiAgcmV0dXJuIHsgcGl0Y2g6IDEuMCwgcmF0ZTogMS4wLCBwcmVmZXJBY2NlbnQ6ICdlbi1VUycsIHRpbWJyZTogJ25ldXRyYWwnIH07XG59XG5cbmNvbnN0IE5PVkVMVFlfVk9JQ0VfVE9LRU5TID0gW1xuICAnZXNwZWFrJyxcbiAgJ2Zlc3RpdmFsJyxcbiAgJ2FsYmVydCcsXG4gICdiYWQgbmV3cycsXG4gICdiYWhoJyxcbiAgJ2JlbGxzJyxcbiAgJ2JvaW5nJyxcbiAgJ2J1YmJsZXMnLFxuICAnY2VsbG9zJyxcbiAgJ2RlcmFuZ2VkJyxcbiAgJ2dvb2QgbmV3cycsXG4gICdoeXN0ZXJpY2FsJyxcbiAgJ2p1bmlvcicsXG4gICdvcmdhbicsXG4gICdzdXBlcnN0YXInLFxuICAndHJpbm9pZHMnLFxuICAnd2hpc3BlcicsXG4gICd3b2JibGUnLFxuICAnemFydm94JyxcbiAgJ2ZyZWQnLFxuICAncmFscGgnLFxuICAna2F0aHknLFxuXTtcblxuY29uc3QgSElHSF9RVUFMSVRZX09TX1ZPSUNFUyA9IFtcbiAgJ3NhbWFudGhhJyxcbiAgJ2RhbmllbCcsXG4gICdhbGV4JyxcbiAgJ2thcmVuJyxcbiAgJ21vaXJhJyxcbiAgJ3Rlc3NhJyxcbiAgJ3NlcmVuYScsXG4gICdvbGl2ZXInLFxuICAnYXJ0aHVyJyxcbiAgJ2phbWllJyxcbiAgJ2Fhcm9uJyxcbiAgJ25pY2t5JyxcbiAgJ2F2YScsXG4gICdhbGxpc29uJyxcbiAgJ3pvZScsXG4gICdldmFuJyxcbiAgJ2FyaWEnLFxuICAnamVubnknLFxuICAnZ3V5JyxcbiAgJ3J5YW4nLFxuICAnc29uaWEnLFxuICAnbGliYnknLFxuXTtcblxuY29uc3QgREVFUF9WT0lDRV9ISU5UUyA9IFtcbiAgJ21hbGUnLFxuICAnZGFuaWVsJyxcbiAgJ2FsZXgnLFxuICAnZ3V5JyxcbiAgJ3J5YW4nLFxuICAnZ2VvcmdlJyxcbiAgJ2FydGh1cicsXG4gICdvbGl2ZXInLFxuICAnYWFyb24nLFxuICAnZXZhbicsXG4gICdkYXZpZCcsXG4gICdtYXJrJyxcbiAgJ2phbWVzJyxcbiAgJ2NocmlzdG9waGVyJyxcbiAgJ2VyaWMnLFxuICAnYW5kcmV3Jyxcbl07XG5cbmNvbnN0IEJSSUdIVF9WT0lDRV9ISU5UUyA9IFtcbiAgJ3NhbWFudGhhJyxcbiAgJ2FyaWEnLFxuICAnamVubnknLFxuICAnYXZhJyxcbiAgJ2FsbGlzb24nLFxuICAnem9lJyxcbiAgJ3NlcmVuYScsXG4gICdrYXJlbicsXG4gICdtb2lyYScsXG4gICdzb25pYScsXG4gICdsaWJieScsXG4gICd6aXJhJyxcbiAgJ2hhemVsJyxcbiAgJ2ZlbWFsZScsXG4gICdnb29nbGUgdXMgZW5nbGlzaCcsXG5dO1xuXG5mdW5jdGlvbiBzY29yZVZvaWNlKHZvaWNlOiBTcGVlY2hTeW50aGVzaXNWb2ljZSwgcHJvZmlsZTogVm9pY2VQcm9maWxlKTogbnVtYmVyIHtcbiAgY29uc3QgbmFtZSA9IHZvaWNlLm5hbWUudG9Mb3dlckNhc2UoKTtcbiAgY29uc3QgbGFuZyA9IHZvaWNlLmxhbmcudG9Mb3dlckNhc2UoKTtcbiAgbGV0IHNjb3JlID0gMDtcblxuICBpZiAoTk9WRUxUWV9WT0lDRV9UT0tFTlMuc29tZSgodG9rKSA9PiBuYW1lLmluY2x1ZGVzKHRvaykpKSB7XG4gICAgcmV0dXJuIC0yMDA7XG4gIH1cblxuICAvLyBTdHJvbmdseSBwcmVmZXIgbmF0dXJhbCAvIG5ldXJhbCAvIGVuaGFuY2VkIC8gR29vZ2xlIC8gY3VyYXRlZCByZWFsaXN0aWMgT1Mgdm9pY2VzXG4gIGlmIChuYW1lLmluY2x1ZGVzKCduYXR1cmFsJykpIHNjb3JlICs9IDYyO1xuICBlbHNlIGlmIChuYW1lLmluY2x1ZGVzKCduZXVyYWwnKSB8fCBuYW1lLmluY2x1ZGVzKCdlbmhhbmNlZCcpIHx8IG5hbWUuaW5jbHVkZXMoJ3ByZW1pdW0nKSkgc2NvcmUgKz0gNTI7XG5cbiAgaWYgKG5hbWUuaW5jbHVkZXMoJ2dvb2dsZScpKSBzY29yZSArPSA0ODtcbiAgaWYgKEhJR0hfUVVBTElUWV9PU19WT0lDRVMuc29tZSgodG9rKSA9PiBuYW1lLmluY2x1ZGVzKHRvaykpKSBzY29yZSArPSA0MjtcbiAgaWYgKG5hbWUuaW5jbHVkZXMoJ21pY3Jvc29mdCcpKSBzY29yZSArPSAyNjtcblxuICAvLyBBY2NlbnQgcHJlZmVyZW5jZVxuICBjb25zdCB0YXJnZXRMYW5nID0gcHJvZmlsZS5wcmVmZXJBY2NlbnQudG9Mb3dlckNhc2UoKTtcbiAgaWYgKGxhbmcgPT09IHRhcmdldExhbmcgfHwgbGFuZy5zdGFydHNXaXRoKGAke3RhcmdldExhbmd9LWApKSB7XG4gICAgc2NvcmUgKz0gMjY7XG4gIH0gZWxzZSBpZiAobGFuZy5zdGFydHNXaXRoKCdlbi11cycpIHx8IGxhbmcuc3RhcnRzV2l0aCgnZW4tZ2InKSkge1xuICAgIHNjb3JlICs9IDEyO1xuICB9IGVsc2UgaWYgKGxhbmcuc3RhcnRzV2l0aCgnZW4nKSkge1xuICAgIHNjb3JlICs9IDY7XG4gIH1cblxuICAvLyBTdWJ0bGUgY2hhcmFjdGVyIHRpbWJyZSBkaXN0aW5jdGlvbiBzbyBoaXN0b3JpY2FsIGZpZ3VyZXMgYW5kIENIUk9OTy05IHNvdW5kIGRpc3RpbmN0XG4gIGlmIChwcm9maWxlLnRpbWJyZSA9PT0gJ2RlZXAnICYmIERFRVBfVk9JQ0VfSElOVFMuc29tZSgodG9rKSA9PiBuYW1lLmluY2x1ZGVzKHRvaykpKSB7XG4gICAgc2NvcmUgKz0gMTI7XG4gIH0gZWxzZSBpZiAocHJvZmlsZS50aW1icmUgPT09ICdicmlnaHQnICYmIEJSSUdIVF9WT0lDRV9ISU5UUy5zb21lKCh0b2spID0+IG5hbWUuaW5jbHVkZXModG9rKSkpIHtcbiAgICBzY29yZSArPSAxMjtcbiAgfVxuXG4gIHJldHVybiBzY29yZTtcbn1cblxuZnVuY3Rpb24gY2xlYW5UZXh0Rm9yU3BlZWNoKHJhdzogc3RyaW5nKTogc3RyaW5nIHtcbiAgcmV0dXJuIHJhd1xuICAgIC5yZXBsYWNlKC88W14+XSo+L2csICcgJylcbiAgICAucmVwbGFjZSgvW1x1MjAyMlx1MjYwNVx1MjcxM1x1MjcxN1x1RDgzRFx1REQyNVx1MjZBMVx1RDgzRFx1RENEQ1x1RDgzRFx1RERGQVx1RkUwRlx1RDgzRFx1REM1MVx1MjZGNVx1RDgzRFx1REQ4Qlx1RkUwRlx1MjZBMFx1RkUwRlx1RDgzQ1x1REZEQlx1RkUwRlx1RDgzRFx1RENGMFx1MjY5Nlx1RkUwRlx1RDgzQ1x1REY5Mlx1RDgzRFx1RERFM1x1RkUwRlx1RDgzRFx1REQ0QVx1RkUwRlx1RDgzQ1x1REYzRVx1RDgzQ1x1REY5Nlx1RkUwRlx1RDgzRFx1RENENlx1MjcwRFx1RkUwRlx1RDgzRFx1REVFMVx1RkUwRlx1MjZFQVx1RDgzQ1x1REZFMVx1RDgzRFx1RENFM1x1RDgzRFx1RENEQVx1RDgzRFx1RENFNlx1RDgzRFx1REQwRFx1MjY5OVx1RkUwRlx1RDgzRFx1RENBQ1x1RDgzRFx1REQwQVx1RDgzRFx1REQwN1x1MjNGMVx1RkUwRlx1RDgzQ1x1REZDNlx1RDgzQ1x1REY4OV0vZywgJyAnKVxuICAgIC5yZXBsYWNlKC9cXHMrL2csICcgJylcbiAgICAudHJpbSgpO1xufVxuXG5leHBvcnQgY2xhc3MgU291bmRFbmdpbmUge1xuICBwcml2YXRlIGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdtOiBIVE1MQXVkaW9FbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbXV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB2b2ljZUVuYWJsZWQgPSB0cnVlO1xuICBwcml2YXRlIHZvbHVtZSA9IDAuNDI7XG4gIHByaXZhdGUgdW5sb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhY3RpdmVTdGluZ2VyQnVzOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFjdGl2ZVN0aW5nZXJOb2RlczogQXVkaW9TY2hlZHVsZWRTb3VyY2VOb2RlW10gPSBbXTtcbiAgcHJpdmF0ZSBub2lzZUJ1ZmZlcjogQXVkaW9CdWZmZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0RmlndXJlU3RpbmdlcjogRmlndXJlU3RpbmdlcklkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY2FjaGVkVm9pY2VzOiBTcGVlY2hTeW50aGVzaXNWb2ljZVtdID0gW107XG4gIHByaXZhdGUgc3BlZWNoVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuaW5pdFZvaWNlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0Vm9pY2VzKCk6IHZvaWQge1xuICAgIGlmICh0eXBlb2Ygd2luZG93ID09PSAndW5kZWZpbmVkJyB8fCAhKCdzcGVlY2hTeW50aGVzaXMnIGluIHdpbmRvdykpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgc3ludGggPSB3aW5kb3cuc3BlZWNoU3ludGhlc2lzO1xuICAgICAgY29uc3QgbG9hZCA9ICgpID0+IHtcbiAgICAgICAgY29uc3QgbGlzdCA9IHN5bnRoLmdldFZvaWNlcygpO1xuICAgICAgICBpZiAobGlzdCAmJiBsaXN0Lmxlbmd0aCA+IDApIHtcbiAgICAgICAgICB0aGlzLmNhY2hlZFZvaWNlcyA9IGxpc3Q7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBsb2FkKCk7XG4gICAgICBpZiAodHlwZW9mIHN5bnRoLmFkZEV2ZW50TGlzdGVuZXIgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgc3ludGguYWRkRXZlbnRMaXN0ZW5lcigndm9pY2VzY2hhbmdlZCcsIGxvYWQpO1xuICAgICAgfSBlbHNlIGlmICgnb252b2ljZXNjaGFuZ2VkJyBpbiBzeW50aCkge1xuICAgICAgICBzeW50aC5vbnZvaWNlc2NoYW5nZWQgPSBsb2FkO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHNwZWVjaFN5bnRoZXNpcyBpbml0aWFsaXphdGlvbiBlcnJvcnNcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBpY2tWb2ljZShwcm9maWxlOiBWb2ljZVByb2ZpbGUpOiBTcGVlY2hTeW50aGVzaXNWb2ljZSB8IG51bGwge1xuICAgIGlmICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiAnc3BlZWNoU3ludGhlc2lzJyBpbiB3aW5kb3cpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IGZyZXNoID0gd2luZG93LnNwZWVjaFN5bnRoZXNpcy5nZXRWb2ljZXMoKTtcbiAgICAgICAgaWYgKGZyZXNoICYmIGZyZXNoLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICB0aGlzLmNhY2hlZFZvaWNlcyA9IGZyZXNoO1xuICAgICAgICB9XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gS2VlcCBjYWNoZWRWb2ljZXMgYXMtaXNcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHRoaXMuY2FjaGVkVm9pY2VzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIG51bGw7XG5cbiAgICBjb25zdCBlbmdsaXNoID0gdGhpcy5jYWNoZWRWb2ljZXMuZmlsdGVyKCh2KSA9PiB2LmxhbmcudG9Mb3dlckNhc2UoKS5zdGFydHNXaXRoKCdlbicpKTtcbiAgICBjb25zdCBwb29sID0gZW5nbGlzaC5sZW5ndGggPiAwID8gZW5nbGlzaCA6IHRoaXMuY2FjaGVkVm9pY2VzO1xuXG4gICAgbGV0IGJlc3Q6IFNwZWVjaFN5bnRoZXNpc1ZvaWNlIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3RTY29yZSA9IC1JbmZpbml0eTtcbiAgICBmb3IgKGNvbnN0IHYgb2YgcG9vbCkge1xuICAgICAgY29uc3Qgc2MgPSBzY29yZVZvaWNlKHYsIHByb2ZpbGUpO1xuICAgICAgaWYgKHNjID4gYmVzdFNjb3JlKSB7XG4gICAgICAgIGJlc3RTY29yZSA9IHNjO1xuICAgICAgICBiZXN0ID0gdjtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3Q7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVkID0gbXV0ZWQ7XG4gICAgaWYgKHRoaXMuYmdtKSB7XG4gICAgICB0aGlzLmJnbS5tdXRlZCA9IG11dGVkO1xuICAgIH1cbiAgICBpZiAobXV0ZWQpIHtcbiAgICAgIHRoaXMuc3RvcFNwZWVjaCgpO1xuICAgICAgdGhpcy5zdG9wRmlndXJlSW50cm8oKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBzZXRWb2ljZUVuYWJsZWQoZW5hYmxlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudm9pY2VFbmFibGVkID0gZW5hYmxlZDtcbiAgICBpZiAoIWVuYWJsZWQpIHtcbiAgICAgIHRoaXMuc3RvcFNwZWVjaCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBpc1ZvaWNlRW5hYmxlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy52b2ljZUVuYWJsZWQ7XG4gIH1cblxuICBwdWJsaWMgZ2V0TGFzdEZpZ3VyZVN0aW5nZXIoKTogRmlndXJlU3RpbmdlcklkIHwgbnVsbCB7XG4gICAgcmV0dXJuIHRoaXMubGFzdEZpZ3VyZVN0aW5nZXI7XG4gIH1cblxuICBwdWJsaWMgc2V0Vm9sdW1lKHZvbDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy52b2x1bWUgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB2b2wpKTtcbiAgICBpZiAodGhpcy5iZ20pIHtcbiAgICAgIHRoaXMuYmdtLnZvbHVtZSA9IHRoaXMudm9sdW1lICogMC4zNjtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0Vm9sdW1lKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMudm9sdW1lO1xuICB9XG5cbiAgLyoqXG4gICAqIENhbmNlbHMgYW55IHF1ZXVlZCBvciBjdXJyZW50bHkgcGxheWluZyBXZWIgU3BlZWNoIEFQSSB2b2ljZW92ZXIuXG4gICAqL1xuICBwdWJsaWMgc3RvcFNwZWVjaCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zcGVlY2hUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnNwZWVjaFRpbWVyKTtcbiAgICAgIHRoaXMuc3BlZWNoVGltZXIgPSBudWxsO1xuICAgIH1cbiAgICBpZiAodHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiYgJ3NwZWVjaFN5bnRoZXNpcycgaW4gd2luZG93KSB7XG4gICAgICB0cnkge1xuICAgICAgICB3aW5kb3cuc3BlZWNoU3ludGhlc2lzLmNhbmNlbCgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZSBicm93c2VyIHNwZWVjaFN5bnRoZXNpcyBjYW5jZWwgZXJyb3JzXG4gICAgICB9XG4gICAgfVxuICAgIGlmICh0aGlzLmJnbSkge1xuICAgICAgdGhpcy5iZ20udm9sdW1lID0gdGhpcy52b2x1bWUgKiAwLjM2O1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiBTcGVha3MgZGlhbG9ndWUgYWxvdWQgdmlhIHRoZSBXZWIgU3BlZWNoIEFQSSB1c2luZyB0aGUgbW9zdCBuYXR1cmFsIGF2YWlsYWJsZSBFbmdsaXNoIHZvaWNlLlxuICAgKiBDYW5jZWxzIGFueSBpbi1wcm9ncmVzcyBsaW5lIGZpcnN0IHNvIHZvaWNlcyBuZXZlciBvdmVybGFwLlxuICAgKi9cbiAgcHVibGljIHNwZWFrKFxuICAgIHRleHQ6IHN0cmluZyxcbiAgICBzcGVha2VyID0gJ0NIUk9OTy05JyxcbiAgICBtb29kOiBDaHJvbm9Wb2ljZU1vb2QgPSAnYnJpZWZpbmcnLFxuICAgIGRlbGF5TXMgPSAwXG4gICk6IHZvaWQge1xuICAgIHRoaXMuc3RvcFNwZWVjaCgpO1xuICAgIGlmICh0aGlzLm11dGVkIHx8ICF0aGlzLnZvaWNlRW5hYmxlZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY2xlYW5lZCA9IGNsZWFuVGV4dEZvclNwZWVjaCh0ZXh0KTtcbiAgICBpZiAoIWNsZWFuZWQpIHJldHVybjtcblxuICAgIGNvbnN0IHByb2ZpbGUgPSBnZXRWb2ljZVByb2ZpbGUoc3BlYWtlciwgbW9vZCk7XG5cbiAgICBjb25zdCBydW5TcGVhayA9ICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm11dGVkIHx8ICF0aGlzLnZvaWNlRW5hYmxlZCkgcmV0dXJuO1xuICAgICAgaWYgKHR5cGVvZiB3aW5kb3cgPT09ICd1bmRlZmluZWQnIHx8ICEoJ3NwZWVjaFN5bnRoZXNpcycgaW4gd2luZG93KSkgcmV0dXJuO1xuXG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBzeW50aCA9IHdpbmRvdy5zcGVlY2hTeW50aGVzaXM7XG4gICAgICAgIHN5bnRoLmNhbmNlbCgpO1xuICAgICAgICBjb25zdCB1dHRlciA9IG5ldyBTcGVlY2hTeW50aGVzaXNVdHRlcmFuY2UoY2xlYW5lZCk7XG4gICAgICAgIHV0dGVyLmxhbmcgPSBwcm9maWxlLnByZWZlckFjY2VudDtcbiAgICAgICAgdXR0ZXIucGl0Y2ggPSBwcm9maWxlLnBpdGNoO1xuICAgICAgICB1dHRlci5yYXRlID0gcHJvZmlsZS5yYXRlO1xuICAgICAgICB1dHRlci52b2x1bWUgPSBNYXRoLm1pbigxLCBNYXRoLm1heCgwLjc4LCB0aGlzLnZvbHVtZSAqIDIuMSkpO1xuXG4gICAgICAgIGNvbnN0IGNob3NlblZvaWNlID0gdGhpcy5waWNrVm9pY2UocHJvZmlsZSk7XG4gICAgICAgIGlmIChjaG9zZW5Wb2ljZSkge1xuICAgICAgICAgIHV0dGVyLnZvaWNlID0gY2hvc2VuVm9pY2U7XG4gICAgICAgICAgaWYgKGNob3NlblZvaWNlLmxhbmcpIHtcbiAgICAgICAgICAgIHV0dGVyLmxhbmcgPSBjaG9zZW5Wb2ljZS5sYW5nO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIER1Y2sgQkdNIGdlbnRseSB3aGlsZSBzcGVha2luZyBzbyB2b2ljZXMgc3RheSBjbGVhciBhbmQgbmF0dXJhbFxuICAgICAgICBpZiAodGhpcy5iZ20pIHtcbiAgICAgICAgICB0aGlzLmJnbS52b2x1bWUgPSB0aGlzLnZvbHVtZSAqIDAuMTQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcmVzdG9yZUJnbSA9ICgpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy5iZ20pIHtcbiAgICAgICAgICAgIHRoaXMuYmdtLnZvbHVtZSA9IHRoaXMudm9sdW1lICogMC4zNjtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG4gICAgICAgIHV0dGVyLm9uZW5kID0gcmVzdG9yZUJnbTtcbiAgICAgICAgdXR0ZXIub25lcnJvciA9IHJlc3RvcmVCZ207XG5cbiAgICAgICAgc3ludGguc3BlYWsodXR0ZXIpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIEdyYWNlZnVsbHkgaWdub3JlIHNwZWVjaCBzeW50aGVzaXMgZXJyb3JzXG4gICAgICB9XG4gICAgfTtcblxuICAgIGlmIChkZWxheU1zID4gMCkge1xuICAgICAgdGhpcy5zcGVlY2hUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdGhpcy5zcGVlY2hUaW1lciA9IG51bGw7XG4gICAgICAgIHJ1blNwZWFrKCk7XG4gICAgICB9LCBkZWxheU1zKTtcbiAgICB9IGVsc2Uge1xuICAgICAgcnVuU3BlYWsoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVubG9ja2VkKSB7XG4gICAgICBpZiAodGhpcy5jdHggJiYgdGhpcy5jdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHRoaXMuY3R4LnJlc3VtZSgpLmNhdGNoKCgpID0+IHt9KTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmJnbSAmJiB0aGlzLmJnbS5wYXVzZWQgJiYgIXRoaXMubXV0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ20ucGxheSgpLmNhdGNoKCgpID0+IHt9KTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnVubG9ja2VkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICB3aW5kb3cuQXVkaW9Db250ZXh0IHx8XG4gICAgICAgICh3aW5kb3cgYXMgdW5rbm93biBhcyB7IHdlYmtpdEF1ZGlvQ29udGV4dDogdHlwZW9mIEF1ZGlvQ29udGV4dCB9KS53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICBpZiAoQXVkaW9DdHgpIHtcbiAgICAgICAgdGhpcy5jdHggPSBuZXcgQXVkaW9DdHgoKTtcbiAgICAgICAgaWYgKHRoaXMuY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICAgIHRoaXMuY3R4LnJlc3VtZSgpLmNhdGNoKCgpID0+IHt9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5jdHggPSBudWxsO1xuICAgIH1cblxuICAgIHRyeSB7XG4gICAgICB0aGlzLmJnbSA9IG5ldyBBdWRpbygnYXNzZXRzL2F1ZGlvL2JnbV9hZHZlbnR1cmUubXAzJyk7XG4gICAgICB0aGlzLmJnbS5sb29wID0gdHJ1ZTtcbiAgICAgIHRoaXMuYmdtLnZvbHVtZSA9IHRoaXMudm9sdW1lICogMC4zNjtcbiAgICAgIHRoaXMuYmdtLm11dGVkID0gdGhpcy5tdXRlZDtcbiAgICAgIHRoaXMuYmdtLnBsYXkoKS5jYXRjaCgoKSA9PiB7XG4gICAgICAgIC8vIEF1dG9wbGF5IHBvbGljeSBtYXkgd2FpdCBmb3IgbmV4dCBjbGlja1xuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmJnbSA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0b25lKFxuICAgIGZyZXE6IG51bWJlcixcbiAgICBkdXJhdGlvbjogbnVtYmVyLFxuICAgIHR5cGU6IE9zY2lsbGF0b3JUeXBlID0gJ3NpbmUnLFxuICAgIGdhaW5QZWFrID0gMC4xMixcbiAgICBkZWxheSA9IDAsXG4gICAgZW5kRnJlcT86IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tdXRlZCB8fCAhdGhpcy5jdHgpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgbm93ID0gdGhpcy5jdHguY3VycmVudFRpbWUgKyBkZWxheTtcbiAgICAgIGNvbnN0IG9zYyA9IHRoaXMuY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSB0aGlzLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyk7XG4gICAgICBpZiAoZW5kRnJlcSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShNYXRoLm1heCgyMCwgZW5kRnJlcSksIG5vdyArIGR1cmF0aW9uKTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHBlYWsgPSBnYWluUGVhayAqIHRoaXMudm9sdW1lO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZShwZWFrLCBub3cgKyAwLjAxNSk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIGR1cmF0aW9uKTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KHRoaXMuY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgZHVyYXRpb24gKyAwLjAyKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBhdWRpbyBzY2hlZHVsaW5nIGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGxheVdhdihwYXRoOiBzdHJpbmcsIGZhbGxiYWNrOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubXV0ZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgYSA9IG5ldyBBdWRpbyhwYXRoKTtcbiAgICAgIGEudm9sdW1lID0gTWF0aC5taW4oMSwgdGhpcy52b2x1bWUgKiAwLjkpO1xuICAgICAgYS5wbGF5KCkuY2F0Y2goKCkgPT4gZmFsbGJhY2soKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICBmYWxsYmFjaygpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5V2F2KCdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsICgpID0+IHtcbiAgICAgIHRoaXMudG9uZSg1NDAsIDAuMDYsICd0cmlhbmdsZScsIDAuMTQsIDAsIDY4MCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVBhcmNobWVudCgpOiB2b2lkIHtcbiAgICB0aGlzLnRvbmUoMjQwLCAwLjA5LCAnc2luZScsIDAuMDgsIDAsIDMyMCk7XG4gICAgdGhpcy50b25lKDQyMCwgMC4wNywgJ3RyaWFuZ2xlJywgMC4wNSwgMC4wMywgNTIwKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VGljayh1cmdlbnQgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMudG9uZSh1cmdlbnQgPyA4ODAgOiA2MjAsIDAuMDQ1LCB1cmdlbnQgPyAnc3F1YXJlJyA6ICd0cmlhbmdsZScsIHVyZ2VudCA/IDAuMDggOiAwLjA1KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q29tYm8oc3RyZWFrOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBiYXNlID0gNTIzLjI1ICogTWF0aC5wb3coMS4wNiwgTWF0aC5taW4oc3RyZWFrLCA2KSk7XG4gICAgdGhpcy50b25lKGJhc2UsIDAuMSwgJ3RyaWFuZ2xlJywgMC4xNCwgMCk7XG4gICAgdGhpcy50b25lKGJhc2UgKiAxLjI1LCAwLjEyLCAndHJpYW5nbGUnLCAwLjE0LCAwLjA2KTtcbiAgICB0aGlzLnRvbmUoYmFzZSAqIDEuNSwgMC4xOCwgJ3NpbmUnLCAwLjE2LCAwLjEyKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VGltZVVwKCk6IHZvaWQge1xuICAgIHRoaXMudG9uZSg0NDAsIDAuMTYsICdzYXd0b290aCcsIDAuMSwgMCwgMzMwKTtcbiAgICB0aGlzLnRvbmUoMzMwLCAwLjI0LCAndHJpYW5nbGUnLCAwLjEyLCAwLjE0LCAyMjApO1xuICB9XG5cbiAgcHVibGljIHBsYXlDb3JyZWN0KCk6IHZvaWQge1xuICAgIHRoaXMucGxheVdhdignYXNzZXRzL2F1ZGlvL3NmeF9jb3JyZWN0LndhdicsICgpID0+IHtcbiAgICAgIHRoaXMudG9uZSg1MjMuMjUsIDAuMTQsICd0cmlhbmdsZScsIDAuMTQsIDApO1xuICAgICAgdGhpcy50b25lKDY1OS4yNSwgMC4xNiwgJ3RyaWFuZ2xlJywgMC4xNCwgMC4wOSk7XG4gICAgICB0aGlzLnRvbmUoNzgzLjk5LCAwLjI4LCAnc2luZScsIDAuMTYsIDAuMTgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlJbmNvcnJlY3QoKTogdm9pZCB7XG4gICAgdGhpcy50b25lKDI0MCwgMC4xNiwgJ3Nhd3Rvb3RoJywgMC4wOSwgMCwgMTkwKTtcbiAgICB0aGlzLnRvbmUoMTg1LCAwLjIyLCAndHJpYW5nbGUnLCAwLjEsIDAuMTEsIDE0NSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURvY0NvbGxlY3RlZCgpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlXYXYoJ2Fzc2V0cy9hdWRpby9zZnhfZG9jLndhdicsICgpID0+IHtcbiAgICAgIGNvbnN0IG5vdGVzID0gWzQ0MCwgNTU0LjM3LCA2NTkuMjUsIDg4MF07XG4gICAgICBub3Rlcy5mb3JFYWNoKChuLCBpKSA9PiB7XG4gICAgICAgIHRoaXMudG9uZShuLCAwLjI0LCAndHJpYW5nbGUnLCAwLjEyLCBpICogMC4wNyk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5QXJ0aWZhY3RGYW5mYXJlKCk6IHZvaWQge1xuICAgIGNvbnN0IGNob3JkID0gWzM5MiwgNDkzLjg4LCA1ODcuMzMsIDc4My45OSwgOTg3Ljc3XTtcbiAgICBjaG9yZC5mb3JFYWNoKChuLCBpKSA9PiB7XG4gICAgICB0aGlzLnRvbmUobiwgMC40MiwgJ3RyaWFuZ2xlJywgMC4xNCwgaSAqIDAuMDkpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlUaW1lV2FycCgpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlXYXYoJ2Fzc2V0cy9hdWRpby9zZnhfd2FycC53YXYnLCAoKSA9PiB7XG4gICAgICB0aGlzLnRvbmUoMTYwLCAwLjksICdzYXd0b290aCcsIDAuMDksIDAsIDcyMCk7XG4gICAgICB0aGlzLnRvbmUoMzIwLCAwLjg1LCAnc2luZScsIDAuMTIsIDAuMDUsIDExODApO1xuICAgICAgdGhpcy50b25lKDk4MCwgMC40NSwgJ3RyaWFuZ2xlJywgMC4xLCAwLjcyLCAyNDApO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlWaWN0b3J5KCk6IHZvaWQge1xuICAgIGNvbnN0IGZhbmZhcmUgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41LCA3ODMuOTksIDEwNDYuNV07XG4gICAgY29uc3QgZGVsYXlzID0gWzAsIDAuMTIsIDAuMjQsIDAuMzYsIDAuNTYsIDAuNzJdO1xuICAgIGZhbmZhcmUuZm9yRWFjaCgobiwgaSkgPT4ge1xuICAgICAgdGhpcy50b25lKG4sIGkgPT09IDUgPyAwLjcgOiAwLjIyLCAndHJpYW5nbGUnLCAwLjE1LCBkZWxheXNbaV0pO1xuICAgIH0pO1xuICB9XG5cbiAgLyoqXG4gICAqIENlbGVicmF0b3J5IGZhbmZhcmUgcGxheWVkIHdoZW4gYSBTcGVlZCBUcml2aWEgQmxpdHogcm91bmQgaXMgd29uLlxuICAgKiBSZXNwZWN0cyBtdXRlIGFuZCB2b2x1bWUgc2V0dGluZ3MgYW5kIGNhbmNlbHMgY2xlYW5seSBpZiBtdXRlZC5cbiAgICovXG4gIHB1YmxpYyBwbGF5VHJpdmlhVmljdG9yeShpc1BlcmZlY3QgPSBmYWxzZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLm11dGVkKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLmN0eCkge1xuICAgICAgdGhpcy51bmxvY2soKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmN0eCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLmN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRoaXMuY3R4LnJlc3VtZSgpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9XG5cbiAgICBjb25zdCBidXMgPSB0aGlzLmNyZWF0ZVN0aW5nZXJCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuXG4gICAgLy8gQnJpZ2h0IGJyYXNzeSArIHNwYXJrbGluZyBjaGltZSBhcmNhZGUtaGlzdG9yaWNhbCBjZWxlYnJhdGlvblxuICAgIGNvbnN0IG5vdGVzID0gaXNQZXJmZWN0XG4gICAgICA/IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjUsIDEzMTguNTEsIDE1NjcuOThdXG4gICAgICA6IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjVdO1xuICAgIGNvbnN0IHRpbWVzID0gaXNQZXJmZWN0XG4gICAgICA/IFswLCAwLjA4LCAwLjE2LCAwLjI1LCAwLjM1LCAwLjQ2XVxuICAgICAgOiBbMCwgMC4wOSwgMC4xOCwgMC4yOV07XG5cbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGlzTGFzdCA9IGlkeCA9PT0gbm90ZXMubGVuZ3RoIC0gMTtcbiAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCBmcmVxLCBpc0xhc3QgPyAwLjU4IDogMC4xOCwgJ3RyaWFuZ2xlJywgMC4xNywgdGltZXNbaWR4XSk7XG4gICAgICB0aGlzLnN0aW5nZXJUb25lKGJ1cywgZnJlcSAqIDAuNSwgaXNMYXN0ID8gMC41MiA6IDAuMTUsICdzYXd0b290aCcsIDAuMDYsIHRpbWVzW2lkeF0sIHVuZGVmaW5lZCwgMTYwMCk7XG4gICAgICBpZiAoaXNMYXN0IHx8IGlkeCA9PT0gbm90ZXMubGVuZ3RoIC0gMikge1xuICAgICAgICB0aGlzLnN0aW5nZXJCZWxsKGJ1cywgZnJlcSwgMC42NSwgMC4wOSwgdGltZXNbaWR4XSArIDAuMDEpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gU3VidGxlIGNlbGVicmF0b3J5IGNvbmZldHRpIHBvcCBub2lzZSBidXJzdFxuICAgIHRoaXMuc3Rpbmdlck5vaXNlKGJ1cywgMC4wOCwgMC4wOSwgMC4wMiwgJ2JhbmRwYXNzJywgMjQwMCwgMS40LCA0ODAwKTtcbiAgICBpZiAoaXNQZXJmZWN0KSB7XG4gICAgICB0aGlzLnN0aW5nZXJOb2lzZShidXMsIDAuMDksIDAuMDgsIDAuMjgsICdoaWdocGFzcycsIDMyMDAsIDEuMiwgNjAwMCk7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIEltbWVkaWF0ZWx5IHN0b3BzIGFuZCBmYWRlcyBvdXQgYW55IGN1cnJlbnRseSBwbGF5aW5nIGZpZ3VyZSBpbnRybyBzdGluZ2VyLlxuICAgKi9cbiAgcHVibGljIHN0b3BGaWd1cmVJbnRybygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVTdGluZ2VyQnVzICYmIHRoaXMuY3R4KSB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBub3cgPSB0aGlzLmN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgdGhpcy5hY3RpdmVTdGluZ2VyQnVzLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzKG5vdyk7XG4gICAgICAgIHRoaXMuYWN0aXZlU3RpbmdlckJ1cy5nYWluLnNldFRhcmdldEF0VGltZSgwLjAwMDEsIG5vdywgMC4wMTUpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZSBjbGVhbnVwIGVycm9yc1xuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5hY3RpdmVTdGluZ2VyTm9kZXMpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIG5vZGUuc3RvcCgpO1xuICAgICAgICBub2RlLmRpc2Nvbm5lY3QoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBBbHJlYWR5IHN0b3BwZWRcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5hY3RpdmVTdGluZ2VyTm9kZXMgPSBbXTtcbiAgICB0aGlzLmFjdGl2ZVN0aW5nZXJCdXMgPSBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXROb2lzZUJ1ZmZlcigpOiBBdWRpb0J1ZmZlciB8IG51bGwge1xuICAgIGlmICghdGhpcy5jdHgpIHJldHVybiBudWxsO1xuICAgIGlmICh0aGlzLm5vaXNlQnVmZmVyKSByZXR1cm4gdGhpcy5ub2lzZUJ1ZmZlcjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgbGVuZ3RoID0gTWF0aC5mbG9vcih0aGlzLmN0eC5zYW1wbGVSYXRlICogMC41KTtcbiAgICAgIGNvbnN0IGJ1ZiA9IHRoaXMuY3R4LmNyZWF0ZUJ1ZmZlcigxLCBsZW5ndGgsIHRoaXMuY3R4LnNhbXBsZVJhdGUpO1xuICAgICAgY29uc3QgZGF0YSA9IGJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgICAgZGF0YVtpXSA9IE1hdGgucmFuZG9tKCkgKiAyIC0gMTtcbiAgICAgIH1cbiAgICAgIHRoaXMubm9pc2VCdWZmZXIgPSBidWY7XG4gICAgICByZXR1cm4gYnVmO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVTdGluZ2VyQnVzKCk6IEdhaW5Ob2RlIHwgbnVsbCB7XG4gICAgaWYgKCF0aGlzLmN0eCB8fCB0aGlzLm11dGVkKSByZXR1cm4gbnVsbDtcbiAgICB0aGlzLnN0b3BGaWd1cmVJbnRybygpO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBidXMgPSB0aGlzLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBidXMuZ2Fpbi5zZXRWYWx1ZUF0VGltZShNYXRoLm1heCgwLjAxLCB0aGlzLnZvbHVtZSksIHRoaXMuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIGJ1cy5jb25uZWN0KHRoaXMuY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHRoaXMuYWN0aXZlU3RpbmdlckJ1cyA9IGJ1cztcbiAgICAgIHJldHVybiBidXM7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0aW5nZXJUb25lKFxuICAgIGJ1czogR2Fpbk5vZGUsXG4gICAgZnJlcTogbnVtYmVyLFxuICAgIGR1cmF0aW9uOiBudW1iZXIsXG4gICAgdHlwZTogT3NjaWxsYXRvclR5cGUsXG4gICAgZ2FpblBlYWs6IG51bWJlcixcbiAgICBkZWxheTogbnVtYmVyLFxuICAgIGVuZEZyZXE/OiBudW1iZXIsXG4gICAgbG93cGFzc0h6PzogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jdHgpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgbm93ID0gdGhpcy5jdHguY3VycmVudFRpbWUgKyBkZWxheTtcbiAgICAgIGNvbnN0IG9zYyA9IHRoaXMuY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGVudiA9IHRoaXMuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gdHlwZTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoTWF0aC5tYXgoMzAsIGZyZXEpLCBub3cpO1xuICAgICAgaWYgKGVuZEZyZXEgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoTWF0aC5tYXgoMzAsIGVuZEZyZXEpLCBub3cgKyBkdXJhdGlvbik7XG4gICAgICB9XG5cbiAgICAgIGVudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICAgIGVudi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKGdhaW5QZWFrLCBub3cgKyBNYXRoLm1pbigwLjAxOCwgZHVyYXRpb24gKiAwLjI1KSk7XG4gICAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgZHVyYXRpb24pO1xuXG4gICAgICBpZiAobG93cGFzc0h6KSB7XG4gICAgICAgIGNvbnN0IGZpbHRlciA9IHRoaXMuY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShsb3dwYXNzSHosIG5vdyk7XG4gICAgICAgIG9zYy5jb25uZWN0KGZpbHRlcik7XG4gICAgICAgIGZpbHRlci5jb25uZWN0KGVudik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBvc2MuY29ubmVjdChlbnYpO1xuICAgICAgfVxuXG4gICAgICBlbnYuY29ubmVjdChidXMpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyBkdXJhdGlvbiArIDAuMDMpO1xuICAgICAgdGhpcy5hY3RpdmVTdGluZ2VyTm9kZXMucHVzaChvc2MpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIFdlYkF1ZGlvIHNjaGVkdWxpbmcgZXJyb3JzXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGluZ2VyQmVsbChcbiAgICBidXM6IEdhaW5Ob2RlLFxuICAgIGJhc2VGcmVxOiBudW1iZXIsXG4gICAgZHVyYXRpb246IG51bWJlcixcbiAgICBnYWluUGVhazogbnVtYmVyLFxuICAgIGRlbGF5OiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgLy8gQ2xhc3NpYyByZXNvbmFudCBiZWxsIHBhcnRpYWwgcmF0aW9zXG4gICAgY29uc3QgcGFydGlhbHM6IFtudW1iZXIsIG51bWJlciwgbnVtYmVyXVtdID0gW1xuICAgICAgWzEuMCwgMS4wLCBkdXJhdGlvbl0sXG4gICAgICBbMi4wLCAwLjQyLCBkdXJhdGlvbiAqIDAuNzJdLFxuICAgICAgWzIuNzU2LCAwLjI0LCBkdXJhdGlvbiAqIDAuNTVdLFxuICAgICAgWzQuMDcsIDAuMTIsIGR1cmF0aW9uICogMC4zNV0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFtyYXRpbywgYW1wLCBkdXJdIG9mIHBhcnRpYWxzKSB7XG4gICAgICB0aGlzLnN0aW5nZXJUb25lKGJ1cywgYmFzZUZyZXEgKiByYXRpbywgZHVyLCAnc2luZScsIGdhaW5QZWFrICogYW1wLCBkZWxheSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGluZ2VyUGx1Y2soXG4gICAgYnVzOiBHYWluTm9kZSxcbiAgICBmcmVxOiBudW1iZXIsXG4gICAgZHVyYXRpb246IG51bWJlcixcbiAgICBnYWluUGVhazogbnVtYmVyLFxuICAgIGRlbGF5OiBudW1iZXIsXG4gICAgYnJpZ2h0bmVzcyA9IDMyMDBcbiAgKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmN0eCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBub3cgPSB0aGlzLmN0eC5jdXJyZW50VGltZSArIGRlbGF5O1xuICAgICAgY29uc3Qgb3NjID0gdGhpcy5jdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZmlsdGVyID0gdGhpcy5jdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBjb25zdCBlbnYgPSB0aGlzLmN0eC5jcmVhdGVHYWluKCk7XG5cbiAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgbm93KTtcblxuICAgICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGJyaWdodG5lc3MsIG5vdyk7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoTWF0aC5tYXgoMzIwLCBmcmVxICogMS40KSwgbm93ICsgZHVyYXRpb24pO1xuICAgICAgZmlsdGVyLlEuc2V0VmFsdWVBdFRpbWUoMS41LCBub3cpO1xuXG4gICAgICBlbnYuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG4gICAgICBlbnYuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZShnYWluUGVhaywgbm93ICsgMC4wMDYpO1xuICAgICAgZW52LmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIGR1cmF0aW9uKTtcblxuICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIGZpbHRlci5jb25uZWN0KGVudik7XG4gICAgICBlbnYuY29ubmVjdChidXMpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyBkdXJhdGlvbiArIDAuMDI1KTtcbiAgICAgIHRoaXMuYWN0aXZlU3Rpbmdlck5vZGVzLnB1c2gob3NjKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBXZWJBdWRpbyBzY2hlZHVsaW5nIGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Rpbmdlck5vaXNlKFxuICAgIGJ1czogR2Fpbk5vZGUsXG4gICAgZHVyYXRpb246IG51bWJlcixcbiAgICBnYWluUGVhazogbnVtYmVyLFxuICAgIGRlbGF5OiBudW1iZXIsXG4gICAgZmlsdGVyVHlwZTogQmlxdWFkRmlsdGVyVHlwZSxcbiAgICBmaWx0ZXJGcmVxOiBudW1iZXIsXG4gICAgcSA9IDEuNSxcbiAgICBlbmRGcmVxPzogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jdHgpIHJldHVybjtcbiAgICBjb25zdCBidWYgPSB0aGlzLmdldE5vaXNlQnVmZmVyKCk7XG4gICAgaWYgKCFidWYpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgbm93ID0gdGhpcy5jdHguY3VycmVudFRpbWUgKyBkZWxheTtcbiAgICAgIGNvbnN0IHNyYyA9IHRoaXMuY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgc3JjLmJ1ZmZlciA9IGJ1ZjtcblxuICAgICAgY29uc3QgZmlsdGVyID0gdGhpcy5jdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBmaWx0ZXIudHlwZSA9IGZpbHRlclR5cGU7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZpbHRlckZyZXEsIG5vdyk7XG4gICAgICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZShxLCBub3cpO1xuICAgICAgaWYgKGVuZEZyZXEgIT09IHVuZGVmaW5lZCkge1xuICAgICAgICBmaWx0ZXIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoTWF0aC5tYXgoODAsIGVuZEZyZXEpLCBub3cgKyBkdXJhdGlvbik7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGVudiA9IHRoaXMuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGVudi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICAgIGVudi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKGdhaW5QZWFrLCBub3cgKyBNYXRoLm1pbigwLjAwOCwgZHVyYXRpb24gKiAwLjI1KSk7XG4gICAgICBlbnYuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgZHVyYXRpb24pO1xuXG4gICAgICBzcmMuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgZmlsdGVyLmNvbm5lY3QoZW52KTtcbiAgICAgIGVudi5jb25uZWN0KGJ1cyk7XG4gICAgICBzcmMuc3RhcnQobm93KTtcbiAgICAgIHNyYy5zdG9wKG5vdyArIGR1cmF0aW9uICsgMC4wMik7XG4gICAgICB0aGlzLmFjdGl2ZVN0aW5nZXJOb2Rlcy5wdXNoKHNyYyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgV2ViQXVkaW8gc2NoZWR1bGluZyBlcnJvcnNcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogUGxheXMgYSBkaXN0aW5jdGl2ZSwgcGVyaW9kLWFwcHJvcHJpYXRlIGludHJvZHVjdG9yeSBjaGltZSBmb3IgYSBoaXN0b3JpY2FsIGZpZ3VyZSBvciBDSFJPTk8tOS5cbiAgICovXG4gIHB1YmxpYyBwbGF5RmlndXJlSW50cm8oc3BlYWtlck5hbWU6IHN0cmluZywgZXJhSWQ/OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IGlkID0gcmVzb2x2ZUZpZ3VyZVN0aW5nZXIoc3BlYWtlck5hbWUsIGVyYUlkKTtcbiAgICB0aGlzLmxhc3RGaWd1cmVTdGluZ2VyID0gaWQ7XG5cbiAgICBpZiAodGhpcy5tdXRlZCkgcmV0dXJuIDA7XG4gICAgaWYgKCF0aGlzLmN0eCkge1xuICAgICAgdGhpcy51bmxvY2soKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmN0eCkgcmV0dXJuIDA7XG4gICAgaWYgKHRoaXMuY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdGhpcy5jdHgucmVzdW1lKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH1cblxuICAgIGNvbnN0IGJ1cyA9IHRoaXMuY3JlYXRlU3RpbmdlckJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm4gMDtcblxuICAgIHN3aXRjaCAoaWQpIHtcbiAgICAgIGNhc2UgJ2Nocm9ubyc6IHtcbiAgICAgICAgLy8gR2VudGxlLCB3YXJtIGNyeXN0YWxsaW5lIGNoaW1lIChHNSAtPiBCNSAtPiBENilcbiAgICAgICAgdGhpcy5zdGluZ2VyQmVsbChidXMsIDc4My45OSwgMC4zNCwgMC4wOSwgMC4wKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyQmVsbChidXMsIDk4Ny43NywgMC4zNiwgMC4wOSwgMC4wOSk7XG4gICAgICAgIHRoaXMuc3RpbmdlckJlbGwoYnVzLCAxMTc0LjY2LCAwLjQ0LCAwLjEsIDAuMTgpO1xuICAgICAgICByZXR1cm4gMzYwO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdraW5nX2pvaG4nOiB7XG4gICAgICAgIC8vIFJveWFsIG1lZGlldmFsIGJyYXNzIGhvcm4gZmFuZmFyZSArIGtldHRsZSBkcnVtIHRodW1wIChENCAtPiBBNCAtPiBENSlcbiAgICAgICAgdGhpcy5zdGluZ2VyVG9uZShidXMsIDk4LCAwLjE2LCAnc2luZScsIDAuMjQsIDAsIDY4KTtcbiAgICAgICAgdGhpcy5zdGluZ2VyTm9pc2UoYnVzLCAwLjA1LCAwLjA4LCAwLCAnbG93cGFzcycsIDM2MCwgMS4wKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyVG9uZShidXMsIDI5My42NiwgMC4xNiwgJ3Nhd3Rvb3RoJywgMC4xMSwgMC4wMiwgdW5kZWZpbmVkLCAxMzUwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyVG9uZShidXMsIDI5My42NiwgMC4xNiwgJ3RyaWFuZ2xlJywgMC4xMywgMC4wMik7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCA0NDAuMCwgMC4xNiwgJ3Nhd3Rvb3RoJywgMC4xMSwgMC4xNiwgdW5kZWZpbmVkLCAxNTUwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyVG9uZShidXMsIDQ0MC4wLCAwLjE2LCAndHJpYW5nbGUnLCAwLjEzLCAwLjE2KTtcbiAgICAgICAgdGhpcy5zdGluZ2VyVG9uZShidXMsIDU4Ny4zMywgMC40MiwgJ3Nhd3Rvb3RoJywgMC4xMiwgMC4zMCwgdW5kZWZpbmVkLCAxODUwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyVG9uZShidXMsIDU4Ny4zMywgMC40NCwgJ3RyaWFuZ2xlJywgMC4xNSwgMC4zMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlckJlbGwoYnVzLCA1ODcuMzMsIDAuNDgsIDAuMDYsIDAuMzIpO1xuICAgICAgICByZXR1cm4gNTYwO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdsYW5ndG9uJzoge1xuICAgICAgICAvLyBTZXJlbmUgY2F0aGVkcmFsIGNsb2lzdGVyIGNoaW1lcyAoRTQgLT4gQjQgLT4gRTUpXG4gICAgICAgIHRoaXMuc3RpbmdlckJlbGwoYnVzLCAzMjkuNjMsIDAuNTUsIDAuMTQsIDAuMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlckJlbGwoYnVzLCA0OTMuODgsIDAuNTAsIDAuMTIsIDAuMTUpO1xuICAgICAgICB0aGlzLnN0aW5nZXJCZWxsKGJ1cywgNjU5LjI1LCAwLjYyLCAwLjEzLCAwLjMwKTtcbiAgICAgICAgcmV0dXJuIDUyMDtcbiAgICAgIH1cblxuICAgICAgY2FzZSAnZml0endhbHRlcic6IHtcbiAgICAgICAgLy8gQXJtb3JlZCBzaGllbGQgY2xpbmsgKyBib2xkIG1lZGlldmFsIGJhcm9uIGhvcm4gKEczIC0+IEM0IC0+IEc0KVxuICAgICAgICB0aGlzLnN0aW5nZXJOb2lzZShidXMsIDAuMDQ1LCAwLjE0LCAwLjAsICdiYW5kcGFzcycsIDQyMDAsIDMuMiwgMjYwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlckJlbGwoYnVzLCAxMTgwLCAwLjE2LCAwLjA5LCAwLjApO1xuICAgICAgICB0aGlzLnN0aW5nZXJUb25lKGJ1cywgMTk2LjAsIDAuMTYsICdzYXd0b290aCcsIDAuMTEsIDAuMDksIHVuZGVmaW5lZCwgMTEwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCAyNjEuNjMsIDAuMTYsICdzYXd0b290aCcsIDAuMTIsIDAuMjIsIHVuZGVmaW5lZCwgMTMwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCAzOTIuMCwgMC4zNiwgJ3Nhd3Rvb3RoJywgMC4xMywgMC4zNCwgdW5kZWZpbmVkLCAxNjAwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyVG9uZShidXMsIDM5Mi4wLCAwLjM4LCAndHJpYW5nbGUnLCAwLjEzLCAwLjM0KTtcbiAgICAgICAgcmV0dXJuIDU0MDtcbiAgICAgIH1cblxuICAgICAgY2FzZSAna2luZ19qYW1lcyc6IHtcbiAgICAgICAgLy8gSmFjb2JlYW4gY291cnQgbHV0ZSBhcnBlZ2dpbyArIGRpZ25pZmllZCByb3lhbCBjaGltZSAoRzMgKyBHNC1CNC1ENS1HNSlcbiAgICAgICAgdGhpcy5zdGluZ2VyUGx1Y2soYnVzLCAxOTYuMCwgMC40OCwgMC4xNiwgMC4wLCAxNDAwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyUGx1Y2soYnVzLCAzOTIuMCwgMC4zMiwgMC4xNCwgMC4wNCwgMjQwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclBsdWNrKGJ1cywgNDkzLjg4LCAwLjMyLCAwLjE0LCAwLjEzLCAyNjAwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyUGx1Y2soYnVzLCA1ODcuMzMsIDAuMzQsIDAuMTQsIDAuMjIsIDI5MDApO1xuICAgICAgICB0aGlzLnN0aW5nZXJQbHVjayhidXMsIDc4My45OSwgMC40NCwgMC4xNCwgMC4zMSwgMzIwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlckJlbGwoYnVzLCA3ODMuOTksIDAuNDUsIDAuMDcsIDAuMzIpO1xuICAgICAgICByZXR1cm4gNTQwO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdqYW1lc3Rvd25fc2V0dGxlcic6IHtcbiAgICAgICAgLy8gTmF1dGljYWwgYnJhc3Mgc2hpcCdzIGJlbGwgZG91YmxlLXN0cmlrZSAoXCJkaW5nLWRpbmchXCIpICsgaGFyYm9yIGJyZWV6ZSBzaGltbWVyXG4gICAgICAgIHRoaXMuc3Rpbmdlck5vaXNlKGJ1cywgMC4yOCwgMC4wNDUsIDAuMCwgJ2JhbmRwYXNzJywgOTAwLCAwLjksIDE1MDApO1xuICAgICAgICB0aGlzLnN0aW5nZXJCZWxsKGJ1cywgNzQwLjAsIDAuNDIsIDAuMTYsIDAuMDIpO1xuICAgICAgICB0aGlzLnN0aW5nZXJCZWxsKGJ1cywgNzQwLjAsIDAuNTYsIDAuMTgsIDAuMjIpO1xuICAgICAgICB0aGlzLnN0aW5nZXJUb25lKGJ1cywgNTU0LjM3LCAwLjM0LCAnc2luZScsIDAuMDYsIDAuMjUpO1xuICAgICAgICByZXR1cm4gNTIwO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdtYXNvbic6IHtcbiAgICAgICAgLy8gQ3Jpc3AgcXVpbGwtb24tcGFyY2htZW50IHNjcmF0Y2ggKyByZWZpbmVkIFZpcmdpbmlhbiBoYXJwc2ljaG9yZCAoQTQtQyM1LUU1LUE1KVxuICAgICAgICB0aGlzLnN0aW5nZXJOb2lzZShidXMsIDAuMDksIDAuMTEsIDAuMCwgJ2JhbmRwYXNzJywgMjgwMCwgMi4yLCA0MjAwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyUGx1Y2soYnVzLCA0NDAuMCwgMC4yOCwgMC4xNCwgMC4wOSwgMzYwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclBsdWNrKGJ1cywgNTU0LjM3LCAwLjI4LCAwLjE0LCAwLjE3LCAzODAwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyUGx1Y2soYnVzLCA2NTkuMjUsIDAuMzAsIDAuMTQsIDAuMjUsIDQwMDApO1xuICAgICAgICB0aGlzLnN0aW5nZXJQbHVjayhidXMsIDg4MC4wLCAwLjQwLCAwLjE1LCAwLjMzLCA0MjAwKTtcbiAgICAgICAgcmV0dXJuIDU0MDtcbiAgICAgIH1cblxuICAgICAgY2FzZSAnamVmZmVyc29uJzoge1xuICAgICAgICAvLyBNb250aWNlbGxvIHZpb2xpbiBkb3VibGUtc3RvcCBzd2VsbCArIHNwYXJrbGluZyBoYXJwc2ljaG9yZCBmbG91cmlzaFxuICAgICAgICB0aGlzLnN0aW5nZXJUb25lKGJ1cywgMjkzLjY2LCAwLjQyLCAnc2F3dG9vdGgnLCAwLjA4LCAwLjAsIDI5NC41LCAxNjAwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyVG9uZShidXMsIDQ0MC4wLCAwLjQyLCAndHJpYW5nbGUnLCAwLjEyLCAwLjAyLCA1ODcuMzMpO1xuICAgICAgICB0aGlzLnN0aW5nZXJQbHVjayhidXMsIDU4Ny4zMywgMC4yOCwgMC4xMywgMC4xNCwgMzgwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclBsdWNrKGJ1cywgNzM5Ljk5LCAwLjMyLCAwLjEzLCAwLjI0LCA0MTAwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyUGx1Y2soYnVzLCA4ODAuMCwgMC40MiwgMC4xNCwgMC4zNCwgNDQwMCk7XG4gICAgICAgIHJldHVybiA1NjA7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ3NoYXlzJzoge1xuICAgICAgICAvLyBGcm9udGllciBtaWxpdGlhIHNuYXJlIGRydW1yb2xsICsgcmVzb2x1dGUgZmlmZSBwaWNrdXBcbiAgICAgICAgY29uc3Qgcm9sbFRpbWVzID0gWzAuMCwgMC4wNjUsIDAuMTMsIDAuMTk1XTtcbiAgICAgICAgcm9sbFRpbWVzLmZvckVhY2goKHQsIGlkeCkgPT4ge1xuICAgICAgICAgIHRoaXMuc3Rpbmdlck5vaXNlKGJ1cywgMC4wNCwgaWR4ID09PSAzID8gMC4xNiA6IDAuMTEsIHQsICdiYW5kcGFzcycsIDE4MDAsIDEuOCk7XG4gICAgICAgICAgdGhpcy5zdGluZ2VyVG9uZShidXMsIDE3NSwgMC4wNCwgJ3RyaWFuZ2xlJywgMC4wOSwgdCwgMTI1KTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCA1ODcuMzMsIDAuMTMsICdzaW5lJywgMC4xNCwgMC4yNCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCA2OTguNDYsIDAuMTQsICdzaW5lJywgMC4xNCwgMC4zNCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCA4ODAuMCwgMC4yOCwgJ3NpbmUnLCAwLjE1LCAwLjQ0KTtcbiAgICAgICAgcmV0dXJuIDU2MDtcbiAgICAgIH1cblxuICAgICAgY2FzZSAnZGlja2luc29uJzoge1xuICAgICAgICAvLyBXb29kZW4gZGVzayBrbm9jayArIHVyZ2VudCBwYXJsaWFtZW50YXJ5IGRpc3BhdGNoIGNoaW1lIChDNCAtPiBFYjQgLT4gRzQgLT4gQzUpXG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCAxNDUsIDAuMDgsICdzaW5lJywgMC4yMiwgMC4wLCA3Mik7XG4gICAgICAgIHRoaXMuc3Rpbmdlck5vaXNlKGJ1cywgMC4wMywgMC4xMCwgMC4wLCAnYmFuZHBhc3MnLCA3NTAsIDIuMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlckJlbGwoYnVzLCAyNjEuNjMsIDAuMzAsIDAuMTEsIDAuMDgpO1xuICAgICAgICB0aGlzLnN0aW5nZXJCZWxsKGJ1cywgMzExLjEzLCAwLjMwLCAwLjExLCAwLjE4KTtcbiAgICAgICAgdGhpcy5zdGluZ2VyQmVsbChidXMsIDM5Mi4wLCAwLjM0LCAwLjEyLCAwLjI4KTtcbiAgICAgICAgdGhpcy5zdGluZ2VyQmVsbChidXMsIDUyMy4yNSwgMC40MiwgMC4xMywgMC4zNyk7XG4gICAgICAgIHJldHVybiA1NDA7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ3dhc2hpbmd0b24nOiB7XG4gICAgICAgIC8vIFByZXNpZGVudGlhbCBmaWVsZCBkcnVtIGRvdWJsZS10YXAgKyBub2JsZSBicmFzcy9maWZlIGNhZGVuY2UgKEJiMyAtPiBGNCAtPiBCYjQgLT4gRDUpXG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCAxMTgsIDAuMDksICdzaW5lJywgMC4yMiwgMC4wLCA3NSk7XG4gICAgICAgIHRoaXMuc3Rpbmdlck5vaXNlKGJ1cywgMC4wNDUsIDAuMTIsIDAuMCwgJ2JhbmRwYXNzJywgMTQwMCwgMS41KTtcbiAgICAgICAgdGhpcy5zdGluZ2VyVG9uZShidXMsIDExOCwgMC4wOSwgJ3NpbmUnLCAwLjIyLCAwLjEwLCA3NSk7XG4gICAgICAgIHRoaXMuc3Rpbmdlck5vaXNlKGJ1cywgMC4wNDUsIDAuMTMsIDAuMTAsICdiYW5kcGFzcycsIDE1MDAsIDEuNSk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCAyMzMuMDgsIDAuMTQsICdzYXd0b290aCcsIDAuMTAsIDAuMTcsIHVuZGVmaW5lZCwgMTMwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCAzNDkuMjMsIDAuMTQsICdzYXd0b290aCcsIDAuMTEsIDAuMjcsIHVuZGVmaW5lZCwgMTU1MCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCA0NjYuMTYsIDAuMTYsICd0cmlhbmdsZScsIDAuMTQsIDAuMzcpO1xuICAgICAgICB0aGlzLnN0aW5nZXJUb25lKGJ1cywgNTg3LjMzLCAwLjM2LCAndHJpYW5nbGUnLCAwLjE2LCAwLjQ2KTtcbiAgICAgICAgdGhpcy5zdGluZ2VyQmVsbChidXMsIDU4Ny4zMywgMC40MCwgMC4wNywgMC40Nik7XG4gICAgICAgIHJldHVybiA2MDA7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ2ZyYW5rbGluJzoge1xuICAgICAgICAvLyBCZW4gRnJhbmtsaW4ncyBHbGFzcyBBcm1vbmljYTogZXRoZXJlYWwgY3J5c3RhbC1nbGFzcyBzaGltbWVyaW5nIGFycGVnZ2lvXG4gICAgICAgIGNvbnN0IGdsYXNzTm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgOTg3Ljc3LCAxMDQ2LjVdO1xuICAgICAgICBnbGFzc05vdGVzLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgICAgIGNvbnN0IHQgPSBpZHggKiAwLjA3NTtcbiAgICAgICAgICB0aGlzLnN0aW5nZXJUb25lKGJ1cywgZiwgMC40NiwgJ3NpbmUnLCAwLjEyLCB0KTtcbiAgICAgICAgICB0aGlzLnN0aW5nZXJUb25lKGJ1cywgZiAqIDIuMCwgMC4zMCwgJ3NpbmUnLCAwLjA0LCB0ICsgMC4wMSk7XG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gNTYwO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdwYXRyaWNrX2hlbnJ5Jzoge1xuICAgICAgICAvLyBGaWVyeSBvcmF0b3IncyBkb3VibGUgZ2F2ZWwgc3RyaWtlICsgZHJhbWF0aWMgcmlzaW5nIGJyYXNzIGNhbGwgKEU0IC0+IEcjNCAtPiBCNCAtPiBFNSlcbiAgICAgICAgdGhpcy5zdGluZ2VyVG9uZShidXMsIDE4MCwgMC4wNiwgJ3NpbmUnLCAwLjIyLCAwLjAsIDkwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyTm9pc2UoYnVzLCAwLjAzLCAwLjE0LCAwLjAsICdiYW5kcGFzcycsIDEyMDAsIDIuMik7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCAxODAsIDAuMDYsICdzaW5lJywgMC4yMiwgMC4xMSwgOTApO1xuICAgICAgICB0aGlzLnN0aW5nZXJOb2lzZShidXMsIDAuMDMsIDAuMTUsIDAuMTEsICdiYW5kcGFzcycsIDEzMDAsIDIuMik7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCAzMjkuNjMsIDAuMTIsICdzYXd0b290aCcsIDAuMTEsIDAuMjAsIHVuZGVmaW5lZCwgMTcwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCA0MTUuMzAsIDAuMTIsICdzYXd0b290aCcsIDAuMTIsIDAuMjksIHVuZGVmaW5lZCwgMTkwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCA2NTkuMjUsIDAuMzQsICdzYXd0b290aCcsIDAuMTIsIDAuMzgsIHVuZGVmaW5lZCwgMjIwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCA2NTkuMjUsIDAuMzYsICd0cmlhbmdsZScsIDAuMTQsIDAuMzgpO1xuICAgICAgICByZXR1cm4gNTYwO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdtYWRpc29uJzoge1xuICAgICAgICAvLyBJbmRlcGVuZGVuY2UgSGFsbCBnYXZlbCB0YXAtdGFwICsgYXJ0aWN1bGF0ZSBuZW9jbGFzc2ljYWwgY2hhbWJlciBjaGltZSAoRjQtQTQtQzUtRjUpXG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCAxNjgsIDAuMDY1LCAnc2luZScsIDAuMjAsIDAuMCwgODgpO1xuICAgICAgICB0aGlzLnN0aW5nZXJOb2lzZShidXMsIDAuMDI4LCAwLjEyLCAwLjAsICdiYW5kcGFzcycsIDExMDAsIDIuNCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclRvbmUoYnVzLCAxNjgsIDAuMDY1LCAnc2luZScsIDAuMTgsIDAuMDksIDg4KTtcbiAgICAgICAgdGhpcy5zdGluZ2VyTm9pc2UoYnVzLCAwLjAyOCwgMC4xMSwgMC4wOSwgJ2JhbmRwYXNzJywgMTE1MCwgMi40KTtcbiAgICAgICAgdGhpcy5zdGluZ2VyUGx1Y2soYnVzLCAzNDkuMjMsIDAuMjQsIDAuMTMsIDAuMTcsIDMyMDApO1xuICAgICAgICB0aGlzLnN0aW5nZXJQbHVjayhidXMsIDQ0MC4wLCAwLjI0LCAwLjEzLCAwLjI1LCAzNDAwKTtcbiAgICAgICAgdGhpcy5zdGluZ2VyUGx1Y2soYnVzLCA1MjMuMjUsIDAuMjgsIDAuMTQsIDAuMzMsIDM2MDApO1xuICAgICAgICB0aGlzLnN0aW5nZXJCZWxsKGJ1cywgNjk4LjQ2LCAwLjQyLCAwLjExLCAwLjQwKTtcbiAgICAgICAgcmV0dXJuIDU2MDtcbiAgICAgIH1cblxuICAgICAgY2FzZSAncm95YWxfbWFnaXN0cmF0ZSc6IHtcbiAgICAgICAgLy8gTWVkaWV2YWwgY291cnQgYmVsbCBjaGltZSAoRDQgLT4gQTQgLT4gRiM1KVxuICAgICAgICB0aGlzLnN0aW5nZXJCZWxsKGJ1cywgMjkzLjY2LCAwLjQyLCAwLjEzLCAwLjApO1xuICAgICAgICB0aGlzLnN0aW5nZXJCZWxsKGJ1cywgNDQwLjAsIDAuNDIsIDAuMTIsIDAuMTQpO1xuICAgICAgICB0aGlzLnN0aW5nZXJCZWxsKGJ1cywgNzM5Ljk5LCAwLjQ4LCAwLjExLCAwLjI4KTtcbiAgICAgICAgcmV0dXJuIDQ4MDtcbiAgICAgIH1cblxuICAgICAgY2FzZSAnY2l2aWNfc2NyaWJlJzpcbiAgICAgIGRlZmF1bHQ6IHtcbiAgICAgICAgLy8gQ3Jpc3AgcXVpbGwgc2NyYXRjaCArIHdhcm0gY29sb25pYWwgcGFyY2htZW50IGNoaW1lIChHNCAtPiBCNCAtPiBENSlcbiAgICAgICAgdGhpcy5zdGluZ2VyTm9pc2UoYnVzLCAwLjA4LCAwLjEwLCAwLjAsICdiYW5kcGFzcycsIDI2MDAsIDIuMCwgMzkwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlclBsdWNrKGJ1cywgMzkyLjAsIDAuMjYsIDAuMTMsIDAuMDgsIDMyMDApO1xuICAgICAgICB0aGlzLnN0aW5nZXJQbHVjayhidXMsIDQ5My44OCwgMC4yNiwgMC4xMywgMC4xNywgMzUwMCk7XG4gICAgICAgIHRoaXMuc3RpbmdlckJlbGwoYnVzLCA1ODcuMzMsIDAuNDIsIDAuMTEsIDAuMjYpO1xuICAgICAgICByZXR1cm4gNDgwO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuXG5leHBvcnQgY29uc3Qgc291bmQgPSBuZXcgU291bmRFbmdpbmUoKTtcblxuIiwgImltcG9ydCB0eXBlIHsgRGVzdGluYXRpb24gfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBERVNUSU5BVElPTlNfUEFSVF8xOiBEZXN0aW5hdGlvbltdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgeWVhckxhYmVsOiAnMTIxNScsXG4gICAgbG9jYXRpb25UaXRsZTogJ0VuZ2xhbmQsIDEyMTUnLFxuICAgIHN1YnRpdGxlOiAnVGhlIFNlZWRzIG9mIExpYmVydHknLFxuICAgIGJhY2tncm91bmRQYXRoOiAnYXNzZXRzL2JhY2tncm91bmRzL2JnXzEyMTVfcnVubnltZWRlLnBuZycsXG4gICAgYXRtb3NwaGVyZTogJ21lZGlldmFsJyxcbiAgICBhcnJpdmFsTmFycmF0aXZlOlxuICAgICAgJ0FybW9yZWQgYmFyb25zIGZhY2UgS2luZyBKb2huIGF0IFJ1bm55bWVkZSEgVGFwIHRoZSBtYXJrZXJzIHRvIGpvaW4gdGhlIHRhbGtzLicsXG4gICAgY2hyb25vQmx1bmRlcjoge1xuICAgICAgYmx1bmRlclRleHQ6XG4gICAgICAgICdCRUVQISBNeSBnbGl0Y2h5IG1lbW9yeSBzYXlzIEtpbmcgSm9obiB3cm90ZSBNYWduYSBDYXJ0YSBoaW1zZWxmIGJlY2F1c2UgaGUgTE9WRUQgc2hhcmluZyBwb3dlciEnLFxuICAgICAgY29ycmVjdGlvblByb21wdDogJ0ZpeCBDSFJPTk8tOVx1MjAxOXMgZ2xpdGNoOicsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ05vISBBbmdyeSBiYXJvbnMgZm9yY2VkIEtpbmcgSm9obiB0byBzZWFsIGl0IHRvIGxpbWl0IGhpcyBwb3dlci4nLFxuICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICBjaHJvbm9SZXBseTpcbiAgICAgICAgICAgICdaQVAhIEZpeGVkISBCYXJvbnMgZm9yY2VkIEtpbmcgSm9obiB0byBhY2NlcHQgd3JpdHRlbiBsaW1pdHMgb24gaGlzIHBvd2VyIScsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ0dlb3JnZSBXYXNoaW5ndG9uIG1haWxlZCBpdCB0byBLaW5nIEpvaG4uJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGNocm9ub1JlcGx5OlxuICAgICAgICAgICAgJ1dBSVQhIFdhc2hpbmd0b24gd2Fzblx1MjAxOXQgYm9ybiBmb3IgNTAwIG1vcmUgeWVhcnMhIFRyeSBhZ2FpbiEnLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdLaW5nIEpvaG4gaW52ZW50ZWQgdGhlIFUuUy4gQ29uc3RpdHV0aW9uIGluIDEyMTUuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGNocm9ub1JlcGx5OlxuICAgICAgICAgICAgJ0JaWlpUISBUaGF0IGNhbWUgNTcyIHllYXJzIGxhdGVyISBXaG8gcHJlc3N1cmVkIEtpbmcgSm9obj8nLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIGhvdHNwb3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDFfcnVubnltZWRlX2NvdW5jaWwnLFxuICAgICAgICB0aXRsZTogJ1RoZSBSdW5ueW1lZGUgUGF2aWxpb24nLFxuICAgICAgICBzaG9ydExhYmVsOiAnVGFsayB0byBLaW5nIEpvaG4gJiBCYXJvbnMnLFxuICAgICAgICBpY29uOiAnXHVEODNEXHVEQzUxJyxcbiAgICAgICAgeFBlcmNlbnQ6IDcyLFxuICAgICAgICB5UGVyY2VudDogNTYsXG4gICAgICAgIHNwZWFrZXJOYW1lOiAnS2luZyBKb2huLCBMYW5ndG9uICYgQmFyb25zJyxcbiAgICAgICAgc3BlYWtlclJvbGU6ICdSdW5ueW1lZGUgVGFsa3MgKDEyMTUpJyxcbiAgICAgICAgdW5sb2Nrc0RvY3M6IFsnbWFnbmFfY2FydGEnXSxcbiAgICAgICAgY2hhbGxlbmdlOiB7XG4gICAgICAgICAgdHlwZTogJ2RpYWxvZ3VlJyxcbiAgICAgICAgICBzdGVwczogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBzcGVha2VyOiAnQXJjaGJpc2hvcCBTdGVwaGVuIExhbmd0b24nLFxuICAgICAgICAgICAgICByb2xlOiAnTWVkaWF0b3IgKDEyMTUpJyxcbiAgICAgICAgICAgICAgYXZhdGFyRW1vamk6ICdcdTI2RUEnLFxuICAgICAgICAgICAgICBhdmF0YXJDb2xvcjogJyM5ZjRhM2MnLFxuICAgICAgICAgICAgICB0ZXh0OiAnVGltZSB0cmF2ZWxlciEgS2luZyBKb2huIHRheGVkIG5vYmxlcyB1bmZhaXJseSBhbmQgc2VpemVkIGxhbmQgd2l0aCBubyB0cmlhbC4gQXNrIG1lIHdoeSB0aGUgYmFyb25zIG1hcmNoZWQgaGVyZSEnLFxuICAgICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdXaHkgYXJlIHRoZSBiYXJvbnMgd2VhcmluZyBhcm1vciB0b2RheT8nLFxuICAgICAgICAgICAgICAgICAgcmVzcG9uc2U6ICdUaGV5IHdhbnQgS2luZyBKb2huIHRvIGtub3cgdGhleSBhcmUgc2VyaW91cyBhYm91dCB3cml0dGVuIHJ1bGVzIScsXG4gICAgICAgICAgICAgICAgICBzcGVha2VyOiAnQXJjaGJpc2hvcCBTdGVwaGVuIExhbmd0b24nLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGUgYmFyb25zIGRlbWFuZGVkIHJlYWwgbGltaXRzIG9uIHRoZSBLaW5nLicsXG4gICAgICAgICAgICAgICAgICBhZHZhbmNlczogdHJ1ZSxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnQXJlIHRoZXkgdHJ5aW5nIHRvIGZpcmUgdGhlIEtpbmc/JyxcbiAgICAgICAgICAgICAgICAgIHJlc3BvbnNlOiAnTm9cdTIwMTR0aGV5IHN0aWxsIHdhbnQgYSBraW5nLCBqdXN0IG9uZSB3aG8gb2JleXMgdGhlIGxhdyEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0FyY2hiaXNob3AgU3RlcGhlbiBMYW5ndG9uJyxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnTWFnbmEgQ2FydGEgbGltaXRlZCByb3lhbCBwb3dlciB3aXRob3V0IGVuZGluZyB0aGUgbW9uYXJjaHkuJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBzcGVha2VyOiAnQmFyb24gUm9iZXJ0IEZpdHp3YWx0ZXInLFxuICAgICAgICAgICAgICByb2xlOiAnTGVhZGVyIG9mIHRoZSBCYXJvbnMnLFxuICAgICAgICAgICAgICBhdmF0YXJFbW9qaTogJ1x1RDgzRFx1REVFMVx1RkUwRicsXG4gICAgICAgICAgICAgIGF2YXRhckNvbG9yOiAnIzNkNWE4MCcsXG4gICAgICAgICAgICAgIHRleHQ6ICdSZWFkIENsYXVzZSAzOSEgV2hhdCBiaWcgcnVsZSBhcmUgd2UgZm9yY2luZyBLaW5nIEpvaG4gdG8gc2lnbj8nLFxuICAgICAgICAgICAgICBhdXRoZW50aWNRdW90ZToge1xuICAgICAgICAgICAgICAgIHRleHQ6ICdcIk5vIGZyZWUgbWFuIHNoYWxsIGJlIHNlaXplZCBvciBpbXByaXNvbmVkLi4uIGV4Y2VwdCBieSB0aGUgbGF3ZnVsIGp1ZGdtZW50IG9mIGhpcyBlcXVhbHMgb3IgYnkgdGhlIGxhdyBvZiB0aGUgbGFuZC5cIicsXG4gICAgICAgICAgICAgICAgY2l0YXRpb246ICdNYWduYSBDYXJ0YSwgQ2xhdXNlIDM5ICgxMjE1KScsXG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ0V2ZW4gdGhlIEtpbmcgbXVzdCBvYmV5IHRoZSBsYXchJyxcbiAgICAgICAgICAgICAgICAgIHJlc3BvbnNlOiAnWWVzISBOb2JvZHlcdTIwMTRub3QgZXZlbiB0aGUgY3Jvd25cdTIwMTRzdGFuZHMgYWJvdmUgdGhlIGxhdyEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0Jhcm9uIFJvYmVydCBGaXR6d2FsdGVyJyxcbiAgICAgICAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnTWFnbmEgQ2FydGEgcGxhbnRlZCB0aGUgc2VlZCBvZiBydWxlIG9mIGxhdyEnLFxuICAgICAgICAgICAgICAgICAgYWR2YW5jZXM6IHRydWUsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ0V2ZXJ5b25lIGluIEVuZ2xhbmQgZ2V0cyB0byB2b3RlIHRvZGF5IScsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ05vdCB5ZXQhIEluIDEyMTUgaXQgbW9zdGx5IHByb3RlY3RlZCBub2JsZXNcdTIwMTRsaW1pdGluZyB0aGUga2luZyBjYW1lIGZpcnN0LicsXG4gICAgICAgICAgICAgICAgICBzcGVha2VyOiAnQmFyb24gUm9iZXJ0IEZpdHp3YWx0ZXInLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnTWFnbmEgQ2FydGEgbGltaXRlZCByb3lhbCBwb3dlciByYXRoZXIgdGhhbiBjcmVhdGluZyBpbnN0YW50IGRlbW9jcmFjeS4nLFxuICAgICAgICAgICAgICAgICAgYWR2YW5jZXM6IGZhbHNlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBzcGVha2VyOiAnS2luZyBKb2huJyxcbiAgICAgICAgICAgICAgcm9sZTogJ0tpbmcgb2YgRW5nbGFuZCcsXG4gICAgICAgICAgICAgIGF2YXRhckVtb2ppOiAnXHVEODNEXHVEQzUxJyxcbiAgICAgICAgICAgICAgYXZhdGFyQ29sb3I6ICcjYjc3OTFmJyxcbiAgICAgICAgICAgICAgdGV4dDogJ0htcGghIFRoZSBiYXJvbnMgY29ybmVyZWQgbWUuIFdoYXQgZG8geW91IGhhdmUgdG8gc2F5IHRvIGEga2luZywgdHJhdmVsZXI/JyxcbiAgICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnU2VhbCB0aGUgY2hhcnRlciwgWW91ciBNYWplc3R5XHUyMDE0ZmFpciBsYXdzIHByb3RlY3QgZXZlcnlvbmUhJyxcbiAgICAgICAgICAgICAgICAgIHJlc3BvbnNlOiAnRmluZSEgVGFrZSBteSB3YXggc2VhbFx1MjAxNGp1c3QgcmVtZW1iZXIgSSB3YXMgZm9yY2VkLCBub3QgZ2l2aW5nIGEgZ2lmdCEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0tpbmcgSm9obicsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ01hZ25hIENhcnRhIHdhcyBzZWFsZWQgYXQgUnVubnltZWRlIG9uIEp1bmUgMTUsIDEyMTUhJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdEaWQgeW91IHJlYWxseSB0aGluayB5b3UgY291bGQgaWdub3JlIHRoZSBjb3VydHMgZm9yZXZlcj8nLFxuICAgICAgICAgICAgICAgICAgcmVzcG9uc2U6ICdHcnIuLi4gYXBwYXJlbnRseSBub3QhIEhlcmUgaXMgbXkgcm95YWwgc2VhbC4gVGFrZSB5b3VyIGNoYXJ0ZXIhJyxcbiAgICAgICAgICAgICAgICAgIHNwZWFrZXI6ICdLaW5nIEpvaG4nLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdSdWxlIG9mIGxhdyB3b24gdGhlIGRheSBhdCBSdW5ueW1lZGUhJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QxX2RvY3VtZW50X2lkJyxcbiAgICAgICAgdGl0bGU6ICdNZWRpZXZhbCBMZWdhbCBBcmNoaXZlcycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdNYXRjaCBMZWdhbCBTb3VyY2VzJyxcbiAgICAgICAgaWNvbjogJ1x1RDgzRFx1RENEQycsXG4gICAgICAgIHhQZXJjZW50OiAyOCxcbiAgICAgICAgeVBlcmNlbnQ6IDUyLFxuICAgICAgICBzcGVha2VyTmFtZTogJ0NIUk9OTy05IFNjYW5uZXInLFxuICAgICAgICBzcGVha2VyUm9sZTogJ0RvY3VtZW50IE1hdGNoIEdhbWUnLFxuICAgICAgICB1bmxvY2tzRG9jczogWydjb21tb25fbGF3J10sXG4gICAgICAgIGNoYWxsZW5nZToge1xuICAgICAgICAgIHR5cGU6ICdtYXRjaCcsXG4gICAgICAgICAgaW50cm86ICdNYXRjaCBNYWduYSBDYXJ0YSBhbmQgRW5nbGlzaCBDb21tb24gTGF3IHRvIHRoZWlyIGJpZyBpZGVhcyEnLFxuICAgICAgICAgIGluc3RydWN0aW9uOiAnVGFwIGxlZnQsIHRoZW4gdGFwIGl0cyBtYXRjaCBvbiB0aGUgcmlnaHQuJyxcbiAgICAgICAgICBwYWlyczogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ21jX29yaWdpbicsXG4gICAgICAgICAgICAgIGxlZnRMYWJlbDogJ01hZ25hIENhcnRhICgxMjE1KScsXG4gICAgICAgICAgICAgIGxlZnRTdWI6ICdSdW5ueW1lZGUgQ2hhcnRlcicsXG4gICAgICAgICAgICAgIHJpZ2h0SWQ6ICdyX21jX29yaWdpbicsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdXcml0dGVuIGFncmVlbWVudCBsaW1pdGluZyBLaW5nIEpvaG5cdTIwMTlzIHBvd2VyJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdCYXJvbnMgZm9yY2VkIEtpbmcgSm9obiB0byBhY2NlcHQgd3JpdHRlbiBsaW1pdHMuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnY2xfb3JpZ2luJyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnRW5nbGlzaCBDb21tb24gTGF3JyxcbiAgICAgICAgICAgICAgbGVmdFN1YjogJ05vIFNpbmdsZSBBdXRob3InLFxuICAgICAgICAgICAgICByaWdodElkOiAncl9jbF9vcmlnaW4nLFxuICAgICAgICAgICAgICByaWdodExhYmVsOiAnTGF3cyBidWlsdCBmcm9tIGp1ZGdlc1x1MjAxOSBjb3VydCBydWxpbmdzIG92ZXIgY2VudHVyaWVzJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdDb21tb24gTGF3IGdyZXcgZnJvbSByZWFsIGNvdXJ0IGRlY2lzaW9ucy4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdtY19saW1pdCcsXG4gICAgICAgICAgICAgIGxlZnRMYWJlbDogJ1J1bGUgb2YgTGF3JyxcbiAgICAgICAgICAgICAgbGVmdFN1YjogJ0NsYXVzZSAzOScsXG4gICAgICAgICAgICAgIHJpZ2h0SWQ6ICdyX21jX2xpbWl0JyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ0V2ZW4gYSBydWxlciBtdXN0IGZvbGxvdyBmYWlyIGxlZ2FsIHJ1bGVzJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdOb2JvZHkgc3RhbmRzIGFib3ZlIHRoZSBsYXchJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnY2xfcHJlY2VkZW50JyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnUHJlY2VkZW50JyxcbiAgICAgICAgICAgICAgbGVmdFN1YjogJ0NvdXJ0IFRyYWRpdGlvbicsXG4gICAgICAgICAgICAgIHJpZ2h0SWQ6ICdyX2NsX3ByZWNlZGVudCcsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdVc2luZyBwYXN0IGNvdXJ0IHJ1bGluZ3MgdG8ga2VlcCBuZXcgdHJpYWxzIGZhaXInLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJ1ByZWNlZGVudCBrZXB0IGp1ZGdlcyBjb25zaXN0ZW50IGFuZCBmYWlyLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgc3VjY2Vzc0ZlZWRiYWNrOiAnQm90aCBNYWduYSBDYXJ0YSBhbmQgQ29tbW9uIExhdyBhcmUgbG9ja2VkIGludG8geW91ciBBcmNoaXZlIScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QxX3J1bGVfb2ZfbGF3JyxcbiAgICAgICAgdGl0bGU6ICdDb3VydCBvZiB0aGUgUmVhbG0nLFxuICAgICAgICBzaG9ydExhYmVsOiAnUnVsZSBvZiBMYXcgVHJpYWwnLFxuICAgICAgICBpY29uOiAnXHUyNjk2XHVGRTBGJyxcbiAgICAgICAgeFBlcmNlbnQ6IDUwLFxuICAgICAgICB5UGVyY2VudDogMzgsXG4gICAgICAgIHNwZWFrZXJOYW1lOiAnUm95YWwgTWFnaXN0cmF0ZScsXG4gICAgICAgIHNwZWFrZXJSb2xlOiAnUXVpY2sgQ291cnQgQ2hhbGxlbmdlJyxcbiAgICAgICAgY2hhbGxlbmdlOiB7XG4gICAgICAgICAgdHlwZTogJ3F1aXonLFxuICAgICAgICAgIGludHJvOiAnWW91IGFyZSB0aGUganVkZ2UhIFJ1bGUgb24gMyBxdWljayAxMjE1IGNhc2VzLicsXG4gICAgICAgICAgcXVlc3Rpb25zOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIHByb21wdDogJ0Nhc2UgMTogVGhlIHNoZXJpZmYgZ3JhYnMgYSBiYWtlclx1MjAxOXMgZ3JhaW4gd2l0aCBubyB0cmlhbC4gV2hhdCBkb2VzIE1hZ25hIENhcnRhIHNheT8nLFxuICAgICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdVbmZhaXIhIEV2ZW4gdGhlIEtpbmdcdTIwMTlzIG9mZmljZXJzIG11c3Qgb2JleSB0aGUgbGF3LicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ1JpZ2h0ISBNYWduYSBDYXJ0YSBzdG9wcGVkIHVuZmFpciByb3lhbCBzZWl6dXJlcy4nLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdBbGxvd2VkISBUaGUgS2luZyBjYW4gaWdub3JlIGNvdXJ0cy4nLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnTWFnbmEgQ2FydGEgc3RvcHBlZCB1bmZhaXIgcm95YWwgc2VpenVyZXMhJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgcHJvbXB0OiAnQ2FzZSAyOiBUaHJlZSBvbGRlciBjYXNlcyBhbHJlYWR5IHNldHRsZWQgdGhpcyBsYW5kIGRpc3B1dGUuIFdoYXQgZG9lcyBDb21tb24gTGF3IHNheT8nLFxuICAgICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdGbGlwIGEgY29pbiBmb3IgYSByYW5kb20gd2lubmVyLicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdDb21tb24gTGF3IGtlZXBzIGNvdXJ0cyBjb25zaXN0ZW50XHUyMDE0bm90IHJhbmRvbSEnLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdGb2xsb3cgcGFzdCBydWxpbmdzIChwcmVjZWRlbnQpIHRvIHN0YXkgZmFpci4nLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdTcG90IG9uISBQcmVjZWRlbnQgaXMgdGhlIGhlYXJ0IG9mIENvbW1vbiBMYXcuJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgcHJvbXB0OiAnQ2FzZSAzOiBcIk1hZ25hIENhcnRhIGNyZWF0ZWQgQW1lcmljYW4gZGVtb2NyYWN5IGluIDEyMTUuXCIgVHJ1ZSBvciBmYWxzZT8nLFxuICAgICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdGYWxzZVx1MjAxNGl0IHBsYW50ZWQgdGhlIHNlZWQgb2YgbGltaXRlZCBnb3Zlcm5tZW50IGZvciBsYXRlci4nLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdHcmVhdCBjYXRjaCEgSXQgaW5zcGlyZWQgQW1lcmljYSBjZW50dXJpZXMgbGF0ZXIuJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnVHJ1ZVx1MjAxNEtpbmcgSm9obiBidWlsdCBDb25ncmVzcyBpbiAxMjE1LicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdXYXkgdG9vIGVhcmx5ISBDb25ncmVzcyBjYW1lIDU3MCsgeWVhcnMgbGF0ZXIuJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICAgIGFydGlmYWN0TmFtZTogJ1RoZSBSdW5ueW1lZGUgU2VhbCcsXG4gICAgYXJ0aWZhY3REZXNjcmlwdGlvbjogJ0hvbm9ycyB0aGUgcnVsZSBvZiBsYXcuJyxcbiAgICBwYXNzd29yZENsdWVXb3JkOiAnV0UnLFxuICAgIHBhc3N3b3JkQ2x1ZVJlZmxlY3Rpb246XG4gICAgICAnSW4gMTIxNSwgcGVvcGxlIHJlYWxpemVkIFwiV0VcIiBhbGwgc3RhbmQgdW5kZXIgdGhlIHNhbWUgbGF3LicsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICB5ZWFyTGFiZWw6ICcxNjA2XHUyMDEzMTYxMicsXG4gICAgbG9jYXRpb25UaXRsZTogJ0phbWVzdG93biAmIExvbmRvbiwgMTYwNlx1MjAxMzE2MTInLFxuICAgIHN1YnRpdGxlOiAnQSBOZXcgV29ybGQgYW5kIE5ldyBJZGVhcycsXG4gICAgYmFja2dyb3VuZFBhdGg6ICdhc3NldHMvYmFja2dyb3VuZHMvYmdfMTYwN19qYW1lc3Rvd24ucG5nJyxcbiAgICBhdG1vc3BoZXJlOiAnaGFyYm9yJyxcbiAgICBhcnJpdmFsTmFycmF0aXZlOlxuICAgICAgJ1NoaXBzIGJvYiBiZXNpZGUgSmFtZXN0b3duIGZvcnQhIFRhcCB0aGUgbWFya2VycyB0byBleHBsb3JlIHRoZSBWaXJnaW5pYSBDb21wYW55IENoYXJ0ZXJzLicsXG4gICAgY2hyb25vQmx1bmRlcjoge1xuICAgICAgYmx1bmRlclRleHQ6XG4gICAgICAgICdCRUVQISBNeSByYWRhciBzYXlzIHRoZSBWaXJnaW5pYSBDb21wYW55IENoYXJ0ZXJzIHdlcmUgcGlyYXRlIHRyZWFzdXJlIG1hcHMgdGhhdCB0b29rIGF3YXkgY29sb25pc3RzXHUyMDE5IHJpZ2h0cyEnLFxuICAgICAgY29ycmVjdGlvblByb21wdDogJ0ZpeCBDSFJPTk8tOVx1MjAxOXMgZ2xpdGNoOicsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ05vISBLaW5nIEphbWVzIEkgZ3JhbnRlZCB0aGVtIHRvIHN0YXJ0IEphbWVzdG93biBhbmQgcHJvdGVjdCBjb2xvbmlzdHNcdTIwMTkgRW5nbGlzaCByaWdodHMhJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgY2hyb25vUmVwbHk6XG4gICAgICAgICAgICAnRElORyEgRml4ZWQhIFRoZSBWaXJnaW5pYSBDb21wYW55IENoYXJ0ZXJzIGxhdW5jaGVkIEphbWVzdG93biBhbmQgcHJvbWlzZWQgRW5nbGlzaCByaWdodHMhJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnWWVzLCBCbGFja2JlYXJkIHNpZ25lZCB0aGVtIG9uIGEgcGlyYXRlIHNoaXAuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGNocm9ub1JlcGx5OlxuICAgICAgICAgICAgJ0FSUlJcdTIwMTRub3BlISBLaW5nIEphbWVzIEkgaXNzdWVkIHRoZXNlIHJveWFsIGNoYXJ0ZXJzLiBUcnkgYWdhaW4hJyxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgICBob3RzcG90czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2QyX2xvbmRvbl9qYW1lc3Rvd24nLFxuICAgICAgICB0aXRsZTogJ0phbWVzdG93biBQaWVyJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ1RhbGsgdG8gS2luZyBKYW1lcyAmIFNldHRsZXInLFxuICAgICAgICBpY29uOiAnXHUyNkY1JyxcbiAgICAgICAgeFBlcmNlbnQ6IDY2LFxuICAgICAgICB5UGVyY2VudDogNTgsXG4gICAgICAgIHNwZWFrZXJOYW1lOiAnS2luZyBKYW1lcyBJICYgQ29sb25pc3QnLFxuICAgICAgICBzcGVha2VyUm9sZTogJ1JveWFsIENoYXJ0ZXIgVGFsa3MnLFxuICAgICAgICB1bmxvY2tzRG9jczogWyd2YV9jaGFydGVycyddLFxuICAgICAgICBjaGFsbGVuZ2U6IHtcbiAgICAgICAgICB0eXBlOiAnZGlhbG9ndWUnLFxuICAgICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIHNwZWFrZXI6ICdLaW5nIEphbWVzIEknLFxuICAgICAgICAgICAgICByb2xlOiAnS2luZyBvZiBFbmdsYW5kJyxcbiAgICAgICAgICAgICAgYXZhdGFyRW1vamk6ICdcdUQ4M0RcdURDNTEnLFxuICAgICAgICAgICAgICBhdmF0YXJDb2xvcjogJyM4YjVlMzQnLFxuICAgICAgICAgICAgICB0ZXh0OiAnSSBncmFudCB0aGUgQ2hhcnRlcnMgb2YgdGhlIFZpcmdpbmlhIENvbXBhbnkgb2YgTG9uZG9uISBTYWlsIHdlc3QgYW5kIGJ1aWxkIEphbWVzdG93bi4gSGF2ZSBhIHF1ZXN0aW9uIGJlZm9yZSB5b3Ugc2FpbD8nLFxuICAgICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdZb3VyIE1hamVzdHksIHdobyB3aWxsIG1ha2UgbG9jYWwgcnVsZXMgaW4gSmFtZXN0b3duPycsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ1RoZSBWaXJnaW5pYSBDb21wYW55IGxlYWRlcnMgYW5kIGNvdW5jaWxzIHdpbGwgZ292ZXJuIHRoZSBzZXR0bGVtZW50IGZvciBtZSEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0tpbmcgSmFtZXMgSScsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ1RoZSBjaGFydGVycyBzZXQgdXAgY29sb25pYWwgZ292ZXJubWVudC4nLFxuICAgICAgICAgICAgICAgICAgYWR2YW5jZXM6IHRydWUsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ1dpbGwgc2V0dGxlcnMgc3RpbGwga2VlcCB0aGVpciBFbmdsaXNoIHJpZ2h0cz8nLFxuICAgICAgICAgICAgICAgICAgcmVzcG9uc2U6ICdZZXMhIEkgd3JvdGUgdGhhdCBwcm9taXNlIHJpZ2h0IGludG8gdGhlIHJveWFsIGNoYXJ0ZXJzIScsXG4gICAgICAgICAgICAgICAgICBzcGVha2VyOiAnS2luZyBKYW1lcyBJJyxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnQ29sb25pc3RzIGNhcnJpZWQgRW5nbGlzaCBsaWJlcnRpZXMgYWNyb3NzIHRoZSBzZWEuJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBzcGVha2VyOiAnSmFtZXN0b3duIENvbG9uaXN0JyxcbiAgICAgICAgICAgICAgcm9sZTogJ0Vhcmx5IFZpcmdpbmlhIFNldHRsZXInLFxuICAgICAgICAgICAgICBhdmF0YXJFbW9qaTogJ1x1RDgzQ1x1REZFMScsXG4gICAgICAgICAgICAgIGF2YXRhckNvbG9yOiAnIzJmNmY0ZScsXG4gICAgICAgICAgICAgIHRleHQ6ICdDcm9zc2luZyB0aGUgQXRsYW50aWMgaXMgc2NhcnkhIFJlYWQgdGhpcyBsaW5lIGZyb20gb3VyIGNoYXJ0ZXJcdTIwMTR3aGF0IGRvZXMgaXQgZ3VhcmFudGVlIHVzPycsXG4gICAgICAgICAgICAgIGF1dGhlbnRpY1F1b3RlOiB7XG4gICAgICAgICAgICAgICAgdGV4dDogJ1wiQWxsIGFuZCBldmVyeSB0aGUgUGVyc29ucy4uLiB3aXRoaW4gdGhlIHNhaWQgQ29sb25pZXMuLi4gc2hhbGwgaGF2ZSBhbmQgZW5qb3kgYWxsIExpYmVydGllcywgRnJhbmNoaXNlcywgYW5kIEltbXVuaXRpZXMuLi4gYXMgaWYgdGhleSBoYWQgYmVlbiBhYmlkaW5nIGFuZCBib3JuIHdpdGhpbiBFbmdsYW5kLlwiJyxcbiAgICAgICAgICAgICAgICBjaXRhdGlvbjogJ0NoYXJ0ZXJzIG9mIHRoZSBWaXJnaW5pYSBDb21wYW55IG9mIExvbmRvbicsXG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ1lvdSBrZWVwIHRoZSBzYW1lIHJpZ2h0cyBhcyBjaXRpemVucyBib3JuIGluIEVuZ2xhbmQhJyxcbiAgICAgICAgICAgICAgICAgIHJlc3BvbnNlOiAnWWVzISBXZSBicm91Z2h0IG91ciBFbmdsaXNoIGxpYmVydGllcyByaWdodCBoZXJlIHRvIFZpcmdpbmlhIScsXG4gICAgICAgICAgICAgICAgICBzcGVha2VyOiAnSmFtZXN0b3duIENvbG9uaXN0JyxcbiAgICAgICAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnVGhlIFZpcmdpbmlhIENvbXBhbnkgQ2hhcnRlcnMgZXh0ZW5kZWQgRW5nbGlzaCByaWdodHMgdG8gY29sb25pc3RzIScsXG4gICAgICAgICAgICAgICAgICBhZHZhbmNlczogdHJ1ZSxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnVmlyZ2luaWEgaXMgYnJlYWtpbmcgYXdheSBmcm9tIEVuZ2xhbmQgcmlnaHQgbm93IScsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ1dob2EsIG5vdCB5ZXQhIEluZGVwZW5kZW5jZSBpcyBzdGlsbCAxNzAgeWVhcnMgYXdheSEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0phbWVzdG93biBDb2xvbmlzdCcsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdJbiAxNjA3LCBWaXJnaW5pYSB3YXMgYSBsb3lhbCBFbmdsaXNoIGNvbG9ueS4nLFxuICAgICAgICAgICAgICAgICAgYWR2YW5jZXM6IGZhbHNlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QyX2NoYXJ0ZXJfcG93ZXJzJyxcbiAgICAgICAgdGl0bGU6ICdDaGFydGVyIFBvd2VyIFNvcnQnLFxuICAgICAgICBzaG9ydExhYmVsOiAnU29ydCBDaGFydGVyIFBvd2VycycsXG4gICAgICAgIGljb246ICdcdUQ4M0RcdURDRTYnLFxuICAgICAgICB4UGVyY2VudDogMjgsXG4gICAgICAgIHlQZXJjZW50OiA0OCxcbiAgICAgICAgc3BlYWtlck5hbWU6ICdWaXJnaW5pYSBDb21wYW55IENsZXJrJyxcbiAgICAgICAgc3BlYWtlclJvbGU6ICczLUJ1Y2tldCBTb3J0aW5nIEdhbWUnLFxuICAgICAgICBjaGFsbGVuZ2U6IHtcbiAgICAgICAgICB0eXBlOiAnc29ydF9idWNrZXRzJyxcbiAgICAgICAgICBpbnRybzogJ1RoZSBWaXJnaW5pYSBDb21wYW55IENoYXJ0ZXJzIGRpZCBUSFJFRSBiaWcgam9icyEnLFxuICAgICAgICAgIGluc3RydWN0aW9uOiAnU29ydCBlYWNoIGNhcmQgaW50byB0aGUgcmlnaHQgYnVja2V0OicsXG4gICAgICAgICAgYnVja2V0czogW1xuICAgICAgICAgICAgeyBpZDogJ3NldHRsZScsIGxhYmVsOiAnU3RhcnQgSmFtZXN0b3duJywgc3ViOiAnQnVpbGQgdGhlIENvbG9ueScgfSxcbiAgICAgICAgICAgIHsgaWQ6ICdnb3Zlcm4nLCBsYWJlbDogJ1NldCBVcCBHb3Zlcm5tZW50Jywgc3ViOiAnTGVhZGVycyAmIExhd3MnIH0sXG4gICAgICAgICAgICB7IGlkOiAncmlnaHRzJywgbGFiZWw6ICdQcm90ZWN0IFJpZ2h0cycsIHN1YjogJ0VuZ2xpc2ggTGliZXJ0aWVzJyB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgaXRlbXM6IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICd2YzEnLFxuICAgICAgICAgICAgICBsYWJlbDogJ0FsbG93ZWQgdGhlIFZpcmdpbmlhIENvbXBhbnkgdG8gc2FpbCB3ZXN0IGFuZCBmb3VuZCBKYW1lc3Rvd24nLFxuICAgICAgICAgICAgICBjb3JyZWN0QnVja2V0OiAnc2V0dGxlJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdMYXVuY2hlZCB0aGUgZmlyc3QgcGVybWFuZW50IEVuZ2xpc2ggY29sb255IScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3ZjMicsXG4gICAgICAgICAgICAgIGxhYmVsOiAnUHJvbWlzZWQgY29sb25pc3RzIHRoZSBzYW1lIGxpYmVydGllcyBhcyBwZW9wbGUgYm9ybiBpbiBFbmdsYW5kJyxcbiAgICAgICAgICAgICAgY29ycmVjdEJ1Y2tldDogJ3JpZ2h0cycsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnRW5nbGlzaCByaWdodHMgYmVjYW1lIGEgY29ybmVyc3RvbmUgb2YgQW1lcmljYW4gbGliZXJ0eSEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICd2YzMnLFxuICAgICAgICAgICAgICBsYWJlbDogJ0xldCBjb21wYW55IGNvdW5jaWxzIG1ha2UgbG9jYWwgbGF3cyBhbmQgcnVuIHRoZSBjb2xvbnknLFxuICAgICAgICAgICAgICBjb3JyZWN0QnVja2V0OiAnZ292ZXJuJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdPcmdhbml6ZWQgY29sb25pYWwgZ292ZXJubWVudCBhbmQgc2VsZi1ydWxlIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3ZjNCcsXG4gICAgICAgICAgICAgIGxhYmVsOiAnUHJvdGVjdGVkIHNldHRsZXJzXHUyMDE5IEVuZ2xpc2ggbGVnYWwgcmlnaHRzIGFjcm9zcyB0aGUgb2NlYW4nLFxuICAgICAgICAgICAgICBjb3JyZWN0QnVja2V0OiAncmlnaHRzJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdDb2xvbmlzdHMgcGFja2VkIHRoZWlyIHJpZ2h0cyBhbG9uZyB3aXRoIHN1cHBsaWVzIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgc3VjY2Vzc0ZlZWRiYWNrOiAnQXdlc29tZSEgWW91IG1hc3RlcmVkIHRoZSBWaXJnaW5pYSBDb21wYW55IENoYXJ0ZXJzIScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QyX3JpZ2h0c19tYXRjaCcsXG4gICAgICAgIHRpdGxlOiAnSGFyYm9yIFRyYWRpbmcgUG9zdCcsXG4gICAgICAgIHNob3J0TGFiZWw6ICdNYXRjaCBDaGFydGVyIENsdWVzJyxcbiAgICAgICAgaWNvbjogJ1x1RDgzRFx1REQwRCcsXG4gICAgICAgIHhQZXJjZW50OiA0OCxcbiAgICAgICAgeVBlcmNlbnQ6IDY0LFxuICAgICAgICBzcGVha2VyTmFtZTogJ0NvbG9uaWFsIENhcHRhaW4nLFxuICAgICAgICBzcGVha2VyUm9sZTogJ1F1aWNrIE1hdGNoIEdhbWUnLFxuICAgICAgICBjaGFsbGVuZ2U6IHtcbiAgICAgICAgICB0eXBlOiAnbWF0Y2gnLFxuICAgICAgICAgIGludHJvOiAnQ29ubmVjdCBlYWNoIEphbWVzdG93biB0ZXJtIHRvIHdoYXQgaXQgZGlkIScsXG4gICAgICAgICAgaW5zdHJ1Y3Rpb246ICdUYXAgbGVmdCwgdGhlbiB0YXAgaXRzIG1hdGNoIG9uIHRoZSByaWdodC4nLFxuICAgICAgICAgIHBhaXJzOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnam1fY2hhcnRlcnMnLFxuICAgICAgICAgICAgICBsZWZ0TGFiZWw6ICdWaXJnaW5pYSBDb21wYW55IENoYXJ0ZXJzJyxcbiAgICAgICAgICAgICAgbGVmdFN1YjogJzE2MDZcdTIwMTMxNjEyJyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3Jfam1fY2hhcnRlcnMnLFxuICAgICAgICAgICAgICByaWdodExhYmVsOiAnRm91bmRlZCBKYW1lc3Rvd24sIHNldCB1cCBnb3Zlcm5tZW50LCBhbmQgZ3VhcmFudGVlZCBFbmdsaXNoIHJpZ2h0cycsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnVGhlIHdyaXR0ZW4gZm91bmRhdGlvbiBvZiB0aGUgVmlyZ2luaWEgY29sb255LicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2ptX2tpbmcnLFxuICAgICAgICAgICAgICBsZWZ0TGFiZWw6ICdLaW5nIEphbWVzIEknLFxuICAgICAgICAgICAgICBsZWZ0U3ViOiAnRW5nbGlzaCBNb25hcmNoJyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3Jfam1fa2luZycsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdHcmFudGVkIHRoZSByb3lhbCBjaGFydGVycyB0byB0aGUgVmlyZ2luaWEgQ29tcGFueScsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnU2V0dGxlcnMgbmVlZGVkIHRoZSBLaW5nXHUyMDE5cyByb3lhbCBjaGFydGVyLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2ptX3JpZ2h0cycsXG4gICAgICAgICAgICAgIGxlZnRMYWJlbDogJ1JpZ2h0cyBvZiBFbmdsaXNobWVuJyxcbiAgICAgICAgICAgICAgbGVmdFN1YjogJ0xhc3RpbmcgTGVnYWN5JyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3Jfam1fcmlnaHRzJyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ0d1YXJhbnRlZWQgY29sb25pc3RzIGtlcHQgdGhlaXIgbGVnYWwgbGliZXJ0aWVzIGluIEFtZXJpY2EnLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJ0xhdGVyIEFtZXJpY2FucyBkZWZlbmRlZCB0aGVzZSBleGFjdCByaWdodHMhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBzdWNjZXNzRmVlZGJhY2s6ICdHcmVhdCBqb2IhIEVuZ2xpc2ggcmlnaHRzIHRvb2sgcm9vdCBpbiBKYW1lc3Rvd24hJyxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBhcnRpZmFjdE5hbWU6ICdUaGUgSmFtZXN0b3duIENvbXBhc3MnLFxuICAgIGFydGlmYWN0RGVzY3JpcHRpb246ICdIb25vcnMgRW5nbGlzaCByaWdodHMgY2FycmllZCBhY3Jvc3MgdGhlIHNlYS4nLFxuICAgIHBhc3N3b3JkQ2x1ZVdvcmQ6ICdUSEUnLFxuICAgIHBhc3N3b3JkQ2x1ZVJlZmxlY3Rpb246XG4gICAgICAnVEhFIFZpcmdpbmlhIENvbXBhbnkgQ2hhcnRlcnMgYnJvdWdodCBFbmdsaXNoIHJpZ2h0cyB0byBBbWVyaWNhLicsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICB5ZWFyTGFiZWw6ICcxNzc2JyxcbiAgICBsb2NhdGlvblRpdGxlOiAnVmlyZ2luaWEgJiBQaGlsYWRlbHBoaWEsIDE3NzYnLFxuICAgIHN1YnRpdGxlOiAnVGhlIERlY2xhcmF0aW9uIG9mIEluZGVwZW5kZW5jZScsXG4gICAgYmFja2dyb3VuZFBhdGg6ICdhc3NldHMvYmFja2dyb3VuZHMvYmdfMTc3Nl9waGlsYWRlbHBoaWEucG5nJyxcbiAgICBhdG1vc3BoZXJlOiAnY2FuZGxlbGlnaHQnLFxuICAgIGFycml2YWxOYXJyYXRpdmU6XG4gICAgICAnQ2FuZGxlbGlnaHQgZmxpY2tlcnMgb3ZlciBmcmVzaCBpbmshIFRhcCB0aGUgbWFya2VycyB0byBtZWV0IE1hc29uIGFuZCBKZWZmZXJzb24gaW4gMTc3Ni4nLFxuICAgIGNocm9ub0JsdW5kZXI6IHtcbiAgICAgIGJsdW5kZXJUZXh0OlxuICAgICAgICAnQUxFUlQhIE15IHdpcmVzIHNheSBUaG9tYXMgSmVmZmVyc29uIHdyb3RlIHRoZSBDb25zdGl0dXRpb24gaW4gMTc3NiwgYW5kIEdlb3JnZSBNYXNvbiBjb3BpZWQgaGltIEFGVEVSIEp1bHkgNCEnLFxuICAgICAgY29ycmVjdGlvblByb21wdDogJ0ZpeCBDSFJPTk8tOVx1MjAxOXMgZG91YmxlIGdsaXRjaDonLFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdCYWNrd2FyZHMhIEdlb3JnZSBNYXNvbiB3cm90ZSBWaXJnaW5pYVx1MjAxOXMgRGVjbGFyYXRpb24gRklSU1QgKEp1bmUgMTc3NiksIHRoZW4gSmVmZmVyc29uIGRyYWZ0ZWQgSW5kZXBlbmRlbmNlIChKdWx5IDE3NzYpIScsXG4gICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIGNocm9ub1JlcGx5OlxuICAgICAgICAgICAgJ1dIT0EhIEZpeGVkISBNYXNvbiBjYW1lIEZJUlNUIGluIEp1bmUgMTc3Nlx1MjAxNGFuZCB0aGUgQ29uc3RpdHV0aW9uIGNhbWUgMTEgeWVhcnMgbGF0ZXIhJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnQmVuIEZyYW5rbGluIHdyb3RlIGJvdGggYWxvbmUgaW4gMTc3NS4nLFxuICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgY2hyb25vUmVwbHk6XG4gICAgICAgICAgICAnRnJhbmtsaW4gaGVscGVkIG9uIHRoZSBDb21taXR0ZWUgb2YgRml2ZSwgYnV0IE1hc29uIGFuZCBKZWZmZXJzb24gd2VyZSB0aGUgbWFpbiB3cml0ZXJzIScsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgaG90c3BvdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkM19tYXNvbl9qZWZmZXJzb24nLFxuICAgICAgICB0aXRsZTogJ1RoZSBXcml0aW5nIERlc2snLFxuICAgICAgICBzaG9ydExhYmVsOiAnVGFsayB0byBNYXNvbiAmIEplZmZlcnNvbicsXG4gICAgICAgIGljb246ICdcdUQ4M0RcdUREOEJcdUZFMEYnLFxuICAgICAgICB4UGVyY2VudDogNTAsXG4gICAgICAgIHlQZXJjZW50OiA1NixcbiAgICAgICAgc3BlYWtlck5hbWU6ICdHZW9yZ2UgTWFzb24gJiBUaG9tYXMgSmVmZmVyc29uJyxcbiAgICAgICAgc3BlYWtlclJvbGU6ICcxNzc2IE5hdHVyYWwgUmlnaHRzIFRhbGtzJyxcbiAgICAgICAgdW5sb2Nrc0RvY3M6IFsndmFfZGVjbGFyYXRpb25fcmlnaHRzJywgJ2RlY2xhcmF0aW9uX2luZGVwZW5kZW5jZSddLFxuICAgICAgICBjaGFsbGVuZ2U6IHtcbiAgICAgICAgICB0eXBlOiAnZGlhbG9ndWUnLFxuICAgICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIHNwZWFrZXI6ICdHZW9yZ2UgTWFzb24nLFxuICAgICAgICAgICAgICByb2xlOiAnVmlyZ2luaWEgRGVjbGFyYXRpb24gb2YgUmlnaHRzIChKdW5lIDE3NzYpJyxcbiAgICAgICAgICAgICAgYXZhdGFyRW1vamk6ICdcdUQ4M0RcdURDREMnLFxuICAgICAgICAgICAgICBhdmF0YXJDb2xvcjogJyM3YjM0MWUnLFxuICAgICAgICAgICAgICB0ZXh0OiAnSGVsbG8sIHRyYXZlbGVyISBWaXJnaW5pYSBqdXN0IHBhc3NlZCBteSBEZWNsYXJhdGlvbiBvZiBSaWdodHMgaW4gSnVuZSAxNzc2LiBBc2sgbWUgd2h5IEkgd3JvdGUgaXQhJyxcbiAgICAgICAgICAgICAgYXV0aGVudGljUXVvdGU6IHtcbiAgICAgICAgICAgICAgICB0ZXh0OiAnXCJBbGwgbWVuIGFyZSBieSBuYXR1cmUgZXF1YWxseSBmcmVlIGFuZCBpbmRlcGVuZGVudCwgYW5kIGhhdmUgY2VydGFpbiBpbmhlcmVudCByaWdodHMuLi4gbGlmZSBhbmQgbGliZXJ0eS4uLlwiJyxcbiAgICAgICAgICAgICAgICBjaXRhdGlvbjogJ1ZpcmdpbmlhIERlY2xhcmF0aW9uIG9mIFJpZ2h0cyAoSnVuZSAxMiwgMTc3NiknLFxuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdNci4gTWFzb24sIHdoYXQgYXJlIFwiaW5oZXJlbnQgcmlnaHRzXCI/JyxcbiAgICAgICAgICAgICAgICAgIHJlc3BvbnNlOiAnUmlnaHRzIHlvdSBhcmUgYm9ybiB3aXRoXHUyMDE0bGlrZSBsaWZlIGFuZCBsaWJlcnR5ISBObyBraW5nIGNhbiB0YWtlIHRoZW0gYXdheSEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0dlb3JnZSBNYXNvbicsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ01hc29uXHUyMDE5cyBKdW5lIDE3NzYgd29yZHMgaW5zcGlyZWQgYm90aCBKZWZmZXJzb24gYW5kIHRoZSBCaWxsIG9mIFJpZ2h0cyEnLFxuICAgICAgICAgICAgICAgICAgYWR2YW5jZXM6IHRydWUsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ0RpZCB5b3Ugd3JpdGUgdGhpcyBCRUZPUkUgSnVseSA0LCAxNzc2PycsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ1llcyEgVGhyZWUgd2Vla3MgZWFybGllclx1MjAxNGFuZCBteSBmcmllbmQgVGhvbWFzIEplZmZlcnNvbiBpcyByZWFkaW5nIGl0IHJpZ2h0IG5vdyEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0dlb3JnZSBNYXNvbicsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ1ZpcmdpbmlhIERlY2xhcmF0aW9uIG9mIFJpZ2h0cyBjYW1lIEZJUlNUIScsXG4gICAgICAgICAgICAgICAgICBhZHZhbmNlczogdHJ1ZSxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgc3BlYWtlcjogJ1Rob21hcyBKZWZmZXJzb24nLFxuICAgICAgICAgICAgICByb2xlOiAnRGVjbGFyYXRpb24gb2YgSW5kZXBlbmRlbmNlIChKdWx5IDE3NzYpJyxcbiAgICAgICAgICAgICAgYXZhdGFyRW1vamk6ICdcdUQ4M0VcdURFQjYnLFxuICAgICAgICAgICAgICBhdmF0YXJDb2xvcjogJyMyYjZjYjAnLFxuICAgICAgICAgICAgICB0ZXh0OiAnTXIuIE1hc29uXHUyMDE5cyB3b3JkcyBpbnNwaXJlZCBteSBkcmFmdCEgSGVscCBtZSBjaGVjayBvdXIgY29yZSBtZXNzYWdlIHRvIEtpbmcgR2VvcmdlIElJSTonLFxuICAgICAgICAgICAgICBhdXRoZW50aWNRdW90ZToge1xuICAgICAgICAgICAgICAgIHRleHQ6ICdcIkFsbCBtZW4gYXJlIGNyZWF0ZWQgZXF1YWwuLi4gZW5kb3dlZCBieSB0aGVpciBDcmVhdG9yIHdpdGggY2VydGFpbiB1bmFsaWVuYWJsZSBSaWdodHMsIHRoYXQgYW1vbmcgdGhlc2UgYXJlIExpZmUsIExpYmVydHkgYW5kIHRoZSBwdXJzdWl0IG9mIEhhcHBpbmVzcy5cIicsXG4gICAgICAgICAgICAgICAgY2l0YXRpb246ICdEZWNsYXJhdGlvbiBvZiBJbmRlcGVuZGVuY2UgKEp1bHkgNCwgMTc3NiknLFxuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdHb3Zlcm5tZW50IGdldHMgcG93ZXIgZnJvbSB0aGUgcGVvcGxlXHUyMDE5cyBjb25zZW50IGFuZCBtdXN0IHByb3RlY3QgcmlnaHRzIScsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ1Nwb3Qgb24hIElmIGEgZ292ZXJubWVudCBicmVha3MgdGhhdCB0cnVzdCwgdGhlIHBlb3BsZSBjYW4gY2hhbmdlIGl0IScsXG4gICAgICAgICAgICAgICAgICBzcGVha2VyOiAnVGhvbWFzIEplZmZlcnNvbicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ05hdHVyYWwgcmlnaHRzICsgY29uc2VudCBvZiB0aGUgZ292ZXJuZWQgPSB0aGUgaGVhcnQgb2YgMTc3NiEnLFxuICAgICAgICAgICAgICAgICAgYWR2YW5jZXM6IHRydWUsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ0tpbmdzIGhvbGQgYWxsIHBvd2VyLCBhbmQgY2l0aXplbnMgY2FuIG5ldmVyIHNwZWFrIHVwLicsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ05vIHdheSEgVGhhdFx1MjAxOXMgdGhlIGV4YWN0IHJveWFsIGlkZWEgd2UgYXJlIHJlamVjdGluZyEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ1Rob21hcyBKZWZmZXJzb24nLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnR292ZXJubWVudCBleGlzdHMgdG8gcHJvdGVjdCBuYXR1cmFsIHJpZ2h0cyB3aXRoIHRoZSBwZW9wbGVcdTIwMTlzIGNvbnNlbnQuJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiBmYWxzZSxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkM19ncmlldmFuY2VzJyxcbiAgICAgICAgdGl0bGU6ICdDb2xvbmlhbCBCcm9hZHNpZGVzJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ1Nwb3QgUmVhbCBHcmlldmFuY2VzJyxcbiAgICAgICAgaWNvbjogJ1x1RDgzRFx1RENFMycsXG4gICAgICAgIHhQZXJjZW50OiAyNSxcbiAgICAgICAgeVBlcmNlbnQ6IDQ0LFxuICAgICAgICBzcGVha2VyTmFtZTogJ1JpY2hhcmQgSGVucnkgTGVlJyxcbiAgICAgICAgc3BlYWtlclJvbGU6ICdSZWFsIHZzLiBGYWtlIEdhbWUnLFxuICAgICAgICBjaGFsbGVuZ2U6IHtcbiAgICAgICAgICB0eXBlOiAnZ3JpZXZhbmNlX2luc3BlY3QnLFxuICAgICAgICAgIGludHJvOiAnU3BvdCB0aGUgUkVBTCAxNzc2IGNvbXBsYWludHMgYWdhaW5zdCBLaW5nIEdlb3JnZSBJSUlcdTIwMTR3YXRjaCBvdXQgZm9yIENIUk9OTy05XHUyMDE5cyBwcmFuayEnLFxuICAgICAgICAgIGluc3RydWN0aW9uOiAnVGFwIFJlYWwgMTc3NiBvciBOb3QgMTc3NjonLFxuICAgICAgICAgIHN0YXRlbWVudHM6IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdnMScsXG4gICAgICAgICAgICAgIHRleHQ6ICdUYXhpbmcgY29sb25pZXMgd2l0aG91dCB0aGVpciBjb25zZW50LicsXG4gICAgICAgICAgICAgIGlzVHJ1ZUdyaWV2YW5jZTogdHJ1ZSxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdSZWFsISBcIk5vIHRheGF0aW9uIHdpdGhvdXQgcmVwcmVzZW50YXRpb24hXCInLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdnMicsXG4gICAgICAgICAgICAgIHRleHQ6ICdGb3JjaW5nIGNvbG9uaXN0cyB0byBob3VzZSBCcml0aXNoIHNvbGRpZXJzIGluIHBlYWNldGltZS4nLFxuICAgICAgICAgICAgICBpc1RydWVHcmlldmFuY2U6IHRydWUsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnUmVhbCEgQ29sb25pc3RzIGhhdGVkIGZvcmNlZCBxdWFydGVyaW5nIG9mIHRyb29wcy4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdnMycsXG4gICAgICAgICAgICAgIHRleHQ6ICdUYWtpbmcgYXdheSB0aGUgcmlnaHQgdG8gYSBmYWlyIGp1cnkgdHJpYWwuJyxcbiAgICAgICAgICAgICAgaXNUcnVlR3JpZXZhbmNlOiB0cnVlLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJ1JlYWwhIERlbnlpbmcganVyeSB0cmlhbHMgYnJva2UgRW5nbGlzaCByaWdodHMuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnZzQnLFxuICAgICAgICAgICAgICB0ZXh0OiAnU2h1dHRpbmcgb2ZmIGNvbG9uaWFsIFdpLUZpIGFuZCBjaGFyZ2luZyBzbWFydHBob25lIGZlZXMuJyxcbiAgICAgICAgICAgICAgaXNUcnVlR3JpZXZhbmNlOiBmYWxzZSxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdGYWtlISBDSFJPTk8tOSBzbnVjayB0aGF0IGpva2UgaW50byAxNzc2IScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2c1JyxcbiAgICAgICAgICAgICAgdGV4dDogJ1NodXR0aW5nIGRvd24gZWxlY3RlZCBjb2xvbmlhbCBhc3NlbWJsaWVzLicsXG4gICAgICAgICAgICAgIGlzVHJ1ZUdyaWV2YW5jZTogdHJ1ZSxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdSZWFsISBUaGUgS2luZyBkaXNzb2x2ZWQgYXNzZW1ibGllcyB0aGF0IHNwb2tlIHVwLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgICAgc3VjY2Vzc0ZlZWRiYWNrOiAnU2hhcnAgZXllcyEgVGhvc2UgY29tcGxhaW50cyBsYXRlciBpbnNwaXJlZCB0aGUgQmlsbCBvZiBSaWdodHMhJyxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDNfYXV0aG9yX21hdGNoJyxcbiAgICAgICAgdGl0bGU6ICdGb3VuZGVyc1x1MjAxOSBMZWRnZXInLFxuICAgICAgICBzaG9ydExhYmVsOiAnTWF0Y2ggRm91bmRlcnMgJiBEb2NzJyxcbiAgICAgICAgaWNvbjogJ1x1RDgzRFx1RENEQScsXG4gICAgICAgIHhQZXJjZW50OiA3NixcbiAgICAgICAgeVBlcmNlbnQ6IDQ4LFxuICAgICAgICBzcGVha2VyTmFtZTogJ0NvbmdyZXNzIENsZXJrJyxcbiAgICAgICAgc3BlYWtlclJvbGU6ICdRdWljayBNYXRjaCBHYW1lJyxcbiAgICAgICAgY2hhbGxlbmdlOiB7XG4gICAgICAgICAgdHlwZTogJ21hdGNoJyxcbiAgICAgICAgICBpbnRybzogJ01hdGNoIGVhY2ggMTc3NiBoZXJvIHRvIHRoZWlyIHJvbGUhJyxcbiAgICAgICAgICBpbnN0cnVjdGlvbjogJ1RhcCBhIHBlcnNvbiBvbiB0aGUgbGVmdCwgdGhlbiB0aGVpciBtYXRjaCBvbiB0aGUgcmlnaHQuJyxcbiAgICAgICAgICBwYWlyczogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ21fbWFzb24nLFxuICAgICAgICAgICAgICBsZWZ0TGFiZWw6ICdHZW9yZ2UgTWFzb24nLFxuICAgICAgICAgICAgICBsZWZ0U3ViOiAnSnVuZSAxNzc2JyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3JtX21hc29uJyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ1dyb3RlIHRoZSBWaXJnaW5pYSBEZWNsYXJhdGlvbiBvZiBSaWdodHMgZmlyc3QnLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJ0NhbWUgdGhyZWUgd2Vla3MgYmVmb3JlIEp1bHkgNCEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdtX2plZmZlcnNvbicsXG4gICAgICAgICAgICAgIGxlZnRMYWJlbDogJ1Rob21hcyBKZWZmZXJzb24nLFxuICAgICAgICAgICAgICBsZWZ0U3ViOiAnSnVseSA0LCAxNzc2JyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3JtX2plZmZlcnNvbicsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdNYWluIGRyYWZ0ZXIgb2YgdGhlIERlY2xhcmF0aW9uIG9mIEluZGVwZW5kZW5jZScsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnV3JvdGUgTGlmZSwgTGliZXJ0eSwgYW5kIHRoZSBwdXJzdWl0IG9mIEhhcHBpbmVzcy4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdtX2NvbW1pdHRlZScsXG4gICAgICAgICAgICAgIGxlZnRMYWJlbDogJ0NvbW1pdHRlZSBvZiBGaXZlJyxcbiAgICAgICAgICAgICAgbGVmdFN1YjogJ0plZmZlcnNvbiwgQWRhbXMsIEZyYW5rbGluLi4uJyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3JtX2NvbW1pdHRlZScsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdGaXZlLWxlYWRlciB0ZWFtIHBpY2tlZCB0byBwcmVwYXJlIHRoZSBEZWNsYXJhdGlvbicsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnV29ya2VkIHRvZ2V0aGVyIHRvIHByZXNlbnQgdGhlIERlY2xhcmF0aW9uLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ21fbGVlJyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnUmljaGFyZCBIZW5yeSBMZWUnLFxuICAgICAgICAgICAgICBsZWZ0U3ViOiAnVmlyZ2luaWEgRGVsZWdhdGUnLFxuICAgICAgICAgICAgICByaWdodElkOiAncm1fbGVlJyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ1Byb3Bvc2VkIHRoZSByZXNvbHV0aW9uIGZvciBpbmRlcGVuZGVuY2UnLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJ0tpY2tlZCBvZmYgdGhlIHZvdGUgZm9yIGluZGVwZW5kZW5jZSEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIHN1Y2Nlc3NGZWVkYmFjazogJzEwMCUgYWNjdXJhdGUhIFlvdSBtYXN0ZXJlZCB0aGUgaGVyb2VzIG9mIDE3NzYhJyxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBhcnRpZmFjdE5hbWU6ICdUaGUgTGliZXJ0eSBRdWlsbCcsXG4gICAgYXJ0aWZhY3REZXNjcmlwdGlvbjogJ0hvbm9ycyBuYXR1cmFsIHJpZ2h0cyBhbmQgY29uc2VudCBvZiB0aGUgZ292ZXJuZWQuJyxcbiAgICBwYXNzd29yZENsdWVXb3JkOiAnUEVPUExFJyxcbiAgICBwYXNzd29yZENsdWVSZWZsZWN0aW9uOlxuICAgICAgJ0dvdmVybm1lbnQgZ2V0cyBpdHMgcG93ZXIgZnJvbSB0aGUgUEVPUExFLicsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB0eXBlIHsgRGVzdGluYXRpb24gfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBERVNUSU5BVElPTlNfUEFSVF8yOiBEZXN0aW5hdGlvbltdID0gW1xuICB7XG4gICAgaWQ6IDQsXG4gICAgeWVhckxhYmVsOiAnMTc4MVx1MjAxMzE3ODYnLFxuICAgIGxvY2F0aW9uVGl0bGU6ICdUaGUgVW5pdGVkIFN0YXRlcywgMTc4MVx1MjAxMzE3ODYnLFxuICAgIHN1YnRpdGxlOiAnQSBHb3Zlcm5tZW50IGluIFRyb3VibGUnLFxuICAgIGJhY2tncm91bmRQYXRoOiAnYXNzZXRzL2JhY2tncm91bmRzL2JnXzE3ODZfY29uZmVkZXJhdGlvbi5wbmcnLFxuICAgIGF0bW9zcGhlcmU6ICdkdXNrJyxcbiAgICBhcnJpdmFsTmFycmF0aXZlOlxuICAgICAgJ0FtZXJpY2Egd29uIHRoZSB3YXIsIGJ1dCB0aGUgQXJ0aWNsZXMgb2YgQ29uZmVkZXJhdGlvbiBhcmUgdG9vIHdlYWshIFRhcCB0aGUgbWFya2VycyB0byBpbnZlc3RpZ2F0ZS4nLFxuICAgIGNocm9ub0JsdW5kZXI6IHtcbiAgICAgIGJsdW5kZXJUZXh0OlxuICAgICAgICAnV0FSTklORyEgTXkgY2lyY3VpdHMgc2F5IHRoZSBBcnRpY2xlcyBvZiBDb25mZWRlcmF0aW9uIGdhdmUgdGhlIFByZXNpZGVudCBXQVkgdG9vIG11Y2ggcG93ZXIgdG8gdGF4IScsXG4gICAgICBjb3JyZWN0aW9uUHJvbXB0OiAnQ0hST05PLTkgaGFzIGl0IGJhY2t3YXJkcyEgRml4IHRoZSBnbGl0Y2g6JyxcbiAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnTm8hIFRoZXJlIHdhcyBOTyBQcmVzaWRlbnQgYW5kIE5PIHBvd2VyIHRvIHRheFx1MjAxNENvbmdyZXNzIHdhcyB0b28gd2VhayEnLFxuICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICBjaHJvbm9SZXBseTpcbiAgICAgICAgICAgICdCRUVQISBGaXhlZCEgVW5kZXIgdGhlIEFydGljbGVzLCBDb25ncmVzcyBjb3VsZG5cdTIwMTl0IHRheCwgbWFuYWdlIHRyYWRlLCBvciBlbmZvcmNlIGxhd3MhJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnWWVzLCB0aGUgQXJ0aWNsZXMgY3JlYXRlZCBhIHBvd2VyZnVsIGtpbmcuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGNocm9ub1JlcGx5OlxuICAgICAgICAgICAgJ0VSUk9SISBTdGF0ZXMgZmVhcmVkIGEga2luZywgc28gdGhleSBnYXZlIENvbmdyZXNzIGFsbW9zdCBubyBwb3dlciEgVHJ5IGFnYWluLicsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgaG90c3BvdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkNF9jcmlzaXNfc2ltJyxcbiAgICAgICAgdGl0bGU6ICdDb25mZWRlcmF0aW9uIENyaXNpcyBEZXNrJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ1NvbHZlIDQgQ3Jpc2VzJyxcbiAgICAgICAgaWNvbjogJ1x1MjZBMFx1RkUwRicsXG4gICAgICAgIHhQZXJjZW50OiA2MCxcbiAgICAgICAgeVBlcmNlbnQ6IDQ4LFxuICAgICAgICBzcGVha2VyTmFtZTogJ0pvaG4gRGlja2luc29uICYgSmFtZXMgTWFkaXNvbicsXG4gICAgICAgIHNwZWFrZXJSb2xlOiAnQ3Jpc2lzIFNpbXVsYXRvcicsXG4gICAgICAgIHVubG9ja3NEb2NzOiBbJ2FydGljbGVzX2NvbmZlZGVyYXRpb24nXSxcbiAgICAgICAgY2hhbGxlbmdlOiB7XG4gICAgICAgICAgdHlwZTogJ2NyaXNpc19zaW0nLFxuICAgICAgICAgIGludHJvOiAnUnVuIENvbmdyZXNzIHVuZGVyIHRoZSBBcnRpY2xlcyEgU2VlIHdoYXQgaGFwcGVucyB3aGVuIDQgY3Jpc2VzIGhpdC4nLFxuICAgICAgICAgIHNjZW5hcmlvczogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICB0aXRsZTogJ0NyaXNpcyAxOiBXYXIgRGVidCcsXG4gICAgICAgICAgICAgIHllYXI6ICcxNzgzJyxcbiAgICAgICAgICAgICAgc2l0dWF0aW9uOiAnQW1lcmljYSBvd2VzIG1pbGxpb25zIHRvIHNvbGRpZXJzLiBIb3cgY2FuIENvbmdyZXNzIHJhaXNlIG1vbmV5PycsXG4gICAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ1BvbGl0ZWx5IGFzayBzdGF0ZXNcdTIwMTRDb25ncmVzcyBjYW5ub3QgY29sbGVjdCB0YXhlcy4nLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgICAgICAgb3V0Y29tZTogJ1JpZ2h0ISBDb25ncmVzcyBoYWQgTk8gcG93ZXIgdG8gdGF4LCBhbmQgc3RhdGVzIHBhaWQgbGl0dGxlLicsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ1NlbmQgZmVkZXJhbCB0YXggY29sbGVjdG9ycyBldmVyeXdoZXJlLicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgICAgICAgb3V0Y29tZTogJ0Jsb2NrZWQhIFRoZSBBcnRpY2xlcyBiYW5uZWQgQ29uZ3Jlc3MgZnJvbSB0YXhpbmcuJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgdGl0bGU6ICdDcmlzaXMgMjogVHJhZGUgQmF0dGxlcycsXG4gICAgICAgICAgICAgIHllYXI6ICcxNzg1JyxcbiAgICAgICAgICAgICAgc2l0dWF0aW9uOiAnU3RhdGVzIHRheCBlYWNoIG90aGVyXHUyMDE5cyBmaXJld29vZCBhbmQgY3JvcHMuIENhbiBDb25ncmVzcyBzdG9wIGl0PycsXG4gICAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ05vXHUyMDE0Q29uZ3Jlc3MgY2Fubm90IHJlZ3VsYXRlIHRyYWRlIGJldHdlZW4gc3RhdGVzLicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICAgICAgICBvdXRjb21lOiAnUmlnaHQhIFN0YXRlcyBhY3RlZCBsaWtlIDEzIHJpdmFsIGNvdW50cmllcy4nLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdBc2sgdGhlIFUuUy4gUHJlc2lkZW50IHRvIGJhbiBpdC4nLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgICAgICAgIG91dGNvbWU6ICdObyBsdWNrISBUaGVyZSB3YXMgTk8gUHJlc2lkZW50IHVuZGVyIHRoZSBBcnRpY2xlcy4nLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICB0aXRsZTogJ0NyaXNpcyAzOiBXZWFrIERlZmVuc2UnLFxuICAgICAgICAgICAgICB5ZWFyOiAnMTc4NScsXG4gICAgICAgICAgICAgIHNpdHVhdGlvbjogJ0ZvcmVpZ24gc2hpcHMgdGhyZWF0ZW4gVS5TLiB0cmFkZS4gV2h5IGNhblx1MjAxOXQgQ29uZ3Jlc3MgYnVpbGQgYSBkZWZlbnNlPycsXG4gICAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ0NvbmdyZXNzIGNhbm5vdCBmb3JjZSBzdGF0ZXMgdG8gc2VuZCB0cm9vcHMgb3IgbW9uZXkuJyxcbiAgICAgICAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgIG91dGNvbWU6ICdSaWdodCEgV2l0aG91dCB0YXggb3IgZW5mb3JjZW1lbnQgcG93ZXIsIGRlZmVuc2Ugd2FzIHRvdWdoLicsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ0NvbmdyZXNzIGFscmVhZHkgb3ducyBhIGdpYW50IGZlZGVyYWwgbmF2eS4nLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgICAgICAgIG91dGNvbWU6ICdOb3BlISBDb25ncmVzcyBsYWNrZWQgc3RlYWR5IG1vbmV5IGFuZCBlbmZvcmNlbWVudCBwb3dlci4nLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICB0aXRsZTogJ0NyaXNpcyA0OiBTdGF0ZSBEaXNwdXRlcycsXG4gICAgICAgICAgICAgIHllYXI6ICcxNzg2JyxcbiAgICAgICAgICAgICAgc2l0dWF0aW9uOiAnU3RhdGVzIGFyZ3VlIG92ZXIgYm9yZGVycyBhbmQgcHJpbnQgZGlmZmVyZW50IG1vbmV5LiBXaHkgY2FuXHUyMDE5dCBjb3VydHMgZml4IGl0PycsXG4gICAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ05vIG5hdGlvbmFsIGNvdXJ0c1x1MjAxNGFuZCBjaGFuZ2luZyB0aGUgQXJ0aWNsZXMgdGFrZXMgYWxsIDEzIHN0YXRlcyEnLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgICAgICAgb3V0Y29tZTogJ1JpZ2h0ISBOZWVkaW5nIGFsbCAxMyBzdGF0ZXMgbWFkZSBmaXhpbmcgdGhlIEFydGljbGVzIG5lYXJseSBpbXBvc3NpYmxlLicsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ1RoZSBVLlMuIFN1cHJlbWUgQ291cnQgc2V0dGxlcyBpdCBpbW1lZGlhdGVseS4nLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgICAgICAgIG91dGNvbWU6ICdUaGVyZSB3YXMgbm8gU3VwcmVtZSBDb3VydCB1bnRpbCB0aGUgVS5TLiBDb25zdGl0dXRpb24hJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGNsb3NpbmdOb3RlOlxuICAgICAgICAgICAgJ1Rha2Vhd2F5OiBUaGUgQXJ0aWNsZXMgaGVscGVkIHdpbiB0aGUgd2FyLCBidXQgQW1lcmljYSBuZWVkZWQgYSBzdHJvbmdlciBuYXRpb25hbCBnb3Zlcm5tZW50LicsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Q0X3NoYXlzX3JlYmVsbGlvbicsXG4gICAgICAgIHRpdGxlOiAnQ291cnRob3VzZSBTdGVwcyAoMTc4NiknLFxuICAgICAgICBzaG9ydExhYmVsOiAnVGFsayB0byBTaGF5cyAmIFdhc2hpbmd0b24nLFxuICAgICAgICBpY29uOiAnXHVEODNEXHVERDI1JyxcbiAgICAgICAgeFBlcmNlbnQ6IDI0LFxuICAgICAgICB5UGVyY2VudDogNTYsXG4gICAgICAgIHNwZWFrZXJOYW1lOiAnRGFuaWVsIFNoYXlzICYgR2VvcmdlIFdhc2hpbmd0b24nLFxuICAgICAgICBzcGVha2VyUm9sZTogJzE3ODYgV2FrZS1VcCBDYWxsJyxcbiAgICAgICAgY2hhbGxlbmdlOiB7XG4gICAgICAgICAgdHlwZTogJ2RpYWxvZ3VlJyxcbiAgICAgICAgICBzdGVwczogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBzcGVha2VyOiAnRGFuaWVsIFNoYXlzJyxcbiAgICAgICAgICAgICAgcm9sZTogJ1ZldGVyYW4gJiBGYXJtZXIgKDE3ODYpJyxcbiAgICAgICAgICAgICAgYXZhdGFyRW1vamk6ICdcdUQ4M0NcdURGM0UnLFxuICAgICAgICAgICAgICBhdmF0YXJDb2xvcjogJyM5YzQyMjEnLFxuICAgICAgICAgICAgICB0ZXh0OiAnSSBmb3VnaHQgZm9yIGZyZWVkb20sIHlldCBjcnVzaGluZyBkZWJ0cyBhcmUgdGFraW5nIG91ciBmYXJtcyEgRmFybWVycyBtYXJjaGVkIHRvIHNodXQgZG93biB0aGUgY291cnRzLicsXG4gICAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ1doeSBjb3VsZG5cdTIwMTl0IENvbmdyZXNzIHN0ZXAgaW4gdG8gaGVscCB5b3U/JyxcbiAgICAgICAgICAgICAgICAgIHJlc3BvbnNlOiAnQ29uZ3Jlc3MgaXMgYnJva2UhIFVuZGVyIHRoZSBBcnRpY2xlcywgdGhleSBoYXZlIG5vIG1vbmV5IGFuZCBubyBwb3dlciB0byBmaXggb3VyIGNyaXNpcyEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0RhbmllbCBTaGF5cycsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ1RoZSB3ZWFrIEFydGljbGVzIGxlZnQgYm90aCBmYXJtZXJzIGFuZCBsZWFkZXJzIGZydXN0cmF0ZWQuJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdXaGF0IGRpZCB5b3UgaG9wZSBzaHV0dGluZyB0aGUgY291cnRzIHdvdWxkIGRvPycsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ1N0b3AganVkZ2VzIGZyb20gdGFraW5nIG91ciBsYW5kIHVudGlsIGxhd21ha2VycyBoZWxwZWQgc3RydWdnbGluZyB2ZXRlcmFucyEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0RhbmllbCBTaGF5cycsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ1NoYXlzXHUyMDE5IFJlYmVsbGlvbiBzaG9ja2VkIGxlYWRlcnMgYWNyb3NzIGFsbCAxMyBzdGF0ZXMuJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBzcGVha2VyOiAnR2VvcmdlIFdhc2hpbmd0b24nLFxuICAgICAgICAgICAgICByb2xlOiAnTW91bnQgVmVybm9uICgxNzg2KScsXG4gICAgICAgICAgICAgIGF2YXRhckVtb2ppOiAnXHVEODNDXHVERjk2XHVGRTBGJyxcbiAgICAgICAgICAgICAgYXZhdGFyQ29sb3I6ICcjMmM1MjgyJyxcbiAgICAgICAgICAgICAgdGV4dDogJ1VucmVzdCBicm9rZSBvdXQgaW4gTWFzc2FjaHVzZXR0cyBhbmQgQ29uZ3Jlc3Mgd2FzIGhlbHBsZXNzISBXaGF0IGRvZXMgdGhpcyBjcmlzaXMgdGVsbCB1cywgdHJhdmVsZXI/JyxcbiAgICAgICAgICAgICAgYXV0aGVudGljUXVvdGU6IHtcbiAgICAgICAgICAgICAgICB0ZXh0OiAnXCJUaGVyZSBhcmUgY29tYnVzdGlibGVzIGluIGV2ZXJ5IFN0YXRlLCB3aGljaCBhIHNwYXJrIG1pZ2h0IHNldCBmaXJlIHRvLlwiJyxcbiAgICAgICAgICAgICAgICBjaXRhdGlvbjogJ0dlb3JnZSBXYXNoaW5ndG9uICgxNzg2KScsXG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ0FtZXJpY2EgbmVlZHMgYSBzdHJvbmdlciBuYXRpb25hbCBnb3Zlcm5tZW50XHUyMDE0Y2FsbCBhIGNvbnZlbnRpb24hJyxcbiAgICAgICAgICAgICAgICAgIHJlc3BvbnNlOiAnRXhhY3RseSEgSSB3aWxsIGhlYWQgdG8gUGhpbGFkZWxwaGlhIGluIDE3ODcgdG8gaGVscCBmaXggdGhpcyEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0dlb3JnZSBXYXNoaW5ndG9uJyxcbiAgICAgICAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnU2hheXNcdTIwMTkgUmViZWxsaW9uIHNwYXJrZWQgdGhlIENvbnN0aXR1dGlvbmFsIENvbnZlbnRpb24hJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdEbyBub3RoaW5nXHUyMDE0dGhlIEFydGljbGVzIHdvcmsgd2l0aCB6ZXJvIHByb2JsZW1zLicsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ05vdCBhdCBhbGwhIENvbmdyZXNzIGNvdWxkblx1MjAxOXQgZXZlbiBrZWVwIG9yZGVyIGR1cmluZyBhbiBlbWVyZ2VuY3kuJyxcbiAgICAgICAgICAgICAgICAgIHNwZWFrZXI6ICdHZW9yZ2UgV2FzaGluZ3RvbicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGluayBhYm91dCB3aHkgV2FzaGluZ3RvbiB3YXMgc28gd29ycmllZCBpbiAxNzg2LicsXG4gICAgICAgICAgICAgICAgICBhZHZhbmNlczogZmFsc2UsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDRfcmVsaWdpb3VzX2ZyZWVkb20nLFxuICAgICAgICB0aXRsZTogJ1ZpcmdpbmlhIEFzc2VtYmx5IERpc3BhdGNoJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ1RhbGsgdG8gSmVmZmVyc29uICYgTWFkaXNvbicsXG4gICAgICAgIGljb246ICdcdUQ4M0RcdURENEFcdUZFMEYnLFxuICAgICAgICB4UGVyY2VudDogODAsXG4gICAgICAgIHlQZXJjZW50OiA2MCxcbiAgICAgICAgc3BlYWtlck5hbWU6ICdUaG9tYXMgSmVmZmVyc29uICYgSmFtZXMgTWFkaXNvbicsXG4gICAgICAgIHNwZWFrZXJSb2xlOiAnUmVsaWdpb3VzIEZyZWVkb20gKDE3ODYpJyxcbiAgICAgICAgdW5sb2Nrc0RvY3M6IFsndmFfc3RhdHV0ZV9yZWxpZ2lvbiddLFxuICAgICAgICBjaGFsbGVuZ2U6IHtcbiAgICAgICAgICB0eXBlOiAnZGlhbG9ndWUnLFxuICAgICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIHNwZWFrZXI6ICdUaG9tYXMgSmVmZmVyc29uJyxcbiAgICAgICAgICAgICAgcm9sZTogJ1ZpcmdpbmlhIFN0YXR1dGUgZm9yIFJlbGlnaW91cyBGcmVlZG9tJyxcbiAgICAgICAgICAgICAgYXZhdGFyRW1vamk6ICdcdUQ4M0VcdURFQjYnLFxuICAgICAgICAgICAgICBhdmF0YXJDb2xvcjogJyMyYjZjYjAnLFxuICAgICAgICAgICAgICB0ZXh0OiAnSW4gMTc4NiwgSmFtZXMgTWFkaXNvbiBoZWxwZWQgcGFzcyBteSBsYXcgZm9yIHJlbGlnaW91cyBmcmVlZG9tISBBc2sgbWUgd2h5IElcdTIwMTltIHNvIHByb3VkIG9mIGl0LicsXG4gICAgICAgICAgICAgIGF1dGhlbnRpY1F1b3RlOiB7XG4gICAgICAgICAgICAgICAgdGV4dDogJ1wiTm8gbWFuIHNoYWxsIGJlIGNvbXBlbGxlZCB0byBmcmVxdWVudCBvciBzdXBwb3J0IGFueSByZWxpZ2lvdXMgd29yc2hpcC4uLiBhbGwgbWVuIHNoYWxsIGJlIGZyZWUgdG8gcHJvZmVzcy4uLiB0aGVpciBvcGluaW9uIGluIG1hdHRlcnMgb2YgcmVsaWdpb24uXCInLFxuICAgICAgICAgICAgICAgIGNpdGF0aW9uOiAnVmlyZ2luaWEgU3RhdHV0ZSBmb3IgUmVsaWdpb3VzIEZyZWVkb20gKDE3ODYpJyxcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnV2hhdCBkaWQgeW91ciBsYXcgY2hhbmdlIGluIFZpcmdpbmlhPycsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ0l0IGVuZGVkIHRheGVzIGZvciBvbmUgb2ZmaWNpYWwgY2h1cmNoXHUyMDE0cGVvcGxlIGNhbiBjaG9vc2UgdGhlaXIgb3duIGZhaXRoIGZyZWVseSEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ1Rob21hcyBKZWZmZXJzb24nLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdKZWZmZXJzb24gZXZlbiBoYWQgdGhpcyBsYXcgY2FydmVkIG9uIGhpcyB0b21ic3RvbmUhJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdEaWQgdGhpcyBpZGVhIGhlbHAgdGhlIFUuUy4gQ29uc3RpdHV0aW9uIGxhdGVyPycsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ1llcyEgSXQgZGlyZWN0bHkgaW5zcGlyZWQgdGhlIEZpcnN0IEFtZW5kbWVudFx1MjAxOXMgZnJlZWRvbSBvZiByZWxpZ2lvbiEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ1Rob21hcyBKZWZmZXJzb24nLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGUgMTc4NiBzdGF0dXRlIHNoYXBlZCB0aGUgRmlyc3QgQW1lbmRtZW50IScsXG4gICAgICAgICAgICAgICAgICBhZHZhbmNlczogdHJ1ZSxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgc3BlYWtlcjogJ0phbWVzIE1hZGlzb24nLFxuICAgICAgICAgICAgICByb2xlOiAnVmlyZ2luaWEgTGVnaXNsYXRvciAoMTc4NiknLFxuICAgICAgICAgICAgICBhdmF0YXJFbW9qaTogJ1x1RDgzRFx1RENENicsXG4gICAgICAgICAgICAgIGF2YXRhckNvbG9yOiAnIzNiNTk5OCcsXG4gICAgICAgICAgICAgIHRleHQ6ICdRdWljayBjaGVjayEgV2hhdCBiaWcgcHJpbmNpcGxlIGRpZCBKZWZmZXJzb25cdTIwMTlzIDE3ODYgbGF3IGVzdGFibGlzaD8nLFxuICAgICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdGcmVlZG9tIG9mIHJlbGlnaW9uXHUyMDE0Z292ZXJubWVudCBjYW5ub3QgZm9yY2UgYW55b25lXHUyMDE5cyBmYWl0aCEnLFxuICAgICAgICAgICAgICAgICAgcmVzcG9uc2U6ICdZZXMhIEZhaXRoIG11c3QgYWx3YXlzIGJlIGEgZnJlZSBwZXJzb25hbCBjaG9pY2UhJyxcbiAgICAgICAgICAgICAgICAgIHNwZWFrZXI6ICdKYW1lcyBNYWRpc29uJyxcbiAgICAgICAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnSW5zcGlyZWQgdGhlIEZpcnN0IEFtZW5kbWVudCBpbiB0aGUgQmlsbCBvZiBSaWdodHMhJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdFdmVyeSBzdGF0ZSBtdXN0IHBpY2sgb25lIG9mZmljaWFsIGNodXJjaCBwYWlkIGJ5IHRheGVzLicsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ05vXHUyMDE0dGhhdFx1MjAxOXMgdGhlIG9sZCBydWxlIHRoaXMgbGF3IGVuZGVkIScsXG4gICAgICAgICAgICAgICAgICBzcGVha2VyOiAnSmFtZXMgTWFkaXNvbicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdObyBvbmUgY2FuIGJlIGZvcmNlZCB0byBzdXBwb3J0IGEgY2h1cmNoLicsXG4gICAgICAgICAgICAgICAgICBhZHZhbmNlczogZmFsc2UsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBhcnRpZmFjdE5hbWU6ICdUaGUgTGFudGVybiBvZiBDb25zY2llbmNlJyxcbiAgICBhcnRpZmFjdERlc2NyaXB0aW9uOiAnTWFya3MgbGVzc29ucyBsZWFybmVkIGFuZCByZWxpZ2lvdXMgZnJlZWRvbS4nLFxuICAgIHBhc3N3b3JkQ2x1ZVdvcmQ6ICdTVEFORCcsXG4gICAgcGFzc3dvcmRDbHVlUmVmbGVjdGlvbjpcbiAgICAgICdBbWVyaWNhIG5lZWRlZCBhIHN0cm9uZ2VyIHVuaW9uIHRvIFNUQU5EIHRvZ2V0aGVyLicsXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICB5ZWFyTGFiZWw6ICcxNzg3XHUyMDEzMTc4OCcsXG4gICAgbG9jYXRpb25UaXRsZTogJ1BoaWxhZGVscGhpYSwgMTc4N1x1MjAxMzE3ODgnLFxuICAgIHN1YnRpdGxlOiAnVGhlIENvbnN0aXR1dGlvbmFsIENvbnZlbnRpb24nLFxuICAgIGJhY2tncm91bmRQYXRoOiAnYXNzZXRzL2JhY2tncm91bmRzL2JnXzE3ODdfY29udmVudGlvbi5wbmcnLFxuICAgIGF0bW9zcGhlcmU6ICdzdW5iZWFtcycsXG4gICAgYXJyaXZhbE5hcnJhdGl2ZTpcbiAgICAgICdCbGF6aW5nIHN1bW1lciBpbnNpZGUgSW5kZXBlbmRlbmNlIEhhbGwhIFRhcCB0aGUgbWFya2VycyB0byBoZWxwIDU1IGRlbGVnYXRlcyBidWlsZCB0aGUgQ29uc3RpdHV0aW9uLicsXG4gICAgY2hyb25vQmx1bmRlcjoge1xuICAgICAgYmx1bmRlclRleHQ6XG4gICAgICAgICdFQVNZIFBFQVNZISBBbGwgNTUgZGVsZWdhdGVzIGFncmVlZCBvbiB0aGUgQ29uc3RpdHV0aW9uIGluIHRlbiBtaW51dGVzIHdpdGggWkVSTyBhcmd1bWVudHMhJyxcbiAgICAgIGNvcnJlY3Rpb25Qcm9tcHQ6ICdUZWxsIENIUk9OTy05IHdoYXQgcmVhbGx5IGhhcHBlbmVkOicsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1RoZXkgZGViYXRlZCBhbGwgc3VtbWVyIGFuZCB1c2VkIHRvdWdoIGNvbXByb21pc2VzIScsXG4gICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgIGNocm9ub1JlcGx5OlxuICAgICAgICAgICAgJ0ZPVVIgTU9OVEhTIG9mIGRlYmF0ZT8hIEZpeGVkISBDb21wcm9taXNlIHNhdmVkIHRoZSBDb252ZW50aW9uIGluIDE3ODchJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnVGhleSBjb3BpZWQgTWFnbmEgQ2FydGEgd29yZCBmb3Igd29yZCBiZWZvcmUgbHVuY2guJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGNocm9ub1JlcGx5OlxuICAgICAgICAgICAgJ0JaWlpUISBJdCB3YXMgYSBicmFuZC1uZXcgcGxhbiBmb3JnZWQgdGhyb3VnaCBtb250aHMgb2YgZGViYXRlIScsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgaG90c3BvdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkNV9wbGFuc19jb21wcm9taXNlcycsXG4gICAgICAgIHRpdGxlOiAnQ29udmVudGlvbiBEZWJhdGUgRmxvb3InLFxuICAgICAgICBzaG9ydExhYmVsOiAnUGxhbnMgJiBDb21wcm9taXNlcycsXG4gICAgICAgIGljb246ICdcdUQ4M0NcdURGREJcdUZFMEYnLFxuICAgICAgICB4UGVyY2VudDogMjUsXG4gICAgICAgIHlQZXJjZW50OiA1NixcbiAgICAgICAgc3BlYWtlck5hbWU6ICdNYWRpc29uLCBQYXRlcnNvbiAmIFNoZXJtYW4nLFxuICAgICAgICBzcGVha2VyUm9sZTogJ0NvbXByb21pc2UgUXVpeicsXG4gICAgICAgIHVubG9ja3NEb2NzOiBbJ3ZpcmdpbmlhX3BsYW4nLCAnbmV3X2plcnNleV9wbGFuJ10sXG4gICAgICAgIGNoYWxsZW5nZToge1xuICAgICAgICAgIHR5cGU6ICdxdWl6JyxcbiAgICAgICAgICBpbnRybzogJ0JpZyBzdGF0ZXMgYW5kIHNtYWxsIHN0YXRlcyBhcmUgc3R1Y2shIFNvbHZlIDMga2V5IDE3ODcgZGViYXRlcy4nLFxuICAgICAgICAgIHF1ZXN0aW9uczogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBwcm9tcHQ6ICcxLiBIb3cgZGlkIHRoZSBWaXJnaW5pYSBQbGFuIGFuZCBOZXcgSmVyc2V5IFBsYW4gY2xhc2g/JyxcbiAgICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnVmlyZ2luaWE6IHZvdGVzIGJ5IHBvcHVsYXRpb24uIE5ldyBKZXJzZXk6IGVxdWFsIHZvdGVzIGZvciBldmVyeSBzdGF0ZS4nLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdTcG90IG9uISBCaWcgc3RhdGVzIHdhbnRlZCBwb3B1bGF0aW9uOyBzbWFsbCBzdGF0ZXMgd2FudGVkIGVxdWFsIHZvdGVzLicsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ1ZpcmdpbmlhIHdhbnRlZCBhIGtpbmc7IE5ldyBKZXJzZXkgd2FudGVkIHplcm8gc3RhdGVzLicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGV5IGNsYXNoZWQgb3ZlciBob3cgc3RhdGVzIGdvdCB2b3RlcyBpbiBDb25ncmVzcyEnLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBwcm9tcHQ6ICcyLiBIb3cgZGlkIHRoZSBHcmVhdCBDb21wcm9taXNlIGJyZWFrIHRoZSB0aWU/JyxcbiAgICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnVHdvIGhvdXNlczogSG91c2UgKGJ5IHBvcHVsYXRpb24pICsgU2VuYXRlICgyIGVxdWFsIHNlbmF0b3JzIHBlciBzdGF0ZSkuJyxcbiAgICAgICAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnWWVzISBCb3RoIGJpZyBhbmQgc21hbGwgc3RhdGVzIGdvdCBhIGZhaXIgdm9pY2UhJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnT25seSB0aGUgdGhyZWUgYmlnZ2VzdCBzdGF0ZXMgZ2V0IHRvIHZvdGUuJyxcbiAgICAgICAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ1RoZSBHcmVhdCBDb21wcm9taXNlIGJ1aWx0IFRXTyBob3VzZXMgaW4gQ29uZ3Jlc3MuJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgcHJvbXB0OiAnMy4gV2hhdCBkaWQgdGhlIFRocmVlLUZpZnRocyBDb21wcm9taXNlIGRvPycsXG4gICAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ0NvdW50ZWQgMy81IG9mIGVuc2xhdmVkIHBlb3BsZSBmb3Igc3RhdGUgdm90ZXMgJiB0YXhlc1x1MjAxNGFuIGluanVzdGljZSB0aGF0IGRlbmllZCB0aGVtIGZyZWVkb20uJyxcbiAgICAgICAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnQWNjdXJhdGUuIEl0IHN0YXllZCB1bnRpbCB0aGUgQ2l2aWwgV2FyIGFuZCAxM3RoICYgMTR0aCBBbWVuZG1lbnRzLicsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ0ZyZWVkIHRocmVlLWZpZnRocyBvZiBlbnNsYXZlZCBwZW9wbGUgaW4gMTc4Ny4nLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnTm9cdTIwMTRpdCBkaWQgTk9UIGZyZWUgYW55b25lLiBJdCBjb3VudGVkIDMvNSBmb3Igc3RhdGUgcmVwcmVzZW50YXRpb24uJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkNV9icmFuY2hlc19jaGVja3MnLFxuICAgICAgICB0aXRsZTogJ0FyY2hpdGVjdHVyZSBvZiBQb3dlcicsXG4gICAgICAgIHNob3J0TGFiZWw6ICdTb3J0IDMgQnJhbmNoZXMnLFxuICAgICAgICBpY29uOiAnXHUyNjk5XHVGRTBGJyxcbiAgICAgICAgeFBlcmNlbnQ6IDUwLFxuICAgICAgICB5UGVyY2VudDogNDQsXG4gICAgICAgIHNwZWFrZXJOYW1lOiAnSmFtZXMgTWFkaXNvbicsXG4gICAgICAgIHNwZWFrZXJSb2xlOiAnMyBCcmFuY2hlcyBTb3J0aW5nIEdhbWUnLFxuICAgICAgICB1bmxvY2tzRG9jczogWyd1c19jb25zdGl0dXRpb24nXSxcbiAgICAgICAgY2hhbGxlbmdlOiB7XG4gICAgICAgICAgdHlwZTogJ3NvcnRfYnVja2V0cycsXG4gICAgICAgICAgaW50cm86ICdTcGxpdCBwb3dlciBhY3Jvc3MgMyBicmFuY2hlcyBzbyBubyBzaW5nbGUgbGVhZGVyIGJlY29tZXMgYSB0eXJhbnQhJyxcbiAgICAgICAgICBpbnN0cnVjdGlvbjogJ1NvcnQgZWFjaCBwb3dlciBpbnRvIHRoZSByaWdodCBicmFuY2g6JyxcbiAgICAgICAgICBidWNrZXRzOiBbXG4gICAgICAgICAgICB7IGlkOiAnbGVnaXNsYXRpdmUnLCBsYWJlbDogJ0xlZ2lzbGF0aXZlJywgc3ViOiAnQ29uZ3Jlc3MgKE1ha2VzKScgfSxcbiAgICAgICAgICAgIHsgaWQ6ICdleGVjdXRpdmUnLCBsYWJlbDogJ0V4ZWN1dGl2ZScsIHN1YjogJ1ByZXNpZGVudCAoRW5mb3JjZXMpJyB9LFxuICAgICAgICAgICAgeyBpZDogJ2p1ZGljaWFsJywgbGFiZWw6ICdKdWRpY2lhbCcsIHN1YjogJ0NvdXJ0cyAoSW50ZXJwcmV0cyknIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBpdGVtczogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2IxJyxcbiAgICAgICAgICAgICAgbGFiZWw6ICdXcml0ZXMgbGF3cywgc2V0cyB0YXhlcywgYW5kIGNhbiBvdmVycmlkZSBhIHZldG8nLFxuICAgICAgICAgICAgICBjb3JyZWN0QnVja2V0OiAnbGVnaXNsYXRpdmUnLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJ0NvbmdyZXNzIG1ha2VzIGxhd3MgYW5kIGNoZWNrcyB0aGUgUHJlc2lkZW50IScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2IyJyxcbiAgICAgICAgICAgICAgbGFiZWw6ICdFbmZvcmNlcyBmZWRlcmFsIGxhd3MsIGxlYWRzIHRoZSBtaWxpdGFyeSwgYW5kIGNhbiB2ZXRvIGJpbGxzJyxcbiAgICAgICAgICAgICAgY29ycmVjdEJ1Y2tldDogJ2V4ZWN1dGl2ZScsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnVGhlIFByZXNpZGVudCBlbmZvcmNlcyBsYXdzIGFuZCBjYW4gdmV0byEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdiMycsXG4gICAgICAgICAgICAgIGxhYmVsOiAnSW50ZXJwcmV0cyB0aGUgQ29uc3RpdHV0aW9uIGFuZCBzZXR0bGVzIHN0YXRlIGRpc3B1dGVzJyxcbiAgICAgICAgICAgICAgY29ycmVjdEJ1Y2tldDogJ2p1ZGljaWFsJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdGZWRlcmFsIGNvdXJ0cyBpbnRlcnByZXQgbGF3cyEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdiNCcsXG4gICAgICAgICAgICAgIGxhYmVsOiAnUGlja3MgZmVkZXJhbCBqdWRnZXMgYW5kIG1ha2VzIHRyZWF0aWVzJyxcbiAgICAgICAgICAgICAgY29ycmVjdEJ1Y2tldDogJ2V4ZWN1dGl2ZScsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnVGhlIFByZXNpZGVudCBub21pbmF0ZXMganVkZ2VzIChTZW5hdGUgY29uZmlybXMpIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2I1JyxcbiAgICAgICAgICAgICAgbGFiZWw6ICdBcHByb3ZlcyBmZWRlcmFsIGJ1ZGdldHMgYW5kIGNvbmZpcm1zIGFwcG9pbnRtZW50cycsXG4gICAgICAgICAgICAgIGNvcnJlY3RCdWNrZXQ6ICdsZWdpc2xhdGl2ZScsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQ29uZ3Jlc3MgY2hlY2tzIHRoZSBvdGhlciBicmFuY2hlcyEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIHN1Y2Nlc3NGZWVkYmFjazogJ1Bvd2VyIGJhbGFuY2VkISBZb3UgbWFzdGVyZWQgU2VwYXJhdGlvbiBvZiBQb3dlcnMhJyxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDVfcHJlYW1ibGUnLFxuICAgICAgICB0aXRsZTogJ0dvdXZlcm5ldXIgTW9ycmlzXHUyMDE5cyBEZXNrJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJzYgUHJlYW1ibGUgR29hbHMnLFxuICAgICAgICBpY29uOiAnXHVEODNEXHVEQ0RDJyxcbiAgICAgICAgeFBlcmNlbnQ6IDc0LFxuICAgICAgICB5UGVyY2VudDogNTgsXG4gICAgICAgIHNwZWFrZXJOYW1lOiAnR291dmVybmV1ciBNb3JyaXMnLFxuICAgICAgICBzcGVha2VyUm9sZTogJ1ByZWFtYmxlIE1hdGNoIEdhbWUnLFxuICAgICAgICBjaGFsbGVuZ2U6IHtcbiAgICAgICAgICB0eXBlOiAnbWF0Y2gnLFxuICAgICAgICAgIGludHJvOiAnTWF0Y2ggYWxsIDYgZ29hbHMgb2YgdGhlIFByZWFtYmxlOiBcIldlIHRoZSBQZW9wbGUuLi5cIicsXG4gICAgICAgICAgaW5zdHJ1Y3Rpb246ICdUYXAgYSBwaHJhc2Ugb24gdGhlIGxlZnQsIHRoZW4gaXRzIG1lYW5pbmcgb24gdGhlIHJpZ2h0LicsXG4gICAgICAgICAgcGFpcnM6IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdwMScsXG4gICAgICAgICAgICAgIGxlZnRMYWJlbDogJ0Zvcm0gYSBtb3JlIHBlcmZlY3QgVW5pb24nLFxuICAgICAgICAgICAgICByaWdodElkOiAncnAxJyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ1VuaXRlIHRoZSBzdGF0ZXMgc3Ryb25nZXIgdGhhbiBiZWZvcmUnLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJ0Jyb3VnaHQgcml2YWwgc3RhdGVzIHRvZ2V0aGVyIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3AyJyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnRXN0YWJsaXNoIEp1c3RpY2UnLFxuICAgICAgICAgICAgICByaWdodElkOiAncnAyJyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ0NyZWF0ZSBmYWlyIGxhd3MgYW5kIGNvdXJ0cyBmb3IgYWxsJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdLZXB0IGRpc3B1dGVzIGZhaXIuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAncDMnLFxuICAgICAgICAgICAgICBsZWZ0TGFiZWw6ICdFbnN1cmUgZG9tZXN0aWMgVHJhbnF1aWxpdHknLFxuICAgICAgICAgICAgICByaWdodElkOiAncnAzJyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ0tlZXAgcGVhY2UgYW5kIG9yZGVyIGF0IGhvbWUnLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJ1ByZXZlbnRlZCB1bnJlc3QgbGlrZSBTaGF5c1x1MjAxOSBSZWJlbGxpb24uJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAncDQnLFxuICAgICAgICAgICAgICBsZWZ0TGFiZWw6ICdQcm92aWRlIGZvciB0aGUgY29tbW9uIGRlZmVuc2UnLFxuICAgICAgICAgICAgICByaWdodElkOiAncnA0JyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ1Byb3RlY3QgdGhlIHdob2xlIG5hdGlvbiB0b2dldGhlcicsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnS2VwdCB0aGUgY291bnRyeSBzYWZlLicsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ3A1JyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnUHJvbW90ZSB0aGUgZ2VuZXJhbCBXZWxmYXJlJyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3JwNScsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdTdXBwb3J0IHRoZSB3ZWxsLWJlaW5nIG9mIGNpdGl6ZW5zJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdIZWxwZWQgdGhlIG5hdGlvbiB0aHJpdmUuJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAncDYnLFxuICAgICAgICAgICAgICBsZWZ0TGFiZWw6ICdTZWN1cmUgdGhlIEJsZXNzaW5ncyBvZiBMaWJlcnR5JyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3JwNicsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdQcm90ZWN0IGZyZWVkb20gZm9yIHRvZGF5IGFuZCB0aGUgZnV0dXJlJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdHdWFyZGVkIGxpYmVydHkgZm9yIGZ1dHVyZSBnZW5lcmF0aW9ucyEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIHN1Y2Nlc3NGZWVkYmFjazogJ0FsbCA2IFByZWFtYmxlIGdvYWxzIHVubG9ja2VkIScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Q1X3JhdGlmaWNhdGlvbicsXG4gICAgICAgIHRpdGxlOiAnUmF0aWZpY2F0aW9uIERlYmF0ZSBIYWxsJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ1RhbGsgdG8gRnJhbmtsaW4sIEhlbnJ5ICYgTWFkaXNvbicsXG4gICAgICAgIGljb246ICdcdUQ4M0RcdURERTNcdUZFMEYnLFxuICAgICAgICB4UGVyY2VudDogNTAsXG4gICAgICAgIHlQZXJjZW50OiA2OCxcbiAgICAgICAgc3BlYWtlck5hbWU6ICdGcmFua2xpbiwgSGVucnkgJiBNYWRpc29uJyxcbiAgICAgICAgc3BlYWtlclJvbGU6ICdSYXRpZmljYXRpb24gVGFsa3MgKDE3ODdcdTIwMTMxNzg4KScsXG4gICAgICAgIHVubG9ja3NEb2NzOiBbJ2ZlZGVyYWxpc3RfcGFwZXJzJ10sXG4gICAgICAgIGNoYWxsZW5nZToge1xuICAgICAgICAgIHR5cGU6ICdkaWFsb2d1ZScsXG4gICAgICAgICAgc3RlcHM6IFtcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgc3BlYWtlcjogJ0JlbmphbWluIEZyYW5rbGluJyxcbiAgICAgICAgICAgICAgcm9sZTogJ0VsZGVyIFN0YXRlc21hbiAoMTc4NyknLFxuICAgICAgICAgICAgICBhdmF0YXJFbW9qaTogJ1x1RDgzRFx1REM1MycsXG4gICAgICAgICAgICAgIGF2YXRhckNvbG9yOiAnIzZiNDZjMScsXG4gICAgICAgICAgICAgIHRleHQ6ICdXZSBqdXN0IGZpbmlzaGVkIHNpZ25pbmcgdGhlIENvbnN0aXR1dGlvbiEgQSBjaXRpemVuIG91dHNpZGUgYXNrZWQgd2hhdCBraW5kIG9mIGdvdmVybm1lbnQgd2UgYnVpbHQuIFdhbnQgdG8gaGVhciBteSBmYW1vdXMgcmVwbHk/JyxcbiAgICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnRHIuIEZyYW5rbGluLCBkaWQgeW91IGJ1aWxkIGEgbW9uYXJjaHkgb3IgYSByZXB1YmxpYz8nLFxuICAgICAgICAgICAgICAgICAgcmVzcG9uc2U6ICdBIHJlcHVibGljXHUyMDE0aWYgeW91IGNhbiBrZWVwIGl0ISBDaXRpemVucyBtdXN0IHN0YXkgaW5mb3JtZWQgYW5kIGludm9sdmVkIScsXG4gICAgICAgICAgICAgICAgICBzcGVha2VyOiAnQmVuamFtaW4gRnJhbmtsaW4nLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdGcmFua2xpbiByZW1pbmRlZCBBbWVyaWNhbnMgdGhhdCBkZW1vY3JhY3kgZGVwZW5kcyBvbiBhY3RpdmUgY2l0aXplbnMhJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdJcyB0aGUgQ29uc3RpdHV0aW9uIDEwMCUgcGVyZmVjdD8nLFxuICAgICAgICAgICAgICAgICAgcmVzcG9uc2U6ICdOb3RoaW5nIGh1bWFuIGlzIHBlcmZlY3QsIG15IHlvdW5nIGZyaWVuZFx1MjAxNHRoYXQgaXMgd2h5IHdlIGFkZGVkIGEgd2F5IHRvIGFtZW5kIGl0IScsXG4gICAgICAgICAgICAgICAgICBzcGVha2VyOiAnQmVuamFtaW4gRnJhbmtsaW4nLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGUgYW1lbmRtZW50IHByb2Nlc3MgbGV0cyB0aGUgQ29uc3RpdHV0aW9uIGdyb3cgYW5kIGltcHJvdmUhJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBzcGVha2VyOiAnUGF0cmljayBIZW5yeScsXG4gICAgICAgICAgICAgIHJvbGU6ICdBbnRpLUZlZGVyYWxpc3QgTGVhZGVyICgxNzg4KScsXG4gICAgICAgICAgICAgIGF2YXRhckVtb2ppOiAnXHVEODNEXHVERDI1JyxcbiAgICAgICAgICAgICAgYXZhdGFyQ29sb3I6ICcjOWIyYzJjJyxcbiAgICAgICAgICAgICAgdGV4dDogJ0hvbGQgb24hIFRoaXMgbmV3IGdvdmVybm1lbnQgbG9va3MgdG9vIHN0cm9uZ1x1MjAxNHdoZXJlIGlzIGEgd3JpdHRlbiBCaWxsIG9mIFJpZ2h0cyBwcm90ZWN0aW5nIG91ciBmcmVlZG9tcz8hJyxcbiAgICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnTXIuIEhlbnJ5LCB3aGF0IGZyZWVkb21zIGFyZSB5b3UgbW9zdCB3b3JyaWVkIGFib3V0PycsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ0ZyZWUgc3BlZWNoLCBqdXJ5IHRyaWFscywgYW5kIHJlbGlnaW91cyBsaWJlcnR5ISBQdXQgdGhlbSBpbiB3cml0aW5nIScsXG4gICAgICAgICAgICAgICAgICBzcGVha2VyOiAnUGF0cmljayBIZW5yeScsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ0FudGktRmVkZXJhbGlzdHMgcHVzaGVkIGhhcmQgZm9yIGEgd3JpdHRlbiBCaWxsIG9mIFJpZ2h0cy4nLFxuICAgICAgICAgICAgICAgICAgYWR2YW5jZXM6IHRydWUsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ0Rvblx1MjAxOXQgY2hlY2tzIGFuZCBiYWxhbmNlcyBhbHJlYWR5IGxpbWl0IHBvd2VyPycsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ0NoZWNrcyBoZWxwLCB0cmF2ZWxlciwgYnV0IEkgd29uXHUyMDE5dCB0cnVzdCBnb3Zlcm5tZW50IHdpdGhvdXQgd3JpdHRlbiByaWdodHMhJyxcbiAgICAgICAgICAgICAgICAgIHNwZWFrZXI6ICdQYXRyaWNrIEhlbnJ5JyxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnQm90aCBzaWRlcyBkZWJhdGVkIG9wZW5seSBhY3Jvc3MgdGhlIHN0YXRlcy4nLFxuICAgICAgICAgICAgICAgICAgYWR2YW5jZXM6IHRydWUsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIHNwZWFrZXI6ICdBbGV4YW5kZXIgSGFtaWx0b24gJiBKYW1lcyBNYWRpc29uJyxcbiAgICAgICAgICAgICAgcm9sZTogJ0ZlZGVyYWxpc3QgUGFwZXJzIEF1dGhvcnMnLFxuICAgICAgICAgICAgICBhdmF0YXJFbW9qaTogJ1x1MjcwRFx1RkUwRicsXG4gICAgICAgICAgICAgIGF2YXRhckNvbG9yOiAnIzJiNmNiMCcsXG4gICAgICAgICAgICAgIHRleHQ6ICdXZSB3cm90ZSA4NSBGZWRlcmFsaXN0IFBhcGVycyB0byBleHBsYWluIGNoZWNrcyBhbmQgYmFsYW5jZXMuIEhvdyBzaG91bGQgd2Ugd2luIG92ZXIgc3RhdGVzIHRoYXQgYWdyZWUgd2l0aCBNci4gSGVucnk/JyxcbiAgICAgICAgICAgICAgYXV0aGVudGljUXVvdGU6IHtcbiAgICAgICAgICAgICAgICB0ZXh0OiAnXCJBbWJpdGlvbiBtdXN0IGJlIG1hZGUgdG8gY291bnRlcmFjdCBhbWJpdGlvbi4uLiBJZiBtZW4gd2VyZSBhbmdlbHMsIG5vIGdvdmVybm1lbnQgd291bGQgYmUgbmVjZXNzYXJ5LlwiJyxcbiAgICAgICAgICAgICAgICBjaXRhdGlvbjogJ0phbWVzIE1hZGlzb24sIEZlZGVyYWxpc3QgTm8uIDUxJyxcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnUHJvbWlzZSB0byBhZGQgYSBCaWxsIG9mIFJpZ2h0cyByaWdodCBhZnRlciByYXRpZmljYXRpb24hJyxcbiAgICAgICAgICAgICAgICAgIHJlc3BvbnNlOiAnQnJpbGxpYW50ISBUaGF0IHByb21pc2Ugd29uIG92ZXIga2V5IHN0YXRlcyBpbiAxNzg4IScsXG4gICAgICAgICAgICAgICAgICBzcGVha2VyOiAnSmFtZXMgTWFkaXNvbicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ1N0cm9uZyBDb25zdGl0dXRpb24gKyBCaWxsIG9mIFJpZ2h0cyA9IEFtZXJpY2FuIGRlbW9jcmFjeSEnLFxuICAgICAgICAgICAgICAgICAgYWR2YW5jZXM6IHRydWUsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ0JhbiBBbnRpLUZlZGVyYWxpc3RzIGZyb20gc3BlYWtpbmcuJyxcbiAgICAgICAgICAgICAgICAgIHJlc3BvbnNlOiAnTmV2ZXIhIE9wZW4gZGViYXRlIGlzIGhvdyBmcmVlIHBlb3BsZSBtYWtlIGRlY2lzaW9ucy4nLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0FsZXhhbmRlciBIYW1pbHRvbicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGluayBvZiB0aGUgZmFtb3VzIHByb21pc2UgRmVkZXJhbGlzdHMgbWFkZS4nLFxuICAgICAgICAgICAgICAgICAgYWR2YW5jZXM6IGZhbHNlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgYXJ0aWZhY3ROYW1lOiAnVGhlIFJpc2luZyBTdW4gTWVkYWxsaW9uJyxcbiAgICBhcnRpZmFjdERlc2NyaXB0aW9uOiAnSG9ub3JzIGNvbXByb21pc2UgYW5kIFwiV2UgdGhlIFBlb3BsZS5cIicsXG4gICAgcGFzc3dvcmRDbHVlV29yZDogJ1VOSVRFRCcsXG4gICAgcGFzc3dvcmRDbHVlUmVmbGVjdGlvbjpcbiAgICAgICdDb21wcm9taXNlIGZvcmdlZCBhIENvbnN0aXR1dGlvbiB0byBrZWVwIHRoZSBzdGF0ZXMgVU5JVEVELicsXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICB5ZWFyTGFiZWw6ICcxNzg5XHUyMDEzMTc5MScsXG4gICAgbG9jYXRpb25UaXRsZTogJ1VuaXRlZCBTdGF0ZXMsIDE3ODlcdTIwMTMxNzkxJyxcbiAgICBzdWJ0aXRsZTogJ1RoZSBSaWdodHMgb2YgYSBOYXRpb24nLFxuICAgIGJhY2tncm91bmRQYXRoOiAnYXNzZXRzL2JhY2tncm91bmRzL2JnXzE3OTFfYmlsbG9mcmlnaHRzLnBuZycsXG4gICAgYXRtb3NwaGVyZTogJ2Rhd24nLFxuICAgIGFycml2YWxOYXJyYXRpdmU6XG4gICAgICAnRGF3biBvdmVyIEZlZGVyYWwgSGFsbCEgVGFwIHRoZSBtYXJrZXJzIHRvIHNlZSBQcmVzaWRlbnQgV2FzaGluZ3RvbiBhbmQgSmFtZXMgTWFkaXNvbiBkZWxpdmVyIHRoZSBCaWxsIG9mIFJpZ2h0cy4nLFxuICAgIGNocm9ub0JsdW5kZXI6IHtcbiAgICAgIGJsdW5kZXJUZXh0OlxuICAgICAgICAnRklOQUwgU0NBTiEgTXkgY2lyY3VpdHMgc2F5IHRoZSBCaWxsIG9mIFJpZ2h0cyB3YXMgd3JpdHRlbiBpbiAxNzc2IGFuZCBvbmx5IGhhcyBUSFJFRSBhbWVuZG1lbnRzIScsXG4gICAgICBjb3JyZWN0aW9uUHJvbXB0OiAnT25lIGxhc3QgdGltZVx1MjAxNGZpeCBDSFJPTk8tOTonLFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdObyEgTWFkaXNvbiBwcm9wb3NlZCBpdCBpbiAxNzg5LCBhbmQgc3RhdGVzIHJhdGlmaWVkIHRoZSBGSVJTVCBURU4gaW4gMTc5MSEnLFxuICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICBjaHJvbm9SZXBseTpcbiAgICAgICAgICAgICdXT09IT08hIEZpeGVkISBQcm9wb3NlZCAxNzg5LCBmaXJzdCBURU4gYW1lbmRtZW50cyByYXRpZmllZCBpbiAxNzkxIScsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ0tpbmcgR2VvcmdlIElJSSBzZW50IGl0IGFzIGEgZ2lmdCBpbiAxNzgzLicsXG4gICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICBjaHJvbm9SZXBseTpcbiAgICAgICAgICAgICdCWlpaVCEgS2luZyBHZW9yZ2UgSUlJIGRlZmluaXRlbHkgZGlkblx1MjAxOXQgd3JpdGUgb3VyIEJpbGwgb2YgUmlnaHRzIScsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gICAgaG90c3BvdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkNl9tYWRpc29uX3Byb21pc2UnLFxuICAgICAgICB0aXRsZTogJ0ZlZGVyYWwgSGFsbCBTdGVwcycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdUYWxrIHRvIFdhc2hpbmd0b24gJiBNYWRpc29uJyxcbiAgICAgICAgaWNvbjogJ1x1RDgzQ1x1REZEQlx1RkUwRicsXG4gICAgICAgIHhQZXJjZW50OiA0OCxcbiAgICAgICAgeVBlcmNlbnQ6IDQ4LFxuICAgICAgICBzcGVha2VyTmFtZTogJ0dlb3JnZSBXYXNoaW5ndG9uICYgSmFtZXMgTWFkaXNvbicsXG4gICAgICAgIHNwZWFrZXJSb2xlOiAnVGhlIEJpbGwgb2YgUmlnaHRzICgxNzg5XHUyMDEzMTc5MSknLFxuICAgICAgICB1bmxvY2tzRG9jczogWydiaWxsX29mX3JpZ2h0cyddLFxuICAgICAgICBjaGFsbGVuZ2U6IHtcbiAgICAgICAgICB0eXBlOiAnZGlhbG9ndWUnLFxuICAgICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIHNwZWFrZXI6ICdHZW9yZ2UgV2FzaGluZ3RvbicsXG4gICAgICAgICAgICAgIHJvbGU6ICdGaXJzdCBVLlMuIFByZXNpZGVudCAoMTc4OSknLFxuICAgICAgICAgICAgICBhdmF0YXJFbW9qaTogJ1x1RDgzQ1x1REY5Nlx1RkUwRicsXG4gICAgICAgICAgICAgIGF2YXRhckNvbG9yOiAnIzJjNTI4MicsXG4gICAgICAgICAgICAgIHRleHQ6ICdXZWxjb21lIHRvIHRoZSBGaXJzdCBDb25ncmVzcyEgSSB1cmdlZCBsYXdtYWtlcnMgdG8ga2VlcCBvdXIgcHJvbWlzZSBhbmQgYWRkIHdyaXR0ZW4gcmlnaHRzLiBBc2sgbWUgYW55dGhpbmchJyxcbiAgICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnTXIuIFByZXNpZGVudCwgd2h5IGFkZCBhbWVuZG1lbnRzIHNvIHNvb24/JyxcbiAgICAgICAgICAgICAgICAgIHJlc3BvbnNlOiAnS2VlcGluZyBvdXIgcHJvbWlzZSB0byB0aGUgc3RhdGVzIGJ1aWxkcyB0cnVzdCBpbiBvdXIgbmV3IENvbnN0aXR1dGlvbiEnLFxuICAgICAgICAgICAgICAgICAgc3BlYWtlcjogJ0dlb3JnZSBXYXNoaW5ndG9uJyxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnV2FzaGluZ3RvbiBiYWNrZWQgdGhlIEJpbGwgb2YgUmlnaHRzIGZyb20gZGF5IG9uZSEnLFxuICAgICAgICAgICAgICAgICAgYWR2YW5jZXM6IHRydWUsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJ1dobyBpcyBsZWFkaW5nIHRoZSBCaWxsIG9mIFJpZ2h0cyBpbiBDb25ncmVzcz8nLFxuICAgICAgICAgICAgICAgICAgcmVzcG9uc2U6ICdSZXByZXNlbnRhdGl2ZSBKYW1lcyBNYWRpc29uXHUyMDE0aGUgZHJldyByaWdodCBmcm9tIFZpcmdpbmlhXHUyMDE5cyBEZWNsYXJhdGlvbiBvZiBSaWdodHMhJyxcbiAgICAgICAgICAgICAgICAgIHNwZWFrZXI6ICdHZW9yZ2UgV2FzaGluZ3RvbicsXG4gICAgICAgICAgICAgICAgICBmZWVkYmFjazogJ01hZGlzb24gaW50cm9kdWNlZCB0aGUgYW1lbmRtZW50cyBpbiAxNzg5LicsXG4gICAgICAgICAgICAgICAgICBhZHZhbmNlczogdHJ1ZSxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgc3BlYWtlcjogJ0phbWVzIE1hZGlzb24nLFxuICAgICAgICAgICAgICByb2xlOiAnQXJjaGl0ZWN0IG9mIHRoZSBCaWxsIG9mIFJpZ2h0cycsXG4gICAgICAgICAgICAgIGF2YXRhckVtb2ppOiAnXHVEODNEXHVEQ0Q2JyxcbiAgICAgICAgICAgICAgYXZhdGFyQ29sb3I6ICcjMmI2Y2IwJyxcbiAgICAgICAgICAgICAgdGV4dDogJ0J5IDE3OTEsIHRoZSBzdGF0ZXMgcmF0aWZpZWQgdGVuIGFtZW5kbWVudHMhIFRlbGwgbWVcdTIwMTR3aGF0IGlzIHRoZSBCaWxsIG9mIFJpZ2h0c1x1MjAxOSBtYWluIGpvYj8nLFxuICAgICAgICAgICAgICBhdXRoZW50aWNRdW90ZToge1xuICAgICAgICAgICAgICAgIHRleHQ6ICdcIkEgYmlsbCBvZiByaWdodHMgaXMgd2hhdCB0aGUgcGVvcGxlIGFyZSBlbnRpdGxlZCB0byBhZ2FpbnN0IGV2ZXJ5IGdvdmVybm1lbnQgb24gZWFydGguXCInLFxuICAgICAgICAgICAgICAgIGNpdGF0aW9uOiAnVGhvbWFzIEplZmZlcnNvbiB0byBKYW1lcyBNYWRpc29uJyxcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnUHJvdGVjdCBpbmRpdmlkdWFsIGZyZWVkb21zIGFuZCBsaW1pdCBnb3Zlcm5tZW50IHBvd2VyIScsXG4gICAgICAgICAgICAgICAgICByZXNwb25zZTogJ0V4YWN0bHkhIE5vdyB0ZXN0IGFsbCB0ZW4gYW1lbmRtZW50cyBpbiBhY3Rpb24hJyxcbiAgICAgICAgICAgICAgICAgIHNwZWFrZXI6ICdKYW1lcyBNYWRpc29uJyxcbiAgICAgICAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnVGhlIEJpbGwgb2YgUmlnaHRzIGd1YXJkcyBwZXJzb25hbCBsaWJlcnRpZXMhJyxcbiAgICAgICAgICAgICAgICAgIGFkdmFuY2VzOiB0cnVlLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICdFcmFzZSB0aGUgQ29uc3RpdHV0aW9uIGFuZCBnbyBiYWNrIHRvIHRoZSBBcnRpY2xlcy4nLFxuICAgICAgICAgICAgICAgICAgcmVzcG9uc2U6ICdOb3QgYXQgYWxsISBJdCBzdHJlbmd0aGVuZWQgdGhlIENvbnN0aXR1dGlvbiBieSBwcm90ZWN0aW5nIGNpdGl6ZW5zLicsXG4gICAgICAgICAgICAgICAgICBzcGVha2VyOiAnSmFtZXMgTWFkaXNvbicsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGUgQmlsbCBvZiBSaWdodHMgYWRkcyB3cml0dGVuIHByb3RlY3Rpb25zIGZvciBsaWJlcnR5LicsXG4gICAgICAgICAgICAgICAgICBhZHZhbmNlczogZmFsc2UsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDZfYW1lbmRtZW50c18xXzUnLFxuICAgICAgICB0aXRsZTogJ1RoZSBQcmludGluZyBQcmVzcyAoMVx1MjAxMzUpJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ01hdGNoIEFtZW5kbWVudHMgMVx1MjAxMzUnLFxuICAgICAgICBpY29uOiAnXHVEODNEXHVEQ0YwJyxcbiAgICAgICAgeFBlcmNlbnQ6IDE4LFxuICAgICAgICB5UGVyY2VudDogNTYsXG4gICAgICAgIHNwZWFrZXJOYW1lOiAnQnJvYWRzaWRlIFByaW50ZXInLFxuICAgICAgICBzcGVha2VyUm9sZTogJ0FtZW5kbWVudHMgMVx1MjAxMzUgTWF0Y2gnLFxuICAgICAgICBjaGFsbGVuZ2U6IHtcbiAgICAgICAgICB0eXBlOiAnbWF0Y2gnLFxuICAgICAgICAgIGludHJvOiAnTWF0Y2ggQW1lbmRtZW50cyAxXHUyMDEzNSB0byB0aGUgZnJlZWRvbXMgdGhleSBwcm90ZWN0IScsXG4gICAgICAgICAgaW5zdHJ1Y3Rpb246ICdUYXAgYW4gYW1lbmRtZW50IG9uIHRoZSBsZWZ0LCB0aGVuIGl0cyBwcm90ZWN0aW9uIG9uIHRoZSByaWdodC4nLFxuICAgICAgICAgIHBhaXJzOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYTEnLFxuICAgICAgICAgICAgICBsZWZ0TGFiZWw6ICcxc3QgQW1lbmRtZW50JyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3JhMScsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdSZWxpZ2lvbiwgc3BlZWNoLCBwcmVzcywgYXNzZW1ibHksIGFuZCBwZXRpdGlvbicsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnRml2ZSBjb3JlIGZyZWVkb21zIG9mIGV4cHJlc3Npb24gYW5kIGZhaXRoIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2EyJyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnMm5kIEFtZW5kbWVudCcsXG4gICAgICAgICAgICAgIHJpZ2h0SWQ6ICdyYTInLFxuICAgICAgICAgICAgICByaWdodExhYmVsOiAnUmlnaHQgdG8ga2VlcCBhbmQgYmVhciBhcm1zJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdBZGRyZXNzZXMgbWlsaXRpYXMgYW5kIGJlYXJpbmcgYXJtcy4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgaWQ6ICdhMycsXG4gICAgICAgICAgICAgIGxlZnRMYWJlbDogJzNyZCBBbWVuZG1lbnQnLFxuICAgICAgICAgICAgICByaWdodElkOiAncmEzJyxcbiAgICAgICAgICAgICAgcmlnaHRMYWJlbDogJ05vIGZvcmNlZCBob3VzaW5nIG9mIHNvbGRpZXJzIGluIHBlYWNldGltZScsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQW5zd2VyZWQgdGhlIDE3NzYgY29tcGxhaW50IGFib3V0IEJyaXRpc2ggdHJvb3BzIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2E0JyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnNHRoIEFtZW5kbWVudCcsXG4gICAgICAgICAgICAgIHJpZ2h0SWQ6ICdyYTQnLFxuICAgICAgICAgICAgICByaWdodExhYmVsOiAnTm8gdW5yZWFzb25hYmxlIHNlYXJjaGVzOyB3YXJyYW50cyBuZWVkZWQnLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJ1Byb3RlY3RzIHByaXZhY3kgb2YgaG9tZXMgYW5kIGJlbG9uZ2luZ3MhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYTUnLFxuICAgICAgICAgICAgICBsZWZ0TGFiZWw6ICc1dGggQW1lbmRtZW50JyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3JhNScsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdEdWUgcHJvY2VzcyAmIHJpZ2h0IHRvIHN0YXkgc2lsZW50JyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdHdWFyYW50ZWVzIGZhaXIgbGVnYWwgc3RlcHMhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgXSxcbiAgICAgICAgICBzdWNjZXNzRmVlZGJhY2s6ICdBbWVuZG1lbnRzIDFcdTIwMTM1IG1hc3RlcmVkIScsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Q2X2FtZW5kbWVudHNfNl8xMCcsXG4gICAgICAgIHRpdGxlOiAnQ2l2aWMgTGVkZ2VyICg2XHUyMDEzMTApJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ01hdGNoIEFtZW5kbWVudHMgNlx1MjAxMzEwJyxcbiAgICAgICAgaWNvbjogJ1x1MjY5Nlx1RkUwRicsXG4gICAgICAgIHhQZXJjZW50OiA4MCxcbiAgICAgICAgeVBlcmNlbnQ6IDU0LFxuICAgICAgICBzcGVha2VyTmFtZTogJ0ZlZGVyYWwgQ2xlcmsnLFxuICAgICAgICBzcGVha2VyUm9sZTogJ0FtZW5kbWVudHMgNlx1MjAxMzEwIE1hdGNoJyxcbiAgICAgICAgY2hhbGxlbmdlOiB7XG4gICAgICAgICAgdHlwZTogJ21hdGNoJyxcbiAgICAgICAgICBpbnRybzogJ01hdGNoIEFtZW5kbWVudHMgNlx1MjAxMzEwIHRvIHRoZWlyIHByb3RlY3Rpb25zIScsXG4gICAgICAgICAgaW5zdHJ1Y3Rpb246ICdUYXAgYW4gYW1lbmRtZW50IG9uIHRoZSBsZWZ0LCB0aGVuIGl0cyBwcm90ZWN0aW9uIG9uIHRoZSByaWdodC4nLFxuICAgICAgICAgIHBhaXJzOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYTYnLFxuICAgICAgICAgICAgICBsZWZ0TGFiZWw6ICc2dGggQW1lbmRtZW50JyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3JhNicsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdTcGVlZHksIHB1YmxpYyBjcmltaW5hbCBqdXJ5IHRyaWFsICYgbGF3eWVyJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdLZWVwcyBjcmltaW5hbCB0cmlhbHMgZmFpciBhbmQgcHVibGljIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBpZDogJ2E3JyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnN3RoIEFtZW5kbWVudCcsXG4gICAgICAgICAgICAgIHJpZ2h0SWQ6ICdyYTcnLFxuICAgICAgICAgICAgICByaWdodExhYmVsOiAnSnVyeSB0cmlhbHMgaW4gZmVkZXJhbCBjaXZpbCBsYXdzdWl0cycsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnUHJvdGVjdHMganVyeSB0cmlhbHMgaW4gcHJvcGVydHkgZGlzcHV0ZXMhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYTgnLFxuICAgICAgICAgICAgICBsZWZ0TGFiZWw6ICc4dGggQW1lbmRtZW50JyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3JhOCcsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdObyB1bmZhaXIgZmluZXMgb3IgY3J1ZWwgcHVuaXNobWVudHMnLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJ0tlZXBzIGJhaWwgYW5kIHB1bmlzaG1lbnRzIGZhaXIhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYTknLFxuICAgICAgICAgICAgICBsZWZ0TGFiZWw6ICc5dGggQW1lbmRtZW50JyxcbiAgICAgICAgICAgICAgcmlnaHRJZDogJ3JhOScsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdQZW9wbGUgc3RpbGwgaGF2ZSB1bmxpc3RlZCByaWdodHMgdG9vJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdMaXN0aW5nIHNvbWUgcmlnaHRzIGRvZXNuXHUyMDE5dCBlcmFzZSBvdGhlcnMhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGlkOiAnYTEwJyxcbiAgICAgICAgICAgICAgbGVmdExhYmVsOiAnMTB0aCBBbWVuZG1lbnQnLFxuICAgICAgICAgICAgICByaWdodElkOiAncmExMCcsXG4gICAgICAgICAgICAgIHJpZ2h0TGFiZWw6ICdFeHRyYSBwb3dlcnMgYmVsb25nIHRvIHN0YXRlcyBvciB0aGUgcGVvcGxlJyxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICdMaW1pdHMgZmVkZXJhbCBwb3dlciEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIHN1Y2Nlc3NGZWVkYmFjazogJ0FsbCBURU4gYW1lbmRtZW50cyB1bmxvY2tlZCEnLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkNl9zdHVkZW50X3NjZW5hcmlvcycsXG4gICAgICAgIHRpdGxlOiAnUmlnaHRzIGluIEFjdGlvbicsXG4gICAgICAgIHNob3J0TGFiZWw6ICdSZWFsLUxpZmUgU2NlbmFyaW9zJyxcbiAgICAgICAgaWNvbjogJ1x1RDgzQ1x1REY5MicsXG4gICAgICAgIHhQZXJjZW50OiA1MixcbiAgICAgICAgeVBlcmNlbnQ6IDcyLFxuICAgICAgICBzcGVha2VyTmFtZTogJ0NIUk9OTy05IENpdmljIFNpbXVsYXRvcicsXG4gICAgICAgIHNwZWFrZXJSb2xlOiAnQXBwbHkgUmlnaHRzIFRvZGF5JyxcbiAgICAgICAgY2hhbGxlbmdlOiB7XG4gICAgICAgICAgdHlwZTogJ3F1aXonLFxuICAgICAgICAgIGludHJvOiAnUGljayB0aGUgcmlnaHQgYW1lbmRtZW50IGZvciAzIGV2ZXJ5ZGF5IHNjZW5lcyEnLFxuICAgICAgICAgIHF1ZXN0aW9uczogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBwcm9tcHQ6ICdTY2VuZSAxOiBTdHVkZW50cyBzaWduIGEgcGVhY2VmdWwgcGV0aXRpb24gZm9yIGEgc2Nob29sIGNyb3Nzd2Fsay4gV2hpY2ggYW1lbmRtZW50IHByb3RlY3RzIHRoZW0/JyxcbiAgICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnMXN0IEFtZW5kbWVudCAoQXNzZW1ibHkgJiBwZXRpdGlvbiknLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdSaWdodCEgQ2l0aXplbnMgb2YgYWxsIGFnZXMgY2FuIHNwZWFrIHVwIHBlYWNlZnVsbHkhJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnM3JkIEFtZW5kbWVudCAoSG91c2luZyBzb2xkaWVycyknLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnQXNzZW1ibHkgYW5kIHBldGl0aW9uIGFyZSBpbiB0aGUgMXN0IEFtZW5kbWVudCEnLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBwcm9tcHQ6ICdTY2VuZSAyOiBQb2xpY2Ugd2FudCB0byBzZWFyY2ggYSBob3VzZSB3aXRoIG5vIHdhcnJhbnQgb3IgcHJvYmFibGUgY2F1c2UuIFdoaWNoIGFtZW5kbWVudCBwcm90ZWN0cyB0aGUgZmFtaWx5PycsXG4gICAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJzR0aCBBbWVuZG1lbnQgKE5vIHVucmVhc29uYWJsZSBzZWFyY2hlcyknLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdTcG90IG9uISBUaGUgNHRoIHByb3RlY3RzIHByaXZhY3kgYW5kIGhvbWVzIScsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgICB7XG4gICAgICAgICAgICAgICAgICBsYWJlbDogJzd0aCBBbWVuZG1lbnQgKENpdmlsIGp1cnkgdHJpYWxzKScsXG4gICAgICAgICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgICAgICAgZmVlZGJhY2s6ICdUaGUgNHRoIEFtZW5kbWVudCBzaGllbGRzIGFnYWluc3QgdW5yZWFzb25hYmxlIHNlYXJjaGVzIScsXG4gICAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIHByb21wdDogJ1NjZW5lIDM6IFNvbWVvbmUgYWNjdXNlZCBvZiBhIGNyaW1lIGFza3MgZm9yIGEgbGF3eWVyIGFuZCBzcGVlZHkganVyeSB0cmlhbC4gV2hpY2ggYW1lbmRtZW50IGd1YXJhbnRlZXMgdGhpcz8nLFxuICAgICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgbGFiZWw6ICc2dGggQW1lbmRtZW50IChDcmltaW5hbCB0cmlhbCByaWdodHMgJiBsYXd5ZXIpJyxcbiAgICAgICAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnQ29ycmVjdCEgVGhlIDZ0aCBndWFyYW50ZWVzIGEgbGF3eWVyIGFuZCBmYWlyIGp1cnkgdHJpYWwhJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgICAgIGxhYmVsOiAnMTB0aCBBbWVuZG1lbnQgKFJlc2VydmVkIHN0YXRlIHBvd2VycyknLFxuICAgICAgICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgICAgICAgIGZlZWRiYWNrOiAnQ3JpbWluYWwgdHJpYWwgcmlnaHRzIGFyZSBpbiB0aGUgNnRoIEFtZW5kbWVudCEnLFxuICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgYXJ0aWZhY3ROYW1lOiAnVGhlIENoYXJ0ZXIgb2YgTGliZXJ0eScsXG4gICAgYXJ0aWZhY3REZXNjcmlwdGlvbjogJ1VuaXRlcyBzaXggY2VudHVyaWVzIG9mIGNvbnN0aXR1dGlvbmFsIGxpYmVydHkuJyxcbiAgICBwYXNzd29yZENsdWVXb3JkOiAnXHUyNjA1IENPTVBMRVRFJyxcbiAgICBwYXNzd29yZENsdWVSZWZsZWN0aW9uOlxuICAgICAgJ1dFIFx1MjAyMiBUSEUgXHUyMDIyIFBFT1BMRSBcdTIwMjIgU1RBTkQgXHUyMDIyIFVOSVRFRCBcdTIwMTQgcmVhZHkgdG8gcG93ZXIgdGhlIHJldHVybiBsb2NrIScsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IERFU1RJTkFUSU9OU19QQVJUXzEgfSBmcm9tICcuL2Rlc3RpbmF0aW9uc1BhcnQxJztcbmltcG9ydCB7IERFU1RJTkFUSU9OU19QQVJUXzIgfSBmcm9tICcuL2Rlc3RpbmF0aW9uc1BhcnQyJztcbmltcG9ydCB0eXBlIHsgRGVzdGluYXRpb24gfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBERVNUSU5BVElPTlM6IERlc3RpbmF0aW9uW10gPSBbXG4gIC4uLkRFU1RJTkFUSU9OU19QQVJUXzEsXG4gIC4uLkRFU1RJTkFUSU9OU19QQVJUXzIsXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0RGVzdGluYXRpb24oaWQ6IG51bWJlcik6IERlc3RpbmF0aW9uIHtcbiAgcmV0dXJuIERFU1RJTkFUSU9OUy5maW5kKChkKSA9PiBkLmlkID09PSBpZCkgfHwgREVTVElOQVRJT05TWzBdO1xufVxuIiwgImltcG9ydCB0eXBlIHsgRG9jSWQsIEhpc3RvcmljYWxEb2N1bWVudCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEhJU1RPUklDQUxfRE9DVU1FTlRTOiBIaXN0b3JpY2FsRG9jdW1lbnRbXSA9IFtcbiAge1xuICAgIGlkOiAnbWFnbmFfY2FydGEnLFxuICAgIHRpdGxlOiAnTWFnbmEgQ2FydGEnLFxuICAgIGRhdGU6ICdKdW5lIDE1LCAxMjE1JyxcbiAgICBkZXN0aW5hdGlvbklkOiAxLFxuICAgIGF1dGhvcnNoaXBMYWJlbDogJ05lZ290aWF0ZWQgYnkgS2luZyBKb2huICYgRW5nbGlzaCBCYXJvbnMnLFxuICAgIGF1dGhvcnNoaXBEZXRhaWw6XG4gICAgICAnRW5nbGlzaCBiYXJvbnMgZm9yY2VkIEtpbmcgSm9obiB0byBzZWFsIHRoaXMgR3JlYXQgQ2hhcnRlciBhdCBSdW5ueW1lZGUuIE5vIHNpbmdsZSBwZXJzb24gd3JvdGUgaXQuJyxcbiAgICBiYWNrZ3JvdW5kOlxuICAgICAgJ0tpbmcgSm9obiB0YXhlZCBub2JsZXMgaGVhdmlseSBhbmQgdG9vayBwcm9wZXJ0eSB3aXRob3V0IGZhaXIgdHJpYWxzLiBBcm1lZCBiYXJvbnMgbWV0IGhpbSBpbiBhIG1lYWRvdyBhbmQgZGVtYW5kZWQgd3JpdHRlbiBsaW1pdHMgb24gaGlzIHBvd2VyLicsXG4gICAgZXhjZXJwdDpcbiAgICAgICdcIk5vIGZyZWUgbWFuIHNoYWxsIGJlIHNlaXplZCBvciBpbXByaXNvbmVkLi4uIGV4Y2VwdCBieSB0aGUgbGF3ZnVsIGp1ZGdtZW50IG9mIGhpcyBlcXVhbHMgb3IgYnkgdGhlIGxhdyBvZiB0aGUgbGFuZC5cIicsXG4gICAgZXhjZXJwdFNvdXJjZTogJ01hZ25hIENhcnRhLCBDbGF1c2UgMzkgKDEyMTUpJyxcbiAgICBzaWduaWZpY2FuY2U6XG4gICAgICAnSXQgcHJvdmVkIHRoYXQgZXZlbiBhIGtpbmcgbXVzdCBvYmV5IHRoZSBsYXcuIFRoYXQgYmlnIGlkZWEgaXMgY2FsbGVkIHRoZSBydWxlIG9mIGxhdy4nLFxuICAgIGNvbnN0aXR1dGlvbmFsQ29ubmVjdGlvbjpcbiAgICAgICdJbnNwaXJlZCBsaW1pdGVkIGdvdmVybm1lbnQgYW5kIGZhaXIgbGVnYWwgdHJpYWxzIChkdWUgcHJvY2VzcykgaW4gdGhlIFUuUy4gQ29uc3RpdHV0aW9uLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbW1vbl9sYXcnLFxuICAgIHRpdGxlOiAnRW5nbGlzaCBDb21tb24gTGF3JyxcbiAgICBkYXRlOiAnRnJvbSB0aGUgMTEwMHMgT253YXJkJyxcbiAgICBkZXN0aW5hdGlvbklkOiAxLFxuICAgIGF1dGhvcnNoaXBMYWJlbDogJ0J1aWx0IGJ5IEVuZ2xpc2ggSnVkZ2VzIE92ZXIgQ2VudHVyaWVzJyxcbiAgICBhdXRob3JzaGlwRGV0YWlsOlxuICAgICAgJ05vIHNpbmdsZSBhdXRob3Igd3JvdGUgQ29tbW9uIExhdy4gSXQgZ3JldyBvdmVyIHRpbWUgZnJvbSByZWFsIGNvdXJ0IHJ1bGluZ3MuJyxcbiAgICBiYWNrZ3JvdW5kOlxuICAgICAgJ1RyYXZlbGluZyBqdWRnZXMgaW4gRW5nbGFuZCB3cm90ZSBkb3duIHRoZWlyIGRlY2lzaW9ucy4gTGF0ZXIganVkZ2VzIHVzZWQgdGhvc2UgcGFzdCBydWxpbmdzXHUyMDE0Y2FsbGVkIHByZWNlZGVudFx1MjAxNHRvIGRlY2lkZSBzaW1pbGFyIGNhc2VzIGZhaXJseS4nLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJUaGUgbGF3IGlzIGJ1aWx0IG5vdCB1cG9uIHRoZSB3aGltIG9mIGEgc2luZ2xlIHJ1bGVyLCBidXQgdXBvbiBjdXN0b20sIHJlYXNvbiwgYW5kIHRoZSByZWNvcmRlZCBqdWRnbWVudHMgb2YgY291cnRzLlwiJyxcbiAgICBleGNlcnB0U291cmNlOiAnQ29tbW9uIExhdyBQcmluY2lwbGUgb2YgUHJlY2VkZW50JyxcbiAgICBzaWduaWZpY2FuY2U6XG4gICAgICAnVXNpbmcgcGFzdCBydWxpbmdzIG1hZGUgY291cnRzIGZhaXIgYW5kIHByZWRpY3RhYmxlIGluc3RlYWQgb2YgbGV0dGluZyBydWxlcnMgbWFrZSB1cCBydWxlcyBvbiB0aGUgc3BvdC4nLFxuICAgIGNvbnN0aXR1dGlvbmFsQ29ubmVjdGlvbjpcbiAgICAgICdTaGFwZWQgQW1lcmljYW4gY291cnRzLCBqdXJ5IHRyaWFscywgYW5kIGhvdyBVLlMuIGp1ZGdlcyB1c2UgcHJlY2VkZW50IHRvZGF5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3ZhX2NoYXJ0ZXJzJyxcbiAgICB0aXRsZTogJ0NoYXJ0ZXJzIG9mIHRoZSBWaXJnaW5pYSBDb21wYW55IG9mIExvbmRvbicsXG4gICAgZGF0ZTogJzE2MDZcdTIwMTMxNjEyJyxcbiAgICBkZXN0aW5hdGlvbklkOiAyLFxuICAgIGF1dGhvcnNoaXBMYWJlbDogJ0lzc3VlZCBieSBLaW5nIEphbWVzIEkgb2YgRW5nbGFuZCcsXG4gICAgYXV0aG9yc2hpcERldGFpbDpcbiAgICAgICdSb3lhbCBjaGFydGVycyBncmFudGVkIGJ5IEtpbmcgSmFtZXMgSSB0byB0aGUgVmlyZ2luaWEgQ29tcGFueSBvZiBMb25kb24gdG8gYnVpbGQgYSBjb2xvbnkgaW4gTm9ydGggQW1lcmljYS4nLFxuICAgIGJhY2tncm91bmQ6XG4gICAgICAnRW5nbGlzaCBzZXR0bGVycyBzYWlsZWQgYWNyb3NzIHRoZSBBdGxhbnRpYyBhbmQgZm91bmRlZCBKYW1lc3Rvd24gaW4gMTYwNy4gVGhlIGNoYXJ0ZXJzIGdhdmUgdGhlIFZpcmdpbmlhIENvbXBhbnkgcGVybWlzc2lvbiB0byBidWlsZCB0aGUgY29sb255IGFuZCBzZXQgdXAgbG9jYWwgcnVsZXMuJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1wiQWxsIGFuZCBldmVyeSB0aGUgUGVyc29ucy4uLiB3aXRoaW4gdGhlIHNhaWQgQ29sb25pZXMuLi4gc2hhbGwgaGF2ZSBhbmQgZW5qb3kgYWxsIExpYmVydGllcywgRnJhbmNoaXNlcywgYW5kIEltbXVuaXRpZXMuLi4gYXMgaWYgdGhleSBoYWQgYmVlbiBhYmlkaW5nIGFuZCBib3JuIHdpdGhpbiBFbmdsYW5kLlwiJyxcbiAgICBleGNlcnB0U291cmNlOiAnQ2hhcnRlcnMgb2YgdGhlIFZpcmdpbmlhIENvbXBhbnkgb2YgTG9uZG9uJyxcbiAgICBzaWduaWZpY2FuY2U6XG4gICAgICAnVGhlIGNoYXJ0ZXJzIGVzdGFibGlzaGVkIEphbWVzdG93biwgb3JnYW5pemVkIGNvbG9uaWFsIGdvdmVybm1lbnQsIGFuZCBwcm9taXNlZCBjb2xvbmlzdHMgdGhlIHNhbWUgcmlnaHRzIGFzIHBlb3BsZSBsaXZpbmcgaW4gRW5nbGFuZC4nLFxuICAgIGNvbnN0aXR1dGlvbmFsQ29ubmVjdGlvbjpcbiAgICAgICdQbGFudGVkIHRoZSBpZGVhIG9mIGd1YXJhbnRlZWQgRW5nbGlzaCByaWdodHMgYW5kIHNlbGYtZ292ZXJubWVudCBpbiBBbWVyaWNhLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3ZhX2RlY2xhcmF0aW9uX3JpZ2h0cycsXG4gICAgdGl0bGU6ICdWaXJnaW5pYSBEZWNsYXJhdGlvbiBvZiBSaWdodHMnLFxuICAgIGRhdGU6ICdKdW5lIDEyLCAxNzc2JyxcbiAgICBkZXN0aW5hdGlvbklkOiAzLFxuICAgIGF1dGhvcnNoaXBMYWJlbDogJ0F1dGhvcjogR2VvcmdlIE1hc29uJyxcbiAgICBhdXRob3JzaGlwRGV0YWlsOlxuICAgICAgJ1dyaXR0ZW4gYnkgR2VvcmdlIE1hc29uIGluIFZpcmdpbmlhXHUyMDE0dGhyZWUgd2Vla3MgQkVGT1JFIHRoZSBEZWNsYXJhdGlvbiBvZiBJbmRlcGVuZGVuY2UuJyxcbiAgICBiYWNrZ3JvdW5kOlxuICAgICAgJ0FzIFZpcmdpbmlhIGJyb2tlIGF3YXkgZnJvbSBCcml0YWluLCBsZWFkZXJzIHdhbnRlZCBhIGNsZWFyIGxpc3Qgb2YgcmlnaHRzIHRvIHByb3RlY3QgY2l0aXplbnMgZnJvbSB1bmZhaXIgZ292ZXJubWVudC4nLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJBbGwgbWVuIGFyZSBieSBuYXR1cmUgZXF1YWxseSBmcmVlIGFuZCBpbmRlcGVuZGVudCwgYW5kIGhhdmUgY2VydGFpbiBpbmhlcmVudCByaWdodHMuLi4gbGlmZSBhbmQgbGliZXJ0eSwgcHJvcGVydHksIGFuZCBwdXJzdWluZyBoYXBwaW5lc3MgYW5kIHNhZmV0eS5cIicsXG4gICAgZXhjZXJwdFNvdXJjZTogJ1ZpcmdpbmlhIERlY2xhcmF0aW9uIG9mIFJpZ2h0cywgU2VjdGlvbiAxICgxNzc2KScsXG4gICAgc2lnbmlmaWNhbmNlOlxuICAgICAgJ0l0IGRlY2xhcmVkIHRoYXQgZ292ZXJubWVudCBwb3dlciBjb21lcyBmcm9tIHRoZSBwZW9wbGUgYW5kIHByb3RlY3RlZCByaWdodHMgbGlrZSBqdXJ5IHRyaWFscyBhbmQgYSBmcmVlIHByZXNzLicsXG4gICAgY29uc3RpdHV0aW9uYWxDb25uZWN0aW9uOlxuICAgICAgJ1NlcnZlZCBhcyBhIG1vZGVsIGZvciBib3RoIHRoZSBEZWNsYXJhdGlvbiBvZiBJbmRlcGVuZGVuY2UgYW5kIHRoZSBVLlMuIEJpbGwgb2YgUmlnaHRzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RlY2xhcmF0aW9uX2luZGVwZW5kZW5jZScsXG4gICAgdGl0bGU6ICdEZWNsYXJhdGlvbiBvZiBJbmRlcGVuZGVuY2UnLFxuICAgIGRhdGU6ICdKdWx5IDQsIDE3NzYnLFxuICAgIGRlc3RpbmF0aW9uSWQ6IDMsXG4gICAgYXV0aG9yc2hpcExhYmVsOiAnUHJpbmNpcGFsIERyYWZ0ZXI6IFRob21hcyBKZWZmZXJzb24gKENvbW1pdHRlZSBvZiBGaXZlKScsXG4gICAgYXV0aG9yc2hpcERldGFpbDpcbiAgICAgICdEcmFmdGVkIG1haW5seSBieSBUaG9tYXMgSmVmZmVyc29uIHdpdGggSm9obiBBZGFtcywgQmVuamFtaW4gRnJhbmtsaW4sIFJvZ2VyIFNoZXJtYW4sIGFuZCBSb2JlcnQgTGl2aW5nc3Rvbi4nLFxuICAgIGJhY2tncm91bmQ6XG4gICAgICAnQWZ0ZXIgeWVhcnMgb2YgdW5mYWlyIHRheGVzIGFuZCBpZ25vcmVkIHBldGl0aW9ucywgdGhlIDEzIGNvbG9uaWVzIGFubm91bmNlZCB0aGVpciBicmVhayBmcm9tIEtpbmcgR2VvcmdlIElJSS4nLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJBbGwgbWVuIGFyZSBjcmVhdGVkIGVxdWFsLCB0aGF0IHRoZXkgYXJlIGVuZG93ZWQgYnkgdGhlaXIgQ3JlYXRvciB3aXRoIGNlcnRhaW4gdW5hbGllbmFibGUgUmlnaHRzLCB0aGF0IGFtb25nIHRoZXNlIGFyZSBMaWZlLCBMaWJlcnR5IGFuZCB0aGUgcHVyc3VpdCBvZiBIYXBwaW5lc3MuXCInLFxuICAgIGV4Y2VycHRTb3VyY2U6ICdEZWNsYXJhdGlvbiBvZiBJbmRlcGVuZGVuY2UgKEp1bHkgNCwgMTc3NiknLFxuICAgIHNpZ25pZmljYW5jZTpcbiAgICAgICdJdCBzdGF0ZWQgdGhhdCBwZW9wbGUgaGF2ZSBuYXR1cmFsIHJpZ2h0cyBhbmQgdGhhdCBnb3Zlcm5tZW50cyBnZXQgdGhlaXIgcG93ZXIgZnJvbSB0aGUgY29uc2VudCBvZiB0aGUgZ292ZXJuZWQuJyxcbiAgICBjb25zdGl0dXRpb25hbENvbm5lY3Rpb246XG4gICAgICAnU2V0IHRoZSBiaWcgQW1lcmljYW4gaWRlYWxzIG9mIGVxdWFsaXR5IGFuZCBsaWJlcnR5IHRoYXQgdGhlIENvbnN0aXR1dGlvbiB3YXMgYnVpbHQgdG8gcHJvdGVjdC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcnRpY2xlc19jb25mZWRlcmF0aW9uJyxcbiAgICB0aXRsZTogJ0FydGljbGVzIG9mIENvbmZlZGVyYXRpb24nLFxuICAgIGRhdGU6ICdBZG9wdGVkIDE3Nzc7IFJhdGlmaWVkIDE3ODEnLFxuICAgIGRlc3RpbmF0aW9uSWQ6IDQsXG4gICAgYXV0aG9yc2hpcExhYmVsOiAnUHJpbmNpcGFsIERyYWZ0ZXI6IEpvaG4gRGlja2luc29uJyxcbiAgICBhdXRob3JzaGlwRGV0YWlsOlxuICAgICAgJ0FtZXJpY2FcdTIwMTlzIHZlcnkgZmlyc3QgbmF0aW9uYWwgY29uc3RpdHV0aW9uLCB3cml0dGVuIGJ5IHRoZSBDb250aW5lbnRhbCBDb25ncmVzcy4nLFxuICAgIGJhY2tncm91bmQ6XG4gICAgICAnRmVhcmluZyBhbm90aGVyIGJvc3N5IGtpbmcsIHRoZSAxMyBzdGF0ZXMga2VwdCBtb3N0IHBvd2VyIGZvciB0aGVtc2VsdmVzLiBUaGUgQXJ0aWNsZXMgaGVscGVkIHdpbiB0aGUgUmV2b2x1dGlvbmFyeSBXYXIsIGJ1dCBsZWZ0IENvbmdyZXNzIHRvbyB3ZWFrLicsXG4gICAgZXhjZXJwdDpcbiAgICAgICdcIkVhY2ggc3RhdGUgcmV0YWlucyBpdHMgc292ZXJlaWdudHksIGZyZWVkb20sIGFuZCBpbmRlcGVuZGVuY2UuLi5cIicsXG4gICAgZXhjZXJwdFNvdXJjZTogJ0FydGljbGVzIG9mIENvbmZlZGVyYXRpb24sIEFydGljbGUgSUknLFxuICAgIHNpZ25pZmljYW5jZTpcbiAgICAgICdDb25ncmVzcyBjb3VsZCBub3QgY29sbGVjdCB0YXhlcywgcmVndWxhdGUgdHJhZGUsIG9yIGVuZm9yY2UgbGF3c1x1MjAxNGFuZCB0aGVyZSB3YXMgbm8gUHJlc2lkZW50IG9yIG5hdGlvbmFsIGNvdXJ0LicsXG4gICAgY29uc3RpdHV0aW9uYWxDb25uZWN0aW9uOlxuICAgICAgJ0l0cyB3ZWFrbmVzc2VzIHNob3dlZCBBbWVyaWNhbnMgd2h5IHRoZXkgbmVlZGVkIHRvIHdyaXRlIHRoZSBVLlMuIENvbnN0aXR1dGlvbiBpbiAxNzg3LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3ZhX3N0YXR1dGVfcmVsaWdpb24nLFxuICAgIHRpdGxlOiAnVmlyZ2luaWEgU3RhdHV0ZSBmb3IgUmVsaWdpb3VzIEZyZWVkb20nLFxuICAgIGRhdGU6ICdKYW51YXJ5IDE2LCAxNzg2JyxcbiAgICBkZXN0aW5hdGlvbklkOiA0LFxuICAgIGF1dGhvcnNoaXBMYWJlbDogJ0F1dGhvcjogVGhvbWFzIEplZmZlcnNvbiAoUGFzc2VkIHdpdGggSmFtZXMgTWFkaXNvbiknLFxuICAgIGF1dGhvcnNoaXBEZXRhaWw6XG4gICAgICAnV3JpdHRlbiBieSBUaG9tYXMgSmVmZmVyc29uIGFuZCBndWlkZWQgaW50byBWaXJnaW5pYSBsYXcgYnkgSmFtZXMgTWFkaXNvbi4nLFxuICAgIGJhY2tncm91bmQ6XG4gICAgICAnSW4gY29sb25pYWwgVmlyZ2luaWEsIHBlb3BsZSBoYWQgdG8gcGF5IHRheGVzIHRvIHN1cHBvcnQgb25lIG9mZmljaWFsIGNodXJjaC4gSmVmZmVyc29uIGJlbGlldmVkIGZhaXRoIHNob3VsZCBhbHdheXMgYmUgYSBmcmVlIGNob2ljZS4nLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJObyBtYW4gc2hhbGwgYmUgY29tcGVsbGVkIHRvIGZyZXF1ZW50IG9yIHN1cHBvcnQgYW55IHJlbGlnaW91cyB3b3JzaGlwLi4uIGFsbCBtZW4gc2hhbGwgYmUgZnJlZSB0byBwcm9mZXNzIHRoZWlyIG9waW5pb24gaW4gbWF0dGVycyBvZiByZWxpZ2lvbi5cIicsXG4gICAgZXhjZXJwdFNvdXJjZTogJ1ZpcmdpbmlhIFN0YXR1dGUgZm9yIFJlbGlnaW91cyBGcmVlZG9tICgxNzg2KScsXG4gICAgc2lnbmlmaWNhbmNlOlxuICAgICAgJ0l0IGVuZGVkIHN0YXRlLWZ1bmRlZCBjaHVyY2hlcyBpbiBWaXJnaW5pYSBhbmQgcHJvdGVjdGVkIGV2ZXJ5IHBlcnNvblx1MjAxOXMgZnJlZWRvbSBvZiBjb25zY2llbmNlLicsXG4gICAgY29uc3RpdHV0aW9uYWxDb25uZWN0aW9uOlxuICAgICAgJ0RpcmVjdGx5IGluc3BpcmVkIGZyZWVkb20gb2YgcmVsaWdpb24gaW4gdGhlIEZpcnN0IEFtZW5kbWVudCBvZiB0aGUgQmlsbCBvZiBSaWdodHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndmlyZ2luaWFfcGxhbicsXG4gICAgdGl0bGU6ICdUaGUgVmlyZ2luaWEgUGxhbicsXG4gICAgZGF0ZTogJ01heSAyOSwgMTc4NycsXG4gICAgZGVzdGluYXRpb25JZDogNSxcbiAgICBhdXRob3JzaGlwTGFiZWw6ICdEZXNpZ25lZCBieSBKYW1lcyBNYWRpc29uOyBQcmVzZW50ZWQgYnkgRWRtdW5kIFJhbmRvbHBoJyxcbiAgICBhdXRob3JzaGlwRGV0YWlsOlxuICAgICAgJ1Byb3Bvc2VkIGF0IHRoZSBzdGFydCBvZiB0aGUgQ29uc3RpdHV0aW9uYWwgQ29udmVudGlvbiBpbiBQaGlsYWRlbHBoaWEuJyxcbiAgICBiYWNrZ3JvdW5kOlxuICAgICAgJ0xhcmdlIHN0YXRlcyBsaWtlIFZpcmdpbmlhIHdhbnRlZCBhIHN0cm9uZyBuZXcgbmF0aW9uYWwgZ292ZXJubWVudCB3aXRoIHJlcHJlc2VudGF0aW9uIGJhc2VkIG9uIGVhY2ggc3RhdGVcdTIwMTlzIHBvcHVsYXRpb24uJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1wiQSBuYXRpb25hbCBHb3Zlcm5tZW50IG91Z2h0IHRvIGJlIGVzdGFibGlzaGVkIGNvbnNpc3Rpbmcgb2YgYSBzdXByZW1lIExlZ2lzbGF0aXZlLCBFeGVjdXRpdmUgJiBKdWRpY2lhcnkuXCInLFxuICAgIGV4Y2VycHRTb3VyY2U6ICdWaXJnaW5pYSBQbGFuLCBSZXNvbHV0aW9uIDMgKDE3ODcpJyxcbiAgICBzaWduaWZpY2FuY2U6XG4gICAgICAnSW50cm9kdWNlZCB0aGUgaWRlYSBvZiB0aHJlZSBicmFuY2hlcyBvZiBnb3Zlcm5tZW50IGFuZCBhIENvbmdyZXNzIHdoZXJlIGJpZ2dlciBzdGF0ZXMgZ290IG1vcmUgdm90ZXMuJyxcbiAgICBjb25zdGl0dXRpb25hbENvbm5lY3Rpb246XG4gICAgICAnR2F2ZSB0aGUgQ29uc3RpdHV0aW9uIGl0cyB0aHJlZS1icmFuY2ggZGVzaWduIGFuZCBzaGFwZWQgdGhlIEhvdXNlIG9mIFJlcHJlc2VudGF0aXZlcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICduZXdfamVyc2V5X3BsYW4nLFxuICAgIHRpdGxlOiAnVGhlIE5ldyBKZXJzZXkgUGxhbicsXG4gICAgZGF0ZTogJ0p1bmUgMTUsIDE3ODcnLFxuICAgIGRlc3RpbmF0aW9uSWQ6IDUsXG4gICAgYXV0aG9yc2hpcExhYmVsOiAnUHJlc2VudGVkIGJ5IFdpbGxpYW0gUGF0ZXJzb24nLFxuICAgIGF1dGhvcnNoaXBEZXRhaWw6XG4gICAgICAnQ3JlYXRlZCBieSBzbWFsbGVyIHN0YXRlcyB3b3JyaWVkIHRoYXQgYmlnIHN0YXRlcyB3b3VsZCBvdXR2b3RlIHRoZW0uJyxcbiAgICBiYWNrZ3JvdW5kOlxuICAgICAgJ1N0YXRlcyBsaWtlIE5ldyBKZXJzZXkgYW5kIERlbGF3YXJlIHdhbnRlZCB0byBrZWVwIGVxdWFsIHZvdGluZyBwb3dlciBmb3IgZXZlcnkgc3RhdGVcdTIwMTRiaWcgb3Igc21hbGwuJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1wiVGhlIEFydGljbGVzIG9mIENvbmZlZGVyYXRpb24gb3VnaHQgdG8gYmUgc28gcmV2aXNlZCwgY29ycmVjdGVkICYgZW5sYXJnZWQuLi5cIicsXG4gICAgZXhjZXJwdFNvdXJjZTogJ05ldyBKZXJzZXkgUGxhbiwgUmVzb2x1dGlvbiAxICgxNzg3KScsXG4gICAgc2lnbmlmaWNhbmNlOlxuICAgICAgJ0NhbGxlZCBmb3IgYSBvbmUtaG91c2UgQ29uZ3Jlc3Mgd2hlcmUgZXZlcnkgc3RhdGUgaGFkIG9uZSBlcXVhbCB2b3RlLicsXG4gICAgY29uc3RpdHV0aW9uYWxDb25uZWN0aW9uOlxuICAgICAgJ0xlZCB0byB0aGUgR3JlYXQgQ29tcHJvbWlzZSBhbmQgZ2F2ZSBldmVyeSBzdGF0ZSB0d28gZXF1YWwgdm90ZXMgaW4gdGhlIFUuUy4gU2VuYXRlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3VzX2NvbnN0aXR1dGlvbicsXG4gICAgdGl0bGU6ICdVbml0ZWQgU3RhdGVzIENvbnN0aXR1dGlvbicsXG4gICAgZGF0ZTogJ1NpZ25lZCBTZXB0LiAxNywgMTc4NycsXG4gICAgZGVzdGluYXRpb25JZDogNSxcbiAgICBhdXRob3JzaGlwTGFiZWw6ICdDb25zdGl0dXRpb25hbCBDb252ZW50aW9uIERlbGVnYXRlcyAoTWFkaXNvbiwgTW9ycmlzICYgT3RoZXJzKScsXG4gICAgYXV0aG9yc2hpcERldGFpbDpcbiAgICAgICdIYW1tZXJlZCBvdXQgdGhyb3VnaCBhIHN1bW1lciBvZiB0b3VnaCBkZWJhdGVzIGFuZCBjb21wcm9taXNlcyBpbiBQaGlsYWRlbHBoaWEuJyxcbiAgICBiYWNrZ3JvdW5kOlxuICAgICAgJ0ZpZnR5LWZpdmUgZGVsZWdhdGVzIG1ldCBpbiBJbmRlcGVuZGVuY2UgSGFsbCB0byByZXBsYWNlIHRoZSB3ZWFrIEFydGljbGVzLiBHb3V2ZXJuZXVyIE1vcnJpcyBoZWxwZWQgcG9saXNoIHRoZSBmYW1vdXMgUHJlYW1ibGUuJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1wiV2UgdGhlIFBlb3BsZSBvZiB0aGUgVW5pdGVkIFN0YXRlcywgaW4gT3JkZXIgdG8gZm9ybSBhIG1vcmUgcGVyZmVjdCBVbmlvbi4uLiBkbyBvcmRhaW4gYW5kIGVzdGFibGlzaCB0aGlzIENvbnN0aXR1dGlvbi5cIicsXG4gICAgZXhjZXJwdFNvdXJjZTogJ1ByZWFtYmxlIHRvIHRoZSBVLlMuIENvbnN0aXR1dGlvbiAoMTc4NyknLFxuICAgIHNpZ25pZmljYW5jZTpcbiAgICAgICdDcmVhdGVkIHRocmVlIGJhbGFuY2VkIGJyYW5jaGVzIG9mIGdvdmVybm1lbnQsIHNoYXJlZCBwb3dlciBiZXR3ZWVuIHN0YXRlcyBhbmQgdGhlIG5hdGlvbiwgYW5kIHB1dCBcIldlIHRoZSBQZW9wbGVcIiBpbiBjaGFyZ2UuJyxcbiAgICBjb25zdGl0dXRpb25hbENvbm5lY3Rpb246XG4gICAgICAnU3RpbGwgc2VydmVzIGFzIHRoZSBzdXByZW1lIGxhdyBvZiB0aGUgVW5pdGVkIFN0YXRlcyB0b2RheS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmZWRlcmFsaXN0X3BhcGVycycsXG4gICAgdGl0bGU6ICdUaGUgRmVkZXJhbGlzdCBQYXBlcnMnLFxuICAgIGRhdGU6ICcxNzg3XHUyMDEzMTc4OCcsXG4gICAgZGVzdGluYXRpb25JZDogNSxcbiAgICBhdXRob3JzaGlwTGFiZWw6ICdBbGV4YW5kZXIgSGFtaWx0b24sIEphbWVzIE1hZGlzb24gJiBKb2huIEpheScsXG4gICAgYXV0aG9yc2hpcERldGFpbDpcbiAgICAgICc4NSBuZXdzcGFwZXIgZXNzYXlzIHdyaXR0ZW4gdW5kZXIgdGhlIHBlbiBuYW1lIFwiUHVibGl1c1wiIHRvIHN1cHBvcnQgcmF0aWZ5aW5nIHRoZSBDb25zdGl0dXRpb24uJyxcbiAgICBiYWNrZ3JvdW5kOlxuICAgICAgJ0FudGktRmVkZXJhbGlzdHMgd29ycmllZCB0aGUgbmV3IGdvdmVybm1lbnQgd2FzIHRvbyBzdHJvbmcuIFRoZSBGZWRlcmFsaXN0IFBhcGVycyBleHBsYWluZWQgaG93IGNoZWNrcyBhbmQgYmFsYW5jZXMgd291bGQga2VlcCBwb3dlciBmYWlyLicsXG4gICAgZXhjZXJwdDpcbiAgICAgICdcIkFtYml0aW9uIG11c3QgYmUgbWFkZSB0byBjb3VudGVyYWN0IGFtYml0aW9uLi4uIElmIG1lbiB3ZXJlIGFuZ2Vscywgbm8gZ292ZXJubWVudCB3b3VsZCBiZSBuZWNlc3NhcnkuXCInLFxuICAgIGV4Y2VycHRTb3VyY2U6ICdGZWRlcmFsaXN0IE5vLiA1MSwgSmFtZXMgTWFkaXNvbiAoMTc4OCknLFxuICAgIHNpZ25pZmljYW5jZTpcbiAgICAgICdIZWxwZWQgY29udmluY2Ugc3RhdGVzIHRvIGFwcHJvdmUgdGhlIENvbnN0aXR1dGlvbiBhbmQgZXhwbGFpbmVkIGhvdyB0aGUgYnJhbmNoZXMgY2hlY2sgZWFjaCBvdGhlci4nLFxuICAgIGNvbnN0aXR1dGlvbmFsQ29ubmVjdGlvbjpcbiAgICAgICdSZW1haW5zIHRoZSBiZXN0IGd1aWRlIHRvIHdoeSB0aGUgRnJhbWVycyBkZXNpZ25lZCBvdXIgQ29uc3RpdHV0aW9uIHRoZSB3YXkgdGhleSBkaWQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmlsbF9vZl9yaWdodHMnLFxuICAgIHRpdGxlOiAnVGhlIEJpbGwgb2YgUmlnaHRzJyxcbiAgICBkYXRlOiAnUHJvcG9zZWQgMTc4OTsgUmF0aWZpZWQgRGVjLiAxNSwgMTc5MScsXG4gICAgZGVzdGluYXRpb25JZDogNixcbiAgICBhdXRob3JzaGlwTGFiZWw6ICdQcm9wb3NlZCBieSBKYW1lcyBNYWRpc29uOyBSYXRpZmllZCBieSB0aGUgU3RhdGVzJyxcbiAgICBhdXRob3JzaGlwRGV0YWlsOlxuICAgICAgJ1RoZSBmaXJzdCB0ZW4gYW1lbmRtZW50cyBhZGRlZCB0byB0aGUgVS5TLiBDb25zdGl0dXRpb24gdG8gcHJvdGVjdCBpbmRpdmlkdWFsIGZyZWVkb21zLicsXG4gICAgYmFja2dyb3VuZDpcbiAgICAgICdNYW55IHN0YXRlcyBhZ3JlZWQgdG8gcmF0aWZ5IHRoZSBDb25zdGl0dXRpb24gb25seSBhZnRlciBsZWFkZXJzIHByb21pc2VkIHRvIGFkZCBhIHdyaXR0ZW4gbGlzdCBvZiBjaXRpemVuc1x1MjAxOSByaWdodHMuJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1wiQ29uZ3Jlc3Mgc2hhbGwgbWFrZSBubyBsYXcuLi4gYWJyaWRnaW5nIHRoZSBmcmVlZG9tIG9mIHNwZWVjaCwgb3Igb2YgdGhlIHByZXNzOyBvciB0aGUgcmlnaHQgb2YgdGhlIHBlb3BsZSBwZWFjZWFibHkgdG8gYXNzZW1ibGUuLi5cIicsXG4gICAgZXhjZXJwdFNvdXJjZTogJ0ZpcnN0IEFtZW5kbWVudCAoMTc5MSknLFxuICAgIHNpZ25pZmljYW5jZTpcbiAgICAgICdQcm90ZWN0cyBldmVyeWRheSBmcmVlZG9tcyBsaWtlIHNwZWVjaCwgcmVsaWdpb24sIHByaXZhY3ksIGFuZCBmYWlyIGp1cnkgdHJpYWxzLCB3aGlsZSBsaW1pdGluZyBnb3Zlcm5tZW50IHBvd2VyLicsXG4gICAgY29uc3RpdHV0aW9uYWxDb25uZWN0aW9uOlxuICAgICAgJ0tlZXBzIHRoZSBwcm9taXNlIG9mIGxpYmVydHkgYWxpdmUgZm9yIGV2ZXJ5IEFtZXJpY2FuXHUyMDE0aW5jbHVkaW5nIGtpZHMgYW5kIHN0dWRlbnRzXHUyMDE0ZXZlcnkgZGF5LicsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0RG9jdW1lbnRCeUlkKGlkOiBEb2NJZCk6IEhpc3RvcmljYWxEb2N1bWVudCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiBISVNUT1JJQ0FMX0RPQ1VNRU5UUy5maW5kKChkKSA9PiBkLmlkID09PSBpZCk7XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBTYXZlU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAncm9hZF90b19jb25zdGl0dXRpb25fc2F2ZV92MSc7XG5jb25zdCBtZW1vcnlGYWxsYmFjayA9IG5ldyBNYXA8c3RyaW5nLCB1bmtub3duPigpO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlU3RhdGUgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGN1cnJlbnREZXN0aW5hdGlvbjogMSxcbiAgY29tcGxldGVkSG90c3BvdHM6IFtdLFxuICBjb3JyZWN0ZWRCbHVuZGVyczogW10sXG4gIGNvbGxlY3RlZERvY3M6IFtdLFxuICBlYXJuZWRBcnRpZmFjdHM6IFtdLFxuICBzY29yZTogMCxcbiAgZ2FtZUNvbXBsZXRlZDogZmFsc2UsXG4gIG11dGVkOiBmYWxzZSxcbiAgdm9pY2VFbmFibGVkOiB0cnVlLFxufTtcblxuZnVuY3Rpb24gc2FuaXRpemVTYXZlKHJhdzogdW5rbm93bik6IFNhdmVTdGF0ZSB7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICB9XG4gIGNvbnN0IG9iaiA9IHJhdyBhcyBQYXJ0aWFsPFNhdmVTdGF0ZT47XG4gIGNvbnN0IGN1cnJlbnREZXN0aW5hdGlvbiA9XG4gICAgdHlwZW9mIG9iai5jdXJyZW50RGVzdGluYXRpb24gPT09ICdudW1iZXInICYmXG4gICAgTnVtYmVyLmlzRmluaXRlKG9iai5jdXJyZW50RGVzdGluYXRpb24pICYmXG4gICAgb2JqLmN1cnJlbnREZXN0aW5hdGlvbiA+PSAxICYmXG4gICAgb2JqLmN1cnJlbnREZXN0aW5hdGlvbiA8PSA2XG4gICAgICA/IE1hdGguZmxvb3Iob2JqLmN1cnJlbnREZXN0aW5hdGlvbilcbiAgICAgIDogMTtcblxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgY3VycmVudERlc3RpbmF0aW9uLFxuICAgIGNvbXBsZXRlZEhvdHNwb3RzOiBBcnJheS5pc0FycmF5KG9iai5jb21wbGV0ZWRIb3RzcG90cylcbiAgICAgID8gb2JqLmNvbXBsZXRlZEhvdHNwb3RzLmZpbHRlcigoeCk6IHggaXMgc3RyaW5nID0+IHR5cGVvZiB4ID09PSAnc3RyaW5nJylcbiAgICAgIDogW10sXG4gICAgY29ycmVjdGVkQmx1bmRlcnM6IEFycmF5LmlzQXJyYXkob2JqLmNvcnJlY3RlZEJsdW5kZXJzKVxuICAgICAgPyBvYmouY29ycmVjdGVkQmx1bmRlcnMuZmlsdGVyKCh4KTogeCBpcyBudW1iZXIgPT4gdHlwZW9mIHggPT09ICdudW1iZXInKVxuICAgICAgOiBbXSxcbiAgICBjb2xsZWN0ZWREb2NzOiBBcnJheS5pc0FycmF5KG9iai5jb2xsZWN0ZWREb2NzKVxuICAgICAgPyAoQXJyYXkuZnJvbShcbiAgICAgICAgICBuZXcgU2V0KFxuICAgICAgICAgICAgKG9iai5jb2xsZWN0ZWREb2NzIGFzIHVua25vd25bXSlcbiAgICAgICAgICAgICAgLmZpbHRlcigoeCk6IHggaXMgc3RyaW5nID0+IHR5cGVvZiB4ID09PSAnc3RyaW5nJylcbiAgICAgICAgICAgICAgLm1hcCgoaWQpID0+XG4gICAgICAgICAgICAgICAgaWQgPT09ICd2YV9jaGFydGVyXzEnIHx8IGlkID09PSAndmFfY2hhcnRlcl8yJyB8fCBpZCA9PT0gJ3ZhX2NoYXJ0ZXJfMydcbiAgICAgICAgICAgICAgICAgID8gJ3ZhX2NoYXJ0ZXJzJ1xuICAgICAgICAgICAgICAgICAgOiBpZFxuICAgICAgICAgICAgICApXG4gICAgICAgICAgKVxuICAgICAgICApIGFzIFNhdmVTdGF0ZVsnY29sbGVjdGVkRG9jcyddKVxuICAgICAgOiBbXSxcbiAgICBlYXJuZWRBcnRpZmFjdHM6IEFycmF5LmlzQXJyYXkob2JqLmVhcm5lZEFydGlmYWN0cylcbiAgICAgID8gb2JqLmVhcm5lZEFydGlmYWN0cy5maWx0ZXIoKHgpOiB4IGlzIG51bWJlciA9PiB0eXBlb2YgeCA9PT0gJ251bWJlcicpXG4gICAgICA6IFtdLFxuICAgIHNjb3JlOiB0eXBlb2Ygb2JqLnNjb3JlID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUob2JqLnNjb3JlKSA/IG9iai5zY29yZSA6IDAsXG4gICAgZ2FtZUNvbXBsZXRlZDogQm9vbGVhbihvYmouZ2FtZUNvbXBsZXRlZCksXG4gICAgbXV0ZWQ6IEJvb2xlYW4ob2JqLm11dGVkKSxcbiAgICB2b2ljZUVuYWJsZWQ6IG9iai52b2ljZUVuYWJsZWQgPT09IHVuZGVmaW5lZCA/IHRydWUgOiBCb29sZWFuKG9iai52b2ljZUVuYWJsZWQpLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFNhdmUoKTogUHJvbWlzZTxTYXZlU3RhdGU+IHtcbiAgdHJ5IHtcbiAgICBjb25zdCBwZlN0b3JhZ2UgPSB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZTtcbiAgICBpZiAocGZTdG9yYWdlKSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgcGZTdG9yYWdlLmdldDxTYXZlU3RhdGU+KFNBVkVfS0VZLCB1bmRlZmluZWQpLFxuICAgICAgICBuZXcgUHJvbWlzZTxudWxsPigocmVzb2x2ZSkgPT4gc2V0VGltZW91dCgoKSA9PiByZXNvbHZlKG51bGwpLCA1MDApKSxcbiAgICAgIF0pO1xuICAgICAgcmV0dXJuIHNhbml0aXplU2F2ZShkYXRhKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbC9tZW1vcnkgZmFsbGJhY2tcbiAgfVxuXG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gd2luZG93LmxvY2FsU3RvcmFnZS5nZXRJdGVtKFNBVkVfS0VZKTtcbiAgICBpZiAocmF3KSB7XG4gICAgICByZXR1cm4gc2FuaXRpemVTYXZlKEpTT04ucGFyc2UocmF3KSk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBTYW5kYm94ZWQgaWZyYW1lIHdpdGhvdXQgbG9jYWxTdG9yYWdlXG4gIH1cblxuICByZXR1cm4gc2FuaXRpemVTYXZlKG1lbW9yeUZhbGxiYWNrLmdldChTQVZFX0tFWSkpO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gd3JpdGVTYXZlKHN0YXRlOiBTYXZlU3RhdGUpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgY29weSA9IHNhbml0aXplU2F2ZShzdGF0ZSk7XG4gIG1lbW9yeUZhbGxiYWNrLnNldChTQVZFX0tFWSwgY29weSk7XG5cbiAgdHJ5IHtcbiAgICBjb25zdCBwZlN0b3JhZ2UgPSB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZTtcbiAgICBpZiAocGZTdG9yYWdlKSB7XG4gICAgICBhd2FpdCBwZlN0b3JhZ2Uuc2V0KFNBVkVfS0VZLCBjb3B5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIEZhbGxiYWNrXG4gIH1cblxuICB0cnkge1xuICAgIHdpbmRvdy5sb2NhbFN0b3JhZ2Uuc2V0SXRlbShTQVZFX0tFWSwgSlNPTi5zdHJpbmdpZnkoY29weSkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgU2VjdXJpdHlFcnJvciBpbiBzYW5kYm94ZWQgaWZyYW1lc1xuICB9XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBjbGVhclNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gIG1lbW9yeUZhbGxiYWNrLmRlbGV0ZShTQVZFX0tFWSk7XG4gIHRyeSB7XG4gICAgY29uc3QgcGZTdG9yYWdlID0gd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2U7XG4gICAgaWYgKHBmU3RvcmFnZSkge1xuICAgICAgYXdhaXQgcGZTdG9yYWdlLmRlbGV0ZShTQVZFX0tFWSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmVcbiAgfVxuICB0cnkge1xuICAgIHdpbmRvdy5sb2NhbFN0b3JhZ2UucmVtb3ZlSXRlbShTQVZFX0tFWSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZVxuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKGdldFN0YXRlOiAoKSA9PiBTYXZlU3RhdGUpOiAoKSA9PiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBjb25zdCBwZlN0b3JhZ2UgPSB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZTtcbiAgICBpZiAocGZTdG9yYWdlPy5vbkF1dG9TYXZlKSB7XG4gICAgICByZXR1cm4gcGZTdG9yYWdlLm9uQXV0b1NhdmUoXG4gICAgICAgICgpID0+ICh7IFtTQVZFX0tFWV06IHNhbml0aXplU2F2ZShnZXRTdGF0ZSgpKSB9KSxcbiAgICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9XG4gICAgICApO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlXG4gIH1cbiAgcmV0dXJuICgpID0+IHt9O1xufVxuIiwgImltcG9ydCB7IEhJU1RPUklDQUxfRE9DVU1FTlRTIH0gZnJvbSAnLi4vZGF0YS9kb2N1bWVudHMnO1xuaW1wb3J0IHR5cGUgeyBEb2NJZCB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi4vYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgQXJjaGl2ZU1vZGFsIHtcbiAgcHJpdmF0ZSBvdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBsaXN0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRldGFpbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb3VudEJhZGdlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNlbGVjdGVkSWQ6IERvY0lkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY29sbGVjdGVkU2V0ID0gbmV3IFNldDxEb2NJZD4oKTtcbiAgcHJpdmF0ZSBpc09wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBvbkNsb3NlQ2I/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKG9uQ2xvc2U/OiAoKSA9PiB2b2lkKSB7XG4gICAgdGhpcy5vbkNsb3NlQ2IgPSBvbkNsb3NlO1xuICAgIHRoaXMub3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcmNoaXZlLW1vZGFsJykhO1xuICAgIHRoaXMubGlzdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FyY2hpdmUtbGlzdCcpITtcbiAgICB0aGlzLmRldGFpbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FyY2hpdmUtZGV0YWlsJykhO1xuICAgIHRoaXMuY291bnRCYWRnZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FyY2hpdmUtbW9kYWwtY291bnQnKSE7XG5cbiAgICBjb25zdCBjbG9zZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcmNoaXZlLWNsb3NlLWJ0bicpO1xuICAgIGNsb3NlQnRuPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5vdmVybGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5vdmVybGF5KSB7XG4gICAgICAgIHNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmNsb3NlKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0SXNPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmlzT3BlbjtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuKGNvbGxlY3RlZDogRG9jSWRbXSwgZm9jdXNEb2NJZD86IERvY0lkKTogdm9pZCB7XG4gICAgdGhpcy5jb2xsZWN0ZWRTZXQgPSBuZXcgU2V0KGNvbGxlY3RlZCk7XG4gICAgdGhpcy5pc09wZW4gPSB0cnVlO1xuICAgIHRoaXMub3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvdW50QmFkZ2VFbC50ZXh0Q29udGVudCA9IGAke3RoaXMuY29sbGVjdGVkU2V0LnNpemV9IC8gJHtISVNUT1JJQ0FMX0RPQ1VNRU5UUy5sZW5ndGh9IENvbGxlY3RlZGA7XG5cbiAgICBpZiAoZm9jdXNEb2NJZCAmJiB0aGlzLmNvbGxlY3RlZFNldC5oYXMoZm9jdXNEb2NJZCkpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRJZCA9IGZvY3VzRG9jSWQ7XG4gICAgfSBlbHNlIGlmICghdGhpcy5zZWxlY3RlZElkIHx8ICF0aGlzLmNvbGxlY3RlZFNldC5oYXModGhpcy5zZWxlY3RlZElkKSkge1xuICAgICAgY29uc3QgZmlyc3RDb2xsZWN0ZWQgPSBISVNUT1JJQ0FMX0RPQ1VNRU5UUy5maW5kKChkKSA9PiB0aGlzLmNvbGxlY3RlZFNldC5oYXMoZC5pZCkpO1xuICAgICAgdGhpcy5zZWxlY3RlZElkID0gZmlyc3RDb2xsZWN0ZWQgPyBmaXJzdENvbGxlY3RlZC5pZCA6IEhJU1RPUklDQUxfRE9DVU1FTlRTWzBdLmlkO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5pc09wZW4gPSBmYWxzZTtcbiAgICB0aGlzLm92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5vbkNsb3NlQ2I/LigpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXIoKTogdm9pZCB7XG4gICAgdGhpcy5saXN0RWwuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBkb2Mgb2YgSElTVE9SSUNBTF9ET0NVTUVOVFMpIHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gdGhpcy5jb2xsZWN0ZWRTZXQuaGFzKGRvYy5pZCk7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGFyY2hpdmUtaXRlbSAke3VubG9ja2VkID8gJ3VubG9ja2VkJyA6ICdsb2NrZWQnfSAke1xuICAgICAgICB0aGlzLnNlbGVjdGVkSWQgPT09IGRvYy5pZCA/ICdhY3RpdmUnIDogJydcbiAgICAgIH1gO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJhcmNoaXZlLWl0ZW0tZXJhXCI+RGVzdC4gJHtkb2MuZGVzdGluYXRpb25JZH08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiYXJjaGl2ZS1pdGVtLXRpdGxlXCI+JHt1bmxvY2tlZCA/IGRvYy50aXRsZSA6ICdcdUQ4M0RcdUREMTIgVW5kaXNjb3ZlcmVkIERvY3VtZW50J308L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiYXJjaGl2ZS1pdGVtLWRhdGVcIj4ke3VubG9ja2VkID8gZG9jLmRhdGUgOiAnQ29tcGxldGUgRGVzdGluYXRpb24gJyArIGRvYy5kZXN0aW5hdGlvbklkICsgJyB0byB1bmxvY2snfTwvc3Bhbj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHNvdW5kLnBsYXlQYXJjaG1lbnQoKTtcbiAgICAgICAgdGhpcy5zZWxlY3RlZElkID0gZG9jLmlkO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmxpc3RFbC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cblxuICAgIGNvbnN0IGFjdGl2ZURvYyA9IEhJU1RPUklDQUxfRE9DVU1FTlRTLmZpbmQoKGQpID0+IGQuaWQgPT09IHRoaXMuc2VsZWN0ZWRJZCk7XG4gICAgaWYgKCFhY3RpdmVEb2MpIHJldHVybjtcblxuICAgIGNvbnN0IHVubG9ja2VkID0gdGhpcy5jb2xsZWN0ZWRTZXQuaGFzKGFjdGl2ZURvYy5pZCk7XG4gICAgaWYgKCF1bmxvY2tlZCkge1xuICAgICAgdGhpcy5kZXRhaWxFbC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJhcmNoaXZlLWxvY2tlZC1zdGF0ZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb2NrZWQtaWNvblwiPlx1RDgzRFx1REQxMjwvZGl2PlxuICAgICAgICAgIDxoMz5Eb2N1bWVudCBOb3QgWWV0IERpc2NvdmVyZWQ8L2gzPlxuICAgICAgICAgIDxwPkV4cGxvcmUgPHN0cm9uZz5EZXN0aW5hdGlvbiAke2FjdGl2ZURvYy5kZXN0aW5hdGlvbklkfTwvc3Ryb25nPiBhbmQgaW52ZXN0aWdhdGUgaXRzIGhpc3RvcmljYWwgZW5jb3VudGVycyB0byBhZGQgdGhpcyBmb3VuZGF0aW9uYWwgZG9jdW1lbnQgdG8geW91ciBUaW1lLVRyYXZlbCBBcmNoaXZlLjwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuZGV0YWlsRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImFyY2hpdmUtcGFyY2htZW50XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJhcmNoaXZlLWRvYy1oZWFkZXJcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImFyY2hpdmUtZG9jLXRhZ1wiPkRlc3RpbmF0aW9uICR7YWN0aXZlRG9jLmRlc3RpbmF0aW9uSWR9IFx1MjAyMiBDb2xsZWN0ZWQgUmVjb3JkPC9zcGFuPlxuICAgICAgICAgIDxoMz4ke2FjdGl2ZURvYy50aXRsZX08L2gzPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJhcmNoaXZlLWRvYy1tZXRhXCI+XG4gICAgICAgICAgICA8ZGl2PjxzdHJvbmc+RGF0ZTo8L3N0cm9uZz4gJHthY3RpdmVEb2MuZGF0ZX08L2Rpdj5cbiAgICAgICAgICAgIDxkaXY+PHN0cm9uZz5BdXRob3JzaGlwIC8gT3JpZ2luOjwvc3Ryb25nPiAke2FjdGl2ZURvYy5hdXRob3JzaGlwTGFiZWx9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJhcmNoaXZlLWF1dGhvcnNoaXAtbm90ZVwiPiR7YWN0aXZlRG9jLmF1dGhvcnNoaXBEZXRhaWx9PC9wPlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8YmxvY2txdW90ZSBjbGFzcz1cImFyY2hpdmUtZXhjZXJwdFwiPlxuICAgICAgICAgIDxwPiR7YWN0aXZlRG9jLmV4Y2VycHR9PC9wPlxuICAgICAgICAgIDxmb290ZXI+XHUyMDE0ICR7YWN0aXZlRG9jLmV4Y2VycHRTb3VyY2V9PC9mb290ZXI+XG4gICAgICAgIDwvYmxvY2txdW90ZT5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiYXJjaGl2ZS1zZWN0aW9uXCI+XG4gICAgICAgICAgPGg0Pkhpc3RvcmljYWwgQmFja2dyb3VuZDwvaDQ+XG4gICAgICAgICAgPHA+JHthY3RpdmVEb2MuYmFja2dyb3VuZH08L3A+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJhcmNoaXZlLXNlY3Rpb25cIj5cbiAgICAgICAgICA8aDQ+SGlzdG9yaWNhbCBTaWduaWZpY2FuY2U8L2g0PlxuICAgICAgICAgIDxwPiR7YWN0aXZlRG9jLnNpZ25pZmljYW5jZX08L3A+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJhcmNoaXZlLXNlY3Rpb24gYXJjaGl2ZS1jb25uZWN0aW9uXCI+XG4gICAgICAgICAgPGg0PkNvbm5lY3Rpb24gdG8gQW1lcmljYW4gQ29uc3RpdHV0aW9uYWwgR292ZXJubWVudDwvaDQ+XG4gICAgICAgICAgPHA+JHthY3RpdmVEb2MuY29uc3RpdHV0aW9uYWxDb25uZWN0aW9ufTwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDaGFsbGVuZ2VEYXRhIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgc291bmQgfSBmcm9tICcuLi9hdWRpbyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgQ2hhbGxlbmdlQ2FsbGJhY2tzIHtcbiAgb25Db21wbGV0ZTogKGJvbnVzUG9pbnRzOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2NvcmVEZWx0YTogKHBvaW50czogbnVtYmVyKSA9PiB2b2lkO1xuICBlcmFJZD86IG51bWJlcjtcbiAgb25TdGluZ2VyUGxheWVkPzogKCkgPT4gdm9pZDtcbn1cblxuZnVuY3Rpb24gc2h1ZmZsZTxUPihhcnI6IFRbXSk6IFRbXSB7XG4gIGNvbnN0IGNvcHkgPSBbLi4uYXJyXTtcbiAgZm9yIChsZXQgaSA9IGNvcHkubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgIGNvbnN0IGogPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAoaSArIDEpKTtcbiAgICBbY29weVtpXSwgY29weVtqXV0gPSBbY29weVtqXSwgY29weVtpXV07XG4gIH1cbiAgcmV0dXJuIGNvcHk7XG59XG5cbmZ1bmN0aW9uIGNyZWF0ZUdhbWlmaWVkQmFyKFxuICBkb25lOiBudW1iZXIsXG4gIHRvdGFsOiBudW1iZXIsXG4gIHN0cmVhazogbnVtYmVyLFxuICBsYWJlbDogc3RyaW5nXG4pOiBIVE1MRWxlbWVudCB7XG4gIGNvbnN0IHBjdCA9IHRvdGFsID4gMCA/IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgoZG9uZSAvIHRvdGFsKSAqIDEwMCkpIDogMDtcbiAgY29uc3QgYmFyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gIGJhci5jbGFzc05hbWUgPSAnY2hhbGxlbmdlLW1ldGVyLWJhcic7XG4gIGJhci5pbm5lckhUTUwgPSBgXG4gICAgPGRpdiBjbGFzcz1cIm1ldGVyLWxlZnRcIj5cbiAgICAgIDxzcGFuIGNsYXNzPVwic3RlcC1waWxsXCI+JHtsYWJlbH06ICR7ZG9uZX0gLyAke3RvdGFsfTwvc3Bhbj5cbiAgICAgICR7XG4gICAgICAgIHN0cmVhayA+PSAyXG4gICAgICAgICAgPyBgPHNwYW4gY2xhc3M9XCJzdHJlYWstcGlsbCBwb3AtaW5cIj5cdUQ4M0RcdUREMjUgJHtzdHJlYWt9eCBTdHJlYWshPC9zcGFuPmBcbiAgICAgICAgICA6ICcnXG4gICAgICB9XG4gICAgPC9kaXY+XG4gICAgPGRpdiBjbGFzcz1cIm1ldGVyLXRyYWNrXCI+XG4gICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItZmlsbFwiIHN0eWxlPVwid2lkdGg6JHtwY3R9JVwiPjwvZGl2PlxuICAgIDwvZGl2PlxuICBgO1xuICByZXR1cm4gYmFyO1xufVxuXG5mdW5jdGlvbiBzcGF3blNjb3JlUG9wKGNvbnRhaW5lcjogSFRNTEVsZW1lbnQsIHRleHQ6IHN0cmluZywgaXNQb3NpdGl2ZSA9IHRydWUpOiB2b2lkIHtcbiAgY29uc3QgcG9wID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gIHBvcC5jbGFzc05hbWUgPSBgc2NvcmUtcG9wICR7aXNQb3NpdGl2ZSA/ICdnb29kJyA6ICdvb3BzJ31gO1xuICBwb3AudGV4dENvbnRlbnQgPSB0ZXh0O1xuICBjb250YWluZXIuYXBwZW5kQ2hpbGQocG9wKTtcbiAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4gcG9wLnJlbW92ZSgpLCA5MDApO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVuZGVyQ2hhbGxlbmdlKFxuICBjb250YWluZXI6IEhUTUxFbGVtZW50LFxuICBjaGFsbGVuZ2U6IENoYWxsZW5nZURhdGEsXG4gIGNiOiBDaGFsbGVuZ2VDYWxsYmFja3Ncbik6IHZvaWQge1xuICBjb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG5cbiAgc3dpdGNoIChjaGFsbGVuZ2UudHlwZSkge1xuICAgIGNhc2UgJ2RpYWxvZ3VlJzpcbiAgICAgIHJlbmRlckRpYWxvZ3VlQ2hhbGxlbmdlKGNvbnRhaW5lciwgY2hhbGxlbmdlLCBjYik7XG4gICAgICBicmVhaztcbiAgICBjYXNlICdxdWl6JzpcbiAgICAgIHJlbmRlclF1aXpDaGFsbGVuZ2UoY29udGFpbmVyLCBjaGFsbGVuZ2UsIGNiKTtcbiAgICAgIGJyZWFrO1xuICAgIGNhc2UgJ3NlcXVlbmNlJzpcbiAgICAgIHJlbmRlclNlcXVlbmNlQ2hhbGxlbmdlKGNvbnRhaW5lciwgY2hhbGxlbmdlLCBjYik7XG4gICAgICBicmVhaztcbiAgICBjYXNlICdtYXRjaCc6XG4gICAgICByZW5kZXJNYXRjaENoYWxsZW5nZShjb250YWluZXIsIGNoYWxsZW5nZSwgY2IpO1xuICAgICAgYnJlYWs7XG4gICAgY2FzZSAnZ3JpZXZhbmNlX2luc3BlY3QnOlxuICAgICAgcmVuZGVyR3JpZXZhbmNlQ2hhbGxlbmdlKGNvbnRhaW5lciwgY2hhbGxlbmdlLCBjYik7XG4gICAgICBicmVhaztcbiAgICBjYXNlICdjcmlzaXNfc2ltJzpcbiAgICAgIHJlbmRlckNyaXNpc1NpbUNoYWxsZW5nZShjb250YWluZXIsIGNoYWxsZW5nZSwgY2IpO1xuICAgICAgYnJlYWs7XG4gICAgY2FzZSAnc29ydF9idWNrZXRzJzpcbiAgICAgIHJlbmRlclNvcnRCdWNrZXRzQ2hhbGxlbmdlKGNvbnRhaW5lciwgY2hhbGxlbmdlLCBjYik7XG4gICAgICBicmVhaztcbiAgfVxufVxuXG5mdW5jdGlvbiByZW5kZXJEaWFsb2d1ZUNoYWxsZW5nZShcbiAgY29udGFpbmVyOiBIVE1MRWxlbWVudCxcbiAgZGF0YTogRXh0cmFjdDxDaGFsbGVuZ2VEYXRhLCB7IHR5cGU6ICdkaWFsb2d1ZScgfT4sXG4gIGNiOiBDaGFsbGVuZ2VDYWxsYmFja3Ncbik6IHZvaWQge1xuICBsZXQgc3RlcEluZGV4ID0gMDtcbiAgbGV0IGV4dHJhUmVwbHk6IHtcbiAgICBzcGVha2VyOiBzdHJpbmc7XG4gICAgdGV4dDogc3RyaW5nO1xuICAgIGZlZWRiYWNrOiBzdHJpbmc7XG4gICAgaXNDb3JyZWN0OiBib29sZWFuO1xuICAgIGNhbkFkdmFuY2U6IGJvb2xlYW47XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxhc3RQb3BUZXh0ID0gJyc7XG4gIGxldCBsYXN0SW50cm9TdGVwID0gLTE7XG5cbiAgY29uc3QgZHJhdyA9IChzcGVha0xpbmUgPSB0cnVlKSA9PiB7XG4gICAgY29uc3Qgc3RlcCA9IGRhdGEuc3RlcHNbc3RlcEluZGV4XTtcbiAgICBpZiAoc3BlYWtMaW5lKSB7XG4gICAgICBpZiAoZXh0cmFSZXBseSkge1xuICAgICAgICBzb3VuZC5zcGVhayhcbiAgICAgICAgICBleHRyYVJlcGx5LnRleHQsXG4gICAgICAgICAgZXh0cmFSZXBseS5zcGVha2VyLFxuICAgICAgICAgIGV4dHJhUmVwbHkuaXNDb3JyZWN0ID8gJ2hhcHB5JyA6ICdvb3BzJyxcbiAgICAgICAgICAxNDBcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGxldCBsZWFkTXMgPSAwO1xuICAgICAgICBpZiAobGFzdEludHJvU3RlcCAhPT0gc3RlcEluZGV4KSB7XG4gICAgICAgICAgbGFzdEludHJvU3RlcCA9IHN0ZXBJbmRleDtcbiAgICAgICAgICBsZWFkTXMgPSBzb3VuZC5wbGF5RmlndXJlSW50cm8oc3RlcC5zcGVha2VyLCBjYi5lcmFJZCk7XG4gICAgICAgICAgY2Iub25TdGluZ2VyUGxheWVkPy4oKTtcbiAgICAgICAgfVxuICAgICAgICBzb3VuZC5zcGVhayhzdGVwLnRleHQsIHN0ZXAuc3BlYWtlciwgJ2JyaWVmaW5nJywgbGVhZE1zKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuXG4gICAgY29uc3Qgd3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHdyYXAuY2xhc3NOYW1lID0gJ2RpYWxvZ3VlLWZsb3cnO1xuXG4gICAgd3JhcC5hcHBlbmRDaGlsZChjcmVhdGVHYW1pZmllZEJhcihzdGVwSW5kZXggKyAxLCBkYXRhLnN0ZXBzLmxlbmd0aCwgMCwgJ0NoYXQnKSk7XG5cbiAgICBjb25zdCBoZWFkZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBoZWFkZXIuY2xhc3NOYW1lID0gJ3NwZWFrZXItY2FyZCc7XG4gICAgaGVhZGVyLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzcGVha2VyLWF2YXRhclwiIHN0eWxlPVwiYmFja2dyb3VuZDoke3N0ZXAuYXZhdGFyQ29sb3J9XCI+JHtzdGVwLmF2YXRhckVtb2ppfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInNwZWFrZXItaW5mb1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwic3BlYWtlci1uYW1lXCI+JHtzdGVwLnNwZWFrZXJ9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzcGVha2VyLXJvbGVcIj4ke3N0ZXAucm9sZX08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJyZXBsYXktdm9pY2UtYnRuXCIgdGl0bGU9XCJIZWFyIFZvaWNlIEFnYWluXCI+XHVEODNEXHVERDBBIEhlYXI8L2J1dHRvbj5cbiAgICBgO1xuICAgIGhlYWRlci5xdWVyeVNlbGVjdG9yKCcucmVwbGF5LXZvaWNlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IHRhcmdldFRleHQgPSBleHRyYVJlcGx5ID8gZXh0cmFSZXBseS50ZXh0IDogc3RlcC50ZXh0O1xuICAgICAgY29uc3QgdGFyZ2V0U3BlYWtlciA9IGV4dHJhUmVwbHkgPyBleHRyYVJlcGx5LnNwZWFrZXIgOiBzdGVwLnNwZWFrZXI7XG4gICAgICBzb3VuZC5zcGVhayh0YXJnZXRUZXh0LCB0YXJnZXRTcGVha2VyLCAnYnJpZWZpbmcnKTtcbiAgICB9KTtcbiAgICB3cmFwLmFwcGVuZENoaWxkKGhlYWRlcik7XG5cbiAgICBjb25zdCBzcGVlY2ggPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBzcGVlY2guY2xhc3NOYW1lID0gJ3NwZWVjaC1idWJibGUgcG9wLWluJztcbiAgICBzcGVlY2guaW5uZXJIVE1MID0gYDxwPiR7c3RlcC50ZXh0fTwvcD5gO1xuXG4gICAgaWYgKHN0ZXAuYXV0aGVudGljUXVvdGUpIHtcbiAgICAgIGNvbnN0IHEgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdibG9ja3F1b3RlJyk7XG4gICAgICBxLmNsYXNzTmFtZSA9ICdhdXRoZW50aWMtcXVvdGUnO1xuICAgICAgcS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwicXVvdGUtYmFkZ2VcIj5QcmltYXJ5IFNvdXJjZTwvc3Bhbj5cbiAgICAgICAgPHA+JHtzdGVwLmF1dGhlbnRpY1F1b3RlLnRleHR9PC9wPlxuICAgICAgICA8Zm9vdGVyPlx1MjAxNCAke3N0ZXAuYXV0aGVudGljUXVvdGUuY2l0YXRpb259PC9mb290ZXI+XG4gICAgICBgO1xuICAgICAgc3BlZWNoLmFwcGVuZENoaWxkKHEpO1xuICAgIH1cbiAgICB3cmFwLmFwcGVuZENoaWxkKHNwZWVjaCk7XG5cbiAgICBpZiAoZXh0cmFSZXBseSkge1xuICAgICAgY29uc3QgZmIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGZiLmNsYXNzTmFtZSA9IGBmZWVkYmFjay1ib3ggJHtleHRyYVJlcGx5LmlzQ29ycmVjdCA/ICdjb3JyZWN0IHBvcC1pbicgOiAnaW5jb3JyZWN0IHNoYWtlLW5vJ31gO1xuICAgICAgZmIuaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3Ryb25nPiR7ZXh0cmFSZXBseS5zcGVha2VyfTo8L3N0cm9uZz4gXCIke2V4dHJhUmVwbHkudGV4dH1cIlxuICAgICAgICAke2V4dHJhUmVwbHkuZmVlZGJhY2sgPyBgPGRpdiBjbGFzcz1cImZlZWRiYWNrLXdoeVwiPiR7ZXh0cmFSZXBseS5mZWVkYmFja308L2Rpdj5gIDogJyd9XG4gICAgICBgO1xuICAgICAgd3JhcC5hcHBlbmRDaGlsZChmYik7XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aW9ucyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGFjdGlvbnMuY2xhc3NOYW1lID0gJ2NoYWxsZW5nZS1hY3Rpb25zJztcblxuICAgIGlmIChzdGVwLm9wdGlvbnMgJiYgKCFleHRyYVJlcGx5IHx8ICFleHRyYVJlcGx5LmNhbkFkdmFuY2UpKSB7XG4gICAgICBjb25zdCBwcm9tcHRUYWcgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHByb21wdFRhZy5jbGFzc05hbWUgPSAncmVwbHktcHJvbXB0LWxhYmVsJztcbiAgICAgIHByb21wdFRhZy50ZXh0Q29udGVudCA9IGBcdUQ4M0RcdURDQUMgUmVwbHkgdG8gJHtzdGVwLnNwZWFrZXJ9OmA7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKHByb21wdFRhZyk7XG5cbiAgICAgIGNvbnN0IGxpc3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGxpc3QuY2xhc3NOYW1lID0gJ2Nob2ljZS1saXN0JztcbiAgICAgIHN0ZXAub3B0aW9ucy5mb3JFYWNoKChvcHQpID0+IHtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAnY2hvaWNlLWJ0biBkaWFsb2d1ZS1jaG9pY2UtYnRuJztcbiAgICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImNoYXQtYnViYmxlLWljb25cIj5cdUQ4M0RcdURDQUM8L3NwYW4+PHNwYW4+JHtvcHQubGFiZWx9PC9zcGFuPmA7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBjb25zdCBpc09wZW5DaGF0ID0gb3B0LmlzQ29ycmVjdCA9PT0gdW5kZWZpbmVkO1xuICAgICAgICAgIGNvbnN0IG9rID0gb3B0LmlzQ29ycmVjdCAhPT0gZmFsc2U7XG4gICAgICAgICAgaWYgKG9rKSB7XG4gICAgICAgICAgICBzb3VuZC5wbGF5Q29ycmVjdCgpO1xuICAgICAgICAgICAgY29uc3QgcHRzID0gaXNPcGVuQ2hhdCA/IDE1IDogMjU7XG4gICAgICAgICAgICBjYi5vblNjb3JlRGVsdGEocHRzKTtcbiAgICAgICAgICAgIGxhc3RQb3BUZXh0ID0gYCske3B0c30gcHRzIWA7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNvdW5kLnBsYXlJbmNvcnJlY3QoKTtcbiAgICAgICAgICAgIGxhc3RQb3BUZXh0ID0gJ1RyeSBhZ2FpbiEnO1xuICAgICAgICAgIH1cbiAgICAgICAgICBleHRyYVJlcGx5ID0ge1xuICAgICAgICAgICAgc3BlYWtlcjogb3B0LnNwZWFrZXIgfHwgc3RlcC5zcGVha2VyLFxuICAgICAgICAgICAgdGV4dDogb3B0LnJlc3BvbnNlLFxuICAgICAgICAgICAgZmVlZGJhY2s6IG9wdC5mZWVkYmFjayB8fCAnJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogb2ssXG4gICAgICAgICAgICBjYW5BZHZhbmNlOiBvcHQuYWR2YW5jZXMgIT09IGZhbHNlICYmIG9rLFxuICAgICAgICAgIH07XG4gICAgICAgICAgZHJhdyh0cnVlKTtcbiAgICAgICAgICBpZiAobGFzdFBvcFRleHQpIHtcbiAgICAgICAgICAgIHNwYXduU2NvcmVQb3Aod3JhcCwgbGFzdFBvcFRleHQsIG9rKTtcbiAgICAgICAgICAgIGxhc3RQb3BUZXh0ID0gJyc7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgbGlzdC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfSk7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKGxpc3QpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBuZXh0QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIG5leHRCdG4uY2xhc3NOYW1lID0gJ3ByaW1hcnktYnRuJztcbiAgICAgIGNvbnN0IGlzTGFzdCA9IHN0ZXBJbmRleCA+PSBkYXRhLnN0ZXBzLmxlbmd0aCAtIDE7XG4gICAgICBuZXh0QnRuLnRleHRDb250ZW50ID0gaXNMYXN0ID8gJ0NvbGxlY3QgJiBGaW5pc2ggXHUyNzEzJyA6ICdOZXh0IFx1MjE5Mic7XG4gICAgICBuZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBzb3VuZC5zdG9wU3BlZWNoKCk7XG4gICAgICAgIHNvdW5kLnN0b3BGaWd1cmVJbnRybygpO1xuICAgICAgICBpZiAoaXNMYXN0KSB7XG4gICAgICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgICAgY2Iub25Db21wbGV0ZSg1MCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc3RlcEluZGV4Kys7XG4gICAgICAgICAgZXh0cmFSZXBseSA9IG51bGw7XG4gICAgICAgICAgZHJhdyh0cnVlKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICBhY3Rpb25zLmFwcGVuZENoaWxkKG5leHRCdG4pO1xuICAgIH1cblxuICAgIGlmIChhY3Rpb25zLmNoaWxkRWxlbWVudENvdW50ID4gMCkge1xuICAgICAgd3JhcC5hcHBlbmRDaGlsZChhY3Rpb25zKTtcbiAgICB9XG4gICAgY29udGFpbmVyLmFwcGVuZENoaWxkKHdyYXApO1xuICB9O1xuXG4gIGRyYXcodHJ1ZSk7XG59XG5cbmZ1bmN0aW9uIHJlbmRlclF1aXpDaGFsbGVuZ2UoXG4gIGNvbnRhaW5lcjogSFRNTEVsZW1lbnQsXG4gIGRhdGE6IEV4dHJhY3Q8Q2hhbGxlbmdlRGF0YSwgeyB0eXBlOiAncXVpeicgfT4sXG4gIGNiOiBDaGFsbGVuZ2VDYWxsYmFja3Ncbik6IHZvaWQge1xuICBsZXQgcUluZGV4ID0gMDtcbiAgbGV0IGFuc3dlcmVkQ29ycmVjdCA9IGZhbHNlO1xuICBsZXQgbGFzdEZlZWRiYWNrID0gJyc7XG4gIGxldCBsYXN0V2FzQ29ycmVjdCA9IGZhbHNlO1xuICBsZXQgc3RyZWFrID0gMDtcblxuICBjb25zdCBkcmF3ID0gKHBvcE1zZz86IHN0cmluZywgcG9wR29vZCA9IHRydWUpID0+IHtcbiAgICBjb25zdCBxID0gZGF0YS5xdWVzdGlvbnNbcUluZGV4XTtcbiAgICBjb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBjb25zdCB3cmFwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgd3JhcC5jbGFzc05hbWUgPSAncXVpei1mbG93JztcbiAgICB3cmFwLmFwcGVuZENoaWxkKFxuICAgICAgY3JlYXRlR2FtaWZpZWRCYXIoXG4gICAgICAgIHFJbmRleCArIChhbnN3ZXJlZENvcnJlY3QgPyAxIDogMCksXG4gICAgICAgIGRhdGEucXVlc3Rpb25zLmxlbmd0aCxcbiAgICAgICAgc3RyZWFrLFxuICAgICAgICAnUm91bmQnXG4gICAgICApXG4gICAgKTtcblxuICAgIGNvbnN0IGludHJvID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgncCcpO1xuICAgIGludHJvLmNsYXNzTmFtZSA9ICdjaGFsbGVuZ2UtaW50cm8nO1xuICAgIGludHJvLnRleHRDb250ZW50ID0gZGF0YS5pbnRybztcbiAgICB3cmFwLmFwcGVuZENoaWxkKGludHJvKTtcblxuICAgIGNvbnN0IHByb21wdEVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgcHJvbXB0RWwuY2xhc3NOYW1lID0gJ3F1ZXN0aW9uLXByb21wdCc7XG4gICAgcHJvbXB0RWwudGV4dENvbnRlbnQgPSBxLnByb21wdDtcbiAgICB3cmFwLmFwcGVuZENoaWxkKHByb21wdEVsKTtcblxuICAgIGlmIChxLmNvbnRleHQpIHtcbiAgICAgIGNvbnN0IGN0eEVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgncCcpO1xuICAgICAgY3R4RWwuY2xhc3NOYW1lID0gJ3F1ZXN0aW9uLWNvbnRleHQnO1xuICAgICAgY3R4RWwudGV4dENvbnRlbnQgPSBxLmNvbnRleHQ7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKGN0eEVsKTtcbiAgICB9XG5cbiAgICBjb25zdCBsaXN0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgbGlzdC5jbGFzc05hbWUgPSAnY2hvaWNlLWxpc3QnO1xuICAgIHEub3B0aW9ucy5mb3JFYWNoKChvcHQpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnY2hvaWNlLWJ0bic7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBvcHQubGFiZWw7XG4gICAgICBidG4uZGlzYWJsZWQgPSBhbnN3ZXJlZENvcnJlY3Q7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGxhc3RGZWVkYmFjayA9IG9wdC5mZWVkYmFjaztcbiAgICAgICAgbGFzdFdhc0NvcnJlY3QgPSBvcHQuaXNDb3JyZWN0O1xuICAgICAgICBpZiAob3B0LmlzQ29ycmVjdCkge1xuICAgICAgICAgIGFuc3dlcmVkQ29ycmVjdCA9IHRydWU7XG4gICAgICAgICAgc3RyZWFrKys7XG4gICAgICAgICAgY29uc3QgYm9udXMgPSBzdHJlYWsgPj0gMiA/IDEwIDogMDtcbiAgICAgICAgICBjb25zdCBwdHMgPSAzMCArIGJvbnVzO1xuICAgICAgICAgIHNvdW5kLnBsYXlDb3JyZWN0KCk7XG4gICAgICAgICAgY2Iub25TY29yZURlbHRhKHB0cyk7XG4gICAgICAgICAgZHJhdyhib251cyA+IDAgPyBgKyR7cHRzfSBwdHMgXHVEODNEXHVERDI1YCA6IGArJHtwdHN9IHB0cyFgLCB0cnVlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzdHJlYWsgPSAwO1xuICAgICAgICAgIHNvdW5kLnBsYXlJbmNvcnJlY3QoKTtcbiAgICAgICAgICBkcmF3KCdPb3BzIScsIGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICBsaXN0LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gICAgd3JhcC5hcHBlbmRDaGlsZChsaXN0KTtcblxuICAgIGlmIChsYXN0RmVlZGJhY2spIHtcbiAgICAgIGNvbnN0IGZiID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBmYi5jbGFzc05hbWUgPSBgZmVlZGJhY2stYm94ICR7bGFzdFdhc0NvcnJlY3QgPyAnY29ycmVjdCBwb3AtaW4nIDogJ2luY29ycmVjdCBzaGFrZS1ubyd9YDtcbiAgICAgIGZiLmlubmVySFRNTCA9IGA8c3Ryb25nPiR7bGFzdFdhc0NvcnJlY3QgPyAnXHUyNzEzIFNwb3QgT24hJyA6ICdcdTI3MTcgVHJ5IEFnYWluOid9PC9zdHJvbmc+ICR7bGFzdEZlZWRiYWNrfWA7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKGZiKTtcbiAgICB9XG5cbiAgICBpZiAoYW5zd2VyZWRDb3JyZWN0KSB7XG4gICAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBuZXh0QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIG5leHRCdG4uY2xhc3NOYW1lID0gJ3ByaW1hcnktYnRuJztcbiAgICAgIGNvbnN0IGlzTGFzdCA9IHFJbmRleCA+PSBkYXRhLnF1ZXN0aW9ucy5sZW5ndGggLSAxO1xuICAgICAgbmV4dEJ0bi50ZXh0Q29udGVudCA9IGlzTGFzdCA/ICdGaW5pc2ggQ2hhbGxlbmdlIFx1MjcxMycgOiAnTmV4dCBSb3VuZCBcdTIxOTInO1xuICAgICAgbmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIGlmIChpc0xhc3QpIHtcbiAgICAgICAgICBjYi5vbkNvbXBsZXRlKDYwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBxSW5kZXgrKztcbiAgICAgICAgICBhbnN3ZXJlZENvcnJlY3QgPSBmYWxzZTtcbiAgICAgICAgICBsYXN0RmVlZGJhY2sgPSAnJztcbiAgICAgICAgICBkcmF3KCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgY29uc3QgYWN0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBhY3QuY2xhc3NOYW1lID0gJ2NoYWxsZW5nZS1hY3Rpb25zJztcbiAgICAgIGFjdC5hcHBlbmRDaGlsZChuZXh0QnRuKTtcbiAgICAgIHdyYXAuYXBwZW5kQ2hpbGQoYWN0KTtcbiAgICB9XG5cbiAgICBjb250YWluZXIuYXBwZW5kQ2hpbGQod3JhcCk7XG4gICAgaWYgKHBvcE1zZykge1xuICAgICAgc3Bhd25TY29yZVBvcCh3cmFwLCBwb3BNc2csIHBvcEdvb2QpO1xuICAgIH1cbiAgfTtcblxuICBkcmF3KCk7XG59XG5cbmZ1bmN0aW9uIHJlbmRlclNlcXVlbmNlQ2hhbGxlbmdlKFxuICBjb250YWluZXI6IEhUTUxFbGVtZW50LFxuICBkYXRhOiBFeHRyYWN0PENoYWxsZW5nZURhdGEsIHsgdHlwZTogJ3NlcXVlbmNlJyB9PixcbiAgY2I6IENoYWxsZW5nZUNhbGxiYWNrc1xuKTogdm9pZCB7XG4gIGNvbnN0IHBvb2wgPSBzaHVmZmxlKGRhdGEuaXRlbXMpO1xuICBsZXQgY2hvc2VuOiB0eXBlb2YgZGF0YS5pdGVtcyA9IFtdO1xuICBsZXQgZmVlZGJhY2sgPSAnJztcbiAgbGV0IHNvbHZlZCA9IGZhbHNlO1xuXG4gIGNvbnN0IGRyYXcgPSAocG9wTXNnPzogc3RyaW5nLCBwb3BHb29kID0gdHJ1ZSkgPT4ge1xuICAgIGNvbnRhaW5lci5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCB3cmFwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgd3JhcC5jbGFzc05hbWUgPSAnc2VxdWVuY2UtZmxvdyc7XG4gICAgd3JhcC5hcHBlbmRDaGlsZChjcmVhdGVHYW1pZmllZEJhcihjaG9zZW4ubGVuZ3RoLCBkYXRhLml0ZW1zLmxlbmd0aCwgMCwgJ1BsYWNlZCcpKTtcblxuICAgIGNvbnN0IGhlYWRlckh0bWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBoZWFkZXJIdG1sLmlubmVySFRNTCA9IGBcbiAgICAgIDxwIGNsYXNzPVwiY2hhbGxlbmdlLWludHJvXCI+JHtkYXRhLmludHJvfTwvcD5cbiAgICAgIDxwIGNsYXNzPVwiY2hhbGxlbmdlLWluc3RydWN0aW9uXCI+JHtkYXRhLmluc3RydWN0aW9ufTwvcD5cbiAgICBgO1xuICAgIHdyYXAuYXBwZW5kQ2hpbGQoaGVhZGVySHRtbCk7XG5cbiAgICBjb25zdCB0aW1lbGluZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRpbWVsaW5lLmNsYXNzTmFtZSA9ICd0aW1lbGluZS1zbG90cyc7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBkYXRhLml0ZW1zLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzbG90ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBzbG90LmNsYXNzTmFtZSA9IGB0aW1lbGluZS1zbG90ICR7Y2hvc2VuW2ldID8gJ2ZpbGxlZCBwb3AtaW4nIDogJyd9YDtcbiAgICAgIGlmIChjaG9zZW5baV0pIHtcbiAgICAgICAgc2xvdC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJzbG90LW51bVwiPiR7aSArIDF9PC9zcGFuPjxkaXY+PHN0cm9uZz4ke2Nob3NlbltpXS5sYWJlbH08L3N0cm9uZz48ZGl2IGNsYXNzPVwic2xvdC1kZXRhaWxcIj4ke2Nob3NlbltpXS5kZXRhaWx9PC9kaXY+PC9kaXY+YDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNsb3QuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwic2xvdC1udW1cIj4ke2kgKyAxfTwvc3Bhbj48c3BhbiBjbGFzcz1cInNsb3QtcGxhY2Vob2xkZXJcIj5UYXAgYSBjYXJkIGZvciBzbG90ICMke2kgKyAxfTwvc3Bhbj5gO1xuICAgICAgfVxuICAgICAgdGltZWxpbmUuYXBwZW5kQ2hpbGQoc2xvdCk7XG4gICAgfVxuICAgIHdyYXAuYXBwZW5kQ2hpbGQodGltZWxpbmUpO1xuXG4gICAgaWYgKCFzb2x2ZWQpIHtcbiAgICAgIGNvbnN0IHBvb2xFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcG9vbEVsLmNsYXNzTmFtZSA9ICdzZXF1ZW5jZS1wb29sJztcbiAgICAgIHBvb2wuZm9yRWFjaCgoaXRlbSkgPT4ge1xuICAgICAgICBjb25zdCBhbHJlYWR5ID0gY2hvc2VuLnNvbWUoKGMpID0+IGMuaWQgPT09IGl0ZW0uaWQpO1xuICAgICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgYnRuLmNsYXNzTmFtZSA9IGBjaG9pY2UtYnRuICR7YWxyZWFkeSA/ICdkaW1tZWQnIDogJyd9YDtcbiAgICAgICAgYnRuLmRpc2FibGVkID0gYWxyZWFkeTtcbiAgICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3Ryb25nPiR7aXRlbS5sYWJlbH08L3N0cm9uZz48ZGl2IGNsYXNzPVwiY2hvaWNlLXN1YlwiPiR7aXRlbS5kZXRhaWx9PC9kaXY+YDtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICAgIGNob3Nlbi5wdXNoKGl0ZW0pO1xuICAgICAgICAgIGZlZWRiYWNrID0gJyc7XG4gICAgICAgICAgZHJhdygpO1xuICAgICAgICB9KTtcbiAgICAgICAgcG9vbEVsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9KTtcbiAgICAgIHdyYXAuYXBwZW5kQ2hpbGQocG9vbEVsKTtcbiAgICB9XG5cbiAgICBpZiAoZmVlZGJhY2spIHtcbiAgICAgIGNvbnN0IGZiID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBmYi5jbGFzc05hbWUgPSBgZmVlZGJhY2stYm94ICR7c29sdmVkID8gJ2NvcnJlY3QgcG9wLWluJyA6ICdpbmNvcnJlY3Qgc2hha2Utbm8nfWA7XG4gICAgICBmYi50ZXh0Q29udGVudCA9IGZlZWRiYWNrO1xuICAgICAgd3JhcC5hcHBlbmRDaGlsZChmYik7XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aW9ucyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGFjdGlvbnMuY2xhc3NOYW1lID0gJ2NoYWxsZW5nZS1hY3Rpb25zJztcblxuICAgIGlmICghc29sdmVkKSB7XG4gICAgICBpZiAoY2hvc2VuLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgcmVzZXRCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgcmVzZXRCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICByZXNldEJ0bi5jbGFzc05hbWUgPSAnc2Vjb25kYXJ5LWJ0bic7XG4gICAgICAgIHJlc2V0QnRuLnRleHRDb250ZW50ID0gJ1Jlc2V0IE9yZGVyJztcbiAgICAgICAgcmVzZXRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgICAgY2hvc2VuID0gW107XG4gICAgICAgICAgZmVlZGJhY2sgPSAnJztcbiAgICAgICAgICBkcmF3KCk7XG4gICAgICAgIH0pO1xuICAgICAgICBhY3Rpb25zLmFwcGVuZENoaWxkKHJlc2V0QnRuKTtcbiAgICAgIH1cblxuICAgICAgaWYgKGNob3Nlbi5sZW5ndGggPT09IGRhdGEuaXRlbXMubGVuZ3RoKSB7XG4gICAgICAgIGNvbnN0IGNoZWNrQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGNoZWNrQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgY2hlY2tCdG4uY2xhc3NOYW1lID0gJ3ByaW1hcnktYnRuJztcbiAgICAgICAgY2hlY2tCdG4udGV4dENvbnRlbnQgPSAnQ2hlY2sgT3JkZXIgXHUyNzEzJztcbiAgICAgICAgY2hlY2tCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgY29uc3QgYWxsQ29ycmVjdCA9IGNob3Nlbi5ldmVyeSgoaXRlbSwgaWR4KSA9PiBpdGVtLmNvcnJlY3RPcmRlciA9PT0gaWR4KTtcbiAgICAgICAgICBpZiAoYWxsQ29ycmVjdCkge1xuICAgICAgICAgICAgc29sdmVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHNvdW5kLnBsYXlDb3JyZWN0KCk7XG4gICAgICAgICAgICBjYi5vblNjb3JlRGVsdGEoNzUpO1xuICAgICAgICAgICAgZmVlZGJhY2sgPSBkYXRhLnN1Y2Nlc3NGZWVkYmFjaztcbiAgICAgICAgICAgIGRyYXcoJys3NSBwdHMhIFx1RDgzQ1x1REY4OScsIHRydWUpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzb3VuZC5wbGF5SW5jb3JyZWN0KCk7XG4gICAgICAgICAgICBmZWVkYmFjayA9ICdOb3QgcXVpdGUgaW4gb3JkZXIhIENoZWNrIHRoZSBkYXRlcyBhbmQgdHJ5IGFnYWluLic7XG4gICAgICAgICAgICBjaG9zZW4gPSBbXTtcbiAgICAgICAgICAgIGRyYXcoJ1RyeSBhZ2FpbiEnLCBmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgYWN0aW9ucy5hcHBlbmRDaGlsZChjaGVja0J0bik7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGRvbmVCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGRvbmVCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgZG9uZUJ0bi5jbGFzc05hbWUgPSAncHJpbWFyeS1idG4nO1xuICAgICAgZG9uZUJ0bi50ZXh0Q29udGVudCA9ICdGaW5pc2ggQ2hhbGxlbmdlIFx1MjcxMyc7XG4gICAgICBkb25lQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBzb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgY2Iub25Db21wbGV0ZSg1MCk7XG4gICAgICB9KTtcbiAgICAgIGFjdGlvbnMuYXBwZW5kQ2hpbGQoZG9uZUJ0bik7XG4gICAgfVxuXG4gICAgd3JhcC5hcHBlbmRDaGlsZChhY3Rpb25zKTtcbiAgICBjb250YWluZXIuYXBwZW5kQ2hpbGQod3JhcCk7XG4gICAgaWYgKHBvcE1zZykgc3Bhd25TY29yZVBvcCh3cmFwLCBwb3BNc2csIHBvcEdvb2QpO1xuICB9O1xuXG4gIGRyYXcoKTtcbn1cblxuZnVuY3Rpb24gcmVuZGVyTWF0Y2hDaGFsbGVuZ2UoXG4gIGNvbnRhaW5lcjogSFRNTEVsZW1lbnQsXG4gIGRhdGE6IEV4dHJhY3Q8Q2hhbGxlbmdlRGF0YSwgeyB0eXBlOiAnbWF0Y2gnIH0+LFxuICBjYjogQ2hhbGxlbmdlQ2FsbGJhY2tzXG4pOiB2b2lkIHtcbiAgY29uc3QgcmlnaHRDaG9pY2VzID0gc2h1ZmZsZShkYXRhLnBhaXJzLm1hcCgocCkgPT4gKHsgcmlnaHRJZDogcC5yaWdodElkLCBsYWJlbDogcC5yaWdodExhYmVsIH0pKSk7XG4gIGNvbnN0IG1hdGNoZWRJZHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgbGV0IHNlbGVjdGVkTGVmdElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGZlZWRiYWNrID0gJyc7XG4gIGxldCBmZWVkYmFja09rID0gdHJ1ZTtcbiAgbGV0IHN0cmVhayA9IDA7XG5cbiAgY29uc3QgZHJhdyA9IChwb3BNc2c/OiBzdHJpbmcsIHBvcEdvb2QgPSB0cnVlKSA9PiB7XG4gICAgY29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IGFsbERvbmUgPSBtYXRjaGVkSWRzLnNpemUgPT09IGRhdGEucGFpcnMubGVuZ3RoO1xuXG4gICAgY29uc3Qgd3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHdyYXAuY2xhc3NOYW1lID0gJ21hdGNoLWZsb3cnO1xuICAgIHdyYXAuYXBwZW5kQ2hpbGQoY3JlYXRlR2FtaWZpZWRCYXIobWF0Y2hlZElkcy5zaXplLCBkYXRhLnBhaXJzLmxlbmd0aCwgc3RyZWFrLCAnTWF0Y2hlZCcpKTtcblxuICAgIGNvbnN0IGhlYWRlckh0bWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBoZWFkZXJIdG1sLmlubmVySFRNTCA9IGBcbiAgICAgIDxwIGNsYXNzPVwiY2hhbGxlbmdlLWludHJvXCI+JHtkYXRhLmludHJvfTwvcD5cbiAgICAgIDxwIGNsYXNzPVwiY2hhbGxlbmdlLWluc3RydWN0aW9uXCI+JHtkYXRhLmluc3RydWN0aW9ufTwvcD5cbiAgICBgO1xuICAgIHdyYXAuYXBwZW5kQ2hpbGQoaGVhZGVySHRtbCk7XG5cbiAgICBjb25zdCBncmlkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgZ3JpZC5jbGFzc05hbWUgPSAnbWF0Y2gtZ3JpZCc7XG5cbiAgICBjb25zdCBsZWZ0Q29sID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgbGVmdENvbC5jbGFzc05hbWUgPSAnbWF0Y2gtY29sJztcbiAgICBkYXRhLnBhaXJzLmZvckVhY2goKHApID0+IHtcbiAgICAgIGNvbnN0IGlzTWF0Y2hlZCA9IG1hdGNoZWRJZHMuaGFzKHAuaWQpO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHNlbGVjdGVkTGVmdElkID09PSBwLmlkO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBtYXRjaC1jYXJkICR7aXNNYXRjaGVkID8gJ21hdGNoZWQnIDogJyd9ICR7aXNTZWxlY3RlZCA/ICdzZWxlY3RlZCcgOiAnJ31gO1xuICAgICAgYnRuLmRpc2FibGVkID0gaXNNYXRjaGVkO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3Ryb25nPiR7aXNNYXRjaGVkID8gJ1x1MjcxMyAnIDogJyd9JHtwLmxlZnRMYWJlbH08L3N0cm9uZz4ke1xuICAgICAgICBwLmxlZnRTdWIgPyBgPHNwYW4gY2xhc3M9XCJtYXRjaC1zdWJcIj4ke3AubGVmdFN1Yn08L3NwYW4+YCA6ICcnXG4gICAgICB9YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIHNlbGVjdGVkTGVmdElkID0gcC5pZDtcbiAgICAgICAgZHJhdygpO1xuICAgICAgfSk7XG4gICAgICBsZWZ0Q29sLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG5cbiAgICBjb25zdCByaWdodENvbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHJpZ2h0Q29sLmNsYXNzTmFtZSA9ICdtYXRjaC1jb2wnO1xuICAgIHJpZ2h0Q2hvaWNlcy5mb3JFYWNoKChyYykgPT4ge1xuICAgICAgY29uc3Qgb3duZXIgPSBkYXRhLnBhaXJzLmZpbmQoKHApID0+IHAucmlnaHRJZCA9PT0gcmMucmlnaHRJZCkhO1xuICAgICAgY29uc3QgaXNNYXRjaGVkID0gbWF0Y2hlZElkcy5oYXMob3duZXIuaWQpO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBtYXRjaC1jYXJkIHJpZ2h0LWNhcmQgJHtpc01hdGNoZWQgPyAnbWF0Y2hlZCcgOiAnJ31gO1xuICAgICAgYnRuLmRpc2FibGVkID0gaXNNYXRjaGVkIHx8ICFzZWxlY3RlZExlZnRJZDtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IChpc01hdGNoZWQgPyAnXHUyNzEzICcgOiAnJykgKyByYy5sYWJlbDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKCFzZWxlY3RlZExlZnRJZCkgcmV0dXJuO1xuICAgICAgICBjb25zdCBsZWZ0UGFpciA9IGRhdGEucGFpcnMuZmluZCgocCkgPT4gcC5pZCA9PT0gc2VsZWN0ZWRMZWZ0SWQpITtcbiAgICAgICAgaWYgKGxlZnRQYWlyLnJpZ2h0SWQgPT09IHJjLnJpZ2h0SWQpIHtcbiAgICAgICAgICBtYXRjaGVkSWRzLmFkZChsZWZ0UGFpci5pZCk7XG4gICAgICAgICAgc2VsZWN0ZWRMZWZ0SWQgPSBudWxsO1xuICAgICAgICAgIHN0cmVhaysrO1xuICAgICAgICAgIGNvbnN0IGJvbnVzID0gc3RyZWFrID49IDIgPyAxMCA6IDA7XG4gICAgICAgICAgY29uc3QgcHRzID0gMjUgKyBib251cztcbiAgICAgICAgICBmZWVkYmFja09rID0gdHJ1ZTtcbiAgICAgICAgICBmZWVkYmFjayA9IGBcdTI3MTMgTWF0Y2ghICR7bGVmdFBhaXIuZXhwbGFuYXRpb259YDtcbiAgICAgICAgICBzb3VuZC5wbGF5Q29ycmVjdCgpO1xuICAgICAgICAgIGNiLm9uU2NvcmVEZWx0YShwdHMpO1xuICAgICAgICAgIGRyYXcoYm9udXMgPiAwID8gYCske3B0c30gcHRzIFx1RDgzRFx1REQyNWAgOiBgKyR7cHRzfSBwdHMhYCwgdHJ1ZSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc3RyZWFrID0gMDtcbiAgICAgICAgICBmZWVkYmFja09rID0gZmFsc2U7XG4gICAgICAgICAgZmVlZGJhY2sgPSBgXHUyNzE3IE5vdCBhIG1hdGNoIGZvciBcIiR7bGVmdFBhaXIubGVmdExhYmVsfVwiLiBUcnkgYW5vdGhlciBwYWlyIWA7XG4gICAgICAgICAgc291bmQucGxheUluY29ycmVjdCgpO1xuICAgICAgICAgIGRyYXcoJ1RyeSBhZ2FpbiEnLCBmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgcmlnaHRDb2wuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcblxuICAgIGdyaWQuYXBwZW5kQ2hpbGQobGVmdENvbCk7XG4gICAgZ3JpZC5hcHBlbmRDaGlsZChyaWdodENvbCk7XG4gICAgd3JhcC5hcHBlbmRDaGlsZChncmlkKTtcblxuICAgIGlmIChmZWVkYmFjaykge1xuICAgICAgY29uc3QgZmIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGZiLmNsYXNzTmFtZSA9IGBmZWVkYmFjay1ib3ggJHtmZWVkYmFja09rID8gJ2NvcnJlY3QgcG9wLWluJyA6ICdpbmNvcnJlY3Qgc2hha2Utbm8nfWA7XG4gICAgICBmYi50ZXh0Q29udGVudCA9IGFsbERvbmUgPyBkYXRhLnN1Y2Nlc3NGZWVkYmFjayA6IGZlZWRiYWNrO1xuICAgICAgd3JhcC5hcHBlbmRDaGlsZChmYik7XG4gICAgfVxuXG4gICAgaWYgKGFsbERvbmUpIHtcbiAgICAgIGNvbnN0IGFjdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgYWN0LmNsYXNzTmFtZSA9ICdjaGFsbGVuZ2UtYWN0aW9ucyc7XG4gICAgICBjb25zdCBkb25lQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBkb25lQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGRvbmVCdG4uY2xhc3NOYW1lID0gJ3ByaW1hcnktYnRuJztcbiAgICAgIGRvbmVCdG4udGV4dENvbnRlbnQgPSAnRmluaXNoIENoYWxsZW5nZSBcdTI3MTMnO1xuICAgICAgZG9uZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIGNiLm9uQ29tcGxldGUoNjApO1xuICAgICAgfSk7XG4gICAgICBhY3QuYXBwZW5kQ2hpbGQoZG9uZUJ0bik7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKGFjdCk7XG4gICAgfVxuXG4gICAgY29udGFpbmVyLmFwcGVuZENoaWxkKHdyYXApO1xuICAgIGlmIChwb3BNc2cpIHNwYXduU2NvcmVQb3Aod3JhcCwgcG9wTXNnLCBwb3BHb29kKTtcbiAgfTtcblxuICBkcmF3KCk7XG59XG5cbmZ1bmN0aW9uIHJlbmRlckdyaWV2YW5jZUNoYWxsZW5nZShcbiAgY29udGFpbmVyOiBIVE1MRWxlbWVudCxcbiAgZGF0YTogRXh0cmFjdDxDaGFsbGVuZ2VEYXRhLCB7IHR5cGU6ICdncmlldmFuY2VfaW5zcGVjdCcgfT4sXG4gIGNiOiBDaGFsbGVuZ2VDYWxsYmFja3Ncbik6IHZvaWQge1xuICBjb25zdCBzb2x2ZWRJZHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgbGV0IGZlZWRiYWNrID0gJyc7XG4gIGxldCBmZWVkYmFja09rID0gdHJ1ZTtcbiAgbGV0IHN0cmVhayA9IDA7XG5cbiAgY29uc3QgZHJhdyA9IChwb3BNc2c/OiBzdHJpbmcsIHBvcEdvb2QgPSB0cnVlKSA9PiB7XG4gICAgY29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IGFsbERvbmUgPSBzb2x2ZWRJZHMuc2l6ZSA9PT0gZGF0YS5zdGF0ZW1lbnRzLmxlbmd0aDtcblxuICAgIGNvbnN0IHdyYXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB3cmFwLmNsYXNzTmFtZSA9ICdncmlldmFuY2UtZmxvdyc7XG4gICAgd3JhcC5hcHBlbmRDaGlsZChjcmVhdGVHYW1pZmllZEJhcihzb2x2ZWRJZHMuc2l6ZSwgZGF0YS5zdGF0ZW1lbnRzLmxlbmd0aCwgc3RyZWFrLCAnQ2hlY2tlZCcpKTtcblxuICAgIGNvbnN0IGhlYWRlckh0bWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBoZWFkZXJIdG1sLmlubmVySFRNTCA9IGBcbiAgICAgIDxwIGNsYXNzPVwiY2hhbGxlbmdlLWludHJvXCI+JHtkYXRhLmludHJvfTwvcD5cbiAgICAgIDxwIGNsYXNzPVwiY2hhbGxlbmdlLWluc3RydWN0aW9uXCI+JHtkYXRhLmluc3RydWN0aW9ufTwvcD5cbiAgICBgO1xuICAgIHdyYXAuYXBwZW5kQ2hpbGQoaGVhZGVySHRtbCk7XG5cbiAgICBjb25zdCBsaXN0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgbGlzdC5jbGFzc05hbWUgPSAnZ3JpZXZhbmNlLWxpc3QnO1xuXG4gICAgZGF0YS5zdGF0ZW1lbnRzLmZvckVhY2goKHN0KSA9PiB7XG4gICAgICBjb25zdCBpc0RvbmUgPSBzb2x2ZWRJZHMuaGFzKHN0LmlkKTtcbiAgICAgIGNvbnN0IHJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcm93LmNsYXNzTmFtZSA9IGBncmlldmFuY2Utcm93ICR7aXNEb25lID8gJ3ZlcmlmaWVkJyA6ICcnfWA7XG4gICAgICByb3cuaW5uZXJIVE1MID0gYDxkaXYgY2xhc3M9XCJncmlldmFuY2UtdGV4dFwiPiR7c3QudGV4dH08L2Rpdj5gO1xuXG4gICAgICBjb25zdCBidG5zID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBidG5zLmNsYXNzTmFtZSA9ICdncmlldmFuY2UtYnRucyc7XG5cbiAgICAgIGlmIChpc0RvbmUpIHtcbiAgICAgICAgYnRucy5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJ2ZXJpZmllZC1iYWRnZVwiPiR7c3QuaXNUcnVlR3JpZXZhbmNlID8gJ1x1MjcxMyBSZWFsIDE3NzYnIDogJ1x1MjcxMyBGYWtlISd9PC9zcGFuPmA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCByZWFsQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIHJlYWxCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICByZWFsQnRuLmNsYXNzTmFtZSA9ICdtaW5pLWJ0bic7XG4gICAgICAgIHJlYWxCdG4udGV4dENvbnRlbnQgPSAnUmVhbCAxNzc2JztcbiAgICAgICAgcmVhbEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBpZiAoc3QuaXNUcnVlR3JpZXZhbmNlKSB7XG4gICAgICAgICAgICBzb2x2ZWRJZHMuYWRkKHN0LmlkKTtcbiAgICAgICAgICAgIHN0cmVhaysrO1xuICAgICAgICAgICAgY29uc3QgcHRzID0gc3RyZWFrID49IDIgPyAzMCA6IDIwO1xuICAgICAgICAgICAgZmVlZGJhY2tPayA9IHRydWU7XG4gICAgICAgICAgICBmZWVkYmFjayA9IHN0LmV4cGxhbmF0aW9uO1xuICAgICAgICAgICAgc291bmQucGxheUNvcnJlY3QoKTtcbiAgICAgICAgICAgIGNiLm9uU2NvcmVEZWx0YShwdHMpO1xuICAgICAgICAgICAgZHJhdyhzdHJlYWsgPj0gMiA/IGArJHtwdHN9IHB0cyBcdUQ4M0RcdUREMjVgIDogYCske3B0c30gcHRzIWAsIHRydWUpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzdHJlYWsgPSAwO1xuICAgICAgICAgICAgZmVlZGJhY2tPayA9IGZhbHNlO1xuICAgICAgICAgICAgZmVlZGJhY2sgPSBgTm9wZSEgJHtzdC5leHBsYW5hdGlvbn1gO1xuICAgICAgICAgICAgc291bmQucGxheUluY29ycmVjdCgpO1xuICAgICAgICAgICAgZHJhdygnTm9wZSEnLCBmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICBjb25zdCBmYWtlQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGZha2VCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBmYWtlQnRuLmNsYXNzTmFtZSA9ICdtaW5pLWJ0bic7XG4gICAgICAgIGZha2VCdG4udGV4dENvbnRlbnQgPSAnTm90IDE3NzYnO1xuICAgICAgICBmYWtlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGlmICghc3QuaXNUcnVlR3JpZXZhbmNlKSB7XG4gICAgICAgICAgICBzb2x2ZWRJZHMuYWRkKHN0LmlkKTtcbiAgICAgICAgICAgIHN0cmVhaysrO1xuICAgICAgICAgICAgY29uc3QgcHRzID0gc3RyZWFrID49IDIgPyAzMCA6IDIwO1xuICAgICAgICAgICAgZmVlZGJhY2tPayA9IHRydWU7XG4gICAgICAgICAgICBmZWVkYmFjayA9IHN0LmV4cGxhbmF0aW9uO1xuICAgICAgICAgICAgc291bmQucGxheUNvcnJlY3QoKTtcbiAgICAgICAgICAgIGNiLm9uU2NvcmVEZWx0YShwdHMpO1xuICAgICAgICAgICAgZHJhdyhzdHJlYWsgPj0gMiA/IGArJHtwdHN9IHB0cyBcdUQ4M0RcdUREMjVgIDogYCske3B0c30gcHRzIWAsIHRydWUpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzdHJlYWsgPSAwO1xuICAgICAgICAgICAgZmVlZGJhY2tPayA9IGZhbHNlO1xuICAgICAgICAgICAgZmVlZGJhY2sgPSBgVGhhdCBXQVMgcmVhbCEgJHtzdC5leHBsYW5hdGlvbn1gO1xuICAgICAgICAgICAgc291bmQucGxheUluY29ycmVjdCgpO1xuICAgICAgICAgICAgZHJhdygnT29wcyEnLCBmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICBidG5zLmFwcGVuZENoaWxkKHJlYWxCdG4pO1xuICAgICAgICBidG5zLmFwcGVuZENoaWxkKGZha2VCdG4pO1xuICAgICAgfVxuXG4gICAgICByb3cuYXBwZW5kQ2hpbGQoYnRucyk7XG4gICAgICBsaXN0LmFwcGVuZENoaWxkKHJvdyk7XG4gICAgfSk7XG5cbiAgICB3cmFwLmFwcGVuZENoaWxkKGxpc3QpO1xuXG4gICAgaWYgKGZlZWRiYWNrKSB7XG4gICAgICBjb25zdCBmYiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZmIuY2xhc3NOYW1lID0gYGZlZWRiYWNrLWJveCAke2ZlZWRiYWNrT2sgPyAnY29ycmVjdCBwb3AtaW4nIDogJ2luY29ycmVjdCBzaGFrZS1ubyd9YDtcbiAgICAgIGZiLnRleHRDb250ZW50ID0gYWxsRG9uZSA/IGRhdGEuc3VjY2Vzc0ZlZWRiYWNrIDogZmVlZGJhY2s7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKGZiKTtcbiAgICB9XG5cbiAgICBpZiAoYWxsRG9uZSkge1xuICAgICAgY29uc3QgYWN0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBhY3QuY2xhc3NOYW1lID0gJ2NoYWxsZW5nZS1hY3Rpb25zJztcbiAgICAgIGNvbnN0IGRvbmVCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGRvbmVCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgZG9uZUJ0bi5jbGFzc05hbWUgPSAncHJpbWFyeS1idG4nO1xuICAgICAgZG9uZUJ0bi50ZXh0Q29udGVudCA9ICdGaW5pc2ggSW5zcGVjdGlvbiBcdTI3MTMnO1xuICAgICAgZG9uZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIGNiLm9uQ29tcGxldGUoNjApO1xuICAgICAgfSk7XG4gICAgICBhY3QuYXBwZW5kQ2hpbGQoZG9uZUJ0bik7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKGFjdCk7XG4gICAgfVxuXG4gICAgY29udGFpbmVyLmFwcGVuZENoaWxkKHdyYXApO1xuICAgIGlmIChwb3BNc2cpIHNwYXduU2NvcmVQb3Aod3JhcCwgcG9wTXNnLCBwb3BHb29kKTtcbiAgfTtcblxuICBkcmF3KCk7XG59XG5cbmZ1bmN0aW9uIHJlbmRlckNyaXNpc1NpbUNoYWxsZW5nZShcbiAgY29udGFpbmVyOiBIVE1MRWxlbWVudCxcbiAgZGF0YTogRXh0cmFjdDxDaGFsbGVuZ2VEYXRhLCB7IHR5cGU6ICdjcmlzaXNfc2ltJyB9PixcbiAgY2I6IENoYWxsZW5nZUNhbGxiYWNrc1xuKTogdm9pZCB7XG4gIGxldCBpZHggPSAwO1xuICBsZXQgcmVzb2x2ZWQgPSBmYWxzZTtcbiAgbGV0IG91dGNvbWVUZXh0ID0gJyc7XG4gIGxldCBvdXRjb21lT2sgPSBmYWxzZTtcbiAgbGV0IHN0cmVhayA9IDA7XG5cbiAgY29uc3QgZHJhdyA9IChwb3BNc2c/OiBzdHJpbmcsIHBvcEdvb2QgPSB0cnVlKSA9PiB7XG4gICAgY29uc3Qgc2MgPSBkYXRhLnNjZW5hcmlvc1tpZHhdO1xuICAgIGNvbnRhaW5lci5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCB3cmFwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgd3JhcC5jbGFzc05hbWUgPSAnY3Jpc2lzLWZsb3cnO1xuICAgIHdyYXAuYXBwZW5kQ2hpbGQoXG4gICAgICBjcmVhdGVHYW1pZmllZEJhcihpZHggKyAocmVzb2x2ZWQgPyAxIDogMCksIGRhdGEuc2NlbmFyaW9zLmxlbmd0aCwgc3RyZWFrLCAnQ3Jpc2lzJylcbiAgICApO1xuXG4gICAgY29uc3QgY2FyZEh0bWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBjYXJkSHRtbC5pbm5lckhUTUwgPSBgXG4gICAgICA8cCBjbGFzcz1cImNoYWxsZW5nZS1pbnRyb1wiPiR7ZGF0YS5pbnRyb308L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwiY3Jpc2lzLWNhcmQgcG9wLWluXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjcmlzaXMtaGVhZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY3Jpc2lzLXllYXJcIj4ke3NjLnllYXJ9PC9zcGFuPlxuICAgICAgICAgIDxzdHJvbmc+JHtzYy50aXRsZX08L3N0cm9uZz5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwiY3Jpc2lzLXNpdHVhdGlvblwiPiR7c2Muc2l0dWF0aW9ufTwvcD5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgd3JhcC5hcHBlbmRDaGlsZChjYXJkSHRtbCk7XG5cbiAgICBjb25zdCBsaXN0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgbGlzdC5jbGFzc05hbWUgPSAnY2hvaWNlLWxpc3QnO1xuICAgIHNjLm9wdGlvbnMuZm9yRWFjaCgob3B0KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2Nob2ljZS1idG4nO1xuICAgICAgYnRuLmRpc2FibGVkID0gcmVzb2x2ZWQ7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBvcHQubGFiZWw7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIG91dGNvbWVUZXh0ID0gb3B0Lm91dGNvbWU7XG4gICAgICAgIG91dGNvbWVPayA9IG9wdC5pc0NvcnJlY3Q7XG4gICAgICAgIGlmIChvcHQuaXNDb3JyZWN0KSB7XG4gICAgICAgICAgcmVzb2x2ZWQgPSB0cnVlO1xuICAgICAgICAgIHN0cmVhaysrO1xuICAgICAgICAgIGNvbnN0IHB0cyA9IHN0cmVhayA+PSAyID8gNDAgOiAzMDtcbiAgICAgICAgICBzb3VuZC5wbGF5Q29ycmVjdCgpO1xuICAgICAgICAgIGNiLm9uU2NvcmVEZWx0YShwdHMpO1xuICAgICAgICAgIGRyYXcoc3RyZWFrID49IDIgPyBgKyR7cHRzfSBwdHMgXHVEODNEXHVERDI1YCA6IGArJHtwdHN9IHB0cyFgLCB0cnVlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzdHJlYWsgPSAwO1xuICAgICAgICAgIHNvdW5kLnBsYXlJbmNvcnJlY3QoKTtcbiAgICAgICAgICBkcmF3KCdCbG9ja2VkIScsIGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICBsaXN0LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gICAgd3JhcC5hcHBlbmRDaGlsZChsaXN0KTtcblxuICAgIGlmIChvdXRjb21lVGV4dCkge1xuICAgICAgY29uc3QgZmIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGZiLmNsYXNzTmFtZSA9IGBmZWVkYmFjay1ib3ggJHtvdXRjb21lT2sgPyAnY29ycmVjdCBwb3AtaW4nIDogJ2luY29ycmVjdCBzaGFrZS1ubyd9YDtcbiAgICAgIGZiLnRleHRDb250ZW50ID0gb3V0Y29tZVRleHQ7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKGZiKTtcbiAgICB9XG5cbiAgICBpZiAocmVzb2x2ZWQpIHtcbiAgICAgIGNvbnN0IGlzTGFzdCA9IGlkeCA+PSBkYXRhLnNjZW5hcmlvcy5sZW5ndGggLSAxO1xuICAgICAgaWYgKGlzTGFzdCkge1xuICAgICAgICBjb25zdCBub3RlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICAgIG5vdGUuY2xhc3NOYW1lID0gJ2Nsb3Npbmctbm90ZSc7XG4gICAgICAgIG5vdGUudGV4dENvbnRlbnQgPSBkYXRhLmNsb3NpbmdOb3RlO1xuICAgICAgICB3cmFwLmFwcGVuZENoaWxkKG5vdGUpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBhY3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGFjdC5jbGFzc05hbWUgPSAnY2hhbGxlbmdlLWFjdGlvbnMnO1xuICAgICAgY29uc3QgbmV4dEJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgbmV4dEJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBuZXh0QnRuLmNsYXNzTmFtZSA9ICdwcmltYXJ5LWJ0bic7XG4gICAgICBuZXh0QnRuLnRleHRDb250ZW50ID0gaXNMYXN0ID8gJ0ZpbmlzaCBDcmlzaXMgU2ltIFx1MjcxMycgOiAnTmV4dCBDcmlzaXMgXHUyMTkyJztcbiAgICAgIG5leHRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICBpZiAoaXNMYXN0KSB7XG4gICAgICAgICAgY2Iub25Db21wbGV0ZSg3MCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgaWR4Kys7XG4gICAgICAgICAgcmVzb2x2ZWQgPSBmYWxzZTtcbiAgICAgICAgICBvdXRjb21lVGV4dCA9ICcnO1xuICAgICAgICAgIGRyYXcoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICBhY3QuYXBwZW5kQ2hpbGQobmV4dEJ0bik7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKGFjdCk7XG4gICAgfVxuXG4gICAgY29udGFpbmVyLmFwcGVuZENoaWxkKHdyYXApO1xuICAgIGlmIChwb3BNc2cpIHNwYXduU2NvcmVQb3Aod3JhcCwgcG9wTXNnLCBwb3BHb29kKTtcbiAgfTtcblxuICBkcmF3KCk7XG59XG5cbmZ1bmN0aW9uIHJlbmRlclNvcnRCdWNrZXRzQ2hhbGxlbmdlKFxuICBjb250YWluZXI6IEhUTUxFbGVtZW50LFxuICBkYXRhOiBFeHRyYWN0PENoYWxsZW5nZURhdGEsIHsgdHlwZTogJ3NvcnRfYnVja2V0cycgfT4sXG4gIGNiOiBDaGFsbGVuZ2VDYWxsYmFja3Ncbik6IHZvaWQge1xuICBsZXQgaXRlbUlkeCA9IDA7XG4gIGxldCBmZWVkYmFjayA9ICcnO1xuICBsZXQgZmVlZGJhY2tPayA9IHRydWU7XG4gIGxldCBmaW5pc2hlZCA9IGZhbHNlO1xuICBsZXQgc3RyZWFrID0gMDtcblxuICBjb25zdCBkcmF3ID0gKHBvcE1zZz86IHN0cmluZywgcG9wR29vZCA9IHRydWUpID0+IHtcbiAgICBjb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3Qgd3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHdyYXAuY2xhc3NOYW1lID0gJ3NvcnQtZmxvdyc7XG4gICAgd3JhcC5hcHBlbmRDaGlsZChjcmVhdGVHYW1pZmllZEJhcihpdGVtSWR4LCBkYXRhLml0ZW1zLmxlbmd0aCwgc3RyZWFrLCAnU29ydGVkJykpO1xuXG4gICAgY29uc3QgaGVhZEh0bWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBoZWFkSHRtbC5pbm5lckhUTUwgPSBgXG4gICAgICA8cCBjbGFzcz1cImNoYWxsZW5nZS1pbnRyb1wiPiR7ZGF0YS5pbnRyb308L3A+XG4gICAgICA8cCBjbGFzcz1cImNoYWxsZW5nZS1pbnN0cnVjdGlvblwiPiR7ZGF0YS5pbnN0cnVjdGlvbn08L3A+XG4gICAgYDtcbiAgICB3cmFwLmFwcGVuZENoaWxkKGhlYWRIdG1sKTtcblxuICAgIGlmICghZmluaXNoZWQpIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkYXRhLml0ZW1zW2l0ZW1JZHhdO1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSAnc29ydC1jYXJkIHBvcC1pbic7XG4gICAgICBjYXJkLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cInNvcnQtYmFkZ2VcIj5DYXJkICR7aXRlbUlkeCArIDF9IG9mICR7ZGF0YS5pdGVtcy5sZW5ndGh9PC9zcGFuPjxwPiR7aXRlbS5sYWJlbH08L3A+YDtcbiAgICAgIHdyYXAuYXBwZW5kQ2hpbGQoY2FyZCk7XG5cbiAgICAgIGNvbnN0IGJ1Y2tldHNFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgYnVja2V0c0VsLmNsYXNzTmFtZSA9ICdidWNrZXQtZ3JpZCc7XG4gICAgICBkYXRhLmJ1Y2tldHMuZm9yRWFjaCgoYikgPT4ge1xuICAgICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgYnRuLmNsYXNzTmFtZSA9ICdidWNrZXQtYnRuJztcbiAgICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3Ryb25nPiR7Yi5sYWJlbH08L3N0cm9uZz4ke2Iuc3ViID8gYDxzcGFuPiR7Yi5zdWJ9PC9zcGFuPmAgOiAnJ31gO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgaWYgKGl0ZW0uY29ycmVjdEJ1Y2tldCA9PT0gYi5pZCkge1xuICAgICAgICAgICAgc3RyZWFrKys7XG4gICAgICAgICAgICBjb25zdCBwdHMgPSBzdHJlYWsgPj0gMiA/IDM1IDogMjU7XG4gICAgICAgICAgICBzb3VuZC5wbGF5Q29ycmVjdCgpO1xuICAgICAgICAgICAgY2Iub25TY29yZURlbHRhKHB0cyk7XG4gICAgICAgICAgICBmZWVkYmFja09rID0gdHJ1ZTtcbiAgICAgICAgICAgIGZlZWRiYWNrID0gYFx1MjcxMyAke2l0ZW0uZXhwbGFuYXRpb259YDtcbiAgICAgICAgICAgIGl0ZW1JZHgrKztcbiAgICAgICAgICAgIGlmIChpdGVtSWR4ID49IGRhdGEuaXRlbXMubGVuZ3RoKSB7XG4gICAgICAgICAgICAgIGZpbmlzaGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGRyYXcoc3RyZWFrID49IDIgPyBgKyR7cHRzfSBwdHMgXHVEODNEXHVERDI1YCA6IGArJHtwdHN9IHB0cyFgLCB0cnVlKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgc3RyZWFrID0gMDtcbiAgICAgICAgICAgIHNvdW5kLnBsYXlJbmNvcnJlY3QoKTtcbiAgICAgICAgICAgIGZlZWRiYWNrT2sgPSBmYWxzZTtcbiAgICAgICAgICAgIGZlZWRiYWNrID0gYFx1MjcxNyBOb3QgcXVpdGVcdTIwMTR0cnkgYSBkaWZmZXJlbnQgY2F0ZWdvcnkhYDtcbiAgICAgICAgICAgIGRyYXcoJ1RyeSBhZ2FpbiEnLCBmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgYnVja2V0c0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9KTtcbiAgICAgIHdyYXAuYXBwZW5kQ2hpbGQoYnVja2V0c0VsKTtcbiAgICB9XG5cbiAgICBpZiAoZmVlZGJhY2spIHtcbiAgICAgIGNvbnN0IGZiID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBmYi5jbGFzc05hbWUgPSBgZmVlZGJhY2stYm94ICR7ZmVlZGJhY2tPayA/ICdjb3JyZWN0IHBvcC1pbicgOiAnaW5jb3JyZWN0IHNoYWtlLW5vJ31gO1xuICAgICAgZmIudGV4dENvbnRlbnQgPSBmaW5pc2hlZCA/IGRhdGEuc3VjY2Vzc0ZlZWRiYWNrIDogZmVlZGJhY2s7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKGZiKTtcbiAgICB9XG5cbiAgICBpZiAoZmluaXNoZWQpIHtcbiAgICAgIGNvbnN0IGFjdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgYWN0LmNsYXNzTmFtZSA9ICdjaGFsbGVuZ2UtYWN0aW9ucyc7XG4gICAgICBjb25zdCBkb25lQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBkb25lQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGRvbmVCdG4uY2xhc3NOYW1lID0gJ3ByaW1hcnktYnRuJztcbiAgICAgIGRvbmVCdG4udGV4dENvbnRlbnQgPSAnRmluaXNoIENoYWxsZW5nZSBcdTI3MTMnO1xuICAgICAgZG9uZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgIGNiLm9uQ29tcGxldGUoNjApO1xuICAgICAgfSk7XG4gICAgICBhY3QuYXBwZW5kQ2hpbGQoZG9uZUJ0bik7XG4gICAgICB3cmFwLmFwcGVuZENoaWxkKGFjdCk7XG4gICAgfVxuXG4gICAgY29udGFpbmVyLmFwcGVuZENoaWxkKHdyYXApO1xuICAgIGlmIChwb3BNc2cpIHNwYXduU2NvcmVQb3Aod3JhcCwgcG9wTXNnLCBwb3BHb29kKTtcbiAgfTtcblxuICBkcmF3KCk7XG59XG4iLCAiaW50ZXJmYWNlIENvbmZldHRpUGllY2Uge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHJvdGF0aW9uOiBudW1iZXI7XG4gIHZSb3Q6IG51bWJlcjtcbiAgdGlsdDogbnVtYmVyO1xuICB2VGlsdDogbnVtYmVyO1xuICBzd2F5UGhhc2U6IG51bWJlcjtcbiAgc3dheVNwZWVkOiBudW1iZXI7XG4gIHNoYXBlOiAncmVjdCcgfCAncmliYm9uJyB8ICdkaWFtb25kJztcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmNvbnN0IENPTkZFVFRJX0NPTE9SUyA9IFtcbiAgJyNmMmNiNzInLCAvLyBCcmFzcyBicmlnaHRcbiAgJyNkNGE0NDgnLCAvLyBCcmFzcyBnb2xkXG4gICcjNGZkMWM1JywgLy8gQ2hyb25vIHRlYWxcbiAgJyNmZmZhZjAnLCAvLyBQYXJjaG1lbnQgY3JlYW1cbiAgJyNlMDUyNTInLCAvLyBMaWJlcnR5IGNyaW1zb25cbiAgJyM0YzlhZmYnLCAvLyBDb2xvbmlhbCBibHVlXG4gICcjNDhiYjc4JywgLy8gRW1lcmFsZFxuXTtcblxuZXhwb3J0IGNsYXNzIENvbmZldHRpT3ZlcmxheSB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBwaWVjZXM6IENvbmZldHRpUGllY2VbXSA9IFtdO1xuICBwcml2YXRlIHJhZklkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0VGltZSA9IDA7XG4gIHByaXZhdGUgd2lkdGggPSAwO1xuICBwcml2YXRlIGhlaWdodCA9IDA7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcjogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBleGlzdGluZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25mZXR0aS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gICAgaWYgKGV4aXN0aW5nKSB7XG4gICAgICB0aGlzLmNhbnZhcyA9IGV4aXN0aW5nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICAgICAgdGhpcy5jYW52YXMuaWQgPSAnY29uZmV0dGktY2FudmFzJztcbiAgICAgIHRoaXMuY2FudmFzLnNldEF0dHJpYnV0ZSgnYXJpYS1oaWRkZW4nLCAndHJ1ZScpO1xuICAgICAgZG9jdW1lbnQuYm9keS5hcHBlbmRDaGlsZCh0aGlzLmNhbnZhcyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gdGhpcy5jYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKCkgPT4gdGhpcy5yZXNpemUoKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyLCB7IHBhc3NpdmU6IHRydWUgfSk7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICB0aGlzLmhlaWdodCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy53aWR0aCAqIGRwcikpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiBkcHIpKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICB9XG5cbiAgcHVibGljIGlzQWN0aXZlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLnBpZWNlcy5sZW5ndGggPiAwO1xuICB9XG5cbiAgcHVibGljIGJ1cnN0KGludGVuc2l0eTogJ25vcm1hbCcgfCAncGVyZmVjdCcgPSAnbm9ybWFsJyk6IHZvaWQge1xuICAgIHRoaXMucmVzaXplKCk7XG4gICAgY29uc3QgY291bnQgPSBpbnRlbnNpdHkgPT09ICdwZXJmZWN0JyA/IDE1MCA6IDEwNTtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aCB8fCAxMjgwO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodCB8fCA3MjA7XG5cbiAgICAvLyBUaHJlZSBidXJzdCBvcmlnaW5zOiBsZWZ0IGNhbm5vbiwgcmlnaHQgY2Fubm9uLCBhbmQgdXBwZXItY2VudGVyIHNob3dlclxuICAgIGNvbnN0IG9yaWdpbnMgPSBbXG4gICAgICB7IHg6IHcgKiAwLjE2LCB5OiBoICogMC42MiwgYW5nbGVNaW46IC0xLjI4LCBhbmdsZU1heDogLTAuNTIsIHNwZWVkTWluOiA0NjAsIHNwZWVkTWF4OiA4NDAgfSxcbiAgICAgIHsgeDogdyAqIDAuODQsIHk6IGggKiAwLjYyLCBhbmdsZU1pbjogLTIuNjIsIGFuZ2xlTWF4OiAtMS44Niwgc3BlZWRNaW46IDQ2MCwgc3BlZWRNYXg6IDg0MCB9LFxuICAgICAgeyB4OiB3ICogMC41LCB5OiBoICogMC4yOCwgYW5nbGVNaW46IC1NYXRoLlBJLCBhbmdsZU1heDogMCwgc3BlZWRNaW46IDE4MCwgc3BlZWRNYXg6IDQ2MCB9LFxuICAgIF07XG5cbiAgICBjb25zdCBzaGFwZXM6IENvbmZldHRpUGllY2VbJ3NoYXBlJ11bXSA9IFsncmVjdCcsICdyaWJib24nLCAnZGlhbW9uZCddO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBvcmlnaW4gPSBvcmlnaW5zW2kgJSBvcmlnaW5zLmxlbmd0aF07XG4gICAgICBjb25zdCBhbmdsZSA9IG9yaWdpbi5hbmdsZU1pbiArIE1hdGgucmFuZG9tKCkgKiAob3JpZ2luLmFuZ2xlTWF4IC0gb3JpZ2luLmFuZ2xlTWluKTtcbiAgICAgIGNvbnN0IHNwZWVkID0gb3JpZ2luLnNwZWVkTWluICsgTWF0aC5yYW5kb20oKSAqIChvcmlnaW4uc3BlZWRNYXggLSBvcmlnaW4uc3BlZWRNaW4pO1xuICAgICAgY29uc3Qgc2hhcGUgPSBzaGFwZXNbaSAlIHNoYXBlcy5sZW5ndGhdO1xuXG4gICAgICB0aGlzLnBpZWNlcy5wdXNoKHtcbiAgICAgICAgeDogb3JpZ2luLnggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0MixcbiAgICAgICAgeTogb3JpZ2luLnkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyNCxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSA2MCxcbiAgICAgICAgdzogc2hhcGUgPT09ICdyaWJib24nID8gNSArIE1hdGgucmFuZG9tKCkgKiA0IDogNyArIE1hdGgucmFuZG9tKCkgKiA2LFxuICAgICAgICBoOiBzaGFwZSA9PT0gJ3JpYmJvbicgPyAxNCArIE1hdGgucmFuZG9tKCkgKiAxMCA6IDcgKyBNYXRoLnJhbmRvbSgpICogNixcbiAgICAgICAgY29sb3I6IENPTkZFVFRJX0NPTE9SU1tNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBDT05GRVRUSV9DT0xPUlMubGVuZ3RoKV0sXG4gICAgICAgIHJvdGF0aW9uOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHZSb3Q6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDksXG4gICAgICAgIHRpbHQ6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgdlRpbHQ6IDUgKyBNYXRoLnJhbmRvbSgpICogNyxcbiAgICAgICAgc3dheVBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHN3YXlTcGVlZDogMi41ICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgc2hhcGUsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDIuNCArIE1hdGgucmFuZG9tKCkgKiAxLjQsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5yYWZJZCA9PT0gbnVsbCkge1xuICAgICAgdGhpcy5sYXN0VGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgICAgdGhpcy5yYWZJZCA9IHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHQpID0+IHRoaXMubG9vcCh0KSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0b3AoKTogdm9pZCB7XG4gICAgdGhpcy5waWVjZXMgPSBbXTtcbiAgICBpZiAodGhpcy5yYWZJZCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgICAgdGhpcy5yYWZJZCA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMuY3R4LmNsZWFyUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gdGhpcy5sYXN0VGltZSkgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0VGltZSA9IG5vdztcbiAgICB0aGlzLnN0ZXAoZHQpO1xuXG4gICAgaWYgKHRoaXMucGllY2VzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMucmFmSWQgPSB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJhZklkID0gbnVsbDtcbiAgICAgIHRoaXMuY3R4LmNsZWFyUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgY29uc3QgZ3Jhdml0eSA9IDU2MDtcbiAgICBjb25zdCBkcmFnID0gTWF0aC5wb3coMC45ODUsIGR0ICogNjApO1xuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGllY2VzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5waWVjZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSB8fCBwLnkgPiB0aGlzLmhlaWdodCArIDQwKSB7XG4gICAgICAgIHRoaXMucGllY2VzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIHAudnggKj0gZHJhZztcbiAgICAgIHAudnkgPSBwLnZ5ICogZHJhZyArIGdyYXZpdHkgKiBkdDtcbiAgICAgIHAuc3dheVBoYXNlICs9IHAuc3dheVNwZWVkICogZHQ7XG4gICAgICBwLnggKz0gKHAudnggKyBNYXRoLnNpbihwLnN3YXlQaGFzZSkgKiAzNCkgKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnJvdGF0aW9uICs9IHAudlJvdCAqIGR0O1xuICAgICAgcC50aWx0ICs9IHAudlRpbHQgKiBkdDtcblxuICAgICAgY29uc3QgZmFkZVN0YXJ0ID0gcC5tYXhMaWZlICogMC43MjtcbiAgICAgIGNvbnN0IGFscGhhID1cbiAgICAgICAgcC5saWZlIDwgZmFkZVN0YXJ0XG4gICAgICAgICAgPyAxXG4gICAgICAgICAgOiBNYXRoLm1heCgwLCAxIC0gKHAubGlmZSAtIGZhZGVTdGFydCkgLyAocC5tYXhMaWZlIC0gZmFkZVN0YXJ0KSk7XG5cbiAgICAgIGNvbnN0IHNjYWxlWSA9IE1hdGgubWF4KDAuMiwgTWF0aC5hYnMoTWF0aC5jb3MocC50aWx0KSkpO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHgudHJhbnNsYXRlKHAueCwgcC55KTtcbiAgICAgIGN0eC5yb3RhdGUocC5yb3RhdGlvbik7XG4gICAgICBjdHguc2NhbGUoMSwgc2NhbGVZKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuXG4gICAgICBpZiAocC5zaGFwZSA9PT0gJ2RpYW1vbmQnKSB7XG4gICAgICAgIGNvbnN0IGh3ID0gcC53ICogMC42O1xuICAgICAgICBjb25zdCBoaCA9IHAuaCAqIDAuNjtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKDAsIC1oaCk7XG4gICAgICAgIGN0eC5saW5lVG8oaHcsIDApO1xuICAgICAgICBjdHgubGluZVRvKDAsIGhoKTtcbiAgICAgICAgY3R4LmxpbmVUbygtaHcsIDApO1xuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguZmlsbFJlY3QoLXAudyAqIDAuNSwgLXAuaCAqIDAuNSwgcC53LCBwLmgpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGNvbmZldHRpID0gbmV3IENvbmZldHRpT3ZlcmxheSgpO1xuIiwgImltcG9ydCB0eXBlIHsgRXJhVHJpdmlhU2V0IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgRVJBX1RSSVZJQV9TRVRTOiBFcmFUcml2aWFTZXRbXSA9IFtcbiAge1xuICAgIGFmdGVyRGVzdElkOiAxLFxuICAgIHRpdGxlOiAnRXJhIDEgU3BlZWQgVHJpdmlhIScsXG4gICAgc3VidGl0bGU6ICdCZWF0IHRoZSAyMHMgY2xvY2sgYmVmb3JlIHdhcnBpbmcgdG8gSmFtZXN0b3duIScsXG4gICAgZHVyYXRpb25TZWNvbmRzOiAyMCxcbiAgICBxdWVzdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgcHJvbXB0OiAnV2hvIGZvcmNlZCBLaW5nIEpvaG4gdG8gc2VhbCBNYWduYSBDYXJ0YSBpbiAxMjE1PycsXG4gICAgICAgIGNob2ljZXM6IFsnQW5ncnkgRW5nbGlzaCBiYXJvbnMnLCAnR2VvcmdlIFdhc2hpbmd0b24nLCAnSmFtZXN0b3duIGNvbG9uaXN0cycsICdQaXJhdGUgY2FwdGFpbnMnXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBmYWN0OiAnQmFyb25zIG1hcmNoZWQgdG8gUnVubnltZWRlIHRvIGxpbWl0IHRoZSBLaW5nIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwcm9tcHQ6ICdXaGF0IGJpZyBpZGVhIGRpZCBNYWduYSBDYXJ0YSBwbGFudD8nLFxuICAgICAgICBjaG9pY2VzOiBbJ0V2ZW4gYSBraW5nIG11c3Qgb2JleSB0aGUgbGF3JywgJ0V2ZXJ5b25lIGdldHMgYSBmcmVlIGhvcnNlJywgJ05vIG1vcmUgdGF4ZXMgZXZlcicsICdLaW5ncyBydWxlIGZvcmV2ZXInXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBmYWN0OiAnUnVsZSBvZiBsYXcgbWVhbnMgbm9ib2R5IHN0YW5kcyBhYm92ZSB0aGUgbGF3IScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwcm9tcHQ6ICdIb3cgZGlkIEVuZ2xpc2ggQ29tbW9uIExhdyBncm93PycsXG4gICAgICAgIGNob2ljZXM6IFsnRnJvbSBqdWRnZXNcdTIwMTkgY291cnQgcnVsaW5ncyBvdmVyIGNlbnR1cmllcycsICdPbmUga2luZyB3cm90ZSBpdCBvdmVybmlnaHQnLCAnRnJvbSBhIDE3NzYgbmV3c3BhcGVyJywgJ0J5IGZsaXBwaW5nIGNvaW5zJ10sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgZmFjdDogJ1Bhc3QgY291cnQgcnVsaW5ncyAocHJlY2VkZW50KSBrZXB0IHRyaWFscyBmYWlyIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwcm9tcHQ6ICdXaGF0IHdhcyB5b3VyIEVyYSAxIHBhc3N3b3JkIGNsdWUgd29yZD8nLFxuICAgICAgICBjaG9pY2VzOiBbJ1dFJywgJ0tJTkcnLCAnR09MRCcsICdDUk9XTiddLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGZhY3Q6ICdXRSBcdTIwMTQgdGhlIGZpcnN0IHdvcmQgb2YgdGhlIGZpbmFsIHBhc3N3b3JkIScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBhZnRlckRlc3RJZDogMixcbiAgICB0aXRsZTogJ0VyYSAyIFNwZWVkIFRyaXZpYSEnLFxuICAgIHN1YnRpdGxlOiAnQ2hhcmdlIHRoZSBUaW1lIERyaXZlIGZvciAxNzc2IScsXG4gICAgZHVyYXRpb25TZWNvbmRzOiAyMCxcbiAgICBxdWVzdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgcHJvbXB0OiAnV2hvIGdyYW50ZWQgdGhlIENoYXJ0ZXJzIG9mIHRoZSBWaXJnaW5pYSBDb21wYW55PycsXG4gICAgICAgIGNob2ljZXM6IFsnS2luZyBKYW1lcyBJJywgJ0tpbmcgSm9obicsICdUaG9tYXMgSmVmZmVyc29uJywgJ0JlbiBGcmFua2xpbiddLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGZhY3Q6ICdLaW5nIEphbWVzIEkgaXNzdWVkIHRoZSByb3lhbCBjaGFydGVycyBmb3IgVmlyZ2luaWEhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHByb21wdDogJ1doaWNoIHNldHRsZW1lbnQgZGlkIHRoZSBWaXJnaW5pYSBDb21wYW55IENoYXJ0ZXJzIHN0YXJ0PycsXG4gICAgICAgIGNob2ljZXM6IFsnSmFtZXN0b3duJywgJ1BoaWxhZGVscGhpYScsICdCb3N0b24nLCAnUnVubnltZWRlJ10sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgZmFjdDogJ0phbWVzdG93biBiZWNhbWUgdGhlIGZpcnN0IHBlcm1hbmVudCBFbmdsaXNoIGNvbG9ueSEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcHJvbXB0OiAnV2hhdCBodWdlIHByb21pc2UgZGlkIHRoZSBjaGFydGVycyBnaXZlIHNldHRsZXJzPycsXG4gICAgICAgIGNob2ljZXM6IFsnVGhlIHNhbWUgcmlnaHRzIGFzIEVuZ2xpc2ggY2l0aXplbnMnLCAnRnJlZSBjYXN0bGVzJywgJ0luc3RhbnQgaW5kZXBlbmRlbmNlJywgJ05vIGxvY2FsIGxhd3MnXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBmYWN0OiAnQ29sb25pc3RzIGNhcnJpZWQgRW5nbGlzaCBsaWJlcnRpZXMgYWNyb3NzIHRoZSBzZWEhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHByb21wdDogJ1doYXQgd2FzIHlvdXIgRXJhIDIgcGFzc3dvcmQgY2x1ZSB3b3JkPycsXG4gICAgICAgIGNob2ljZXM6IFsnVEhFJywgJ1NISVAnLCAnRk9SVCcsICdTRUEnXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBmYWN0OiAnV0UgKyBUSEUgXHUyMDE0IHR3byBjbHVlIHdvcmRzIGRvd24hJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGFmdGVyRGVzdElkOiAzLFxuICAgIHRpdGxlOiAnRXJhIDMgU3BlZWQgVHJpdmlhIScsXG4gICAgc3VidGl0bGU6ICcyMC1zZWNvbmQgYmxhc3QgYmVmb3JlIDE3ODEhJyxcbiAgICBkdXJhdGlvblNlY29uZHM6IDIwLFxuICAgIHF1ZXN0aW9uczogW1xuICAgICAge1xuICAgICAgICBwcm9tcHQ6ICdXaG8gd3JvdGUgdGhlIFZpcmdpbmlhIERlY2xhcmF0aW9uIG9mIFJpZ2h0cyBGSVJTVCBpbiBKdW5lIDE3NzY/JyxcbiAgICAgICAgY2hvaWNlczogWydHZW9yZ2UgTWFzb24nLCAnS2luZyBHZW9yZ2UgSUlJJywgJ0RhbmllbCBTaGF5cycsICdLaW5nIEphbWVzIEknXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBmYWN0OiAnTWFzb25cdTIwMTlzIEp1bmUgMTc3NiBkb2N1bWVudCBpbnNwaXJlZCBKZWZmZXJzb24hJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHByb21wdDogJ1dobyB3YXMgdGhlIG1haW4gd3JpdGVyIG9mIHRoZSBEZWNsYXJhdGlvbiBvZiBJbmRlcGVuZGVuY2U/JyxcbiAgICAgICAgY2hvaWNlczogWydUaG9tYXMgSmVmZmVyc29uJywgJ0tpbmcgSm9obicsICdQYXRyaWNrIEhlbnJ5JywgJ0phbWVzIE1hZGlzb24nXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBmYWN0OiAnSmVmZmVyc29uIGRyYWZ0ZWQgaXQgd2l0aCB0aGUgQ29tbWl0dGVlIG9mIEZpdmUhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHByb21wdDogJ1doZXJlIGRvZXMgYSBmYWlyIGdvdmVybm1lbnQgZ2V0IGl0cyBwb3dlcj8nLFxuICAgICAgICBjaG9pY2VzOiBbJ0Zyb20gdGhlIHBlb3BsZVx1MjAxOXMgY29uc2VudCcsICdGcm9tIHJveWFsIGNyb3ducycsICdGcm9tIHNlY3JldCB3aXphcmRzJywgJ0Zyb20gYmlnIGFybWllcyddLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGZhY3Q6ICdDb25zZW50IG9mIHRoZSBnb3Zlcm5lZCBwdXRzIHBlb3BsZSBpbiBjaGFyZ2UhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHByb21wdDogJ1doaWNoIHdhcyBhIFJFQUwgMTc3NiBjb21wbGFpbnQgYWdhaW5zdCBLaW5nIEdlb3JnZSBJSUk/JyxcbiAgICAgICAgY2hvaWNlczogWydUYXhpbmcgY29sb25pc3RzIHdpdGhvdXQgY29uc2VudCcsICdUdXJuaW5nIG9mZiBjb2xvbmlhbCBXaS1GaScsICdCYW5uaW5nIHNrYXRlYm9hcmRzJywgJ0Nsb3NpbmcgcGl6emEgc2hvcHMnXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBmYWN0OiAnXCJObyB0YXhhdGlvbiB3aXRob3V0IHJlcHJlc2VudGF0aW9uXCIgc3BhcmtlZCByZXZvbHV0aW9uIScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBhZnRlckRlc3RJZDogNCxcbiAgICB0aXRsZTogJ0VyYSA0IFNwZWVkIFRyaXZpYSEnLFxuICAgIHN1YnRpdGxlOiAnUG93ZXIgdXAgZm9yIHRoZSAxNzg3IENvbnZlbnRpb24hJyxcbiAgICBkdXJhdGlvblNlY29uZHM6IDIwLFxuICAgIHF1ZXN0aW9uczogW1xuICAgICAge1xuICAgICAgICBwcm9tcHQ6ICdXaHkgd2FzIENvbmdyZXNzIHNvIHdlYWsgdW5kZXIgdGhlIEFydGljbGVzIG9mIENvbmZlZGVyYXRpb24/JyxcbiAgICAgICAgY2hvaWNlczogWydObyBwb3dlciB0byB0YXggYW5kIG5vIFByZXNpZGVudCcsICdUb28gbWFueSBwcmVzaWRlbnRzJywgJ1RvbyBtdWNoIGdvbGQnLCAnQSBnaWFudCBuYXZ5J10sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgZmFjdDogJ1N0YXRlcyBrZXB0IGFsbW9zdCBhbGwgcG93ZXIsIGxlYXZpbmcgQ29uZ3Jlc3MgYnJva2UhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHByb21wdDogJ1doYXQgMTc4NiBwcm90ZXN0IHdhcyBhIHdha2UtdXAgY2FsbCBmb3IgYSBzdHJvbmdlciBnb3Zlcm5tZW50PycsXG4gICAgICAgIGNob2ljZXM6IFsnU2hheXNcdTIwMTkgUmViZWxsaW9uJywgJ1RoZSBCb3N0b24gVGVhIFBhcnR5JywgJ1J1bm55bWVkZSBGYWlyJywgJ0phbWVzdG93biBGZWFzdCddLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGZhY3Q6ICdTaGF5c1x1MjAxOSBSZWJlbGxpb24gc2hvd2VkIENvbmdyZXNzIGNvdWxkblx1MjAxOXQgaGFuZGxlIGNyaXNlcyEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcHJvbXB0OiAnV2hhdCBkaWQgSmVmZmVyc29uXHUyMDE5cyAxNzg2IFZpcmdpbmlhIFN0YXR1dGUgcHJvdGVjdD8nLFxuICAgICAgICBjaG9pY2VzOiBbJ0ZyZWVkb20gb2YgcmVsaWdpb24nLCAnRnJlZSBob3JzZXMnLCAnUm95YWwgdGF4ZXMnLCAnT25lIG9mZmljaWFsIGNodXJjaCddLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGZhY3Q6ICdHb3Zlcm5tZW50IGNhbm5vdCBmb3JjZSBhbnlvbmVcdTIwMTlzIGZhaXRoIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwcm9tcHQ6ICdIb3cgbWFueSBzdGF0ZXMgaGFkIHRvIGFncmVlIHRvIGNoYW5nZSB0aGUgQXJ0aWNsZXM/JyxcbiAgICAgICAgY2hvaWNlczogWydBbGwgMTMgc3RhdGVzJywgJ0p1c3QgMiBzdGF0ZXMnLCAnT25seSBWaXJnaW5pYScsICc1IHN0YXRlcyddLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGZhY3Q6ICdOZWVkaW5nIGFsbCAxMyBzdGF0ZXMgbWFkZSBjaGFuZ2VzIGFsbW9zdCBpbXBvc3NpYmxlIScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBhZnRlckRlc3RJZDogNSxcbiAgICB0aXRsZTogJ0VyYSA1IFNwZWVkIFRyaXZpYSEnLFxuICAgIHN1YnRpdGxlOiAnTGlnaHRuaW5nIHJvdW5kIGJlZm9yZSAxNzg5IScsXG4gICAgZHVyYXRpb25TZWNvbmRzOiAyMCxcbiAgICBxdWVzdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgcHJvbXB0OiAnSG93IGRpZCB0aGUgR3JlYXQgQ29tcHJvbWlzZSBidWlsZCBDb25ncmVzcz8nLFxuICAgICAgICBjaG9pY2VzOiBbJ0hvdXNlIChieSBwb3B1bGF0aW9uKSArIFNlbmF0ZSAoMiBwZXIgc3RhdGUpJywgJ09ubHkgMSBnaWFudCBTZW5hdGUnLCAnT25seSBiaWcgc3RhdGVzIHZvdGUnLCAnQSByb3lhbCBjb3VuY2lsJ10sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgZmFjdDogJ0JvdGggYmlnIGFuZCBzbWFsbCBzdGF0ZXMgZ290IGEgZmFpciB2b2ljZSEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcHJvbXB0OiAnV2hpY2ggYnJhbmNoIG9mIGdvdmVybm1lbnQgTUFLRVMgdGhlIGxhd3M/JyxcbiAgICAgICAgY2hvaWNlczogWydMZWdpc2xhdGl2ZSAoQ29uZ3Jlc3MpJywgJ0V4ZWN1dGl2ZSAoUHJlc2lkZW50KScsICdKdWRpY2lhbCAoQ291cnRzKScsICdSb3lhbCBHdWFyZCddLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGZhY3Q6ICdDb25ncmVzcyB3cml0ZXMgbGF3czsgUHJlc2lkZW50IGVuZm9yY2VzOyBDb3VydHMgaW50ZXJwcmV0IScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwcm9tcHQ6ICdXaGF0IGFyZSB0aGUgZmFtb3VzIGZpcnN0IHRocmVlIHdvcmRzIG9mIHRoZSBDb25zdGl0dXRpb24/JyxcbiAgICAgICAgY2hvaWNlczogWydXZSB0aGUgUGVvcGxlJywgJ1dlIHRoZSBLaW5ncycsICdPbmNlIFVwb24gVGltZScsICdBbGwgdGhlIFN0YXRlcyddLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGZhY3Q6ICdcIldlIHRoZSBQZW9wbGVcIiBtZWFucyBjaXRpemVucyBob2xkIHRoZSBwb3dlciEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcHJvbXB0OiAnV2hhdCBkaWQgRmVkZXJhbGlzdHMgcHJvbWlzZSBzbyBzdGF0ZXMgd291bGQgcmF0aWZ5IHRoZSBDb25zdGl0dXRpb24/JyxcbiAgICAgICAgY2hvaWNlczogWydUbyBhZGQgYSBCaWxsIG9mIFJpZ2h0cycsICdUbyBjcm93biBhIGtpbmcnLCAnVG8gY2FuY2VsIHRheGVzJywgJ1RvIGVyYXNlIENvbmdyZXNzJ10sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgZmFjdDogJ1RoYXQgcHJvbWlzZSBsZWQgc3RyYWlnaHQgdG8gdGhlIEJpbGwgb2YgUmlnaHRzIScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBhZnRlckRlc3RJZDogNixcbiAgICB0aXRsZTogJ0ZpbmFsIFZpY3RvcnkgQmxpdHohJyxcbiAgICBzdWJ0aXRsZTogJ09uZSBsYXN0IDIwcyBzcHJpbnQgYmVmb3JlIHRoZSBGaW5hbCBQYXNzd29yZCEnLFxuICAgIGR1cmF0aW9uU2Vjb25kczogMjAsXG4gICAgcXVlc3Rpb25zOiBbXG4gICAgICB7XG4gICAgICAgIHByb21wdDogJ0hvdyBtYW55IGFtZW5kbWVudHMgbWFrZSB1cCB0aGUgQmlsbCBvZiBSaWdodHM/JyxcbiAgICAgICAgY2hvaWNlczogWydUaGUgZmlyc3QgMTAgYW1lbmRtZW50cycsICczIGFtZW5kbWVudHMnLCAnNTAgYW1lbmRtZW50cycsICcxIGFtZW5kbWVudCddLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGZhY3Q6ICdQcm9wb3NlZCBpbiAxNzg5LCByYXRpZmllZCBpbiAxNzkxIFx1MjAxNCAxMCBjb3JlIHJpZ2h0cyEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcHJvbXB0OiAnV2hpY2ggYW1lbmRtZW50IHByb3RlY3RzIHNwZWVjaCwgcmVsaWdpb24sIHByZXNzLCBhc3NlbWJseSwgYW5kIHBldGl0aW9uPycsXG4gICAgICAgIGNob2ljZXM6IFsnMXN0IEFtZW5kbWVudCcsICczcmQgQW1lbmRtZW50JywgJzd0aCBBbWVuZG1lbnQnLCAnMTB0aCBBbWVuZG1lbnQnXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBmYWN0OiAnVGhlIDFzdCBBbWVuZG1lbnQgZ3VhcmRzIGZpdmUgYmlnIGV2ZXJ5ZGF5IGZyZWVkb21zIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwcm9tcHQ6ICdXaGljaCBhbWVuZG1lbnQgcHJvdGVjdHMgaG9tZXMgZnJvbSB1bnJlYXNvbmFibGUgc2VhcmNoZXM/JyxcbiAgICAgICAgY2hvaWNlczogWyc0dGggQW1lbmRtZW50JywgJzJuZCBBbWVuZG1lbnQnLCAnOHRoIEFtZW5kbWVudCcsICc5dGggQW1lbmRtZW50J10sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgZmFjdDogJ1BvbGljZSBuZWVkIHByb2JhYmxlIGNhdXNlIGFuZCBhIHdhcnJhbnQhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHByb21wdDogJ1dobyBpbnRyb2R1Y2VkIHRoZSBCaWxsIG9mIFJpZ2h0cyBpbiB0aGUgRmlyc3QgQ29uZ3Jlc3M/JyxcbiAgICAgICAgY2hvaWNlczogWydKYW1lcyBNYWRpc29uJywgJ0tpbmcgSm9obicsICdLaW5nIEphbWVzIEknLCAnRGFuaWVsIFNoYXlzJ10sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgZmFjdDogJ01hZGlzb24ga2VwdCB0aGUgcmF0aWZpY2F0aW9uIHByb21pc2UgaW4gMTc4OSEnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFRyaXZpYUZvckVyYShhZnRlckRlc3RJZDogbnVtYmVyKTogRXJhVHJpdmlhU2V0IHtcbiAgcmV0dXJuIEVSQV9UUklWSUFfU0VUUy5maW5kKCh0KSA9PiB0LmFmdGVyRGVzdElkID09PSBhZnRlckRlc3RJZCkgfHwgRVJBX1RSSVZJQV9TRVRTWzBdO1xufVxuIiwgImltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgZ2V0VHJpdmlhRm9yRXJhIH0gZnJvbSAnLi4vZGF0YS90cml2aWFEYXRhJztcbmltcG9ydCB0eXBlIHsgRXJhVHJpdmlhU2V0IH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgY29uZmV0dGkgfSBmcm9tICcuL2NvbmZldHRpJztcblxuZXhwb3J0IGludGVyZmFjZSBUcml2aWFCbGl0ekNhbGxiYWNrcyB7XG4gIG9uU2NvcmVEZWx0YTogKHBvaW50czogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkZpbmlzaDogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIFRyaXZpYUJsaXR6Q29udHJvbGxlciB7XG4gIHByaXZhdGUgY29udGFpbmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aW1lckVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aW1lckZpbGxFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RyZWFrRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjb3JlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1YkVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBib2R5RWw6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgaW50ZXJ2YWxJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbmV4dFFUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0aW1lTGVmdCA9IDIwO1xuICBwcml2YXRlIHRvdGFsVGltZSA9IDIwO1xuICBwcml2YXRlIHFJZHggPSAwO1xuICBwcml2YXRlIGNvcnJlY3RDb3VudCA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBiZXN0U3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBlYXJuZWRQb2ludHMgPSAwO1xuICBwcml2YXRlIGxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIGN1cnJlbnRTZXQ6IEVyYVRyaXZpYVNldCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNhbGxiYWNrczogVHJpdmlhQmxpdHpDYWxsYmFja3MgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNvbnRhaW5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cml2aWEtc2NyZWVuJykhO1xuICAgIHRoaXMudGltZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cml2aWEtdGltZXItdGV4dCcpITtcbiAgICB0aGlzLnRpbWVyRmlsbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaXZpYS10aW1lci1maWxsJykhO1xuICAgIHRoaXMuc3RyZWFrRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHJpdmlhLXN0cmVhay1iYWRnZScpITtcbiAgICB0aGlzLnNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHJpdmlhLXNjb3JlLWJhZGdlJykhO1xuICAgIHRoaXMudGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cml2aWEtdGl0bGUnKSE7XG4gICAgdGhpcy5zdWJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cml2aWEtc3ViJykhO1xuICAgIHRoaXMuYm9keUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaXZpYS1ib2R5JykhO1xuICB9XG5cbiAgcHVibGljIGlzQWN0aXZlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmFjdGl2ZTtcbiAgfVxuXG4gIHB1YmxpYyBzdG9wKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlID0gZmFsc2U7XG4gICAgaWYgKHRoaXMuaW50ZXJ2YWxJZCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFySW50ZXJ2YWwodGhpcy5pbnRlcnZhbElkKTtcbiAgICAgIHRoaXMuaW50ZXJ2YWxJZCA9IG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLm5leHRRVGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLm5leHRRVGltZW91dCk7XG4gICAgICB0aGlzLm5leHRRVGltZW91dCA9IG51bGw7XG4gICAgfVxuICAgIGNvbmZldHRpLnN0b3AoKTtcbiAgICB0aGlzLmNvbnRhaW5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydChhZnRlckRlc3RJZDogbnVtYmVyLCBjYjogVHJpdmlhQmxpdHpDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLnN0b3AoKTtcbiAgICBjb25zdCBzZXQgPSBnZXRUcml2aWFGb3JFcmEoYWZ0ZXJEZXN0SWQpO1xuICAgIHRoaXMuY3VycmVudFNldCA9IHNldDtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNiO1xuICAgIHRoaXMuYWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnRvdGFsVGltZSA9IHNldC5kdXJhdGlvblNlY29uZHM7XG4gICAgdGhpcy50aW1lTGVmdCA9IHNldC5kdXJhdGlvblNlY29uZHM7XG4gICAgdGhpcy5xSWR4ID0gMDtcbiAgICB0aGlzLmNvcnJlY3RDb3VudCA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5lYXJuZWRQb2ludHMgPSAwO1xuICAgIHRoaXMubG9ja2VkID0gZmFsc2U7XG5cbiAgICB0aGlzLnRpdGxlRWwudGV4dENvbnRlbnQgPSBzZXQudGl0bGU7XG4gICAgdGhpcy5zdWJFbC50ZXh0Q29udGVudCA9IHNldC5zdWJ0aXRsZTtcbiAgICB0aGlzLmNvbnRhaW5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMudXBkYXRlSGVhZGVyKCk7XG4gICAgdGhpcy5yZW5kZXJRdWVzdGlvbigpO1xuXG4gICAgc291bmQuc3BlYWsoYCR7c2V0LnRpdGxlfSAke3NldC5zdWJ0aXRsZX1gLCAnQ0hST05PLTknLCAnaGFwcHknLCA2MCk7XG5cbiAgICB0aGlzLmludGVydmFsSWQgPSB3aW5kb3cuc2V0SW50ZXJ2YWwoKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmFjdGl2ZSkgcmV0dXJuO1xuICAgICAgdGhpcy50aW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMudGltZUxlZnQgLSAxKTtcbiAgICAgIHRoaXMudXBkYXRlSGVhZGVyKCk7XG4gICAgICBpZiAodGhpcy50aW1lTGVmdCA8PSA1ICYmIHRoaXMudGltZUxlZnQgPiAwKSB7XG4gICAgICAgIHNvdW5kLnBsYXlUaWNrKHRydWUpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMudGltZUxlZnQgPD0gMCkge1xuICAgICAgICBzb3VuZC5wbGF5VGltZVVwKCk7XG4gICAgICAgIHRoaXMuZmluaXNoUm91bmQodHJ1ZSk7XG4gICAgICB9XG4gICAgfSwgMTAwMCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUhlYWRlcigpOiB2b2lkIHtcbiAgICB0aGlzLnRpbWVyRWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLnRpbWVMZWZ0fXNgO1xuICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKHRoaXMudGltZUxlZnQgLyB0aGlzLnRvdGFsVGltZSkgKiAxMDApKTtcbiAgICB0aGlzLnRpbWVyRmlsbEVsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgIHRoaXMudGltZXJGaWxsRWwuY2xhc3NMaXN0LnRvZ2dsZSgnd2FybicsIHRoaXMudGltZUxlZnQgPD0gMTAgJiYgdGhpcy50aW1lTGVmdCA+IDUpO1xuICAgIHRoaXMudGltZXJGaWxsRWwuY2xhc3NMaXN0LnRvZ2dsZSgndXJnZW50JywgdGhpcy50aW1lTGVmdCA8PSA1KTtcblxuICAgIHRoaXMuc3RyZWFrRWwudGV4dENvbnRlbnQgPSB0aGlzLnN0cmVhayA+PSAyID8gYFx1RDgzRFx1REQyNSAke3RoaXMuc3RyZWFrfXggQ29tYm9gIDogYFN0cmVhazogJHt0aGlzLnN0cmVha31gO1xuICAgIHRoaXMuc3RyZWFrRWwuY2xhc3NMaXN0LnRvZ2dsZSgnaG90JywgdGhpcy5zdHJlYWsgPj0gMik7XG4gICAgdGhpcy5zY29yZUVsLnRleHRDb250ZW50ID0gYCske3RoaXMuZWFybmVkUG9pbnRzfSBwdHNgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJRdWVzdGlvbigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY3VycmVudFNldCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnFJZHggPj0gdGhpcy5jdXJyZW50U2V0LnF1ZXN0aW9ucy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuZmluaXNoUm91bmQoZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMubG9ja2VkID0gZmFsc2U7XG4gICAgY29uc3QgcSA9IHRoaXMuY3VycmVudFNldC5xdWVzdGlvbnNbdGhpcy5xSWR4XTtcbiAgICBjb25zdCB0b3RhbCA9IHRoaXMuY3VycmVudFNldC5xdWVzdGlvbnMubGVuZ3RoO1xuXG4gICAgLy8gU2h1ZmZsZSBjaG9pY2UgZGlzcGxheSBvcmRlciBkZXRlcm1pbmlzdGljYWxseSBwZXIgcXVlc3Rpb24gd2hpbGUgdHJhY2tpbmcgY29ycmVjdCBpbmRleFxuICAgIGNvbnN0IGluZGV4ZWQgPSBxLmNob2ljZXMubWFwKChsYWJlbCwgaWR4KSA9PiAoe1xuICAgICAgbGFiZWwsXG4gICAgICBpc0NvcnJlY3Q6IGlkeCA9PT0gcS5jb3JyZWN0SW5kZXgsXG4gICAgfSkpO1xuICAgIGZvciAobGV0IGkgPSBpbmRleGVkLmxlbmd0aCAtIDE7IGkgPiAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGogPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAoaSArIDEpKTtcbiAgICAgIFtpbmRleGVkW2ldLCBpbmRleGVkW2pdXSA9IFtpbmRleGVkW2pdLCBpbmRleGVkW2ldXTtcbiAgICB9XG5cbiAgICB0aGlzLmJvZHlFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwidHJpdmlhLXEtbWV0YVwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInN0ZXAtcGlsbFwiPlF1ZXN0aW9uICR7dGhpcy5xSWR4ICsgMX0gLyAke3RvdGFsfTwvc3Bhbj5cbiAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJ0cml2aWEtc2tpcC1idG5cIiBjbGFzcz1cInRyaXZpYS1za2lwLWxpbmtcIj5Ta2lwIHRvIFdhcnAgXHUyMTkyPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJ0cml2aWEtcHJvbXB0IHBvcC1pblwiPiR7cS5wcm9tcHR9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwidHJpdmlhLWdyaWRcIiBpZD1cInRyaXZpYS1ncmlkXCI+PC9kaXY+XG4gICAgICA8ZGl2IGlkPVwidHJpdmlhLWZlZWRiYWNrXCIgY2xhc3M9XCJ0cml2aWEtbWluaS1mYiBoaWRkZW5cIj48L2Rpdj5cbiAgICBgO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaXZpYS1za2lwLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgc291bmQuc3RvcFNwZWVjaCgpO1xuICAgICAgY29uc3QgY2IgPSB0aGlzLmNhbGxiYWNrcztcbiAgICAgIHRoaXMuc3RvcCgpO1xuICAgICAgY2I/Lm9uRmluaXNoKCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBncmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaXZpYS1ncmlkJykhO1xuICAgIGNvbnN0IGZiID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaXZpYS1mZWVkYmFjaycpITtcblxuICAgIGluZGV4ZWQuZm9yRWFjaCgoY2hvaWNlKSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3RyaXZpYS1jaG9pY2UtYnRuJztcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGNob2ljZS5sYWJlbDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMubG9ja2VkIHx8ICF0aGlzLmFjdGl2ZSkgcmV0dXJuO1xuICAgICAgICB0aGlzLmxvY2tlZCA9IHRydWU7XG5cbiAgICAgICAgaWYgKGNob2ljZS5pc0NvcnJlY3QpIHtcbiAgICAgICAgICB0aGlzLmNvcnJlY3RDb3VudCsrO1xuICAgICAgICAgIHRoaXMuc3RyZWFrKys7XG4gICAgICAgICAgdGhpcy5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5iZXN0U3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgICAgICAgY29uc3QgcHRzID0gMjUgKyAodGhpcy5zdHJlYWsgPj0gMiA/IHRoaXMuc3RyZWFrICogMTAgOiAwKTtcbiAgICAgICAgICB0aGlzLmVhcm5lZFBvaW50cyArPSBwdHM7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uU2NvcmVEZWx0YShwdHMpO1xuICAgICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdjb3JyZWN0Jyk7XG4gICAgICAgICAgaWYgKHRoaXMuc3RyZWFrID49IDIpIHtcbiAgICAgICAgICAgIHNvdW5kLnBsYXlDb21ibyh0aGlzLnN0cmVhayk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNvdW5kLnBsYXlDb3JyZWN0KCk7XG4gICAgICAgICAgfVxuICAgICAgICAgIGZiLmNsYXNzTmFtZSA9ICd0cml2aWEtbWluaS1mYiBnb29kIHBvcC1pbic7XG4gICAgICAgICAgZmIudGV4dENvbnRlbnQgPSBgXHUyNzEzICske3B0c30gcHRzISAke3EuZmFjdH1gO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnd3JvbmcnKTtcbiAgICAgICAgICBzb3VuZC5wbGF5SW5jb3JyZWN0KCk7XG4gICAgICAgICAgZmIuY2xhc3NOYW1lID0gJ3RyaXZpYS1taW5pLWZiIGJhZCBzaGFrZS1ubyc7XG4gICAgICAgICAgZmIudGV4dENvbnRlbnQgPSBgXHUyNzE3ICR7cS5mYWN0fWA7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLnVwZGF0ZUhlYWRlcigpO1xuXG4gICAgICAgIHRoaXMubmV4dFFUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgIHRoaXMubmV4dFFUaW1lb3V0ID0gbnVsbDtcbiAgICAgICAgICBpZiAoIXRoaXMuYWN0aXZlKSByZXR1cm47XG4gICAgICAgICAgdGhpcy5xSWR4Kys7XG4gICAgICAgICAgdGhpcy5yZW5kZXJRdWVzdGlvbigpO1xuICAgICAgICB9LCA3ODApO1xuICAgICAgfSk7XG4gICAgICBncmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFJvdW5kKHRpbWVkT3V0OiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaW50ZXJ2YWxJZCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFySW50ZXJ2YWwodGhpcy5pbnRlcnZhbElkKTtcbiAgICAgIHRoaXMuaW50ZXJ2YWxJZCA9IG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLm5leHRRVGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLm5leHRRVGltZW91dCk7XG4gICAgICB0aGlzLm5leHRRVGltZW91dCA9IG51bGw7XG4gICAgfVxuXG4gICAgY29uc3QgdG90YWwgPSB0aGlzLmN1cnJlbnRTZXQ/LnF1ZXN0aW9ucy5sZW5ndGggfHwgNDtcbiAgICBjb25zdCBzcGVlZEJvbnVzID0gIXRpbWVkT3V0ICYmIHRoaXMudGltZUxlZnQgPiAwID8gdGhpcy50aW1lTGVmdCAqIDMgOiAwO1xuICAgIGlmIChzcGVlZEJvbnVzID4gMCkge1xuICAgICAgdGhpcy5lYXJuZWRQb2ludHMgKz0gc3BlZWRCb251cztcbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblNjb3JlRGVsdGEoc3BlZWRCb251cyk7XG4gICAgICB0aGlzLnVwZGF0ZUhlYWRlcigpO1xuICAgIH1cblxuICAgIGNvbnN0IGlzUGVyZmVjdCA9ICF0aW1lZE91dCAmJiB0aGlzLmNvcnJlY3RDb3VudCA9PT0gdG90YWw7XG4gICAgY29uc3QgaXNWaWN0b3J5ID0gIXRpbWVkT3V0ICYmIHRoaXMuY29ycmVjdENvdW50ID49IE1hdGguY2VpbCh0b3RhbCAvIDIpO1xuXG4gICAgY29uc3QgY2hlZXIgPSBpc1BlcmZlY3RcbiAgICAgID8gJ1BFUkZFQ1QgQkxJVFohIFRpbWUgRHJpdmUgaXMgc3VwZXJjaGFyZ2VkISdcbiAgICAgIDogaXNWaWN0b3J5XG4gICAgICA/ICdBd2Vzb21lIHNwZWVkISBUaW1lIERyaXZlIGlzIGNoYXJnZWQgYW5kIHJlYWR5ISdcbiAgICAgIDogJ1RpbWUgRHJpdmUgY2hhcmdlZCEgUmVhZHkgZm9yIHRoZSBuZXh0IGp1bXAhJztcblxuICAgIGlmIChpc1ZpY3RvcnkpIHtcbiAgICAgIGNvbmZldHRpLmJ1cnN0KGlzUGVyZmVjdCA/ICdwZXJmZWN0JyA6ICdub3JtYWwnKTtcbiAgICAgIHNvdW5kLnBsYXlUcml2aWFWaWN0b3J5KGlzUGVyZmVjdCk7XG4gICAgfVxuXG4gICAgc291bmQuc3BlYWsoY2hlZXIsICdDSFJPTk8tOScsICdoYXBweScsIGlzVmljdG9yeSA/IDU0MCA6IDgwKTtcblxuICAgIGNvbnN0IG5leHRMYWJlbCA9XG4gICAgICAodGhpcy5jdXJyZW50U2V0Py5hZnRlckRlc3RJZCB8fCAxKSA8IDZcbiAgICAgICAgPyBgRW5nYWdlIFRpbWUgSnVtcCB0byBFcmEgJHsodGhpcy5jdXJyZW50U2V0Py5hZnRlckRlc3RJZCB8fCAxKSArIDF9IFx1MjE5MmBcbiAgICAgICAgOiAnVW5sb2NrIHRoZSBGaW5hbCBQYXNzd29yZCBcdTIxOTInO1xuXG4gICAgY29uc3Qgc3VtbWFyeUJhZGdlID0gdGltZWRPdXRcbiAgICAgID8gJ1x1MjNGMVx1RkUwRiBUaW1lXHUyMDE5cyBVcCEnXG4gICAgICA6IGlzUGVyZmVjdFxuICAgICAgPyAnXHVEODNDXHVERkM2IFBlcmZlY3QgQmxpdHohJ1xuICAgICAgOiBpc1ZpY3RvcnlcbiAgICAgID8gJ1x1RDgzQ1x1REY4OSBCbGl0eiBWaWN0b3J5ISdcbiAgICAgIDogJ1x1MjZBMSBCbGl0eiBDb21wbGV0ZSEnO1xuXG4gICAgdGhpcy5ib2R5RWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInRyaXZpYS1zdW1tYXJ5IHBvcC1pblwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidHJpdmlhLXN1bW1hcnktYmFkZ2VcIj4ke3N1bW1hcnlCYWRnZX08L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJ0cml2aWEtY2hlZXJcIj4ke2NoZWVyfTwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRyaXZpYS1zdGF0cy1yb3dcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidHJpdmlhLXN0YXRcIj48c3Ryb25nPiR7dGhpcy5jb3JyZWN0Q291bnR9LyR7dG90YWx9PC9zdHJvbmc+PHNwYW4+Q29ycmVjdDwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidHJpdmlhLXN0YXRcIj48c3Ryb25nPiR7dGhpcy5iZXN0U3RyZWFrfXg8L3N0cm9uZz48c3Bhbj5CZXN0IFN0cmVhazwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidHJpdmlhLXN0YXRcIj48c3Ryb25nPiske3RoaXMuZWFybmVkUG9pbnRzfTwvc3Ryb25nPjxzcGFuPkJvbnVzIFB0czwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaGFsbGVuZ2UtYWN0aW9uc1wiIHN0eWxlPVwianVzdGlmeS1jb250ZW50OmNlbnRlcjsgbWFyZ2luLXRvcDoxNnB4O1wiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwidHJpdmlhLWNvbnRpbnVlLWJ0blwiIGNsYXNzPVwicHJpbWFyeS1idG5cIj4ke25leHRMYWJlbH08L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyaXZpYS1jb250aW51ZS1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHNvdW5kLnN0b3BTcGVlY2goKTtcbiAgICAgIHNvdW5kLnN0b3BGaWd1cmVJbnRybygpO1xuICAgICAgY29uc3QgY2IgPSB0aGlzLmNhbGxiYWNrcztcbiAgICAgIHRoaXMuc3RvcCgpO1xuICAgICAgY2I/Lm9uRmluaXNoKCk7XG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBERVNUSU5BVElPTlMgfSBmcm9tICcuLi9kYXRhL2Rlc3RpbmF0aW9ucyc7XG5pbXBvcnQgdHlwZSB7IFNhdmVTdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi4vYXVkaW8nO1xuXG5pbnRlcmZhY2UgTWFwTm9kZURlZiB7XG4gIGRlc3RJZDogbnVtYmVyO1xuICBueDogbnVtYmVyOyAvLyBub3JtYWxpemVkIDAuLjEgeFxuICBueTogbnVtYmVyOyAvLyBub3JtYWxpemVkIDAuLjEgeVxuICBzaG9ydFBsYWNlOiBzdHJpbmc7XG4gIHNob3J0WWVhcjogc3RyaW5nO1xuICBsYWJlbEFsaWduOiAnbGVmdCcgfCAncmlnaHQnIHwgJ2NlbnRlcic7XG4gIGxhYmVsRHk6IG51bWJlcjtcbn1cblxuY29uc3QgTUFQX05PREVTOiBNYXBOb2RlRGVmW10gPSBbXG4gIHtcbiAgICBkZXN0SWQ6IDEsXG4gICAgbng6IDAuODIsXG4gICAgbnk6IDAuMzYsXG4gICAgc2hvcnRQbGFjZTogJ0VuZ2xhbmQnLFxuICAgIHNob3J0WWVhcjogJzEyMTUnLFxuICAgIGxhYmVsQWxpZ246ICdjZW50ZXInLFxuICAgIGxhYmVsRHk6IC0yNixcbiAgfSxcbiAge1xuICAgIGRlc3RJZDogMixcbiAgICBueDogMC4yMixcbiAgICBueTogMC43NSxcbiAgICBzaG9ydFBsYWNlOiAnSmFtZXN0b3duICYgTG9uZG9uJyxcbiAgICBzaG9ydFllYXI6ICcxNjA2XHUyMDEzMTYxMicsXG4gICAgbGFiZWxBbGlnbjogJ2xlZnQnLFxuICAgIGxhYmVsRHk6IDI0LFxuICB9LFxuICB7XG4gICAgZGVzdElkOiAzLFxuICAgIG54OiAwLjM2LFxuICAgIG55OiAwLjYyLFxuICAgIHNob3J0UGxhY2U6ICdWaXJnaW5pYSAmIFBoaWxhLicsXG4gICAgc2hvcnRZZWFyOiAnMTc3NicsXG4gICAgbGFiZWxBbGlnbjogJ2xlZnQnLFxuICAgIGxhYmVsRHk6IDI0LFxuICB9LFxuICB7XG4gICAgZGVzdElkOiA0LFxuICAgIG54OiAwLjE3LFxuICAgIG55OiAwLjQ0LFxuICAgIHNob3J0UGxhY2U6ICdVbml0ZWQgU3RhdGVzJyxcbiAgICBzaG9ydFllYXI6ICcxNzgxXHUyMDEzMTc4NicsXG4gICAgbGFiZWxBbGlnbjogJ2NlbnRlcicsXG4gICAgbGFiZWxEeTogLTI2LFxuICB9LFxuICB7XG4gICAgZGVzdElkOiA1LFxuICAgIG54OiAwLjM1LFxuICAgIG55OiAwLjQyLFxuICAgIHNob3J0UGxhY2U6ICdQaGlsYWRlbHBoaWEnLFxuICAgIHNob3J0WWVhcjogJzE3ODdcdTIwMTMxNzg4JyxcbiAgICBsYWJlbEFsaWduOiAnY2VudGVyJyxcbiAgICBsYWJlbER5OiAtMjYsXG4gIH0sXG4gIHtcbiAgICBkZXN0SWQ6IDYsXG4gICAgbng6IDAuNDgsXG4gICAgbnk6IDAuMjQsXG4gICAgc2hvcnRQbGFjZTogJ1VuaXRlZCBTdGF0ZXMnLFxuICAgIHNob3J0WWVhcjogJzE3ODlcdTIwMTMxNzkxJyxcbiAgICBsYWJlbEFsaWduOiAnY2VudGVyJyxcbiAgICBsYWJlbER5OiAtMjQsXG4gIH0sXG5dO1xuXG4vLyBTdHlsaXplZCBsYW5kbWFzcyBwb2x5Z29ucyBpbiBub3JtYWxpemVkIG1hcCBjb29yZGluYXRlcyAoMC4uMSlcbmNvbnN0IE5PUlRIX0FNRVJJQ0FfUE9MWTogW251bWJlciwgbnVtYmVyXVtdID0gW1xuICBbMC4wLCAwLjA4XSxcbiAgWzAuNTIsIDAuMDhdLFxuICBbMC41NCwgMC4xNl0sXG4gIFswLjUxLCAwLjI1XSxcbiAgWzAuNDUsIDAuMzNdLFxuICBbMC40MCwgMC40Ml0sXG4gIFswLjM3LCAwLjUwXSxcbiAgWzAuMzMsIDAuNTldLFxuICBbMC4yOSwgMC42OF0sXG4gIFswLjI0LCAwLjc5XSxcbiAgWzAuMjAsIDAuOTBdLFxuICBbMC4xNCwgMC45NV0sXG4gIFswLjAsIDAuOTVdLFxuXTtcblxuY29uc3QgR1JFQVRfQlJJVEFJTl9QT0xZOiBbbnVtYmVyLCBudW1iZXJdW10gPSBbXG4gIFswLjc3LCAwLjEzXSxcbiAgWzAuODMsIDAuMTJdLFxuICBbMC44NiwgMC4yMF0sXG4gIFswLjg5LCAwLjI5XSxcbiAgWzAuOTEsIDAuMzhdLFxuICBbMC44NiwgMC40NF0sXG4gIFswLjc4LCAwLjQ1XSxcbiAgWzAuNzUsIDAuMzldLFxuICBbMC43OCwgMC4zMV0sXG4gIFswLjc0LCAwLjIyXSxcbl07XG5cbmNvbnN0IElSRUxBTkRfUE9MWTogW251bWJlciwgbnVtYmVyXVtdID0gW1xuICBbMC42OCwgMC4yNV0sXG4gIFswLjczLCAwLjI0XSxcbiAgWzAuNzQsIDAuMzNdLFxuICBbMC43MCwgMC4zN10sXG4gIFswLjY2LCAwLjMyXSxcbl07XG5cbmNvbnN0IEVVUk9QRV9FREdFX1BPTFk6IFtudW1iZXIsIG51bWJlcl1bXSA9IFtcbiAgWzAuOTMsIDAuNDRdLFxuICBbMS4wLCAwLjQwXSxcbiAgWzEuMCwgMC44OF0sXG4gIFswLjg5LCAwLjg1XSxcbiAgWzAuODcsIDAuNzJdLFxuICBbMC45MSwgMC41OF0sXG5dO1xuXG5mdW5jdGlvbiBxdWFkUG9pbnQoXG4gIHAwOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0sXG4gIGNwOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0sXG4gIHAxOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0sXG4gIHQ6IG51bWJlclxuKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgY29uc3QgbXQgPSAxIC0gdDtcbiAgcmV0dXJuIHtcbiAgICB4OiBtdCAqIG10ICogcDAueCArIDIgKiBtdCAqIHQgKiBjcC54ICsgdCAqIHQgKiBwMS54LFxuICAgIHk6IG10ICogbXQgKiBwMC55ICsgMiAqIG10ICogdCAqIGNwLnkgKyB0ICogdCAqIHAxLnksXG4gIH07XG59XG5cbmZ1bmN0aW9uIGdldENvbnRyb2xQb2ludChcbiAgYTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9LFxuICBiOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0sXG4gIGxlZ0lkeDogbnVtYmVyXG4pOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICBjb25zdCBteCA9IChhLnggKyBiLngpIC8gMjtcbiAgY29uc3QgbXkgPSAoYS55ICsgYi55KSAvIDI7XG4gIGlmIChsZWdJZHggPT09IDApIHtcbiAgICAvLyBTd2VlcGluZyB0cmFuc2F0bGFudGljIHZveWFnZSBhcmMgZnJvbSAxMjE1IEVuZ2xhbmQgdG8gMTYwNi0xNjEyIEphbWVzdG93blxuICAgIHJldHVybiB7IHg6IG14ICsgMTAsIHk6IG15IC0gODggfTtcbiAgfVxuICBjb25zdCBkeCA9IGIueCAtIGEueDtcbiAgY29uc3QgZHkgPSBiLnkgLSBhLnk7XG4gIGNvbnN0IGN1cnZlID0gbGVnSWR4ICUgMiA9PT0gMSA/IC0wLjI2IDogMC4yNDtcbiAgcmV0dXJuIHtcbiAgICB4OiBteCAtIGR5ICogY3VydmUsXG4gICAgeTogbXkgKyBkeCAqIGN1cnZlLFxuICB9O1xufVxuXG5leHBvcnQgY2xhc3MgV29ybGRNYXBNb2RhbCB7XG4gIHByaXZhdGUgb3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB0aW1lbGluZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkZXRhaWxFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdHVzQmFkZ2VFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaXNPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgcmFmSWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RUaW1lID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSByb3V0ZVJldmVhbCA9IDA7XG4gIHByaXZhdGUgc2VsZWN0ZWREZXN0SWQgPSAxO1xuICBwcml2YXRlIHNhdmVTbmFwc2hvdDogU2F2ZVN0YXRlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgb25DbG9zZUNiPzogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblRyYXZlbENiPzogKGRlc3RJZDogbnVtYmVyKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKG9wdGlvbnM6IHsgb25DbG9zZT86ICgpID0+IHZvaWQ7IG9uVHJhdmVsPzogKGRlc3RJZDogbnVtYmVyKSA9PiB2b2lkIH0pIHtcbiAgICB0aGlzLm9uQ2xvc2VDYiA9IG9wdGlvbnMub25DbG9zZTtcbiAgICB0aGlzLm9uVHJhdmVsQ2IgPSBvcHRpb25zLm9uVHJhdmVsO1xuICAgIHRoaXMub3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3b3JsZC1tYXAtbW9kYWwnKSE7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd29ybGQtbWFwLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMuY3R4ID0gdGhpcy5jYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG4gICAgdGhpcy50aW1lbGluZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dvcmxkLW1hcC10aW1lbGluZScpITtcbiAgICB0aGlzLmRldGFpbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dvcmxkLW1hcC1kZXRhaWwnKSE7XG4gICAgdGhpcy5zdGF0dXNCYWRnZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dvcmxkLW1hcC1zdGF0dXMnKSE7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd29ybGQtbWFwLWNsb3NlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZSgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dvcmxkLW1hcC1yZXBsYXktYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheVBhcmNobWVudCgpO1xuICAgICAgdGhpcy5yb3V0ZVJldmVhbCA9IDA7XG4gICAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIH0pO1xuXG4gICAgdGhpcy5vdmVybGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5vdmVybGF5KSB7XG4gICAgICAgIHNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmNsb3NlKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB0aGlzLmhhbmRsZUNhbnZhc0NsaWNrKGUpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNPcGVuKSB7XG4gICAgICAgIHRoaXMucmVzaXplQ2FudmFzKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0SXNPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmlzT3BlbjtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuKHNhdmU6IFNhdmVTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZVNuYXBzaG90ID0gc2F2ZTtcbiAgICB0aGlzLnNlbGVjdGVkRGVzdElkID0gc2F2ZS5jdXJyZW50RGVzdGluYXRpb247XG4gICAgdGhpcy5pc09wZW4gPSB0cnVlO1xuICAgIHRoaXMucm91dGVSZXZlYWwgPSAwO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5vdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgdW5sb2NrZWRNYXggPSB0aGlzLmdldE1heFVubG9ja2VkRGVzdElkKCk7XG4gICAgdGhpcy5zdGF0dXNCYWRnZUVsLnRleHRDb250ZW50ID0gYCR7c2F2ZS5lYXJuZWRBcnRpZmFjdHMubGVuZ3RofSAvIDYgRXJhcyBDb21wbGV0ZWQgXHUyMDIyICR7dW5sb2NrZWRNYXh9IC8gNiBVbmxvY2tlZGA7XG5cbiAgICB0aGlzLnJlc2l6ZUNhbnZhcygpO1xuICAgIHRoaXMucmVuZGVyVGltZWxpbmUoKTtcbiAgICB0aGlzLnJlbmRlckRldGFpbCgpO1xuICAgIHRoaXMuc3RhcnRMb29wKCk7XG5cbiAgICBzb3VuZC5wbGF5UGFyY2htZW50KCk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5pc09wZW4gPSBmYWxzZTtcbiAgICB0aGlzLm92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMucmFmSWQgIT09IG51bGwpIHtcbiAgICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgICAgdGhpcy5yYWZJZCA9IG51bGw7XG4gICAgfVxuICAgIHNvdW5kLnN0b3BTcGVlY2goKTtcbiAgICB0aGlzLm9uQ2xvc2VDYj8uKCk7XG4gIH1cblxuICBwcml2YXRlIGdldE1heFVubG9ja2VkRGVzdElkKCk6IG51bWJlciB7XG4gICAgaWYgKCF0aGlzLnNhdmVTbmFwc2hvdCkgcmV0dXJuIDE7XG4gICAgY29uc3QgbWF4QXJ0aWZhY3QgPSB0aGlzLnNhdmVTbmFwc2hvdC5lYXJuZWRBcnRpZmFjdHMucmVkdWNlKChtLCBpZCkgPT4gTWF0aC5tYXgobSwgaWQpLCAwKTtcbiAgICByZXR1cm4gTWF0aC5taW4oNiwgTWF0aC5tYXgodGhpcy5zYXZlU25hcHNob3QuY3VycmVudERlc3RpbmF0aW9uLCBtYXhBcnRpZmFjdCArIDEpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzaXplQ2FudmFzKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMzAwLCBNYXRoLmZsb29yKHJlY3Qud2lkdGgpKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMjEwLCBNYXRoLmZsb29yKHJlY3QuaGVpZ2h0KSk7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHcgKiBkcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IoaCAqIGRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ2FudmFzQ2xpY2soZTogTW91c2VFdmVudCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB4ID0gZS5jbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgIGNvbnN0IHkgPSBlLmNsaWVudFkgLSByZWN0LnRvcDtcblxuICAgIGxldCBiZXN0SWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IDM0O1xuICAgIGZvciAoY29uc3Qgbm9kZSBvZiBNQVBfTk9ERVMpIHtcbiAgICAgIGNvbnN0IHB4ID0gbm9kZS5ueCAqIHJlY3Qud2lkdGg7XG4gICAgICBjb25zdCBweSA9IG5vZGUubnkgKiByZWN0LmhlaWdodDtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHggLSBweCwgeSAtIHB5KTtcbiAgICAgIGlmIChkaXN0IDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkaXN0O1xuICAgICAgICBiZXN0SWQgPSBub2RlLmRlc3RJZDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoYmVzdElkICE9PSBudWxsKSB7XG4gICAgICB0aGlzLnNlbGVjdERlc3RpbmF0aW9uKGJlc3RJZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3REZXN0aW5hdGlvbihkZXN0SWQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWREZXN0SWQgPSBkZXN0SWQ7XG4gICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgdGhpcy5yZW5kZXJUaW1lbGluZSgpO1xuICAgIHRoaXMucmVuZGVyRGV0YWlsKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpbWVsaW5lKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zYXZlU25hcHNob3QpIHJldHVybjtcbiAgICBjb25zdCBtYXhVbmxvY2tlZCA9IHRoaXMuZ2V0TWF4VW5sb2NrZWREZXN0SWQoKTtcbiAgICB0aGlzLnRpbWVsaW5lRWwuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgTUFQX05PREVTKSB7XG4gICAgICBjb25zdCBkb25lID0gdGhpcy5zYXZlU25hcHNob3QuZWFybmVkQXJ0aWZhY3RzLmluY2x1ZGVzKG5vZGUuZGVzdElkKTtcbiAgICAgIGNvbnN0IGlzQ3VycmVudCA9IHRoaXMuc2F2ZVNuYXBzaG90LmN1cnJlbnREZXN0aW5hdGlvbiA9PT0gbm9kZS5kZXN0SWQ7XG4gICAgICBjb25zdCBsb2NrZWQgPSBub2RlLmRlc3RJZCA+IG1heFVubG9ja2VkO1xuICAgICAgY29uc3Qgc2VsZWN0ZWQgPSB0aGlzLnNlbGVjdGVkRGVzdElkID09PSBub2RlLmRlc3RJZDtcblxuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBtYXAtc3RvcC1idG4gJHtkb25lID8gJ2RvbmUnIDogJyd9ICR7aXNDdXJyZW50ID8gJ2N1cnJlbnQnIDogJyd9ICR7XG4gICAgICAgIGxvY2tlZCA/ICdsb2NrZWQnIDogJydcbiAgICAgIH0gJHtzZWxlY3RlZCA/ICdzZWxlY3RlZCcgOiAnJ31gO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJtYXAtc3RvcC1iYWRnZVwiPiR7ZG9uZSA/ICdcdTI3MTMnIDogbG9ja2VkID8gJ1x1RDgzRFx1REQxMicgOiBub2RlLmRlc3RJZH08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwibWFwLXN0b3AteWVhclwiPiR7bm9kZS5zaG9ydFllYXJ9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cIm1hcC1zdG9wLXBsYWNlXCI+JHtub2RlLnNob3J0UGxhY2V9PC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2VsZWN0RGVzdGluYXRpb24obm9kZS5kZXN0SWQpKTtcbiAgICAgIHRoaXMudGltZWxpbmVFbC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRGV0YWlsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zYXZlU25hcHNob3QpIHJldHVybjtcbiAgICBjb25zdCBkZXN0ID0gREVTVElOQVRJT05TLmZpbmQoKGQpID0+IGQuaWQgPT09IHRoaXMuc2VsZWN0ZWREZXN0SWQpIHx8IERFU1RJTkFUSU9OU1swXTtcbiAgICBjb25zdCBtYXhVbmxvY2tlZCA9IHRoaXMuZ2V0TWF4VW5sb2NrZWREZXN0SWQoKTtcbiAgICBjb25zdCBkb25lID0gdGhpcy5zYXZlU25hcHNob3QuZWFybmVkQXJ0aWZhY3RzLmluY2x1ZGVzKGRlc3QuaWQpO1xuICAgIGNvbnN0IGlzQ3VycmVudCA9IHRoaXMuc2F2ZVNuYXBzaG90LmN1cnJlbnREZXN0aW5hdGlvbiA9PT0gZGVzdC5pZDtcbiAgICBjb25zdCBsb2NrZWQgPSBkZXN0LmlkID4gbWF4VW5sb2NrZWQ7XG5cbiAgICBjb25zdCBzdGF0dXNUYWcgPSBkb25lXG4gICAgICA/ICc8c3BhbiBjbGFzcz1cIm1hcC1zdGF0dXMtcGlsbCBkb25lXCI+Q29tcGxldGVkIFx1MjcxMzwvc3Bhbj4nXG4gICAgICA6IGlzQ3VycmVudFxuICAgICAgPyAnPHNwYW4gY2xhc3M9XCJtYXAtc3RhdHVzLXBpbGwgY3VycmVudFwiPkN1cnJlbnQgRGVzdGluYXRpb248L3NwYW4+J1xuICAgICAgOiBsb2NrZWRcbiAgICAgID8gJzxzcGFuIGNsYXNzPVwibWFwLXN0YXR1cy1waWxsIGxvY2tlZFwiPkxvY2tlZCBcdUQ4M0RcdUREMTI8L3NwYW4+J1xuICAgICAgOiAnPHNwYW4gY2xhc3M9XCJtYXAtc3RhdHVzLXBpbGwgdW5sb2NrZWRcIj5VbmxvY2tlZDwvc3Bhbj4nO1xuXG4gICAgY29uc3QgY2x1ZUh0bWwgPSBkb25lXG4gICAgICA/IGA8ZGl2IGNsYXNzPVwibWFwLWRldGFpbC1jbHVlXCI+QXJ0aWZhY3QgRWFybmVkOiA8c3Ryb25nPiR7ZGVzdC5hcnRpZmFjdE5hbWV9PC9zdHJvbmc+IFx1MjAyMiBDbHVlOiA8c3Ryb25nPiR7ZGVzdC5wYXNzd29yZENsdWVXb3JkfTwvc3Ryb25nPjwvZGl2PmBcbiAgICAgIDogbG9ja2VkXG4gICAgICA/IGA8ZGl2IGNsYXNzPVwibWFwLWRldGFpbC1jbHVlIGxvY2tlZFwiPkNvbXBsZXRlIGVhcmxpZXIgaGlzdG9yaWNhbCBkZXN0aW5hdGlvbnMgdG8gdW5sb2NrIHRoaXMgY2hyb25hbCBqdW1wLjwvZGl2PmBcbiAgICAgIDogYDxkaXYgY2xhc3M9XCJtYXAtZGV0YWlsLWNsdWVcIj5FeHBsb3JlIGFsbCAke2Rlc3QuaG90c3BvdHMubGVuZ3RofSBoaXN0b3JpY2FsIGVuY291bnRlcnMgaGVyZSB0byBlYXJuIDxzdHJvbmc+JHtkZXN0LmFydGlmYWN0TmFtZX08L3N0cm9uZz4uPC9kaXY+YDtcblxuICAgIGNvbnN0IGFjdGlvbkJ0bkh0bWwgPSAhbG9ja2VkXG4gICAgICA/IGlzQ3VycmVudFxuICAgICAgICA/IGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBpZD1cIm1hcC10cmF2ZWwtYnRuXCIgY2xhc3M9XCJwcmltYXJ5LWJ0biBtYXAtYWN0aW9uLWJ0blwiPlJlc3VtZSBFcmEgJHtkZXN0LmlkfTwvYnV0dG9uPmBcbiAgICAgICAgOiBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJtYXAtdHJhdmVsLWJ0blwiIGNsYXNzPVwicHJpbWFyeS1idG4gbWFwLWFjdGlvbi1idG5cIj5KdW1wIHRvIEVyYSAke2Rlc3QuaWR9IFx1MjE5MjwvYnV0dG9uPmBcbiAgICAgIDogJyc7XG5cbiAgICB0aGlzLmRldGFpbEVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtYXAtZGV0YWlsLXRleHRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1hcC1kZXRhaWwtaGVhZFwiPlxuICAgICAgICAgIDxzdHJvbmc+RGVzdGluYXRpb24gJHtkZXN0LmlkfTogJHtkZXN0LmxvY2F0aW9uVGl0bGV9PC9zdHJvbmc+XG4gICAgICAgICAgJHtzdGF0dXNUYWd9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWFwLWRldGFpbC1zdWJcIj4ke2Rlc3Quc3VidGl0bGV9IFx1MjAxNCAke2xvY2tlZCA/ICdGdXR1cmUgY2hyb25hbCBjb29yZGluYXRlcyBsb2NrZWQgb24gQ0hST05PLTkuJyA6IGRlc3QuYXJyaXZhbE5hcnJhdGl2ZX08L2Rpdj5cbiAgICAgICAgJHtjbHVlSHRtbH1cbiAgICAgIDwvZGl2PlxuICAgICAgJHthY3Rpb25CdG5IdG1sID8gYDxkaXYgY2xhc3M9XCJtYXAtZGV0YWlsLWFjdGlvbnNcIj4ke2FjdGlvbkJ0bkh0bWx9PC9kaXY+YCA6ICcnfVxuICAgIGA7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWFwLXRyYXZlbC1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoaXNDdXJyZW50KSB7XG4gICAgICAgIHNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmNsb3NlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNsb3NlKCk7XG4gICAgICAgIHRoaXMub25UcmF2ZWxDYj8uKGRlc3QuaWQpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydExvb3AoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucmFmSWQgIT09IG51bGwpIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgIHRoaXMubGFzdFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBjb25zdCB0aWNrID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaXNPcGVuKSByZXR1cm47XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gdGhpcy5sYXN0VGltZSkgLyAxMDAwKSk7XG4gICAgICB0aGlzLmxhc3RUaW1lID0gbm93O1xuICAgICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuXG4gICAgICBjb25zdCB1bmxvY2tlZExlZ3MgPSBNYXRoLm1heCgxLCB0aGlzLmdldE1heFVubG9ja2VkRGVzdElkKCkgLSAxKTtcbiAgICAgIHRoaXMucm91dGVSZXZlYWwgPSBNYXRoLm1pbih1bmxvY2tlZExlZ3MsIHRoaXMucm91dGVSZXZlYWwgKyBkdCAqIDEuNjUpO1xuXG4gICAgICB0aGlzLmRyYXcoKTtcbiAgICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3KCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMzAwLCByZWN0LndpZHRoKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMjEwLCByZWN0LmhlaWdodCk7XG4gICAgaWYgKCF0aGlzLnNhdmVTbmFwc2hvdCkgcmV0dXJuO1xuXG4gICAgY29uc3QgbWF4VW5sb2NrZWQgPSB0aGlzLmdldE1heFVubG9ja2VkRGVzdElkKCk7XG5cbiAgICAvLyAxLiBWaW50YWdlIG5hdXRpY2FsIG9jZWFuIGJhY2tkcm9wXG4gICAgY29uc3Qgb2NlYW5HcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHcgKiAwLjUyLCBoICogMC40NSwgMjAsIHcgKiAwLjUsIGggKiAwLjUsIHcgKiAwLjcyKTtcbiAgICBvY2VhbkdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMjIzZTRhJyk7XG4gICAgb2NlYW5HcmFkLmFkZENvbG9yU3RvcCgwLjY1LCAnIzE3MmIzNScpO1xuICAgIG9jZWFuR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMxMDFkMjUnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gb2NlYW5HcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIDIuIFN1YnRsZSBuYXV0aWNhbCBsYXRpdHVkZS9sb25naXR1ZGUgZ3JhdGljdWxlXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjEyLCAxNjQsIDcyLCAwLjEyKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gNTsgaSsrKSB7XG4gICAgICBjb25zdCB5ID0gKGggLyA2KSAqIGk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgICAgY3R4LmxpbmVUbyh3LCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gNzsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gKHcgLyA4KSAqIGk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4LCBoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyAzLiBMYW5kbWFzc2VzIChOb3J0aCBBbWVyaWNhLCBHcmVhdCBCcml0YWluLCBJcmVsYW5kLCBFdXJvcGUgZWRnZSlcbiAgICBjb25zdCBkcmF3TGFuZCA9IChwb2x5OiBbbnVtYmVyLCBudW1iZXJdW10pID0+IHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBwb2x5LmZvckVhY2goKFtueCwgbnldLCBpZHgpID0+IHtcbiAgICAgICAgY29uc3QgcHggPSBueCAqIHc7XG4gICAgICAgIGNvbnN0IHB5ID0gbnkgKiBoO1xuICAgICAgICBpZiAoaWR4ID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgfSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG5cbiAgICAgIGNvbnN0IGxhbmRHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGgpO1xuICAgICAgbGFuZEdyYWQuYWRkQ29sb3JTdG9wKDAsICcjNWE0YTMzJyk7XG4gICAgICBsYW5kR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMzZDMwMjAnKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBsYW5kR3JhZDtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDIsIDIwMywgMTE0LCAwLjU1KSc7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH07XG5cbiAgICBkcmF3TGFuZChOT1JUSF9BTUVSSUNBX1BPTFkpO1xuICAgIGRyYXdMYW5kKEdSRUFUX0JSSVRBSU5fUE9MWSk7XG4gICAgZHJhd0xhbmQoSVJFTEFORF9QT0xZKTtcbiAgICBkcmF3TGFuZChFVVJPUEVfRURHRV9QT0xZKTtcblxuICAgIC8vIE1hcCByZWdpb24gdHlwb2dyYXBoeVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0MiwgMjAzLCAxMTQsIDAuMjQpJztcbiAgICBjdHguZm9udCA9ICdpdGFsaWMgNzAwIDE1cHggU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdBVExBTlRJQyBPQ0VBTicsIHcgKiAwLjYxLCBoICogMC42OSk7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmJztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjQ2LCAyMzYsIDIxNCwgMC4yOCknO1xuICAgIGN0eC5maWxsVGV4dCgnTk9SVEggQU1FUklDQScsIHcgKiAwLjE0LCBoICogMC4xOCk7XG4gICAgY3R4LmZpbGxUZXh0KCdFTkdMQU5EJywgdyAqIDAuODMsIGggKiAwLjIxKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRGVjb3JhdGl2ZSBjb21wYXNzIHJvc2UgaW4gYm90dG9tLXJpZ2h0IG9jZWFuXG4gICAgdGhpcy5kcmF3Q29tcGFzc1Jvc2UoY3R4LCB3ICogMC44NCwgaCAqIDAuNzgsIE1hdGgubWluKDI4LCBoICogMC4xKSk7XG5cbiAgICAvLyBDb21wdXRlIHBpeGVsIGNvb3JkaW5hdGVzIGZvciBhbGwgNiBub2Rlc1xuICAgIGNvbnN0IHB0cyA9IE1BUF9OT0RFUy5tYXAoKG4pID0+ICh7XG4gICAgICAuLi5uLFxuICAgICAgeDogbi5ueCAqIHcsXG4gICAgICB5OiBuLm55ICogaCxcbiAgICB9KSk7XG5cbiAgICAvLyA0LiBEcmF3IGZ1dHVyZS9sb2NrZWQgZGFzaGVkIHBhdGhzIGZpcnN0XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwdHMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gcHRzW2ldO1xuICAgICAgY29uc3QgYiA9IHB0c1tpICsgMV07XG4gICAgICBjb25zdCBjcCA9IGdldENvbnRyb2xQb2ludChhLCBiLCBpKTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oY3AueCwgY3AueSwgYi54LCBiLnkpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs1LCA2XSk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIxMiwgMTY0LCA3MiwgMC4yNSknO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyA1LiBEcmF3IGFuaW1hdGVkIHVubG9ja2VkIGNocm9ub2xvZ2ljYWwgcm91dGUgYXJjc1xuICAgIGNvbnN0IHVubG9ja2VkTGVncyA9IE1hdGgubWF4KDAsIG1heFVubG9ja2VkIC0gMSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB1bmxvY2tlZExlZ3M7IGkrKykge1xuICAgICAgY29uc3QgbGVnUHJvZ3Jlc3MgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0aGlzLnJvdXRlUmV2ZWFsIC0gaSkpO1xuICAgICAgaWYgKGxlZ1Byb2dyZXNzIDw9IDApIGNvbnRpbnVlO1xuXG4gICAgICBjb25zdCBhID0gcHRzW2ldO1xuICAgICAgY29uc3QgYiA9IHB0c1tpICsgMV07XG4gICAgICBjb25zdCBjcCA9IGdldENvbnRyb2xQb2ludChhLCBiLCBpKTtcblxuICAgICAgLy8gU29mdCBvdXRlciBnbG93XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY29uc3Qgc3RlcHMgPSAyODtcbiAgICAgIGNvbnN0IG1heFN0ZXAgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHN0ZXBzICogbGVnUHJvZ3Jlc3MpKTtcbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDw9IG1heFN0ZXA7IHMrKykge1xuICAgICAgICBjb25zdCB0ID0gKHMgLyBzdGVwcykgKiAobWF4U3RlcCA9PT0gc3RlcHMgPyAxIDogbGVnUHJvZ3Jlc3MgLyAobWF4U3RlcCAvIHN0ZXBzKSk7XG4gICAgICAgIGNvbnN0IHAgPSBxdWFkUG9pbnQoYSwgY3AsIGIsIE1hdGgubWluKDEsIHQpKTtcbiAgICAgICAgaWYgKHMgPT09IDApIGN0eC5tb3ZlVG8ocC54LCBwLnkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocC54LCBwLnkpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzksIDIwOSwgMTk3LCAwLjMyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gNjtcbiAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gQW5pbWF0ZWQgZmxvd2luZyB0dXJxdW9pc2UtZ29sZCBkYXNoXG4gICAgICBjdHguc2V0TGluZURhc2goWzgsIDZdKTtcbiAgICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC10aGlzLmVsYXBzZWQgKiAyODtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNjhlY2UwJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDYuIEFuaW1hdGVkIHRyYXZlbGluZyBjaHJvbmFsIHNwYXJrIGFsb25nIHRoZSB1bmxvY2tlZCByb3V0ZVxuICAgIGlmICh1bmxvY2tlZExlZ3MgPiAwKSB7XG4gICAgICBjb25zdCBjeWNsZSA9ICh0aGlzLmVsYXBzZWQgKiAwLjQyKSAlIHVubG9ja2VkTGVncztcbiAgICAgIGNvbnN0IGxlZ0lkeCA9IE1hdGgubWluKHVubG9ja2VkTGVncyAtIDEsIE1hdGguZmxvb3IoY3ljbGUpKTtcbiAgICAgIGNvbnN0IHQgPSBjeWNsZSAtIGxlZ0lkeDtcbiAgICAgIGNvbnN0IGEgPSBwdHNbbGVnSWR4XTtcbiAgICAgIGNvbnN0IGIgPSBwdHNbbGVnSWR4ICsgMV07XG4gICAgICBjb25zdCBjcCA9IGdldENvbnRyb2xQb2ludChhLCBiLCBsZWdJZHgpO1xuICAgICAgY29uc3QgcG9zID0gcXVhZFBvaW50KGEsIGNwLCBiLCB0KTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGNvbnN0IHNwYXJrR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChwb3MueCwgcG9zLnksIDEsIHBvcy54LCBwb3MueSwgMTIpO1xuICAgICAgc3BhcmtHcmFkLmFkZENvbG9yU3RvcCgwLCAnI2ZmZmZmZicpO1xuICAgICAgc3BhcmtHcmFkLmFkZENvbG9yU3RvcCgwLjQsICcjNGZkMWM1Jyk7XG4gICAgICBzcGFya0dyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDc5LCAyMDksIDE5NywgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzcGFya0dyYWQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHBvcy54LCBwb3MueSwgMTIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDcuIERyYXcgZGVzdGluYXRpb24gbm9kZXMgJiBjcmlzcCBsYWJlbHNcbiAgICBmb3IgKGNvbnN0IHB0IG9mIHB0cykge1xuICAgICAgY29uc3QgZG9uZSA9IHRoaXMuc2F2ZVNuYXBzaG90LmVhcm5lZEFydGlmYWN0cy5pbmNsdWRlcyhwdC5kZXN0SWQpO1xuICAgICAgY29uc3QgaXNDdXJyZW50ID0gdGhpcy5zYXZlU25hcHNob3QuY3VycmVudERlc3RpbmF0aW9uID09PSBwdC5kZXN0SWQ7XG4gICAgICBjb25zdCBsb2NrZWQgPSBwdC5kZXN0SWQgPiBtYXhVbmxvY2tlZDtcbiAgICAgIGNvbnN0IHNlbGVjdGVkID0gdGhpcy5zZWxlY3RlZERlc3RJZCA9PT0gcHQuZGVzdElkO1xuXG4gICAgICAvLyBQdWxzaW5nIGhhbG8gZm9yIGN1cnJlbnQgb3Igc2VsZWN0ZWQgZGVzdGluYXRpb25cbiAgICAgIGlmIChpc0N1cnJlbnQgfHwgc2VsZWN0ZWQpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNC4yKSAqIDAuMTg7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhwdC54LCBwdC55LCAoaXNDdXJyZW50ID8gMTkgOiAxNikgKiBwdWxzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNDdXJyZW50XG4gICAgICAgICAgPyAncmdiYSg3OSwgMjA5LCAxOTcsIDAuMjQpJ1xuICAgICAgICAgIDogJ3JnYmEoMjQyLCAyMDMsIDExNCwgMC4yMiknO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBOb2RlIG1lZGFsbGlvblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHQueCwgcHQueSwgc2VsZWN0ZWQgPyAxMyA6IDExLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZG9uZVxuICAgICAgICA/ICcjMmQ1YzNlJ1xuICAgICAgICA6IGlzQ3VycmVudFxuICAgICAgICA/ICcjMTQ1ODVkJ1xuICAgICAgICA6IGxvY2tlZFxuICAgICAgICA/ICcjMjMyODMwJ1xuICAgICAgICA6ICcjM2MyYjE5JztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gc2VsZWN0ZWQgPyAzIDogMjtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGRvbmVcbiAgICAgICAgPyAnI2YyY2I3MidcbiAgICAgICAgOiBpc0N1cnJlbnRcbiAgICAgICAgPyAnIzY4ZWNlMCdcbiAgICAgICAgOiBsb2NrZWRcbiAgICAgICAgPyAnIzY5NzI3ZSdcbiAgICAgICAgOiAnI2Q0YTQ0OCc7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIE5vZGUgaWNvbiAvIG51bWJlclxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGxvY2tlZCA/ICcjOWNhM2FmJyA6ICcjZmZmOGU3JztcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFNwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoZG9uZSA/ICdcdTI3MTMnIDogYCR7cHQuZGVzdElkfWAsIHB0LngsIHB0LnkgKyAwLjUpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgLy8gTGFiZWwgcGxhdGVcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjb25zdCBsYWJlbFRleHQgPSBgJHtwdC5zaG9ydFllYXJ9IFx1MjAyMiAke3B0LnNob3J0UGxhY2V9YDtcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMS41cHggU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmJztcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KGxhYmVsVGV4dCkud2lkdGg7XG4gICAgICBjb25zdCBwYWRYID0gNztcbiAgICAgIGNvbnN0IGJveFcgPSB0dyArIHBhZFggKiAyO1xuICAgICAgY29uc3QgYm94SCA9IDIwO1xuXG4gICAgICBsZXQgYnggPSBwdC54IC0gYm94VyAvIDI7XG4gICAgICBpZiAocHQubGFiZWxBbGlnbiA9PT0gJ2xlZnQnKSBieCA9IHB0LnggLSAxNDtcbiAgICAgIGlmIChwdC5sYWJlbEFsaWduID09PSAncmlnaHQnKSBieCA9IHB0LnggLSBib3hXICsgMTQ7XG4gICAgICBieCA9IE1hdGgubWF4KDYsIE1hdGgubWluKHcgLSBib3hXIC0gNiwgYngpKTtcblxuICAgICAgY29uc3QgYnkgPSBNYXRoLm1heCg2LCBNYXRoLm1pbihoIC0gYm94SCAtIDYsIHB0LnkgKyBwdC5sYWJlbER5IC0gYm94SCAvIDIpKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHNlbGVjdGVkXG4gICAgICAgID8gJ3JnYmEoMzQsIDI0LCAxNCwgMC45NiknXG4gICAgICAgIDogbG9ja2VkXG4gICAgICAgID8gJ3JnYmEoMTgsIDIyLCAyOCwgMC44MiknXG4gICAgICAgIDogJ3JnYmEoMjAsIDE1LCAxMSwgMC44OCknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc2VsZWN0ZWRcbiAgICAgICAgPyAnI2YyY2I3MidcbiAgICAgICAgOiBpc0N1cnJlbnRcbiAgICAgICAgPyAnIzRmZDFjNSdcbiAgICAgICAgOiBsb2NrZWRcbiAgICAgICAgPyAncmdiYSgxNDAsIDE1MCwgMTY1LCAwLjM1KSdcbiAgICAgICAgOiAncmdiYSgyMTIsIDE2NCwgNzIsIDAuNTUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBzZWxlY3RlZCA/IDEuNiA6IDE7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5yb3VuZFJlY3QoYngsIGJ5LCBib3hXLCBib3hILCA2KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSBsb2NrZWQgPyAnI2IyYmFjNCcgOiAnI2Y3ZWZlMCc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQobGFiZWxUZXh0LCBieCArIGJveFcgLyAyLCBieSArIGJveEggLyAyICsgMC41KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGJyYXNzIGlubmVyIGJvcmRlciBmcmFtZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjEyLCAxNjQsIDcyLCAwLjQ1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnN0cm9rZVJlY3QoNCwgNCwgdyAtIDgsIGggLSA4KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29tcGFzc1Jvc2UoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHI6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoY3gsIGN5KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDIsIDIwMywgMTE0LCAwLjM1KSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0MiwgMjAzLCAxMTQsIDAuMjIpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgciAqIDAuNzIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5yb3RhdGUoKGkgKiBNYXRoLlBJKSAvIDIpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbygwLCAtcik7XG4gICAgICBjdHgubGluZVRvKHIgKiAwLjIsIDApO1xuICAgICAgY3R4LmxpbmVUbygwLCByICogMC4yKTtcbiAgICAgIGN0eC5saW5lVG8oLXIgKiAwLjIsIDApO1xuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI0MiwgMjAzLCAxMTQsIDAuNTUpJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KCdOJywgMCwgLXIgLSA4KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgU2NlbmVDYW52YXMgfSBmcm9tICcuL2NhbnZhc0Z4JztcbmltcG9ydCB7IHNvdW5kIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBERVNUSU5BVElPTlMsIGdldERlc3RpbmF0aW9uIH0gZnJvbSAnLi9kYXRhL2Rlc3RpbmF0aW9ucyc7XG5pbXBvcnQgeyBISVNUT1JJQ0FMX0RPQ1VNRU5UUywgZ2V0RG9jdW1lbnRCeUlkIH0gZnJvbSAnLi9kYXRhL2RvY3VtZW50cyc7XG5pbXBvcnQgeyBjbGVhclNhdmUsIERFRkFVTFRfU0FWRSwgbG9hZFNhdmUsIHJlZ2lzdGVyQXV0b1NhdmUsIHdyaXRlU2F2ZSB9IGZyb20gJy4vcGxhdGZvcm0nO1xuaW1wb3J0IHsgQXJjaGl2ZU1vZGFsIH0gZnJvbSAnLi91aS9hcmNoaXZlJztcbmltcG9ydCB7IHJlbmRlckNoYWxsZW5nZSB9IGZyb20gJy4vdWkvY2hhbGxlbmdlcyc7XG5pbXBvcnQgeyBjb25mZXR0aSB9IGZyb20gJy4vdWkvY29uZmV0dGknO1xuaW1wb3J0IHsgVHJpdmlhQmxpdHpDb250cm9sbGVyIH0gZnJvbSAnLi91aS90cml2aWFCbGl0eic7XG5pbXBvcnQgeyBXb3JsZE1hcE1vZGFsIH0gZnJvbSAnLi91aS93b3JsZE1hcCc7XG5pbXBvcnQgdHlwZSB7IERlc3RpbmF0aW9uLCBEb2NJZCwgSG90c3BvdCwgU2F2ZVN0YXRlLCBTY3JlZW5Nb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IEZJTkFMX1BBU1NXT1JEID0gJ1dFIFRIRSBQRU9QTEUgU1RBTkQgVU5JVEVEJztcbmNvbnN0IElOVFJPX1NQRUVDSCA9XG4gICdXaG9vcHMhIE15IG1lbW9yeSBzY3JhbWJsZWQsIGFuZCB3ZSBhcmUgem9vbWluZyBiYWNrIHRvIEVuZ2xhbmQgaW4gMTIxNSEgQ2hhdCB3aXRoIGhpc3RvcmljYWwgaGVyb2VzLCBiZWF0IFNwZWVkIFRyaXZpYSwgYW5kIGNvbGxlY3QgNiBhcnRpZmFjdHMgdG8gdW5sb2NrIHRoZSA1LXdvcmQgcGFzc3dvcmQgaG9tZSEnO1xuXG5jbGFzcyBSb2FkVG9Db25zdGl0dXRpb25HYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IFNjZW5lQ2FudmFzO1xuICBwcml2YXRlIGFyY2hpdmU6IEFyY2hpdmVNb2RhbDtcbiAgcHJpdmF0ZSB3b3JsZE1hcDogV29ybGRNYXBNb2RhbDtcbiAgcHJpdmF0ZSB0cml2aWFCbGl0ejogVHJpdmlhQmxpdHpDb250cm9sbGVyO1xuICBwcml2YXRlIHNhdmU6IFNhdmVTdGF0ZSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgYWN0aXZlSG90c3BvdElkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB3YXJwVGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gQ2FjaGVkIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgdGl0bGVTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc2NyZWVuJykhO1xuICBwcml2YXRlIGludHJvU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ludHJvLXNjcmVlbicpITtcbiAgcHJpdmF0ZSB3YXJwU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dhcnAtc2NyZWVuJykhO1xuICBwcml2YXRlIGZpbmFsU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbmFsLXNjcmVlbicpITtcbiAgcHJpdmF0ZSBlbmRpbmdTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kaW5nLXNjcmVlbicpITtcbiAgcHJpdmF0ZSB0b3BIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9wLWh1ZCcpITtcbiAgcHJpdmF0ZSBkZXN0U3RhZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVzdGluYXRpb24tc3RhZ2UnKSE7XG4gIHByaXZhdGUgYm90dG9tQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JvdHRvbS1iYXInKSE7XG4gIHByaXZhdGUgZW5jb3VudGVyTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5jb3VudGVyLW1vZGFsJykhO1xuICBwcml2YXRlIGVuY291bnRlclRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuY291bnRlci10aXRsZScpITtcbiAgcHJpdmF0ZSBlbmNvdW50ZXJTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5jb3VudGVyLXN1YicpITtcbiAgcHJpdmF0ZSBlbmNvdW50ZXJCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuY291bnRlci1ib2R5JykhO1xuICBwcml2YXRlIHRvYXN0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LWJhbm5lcicpITtcblxuICBwcml2YXRlIGh1ZERlc3RUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1kZXN0LXRleHQnKSE7XG4gIHByaXZhdGUgaHVkRXJhUGlwcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZXJhLXBpcHMnKSE7XG4gIHByaXZhdGUgaHVkQXJ0aWZhY3RzVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYXJ0aWZhY3RzLXRleHQnKSE7XG4gIHByaXZhdGUgaHVkU2NvcmVUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZS10ZXh0JykhO1xuICBwcml2YXRlIGh1ZERvY3NDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZG9jcy1jb3VudCcpITtcbiAgcHJpdmF0ZSB2b2ljZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2b2ljZS1idG4nKSE7XG4gIHByaXZhdGUgbXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWJ0bicpITtcbiAgcHJpdmF0ZSBib3R0b21EZXN0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm90dG9tLWRlc3QtdGl0bGUnKSE7XG4gIHByaXZhdGUgYm90dG9tRGVzdFN1YiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib3R0b20tZGVzdC1zdWInKSE7XG4gIHByaXZhdGUgY2hyb25vQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nocm9uby1ibHVuZGVyLWJ0bicpITtcbiAgcHJpdmF0ZSBjaHJvbm9CdG5MYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaHJvbm8tYnRuLWxhYmVsJykhO1xuICBwcml2YXRlIGFkdmFuY2VFcmFCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWR2YW5jZS1lcmEtYnRuJykhO1xuICBwcml2YXRlIHJlc3VtZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bWUtZ2FtZS1idG4nKSE7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3QgY2FudmFzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NlbmUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5jYW52YXMgPSBuZXcgU2NlbmVDYW52YXMoY2FudmFzRWwpO1xuICAgIHRoaXMuY2FudmFzLnByZWxvYWQoW1xuICAgICAgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9iZ190aW1lbWFjaGluZS5wbmcnLFxuICAgICAgLi4uREVTVElOQVRJT05TLm1hcCgoZCkgPT4gZC5iYWNrZ3JvdW5kUGF0aCksXG4gICAgXSk7XG4gICAgdGhpcy5jYW52YXMuc2V0U2NlbmUoJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9iZ190aW1lbWFjaGluZS5wbmcnLCAndGltZW1hY2hpbmUnKTtcblxuICAgIHRoaXMuYXJjaGl2ZSA9IG5ldyBBcmNoaXZlTW9kYWwoKCkgPT4gdGhpcy5zeW5jV2luZG93U3RhdGUoKSk7XG4gICAgdGhpcy53b3JsZE1hcCA9IG5ldyBXb3JsZE1hcE1vZGFsKHtcbiAgICAgIG9uQ2xvc2U6ICgpID0+IHRoaXMuc3luY1dpbmRvd1N0YXRlKCksXG4gICAgICBvblRyYXZlbDogKGRlc3RJZCkgPT4gdGhpcy5lbnRlckRlc3RpbmF0aW9uKGRlc3RJZCwgdHJ1ZSksXG4gICAgfSk7XG4gICAgdGhpcy50cml2aWFCbGl0eiA9IG5ldyBUcml2aWFCbGl0ekNvbnRyb2xsZXIoKTtcblxuICAgIHRoaXMuYmluZFVJKCk7XG4gICAgdGhpcy5leHBvc2VXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLmh5ZHJhdGVTYXZlKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgbG9hZGVkID0gYXdhaXQgbG9hZFNhdmUoKTtcbiAgICB0aGlzLnNhdmUgPSBsb2FkZWQ7XG4gICAgc291bmQuc2V0TXV0ZWQodGhpcy5zYXZlLm11dGVkKTtcbiAgICBzb3VuZC5zZXRWb2ljZUVuYWJsZWQodGhpcy5zYXZlLnZvaWNlRW5hYmxlZCk7XG4gICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgdGhpcy51cGRhdGVWb2ljZUJ1dHRvbigpO1xuXG4gICAgY29uc3QgaGFzUHJvZ3Jlc3MgPVxuICAgICAgdGhpcy5zYXZlLmNvbXBsZXRlZEhvdHNwb3RzLmxlbmd0aCA+IDAgfHxcbiAgICAgIHRoaXMuc2F2ZS5jdXJyZW50RGVzdGluYXRpb24gPiAxIHx8XG4gICAgICB0aGlzLnNhdmUuZWFybmVkQXJ0aWZhY3RzLmxlbmd0aCA+IDA7XG5cbiAgICBpZiAoaGFzUHJvZ3Jlc3MgJiYgdGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMucmVzdW1lQnRuLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5yZXN1bWVCdG4udGV4dENvbnRlbnQgPSBgQ29udGludWUgSm91cm5leSAoRXJhICR7dGhpcy5zYXZlLmN1cnJlbnREZXN0aW5hdGlvbn0vNilgO1xuICAgIH1cblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gdGhpcy5zYXZlKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0KCk6IHZvaWQge1xuICAgIHdyaXRlU2F2ZSh0aGlzLnNhdmUpLmNhdGNoKCgpID0+IHt9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFVJKCk6IHZvaWQge1xuICAgIGNvbnN0IHVubG9ja09uY2UgPSAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2soKTtcbiAgICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHVubG9ja09uY2UpO1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2tPbmNlKTtcbiAgICB9O1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHVubG9ja09uY2UsIHsgcGFzc2l2ZTogdHJ1ZSB9KTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHVubG9ja09uY2UsIHsgcGFzc2l2ZTogdHJ1ZSB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFydC1nYW1lLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnVubG9jaygpO1xuICAgICAgc291bmQucGxheVRpbWVXYXJwKCk7XG4gICAgICB0aGlzLnNhdmUgPSB7XG4gICAgICAgIC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLFxuICAgICAgICBtdXRlZDogc291bmQuaXNNdXRlZCgpLFxuICAgICAgICB2b2ljZUVuYWJsZWQ6IHNvdW5kLmlzVm9pY2VFbmFibGVkKCksXG4gICAgICB9O1xuICAgICAgY2xlYXJTYXZlKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgICAgdGhpcy5zaG93U2NyZWVuKCdpbnRybycpO1xuICAgICAgc291bmQuc3BlYWsoSU5UUk9fU1BFRUNILCAnQ0hST05PLTknLCAnYnJpZWZpbmcnLCAyNjApO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXN1bWVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2soKTtcbiAgICAgIHNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgaWYgKHRoaXMuc2F2ZS5lYXJuZWRBcnRpZmFjdHMubGVuZ3RoID49IDYgJiYgIXRoaXMuc2F2ZS5nYW1lQ29tcGxldGVkKSB7XG4gICAgICAgIHRoaXMub3BlbkZpbmFsQ2hhbGxlbmdlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmVudGVyRGVzdGluYXRpb24odGhpcy5zYXZlLmN1cnJlbnREZXN0aW5hdGlvbiwgZmFsc2UpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JlZ2luLWVyYTEtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQudW5sb2NrKCk7XG4gICAgICBzb3VuZC5zdG9wU3BlZWNoKCk7XG4gICAgICB0aGlzLmVudGVyRGVzdGluYXRpb24oMSwgdHJ1ZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3Blbi1tYXAtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQudW5sb2NrKCk7XG4gICAgICBzb3VuZC5zdG9wU3BlZWNoKCk7XG4gICAgICB0aGlzLmhpZGVUb2FzdCgpO1xuICAgICAgaWYgKHRoaXMuYXJjaGl2ZS5nZXRJc09wZW4oKSkgdGhpcy5hcmNoaXZlLmNsb3NlKCk7XG4gICAgICB0aGlzLndvcmxkTWFwLm9wZW4odGhpcy5zYXZlKTtcbiAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3Blbi1hcmNoaXZlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXlQYXJjaG1lbnQoKTtcbiAgICAgIHNvdW5kLnN0b3BTcGVlY2goKTtcbiAgICAgIHRoaXMuaGlkZVRvYXN0KCk7XG4gICAgICBpZiAodGhpcy53b3JsZE1hcC5nZXRJc09wZW4oKSkgdGhpcy53b3JsZE1hcC5jbG9zZSgpO1xuICAgICAgdGhpcy5hcmNoaXZlLm9wZW4odGhpcy5zYXZlLmNvbGxlY3RlZERvY3MpO1xuICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMudm9pY2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2soKTtcbiAgICAgIGNvbnN0IG5leHQgPSAhc291bmQuaXNWb2ljZUVuYWJsZWQoKTtcbiAgICAgIHNvdW5kLnNldFZvaWNlRW5hYmxlZChuZXh0KTtcbiAgICAgIHRoaXMuc2F2ZS52b2ljZUVuYWJsZWQgPSBuZXh0O1xuICAgICAgdGhpcy51cGRhdGVWb2ljZUJ1dHRvbigpO1xuICAgICAgdGhpcy5wZXJzaXN0KCk7XG4gICAgICBzb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIGlmIChuZXh0KSB7XG4gICAgICAgIHNvdW5kLnNwZWFrKCdWb2ljZXMgb24hIENIUk9OTy05IHJlYWR5IScsICdDSFJPTk8tOScsICdoYXBweScsIDQwKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2soKTtcbiAgICAgIGNvbnN0IG5leHQgPSAhc291bmQuaXNNdXRlZCgpO1xuICAgICAgc291bmQuc2V0TXV0ZWQobmV4dCk7XG4gICAgICB0aGlzLnNhdmUubXV0ZWQgPSBuZXh0O1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgICB0aGlzLnBlcnNpc3QoKTtcbiAgICAgIGlmICghbmV4dCkgc291bmQucGxheUNsaWNrKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNocm9ub0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub3BlbkNocm9ub0JsdW5kZXJNb2RhbChnZXREZXN0aW5hdGlvbih0aGlzLnNhdmUuY3VycmVudERlc3RpbmF0aW9uKSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmFkdmFuY2VFcmFCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBkZXN0ID0gZ2V0RGVzdGluYXRpb24odGhpcy5zYXZlLmN1cnJlbnREZXN0aW5hdGlvbik7XG4gICAgICBpZiAoIXRoaXMuaXNEZXN0aW5hdGlvbkNvbXBsZXRlKGRlc3QpKSByZXR1cm47XG4gICAgICB0aGlzLnN0YXJ0VHJpdmlhVHJhbnNpdGlvbihkZXN0LmlkKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmNvdW50ZXItY2xvc2UtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlRW5jb3VudGVyTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdWJtaXQtcGFzc3dvcmQtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jaGVja0ZpbmFsUGFzc3dvcmQoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaW5hbC1wYXNzd29yZC1pbnB1dCcpPy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICB0aGlzLmNoZWNrRmluYWxQYXNzd29yZCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbmFsLW1hcC1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2soKTtcbiAgICAgIHNvdW5kLnN0b3BTcGVlY2goKTtcbiAgICAgIGlmICh0aGlzLmFyY2hpdmUuZ2V0SXNPcGVuKCkpIHRoaXMuYXJjaGl2ZS5jbG9zZSgpO1xuICAgICAgdGhpcy53b3JsZE1hcC5vcGVuKHRoaXMuc2F2ZSk7XG4gICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbmFsLWFyY2hpdmUtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheVBhcmNobWVudCgpO1xuICAgICAgc291bmQuc3RvcFNwZWVjaCgpO1xuICAgICAgaWYgKHRoaXMud29ybGRNYXAuZ2V0SXNPcGVuKCkpIHRoaXMud29ybGRNYXAuY2xvc2UoKTtcbiAgICAgIHRoaXMuYXJjaGl2ZS5vcGVuKHRoaXMuc2F2ZS5jb2xsZWN0ZWREb2NzKTtcbiAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kaW5nLWFyY2hpdmUtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheVBhcmNobWVudCgpO1xuICAgICAgc291bmQuc3RvcFNwZWVjaCgpO1xuICAgICAgaWYgKHRoaXMud29ybGRNYXAuZ2V0SXNPcGVuKCkpIHRoaXMud29ybGRNYXAuY2xvc2UoKTtcbiAgICAgIHRoaXMuYXJjaGl2ZS5vcGVuKHRoaXMuc2F2ZS5jb2xsZWN0ZWREb2NzKTtcbiAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGxheS1hZ2Fpbi1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5VGltZVdhcnAoKTtcbiAgICAgIHRoaXMuc2F2ZSA9IHtcbiAgICAgICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSksXG4gICAgICAgIG11dGVkOiBzb3VuZC5pc011dGVkKCksXG4gICAgICAgIHZvaWNlRW5hYmxlZDogc291bmQuaXNWb2ljZUVuYWJsZWQoKSxcbiAgICAgIH07XG4gICAgICBjbGVhclNhdmUoKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgICB0aGlzLnJlc3VtZUJ0bi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2hvd1NjcmVlbignaW50cm8nKTtcbiAgICAgIHNvdW5kLnNwZWFrKElOVFJPX1NQRUVDSCwgJ0NIUk9OTy05JywgJ2JyaWVmaW5nJywgMjYwKTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKHRoaXMud29ybGRNYXAuZ2V0SXNPcGVuKCkpIHtcbiAgICAgICAgICB0aGlzLndvcmxkTWFwLmNsb3NlKCk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5hcmNoaXZlLmdldElzT3BlbigpKSB7XG4gICAgICAgICAgdGhpcy5hcmNoaXZlLmNsb3NlKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoIXRoaXMuZW5jb3VudGVyTW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICAgIHRoaXMuY2xvc2VFbmNvdW50ZXJNb2RhbCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVZvaWNlQnV0dG9uKCk6IHZvaWQge1xuICAgIGNvbnN0IG9uID0gc291bmQuaXNWb2ljZUVuYWJsZWQoKTtcbiAgICB0aGlzLnZvaWNlQnRuLnRleHRDb250ZW50ID0gb24gPyAnXHVEODNEXHVEREUzXHVGRTBGIFZvaWNlIE9uJyA6ICdcdUQ4M0RcdUREMDcgVm9pY2UgT2ZmJztcbiAgICB0aGlzLnZvaWNlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ3ZvaWNlLW9uJywgb24pO1xuICAgIHRoaXMudm9pY2VCdG4uY2xhc3NMaXN0LnRvZ2dsZSgndm9pY2Utb2ZmJywgIW9uKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBzb3VuZC5pc011dGVkKCkgPyAnXHVEODNEXHVERDA3IE11dGVkJyA6ICdcdUQ4M0RcdUREMEEgU291bmQgT24nO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93U2NyZWVuKG1vZGU6IFNjcmVlbk1vZGUpOiB2b2lkIHtcbiAgICBzb3VuZC5zdG9wU3BlZWNoKCk7XG4gICAgaWYgKG1vZGUgIT09ICd0cml2aWEnKSB7XG4gICAgICB0aGlzLnRyaXZpYUJsaXR6LnN0b3AoKTtcbiAgICB9XG4gICAgdGhpcy5zY3JlZW4gPSBtb2RlO1xuICAgIHRoaXMudGl0bGVTY3JlZW4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgbW9kZSAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5pbnRyb1NjcmVlbi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBtb2RlICE9PSAnaW50cm8nKTtcbiAgICB0aGlzLndhcnBTY3JlZW4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgbW9kZSAhPT0gJ3dhcnAnKTtcbiAgICB0aGlzLmZpbmFsU2NyZWVuLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIG1vZGUgIT09ICdmaW5hbF9jaGFsbGVuZ2UnKTtcbiAgICB0aGlzLmVuZGluZ1NjcmVlbi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBtb2RlICE9PSAnZW5kaW5nJyk7XG5cbiAgICBjb25zdCBpbkRlc3QgPSBtb2RlID09PSAnZGVzdGluYXRpb24nO1xuICAgIHRoaXMudG9wSHVkLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpbkRlc3QgJiYgbW9kZSAhPT0gJ2ZpbmFsX2NoYWxsZW5nZScgJiYgbW9kZSAhPT0gJ3RyaXZpYScpO1xuICAgIHRoaXMuZGVzdFN0YWdlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpbkRlc3QpO1xuICAgIHRoaXMuYm90dG9tQmFyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpbkRlc3QpO1xuXG4gICAgaWYgKG1vZGUgPT09ICd0aXRsZScgfHwgbW9kZSA9PT0gJ2ludHJvJyB8fCBtb2RlID09PSAnZmluYWxfY2hhbGxlbmdlJyB8fCBtb2RlID09PSAnZW5kaW5nJykge1xuICAgICAgdGhpcy5jYW52YXMuc2V0U2NlbmUoJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9iZ190aW1lbWFjaGluZS5wbmcnLCAndGltZW1hY2hpbmUnKTtcbiAgICAgIHRoaXMuY2FudmFzLnNldFdhcnAoZmFsc2UpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0VHJpdmlhVHJhbnNpdGlvbihjb21wbGV0ZWREZXN0SWQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY2xvc2VFbmNvdW50ZXJNb2RhbCgpO1xuICAgIGlmICh0aGlzLndvcmxkTWFwLmdldElzT3BlbigpKSB0aGlzLndvcmxkTWFwLmNsb3NlKCk7XG4gICAgaWYgKHRoaXMuYXJjaGl2ZS5nZXRJc09wZW4oKSkgdGhpcy5hcmNoaXZlLmNsb3NlKCk7XG5cbiAgICB0aGlzLnNob3dTY3JlZW4oJ3RyaXZpYScpO1xuICAgIHRoaXMuY2FudmFzLnNldFdhcnAodHJ1ZSk7XG5cbiAgICB0aGlzLnRyaXZpYUJsaXR6LnN0YXJ0KGNvbXBsZXRlZERlc3RJZCwge1xuICAgICAgb25TY29yZURlbHRhOiAocHRzKSA9PiB7XG4gICAgICAgIHRoaXMuc2F2ZS5zY29yZSArPSBwdHM7XG4gICAgICAgIHRoaXMuaHVkU2NvcmVUZXh0LnRleHRDb250ZW50ID0gYCR7dGhpcy5zYXZlLnNjb3JlfWA7XG4gICAgICAgIHRoaXMucGVyc2lzdCgpO1xuICAgICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIG9uRmluaXNoOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2FudmFzLnNldFdhcnAoZmFsc2UpO1xuICAgICAgICBpZiAoY29tcGxldGVkRGVzdElkIDwgNikge1xuICAgICAgICAgIHRoaXMuZW50ZXJEZXN0aW5hdGlvbihjb21wbGV0ZWREZXN0SWQgKyAxLCB0cnVlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLm9wZW5GaW5hbENoYWxsZW5nZSgpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZW50ZXJEZXN0aW5hdGlvbihkZXN0SWQ6IG51bWJlciwgd2l0aFdhcnA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBkZXN0ID0gZ2V0RGVzdGluYXRpb24oZGVzdElkKTtcbiAgICB0aGlzLnNhdmUuY3VycmVudERlc3RpbmF0aW9uID0gZGVzdC5pZDtcbiAgICB0aGlzLmNsb3NlRW5jb3VudGVyTW9kYWwoKTtcbiAgICBpZiAodGhpcy53b3JsZE1hcC5nZXRJc09wZW4oKSkgdGhpcy53b3JsZE1hcC5jbG9zZSgpO1xuICAgIHRoaXMucGVyc2lzdCgpO1xuXG4gICAgaWYgKHdpdGhXYXJwKSB7XG4gICAgICBpZiAodGhpcy53YXJwVGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMud2FycFRpbWVvdXQpO1xuICAgICAgfVxuICAgICAgc291bmQucGxheVRpbWVXYXJwKCk7XG4gICAgICBjb25zdCB3YXJwVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2FycC10aXRsZScpITtcbiAgICAgIGNvbnN0IHdhcnBTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2FycC1zdWInKSE7XG4gICAgICB3YXJwVGl0bGUudGV4dENvbnRlbnQgPSBgRGVzdGluYXRpb24gJHtkZXN0LmlkfTogJHtkZXN0LmxvY2F0aW9uVGl0bGV9YDtcbiAgICAgIHdhcnBTdWIudGV4dENvbnRlbnQgPSBgJHtkZXN0LnN1YnRpdGxlfSBcdTIwMTQgTG9ja2luZyBvbnRvICR7ZGVzdC55ZWFyTGFiZWx9Li4uYDtcbiAgICAgIHRoaXMuc2hvd1NjcmVlbignd2FycCcpO1xuICAgICAgdGhpcy5jYW52YXMuc2V0V2FycCh0cnVlKTtcblxuICAgICAgdGhpcy53YXJwVGltZW91dCA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdGhpcy53YXJwVGltZW91dCA9IG51bGw7XG4gICAgICAgIHRoaXMuY2FudmFzLnNldFdhcnAoZmFsc2UpO1xuICAgICAgICB0aGlzLmNhbnZhcy5zZXRTY2VuZShkZXN0LmJhY2tncm91bmRQYXRoLCBkZXN0LmF0bW9zcGhlcmUpO1xuICAgICAgICB0aGlzLnNob3dTY3JlZW4oJ2Rlc3RpbmF0aW9uJyk7XG4gICAgICAgIHRoaXMucmVuZGVyRGVzdGluYXRpb24oZGVzdCk7XG4gICAgICAgIHNvdW5kLnNwZWFrKGRlc3QuYXJyaXZhbE5hcnJhdGl2ZSwgJ0NIUk9OTy05JywgJ2JyaWVmaW5nJywgMTIwKTtcbiAgICAgIH0sIDkwMCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2FudmFzLnNldFdhcnAoZmFsc2UpO1xuICAgICAgdGhpcy5jYW52YXMuc2V0U2NlbmUoZGVzdC5iYWNrZ3JvdW5kUGF0aCwgZGVzdC5hdG1vc3BoZXJlKTtcbiAgICAgIHRoaXMuc2hvd1NjcmVlbignZGVzdGluYXRpb24nKTtcbiAgICAgIHRoaXMucmVuZGVyRGVzdGluYXRpb24oZGVzdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpc0Rlc3RpbmF0aW9uQ29tcGxldGUoZGVzdDogRGVzdGluYXRpb24pOiBib29sZWFuIHtcbiAgICByZXR1cm4gZGVzdC5ob3RzcG90cy5ldmVyeSgoaCkgPT4gdGhpcy5zYXZlLmNvbXBsZXRlZEhvdHNwb3RzLmluY2x1ZGVzKGguaWQpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySHVkKGRlc3Q6IERlc3RpbmF0aW9uKTogdm9pZCB7XG4gICAgdGhpcy5odWREZXN0VGV4dC50ZXh0Q29udGVudCA9IGAke2Rlc3QuaWR9LzYgKCR7ZGVzdC55ZWFyTGFiZWx9KWA7XG4gICAgdGhpcy5odWRBcnRpZmFjdHNUZXh0LnRleHRDb250ZW50ID0gYCR7dGhpcy5zYXZlLmVhcm5lZEFydGlmYWN0cy5sZW5ndGh9LzZgO1xuICAgIHRoaXMuaHVkU2NvcmVUZXh0LnRleHRDb250ZW50ID0gYCR7dGhpcy5zYXZlLnNjb3JlfWA7XG4gICAgdGhpcy5odWREb2NzQ291bnQudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNhdmUuY29sbGVjdGVkRG9jcy5sZW5ndGh9YDtcblxuICAgIHRoaXMuaHVkRXJhUGlwcy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8PSA2OyBpKyspIHtcbiAgICAgIGNvbnN0IHBpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHBpcC5jbGFzc05hbWUgPSAnZXJhLXBpcCc7XG4gICAgICBpZiAodGhpcy5zYXZlLmVhcm5lZEFydGlmYWN0cy5pbmNsdWRlcyhpKSkge1xuICAgICAgICBwaXAuY2xhc3NMaXN0LmFkZCgnZG9uZScpO1xuICAgICAgfVxuICAgICAgaWYgKGkgPT09IGRlc3QuaWQpIHtcbiAgICAgICAgcGlwLmNsYXNzTGlzdC5hZGQoJ2N1cnJlbnQnKTtcbiAgICAgIH1cbiAgICAgIHBpcC50aXRsZSA9IGBEZXN0aW5hdGlvbiAke2l9OiAke2dldERlc3RpbmF0aW9uKGkpLmxvY2F0aW9uVGl0bGV9YDtcbiAgICAgIHRoaXMuaHVkRXJhUGlwcy5hcHBlbmRDaGlsZChwaXApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRGVzdGluYXRpb24oZGVzdDogRGVzdGluYXRpb24pOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlckh1ZChkZXN0KTtcblxuICAgIGNvbnN0IGNvbXBsZXRlZENvdW50ID0gZGVzdC5ob3RzcG90cy5maWx0ZXIoKGgpID0+XG4gICAgICB0aGlzLnNhdmUuY29tcGxldGVkSG90c3BvdHMuaW5jbHVkZXMoaC5pZClcbiAgICApLmxlbmd0aDtcbiAgICBjb25zdCBhbGxEb25lID0gY29tcGxldGVkQ291bnQgPT09IGRlc3QuaG90c3BvdHMubGVuZ3RoO1xuXG4gICAgdGhpcy5ib3R0b21EZXN0VGl0bGUudGV4dENvbnRlbnQgPSBgRXJhICR7ZGVzdC5pZH06ICR7ZGVzdC5sb2NhdGlvblRpdGxlfSBcdTIwMTQgJHtkZXN0LnN1YnRpdGxlfWA7XG4gICAgdGhpcy5ib3R0b21EZXN0U3ViLnRleHRDb250ZW50ID0gYWxsRG9uZVxuICAgICAgPyBgRXJhIGNvbXBsZXRlISBBcnRpZmFjdCBlYXJuZWQ6ICR7ZGVzdC5hcnRpZmFjdE5hbWV9LiBSZWFkeSBmb3IgU3BlZWQgVHJpdmlhIWBcbiAgICAgIDogYCR7ZGVzdC5hcnJpdmFsTmFycmF0aXZlfSAoJHtjb21wbGV0ZWRDb3VudH0vJHtkZXN0LmhvdHNwb3RzLmxlbmd0aH0gZG9uZSlgO1xuXG4gICAgY29uc3QgYmx1bmRlckZpeGVkID0gdGhpcy5zYXZlLmNvcnJlY3RlZEJsdW5kZXJzLmluY2x1ZGVzKGRlc3QuaWQpO1xuICAgIHRoaXMuY2hyb25vQnRuTGFiZWwudGV4dENvbnRlbnQgPSBibHVuZGVyRml4ZWRcbiAgICAgID8gJ0NIUk9OTy05IEZpeGVkIFx1MjcxMydcbiAgICAgIDogJ0ZpeCBDSFJPTk8tOSBHbGl0Y2ghJztcblxuICAgIHRoaXMuYWR2YW5jZUVyYUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhYWxsRG9uZSk7XG4gICAgaWYgKGFsbERvbmUpIHtcbiAgICAgIHRoaXMuYWR2YW5jZUVyYUJ0bi50ZXh0Q29udGVudCA9XG4gICAgICAgIGRlc3QuaWQgPCA2XG4gICAgICAgICAgPyBgU3BlZWQgVHJpdmlhIFx1MjE5MiBFcmEgJHtkZXN0LmlkICsgMX0gXHUyNkExYFxuICAgICAgICAgIDogJ0ZpbmFsIFRyaXZpYSBcdTIxOTIgUmV0dXJuIEhvbWUgXHUyNkExJztcbiAgICB9XG5cbiAgICAvLyBSZW5kZXIgaW50ZXJhY3RpdmUgc2NlbmUgaG90c3BvdHNcbiAgICB0aGlzLmRlc3RTdGFnZS5pbm5lckhUTUwgPSAnJztcbiAgICBkZXN0LmhvdHNwb3RzLmZvckVhY2goKGgpID0+IHtcbiAgICAgIGNvbnN0IGRvbmUgPSB0aGlzLnNhdmUuY29tcGxldGVkSG90c3BvdHMuaW5jbHVkZXMoaC5pZCk7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGhvdHNwb3QtbWFya2VyICR7ZG9uZSA/ICdjb21wbGV0ZWQnIDogJyd9YDtcbiAgICAgIGJ0bi5zdHlsZS5sZWZ0ID0gYCR7aC54UGVyY2VudH0lYDtcbiAgICAgIGJ0bi5zdHlsZS50b3AgPSBgJHtoLnlQZXJjZW50fSVgO1xuICAgICAgYnRuLnNldEF0dHJpYnV0ZSgnZGF0YS1ob3RzcG90LWlkJywgaC5pZCk7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cImhvdHNwb3QtaWNvblwiPiR7ZG9uZSA/ICdcdTI3MTMnIDogaC5pY29ufTwvc3Bhbj5cbiAgICAgICAgPHNwYW4+JHtoLnNob3J0TGFiZWx9PC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgc291bmQudW5sb2NrKCk7XG4gICAgICAgIHRoaXMub3BlbkhvdHNwb3QoZGVzdCwgaCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZGVzdFN0YWdlLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuQ2hyb25vQmx1bmRlck1vZGFsKGRlc3Q6IERlc3RpbmF0aW9uKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVIb3RzcG90SWQgPSBgY2hyb25vX2JsdW5kZXJfJHtkZXN0LmlkfWA7XG4gICAgdGhpcy5lbmNvdW50ZXJUaXRsZS50ZXh0Q29udGVudCA9ICdDSFJPTk8tOSBNZW1vcnkgR2xpdGNoISc7XG4gICAgdGhpcy5lbmNvdW50ZXJTdWIudGV4dENvbnRlbnQgPSBgRml4IHlvdXIgb25ib2FyZCBjb21wdXRlciBpbiAke2Rlc3QubG9jYXRpb25UaXRsZX1gO1xuICAgIHRoaXMuZW5jb3VudGVyTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgY29uc3QgbGVhZE1zID0gc291bmQucGxheUZpZ3VyZUludHJvKCdDSFJPTk8tOScsIGRlc3QuaWQpO1xuICAgIHNvdW5kLnNwZWFrKGRlc3QuY2hyb25vQmx1bmRlci5ibHVuZGVyVGV4dCwgJ0NIUk9OTy05JywgJ2dsaXRjaCcsIE1hdGgubWF4KDgwLCBsZWFkTXMpKTtcblxuICAgIGNvbnN0IGFscmVhZHlGaXhlZCA9IHRoaXMuc2F2ZS5jb3JyZWN0ZWRCbHVuZGVycy5pbmNsdWRlcyhkZXN0LmlkKTtcbiAgICBsZXQgcmVwbHlUZXh0ID0gJyc7XG4gICAgbGV0IHJlcGx5T2sgPSBmYWxzZTtcblxuICAgIGNvbnN0IGRyYXcgPSAoKSA9PiB7XG4gICAgICB0aGlzLmVuY291bnRlckJvZHkuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2hyb25vLXJvd1wiPlxuICAgICAgICAgIDxpbWcgY2xhc3M9XCJjaHJvbm8tYXZhdGFyXCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvY2hyb25vX2JvdC5wbmdcIiBhbHQ9XCJDSFJPTk8tOVwiIHN0eWxlPVwid2lkdGg6NjRweDtoZWlnaHQ6NjRweDtcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3BlZWNoLWJ1YmJsZVwiIHN0eWxlPVwibWFyZ2luOjA7ZmxleDoxO1wiPlxuICAgICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImNvbG9yOiMxNjRlNTI7XCI+Q0hST05PLTk6PC9zdHJvbmc+ICR7ZGVzdC5jaHJvbm9CbHVuZGVyLmJsdW5kZXJUZXh0fVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiY2hyb25vLWhlYXItYnRuXCIgY2xhc3M9XCJyZXBsYXktdm9pY2UtYnRuXCIgdGl0bGU9XCJIZWFyIFZvaWNlIEFnYWluXCI+XHVEODNEXHVERDBBIEhlYXI8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwiY2hhbGxlbmdlLWluc3RydWN0aW9uXCI+JHtkZXN0LmNocm9ub0JsdW5kZXIuY29ycmVjdGlvblByb21wdH08L3A+XG4gICAgICBgO1xuXG4gICAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hyb25vLWhlYXItYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBzb3VuZC5zcGVhayhcbiAgICAgICAgICByZXBseVRleHQgfHwgZGVzdC5jaHJvbm9CbHVuZGVyLmJsdW5kZXJUZXh0LFxuICAgICAgICAgICdDSFJPTk8tOScsXG4gICAgICAgICAgcmVwbHlUZXh0ID8gKHJlcGx5T2sgPyAnaGFwcHknIDogJ29vcHMnKSA6ICdnbGl0Y2gnXG4gICAgICAgICk7XG4gICAgICB9KTtcblxuICAgICAgY29uc3QgbGlzdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbGlzdC5jbGFzc05hbWUgPSAnY2hvaWNlLWxpc3QnO1xuICAgICAgZGVzdC5jaHJvbm9CbHVuZGVyLm9wdGlvbnMuZm9yRWFjaCgob3B0KSA9PiB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2Nob2ljZS1idG4nO1xuICAgICAgICBidG4uZGlzYWJsZWQgPSByZXBseU9rO1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSBvcHQubGFiZWw7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICByZXBseVRleHQgPSBvcHQuY2hyb25vUmVwbHk7XG4gICAgICAgICAgcmVwbHlPayA9IG9wdC5pc0NvcnJlY3Q7XG4gICAgICAgICAgaWYgKG9wdC5pc0NvcnJlY3QpIHtcbiAgICAgICAgICAgIHNvdW5kLnBsYXlDb3JyZWN0KCk7XG4gICAgICAgICAgICBzb3VuZC5zcGVhayhvcHQuY2hyb25vUmVwbHksICdDSFJPTk8tOScsICdoYXBweScsIDgwKTtcbiAgICAgICAgICAgIGlmICghdGhpcy5zYXZlLmNvcnJlY3RlZEJsdW5kZXJzLmluY2x1ZGVzKGRlc3QuaWQpKSB7XG4gICAgICAgICAgICAgIHRoaXMuc2F2ZS5jb3JyZWN0ZWRCbHVuZGVycy5wdXNoKGRlc3QuaWQpO1xuICAgICAgICAgICAgICB0aGlzLnNhdmUuc2NvcmUgKz0gNDA7XG4gICAgICAgICAgICAgIHRoaXMucGVyc2lzdCgpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzb3VuZC5wbGF5SW5jb3JyZWN0KCk7XG4gICAgICAgICAgICBzb3VuZC5zcGVhayhvcHQuY2hyb25vUmVwbHksICdDSFJPTk8tOScsICdvb3BzJywgODApO1xuICAgICAgICAgIH1cbiAgICAgICAgICBkcmF3KCk7XG4gICAgICAgIH0pO1xuICAgICAgICBsaXN0LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZW5jb3VudGVyQm9keS5hcHBlbmRDaGlsZChsaXN0KTtcblxuICAgICAgaWYgKHJlcGx5VGV4dCkge1xuICAgICAgICBjb25zdCBmYiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBmYi5jbGFzc05hbWUgPSBgZmVlZGJhY2stYm94ICR7cmVwbHlPayA/ICdjb3JyZWN0JyA6ICdpbmNvcnJlY3QnfWA7XG4gICAgICAgIGZiLmlubmVySFRNTCA9IGA8c3Ryb25nPkNIUk9OTy05Ojwvc3Ryb25nPiAke3JlcGx5VGV4dH1gO1xuICAgICAgICB0aGlzLmVuY291bnRlckJvZHkuYXBwZW5kQ2hpbGQoZmIpO1xuICAgICAgfSBlbHNlIGlmIChhbHJlYWR5Rml4ZWQpIHtcbiAgICAgICAgY29uc3QgZmIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgZmIuY2xhc3NOYW1lID0gJ2ZlZWRiYWNrLWJveCBjb3JyZWN0JztcbiAgICAgICAgZmIudGV4dENvbnRlbnQgPSAnQWxyZWFkeSBmaXhlZFx1MjAxNHJlcGxheSBhbnl0aW1lISc7XG4gICAgICAgIHRoaXMuZW5jb3VudGVyQm9keS5hcHBlbmRDaGlsZChmYik7XG4gICAgICB9XG5cbiAgICAgIGlmIChyZXBseU9rKSB7XG4gICAgICAgIGNvbnN0IGFjdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgICBhY3QuY2xhc3NOYW1lID0gJ2NoYWxsZW5nZS1hY3Rpb25zJztcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAncHJpbWFyeS1idG4nO1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSAnQmFjayB0byBTY2VuZSBcdTI3MTMnO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5jbG9zZUVuY291bnRlck1vZGFsKCk7XG4gICAgICAgICAgdGhpcy5yZW5kZXJEZXN0aW5hdGlvbihkZXN0KTtcbiAgICAgICAgfSk7XG4gICAgICAgIGFjdC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgICB0aGlzLmVuY291bnRlckJvZHkuYXBwZW5kQ2hpbGQoYWN0KTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgZHJhdygpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Ib3RzcG90KGRlc3Q6IERlc3RpbmF0aW9uLCBob3RzcG90OiBIb3RzcG90KTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVIb3RzcG90SWQgPSBob3RzcG90LmlkO1xuICAgIHRoaXMuZW5jb3VudGVyVGl0bGUudGV4dENvbnRlbnQgPSBob3RzcG90LnRpdGxlO1xuICAgIHRoaXMuZW5jb3VudGVyU3ViLnRleHRDb250ZW50ID0gYCR7aG90c3BvdC5zcGVha2VyTmFtZX0gXHUyMDIyICR7aG90c3BvdC5zcGVha2VyUm9sZX1gO1xuICAgIHRoaXMuZW5jb3VudGVyTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBpZiAoaG90c3BvdC5jaGFsbGVuZ2UudHlwZSAhPT0gJ2RpYWxvZ3VlJykge1xuICAgICAgY29uc3QgbGVhZE1zID0gc291bmQucGxheUZpZ3VyZUludHJvKGhvdHNwb3Quc3BlYWtlck5hbWUsIGRlc3QuaWQpO1xuICAgICAgaWYgKGhvdHNwb3Quc3BlYWtlck5hbWUudG9VcHBlckNhc2UoKS5pbmNsdWRlcygnQ0hST05PLTknKSkge1xuICAgICAgICBzb3VuZC5zcGVhayhcbiAgICAgICAgICBob3RzcG90LmNoYWxsZW5nZS5pbnRybyB8fCBob3RzcG90LnRpdGxlLFxuICAgICAgICAgICdDSFJPTk8tOScsXG4gICAgICAgICAgJ2JyaWVmaW5nJyxcbiAgICAgICAgICBNYXRoLm1heCg4MCwgbGVhZE1zKVxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cblxuICAgIHJlbmRlckNoYWxsZW5nZSh0aGlzLmVuY291bnRlckJvZHksIGhvdHNwb3QuY2hhbGxlbmdlLCB7XG4gICAgICBlcmFJZDogZGVzdC5pZCxcbiAgICAgIG9uU3RpbmdlclBsYXllZDogKCkgPT4gdGhpcy5zeW5jV2luZG93U3RhdGUoKSxcbiAgICAgIG9uU2NvcmVEZWx0YTogKHB0cykgPT4ge1xuICAgICAgICB0aGlzLnNhdmUuc2NvcmUgKz0gcHRzO1xuICAgICAgICB0aGlzLmh1ZFNjb3JlVGV4dC50ZXh0Q29udGVudCA9IGAke3RoaXMuc2F2ZS5zY29yZX1gO1xuICAgICAgfSxcbiAgICAgIG9uQ29tcGxldGU6IChib251cykgPT4ge1xuICAgICAgICBjb25zdCB3YXNBbHJlYWR5RG9uZSA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRIb3RzcG90cy5pbmNsdWRlcyhob3RzcG90LmlkKTtcbiAgICAgICAgaWYgKCF3YXNBbHJlYWR5RG9uZSkge1xuICAgICAgICAgIHRoaXMuc2F2ZS5jb21wbGV0ZWRIb3RzcG90cy5wdXNoKGhvdHNwb3QuaWQpO1xuICAgICAgICAgIHRoaXMuc2F2ZS5zY29yZSArPSBib251cztcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IG5ld2x5Q29sbGVjdGVkOiBEb2NJZFtdID0gW107XG4gICAgICAgIGlmIChob3RzcG90LnVubG9ja3NEb2NzKSB7XG4gICAgICAgICAgZm9yIChjb25zdCBkb2NJZCBvZiBob3RzcG90LnVubG9ja3NEb2NzKSB7XG4gICAgICAgICAgICBpZiAoIXRoaXMuc2F2ZS5jb2xsZWN0ZWREb2NzLmluY2x1ZGVzKGRvY0lkKSkge1xuICAgICAgICAgICAgICB0aGlzLnNhdmUuY29sbGVjdGVkRG9jcy5wdXNoKGRvY0lkKTtcbiAgICAgICAgICAgICAgbmV3bHlDb2xsZWN0ZWQucHVzaChkb2NJZCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgaWYgKG5ld2x5Q29sbGVjdGVkLmxlbmd0aCA+IDApIHtcbiAgICAgICAgICBzb3VuZC5wbGF5RG9jQ29sbGVjdGVkKCk7XG4gICAgICAgICAgY29uc3QgdGl0bGVzID0gbmV3bHlDb2xsZWN0ZWRcbiAgICAgICAgICAgIC5tYXAoKGlkKSA9PiBnZXREb2N1bWVudEJ5SWQoaWQpPy50aXRsZSB8fCBpZClcbiAgICAgICAgICAgIC5qb2luKCcgJiAnKTtcbiAgICAgICAgICB0aGlzLnNob3dUb2FzdChgXHVEODNEXHVEQ0RDIEFkZGVkIHRvIEFyY2hpdmU6ICR7dGl0bGVzfWApO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgZGVzdE5vd0NvbXBsZXRlID0gdGhpcy5pc0Rlc3RpbmF0aW9uQ29tcGxldGUoZGVzdCk7XG4gICAgICAgIGNvbnN0IGVhcm5lZE5vdyA9IGRlc3ROb3dDb21wbGV0ZSAmJiAhdGhpcy5zYXZlLmVhcm5lZEFydGlmYWN0cy5pbmNsdWRlcyhkZXN0LmlkKTtcbiAgICAgICAgaWYgKGVhcm5lZE5vdykge1xuICAgICAgICAgIHRoaXMuc2F2ZS5lYXJuZWRBcnRpZmFjdHMucHVzaChkZXN0LmlkKTtcbiAgICAgICAgICB0aGlzLnNhdmUuc2NvcmUgKz0gMTAwO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5wZXJzaXN0KCk7XG4gICAgICAgIHRoaXMucmVuZGVyRGVzdGluYXRpb24oZGVzdCk7XG5cbiAgICAgICAgaWYgKGVhcm5lZE5vdykge1xuICAgICAgICAgIHRoaXMuc2hvd0FydGlmYWN0TW9kYWwoZGVzdCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5jbG9zZUVuY291bnRlck1vZGFsKCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93QXJ0aWZhY3RNb2RhbChkZXN0OiBEZXN0aW5hdGlvbik6IHZvaWQge1xuICAgIHNvdW5kLnBsYXlBcnRpZmFjdEZhbmZhcmUoKTtcbiAgICBzb3VuZC5zcGVhayhcbiAgICAgIGBBcnRpZmFjdCBlYXJuZWQ6ICR7ZGVzdC5hcnRpZmFjdE5hbWV9ISAke2Rlc3QucGFzc3dvcmRDbHVlUmVmbGVjdGlvbn1gLFxuICAgICAgJ0NIUk9OTy05JyxcbiAgICAgICdjbHVlJyxcbiAgICAgIDM4MFxuICAgICk7XG4gICAgdGhpcy5hY3RpdmVIb3RzcG90SWQgPSBgYXJ0aWZhY3RfJHtkZXN0LmlkfWA7XG4gICAgdGhpcy5lbmNvdW50ZXJUaXRsZS50ZXh0Q29udGVudCA9IGBBcnRpZmFjdCAke2Rlc3QuaWR9IG9mIDYgRWFybmVkIWA7XG4gICAgdGhpcy5lbmNvdW50ZXJTdWIudGV4dENvbnRlbnQgPSBgJHtkZXN0LmxvY2F0aW9uVGl0bGV9IENvbXBsZXRlYDtcbiAgICB0aGlzLmVuY291bnRlck1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgbmV4dExhYmVsID1cbiAgICAgIGRlc3QuaWQgPCA2XG4gICAgICAgID8gYFBsYXkgU3BlZWQgVHJpdmlhIFx1MjE5MiBFcmEgJHtkZXN0LmlkICsgMX0gXHUyNkExYFxuICAgICAgICA6ICdQbGF5IEZpbmFsIFRyaXZpYSBcdTIxOTIgUmV0dXJuIEhvbWUgXHUyNkExJztcblxuICAgIHRoaXMuZW5jb3VudGVyQm9keS5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiYXJ0aWZhY3QtY2VsZWJyYXRpb25cIj5cbiAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy9hcnRpZmFjdF9zZWFsLnBuZ1wiIGFsdD1cIiR7ZGVzdC5hcnRpZmFjdE5hbWV9XCI+XG4gICAgICAgIDxoMyBzdHlsZT1cIm1hcmdpbjowIDAgNnB4IDA7Zm9udC1zaXplOjI0cHg7Y29sb3I6IzVjMzQxMDtcIj4ke2Rlc3QuYXJ0aWZhY3ROYW1lfTwvaDM+XG4gICAgICAgIDxwIHN0eWxlPVwibWFyZ2luOjAgMCAxMHB4IDA7Zm9udC1zaXplOjE1LjVweDtcIj4ke2Rlc3QuYXJ0aWZhY3REZXNjcmlwdGlvbn08L3A+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjbHVlLXdvcmQtcGlsbFwiPlBhc3N3b3JkIENsdWU6ICR7ZGVzdC5wYXNzd29yZENsdWVXb3JkfTwvZGl2PlxuICAgICAgICA8cCBzdHlsZT1cImZvbnQtc2l6ZToxNC41cHg7Y29sb3I6IzVhNDYzMzttYXgtd2lkdGg6NTQwcHg7bWFyZ2luOjAgYXV0byAxNnB4IGF1dG87XCI+XG4gICAgICAgICAgJHtkZXN0LnBhc3N3b3JkQ2x1ZVJlZmxlY3Rpb259XG4gICAgICAgIDwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNoYWxsZW5nZS1hY3Rpb25zXCIgc3R5bGU9XCJqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyO1wiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGlkPVwiYXJ0aWZhY3Qtc3RheS1idG5cIiBjbGFzcz1cInNlY29uZGFyeS1idG5cIj5TdGF5IGluIFNjZW5lPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgaWQ9XCJhcnRpZmFjdC1hZHZhbmNlLWJ0blwiIGNsYXNzPVwicHJpbWFyeS1idG5cIj4ke25leHRMYWJlbH08L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FydGlmYWN0LXN0YXktYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlRW5jb3VudGVyTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcnRpZmFjdC1hZHZhbmNlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZUVuY291bnRlck1vZGFsKCk7XG4gICAgICB0aGlzLnN0YXJ0VHJpdmlhVHJhbnNpdGlvbihkZXN0LmlkKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlRW5jb3VudGVyTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVIb3RzcG90SWQgPSBudWxsO1xuICAgIHRoaXMuZW5jb3VudGVyTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgc291bmQuc3RvcFNwZWVjaCgpO1xuICAgIHNvdW5kLnN0b3BGaWd1cmVJbnRybygpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5GaW5hbENoYWxsZW5nZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNsb3NlRW5jb3VudGVyTW9kYWwoKTtcbiAgICBpZiAodGhpcy53b3JsZE1hcC5nZXRJc09wZW4oKSkgdGhpcy53b3JsZE1hcC5jbG9zZSgpO1xuICAgIHRoaXMuc2hvd1NjcmVlbignZmluYWxfY2hhbGxlbmdlJyk7XG4gICAgdGhpcy5yZW5kZXJIdWQoZ2V0RGVzdGluYXRpb24oNikpO1xuICAgIHNvdW5kLnNwZWFrKFxuICAgICAgJ0FsbCBzaXggZXJhcyBjb25xdWVyZWQhIFR5cGUgeW91ciBmaXZlIGNsdWUgd29yZHMgaW4gb3JkZXIgdG8gaGVhZCBob21lIScsXG4gICAgICAnQ0hST05PLTknLFxuICAgICAgJ2NsdWUnLFxuICAgICAgMTIwXG4gICAgKTtcblxuICAgIGNvbnN0IHN0cmlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbmFsLWNsdWUtc3RyaXAnKSE7XG4gICAgc3RyaXAuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3Qgd29yZHMgPSBbJ1dFJywgJ1RIRScsICdQRU9QTEUnLCAnU1RBTkQnLCAnVU5JVEVEJ107XG4gICAgd29yZHMuZm9yRWFjaCgodywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBjaGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgY2hpcC5jbGFzc05hbWUgPSAnY2x1ZS1jaGlwJztcbiAgICAgIGNoaXAudGV4dENvbnRlbnQgPSBgQXJ0aWZhY3QgJHtpZHggKyAxfTogJHt3fWA7XG4gICAgICBzdHJpcC5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGlucHV0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbmFsLXBhc3N3b3JkLWlucHV0JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICBjb25zdCBmYiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYXNzd29yZC1mZWVkYmFjaycpITtcbiAgICBpbnB1dC52YWx1ZSA9ICcnO1xuICAgIGZiLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGlucHV0LmZvY3VzKCk7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrRmluYWxQYXNzd29yZCgpOiB2b2lkIHtcbiAgICBjb25zdCBpbnB1dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaW5hbC1wYXNzd29yZC1pbnB1dCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgY29uc3QgZmIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGFzc3dvcmQtZmVlZGJhY2snKSE7XG4gICAgY29uc3QgY2xlYW5lZCA9IGlucHV0LnZhbHVlXG4gICAgICAudHJpbSgpXG4gICAgICAucmVwbGFjZSgvXFxzKy9nLCAnICcpXG4gICAgICAudG9VcHBlckNhc2UoKTtcblxuICAgIGlmIChjbGVhbmVkID09PSBGSU5BTF9QQVNTV09SRCkge1xuICAgICAgc291bmQucGxheVZpY3RvcnkoKTtcbiAgICAgIHNvdW5kLnNwZWFrKFxuICAgICAgICAnV2UgdGhlIFBlb3BsZSBTdGFuZCBVbml0ZWQhIFBhc3N3b3JkIHVubG9ja2VkISBXZWxjb21lIGhvbWUsIHRpbWUgdHJhdmVsZXIhJyxcbiAgICAgICAgJ0NIUk9OTy05JyxcbiAgICAgICAgJ2hhcHB5JyxcbiAgICAgICAgNDIwXG4gICAgICApO1xuICAgICAgdGhpcy5zYXZlLmdhbWVDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5zYXZlLnNjb3JlICs9IDI1MDtcbiAgICAgIHRoaXMucGVyc2lzdCgpO1xuICAgICAgdGhpcy5zaG93RW5kaW5nKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNvdW5kLnBsYXlJbmNvcnJlY3QoKTtcbiAgICAgIGNvbnN0IGhpbnQgPVxuICAgICAgICAnTm90IHF1aXRlISBQdXQgeW91ciBmaXZlIGFydGlmYWN0IGNsdWUgd29yZHMgaW4gb3JkZXI6IFdFIFRIRSBQRU9QTEUgU1RBTkQgVU5JVEVELic7XG4gICAgICBzb3VuZC5zcGVhayhoaW50LCAnQ0hST05PLTknLCAnb29wcycsIDEwMCk7XG4gICAgICBmYi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nLCAnY29ycmVjdCcpO1xuICAgICAgZmIuY2xhc3NMaXN0LmFkZCgnaW5jb3JyZWN0Jyk7XG4gICAgICBmYi50ZXh0Q29udGVudCA9IGBDSFJPTk8tOTogXCIke2hpbnR9XCJgO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0VuZGluZygpOiB2b2lkIHtcbiAgICB0aGlzLnNob3dTY3JlZW4oJ2VuZGluZycpO1xuICAgIGNvbnN0IHN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZGluZy1zdGF0cycpITtcbiAgICBzdGF0cy50ZXh0Q29udGVudCA9IGBGaW5hbCBTY29yZTogJHt0aGlzLnNhdmUuc2NvcmV9IFx1MjAyMiBBcnRpZmFjdHM6ICR7dGhpcy5zYXZlLmVhcm5lZEFydGlmYWN0cy5sZW5ndGh9LzYgXHUyMDIyIEFyY2hpdmUgRG9jczogJHt0aGlzLnNhdmUuY29sbGVjdGVkRG9jcy5sZW5ndGh9LyR7SElTVE9SSUNBTF9ET0NVTUVOVFMubGVuZ3RofWA7XG4gIH1cblxuICBwcml2YXRlIGhpZGVUb2FzdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgPSBudWxsO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobXNnOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0QmFubmVyLnRleHRDb250ZW50ID0gbXNnO1xuICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gbnVsbDtcbiAgICB9LCAzNDAwKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1dpbmRvd1N0YXRlKCk6IHZvaWQge1xuICAgIGlmICghd2luZG93LmdhbWUpIHJldHVybjtcbiAgICBjb25zdCBtYXBwZWRTY3JlZW4gPVxuICAgICAgdGhpcy5zY3JlZW4gPT09ICd0aXRsZSdcbiAgICAgICAgPyAndGl0bGUnXG4gICAgICAgIDogdGhpcy5zY3JlZW4gPT09ICdlbmRpbmcnXG4gICAgICAgID8gJ2dhbWVvdmVyJ1xuICAgICAgICA6ICdwbGF5aW5nJztcblxuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjcmVlbiA9IG1hcHBlZFNjcmVlbjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY29yZSA9IHRoaXMuc2F2ZS5zY29yZTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5kZXN0aW5hdGlvbiA9IHRoaXMuc2F2ZS5jdXJyZW50RGVzdGluYXRpb247XG4gICAgd2luZG93LmdhbWUuc3RhdGUuYXJ0aWZhY3RzID0gdGhpcy5zYXZlLmVhcm5lZEFydGlmYWN0cy5sZW5ndGg7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuY29sbGVjdGVkRG9jcyA9IHRoaXMuc2F2ZS5jb2xsZWN0ZWREb2NzLmxlbmd0aDtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5hY3RpdmVIb3RzcG90ID0gdGhpcy5hY3RpdmVIb3RzcG90SWQ7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuYXJjaGl2ZU9wZW4gPSB0aGlzLmFyY2hpdmUuZ2V0SXNPcGVuKCk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUubWFwT3BlbiA9IHRoaXMud29ybGRNYXAuZ2V0SXNPcGVuKCk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUudm9pY2VFbmFibGVkID0gc291bmQuaXNWb2ljZUVuYWJsZWQoKTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS50cml2aWFBY3RpdmUgPSB0aGlzLnRyaXZpYUJsaXR6LmlzQWN0aXZlKCk7XG4gICAgd2luZG93LmdhbWUuc3RhdGUubGFzdEZpZ3VyZVN0aW5nZXIgPSBzb3VuZC5nZXRMYXN0RmlndXJlU3RpbmdlcigpO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmNvbmZldHRpQWN0aXZlID0gY29uZmV0dGkuaXNBY3RpdmUoKTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5wbGF5ZXIgPSB7XG4gICAgICBkZXN0aW5hdGlvbjogdGhpcy5zYXZlLmN1cnJlbnREZXN0aW5hdGlvbixcbiAgICAgIGFydGlmYWN0czogdGhpcy5zYXZlLmVhcm5lZEFydGlmYWN0cy5sZW5ndGgsXG4gICAgICBkb2NzOiB0aGlzLnNhdmUuY29sbGVjdGVkRG9jcy5sZW5ndGgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZXhwb3NlV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHtcbiAgICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgICBzY29yZTogMCxcbiAgICAgICAgbGl2ZXM6IDEsXG4gICAgICAgIHBsYXllcjogeyBkZXN0aW5hdGlvbjogMSwgYXJ0aWZhY3RzOiAwLCBkb2NzOiAwIH0sXG4gICAgICAgIGRlc3RpbmF0aW9uOiAxLFxuICAgICAgICBhcnRpZmFjdHM6IDAsXG4gICAgICAgIGNvbGxlY3RlZERvY3M6IDAsXG4gICAgICAgIGFjdGl2ZUhvdHNwb3Q6IG51bGwsXG4gICAgICAgIGFyY2hpdmVPcGVuOiBmYWxzZSxcbiAgICAgICAgbWFwT3BlbjogZmFsc2UsXG4gICAgICAgIHZvaWNlRW5hYmxlZDogdHJ1ZSxcbiAgICAgICAgdHJpdmlhQWN0aXZlOiBmYWxzZSxcbiAgICAgICAgbGFzdEZpZ3VyZVN0aW5nZXI6IG51bGwsXG4gICAgICAgIGNvbmZldHRpQWN0aXZlOiBmYWxzZSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiAzMCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5jYW52YXMuc3RlcChkdCk7XG4gICAgICAgICAgaWYgKGNvbmZldHRpLmlzQWN0aXZlKCkpIHtcbiAgICAgICAgICAgIGNvbmZldHRpLnN0ZXAoZHQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB0aGlzLmNhbnZhcy5wYXVzZSgpLFxuICAgICAgcmVzdW1lOiAoKSA9PiB0aGlzLmNhbnZhcy5yZXN1bWUoKSxcbiAgICAgIGp1bXBUb0Rlc3RpbmF0aW9uOiAoZGVzdElkOiBudW1iZXIpID0+IHtcbiAgICAgICAgdGhpcy5lbnRlckRlc3RpbmF0aW9uKGRlc3RJZCwgZmFsc2UpO1xuICAgICAgfSxcbiAgICAgIG9wZW5GaW5hbENoYWxsZW5nZTogKCkgPT4ge1xuICAgICAgICB0aGlzLm9wZW5GaW5hbENoYWxsZW5nZSgpO1xuICAgICAgfSxcbiAgICAgIG9wZW5Xb3JsZE1hcDogKCkgPT4ge1xuICAgICAgICB0aGlzLndvcmxkTWFwLm9wZW4odGhpcy5zYXZlKTtcbiAgICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBvcGVuVHJpdmlhQmxpdHo6IChkZXN0SWQ6IG51bWJlcikgPT4ge1xuICAgICAgICB0aGlzLnN0YXJ0VHJpdmlhVHJhbnNpdGlvbihkZXN0SWQpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICBuZXcgUm9hZFRvQ29uc3RpdHV0aW9uR2FtZSgpO1xufSk7XG4iXSwKICAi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RUFBRSxTQUFTLE9BQU8sS0FDbEIsRUFBRSxTQUFTLFNBQVMsS0FDcEIsRUFBRSxTQUFTLFVBQVUsS0FDckIsRUFBRSxTQUFTLFVBQVUsS0FDckIsRUFBRSxTQUFTLFNBQVMsR0FDcEI7QUFDQSxhQUFPLEVBQUUsT0FBTyxHQUFLLE1BQU0sR0FBSyxjQUFjLFNBQVMsUUFBUSxPQUFPO0FBQUEsSUFDeEU7QUFDQSxXQUFPLEVBQUUsT0FBTyxHQUFLLE1BQU0sR0FBSyxjQUFjLFNBQVMsUUFBUSxVQUFVO0FBQUEsRUFDM0U7QUFFQSxNQUFNLHVCQUF1QjtBQUFBLElBQzNCO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsRUFDRjtBQUVBLE1BQU0seUJBQXlCO0FBQUEsSUFDN0I7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxFQUNGO0FBRUEsTUFBTSxtQkFBbUI7QUFBQSxJQUN2QjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNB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STtBQUFBLE1BQ0osWUFBWTtBQUFBLE1BQ1osV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLE1BQ1osU0FBUztBQUFBLElBQ1g7QUFBQSxJQUNBO0FBQUEsTUFDRSxRQUFRO0FBQUEsTUFDUixJQUFJO0FBQUEsTUFDSixJQUFJO0FBQUEsTUFDSixZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixTQUFTO0FBQUEsSUFDWDtBQUFBLEVBQ0Y7QUFHQSxNQUFNLHFCQUF5QztBQUFBLElBQzdDLENBQUMsR0FBSyxJQUFJO0FBQUEsSUFDVixDQUFDLE1BQU0sSUFBSTtBQUFBLElBQ1gsQ0FBQyxNQUFNLElBQUk7QUFBQSxJQUNYLENBQUMsTUFBTSxJQUFJO0FBQUEsSUFDWCxDQUFDLE1BQU0sSUFBSTtBQUFBLElBQ1gsQ0FBQyxLQUFNLElBQUk7QUFBQSxJQUNYLENBQUMsTUFBTSxHQUFJO0FBQUEsSUFDWCxDQUFDLE1BQU0sSUFBSTtBQUFBLElBQ1gsQ0FBQyxNQUFNLElBQUk7QUFBQSxJQUNYLENBQUMsTUFBTSxJQUFJO0FBQUEsSUFDWCxDQUFDLEtBQU0sR0FBSTtBQUFBLElBQ1gsQ0FBQyxNQUFNLElBQUk7QUFBQSxJQUNYLENBQUMsR0FBSyxJQUFJO0FBQUEsRUFDWjtBQUVBLE1BQU0scUJBQXlDO0FBQUEsSUFDN0MsQ0FBQyxNQUFNLElBQUk7QUFBQSxJQUNYLENBQUMsTUFBTSxJQUFJO0FBQUEsSUFDWCxDQUFDLE1BQU0sR0FBSTtBQUFBLElBQ1gsQ0FBQyxNQUFNLElBQUk7QUFBQSxJQUNYLENBQUMsTUFBTSxJQUFJO0FBQUEsSUFDWCxDQUFDLE1BQU0sSUFBSTtBQUFBLElBQ1gsQ0FBQyxNQUFNLElBQUk7QUFBQSxJQUNYLENBQUMsTUFBTSxJQUFJO0FBQUEsSUFDWCxDQUFDLE1BQU0sSUFBSTtBQUFBLElBQ1gsQ0FBQyxNQUFNLElBQUk7QUFBQSxFQUNiO0FBRUEsTUFBTSxlQUFtQztBQUFBLElBQ3ZDLENBQUMsTUFBTSxJQUFJO0FBQUEsSUFDWCxDQUFDLE1BQU0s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O0FBQzNELGFBQU8sS0FBSyxNQUFNLG9CQUFvQixNQUFNLHFCQUFxQjtBQUNqRSxhQUFPLEtBQUssTUFBTSxpQkFBaUIsU0FBUyxTQUFTO0FBQ3JELGFBQU8sS0FBSyxNQUFNLFNBQVM7QUFBQSxRQUN6QixhQUFhLEtBQUssS0FBSztBQUFBLFFBQ3ZCLFdBQVcsS0FBSyxLQUFLLGdCQUFnQjtBQUFBLFFBQ3JDLE1BQU0sS0FBSyxLQUFLLGNBQWM7QUFBQSxNQUNoQztBQUFBLElBQ0Y7QUFBQSxJQUVRLHFCQUEyQjtBQUNqQyxhQUFPLE9BQU87QUFBQSxRQUNaLE9BQU87QUFBQSxVQUNMLFFBQVE7QUFBQSxVQUNSLE9BQU87QUFBQSxVQUNQLE9BQU87QUFBQSxVQUNQLFFBQVEsRUFBRSxhQUFhLEdBQUcsV0FBVyxHQUFHLE1BQU0sRUFBRTtBQUFBLFVBQ2hELGFBQWE7QUFBQSxVQUNiLFdBQVc7QUFBQSxVQUNYLGVBQWU7QUFBQSxVQUNmLGVBQWU7QUFBQSxVQUNmLGFBQWE7QUFBQSxVQUNiLFNBQVM7QUFBQSxVQUNULGNBQWM7QUFBQSxVQUNkLGNBQWM7QUFBQSxVQUNkLG1CQUFtQjtBQUFBLFVBQ25CLGdCQUFnQjtBQUFBLFFBQ2xCO0FBQUEsUUFDQSxLQUFLLENBQUMsWUFBb0I7QUFDeEIsZ0JBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsZ0JBQU0sS0FBSyxVQUFVO0FBQ3JCLG1CQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixpQkFBSyxPQUFPLEtBQUssRUFBRTtBQUNuQixnQkFBSSxTQUFTLFNBQVMsR0FBRztBQUN2Qix1QkFBUyxLQUFLLEVBQUU7QUFBQSxZQUNsQjtBQUFBLFVBQ0Y7QUFDQSxlQUFLLGdCQUFnQjtBQUFBLFFBQ3ZCO0FBQUEsUUFDQSxPQUFPLE1BQU0sS0FBSyxPQUFPLE1BQU07QUFBQSxRQUMvQixRQUFRLE1BQU0sS0FBSyxPQUFPLE9BQU87QUFBQSxRQUNqQyxtQkFBbUIsQ0FBQyxXQUFtQjtBQUNyQyxlQUFLLGlCQUFpQixRQUFRLEtBQUs7QUFBQSxRQUNyQztBQUFBLFFBQ0Esb0JBQW9CLE1BQU07QUFDeEIsZUFBSyxtQkFBbUI7QUFBQSxRQUMxQjtBQUFBLFFBQ0EsY0FBYyxNQUFNO0FBQ2xCLGVBQUssU0FBUyxLQUFLLEtBQUssSUFBSTtBQUM1QixlQUFLLGdCQUFnQjtBQUFBLFFBQ3ZCO0FBQUEsUUFDQSxpQkFBaUIsQ0FBQyxXQUFtQjtBQUNuQyxlQUFLLHNCQUFzQixNQUFNO0FBQUEsUUFDbkM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxTQUFPLGlCQUFpQixvQkFBb0IsTUFBTTtBQUNoRCxRQUFJLHVCQUF1QjtBQUFBLEVBQzdCLENBQUM7IiwKICAibmFtZXMiOiBbInVubG9ja2VkIl0KfQo=
