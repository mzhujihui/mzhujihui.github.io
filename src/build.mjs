#!/usr/bin/env node
/**
 * Zero-dependency static site generator for zjh's personal mothership.
 * Builds dist/ from content/ + src/ with:
 * - Content-driven mixed editorial homepage + dedicated section pages
 * - Dynamic navigation & machine-readable indexes that never drift when content is added/hidden/removed
 * - Raw Markdown mirrors (/notes/<slug>.md), /llms.txt, /llms-full.txt, /rss.xml, /sitemap.xml
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { SITE } from "../content/site.mjs";
import { WORKS } from "../content/works.mjs";
import { WATCHING } from "../content/watching.mjs";
import { COLLECTION } from "../content/collection.mjs";
import { STUDIES } from "../content/studies.mjs";
import { resolveEditorialSite } from "./lib/editorial.mjs";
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
  renderStudiesPage,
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

export function loadNotes(notesDir = NOTES_DIR) {
  if (!fs.existsSync(notesDir)) return [];
  const files = fs
    .readdirSync(notesDir)
    .filter((f) => f.endsWith(".md"))
    .sort();

  const notes = files.map((filename) => {
    const slug = filename.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(notesDir, filename), "utf8");
    const { data, body } = parseFrontmatter(raw);
    if (!data.title || !data.date) {
      throw new Error(`Note ${filename} is missing required frontmatter (title / date).`);
    }
    const parsedOrder =
      data.homeOrder !== undefined && data.homeOrder !== "" && Number.isFinite(Number(data.homeOrder))
        ? Number(data.homeOrder)
        : undefined;
    return {
      slug,
      filename,
      title: String(data.title),
      date: String(data.date),
      category: String(data.category || "短记"),
      summary: String(data.summary || ""),
      tags: Array.isArray(data.tags) ? data.tags : [],
      hidden: data.hidden === true,
      home: data.home === false ? false : true,
      pin: data.pin === true,
      homeOrder: parsedOrder,
      image: data.image ? String(data.image) : undefined,
      imageAlt: data.imageAlt ? String(data.imageAlt) : undefined,
      imageCaption: data.imageCaption ? String(data.imageCaption) : undefined,
      imagePos: data.imagePos ? String(data.imagePos) : undefined,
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

function buildLlmsTxt(site, active) {
  const base = site.siteUrl;
  const { works, watching, collection, notes, studies } = active;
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
    `- [Home](${base}/): Personal editorial stream of active works, notes, screen observations, collections, and studies`,
    ...(works.length
      ? [`- [Works](${base}/works/): Detailed stories, design principles, and architecture of ${works.length} project(s)`]
      : []),
    ...(watching.length
      ? [`- [Watching](${base}/watching/): Personal screen notes on shows, performances, and memorable frames`]
      : []),
    ...(collection.length
      ? [`- [Collection](${base}/collection/): Curated notes on standout digital works by other makers`]
      : []),
    ...(notes.length
      ? [`- [Notes](${base}/notes/): Markdown-driven essays and craft notes`]
      : []),
    ...(studies.length
      ? [`- [Studies](${base}/studies/): Small standalone digital and visual studies`]
      : []),
    `- [About](${base}/about/): Long-form self-introduction, Uses / Taste, and Open to topics`,
  ];

  if (works.length) {
    lines.push("", "## Selected Works");
    for (const w of works) {
      const primaryHref = w.links?.[0]?.external
        ? w.links[0].href
        : `${base}${w.links?.[0]?.href || `/works/#${w.id}`}`;
      lines.push(`- [${w.name}](${primaryHref}): ${w.subtitle || ""} — ${w.summary || ""}`);
    }
  }

  if (watching.length) {
    lines.push("", "## Screen & Watching");
    for (const item of watching) {
      lines.push(`- [${item.title}](${base}/watching/#${item.id}) (${item.year}): ${item.homeExcerpt || ""}`);
    }
  }

  if (collection.length) {
    lines.push("", "## Digital Craft Collection");
    for (const item of collection) {
      const orig = item.links?.[0]?.href || "";
      lines.push(`- [${item.title}](${base}/collection/#${item.id}) by ${item.creator} (${orig}): ${item.summary || ""}`);
    }
  }

  if (studies.length) {
    lines.push("", "## Digital Studies");
    for (const item of studies) {
      lines.push(`- [${item.title}](${base}/studies/#${item.id}): ${item.summary || ""}`);
    }
  }

  if (notes.length) {
    lines.push("", "## Notes & Essays (Direct Markdown Sources)");
    for (const n of notes) {
      lines.push(`- [${n.title}](${base}/notes/${n.slug}.md) (${n.date} · ${n.category}): ${n.summary}`);
    }
  }

  lines.push(
    "",
    "## Feeds & Full Context",
    `- [Full Plain-Text Profile & All Articles](${base}/llms-full.txt)`,
    `- [RSS Feed](${base}/rss.xml)`,
    "",
  );
  return lines.join("\n");
}

function buildLlmsFullTxt(site, active) {
  const base = site.siteUrl;
  const { works, watching, collection, notes, studies } = active;
  let secNum = 1;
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
    `## ${secNum++}. Long-Form Self-Introduction`,
    "",
    ...site.about.longBio.map((p) => `${p}\n`),
    "---",
    "",
    `## ${secNum++}. Now (${site.now.date})`,
    "",
    site.now.caption,
    "",
    ...site.now.items.map((item) => `- **${item.num} · ${item.title}**：${item.desc}`),
    "",
    "---",
    "",
  ];

  if (works.length) {
    sections.push(
      `## ${secNum++}. Selected Works`,
      "",
      ...works.flatMap((w) => [
        `### ${w.num || ""} · ${w.name} — ${w.subtitle || ""}`,
        `- Category: ${w.category || ""} | Status: ${w.status || ""}`,
        ...(w.command ? [`- Quick Command: \`${w.command}\``] : []),
        `- Links: ${(w.links || [])
          .map((l) => `${l.label} (${l.external ? l.href : `${base}${l.href}`})`)
          .join(" | ")}`,
        "",
        w.story || w.summary || "",
        "",
        ...(w.principles?.length
          ? ["Key Design Principles:", ...w.principles.map((p) => `- ${stripHtmlTags(p)}`), ""]
          : []),
        ...(w.architecture?.length
          ? ["Architecture:", ...w.architecture.map((a) => `- ${a}`), ""]
          : []),
      ]),
      "---",
      "",
    );
  }

  sections.push(
    `## ${secNum++}. Uses & Taste`,
    "",
    ...site.about.tasteGroups.flatMap((g) => [
      `### ${g.title}`,
      ...g.items.map((i) => `- **${i.name}**：${i.detail}`),
      "",
    ]),
    "---",
    "",
    `## ${secNum++}. Open To`,
    "",
    ...site.about.openTo.map((o) => `- **${o.topic}**：${o.desc}`),
    "",
    "---",
    "",
  );

  if (watching.length) {
    sections.push(
      `## ${secNum++}. Screen & Watching`,
      "",
      ...watching.flatMap((item) => [
        `### ${item.num || ""} · ${item.title}`,
        `- Category: ${item.meta || ""} | Year: ${item.year || ""}`,
        `- Web URL: ${base}/watching/#${item.id}`,
        ...(item.soundtrack
          ? [`- Soundtrack: 《${item.soundtrack.title}》 — ${item.soundtrack.artist}（${item.soundtrack.note.split(" · ")[0]}）`]
          : []),
        "",
        ...(item.paragraphs || []).map((p) => `${p}\n`),
      ]),
      "---",
      "",
    );
  }

  if (collection.length) {
    sections.push(
      `## ${secNum++}. Digital Craft Collection`,
      "",
      ...collection.flatMap((item) => [
        `### ${item.num || ""} · ${item.title} — ${item.headline || ""}`,
        `- Creator: ${item.creator}${item.creatorHandle ? ` (${item.creatorHandle})` : ""} | Medium: ${item.medium || ""} | Year: ${item.year || ""}`,
        `- Web URL: ${base}/collection/#${item.id}`,
        `- Original Links: ${(item.links || []).map((l) => `${l.label} (${l.href})`).join(" | ")}`,
        "",
        ...(item.paragraphs || []).map((p) => `${p}\n`),
      ]),
      "---",
      "",
    );
  }

  if (studies.length) {
    sections.push(
      `## ${secNum++}. Digital Studies`,
      "",
      ...studies.flatMap((item) => [
        `### ${item.num || ""} · ${item.title} — ${item.headline || ""}`,
        `- Medium: ${item.medium || ""} | Year: ${item.year || ""}`,
        `- Web URL: ${base}/studies/#${item.id}`,
        "",
        ...(item.paragraphs || (item.summary ? [item.summary] : [])).map((p) => `${p}\n`),
      ]),
      "---",
      "",
    );
  }

  if (notes.length) {
    sections.push(
      `## ${secNum++}. Full Articles & Craft Notes`,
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
    );
  }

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

function buildSitemapXml(site, active) {
  const base = site.siteUrl;
  const urls = [
    { loc: `${base}/`, lastmod: site.updatedIso },
    ...(active.works.length ? [{ loc: `${base}/works/`, lastmod: site.updatedIso }] : []),
    ...(active.watching.length ? [{ loc: `${base}/watching/`, lastmod: site.updatedIso }] : []),
    ...(active.collection.length ? [{ loc: `${base}/collection/`, lastmod: site.updatedIso }] : []),
    ...(active.notes.length ? [{ loc: `${base}/notes/`, lastmod: site.updatedIso }] : []),
    ...(active.studies.length ? [{ loc: `${base}/studies/`, lastmod: site.updatedIso }] : []),
    { loc: `${base}/about/`, lastmod: site.updatedIso },
    ...active.notes.map((n) => ({ loc: `${base}/notes/${n.slug}/`, lastmod: n.date })),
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

export function buildSite({ outDir = DIST_DIR, content = null, silent = false } = {}) {
  const startedAt = Date.now();
  const site = content?.site || SITE;
  const rawWorks = content?.works ?? WORKS;
  const rawWatching = content?.watching ?? WATCHING;
  const rawCollection = content?.collection ?? COLLECTION;
  const rawNotes = content?.notes ?? loadNotes();
  const rawStudies = content?.studies ?? STUDIES;

  const editorial = resolveEditorialSite({
    site,
    works: rawWorks,
    watching: rawWatching,
    collection: rawCollection,
    notes: rawNotes,
    studies: rawStudies,
  });
  const { active, navItems, home } = editorial;

  function writeOut(relPath, fileContent) {
    const target = path.join(outDir, relPath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, fileContent, "utf8");
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  // 1. Copy static assets and fingerprint CSS + ESM client dependencies
  const outAssetsDir = path.join(outDir, "assets");
  fs.cpSync(ASSETS_DIR, outAssetsDir, { recursive: true });
  const stylesVersion = hashFile(path.join(ASSETS_DIR, "styles.css"));
  const outClientPath = path.join(outAssetsDir, "client.js");
  if (fs.existsSync(outClientPath)) {
    let clientSource = fs.readFileSync(outClientPath, "utf8");
    for (const moduleFile of ["folio-avoidance.js", "raking-light.js"]) {
      const modPath = path.join(outAssetsDir, moduleFile);
      if (fs.existsSync(modPath)) {
        const modVersion = hashFile(modPath);
        clientSource = clientSource.replaceAll(`./${moduleFile}`, `./${moduleFile}?v=${modVersion}`);
      }
    }
    fs.writeFileSync(outClientPath, clientSource, "utf8");
  }
  const clientVersion = hashFile(outClientPath);
  const assetVersions = { styles: stylesVersion, client: clientVersion };

  // 2. Build HTML pages (omit empty section pages to avoid dead or hollow pages)
  writeOut(
    "index.html",
    renderLayout({
      site,
      works: active.works,
      navItems,
      pageTitle: site.title,
      description: site.description,
      canonicalPath: "/",
      activeNav: "home",
      assetVersions,
      contentHtml: renderHomePage({ site, home }),
    }),
  );

  if (active.works.length > 0) {
    writeOut(
      "works/index.html",
      renderLayout({
        site,
        works: active.works,
        navItems,
        pageTitle: `作品 · ${site.handle}`,
        description: "zjh 的精选开源造物与工程实践。",
        canonicalPath: "/works/",
        activeNav: "works",
        assetVersions,
        contentHtml: renderWorksPage({ works: active.works }),
      }),
    );
  }

  if (active.watching.length > 0) {
    writeOut(
      "watching/index.html",
      renderLayout({
        site,
        works: active.works,
        navItems,
        pageTitle: `观影 · ${site.handle}`,
        description: "zjh 的近期观影与荧幕手记。",
        canonicalPath: "/watching/",
        activeNav: "watching",
        assetVersions,
        contentHtml: renderWatchingPage({ watching: active.watching }),
      }),
    );
  }

  if (active.collection.length > 0) {
    writeOut(
      "collection/index.html",
      renderLayout({
        site,
        works: active.works,
        navItems,
        pageTitle: `收藏 · ${site.handle}`,
        description: "zjh 收藏的优秀数字作品与具体观察：明确署名，直连原作。",
        canonicalPath: "/collection/",
        activeNav: "collection",
        assetVersions,
        contentHtml: renderCollectionPage({ collection: active.collection }),
      }),
    );
  }

  if (active.studies.length > 0) {
    writeOut(
      "studies/index.html",
      renderLayout({
        site,
        works: active.works,
        navItems,
        pageTitle: `习作 · ${site.handle}`,
        description: "zjh 的独立原创数字习作与画面记录。",
        canonicalPath: "/studies/",
        activeNav: "studies",
        assetVersions,
        contentHtml: renderStudiesPage({ studies: active.studies }),
      }),
    );
  }

  if (active.notes.length > 0) {
    writeOut(
      "notes/index.html",
      renderLayout({
        site,
        works: active.works,
        navItems,
        pageTitle: `日志 · ${site.handle}`,
        description: "zjh 的公开思考、造物手记与工程方法论，支持网页阅读与纯 Markdown 原文访问。",
        canonicalPath: "/notes/",
        activeNav: "notes",
        assetVersions,
        contentHtml: renderNotesPage({ notes: active.notes }),
      }),
    );
  }

  writeOut(
    "about/index.html",
    renderLayout({
      site,
      works: active.works,
      navItems,
      pageTitle: `关于 · ${site.handle}`,
      description: "zjh 的长文本自我介绍、品味与工作流清单（Uses / Taste）以及合作交流意愿。",
      canonicalPath: "/about/",
      activeNav: "about",
      assetVersions,
      contentHtml: renderAboutPage({ site }),
    }),
  );

  // 3. Build individual article pages + raw .md mirrors for active notes
  active.notes.forEach((note, index) => {
    const prevNote = index > 0 ? active.notes[index - 1] : null;
    const nextNote = index < active.notes.length - 1 ? active.notes[index + 1] : null;
    const articleLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: note.title,
      description: note.summary,
      datePublished: note.date,
      dateModified: note.date,
      author: {
        "@type": "Person",
        name: site.handle,
        url: `${site.siteUrl}/`,
      },
      mainEntityOfPage: `${site.siteUrl}/notes/${note.slug}/`,
    };

    writeOut(
      `notes/${note.slug}/index.html`,
      renderLayout({
        site,
        works: active.works,
        navItems,
        pageTitle: `${note.title} · ${site.handle}`,
        description: note.summary,
        canonicalPath: `/notes/${note.slug}/`,
        activeNav: "notes",
        assetVersions,
        contentHtml: renderArticlePage({ site, note, prevNote, nextNote }),
        extraHead: `<link rel="alternate" type="text/markdown" title="Markdown Source" href="/notes/${escapeHtml(note.slug)}.md" />`,
        extraJsonLd: articleLd,
      }),
    );

    writeOut(`notes/${note.slug}.md`, buildCleanMarkdownMirror(site, note));
  });

  // 4. Build AI-Native artifacts & web metadata strictly from active items
  writeOut("llms.txt", buildLlmsTxt(site, active));
  writeOut("llms-full.txt", buildLlmsFullTxt(site, active));
  writeOut("rss.xml", buildRssXml(site, active.notes));
  writeOut("sitemap.xml", buildSitemapXml(site, active));
  writeOut(
    "robots.txt",
    `User-agent: *\nAllow: /\n\nSitemap: ${site.siteUrl}/sitemap.xml\n`,
  );
  writeOut(".nojekyll", "");

  // 5. Optional custom domain CNAME support
  const cnamePath = path.join(REPO_ROOT, "CNAME");
  if (fs.existsSync(cnamePath)) {
    fs.copyFileSync(cnamePath, path.join(outDir, "CNAME"));
  }

  const elapsed = Date.now() - startedAt;
  if (!silent) {
    console.log(
      `[BUILD OK] Generated ${active.works.length} works, ${active.watching.length} watching, ${active.collection.length} collection, ${active.notes.length} notes, ${active.studies.length} studies (${navItems.length} nav items) in ${elapsed}ms -> ${path.relative(REPO_ROOT, outDir) || "dist"}/`,
    );
  }
  return { editorial, elapsed };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildSite();
}
