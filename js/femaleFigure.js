// ============================================================================
// High-Density, Fine-Grained 3D Point-Cloud Shapes (65,000 particles)
// 0: Smooth, dense Female Silhouette sampled from assets/female-portrait.jpg
// 1: Fluid Atmospheric Drift (Statement)
// 2: Fine-Grained 3D Sliced Globe (Working Globally)
// 3: Refined Topographic Map & Beacon Rings (Based In)
// 4: Silky Diagonal Double-Helix Ribbon (How I Work)
// 5: Crisp Geometric Contact Frame (Get in Touch)
// ============================================================================

export const PARTICLE_COUNT = 65000;

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Samples 65,000 fine-grained, evenly distributed particles from assets/female-portrait.jpg.
 */
export function sampleFemalePortraitFromImage(count = PARTICLE_COUNT) {
  const imageUrl = new URL("../assets/female-portrait.jpg", import.meta.url).href;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      const sampleW = 640;
      const aspect = img.height / img.width;
      const sampleH = Math.round(sampleW * aspect);

      const canvas = document.createElement("canvas");
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, sampleW, sampleH);

      const { data } = ctx.getImageData(0, 0, sampleW, sampleH);
      const bgLum = (data[0] * 0.299 + data[1] * 0.587 + data[2] * 0.114) / 255;
      const threshold = bgLum + 0.014;

      const candidates = [];
      let totalWeight = 0;

      for (let y = 0; y < sampleH; y++) {
        for (let x = 0; x < sampleW; x++) {
          const idx = (y * sampleW + x) * 4;
          const lum = (data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114) / 255;
          const diff = lum - threshold;

          if (diff > 0.0) {
            const weight = 0.22 + Math.pow(Math.min(1.0, diff * 2.2), 0.52) * 0.78;
            totalWeight += weight;
            candidates.push({ x, y, lum, diff, cumWeight: totalWeight });
          }
        }
      }

      if (candidates.length === 0) {
        resolve({
          positions: generateFallbackFemalePositions(count),
          brightness: new Float32Array(count).fill(0.6),
        });
        return;
      }

      const positions = new Float32Array(count * 3);
      const brightness = new Float32Array(count);
      const rand = seededRandom(9012);

      const sceneHeight = 2.85;
      const sceneWidth = sceneHeight / aspect;

      for (let i = 0; i < count; i++) {
        const target = rand() * totalWeight;
        let lo = 0;
        let hi = candidates.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (candidates[mid].cumWeight < target) lo = mid + 1;
          else hi = mid;
        }
        const c = candidates[lo];

        const nx = (c.x + (rand() - 0.5) * 0.85) / sampleW - 0.5;
        const ny = 0.5 - (c.y + (rand() - 0.5) * 0.85) / sampleH;

        const px = nx * sceneWidth;
        const py = ny * sceneHeight - 0.08;

        const radialDist = Math.sqrt(nx * nx * 1.7 + Math.pow(ny - 0.06, 2));
        const baseCurve = Math.max(-0.22, 0.26 - radialDist * 0.58);
        const lumRelief = Math.min(0.2, c.diff * 0.22);
        const pz = baseCurve + lumRelief + (rand() - 0.5) * 0.015;

        positions[i * 3] = px;
        positions[i * 3 + 1] = py;
        positions[i * 3 + 2] = pz;

        brightness[i] = Math.min(1.0, 0.18 + Math.pow(Math.min(1.0, c.diff * 2.1), 0.72) * 0.82);
      }

      resolve({ positions, brightness });
    };

    img.onerror = () => {
      resolve({
        positions: generateFallbackFemalePositions(count),
        brightness: new Float32Array(count).fill(0.6),
      });
    };

    img.src = imageUrl;
  });
}

function generateFallbackFemalePositions(count = PARTICLE_COUNT) {
  const positions = new Float32Array(count * 3);
  const rand = seededRandom(4207);
  for (let i = 0; i < count; i++) {
    const u = rand() * Math.PI * 2;
    const v = Math.acos(2 * rand() - 1);
    positions[i * 3] = 0.55 * Math.sin(v) * Math.cos(u);
    positions[i * 3 + 1] = 0.75 * Math.cos(v);
    positions[i * 3 + 2] = 0.55 * Math.sin(v) * Math.sin(u);
  }
  return positions;
}

/**
 * 1: Exact stippled Letter "P" sampled from assets/letter-p.jpg
 *    (dark particles on light paper -> inverted luminance sampling)
 */
