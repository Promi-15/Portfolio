// ============================================================================
// Micro-Interactions:
// 1. Custom circular ring cursor
// 2. Split-text character/word blur reveal
// 3. Particle-disintegrate link hover
// 4. Footer monogram hover state
// ============================================================================

export function initCustomCursor() {
  const cursor = document.querySelector(".custom-cursor");
  if (!cursor) return;

  document.body.classList.add("has-custom-cursor");

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let cx = mx;
  let cy = my;
  let rafId = null;

  function render() {
    cx += (mx - cx) * 0.65;
    cy += (my - cy) * 0.65;
    cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;

    if (Math.abs(mx - cx) > 0.25 || Math.abs(my - cy) > 0.25) {
      rafId = requestAnimationFrame(render);
    } else {
      cx = mx;
      cy = my;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
      rafId = null;
    }
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      cursor.classList.add("is-visible");
      if (!rafId) {
        rafId = requestAnimationFrame(render);
      }
    },
    { passive: true }
  );

  document.addEventListener("pointerover", (e) => {
    if (e.target.closest("a, button, .project-card")) {
      cursor.classList.add("is-hovering");
    }
  });

  document.addEventListener("pointerout", (e) => {
    if (e.target.closest("a, button, .project-card")) {
      cursor.classList.remove("is-hovering");
    }
  });
}

export function initSplitTextReveal() {
  const targets = document.querySelectorAll(".split.blur-anim");
  targets.forEach((el) => {
    const text = el.textContent.trim();
    const mode = el.dataset.split || "words";
    el.textContent = "";

    if (mode === "chars") {
      let charCounter = 0;
      const words = text.split(/\s+/);
      words.forEach((word, wIdx) => {
        const wordWrap = document.createElement("span");
        wordWrap.style.display = "inline-block";
        wordWrap.style.whiteSpace = "nowrap";

        [...word].forEach((ch) => {
          const span = document.createElement("span");
          span.className = "char";
          span.style.setProperty("--char-index", charCounter++);
          span.textContent = ch;
          wordWrap.appendChild(span);
        });

        el.appendChild(wordWrap);
        if (wIdx < words.length - 1) {
          el.appendChild(document.createTextNode(" "));
          charCounter++;
        }
      });
    } else {
      text.split(/\s+/).forEach((word, idx, arr) => {
        const span = document.createElement("span");
        span.className = "word";
        span.style.setProperty("--char-index", idx * 1.6);
        span.textContent = word + (idx < arr.length - 1 ? "\u00A0" : "");
        el.appendChild(span);
      });
    }
  });
}

export function initParticleDisintegrateLinks() {
  const links = document.querySelectorAll(".particle-disintegrate");
  links.forEach((link) => {
    const canvas = document.createElement("canvas");
    link.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    let particles = [];
    let hovering = false;
    let rafId = null;

    function resize() {
      const rect = link.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor((rect.width + 40) * window.devicePixelRatio));
      canvas.height = Math.max(1, Math.floor((rect.height + 24) * window.devicePixelRatio));
    }

    function spawnParticles() {
      const w = canvas.width;
      const h = canvas.height;
      for (let i = 0; i < 4; i++) {
        particles.push({
          x: Math.random() * w * 0.85,
          y: h * 0.25 + Math.random() * h * 0.5,
          vx: (0.8 + Math.random() * 1.8) * window.devicePixelRatio,
          vy: (Math.random() - 0.5) * 1.1 * window.devicePixelRatio,
          alpha: 0.9,
          size: (1.2 + Math.random() * 1.6) * window.devicePixelRatio,
        });
      }
    }

    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (hovering) spawnParticles();

      particles = particles.filter((p) => p.alpha > 0.02);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha *= 0.94;
        ctx.fillStyle = `rgba(240, 242, 240, ${p.alpha})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }

      if (hovering || particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    link.addEventListener("pointerenter", () => {
      resize();
      hovering = true;
      if (!rafId) tick();
    });

    link.addEventListener("pointerleave", () => {
      hovering = false;
    });
  });
}

export function initMonogramHover() {
  const monogram = document.querySelector(".monogram");
  if (!monogram) return;
  monogram.addEventListener("pointerenter", () => {
    monogram.dataset.hovered = "true";
  });
  monogram.addEventListener("pointerleave", () => {
    monogram.dataset.hovered = "false";
  });
}
