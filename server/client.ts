import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import type { Request } from "express";
import { FREE_MODEL_IDS } from "../shared/catalog.js";

export class LabHttpError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function isPaidModelsAllowed(): boolean {
  return process.env.ALLOW_PAID_MODELS === "true";
}

export function hasEnvApiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function hasPaidEnvApiKey(): boolean {
  return Boolean(process.env.GEMINI_PAID_API_KEY?.trim());
}

export function resolveApiKey(req?: Request, explicitKey?: string): string {
  const headerKey = req?.header("x-gemini-api-key")?.trim();
  const key = explicitKey?.trim() || headerKey || process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new LabHttpError(
      401,
      "MISSING_API_KEY",
      "未检测到免费区 GEMINI_API_KEY。请在本地 .env 中配置，或在页面顶部临时填入当前会话 Key。",
    );
  }
  return key;
}

export function resolvePaidApiKey(req?: Request, explicitKey?: string): string {
  const headerKey = req?.header("x-gemini-api-key")?.trim();
  const key =
    explicitKey?.trim() ||
    headerKey ||
    process.env.GEMINI_PAID_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new LabHttpError(
      401,
      "MISSING_PAID_API_KEY",
      "未检测到付费区 GEMINI_PAID_API_KEY。请在本地 .env 中配置付费项目的 Key，或在页面顶部临时填入。",
    );
  }
  return key;
}

export function assertModelAllowed(model: string): void {
  if (isPaidModelsAllowed()) {
    return;
  }
  if (!FREE_MODEL_IDS.has(model)) {
    throw new LabHttpError(
      403,
      "PAID_MODEL_BLOCKED",
      `免费模式安全锁已拦截模型 "${model}"。该模型不在免费白名单中；如需测试付费模型，请在本地 .env 设置 ALLOW_PAID_MODELS=true。`,
    );
  }
}

export function createGenAIClient(
  apiKey: string,
  options?: { apiVersion?: "v1" | "v1beta" | "v1alpha" },
): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    ...(options?.apiVersion ? { apiVersion: options.apiVersion } : {}),
  });
}

export interface TimedEnvelope<T> {
  ok: true;
  model: string;
  durationMs: number;
  data: T;
  usage?: unknown;
  raw?: unknown;
}

export async function runTimed<T>(
  model: string,
  fn: () => Promise<{ data: T; usage?: unknown; raw?: unknown }>,
): Promise<TimedEnvelope<T>> {
  assertModelAllowed(model);
  const startedAt = Date.now();
  const result = await fn();
  return {
    ok: true,
    model,
    durationMs: Date.now() - startedAt,
    data: result.data,
    usage: result.usage,
    raw: result.raw,
  };
}

export function formatErrorResponse(error: unknown): {
  status: number;
  body: { ok: false; code: string; message: string; hint?: string };
} {
  if (error instanceof LabHttpError) {
    return {
      status: error.status,
      body: { ok: false, code: error.code, message: error.message },
    };
  }

  const errObj = error as { status?: number; message?: string; code?: string } | null;
  const rawMessage = errObj?.message || String(error);
  const status = typeof errObj?.status === "number" && errObj.status >= 400 ? errObj.status : 500;

  let hint: string | undefined;
  if (status === 429 || rawMessage.includes("429") || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    hint = "触发了免费层速率/日额度限制（RPM/TPM/RPD），可稍等片刻或切换到 Gemma 4 / Flash-Lite 等高额度模型。";
  } else if (status === 503 || rawMessage.includes("503") || rawMessage.includes("UNAVAILABLE")) {
    hint = "Google 对应模型节点当前拥堵，重试一次或切换同分类下的另一个免费模型通常即可恢复。";
  } else if (status === 401 || status === 403) {
    hint = "请检查 API Key 是否正确、项目是否开启了 Gemini API，或该模型在当前区域/层级是否可用。";
  }

  return {
    status,
    body: {
      ok: false,
      code: errObj?.code || `HTTP_${status}`,
      message: rawMessage,
      hint,
    },
  };
}
