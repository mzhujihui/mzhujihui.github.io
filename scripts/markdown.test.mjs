import test from "node:test";
import assert from "node:assert/strict";
import { parseFrontmatter, renderMarkdown, estimateReadingMinutes } from "../src/lib/markdown.mjs";

test("parseFrontmatter parses scalar values and inline arrays", () => {
  const raw = [
    "---",
    "title: 测试文章",
    "date: 2026-12-27",
    "tags: [AI-Native, 独立站]",
    "---",
    "",
    "正文段落。",
  ].join("\n");

  const { data, body } = parseFrontmatter(raw);
  assert.equal(data.title, "测试文章");
  assert.equal(data.date, "2026-12-27");
  assert.deepEqual(data.tags, ["AI-Native", "独立站"]);
  assert.equal(body, "正文段落。");
});

test("renderMarkdown renders headings, lists, blockquotes, tables, code and links safely", () => {
  const md = [
    "## 第一节",
    "",
    "含 **加粗**、`行内代码` 与 [外链](https://example.com)。",
    "",
    "> 一句引用",
    "",
    "- 列表一",
    "- 列表二",
    "",
    "| 列A | 列B |",
    "| --- | --- |",
    "| 值1 | 值2 |",
    "",
    "```bash",
    "echo \"<ok>\"",
    "```",
  ].join("\n");

  const html = renderMarkdown(md);
  assert.match(html, /<h2 id="第一节">第一节<\/h2>/);
  assert.match(html, /<strong>加粗<\/strong>/);
  assert.match(html, /<code>行内代码<\/code>/);
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /<blockquote><p>一句引用<\/p><\/blockquote>/);
  assert.match(html, /<ul><li>列表一<\/li><li>列表二<\/li><\/ul>/);
  assert.match(html, /<table><thead><tr><th>列A<\/th><th>列B<\/th><\/tr><\/thead>/);
  assert.match(html, /&lt;ok&gt;/);
});

test("estimateReadingMinutes returns at least 2 minutes", () => {
  assert.equal(estimateReadingMinutes("短文"), 2);
});
