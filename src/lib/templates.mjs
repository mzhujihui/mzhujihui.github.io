import { escapeHtml, renderInline } from "./markdown.mjs";

const NAV_ITEMS = [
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
  works,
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

  const navHtml = NAV_ITEMS.map((item) => {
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
          <a class="tool" href="/llms.txt" title="面向 AI 助手的站内结构化速读索引">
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

export function renderFolioShowcase(work) {
  const sc = work?.homeShowcase;
  if (!sc || sc.kind !== "foliozero-ears") return "";
  const linksHtml = (sc.links || work.links || [])
    .map((l) => renderLinkButton({ ...l, primary: false }))
    .join("");

  return `
  <article class="folio-showcase" data-folio-ears aria-labelledby="folio-showcase-title">
    <div class="folio-copy">
      <div class="work-meta-row">
        <span class="work-num">${escapeHtml(work.num)}</span>
        <span class="work-caption">${escapeHtml(sc.eyebrow)}</span>
      </div>
      <h3 class="folio-title-heading" id="folio-showcase-title">${escapeHtml(sc.title)}</h3>
      <p class="folio-observation">${escapeHtml(sc.observation)}</p>

      <div class="folio-controls">
        <div class="folio-mode-group" role="group" aria-label="对比两种避让范围">
          <button type="button" class="folio-mode-btn" data-folio-mode="eyes" aria-pressed="false">只避开眼睛</button>
          <button type="button" class="folio-mode-btn" data-folio-mode="ears" aria-pressed="true">连耳朵也留出来</button>
        </div>
        <p class="folio-status" data-folio-status aria-live="polite">
          标题已落在飞起的双耳上方。试着把它拖向小狗的脸，或轻点照片任意位置。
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

export function renderHomePage({ site, works, notes, watching = [], collection = [] }) {
  const nowItemsHtml = site.now.items
    .map(
      (item) => `
      <li class="now-item">
        <span class="now-item-title">
          <span class="now-item-num">${escapeHtml(item.num)}</span>
          <span>${escapeHtml(item.title)}</span>
        </span>
        <p class="now-item-desc">${escapeHtml(item.desc)}</p>
      </li>`,
    )
    .join("");

  const worksHtml = works
    .map((w) => (w.featured ? renderFeaturedWorkCard(w) : renderSecondaryWorkCard(w)))
    .join("");

  const notesHtml = notes.map(renderNoteRow).join("");

  const screenHtml = watching
    .map(
      (item) => `
      <a class="screen-card" href="/watching/#${escapeHtml(item.id)}">
        <figure class="screen-thumb">
          <img
            src="${escapeHtml(item.homeImage)}"
            alt="${escapeHtml(item.homeImageAlt)}"
            loading="lazy"
            style="object-position: ${escapeHtml(item.homeImagePos || "50% 25%")};"
          />
        </figure>
        <div class="screen-meta">
          <span class="work-num">${escapeHtml(item.num)}</span>
          <span>${escapeHtml(item.category)}</span>
          <span class="mono">${escapeHtml(item.year)}</span>
        </div>
        <h3 class="screen-title">${escapeHtml(item.shortTitle)}</h3>
        <p class="screen-excerpt">${escapeHtml(item.homeExcerpt)}</p>
      </a>`,
    )
    .join("");

  const collectionHtml = collection
    .map((item) => {
      const linksHtml = [
        ...(item.links || []).map((l) => renderLinkButton({ ...l, primary: false })),
        renderLinkButton({ label: "收藏细读", href: `/collection/#${item.id}`, external: false }),
      ].join("");

      return `
      <article class="collection-card">
        <div class="work-meta-row">
          <span class="work-num">${escapeHtml(item.num)}</span>
          <span class="work-caption">原作 · ${escapeHtml(item.creator)}</span>
          <span class="work-caption">${escapeHtml(item.medium)}</span>
          <span class="work-caption mono">${escapeHtml(item.year)}</span>
        </div>
        <h3 class="collection-title">${escapeHtml(item.headline)}</h3>
        <p class="collection-sub">${escapeHtml(item.title)}</p>
        <p class="collection-summary">${escapeHtml(item.summary)}</p>
        <div class="work-links">${linksHtml}</div>
      </article>`;
    })
    .join("");

  return `
  <section class="hero" aria-label="个人定位与导语">
    <div class="hero-kicker">
      <span class="kicker-dot" aria-hidden="true"></span>
      <span>${escapeHtml(site.hero.kicker)}</span>
    </div>
    <h1 class="hero-title">
      ${escapeHtml(site.hero.headlinePrimary)}
      <span class="hero-title-serif">${escapeHtml(site.hero.headlineSecondary).replace("AI", "<i>AI</i>")}</span>
    </h1>
    <figure class="print">
      <img src="/assets/west-lake.svg" width="480" height="480" alt="层叠远山与湖面上的一叶小舟" />
      <figcaption><span>Fig. 01</span> 西湖 · 杭州 <span>West Lake</span></figcaption>
    </figure>
    <p class="hero-lead">${site.hero.lead}</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="${escapeHtml(site.foliozeroDemo)}" target="_blank" rel="noopener noreferrer">
        体验零印 Demo ${EXTERNAL_ARROW}
      </a>
      <a class="btn btn-secondary" href="/about/">读长文本自述</a>
      <button type="button" class="btn btn-ghost" data-copy-ai>
        ${SPARK_ICON}
        <span data-copy-label>复制给你的 AI 了解我</span>
      </button>
    </div>
  </section>

  <section class="section-block" aria-labelledby="now-heading">
    <div class="section-head">
      <div class="section-title-group">
        <span class="section-index">01</span>
        <h2 class="section-title" id="now-heading">此刻在做</h2>
        <span class="section-meta">NOW</span>
      </div>
      <a class="section-more" href="/about/">自述与品味 →</a>
    </div>

    <div class="now-panel">
      <div class="now-aside">
        <div class="now-date">${escapeHtml(site.now.date)}</div>
        <p class="now-caption">${escapeHtml(site.now.caption)}</p>
      </div>
      <ul class="now-list">
        ${nowItemsHtml}
      </ul>
    </div>
  </section>

  <section class="section-block" aria-labelledby="works-heading">
    <div class="section-head">
      <div class="section-title-group">
        <span class="section-index">02</span>
        <h2 class="section-title" id="works-heading">精选造物</h2>
        <span class="section-meta">SELECTED WORKS</span>
      </div>
      <a class="section-more" href="/works/">全部作品 →</a>
    </div>

    <div class="works-grid">
      ${worksHtml}
    </div>
  </section>

  <section class="section-block" aria-labelledby="notes-heading">
    <div class="section-head">
      <div class="section-title-group">
        <span class="section-index">03</span>
        <h2 class="section-title" id="notes-heading">思考与短记</h2>
        <span class="section-meta">NOTES</span>
      </div>
      <a class="section-more" href="/notes/">全部日志 →</a>
    </div>

    <div class="notes-list">
      ${notesHtml}
    </div>
  </section>

  <section class="section-block" aria-labelledby="screen-heading">
    <div class="section-head">
      <div class="section-title-group">
        <span class="section-index">04</span>
        <h2 class="section-title" id="screen-heading">近期观影</h2>
        <span class="section-meta">SCREEN</span>
      </div>
      <a class="section-more" href="/watching/">全部观影 →</a>
    </div>

    <div class="screen-grid">
      ${screenHtml}
    </div>
  </section>

  ${
    collection.length
      ? `<section class="section-block" aria-labelledby="collection-heading">
    <div class="section-head">
      <div class="section-title-group">
        <span class="section-index">05</span>
        <h2 class="section-title" id="collection-heading">数字作品收藏</h2>
        <span class="section-meta">COLLECTION</span>
      </div>
      <a class="section-more" href="/collection/">全部收藏 →</a>
    </div>

    <div class="collection-list">
      ${collectionHtml}
    </div>
  </section>`
      : ""
  }

  <section class="ai-strip" aria-label="AI 时代双栖阅读入口">
    <div class="ai-strip-copy">
      <span class="ai-strip-kicker">AI READING</span>
      <h2 class="ai-strip-title">既给人看，也直接交给你的 AI 读</h2>
      <p class="ai-strip-desc">
        全站内容在构建时自动导出为标准 <code>/llms.txt</code> 与包含所有作品与文章全文的 <code>/llms-full.txt</code>，无需爬虫清洗，也没有在线聊天框噪音。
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

  return `
  <header class="page-header">
    <span class="page-kicker">SELECTED WORKS · 01–04</span>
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

  return `
  <header class="page-header">
    <span class="page-kicker">SCREEN & WATCHING · 01–03</span>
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
      顺手记下那些在细节、克制或手感上让我多停几秒的他人作品。只写具体观察，明确署名并直连原作，不搬运他人素材。
    </p>
  </header>

  <section class="collection-detail-list" aria-label="数字作品收藏列表">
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
