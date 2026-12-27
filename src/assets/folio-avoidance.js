/**
 * FolioZero R1–R2 deterministic geometry for the homepage golden-retriever sample demo.
 * Reuses the exact pet_hero pre-annotated box, R1 safe-zone margin formula, and
 * 8-direction 6-step binary-refined SAT collision push-off from FolioZero's
 * artboard-physics-engine.js (pure geometry, zero external dependencies).
 */

export const CANVAS_WIDTH = 1200;
export const CANVAS_HEIGHT = 1600;
export const SAFE_INSET = 44;

export const R2_DIRECTIONS = Object.freeze([
  { x: 0, y: -1, id: "up", label: "上移避让" },
  { x: 1, y: 0, id: "right", label: "右移避让" },
  { x: -1, y: 0, id: "left", label: "左移避让" },
  { x: 0, y: 1, id: "down", label: "下移避让" },
  { x: Math.SQRT1_2, y: -Math.SQRT1_2, id: "up-right", label: "右上避让" },
  { x: -Math.SQRT1_2, y: -Math.SQRT1_2, id: "up-left", label: "左上避让" },
  { x: Math.SQRT1_2, y: Math.SQRT1_2, id: "down-right", label: "右下避让" },
  { x: -Math.SQRT1_2, y: Math.SQRT1_2, id: "down-left", label: "左下避让" },
]);

export const PET_SAMPLE = Object.freeze({
  canvasWidth: CANVAS_WIDTH,
  canvasHeight: CANVAS_HEIGHT,
  safeInset: SAFE_INSET,
  titleBox: Object.freeze({ w: 680, h: 112 }),
  // Pre-annotated normalized [x, y, w, h] from FolioZero PHYSICS_SCENES.pet_golden
  earsFaceBox: Object.freeze([0.3819, 0.2517, 0.3472, 0.1997]),
  // Narrow eye-only reference region for comparing naive avoidance vs full face+ears
  eyesOnlyBox: Object.freeze([0.46, 0.298, 0.18, 0.052]),
  // Sample drop position squarely over the puppy's face & flying ears
  faceDropCenter: Object.freeze({ x: 600, y: 500 }),
  // Calm resting position cleanly above the flying ears
  initialCenter: Object.freeze({ x: 600, y: 240 }),
});

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function rectToPolygon(rect) {
  return [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.w, y: rect.y },
    { x: rect.x + rect.w, y: rect.y + rect.h },
    { x: rect.x, y: rect.y + rect.h },
  ];
}

