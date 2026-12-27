#!/usr/bin/env node
/**
 * Build artifact verification gate:
 * - Verifies all required pages, raw .md mirrors, /llms.txt, /llms-full.txt, /rss.xml
 * - Scans every generated HTML file for broken internal href/src links
 * - Validates embedded JSON-LD and plain-text purity of llms-full.txt
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DIST_DIR, loadNotes } from "../src/build.mjs";
import { WORKS } from "../content/works.mjs";
import { WATCHING } from "../content/watching.mjs";
import { COLLECTION } from "../content/collection.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const errors = [];

function assert(condition, message) {
  if (!condition) errors.push(message);
}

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

function internalTargetExists(href) {
  const withoutHash = href.split("#")[0].split("?")[0];
  if (!withoutHash || withoutHash === "/") {
    return fs.existsSync(path.join(DIST_DIR, "index.html"));
  }
  const rel = withoutHash.replace(/^\/+/, "");
  const direct = path.join(DIST_DIR, rel);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return true;
  const idx = path.join(direct, "index.html");
  if (fs.existsSync(idx) && fs.statSync(idx).isFile()) return true;
  return false;
}

function validateFingerprintedAssets(html, relFile) {
  const specs = [
    { name: "styles.css", attrPattern: /href="(\/assets\/styles\.css(?:\?[^"]*)?)"/g, validPattern: /^\/assets\/styles\.css\?v=[0-9a-f]{8}$/ },
    { name: "client.js", attrPattern: /src="(\/assets\/client\.js(?:\?[^"]*)?)"/g, validPattern: /^\/assets\/client\.js\?v=[0-9a-f]{8}$/ },
  ];
  for (const spec of specs) {
    const matches = [...html.matchAll(spec.attrPattern)].map((m) => m[1]);
    assert(matches.length > 0, `Missing ${spec.name} reference in ${relFile}`);
    for (const ref of matches) {
      assert(
        spec.validPattern.test(ref),
        `Unfingerprinted ${spec.name} reference in ${relFile}: ${ref} (expected ?v=<8-char hex>)`,
      );
    }
  }
}

function main() {
  assert(fs.existsSync(DIST_DIR), "dist/ directory is missing");
  if (errors.length) {
    console.error("[VERIFY FAILED]", errors);
    process.exit(1);
  }

  const notes = loadNotes();

  // 1. Required files check
  const watchingImages = [
    ...new Set(
      WATCHING.flatMap((w) => [w.homeImage, ...w.frames.map((f) => f.src)]).map((p) =>
        p.replace(/^\/+/, ""),
      ),
    ),
  ];

  const workShowcaseImages = [
    ...new Set(
      WORKS.map((w) => w.homeShowcase?.photoSrc)
        .filter(Boolean)
        .map((p) => p.replace(/^\/+/, "")),
    ),
  ];

  const requiredFiles = [
    "index.html",
    "works/index.html",
    "watching/index.html",
    ...(COLLECTION.length ? ["collection/index.html"] : []),
    "notes/index.html",
    "about/index.html",
    "assets/styles.css",
    "assets/client.js",
    "assets/folio-avoidance.js",
    "assets/favicon.svg",
    "llms.txt",
    "llms-full.txt",
    "rss.xml",
    "sitemap.xml",
    "robots.txt",
    ".nojekyll",
    ...workShowcaseImages,
    ...watchingImages,
    ...notes.flatMap((n) => [`notes/${n.slug}/index.html`, `notes/${n.slug}.md`]),
  ];

  for (const rel of requiredFiles) {
    const fullPath = path.join(DIST_DIR, rel);
    assert(fs.existsSync(fullPath), `Missing required build artifact: ${rel}`);
    if ((rel.startsWith("assets/watching/") || rel.startsWith("assets/works/")) && fs.existsSync(fullPath)) {
      assert(fs.statSync(fullPath).size > 10000, `Media image too small or empty: ${rel}`);
    }
  }

  // 2. Scan all HTML files for broken internal links & valid JSON-LD
  const htmlFiles = walkHtmlFiles(DIST_DIR);
  const attrRegex = /(?:href|src)="([^"]+)"/g;
  const jsonLdRegex = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;

  for (const file of htmlFiles) {
    const relFile = path.relative(DIST_DIR, file);
    const html = fs.readFileSync(file, "utf8");

    validateFingerprintedAssets(html, relFile);

    let match;
    while ((match = attrRegex.exec(html)) !== null) {
      const target = match[1];
      if (
        target.startsWith("http://") ||
        target.startsWith("https://") ||
        target.startsWith("mailto:") ||
        target.startsWith("#")
      ) {
        continue;
      }
      assert(internalTargetExists(target), `Broken internal link in ${relFile}: ${target}`);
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

  // 3. Validate AI-Native files (/llms.txt & /llms-full.txt)
  const llmsTxt = fs.readFileSync(path.join(DIST_DIR, "llms.txt"), "utf8");
  const llmsFull = fs.readFileSync(path.join(DIST_DIR, "llms-full.txt"), "utf8");

  assert(llmsTxt.includes("/llms-full.txt"), "llms.txt must link to /llms-full.txt");
  assert(!/<(div|section|script|style|span)\b/i.test(llmsFull), "llms-full.txt contains raw HTML noise");

  for (const work of WORKS) {
    assert(llmsTxt.includes(work.name), `llms.txt missing work: ${work.name}`);
    assert(llmsFull.includes(work.name), `llms-full.txt missing work: ${work.name}`);
  }

  for (const note of notes) {
    assert(llmsTxt.includes(`/notes/${note.slug}.md`), `llms.txt missing note .md link: ${note.slug}`);
    assert(llmsFull.includes(note.title), `llms-full.txt missing article title: ${note.title}`);
  }

  assert(llmsTxt.includes("/watching/"), "llms.txt missing /watching/ link");
  assert(llmsFull.includes("## 6. Screen & Watching"), "llms-full.txt missing Screen & Watching section");
  const sitemapXml = fs.readFileSync(path.join(DIST_DIR, "sitemap.xml"), "utf8");
  assert(sitemapXml.includes("/watching/</loc>"), "sitemap.xml missing /watching/ URL");
  for (const item of WATCHING) {
    assert(llmsTxt.includes(item.title), `llms.txt missing watching entry: ${item.title}`);
    assert(llmsFull.includes(item.title), `llms-full.txt missing watching entry: ${item.title}`);
  }
  if (COLLECTION.length > 0) {
    assert(llmsTxt.includes("/collection/"), "llms.txt missing /collection/ link");
    assert(sitemapXml.includes("/collection/</loc>"), "sitemap.xml missing /collection/ URL");
    for (const item of COLLECTION) {
      assert(llmsTxt.includes(item.title), `llms.txt missing collection entry: ${item.title}`);
      assert(llmsFull.includes(item.creator), `llms-full.txt missing collection creator: ${item.creator}`);
    }
  }

  if (errors.length > 0) {
    console.error(`[VERIFY FAILED] ${errors.length} issue(s) found:`);
    for (const e of errors) console.error(" -", e);
    process.exit(1);
  }

  console.log(
    `[VERIFY OK] ${htmlFiles.length} HTML pages, ${watchingImages.length} watching stills, ${notes.length} .md mirrors, /llms.txt, /llms-full.txt, /rss.xml verified with 0 broken links.`,
  );
}

main();
