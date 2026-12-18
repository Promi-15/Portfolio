// ============================================================================
// Main Entry: Populates Template, Initializes Lenis + Scroll Choreography
// ============================================================================

import Lenis from "https://esm.sh/lenis@1.1.18";
import { SITE_CONFIG, PROJECTS } from "./data.js";
import { runGalaxyIntro } from "./galaxyIntro.js";
import { ParticleScene } from "./particles.js";
import { ScrollVaporizeText } from "./vaporizeText.js";
import { mountWebGLTile } from "./videoTiles.js";
import {
  initCustomCursor,
  initSplitTextReveal,
  initParticleDisintegrateLinks,
  initMonogramHover,
} from "./effects.js";

function clamp01(val) {
  return Math.max(0, Math.min(1, val));
}

function smoothRange(p, start, end) {
  return clamp01((p - start) / (end - start));
}

function hydrateTemplate() {
  document.getElementById("hero-name").textContent = SITE_CONFIG.name;
  document.getElementById("hero-role").textContent = SITE_CONFIG.role;
  document.getElementById("statement-copy").textContent = SITE_CONFIG.statement;
  document.getElementById("location-copy").textContent = SITE_CONFIG.location;
  document.getElementById("how-i-work-copy").textContent = SITE_CONFIG.howIWork;
  document.getElementById("closing-line").textContent = SITE_CONFIG.closingLine;

  const emailEl = document.getElementById("contact-email");
  emailEl.href = `mailto:${SITE_CONFIG.email}`;
  emailEl.querySelector(".particle-disintegrate__text").textContent = SITE_CONFIG.email;

  document.getElementById("contact-linkedin").href = SITE_CONFIG.linkedinUrl;
  document.getElementById("footer-copyright").textContent = SITE_CONFIG.copyright;

  // Render Selected Works cards
  const track = document.getElementById("playground-track");
  const closingEl = track.querySelector(".playground__closing");

  PROJECTS.forEach((proj, idx) => {
    const card = document.createElement("a");
    card.href = `projects/project.html?id=${encodeURIComponent(proj.id)}`;
    card.className = "project-card";
    card.innerHTML = `
      <div class="project-card__glow"></div>
      <div class="project-card__media" data-tile-index="${idx}"></div>
      <div class="project-card__meta">
        <span class="t-30">${proj.title}</span>
        <span class="t-20 muted">${proj.year}</span>
      </div>
    `;
    track.insertBefore(card, closingEl);

    const mediaBox = card.querySelector(".project-card__media");
    mountWebGLTile(mediaBox, proj, (idx + 1) * 3.7);
  });
}

function initScrollChoreography(particleScene, vaporizeText) {
  const root = document.documentElement;
  const statementSection = document.getElementById("statement");
  const playgroundSection = document.getElementById("playground");
  const playgroundStage = document.getElementById("playground-stage");
  const track = document.getElementById("playground-track");

  function updateScroll() {
    const scrollY = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = clamp01(scrollY / maxScroll);

    // Chapter morph progress (calibrated for 400svh Statement so text animations are slow & unhurried)
    const mix01 = smoothRange(p, 0.01, 0.08);  // Hero -> Statement 3/4 right-shifted pose
    const mix12 = smoothRange(p, 0.38, 0.46);  // Statement -> Sliced 3D Globe
    const mix23 = smoothRange(p, 0.48, 0.56);  // Globe -> Location
    const mix34 = smoothRange(p, 0.58, 0.67);  // Location -> Helix
    const mix45 = smoothRange(p, 0.87, 0.96);  // Helix -> Contact Frame

    // Drive Scroll-Triggered VaporizeTextCycle across Statement section
    if (vaporizeText && statementSection) {
      const sRect = statementSection.getBoundingClientRect();
      const sTotal = Math.max(1, statementSection.offsetHeight - window.innerHeight * 0.65);
      const sLocal = clamp01((-sRect.top + window.innerHeight * 0.15) / sTotal);
      vaporizeText.setProgress(sLocal);
    }

    // Playground (Selected Works) stage visibility
    const worksIn = smoothRange(p, 0.69, 0.74);
    const contactIn = smoothRange(p, 0.87, 0.95);

    root.style.setProperty("--portrait-morph", mix01.toFixed(4));
    root.style.setProperty("--globe-ready", mix12.toFixed(4));
    root.style.setProperty("--italy-ready", mix23.toFixed(4));
    root.style.setProperty("--work-ready", mix34.toFixed(4));
    root.style.setProperty("--works-ready", worksIn.toFixed(4));
    root.style.setProperty("--contact-ready", contactIn.toFixed(4));

    particleScene.setScrollMixes({ mix01, mix12, mix23, mix34, mix45 });

    // Horizontal scroll-linked marquee inside Playground
    if (playgroundSection && track) {
      const rect = playgroundSection.getBoundingClientRect();
      const total = Math.max(1, playgroundSection.offsetHeight - window.innerHeight);
      const localP = clamp01(-rect.top / total);

      const maxTranslate = Math.max(0, track.scrollWidth - window.innerWidth + window.innerWidth * 0.1);
      track.style.transform = `translate3d(${-localP * maxTranslate}px, 0, 0)`;

      const isInteractive = worksIn > 0.35 && contactIn < 0.5;
      playgroundStage.classList.toggle("is-interactive", isInteractive);
    }
  }

  // Smooth scrolling via Lenis
  const lenis = new Lenis({
    duration: 1.25,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });

  lenis.on("scroll", updateScroll);

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  window.addEventListener("resize", updateScroll);
  updateScroll();
}

function runPreloader(particleScene) {
  const body = document.body;
  const heroSplit = document.querySelectorAll(".hero .blur-anim");
  const params = new URLSearchParams(window.location.search);
  const skipIntro = params.get("skipIntro") === "1";

  if (skipIntro) {
    const overlay = document.getElementById("galaxy-intro");
    if (overlay) overlay.remove();
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
    body.setAttribute("data-preloading", "false");
    heroSplit.forEach((el) => el.classList.add("is-revealed"));
    if (particleScene) particleScene.triggerHeroAssemble();

    // Clean URL so normal browser reload still plays the intro
    const cleanUrl = window.location.pathname + window.location.hash;
    window.history.replaceState(null, "", cleanUrl);

    if (window.location.hash === "#playground") {
      const target = document.getElementById("playground");
      if (target) {
        requestAnimationFrame(() => {
          window.scrollTo(0, target.offsetTop + window.innerHeight * 0.4);
        });
      }
    }
    return;
  }

  runGalaxyIntro(() => {
    body.setAttribute("data-preloading", "false");
    heroSplit.forEach((el) => el.classList.add("is-revealed"));
    if (particleScene) particleScene.triggerHeroAssemble();
  });
}

// Boot
document.addEventListener("DOMContentLoaded", () => {
  hydrateTemplate();
  initSplitTextReveal();
  initCustomCursor();
  initParticleDisintegrateLinks();
  initMonogramHover();

  const particleContainer = document.getElementById("particle-scene");
  const particleScene = new ParticleScene(particleContainer);

  const statementTexts = SITE_CONFIG.statement
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const vaporizeCanvas = document.getElementById("statement-vaporize-canvas");
  const measureEl = document.getElementById("statement-copy");
  const vaporizeText = vaporizeCanvas
    ? new ScrollVaporizeText(vaporizeCanvas, statementTexts, measureEl)
    : null;

  initScrollChoreography(particleScene, vaporizeText);
  runPreloader(particleScene);
});