export function satOverlap(polyA, polyB) {
  if (!polyA || !polyB || polyA.length < 3 || polyB.length < 3) return false;
  for (const poly of [polyA, polyB]) {
    for (let i = 0; i < poly.length; i += 1) {
      const p1 = poly[i];
      const p2 = poly[(i + 1) % poly.length];
      const ax = p1.y - p2.y;
      const ay = p2.x - p1.x;
      let aMin = Infinity;
      let aMax = -Infinity;
      for (const pt of polyA) {
        const proj = ax * pt.x + ay * pt.y;
        if (proj < aMin) aMin = proj;
        if (proj > aMax) aMax = proj;
      }
      let bMin = Infinity;
      let bMax = -Infinity;
      for (const pt of polyB) {
        const proj = ax * pt.x + ay * pt.y;
        if (proj < bMin) bMin = proj;
        if (proj > bMax) bMax = proj;
      }
      if (aMax <= bMin + 1e-4 || bMax <= aMin + 1e-4) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Compute canvas-space protected zone using FolioZero's R1 margin rule.
 * @param {"ears"|"eyes"} mode
 */
export function buildProtectedZone(mode = "ears") {
  const isEars = mode !== "eyes";
  const [bx, by, bw, bh] = isEars ? PET_SAMPLE.earsFaceBox : PET_SAMPLE.eyesOnlyBox;
  const lx = bx * CANVAS_WIDTH;
  const ly = by * CANVAS_HEIGHT;
  const lw = bw * CANVAS_WIDTH;
  const lh = bh * CANVAS_HEIGHT;
  const margin = isEars ? 0.12 * Math.max(lw, lh) + 8.0 : 18.0;

  const x0 = Math.max(lx - margin, 0);
  const y0 = Math.max(ly - margin, 0);
  const x1 = Math.min(lx + lw + margin, CANVAS_WIDTH);
  const y1 = Math.min(ly + lh + margin, CANVAS_HEIGHT);
  const safeRect = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };

  return {
    id: isEars ? "pet_hero_ears" : "pet_eyes_only",
    mode: isEars ? "ears" : "eyes",
    rawRect: { x: lx, y: ly, w: lw, h: lh },
    safeRect,
    polygon: rectToPolygon(safeRect),
  };
}

export function clampTitleBox(box, safeInset = SAFE_INSET) {
  return {
    x: clamp(box.x, safeInset, CANVAS_WIDTH - safeInset - box.w),
    y: clamp(box.y, safeInset, CANVAS_HEIGHT - safeInset - box.h),
    w: box.w,
    h: box.h,
  };
}

/**
 * FolioZero R2 8-direction 6-step binary-refined minimal SAT collision push-off.
 */
export function solveTitleAvoidance({
  centerX,
  centerY,
  mode = "ears",
  titleWidth = PET_SAMPLE.titleBox.w,
  titleHeight = PET_SAMPLE.titleBox.h,
  safeInset = SAFE_INSET,
}) {
  const zone = buildProtectedZone(mode);
  const clampedInput = clampTitleBox(
    {
      x: centerX - titleWidth * 0.5,
      y: centerY - titleHeight * 0.5,
      w: titleWidth,
      h: titleHeight,
    },
    safeInset,
  );
  const basePoly = rectToPolygon(clampedInput);
  const collided = satOverlap(basePoly, zone.polygon);

  if (!collided) {
    return {
      mode: zone.mode,
      collided: false,
      avoided: false,
      zone,
      rawBox: clampedInput,
      solvedBox: clampedInput,
      center: {
        x: clampedInput.x + clampedInput.w * 0.5,
        y: clampedInput.y + clampedInput.h * 0.5,
      },
      directionId: null,
      directionLabel: "无遮挡",
    };
  }

  const maxShift = CANVAS_HEIGHT * 0.45;
  const overlapsZone = (dx, dy) => {
    const candidate = {
      x: clampedInput.x + dx,
      y: clampedInput.y + dy,
      w: clampedInput.w,
      h: clampedInput.h,
    };
    if (
      candidate.x < safeInset ||
      candidate.x + candidate.w > CANVAS_WIDTH - safeInset ||
      candidate.y < safeInset ||
      candidate.y + candidate.h > CANVAS_HEIGHT - safeInset
    ) {
      return true;
    }
    return satOverlap(rectToPolygon(candidate), zone.polygon);
  };

  let bestShift = null;
  for (const dir of R2_DIRECTIONS) {
    let foundDist = null;
    for (let step = 8; step <= maxShift + 1; step += 8) {
      if (!overlapsZone(dir.x * step, dir.y * step)) {
        let lo = Math.max(0, step - 8);
        let hi = step;
        for (let i = 0; i < 6; i += 1) {
          const mid = (lo + hi) * 0.5;
          if (!overlapsZone(dir.x * mid, dir.y * mid)) hi = mid;
          else lo = mid;
        }
        foundDist = hi;
        break;
      }
    }

    if (foundDist !== null && foundDist <= maxShift) {
      let rx = Math.round(dir.x * foundDist);
      let ry = Math.round(dir.y * foundDist);
      for (let pad = 1; pad <= 3 && overlapsZone(rx, ry); pad += 1) {
        rx = Math.round(dir.x * (foundDist + pad));
        ry = Math.round(dir.y * (foundDist + pad));
      }
      if (!overlapsZone(rx, ry) && (!bestShift || foundDist < bestShift.dist - 0.5)) {
        bestShift = { dist: foundDist, dx: rx, dy: ry, id: dir.id, label: dir.label };
      }
    }
  }

  const solvedBox = bestShift
    ? {
        x: clampedInput.x + bestShift.dx,
        y: clampedInput.y + bestShift.dy,
        w: clampedInput.w,
        h: clampedInput.h,
      }
    : clampedInput;

  return {
    mode: zone.mode,
    collided: true,
    avoided: Boolean(bestShift),
    zone,
    rawBox: clampedInput,
    solvedBox,
    center: {
      x: solvedBox.x + solvedBox.w * 0.5,
      y: solvedBox.y + solvedBox.h * 0.5,
    },
    directionId: bestShift ? bestShift.id : null,
    directionLabel: bestShift ? bestShift.label : "边界受限",
  };
}
