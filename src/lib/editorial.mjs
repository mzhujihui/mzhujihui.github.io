/**
 * Single source of truth for site content visibility, canonical navigation order,
 * homepage mixed editorial curation, and content-driven layout rows.
 */

export const SECTION_DEFS = Object.freeze([
  { id: "works", label: "作品", href: "/works/" },
  { id: "watching", label: "观影", href: "/watching/" },
  { id: "collection", label: "收藏", href: "/collection/" },
  { id: "notes", label: "日志", href: "/notes/" },
  { id: "studies", label: "习作", href: "/studies/" },
]);

export function isVisible(item) {
  return Boolean(item) && item.hidden !== true;
}

export function isHomeVisible(item) {
  return isVisible(item) && item.home !== false;
}

export function makeItemKey(section, item) {
  const id = item.id || item.slug;
  return `${section}:${id}`;
}

function normalizeWorkEntry(work) {
  const hasShowcase = work.homeShowcase?.kind === "foliozero-ears";
  const hasPhoto = Boolean(work.homeImage);
  const links = hasShowcase
    ? work.homeShowcase.links || work.links || []
    : [
        ...(work.links || []).slice(0, 1),
        { label: "作品详情", href: `/works/#${work.id}`, external: false },
      ];
  return {
    key: makeItemKey("works", work),
    id: work.id,
    section: "works",
    sectionLabel: "作品",
    tag: work.homeTag || work.category?.split(" · ")[0] || "作品",
    title: hasShowcase ? work.homeShowcase.title : work.name,
    subtitle: hasShowcase ? work.name : work.subtitle,
    summary: hasShowcase ? work.homeShowcase.observation : work.homeExcerpt || work.summary,
    href: `/works/#${work.id}`,
    links,
    media: hasShowcase
      ? { type: "foliozero-ears", work }
      : hasPhoto
        ? {
            type: "image",
            src: work.homeImage,
            alt: work.homeImageAlt || work.name,
            caption: work.homeImageCaption || work.name,
            note: work.homeImageNote || "",
            pos: work.homeImagePos || "50% 50%",
          }
        : null,
    pin: work.pin === true,
    homeOrder: typeof work.homeOrder === "number" ? work.homeOrder : null,
    raw: work,
  };
}

function normalizeWatchingEntry(item) {
  const frames = Array.isArray(item.frames) ? item.frames : [];
  let media = null;
  if (item.layout === "diptych-portrait" && frames.length >= 2) {
    media = {
      type: "diptych",
      frames: frames.slice(0, 2),
      caption: item.homeCaption || item.shortTitle || item.title,
      note: item.year || "",
    };
  } else if (item.homeImage || frames[0]?.src) {
    const first = frames[0];
    media = {
      type: "image",
      src: item.homeImage || first.src,
      alt: item.homeImageAlt || first?.alt || item.title,
      caption: first?.caption || item.shortTitle || item.title,
      note: item.year || "",
      pos: item.homeImagePos || first?.pos || "50% 25%",
      aspect: "16 / 10",
    };
  }

  return {
    key: makeItemKey("watching", item),
    id: item.id,
    section: "watching",
    sectionLabel: "观影",
    tag: item.shortTitle || item.category || "观影",
    title: item.homeTitle || item.title,
    subtitle: item.subtitle || "",
    summary: item.homeExcerpt || item.paragraphs?.[0] || "",
    href: `/watching/#${item.id}`,
    links: [{ label: "读观影手记", href: `/watching/#${item.id}`, external: false }],
    media,
    pin: item.pin === true,
    homeOrder: typeof item.homeOrder === "number" ? item.homeOrder : null,
    raw: item,
  };
}

function normalizeCollectionEntry(item) {
  const links = [
    ...(item.links || []).slice(0, 2),
    { label: "收藏细读", href: `/collection/#${item.id}`, external: false },
  ];
  return {
    key: makeItemKey("collection", item),
    id: item.id,
    section: "collection",
    sectionLabel: "收藏",
    tag: `原作 · ${item.creator}`,
    title: item.headline || item.title,
    subtitle: item.title,
    summary: item.summary || item.paragraphs?.[0] || "",
    href: `/collection/#${item.id}`,
    links,
    media: null,
    pin: item.pin === true,
    homeOrder: typeof item.homeOrder === "number" ? item.homeOrder : null,
    raw: item,
  };
}

