import { TOOL_LOGOS, ToolLogo } from '../../constants/tool-logos';

/**
 * A small 2D physics sandbox for the login page: circles fall under gravity, bounce off the walls and each
 * other, and pile up. Drag a body to throw it; click empty space for a burst that pushes everything away and
 * drops in a new body. No dependencies; runs on a canvas with a fixed time step.
 */
type Kind = 'logo' | 'label' | 'dot';

interface Body {
  x: number; y: number; vx: number; vy: number;
  r: number; mass: number;
  angle: number;
  kind: Kind;
  logo?: ToolLogo & { shape: Path2D };
  label?: string[];
  /** Gradient stops for label bubbles, or the fill for dots. */
  colors: [string, string];
  born: number;
}

interface Ripple { x: number; y: number; t: number; }

const GRAVITY = 1900;            // px/s²
const RESTITUTION = 0.42;        // bounciness
const WALL_FRICTION = 0.985;     // tangential damping on the floor
const AIR = 0.9995;
const STEP = 1 / 120;
const MAX_BODIES = 42;
const BURST_RADIUS = 240;
const BURST_FORCE = 1500;

const LABELS: { text: string[]; colors: [string, string] }[] = [
  { text: ['PRDs'], colors: ['#7C3AED', '#2563EB'] },
  { text: ['Roadmaps'], colors: ['#2563EB', '#0891B2'] },
  { text: ['User', 'stories'], colors: ['#E25292', '#7C3AED'] },
  { text: ['Epics'], colors: ['#059669', '#0891B2'] },
  { text: ['Goals'], colors: ['#D97706', '#E25292'] },
  { text: ['Market', 'research'], colors: ['#6D28D9', '#E25292'] },
  { text: ['AI chat'], colors: ['#7C3AED', '#8B5CF6'] },
  { text: ['Memory'], colors: ['#0284C7', '#7C3AED'] }
];
const DOT_COLORS: [string, string][] = [['#8B5CF6', '#8B5CF6'], ['#3B82F6', '#3B82F6'], ['#E25292', '#E25292'], ['#F59E0B', '#F59E0B'], ['#10B981', '#10B981']];

export class PhysicsPlayground {
  private ctx: CanvasRenderingContext2D;
  private bodies: Body[] = [];
  private ripples: Ripple[] = [];
  private w = 0;
  private h = 0;
  private dpr = 1;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private time = 0;
  private spawnIndex = 0;
  private grabbed: { body: Body; dx: number; dy: number; trail: { x: number; y: number; t: number }[] } | null = null;
  private colors = { surface: '#ffffff', text: '#111827', ring: 'rgba(124,58,237,.18)' };
  private readonly ro: ResizeObserver;
  private readonly logos: (ToolLogo & { shape: Path2D })[];

  constructor(private canvas: HTMLCanvasElement, private host: HTMLElement, private readonly animate: boolean) {
    this.ctx = canvas.getContext('2d')!;
    this.logos = Object.values(TOOL_LOGOS).map(l => ({ ...l, shape: new Path2D(l.path) }));
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.readColors();
    this.seed();
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    if (animate) {
      this.raf = requestAnimationFrame(this.frame);
    } else {
      // Reduced motion: settle the pile instantly and draw it once.
      for (let i = 0; i < 900; i++) this.step(STEP);
      this.draw();
    }
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
  }

  /** Throws everything upward with a random spin, like shaking a jar. */
  shake(): void {
    for (const b of this.bodies) {
      b.vx += (Math.random() - 0.5) * 900;
      b.vy -= 700 + Math.random() * 900;
    }
    if (!this.animate) this.settleAndDraw();
  }

  /** Clears the pile and drops a fresh set in. */
  reset(): void {
    this.bodies = [];
    this.ripples = [];
    this.spawnIndex = 0;
    this.seed();
    if (!this.animate) this.settleAndDraw();
  }

  /** Call when the theme changes so the canvas matches. */
  readColors(): void {
    const css = getComputedStyle(this.host);
    this.colors = {
      surface: css.getPropertyValue('--psc-surface').trim() || '#ffffff',
      text: css.getPropertyValue('--psc-text-strong').trim() || '#111827',
      ring: `rgb(${css.getPropertyValue('--psc-primary-rgb').trim() || '124 58 237'} / .2)`
    };
    if (!this.animate) this.draw();
  }

  // ── Setup ──────────────────────────────────────────────────────────────
  private seed(): void {
    const small = this.w < 560;
    const scale = small ? 0.72 : 1;
    // Tool logos, feature bubbles and a few accent dots, dropped in from above in a staggered stream.
    const plan: (() => Body)[] = [];
    this.logos.forEach(l => plan.push(() => this.makeLogo(l, scale)));
    LABELS.forEach(l => plan.push(() => this.makeLabel(l, scale)));
    for (let i = 0; i < (small ? 4 : 8); i++) plan.push(() => this.makeDot(scale));
    plan.sort(() => Math.random() - 0.5).forEach((make, i) => {
      const b = make();
      b.x = b.r + Math.random() * Math.max(1, this.w - b.r * 2);
      b.y = -b.r - i * 46;
      b.vx = (Math.random() - 0.5) * 120;
      this.bodies.push(b);
    });
  }

