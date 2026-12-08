# Gemini API Lab

本地交互式 **Google Gemini API 能力测试台**（TypeScript / Node + React），按**免费部分（8 大使用场景）**与**付费部分（Tier 1+ 分类占位）**拆分，帮助你快速探索这些 API 的实际能力与接入方式。

## 特性与隐私安全设计

- **免费/付费双 Key 自动分流**：本地 `.env` 支持分开配置 `GEMINI_API_KEY`（免费项目，专供 `/api/free/*` 与 `/ws/live`）和 `GEMINI_PAID_API_KEY`（付费 Tier 1+ 项目，专供 `/api/paid/*`），避免误用付费 Key 跑免费实验。
- **免费模式安全锁（Free Tier Guard）**：后端 `server/client.ts` 默认只允许调用免费白名单内的模型（`ALLOW_PAID_MODELS=false`），从服务端拦截误调付费模型。
- **隐私严格隔离**：`.env` 与 `.local/` 已被 `.gitignore` 排除；页面临时输入的 API Key 仅存当前浏览器 `sessionStorage`，通过本机请求头传给 `127.0.0.1:8787`；Live API 通过本机 WebSocket 代理转发，不向前端暴露 `.env` 密钥。
- **Web + CLI 双栖**：所有免费场景均拆分为独立 TypeScript 模块（`server/scenarios/free/`），既可在 Web 页面一键体验，也可通过 `pnpm scenario <name>` 单独命令行直跑。

## 免费部分：8 大使用场景

| # | 场景分类 | 免费可用模型 | 交互深度 |
| :-: | :--- | :--- | :--- |
| 1 | 通用文本与多模态理解 | `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-4-hydrogen`, `gemini-3.1-flash-lite`, `gemma-4-31b-it`, `gemma-4-26b-a4b-it` | 完整（含英译中 / JSON 提取 / 示例报错图识图预设） |
| 2 | 校准决策与分类路由 | `gemini-decision-1`（Decisions API，免费 200 RPM） | 完整（剪贴板智能路由 + 隐私检测 / 满意度打分） |
| 3 | 语义向量与检索 | `gemini-embedding-2`, `gemini-embedding-001` | 完整（跨语言语义相似度排序） |
| 4 | 语音合成 (TTS) | `gemini-3.8-flash-lite-tts`, `gemini-3.8-flash-tts` | 完整（WAV 试听 + 一键送到 ASR 闭环） |
| 5 | 语音转文字 (ASR) | `gemini-3.5-transcribe` | 完整（接收 TTS 闭环 / 浏览器录音 / 文件上传） |
| 6 | 实时语音 / 同声传译 | `gemini-3.8-live`, `gemini-3.8-live-extended-thinking`, `gemini-3.5-live-translate-preview`, `gemini-3.5-transcribe-live` | 完整（本地 WS 代理 + 16kHz 麦克风推流 + 24kHz 实时播放） |
| 7 | 实时音乐生成 | `models/lyria-realtime-exp` | 最小演示（采集数秒实时流并封装 WAV 试听） |
| 8 | 前沿专项：托管 Agent 与空间推理 | `antigravity-preview-09-2026`, `gemini-robotics-er-1.5-preview` | 最小演示（云端沙箱代码执行 / 2D 空间坐标定位） |

## 付费部分（占位）

位于 `server/scenarios/paid/` 与 Web 端「付费模型分类占位」页，整理了旗舰推理（Carbon/Neon/Argon）、图像生成（Nano Banana）、视频生成（Omni 1.2）、交互世界（Genie 4）、离线音乐（Lyria 3）及深度研究/电脑操控 Agent，待后续绑定结算后再按需启用。

## 快速开始

```bash
cd gemini-api-lab

# 1. 复制环境变量模板并填入 Google AI Studio API Key（也可不填，直接在网页顶部临时输入）
cp .env.example .env

# 2. 启动本地 API 服务 (127.0.0.1:8787) + Web Playground (localhost:5173)
pnpm dev
```

打开浏览器访问 `http://localhost:5173` 即可使用。

## 纯静态站点部署（GitHub Pages / Vercel / Cloudflare Pages）

本项目已内置**本地代理 / 纯静态直连双模式**：
- 执行 `pnpm build` 生成纯静态产物 `dist/web/`（已启用相对资源路径 `base: "./"` 与零依赖 Hash 路由）。
- 直接将 `dist/web/` 部署到任意静态托管平台即可使用：访问时页面会自动探测到无本地后端并切换为**纯静态直连模式**，用户在顶部点击「配置 API Key」填入自己的免费 Key（以及可选的付费专属 Key），请求由浏览器直接发往 Google 官方端点，Key 仅存当前浏览器 `sessionStorage`，关闭标签页自动清除。

## 常用命令

```bash
# 类型检查（后端 + 前端）
pnpm check

# 构建前端产物 + 全量类型检查
pnpm build

# 命令行单独运行某个免费场景（读取 .env 中的 GEMINI_API_KEY）
pnpm scenario text
pnpm scenario decisions
pnpm scenario embeddings
pnpm scenario tts
pnpm scenario antigravity
```
