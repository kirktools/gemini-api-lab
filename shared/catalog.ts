export type TierType = "free" | "paid";

export type FreeScenarioId =
  | "text-multimodal"
  | "decisions"
  | "embeddings"
  | "tts"
  | "transcribe"
  | "live"
  | "music"
  | "agents-robotics";

export interface ModelSpec {
  id: string;
  label: string;
  tier: TierType;
  quotaHint: string;
  note: string;
}

export interface FreeScenarioSpec {
  id: FreeScenarioId;
  title: string;
  subtitle: string;
  depth: "full" | "minimal";
  apiSurface: string;
  useCases: string[];
  models: ModelSpec[];
  defaultModel: string;
}

export interface PaidCategorySpec {
  id: string;
  title: string;
  subtitle: string;
  apiSurface: string;
  unlockHint: string;
  useCases: string[];
  models: ModelSpec[];
}

export const FREE_SCENARIOS: FreeScenarioSpec[] = [
  {
    id: "text-multimodal",
    title: "通用文本与多模态理解",
    subtitle: "翻译、摘要、结构化 JSON、截图/文档视觉理解",
    depth: "full",
    apiSurface: "Interactions API (v1)",
    useCases: [
      "划词翻译、截屏英译中（如 hotkey / screenshot）",
      "从非结构化网页或日志中提取严格 JSON",
      "上传 UI 截图、报错图或文档图片进行问答与分析",
      "用 Gemma 4 高免费日额度做大批量轻量文本处理",
    ],
    defaultModel: "gemini-3.5-flash-lite",
    models: [
      {
        id: "gemini-3.5-flash-lite",
        label: "Gemini 3.5 Flash-Lite",
        tier: "free",
        quotaHint: "15 RPM · 250K TPM · 500 RPD",
        note: "最快且免费日额度高，首选高频翻译/提取",
      },
      {
        id: "gemini-3.5-flash",
        label: "Gemini 3.5 Flash",
        tier: "free",
        quotaHint: "5 RPM · 250K TPM · 20 RPD",
        note: "综合速度与质量均衡",
      },
      {
        id: "gemini-4-hydrogen",
        label: "Gemini 4 Hydrogen",
        tier: "free",
        quotaHint: "5 RPM · 250K TPM · 20 RPD",
        note: "Gemini 4 代轻量多模态主力",
      },
      {
        id: "gemini-3.1-flash-lite",
        label: "Gemini 3.1 Flash-Lite",
        tier: "free",
        quotaHint: "15 RPM · 250K TPM · 500 RPD",
        note: "高日额度轻量备用",
      },
      {
        id: "gemma-4-31b-it",
        label: "Gemma 4 31B",
        tier: "free",
        quotaHint: "30 RPM · 15K TPM · 14.4K RPD",
        note: "开源大羊毛，日额度极高",
      },
      {
        id: "gemma-4-26b-a4b-it",
        label: "Gemma 4 26B (MoE)",
        tier: "free",
        quotaHint: "30 RPM · 15K TPM · 14.4K RPD",
        note: "开源 MoE 极速模型，日额度极高",
      },
    ],
  },
  {
    id: "decisions",
    title: "校准决策与分类路由",
    subtitle: "零输出 Token、返回校准概率与置信度（Yes/No、多选、打分）",
    depth: "full",
    apiSurface: "Decisions API (v1beta)",
    useCases: [
      "剪贴板内容自动路由（代码 / 链接 / 英文段落 / 待办）",
      "一次请求并行评估多个规则（是否含隐私、是否需翻译、情感倾向）",
      "替代传统 prompt 分类，零废话、延迟低、可直接按置信度设阈值",
    ],
    defaultModel: "gemini-decision-1",
    models: [
      {
        id: "gemini-decision-1",
        label: "Gemini Decision 1",
        tier: "free",
        quotaHint: "200 RPM · 50K TPM · 200 RPD",
        note: "免费并发极高，专用决策模型",
      },
    ],
  },
  {
    id: "embeddings",
    title: "语义向量与检索",
    subtitle: "将文本（或图片）编码为向量，实现本地语义搜索与相似度排序",
    depth: "full",
    apiSurface: "models.embedContent",
    useCases: [
      "给本地剪贴板历史、笔记或代码片段做语义检索",
      "相似问题去重、FAQ 自动匹配、文档聚类",
      "使用 Embedding 2 实现文本与图片的跨模态语义检索",
    ],
    defaultModel: "gemini-embedding-2",
    models: [
      {
        id: "gemini-embedding-2",
        label: "Gemini Embedding 2 (多模态)",
        tier: "free",
        quotaHint: "100 RPM · 30K TPM · 1K RPD",
        note: "支持文本/图片/音频多模态向量",
      },
      {
        id: "gemini-embedding-001",
        label: "Gemini Embedding 1 (文本)",
        tier: "free",
        quotaHint: "100 RPM · 30K TPM · 1K RPD",
        note: "经典纯文本向量模型",
      },
    ],
  },
  {
    id: "tts",
    title: "语音合成 (TTS)",
    subtitle: "文本转自然语音 WAV，支持情绪/风格控制，并可一键送到 ASR 闭环测试",
    depth: "full",
    apiSurface: "Interactions API (Audio Output)",
    useCases: [
      "外语学习/划词朗读、文章播客化",
      "给桌面工具增加语音播报反馈",
      "与本实验室的「语音转文字」联动做端到端闭环验证",
    ],
    defaultModel: "gemini-3.8-flash-lite-tts",
    models: [
      {
        id: "gemini-3.8-flash-lite-tts",
        label: "Gemini 3.8 Flash-Lite TTS",
        tier: "free",
        quotaHint: "3 RPM · 10K TPM · 10 RPD",
        note: "低延迟轻量语音合成",
      },
      {
        id: "gemini-3.8-flash-tts",
        label: "Gemini 3.8 Flash TTS",
        tier: "free",
        quotaHint: "3 RPM · 10K TPM · 10 RPD",
        note: "高表现力语音合成与多角色对话",
      },
    ],
  },
  {
    id: "transcribe",
    title: "语音转文字 (ASR)",
    subtitle: "高精度离线音频转写，支持接收 TTS 闭环音频、浏览器录音或文件上传",
    depth: "full",
    apiSurface: "Interactions API (Audio Input)",
    useCases: [
      "会议录音、语音备忘录快速转带标点文字",
      "配合本地快捷键做 Mac 语音听写工具",
      "直接验证 TTS 合成音频的可懂度与识别准确率",
    ],
    defaultModel: "gemini-3.5-transcribe",
    models: [
      {
        id: "gemini-3.5-transcribe",
        label: "Gemini 3.5 Transcribe",
        tier: "free",
        quotaHint: "5 RPM · 10K TPM · 20 RPD",
        note: "专用语音转写模型，支持智能标点与逐字模式",
      },
    ],
  },
  {
    id: "live",
    title: "实时语音 / 同声传译 (Live API)",
    subtitle: "WebSocket 双向低延迟实时对话、同传翻译与流式字幕",
    depth: "full",
    apiSurface: "Live API (WebSocket via Local Proxy)",
    useCases: [
      "实时麦克风语音助手，支持随时打断（Barge-in）",
      "英文视频/线上会议实时同声传译与实时字幕",
      "本实验室通过本地后端 WebSocket 代理连接，绝不向浏览器暴露 .env Key",
    ],
    defaultModel: "gemini-3.8-live",
    models: [
      {
        id: "gemini-3.8-live",
        label: "Gemini 3.8 Live",
        tier: "free",
        quotaHint: "RPM 无限制 · 65K TPM",
        note: "低延迟实时双向语音/文本对话主力",
      },
      {
        id: "gemini-3.8-live-extended-thinking",
        label: "Gemini 3.8 Live Extended Thinking",
        tier: "free",
        quotaHint: "RPM 无限制 · 65K TPM",
        note: "支持后台深度思考的实时对话",
      },
      {
        id: "gemini-3.5-live-translate-preview",
        label: "Gemini 3.5 Live Translate",
        tier: "free",
        quotaHint: "RPM 无限制 · 20K TPM",
        note: "实时语音同声传译专用（70+ 语言）",
      },
      {
        id: "gemini-3.5-transcribe-live",
        label: "Gemini 3.5 Transcribe Live",
        tier: "free",
        quotaHint: "RPM 无限制 · 20K TPM",
        note: "实时流式语音转文字字幕",
      },
    ],
  },
  {
    id: "music",
    title: "实时音乐生成 (最小演示)",
    subtitle: "Lyria RealTime 实时生成并动态控制背景音乐流",
    depth: "minimal",
    apiSurface: "Live Music API (v1alpha / WebSocket)",
    useCases: [
      "输入风格提示词（如 Lo-Fi / 赛博朋克 / 钢琴）实时生成纯音乐片段",
      "用于专注白噪音、视频 BGM 原型探索（免费日额度高达 10K RPD）",
    ],
    defaultModel: "models/lyria-realtime-exp",
    models: [
      {
        id: "models/lyria-realtime-exp",
        label: "Lyria RealTime",
        tier: "free",
        quotaHint: "10 RPM · 10K RPD",
        note: "实时可交互音乐生成流",
      },
    ],
  },
  {
    id: "agents-robotics",
    title: "前沿专项：托管 Agent 与空间推理 (最小演示)",
    subtitle: "Google 云端沙箱 Antigravity Agent 与 Robotics-ER 视觉空间坐标定位",
    depth: "minimal",
    apiSurface: "Interactions API (v1beta Managed Agents / Vision)",
    useCases: [
      "Antigravity Agent：在 Google 托管 Linux 沙箱里自主写代码、执行脚本、查网页",
      "Robotics-ER：识别图片中各个物体的精确空间坐标点，适合 GUI 定位与视觉交互实验",
    ],
    defaultModel: "antigravity-preview-09-2026",
    models: [
      {
        id: "antigravity-preview-09-2026",
        label: "Antigravity Agent",
        tier: "free",
        quotaHint: "60 RPM · 250K TPM · 500 RPD",
        note: "云端沙箱通用托管 Agent",
      },
      {
        id: "gemini-robotics-er-1.5-preview",
        label: "Gemini Robotics-ER 1.5 Preview",
        tier: "free",
        quotaHint: "5 RPM · 250K TPM · 20 RPD",
        note: "具身视觉与 2D 空间坐标定位推理",
      },
    ],
  },
];

