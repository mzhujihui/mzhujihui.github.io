import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_ANGLE,
  MAX_ANGLE,
  MIN_ANGLE,
  buildPaperField,
  clampAngle,
  describeLightAngle,
  shadePaperField,
} from "../src/assets/raking-light.js";

function measureContrast(rgba) {
  let minLum = 255;
  let maxLum = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const lum = 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2];
    if (lum < minLum) minLum = lum;
    if (lum > maxLum) maxLum = lum;
  }
  return maxLum - minLum;
}

test("光线倾角边界收敛与中文状态描述准确", () => {
  assert.equal(clampAngle(DEFAULT_ANGLE), 24);
  assert.equal(clampAngle(0), MIN_ANGLE);
  assert.equal(clampAngle(120), MAX_ANGLE);
  assert.equal(clampAngle("bad"), DEFAULT_ANGLE);

  assert.equal(describeLightAngle(72).label, "正午直射");
  assert.equal(describeLightAngle(24).label, "午后侧光");
  assert.equal(describeLightAngle(11).label, "暮色掠光");
});

test("低角侧光相比正午直射显著增强无墨压印与纸纹明暗层次（浅色与暗房均成立）", () => {
  const field = buildPaperField(96, 72);
  const overheadLight = new Uint8ClampedArray(96 * 72 * 4);
  const rakingLight = new Uint8ClampedArray(96 * 72 * 4);
  shadePaperField(field, overheadLight, 74, false);
  shadePaperField(field, rakingLight, 14, false);

  const cOver = measureContrast(overheadLight);
  const cRake = measureContrast(rakingLight);
  assert.ok(cRake > cOver * 1.35, `浅色侧光明暗差 (${cRake.toFixed(1)}) 应明显大于直射 (${cOver.toFixed(1)})`);

  const overheadDark = new Uint8ClampedArray(96 * 72 * 4);
  const rakingDark = new Uint8ClampedArray(96 * 72 * 4);
  shadePaperField(field, overheadDark, 74, true);
  shadePaperField(field, rakingDark, 14, true);
  assert.ok(measureContrast(rakingDark) > measureContrast(overheadDark) * 1.25, "暗房模式下侧光层次同样增强");
});