  private base(r: number, kind: Kind, colors: [string, string]): Body {
    return { x: 0, y: 0, vx: 0, vy: 0, r, mass: r * r, angle: Math.random() * Math.PI * 2, kind, colors, born: this.time };
  }

  private makeLogo(logo: ToolLogo & { shape: Path2D }, scale: number): Body {
    const b = this.base((30 + Math.random() * 6) * scale, 'logo', ['#fff', '#fff']);
    b.logo = logo;
    b.angle = (Math.random() - 0.5) * 0.6;
    return b;
  }

  private makeLabel(l: { text: string[]; colors: [string, string] }, scale: number): Body {
    const b = this.base((l.text.length > 1 ? 52 : 46) * scale + Math.random() * 6, 'label', l.colors);
    b.label = l.text;
    b.angle = (Math.random() - 0.5) * 0.8;
    return b;
  }

  private makeDot(scale: number): Body {
    return this.base((10 + Math.random() * 9) * scale, 'dot', DOT_COLORS[Math.floor(Math.random() * DOT_COLORS.length)]);
  }

  /** The next body a click adds: cycles through logos, bubbles and dots. */
  private nextSpawn(): Body {
    const scale = this.w < 560 ? 0.72 : 1;
    const i = this.spawnIndex++;
    const pick = i % 3;
    if (pick === 0) return this.makeLogo(this.logos[Math.floor(i / 3) % this.logos.length], scale);
    if (pick === 1) return this.makeLabel(LABELS[Math.floor(i / 3) % LABELS.length], scale);
    return this.makeDot(scale);
  }