export const PAID_CATEGORIES: PaidCategorySpec[] = [
  {
    id: "paid-flagship",
    title: "旗舰推理与代码模型",
    subtitle: "Gemini 4 系列高阶推理与复杂工程任务",
    apiSurface: "Interactions API (v1)",
    unlockHint: "需绑定 Google Cloud 结算账号升级至 Tier 1（按量付费，无月费）",
    useCases: ["复杂架构设计与安全审计", "长上下文深度代码分析与重构", "高精度多模态知识工作"],
    models: [
      { id: "gemini-4-carbon", label: "Gemini 4 Carbon", tier: "paid", quotaHint: "免费层 0/0", note: "最强前沿推理" },
      { id: "gemini-4-neon", label: "Gemini 4 Neon", tier: "paid", quotaHint: "免费层 0/0", note: "旗舰高速综合主力" },
      { id: "gemini-4-argon", label: "Gemini 4 Argon", tier: "paid", quotaHint: "免费层 0/0", note: "高效互动编程与研究" },
    ],
  },
  {
    id: "paid-image",
    title: "图像生成与编辑 (Nano Banana)",
    subtitle: "文生图、多图融合参考、文字精准排版海报与产品图",
    apiSurface: "Interactions API (Image Output)",
    unlockHint: "免费层 0/0，需 Tier 1 及以上",
    useCases: ["App 图标 / 宣传海报 / UI 视觉稿生成", "基于参考图的连续多轮局部修改"],
    models: [
      { id: "gemini-nano-banana-2.1", label: "Nano Banana 2.1", tier: "paid", quotaHint: "免费层 0/0", note: "默认高效生图与编辑" },
      { id: "gemini-3-pro-image", label: "Nano Banana Pro", tier: "paid", quotaHint: "免费层 0/0", note: "高质量图像生成" },
      { id: "gemini-3.1-flash-lite-image", label: "Nano Banana 2 Lite", tier: "paid", quotaHint: "免费层 0/0", note: "极速图像生成" },
    ],
  },
  {
    id: "paid-video",
    title: "视频生成与编辑 (Omni Flash)",
    subtitle: "文生视频、首尾帧过渡、视频续写与二次编辑",
    apiSurface: "Interactions API (Video Output)",
    unlockHint: "免费层 0/0，需 Tier 1 及以上",
    useCases: ["产品演示短视频生成", "基于现有录屏或图片生成动态过渡镜头"],
    models: [
      { id: "gemini-omni-1.2-flash", label: "Gemini Omni 1.2 Flash", tier: "paid", quotaHint: "免费层 0/0", note: "新一代视频生成与编辑" },
    ],
  },
  {
    id: "paid-world",
    title: "实时交互世界模拟 (Genie 4)",
    subtitle: "24fps 实时可操控 3D/视频世界流与 48kHz 立体声",
    apiSurface: "Live Interactions API (v1beta WebRTC/WS)",
    unlockHint: "仅限付费层（Tier 1+）",
    useCases: ["文字/图片一键生成可用 WASD 实时探索的交互世界"],
    models: [
      { id: "models/genie-4", label: "Genie 4", tier: "paid", quotaHint: "免费层 0/0", note: "交互世界生成模型" },
    ],
  },
  {
    id: "paid-music-offline",
    title: "离线高保真音乐生成 (Lyria 3)",
    subtitle: "生成完整编曲、带人声或器乐的高保真音频作品",
    apiSurface: "Interactions API (Music Output)",
    unlockHint: "免费层 0/0，需 Tier 1 及以上",
    useCases: ["独立制作完整曲目、短片段配乐（Clip）"],
    models: [
      { id: "lyria-3.5", label: "Lyria 3.5", tier: "paid", quotaHint: "免费层 0/0", note: "高保真音乐生成" },
    ],
  },
  {
    id: "paid-deep-agents",
    title: "深度研究与电脑操控 Agent",
    subtitle: "后台长时多源深度调研与浏览器/界面操控",
    apiSurface: "Interactions API (v1beta Background Agent)",
    unlockHint: "免费层 0/0，需 Tier 1 及以上",
    useCases: ["自动全网调研并输出带引用的长篇研究报告", "自动化界面操作代理"],
    models: [
      { id: "deep-research-preview-04-2026", label: "Deep Research Preview", tier: "paid", quotaHint: "免费层 0/0", note: "后台深度研究 Agent" },
      { id: "computer-use-preview", label: "Computer Use Preview", tier: "paid", quotaHint: "免费层 0/0", note: "界面自动化操控" },
    ],
  },
];

export const FREE_MODEL_IDS = new Set<string>(
  FREE_SCENARIOS.flatMap((scenario) => scenario.models.map((m) => m.id)),
);
