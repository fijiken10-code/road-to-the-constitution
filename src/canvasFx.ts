type Atmosphere = 'timemachine' | 'medieval' | 'harbor' | 'candlelight' | 'dusk' | 'sunbeams' | 'dawn';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  hue: string;
}

export class SceneCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private currentImg: HTMLImageElement | null = null;
  private nextImg: HTMLImageElement | null = null;
  private fadeProgress = 1;
  private imageCache = new Map<string, HTMLImageElement>();
  private atmosphere: Atmosphere = 'timemachine';
  private particles: Particle[] = [];
  private time = 0;
  private warpIntensity = 0;
  private targetWarp = 0;
  private paused = false;
  private rafId: number | null = null;
  private lastTs = 0;
  private resizeHandler: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;

    this.resizeHandler = () => this.resize();
    window.addEventListener('resize', this.resizeHandler);
    this.resize();
    this.initParticles();
    this.startLoop();
  }

  public preload(paths: string[]): void {
    for (const path of paths) {
      if (!this.imageCache.has(path)) {
        const img = new Image();
        img.src = path;
        this.imageCache.set(path, img);
      }
    }
  }

  public setScene(bgPath: string, atmosphere: Atmosphere): void {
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

  public setWarp(active: boolean): void {
    this.targetWarp = active ? 1 : 0;
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    this.paused = false;
    this.lastTs = performance.now();
  }

  public step(dt: number): void {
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

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private initParticles(): void {
    const count = 34;
    this.particles = [];
    const palette: Record<Atmosphere, string[]> = {
      timemachine: ['rgba(94, 234, 212, ', 'rgba(245, 197, 99, '],
      medieval: ['rgba(251, 211, 141, ', 'rgba(226, 232, 240, '],
      harbor: ['rgba(253, 230, 138, ', 'rgba(186, 230, 253, '],
      candlelight: ['rgba(251, 191, 36, ', 'rgba(253, 186, 116, '],
      dusk: ['rgba(249, 115, 22, ', 'rgba(251, 191, 36, '],
      sunbeams: ['rgba(254, 240, 138, ', 'rgba(253, 230, 138, '],
      dawn: ['rgba(254, 215, 170, ', 'rgba(253, 224, 71, '],
    };
    const colors = palette[this.atmosphere] || palette.timemachine;

    for (let i = 0; i < count; i++) {
      const isAutumn = this.atmosphere === 'dusk';
      this.particles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.35) * (isAutumn ? 28 : 14),
        vy: isAutumn ? 14 + Math.random() * 18 : -6 - Math.random() * 14,
        size: isAutumn ? 2.5 + Math.random() * 3.5 : 1.5 + Math.random() * 2.8,
        alpha: 0.25 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        hue: colors[i % colors.length],
      });
    }
  }

  private drawCoverImage(img: HTMLImageElement, alpha: number): void {
    if (!img.complete || img.naturalWidth === 0) return;
    const ctx = this.ctx;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const viewRatio = this.width / this.height;
    const zoom = 1.04 + Math.sin(this.time * 0.22) * 0.015;
    const driftX = Math.sin(this.time * 0.17) * 10;
    const driftY = Math.cos(this.time * 0.13) * 6;

    let drawW: number;
    let drawH: number;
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

  private render(): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#130e0a';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.currentImg) {
      this.drawCoverImage(this.currentImg, 1);
    }
    if (this.nextImg && this.fadeProgress < 1) {
      this.drawCoverImage(this.nextImg, this.fadeProgress);
    }

    // Warm painterly vignette for HUD & hotspot contrast
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.48,
      Math.min(this.width, this.height) * 0.2,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.78
    );
    grad.addColorStop(0, 'rgba(18, 12, 8, 0.06)');
    grad.addColorStop(1, 'rgba(12, 8, 5, 0.58)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle atmospheric particles
    for (const p of this.particles) {
      const pulse = 0.55 + 0.45 * Math.sin(p.phase);
      ctx.beginPath();
      ctx.fillStyle = `${p.hue}${(p.alpha * pulse).toFixed(3)})`;
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chronal Time-Warp Vortex when jumping between centuries
    if (this.warpIntensity > 0.02) {
      ctx.save();
      ctx.fillStyle = `rgba(8, 18, 26, ${(this.warpIntensity * 0.76).toFixed(3)})`;
      ctx.fillRect(0, 0, this.width, this.height);

      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const maxR = Math.hypot(cx, cy);
      for (let i = 0; i < 8; i++) {
        const ringPhase = ((this.time * 1.4 + i / 8) % 1);
        const radius = ringPhase * maxR;
        const alpha = (1 - ringPhase) * 0.65 * this.warpIntensity;
        ctx.beginPath();
        ctx.strokeStyle = i % 2 === 0
          ? `rgba(79, 209, 197, ${alpha.toFixed(3)})`
          : `rgba(246, 196, 83, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2 + (1 - ringPhase) * 5;
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private startLoop(): void {
    this.lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      if (!this.paused) {
        this.step(dt);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    window.removeEventListener('resize', this.resizeHandler);
  }
}
