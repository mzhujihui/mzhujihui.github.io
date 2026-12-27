/**
 * Raking Light Across Blind-Debossed Paper — Original Digital Study
 * Pure zero-dependency optical heightmap & Lambertian surface-normal shading.
 * At high overhead angles (~72°), blind-debossed grooves and cotton fibers nearly vanish;
 * lowering the light angle into raking side-light (~12°–28°) reveals the fold, grain, and debossed geometry.
 */

export const MIN_ANGLE = 8;
export const MAX_ANGLE = 78;
export const DEFAULT_ANGLE = 24;

export function clampAngle(deg) {
  const n = Number(deg);
  if (!Number.isFinite(n)) return DEFAULT_ANGLE;
  return Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, Math.round(n)));
}

export function describeLightAngle(deg) {
  const a = clampAngle(deg);
  if (a >= 58) return { label: "正午直射", note: "光线从上方直落，盲压与纸纹几乎隐没在空白里。" };
  if (a >= 36) return { label: "上午斜光", note: "光线微微偏斜，纸折与边框开始浮出很轻的明暗。" };
  if (a >= 19) return { label: "午后侧光", note: "光线斜着掠过纸面，棉纸纤维与无墨压印的边缘清楚浮现。" };
  return { label: "暮色掠光", note: "低角度掠射拉长了压痕里的微影，纸面肌理与折痕最分明。" };
}

/**
 * Compute normalized 3D light vector and warm-to-daylight RGB tint for an elevation angle.
 * Light enters from upper-left so left/top bevel edges catch rim highlights and opposite walls cast shadow.
 */
export function computeLightState(deg, dark = false) {
  const a = clampAngle(deg);
  const elev = (a * Math.PI) / 180;
  const azim = (-22 * Math.PI) / 180; // gentle upper-left window direction
  const cosE = Math.cos(elev);
  const lx = -cosE * Math.cos(azim);
  const ly = -cosE * Math.sin(azim);
  const lz = Math.sin(elev);

  // Normalized warmth: 0 at overhead noon (78°), 1 at low dusk raking light (8°)
  const t = 1 - (a - MIN_ANGLE) / (MAX_ANGLE - MIN_ANGLE);

  const basePaper = dark
    ? [34, 32, 29] // charcoal cotton rag in darkroom mode
    : [243, 239, 230]; // warm archival cotton rag in light mode

  const tint = dark
    ? [1.0 + 0.14 * t, 0.99 + 0.04 * t, 0.96 - 0.1 * t]
    : [1.0 + 0.03 * t, 0.995 - 0.015 * t, 0.99 - 0.065 * t];

  return { angle: a, lx, ly, lz, warmth: t, basePaper, tint };
}

function hash2d(ix, iy) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy);
  const b = hash2d(ix + 1, iy);
  const c = hash2d(ix, iy + 1);
  const d = hash2d(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function sdBox(px, py, cx, cy, hw, hh) {
  const dx = Math.abs(px - cx) - hw;
  const dy = Math.abs(py - cy) - hh;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay || 1)));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

/**
 * Deterministic heightfield h(u, v) for u, v in [0, 1] (aspect 4:3).
 * Encodes:
 *  - subtle cotton paper grain (2 octaves + laid fiber direction)
 *  - gentle vertical book-crease fold slightly left of center
 *  - blind-debossed geometric frame, solar arc/ring, and minimal embossed seal strokes (zero ink)
 */
