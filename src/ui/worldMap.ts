import { DESTINATIONS } from '../data/destinations';
import type { SaveState } from '../types';
import { sound } from '../audio';

interface MapNodeDef {
  destId: number;
  nx: number; // normalized 0..1 x
  ny: number; // normalized 0..1 y
  shortPlace: string;
  shortYear: string;
  labelAlign: 'left' | 'right' | 'center';
  labelDy: number;
}

const MAP_NODES: MapNodeDef[] = [
  {
    destId: 1,
    nx: 0.82,
    ny: 0.36,
    shortPlace: 'England',
    shortYear: '1215',
    labelAlign: 'center',
    labelDy: -26,
  },
  {
    destId: 2,
    nx: 0.22,
    ny: 0.75,
    shortPlace: 'Jamestown & London',
    shortYear: '1606–1612',
    labelAlign: 'left',
    labelDy: 24,
  },
  {
    destId: 3,
    nx: 0.36,
    ny: 0.62,
    shortPlace: 'Virginia & Phila.',
    shortYear: '1776',
    labelAlign: 'left',
    labelDy: 24,
  },
  {
    destId: 4,
    nx: 0.17,
    ny: 0.44,
    shortPlace: 'United States',
    shortYear: '1781–1786',
    labelAlign: 'center',
    labelDy: -26,
  },
  {
    destId: 5,
    nx: 0.35,
    ny: 0.42,
    shortPlace: 'Philadelphia',
    shortYear: '1787–1788',
    labelAlign: 'center',
    labelDy: -26,
  },
  {
    destId: 6,
    nx: 0.48,
    ny: 0.24,
    shortPlace: 'United States',
    shortYear: '1789–1791',
    labelAlign: 'center',
    labelDy: -24,
  },
];

// Stylized landmass polygons in normalized map coordinates (0..1)
const NORTH_AMERICA_POLY: [number, number][] = [
  [0.0, 0.08],
  [0.52, 0.08],
  [0.54, 0.16],
  [0.51, 0.25],
  [0.45, 0.33],
  [0.40, 0.42],
  [0.37, 0.50],
  [0.33, 0.59],
  [0.29, 0.68],
  [0.24, 0.79],
  [0.20, 0.90],
  [0.14, 0.95],
  [0.0, 0.95],
];

const GREAT_BRITAIN_POLY: [number, number][] = [
  [0.77, 0.13],
  [0.83, 0.12],
  [0.86, 0.20],
  [0.89, 0.29],
  [0.91, 0.38],
  [0.86, 0.44],
  [0.78, 0.45],
  [0.75, 0.39],
  [0.78, 0.31],
  [0.74, 0.22],
];

const IRELAND_POLY: [number, number][] = [
  [0.68, 0.25],
  [0.73, 0.24],
  [0.74, 0.33],
  [0.70, 0.37],
  [0.66, 0.32],
];

const EUROPE_EDGE_POLY: [number, number][] = [
  [0.93, 0.44],
  [1.0, 0.40],
  [1.0, 0.88],
  [0.89, 0.85],
  [0.87, 0.72],
  [0.91, 0.58],
];

function quadPoint(
  p0: { x: number; y: number },
  cp: { x: number; y: number },
  p1: { x: number; y: number },
  t: number
): { x: number; y: number } {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * cp.x + t * t * p1.x,
    y: mt * mt * p0.y + 2 * mt * t * cp.y + t * t * p1.y,
  };
}

function getControlPoint(
  a: { x: number; y: number },
  b: { x: number; y: number },
  legIdx: number
): { x: number; y: number } {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  if (legIdx === 0) {
    // Sweeping transatlantic voyage arc from 1215 England to 1606-1612 Jamestown
    return { x: mx + 10, y: my - 88 };
  }
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const curve = legIdx % 2 === 1 ? -0.26 : 0.24;
  return {
    x: mx - dy * curve,
    y: my + dx * curve,
  };
}

export class WorldMapModal {
  private overlay: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private timelineEl: HTMLElement;
  private detailEl: HTMLElement;
  private statusBadgeEl: HTMLElement;
  private isOpen = false;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private routeReveal = 0;
  private selectedDestId = 1;
  private saveSnapshot: SaveState | null = null;
  private onCloseCb?: () => void;
  private onTravelCb?: (destId: number) => void;

