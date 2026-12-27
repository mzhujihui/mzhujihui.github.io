import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { buildSite, loadNotes } from "../src/build.mjs";
import { verifyDist } from "./verify.mjs";
import { resolveEditorialSite } from "../src/lib/editorial.mjs";
import { SITE } from "../content/site.mjs";
import { WORKS } from "../content/works.mjs";
import { WATCHING } from "../content/watching.mjs";
import { COLLECTION } from "../content/collection.mjs";
import { STUDIES } from "../content/studies.mjs";

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function readAllText(dir) {
  let out = "";
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out += readAllText(full);
    } else if (/\.(html|txt|xml|md)$/.test(entry.name)) {
      out += "\n" + fs.readFileSync(full, "utf8");
    }
  }
  return out;
}

test("默认构建不含固定西湖主题残留，且全链路校验通过", () => {
  const tmp = makeTempDir("zjh-default-");
  try {
    const notes = loadNotes();
    const content = { site: SITE, works: WORKS, watching: WATCHING, collection: COLLECTION, notes, studies: STUDIES };
    buildSite({ outDir: tmp, content, silent: true });
    const res = verifyDist({ distDir: tmp, content });
    assert.equal(res.ok, true, res.errors.join("; "));
    const allText = readAllText(tmp);
    assert.doesNotMatch(allText, /west-lake\.svg|西湖 · 杭州/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("西湖主题案例：新增并置顶主题作品后完全撤下，无残留、无死链且自动补位", () => {
  const tmp = makeTempDir("zjh-westlake-");
  try {
    const notes = loadNotes();
    const westLakeStudy = {
      id: "west-lake-study",
      num: "01",
      title: "西湖 · 远山与一叶舟",
      headline: "西湖 · 远山与一叶舟",
      medium: "主题小画",
      year: "2026",
      summary: "一幅测试用的西湖主题习作。",
      pin: true,
    };

    // 1) 加入西湖并置顶
    const withLake = {
      site: SITE,
      works: WORKS,
      watching: WATCHING,
      collection: COLLECTION,
      notes,
      studies: [westLakeStudy],
    };
    const build1 = buildSite({ outDir: tmp, content: withLake, silent: true });
    assert.equal(build1.editorial.home.items[0].key, "studies:west-lake-study");
    assert.equal(verifyDist({ distDir: tmp, content: withLake }).ok, true);
    assert.ok(fs.existsSync(path.join(tmp, "studies/index.html")));
    assert.match(fs.readFileSync(path.join(tmp, "index.html"), "utf8"), /西湖 · 远山与一叶舟/);

    // 2) 撤掉西湖习作与整类观影
    const withoutLake = {
      site: SITE,
      works: WORKS,
      watching: [],
      collection: COLLECTION,
      notes,
      studies: [],
    };
    const build2 = buildSite({ outDir: tmp, content: withoutLake, silent: true });
    const check2 = verifyDist({ distDir: tmp, content: withoutLake });
    assert.equal(check2.ok, true, check2.errors.join("; "));
    assert.equal(build2.editorial.home.items[0].key, "works:foliozero", "撤掉置顶主题后零印应自动补位到首位");
    assert.equal(fs.existsSync(path.join(tmp, "studies/index.html")), false);
    assert.equal(fs.existsSync(path.join(tmp, "watching/index.html")), false);
    const allTextAfter = readAllText(tmp);
    assert.doesNotMatch(allTextAfter, /西湖 · 远山与一叶舟|west-lake-study/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("更换置顶不改变顶部导航与首页分类筛选栏的稳定排序", () => {
  const notes = loadNotes();
  const base = { works: WORKS, watching: WATCHING, collection: COLLECTION, notes, studies: STUDIES };
  const pins = ["works:foliozero", "collection:hanmo", "notes:why-build-a-personal-site-in-the-ai-era", null];
  let expectedNav = null;
  let expectedHomeCats = null;

  for (const pinned of pins) {
    const ed = resolveEditorialSite({
      ...base,
      site: { ...SITE, home: { ...SITE.home, pinned } },
    });
    const navIds = ed.navItems.map((n) => n.id);
    const catIds = ed.home.categories.map((c) => c.id);
    if (!expectedNav) {
      expectedNav = navIds;
      expectedHomeCats = catIds;
    } else {
      assert.deepEqual(navIds, expectedNav, `置顶 ${pinned} 时导航排序不应跳动`);
      assert.deepEqual(catIds, expectedHomeCats, `置顶 ${pinned} 时首页分类排序不应跳动`);
    }
  }
});

test("仅撤出首页（home: false）保留内页与索引；彻底隐藏（hidden: true）全站下线", () => {
  const tmp = makeTempDir("zjh-visibility-");
  try {
    const notes = loadNotes().map((n) => {
      if (n.slug === "why-build-a-personal-site-in-the-ai-era") return { ...n, home: false };
      if (n.slug === "foliozero-craft-notes") return { ...n, hidden: true };
      return n;
    });
    const content = { site: SITE, works: WORKS, watching: WATCHING, collection: COLLECTION, notes, studies: [] };
    buildSite({ outDir: tmp, content, silent: true });
    const res = verifyDist({ distDir: tmp, content });
    assert.equal(res.ok, true, res.errors.join("; "));

    const homeHtml = fs.readFileSync(path.join(tmp, "index.html"), "utf8");
    const llmsTxt = fs.readFileSync(path.join(tmp, "llms.txt"), "utf8");
    // home: false -> 不在首页，但保留详情页、.md 和 llms.txt
    assert.doesNotMatch(homeHtml, /why-build-a-personal-site-in-the-ai-era/);
    assert.ok(fs.existsSync(path.join(tmp, "notes/why-build-a-personal-site-in-the-ai-era/index.html")));
    assert.ok(fs.existsSync(path.join(tmp, "notes/why-build-a-personal-site-in-the-ai-era.md")));
    assert.match(llmsTxt, /why-build-a-personal-site-in-the-ai-era\.md/);

    // hidden: true -> 首页、详情页、.md、llms.txt 全部不生成
    assert.doesNotMatch(homeHtml, /foliozero-craft-notes/);
    assert.equal(fs.existsSync(path.join(tmp, "notes/foliozero-craft-notes/index.html")), false);
    assert.equal(fs.existsSync(path.join(tmp, "notes/foliozero-craft-notes.md")), false);
    assert.doesNotMatch(llmsTxt, /foliozero-craft-notes/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("边界生命周期：只剩一条纯文字 -> 清空 -> 再新增条目均成立且零死链", () => {
  const tmp = makeTempDir("zjh-lifecycle-");
  try {
    const oneNote = loadNotes().slice(0, 1);

    // 1) 只剩一条纯文字
    const singleContent = { site: SITE, works: [], watching: [], collection: [], notes: oneNote, studies: [] };
    buildSite({ outDir: tmp, content: singleContent, silent: true });
    const res1 = verifyDist({ distDir: tmp, content: singleContent });
    assert.equal(res1.ok, true, res1.errors.join("; "));
    const html1 = fs.readFileSync(path.join(tmp, "index.html"), "utf8");
    assert.match(html1, /ed-cover ed-text-only/, "仅剩纯文字时应切换为纯文字封面排版");
    assert.doesNotMatch(html1, /home-filter-bar/, "只剩一类时应收起首页分类筛选条");

    // 2) 全部清空
    const emptyContent = { site: SITE, works: [], watching: [], collection: [], notes: [], studies: [] };
    buildSite({ outDir: tmp, content: emptyContent, silent: true });
    const res2 = verifyDist({ distDir: tmp, content: emptyContent });
    assert.equal(res2.ok, true, res2.errors.join("; "));
    const html2 = fs.readFileSync(path.join(tmp, "index.html"), "utf8");
    assert.match(html2, /home-empty-card/, "清空后应呈现安静的个人名片");
    assert.match(html2, /mzhujihui@163\.com/);

    // 3) 清空后再新增一条收藏
    const reAddedContent = { site: SITE, works: [], watching: [], collection: COLLECTION, notes: [], studies: [] };
    buildSite({ outDir: tmp, content: reAddedContent, silent: true });
    const res3 = verifyDist({ distDir: tmp, content: reAddedContent });
    assert.equal(res3.ok, true, res3.errors.join("; "));
    const html3 = fs.readFileSync(path.join(tmp, "index.html"), "utf8");
    assert.match(html3, /蘸墨/);
    assert.ok(fs.existsSync(path.join(tmp, "collection/index.html")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
