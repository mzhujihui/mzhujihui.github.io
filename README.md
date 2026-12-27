# zjh — 个人空间与 AI 时代独立站

> 线上地址（部署后）：`https://mzhujihui.github.io/`
> 与产品站零印 `https://mzhujihui.github.io/foliozero/` 同域联动，延续纸感浅色与暗房深色、暖灰墨色与铜色细线排版。

## 设计理念

- **内容决定首页，长期自由增删**：首页不再把某一题材写死在页面骨架里，而是直接从现有内容源自然混排（作品、观影、收藏、日志、习作与摄影），按每条内容是否有图文或互动自动决定版面。
- **既给人看，也专门给 AI 读**：每次构建自动基于当前有效内容同步输出 `/llms.txt`、`/llms-full.txt`、每篇文章的 `/notes/<slug>.md` 原文镜像、`/rss.xml`、`/sitemap.xml` 与 Schema.org JSON-LD。
- **零外部运行时依赖，反「高频税」**：纯原生 Node.js ESM 构建，无需后台或框架，半秒内产出 `dist/` 纯静态站点。

## 日常如何添加、隐藏、置顶、移除

每条内容只在对应源文件中维护一次，构建时自动同步到首页、独立内页、导航、站点地图与 AI 索引：

| 内容类型 | 源文件 | 独立内页 |
| --- | --- | --- |
| 作品 | `content/works.mjs` | `/works/` |
| 观影 | `content/watching.mjs` | `/watching/` |
| 数字作品收藏 | `content/collection.mjs` | `/collection/` |
| 日志 / 手记 | `content/notes/*.md` | `/notes/` |
| 数字习作 / 摄影 | `content/studies.mjs` | `/studies/` |

### 1. 添加新内容
- **新增日志**：在 `content/notes/` 下新建 `.md` 文件：

```markdown
---
title: 文章标题
date: 2026-12-28
category: 短记
summary: 一句话摘要。
tags: [独立站]
---

正文内容……
```

- **新增作品 / 观影 / 收藏 / 习作**：在对应 `.mjs` 数组中添加一条对象即可，不需要改动模板或路由代码。

### 2. 置顶与精选顺序
- **单条直接置顶**：在条目对象里加 `pin: true`（或在 Markdown frontmatter 写 `pin: true`），该条会自动排到首页首位；分类与顶部导航顺序保持稳定，不会随置顶跳动。
- **统一维护首页精选**：在 `content/site.mjs` 的 `SITE.home` 中修改 `pinned`（如 `"works:foliozero"` 或 `"collection:hanmo"`）和 `order` 列表即可调整首页节奏；未列在 `order` 里的新增条目会自动按原有顺序接在后面。

### 3. 隐藏或仅撤出首页
- **仅撤出首页、保留原文与深链**：给条目加 `home: false`（Markdown frontmatter 同理）。它会从首页撤下，但独立内页、`.md` 原文、`/llms.txt` 与 `/sitemap.xml` 依然完整保留。
- **彻底隐藏（全站下线）**：给条目加 `hidden: true`。首页、独立内页、`.md` 镜像、`/rss.xml`、`/sitemap.xml` 与 `/llms.txt` 会同步移除，不留坏链。

### 4. 移除单条或撤掉整类
- 删除对应 `.md` 文件或数据数组中的条目即可；首页会自动补位，置顶项被移除时由下一条自然接替。
- 若某一分类全部清空或全部隐藏，顶部导航、首页筛选条、独立分类页、`/sitemap.xml` 与 `/llms.txt` 会自动收起该分类；只剩一条纯文字时切换为纯文字信笺版式，全部清空后保留安静的个人名片与联系方式。

## 本地常用命令

```bash
npm run build      # 构建纯静态产物到 dist/
npm run preview    # 在 http://127.0.0.1:4180/ 启动本地预览
npm run test       # 运行单元测试（含避让几何、收藏与增删生命周期校验）
npm run verify     # 运行构建产物完整性、零坏链与索引一致性门禁校验
npm run check      # 一键执行 build + test + verify
```

## 图片压缩

- `npm run optimize:img -- photo.jpg` 默认限宽 1400px、质量 84，写入同级 `optimized/`，不覆盖原图。
- `npm run optimize:img -- photos/ --max-width 960 --quality 80 --out small/` 批量处理目录内图片，优先用 cwebp，缺少时用 macOS sips 输出 JPG。
- `npm run optimize:img -- photo.png --format jpg --out cover.jpg` 单张可指定文件名，强制格式可选 `webp` 或 `jpg`，需对应工具。

## 预留自定义域名

未来启用自定义域名时：
1. 在仓库根目录创建 `CNAME` 文件并写入域名（构建时会自动复制到 `dist/CNAME`）。
2. 在 GitHub Actions 或构建环境中设置 `SITE_URL=https://your-domain.com`，所有 canonical、RSS、`llms.txt` 链接会自动切换。
