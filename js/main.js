// ============================================================================
// Main Entry: Populates Template, Initializes Lenis + Scroll Choreography
// ============================================================================

import Lenis from "https://esm.sh/lenis@1.1.18";
import { SITE_CONFIG, PROJECTS } from "./data.js";
import { runGalaxyIntro } from "./galaxyIntro.js";
import { ParticleScene } from "./particles.js";
import { ScrollVaporizeText } from "./vaporizeText.js";
import { mountWebGLTile } from "./videoTiles.js";
import { initContactWaves } from "./contactWaves.js";
import {
  initCustomCursor,
  initSplitTextReveal,
  initParticleDisintegrateLinks,
  initMonogramHover,
} from "./effects.js";

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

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
  emailEl.textContent = SITE_CONFIG.email;

  document.getElementById("contact-linkedin").href = SITE_CONFIG.linkedinUrl;
  document.getElementById("footer-copyright").textContent = SITE_CONFIG.copyright;

  // Render Stacked Row & Column Selected Works Grid with Corporate & Personal Pills
  const grid = document.getElementById("works-grid");
  if (!grid) return;

  PROJECTS.forEach((proj, idx) => {
    const card = document.createElement("article");
    card.className = "project-card";
    const baseHref = `projects/project.html?id=${encodeURIComponent(proj.id)}`;
    card.innerHTML = `
      <div class="project-card__glow"></div>
      <a href="${baseHref}" class="project-card__link">
        <div class="project-card__media" data-tile-index="${idx}"></div>
        <div class="project-card__meta">
          <span class="project-card__title">${proj.title}</span>
          <span class="t-16 muted">${proj.year}</span>
        </div>
      </a>
    `;
    grid.appendChild(card);

    const mediaBox = card.querySelector(".project-card__media");
    mountWebGLTile(mediaBox, proj, (idx + 1) * 3.7);
  });
}

function initScrollChoreography(particleScene, vaporizeText) {
  const root = document.documentElement;
  const statementSection = document.getElementById("statement");
  const playgroundSection = document.getElementById("playground");
  const contactsSection = document.querySelector(".contacts");

  function updateScroll() {
    const scrollY = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = clamp01(scrollY / maxScroll);

    // Chapter morph progress
    const mix01 = smoothRange(p, 0.01, 0.08);  // Hero -> Statement 3/4 right-shifted pose
    const mix12 = smoothRange(p, 0.42, 0.50);  // Statement -> Sliced 3D Globe
    const mix23 = smoothRange(p, 0.52, 0.60);  // Globe -> Bangladesh Map
    const mix34 = smoothRange(p, 0.62, 0.71);  // Bangladesh Map -> How I Work stream

    // Selected Works: particles disperse widely across the background when #playground enters
    let worksMix = 0;
    if (playgroundSection) {
      const pRect = playgroundSection.getBoundingClientRect();
      worksMix = smoothRange(window.innerHeight - pRect.top, window.innerHeight * 0.15, window.innerHeight * 0.75);
    }

    // Contacts: particles gather into the rectangular frame when .contacts enters
    let mix45 = 0;
    if (contactsSection) {
      const cRect = contactsSection.getBoundingClientRect();
      mix45 = smoothRange(window.innerHeight - cRect.top, window.innerHeight * 0.15, window.innerHeight * 0.78);
    }

    // Drive Scroll-Triggered VaporizeTextCycle across Statement section
    if (vaporizeText && statementSection) {
      const sRect = statementSection.getBoundingClientRect();
      const sTotal = Math.max(1, statementSection.offsetHeight - window.innerHeight * 0.65);
      const sLocal = clamp01((-sRect.top + window.innerHeight * 0.15) / sTotal);
      vaporizeText.setProgress(sLocal);
    }

    root.style.setProperty("--portrait-morph", mix01.toFixed(4));
    root.style.setProperty("--globe-ready", mix12.toFixed(4));
    root.style.setProperty("--italy-ready", mix23.toFixed(4));
    root.style.setProperty("--work-ready", mix34.toFixed(4));
    root.style.setProperty("--works-ready", worksMix.toFixed(4));
    root.style.setProperty("--contact-ready", mix45.toFixed(4));

    particleScene.setScrollMixes({ mix01, mix12, mix23, mix34, worksMix, mix45 });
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
  return lenis;
}

function runPreloader(lenis, particleScene) {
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

    // Clean URL so normal browser reload still plays the intro from Hero
    const cleanUrl = window.location.pathname + window.location.hash;
    window.history.replaceState(null, "", cleanUrl);

    if (window.location.hash === "#playground") {
      const target = document.getElementById("playground");
      if (target) {
        requestAnimationFrame(() => {
          window.scrollTo(0, target.offsetTop);
        });
      }
    }
    return;
  }

  // Normal load / reload: always reset to top (Hero section)
  if (window.location.hash) {
    window.history.replaceState(null, "", window.location.pathname);
  }
  window.scrollTo(0, 0);
  if (lenis) lenis.scrollTo(0, { immediate: true });

  runGalaxyIntro(() => {
    window.scrollTo(0, 0);
    if (lenis) lenis.scrollTo(0, { immediate: true });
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

  const lenis = initScrollChoreography(particleScene, vaporizeText);
  initContactWaves(document.getElementById("contacts-wave-canvas"));

  const copyBtn = document.getElementById("copy-email-btn");
  if (copyBtn) {
    const label = copyBtn.querySelector(".contacts__copy-label");
    let copyTimer = null;
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(SITE_CONFIG.email);
      } catch {
        const tmp = document.createElement("textarea");
        tmp.value = SITE_CONFIG.email;
        tmp.setAttribute("readonly", "");
        tmp.style.position = "fixed";
        tmp.style.opacity = "0";
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        document.body.removeChild(tmp);
      }
      if (label) label.textContent = "Copied!";
      copyBtn.classList.add("is-copied");
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        if (label) label.textContent = "Copy Email";
        copyBtn.classList.remove("is-copied");
      }, 1800);
    });
  }

  runPreloader(lenis, particleScene);
});