export function sampleLetterPFromImage(count = PARTICLE_COUNT) {
  const imageUrl = new URL("../assets/letter-p.jpg", import.meta.url).href;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      const sampleW = 640;
      const aspect = img.height / img.width;
      const sampleH = Math.round(sampleW * aspect);

      const canvas = document.createElement("canvas");
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, sampleW, sampleH);

      const { data } = ctx.getImageData(0, 0, sampleW, sampleH);
      const bgLum = (data[0] * 0.299 + data[1] * 0.587 + data[2] * 0.114) / 255;
      const threshold = 0.08;

      const candidates = [];
      let totalWeight = 0;

      for (let y = 0; y < sampleH; y++) {
        for (let x = 0; x < sampleW; x++) {
          const idx = (y * sampleW + x) * 4;
          const lum = (data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114) / 255;
          const diff = bgLum - lum - threshold;

          if (diff > 0.0) {
            const weight = 0.25 + Math.pow(Math.min(1.0, diff * 1.6), 0.75) * 0.75;
            totalWeight += weight;
            candidates.push({ x, y, diff, cumWeight: totalWeight });
          }
        }
      }

      if (candidates.length === 0) {
        resolve({
          positions: generateSwirlPositions(count),
          order: new Float32Array(count).fill(0.5),
        });
        return;
      }

      const positions = new Float32Array(count * 3);
      const order = new Float32Array(count);
      const rand = seededRandom(4409);

      const sceneHeight = 2.85;
      const sceneWidth = sceneHeight / aspect;
      const xOffset = 0.55; // Balanced right of left-aligned Statement text

      for (let i = 0; i < count; i++) {
        const target = rand() * totalWeight;
        let lo = 0;
        let hi = candidates.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (candidates[mid].cumWeight < target) lo = mid + 1;
          else hi = mid;
        }
        const c = candidates[lo];

        const nx = (c.x + (rand() - 0.5) * 0.85) / sampleW - 0.5;
        const ny = 0.5 - (c.y + (rand() - 0.5) * 0.85) / sampleH;

        positions[i * 3] = nx * sceneWidth + xOffset;
        positions[i * 3 + 1] = ny * sceneHeight;
        positions[i * 3 + 2] = (rand() - 0.5) * 0.12;

        // Progressive formation order: vertical stem (left) forms first (0.0..0.44),
        // followed by the curved upper bowl sweeping left->right (0.44..0.96)
        let baseOrder = 0.5;
        if (nx < -0.02) {
          // Vertical stem: grows smoothly from bottom to top
          const stemT = Math.max(0, Math.min(1, (ny + 0.42) / 0.84));
          baseOrder = stemT * 0.42;
        } else {
          // Curved upper bowl: grows outward from stem junction toward outer curve
          const bowlT = Math.max(0, Math.min(1, (nx + 0.02) / 0.36));
          baseOrder = 0.44 + bowlT * 0.50;
        }
        order[i] = Math.max(0, Math.min(1, baseOrder + (rand() - 0.5) * 0.08));
      }

      resolve({ positions, order });
    };

    img.onerror = () =>
      resolve({
        positions: generateSwirlPositions(count),
        order: new Float32Array(count).fill(0.5),
      });
    img.src = imageUrl;
  });
}

/**
 * Fallback 1: Smooth fluid ribbon wave for Statement section
 */
export function generateSwirlPositions(count = PARTICLE_COUNT) {
  const positions = new Float32Array(count * 3);
  const rand = seededRandom(1103);

  for (let i = 0; i < count; i++) {
    const t = i / count;
    const band = (rand() - 0.5) * 0.38;
    const angle = t * Math.PI * 8 + band;
    const radius = 0.75 + t * 2.4 + (rand() - 0.5) * 0.22;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = (t - 0.5) * 2.5 + Math.sin(angle * 1.5) * 0.25 + band * 0.4;
    positions[i * 3 + 2] = Math.sin(angle) * radius * 0.65 - 0.35;
  }
  return positions;
}

/**
 * 2: Ultra-detailed 3D Particle Earth sampled from assets/earth-globe.jpg
 *    (masks out the left-side "Available for Work" text so only the glowing
 *    Earth, continents, atmospheric rim, and dotted orbital trails are sampled)
 */
