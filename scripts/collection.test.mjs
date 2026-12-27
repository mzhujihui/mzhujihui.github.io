import assert from "node:assert/strict";
import test from "node:test";
import { COLLECTION } from "../content/collection.mjs";
import { renderCollectionPage } from "../src/lib/templates.mjs";

test("数字作品收藏包含 CatsJuice 的《翰墨》，署名清晰且不搬运外部媒体", () => {
  const hanmo = COLLECTION.find((item) => item.id === "hanmo");
  assert.ok(hanmo, "应包含首篇收藏 hanmo");
  assert.equal(hanmo.creator, "CatsJuice");

  const html = renderCollectionPage({ collection: COLLECTION });
  assert.match(html, /CatsJuice/);
  assert.match(html, /https:\/\/hanmo\.oooo\.so\//);
  assert.match(html, /https:\/\/x\.com\/cats_juice\/status\/2136359358569325033/);
  assert.match(html, /蘸墨/);
  assert.doesNotMatch(html, /不搬运他人素材/, "收藏页面向读者，不应出现内部合规说明");
  assert.doesNotMatch(html, /<img\b|<video\b/i, "轻量收藏卡片不应搬运或直链他人图片视频素材");
});
