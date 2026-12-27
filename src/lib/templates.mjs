import { escapeHtml, renderInline } from "./markdown.mjs";

const DEFAULT_NAV_ITEMS = [
  { id: "home", label: "首页", href: "/" },
  { id: "works", label: "作品", href: "/works/" },
  { id: "watching", label: "观影", href: "/watching/" },
  { id: "collection", label: "收藏", href: "/collection/" },
  { id: "notes", label: "日志", href: "/notes/" },
  { id: "about", label: "关于", href: "/about/" },
];

const EXTERNAL_ARROW = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>`;
const SPARK_ICON = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z"/></svg>`;
const MD_ICON = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>`;

function buildPersonJsonLd(site, works) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.handle,
    alternateName: "Zhujihui",
    url: `${site.siteUrl}/`,
    email: `mailto:${site.email}`,
    homeLocation: {
      "@type": "Place",
      name: site.location,
    },
    sameAs: [site.github, site.foliozeroDemo],
    jobTitle: "Full-Stack & Native Mobile Software Engineer",
    knowsAbout: [
      "AI-Native Engineering",
      "Multi-Agent Orchestration",
      "Swift",
      "SwiftUI",
      "Kotlin",
      "Jetpack Compose",
      "TypeScript",
      "Node.js",
      "Local-First Privacy Architecture",
      "AG-UI",
      "A2UI",
      "Model Context Protocol",
    ],
    mainEntityOfPage: `${site.siteUrl}/llms-full.txt`,
    subjectOf: works.map((w) => ({
      "@type": "SoftwareSourceCode",
      name: w.name,
      description: w.summary,
      url: w.links[0]?.external ? w.links[0].href : `${site.siteUrl}${w.links[0]?.href || "/works/"}`,
    })),
  };
}

function renderLinkButton(link, sizeClass = "btn-sm") {
  const variant = link.primary ? "btn-primary" : "btn-secondary";
  const attrs = link.external ? ` target="_blank" rel="noopener noreferrer"` : "";
  const icon = link.external ? EXTERNAL_ARROW : "";
  return `<a class="btn ${variant} ${sizeClass}" href="${escapeHtml(link.href)}"${attrs}>${escapeHtml(link.label)}${icon}</a>`;
}

export function renderLayout({
  site,
  works = [],
  navItems = DEFAULT_NAV_ITEMS,
  pageTitle,
  description,
  canonicalPath,
  activeNav,
  contentHtml,
  assetVersions = {},
  extraHead = "",
  extraJsonLd = null,
}) {
  const stylesHref = assetVersions.styles
    ? `/assets/styles.css?v=${escapeHtml(assetVersions.styles)}`
    : "/assets/styles.css";
  const clientSrc = assetVersions.client
    ? `/assets/client.js?v=${escapeHtml(assetVersions.client)}`
    : "/assets/client.js";
  const canonicalUrl = `${site.siteUrl}${canonicalPath}`;
  const personLd = buildPersonJsonLd(site, works);
  const jsonLdScripts = [personLd, ...(extraJsonLd ? [extraJsonLd] : [])]
    .map(
      (obj) =>
        `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`,
    )
    .join("\n    ");

  const navHtml = navItems.map((item) => {
    const current = item.id === activeNav ? ` aria-current="page"` : "";
    return `<a class="nav-link" href="${item.href}"${current}>${item.label}</a>`;
  }).join("");

  const aiPayload = escapeHtml(site.getAiCopyPrompt());

  return `<!doctype html>
<html lang="zh-CN" data-theme="light">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(pageTitle)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg" />
    <link rel="alternate" type="application/rss+xml" title="${escapeHtml(site.handle)} RSS" href="/rss.xml" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(pageTitle)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    ${extraHead}
    ${jsonLdScripts}
    <script>
      (function () {
        try {
          var params = new URLSearchParams(window.location.search);
          var qTheme = params.get("theme");
          var saved = localStorage.getItem("zjh-site-theme");
          var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
          var theme =
            qTheme === "light" || qTheme === "dark"
              ? qTheme
              : saved === "light" || saved === "dark"
                ? saved
                : prefersDark
                  ? "dark"
                  : "light";
          document.documentElement.setAttribute("data-theme", theme);
        } catch (_e) {
          document.documentElement.setAttribute("data-theme", "light");
        }
      })();
    </script>
    <link rel="stylesheet" href="${stylesHref}" />
  </head>
  <body>
    <div class="site-shell">
      <header class="topbar">
        <a class="brand-link" href="/" aria-label="返回 zjh 首页">
          <span class="brand-name">${escapeHtml(site.handle)}</span>
          <span class="brand-tag">Personal Mothership</span>
        </a>

        <nav class="nav-links" aria-label="主导航">
          ${navHtml}
        </nav>

        <div class="topbar-tools">
          <a class="tool topbar-llms" href="/llms.txt" title="面向 AI 助手的站内结构化速读索引">
            <span class="mono">llms.txt</span>
          </a>
          <button
            type="button"
            class="tool"
            id="theme-toggle-btn"
            aria-label="切换纸感浅色与暗房深色主题"
            aria-pressed="false"
          >
            <span class="theme-icon" id="theme-icon" aria-hidden="true"></span>
            <span class="tool-text" id="theme-label">暗房深色</span>
          </button>
          <details class="nav-drawer">
            <summary class="tool nav-drawer-btn" aria-label="展开全站导航与 AI 资料入口">菜单</summary>
            <div class="nav-drawer-panel" role="navigation" aria-label="移动端全站导航">
              <div class="nav-drawer-links">
                ${navHtml}
              </div>
              <div class="nav-drawer-meta">
                <a class="mono" href="/llms.txt">/llms.txt</a>
                <a class="mono" href="/llms-full.txt">/llms-full.txt</a>
              </div>
            </div>
          </details>
        </div>
      </header>

      <main class="site-main">
        ${contentHtml}
      </main>

      <footer class="site-footer">
        <div class="footer-left">
          <span class="mono">${escapeHtml(site.handle)}</span>
          <span>·</span>
          <span>${escapeHtml(site.location)}</span>
          <span>·</span>
          <span class="mono">Zero-Dep Static · Updated ${escapeHtml(site.updatedMonth)}</span>
        </div>
        <div class="footer-links">
          <a href="${escapeHtml(site.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="mailto:${escapeHtml(site.email)}">${escapeHtml(site.email)}</a>
          <a class="mono" href="/llms.txt">/llms.txt</a>
          <a class="mono" href="/llms-full.txt">/llms-full.txt</a>
          <a class="mono" href="/rss.xml">RSS</a>
        </div>
      </footer>
    </div>

    <script type="text/plain" id="ai-copy-payload">${aiPayload}</script>
    <div class="toast" id="site-toast" role="status" aria-live="polite"></div>
    <script type="module" src="${clientSrc}"></script>
  </body>
