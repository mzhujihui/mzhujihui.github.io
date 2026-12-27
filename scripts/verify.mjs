#!/usr/bin/env node
/**
 * Build artifact verification gate:
 * - Dynamically verifies all active pages, media assets, raw .md mirrors, /llms.txt, /llms-full.txt, /rss.xml, /sitemap.xml
 * - Scans every generated HTML file for broken internal href/src links & fingerprinted CSS/JS
 * - Ensures inactive/empty sections are omitted cleanly with zero index drift
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DIST_DIR, loadNotes } from "../src/build.mjs";
import { resolveEditorialSite } from "../src/lib/editorial.mjs";
import { SITE } from "../content/site.mjs";
import { WORKS } from "../content/works.mjs";
import { WATCHING } from "../content/watching.mjs";
import { COLLECTION } from "../content/collection.mjs";
import { STUDIES } from "../content/studies.mjs";

function walkHtmlFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtmlFiles(full, out);
    } else if (entry.name.endsWith(".html")) {
      out.push(full);
    }
  }
  return out;
}

function internalTargetExists(distDir, href) {
  const withoutHash = href.split("#")[0].split("?")[0];
  if (!withoutHash || withoutHash === "/") {
    return fs.existsSync(path.join(distDir, "index.html"));
  }
  const rel = withoutHash.replace(/^\/+/, "");
  const direct = path.join(distDir, rel);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return true;
  const idx = path.join(direct, "index.html");
  if (fs.existsSync(idx) && fs.statSync(idx).isFile()) return true;
  return false;
}

export function verifyDist({ distDir = DIST_DIR, content = null } = {}) {
  const errors = [];
  const assert = (condition, message) => {
    if (!condition) errors.push(message);
  };

  assert(fs.existsSync(distDir), "dist/ directory is missing");
  if (errors.length) return { ok: false, errors };

  const site = content?.site || SITE;
  const editorial = resolveEditorialSite({
    site,
    works: content?.works ?? WORKS,
    watching: content?.watching ?? WATCHING,
    collection: content?.collection ?? COLLECTION,
    notes: content?.notes ?? loadNotes(),
    studies: content?.studies ?? STUDIES,
  });
  const { active } = editorial;

  const mediaAssets = [
    ...new Set([
      ...active.works.map((w) => w.homeShowcase?.photoSrc || w.homeImage),
      ...active.watching.flatMap((w) => [w.homeImage, ...(w.frames || []).map((f) => f.src)]),
      ...active.notes.map((n) => n.image),
      ...active.studies.map((s) => s.image),
    ]
      .filter((p) => typeof p === "string" && p.startsWith("/"))
      .map((p) => p.replace(/^\/+/, ""))),
  ];

  const requiredFiles = [
    "index.html",
    "about/index.html",
    ...(active.works.length ? ["works/index.html"] : []),
    ...(active.watching.length ? ["watching/index.html"] : []),
    ...(active.collection.length ? ["collection/index.html"] : []),
    ...(active.notes.length ? ["notes/index.html"] : []),
    ...(active.studies.length ? ["studies/index.html"] : []),
    "assets/styles.css",
    "assets/client.js",
    "assets/folio-avoidance.js",
    "assets/raking-light.js",
    "assets/favicon.svg",
    "llms.txt",
    "llms-full.txt",
    "rss.xml",
    "sitemap.xml",
    "robots.txt",
    ".nojekyll",
    ...mediaAssets,
    ...active.notes.flatMap((n) => [`notes/${n.slug}/index.html`, `notes/${n.slug}.md`]),
  ];

  for (const rel of requiredFiles) {
    const fullPath = path.join(distDir, rel);
    assert(fs.existsSync(fullPath), `Missing required build artifact: ${rel}`);
    if ((rel.startsWith("assets/watching/") || rel.startsWith("assets/works/")) && fs.existsSync(fullPath)) {
      assert(fs.statSync(fullPath).size > 10000, `Media image too small or empty: ${rel}`);
    }
  }

  // Empty categories must NOT emit hollow section pages
  const sectionPages = [
    ["works", "works/index.html"],
    ["watching", "watching/index.html"],
    ["collection", "collection/index.html"],
    ["notes", "notes/index.html"],
    ["studies", "studies/index.html"],
  ];
  for (const [sec, rel] of sectionPages) {
    if (active[sec].length === 0) {
      assert(!fs.existsSync(path.join(distDir, rel)), `Empty section ${sec} should not emit ${rel}`);
    }
  }

  // Syntax-check all built client JS files so broken ESM/syntax never ships silently
  const assetsDir = path.join(distDir, "assets");
  if (fs.existsSync(assetsDir)) {
    for (const entry of fs.readdirSync(assetsDir)) {
      if (!entry.endsWith(".js")) continue;
      const jsFile = path.join(assetsDir, entry);
      try {
        execFileSync(process.execPath, ["--check", jsFile], { stdio: "pipe" });
      } catch (err) {
        errors.push(`Invalid JS syntax in assets/${entry}: ${err.stderr?.toString().trim() || err.message}`);
      }
    }
  }

  // Scan all HTML files for broken internal links, fingerprinted assets & valid JSON-LD
  const htmlFiles = walkHtmlFiles(distDir);
  const attrRegex = /(?:href|src)="([^"]+)"/g;
  const jsonLdRegex = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  const fpSpecs = [
    { name: "styles.css", attrPattern: /href="(\/assets\/styles\.css(?:\?[^"]*)?)"/g, validPattern: /^\/assets\/styles\.css\?v=[0-9a-f]{8}$/ },
    { name: "client.js", attrPattern: /src="(\/assets\/client\.js(?:\?[^"]*)?)"/g, validPattern: /^\/assets\/client\.js\?v=[0-9a-f]{8}$/ },
  ];

  for (const file of htmlFiles) {
    const relFile = path.relative(distDir, file);
    const html = fs.readFileSync(file, "utf8");

    for (const spec of fpSpecs) {
      const matches = [...html.matchAll(spec.attrPattern)].map((m) => m[1]);
      assert(matches.length > 0, `Missing ${spec.name} reference in ${relFile}`);
      for (const ref of matches) {
        assert(spec.validPattern.test(ref), `Unfingerprinted ${spec.name} reference in ${relFile}: ${ref}`);
      }
    }

    let match;
    while ((match = attrRegex.exec(html)) !== null) {
      const target = match[1];
      if (
        target.startsWith("http://") ||
        target.startsWith("https://") ||
        target.startsWith("mailto:") ||
        target.startsWith("#") ||
        target.startsWith("data:")
      ) {
        continue;
      }
      assert(internalTargetExists(distDir, target), `Broken internal link in ${relFile}: ${target}`);
    }

    const ldBlocks = [];
    while ((match = jsonLdRegex.exec(html)) !== null) {
      try {
        ldBlocks.push(JSON.parse(match[1]));
      } catch (err) {
        errors.push(`Invalid JSON-LD in ${relFile}: ${err.message}`);
      }
    }
    assert(
      ldBlocks.some((b) => b["@type"] === "Person"),
      `Missing Schema.org Person JSON-LD in ${relFile}`,
    );
  }

  // Validate AI-Native files & sitemap alignment
  const llmsTxt = fs.readFileSync(path.join(distDir, "llms.txt"), "utf8");
  const llmsFull = fs.readFileSync(path.join(distDir, "llms-full.txt"), "utf8");
  const sitemapXml = fs.readFileSync(path.join(distDir, "sitemap.xml"), "utf8");

  assert(llmsTxt.includes("/llms-full.txt"), "llms.txt must link to /llms-full.txt");
  assert(!/<(div|section|script|style|span)\b/i.test(llmsFull), "llms-full.txt contains raw HTML noise");

  for (const [sec] of sectionPages) {
    const urlPath = `/${sec}/`;
    if (active[sec].length > 0) {
      assert(sitemapXml.includes(`${urlPath}</loc>`), `sitemap.xml missing ${urlPath}`);
      assert(llmsTxt.includes(urlPath), `llms.txt missing ${urlPath}`);
    } else {
      assert(!sitemapXml.includes(`${urlPath}</loc>`), `sitemap.xml should not list empty ${urlPath}`);
      assert(!llmsTxt.includes(urlPath), `llms.txt should not list empty ${urlPath}`);
    }
  }

  for (const work of active.works) {
    assert(llmsTxt.includes(work.name), `llms.txt missing work: ${work.name}`);
    assert(llmsFull.includes(work.name), `llms-full.txt missing work: ${work.name}`);
  }
  for (const note of active.notes) {
    assert(llmsTxt.includes(`/notes/${note.slug}.md`), `llms.txt missing note .md link: ${note.slug}`);
    assert(llmsFull.includes(note.title), `llms-full.txt missing article title: ${note.title}`);
  }
  for (const item of active.watching) {
    assert(llmsTxt.includes(item.title), `llms.txt missing watching entry: ${item.title}`);
    assert(llmsFull.includes(item.title), `llms-full.txt missing watching entry: ${item.title}`);
  }
  for (const item of active.collection) {
    assert(llmsTxt.includes(item.title), `llms.txt missing collection entry: ${item.title}`);
    assert(llmsFull.includes(item.creator), `llms-full.txt missing collection creator: ${item.creator}`);
  }
  for (const item of active.studies) {
    assert(llmsTxt.includes(item.title), `llms.txt missing study entry: ${item.title}`);
    assert(llmsFull.includes(item.title), `llms-full.txt missing study entry: ${item.title}`);
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      htmlCount: htmlFiles.length,
      mediaCount: mediaAssets.length,
      notesCount: active.notes.length,
    },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = verifyDist();
  if (!result.ok) {
    console.error(`[VERIFY FAILED] ${result.errors.length} issue(s) found:`);
    for (const e of result.errors) console.error(" -", e);
    process.exit(1);
  }
  console.log(
    `[VERIFY OK] ${result.stats.htmlCount} HTML pages, ${result.stats.mediaCount} media assets, ${result.stats.notesCount} .md mirrors, /llms.txt, /llms-full.txt, /rss.xml verified with 0 broken links.`,
  );
}