export function sampleEarthGlobeFromImage(count = PARTICLE_COUNT) {
  const imageUrl = new URL("../assets/earth-globe.jpg", import.meta.url).href;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      const sampleW = 760;
      const aspect = img.height / img.width;
      const sampleH = Math.round(sampleW * aspect);

      const canvas = document.createElement("canvas");
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, sampleW, sampleH);

      const { data } = ctx.getImageData(0, 0, sampleW, sampleH);
      const candidates = [];
      let totalWeight = 0;

      for (let y = 0; y < sampleH; y++) {
        const vNorm = y / sampleH;
        for (let x = 0; x < sampleW; x++) {
          const uNorm = x / sampleW;
          // Exclude left-side "Available for Work" typography & cyan line
          if (uNorm < 0.37 && vNorm > 0.32 && vNorm < 0.80) continue;

          const idx = (y * sampleW + x) * 4;
          const r = data[idx] / 255;
          const g = data[idx + 1] / 255;
          const b = data[idx + 2] / 255;
          const lum = r * 0.299 + g * 0.587 + b * 0.114;

          if (lum > 0.045) {
            const weight = Math.pow(lum, 0.85);
            totalWeight += weight;
            candidates.push({ x, y, r, g, b, lum, cumWeight: totalWeight });
          }
        }
      }

      if (candidates.length === 0) {
        resolve(generateGlobePositions(count));
        return;
      }

      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const rand = seededRandom(2207);

      const sceneHeight = 3.72;
      const sceneWidth = sceneHeight / aspect;

      // Approximate Earth center in scene coordinates for 3D spherical Z projection
      const earthCx = 0.62;
      const earthCy = -0.08;
      const earthR = 1.48;

      for (let i = 0; i < count; i++) {
        const target = rand() * totalWeight;
        let lo = 0;
        let hi = candidates.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (candidates[mid].cumWeight < target) lo = mid + 1;
          else hi = mid;
        }
        const c = candidates[lo];

        const nx = (c.x + (rand() - 0.5) * 0.8) / sampleW - 0.5;
        const ny = 0.5 - (c.y + (rand() - 0.5) * 0.8) / sampleH;

        const px = nx * sceneWidth;
        const py = ny * sceneHeight;

        const dx = px - earthCx;
        const dy = py - earthCy;
        const r2 = dx * dx + dy * dy;
        let pz = 0;
        if (r2 < earthR * earthR) {
          pz = Math.sqrt(earthR * earthR - r2) * 0.65;
        } else {
          pz = (rand() - 0.5) * 0.25;
        }

        positions[i * 3] = px;
        positions[i * 3 + 1] = py;
        positions[i * 3 + 2] = pz;

        // Preserve luminous cyan-blue-violet palette
        const boost = 1.15;
        colors[i * 3] = Math.min(1, c.r * boost);
        colors[i * 3 + 1] = Math.min(1, c.g * boost);
        colors[i * 3 + 2] = Math.min(1, c.b * boost);
      }

      resolve({ positions, colors });
    };

    img.onerror = () => resolve(generateGlobePositions(count));
    img.src = imageUrl;
  });
}

/**
 * Fallback 2: Massive, glowing 3D Particle Earth on the right side (Western Hemisphere)
 *    with accurate North & South America coastlines, left-side shadow fade,
 *    illuminated electric-blue atmospheric right edge, and 4 orbital trails.
 */
