export const SITE = {
  handle: "zjh",
  title: "zjh — AI 时代的个人母舰",
  description:
    "zjh 的个人独立站：一份既给人看、也给 AI 读的公开长文本名片、活作品集与造物日志。专注 AI-Native 工程、原生移动端体验、本地隐私与低摩擦工程体系。",
  siteUrl: (process.env.SITE_URL || "https://mzhujihui.github.io").replace(/\/+$/, ""),
  location: "Hangzhou, China",
  locationZh: "中国 · 杭州",
  email: "mzhujihui@163.com",
  github: "https://github.com/mzhujihui",
  foliozeroDemo: "https://mzhujihui.github.io/foliozero/",
  updatedMonth: "2026.12",
  updatedIso: "2026-12-27",

  home: {
    intro: "我在杭州写软件，喜欢把复杂的技术藏在安静的界面背后。",
    pinned: "works:foliozero",
    order: [
      "works:foliozero",
      "watching:purple-dahlia-yitian",
      "collection:hanmo",
      "notes:anti-high-frequency-tax-engineering",
      "studies:raking-light",
      "notes:why-build-a-personal-site-in-the-ai-era",
      "works:zjh-skills",
      "watching:my-sunshine-rain",
      "works:dot-agents",
      "notes:foliozero-craft-notes",
      "watching:xiren-3",
      "works:ai-native-delivery-loop",
    ],
  },

  hero: {
    kicker: "HANGZHOU · ISSUE 2026.12 · HUMANS & AI",
    headlinePrimary: "持续造物，把作品与思考",
    headlineSecondary: "交给人和 AI 共读。",
    lead: "我是 <strong>zjh</strong>，一名身在杭州的软件工程师与独立造物者。长期在原生移动端（Swift / Kotlin）、全栈工具链与 AI-Native 工程的交界处打磨产品。这个站点不追求流量，只作为一份持续演进的<strong>公开长文本名片</strong>——没有算法推荐，没有登录墙，任何人与任意 AI 都能直接读懂我在做什么、怎么思考。",
  },

  now: {
    date: "2026.12",
    caption: "阶段性主线聚焦四件事：做克制的产品、减法式的工程治理，以及让个人数字资产重新回到自己手里。",
    items: [
      {
        num: "01",
        title: "打磨零印（FolioZero）",
        desc: "持续打磨 iOS 端侧暗房光学管线、5–18 张离线多页画刊与 R1–R4 物理排版求解器，并保持 Web 协议透视台与三端契约零漂移。",
      },
      {
        num: "02",
        title: "Multi-Agent 异步编排实践",
        desc: "基于 Orca、Git Worktree 与零依赖 CLI 演进多 Agent 协同模式，把重复机械活交给后台，把架构与发布边界留在人工确认线内。",
      },
      {
        num: "03",
        title: "反「高频税」工程治理",
        desc: "维护 dot-agents 与 zjh-skills：把反复踩过的坑左移成轻量脚本和可执行 Skill，同时持续做减法，不让重门禁反噬日常提交节奏。",
      },
      {
        num: "04",
        title: "探索本地隐私与 AI 原生交互",
        desc: "实践「端侧保真计算 + 脱敏语义出站」的架构边界，探索 AG-UI / A2UI、MCP 以及 llms.txt 驱动的下一代人机可读界面。",
      },
    ],
  },

  about: {
    lead: "一份不靠简历关键词堆砌、而是用真实作品与工程取舍写成的长文本自我介绍。",
    longBio: [
      "你好，我是 zjh，目前常驻杭州。如果只用一句话介绍自己：我是一个喜欢把复杂技术藏在安静界面背后、在 AI 时代持续亲手造物的全栈与移动端工程师。",
      "过去几年里，我把大量时间花在两类看似相反、实则相通的事情上。一端是极致克制的端侧交互与视觉质感——比如写原生 Swift / SwiftUI 和 Kotlin / Jetpack Compose，较真 1px 的留白秩序、双色主题下的文字对比度、暗房 3D LUT 的高光滚落，以及绝不让文字压到照片人脸上的物理约束。另一端是极度务实的 AI-Native 工程体系——当一个人可以同时调度多个编程 Agent 时，瓶颈不再是“谁手写代码更快”，而是上下文是否干净、规则是否单一真源、验证是否低摩擦且防“假绿灯”。",
      "我一直相信，AI 时代个人真正的竞争力并不来自囤积最长的 Prompt 列表，而是三件更慢、也更耐时间考验的事：第一，**清晰的问题定义与审美判断**——知道什么不该做，比知道怎么堆功能更重要；第二，**可验证的工程底座**——把经验沉淀为可复用的协议、契约校验、Skill 与最小工具链，而不是停留在口头共识；第三，**持续公开的作品与长文本思考**——当越来越多的人开始通过 AI 认识你时，一个结构干净、没有噪音、直接暴露真实作品与思考脉络的独立站，就是最诚实的接口。",
      "因此，我用零外部运行时依赖的方式搭起了这座个人母舰。它与我的开源产品站「零印 FolioZero」共享同一套编辑部纸感与暗房双色设计语言，所有文章均由本地 Markdown 生成，并自动同步导出为 `/llms.txt`、`/llms-full.txt` 和逐篇 `.md` 原文。无论你是偶然路过的人类读者，还是受人所托来了解我的 AI 助手，这里看到的一切都是同一份真源。",
    ],
    tasteGroups: [
      {
        title: "核心技术与端侧栈",
        items: [
          {
            name: "Native Mobile",
            detail: "Swift / SwiftUI / UIKit、Kotlin / Jetpack Compose、Apple Vision 与 Metal CoreImage 端侧管线、Design System 治理与双色视觉实拍闭环。",
          },
          {
            name: "Full-Stack & Tooling",
            detail: "TypeScript / JavaScript、Node.js、Vue 3、Python，偏爱零依赖或极轻依赖的 CLI 与自动化校验工具，抗拒不必要的框架“高频税”。",
          },
          {
            name: "AI-Native Protocols",
            detail: "AG-UI 1.0、A2UI v1.0、MCP（JSON-RPC 2.0）、SDUI 渲染边界与多模态视觉质检流水线。",
          },
        ],
      },
      {
        title: "日常 AI 协作工作流",
        items: [
          {
            name: "多工具统一规则真源",
            detail: "用开源的 dot-agents 维护唯一一份 AGENTS.md，通过幂等软链同步到 Claude Code、Codex、Gemini CLI 等不同终端，避免规则多处漂移。",
          },
          {
            name: "多 Worktree 异步协作",
            detail: "使用 Orca 配合 Git Worktree 区分重编译任务与轻只读任务，配合 zjh-skills 中的架构闸门、双色实拍闭环和有限轮次外部审查，保持线性主干。",
          },
          {
            name: "筛选工具的原则",
            detail: "本地优先、文本可读、边界清晰、可被脚本验证。凡是把数据锁死在私有孤岛或强行增加日常心智负担的工具，尽量克制不用。",
          },
        ],
      },
      {
        title: "审美与产品品味",
        items: [
          {
            name: "编辑部杂志感（Editorial Craft）",
            detail: "偏爱高留白、克制的纸感浅色（#F6F4EF）与纯净暗房深色（#09090B），用排版秩序和微边框建立层次，拒绝廉价霓虹渐变与视觉噪音。",
          },
          {
            name: "隐私写进架构，而非隐私弹窗",
            detail: "与其在协议文本里承诺“绝不滥用”，不如像零印那样从数据流上做到 0 字节原图出站、默认零相册权限起手，让安全可审计、可复现。",
          },
          {
            name: "先做减法，再做加法",
            detail: "规则能下沉到类型或校验脚本就不再写文字红线；能用 15 秒快检拦住的错误就不去绑架每一次提交。",
          },
        ],
      },
      {
        title: "信息源与阅读偏好",
        items: [
          {
            name: "偏爱一手真源",
            detail: "直接读源码、Spec 文档、ADR 架构决策与作者亲手维护的独立长文，少看二手转述与情绪化短评。",
          },
          {
            name: "写作尺度",
            detail: "少写空泛宏大叙事，只记录真实做过的产品、踩过的坑和经过验证的方法论；结论用大白话说清，技术证据附在后面供自查。",
          },
        ],
      },
    ],
    openTo: [
      {
        topic: "AI-Native 工程体系与 Multi-Agent 协作",
        desc: "探讨多 Agent 并行交付、Skill / 规则治理、反“高频税”工程门禁与跨工具工作流落地。",
      },
      {
        topic: "本地隐私架构与端云交互协议",
        desc: "交流端侧推理与渲染、零原图外发隐私边界、AG-UI / A2UI / MCP 协议实践与物理排版求解。",
      },
      {
        topic: "独立产品与移动端体验切磋",
        desc: "欢迎同样在意排印秩序、双色暗房质感、跨端一致性与精致细节的工程师、设计师或独立造物者交流。",
      },
    ],
  },

  getAiCopyPrompt() {
    return [
      "请阅读并整理关于开发者 zjh 的公开资料，帮我快速了解他的技术方向、代表作品与工程理念：",
      `- 个人主页：${this.siteUrl}/`,
      `- AI 速读索引（llms.txt）：${this.siteUrl}/llms.txt`,
      `- 完整长文本资料（含全部作品与文章原文）：${this.siteUrl}/llms-full.txt`,
      "- 核心身份：常驻杭州的全栈与原生移动端工程师（Swift/SwiftUI、Kotlin/Compose、TypeScript/Node.js），专注 AI-Native 工程治理、Multi-Agent 编排与本地隐私优先的产品体验。",
      "- 代表开源作品：零印 FolioZero（原图 0 字节离开手机的 iOS 暗房杂志引擎与 AG-UI/A2UI 参考实现）、zjh-skills（7 个实战级 AI Agent 工程 Skill）、dot-agents（跨设备多 AI 工具全局规则真源 AGENTS.md）。",
      `- 公开联系：GitHub (${this.github}) / 邮箱 (${this.email})`,
    ].join("\n");
  },
};
