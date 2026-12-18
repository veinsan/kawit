export const TOTAL_POINTS = 9600;

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

type ShapeBuffer = {
  positions: Float32Array;
  colors: Float32Array;
  meta: Float32Array; // [size, alpha, role, extra]
};

function createWriter(seed: number) {
  const rand = makeRng(seed);
  const positions = new Float32Array(TOTAL_POINTS * 3);
  const colors = new Float32Array(TOTAL_POINTS * 3);
  const meta = new Float32Array(TOTAL_POINTS * 4);
  let idx = 0;

  const push = (
    x: number,
    y: number,
    z: number,
    r: number,
    g: number,
    b: number,
    size: number,
    alpha: number,
    role: number,
    extra = 0,
  ) => {
    if (idx >= TOTAL_POINTS) return;
    const i3 = idx * 3;
    const i4 = idx * 4;
    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;
    colors[i3] = r;
    colors[i3 + 1] = g;
    colors[i3 + 2] = b;
    meta[i4] = size;
    meta[i4 + 1] = alpha;
    meta[i4 + 2] = role;
    meta[i4 + 3] = extra;
    idx += 1;
  };

  return {
    rand,
    push,
    count: () => idx,
    finish: (): ShapeBuffer => ({ positions, colors, meta }),
  };
}

/**
 * Shape 0: "01 Status Kawasan hutan"
 * Sculpted agroforestry shade-coffee parcel on Perhutani hillside:
 * concentric topographic contours, surveyed polygon + 6 corner beacons,
 * coffee understory rows, and 5 shade trees with boughs & umbrella canopies.
 */