export function generateGlobePositions(count = PARTICLE_COUNT) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const rand = seededRandom(2207);

  const cx = 1.02; // Right 60% of canvas, extending slightly beyond right & bottom edges
  const cy = -0.14;
  const R = 1.68;

  const cCyan = [0.40, 0.90, 1.00];   // Electric cyan
  const cBlue = [0.24, 0.56, 1.00];   // Electric blue
  const cViolet = [0.64, 0.32, 0.96]; // Soft violet

  function assignColor(idx, yNorm, brightness = 1.0) {
    const t = Math.max(0, Math.min(1, 0.48 - yNorm * 0.55));
    let r, g, b;
    if (t < 0.48) {
      const k = t / 0.48;
      r = cCyan[0] + (cBlue[0] - cCyan[0]) * k;
      g = cCyan[1] + (cBlue[1] - cCyan[1]) * k;
      b = cCyan[2] + (cBlue[2] - cCyan[2]) * k;
    } else {
      const k = (t - 0.48) / 0.52;
      r = cBlue[0] + (cViolet[0] - cBlue[0]) * k;
      g = cBlue[1] + (cViolet[1] - cBlue[1]) * k;
      b = cBlue[2] + (cViolet[2] - cBlue[2]) * k;
    }
    colors[idx * 3] = Math.min(1, r * brightness);
    colors[idx * 3 + 1] = Math.min(1, g * brightness);
    colors[idx * 3 + 2] = Math.min(1, b * brightness);
  }

  // Geographic polygons (lon, lat in degrees) for North America & South America
  const northAmerica = [
    [-165, 65], [-152, 71], [-135, 69], [-118, 72], [-95, 71], [-80, 63],
    [-65, 59], [-55, 51], [-63, 45], [-70, 42], [-76, 35], [-81, 25],
    [-83, 29], [-90, 29], [-97, 26], [-96, 19], [-88, 21], [-84, 11],
    [-79, 9], [-83, 8], [-92, 14], [-105, 20], [-110, 24], [-115, 31],
    [-122, 37], [-125, 48], [-135, 57], [-150, 60], [-162, 55],
  ];

  const southAmerica = [
    [-78, 9], [-72, 12], [-62, 10], [-50, 1], [-35, -6], [-38, -13],
    [-40, -22], [-48, -28], [-54, -34], [-62, -40], [-66, -48], [-68, -55],
    [-73, -53], [-75, -44], [-72, -33], [-71, -18], [-81, -5], [-79, 2],
  ];

  function pointInPoly(lon, lat, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const intersect =
        yi > lat !== yj > lat &&
        lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function lonLatToSphere(lonDeg, latDeg, centerLonDeg = -82) {
    const lon = ((lonDeg - centerLonDeg) * Math.PI) / 180;
    const lat = (latDeg * Math.PI) / 180;
    // Slight forward tilt (~16 deg) to showcase North & South America clearly
    const tilt = 0.28;
    const x = R * Math.cos(lat) * Math.sin(lon);
    const y0 = R * Math.sin(lat);
    const z0 = R * Math.cos(lat) * Math.cos(lon);
    const y = y0 * Math.cos(tilt) - z0 * Math.sin(tilt);
    const z = y0 * Math.sin(tilt) + z0 * Math.cos(tilt);
    return { x, y, z };
  }

  const coastCount = Math.floor(count * 0.24);
  const continentCount = Math.floor(count * 0.56);
  const rimCount = Math.floor(count * 0.80);
  const orbitCount = Math.floor(count * 0.94);

  let idx = 0;

  // 1. Dense coastal outlines of North & South America
  const allPolys = [northAmerica, southAmerica];
  for (; idx < coastCount; idx++) {
    const poly = idx % 2 === 0 ? northAmerica : southAmerica;
    const seg = Math.floor(rand() * poly.length);
    const a = poly[seg];
    const b = poly[(seg + 1) % poly.length];
    const t = rand();
    const lon = a[0] + (b[0] - a[0]) * t + (rand() - 0.5) * 1.4;
    const lat = a[1] + (b[1] - a[1]) * t + (rand() - 0.5) * 1.4;

    const p = lonLatToSphere(lon, lat);
    const leftShadow = Math.max(0.12, Math.min(1.0, (p.x / R + 0.82) * 0.72));
    positions[idx * 3] = cx + p.x;
    positions[idx * 3 + 1] = cy + p.y;
    positions[idx * 3 + 2] = p.z;
    assignColor(idx, p.y / R, 1.15 * leftShadow);
  }

  // 2. Interior continental stipple + faint spherical network
  while (idx < continentCount) {
    const lon = -168 + rand() * 138;
    const lat = -58 + rand() * 132;
    const inside = pointInPoly(lon, lat, northAmerica) || pointInPoly(lon, lat, southAmerica);
    const onGrid =
      Math.abs(lon % 15) < 0.55 || Math.abs(lat % 15) < 0.55;

    if (!inside && !(onGrid && rand() < 0.35)) continue;

    const p = lonLatToSphere(lon, lat);
    if (p.z < -0.2) continue;

    // Left side fades gradually into darkness
    const lightFade = Math.max(0.08, Math.min(1.0, (p.x / R + 0.68) * 0.78));
    if (lightFade < 0.25 && rand() < 0.55) continue;

    positions[idx * 3] = cx + p.x;
    positions[idx * 3 + 1] = cy + p.y;
    positions[idx * 3 + 2] = p.z;
    assignColor(idx, p.y / R, 0.95 * lightFade);
    idx++;
  }

  // 3. Illuminated electric-blue atmospheric right edge (crescent limb)
  for (; idx < rimCount; idx++) {
    const angle = (rand() - 0.5) * Math.PI * 1.18; // Right-facing limb
    const thickness = Math.pow(rand(), 2.5) * 0.14;
    const r = R + thickness;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    const z = (rand() - 0.5) * 0.32;

    positions[idx * 3] = cx + x;
    positions[idx * 3 + 1] = cy + y;
    positions[idx * 3 + 2] = z;
    assignColor(idx, y / R, 1.32);
  }

  // 4. 4 thin elliptical orbital trails wrapping around the globe at different angles
  const orbits = [
    { rx: R * 1.24, rz: R * 0.42, tiltZ: -0.34, yOff: 0.42 },
    { rx: R * 1.30, rz: R * 0.48, tiltZ: -0.20, yOff: -0.08 },
    { rx: R * 1.20, rz: R * 0.38, tiltZ: -0.42, yOff: -0.58 },
    { rx: R * 1.14, rz: R * 0.32, tiltZ: 0.18, yOff: 0.15 },
  ];
  for (; idx < orbitCount; idx++) {
    const orb = orbits[idx % orbits.length];
    const t = rand() * Math.PI * 2;
    const lx = Math.cos(t) * orb.rx;
    const lz = Math.sin(t) * orb.rz;

    const cz = Math.cos(orb.tiltZ), sz = Math.sin(orb.tiltZ);
    const rx = lx * cz;
    const ry = lx * sz + orb.yOff;

    positions[idx * 3] = cx + rx + (rand() - 0.5) * 0.012;
    positions[idx * 3 + 1] = cy + ry + (rand() - 0.5) * 0.012;
    positions[idx * 3 + 2] = lz + (rand() - 0.5) * 0.012;
    assignColor(idx, ry / R, 1.15);
  }

  // 5. Subtle floating particles outside Earth's silhouette for depth
  for (; idx < count; idx++) {
    positions[idx * 3] = (rand() - 0.5) * 8.4;
    positions[idx * 3 + 1] = (rand() - 0.5) * 5.0;
    positions[idx * 3 + 2] = -1.4 - rand() * 1.8;
    assignColor(idx, (rand() - 0.5) * 2, 0.55);
  }

  return { positions, colors };
}