  private resize(): void {
    const rect = this.host.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, rect.width);
    this.h = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    for (const b of this.bodies) {
      b.x = Math.min(Math.max(b.x, b.r), this.w - b.r);
      if (b.y > this.h - b.r) b.y = this.h - b.r;
    }
    if (!this.animate) this.draw();
  }

  // ── Simulation ─────────────────────────────────────────────────────────
  private frame = (now: number): void => {
    const dt = this.last ? Math.min((now - this.last) / 1000, 0.05) : STEP;
    this.last = now;
    this.acc += dt;
    while (this.acc >= STEP) {
      this.step(STEP);
      this.acc -= STEP;
    }
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  private settleAndDraw(): void {
    for (let i = 0; i < 900; i++) this.step(STEP);
    this.draw();
  }

  private step(dt: number): void {
    this.time += dt;
    const held = this.grabbed?.body;
    for (const b of this.bodies) {
      if (b === held) continue;
      b.vy += GRAVITY * dt;
      b.vx *= AIR;
      b.vy *= AIR;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      // Rolling: spin follows horizontal motion. Once slow, a bubble rights itself (like a weighted toy) so labels read upright.
      b.angle += (b.vx / b.r) * dt;
      if (Math.hypot(b.vx, b.vy) < 160) {
        const tilt = Math.atan2(Math.sin(b.angle), Math.cos(b.angle));
        b.angle -= tilt * Math.min(1, dt * 4);
      }
      this.walls(b);
    }
    // A few relaxation passes keep the pile stable.
    for (let k = 0; k < 3; k++) this.collide();
    this.ripples = this.ripples.filter(r => this.time - r.t < 0.7);
  }

  private walls(b: Body): void {
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * RESTITUTION; }
    if (b.x > this.w - b.r) { b.x = this.w - b.r; b.vx = -Math.abs(b.vx) * RESTITUTION; }
    if (b.y > this.h - b.r) {
      b.y = this.h - b.r;
      b.vy = -Math.abs(b.vy) * RESTITUTION;
      if (Math.abs(b.vy) < 40) b.vy = 0;
      b.vx *= WALL_FRICTION;
    }
  }

  private collide(): void {
    const list = this.bodies;
    const held = this.grabbed?.body;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d;
        const ny = dy / d;
        const overlap = min - d;
        // A held body acts as immovable: it shoves others out of its way.
        const ima = a === held ? 0 : 1 / a.mass;
        const imb = b === held ? 0 : 1 / b.mass;
        const sum = ima + imb;
        if (!sum) continue;
        a.x -= nx * overlap * (ima / sum);
        a.y -= ny * overlap * (ima / sum);
        b.x += nx * overlap * (imb / sum);
        b.y += ny * overlap * (imb / sum);
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel > 0) continue;
        const jImpulse = (-(1 + RESTITUTION) * rel) / sum;
        a.vx -= jImpulse * ima * nx;
        a.vy -= jImpulse * ima * ny;
        b.vx += jImpulse * imb * nx;
        b.vy += jImpulse * imb * ny;
        // A little friction between touching bodies so piles don't slide forever.
        const tx = -ny, ty = nx;
        const relT = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
        const f = relT * 0.04;
        a.vx += f * tx * (ima / sum); a.vy += f * ty * (ima / sum);
        b.vx -= f * tx * (imb / sum); b.vy -= f * ty * (imb / sum);
      }
    }
  }

  // ── Pointer: drag to throw, click empty space for a burst ───────────────
  private point(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  private hit(x: number, y: number): Body | undefined {
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if ((b.x - x) ** 2 + (b.y - y) ** 2 <= b.r * b.r) return b;
    }
    return undefined;
  }

  private onDown = (e: PointerEvent): void => {
    if (!this.animate) return;
    const p = this.point(e);
    const body = this.hit(p.x, p.y);
    if (body) {
      this.canvas.setPointerCapture(e.pointerId);
      this.grabbed = { body, dx: body.x - p.x, dy: body.y - p.y, trail: [{ ...p, t: performance.now() }] };
      body.vx = body.vy = 0;
      this.canvas.style.cursor = 'grabbing';
      return;
    }
    this.burst(p.x, p.y);
  };

  private onMove = (e: PointerEvent): void => {
    const p = this.point(e);
    if (this.grabbed) {
      const g = this.grabbed;
      g.body.x = Math.min(Math.max(p.x + g.dx, g.body.r), this.w - g.body.r);
      g.body.y = Math.min(p.y + g.dy, this.h - g.body.r);
      g.trail.push({ ...p, t: performance.now() });
      if (g.trail.length > 6) g.trail.shift();
      return;
    }
    if (this.animate) this.canvas.style.cursor = this.hit(p.x, p.y) ? 'grab' : 'crosshair';
  };

  private onUp = (): void => {
    const g = this.grabbed;
    if (!g) return;
    // Throw velocity from the last few pointer samples.
    const first = g.trail[0];
    const last = g.trail[g.trail.length - 1];
    const dt = Math.max((last.t - first.t) / 1000, 0.016);
    const cap = 2600;
    g.body.vx = Math.max(-cap, Math.min(cap, (last.x - first.x) / dt));
    g.body.vy = Math.max(-cap, Math.min(cap, (last.y - first.y) / dt));
    this.grabbed = null;
    this.canvas.style.cursor = 'grab';
  };

  private burst(x: number, y: number): void {
    for (const b of this.bodies) {
      const dx = b.x - x;
      const dy = b.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > BURST_RADIUS) continue;
      const f = BURST_FORCE * (1 - d / BURST_RADIUS) * (60 / Math.sqrt(b.mass));
      b.vx += (dx / d) * f;
      b.vy += (dy / d) * f - 200;
    }
    this.ripples.push({ x, y, t: this.time });
    const nb = this.nextSpawn();
    nb.x = Math.min(Math.max(x, nb.r), this.w - nb.r);
    nb.y = Math.min(y, this.h - nb.r);
    nb.vy = -300;
    this.bodies.push(nb);
    // Keep the jar from overflowing: the oldest extra bodies pop out.
    if (this.bodies.length > MAX_BODIES) this.bodies.splice(0, this.bodies.length - MAX_BODIES);
  }

  // ── Drawing ────────────────────────────────────────────────────────────
  private draw(): void {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    for (const r of this.ripples) {
      const k = (this.time - r.t) / 0.7;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 20 + k * BURST_RADIUS * 0.8, 0, Math.PI * 2);
      ctx.strokeStyle = this.colors.ring.replace('/ .2)', `/ ${(0.5 * (1 - k)).toFixed(3)})`);
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (const b of this.bodies) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      if (b.kind === 'logo' && b.logo) this.drawLogo(b);
      else if (b.kind === 'label') this.drawLabel(b);
      else this.drawDot(b);
      ctx.restore();
    }
  }

  private drawLogo(b: Body): void {
    const ctx = this.ctx;
    ctx.shadowColor = 'rgba(57, 48, 112, .18)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fillStyle = this.colors.surface;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1;
    ctx.strokeStyle = this.colors.ring;
    ctx.stroke();
    const size = b.r * 1.05;
    ctx.translate(-size / 2, -size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = b.logo!.color === 'currentColor' ? this.colors.text : b.logo!.color;
    ctx.fill(b.logo!.shape);
  }

  private drawLabel(b: Body): void {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(-b.r, -b.r, b.r, b.r);
    g.addColorStop(0, b.colors[0]);
    g.addColorStop(1, b.colors[1]);
    ctx.shadowColor = 'rgba(57, 48, 112, .25)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    // Soft highlight for a glossy, physical look.
    const hl = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.45, 0, -b.r * 0.35, -b.r * 0.45, b.r * 0.9);
    hl.addColorStop(0, 'rgba(255,255,255,.35)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl;
    ctx.fill();
    const lines = b.label ?? [];
    const fs = Math.round(b.r * (lines.length > 1 ? 0.3 : 0.34));
    ctx.fillStyle = '#fff';
    ctx.font = `800 ${fs}px Mulish, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((t, i) => ctx.fillText(t, 0, (i - (lines.length - 1) / 2) * fs * 1.1));
  }

  private drawDot(b: Body): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.colors[0];
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
