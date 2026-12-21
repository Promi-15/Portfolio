// ============================================================================
// Three.js Background Particle Scene — Matching ingrassiadaniel.it
// - Section 1 (Hero): Centered 3D female portrait with subtle idle breathing
//   and smooth mouse-controlled 3D parallax tilt + soft glowing cursor orb
// - Section 2 (Statement): Portrait smoothly translates right, zooms slightly,
//   and turns into a 3/4 profile facing left toward the Statement copy
// - Section 2 -> 3: Horizontal equatorial slice opens, rings form, and particles
//   coalesce into the centered 3D rotating Globe
// ============================================================================

import * as THREE from "https://esm.sh/three@0.170.0";
import {
  PARTICLE_COUNT,
  sampleFemalePortraitFromImage,
  sampleEarthGlobeFromImage,
  sampleBangladeshMapFromImage,
  generateGlobePositions,
  generateLocationPositions,
  generateHelixPositions,
  generateWorksCloudPositions,
  generateFramePositions,
} from "./femaleFigure.js";

const VERTEX_SHADER = `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uMouseParallax; // Subtle 3D tilt on Hero
  uniform vec2 uMouseWorld;    // Exact cursor position in Hero XY plane
  uniform float uMouseSpeed;   // Smoothed pointer speed for dynamic dispersion
  uniform float uHeroAssemble; // 0.0 -> 1.0 entry assembly animation

  uniform float uStatementT;   // 0.0 (Hero) -> 1.0 (Statement 3/4 right-shifted)
  uniform float uMix12;        // Statement -> Sliced 3D Globe
  uniform float uMix23;        // Globe -> Location
  uniform float uMix34;        // Location -> How I Work
  uniform float uWorksMix;     // How I Work -> Wide Dispersed Works Cloud
  uniform float uMix45;        // Works Cloud -> Contact Frame

  attribute vec3 aTarget2;
  attribute vec3 aGlobeColor;
  attribute vec3 aTarget3;
  attribute vec3 aTarget4;
  attribute vec3 aBulbColor;
  attribute vec3 aTargetWorks;
  attribute vec3 aTarget5;
  attribute float aRandom;
  attribute float aBrightness;

  varying float vAlpha;
  varying float vBrightness;
  varying vec3 vGlobeColor;
  varying float vGlobeMix;
  varying vec3 vBulbColor;
  varying float vBulbMix;

  vec3 rotateXY(vec3 p, float yaw, float pitch) {
    float cy = cos(yaw);
    float sy = sin(yaw);
    vec3 ry = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);

    float cp = cos(pitch);
    float sp = sin(pitch);
    return vec3(ry.x, ry.y * cp + ry.z * sp, -ry.y * sp + ry.z * cp);
  }

  void main() {
    // 1. Hero -> Statement: smooth translate right (clears Statement text), slight zoom, turn left
    float st = uStatementT * uStatementT * (3.0 - 2.0 * uStatementT);
    float heroActive = 1.0 - smoothstep(0.0, 0.5, uMix12);

    float yaw = uMouseParallax.x * 0.20 * heroActive - st * 0.52;
    float pitch = -uMouseParallax.y * 0.11 * heroActive;
    float scale = mix(1.0, 1.15, st);

    vec3 portraitPos = rotateXY(position * scale, yaw, pitch);
    portraitPos.x += st * 1.15;
    portraitPos.y -= st * 0.06;

    // Smooth Hero entry assembly from scattered 3D cloud
    float assembleT = clamp((uHeroAssemble - aRandom * 0.25) / 0.75, 0.0, 1.0);
    float assembleEase = assembleT * assembleT * (3.0 - 2.0 * assembleT);
    vec3 scatterDir = normalize(vec3(
      sin(aRandom * 62.8318 + position.y * 4.0),
      cos(aRandom * 43.9822 + position.x * 4.0),
      sin(aRandom * 25.1327 + position.x * 3.0)
    ) + vec3(0.001));
    portraitPos += scatterDir * (0.65 + aRandom * 1.1) * (1.0 - assembleEase) * heroActive;

    // Subtle idle breathing / organic micro-shimmer on the portrait
    float breathAmp = 0.0038 * heroActive;
    portraitPos.x += sin(uTime * 0.9 + aRandom * 6.2831 + position.y * 2.2) * breathAmp;
    portraitPos.y += cos(uTime * 0.78 + aRandom * 6.2831 + position.x * 2.2) * breathAmp;

    // Interactive cursor repulsion, swirl & luminous orb around pointer on Hero
    vec2 toParticle = portraitPos.xy - uMouseWorld;
    float cursorDist = length(toParticle);
    float cursorRadius = 0.62;
    float cursorInfluence = (1.0 - smoothstep(0.0, cursorRadius, cursorDist)) * heroActive * (1.0 - st * 0.6) * assembleEase;

    vec2 pushDir = cursorDist > 0.0001 ? toParticle / cursorDist : vec2(0.0, 1.0);
    vec2 swirlDir = vec2(-pushDir.y, pushDir.x);
    float pushStrength = cursorInfluence * cursorInfluence * (0.22 + uMouseSpeed * 0.24);
    portraitPos.xy += pushDir * pushStrength + swirlDir * (cursorInfluence * 0.07 * sin(uTime * 1.7 + aRandom * 6.2831));
    portraitPos.z += cursorInfluence * 0.20;

    // 2. Statement -> Available for Work Earth:
    //    Particles detach, scatter, and flow smoothly rightward into the glowing Earth
    float sandDelay = aRandom * 0.24;
    float gT = smoothstep(sandDelay, 1.0, uMix12);
    gT = gT * gT * (3.0 - 2.0 * gT);

    float sandArc = sin(gT * 3.14159);
    float driftAngle = aRandom * 6.2831 + position.y * 2.8;
    vec3 sandDisperse = vec3(
      0.35 + cos(driftAngle) * (0.4 + aRandom * 0.9),
      sin(driftAngle * 1.3 + position.x * 2.2) * (0.3 + aRandom * 0.65),
      sin(aRandom * 12.566) * 0.55
    ) * sandArc;

    // Gentle orbital shimmer on the assembled Earth
    float earthActive = gT * (1.0 - uMix23);
    vec3 earthTarget = aTarget2;
    earthTarget.x += sin(uTime * 0.45 + aRandom * 6.2831) * 0.004 * earthActive;
    earthTarget.y += cos(uTime * 0.4 + aRandom * 6.2831) * 0.004 * earthActive;

    vec3 pos = mix(portraitPos, earthTarget, gT) + sandDisperse * (1.0 - uMix23);
    pos = mix(pos, aTarget3, uMix23);

    // Subtle organic shimmer & gentle orbital flow on the 3D Lightbulb
    vec3 bulbPos = aTarget4;
    float bulbActive = uMix34 * (1.0 - uWorksMix);
    bulbPos.x += sin(uTime * 0.55 + aRandom * 6.2831) * 0.004 * bulbActive;
    bulbPos.y += cos(uTime * 0.48 + aRandom * 6.2831) * 0.004 * bulbActive;
    pos = mix(pos, bulbPos, uMix34);

    // Selected Works: particles disperse widely across the entire background
    float wT = uWorksMix * uWorksMix * (3.0 - 2.0 * uWorksMix);
    vec3 worksPos = aTargetWorks;
    worksPos.x += sin(uTime * 0.32 + aRandom * 6.2831) * 0.14 * wT;
    worksPos.y += cos(uTime * 0.28 + aRandom * 6.2831) * 0.12 * wT;
    worksPos.z += sin(uTime * 0.24 + aRandom * 3.1415) * 0.08 * wT;
    worksPos.x += uMouseParallax.x * 0.12 * wT;
    worksPos.y += uMouseParallax.y * 0.08 * wT;

    pos = mix(pos, worksPos, wT);
    pos = mix(pos, aTarget5, uMix45);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float baseSize = 1.0 + aRandom * 0.42 + aBrightness * 0.38 + wT * 0.25 * (1.0 - uMix45);
    gl_PointSize = baseSize * uPixelRatio * (3.9 / max(1.0, -mvPosition.z));

    float portraitBright = mix(aBrightness, 0.78, uMix12);
    float shimmer = 0.94 + 0.06 * sin(uTime * 1.3 + aRandom * 10.0);
    vBrightness = portraitBright;
    vGlobeColor = aGlobeColor;
    vGlobeMix = gT * (1.0 - smoothstep(0.0, 0.75, uMix23));
    vBulbColor = aBulbColor;
    vBulbMix = uMix34 * (1.0 - smoothstep(0.0, 0.65, uWorksMix));
    float worksFade = 1.0 - wT * (1.0 - uMix45) * 0.32;
    float contactFade = 1.0 - smoothstep(0.0, 0.75, uMix45);
    vAlpha = (0.24 + portraitBright * 0.56) * shimmer * worksFade * contactFade;
  }
`;