function normalizeNoteEntry(note) {
  const media = note.image
    ? {
        type: "image",
        src: note.image,
        alt: note.imageAlt || note.title,
        caption: note.imageCaption || note.title,
        note: note.date || "",
        pos: note.imagePos || "50% 50%",
      }
    : null;

  return {
    key: makeItemKey("notes", note),
    id: note.slug,
    section: "notes",
    sectionLabel: "日志",
    tag: note.category || "短记",
    title: note.title,
    subtitle: note.date ? `${note.date} · 约 ${note.readingMinutes} 分钟` : "",
    summary: note.summary || "",
    href: `/notes/${note.slug}/`,
    links: [
      { label: "读全文", href: `/notes/${note.slug}/`, external: false },
      { label: "Markdown", href: `/notes/${note.slug}.md`, external: false },
    ],
    media,
    pin: note.pin === true,
    homeOrder: typeof note.homeOrder === "number" ? note.homeOrder : null,
    raw: note,
  };
}

function normalizeStudyEntry(study) {
  let media = null;
  if (study.interactive?.kind) {
    media = { type: study.interactive.kind, study };
  } else if (study.image) {
    media = {
      type: "image",
      src: study.image,
      alt: study.imageAlt || study.title,
      caption: study.imageCaption || study.title,
      note: study.year || study.medium || "",
      pos: study.imagePos || "50% 50%",
      aspect: study.imageAspect || "4 / 3",
    };
  }

  return {
    key: makeItemKey("studies", study),
    id: study.id,
    section: "studies",
    sectionLabel: "习作",
    tag: study.medium || "习作",
    title: study.headline || study.title,
    subtitle: study.subtitle || study.title,
    summary: study.summary || "",
    href: `/studies/#${study.id}`,
    links: [
      ...(study.links || []),
      { label: "独立习作页", href: `/studies/#${study.id}`, external: false },
    ],
    media,
    pin: study.pin === true,
    homeOrder: typeof study.homeOrder === "number" ? study.homeOrder : null,
    raw: study,
  };
}

