<div align="center">

<img src="public/favicon.svg" alt="Gemini API Lab Icon" width="64" height="64" />

# Gemini API Lab

**Google Gemini API 交互式能力测试台（免费 8 大场景 + 付费 6 大分类 · 支持纯静态直连与本地代理双模式）**

[在线体验](https://kirktools.github.io/gemini-api-lab/) · [功能亮点](#功能亮点) · [隐私与安全边界](#隐私与安全边界) · [快速开始](#快速开始) · [常用命令](#常用命令)

</div>

---

## 功能亮点

- **免费 / 付费清晰分区**：严格区分 Google AI Studio 免费层可用能力（8 大使用场景）与 Tier 1+ 付费专属能力（6 大分类），内置免费模式安全锁防误点扣费。
- **双模式零配置切换**：
  - **纯静态直连模式（GitHub Pages / Vercel / Cloudflare Pages）**：浏览器直接通过官方 `@google/genai` 连 Google API（含 Live API 实时语音），无需自建服务器。
  - **本地代理模式（`pnpm dev`）**：自动读取本地 `.env` 双 Key，并通过本机 WebSocket 代理转发 Live API。
- **双 Key 自动分流**：支持填 1 个默认 Key，也支持额外选填「付费专属 Key」，实现免费项目与付费项目物理隔离。
- **开箱即用 + 可观测**：内置一键测试预设、内置报错示例图、TTS→ASR 闭环联动、自定义 Decisions 问题与 JSON Schema 编辑，实时展示请求耗时、Token 用量与原始响应 JSON。

---

## 隐私与安全边界

- **零第三方云端中转**：纯静态模式下所有请求由你的浏览器直连 Google 官方域名（`generativelanguage.googleapis.com`），不经任何中间服务器，无埋点统计。
- **Key 不落盘**：页面输入的 API Key 仅存在当前浏览器 `sessionStorage`，关闭标签页自动清除；本地 `.env` 与 `.local/` 已被 `.gitignore` 排除。
- **注意 Google 免费层条款**：使用未绑卡的免费项目 API Key 时，Google 默认可能将请求内容用于改进模型，**请勿在免费层测试中提交敏感信息或真实密码**；绑定结算的付费项目（Paid Services）不用于训练。

---

## 能力矩阵

### 免费部分（8 大使用场景）

| # | 场景分类 | 免费可用模型 | 交互能力 |
| :-: | :--- | :--- | :--- |
| 1 | 通用文本与多模态理解 | `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-4-hydrogen`, `gemini-3.1-flash-lite`, `gemma-4-31b-it`, `gemma-4-26b-a4b-it` | 英译中 / 自定义 JSON Schema / 识图预设与上传 |
| 2 | 校准决策与分类路由 | `gemini-decision-1`（Decisions API，200 RPM） | 可视化增删改是非 / 单选 / 打分题，展示校准概率条 |
| 3 | 语义向量与检索 | `gemini-embedding-2`, `gemini-embedding-001` | 跨语言语义相似度排序 |
| 4 | 语音合成 (TTS) | `gemini-3.8-flash-lite-tts`, `gemini-3.8-flash-tts` | 风格/音色控制 + WAV 试听 + 一键送到 ASR 闭环 |
| 5 | 语音转文字 (ASR) | `gemini-3.5-transcribe` | 接收 TTS 闭环 / 浏览器录音 / 音频文件上传 |
| 6 | 实时语音 / 同声传译 | `gemini-3.8-live`, `gemini-3.8-live-extended-thinking`, `gemini-3.5-live-translate-preview`, `gemini-3.5-transcribe-live` | 双向 16kHz 麦克风推流 + 24kHz 实时语音与字幕 |
| 7 | 实时音乐生成 | `models/lyria-realtime-exp` | 最小演示：实时生成音乐流并封装 WAV 试听 |
| 8 | 前沿专项：托管 Agent 与空间推理 | `antigravity-preview-09-2026`, `gemini-robotics-er-1.5-preview` | 云端沙箱代码执行 / 2D 空间坐标定位 |

### 付费部分（Tier 1+ 6 大分类）

1. **旗舰推理与代码**：`Gemini 4 Neon / Carbon / Argon`（支持 `thinking_level`）
2. **AI 修图与美颜**：`Nano Banana 2.1 / Pro / Lite`（自然美颜 / 调色 / 换底 / 前后对比）
3. **视频生成与编辑**：`Gemini Omni 1.2 Flash`（文生视频 / 首帧图生视频）
4. **离线高保真音乐**：`Lyria 3.5`
5. **深度研究 Agent**：`Deep Research / Max`（后台启动 + 5 秒自动轮询）
6. **实时交互世界模拟**：`Genie 4`（架构与计费安全说明）

---

## 快速开始

### 方式 1：直接在线使用
访问 [https://kirktools.github.io/gemini-api-lab/](https://kirktools.github.io/gemini-api-lab/)，点击顶部 **「配置 API Key」** 填入你在 [Google AI Studio](https://aistudio.google.com/apikey) 申请的 API Key 即可体验。

### 方式 2：本地运行
```bash
git clone https://github.com/kirktools/gemini-api-lab.git
cd gemini-api-lab
pnpm install

# 可选：复制环境变量模板填入免费/付费 Key（也可直接在网页顶部临时输入）
cp .env.example .env

# 启动本地 API 服务 (127.0.0.1:8787) + Web Playground (http://localhost:5173)
pnpm dev
```

---

## 常用命令

```bash
# 公开内容隐私自检 + 前后端 TypeScript 类型检查
pnpm check

# 构建纯静态产物到 dist/web/
pnpm build

# 命令行单独运行某个免费场景（读取 .env 中的 GEMINI_API_KEY）
pnpm scenario text
pnpm scenario decisions
pnpm scenario embeddings
pnpm scenario tts
pnpm scenario antigravity
```

## License

[MIT](./LICENSE)