const FRAGMENT_SHADER = `
  varying float vAlpha;
  varying float vBrightness;
  varying vec3 vGlobeColor;
  varying float vGlobeMix;
  varying vec3 vBulbColor;
  varying float vBulbMix;

  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    if (dist > 0.5) discard;

    float strength = smoothstep(0.5, 0.12, dist);

    vec3 softGray = vec3(0.55, 0.56, 0.56);
    vec3 softWhite = vec3(0.92, 0.93, 0.92);
    vec3 monoCol = mix(softGray, softWhite, vBrightness);
    vec3 col = mix(monoCol, vGlobeColor, vGlobeMix);
    col = mix(col, vBulbColor, vBulbMix);

    gl_FragColor = vec4(col, strength * vAlpha);
  }
`;

const AMBIENT_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uMouseParallax;
  uniform vec2 uMouseWorld;
  uniform float uFade;

  attribute float aRandom;
  attribute float aSize;

  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.y += mod(uTime * (0.04 + aRandom * 0.05) + aRandom * 5.0, 5.2) - 2.6 - pos.y;
    pos.x += sin(uTime * 0.35 + aRandom * 6.2831) * 0.12 - uMouseParallax.x * 0.18 * (0.4 + aRandom * 0.6);
    pos.y -= uMouseParallax.y * 0.12 * (0.4 + aRandom * 0.6);

    vec2 toCursor = pos.xy - uMouseWorld;
    float d = length(toCursor);
    float inf = 1.0 - smoothstep(0.0, 0.9, d);
    if (d > 0.0001) {
      pos.xy += (toCursor / d) * inf * 0.18;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = (aSize + inf * 1.1) * uPixelRatio * (3.6 / max(1.0, -mvPosition.z));

    float twinkle = 0.55 + 0.45 * sin(uTime * (1.1 + aRandom * 1.8) + aRandom * 20.0);
    vAlpha = (0.14 + aRandom * 0.24 + inf * 0.32) * twinkle * uFade;
  }