</html>
`;
}

export function renderFolioShowcase(work, { isCover = false, isPinned = false } = {}) {
  const sc = work?.homeShowcase;
  if (!sc || sc.kind !== "foliozero-ears") return "";
  const linksHtml = (sc.links || work.links || [])
    .map((l) => renderLinkButton({ ...l, primary: false }))
    .join("");
  const pinHtml = isPinned ? `<em class="ed-pin">置顶</em>` : "";
  const headingTag = isCover ? "h2" : "h3";
  const cls = isCover ? "folio-showcase ed-cover ed-has-media" : "folio-showcase";

  return `
  <article class="${cls}" data-folio-ears data-home-kind="works" aria-labelledby="folio-showcase-title">
    <div class="folio-copy">
      <div class="folio-head">
        <div class="ed-eyebrow">
          ${pinHtml}
          <span>作品　/　${escapeHtml(sc.eyebrow)}</span>
        </div>
        <${headingTag} class="folio-title-heading" id="folio-showcase-title">${escapeHtml(sc.title)}</${headingTag}>
        <p class="folio-observation">${escapeHtml(sc.observation)}</p>
      </div>

      <div class="folio-controls">
        <div class="folio-mode-group" role="group" aria-label="对比两种避让范围">
          <button type="button" class="folio-mode-btn" data-folio-mode="eyes" aria-pressed="false">只避开眼睛</button>
          <button type="button" class="folio-mode-btn" data-folio-mode="ears" aria-pressed="true">连耳朵也留出来</button>
        </div>
        <p class="folio-status" data-folio-status aria-live="polite">
          标题让到了双耳上方，脸和飞起的耳尖都露了出来。
        </p>
      </div>

      <div class="work-links folio-deep-links">
        ${linksHtml}
      </div>
    </div>

    <figure class="folio-figure">
      <div class="folio-stage" data-folio-stage>
        <img
          src="${escapeHtml(sc.photoSrc)}"
          width="${sc.photoWidth}"
          height="${sc.photoHeight}"
          alt="${escapeHtml(sc.photoAlt)}"
          draggable="false"
        />
        <div class="folio-safe-guide" data-folio-guide aria-hidden="true"></div>
        <div
          class="folio-drag-title"
          data-folio-title
          role="button"
          tabindex="0"
          aria-roledescription="可移动标题"
          aria-label="移动样片标题，可用方向键调整位置，按空格键测试避让小狗面部与双耳"
        >${escapeHtml(sc.headlineText)}</div>
      </div>
      <figcaption class="folio-figcaption">
        <span class="folio-sample-tag"><i>Fig.</i> ${escapeHtml(sc.sampleLabel)}</span>
        <span class="folio-hint">${escapeHtml(sc.hint)}</span>
      </figcaption>
    </figure>
  </article>`;
}

function renderFeaturedWorkCard(work) {
  if (work.homeShowcase?.kind === "foliozero-ears") {
    return renderFolioShowcase(work);
  }
  const metricsHtml = work.plate.metrics
    .map(
      (m) => `
      <div class="plate-metric">
        <span class="plate-metric-val">${escapeHtml(m.val)}</span>
        <span class="plate-metric-label">${escapeHtml(m.label)}</span>
      </div>`,
    )
    .join("");

  const linksHtml = [
    ...work.links,
    { label: "造物详情", href: `/works/#${work.id}`, external: false },
  ]
    .map((l) => renderLinkButton(l))
    .join("");

  return `
  <article class="work-card work-card-featured">
    <div>
      <div class="work-meta-row">
        <span class="work-num">${escapeHtml(work.num)}</span>
        <span class="work-caption">${escapeHtml(work.category)}</span>
      </div>
      <h3 class="work-title">${escapeHtml(work.name)}</h3>
      <p class="work-tagline">${escapeHtml(work.subtitle)}</p>
      <p class="work-desc">${escapeHtml(work.summary)}</p>
      <div class="work-links">
        ${linksHtml}
      </div>
    </div>

    <aside class="foliozero-plate" aria-label="零印 FolioZero 核心技术指标面板">
      <div class="plate-head">
        <span>${escapeHtml(work.plate.kicker)}</span>
        <span class="plate-status">${escapeHtml(work.plate.status)}</span>
      </div>
      <p class="plate-title">${escapeHtml(work.plate.title)}</p>
      <p class="plate-sub">${escapeHtml(work.plate.sub)}</p>
      <div class="plate-palette" aria-hidden="true"></div>
      <div class="plate-metrics">${metricsHtml}</div>
    </aside>
  </article>`;
}

