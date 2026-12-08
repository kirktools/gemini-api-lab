import React, { useEffect, useRef, useState } from "react";
import { getSessionApiKey, postScenario, type ApiResult } from "../api";
import { ResultInspector } from "./ResultInspector";

const PaidLockNotice: React.FC<{ allowPaidModels: boolean }> = ({ allowPaidModels }) => (
  <p className="muted small">
    当前状态：
    {allowPaidModels ? (
      <span className="badge badge-warn">付费模式已开启（自动走 GEMINI_PAID_API_KEY）</span>
    ) : (
      <span className="badge badge-ok">
        免费模式安全锁 ON（如需运行，请在 .env 设置 ALLOW_PAID_MODELS=true 并重启）
      </span>
    )}
  </p>
);

/* ---------------- 付费 1：旗舰推理与代码模型 ---------------- */
export const PaidFlagshipPanel: React.FC<{ allowPaidModels: boolean }> = ({ allowPaidModels }) => {
  const [activePreset, setActivePreset] = useState<"arch" | "audit" | "translate">("arch");
  const [model, setModel] = useState("gemini-4-neon");
  const [thinkingLevel, setThinkingLevel] = useState<"low" | "medium" | "high">("medium");
  const [systemInstruction, setSystemInstruction] = useState(
    "You are a senior systems architect. Give concise, actionable engineering advice in Chinese.",
  );
  const [prompt, setPrompt] = useState(
    "设计一个 macOS 剪贴板工具的本地+云端分层隐私架构：如何在保证零明文密钥泄露的前提下，支持可选的云端 AI 分类与语义检索？给出关键数据流和边界清单。",
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApiResult<{ text: string }> | null>(null);

  const applyPreset = (id: "arch" | "audit" | "translate") => {
    setActivePreset(id);
    setResult(null);
    if (id === "arch") {
      setModel("gemini-4-neon");
      setThinkingLevel("medium");
      setSystemInstruction("You are a senior systems architect. Give concise, actionable engineering advice in Chinese.");
      setPrompt(
        "设计一个 macOS 剪贴板工具的本地+云端分层隐私架构：如何在保证零明文密钥泄露的前提下，支持可选的云端 AI 分类与语义检索？给出关键数据流和边界清单。",
      );
    } else if (id === "audit") {
      setModel("gemini-4-carbon");
      setThinkingLevel("high");
      setSystemInstruction("You are a security reviewer. Point out concrete failure modes and mitigations in Chinese.");
      setPrompt(
        "审查以下思路的安全隐患：浏览器纯静态页让用户输入 Gemini API Key 存入 localStorage，并直接从前端发起 WebSocket 连接。给出 3 个最主要风险和改进建议。",
      );
    } else {
      setModel("gemini-4-argon");
      setThinkingLevel("low");
      setSystemInstruction("Provide a faithful, idiomatic Simplified Chinese technical translation.");
      setPrompt(
        "By decoupling ephemeral session tokens from long-lived API credentials, client applications can establish direct low-latency media streams without exposing secret keys in browser bundles.",
      );
    }
  };

  const run = async () => {
    setLoading(true);
    const res = await postScenario<{ text: string }>("/api/paid/flagship", {
      model,
      prompt,
      systemInstruction,
      thinkingLevel,
    });
    setResult(res);
    setLoading(false);
  };

  return (
    <div className="panel-stack">
      <div className="scenario-header card">
        <div className="card-head">
          <h2>旗舰推理与代码模型 (Gemini 4)</h2>
          <code>Interactions API (v1beta)</code>
        </div>
        <p className="muted">
          体验 Gemini 4 Carbon（最强深度推理）、Neon（旗舰高速主力）和 Argon（高效交互编程）。
        </p>
        <PaidLockNotice allowPaidModels={allowPaidModels} />
      </div>

      <div className="card">
        <div className="preset-row">
          <button
            className={`btn-tab ${activePreset === "arch" ? "active" : ""}`}
            onClick={() => applyPreset("arch")}
          >
            预设 1：系统架构设计 (Neon)
          </button>
          <button
            className={`btn-tab ${activePreset === "audit" ? "active" : ""}`}
            onClick={() => applyPreset("audit")}
          >
            预设 2：深度安全审计 (Carbon)
          </button>
          <button
            className={`btn-tab ${activePreset === "translate" ? "active" : ""}`}
            onClick={() => applyPreset("translate")}
          >
            预设 3：高保真技术翻译 (Argon)
          </button>
        </div>

        <div className="form-grid">
          <label>
            选择旗舰模型
            <select value={model} onChange={(e) => setModel(e.target.value)}>
              <option value="gemini-4-neon">Gemini 4 Neon — 旗舰高速综合主力</option>
              <option value="gemini-4-carbon">Gemini 4 Carbon — 最强前沿深度推理</option>
              <option value="gemini-4-argon">Gemini 4 Argon — 高效编程与研究</option>
            </select>
          </label>
          <label>
            推理思考深度 (thinking_level)
            <select
              value={thinkingLevel}
              onChange={(e) => setThinkingLevel(e.target.value as "low" | "medium" | "high")}
            >
              <option value="low">low（最快）</option>
              <option value="medium">medium（均衡）</option>
              <option value="high">high（深度推理）</option>
            </select>
          </label>
        </div>

        <label className="field-block">
          系统指令
          <input
            type="text"
            value={systemInstruction}
            onChange={(e) => setSystemInstruction(e.target.value)}
          />
        </label>

        <label className="field-block">
          测试任务 (Prompt)
          <textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        </label>

        <div className="action-row">
          <button className="btn-primary" disabled={loading || !prompt.trim()} onClick={run}>
            {loading ? "推理中..." : "运行旗舰推理"}
          </button>
        </div>
      </div>

      {result?.ok && (
        <div className="card">
          <h4>模型输出</h4>
          <pre className="output-text">{result.data.text}</pre>
        </div>
      )}
      <ResultInspector
        result={result}
        loading={loading}
        loadingHint="深度思考模型（如 Carbon / high）可能需要 10–40 秒。"
      />
    </div>
  );
};

/* ---------------- 付费 3：视频生成与编辑 (Omni 1.2 Flash) ---------------- */
export const PaidVideoPanel: React.FC<{ allowPaidModels: boolean }> = ({ allowPaidModels }) => {
  const [prompt, setPrompt] = useState(
    "A cinematic 5-second slow push-in shot of a minimalist developer desk at sunrise, warm golden light streaming across a silver laptop and a ceramic coffee cup, gentle ambient steam rising, crisp 4K studio look.",
  );
  const [imageBase64, setImageBase64] = useState("");
  const [imageMimeType, setImageMimeType] = useState("image/png");
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<
    ApiResult<{ videoBase64: string; videoUri: string; mimeType: string; text: string }> | null
  >(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      setImagePreview(dataUrl);
      setImageMimeType(file.type || "image/png");
      setImageBase64(dataUrl.split(",")[1] || "");
    };
    reader.readAsDataURL(file);
  };

  const run = async () => {
    setLoading(true);
    const res = await postScenario<{
      videoBase64: string;
      videoUri: string;
      mimeType: string;
      text: string;
    }>("/api/paid/video", {
      model: "gemini-omni-1.2-flash",
      prompt,
      imageBase64: imageBase64 || undefined,
      imageMimeType: imageBase64 ? imageMimeType : undefined,
    });
    setResult(res);
    setLoading(false);
  };

  const videoSrc = result?.ok
    ? result.data.videoBase64
      ? `data:${result.data.mimeType};base64,${result.data.videoBase64}`
      : result.data.videoUri
    : "";

  return (
    <div className="panel-stack">
      <div className="scenario-header card">
        <div className="card-head">
          <h2>视频生成与编辑 (Omni 1.2 Flash)</h2>
          <code>gemini-omni-1.2-flash</code>
        </div>
        <p className="muted">支持文生视频或上传首帧参考图生视频（含原生同步音效）。</p>
        <PaidLockNotice allowPaidModels={allowPaidModels} />
      </div>

      <div className="card">
        <div className="inline-tools">
          <label className="file-btn">
            上传首帧参考图（可选）
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} />
          </label>
          {imagePreview && (
            <button
              className="btn-ghost"
              onClick={() => {
                setImageBase64("");
                setImagePreview("");
              }}
            >
              移除参考图
            </button>
          )}
        </div>

        {imagePreview && (
          <div className="preview-box">
            <img src={imagePreview} alt="first frame" />
          </div>
        )}

        <label className="field-block">
          视频脚本与镜头描述
          <textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        </label>

        <div className="action-row">
          <button className="btn-primary" disabled={loading || !prompt.trim()} onClick={run}>
            {loading ? "视频渲染中..." : "生成短视频"}
          </button>
        </div>
      </div>

      {result?.ok && videoSrc && (
        <div className="card">
          <h4>生成结果</h4>
          <video controls src={videoSrc} className="video-player" />
        </div>
      )}
      <ResultInspector
        result={result}
        loading={loading}
        loadingHint="视频生成耗时较长（通常 30–120 秒），请耐心等待。"
      />
    </div>
  );
};

