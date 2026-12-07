export interface ApiSuccess<T = unknown> {
  ok: true;
  model: string;
  durationMs: number;
  data: T;
  usage?: Record<string, unknown>;
  raw?: unknown;
}

export interface ApiFailure {
  ok: false;
  code: string;
  message: string;
  hint?: string;
}

export type ApiResult<T = unknown> = ApiSuccess<T> | ApiFailure;

const SESSION_KEY_STORAGE = "gemini_api_lab_session_key";

export function getSessionApiKey(): string {
  return sessionStorage.getItem(SESSION_KEY_STORAGE) || "";
}

export function setSessionApiKey(key: string): void {
  const trimmed = key.trim();
  if (trimmed) {
    sessionStorage.setItem(SESSION_KEY_STORAGE, trimmed);
  } else {
    sessionStorage.removeItem(SESSION_KEY_STORAGE);
  }
}

export async function postScenario<T>(
  path: string,
  body: Record<string, unknown>,
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const sessionKey = getSessionApiKey();
  if (sessionKey) {
    headers["x-gemini-api-key"] = sessionKey;
  }

  try {
    const res = await fetch(path, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    return (await res.json()) as ApiResult<T>;
  } catch (error) {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: error instanceof Error ? error.message : String(error),
      hint: "请确认本地 API 服务（pnpm dev）已正常启动。",
    };
  }
}

/**
 * Generates a self-contained sample UI screenshot PNG (base64, without data URL prefix)
 * so users can test multimodal vision & Robotics-ER spatial pointing with one click.
 */
export function generateSampleScreenshotPng(): { base64: string; dataUrl: string } {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { base64: "", dataUrl: "" };

  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, 640, 360);

  // Dialog card
  ctx.fillStyle = "#1f2937";
  ctx.strokeStyle = "#374151";
  ctx.lineWidth = 2;
  ctx.fillRect(50, 44, 540, 272);
  ctx.strokeRect(50, 44, 540, 272);

  // Header
  ctx.fillStyle = "#f9fafb";
  ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
  ctx.fillText("Deployment Warning — Build #408", 80, 92);

  // Alert box
  ctx.fillStyle = "#451a03";
  ctx.fillRect(80, 115, 480, 74);
  ctx.fillStyle = "#fcd34d";
  ctx.font = "15px monospace";
  ctx.fillText("HTTP 503: Upstream model pool temporarily overloaded.", 96, 146);
  ctx.fillText("Retry with exponential backoff or switch to Flash-Lite.", 96, 172);

  // Primary button
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(80, 224, 170, 44);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("Retry Deploy", 118, 252);

  // Secondary button
  ctx.fillStyle = "#374151";
  ctx.fillRect(272, 224, 150, 44);
  ctx.fillStyle = "#e5e7eb";
  ctx.fillText("Cancel", 322, 252);

  const dataUrl = canvas.toDataURL("image/png");
  return { base64: dataUrl.split(",")[1] || "", dataUrl };
}