function renderSecondaryWorkCard(work) {
  const cmdHtml = work.command
    ? `<div class="work-cmd"><code>${escapeHtml(work.command)}</code><button type="button" class="cmd-copy-btn" data-copy-cmd="${escapeHtml(work.command)}">复制</button></div>`
    : "";

  const linksHtml = [
    ...work.links,
    { label: "详情", href: `/works/#${work.id}`, external: false },
  ]
    .map((l) => renderLinkButton({ ...l, primary: false }))
    .join("");

  if (work.highlights && work.highlights.length > 0) {
    const statsHtml = work.highlights
      .map(
        (h) => `
        <div class="wide-stat">
          <span class="wide-stat-val">${escapeHtml(h.val)}</span>
          <span class="wide-stat-label">${escapeHtml(h.label)}</span>
        </div>`,
      )
      .join("");

    return `
  <article class="work-card work-card-wide">
    <div>
      <div class="work-meta-row">
        <span class="work-num">${escapeHtml(work.num)}</span>
        <span class="work-caption">${escapeHtml(work.category)}</span>
        <span class="work-caption">${escapeHtml(work.status)}</span>
      </div>
      <h3 class="work-title">${escapeHtml(work.name)}</h3>
      <p class="work-tagline">${escapeHtml(work.subtitle)}</p>
      <p class="work-desc">${escapeHtml(work.summary)}</p>
      <div class="work-links">
        ${linksHtml}
      </div>
    </div>
    <div class="wide-stats" aria-label="核心工程治理指标">
      ${statsHtml}
    </div>
  </article>`;
  }

  return `
  <article class="work-card">
    <div>
      <div class="work-meta-row">
        <span class="work-num">${escapeHtml(work.num)}</span>
        <span class="work-caption">${escapeHtml(work.category)}</span>
      </div>
      <h3 class="work-title">${escapeHtml(work.name)}</h3>
      <p class="work-tagline">${escapeHtml(work.subtitle)}</p>
      <p class="work-desc">${escapeHtml(work.summary)}</p>
    </div>
    ${cmdHtml}
    <div class="work-links">
      ${linksHtml}
    </div>
  </article>`;
}

function renderNoteRow(note) {
  return `
  <a class="note-row" href="/notes/${escapeHtml(note.slug)}/" data-note-category="${escapeHtml(note.category)}">
    <time class="note-date" datetime="${escapeHtml(note.date)}">${escapeHtml(note.date)}</time>
    <div class="note-body">
      <h3 class="note-title">${escapeHtml(note.title)}</h3>
      <p class="note-excerpt">${escapeHtml(note.summary)}</p>
    </div>
    <div class="note-side">
      <span class="note-category">${escapeHtml(note.category)}</span>
      <span class="read-time">${note.readingMinutes} min</span>
    </div>
  </a>`;
}

export function renderRakingLightStage(study) {
  const cfg = study?.interactive;
  if (!cfg || cfg.kind !== "raking-light") return "";
  const angle = Number(cfg.defaultAngle) || 24;
  return `
  <figure class="raking-figure" data-raking-light data-default-angle="${angle}">
    <div class="raking-stage" data-raking-stage>
      <canvas
        class="raking-canvas"
        data-raking-canvas
        width="420"
        height="315"
        role="img"
        aria-label="无墨盲压棉纸画布，随光线倾角变化显出纸纹、中缝折痕与压印边界"
      ></canvas>
    </div>
    <div class="raking-controls">
      <label class="raking-label" for="raking-range-${escapeHtml(study.id)}">
        <span>光线倾角</span>
        <span class="mono raking-readout" data-raking-readout>${angle}° · 午后侧光</span>
      </label>
      <input
        id="raking-range-${escapeHtml(study.id)}"
        class="raking-range"
        data-raking-range
        type="range"
        min="8"
        max="78"
        value="${angle}"
        aria-label="调节窗光倾角（8度暮色掠光至78度正午直射）"
      />
      <p class="raking-note" data-raking-note aria-live="polite">
        光线斜着掠过纸面，棉纸纤维与无墨压印的边缘清楚浮现。
      </p>
    </div>
    <figcaption class="ed-figcaption">
      <span>${escapeHtml(cfg.caption || study.title)}</span>
      <i>${escapeHtml(cfg.hint || "水平拨动或调节倾角")}</i>
    </figcaption>
  </figure>`;
}

