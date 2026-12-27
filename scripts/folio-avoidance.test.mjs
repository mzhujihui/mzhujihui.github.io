import assert from "node:assert/strict";
import test from "node:test";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PET_SAMPLE,
  SAFE_INSET,
  buildProtectedZone,
  rectToPolygon,
  satOverlap,
  solveTitleAvoidance,
} from "../src/assets/folio-avoidance.js";
import { renderFolioShowcase } from "../src/lib/templates.mjs";

test("零印样片默认安全区完整覆盖小狗面部与飞起双耳，且大于仅避眼模式", () => {
  const earsZone = buildProtectedZone("ears");
  const eyesZone = buildProtectedZone("eyes");

  assert.ok(earsZone.safeRect.y < eyesZone.safeRect.y, "护耳安全区上沿应高于仅避眼模式");
  assert.ok(
    earsZone.safeRect.y + earsZone.safeRect.h > eyesZone.safeRect.y + eyesZone.safeRect.h,
    "护耳安全区下沿应覆盖整个面部",
  );
  assert.ok(earsZone.safeRect.w > eyesZone.safeRect.w, "护耳安全区宽度应覆盖双耳");
});

test("标题拖到小狗脸部时，连耳朵模式上移至双耳上方且无重叠", () => {
  const res = solveTitleAvoidance({
    centerX: PET_SAMPLE.faceDropCenter.x,
    centerY: PET_SAMPLE.faceDropCenter.y,
    mode: "ears",
  });

  assert.equal(res.collided, true);
  assert.equal(res.avoided, true);
  assert.equal(res.directionId, "up");
  assert.equal(satOverlap(rectToPolygon(res.solvedBox), res.zone.polygon), false);
  assert.ok(res.solvedBox.y + res.solvedBox.h <= res.zone.safeRect.y + 0.5);
  assert.ok(res.solvedBox.y >= SAFE_INSET);
});

test("同一落点在仅避眼模式下会让标题落得更低（压到额头与耳尖）", () => {
  const earsRes = solveTitleAvoidance({
    centerX: PET_SAMPLE.faceDropCenter.x,
    centerY: PET_SAMPLE.faceDropCenter.y,
    mode: "ears",
  });
  const eyesRes = solveTitleAvoidance({
    centerX: PET_SAMPLE.faceDropCenter.x,
    centerY: PET_SAMPLE.faceDropCenter.y,
    mode: "eyes",
  });

  assert.equal(eyesRes.collided, true);
  assert.equal(eyesRes.avoided, true);
  assert.ok(
    earsRes.solvedBox.y < eyesRes.solvedBox.y - 80,
    "连耳朵避让时标题应明显高于仅避眼模式",
  );
});

test("拖到安全区下方中心时向下让位且保持在画幅边界内", () => {
  const res = solveTitleAvoidance({
    centerX: 600,
    centerY: 660,
    mode: "ears",
  });

  assert.equal(res.collided, true);
  assert.equal(res.avoided, true);
  assert.equal(res.directionId, "down");
  assert.equal(satOverlap(rectToPolygon(res.solvedBox), res.zone.polygon), false);
  assert.ok(res.solvedBox.x >= SAFE_INSET);
  assert.ok(res.solvedBox.x + res.solvedBox.w <= CANVAS_WIDTH - SAFE_INSET);
  assert.ok(res.solvedBox.y + res.solvedBox.h <= CANVAS_HEIGHT - SAFE_INSET);
});

test("落在照片下方留白区时不触发多余位移", () => {
  const res = solveTitleAvoidance({
    centerX: 600,
    centerY: 1320,
    mode: "ears",
  });

  assert.equal(res.collided, false);
  assert.equal(res.avoided, false);
  assert.equal(res.center.y, 1320);
});

test("撤掉 homeShowcase 后零印演示干净退场，渲染为空", () => {
  assert.equal(renderFolioShowcase({ id: "foliozero", num: "01" }), "");
  assert.equal(renderFolioShowcase(null), "");
});