function buildAgroforestryShape(): ShapeBuffer {
  const w = createWriter(20261230);
  const { rand, push } = w;

  const groundY = (x: number, z: number) =>
    Math.sin(x * 0.48) * 0.24 + Math.cos(z * 0.52 + x * 0.18) * 0.2 - 0.72;

  // 1. Topographic hillside contour rings (~1,080 pts)
  const ringRadii = [1.85, 2.3, 2.75, 3.2, 3.65, 4.1];
  for (let ri = 0; ri < ringRadii.length; ri++) {
    const baseR = ringRadii[ri];
    const pts = 150 + ri * 12;
    const fade = 1 - ri * 0.08;
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const wobble = 1 + 0.08 * Math.sin(a * 3 + ri) + 0.05 * Math.cos(a * 5 - ri);
      const x = Math.cos(a) * baseR * wobble;
      const z = Math.sin(a) * baseR * wobble * 0.92;
      push(x, groundY(x, z), z, 0.26, 0.58, 0.9, 2.6, 0.42 * fade, 0, ri);
    }
  }

  // 2. Surveyed parcel boundary polygon + 6 vertical corner beacons (~900 pts)
  const poly: [number, number][] = [
    [-2.25, -1.55],
    [0.45, -2.15],
    [2.45, -0.85],
    [2.15, 1.65],
    [-0.3, 2.25],
    [-2.45, 0.75],
  ];
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i];
    const [x2, z2] = poly[(i + 1) % poly.length];
    const edgeSteps = 120;
    for (let s = 0; s < edgeSteps; s++) {
      const t = s / edgeSteps;
      const x = lerp(x1, x2, t);
      const z = lerp(z1, z2, t);
      const y = groundY(x, z) + 0.09;
      push(x, y, z, 0.92, 0.96, 1.0, 4.7, 0.98, 1, i);
    }
    // Corner survey beacon spire
    const by = groundY(x1, z1);
    for (let k = 0; k < 28; k++) {
      const frac = k / 27;
      const isTip = frac > 0.82;
      push(
        x1,
        by + 0.09 + frac * 0.55,
        z1,
        isTip ? 1.0 : 0.78,
        isTip ? 0.84 : 0.92,
        isTip ? 0.42 : 1.0,
        isTip ? 5.6 : 3.8,
        0.96,
        1,
        i,
      );
    }
  }

  // 3. Contoured coffee understory rows inside the parcel (~1,860 pts)
  for (let row = -5; row <= 5; row++) {
    const zBase = row * 0.33;
    for (let col = -7; col <= 7; col++) {
      const xBase = col * 0.27 + (row % 2) * 0.11;
      if (Math.hypot(xBase * 0.88, zBase * 1.04) > 2.02) continue;
      const gy = groundY(xBase, zBase);
      for (let k = 0; k < 7; k++) {
        const angle = rand() * Math.PI * 2;
        const r = 0.04 + rand() * 0.09;
        const bx = xBase + Math.cos(angle) * r;
        const bz = zBase + Math.sin(angle) * r;
        const by = gy + 0.16 + rand() * 0.36;
        const tint = 0.85 + rand() * 0.15;
        push(bx, by, bz, 0.32 * tint, 0.84 * tint, 0.72 * tint, 3.8, 0.88, 2, row);
      }
    }
  }

  // 4. Sculpted shade trees (trunks, spreading boughs, dense umbrella crowns)
  const trees = [
    { x: -1.12, z: -0.72, h: 1.65, r: 1.08 },
    { x: 0.95, z: -0.88, h: 1.85, r: 1.18 },
    { x: 0.04, z: 0.24, h: 2.08, r: 1.32 },
    { x: -1.18, z: 0.92, h: 1.52, r: 0.96 },
    { x: 1.18, z: 0.84, h: 1.58, r: 1.02 },
  ];

  const remaining = TOTAL_POINTS - w.count();
  const perTree = Math.floor(remaining / trees.length);

  for (let ti = 0; ti < trees.length; ti++) {
    const tree = trees[ti];
    const base = groundY(tree.x, tree.z);
    const budget = ti === trees.length - 1 ? TOTAL_POINTS - w.count() : perTree;
    const trunkPts = 40;
    const boughPts = 48;
    const crownPts = Math.max(100, budget - trunkPts - boughPts);

    // Trunk
    for (let k = 0; k < trunkPts; k++) {
      const frac = k / (trunkPts - 1);
      const sway = Math.sin(frac * 2.1 + ti) * 0.05;
      push(
        tree.x + sway + (rand() - 0.5) * 0.05,
        base + frac * tree.h,
        tree.z + (rand() - 0.5) * 0.05,
        0.58,
        0.78,
        0.96,
        3.6,
        0.82,
        3,
        ti,
      );
    }

    // 4 spreading boughs
    for (let b = 0; b < 4; b++) {
      const ba = (b / 4) * Math.PI * 2 + ti * 0.7;
      for (let s = 0; s < 12; s++) {
        const frac = (s + 1) / 12;
        const bx = tree.x + Math.cos(ba) * tree.r * 0.55 * frac;
        const by = base + tree.h * 0.72 + frac * tree.h * 0.28;
        const bz = tree.z + Math.sin(ba) * tree.r * 0.55 * frac;
        push(bx, by, bz, 0.56, 0.8, 0.98, 3.4, 0.84, 3, ti);
      }
    }

    // Fibonacci umbrella canopy dome
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < crownPts; i++) {
      const t = (i + 0.5) / crownPts;
      const phi = Math.acos(1 - t * 0.68);
      const theta = i * goldenAngle + ti * 1.1;
      const rad = tree.r * (0.76 + rand() * 0.28);
      const cx = tree.x + Math.sin(phi) * Math.cos(theta) * rad;
      const cy = base + tree.h + Math.cos(phi) * rad * 0.44;
      const cz = tree.z + Math.sin(phi) * Math.sin(theta) * rad;
      const crest = Math.max(0, Math.cos(phi));
      const rCol = lerp(0.34, 0.7, crest);
      const gCol = lerp(0.7, 0.9, crest);
      const bCol = 1.0;
      push(cx, cy, cz, rCol, gCol, bCol, lerp(3.8, 4.7, crest), 0.92, 3, ti);
    }
  }

  return w.finish();
}

/**
 * Shape 1: "02 Empat bukti lapangan"
 * Four stacked isometric verification plates linked by corner alignment pillars,
 * with distinct per-proof micro-motifs inside each plate, a vertical scan ring,
 * and a bold 3D teardrop GPS pin hovering above the top plate.
 */
