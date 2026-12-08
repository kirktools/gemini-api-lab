# 付费部分（Paid Tier — 暂未启用）

本目录用于后续存放需要绑定 Google Cloud 结算账号（Tier 1 及以上）才能调用的付费专属模型测试模块：

- **旗舰推理**：`gemini-4-carbon`、`gemini-4-neon`、`gemini-4-argon`
- **图像生成与编辑**：`gemini-nano-banana-2.1`、`gemini-3-pro-image`、`gemini-3.1-flash-lite-image`
- **视频生成与编辑**：`gemini-omni-1.2-flash`
- **实时交互世界模拟**：`models/genie-4`
- **离线高保真音乐**：`lyria-3.5`
- **深度研究与电脑操控**：`deep-research-preview-04-2026`、`computer-use-preview`

## 安全锁说明

在本地 `.env` 中，默认 `ALLOW_PAID_MODELS=false`，后端 `server/client.ts` 会强制拦截不在免费白名单中的模型，避免意外产生费用。
当你给付费测试项目绑定结算并准备测试付费模型时，在本地 `.env` 配置 `GEMINI_PAID_API_KEY` 与 `ALLOW_PAID_MODELS=true`（或在静态页面顶部填入付费 Key 并解锁安全锁）即可直接运行。
