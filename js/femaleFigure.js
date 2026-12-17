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

      const sceneHeight = 3.45;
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
        const py = ny * sceneHeight - 0.04;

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
 * 2: Fine-grained, evenly distributed sliced 3D Globe for "Working Globally"
 */
export function generateGlobePositions(count = PARTICLE_COUNT) {
  const positions = new Float32Array(count * 3);
  const rand = seededRandom(2207);
  const slices = 34;

  for (let i = 0; i < count; i++) {
    const slice = Math.floor(rand() * slices);
    const lat = ((slice + 0.5) / slices) * Math.PI - Math.PI / 2;
    const lon = rand() * Math.PI * 2;
    const r = 1.28 + (rand() - 0.5) * 0.008;

    positions[i * 3] = r * Math.cos(lat) * Math.cos(lon);
    positions[i * 3 + 1] = r * Math.sin(lat);
    positions[i * 3 + 2] = r * Math.cos(lat) * Math.sin(lon);
  }
  return positions;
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
 * 4: Smooth, non-helical sweeping particle stream for "How I Work"
 */
export function generateHelixPositions(count = PARTICLE_COUNT) {
  const positions = new Float32Array(count * 3);
  const rand = seededRandom(5501);

  for (let i = 0; i < count; i++) {
    const t = rand();
    const spread = (rand() - 0.5) * 0.65;
    const depth = (rand() - 0.5) * 0.45;

    // Gentle S-sweep on the left side beside right-aligned "How I Work" copy
    const x = -0.85 + Math.sin(t * Math.PI * 1.4) * 0.48 + spread * 0.55;
    const y = (t - 0.5) * 3.1 + spread * 0.3;
    const z = Math.cos(t * Math.PI * 1.4) * 0.25 + depth;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
  }
  return positions;
}

/**
 * 5: Crisp Geometric Rectangular Frame for Contacts section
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
