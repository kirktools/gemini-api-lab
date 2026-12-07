import React, { useEffect, useState } from "react";
import type { ApiResult } from "../api";

interface Props {
  result: ApiResult | null;
  loading: boolean;
  loadingHint?: string;
}

export const ResultInspector: React.FC<Props> = ({ result, loading, loadingHint }) => {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!loading) {
      setElapsedSec(0);
      return;
    }
    const started = Date.now();
    const timer = setInterval(() => {
      setElapsedSec((Date.now() - started) / 1000);
    }, 200);
    return () => clearInterval(timer);
  }, [loading]);

  if (loading) {
    return (
      <div className="inspector loading-box">
        <div>
          <span className="spinner" /> 正在请求 Gemini API...（已等待 {elapsedSec.toFixed(1)}s）
        </div>
        {loadingHint && <p className="muted small">{loadingHint}</p>}
      </div>
    );
  }

  if (!result) return null;

  if (!result.ok) {
    return (
      <div className="inspector error-box">
        <div className="inspector-meta">
          <span className="badge badge-danger">{result.code}</span>
        </div>
        <p className="error-msg">{result.message}</p>
        {result.hint && <p className="error-hint">排查建议：{result.hint}</p>}
      </div>
    );
  }

  const usage = result.usage as Record<string, number | undefined> | undefined;

  return (
    <div className="inspector success-box">
      <div className="inspector-meta">
        <span className="badge badge-ok">200 OK</span>
        <span className="meta-chip">模型：{result.model}</span>
        <span className="meta-chip">耗时：{result.durationMs} ms</span>
        {usage?.total_tokens !== undefined && (
          <span className="meta-chip">
            Tokens：{usage.total_tokens}
            {usage.total_input_tokens !== undefined ? ` (入 ${usage.total_input_tokens}` : ""}
            {usage.total_output_tokens !== undefined ? ` / 出 ${usage.total_output_tokens})` : ""}
          </span>
        )}
      </div>
      <details className="raw-details">
        <summary>查看原始响应 JSON（便于学习接口结构）</summary>
        <pre>{JSON.stringify(result.raw ?? result.data, null, 2)}</pre>
      </details>
    </div>
  );
};