function buildEvidenceStackShape(): ShapeBuffer {
  const w = createWriter(20260402);
  const { rand, push } = w;

  const plateYs = [-1.45, -0.55, 0.35, 1.25];
  const half = 1.42;

  const platePalette: [number, number, number][] = [
    [0.36, 0.78, 0.98], // Plate 0: Dokumen lahan (sky blue)
    [0.28, 0.9, 0.8], // Plate 1: Foto GPS kebun (bright teal)
    [0.74, 0.88, 0.52], // Plate 2: Pernyataan 2020 (sage gold)
    [0.98, 0.8, 0.34], // Plate 3: Keputusan reviewer (gold)
  ];

  const drawSegment = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    steps: number,
    r: number,
    g: number,
    b: number,
    size: number,
    alpha: number,
    role: number,
    extra: number,
  ) => {
    for (let s = 0; s < steps; s++) {
      const t = steps === 1 ? 0 : s / (steps - 1);
      push(lerp(x1, x2, t), lerp(y1, y2, t), lerp(z1, z2, t), r, g, b, size, alpha, role, extra);
    }
  };

  // 1. Four stacked evidence plates (~4,800 pts)
  for (let pi = 0; pi < 4; pi++) {
    const py = plateYs[pi];
    const [pr, pg, pb] = platePalette[pi];

    // Outer double-dotted perimeter
    const corners: [number, number][] = [
      [-half, -half],
      [half, -half],
      [half, half],
      [-half, half],
    ];
    for (let c = 0; c < 4; c++) {
      const [x1, z1] = corners[c];
      const [x2, z2] = corners[(c + 1) % 4];
      drawSegment(x1, py, z1, x2, py, z2, 95, pr, pg, pb, 4.5, 0.96, 1, pi);
      drawSegment(
        x1 * 0.9,
        py,
        z1 * 0.9,
        x2 * 0.9,
        py,
        z2 * 0.9,
        65,
        lerp(pr, 1, 0.35),
        lerp(pg, 1, 0.35),
        lerp(pb, 1, 0.35),
        3.2,
        0.55,
        1,
        pi,
      );
    }

    // Subtle interior lattice grid on each plate
    for (let gx = -4; gx <= 4; gx++) {
      for (let gz = -4; gz <= 4; gz++) {
        push(gx * 0.28, py, gz * 0.28, pr * 0.75, pg * 0.75, pb * 0.75, 2.5, 0.32, 2, pi);
      }
    }

    // Distinct per-plate micro-motif
    if (pi === 0) {
      // Plate 0: Mini parcel hexagon + document lines
      const hexR = 0.72;
      for (let h = 0; h < 6; h++) {
        const a1 = (h / 6) * Math.PI * 2;
        const a2 = ((h + 1) / 6) * Math.PI * 2;
        drawSegment(
          Math.cos(a1) * hexR,
          py + 0.03,
          Math.sin(a1) * hexR,
          Math.cos(a2) * hexR,
          py + 0.03,
          Math.sin(a2) * hexR,
          36,
          0.9,
          0.96,
          1.0,
          4.0,
          0.92,
          2,
          pi,
        );
      }
      for (let line = -1; line <= 1; line++) {
        drawSegment(-0.42, py + 0.04, line * 0.22, 0.42, py + 0.04, line * 0.22, 24, pr, pg, pb, 3.8, 0.88, 2, pi);
      }
    } else if (pi === 1) {
      // Plate 1: Camera viewfinder brackets + mini canopy arc
      const bSize = 0.82;
      const arm = 0.34;
      const signs = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
      for (const [sx, sz] of signs) {
        drawSegment(sx * bSize, py + 0.04, sz * bSize, sx * (bSize - arm), py + 0.04, sz * bSize, 20, 0.9, 1.0, 0.96, 4.2, 0.95, 2, pi);
        drawSegment(sx * bSize, py + 0.04, sz * bSize, sx * bSize, py + 0.04, sz * (bSize - arm), 20, 0.9, 1.0, 0.96, 4.2, 0.95, 2, pi);
      }
      for (let k = 0; k < 140; k++) {
        const a = (k / 140) * Math.PI * 2;
        const r = 0.25 + (k % 3) * 0.12;
        push(Math.cos(a) * r, py + 0.05, Math.sin(a) * r, pr, pg, pb, 3.8, 0.88, 2, pi);
      }
    } else if (pi === 2) {
      // Plate 2: 2020 baseline bar + timeline ticks
      for (let row = -2; row <= 2; row++) {
        const len = row === 0 ? 0.95 : 0.72;
        drawSegment(-len, py + 0.04, row * 0.26, len, py + 0.04, row * 0.26, 36, pr, pg, pb, 4.0, 0.9, 2, pi);
      }
      for (let r = 0; r < 72; r++) {
        const a = (r / 72) * Math.PI * 2;
        push(Math.cos(a) * 0.42, py + 0.06, Math.sin(a) * 0.42, 1.0, 0.92, 0.58, 4.2, 0.95, 2, pi);
      }
    } else {
      // Plate 3: Reviewer seal ring + glowing checkmark
      for (let r = 0; r < 140; r++) {
        const a = (r / 140) * Math.PI * 2;
        push(Math.cos(a) * 0.88, py + 0.04, Math.sin(a) * 0.88, 1.0, 0.84, 0.38, 4.4, 0.98, 2, pi);
      }
      drawSegment(-0.42, py + 0.06, 0.04, -0.1, py + 0.06, 0.36, 36, 1.0, 0.96, 0.78, 4.8, 1.0, 2, pi);
      drawSegment(-0.1, py + 0.06, 0.36, 0.48, py + 0.06, -0.34, 54, 1.0, 0.96, 0.78, 4.8, 1.0, 2, pi);
    }
  }

  // 2. Four vertical corner alignment pillars (~480 pts)
  const cornerCoords: [number, number][] = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  for (const [cx, cz] of cornerCoords) {
    drawSegment(cx, plateYs[0], cz, cx, plateYs[3], cz, 120, 0.76, 0.9, 0.96, 3.2, 0.65, 1, 0);
  }

  // 3. Horizontal verification scan ring (~420 pts)
  for (let i = 0; i < 420; i++) {
    const a = (i / 420) * Math.PI * 2;
    const isTick = i % 15 === 0;
    push(
      Math.cos(a) * 2.28,
      0,
      Math.sin(a) * 2.28,
      isTick ? 1.0 : 0.42,
      isTick ? 0.88 : 0.92,
      isTick ? 0.48 : 0.88,
      isTick ? 4.8 : 3.4,
      isTick ? 0.95 : 0.65,
      4,
      a,
    );
  }

  // 4. 3D Teardrop GPS Pin hovering above the top plate (remaining pts up to TOTAL_POINTS)
  const pinRemaining = TOTAL_POINTS - w.count();
  const ripplePts = 220;
  const eyePts = 180;
  const bodyPts = Math.max(200, pinRemaining - ripplePts - eyePts);

  // Concentric GPS target ripples on top plate
  for (let i = 0; i < ripplePts; i++) {
    const ring = i < 110 ? 0.34 : 0.62;
    const a = ((i % 110) / 110) * Math.PI * 2;
    push(Math.cos(a) * ring, plateYs[3] + 0.08, Math.sin(a) * ring, 1.0, 0.82, 0.38, 3.8, 0.9, 3, 1);
  }

  // Inner circular eye of the GPS pin (facing Z and X slightly for 3D legibility)
  for (let i = 0; i < eyePts; i++) {
    const a = (i / eyePts) * Math.PI * 2;
    const ex = Math.cos(a) * 0.22;
    const ey = 2.38 + Math.sin(a) * 0.22;
    const ez = (rand() - 0.5) * 0.14;
    push(ex, ey, ez, 1.0, 0.96, 0.82, 4.6, 1.0, 3, 0);
  }

  // Lathed 3D teardrop pin body pointing down to (0, 1.52, 0)
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < bodyPts; i++) {
    const u = (i + 0.5) / bodyPts; // 0 = tip, 1 = top crown
    const y = lerp(1.52, 2.86, u);
    // Smooth teardrop profile: pointed tip at u=0, widest bulb around u=0.66, rounded dome at u=1
    const bulb = Math.sin(Math.pow(u, 0.62) * Math.PI);
    const radius = 0.56 * bulb;
    const theta = i * goldenAngle;
    const px = Math.cos(theta) * radius;
    const pz = Math.sin(theta) * radius;
    const crest = u > 0.55 ? (u - 0.55) / 0.45 : 0;
    push(
      px,
      y,
      pz,
      1.0,
      lerp(0.76, 0.92, crest),
      lerp(0.28, 0.58, crest),
      lerp(4.0, 4.9, crest),
      0.98,
      3,
      0,
    );
  }

  return w.finish();
}

