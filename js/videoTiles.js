// ============================================================================
// WebGL Media Tiles for Selected Works & Case Study Previews
// Renders real .png images and .mp4 videos with object-fit: cover framing
// and subtle edge-wave ripple distortion on hover (like ingrassiadaniel.it).
// ============================================================================

import * as THREE from "https://esm.sh/three@0.170.0";

const TILE_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const TILE_FRAGMENT = `
  uniform sampler2D uTexture;
  uniform float uHasTexture;
  uniform float uTime;
  uniform float uHover;
  uniform vec2 uResolution;
  uniform vec2 uMediaSize;
  uniform vec3 uColorA;
  uniform float uSeed;

  varying vec2 vUv;

  vec2 coverUv(vec2 uv, vec2 res, vec2 media) {
    float resRatio = res.x / max(1.0, res.y);
    float mediaRatio = media.x / max(1.0, media.y);
    vec2 s = vec2(1.0);
    if (resRatio > mediaRatio) {
      s.y = mediaRatio / resRatio;
    } else {
      s.x = resRatio / mediaRatio;
    }
    return (uv - 0.5) * s + 0.5;
  }

  void main() {
    vec2 uv = coverUv(vUv, uResolution, uMediaSize);

    // Subtle edge wave distortion amplified on hover
    float edgeMask = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x)
                   * smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
    float ripple = sin(vUv.y * 18.0 - uTime * 3.2 + uSeed) * 0.012 * (0.18 + uHover * 1.45);
    uv.x += ripple * (1.0 - edgeMask * 0.7);

    // Gentle zoom on hover
    uv = (uv - 0.5) / (1.0 + uHover * 0.035) + 0.5;

    if (uHasTexture > 0.5) {
      vec4 tex = texture2D(uTexture, clamp(uv, 0.001, 0.999));
      gl_FragColor = vec4(tex.rgb, 1.0);
    } else {
      float wave = sin(uv.x * 5.0 + uTime * 0.6 + uSeed) * cos(uv.y * 4.0 - uTime * 0.5);
      float gridX = smoothstep(0.985, 1.0, abs(sin(uv.x * 3.14159 * 6.0)));
      float gridY = smoothstep(0.985, 1.0, abs(sin(uv.y * 3.14159 * 4.0)));
      vec3 base = vec3(0.095, 0.094, 0.105) + uColorA * (0.09 + 0.06 * wave + uHover * 0.08);
      base += vec3(0.94, 0.95, 0.94) * (gridX + gridY) * 0.05;
      gl_FragColor = vec4(base, 1.0);
    }
  }
`;

export function mountWebGLTile(container, project, seed = 1.0) {
  const palette = project?.palette || ["#f0f2f0", "#f4ce15", "#379777"];
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth || 400, container.clientHeight || 250);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();

  const material = new THREE.ShaderMaterial({
    vertexShader: TILE_VERTEX,
    fragmentShader: TILE_FRAGMENT,
    uniforms: {
      uTexture: { value: null },
      uHasTexture: { value: 0 },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uResolution: {
        value: new THREE.Vector2(container.clientWidth || 400, container.clientHeight || 250),
      },
      uMediaSize: { value: new THREE.Vector2(16, 10) },
      uColorA: { value: new THREE.Color(palette[0]) },
      uSeed: { value: seed },
    },
  });

  const mediaUrl = project?.mediaUrl
    ? new URL("../" + project.mediaUrl, import.meta.url).href
    : null;

  if (mediaUrl && project.mediaType === "video") {
    const video = document.createElement("video");
    video.src = mediaUrl;
    video.crossOrigin = "anonymous";
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;

    video.addEventListener("loadedmetadata", () => {
      material.uniforms.uMediaSize.value.set(
        video.videoWidth || 16,
        video.videoHeight || 10
      );
      const videoTex = new THREE.VideoTexture(video);
      videoTex.colorSpace = THREE.SRGBColorSpace;
      videoTex.minFilter = THREE.LinearFilter;
      videoTex.magFilter = THREE.LinearFilter;
      material.uniforms.uTexture.value = videoTex;
      material.uniforms.uHasTexture.value = 1;
      video.play().catch(() => {});
    });
  } else if (mediaUrl) {
    const loader = new THREE.TextureLoader();
    loader.load(mediaUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      material.uniforms.uMediaSize.value.set(
        tex.image?.width || 16,
        tex.image?.height || 10
      );
      material.uniforms.uTexture.value = tex;
      material.uniforms.uHasTexture.value = 1;
    });
  }

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  let targetHover = 0;
  const host = container.closest(".project-card") || container;
  host.addEventListener("pointerenter", () => (targetHover = 1));
  host.addEventListener("pointerleave", () => (targetHover = 0));

  const resizeObserver = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w > 0 && h > 0) {
      renderer.setSize(w, h);
      material.uniforms.uResolution.value.set(w, h);
    }
  });
  resizeObserver.observe(container);

  const clock = new THREE.Clock();
  function render() {
    requestAnimationFrame(render);
    material.uniforms.uTime.value = clock.getElapsedTime();
    material.uniforms.uHover.value += (targetHover - material.uniforms.uHover.value) * 0.08;
    renderer.render(scene, camera);
  }
  render();
}