function renderEditorialMedia(media, loading = "lazy") {
  if (!media) return "";
  if (media.type === "raking-light") {
    return renderRakingLightStage(media.study);
  }
  if (media.type === "diptych") {
    const imgs = media.frames
      .map(
        (frame) => `
        <img
          src="${escapeHtml(frame.src)}"
          width="${frame.width}"
          height="${frame.height}"
          alt="${escapeHtml(frame.alt)}"
          loading="${loading}"
          style="object-position: ${escapeHtml(frame.pos || "50% 20%")};"
        />`,
      )
      .join("");
    return `
      <figure class="ed-figure">
        <div class="ed-media-pair">${imgs}</div>
        <figcaption class="ed-figcaption">
          <span>${escapeHtml(media.caption || "")}</span>
          ${media.note ? `<i>${escapeHtml(media.note)}</i>` : ""}
        </figcaption>
      </figure>`;
  }
  if (media.type === "image") {
    const aspectStyle = media.aspect ? ` style="aspect-ratio: ${escapeHtml(media.aspect)};"` : "";
    return `
      <figure class="ed-figure">
        <div class="ed-media-single"${aspectStyle}>
          <img
            src="${escapeHtml(media.src)}"
            alt="${escapeHtml(media.alt || "")}"
            loading="${loading}"
            style="object-position: ${escapeHtml(media.pos || "50% 35%")};"
          />
        </div>
        <figcaption class="ed-figcaption">
          <span>${escapeHtml(media.caption || "")}</span>
          ${media.note ? `<i>${escapeHtml(media.note)}</i>` : ""}
        </figcaption>
      </figure>`;
  }
  return "";
}

function renderEditorialEntry(entry, { role = "essay", isPinned = false } = {}) {
  if (entry.media?.type === "foliozero-ears") {
    return renderFolioShowcase(entry.media.work, { isCover: role === "cover", isPinned });
  }

  const hasMedia = Boolean(entry.media);
  const headingTag = role === "cover" ? "h2" : "h3";
  const pinHtml = isPinned ? `<em class="ed-pin">置顶</em>` : "";
  const eyebrowText = entry.tag ? `${entry.sectionLabel}　/　${entry.tag}` : entry.sectionLabel;
  const linksHtml = (entry.links || [])
    .map((l) => renderLinkButton({ ...l, primary: false }))
    .join("");

  const classes = [
    "ed-entry",
    role === "cover" ? "ed-cover" : role === "feature" ? "ed-feature" : "ed-essay",
    hasMedia ? "ed-has-media" : "ed-text-only",
  ].join(" ");

  const mediaHtml = hasMedia
    ? renderEditorialMedia(entry.media, role === "cover" ? "eager" : "lazy")
    : "";

  return `
  <article class="${classes}" data-home-kind="${escapeHtml(entry.section)}">
    ${role !== "cover" && hasMedia ? mediaHtml : ""}
    <div class="ed-copy">
      <div class="ed-eyebrow">
        ${pinHtml}
        <span>${escapeHtml(eyebrowText)}</span>
      </div>
      <${headingTag} class="ed-title">
        <a href="${escapeHtml(entry.href)}">${escapeHtml(entry.title)}</a>
      </${headingTag}>
      ${entry.summary ? `<p class="ed-summary">${escapeHtml(entry.summary)}</p>` : ""}
      ${linksHtml ? `<div class="work-links ed-links">${linksHtml}</div>` : ""}
    </div>
    ${role === "cover" && hasMedia ? mediaHtml : ""}
  </article>`;
}

export function renderHomePage({ site, home }) {
  const items = home?.items || [];
  const categories = home?.categories || [];
  const rows = home?.rows || [];
  const pinnedKey = home?.pinnedKey || null;
  const introText = site.home?.intro || site.hero?.headlinePrimary || "";

  const filterBarHtml =
    categories.length >= 2
      ? `<div class="home-filter-bar" role="group" aria-label="按内容分类筛选首页">
          <span class="home-filter-label">筛选</span>
          <div class="home-filter-tabs">
            <button type="button" class="filter-btn" data-home-filter="all" aria-pressed="true">全部</button>
            ${categories
              .map(
                (cat) =>
                  `<button type="button" class="filter-btn" data-home-filter="${escapeHtml(cat.id)}" aria-pressed="false">${escapeHtml(cat.label)}</button>`,
              )
              .join("")}
          </div>
        </div>`
      : "";

  let streamHtml = "";
  if (items.length === 0) {
    streamHtml = `
      <section class="home-empty-card" aria-label="个人名片">
        <p class="home-empty-eyebrow">${escapeHtml(site.locationZh)} · ${escapeHtml(site.handle)}</p>
        <h2 class="home-empty-title">暂时没有摆在首页的条目，名片还在这里。</h2>
        <p class="home-empty-desc">
          欢迎写信交流，也可以读我的长文本自述或直接把站内纯文本资料交给你的 AI。
        </p>
        <div class="work-links">
          <a class="btn btn-primary btn-sm" href="/about/">读关于与自述</a>
          <a class="btn btn-secondary btn-sm" href="mailto:${escapeHtml(site.email)}">${escapeHtml(site.email)}</a>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(site.github)}" target="_blank" rel="noopener noreferrer">GitHub ${EXTERNAL_ARROW}</a>
        </div>
      </section>`;
  } else {
    const lead = items[0];
    const leadHtml = renderEditorialEntry(lead, {
      role: "cover",
      isPinned: Boolean(pinnedKey && lead.key === pinnedKey && items.length > 1),
    });

    const rowsHtml = rows
      .map((row) => {
        if (row.kind === "media-and-stack") {
          const rev = row.reverse ? " ed-row-reverse" : "";
          const featureHtml = renderEditorialEntry(row.feature, { role: "feature" });
          const stackHtml = row.stack
            .map((entry) => renderEditorialEntry(entry, { role: "essay" }))
            .join("");
          return `<section class="ed-row ed-row-mixed${rev}" data-home-row>${featureHtml}<div class="ed-stack">${stackHtml}</div></section>`;
        }
        if (row.kind === "media-pair") {
          const pairHtml = row.items
            .map((entry) => renderEditorialEntry(entry, { role: "feature" }))
            .join("");
          return `<section class="ed-row ed-row-pair" data-home-row>${pairHtml}</section>`;
        }
        if (row.kind === "media-solo") {
          return `<section class="ed-row ed-row-solo" data-home-row>${renderEditorialEntry(row.feature, { role: "feature" })}</section>`;
        }
        const stackHtml = row.stack
          .map((entry) => renderEditorialEntry(entry, { role: "essay" }))
          .join("");
        return `<section class="ed-row ed-row-text" data-home-row><div class="ed-stack ed-stack-wide">${stackHtml}</div></section>`;
      })
      .join("");

    streamHtml = `
      <div class="ed-stream" data-home-stream>
        ${leadHtml}
        ${rowsHtml}
      </div>`;
  }

  return `
  <section class="home-mast" aria-label="作者署名与一句话介绍">
    <h1 class="home-intro">${escapeHtml(introText)}</h1>
    <span class="home-loc">${escapeHtml(site.location)}</span>
  </section>

  ${filterBarHtml}

  ${streamHtml}

  <section class="ai-strip ai-strip-quiet" aria-label="AI 时代双栖阅读入口">
    <div class="ai-strip-copy">
      <span class="ai-strip-kicker">HUMANS & AI</span>
      <h2 class="ai-strip-title">既给人看，也直接交给你的 AI 读</h2>
      <p class="ai-strip-desc">
        全站自动同步导出 <code>/llms.txt</code> 与 <code>/llms-full.txt</code>，结构干净、无登录墙。
      </p>
    </div>
    <div class="ai-strip-actions">
      <button type="button" class="btn btn-primary btn-sm" data-copy-ai>
        ${SPARK_ICON}
        <span data-copy-label>复制给你的 AI 了解我</span>
      </button>
      <a class="btn btn-secondary btn-sm mono" href="/llms-full.txt">/llms-full.txt</a>
    </div>
  </section>
  `;
}

