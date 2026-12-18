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
  sampleBangladeshMapFromImage,
  generateGlobePositions,
  generateLocationPositions,
  generateHelixPositions,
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
  uniform float uMix34;        // Location -> Helix
  uniform float uMix45;        // Helix -> Frame

  attribute vec3 aTarget2;
  attribute vec3 aTarget3;
  attribute vec3 aTarget4;
  attribute vec3 aTarget5;
  attribute float aRandom;
  attribute float aBrightness;

  varying float vAlpha;
  varying float vBrightness;
  varying float vCursorGlow;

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

    // 2. Statement -> Globe:
    //    Dissolve the entire portrait into swirling 3D sand particles, then coalesce into Globe
    float sandPhase = sin(clamp(uMix12, 0.0, 1.0) * 3.14159265);
    sandPhase = pow(max(0.0, sandPhase), 0.85);

    vec3 sandDir = normalize(vec3(
      sin(aRandom * 62.8318 + position.y * 3.4) + 0.35 * cos(position.x * 5.0 + aRandom * 12.0),
      cos(aRandom * 43.9822 + position.x * 3.1) + 0.35 * sin(position.y * 4.5 + aRandom * 9.0),
      sin(aRandom * 25.1327 + position.x * 2.7 + position.y * 2.3)
    ) + vec3(0.001));

    float sandDist = (0.55 + aRandom * 1.45) * sandPhase;
    vec3 sandTurb = vec3(
      sin(uTime * 2.1 + aRandom * 21.0 + position.y * 3.0),
      cos(uTime * 1.8 + aRandom * 17.0 + position.x * 3.0),
      sin(uTime * 1.6 + aRandom * 13.0)
    ) * 0.16 * sandPhase;

    float centerT = smoothstep(0.0, 0.45, uMix12);
    vec3 sandPortrait = portraitPos;
    sandPortrait.x = mix(portraitPos.x, portraitPos.x - 1.15 * st, centerT);
    sandPortrait += sandDir * sandDist + sandTurb;

    float globeMorphT = smoothstep(0.28, 1.0, uMix12);
    globeMorphT = globeMorphT * globeMorphT * (3.0 - 2.0 * globeMorphT);

    vec3 pos = mix(sandPortrait, aTarget2, globeMorphT);
    pos = mix(pos, aTarget3, uMix23);
    pos = mix(pos, aTarget4, uMix34);
    pos = mix(pos, aTarget5, uMix45);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float baseSize = 1.3 + aRandom * 0.52 + aBrightness * 0.46 + cursorInfluence * 0.85;
    gl_PointSize = baseSize * uPixelRatio * (3.9 / max(1.0, -mvPosition.z));

    float portraitBright = mix(aBrightness, 0.70, uMix12);
    float shimmer = 0.93 + 0.07 * sin(uTime * 1.4 + aRandom * 10.0);
    vBrightness = clamp(portraitBright + cursorInfluence * 0.45, 0.0, 1.0);
    vCursorGlow = cursorInfluence;
    vAlpha = (0.26 + portraitBright * 0.58 + cursorInfluence * 0.22) * shimmer * mix(0.25, 1.0, assembleEase);
  }
`;

const FRAGMENT_SHADER = `
  varying float vAlpha;
  varying float vBrightness;
  varying float vCursorGlow;

  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    if (dist > 0.5) discard;

    float strength = smoothstep(0.5, 0.12, dist);

    vec3 softGray = vec3(0.56, 0.57, 0.58);
    vec3 softWhite = vec3(0.95, 0.96, 0.95);
    vec3 orbTint = vec3(0.88, 0.94, 1.0);
    vec3 col = mix(softGray, softWhite, vBrightness);
    col = mix(col, orbTint, vCursorGlow * 0.55);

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
      mix34: 0, // Location -> Helix
      mix45: 0, // Helix -> Frame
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
    const pos2 = generateGlobePositions(PARTICLE_COUNT);
    const pos3 = generateLocationPositions(PARTICLE_COUNT);
    const pos4 = generateHelixPositions(PARTICLE_COUNT);
    const pos5 = generateFramePositions(PARTICLE_COUNT);

    const randoms = new Float32Array(PARTICLE_COUNT);
    const brightness = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      randoms[i] = Math.random();
      brightness[i] = 0.0;
    }

    this.geometry.setAttribute("position", new THREE.BufferAttribute(pos0, 3));
    this.geometry.setAttribute("aTarget2", new THREE.BufferAttribute(pos2, 3));
    this.geometry.setAttribute("aTarget3", new THREE.BufferAttribute(pos3, 3));
    this.geometry.setAttribute("aTarget4", new THREE.BufferAttribute(pos4, 3));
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
    const [{ positions, brightness }, bdMapPositions] = await Promise.all([
      sampleFemalePortraitFromImage(PARTICLE_COUNT),
      sampleBangladeshMapFromImage(PARTICLE_COUNT),
    ]);
    this.geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute("aBrightness", new THREE.BufferAttribute(brightness, 1));
    this.geometry.setAttribute("aTarget3", new THREE.BufferAttribute(bdMapPositions, 3));
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aBrightness.needsUpdate = true;
    this.geometry.attributes.aTarget3.needsUpdate = true;
  }

  setScrollMixes({ mix01, mix12, mix23, mix34, mix45 }) {
    this.state.mix01 = mix01;
    this.state.mix12 = mix12;
    this.state.mix23 = mix23;
    this.state.mix34 = mix34;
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
    u.uMix45.value += (this.state.mix45 - u.uMix45.value) * 0.08;

    // Rotate globe during Section 3
    const globeSpin = u.uMix12.value * (1 - u.uMix23.value);
    this.points.rotation.y = globeSpin * elapsed * 0.22;
    this.points.rotation.x = 0;

    this.renderer.render(this.scene, this.camera);
  }
}