/**
 * 3: Exact stippled Bangladesh Map sampled from assets/bangladesh-map.jpg
 *    (masks out the embedded "Based in Bangladesh" text & stray right dot)
 */
export function sampleBangladeshMapFromImage(count = PARTICLE_COUNT) {
  const imageUrl = new URL("../assets/bangladesh-map.jpg", import.meta.url).href;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      const sampleW = 640;
      const aspect = img.height / img.width;
      const sampleH = Math.round(sampleW * aspect);

      const canvas = document.createElement("canvas");
      canvas.width = sampleW;
      canvas.height = sampleH;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, sampleW, sampleH);

      const { data } = ctx.getImageData(0, 0, sampleW, sampleH);
      const bgLum = (data[0] * 0.299 + data[1] * 0.587 + data[2] * 0.114) / 255;
      const threshold = bgLum + 0.025;

      const candidates = [];
      let totalWeight = 0;

      for (let y = 0; y < sampleH; y++) {
        const vNorm = y / sampleH;
        for (let x = 0; x < sampleW; x++) {
          const uNorm = x / sampleW;
          // Exclude embedded "Based in Bangladesh" text (top-right) and stray dot (far-right)
          if (uNorm > 0.55 && vNorm < 0.25) continue;
          if (uNorm > 0.84 && vNorm > 0.40 && vNorm < 0.62) continue;

          const idx = (y * sampleW + x) * 4;
          const lum = (data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114) / 255;
          const diff = lum - threshold;

          if (diff > 0.0) {
            const weight = 0.25 + Math.pow(Math.min(1.0, diff * 2.0), 0.6) * 0.75;
            totalWeight += weight;
            candidates.push({ x, y, diff, cumWeight: totalWeight });
          }
        }
      }

      if (candidates.length === 0) {
        resolve(generateLocationPositions(count));
        return;
      }

      const positions = new Float32Array(count * 3);
      const rand = seededRandom(3309);
      const sceneHeight = 3.25;
      const sceneWidth = sceneHeight / aspect;

      for (let i = 0; i < count; i++) {
        const target = rand() * totalWeight;
        let lo = 0;
        let hi = candidates.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (candidates[mid].cumWeight < target) lo = mid + 1;
          else hi = mid;
        }
        const c = candidates[lo];

        const nx = (c.x + (rand() - 0.5) * 0.8) / sampleW - 0.5;
        const ny = 0.5 - (c.y + (rand() - 0.5) * 0.8) / sampleH;

        positions[i * 3] = nx * sceneWidth;
        positions[i * 3 + 1] = ny * sceneHeight;
        positions[i * 3 + 2] = (rand() - 0.5) * 0.08;
      }

      resolve(positions);
    };

    img.onerror = () => resolve(generateLocationPositions(count));
    img.src = imageUrl;
  });
}

/**
 * Fallback 3: Accurate 3D Particle Map of Bangladesh for "Based in Bangladesh" section
 */
