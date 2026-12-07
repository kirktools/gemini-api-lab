import React, { useState } from "react";
import { postScenario, type ApiResult } from "../api";
import { ResultInspector } from "./ResultInspector";

interface Props {
  allowPaidModels: boolean;
}

type PresetId = "beauty" | "color" | "idphoto" | "generate";

const PRESETS: Record<PresetId, { label: string; prompt: string }> = {
  beauty: {
    label: "自然美颜与肤质精修",
    prompt:
      "Perform natural portrait retouching: gently smooth minor skin blemishes and under-eye shadows while preserving natural skin texture, facial identity, hair strands, and clothing details. Keep lighting balanced and realistic, avoid over-smoothing.",
  },
  color: {
    label: "光影与电影感调色",
    prompt:
      "Enhance lighting and color grading with a clean cinematic daylight look: improve dynamic range, add subtle warm highlights and crisp contrast while keeping the subject completely faithful to the original photo.",
  },
  idphoto: {
    label: "人像换纯净浅蓝底",
    prompt:
      "Replace the background cleanly with a studio-grade solid soft light-blue backdrop suitable for a professional profile photo. Keep the person's face, hair edges, expression, and outfit unchanged.",
  },
  generate: {
    label: "纯文生图（无需上传）",
    prompt:
      "A clean, minimalist macOS desktop workspace on a warm wooden desk, soft morning sunlight, studio product photography style, crisp details.",
  },
};

export const PaidImageEditPanel: React.FC<Props> = ({ allowPaidModels }) => {
  const [activePreset, setActivePreset] = useState<PresetId>("beauty");
  const [model, setModel] = useState("gemini-nano-banana-2.1");
  const [prompt, setPrompt] = useState(PRESETS.beauty.prompt);
  const [imageBase64, setImageBase64] = useState("");
  const [imageMimeType, setImageMimeType] = useState("image/jpeg");
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<
    ApiResult<{ imageBase64: string; mimeType: string; text: string }> | null
  >(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      setImagePreview(dataUrl);
      setImageMimeType(file.type || "image/jpeg");
      setImageBase64(dataUrl.split(",")[1] || "");
    };
    reader.readAsDataURL(file);
  };

  const applyPreset = (id: PresetId) => {
    setActivePreset(id);
    setPrompt(PRESETS[id].prompt);
    setResult(null);
  };

  const run = async () => {
    setLoading(true);
    const res = await postScenario<{ imageBase64: string; mimeType: string; text: string }>(
      "/api/paid/image-edit",
      {
        model,
        prompt,
        imageBase64: imageBase64 || undefined,
        imageMimeType: imageBase64 ? imageMimeType : undefined,
      },
    );
    setResult(res);
    setLoading(false);
  };

  const outputDataUrl =
    result?.ok && result.data.imageBase64
      ? `data:${result.data.mimeType};base64,${result.data.imageBase64}`
      : "";

  return (
    <div className="panel-stack">
      <div className="scenario-header card">
        <div className="card-head">
          <h2>AI 修图与美颜 (Nano Banana)</h2>
          <code>Interactions API (v1beta Image Output)</code>
        </div>
        <p className="muted">
          基于 Gemini Nano Banana 系列进行人像自然美颜、瑕疵精修、换背景、光影调色或文生图。
        </p>
        <p className="muted small">
          当前状态：
          {allowPaidModels ? (
            <span className="badge badge-warn">付费模式已开启（ALLOW_PAID_MODELS=true）</span>
          ) : (
            <span className="badge badge-ok">
              免费模式安全锁 ON（免费层该模型额度为 0/0；未来绑卡后在 .env 设 ALLOW_PAID_MODELS=true 即可直接运行）
            </span>
          )}
        </p>
      </div>

      <div className="card">
        <div className="preset-row">
          {(Object.keys(PRESETS) as PresetId[]).map((id) => (
            <button
              key={id}
              className={`btn-tab ${activePreset === id ? "active" : ""}`}
              onClick={() => applyPreset(id)}
            >
              {PRESETS[id].label}
            </button>
          ))}
        </div>

        <label className="field-block">
          选择图像模型（Tier 1+ 付费）
          <select value={model} onChange={(e) => setModel(e.target.value)}>
            <option value="gemini-nano-banana-2.1">
              Nano Banana 2.1 (gemini-nano-banana-2.1) — 默认高效修图与生成
            </option>
            <option value="gemini-3-pro-image">
              Nano Banana Pro (gemini-3-pro-image) — 最高质量细节精修
            </option>
            <option value="gemini-3.1-flash-lite-image">
              Nano Banana 2 Lite (gemini-3.1-flash-lite-image) — 极速出图
            </option>
          </select>
        </label>

        <div className="inline-tools">
          <label className="file-btn">
            上传待修图片（人像 / 照片 / 截图）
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
              清除原图
            </button>
          )}
        </div>

        {imagePreview && !outputDataUrl && (
          <div className="preview-box">
            <img src={imagePreview} alt="source" />
          </div>
        )}

        <label className="field-block">
          修图 / 美颜指令（可自由调整细节要求）
          <textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        </label>

        <div className="action-row">
          <button className="btn-primary" disabled={loading || !prompt.trim()} onClick={run}>
            {loading ? "生成修图中..." : "执行修图 / 生成"}
          </button>
        </div>
      </div>

      {result?.ok && (outputDataUrl || result.data.text) && (
        <div className="card">
          <h4>前后对比</h4>
          <div className="compare-grid">
            {imagePreview && (
              <div className="compare-pane">
                <div className="muted small">原图</div>
                <img src={imagePreview} alt="before" />
              </div>
            )}
            {outputDataUrl && (
              <div className="compare-pane">
                <div className="muted small">AI 修图结果</div>
                <img src={outputDataUrl} alt="after" />
              </div>
            )}
          </div>
          {result.data.text && <pre className="output-text">{result.data.text}</pre>}
        </div>
      )}

      <ResultInspector
        result={result}
        loading={loading}
        loadingHint="图像生成与编辑通常需要 8–20 秒。"
      />
    </div>
  );
};