function buildActiveInternalHrefChecker(active) {
  const activeNoteSlugs = new Set(active.notes.map((n) => n.slug));
  const activeSections = new Set(
    SECTION_DEFS.filter((def) => active[def.id].length > 0).map((def) => def.id),
  );

  return function isActiveHref(href) {
    if (!href || typeof href !== "string") return false;
    if (/^(https?:\/\/|mailto:|#)/i.test(href)) return true;
    const clean = href.split("#")[0].split("?")[0];
    if (clean === "/" || clean === "/about/" || clean === "/llms.txt" || clean === "/llms-full.txt" || clean === "/rss.xml") {
      return true;
    }
    const noteMatch = clean.match(/^\/notes\/([^/]+?)(?:\.md|\/)?$/);
    if (noteMatch) {
      return activeNoteSlugs.has(noteMatch[1]);
    }
    const sectionMatch = clean.match(/^\/(works|watching|collection|notes|studies)\/?$/);
    if (sectionMatch) {
      return activeSections.has(sectionMatch[1]);
    }
    return true;
  };
}

function pruneLinks(links, isActiveHref) {
  if (!Array.isArray(links)) return links;
  return links.filter((link) => link && isActiveHref(link.href));
}

/**
 * Resolve active site content, dynamic nav, and curated homepage editorial stream.
 * Guarantees canonical category order that never shifts when pinned items change.
 */
export function resolveEditorialSite({
  site,
  works = [],
  watching = [],
  collection = [],
  notes = [],
  studies = [],
}) {
  const rawActive = {
    works: works.filter(isVisible),
    watching: watching.filter(isVisible),
    collection: collection.filter(isVisible),
    notes: notes.filter(isVisible),
    studies: studies.filter(isVisible),
  };

  const isActiveHref = buildActiveInternalHrefChecker(rawActive);

  // Prune cross-item internal links pointing to hidden/removed notes or empty sections
  const active = {
    ...rawActive,
    works: rawActive.works.map((work) => ({
      ...work,
      links: pruneLinks(work.links, isActiveHref),
      ...(work.homeShowcase
        ? {
            homeShowcase: {
              ...work.homeShowcase,
              links: pruneLinks(work.homeShowcase.links, isActiveHref),
            },
          }
        : {}),
    })),
    collection: rawActive.collection.map((item) => ({
      ...item,
      links: pruneLinks(item.links, isActiveHref),
    })),
    studies: rawActive.studies.map((study) => ({
      ...study,
      links: pruneLinks(study.links, isActiveHref),
    })),
  };

  // Canonical nav: always Home, then active non-empty sections in fixed order, then About
  const navItems = [
    { id: "home", label: "首页", href: "/" },
    ...SECTION_DEFS.filter((def) => active[def.id].length > 0),
    { id: "about", label: "关于", href: "/about/" },
  ];

  // Collect homepage-eligible entries across all sources in canonical source order
  const pool = [
    ...active.works.filter(isHomeVisible).map(normalizeWorkEntry),
    ...active.watching.filter(isHomeVisible).map(normalizeWatchingEntry),
    ...active.collection.filter(isHomeVisible).map(normalizeCollectionEntry),
    ...active.notes.filter(isHomeVisible).map(normalizeNoteEntry),
    ...active.studies.filter(isHomeVisible).map(normalizeStudyEntry),
  ];

  const orderList = Array.isArray(site?.home?.order) ? site.home.order : [];
  const orderMap = new Map(orderList.map((key, idx) => [key, idx]));

  // Sort deterministically:
  // 1) Explicit numeric homeOrder (lower first)
  // 2) Explicit SITE.home.order list
  // 3) Newly added / uncurated items keep their natural source order
  const ordered = pool
    .map((entry, idx) => ({ entry, idx }))
    .sort((a, b) => {
      const aNum = a.entry.homeOrder;
      const bNum = b.entry.homeOrder;
      if (aNum !== null || bNum !== null) {
        if (aNum === null) return 1;
        if (bNum === null) return -1;
        if (aNum !== bNum) return aNum - bNum;
      }
      const aOrd = orderMap.has(a.entry.key) ? orderMap.get(a.entry.key) : Infinity;
      const bOrd = orderMap.has(b.entry.key) ? orderMap.get(b.entry.key) : Infinity;
      if (aOrd !== bOrd) return aOrd - bOrd;
      return a.idx - b.idx;
    })
    .map((x) => x.entry);

  // Determine pinned item:
  // Item-level `pin: true` wins first, else `site.home.pinned`, else first item naturally leads
  let pinnedKey = null;
  const itemPinned = ordered.find((e) => e.pin);
  if (itemPinned) {
    pinnedKey = itemPinned.key;
  } else if (site?.home?.pinned && ordered.some((e) => e.key === site.home.pinned)) {
    pinnedKey = site.home.pinned;
  }

  const stream = ordered.slice();
  if (pinnedKey) {
    const pinIdx = stream.findIndex((e) => e.key === pinnedKey);
    if (pinIdx > 0) {
      stream.unshift(stream.splice(pinIdx, 1)[0]);
    }
  }

  // Homepage category tabs strictly follow SECTION_DEFS canonical order (never jumps on pin!)
  const presentSections = new Set(stream.map((e) => e.section));
  const homeCategories = SECTION_DEFS.filter((def) => presentSections.has(def.id));

  return {
    active,
    navItems,
    home: {
      pinnedKey,
      items: stream,
      categories: homeCategories,
      rows: buildEditorialRows(stream),
    },
  };
}

/**
 * Group non-cover homepage entries into balanced editorial rows based on whether
 * each entry carries visual/interactive media or is text-only.
 */
export function buildEditorialRows(stream) {
  if (!stream || stream.length <= 1) return [];
  const rest = stream.slice(1);
  const rows = [];
  let flip = false;

  while (rest.length > 0) {
    const first = rest[0];
    if (first.media) {
      const leadVisual = rest.shift();
      if (rest.length > 0 && rest[0].media) {
        rows.push({ kind: "media-pair", items: [leadVisual, rest.shift()], reverse: false });
      } else if (rest.length > 0 && !rest[0].media) {
        const stack = [];
        let budget = 420;
        while (rest.length > 0 && !rest[0].media && stack.length < 3) {
          const next = rest[0];
          const weight = 90 + Math.ceil((next.title.length || 12) / 14) * 32 + Math.ceil((next.summary.length || 40) / 30) * 26;
          if (stack.length > 0 && budget < weight * 0.65) break;
          stack.push(rest.shift());
          budget -= weight;
        }
        rows.push({ kind: "media-and-stack", feature: leadVisual, stack, reverse: flip });
        flip = !flip;
      } else {
        rows.push({ kind: "media-solo", feature: leadVisual, reverse: false });
      }
    } else {
      const stack = [];
      while (rest.length > 0 && !rest[0].media && stack.length < 4) {
        stack.push(rest.shift());
      }
      rows.push({ kind: "text-stack", stack, reverse: false });
    }
  }

  return rows;
}