export function renderWorksPage({ works }) {
  const itemsHtml = works
    .map((work) => {
      const principlesHtml = work.principles.map((p) => `<li>${p}</li>`).join("");
      const archHtml = work.architecture.map((a) => `<li>${escapeHtml(a)}</li>`).join("");
      const cmdHtml = work.command
        ? `<div class="work-cmd"><code>${escapeHtml(work.command)}</code><button type="button" class="cmd-copy-btn" data-copy-cmd="${escapeHtml(work.command)}">复制命令</button></div>`
        : "";
      const linksHtml = work.links.map((l) => renderLinkButton(l)).join("");

      return `
      <article class="work-detail-card" id="${escapeHtml(work.id)}">
        <div class="work-detail-top">
          <div>
            <div class="work-meta-row">
              <span class="work-num">${escapeHtml(work.num)}</span>
              <span class="work-caption">${escapeHtml(work.category)}</span>
              <span class="work-caption">${escapeHtml(work.status)}</span>
            </div>
            <h2 class="work-detail-title">${escapeHtml(work.name)}</h2>
            <p class="work-tagline">${escapeHtml(work.subtitle)}</p>
          </div>
          <div class="work-links">${linksHtml}</div>
        </div>

        <p class="work-desc">${escapeHtml(work.story)}</p>
        ${cmdHtml}

        <div class="work-detail-grid">
          <div>
            <h3 class="detail-col-label">关键设计原则</h3>
            <ul class="detail-list">${principlesHtml}</ul>
          </div>
          <div>
            <h3 class="detail-col-label">架构与公开形态</h3>
            <ul class="detail-list">${archHtml}</ul>
          </div>
        </div>
      </article>`;
    })
    .join("");

  const countSpan = String(works.length).padStart(2, "0");
  return `
  <header class="page-header">
    <span class="page-kicker">SELECTED WORKS · 01–${countSpan}</span>
    <h1 class="page-title">精选造物与开源实践</h1>
    <p class="page-desc">
      所有作品均可在公开仓库与在线演示中直接核验。从端侧零像素暗房引擎，到多 AI 终端统一工程规则与实战 Skill，背后都指向同一件事：用克制、可验证的工程底座托起真实体验。
    </p>
  </header>

  <section class="work-detail-list" aria-label="全部精选作品详情">
    ${itemsHtml}
  </section>
  `;
}

export function renderSoundtrack(track) {
  if (!track) return "";
  const title = escapeHtml(track.title);
  const link = `<a class="soundtrack-link" href="${escapeHtml(track.externalUrl)}"
    target="_blank" rel="noopener noreferrer" aria-label="收听《${title}》${escapeHtml(track.externalLabel)}">${escapeHtml(track.externalLabel)} ↗</a>`;
  const meta = `<div class="soundtrack-meta">
      <span><strong>${title}</strong> · ${escapeHtml(track.artist)}</span>
      <span class="soundtrack-note mono" role="status">${escapeHtml(track.note)}</span>
    </div>`;
  if (!track.previewUrl) {
    return `<div class="soundtrack">
      <span class="soundtrack-record" aria-hidden="true"></span>
      ${meta}
      ${link}
    </div>`;
  }
  return `<div class="soundtrack" data-soundtrack>
    <audio preload="none" data-src="${escapeHtml(track.previewUrl)}"></audio>
    <button type="button" class="soundtrack-toggle" aria-label="播放《${title}》"></button>
    <div class="soundtrack-body">
      ${meta}
      <div class="soundtrack-progress">
        <input type="range" min="0" max="30" value="0" aria-label="《${title}》试听进度">
        <span class="mono">0:00 / 0:30</span>
      </div>
    </div>
    ${link}
  </div>`;
}

