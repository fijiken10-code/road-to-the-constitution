interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  swayPhase: number;
  swaySpeed: number;
  shape: 'rect' | 'ribbon' | 'diamond';
  life: number;
  maxLife: number;
}

const CONFETTI_COLORS = [
  '#f2cb72', // Brass bright
  '#d4a448', // Brass gold
  '#4fd1c5', // Chrono teal
  '#fffaf0', // Parchment cream
  '#e05252', // Liberty crimson
  '#4c9aff', // Colonial blue
  '#48bb78', // Emerald
];

export class ConfettiOverlay {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private pieces: ConfettiPiece[] = [];
  private rafId: number | null = null;
  private lastTime = 0;
  private width = 0;
  private height = 0;
  private resizeHandler: () => void;

  constructor() {
    const existing = document.getElementById('confetti-canvas') as HTMLCanvasElement | null;
    if (existing) {
      this.canvas = existing;
    } else {
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'confetti-canvas';
      this.canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(this.canvas);
    }
    this.ctx = this.canvas.getContext('2d')!;
    this.resizeHandler = () => this.resize();
    window.addEventListener('resize', this.resizeHandler, { passive: true });
    this.resize();
  }

  private resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public isActive(): boolean {
    return this.pieces.length > 0;
  }

  public burst(intensity: 'normal' | 'perfect' = 'normal'): void {
    this.resize();
    const count = intensity === 'perfect' ? 150 : 105;
    const w = this.width || 1280;
    const h = this.height || 720;

    // Three burst origins: left cannon, right cannon, and upper-center shower
    const origins = [
      { x: w * 0.16, y: h * 0.62, angleMin: -1.28, angleMax: -0.52, speedMin: 460, speedMax: 840 },
      { x: w * 0.84, y: h * 0.62, angleMin: -2.62, angleMax: -1.86, speedMin: 460, speedMax: 840 },
      { x: w * 0.5, y: h * 0.28, angleMin: -Math.PI, angleMax: 0, speedMin: 180, speedMax: 460 },
    ];

    const shapes: ConfettiPiece['shape'][] = ['rect', 'ribbon', 'diamond'];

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
        w: shape === 'ribbon' ? 5 + Math.random() * 4 : 7 + Math.random() * 6,
        h: shape === 'ribbon' ? 14 + Math.random() * 10 : 7 + Math.random() * 6,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        tilt: Math.random() * Math.PI * 2,
        vTilt: 5 + Math.random() * 7,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 2.5 + Math.random() * 3.5,
        shape,
        life: 0,
        maxLife: 2.4 + Math.random() * 1.4,
      });
    }

    if (this.rafId === null) {
      this.lastTime = performance.now();
      this.rafId = window.requestAnimationFrame((t) => this.loop(t));
    }
  }

  public stop(): void {
    this.pieces = [];
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.step(dt);

    if (this.pieces.length > 0) {
      this.rafId = window.requestAnimationFrame((t) => this.loop(t));
    } else {
      this.rafId = null;
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  public step(dt: number): void {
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
      const alpha =
        p.life < fadeStart
          ? 1
          : Math.max(0, 1 - (p.life - fadeStart) / (p.maxLife - fadeStart));

      const scaleY = Math.max(0.2, Math.abs(Math.cos(p.tilt)));

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.scale(1, scaleY);
      ctx.fillStyle = p.color;

      if (p.shape === 'diamond') {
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
}

export const confetti = new ConfettiOverlay();
