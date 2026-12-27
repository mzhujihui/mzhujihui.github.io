#!/usr/bin/env node
/**
 * Zero-dependency static site generator for zjh's personal mothership.
 * Builds dist/ from content/ + src/ with:
 * - Clean HTML pages (/, /works/, /notes/, /notes/<slug>/, /about/)
 * - Raw Markdown mirrors (/notes/<slug>.md)
 * - AI-Native files (/llms.txt, /llms-full.txt)
 * - Feed & SEO files (/rss.xml, /sitemap.xml, /robots.txt, /.nojekyll)
 * - Optional CNAME passthrough when root CNAME file exists
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { SITE } from "../content/site.mjs";
import { WORKS } from "../content/works.mjs";
import { WATCHING } from "../content/watching.mjs";
import { COLLECTION } from "../content/collection.mjs";
import {
  escapeHtml,
  estimateReadingMinutes,
  parseFrontmatter,
  renderMarkdown,
} from "./lib/markdown.mjs";
import {
  renderAboutPage,
  renderArticlePage,
  renderCollectionPage,
  renderHomePage,
  renderLayout,
  renderNotesPage,
  renderWatchingPage,
  renderWorksPage,
} from "./lib/templates.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, "..");
export const DIST_DIR = path.join(REPO_ROOT, "dist");
const NOTES_DIR = path.join(REPO_ROOT, "content/notes");
const ASSETS_DIR = path.join(REPO_ROOT, "src/assets");

function stripHtmlTags(str) {
  return String(str).replace(/<[^>]+>/g, "");
}

function hashFile(filePath) {
  return crypto
    .createHash("sha256")
    .update(fs.readFileSync(filePath))
    .digest("hex")
    .slice(0, 8);
}

export function loadNotes() {
  const files = fs
    .readdirSync(NOTES_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort();

  const notes = files.map((filename) => {
    const slug = filename.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(NOTES_DIR, filename), "utf8");
    const { data, body } = parseFrontmatter(raw);
    if (!data.title || !data.date) {
      throw new Error(`Note ${filename} is missing required frontmatter (title / date).`);
    }
    return {
      slug,
      filename,
      title: String(data.title),
      date: String(data.date),
      category: String(data.category || "短记"),
      summary: String(data.summary || ""),
      tags: Array.isArray(data.tags) ? data.tags : [],
      body,
      raw,
      html: renderMarkdown(body),
      readingMinutes: estimateReadingMinutes(body),
    };
  });

  // Sort newest first; break ties deterministically by slug
  notes.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  return notes;
}

function buildLlmsTxt(site, works, notes, watching, collection = []) {
  const base = site.siteUrl;
  const lines = [
    `# ${site.handle}`,
    "",
    `> ${site.description}`,
    "",
    "## Quick Summary",
    `- Handle: ${site.handle} (Zhujihui)`,
    `- Location: ${site.location}`,
    `- Focus: AI-Native Engineering, Multi-Agent Orchestration, Native Mobile (Swift/SwiftUI, Kotlin/Compose), Full-Stack Tooling, Local-First Privacy Architecture`,
    `- Contact: ${site.email} | GitHub: ${site.github}`,
    `- Full plain-text context (no HTML noise): ${base}/llms-full.txt`,
    "",
    "## Core Pages",
    `- [Home](${base}/): Overview, Now (${site.now.date}), Selected Works, Latest Notes, Screen & Watching, and Digital Craft Collection`,
    `- [Works](${base}/works/): Detailed stories, design principles, and architecture of featured projects`,
    `- [Watching](${base}/watching/): Personal screen notes on shows, performances, and memorable frames`,
    ...(collection.length
      ? [`- [Collection](${base}/collection/): Curated notes on standout digital works by other makers`]
      : []),
    `- [Notes](${base}/notes/): Markdown-driven essays and craft notes`,
    `- [About](${base}/about/): Long-form self-introduction, Uses / Taste, and Open to topics`,
    "",
    "## Selected Works",
    ...works.map((w) => {
      const primaryHref = w.links[0]?.external ? w.links[0].href : `${base}${w.links[0]?.href}`;
      return `- [${w.name}](${primaryHref}): ${w.subtitle} — ${w.summary}`;
    }),
    "",
    "## Screen & Watching",
    ...watching.map(
      (item) => `- [${item.title}](${base}/watching/#${item.id}) (${item.year}): ${item.homeExcerpt}`,
    ),
    ...(collection.length
      ? [
          "",
          "## Digital Craft Collection",
          ...collection.map(
            (item) =>
              `- [${item.title}](${base}/collection/#${item.id}) by ${item.creator} (${item.links[0]?.href || ""}): ${item.summary}`,
          ),
        ]
      : []),
    "",
    "## Notes & Essays (Direct Markdown Sources)",
    ...notes.map(
      (n) =>
        `- [${n.title}](${base}/notes/${n.slug}.md) (${n.date} · ${n.category}): ${n.summary}`,
    ),
    "",
    "## Feeds & Full Context",
    `- [Full Plain-Text Profile & All Articles](${base}/llms-full.txt)`,
    `- [RSS Feed](${base}/rss.xml)`,
    "",
  ];
  return lines.join("\n");
}

function buildLlmsFullTxt(site, works, notes, watching, collection = []) {
  const base = site.siteUrl;
  const sections = [
    `# ${site.handle} — Complete Public Profile, Works & Writing`,
    "",
    `> Canonical URL: ${base}/`,
    `> Short Index: ${base}/llms.txt`,
    `> Location: ${site.location}`,
    `> Email: ${site.email}`,
    `> GitHub: ${site.github}`,
    `> Updated: ${site.updatedIso}`,
    "",
    "---",
    "",
    "## 1. Long-Form Self-Introduction",
    "",
    ...site.about.longBio.map((p) => `${p}\n`),
    "---",
    "",
    `## 2. Now (${site.now.date})`,
    "",
    site.now.caption,
    "",
    ...site.now.items.map((item) => `- **${item.num} · ${item.title}**：${item.desc}`),
    "",
    "---",
    "",
    "## 3. Selected Works",
    "",
    ...works.flatMap((w) => [
      `### ${w.num} · ${w.name} — ${w.subtitle}`,
      `- Category: ${w.category} | Status: ${w.status}`,
      ...(w.command ? [`- Quick Command: \`${w.command}\``] : []),
      `- Links: ${w.links
        .map((l) => `${l.label} (${l.external ? l.href : `${base}${l.href}`})`)
        .join(" | ")}`,
      "",
      w.story,
      "",
      "Key Design Principles:",
      ...w.principles.map((p) => `- ${stripHtmlTags(p)}`),
      "",
      "Architecture:",
      ...w.architecture.map((a) => `- ${a}`),
      "",
    ]),
    "---",
    "",
    "## 4. Uses & Taste",
    "",
    ...site.about.tasteGroups.flatMap((g) => [
      `### ${g.title}`,
      ...g.items.map((i) => `- **${i.name}**：${i.detail}`),
      "",
    ]),
    "---",
    "",
    "## 5. Open To",
    "",
    ...site.about.openTo.map((o) => `- **${o.topic}**：${o.desc}`),
    "",
    "---",
    "",
    "## 6. Screen & Watching",
    "",
    ...watching.flatMap((item) => [
      `### ${item.num} · ${item.title}`,
      `- Category: ${item.meta} | Year: ${item.year}`,
      `- Web URL: ${base}/watching/#${item.id}`,
      ...(item.soundtrack
        ? [`- Soundtrack: 《${item.soundtrack.title}》 — ${item.soundtrack.artist}（${item.soundtrack.note.split(" · ")[0]}）`]
        : []),
      "",
      ...item.paragraphs.map((p) => `${p}\n`),
    ]),
    "---",
    "",
    ...(collection.length
      ? [
          "## 7. Digital Craft Collection",
          "",
          ...collection.flatMap((item) => [
            `### ${item.num} · ${item.title} — ${item.headline}`,
            `- Creator: ${item.creator}${item.creatorHandle ? ` (${item.creatorHandle})` : ""} | Medium: ${item.medium} | Year: ${item.year}`,
            `- Web URL: ${base}/collection/#${item.id}`,
            `- Original Links: ${(item.links || []).map((l) => `${l.label} (${l.href})`).join(" | ")}`,
            "",
            ...(item.paragraphs || []).map((p) => `${p}\n`),
          ]),
          "---",
          "",
        ]
      : []),
    `## ${collection.length ? "8" : "7"}. Full Articles & Craft Notes`,
    "",
    ...notes.flatMap((n) => [
      `### ${n.title}`,
      `- Date: ${n.date} | Category: ${n.category} | Tags: ${n.tags.join(", ")}`,
      `- Web URL: ${base}/notes/${n.slug}/`,
      `- Raw Markdown: ${base}/notes/${n.slug}.md`,
      "",
      n.body,
      "",
      "---",
      "",
    ]),
  ];

  return sections.join("\n");
}

function buildCleanMarkdownMirror(site, note) {
  return [
    `# ${note.title}`,
    "",
    `> Author: ${site.handle} (${site.siteUrl}/)`,
    `> Date: ${note.date} | Category: ${note.category}`,
    `> Canonical: ${site.siteUrl}/notes/${note.slug}/`,
    `> Summary: ${note.summary}`,
    "",
    note.body,
    "",
  ].join("\n");
}

function buildRssXml(site, notes) {
  const base = site.siteUrl;
  const items = notes
    .map((n) => {
      const link = `${base}/notes/${n.slug}/`;
      const pubDate = new Date(`${n.date}T00:00:00+08:00`).toUTCString();
      return `    <item>
      <title>${escapeHtml(n.title)}</title>
      <link>${escapeHtml(link)}</link>
      <guid isPermaLink="true">${escapeHtml(link)}</guid>
      <pubDate>${escapeHtml(pubDate)}</pubDate>
      <category>${escapeHtml(n.category)}</category>
      <description>${escapeHtml(n.summary)}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeHtml(site.title)}</title>
    <link>${escapeHtml(base)}/</link>
    <atom:link href="${escapeHtml(base)}/rss.xml" rel="self" type="application/rss+xml" />
    <description>${escapeHtml(site.description)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${escapeHtml(new Date(`${site.updatedIso}T12:00:00+08:00`).toUTCString())}</lastBuildDate>
${items}
  </channel>
</rss>
`;
}

function buildSitemapXml(site, notes, collection = []) {
  const base = site.siteUrl;
  const urls = [
    { loc: `${base}/`, lastmod: site.updatedIso },
    { loc: `${base}/works/`, lastmod: site.updatedIso },
    { loc: `${base}/watching/`, lastmod: site.updatedIso },
    ...(collection.length ? [{ loc: `${base}/collection/`, lastmod: site.updatedIso }] : []),
    { loc: `${base}/notes/`, lastmod: site.updatedIso },
    { loc: `${base}/about/`, lastmod: site.updatedIso },
    ...notes.map((n) => ({ loc: `${base}/notes/${n.slug}/`, lastmod: n.date })),
  ];

  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${escapeHtml(u.lastmod)}</lastmod>
  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function writeOut(relPath, content) {
  const target = path.join(DIST_DIR, relPath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, "utf8");
}

export function buildSite() {
  const startedAt = Date.now();
  const notes = loadNotes();

  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  // 1. Copy static assets (recursively including src/assets/watching/ and src/assets/works/)
  const outAssetsDir = path.join(DIST_DIR, "assets");
  fs.cpSync(ASSETS_DIR, outAssetsDir, { recursive: true });
  const stylesVersion = hashFile(path.join(ASSETS_DIR, "styles.css"));
  const avoidancePath = path.join(outAssetsDir, "folio-avoidance.js");
  const outClientPath = path.join(outAssetsDir, "client.js");
  if (fs.existsSync(avoidancePath) && fs.existsSync(outClientPath)) {
    const avoidanceVersion = hashFile(avoidancePath);
    const clientSource = fs.readFileSync(outClientPath, "utf8");
    fs.writeFileSync(
      outClientPath,
      clientSource.replace("./folio-avoidance.js", `./folio-avoidance.js?v=${avoidanceVersion}`),
      "utf8",
    );
  }
  const clientVersion = hashFile(outClientPath);
  const assetVersions = { styles: stylesVersion, client: clientVersion };

  // 2. Build HTML pages
  writeOut(
    "index.html",
    renderLayout({
      site: SITE,
      works: WORKS,
      pageTitle: SITE.title,
      description: SITE.description,
      canonicalPath: "/",
      activeNav: "home",
      assetVersions,
      contentHtml: renderHomePage({
        site: SITE,
        works: WORKS,
        notes,
        watching: WATCHING,
        collection: COLLECTION,
      }),
    }),
  );

  writeOut(
    "works/index.html",
    renderLayout({
      site: SITE,
      works: WORKS,
      pageTitle: `作品 · ${SITE.handle}`,
      description: "zjh 的精选开源造物与工程实践：零印 FolioZero、zjh-skills、dot-agents 与 AI-Native Delivery Loop。",
      canonicalPath: "/works/",
      activeNav: "works",
      assetVersions,
      contentHtml: renderWorksPage({ works: WORKS }),
    }),
  );

  writeOut(
    "watching/index.html",
    renderLayout({
      site: SITE,
      works: WORKS,
      pageTitle: `观影 · ${SITE.handle}`,
      description: "zjh 的近期观影与荧幕手记：《喜人奇妙夜》第三季、《紫色大丽花》×《倚天屠龙记》与重温《何以笙箫默》。",
      canonicalPath: "/watching/",
      activeNav: "watching",
      assetVersions,
      contentHtml: renderWatchingPage({ watching: WATCHING }),
    }),
  );

  if (COLLECTION.length > 0) {
    writeOut(
      "collection/index.html",
      renderLayout({
        site: SITE,
        works: WORKS,
        pageTitle: `收藏 · ${SITE.handle}`,
        description: "zjh 收藏的优秀数字作品与具体观察：明确署名，直连原作。",
        canonicalPath: "/collection/",
        activeNav: "collection",
        assetVersions,
        contentHtml: renderCollectionPage({ collection: COLLECTION }),
      }),
    );
  }

  writeOut(
    "notes/index.html",
    renderLayout({
      site: SITE,
      works: WORKS,
      pageTitle: `日志 · ${SITE.handle}`,
      description: "zjh 的公开思考、造物手记与工程方法论，支持网页阅读与纯 Markdown 原文访问。",
      canonicalPath: "/notes/",
      activeNav: "notes",
      assetVersions,
      contentHtml: renderNotesPage({ notes }),
    }),
  );

  writeOut(
    "about/index.html",
    renderLayout({
      site: SITE,
      works: WORKS,
      pageTitle: `关于 · ${SITE.handle}`,
      description: "zjh 的长文本自我介绍、品味与工作流清单（Uses / Taste）以及合作交流意愿。",
      canonicalPath: "/about/",
      activeNav: "about",
      assetVersions,
      contentHtml: renderAboutPage({ site: SITE }),
    }),
  );

  // 3. Build individual article pages + raw .md mirrors
  notes.forEach((note, index) => {
    const prevNote = index > 0 ? notes[index - 1] : null;
    const nextNote = index < notes.length - 1 ? notes[index + 1] : null;
    const articleLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: note.title,
      description: note.summary,
      datePublished: note.date,
      dateModified: note.date,
      author: {
        "@type": "Person",
        name: SITE.handle,
        url: `${SITE.siteUrl}/`,
      },
      mainEntityOfPage: `${SITE.siteUrl}/notes/${note.slug}/`,
    };

    writeOut(
      `notes/${note.slug}/index.html`,
      renderLayout({
        site: SITE,
        works: WORKS,
        pageTitle: `${note.title} · ${SITE.handle}`,
        description: note.summary,
        canonicalPath: `/notes/${note.slug}/`,
        activeNav: "notes",
        assetVersions,
        contentHtml: renderArticlePage({ site: SITE, note, prevNote, nextNote }),
        extraHead: `<link rel="alternate" type="text/markdown" title="Markdown Source" href="/notes/${escapeHtml(note.slug)}.md" />`,
        extraJsonLd: articleLd,
      }),
    );

    writeOut(`notes/${note.slug}.md`, buildCleanMarkdownMirror(SITE, note));
  });

  // 4. Build AI-Native artifacts & web metadata
  writeOut("llms.txt", buildLlmsTxt(SITE, WORKS, notes, WATCHING, COLLECTION));
  writeOut("llms-full.txt", buildLlmsFullTxt(SITE, WORKS, notes, WATCHING, COLLECTION));
  writeOut("rss.xml", buildRssXml(SITE, notes));
  writeOut("sitemap.xml", buildSitemapXml(SITE, notes, COLLECTION));
  writeOut(
    "robots.txt",
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE.siteUrl}/sitemap.xml\n`,
  );
  writeOut(".nojekyll", "");

  // 5. Optional custom domain CNAME support
  const cnamePath = path.join(REPO_ROOT, "CNAME");
  if (fs.existsSync(cnamePath)) {
    fs.copyFileSync(cnamePath, path.join(DIST_DIR, "CNAME"));
  }

  const elapsed = Date.now() - startedAt;
  console.log(
    `[BUILD OK] Generated ${notes.length} notes, ${WATCHING.length} watching entries, 5 top-level pages, /llms.txt, /llms-full.txt, /rss.xml in ${elapsed}ms -> dist/`,
  );
  return { notesCount: notes.length, elapsed };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildSite();
}
