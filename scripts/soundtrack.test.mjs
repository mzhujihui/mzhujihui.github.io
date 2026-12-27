import assert from "node:assert/strict";
import test from "node:test";
import { renderSoundtrack } from "../src/lib/templates.mjs";

test("伴听条按试听资源显示控件，初次渲染不请求音频", () => {
  const track = {
    title: "测试音", artist: "440 Hz", note: "测试",
    externalUrl: "https://example.com/", externalLabel: "完整版",
  };
  assert.equal(renderSoundtrack(), "");
  const linkOnly = renderSoundtrack(track);
  assert.match(linkOnly, /target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(linkOnly, /<audio|<button|<input/);

  const player = renderSoundtrack({ ...track, previewUrl: "/test.wav" });
  assert.match(player, /<audio preload="none" data-src="\/test.wav"/);
  assert.doesNotMatch(player, /<audio[^>]*\s(?:src=|autoplay)/);
  assert.match(player, /type="range"/);
});
