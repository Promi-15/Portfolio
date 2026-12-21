// ============================================================================
// Contact Section: Flowing Luminous Particle Wave Ribbons & Corner Constellations
// Cool silver-white, soft ice-blue, and subtle champagne dust on #090A0C
// ============================================================================

export function initContactWaves(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let isVisible = false;
  let time = 0;
  let mouseX = 0;
  let mouseY = 0;
  let targetMouseX = 0;
  let targetMouseY = 0;

  const RIBBON_COUNT = 3;
  const PARTICLES_PER_RIBBON = 460;
  const AMBIENT_STARS = 110;

  const particles = [];
  const stars = [];

  // Deterministic pseudo-random helper for stable constellations
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const palettes = [
    { r: 235, g: 242, b: 255 }, // Cool silver-white
    { r: 178, g: 210, b: 255 }, // Soft ice-blue
    { r: 238, g: 212, b: 168 }, // Subtle champagne dust
  ];

  for (let r = 0; r < RIBBON_COUNT; r++) {
    for (let i = 0; i < PARTICLES_PER_RIBBON; i++) {
      const t = i / PARTICLES_PER_RIBBON;
      const colorPick = rand();
      const pal =
        colorPick < 0.56 ? palettes[0] : colorPick < 0.84 ? palettes[1] : palettes[2];
      particles.push({
        ribbon: r,
        t,
        spread: (rand() - 0.5) * 2,
        spreadBias: Math.pow(rand(), 1.8),
        size: 0.65 + Math.pow(rand(), 2.2) * 2.1,
        alpha: 0.18 + rand() * 0.72,
        phase: rand() * Math.PI * 2,
        speed: 0.35 + rand() * 0.55,
        color: pal,
        sparkle: rand() > 0.91,
      });
    }
  }

  for (let i = 0; i < AMBIENT_STARS; i++) {
    const pal = rand() > 0.78 ? palettes[2] : rand() > 0.45 ? palettes[1] : palettes[0];
    stars.push({
      x: rand(),
      y: rand(),
      size: 0.6 + rand() * 1.5,
      alpha: 0.12 + rand() * 0.45,
      phase: rand() * Math.PI * 2,
      color: pal,
    });
  }

  // Faint constellation dot-and-line nodes in the 4 corners (normalized coords)
  const constellations = [
    // Top-left
    {
      nodes: [
        [0.095, 0.21],
        [0.148, 0.175],
        [0.172, 0.125],
        [0.182, 0.245],
      ],
      edges: [
        [0, 1],
        [1, 2],
        [1, 3],
      ],
    },
    // Top-right
    {
      nodes: [
        [0.845, 0.085],
        [0.898, 0.125],
        [0.878, 0.225],
        [0.822, 0.195],
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [0, 2],
        [1, 3],
      ],
    },
    // Bottom-left
    {
      nodes: [
        [0.115, 0.875],
        [0.142, 0.825],
        [0.192, 0.855],
        [0.172, 0.918],
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
      ],
    },
    // Bottom-right
    {
      nodes: [
        [0.842, 0.782],
        [0.875, 0.835],
        [0.908, 0.805],
        [0.858, 0.905],
      ],
      edges: [
        [0, 1],
        [1, 2],
        [1, 3],
      ],
    },
  ];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function ribbonCenterY(t, ribbonIdx, tNow) {
    // Diagonal curve from lower-left (~0.76h) to upper-right (~0.24h) with organic S-waves
    const diag = 0.76 - t * 0.50;
    const wave1 = Math.sin(t * Math.PI * 2.55 + tNow * 0.45 + ribbonIdx * 1.15) * 0.145;
    const wave2 = Math.cos(t * Math.PI * 4.2 - tNow * 0.32 + ribbonIdx * 0.7) * 0.048;
    const offset = (ribbonIdx - 1) * 0.055;
    return (diag + wave1 + wave2 + offset) * height;
  }

  function drawConstellations(tNow) {
    ctx.save();
    const parallaxX = mouseX * 8;
    const parallaxY = mouseY * 6;

    constellations.forEach((c, cIdx) => {
      const pts = c.nodes.map(([nx, ny], nIdx) => ({
        x: nx * width + parallaxX + Math.sin(tNow * 0.4 + cIdx + nIdx) * 1.5,
        y: ny * height + parallaxY + Math.cos(tNow * 0.35 + cIdx + nIdx) * 1.5,
      }));

      ctx.strokeStyle = "rgba(198, 214, 238, 0.13)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      c.edges.forEach(([a, b]) => {
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
      });
      ctx.stroke();

      pts.forEach((pt, idx) => {
        const pulse = 0.4 + 0.25 * Math.sin(tNow * 1.2 + idx * 1.4 + cIdx);
        ctx.fillStyle = `rgba(232, 240, 255, ${pulse.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, idx === 0 ? 1.8 : 1.35, 0, Math.PI * 2);
        ctx.fill();
      });
    });

    ctx.restore();
  }

  function render() {
    requestAnimationFrame(render);
    if (!isVisible || width === 0 || height === 0) return;

    time += 0.012;
    mouseX += (targetMouseX - mouseX) * 0.05;
    mouseY += (targetMouseY - mouseY) * 0.05;

    ctx.clearRect(0, 0, width, height);

    // Subtle atmospheric bloom behind the center wave
    const bloom = ctx.createRadialGradient(
      width * 0.52,
      height * 0.48,
      0,
      width * 0.52,
      height * 0.48,
      Math.max(width, height) * 0.58
    );
    bloom.addColorStop(0, "rgba(148, 178, 224, 0.075)");
    bloom.addColorStop(0.45, "rgba(120, 148, 195, 0.025)");
    bloom.addColorStop(1, "rgba(9, 10, 12, 0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, width, height);

    drawConstellations(time);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Ambient distant dust stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.45 + 0.55 * Math.sin(time * 1.5 + s.phase);
      const a = s.alpha * twinkle;
      const sx = s.x * width + mouseX * 10;
      const sy = s.y * height + mouseY * 8;
      ctx.fillStyle = `rgba(${s.color.r}, ${s.color.g}, ${s.color.b}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flowing luminous particle wave ribbons
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const driftT = (p.t + time * 0.014 * p.speed) % 1;
      const x = (driftT * 1.16 - 0.08) * width + mouseX * (14 + p.ribbon * 4);
      const cy = ribbonCenterY(driftT, p.ribbon, time);

      const bandWidth = (22 + Math.sin(driftT * Math.PI * 3 + p.ribbon) * 14) * (height / 720);
      const y =
        cy +
        p.spread * p.spreadBias * bandWidth * 2.2 +
        Math.sin(time * 1.1 + p.phase) * 4.5 +
        mouseY * (10 + p.ribbon * 3);

      const edgeFade = Math.sin(driftT * Math.PI);
      const twinkle = 0.65 + 0.35 * Math.sin(time * 2.2 + p.phase);
      const alpha = p.alpha * edgeFade * twinkle;
      if (alpha <= 0.02) continue;

      ctx.fillStyle = `rgba(${p.color.r}, ${p.color.g}, ${p.color.b}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();

      if (p.sparkle && alpha > 0.35) {
        const glowR = p.size * 3.4;
        ctx.fillStyle = `rgba(${p.color.r}, ${p.color.g}, ${p.color.b}, ${(alpha * 0.16).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((e) => e.isIntersecting);
    },
    { threshold: 0.01 }
  );
  observer.observe(canvas);

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
    targetMouseY = (e.clientY / window.innerHeight) * 2 - 1;
  });

  resize();
  render();
}