export function renderWatchingPage({ watching }) {
  const entriesHtml = watching
    .map((entry) => {
      const framesHtml = entry.frames
        .map(
          (frame) => `
          <figure class="watch-frame">
            <button
              type="button"
              class="watch-frame-trigger"
              data-lightbox-src="${escapeHtml(frame.src)}"
              data-lightbox-alt="${escapeHtml(frame.alt)}"
              data-lightbox-caption="${escapeHtml(`${frame.fig} · ${frame.caption}`)}"
              aria-label="查看大图：${escapeHtml(frame.caption)}"
            >
              <img
                src="${escapeHtml(frame.src)}"
                width="${frame.width}"
                height="${frame.height}"
                alt="${escapeHtml(frame.alt)}"
                loading="${entry.num === "01" ? "eager" : "lazy"}"
                style="object-position: ${escapeHtml(frame.pos || "50% 25%")};"
              />
            </button>
            <figcaption class="watch-caption">
              <span class="watch-fig">${escapeHtml(frame.fig)}</span>
              <span class="watch-cap-text">${escapeHtml(frame.caption)}</span>
              <span class="watch-cap-note">${escapeHtml(frame.note)}</span>
            </figcaption>
          </figure>`,
        )
        .join("");

      const paragraphsHtml = entry.paragraphs
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join("");

      return `
      <article class="watch-entry" id="${escapeHtml(entry.id)}">
        <header class="watch-entry-head">
          <div class="work-meta-row">
            <span class="work-num">${escapeHtml(entry.num)}</span>
            <span class="work-caption">${escapeHtml(entry.meta)}</span>
            <span class="work-caption mono">${escapeHtml(entry.year)}</span>
          </div>
          <h2 class="watch-entry-title">${escapeHtml(entry.title).replace(/《[^》]+》/g, (m) => `<span class="nowrap">${m}</span>`)}</h2>
          <p class="watch-entry-sub">${escapeHtml(entry.subtitle)}</p>
        </header>

        <div class="watch-frames watch-frames-${escapeHtml(entry.layout)}">
          ${framesHtml}
        </div>

        ${renderSoundtrack(entry.soundtrack)}
        <div class="watch-essay">
          ${paragraphsHtml}
        </div>
      </article>`;
    })
    .join("");

  const countSpan = String(watching.length).padStart(2, "0");
  return `
  <header class="page-header">
    <span class="page-kicker">SCREEN & WATCHING · 01–${countSpan}</span>
    <h1 class="page-title">观影与荧幕手记</h1>
    <p class="page-desc">
      不写打分影评，也不追热搜榜单。只是把最近在屏幕前停下来多看两眼的舞台、角色和旧片镜头存成一页接触印样，顺手记下当时真实的感受。
    </p>
  </header>

  <section class="watch-list" aria-label="观影与荧幕手记列表">
    ${entriesHtml}
  </section>

  <dialog class="lightbox" id="watch-lightbox" aria-label="剧照大图预览">
    <div class="lightbox-inner">
      <div class="lightbox-bar">
        <span class="lightbox-caption" id="lightbox-caption"></span>
        <button type="button" class="lightbox-close" id="lightbox-close" aria-label="关闭预览">关闭 · ESC</button>
      </div>
      <div class="lightbox-stage" id="lightbox-stage"></div>
    </div>
  </dialog>
  `;
}

