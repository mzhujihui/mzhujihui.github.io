# zjh — AI 时代的个人主页母舰

> 线上地址（部署后）：`https://mzhujihui.github.io/`
> 与产品站零印 `https://mzhujihui.github.io/foliozero/` 同域联动，共享编辑部纸感浅色（`#F6F4EF`）与暗房深色（`#09090B`）双主题设计系统。

## 设计理念

- **既给人看，也专门给 AI 读**：每次构建自动输出 `/llms.txt`（站内导航索引）、`/llms-full.txt`（零 HTML 噪音的完整自述 + 全部作品 + 全部文章原文）、每篇文章对应的 `/notes/<slug>.md` 纯文本镜像，以及 Schema.org `Person` / `Article` JSON-LD。
- **零外部运行时依赖，反「高频税」**：纯原生 Node.js ESM 构建，无需维护沉重 `node_modules`，半秒内产出 `dist/` 纯静态站点。

## 日常新增一篇文章

只需在 `content/notes/` 下新建一个 `.md` 文件（如 `content/notes/my-new-note.md`）：

```markdown
---
title: 文章标题
date: 2026-12-28
category: 短记
summary: 一句话摘要。
tags: [AI-Native]
---

正文内容……
```

执行构建并验证即可，首页、日志页、文章详情页、`.md` 原文镜像、`/llms.txt`、`/llms-full.txt`、`/rss.xml` 与 `/sitemap.xml` 全部自动更新。

## 本地常用命令

```bash
npm run build      # 构建纯静态产物到 dist/
npm run preview    # 在 http://127.0.0.1:4180/ 启动本地预览
npm run test       # 运行 Markdown 解析单元测试
npm run verify     # 运行构建产物完整性与零坏链门禁校验
npm run check      # 一键执行 build + test + verify
```

## 预留自定义域名

未来启用自定义域名时：
1. 在仓库根目录创建 `CNAME` 文件并写入域名（构建时会自动复制到 `dist/CNAME`）。
2. 在 GitHub Actions 或构建环境中设置 `SITE_URL=https://your-domain.com`，所有 canonical、RSS、`llms.txt` 链接会自动切换。