`;

const AMBIENT_FRAGMENT_SHADER = `
  varying float vAlpha;

  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    if (dist > 0.5) discard;
    float glow = smoothstep(0.5, 0.05, dist);
    gl_FragColor = vec4(0.86, 0.91, 0.96, glow * vAlpha);
  }
`;

export class ParticleScene {
  constructor(container) {
    this.container = container;
    this.clock = new THREE.Clock();

    this.targetMouse = new THREE.Vector2(0, 0);
    this.smoothMouse = new THREE.Vector2(0, 0);
    this.prevMouse = new THREE.Vector2(0, 0);
    this.mouseSpeed = 0;
    this.heroAssembleTarget = 1;
    this.heroAssembleCurrent = 0;

    this.state = {
      mix01: 0, // Used as uStatementT (Hero -> 3/4 Statement pose)
      mix12: 0, // Statement -> Globe
      mix23: 0, // Globe -> Location
      mix34: 0, // Location -> How I Work
      worksMix: 0, // How I Work -> Wide Dispersed Works Cloud
      mix45: 0, // Works Cloud -> Contact Frame
    };

    this.init();
    this.loadPortraitParticles();
    this.bindEvents();
    this.animate();
  }

  init() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    this.camera.position.set(0, 0.05, 4.6);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.container.appendChild(this.renderer.domElement);

    this.geometry = new THREE.BufferGeometry();
    const pos0 = new Float32Array(PARTICLE_COUNT * 3);
    const globeData = generateGlobePositions(PARTICLE_COUNT);
    const pos3 = generateLocationPositions(PARTICLE_COUNT);
    const bulbData = generateHelixPositions(PARTICLE_COUNT);
    const posWorks = generateWorksCloudPositions(PARTICLE_COUNT);
    const pos5 = generateFramePositions(PARTICLE_COUNT);

    const randoms = new Float32Array(PARTICLE_COUNT);
    const brightness = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      randoms[i] = Math.random();
      brightness[i] = 0.0;
    }

    this.geometry.setAttribute("position", new THREE.BufferAttribute(pos0, 3));
    this.geometry.setAttribute("aTarget2", new THREE.BufferAttribute(globeData.positions, 3));
    this.geometry.setAttribute("aGlobeColor", new THREE.BufferAttribute(globeData.colors, 3));
    this.geometry.setAttribute("aTarget3", new THREE.BufferAttribute(pos3, 3));
    this.geometry.setAttribute("aTarget4", new THREE.BufferAttribute(bulbData.positions, 3));
    this.geometry.setAttribute("aBulbColor", new THREE.BufferAttribute(bulbData.colors, 3));
    this.geometry.setAttribute("aTargetWorks", new THREE.BufferAttribute(posWorks, 3));
    this.geometry.setAttribute("aTarget5", new THREE.BufferAttribute(pos5, 3));
    this.geometry.setAttribute("aRandom", new THREE.BufferAttribute(randoms, 1));
    this.geometry.setAttribute("aBrightness", new THREE.BufferAttribute(brightness, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uMouseParallax: { value: new THREE.Vector2(0, 0) },
        uMouseWorld: { value: new THREE.Vector2(99, 99) },
        uMouseSpeed: { value: 0 },
        uHeroAssemble: { value: 0 },
        uStatementT: { value: 0 },
        uMix12: { value: 0 },
        uMix23: { value: 0 },
        uMix34: { value: 0 },
        uWorksMix: { value: 0 },
        uMix45: { value: 0 },
      },
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);

    // Ambient Hero particle background field
    const ambientCount = 520;
    const ambientGeo = new THREE.BufferGeometry();
    const ambientPos = new Float32Array(ambientCount * 3);
    const ambientRand = new Float32Array(ambientCount);
    const ambientSize = new Float32Array(ambientCount);
    for (let i = 0; i < ambientCount; i++) {
      ambientPos[i * 3] = (Math.random() - 0.5) * 8.4;
      ambientPos[i * 3 + 1] = (Math.random() - 0.5) * 5.2;
      ambientPos[i * 3 + 2] = -2.2 + Math.random() * 2.8;
      ambientRand[i] = Math.random();
      ambientSize[i] = 1.1 + Math.random() * 1.9;
    }
    ambientGeo.setAttribute("position", new THREE.BufferAttribute(ambientPos, 3));
    ambientGeo.setAttribute("aRandom", new THREE.BufferAttribute(ambientRand, 1));
    ambientGeo.setAttribute("aSize", new THREE.BufferAttribute(ambientSize, 1));

    this.ambientMaterial = new THREE.ShaderMaterial({
      vertexShader: AMBIENT_VERTEX_SHADER,
      fragmentShader: AMBIENT_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uMouseParallax: { value: new THREE.Vector2(0, 0) },
        uMouseWorld: { value: new THREE.Vector2(99, 99) },
        uFade: { value: 1 },
      },
    });
    this.ambientPoints = new THREE.Points(ambientGeo, this.ambientMaterial);
    this.scene.add(this.ambientPoints);
  }

  triggerHeroAssemble() {
    this.heroAssembleCurrent = 0;
    this.heroAssembleTarget = 1;
  }

  async loadPortraitParticles() {
    const [{ positions, brightness }, earthData, bdMapPositions] = await Promise.all([
      sampleFemalePortraitFromImage(PARTICLE_COUNT),
      sampleEarthGlobeFromImage(PARTICLE_COUNT),
      sampleBangladeshMapFromImage(PARTICLE_COUNT),
    ]);
    this.geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute("aBrightness", new THREE.BufferAttribute(brightness, 1));
    this.geometry.setAttribute("aTarget2", new THREE.BufferAttribute(earthData.positions, 3));
    this.geometry.setAttribute("aGlobeColor", new THREE.BufferAttribute(earthData.colors, 3));
    this.geometry.setAttribute("aTarget3", new THREE.BufferAttribute(bdMapPositions, 3));
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aBrightness.needsUpdate = true;
    this.geometry.attributes.aTarget2.needsUpdate = true;
    this.geometry.attributes.aGlobeColor.needsUpdate = true;
    this.geometry.attributes.aTarget3.needsUpdate = true;
  }

  setScrollMixes({ mix01, mix12, mix23, mix34, worksMix = 0, mix45 }) {
    this.state.mix01 = mix01;
    this.state.mix12 = mix12;
    this.state.mix23 = mix23;
    this.state.mix34 = mix34;
    this.state.worksMix = worksMix;
    this.state.mix45 = mix45;
  }

  bindEvents() {
    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      const pr = Math.min(window.devicePixelRatio, 2);
      this.renderer.setPixelRatio(pr);
      this.material.uniforms.uPixelRatio.value = pr;
      this.ambientMaterial.uniforms.uPixelRatio.value = pr;
    });

    const onPointerMove = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -((e.clientY / window.innerHeight) * 2 - 1);
      this.targetMouse.set(
        Math.max(-1, Math.min(1, nx)),
        Math.max(-1, Math.min(1, ny))
      );
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("mousemove", onPointerMove);
    document.addEventListener("mouseleave", () => this.targetMouse.set(0, 0));
    window.addEventListener("blur", () => this.targetMouse.set(0, 0));
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const elapsed = this.clock.getElapsedTime();
    const u = this.material.uniforms;
    u.uTime.value = elapsed;

    this.prevMouse.copy(this.smoothMouse);
    this.smoothMouse.lerp(this.targetMouse, 0.08);
    const moveDelta = this.smoothMouse.distanceTo(this.prevMouse);
    this.mouseSpeed = this.mouseSpeed * 0.88 + Math.min(1.0, moveDelta * 18.0) * 0.12;

    // Project normalized cursor to z = 0 plane of camera (FOV 45, z = 4.6, y = 0.05)
    const halfH = 4.6 * Math.tan((45 * Math.PI) / 360);
    const halfW = halfH * (window.innerWidth / Math.max(1, window.innerHeight));
    const worldX = this.smoothMouse.x * halfW;
    const worldY = this.smoothMouse.y * halfH + 0.05;

    this.heroAssembleCurrent += (this.heroAssembleTarget - this.heroAssembleCurrent) * 0.035;

    u.uMouseParallax.value.copy(this.smoothMouse);
    u.uMouseWorld.value.set(worldX, worldY);
    u.uMouseSpeed.value = this.mouseSpeed;
    u.uHeroAssemble.value = this.heroAssembleCurrent;

    const au = this.ambientMaterial.uniforms;
    au.uTime.value = elapsed;
    au.uMouseParallax.value.copy(this.smoothMouse);
    au.uMouseWorld.value.set(worldX, worldY);
    au.uFade.value = Math.max(0, 1 - u.uStatementT.value * 1.4);

    u.uStatementT.value += (this.state.mix01 - u.uStatementT.value) * 0.08;
    u.uMix12.value += (this.state.mix12 - u.uMix12.value) * 0.08;
    u.uMix23.value += (this.state.mix23 - u.uMix23.value) * 0.08;
    u.uMix34.value += (this.state.mix34 - u.uMix34.value) * 0.08;
    u.uWorksMix.value += (this.state.worksMix - u.uWorksMix.value) * 0.08;
    u.uMix45.value += (this.state.mix45 - u.uMix45.value) * 0.08;

    // Keep Earth centered on the right side (no full-scene offset spin)
    this.points.rotation.y = 0;
    this.points.rotation.x = 0;

    this.renderer.render(this.scene, this.camera);
  }
}