/**
 * Shape 2: "03 Lolos ke lot Eropa"
 * 3D Point-Cloud Globe with stylized landmass clusters, Indonesia (Java) & Europe beacons,
 * a soaring parabolic export arc with traveling pulses, tilted clearance orbital halo,
 * and a 3D verified checkmark crest above Europe.
 */
function buildEuropeExportShape(landBuffer?: ArrayBuffer | null): ShapeBuffer {
  const w = createWriter(20260703);
  const { rand, push } = w;

  const R = 1.92;
  const cyOffset = -0.08;
  const lonOffset = -Math.PI * 0.34; // Orient Indonesia & Europe facing front-right/front-left

  const latLonToVec = (latDeg: number, lonDeg: number, radius = R): [number, number, number] => {
    const lat = (latDeg * Math.PI) / 180;
    const lon = (lonDeg * Math.PI) / 180 + lonOffset;
    const cosLat = Math.cos(lat);
    return [
      radius * cosLat * Math.sin(lon),
      cyOffset + radius * Math.sin(lat),
      radius * cosLat * Math.cos(lon),
    ];
  };

  // 1. Subtle globe latitude rings & longitude meridians (~1,100 pts)
  const lats = [-60, -30, 0, 30, 60];
  for (const lat of lats) {
    const steps = lat === 0 ? 140 : 96;
    for (let i = 0; i < steps; i++) {
      const lon = -180 + (i / steps) * 360;
      const [x, y, z] = latLonToVec(lat, lon, R);
      push(x, y, z, 0.28, 0.72, 0.56, lat === 0 ? 2.6 : 2.1, lat === 0 ? 0.34 : 0.24, 0, 0);
    }
  }
  for (let m = 0; m < 8; m++) {
    const lon = -180 + m * 45;
    for (let i = 0; i <= 72; i++) {
      const lat = -84 + (i / 72) * 168;
      const [x, y, z] = latLonToVec(lat, lon, R);
      push(x, y, z, 0.28, 0.72, 0.56, 2.1, 0.24, 0, 0);
    }
  }

  // 2. Real Earth landmasses from Natural Earth 1:110m Fibonacci-sphere dataset (~5,600 pts)
  if (landBuffer && landBuffer.byteLength >= 4) {
    const raw = new Int16Array(landBuffer);
    const totalLand = Math.floor(raw.length / 2);
    const targetLandPts = 5600;
    const stride = Math.max(1, totalLand / targetLandPts);

    for (let k = 0; k < targetLandPts; k++) {
      const idx = Math.min(totalLand - 1, Math.floor(k * stride));
      const lat = raw[idx * 2] / 100;
      const lon = raw[idx * 2 + 1] / 100;
      const [x, y, z] = latLonToVec(lat, lon, R + 0.015);

      const isIndonesia = lat >= -11 && lat <= 6 && lon >= 95 && lon <= 141;
      const isEurope = lat >= 35 && lat <= 66 && lon >= -11 && lon <= 32;

      if (isIndonesia) {
        push(x, y, z, 0.58, 0.98, 0.72, 4.1, 0.96, 2, 0);
      } else if (isEurope) {
        push(x, y, z, 0.62, 0.98, 0.84, 4.0, 0.95, 2, 0);
      } else {
        push(x, y, z, 0.34, 0.82, 0.62, 3.3, 0.82, 2, 0);
      }
    }
  } else {
    // Fallback landmass clusters if globe-land.bin is unavailable
    const regions: { lat: number; lon: number; spreadLat: number; spreadLon: number; pts: number; highlight?: boolean }[] = [
      { lat: -7, lon: 107, spreadLat: 4, spreadLon: 10, pts: 400, highlight: true },
      { lat: 50, lon: 11, spreadLat: 9, spreadLon: 16, pts: 460, highlight: true },
      { lat: 18, lon: 102, spreadLat: 12, spreadLon: 14, pts: 380 },
      { lat: 12, lon: 20, spreadLat: 22, spreadLon: 18, pts: 400 },
    ];
    for (const reg of regions) {
      for (let i = 0; i < reg.pts; i++) {
        const dLat = (rand() + rand() - 1) * reg.spreadLat;
        const dLon = (rand() + rand() - 1) * reg.spreadLon;
        const [x, y, z] = latLonToVec(reg.lat + dLat, reg.lon + dLon, R + 0.015);
        push(x, y, z, reg.highlight ? 0.58 : 0.34, reg.highlight ? 0.98 : 0.82, reg.highlight ? 0.78 : 0.62, reg.highlight ? 4.0 : 3.3, 0.86, 2, 0);
      }
    }
  }

  // 3. Indonesia (Java) & Europe Endpoint Beacons (~620 pts)
  const addBeacon = (lat: number, lon: number, rCol: number, gCol: number, bCol: number) => {
    const [bx, by, bz] = latLonToVec(lat, lon, R + 0.03);
    const nx = bx / R;
    const ny = (by - cyOffset) / R;
    const nz = bz / R;

    const tx = nz;
    const ty = 0;
    const tz = -nx;
    const tLen = Math.hypot(tx, ty, tz) || 1;
    const ux = tx / tLen;
    const uy = ty / tLen;
    const uz = tz / tLen;
    const vx = ny * uz - nz * uy;
    const vy = nz * ux - nx * uz;
    const vz = nx * uy - ny * ux;

    for (const ringR of [0.16, 0.3]) {
      for (let i = 0; i < 80; i++) {
        const a = (i / 80) * Math.PI * 2;
        const c = Math.cos(a) * ringR;
        const s = Math.sin(a) * ringR;
        push(
          bx + ux * c + vx * s,
          by + uy * c + vy * s,
          bz + uz * c + vy * s * 0 + vz * s,
          rCol,
          gCol,
          bCol,
          4.4,
          0.98,
          3,
          0,
        );
      }
    }
    for (let k = 0; k < 42; k++) {
      const h = (k / 41) * 0.55;
      push(bx + nx * h, by + ny * h, bz + nz * h, rCol, gCol, bCol, 4.8, 1.0, 3, k / 41);
    }
  };

  addBeacon(-6.9, 107.6, 1.0, 0.82, 0.36); // Java origin (warm coffee-gold)
  addBeacon(50.8, 7.0, 0.88, 1.0, 0.94); // Europe destination (mint-white)

  // 4. Soaring 3D Parabolic Export Arc (Indonesia -> Europe) (~1,180 pts)
  const [jx, jy, jz] = latLonToVec(-6.9, 107.6, R);
  const [ex, ey, ez] = latLonToVec(50.8, 7.0, R);
  const jVec = [jx, jy - cyOffset, jz];
  const eVec = [ex, ey - cyOffset, ez];
  const dot = Math.max(-1, Math.min(1, (jVec[0] * eVec[0] + jVec[1] * eVec[1] + jVec[2] * eVec[2]) / (R * R)));
  const omega = Math.acos(dot);
  const sinOmega = Math.sin(omega) || 1;

  for (let i = 0; i < 1180; i++) {
    const t = i / 1179;
    const w0 = Math.sin((1 - t) * omega) / sinOmega;
    const w1 = Math.sin(t * omega) / sinOmega;
    const px = w0 * jVec[0] + w1 * eVec[0];
    const py = w0 * jVec[1] + w1 * eVec[1];
    const pz = w0 * jVec[2] + w1 * eVec[2];
    const len = Math.hypot(px, py, pz) || 1;
    const arcLift = Math.sin(t * Math.PI) * 1.18;
    const spread = (rand() - 0.5) * 0.045;
    const rad = R + 0.05 + arcLift;
    const ax = (px / len) * rad + spread;
    const ay = cyOffset + (py / len) * rad + spread;
    const az = (pz / len) * rad + spread;
    const rCol = lerp(1.0, 0.72, t);
    const gCol = lerp(0.82, 1.0, t);
    const bCol = lerp(0.36, 0.88, t);
    push(ax, ay, az, rCol, gCol, bCol, 4.5, 0.96, 4, t);
  }

  // 5. Tilted Clearance Orbital Halo + Verified Checkmark Crest (remaining pts up to TOTAL_POINTS)
  const remaining = TOTAL_POINTS - w.count();
  const sealPts = 560;
  const haloPts = Math.max(200, remaining - sealPts);

  const haloR = 2.72;
  const tilt = 0.36;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  for (let i = 0; i < haloPts; i++) {
    const a = (i / haloPts) * Math.PI * 2;
    const x0 = Math.cos(a) * haloR;
    const z0 = Math.sin(a) * haloR;
    const y1 = -z0 * sinT + cyOffset;
    const z1 = z0 * cosT;
    const isAccent = i % 24 < 3;
    push(
      x0,
      y1,
      z1,
      isAccent ? 0.92 : 0.52,
      isAccent ? 1.0 : 0.9,
      isAccent ? 0.95 : 0.76,
      isAccent ? 4.6 : 3.4,
      isAccent ? 0.92 : 0.62,
      1,
      a,
    );
  }

  // 3D Verified Checkmark Crest floating above the Europe side
  const crestCenter: [number, number, number] = [ex * 1.18, cyOffset + 2.25, ez * 1.18];
  const drawCheckLine = (x1: number, y1: number, x2: number, y2: number, steps: number) => {
    for (let s = 0; s < steps; s++) {
      const t = s / (steps - 1);
      for (let depth = -1; depth <= 1; depth++) {
        push(
          crestCenter[0] + lerp(x1, x2, t),
          crestCenter[1] + lerp(y1, y2, t),
          crestCenter[2] + depth * 0.04,
          0.92,
          1.0,
          0.96,
          4.8,
          1.0,
          3,
          1,
        );
      }
    }
  };
  for (let i = 0; i < 260; i++) {
    const a = (i / 260) * Math.PI * 2;
    push(
      crestCenter[0] + Math.cos(a) * 0.58,
      crestCenter[1] + Math.sin(a) * 0.58,
      crestCenter[2] + Math.sin(a * 2) * 0.04,
      0.56,
      0.96,
      0.8,
      4.3,
      0.96,
      3,
      1,
    );
  }
  drawCheckLine(-0.26, -0.02, -0.06, -0.22, 42);
  drawCheckLine(-0.06, -0.22, 0.32, 0.24, 58);

  return w.finish();
}

