// ============================================================================
// StarsCanvas Load-Page Intro (Exact port of the provided React StarsCanvas)
// - 1200 orbiting glowing stars with cached radial gradient sprite (hue: 217)
// - Twinkle & trail effect via source-over + lighter composite blending
// - Plays on load/reload, then fades smoothly into the main portfolio Hero
// ============================================================================

export function runGalaxyIntro(onComplete) {
  const overlay = document.getElementById("galaxy-intro");
  const canvasHost = document.getElementById("galaxy-canvas");
  const countdownEl = document.getElementById("galaxy-countdown");

  if (!overlay || !canvasHost) {
    if (onComplete) onComplete();
    return;
  }

  document.documentElement.style.overflow = "hidden";
  document.body.style.overflow = "hidden";

  const transparent = false;
  const maxStars = 1200;
  const hue = 217;
  const brightness = 10;
  const speedMultiplier = 1;
  const twinkleIntensity = 20;

  const canvas = document.createElement("canvas");
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvasHost.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  let w = (canvas.width = window.innerWidth);
  let h = (canvas.height = window.innerHeight);

  const stars = [];
  let count = 0;

  // --- Cached gradient texture ---
  const canvas2 = document.createElement("canvas");
  const ctx2 = canvas2.getContext("2d");
  canvas2.width = 100;
  canvas2.height = 100;
  const half = canvas2.width / 2;
  const gradient2 = ctx2.createRadialGradient(half, half, 0, half, half, half);
  gradient2.addColorStop(0.025, "#fff");
  gradient2.addColorStop(0.1, `hsl(${hue}, 61%, 33%)`);
  gradient2.addColorStop(0.25, `hsl(${hue}, 64%, 6%)`);
  gradient2.addColorStop(1, "transparent");
  ctx2.fillStyle = gradient2;
  ctx2.beginPath();
  ctx2.arc(half, half, half, 0, Math.PI * 2);
  ctx2.fill();

  // --- Utility functions ---
  const random = (min, max) => {
    if (max === undefined) {
      max = min;
      min = 0;
    }
    if (min > max) [min, max] = [max, min];
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  const maxOrbit = (x, y) => {
    const max = Math.max(x, y);
    const diameter = Math.round(Math.sqrt(max * max + max * max));
    return diameter / 2;
  };

  // --- Star class ---
  class Star {
    constructor() {
      this.orbitRadius = random(maxOrbit(w, h));
      this.radius = random(60, this.orbitRadius) / 12;
      this.orbitX = w / 2;
      this.orbitY = h / 2;
      this.timePassed = random(0, maxStars);
      this.speed = (random(this.orbitRadius) / 50000) * speedMultiplier;
      this.alpha = (random(2, 10) / 10) * brightness;
      count++;
      stars[count] = this;
    }

    draw() {
      const x = Math.sin(this.timePassed) * this.orbitRadius + this.orbitX;
      const y = Math.cos(this.timePassed) * this.orbitRadius + this.orbitY;
      const twinkle = random(twinkleIntensity);

      if (twinkle === 1 && this.alpha > 0) {
        this.alpha -= 0.05;
      } else if (twinkle === 2 && this.alpha < 1) {
        this.alpha += 0.05;
      }

      ctx.globalAlpha = this.alpha;
      ctx.drawImage(
        canvas2,
        x - this.radius / 2,
        y - this.radius / 2,
        this.radius,
        this.radius
      );
      this.timePassed += this.speed;
    }
  }

  for (let i = 0; i < maxStars; i++) new Star();

  let rafId = null;
  let disposed = false;

  const animate = () => {
    if (disposed) return;

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = transparent
      ? "hsla(217, 64%, 6%, 0)"
      : "hsla(217, 64%, 6%, 1)";
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = "lighter";
    for (let i = 1; i < stars.length; i++) {
      stars[i].draw();
    }

    rafId = requestAnimationFrame(animate);
  };

  rafId = requestAnimationFrame(animate);

  const handleResize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };
  window.addEventListener("resize", handleResize);

  // Cinematic ~7-second countdown sequence: 1 -> 2 -> 3 -> let's start
  const steps = [
    { text: "1", holdMs: 1450 },
    { text: "2", holdMs: 1450 },
    { text: "3", holdMs: 1450 },
    { text: "let's start", holdMs: 2050 },
  ];

  let idx = 0;
  function showNextStep() {
    if (idx >= steps.length) {
      finishIntro();
      return;
    }

    const step = steps[idx];
    if (countdownEl) {
      countdownEl.classList.remove("is-active");
      void countdownEl.offsetWidth;
      countdownEl.textContent = step.text;
      countdownEl.dataset.isPhrase = step.text.length > 2 ? "true" : "false";
      countdownEl.classList.add("is-active");

      // Softly blur/fade out just before next number for a cinematic beat
      setTimeout(() => {
        countdownEl.classList.remove("is-active");
      }, step.holdMs - 380);
    }

    idx++;
    setTimeout(showNextStep, step.holdMs);
  }

  function finishIntro() {
    overlay.classList.add("is-done");
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
    if (onComplete) onComplete();

    setTimeout(() => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      overlay.remove();
    }, 950);
  }

  setTimeout(showNextStep, 500);
}