/* ---------------- 付费 4：离线高保真音乐生成 (Lyria 3.5) ---------------- */
export const PaidMusicOfflinePanel: React.FC<{ allowPaidModels: boolean }> = ({
  allowPaidModels,
}) => {
  const [prompt, setPrompt] = useState(
    "Upbeat acoustic indie folk track with warm fingerpicked guitar, soft brush drums, and a hopeful morning atmosphere, instrumental.",
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<
    ApiResult<{ audioBase64: string; mimeType: string; text: string }> | null
  >(null);

  const run = async () => {
    setLoading(true);
    const res = await postScenario<{ audioBase64: string; mimeType: string; text: string }>(
      "/api/paid/music-offline",
      { model: "lyria-3.5", prompt },
    );
    setResult(res);
    setLoading(false);
  };

  return (
    <div className="panel-stack">
      <div className="scenario-header card">
        <div className="card-head">
          <h2>离线高保真音乐生成 (Lyria 3.5)</h2>
          <code>lyria-3.5</code>
        </div>
        <p className="muted">一次性生成完整高保真器乐或人声曲目（区别于免费区的实时流式 Lyria RealTime）。</p>
        <PaidLockNotice allowPaidModels={allowPaidModels} />
      </div>

      <div className="card">
        <label className="field-block">
          音乐风格、乐器与情绪描述
          <textarea rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        </label>
        <div className="action-row">
          <button className="btn-primary" disabled={loading || !prompt.trim()} onClick={run}>
            {loading ? "编曲生成中..." : "生成高保真音乐"}
          </button>
        </div>
      </div>

      {result?.ok && result.data.audioBase64 && (
        <div className="card">
          <h4>试听曲目</h4>
          <audio
            controls
            src={`data:${result.data.mimeType};base64,${result.data.audioBase64}`}
            className="audio-player"
          />
        </div>
      )}
      <ResultInspector
        result={result}
        loading={loading}
        loadingHint="高保真音乐合成通常需要 15–45 秒。"
      />
    </div>
  );
};

/* ---------------- 付费 5：深度研究 Agent (Deep Research) ---------------- */
export const PaidDeepResearchPanel: React.FC<{ allowPaidModels: boolean }> = ({
  allowPaidModels,
}) => {
  const [agent, setAgent] = useState("deep-research-preview-04-2026");
  const [prompt, setPrompt] = useState(
    "对比 2026 年主流 macOS 本地端侧小模型推理框架（MLX、llama.cpp、Apple Foundation Models）在中文翻译与隐私敏感分类场景的优缺点，给出一页精简选型建议。",
  );
  const [loading, setLoading] = useState(false);
  const [pollingStatus, setPollingStatus] = useState("");
  const [result, setResult] = useState<
    ApiResult<{ interactionId: string; status: string; text: string }> | null
  >(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => () => stopPolling(), []);

  const run = async () => {
    stopPolling();
    setLoading(true);
    setPollingStatus("正在提交后台深度研究任务...");
    const startRes = await postScenario<{
      interactionId: string;
      status: string;
      text: string;
    }>("/api/paid/deep-research", { agent, prompt });

    setResult(startRes);
    if (!startRes.ok) {
      setLoading(false);
      setPollingStatus("");
      return;
    }

    const interactionId = startRes.data.interactionId;
    if (startRes.data.status === "completed") {
      setLoading(false);
      setPollingStatus("");
      return;
    }

    setPollingStatus(`任务已创建（${interactionId}），正在后台联网调研，每 5 秒自动轮询...`);
    pollTimerRef.current = setInterval(async () => {
      try {
        const headers: Record<string, string> = {};
        const sessionKey = getSessionApiKey();
        if (sessionKey) headers["x-gemini-api-key"] = sessionKey;
        const r = await fetch(`/api/paid/deep-research/${encodeURIComponent(interactionId)}`, {
          headers,
        });
        const pollRes = (await r.json()) as ApiResult<{
          interactionId: string;
          status: string;
          text: string;
        }>;
        setResult(pollRes);
        if (!pollRes.ok) {
          stopPolling();
          setLoading(false);
          setPollingStatus("");
          return;
        }
        const st = pollRes.data.status;
        if (st === "completed" || st === "failed" || st === "cancelled") {
          stopPolling();
          setLoading(false);
          setPollingStatus("");
        } else {
          setPollingStatus(`后台研究中（当前状态：${st}），请耐心等待...`);
        }
      } catch {
        // keep polling on transient network blip
      }
    }, 5000);
  };

  return (
    <div className="panel-stack">
      <div className="scenario-header card">
        <div className="card-head">
          <h2>深度研究 Agent (Deep Research)</h2>
          <code>Interactions API (v1beta background)</code>
        </div>
        <p className="muted">后台自动执行多轮搜索、交叉验证并输出带引用的结构化研究报告。</p>
        <PaidLockNotice allowPaidModels={allowPaidModels} />
      </div>

      <div className="card">
        <label className="field-block">
          选择研究 Agent
          <select value={agent} onChange={(e) => setAgent(e.target.value)}>
            <option value="deep-research-preview-04-2026">Deep Research（快速互动研究）</option>
            <option value="deep-research-max-preview-04-2026">Deep Research Max（极致深度）</option>
          </select>
        </label>

        <label className="field-block">
          研究课题
          <textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        </label>

        <div className="action-row">
          <button className="btn-primary" disabled={loading || !prompt.trim()} onClick={run}>
            {loading ? "后台研究中..." : "启动深度研究"}
          </button>
          {loading && (
            <button
              className="btn-ghost"
              onClick={() => {
                stopPolling();
                setLoading(false);
                setPollingStatus("");
              }}
            >
              停止轮询
            </button>
          )}
        </div>
      </div>

      {result?.ok && result.data.text && (
        <div className="card">
          <h4>研究报告（状态：{result.data.status}）</h4>
          <pre className="output-text">{result.data.text}</pre>
        </div>
      )}
      <ResultInspector result={result} loading={loading} loadingHint={pollingStatus} />
    </div>
  );
};

/* ---------------- 付费 6：实时交互世界模拟 (Genie 4) ---------------- */
export const PaidGenieWorldPanel: React.FC<{ allowPaidModels: boolean }> = ({
  allowPaidModels,
}) => {
  return (
    <div className="panel-stack">
      <div className="scenario-header card">
        <div className="card-head">
          <h2>实时交互世界模拟 (Genie 4)</h2>
          <code>models/genie-4 · Live Interactions (WebRTC/WS)</code>
        </div>
        <p className="muted">
          输入一段场景描述或参考图，实时生成 16:9 24fps 视频 + 48kHz 立体声可交互世界，支持 WASD/方向键操控探索与中途文字引导。
        </p>
        <PaidLockNotice allowPaidModels={allowPaidModels} />
      </div>

      <div className="card">
        <h4>架构说明与后续扩展</h4>
        <p className="muted">
          Genie 4 属于持续按秒计费的实时 WebRTC 视频流引擎（需 <code>interactions.auth_tokens</code> 签发短时令牌 + 浏览器端 <code>RTCPeerConnection</code> + 键盘事件循环 + 结束时必须调用 <code>complete()</code> 停止计费）。
        </p>
        <p className="muted">
          为避免实验页面误开长流持续产生费用，当前暂保留为安全说明页；如果你后面想单独体验 Genie 4 可交互 3D 世界，我可以再帮你专门加上带「倒计时自动断流保护」的 WebRTC 画布模块。
        </p>
      </div>
    </div>
  );
};