  constructor(options: { onClose?: () => void; onTravel?: (destId: number) => void }) {
    this.onCloseCb = options.onClose;
    this.onTravelCb = options.onTravel;
    this.overlay = document.getElementById('world-map-modal')!;
    this.canvas = document.getElementById('world-map-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.timelineEl = document.getElementById('world-map-timeline')!;
    this.detailEl = document.getElementById('world-map-detail')!;
    this.statusBadgeEl = document.getElementById('world-map-status')!;

    document.getElementById('world-map-close-btn')?.addEventListener('click', () => {
      sound.playClick();
      this.close();
    });

    document.getElementById('world-map-replay-btn')?.addEventListener('click', () => {
      sound.playParchment();
      this.routeReveal = 0;
      this.elapsed = 0;
    });

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) {
        sound.playClick();
        this.close();
      }
    });

    this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
    window.addEventListener('resize', () => {
      if (this.isOpen) {
        this.resizeCanvas();
      }
    });
  }

  public getIsOpen(): boolean {
    return this.isOpen;
  }

  public open(save: SaveState): void {
    this.saveSnapshot = save;
    this.selectedDestId = save.currentDestination;
    this.isOpen = true;
    this.routeReveal = 0;
    this.elapsed = 0;
    this.overlay.classList.remove('hidden');

    const unlockedMax = this.getMaxUnlockedDestId();
    this.statusBadgeEl.textContent = `${save.earnedArtifacts.length} / 6 Eras Completed • ${unlockedMax} / 6 Unlocked`;

    this.resizeCanvas();
    this.renderTimeline();
    this.renderDetail();
    this.startLoop();

    sound.playParchment();
  }

  public close(): void {
    this.isOpen = false;
    this.overlay.classList.add('hidden');
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    sound.stopSpeech();
    this.onCloseCb?.();
  }

  private getMaxUnlockedDestId(): number {
    if (!this.saveSnapshot) return 1;
    const maxArtifact = this.saveSnapshot.earnedArtifacts.reduce((m, id) => Math.max(m, id), 0);
    return Math.min(6, Math.max(this.saveSnapshot.currentDestination, maxArtifact + 1));
  }

  private resizeCanvas(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(210, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private handleCanvasClick(e: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    let bestId: number | null = null;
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

  private selectDestination(destId: number): void {
    this.selectedDestId = destId;
    sound.playClick();
    this.renderTimeline();
    this.renderDetail();
  }

  private renderTimeline(): void {
    if (!this.saveSnapshot) return;
    const maxUnlocked = this.getMaxUnlockedDestId();
    this.timelineEl.innerHTML = '';

    for (const node of MAP_NODES) {
      const done = this.saveSnapshot.earnedArtifacts.includes(node.destId);
      const isCurrent = this.saveSnapshot.currentDestination === node.destId;
      const locked = node.destId > maxUnlocked;
      const selected = this.selectedDestId === node.destId;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `map-stop-btn ${done ? 'done' : ''} ${isCurrent ? 'current' : ''} ${
        locked ? 'locked' : ''
      } ${selected ? 'selected' : ''}`;
      btn.innerHTML = `
        <span class="map-stop-badge">${done ? '✓' : locked ? '🔒' : node.destId}</span>
        <span class="map-stop-year">${node.shortYear}</span>
        <span class="map-stop-place">${node.shortPlace}</span>
      `;
      btn.addEventListener('click', () => this.selectDestination(node.destId));
      this.timelineEl.appendChild(btn);
    }
  }

  private renderDetail(): void {
    if (!this.saveSnapshot) return;
    const dest = DESTINATIONS.find((d) => d.id === this.selectedDestId) || DESTINATIONS[0];
    const maxUnlocked = this.getMaxUnlockedDestId();
    const done = this.saveSnapshot.earnedArtifacts.includes(dest.id);
    const isCurrent = this.saveSnapshot.currentDestination === dest.id;
    const locked = dest.id > maxUnlocked;

    const statusTag = done
      ? '<span class="map-status-pill done">Completed ✓</span>'
      : isCurrent
      ? '<span class="map-status-pill current">Current Destination</span>'
      : locked
      ? '<span class="map-status-pill locked">Locked 🔒</span>'
      : '<span class="map-status-pill unlocked">Unlocked</span>';

    const clueHtml = done
      ? `<div class="map-detail-clue">Artifact Earned: <strong>${dest.artifactName}</strong> • Clue: <strong>${dest.passwordClueWord}</strong></div>`
      : locked
      ? `<div class="map-detail-clue locked">Complete earlier historical destinations to unlock this chronal jump.</div>`
      : `<div class="map-detail-clue">Explore all ${dest.hotspots.length} historical encounters here to earn <strong>${dest.artifactName}</strong>.</div>`;

    const actionBtnHtml = !locked
      ? isCurrent
        ? `<button type="button" id="map-travel-btn" class="primary-btn map-action-btn">Resume Era ${dest.id}</button>`
        : `<button type="button" id="map-travel-btn" class="primary-btn map-action-btn">Jump to Era ${dest.id} →</button>`
      : '';

    this.detailEl.innerHTML = `
      <div class="map-detail-text">
        <div class="map-detail-head">
          <strong>Destination ${dest.id}: ${dest.locationTitle}</strong>
          ${statusTag}
        </div>
        <div class="map-detail-sub">${dest.subtitle} — ${locked ? 'Future chronal coordinates locked on CHRONO-9.' : dest.arrivalNarrative}</div>
        ${clueHtml}
      </div>
      ${actionBtnHtml ? `<div class="map-detail-actions">${actionBtnHtml}</div>` : ''}
    `;

    document.getElementById('map-travel-btn')?.addEventListener('click', () => {
      if (isCurrent) {
        sound.playClick();
        this.close();
      } else {
        this.close();
        this.onTravelCb?.(dest.id);
      }
    });
  }

  private startLoop(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (!this.isOpen) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;

      const unlockedLegs = Math.max(1, this.getMaxUnlockedDestId() - 1);
      this.routeReveal = Math.min(unlockedLegs, this.routeReveal + dt * 1.65);

      this.draw();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private draw(): void {
    const ctx = this.ctx;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(300, rect.width);
    const h = Math.max(210, rect.height);
    if (!this.saveSnapshot) return;

    const maxUnlocked = this.getMaxUnlockedDestId();

    // 1. Vintage nautical ocean backdrop
    const oceanGrad = ctx.createRadialGradient(w * 0.52, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.72);
    oceanGrad.addColorStop(0, '#223e4a');
    oceanGrad.addColorStop(0.65, '#172b35');
    oceanGrad.addColorStop(1, '#101d25');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle nautical latitude/longitude graticule
    ctx.strokeStyle = 'rgba(212, 164, 72, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 5; i++) {
      const y = (h / 6) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let i = 1; i <= 7; i++) {
      const x = (w / 8) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // 3. Landmasses (North America, Great Britain, Ireland, Europe edge)
    const drawLand = (poly: [number, number][]) => {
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
      landGrad.addColorStop(0, '#5a4a33');
      landGrad.addColorStop(1, '#3d3020');
      ctx.fillStyle = landGrad;
      ctx.fill();

      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(242, 203, 114, 0.55)';
      ctx.stroke();
      ctx.restore();
    };

    drawLand(NORTH_AMERICA_POLY);
    drawLand(GREAT_BRITAIN_POLY);
    drawLand(IRELAND_POLY);
    drawLand(EUROPE_EDGE_POLY);

    // Map region typography
    ctx.save();
    ctx.fillStyle = 'rgba(242, 203, 114, 0.24)';
    ctx.font = 'italic 700 15px Spectral, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ATLANTIC OCEAN', w * 0.61, h * 0.69);
    ctx.font = '700 11px Spectral, Georgia, serif';
    ctx.fillStyle = 'rgba(246, 236, 214, 0.28)';
    ctx.fillText('NORTH AMERICA', w * 0.14, h * 0.18);
    ctx.fillText('ENGLAND', w * 0.83, h * 0.21);
    ctx.restore();

    // Decorative compass rose in bottom-right ocean
    this.drawCompassRose(ctx, w * 0.84, h * 0.78, Math.min(28, h * 0.1));

    // Compute pixel coordinates for all 6 nodes
    const pts = MAP_NODES.map((n) => ({
      ...n,
      x: n.nx * w,
      y: n.ny * h,
    }));

    // 4. Draw future/locked dashed paths first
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
      ctx.strokeStyle = 'rgba(212, 164, 72, 0.25)';
      ctx.stroke();
      ctx.restore();
    }

    // 5. Draw animated unlocked chronological route arcs
    const unlockedLegs = Math.max(0, maxUnlocked - 1);
    for (let i = 0; i < unlockedLegs; i++) {
      const legProgress = Math.max(0, Math.min(1, this.routeReveal - i));
      if (legProgress <= 0) continue;

      const a = pts[i];
      const b = pts[i + 1];
      const cp = getControlPoint(a, b, i);

      // Soft outer glow
      ctx.save();
      ctx.beginPath();
      const steps = 28;
      const maxStep = Math.max(1, Math.floor(steps * legProgress));
      for (let s = 0; s <= maxStep; s++) {
        const t = (s / steps) * (maxStep === steps ? 1 : legProgress / (maxStep / steps));
        const p = quadPoint(a, cp, b, Math.min(1, t));
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = 'rgba(79, 209, 197, 0.32)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Animated flowing turquoise-gold dash
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -this.elapsed * 28;
      ctx.strokeStyle = '#68ece0';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }

    // 6. Animated traveling chronal spark along the unlocked route
    if (unlockedLegs > 0) {
      const cycle = (this.elapsed * 0.42) % unlockedLegs;
      const legIdx = Math.min(unlockedLegs - 1, Math.floor(cycle));
      const t = cycle - legIdx;
      const a = pts[legIdx];
      const b = pts[legIdx + 1];
      const cp = getControlPoint(a, b, legIdx);
      const pos = quadPoint(a, cp, b, t);

      ctx.save();
      const sparkGrad = ctx.createRadialGradient(pos.x, pos.y, 1, pos.x, pos.y, 12);
      sparkGrad.addColorStop(0, '#ffffff');
      sparkGrad.addColorStop(0.4, '#4fd1c5');
      sparkGrad.addColorStop(1, 'rgba(79, 209, 197, 0)');
      ctx.fillStyle = sparkGrad;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Draw destination nodes & crisp labels
    for (const pt of pts) {
      const done = this.saveSnapshot.earnedArtifacts.includes(pt.destId);
      const isCurrent = this.saveSnapshot.currentDestination === pt.destId;
      const locked = pt.destId > maxUnlocked;
      const selected = this.selectedDestId === pt.destId;

      // Pulsing halo for current or selected destination
      if (isCurrent || selected) {
        const pulse = 1 + Math.sin(this.elapsed * 4.2) * 0.18;
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, (isCurrent ? 19 : 16) * pulse, 0, Math.PI * 2);
        ctx.fillStyle = isCurrent
          ? 'rgba(79, 209, 197, 0.24)'
          : 'rgba(242, 203, 114, 0.22)';
        ctx.fill();
        ctx.restore();
      }

      // Node medallion
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, selected ? 13 : 11, 0, Math.PI * 2);
      ctx.fillStyle = done
        ? '#2d5c3e'
        : isCurrent
        ? '#14585d'
        : locked
        ? '#232830'
        : '#3c2b19';
      ctx.fill();
      ctx.lineWidth = selected ? 3 : 2;
      ctx.strokeStyle = done
        ? '#f2cb72'
        : isCurrent
        ? '#68ece0'
        : locked
        ? '#69727e'
        : '#d4a448';
      ctx.stroke();

      // Node icon / number
      ctx.fillStyle = locked ? '#9ca3af' : '#fff8e7';
      ctx.font = '700 11px Spectral, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(done ? '✓' : `${pt.destId}`, pt.x, pt.y + 0.5);
      ctx.restore();

      // Label plate
      ctx.save();
      const labelText = `${pt.shortYear} • ${pt.shortPlace}`;
      ctx.font = '700 11.5px Spectral, Georgia, serif';
      const tw = ctx.measureText(labelText).width;
      const padX = 7;
      const boxW = tw + padX * 2;
      const boxH = 20;

      let bx = pt.x - boxW / 2;
      if (pt.labelAlign === 'left') bx = pt.x - 14;
      if (pt.labelAlign === 'right') bx = pt.x - boxW + 14;
      bx = Math.max(6, Math.min(w - boxW - 6, bx));

      const by = Math.max(6, Math.min(h - boxH - 6, pt.y + pt.labelDy - boxH / 2));

      ctx.fillStyle = selected
        ? 'rgba(34, 24, 14, 0.96)'
        : locked
        ? 'rgba(18, 22, 28, 0.82)'
        : 'rgba(20, 15, 11, 0.88)';
      ctx.strokeStyle = selected
        ? '#f2cb72'
        : isCurrent
        ? '#4fd1c5'
        : locked
        ? 'rgba(140, 150, 165, 0.35)'
        : 'rgba(212, 164, 72, 0.55)';
      ctx.lineWidth = selected ? 1.6 : 1;

      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = locked ? '#b2bac4' : '#f7efe0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, bx + boxW / 2, by + boxH / 2 + 0.5);
      ctx.restore();
    }

    // Subtle brass inner border frame
    ctx.save();
    ctx.strokeStyle = 'rgba(212, 164, 72, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.restore();
  }

  private drawCompassRose(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(242, 203, 114, 0.35)';
    ctx.fillStyle = 'rgba(242, 203, 114, 0.22)';
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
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

    ctx.fillStyle = 'rgba(242, 203, 114, 0.55)';
    ctx.font = '700 10px Spectral, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -r - 8);
    ctx.restore();
  }
}
