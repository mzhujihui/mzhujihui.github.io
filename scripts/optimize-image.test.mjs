import assert from "node:assert/strict";
import test from "node:test";
import { parseOptions } from "./optimize-image.mjs";

test("压图默认限宽 1400，质量 84，格式由本机工具决定", () => {
  assert.deepEqual(parseOptions(["a.jpg"]), {
    input: "a.jpg", maxWidth: 1400, quality: 84, format: undefined, out: undefined,
  });
});

test("目录和自定义参数", () => {
  assert.deepEqual(parseOptions(["my photos", "--max-width", "600", "--quality", "90", "--format", "jpg", "--out", "output"]), {
    input: "my photos", maxWidth: 600, quality: 90, format: "jpg", out: "output",
  });
});

test("拒绝错误路径数量、宽度、质量和格式", () => {
  for (const args of [[], ["a", "b"], ["a", "--max-width", "0"], ["a", "--quality", "101"],
    ["a", "--quality", "1.5"], ["a", "--format", "png"]]) {
    assert.throws(() => parseOptions(args));
  }
});