export function generateLocationPositions(count = PARTICLE_COUNT) {
  const positions = new Float32Array(count * 3);
  const rand = seededRandom(3309);

  // Geographic polygon of Bangladesh (lon, lat) clockwise from NW Panchagarh
  const bdPolygon = [
    [88.35, 26.63], // NW Tetulia
    [89.10, 26.38],
    [89.85, 26.15], // Kurigram
    [89.85, 25.30], // Jamuna entry
    [90.55, 25.20], // Mymensingh
    [91.45, 25.18], // Sunamganj
    [92.45, 25.12], // Sylhet NE
    [92.52, 24.75],
    [91.95, 24.15], // Moulvibazar
    [91.22, 24.05], // Tripura indent
    [91.30, 23.45], // Comilla
    [91.55, 23.02], // Feni
    [92.12, 23.75], // Khagrachari
    [92.52, 23.22], // Rangamati
    [92.63, 21.85], // Bandarban
    [92.34, 20.75], // Teknaf tip
    [92.02, 21.45], // Cox's Bazar
    [91.80, 22.35], // Chittagong
    [91.45, 22.82], // Sitakunda
    [90.75, 22.65], // Meghna estuary
    [90.42, 21.85], // Kuakata / Barishal
    [89.92, 21.82],
    [89.05, 21.65], // Sundarbans SW
    [88.95, 22.38], // Satkhira
    [88.65, 23.15], // Jessore
    [88.58, 23.85], // Meherpur
    [88.02, 24.65], // Chapainawabganj W
    [88.35, 25.25], // Naogaon
    [88.15, 25.95], // Thakurgaon
  ];

  // Point-in-polygon test
  function insideBD(lon, lat) {
    let inside = false;
    for (let i = 0, j = bdPolygon.length - 1; i < bdPolygon.length; j = i++) {
      const xi = bdPolygon[i][0], yi = bdPolygon[i][1];
      const xj = bdPolygon[j][0], yj = bdPolygon[j][1];
      const intersect =
        yi > lat !== yj > lat &&
        lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  // Distance to nearest border edge for crisp edge density (like the Italy reference)
  function distToBorder(lon, lat) {
    let minD = 999;
    for (let i = 0, j = bdPolygon.length - 1; i < bdPolygon.length; j = i++) {
      const ax = bdPolygon[j][0], ay = bdPolygon[j][1];
      const bx = bdPolygon[i][0], by = bdPolygon[i][1];
      const abx = bx - ax, aby = by - ay;
      const t = Math.max(0, Math.min(1, ((lon - ax) * abx + (lat - ay) * aby) / (abx * abx + aby * aby)));
      const dx = lon - (ax + t * abx);
      const dy = lat - (ay + t * aby);
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < minD) minD = d;
    }
    return minD;
  }

  const minLon = 87.95, maxLon = 92.75;
  const minLat = 20.65, maxLat = 26.75;
  const centerLon = 90.35;
  const centerLat = 23.70;
  const scale = 0.46;

  // 30% concentrated on crisp border outline, 70% filling the landmass
  const borderCount = Math.floor(count * 0.28);

  for (let i = 0; i < borderCount; i++) {
    const seg = Math.floor(rand() * bdPolygon.length);
    const a = bdPolygon[seg];
    const b = bdPolygon[(seg + 1) % bdPolygon.length];
    const t = rand();
    const lon = a[0] + (b[0] - a[0]) * t + (rand() - 0.5) * 0.04;
    const lat = a[1] + (b[1] - a[1]) * t + (rand() - 0.5) * 0.04;

    positions[i * 3] = (lon - centerLon) * scale - 0.15;
    positions[i * 3 + 1] = (lat - centerLat) * scale;
    positions[i * 3 + 2] = (rand() - 0.5) * 0.08;
  }

  let placed = borderCount;
  while (placed < count) {
    const lon = minLon + rand() * (maxLon - minLon);
    const lat = minLat + rand() * (maxLat - minLat);
    if (!insideBD(lon, lat)) continue;

    // Slightly denser near borders for sculpted depth
    const dEdge = distToBorder(lon, lat);
    if (dEdge > 0.35 && rand() < 0.35) continue;

    positions[placed * 3] = (lon - centerLon) * scale - 0.15;
    positions[placed * 3 + 1] = (lat - centerLat) * scale;
    positions[placed * 3 + 2] = Math.sin(lon * 2.5) * Math.cos(lat * 2.5) * 0.06 + (rand() - 0.5) * 0.04;
    placed++;
  }

  return positions;
}

/**
 * 4: Sculptural 3D Particle Lightbulb + Flowing 3D Spiral Particle Streams
 *    for "How I Work" section (pure black background, electric cyan, icy blue,
 *    royal blue, and subtle violet particles; slightly angled 3D perspective)
 */
export function generateHelixPositions(count = PARTICLE_COUNT) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const rand = seededRandom(5501);

  const cx = -0.98;
  const cy = 0.05;
  const s = 0.88; // Compact sculptural scale for generous negative space

  const cIce = [0.74, 0.94, 1.00];      // Icy blue highlight
  const cCyan = [0.24, 0.88, 1.00];     // Electric cyan
  const cRoyal = [0.20, 0.44, 0.96];    // Royal blue
  const cViolet = [0.56, 0.30, 0.94];   // Subtle violet shadow

  function setCol(idx, t, boost = 1.0) {
    // 0.0 = icy blue -> 0.35 = electric cyan -> 0.70 = royal blue -> 1.0 = violet
    let r, g, b;
    if (t < 0.35) {
      const k = t / 0.35;
      r = cIce[0] + (cCyan[0] - cIce[0]) * k;
      g = cIce[1] + (cCyan[1] - cIce[1]) * k;
      b = cIce[2] + (cCyan[2] - cIce[2]) * k;
    } else if (t < 0.70) {
      const k = (t - 0.35) / 0.35;
      r = cCyan[0] + (cRoyal[0] - cCyan[0]) * k;
      g = cCyan[1] + (cRoyal[1] - cCyan[1]) * k;
      b = cCyan[2] + (cRoyal[2] - cCyan[2]) * k;
    } else {
      const k = (t - 0.70) / 0.30;
      r = cRoyal[0] + (cViolet[0] - cRoyal[0]) * k;
      g = cRoyal[1] + (cViolet[1] - cRoyal[1]) * k;
      b = cRoyal[2] + (cViolet[2] - cRoyal[2]) * k;
    }
    colors[idx * 3] = Math.min(1, r * boost);
    colors[idx * 3 + 1] = Math.min(1, g * boost);
    colors[idx * 3 + 2] = Math.min(1, b * boost);
  }

  // Slightly angled 3D perspective transform (subtle yaw + pitch)
  const yaw = -0.22;
  const pitch = 0.16;
  const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
  const cpitch = Math.cos(pitch), spitch = Math.sin(pitch);

  function placePoint(idx, lx, ly, lz, colorT, boost) {
    // Rotate by yaw (Y) then pitch (X)
    const x1 = lx * cyaw + lz * syaw;
    const z1 = -lx * syaw + lz * cyaw;
    const y2 = ly * cpitch - z1 * spitch;
    const z2 = ly * spitch + z1 * cpitch;

    positions[idx * 3] = cx + x1 * s;
    positions[idx * 3 + 1] = cy + y2 * s;
    positions[idx * 3 + 2] = z2 * s;
    setCol(idx, Math.max(0, Math.min(1, colorT)), boost);
  }

  function bulbRadius(y) {
    if (y >= 0.32) {
      const dy = (y - 0.32) / 0.74;
      return Math.sqrt(Math.max(0, 1 - dy * dy)) * 0.74;
    }
    const t = (0.32 - y) / 1.04;
    const smooth = t * t * (3 - 2 * t);
    return 0.74 - smooth * 0.47;
  }

  const glassEnd = Math.floor(count * 0.56);
  const filamentEnd = Math.floor(count * 0.68);
  const baseEnd = Math.floor(count * 0.82);

  let i = 0;

  // 1. Sculptural Glass Bulb Surface (even spherical distribution + Fresnel rim glow)
  for (; i < glassEnd; i++) {
    const u = rand();
    const y = -0.72 + Math.pow(u, 0.90) * 1.78;
    const maxR = bulbRadius(y);
    const angle = rand() * Math.PI * 2;

    // Fresnel-like rim concentration on 3D surface (sin^2 view angle)
    const onRim = rand() < 0.65;
    const radialScale = onRim
      ? 0.92 + Math.pow(rand(), 2.0) * 0.11
      : 0.45 + Math.pow(rand(), 0.6) * 0.50;

    const r = maxR * radialScale;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;

    // Cinematic lighting: bright cyan highlights on upper-right, deep blue/violet in lower shadows
    const upperLight = Math.max(0, (y + 0.5) / 1.6) * 0.6 + Math.max(0, x / 0.8) * 0.25;
    const colorT = 0.88 - upperLight * 0.75;
    const rimBoost = onRim ? 0.85 + Math.max(0, y * 0.28 + x * 0.22) : 0.42 + (z / Math.max(0.1, maxR)) * 0.22;

    placePoint(i, x, y, z, colorT, Math.max(0.16, rimBoost));
  }

  // 2. Delicate Inner Filament & Support Stem
  for (; i < filamentEnd; i++) {
    const p = (i - glassEnd) / (filamentEnd - glassEnd);
    let x = 0, y = 0, z = 0;
    if (p < 0.42) {
      const side = i % 2 === 0 ? -1 : 1;
      const t = rand();
      y = -0.66 + t * 0.92;
      x = side * (0.055 + t * 0.075) + (rand() - 0.5) * 0.012;
      z = (rand() - 0.5) * 0.025;
    } else {
      const t = rand() * Math.PI;
      const coil = Math.sin(t * 16.0) * 0.02;
      x = Math.cos(t) * 0.17 + (rand() - 0.5) * 0.012;
      y = 0.28 + Math.sin(t) * 0.20 + coil;
      z = Math.cos(t * 16.0) * 0.02;
    }
    placePoint(i, x, y, z, 0.08, 1.25);
  }

  // 3. Dimensional Threaded Screw Base (y in [-1.14, -0.72])
  for (; i < baseEnd; i++) {
    const t = rand();
    const y = -0.72 - t * 0.42;
    const angle = rand() * Math.PI * 2;
    const isTip = t > 0.78;
    const baseR = isTip ? 0.25 * (1 - (t - 0.78) / 0.26) : 0.26 + Math.sin(t * Math.PI * 6.0) * 0.024;
    const radial = 0.86 + rand() * 0.14;

    placePoint(
      i,
      Math.cos(angle) * baseR * radial,
      y,
      Math.sin(angle) * baseR * radial,
      0.72 + t * 0.28,
      0.78 + Math.max(0, Math.cos(angle)) * 0.22
    );
  }

  // 4. Flowing 3D Spiral / Orbital Particle Streams wrapping around the bulb
  //    (True 3D tilted ellipses with pitch + roll so they curve gracefully in front & behind)
  const streams = [
    { rx: 0.96, rz: 0.82, yStart: -0.55, yEnd: 0.65, tiltZ: -0.28, tiltX: 0.58, turns: 1.15 },
    { rx: 1.04, rz: 0.88, yStart: 0.45, yEnd: -0.75, tiltZ: 0.24, tiltX: 0.52, turns: 1.05 },
  ];
  for (; i < count; i++) {
    const st = streams[i % streams.length];
    const u = rand();
    const theta = u * Math.PI * 2 * st.turns;
    const spread = (rand() - 0.5) * 0.075;

    const lx = Math.cos(theta) * (st.rx + spread);
    const lz = Math.sin(theta) * (st.rz + spread);
    const lyBase = st.yStart + (st.yEnd - st.yStart) * u;

    // Apply 3D pitch (X) and roll (Z) so the stream wraps around the bulb with real depth
    const cX = Math.cos(st.tiltX), sX = Math.sin(st.tiltX);
    const y1 = lyBase * cX - lz * sX;
    const z1 = lyBase * sX + lz * cX;

    const cZ = Math.cos(st.tiltZ), sZ = Math.sin(st.tiltZ);
    const x2 = lx * cZ - y1 * sZ;
    const y2 = lx * sZ + y1 * cZ;

    // Taper brightness smoothly at stream ends and behind the bulb
    const endFade = Math.sin(u * Math.PI);
    const depthFade = z1 > 0 ? 1.05 : 0.45;
    placePoint(
      i,
      x2 + (rand() - 0.5) * 0.02,
      y2 + (rand() - 0.5) * 0.02,
      z1 + (rand() - 0.5) * 0.02,
      0.18 + u * 0.72,
      (0.35 + endFade * 0.75) * depthFade
    );
  }

  return { positions, colors };
}