export function renderCollectionPage({ collection = [] }) {
  const entriesHtml = collection
    .map((item) => {
      const paragraphsHtml = (item.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
      const linksHtml = (item.links || []).map((l) => renderLinkButton(l)).join("");
      const creatorHtml = item.creatorUrl
        ? `<a class="collection-creator-link" href="${escapeHtml(item.creatorUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.creator)}${item.creatorHandle ? ` (${escapeHtml(item.creatorHandle)})` : ""}</a>`
        : escapeHtml(item.creator);

      return `
      <article class="collection-entry" id="${escapeHtml(item.id)}">
        <header class="collection-entry-head">
          <div class="work-meta-row">
            <span class="work-num">${escapeHtml(item.num)}</span>
            <span class="work-caption">原作：${creatorHtml}</span>
            <span class="work-caption">${escapeHtml(item.medium)}</span>
            <span class="work-caption mono">${escapeHtml(item.year)}</span>
          </div>
          <h2 class="collection-entry-title">${escapeHtml(item.headline)}</h2>
          <p class="collection-entry-sub">${escapeHtml(item.title)}</p>
        </header>
        <div class="collection-essay">
          ${paragraphsHtml}
        </div>
        <div class="work-links collection-entry-links">
          ${linksHtml}
        </div>
      </article>`;
    })
    .join("");

  return `
  <header class="page-header">
    <span class="page-kicker">COLLECTION · DIGITAL CRAFT</span>
    <h1 class="page-title">优秀数字作品收藏</h1>
    <p class="page-desc">
      顺手留存一些在细节、手感或克制上让我停下来多看两眼的数字作品，附上原作入口。
    </p>
  </header>

  <section class="collection-detail-list" aria-label="数字作品收藏列表">
    ${entriesHtml}
  </section>
  `;
}

export function renderStudiesPage({ studies = [] }) {
  const entriesHtml = studies
    .map((study, idx) => {
      const num = study.num || String(idx + 1).padStart(2, "0");
      const paragraphsHtml = (study.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
      const mediaHtml =
        study.interactive?.kind === "raking-light"
          ? `<div class="study-interactive-wrap">${renderRakingLightStage(study)}</div>`
          : study.image
            ? `<figure class="study-figure">
                <img src="${escapeHtml(study.image)}" alt="${escapeHtml(study.imageAlt || study.title)}" />
                ${
                  study.imageCaption
                    ? `<figcaption class="ed-figcaption"><span>${escapeHtml(study.imageCaption)}</span>${study.year ? `<i>${escapeHtml(study.year)}</i>` : ""}</figcaption>`
                    : ""
                }
              </figure>`
            : "";
      const linksHtml = (study.links || []).map((l) => renderLinkButton(l)).join("");

      return `
      <article class="study-entry" id="${escapeHtml(study.id)}">
        <header class="collection-entry-head">
          <div class="work-meta-row">
            <span class="work-num">${escapeHtml(num)}</span>
            ${study.medium ? `<span class="work-caption">${escapeHtml(study.medium)}</span>` : ""}
            ${study.year ? `<span class="work-caption mono">${escapeHtml(study.year)}</span>` : ""}
          </div>
          <h2 class="collection-entry-title">${escapeHtml(study.headline || study.title)}</h2>
          ${study.subtitle ? `<p class="collection-entry-sub">${escapeHtml(study.subtitle)}</p>` : ""}
        </header>
        ${mediaHtml}
        ${paragraphsHtml ? `<div class="collection-essay">${paragraphsHtml}</div>` : study.summary ? `<div class="collection-essay"><p>${escapeHtml(study.summary)}</p></div>` : ""}
        ${linksHtml ? `<div class="work-links collection-entry-links">${linksHtml}</div>` : ""}
      </article>`;
    })
    .join("");

  return `
  <header class="page-header">
    <span class="page-kicker">STUDIES · SMALL EXPERIMENTS</span>
    <h1 class="page-title">数字习作与摄影</h1>
    <p class="page-desc">
      一些关于光线、纸张与界面的小习作，和随手留下的画面。
    </p>
  </header>

  <section class="study-detail-list" aria-label="习作列表">
    ${entriesHtml}
  </section>
  `;
}

export function renderNotesPage({ notes }) {
  const categories = ["全部", ...new Set(notes.map((n) => n.category))];
  const filtersHtml = categories
    .map((cat, idx) => {
      const value = idx === 0 ? "all" : cat;
      const pressed = idx === 0 ? "true" : "false";
      return `<button type="button" class="filter-btn" data-filter-tag="${escapeHtml(value)}" aria-pressed="${pressed}">${escapeHtml(cat)}</button>`;
    })
    .join("");

  const rowsHtml = notes.map(renderNoteRow).join("");

  return `
  <header class="page-header">
    <span class="page-kicker">NOTES & CRAFT LOG · MARKDOWN SOURCE</span>
    <h1 class="page-title">思考与造物日志</h1>
    <p class="page-desc">
      由本地 Markdown 驱动的公开长文与短记。每篇文章都同时发布静态阅读页与纯净 <code>.md</code> 原文镜像，方便人类慢慢读，也方便直接丢给 AI 阅读分析。
    </p>
  </header>

  <section class="section-block">
    <div class="filter-bar" role="group" aria-label="按分类筛选文章">
      ${filtersHtml}
    </div>
    <div class="notes-list">
      ${rowsHtml}
    </div>
  </section>

  <section class="ai-strip">
    <div class="ai-strip-copy">
      <span class="ai-strip-kicker">RAW MARKDOWN & RSS</span>
      <h2 class="ai-strip-title">更习惯纯文本或订阅阅读？</h2>
      <p class="ai-strip-desc">
        全部文章原文已自动汇总至 <code>/llms-full.txt</code>，同时提供标准 <code>/rss.xml</code> 订阅源。
      </p>
    </div>
    <div class="ai-strip-actions">
      <a class="btn btn-secondary btn-sm mono" href="/llms-full.txt">/llms-full.txt</a>
      <a class="btn btn-secondary btn-sm mono" href="/rss.xml">/rss.xml</a>
    </div>
  </section>
  `;
}

export function renderArticlePage({ site, note, prevNote, nextNote }) {
  const mdUrl = `/notes/${note.slug}.md`;
  const fullMdUrl = `${site.siteUrl}${mdUrl}`;
  const articleCopyPrompt = [
    `请阅读 zjh 的这篇文章并帮我提炼核心观点与工程启示：`,
    `- 标题：${note.title}`,
    `- 网页版：${site.siteUrl}/notes/${note.slug}/`,
    `- 纯净 Markdown 原文：${fullMdUrl}`,
    `- 摘要：${note.summary}`,
  ].join("\n");

  const tagsHtml = (note.tags || [])
    .map((t) => `<span>${escapeHtml(t)}</span>`)
    .join("");

  const pagerHtml =
    prevNote || nextNote
      ? `
      <nav class="article-pager" aria-label="相邻文章导航">
        ${
          prevNote
            ? `<a class="pager-card" href="/notes/${escapeHtml(prevNote.slug)}/">
                <span class="pager-label">← 较新一篇</span>
                <span class="pager-title">${escapeHtml(prevNote.title)}</span>
              </a>`
            : `<div></div>`
        }
        ${
          nextNote
            ? `<a class="pager-card" href="/notes/${escapeHtml(nextNote.slug)}/">
                <span class="pager-label">较早一篇 →</span>
                <span class="pager-title">${escapeHtml(nextNote.title)}</span>
              </a>`
            : `<div></div>`
        }
      </nav>`
      : "";

  return `
  <article class="article-wrap">
    <div class="article-nav-top">
      <a class="back-link" href="/notes/">← 返回全部日志</a>
      <a class="btn btn-ghost btn-sm mono" href="${escapeHtml(mdUrl)}">
        ${MD_ICON}
        <span>查看 Markdown 原文</span>
      </a>
    </div>

    <header class="article-header">
      <div class="article-meta">
        <time datetime="${escapeHtml(note.date)}">${escapeHtml(note.date)}</time>
        <span>·</span>
        <span>${escapeHtml(note.category)}</span>
        <span>·</span>
        <span>约 ${note.readingMinutes} 分钟阅读</span>
      </div>
      <h1 class="article-title">${escapeHtml(note.title).replace(/^(.{8,}?)：/, "$1：<br>")}</h1>
      <p class="article-summary">${escapeHtml(note.summary)}</p>
      <div class="article-tags">${tagsHtml}</div>
    </header>

    <div class="prose">
      ${note.html}
    </div>

    <aside class="article-md-bar" aria-label="纯文本与 AI 阅读工具栏">
      <span>这篇文章提供零 HTML 噪音的 Markdown 原文镜像，适合直接投喂给 AI。</span>
      <div class="article-md-actions">
        <a class="btn btn-secondary btn-sm mono" href="${escapeHtml(mdUrl)}">
          ${MD_ICON}
          <span>${escapeHtml(note.slug)}.md</span>
        </a>
        <button
          type="button"
          class="btn btn-primary btn-sm"
          data-copy-ai
          data-copy-text="${escapeHtml(articleCopyPrompt)}"
        >
          ${SPARK_ICON}
          <span data-copy-label>复制给 AI 阅读</span>
        </button>
      </div>
    </aside>

    ${pagerHtml}
  </article>
  `;
}

export function renderAboutPage({ site }) {
  const bioHtml = site.about.longBio.map((p) => `<p>${renderInline(p)}</p>`).join("");

  const tasteHtml = site.about.tasteGroups
    .map((group) => {
      const items = group.items
        .map(
          (item) =>
            `<li><strong>${escapeHtml(item.name)}：</strong>${escapeHtml(item.detail)}</li>`,
        )
        .join("");
      return `
      <section class="taste-card">
        <h3>${escapeHtml(group.title)}</h3>
        <ul class="taste-list">${items}</ul>
      </section>`;
    })
    .join("");

  const openToHtml = site.about.openTo
    .map(
      (item) => `
      <div class="taste-card">
        <h3>${escapeHtml(item.topic)}</h3>
        <p class="work-desc">${escapeHtml(item.desc)}</p>
      </div>`,
    )
    .join("");

  return `
  <header class="page-header">
    <span class="page-kicker">ABOUT · LONG-FORM SELF-INTRODUCTION</span>
    <h1 class="page-title">关于 zjh</h1>
    <p class="page-desc">${escapeHtml(site.about.lead)}</p>
  </header>

  <section class="section-block about-bio" aria-labelledby="bio-heading">
    <div class="section-head">
      <div class="section-title-group">
        <span class="section-index">01</span>
        <h2 class="section-title" id="bio-heading">长文本自我介绍</h2>
        <span class="section-meta">${escapeHtml(site.locationZh)}</span>
      </div>
    </div>
    <div class="prose">
      ${bioHtml}
    </div>
  </section>

  <section class="section-block" aria-labelledby="taste-heading">
    <div class="section-head">
      <div class="section-title-group">
        <span class="section-index">02</span>
        <h2 class="section-title" id="taste-heading">品味与工作流清单</h2>
        <span class="section-meta">USES & TASTE</span>
      </div>
    </div>
    <div class="about-grid">
      ${tasteHtml}
    </div>
  </section>

  <section class="section-block open-topics" aria-labelledby="open-heading">
    <div class="section-head">
      <div class="section-title-group">
        <span class="section-index">03</span>
        <h2 class="section-title" id="open-heading">合作与交流意愿</h2>
        <span class="section-meta">OPEN TO</span>
      </div>
    </div>
    <div class="about-grid">
      ${openToHtml}
    </div>
  </section>

  <section class="ai-strip" aria-label="联系方式与 AI 速读名片">
    <div class="ai-strip-copy">
      <span class="ai-strip-kicker">CONTACT & AI HANDOFF</span>
      <h2 class="ai-strip-title">欢迎写信交流，或让你的 AI 先读完我的全部公开资料</h2>
      <p class="ai-strip-desc">
        公开邮箱 <strong>${escapeHtml(site.email)}</strong> · GitHub <strong>@mzhujihui</strong> · 坐标杭州。
      </p>
    </div>
    <div class="ai-strip-actions">
      <a class="btn btn-primary btn-sm" href="mailto:${escapeHtml(site.email)}">发邮件联系</a>
      <a class="btn btn-secondary btn-sm" href="${escapeHtml(site.github)}" target="_blank" rel="noopener noreferrer">
        GitHub ${EXTERNAL_ARROW}
      </a>
      <button type="button" class="btn btn-ghost btn-sm" data-copy-ai>
        ${SPARK_ICON}
        <span data-copy-label>复制给你的 AI</span>
      </button>
    </div>
  </section>
  `;
}
