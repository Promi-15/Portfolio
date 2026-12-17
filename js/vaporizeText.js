// ============================================================================
// Scroll-Controlled VaporizeTextCycle Engine
// Ported from VaporizeTextCycle (particle pixel sampling + left-to-right
// vaporization & formation), driven 100% by scroll progress (reversible).
// ============================================================================

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export class ScrollVaporizeText {
  constructor(canvas, texts, referenceEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { willReadFrequently: true });
    this.texts = texts;
    this.referenceEl = referenceEl;
    this.particleSets = [];
    this.progress = 0;
    this.targetProgress = 0;
    this.rafId = null;

    this.sampleAllTexts();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => this.sampleAllTexts());
    }
    window.addEventListener("resize", () => this.sampleAllTexts());
    this.startLoop();
  }

  startLoop() {
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      const diff = this.targetProgress - this.progress;
      if (Math.abs(diff) > 0.0002) {
        // Gentle, slow inertia so vaporization & formation never feel rushed
        this.progress += diff * 0.055;
        this.render(this.progress);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  sampleAllTexts() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const cssW = Math.max(300, Math.floor(rect.width || window.innerWidth * 0.38));

    // Match computed typography of the Statement .t-30 element
    const computed = this.referenceEl
      ? window.getComputedStyle(this.referenceEl)
      : null;
    const rawFs = computed ? parseFloat(computed.fontSize) : 0;
    const fontSize = Number.isFinite(rawFs) && rawFs >= 12
      ? rawFs
      : Math.max(18, window.innerWidth * 0.015625);
    const rawLh = computed ? parseFloat(computed.lineHeight) : 0;
    const lineHeight = Number.isFinite(rawLh) && rawLh >= fontSize
      ? rawLh
      : fontSize * 1.25;
    const fontFamily = computed ? computed.fontFamily : '"Inter Tight", sans-serif';
    const fontWeight = computed ? computed.fontWeight : "400";
    const color = computed ? computed.color : "rgb(240, 242, 240)";

    const offscreen = document.createElement("canvas");
    const octx = offscreen.getContext("2d", { willReadFrequently: true });
    octx.font = `${fontWeight} ${fontSize * dpr}px ${fontFamily}`;

    // Find max lines needed across all sentences so canvas height never shifts
    let maxLines = 1;
    const wrappedPerText = this.texts.map((t) => {
      const lines = wrapTextLines(octx, t, cssW * dpr * 0.96);
      if (lines.length > maxLines) maxLines = lines.length;
      return lines;
    });

    const cssH = Math.max(120, Math.ceil(maxLines * lineHeight + fontSize * 1.5));
    this.width = Math.max(1, Math.floor(cssW * dpr));
    this.height = Math.max(1, Math.floor(cssH * dpr));
    this.dpr = dpr;

    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;

    offscreen.width = this.width;
    offscreen.height = this.height;

    this.particleSets = wrappedPerText.map((lines) => {
      octx.clearRect(0, 0, this.width, this.height);
      octx.font = `${fontWeight} ${fontSize * dpr}px ${fontFamily}`;
      octx.fillStyle = color;
      octx.textBaseline = "top";
      octx.textAlign = "left";

      const startY = Math.max(0, (this.height - lines.length * lineHeight * dpr) * 0.5);
      lines.forEach((line, idx) => {
        octx.fillText(line, 0, startY + idx * lineHeight * dpr);
      });

      const imageData = octx.getImageData(0, 0, this.width, this.height);
      const data = imageData.data;
      const particles = [];

      // Sample density step (1px on 1x, 2px on 2x retina for crispness + 60fps)
      const step = dpr >= 1.5 ? 2 : 1;
      let minX = this.width;
      let maxX = 0;

      for (let y = 0; y < this.height; y += step) {
        for (let x = 0; x < this.width; x += step) {
          const alpha = data[(y * this.width + x) * 4 + 3];
          if (alpha > 28) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            const angle = (Math.random() - 0.5) * Math.PI * 1.4;
            const speed = (0.45 + Math.random() * 1.15) * dpr;
            particles.push({
              ox: x,
              oy: y,
              vx: Math.cos(angle) * speed * 68,
              vy: Math.sin(angle) * speed * 42 - 14 * dpr,
              rand: Math.random(),
              alpha: alpha / 255,
              size: Math.max(1, step * 0.95),
            });
          }
        }
      }

      const spanX = Math.max(1, maxX - minX);
      for (const p of particles) {
        p.nx = (p.ox - minX) / spanX;
      }

      return { particles, color };
    });

    this.render(this.progress);
  }

  /**
   * Maps scroll progress p in [0, 1] across the 3-sentence sequence:
   * - Sentence 0: readable [0.00..0.14], vaporizes [0.14..0.32]
   * - Sentence 1: forms [0.30..0.44], readable [0.44..0.56], vaporizes [0.56..0.72]
   * - Sentence 2: forms [0.70..0.82], readable [0.82..0.93], vaporizes [0.93..1.00]
   */
  setProgress(p) {
    this.targetProgress = clamp01(p);
  }

  renderSet(set, vaporizeAmount, reverseDirection = false) {
    if (!set || vaporizeAmount >= 0.999) return;
    const { ctx } = this;
    const spread = 1.0;

    ctx.fillStyle = set.color;
    for (let i = 0; i < set.particles.length; i++) {
      const p = set.particles[i];
      // Left-to-right sweep (or right-to-left on formation)
      const sweepPos = reverseDirection ? 1.0 - p.nx : p.nx;
      const start = sweepPos * 0.42 + p.rand * 0.1;
      const localT = smoothstep(start, Math.min(1.0, start + 0.48), vaporizeAmount);

      if (localT >= 0.98) continue;

      const x = p.ox + p.vx * localT * spread;
      const y = p.oy + p.vy * localT * spread;
      const alpha = (1.0 - smoothstep(0.05, 0.95, localT)) * p.alpha;

      if (alpha <= 0.01) continue;
      ctx.globalAlpha = alpha;
      ctx.fillRect(x, y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  render(p) {
    if (!this.ctx || this.particleSets.length === 0) return;
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Sentence 0
    if (p <= 0.34 && this.particleSets[0]) {
      const vap0 = p < 0.14 ? 0 : smoothstep(0.14, 0.32, p);
      this.renderSet(this.particleSets[0], vap0, false);
    }

    // Sentence 1
    if (p >= 0.28 && p <= 0.74 && this.particleSets[1]) {
      let vap1 = 0;
      if (p < 0.44) {
        vap1 = 1.0 - smoothstep(0.28, 0.44, p); // Form from particles
        this.renderSet(this.particleSets[1], vap1, true);
      } else if (p > 0.56) {
        vap1 = smoothstep(0.56, 0.72, p); // Vaporize to particles
        this.renderSet(this.particleSets[1], vap1, false);
      } else {
        this.renderSet(this.particleSets[1], 0, false);
      }
    }

    // Sentence 2
    if (p >= 0.68 && this.particleSets[2]) {
      let vap2 = 0;
      if (p < 0.82) {
        vap2 = 1.0 - smoothstep(0.68, 0.82, p); // Form from particles
        this.renderSet(this.particleSets[2], vap2, true);
      } else if (p > 0.92) {
        vap2 = smoothstep(0.92, 1.0, p); // Vaporize at section exit
        this.renderSet(this.particleSets[2], vap2, false);
      } else {
        this.renderSet(this.particleSets[2], 0, false);
      }
    }
  }
}