/**
 * 5: Wide dispersed ambient particle field for Selected Works (ennisz.com style)
 */
export function generateWorksCloudPositions(count = PARTICLE_COUNT) {
  const positions = new Float32Array(count * 3);
  const rand = seededRandom(8821);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * 9.2;
    positions[i * 3 + 1] = (rand() - 0.5) * 5.6;
    positions[i * 3 + 2] = (rand() - 0.5) * 3.4 - 0.6;
  }
  return positions;
}

/**
 * 6: Crisp Geometric Rectangular Frame for Contacts section
 */
export function generateFramePositions(count = PARTICLE_COUNT) {
  const positions = new Float32Array(count * 3);
  const rand = seededRandom(7717);
  const w = 2.7;
  const h = 1.65;

  for (let i = 0; i < count; i++) {
    const edge = Math.floor(rand() * 4);
    const t = rand() * 2 - 1;
    const jitter = (rand() - 0.5) * 0.025;
    const z = (rand() - 0.5) * 0.08;

    let x = 0;
    let y = 0;
    if (edge === 0) {
      x = t * w;
      y = h + jitter;
    } else if (edge === 1) {
      x = t * w;
      y = -h + jitter;
    } else if (edge === 2) {
      x = -w + jitter;
      y = t * h;
    } else {
      x = w + jitter;
      y = t * h;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
  }
  return positions;
}