export function buildSceneAttributes(landBuffer?: ArrayBuffer | null) {
  const s0 = buildAgroforestryShape();
  const s1 = buildEvidenceStackShape();
  const s2 = buildEuropeExportShape(landBuffer);

  const rand = makeRng(90125);
  const seeds = new Float32Array(TOTAL_POINTS * 4);
  for (let i = 0; i < TOTAL_POINTS; i++) {
    const i4 = i * 4;
    seeds[i4] = rand(); // stagger delay [0..1]
    seeds[i4 + 1] = rand() * 2 - 1; // swirl dir [-1..1]
    seeds[i4 + 2] = rand(); // radial burst [0..1]
    seeds[i4 + 3] = rand() * Math.PI * 2; // phase [0..2PI]
  }

  return {
    pos0: s0.positions,
    pos1: s1.positions,
    pos2: s2.positions,
    col0: s0.colors,
    col1: s1.colors,
    col2: s2.colors,
    meta0: s0.meta,
    meta1: s1.meta,
    meta2: s2.meta,
    seeds,
  };
}

export const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aPos1;
  attribute vec3 aPos2;
  attribute vec3 aCol0;
  attribute vec3 aCol1;
  attribute vec3 aCol2;
  attribute vec4 aMeta0; // x: size, y: alpha, z: role, w: extra
  attribute vec4 aMeta1;
  attribute vec4 aMeta2;
  attribute vec4 aSeed;  // x: stagger, y: swirlDir, z: radialBurst, w: phase

  uniform float uFromAct;
  uniform float uToAct;
  uniform float uMorphT;
  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  vec3 getPos(float idx) {
    if (idx < 0.5) return position;
    if (idx < 1.5) return aPos1;
    return aPos2;
  }

  vec3 getCol(float idx) {
    if (idx < 0.5) return aCol0;
    if (idx < 1.5) return aCol1;
    return aCol2;
  }

  vec4 getMeta(float idx) {
    if (idx < 0.5) return aMeta0;
    if (idx < 1.5) return aMeta1;
    return aMeta2;
  }

  vec3 applyIdle(vec3 p, float actIdx, vec4 m, float t) {
    float role = m.z;
    float extra = m.w;
    if (actIdx < 0.5) {
      // Act 0: gentle wind sway on shade canopies
      if (role > 2.5 && role < 3.5) {
        p.x += sin(t * 1.3 + aSeed.w + extra) * 0.04;
        p.z += cos(t * 1.1 + aSeed.w + extra) * 0.03;
      }
    } else if (actIdx < 1.5) {
      // Act 1: subtle plate hover, GPS pin bob, and vertical verification scan ring
      if (role > 0.5 && role < 2.5) {
        p.y += sin(t * 1.5 + extra * 1.2) * 0.035;
      } else if (role > 2.5 && role < 3.5) {
        p.y += sin(t * 2.4 + aSeed.w * 0.25) * 0.08;
      } else if (role > 3.5) {
        p.y = -1.45 + (0.5 + 0.5 * sin(t * 1.35)) * 2.7;
      }
    } else {
      // Act 2: subtle beacon pulse
      if (role > 2.5 && role < 3.5) {
        p *= 1.0 + sin(t * 2.6 + aSeed.w) * 0.015;
      }
    }
    return p;
  }

  void main() {
    vec4 mFrom = getMeta(uFromAct);
    vec4 mTo = getMeta(uToAct);

    vec3 pFrom = applyIdle(getPos(uFromAct), uFromAct, mFrom, uTime);
    vec3 pTo = applyIdle(getPos(uToAct), uToAct, mTo, uTime);

    vec3 cFrom = getCol(uFromAct);
    vec3 cTo = getCol(uToAct);

    // Staggered per-particle morph timing
    float localT = clamp((uMorphT * 1.42 - aSeed.x * 0.42), 0.0, 1.0);
    float ease = localT * localT * (3.0 - 2.0 * localT);
    float burst = sin(localT * 3.14159265);

    vec3 pos = mix(pFrom, pTo, ease);

    // Vortex scatter & reassemble during act transitions
    if (burst > 0.001) {
      float twist = burst * (1.25 + aSeed.y * 1.15);
      float ct = cos(twist);
      float st = sin(twist);
      pos.xz = mat2(ct, -st, st, ct) * pos.xz;
      pos *= 1.0 + burst * (0.18 + aSeed.z * 0.24);
      pos.y += burst * sin(aSeed.w + localT * 6.2831) * 0.38;
    }

    vec3 col = mix(cFrom, cTo, ease);
    float size = mix(mFrom.x, mTo.x, ease);
    float alpha = mix(mFrom.y, mTo.y, ease);

    // Traveling luminous export pulses along Indonesia -> Europe arc in Act 2
    if (uToAct > 1.5 && mTo.z > 3.5) {
      float pulse = pow(max(0.0, cos((mTo.w - uTime * 0.42) * 12.56637)), 6.0);
      col = mix(col, vec3(1.0, 0.96, 0.80), pulse * (1.0 - burst));
      size += pulse * 2.2 * (1.0 - burst);
    }

    // Bright sparkle flash at peak of morph vortex
    col = mix(col, vec3(1.0, 0.95, 0.82), burst * 0.48);
    size += burst * 1.65;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    float depthFade = clamp(1.18 - (-mv.z - 5.5) * 0.11, 0.44, 1.0);

    vColor = col;
    vAlpha = alpha * depthFade;
    gl_PointSize = size * uPixelRatio * (12.2 / max(2.5, -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`;

export const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = smoothstep(0.35, 0.08, d);
    float halo = smoothstep(0.50, 0.16, d) * 0.42;
    float strength = clamp(core + halo, 0.0, 1.0);
    vec3 finalCol = mix(vColor, vec3(1.0), core * 0.28);
    gl_FragColor = vec4(finalCol, vAlpha * strength);
  }
`;