export function samplePaperHeight(u, v) {
  // 1. Subtle organic cotton paper fibers (slightly anisotropic horizontally like laid rag paper)
  const grainFine = (smoothNoise(u * 130, v * 98) - 0.5) * 0.24;
  const grainMid = (smoothNoise(u * 42, v * 36) - 0.5) * 0.18;
  const laidLines = Math.sin(v * Math.PI * 52) * 0.025;

  // 2. Soft vertical valley fold (like an open editorial folio)
  const foldDist = Math.abs(u - 0.5);
  const fold = -0.78 * Math.exp(-Math.pow(foldDist / 0.026, 2));

  // Aspect-corrected coordinates centered at (0, 0), x in [-0.667, 0.667], y in [-0.5, 0.5]
  const ax = (u - 0.5) * (4 / 3);
  const ay = v - 0.5;

  // 3. Blind-debossed double editorial border frame
  const outerBox = Math.abs(sdBox(ax, ay, 0, 0, 0.54, 0.37));
  const innerBox = Math.abs(sdBox(ax, ay, 0, 0, 0.505, 0.335));
  const borderGroove =
    -0.55 * (1 - smoothstep(0.0025, 0.011, outerBox)) -
    0.34 * (1 - smoothstep(0.002, 0.009, innerBox));

  // 4. Blind-debossed calm circular plate + horizon rule on right folio half
  const rx = 0.24;
  const ry = -0.02;
  const rCircle = Math.hypot(ax - rx, ay - ry);
  const ringDist = Math.abs(rCircle - 0.145);
  const innerRingDist = Math.abs(rCircle - 0.095);
  const debossedDisc = -0.45 * (1 - smoothstep(0.142, 0.155, rCircle));
  const ringGroove =
    -0.68 * (1 - smoothstep(0.002, 0.013, ringDist)) -
    0.36 * (1 - smoothstep(0.002, 0.011, innerRingDist));

  // 5. Left folio blind-debossed minimal typographic bars & vertical folio index mark (no ink)
  const leftMark =
    -0.62 * (1 - smoothstep(0.003, 0.013, sdSegment(ax, ay, -0.41, -0.17, -0.16, -0.17))) -
    0.58 * (1 - smoothstep(0.003, 0.013, sdSegment(ax, ay, -0.41, -0.105, -0.22, -0.105))) -
    0.42 * (1 - smoothstep(0.0025, 0.011, sdSegment(ax, ay, -0.41, -0.02, -0.27, -0.02))) -
    0.42 * (1 - smoothstep(0.0025, 0.011, sdSegment(ax, ay, -0.41, 0.035, -0.20, 0.035))) -
    0.42 * (1 - smoothstep(0.0025, 0.011, sdSegment(ax, ay, -0.41, 0.09, -0.30, 0.09))) -
    0.52 * (1 - smoothstep(0.003, 0.012, sdBox(ax, ay, -0.375, 0.215, 0.034, 0.034)));

  return grainFine + grainMid + laidLines + fold + borderGroove + debossedDisc + ringGroove + leftMark;
}

/**
 * Precompute surface gradients (dh/du, dh/dv) once for a given pixel grid so
 * interactive angle scrubbing stays instant and silky smooth.
 */
export function buildPaperField(width, height) {
  const count = width * height;
  const h = new Float32Array(count);
  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      h[y * width + x] = samplePaperHeight(u, v);
    }
  }

  const gx = new Float32Array(count);
  const gy = new Float32Array(count);
  const reliefScale = 3.2;

  for (let y = 0; y < height; y += 1) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(height - 1, y + 1);
    for (let x = 0; x < width; x += 1) {
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(width - 1, x + 1);
      const idx = y * width + x;
      gx[idx] = (h[y * width + x1] - h[y * width + x0]) * reliefScale;
      gy[idx] = (h[y1 * width + x] - h[y0 * width + x]) * reliefScale;
    }
  }

  return { width, height, h, gx, gy };
}

/**
 * Render shaded RGBA pixels into an existing Uint8ClampedArray for the given light angle & theme.
 */
export function shadePaperField(field, outRgba, deg, dark = false) {
  const { width, height, h, gx, gy } = field;
  const light = computeLightState(deg, dark);
  const [br, bg, bb] = light.basePaper;
  const [tr, tg, tb] = light.tint;

  // Grazing boost: low elevation amplifies micro-relief contrast cleanly without clipping
  const grazing = 1 - light.lz;
  const reliefGain = 0.55 + grazing * 1.45;
  const ambient = dark ? 0.44 : 0.72;
  const diffuseWeight = dark ? 0.62 : 0.34;
  const aoStrength = (dark ? 0.14 : 0.085) * (0.4 + grazing * 0.9);

  let p = 0;
  for (let y = 0; y < height; y += 1) {
    const v = y / Math.max(1, height - 1);
    for (let x = 0; x < width; x += 1) {
      const u = x / Math.max(1, width - 1);
      const idx = y * width + x;
      const sx = -gx[idx] * reliefGain;
      const sy = -gy[idx] * reliefGain;
      const invLen = 1 / Math.sqrt(sx * sx + sy * sy + 1);
      const nx = sx * invLen;
      const ny = sy * invLen;
      const nz = invLen;

      const ndotl = Math.max(0, nx * light.lx + ny * light.ly + nz * light.lz);
      // Soft directional window-light falloff across the sheet from upper-left
      const sweep = 1 + (0.48 - u) * (0.14 * grazing) + (0.42 - v) * (0.05 * grazing);
      // Subtle ambient occlusion inside pressed grooves
      const cavity = 1 + Math.min(0, h[idx]) * aoStrength;
      // Gentle neutral brightness compensation so lowering angle feels like warmer raking light, not darkness
      const exposure = (ambient + diffuseWeight * (ndotl / Math.max(0.28, light.lz * 0.88 + 0.24))) * sweep * cavity;

      const r = Math.max(0, Math.min(255, Math.round(br * exposure * tr)));
      const g = Math.max(0, Math.min(255, Math.round(bg * exposure * tg)));
      const b = Math.max(0, Math.min(255, Math.round(bb * exposure * tb)));

      outRgba[p] = r;
      outRgba[p + 1] = g;
      outRgba[p + 2] = b;
      outRgba[p + 3] = 255;
      p += 4;
    }
  }
}
