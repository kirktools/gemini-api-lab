import { pollDirectDeepResearch, runDirectScenario } from "./directClient";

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
export type RuntimeMode = "local" | "direct";

const FREE_KEY_STORAGE = "gemini_api_lab_free_key";
const PAID_KEY_STORAGE = "gemini_api_lab_paid_key";
const DIRECT_ALLOW_PAID_STORAGE = "gemini_api_lab_direct_allow_paid";

let currentRuntimeMode: RuntimeMode = "direct";

export function setRuntimeMode(mode: RuntimeMode): void {
  currentRuntimeMode = mode;
}

export function getRuntimeMode(): RuntimeMode {
  return currentRuntimeMode;
}

export function getSessionApiKey(): string {
  return sessionStorage.getItem(FREE_KEY_STORAGE) || "";
}

export function setSessionApiKey(key: string): void {
  const trimmed = key.trim();
  if (trimmed) sessionStorage.setItem(FREE_KEY_STORAGE, trimmed);
  else sessionStorage.removeItem(FREE_KEY_STORAGE);
}

export function getSessionPaidApiKey(): string {
  return sessionStorage.getItem(PAID_KEY_STORAGE) || "";
}

export function setSessionPaidApiKey(key: string): void {
  const trimmed = key.trim();
  if (trimmed) sessionStorage.setItem(PAID_KEY_STORAGE, trimmed);
  else sessionStorage.removeItem(PAID_KEY_STORAGE);
}

export function getDirectAllowPaid(): boolean {
  return sessionStorage.getItem(DIRECT_ALLOW_PAID_STORAGE) === "true";
}

export function setDirectAllowPaid(allow: boolean): void {
  sessionStorage.setItem(DIRECT_ALLOW_PAID_STORAGE, allow ? "true" : "false");
}

function pickSessionKeyForPath(path: string): string {
  const isPaidPath = path.startsWith("/api/paid/");
  if (isPaidPath) {
    return getSessionPaidApiKey() || getSessionApiKey();
  }
  return getSessionApiKey();
}

export async function postScenario<T>(
  path: string,
  body: Record<string, unknown>,
): Promise<ApiResult<T>> {
  const key = pickSessionKeyForPath(path);

  if (currentRuntimeMode === "direct") {
    return runDirectScenario<T>(path, body, {
      apiKey: key,
      allowPaidModels: getDirectAllowPaid(),
    });
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (key) {
    headers["x-gemini-api-key"] = key;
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
      hint: "本地后端请求失败；如果你正在纯静态托管页面使用，请刷新确认已切换到纯静态直连模式。",
    };
  }
}

export async function pollDeepResearchApi(
  interactionId: string,
): Promise<ApiResult<{ interactionId: string; status: string; text: string }>> {
  const key = pickSessionKeyForPath("/api/paid/deep-research");
  if (currentRuntimeMode === "direct") {
    return pollDirectDeepResearch(interactionId, {
      apiKey: key,
      allowPaidModels: getDirectAllowPaid(),
    });
  }

  const headers: Record<string, string> = {};
  if (key) headers["x-gemini-api-key"] = key;
  const r = await fetch(`/api/paid/deep-research/${encodeURIComponent(interactionId)}`, {
    headers,
  });
  return (await r.json()) as ApiResult<{ interactionId: string; status: string; text: string }>;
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

  ctx.fillStyle = "#1f2937";
  ctx.strokeStyle = "#374151";
  ctx.lineWidth = 2;
  ctx.fillRect(50, 44, 540, 272);
  ctx.strokeRect(50, 44, 540, 272);

  ctx.fillStyle = "#f9fafb";
  ctx.font = "bold 20px system-ui, -apple-system, sans-serif";
  ctx.fillText("Deployment Warning — Build #408", 80, 92);

  ctx.fillStyle = "#451a03";
  ctx.fillRect(80, 115, 480, 74);
  ctx.fillStyle = "#fcd34d";
  ctx.font = "15px monospace";
  ctx.fillText("HTTP 503: Upstream model pool temporarily overloaded.", 96, 146);
  ctx.fillText("Retry with exponential backoff or switch to Flash-Lite.", 96, 172);

  ctx.fillStyle = "#2563eb";
  ctx.fillRect(80, 224, 170, 44);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("Retry Deploy", 118, 252);

  ctx.fillStyle = "#374151";
  ctx.fillRect(272, 224, 150, 44);
  ctx.fillStyle = "#e5e7eb";
  ctx.fillText("Cancel", 322, 252);

  const dataUrl = canvas.toDataURL("image/png");
  return { base64: dataUrl.split(",")[1] || "", dataUrl };
}
