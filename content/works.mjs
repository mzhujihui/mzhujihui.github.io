export const WORKS = [
  {
    id: "foliozero",
    num: "01",
    featured: true,
    name: "零印 · FolioZero",
    subtitle: "看得懂内容 · 摸不到像素",
    category: "iOS 原生暗房 · 隐私优先 · AG-UI × A2UI",
    status: "开源 · 在线透视台已上线",
    summary:
      "隐私优先的 iOS SwiftUI 暗房杂志引擎与全栈协议参考实现。随手拍的日常原片，0.5 秒在本机暗房冲洗成电影画报与 3–9 页多页画刊，原图 0 字节离开手机。",
    homeShowcase: {
      kind: "foliozero-ears",
      eyebrow: "零印 · 排版细节",
      title: "耳朵也要留出来。",
      observation:
        "我喜欢这张样片，尤其是小金毛跑起来、两只耳朵刚好飞起的那一瞬。排版如果只顾着避开眼睛，标题还是会压住额头和耳尖；在零印里，我把飞起的双耳也算进主体安全区，让标题自动往留白里退一步。",
      photoSrc: "/assets/works/foliozero-pet.jpg",
      photoWidth: 864,
      photoHeight: 1152,
      photoAlt: "零印公开样片，一只小金毛在草地上迎面跑来，两只耳朵飞起",
      headlineText: "向你冲过来的那一秒",
      sampleLabel: "零印样片演示 · 预置标注区域",
      hint: "拖动标题或轻点照片试试",
      links: [
        { label: "读造物手记", href: "/notes/foliozero-craft-notes/", external: false },
        { label: "技术细节与架构", href: "/works/#foliozero", external: false },
        {
          label: "在线物理透视台",
          href: "https://mzhujihui.github.io/foliozero/?view=physics",
          external: true,
        },
      ],
    },
    story:
      "大多数 AI 修图与拼图产品会先把私密原照上传到云端服务器才能出预览。零印把架构反过来做：默认零相册读取权限起手，端侧完成 Apple Vision 场景/人脸分析、5 套自研 33³ Display P3 电影 3D LUT 暗房光学管线以及 R1–R4 物理排版约束求解；即便主动开启云端 AI 编排，也需人工核对确认，且只外发约 3.4 KB 的脱敏语义摘要。",
    principles: [
      "<strong>零像素隐私边界：</strong>0 字节原图出站、0 精确 GPS 外发，端云双层防火墙与 18 项混沌反例确定性拦截 Base64 偷渡、PII 泄露与宿主外壳劫持。",
      "<strong>端侧 R1–R4 物理约束求解：</strong>安全框护脸与低清防糊（R1）、SAT 分离轴碰撞退避（R2）、CoreText 真字形测量（R3）、OKLCH/WCAG 自动对比度（R4）。",
      "<strong>开放协议与三端对称：</strong>完整对齐 AG-UI 1.0 × A2UI v1.0 与 foliozero.artboard/1.0 Schema，Spec ↔ Server ↔ Swift 三端注册表零漂移，164 项单测全绿。",
    ],
    architecture: [
      "iOS 端：Swift 6 / SwiftUI / Vision / CoreImage Metal 60fps 触觉调色（128 项 SwiftPM 单测）",
      "协议服务端：Hono SSE（AG-UI 1.0）+ POST /mcp（JSON-RPC 2.0）+ 默认零 Key 策展器",
      "Web 协议透视台：零后端纯静态体验，可拖拽测试 R1–R4 物理避让与实时帧回放",
    ],
    plate: {
      kicker: "FOLIOZERO SPEC",
      status: "0 B RAW",
      title: "Understands Content. Never Touches Pixels.",
      sub: "5 套 33³ Display P3 电影 3D LUT · R1–R4 端侧物理避让 · 5–18 张离线多页画刊",
      metrics: [
        { val: "0 Bytes", label: "原图 / 精确 GPS 出站" },
        { val: "~3.4 KB", label: "可选脱敏语义摘要" },
        { val: "164 Passing", label: "SwiftPM + Node 全绿单测" },
        { val: "18 Chaos", label: "防火墙与协议混沌拦截" },
      ],
    },
    links: [
      { label: "体验在线 Demo", href: "https://mzhujihui.github.io/foliozero/", primary: true, external: true },
      { label: "GitHub 源码", href: "https://github.com/mzhujihui/foliozero", external: true },
      { label: "读造物手记", href: "/notes/foliozero-craft-notes/", external: false },
    ],
  },
  {
    id: "zjh-skills",
    num: "02",
    featured: false,
    name: "zjh-skills",
    subtitle: "7 个实战级 AI Agent 工程 Skill",
    category: "Agent Skills · 工程流水线",
    status: "开源 · MIT",
    homeTag: "开源工具",
    homeExcerpt:
      "把几个反复解释过的研发工作流拆成按需加载的小工具，动手那一刻才读取对应步骤与验收标准，不往常驻上下文塞长篇大论。",
    summary:
      "面向 Claude Code、Codex、Gemini CLI 等主流 AI Agent 的 7 个可复用工程 Skill，覆盖多 Worktree 并行交付、架构红灯闸门、双色 UI 视觉闭环、跨端 1:1 移植与多模态图片质检。",
    story:
      "在真实研发中，把长篇大论塞进常驻提示词只会稀释注意力。zjh-skills 把经过真实迭代验证的复杂流程拆成按需加载的独立 Skill，让 Agent 在动手那一刻才读取对应的步骤、闸门与验收标准。",
    principles: [
      "<strong>移动端与并行交付（4 项）：</strong>parallel-mobile-delivery（多 Worktree 并行与分层快检）、mobile-architecture-gate（编码前只读架构体检）、mobile-ui-visual-loop（L0–L3 双色实拍闭环）、cross-platform-parity-port（跨端 1:1 移植与双向纠偏）。",
      "<strong>设计协作与多模态资产（3 项）：</strong>figma-batch-icons（Figma 批量导双态 SVG 图标）、proposal-visual-compare（零依赖无头 Chrome 输出 2x 方案对比图）、batch-media-qa-pipeline（图片去重质检与离线对比审核页）。",
    ],
    architecture: [
      "标准 Skill 目录组织，支持按需安装单个 Skill 或整套安装",
      "与 dot-agents 职责分层：全局底座放原则，具体流程与避坑细则留在 Skill 内作为唯一真相源",
    ],
    command: "npx skills add mzhujihui/zjh-skills",
    links: [
      { label: "GitHub 仓库", href: "https://github.com/mzhujihui/zjh-skills", primary: true, external: true },
      { label: "配套工程治理文章", href: "/notes/anti-high-frequency-tax-engineering/", external: false },
    ],
  },
  {
    id: "dot-agents",
    num: "03",
    featured: false,
    name: "dot-agents",
    subtitle: "跨设备、多 AI 工具统一全局工程规则真源",
    category: "Rule Governance · Dotfiles",
    status: "开源 · 跨 macOS / Linux",
    homeTag: "开发工具",
    homeExcerpt:
      "日常在几个不同终端写代码，规则只想改一遍。把跨项目原则收口到唯一真源，用软链脚本同步到各台设备。",
    summary:
      "用唯一一份 AGENTS.md 统一 Claude Code、Codex、Gemini CLI 与 Orca 的协作原则，配幂等软链装配脚本与 10 条实战避坑 Playbook。",
    story:
      "当日常在多个 AI 终端之间切换时，最怕规则散落在四五个本地文件里互相打架。dot-agents 把跨项目的底层原则收口到单一真源，用一条软链脚本在新设备上一键装配、日常自动同步。",
    principles: [
      "<strong>唯一真相源：</strong>AGENTS.md 通过软链映射至 ~/.claude/CLAUDE.md、~/.codex/AGENTS.md 与 ~/.gemini/GEMINI.md，修改一次全终端生效。",
      "<strong>可毕业、可改写的规则观：</strong>规则不是只进不出的补丁墙——防线一旦下沉到类型、Token 或校验脚本，对应的文字红线同步精简或毕业。",
      "<strong>实战 Playbook 与协调者模板：</strong>附带 10 条脱敏避坑心法（如严禁 AI 自造配色、游标防吞消息、高危停机边界）与可复用的 Coordinator 灵魂模板。",
    ],
    architecture: [
      "AGENTS.md（全局工程原则唯一真源）+ PLAYBOOK.md（10 条实战心法）",
      "install.sh：支持 --dry-run 预览与 --replace-copies 迁移历史硬拷贝",
    ],
    command: "~/.agents/install.sh",
    links: [
      { label: "GitHub 仓库", href: "https://github.com/mzhujihui/dot-agents", primary: true, external: true },
      { label: "查看规则设计思考", href: "/notes/anti-high-frequency-tax-engineering/", external: false },
    ],
  },
  {
    id: "ai-native-delivery-loop",
    num: "04",
    featured: false,
    name: "AI-Native Delivery Loop",
    subtitle: "Multi-Agent 异步编排 × 反「高频税」工程治理",
    category: "方法论 · 工程实践",
    status: "持续演进中",
    homeTag: "工程实践",
    homeExcerpt:
      "围绕多 Worktree 与分层快检沉淀的一套协同节奏：把机械活放给后台自主闭环，把不可逆发布稳稳留在人工确认线内。",
    summary:
      "围绕 Orca、Git Worktree 与零依赖 CLI 沉淀的一套研发协同闭环：通过三角色异步分工与分层快检，在常规端侧研发中形成 4–6× 交付杠杆，同时把不可逆操作稳稳锁在人工确认边界内。",
    story:
      "多 Agent 协作最容易陷入两个极端：要么完全放任导致主干腐化，要么堆砌沉重门禁拖慢每一次日常提交。这套实践的核心在于把「自主闭环区」和「高危停机边界」切分清楚，并持续给高频路径做减法。",
    principles: [
      "<strong>三角色异步协同：</strong>研发协调者拆解并派发极简任务单 + 零 Token 预检监听（多 Bot 自动避让与防吞消息游标）+ 跨仓库定时进度聚合。",
      "<strong>分层验证砍「高频税」：</strong>日常提交只跑 10–30 秒增量快检，常规改动自验后线性 Rebase 合流；高危架构变更走只读红灯闸门与最多 2 轮收敛复审。",
      "<strong>人工确认红线清晰：</strong>受保护主干发布、版本号与版本门控变更、外部真实数据写入一律先做无副作用预检与草稿，最终拍板留给人类。",
    ],
    architecture: [
      "执行层：Orca 多会话工作树 + Git Worktree 隔离（重编译池 vs 轻只读池）",
      "治理层：dot-agents 全局规则 + zjh-skills 专项闭环 + 线性历史合流",
    ],
    highlights: [
      { val: "4–6×", label: "端侧常规交付杠杆" },
      { val: "10–30s", label: "日常提交增量快检" },
      { val: "≤ 2 轮", label: "高危改动独立复审收敛" },
    ],
    links: [
      { label: "阅读完整方法论", href: "/notes/anti-high-frequency-tax-engineering/", primary: true, external: false },
      { label: "GitHub 个人主页", href: "https://github.com/mzhujihui", external: true },
    ],
  },
];
