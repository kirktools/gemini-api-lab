import { GoogleGenAI } from "@google/genai";
import { FREE_MODEL_IDS } from "../shared/catalog";
import type { ApiResult } from "./api";

export interface DirectCallOptions {
  apiKey: string;
  allowPaidModels: boolean;
}

function checkModelGuard(model: string, allowPaidModels: boolean): ApiResult<never> | null {
  if (allowPaidModels || FREE_MODEL_IDS.has(model)) return null;
  return {
    ok: false,
    code: "PAID_MODEL_BLOCKED",
    message: `免费模式安全锁已拦截模型 "${model}"。请先在页面顶部切换解锁「付费模式」后再试。`,
  };
}

function formatDirectError(error: unknown): ApiResult<never> {
  const errObj = error as { status?: number; message?: string; code?: string } | null;
  const rawMessage = errObj?.message || String(error);
  const status = typeof errObj?.status === "number" && errObj.status >= 400 ? errObj.status : 500;
  let hint: string | undefined;
  if (status === 429 || rawMessage.includes("429") || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    hint = "触发了速率/日额度限制（RPM/TPM/RPD），可稍等片刻或切换到 Gemma 4 / Flash-Lite 等高额度模型。";
  } else if (status === 503 || rawMessage.includes("503") || rawMessage.includes("UNAVAILABLE")) {
    hint = "Google 对应模型节点当前拥堵，重试一次或切换同分类下的另一个模型通常即可恢复。";
  } else if (status === 402 || rawMessage.includes("prepayment")) {
    hint = "预付款余额不足，请在 Google AI Studio 结算页充值后再试。";
  } else if (status === 401 || status === 403) {
    hint = "请检查填写的 API Key 是否正确、项目是否开启 Gemini API，或模型在当前层级是否可用。";
  }
  return {
    ok: false,
    code: errObj?.code || `HTTP_${status}`,
    message: rawMessage,
    hint,
  };
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA === 0 || normB === 0 ? 0 : dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function base64ToBytes(base64: string): Uint8Array {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function pcmToWavBase64(chunks: Uint8Array[], sampleRate = 48000, channels = 2, bits = 16): {
  base64: string;
  pcmBytes: number;
} {
  const pcmBytes = chunks.reduce((sum, c) => sum + c.length, 0);
  const wav = new Uint8Array(44 + pcmBytes);
  const view = new DataView(wav.buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcmBytes, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, (sampleRate * channels * bits) / 8, true);
  view.setUint16(32, (channels * bits) / 8, true);
  view.setUint16(34, bits, true);
  writeStr(36, "data");
  view.setUint32(40, pcmBytes, true);

  let offset = 44;
  for (const c of chunks) {
    wav.set(c, offset);
    offset += c.length;
  }
  return { base64: bytesToBase64(wav), pcmBytes };
}

function extractVideoOutput(interaction: unknown): { data?: string; uri?: string; mimeType: string } {
  const anyInt = interaction as {
    output_video?: { data?: string; uri?: string; mime_type?: string };
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; data?: string; uri?: string; mime_type?: string }>;
    }>;
  };
  if (anyInt.output_video?.data || anyInt.output_video?.uri) {
    return {
      data: anyInt.output_video.data,
      uri: anyInt.output_video.uri,
      mimeType: anyInt.output_video.mime_type || "video/mp4",
    };
  }
  for (const step of anyInt.steps ?? []) {
    if (step.type !== "model_output") continue;
    for (const part of step.content ?? []) {
      if (part.type === "video" && (part.data || part.uri)) {
        return { data: part.data, uri: part.uri, mimeType: part.mime_type || "video/mp4" };
      }
    }
  }
  return { mimeType: "video/mp4" };
}

export async function runDirectScenario<T>(
  path: string,
  body: Record<string, unknown>,
  opts: DirectCallOptions,
): Promise<ApiResult<T>> {
  if (!opts.apiKey) {
    return {
      ok: false,
      code: "MISSING_API_KEY",
      message: "纯静态直连模式：请先在页面顶部填入你的 Gemini API Key（仅存当前浏览器会话，直连 Google）。",
    };
  }

  const startedAt = Date.now();

  try {
    const aiBeta = new GoogleGenAI({ apiKey: opts.apiKey, apiVersion: "v1beta" });

    if (path === "/api/free/text-multimodal") {
      const model = String(body.model || "gemini-3.5-flash-lite");
      const blocked = checkModelGuard(model, opts.allowPaidModels);
      if (blocked) return blocked;
      const input =
        body.imageBase64 && body.imageMimeType
          ? [
              { type: "text" as const, text: String(body.prompt || "") },
              {
                type: "image" as const,
                data: String(body.imageBase64),
                mime_type: String(body.imageMimeType) as "image/png" | "image/jpeg" | "image/webp",
              },
            ]
          : String(body.prompt || "");
      const interaction = await aiBeta.interactions.create({
        model,
        input,
        ...(body.systemInstruction ? { system_instruction: String(body.systemInstruction) } : {}),
        ...(body.jsonSchema ? { response_format: body.jsonSchema as Record<string, unknown> } : {}),
        store: false,
      });
      return {
        ok: true,
        model,
        durationMs: Date.now() - startedAt,
        data: { text: interaction.output_text ?? "", interactionId: interaction.id, status: interaction.status } as T,
        usage: interaction.usage as Record<string, unknown>,
        raw: interaction,
      };
    }

    if (path === "/api/free/decisions") {
      const model = String(body.model || "gemini-decision-1");
      const blocked = checkModelGuard(model, opts.allowPaidModels);
      if (blocked) return blocked;
      const response = await aiBeta.decisions.create({
        model,
        input: String(body.input || ""),
        questions: body.questions as never,
      });
      return {
        ok: true,
        model,
        durationMs: Date.now() - startedAt,
        data: { answers: response.answers ?? {} } as T,
        usage: response.usage as Record<string, unknown>,
        raw: response,
      };
    }

    if (path === "/api/free/embeddings") {
      const model = String(body.model || "gemini-embedding-2");
      const blocked = checkModelGuard(model, opts.allowPaidModels);
      if (blocked) return blocked;
      const ai = new GoogleGenAI({ apiKey: opts.apiKey });
      const query = String(body.query || "");
      const docs = (Array.isArray(body.documents) ? body.documents : [])
        .map((d) => String(d).trim())
        .filter(Boolean);
      const responses = await Promise.all(
        [query, ...docs].map((text) => ai.models.embedContent({ model, contents: text })),
      );
      const vectors = responses.map((r) => r.embeddings?.[0]?.values ?? []);
      const queryVec = vectors[0] ?? [];
      const ranked = docs
        .map((text, index) => ({
          index,
          text,
          score: Number(cosineSimilarity(queryVec, vectors[index + 1] ?? []).toFixed(4)),
        }))
        .sort((a, b) => b.score - a.score);
      return {
        ok: true,
        model,
        durationMs: Date.now() - startedAt,
        data: { dimensions: queryVec.length, ranked } as T,
        raw: { vectorCount: vectors.length, dimensions: queryVec.length, ranked },
      };
    }

    if (path === "/api/free/tts") {
      const model = String(body.model || "gemini-3.8-flash-lite-tts");
      const blocked = checkModelGuard(model, opts.allowPaidModels);
      if (blocked) return blocked;
      const style = String(body.style || "").trim();
      const text = String(body.text || "");
      const voice = String(body.voice || "").trim();
      const interaction = await aiBeta.interactions.create({
        model,
        input: style ? `[Style: ${style}]\n${text}` : text,
        response_modalities: ["audio"],
        ...(voice ? { generation_config: { speech_config: [{ voice }] } as never } : {}),
        store: false,
      });
      const audio = interaction.output_audio;
      if (!audio?.data) throw new Error("模型未返回音频数据（output_audio 为空）。");
      return {
        ok: true,
        model,
        durationMs: Date.now() - startedAt,
        data: { audioBase64: audio.data, mimeType: audio.mime_type || "audio/wav", text: interaction.output_text ?? "" } as T,
        usage: interaction.usage as Record<string, unknown>,
        raw: { id: interaction.id, status: interaction.status, mimeType: audio.mime_type, usage: interaction.usage },
      };
    }

    if (path === "/api/free/transcribe") {
      const model = String(body.model || "gemini-3.5-transcribe");
      const blocked = checkModelGuard(model, opts.allowPaidModels);
      if (blocked) return blocked;
      const instruction =
        body.mode === "verbatim"
          ? "Transcribe this audio verbatim, preserving filler words and exact phrasing."
          : "Transcribe this audio cleanly with proper punctuation and paragraph breaks.";
      const hint = String(body.languageHint || "").trim();
      const interaction = await aiBeta.interactions.create({
        model,
        input: [
          {
            type: "audio",
            data: String(body.audioBase64 || ""),
            mime_type: String(body.mimeType || "audio/wav") as "audio/wav" | "audio/mp3" | "audio/webm" | "audio/ogg",
          },
          { type: "text", text: instruction + (hint ? ` Primary language hint: ${hint}.` : "") },
        ],
        store: false,
      });
      return {
        ok: true,
        model,
        durationMs: Date.now() - startedAt,
        data: { transcript: interaction.output_text ?? "", interactionId: interaction.id } as T,
        usage: interaction.usage as Record<string, unknown>,
        raw: interaction,
      };
    }

    if (path === "/api/free/music") {
      const model = String(body.model || "models/lyria-realtime-exp");
      const blocked = checkModelGuard(model, opts.allowPaidModels);
      if (blocked) return blocked;
      const clipSeconds = Math.min(Math.max(Number(body.durationSeconds ?? 5), 3), 10);
      const aiAlpha = new GoogleGenAI({ apiKey: opts.apiKey, apiVersion: "v1alpha" });
      const chunks: Uint8Array[] = [];
      let settled = false;
      const wav = await new Promise<{ base64: string; pcmBytes: number }>((resolve, reject) => {
        let timer: ReturnType<typeof setTimeout> | null = null;
        let sessionRef: { close: () => void } | null = null;
        const finish = (err?: Error) => {
          if (settled) return;
          settled = true;
          if (timer) clearTimeout(timer);
          try {
            sessionRef?.close();
          } catch {
            // ignore
          }
          if (err) reject(err);
          else if (chunks.length === 0) reject(new Error("未收到 Lyria RealTime 音频块。"));
          else resolve(pcmToWavBase64(chunks, 48000, 2, 16));
        };
        aiAlpha.live.music
          .connect({
            model,
            callbacks: {
              onmessage: (msg) => {
                for (const c of msg.serverContent?.audioChunks ?? []) {
                  if (c.data) chunks.push(base64ToBytes(c.data));
                }
              },
              onerror: (e) => finish(new Error(e.message || "Lyria RealTime 连接失败")),
              onclose: () => finish(),
            },
          })
          .then(async (session) => {
            sessionRef = session;
            await session.setWeightedPrompts({
              weightedPrompts: [{ text: String(body.prompt || ""), weight: 1.0 }],
            });
            if (body.bpm) {
              await session.setMusicGenerationConfig({ musicGenerationConfig: { bpm: Number(body.bpm) } });
            }
            await session.play();
            timer = setTimeout(() => finish(), clipSeconds * 1000 + 2500);
          })
          .catch((err) => finish(err instanceof Error ? err : new Error(String(err))));
      });
      return {
        ok: true,
        model,
        durationMs: Date.now() - startedAt,
        data: {
          audioBase64: wav.base64,
          mimeType: "audio/wav",
          pcmBytes: wav.pcmBytes,
          approxSeconds: Number((wav.pcmBytes / (48000 * 2 * 2)).toFixed(1)),
        } as T,
        raw: { model, pcmBytes: wav.pcmBytes },
      };
    }

    if (path === "/api/free/agents") {
      const agent = "antigravity-preview-09-2026";
      const blocked = checkModelGuard(agent, opts.allowPaidModels);
      if (blocked) return blocked;
      const interaction = await aiBeta.interactions.create(
        { agent, input: String(body.prompt || ""), environment: "remote" as never },
        { timeout: 90_000 },
      );
      return {
        ok: true,
        model: agent,
        durationMs: Date.now() - startedAt,
        data: { text: interaction.output_text ?? "", interactionId: interaction.id, status: interaction.status } as T,
        usage: interaction.usage as Record<string, unknown>,
        raw: interaction,
      };
    }

    if (path === "/api/free/robotics") {
      const model = "gemini-robotics-er-1.5-preview";
      const blocked = checkModelGuard(model, opts.allowPaidModels);
      if (blocked) return blocked;
      const interaction = await aiBeta.interactions.create({
        model,
        input: [
          {
            type: "image",
            data: String(body.imageBase64 || ""),
            mime_type: String(body.imageMimeType || "image/png") as "image/png" | "image/jpeg" | "image/webp",
          },
          { type: "text", text: String(body.prompt || "") },
        ],
        store: false,
      });
      return {
        ok: true,
        model,
        durationMs: Date.now() - startedAt,
        data: { text: interaction.output_text ?? "", interactionId: interaction.id } as T,
        usage: interaction.usage as Record<string, unknown>,
        raw: interaction,
      };
    }

    if (path === "/api/paid/flagship") {
      const model = String(body.model || "gemini-4-neon");
      const blocked = checkModelGuard(model, opts.allowPaidModels);
      if (blocked) return blocked;
      const interaction = await aiBeta.interactions.create(
        {
          model,
          input: String(body.prompt || ""),
          ...(body.systemInstruction ? { system_instruction: String(body.systemInstruction) } : {}),
          ...(body.thinkingLevel ? { generation_config: { thinking_level: body.thinkingLevel } as never } : {}),
          store: false,
        },
        { timeout: 120_000 },
      );
      return {
        ok: true,
        model,
        durationMs: Date.now() - startedAt,
        data: { text: interaction.output_text ?? "", interactionId: interaction.id, status: interaction.status } as T,
        usage: interaction.usage as Record<string, unknown>,
        raw: interaction,
      };
    }

    if (path === "/api/paid/image-edit") {
      const model = String(body.model || "gemini-nano-banana-2.1");
      const blocked = checkModelGuard(model, opts.allowPaidModels);
      if (blocked) return blocked;
      const input =
        body.imageBase64 && body.imageMimeType
          ? [
              {
                type: "image" as const,
                data: String(body.imageBase64),
                mime_type: String(body.imageMimeType) as "image/png" | "image/jpeg" | "image/webp",
              },
              { type: "text" as const, text: String(body.prompt || "") },
            ]
          : String(body.prompt || "");
      const interaction = await aiBeta.interactions.create({
        model,
        input,
        response_modalities: ["image", "text"],
        store: false,
      });
      const img = interaction.output_image;
      return {
        ok: true,
        model,
        durationMs: Date.now() - startedAt,
        data: { imageBase64: img?.data ?? "", mimeType: img?.mime_type || "image/png", text: interaction.output_text ?? "" } as T,
        usage: interaction.usage as Record<string, unknown>,
        raw: { id: interaction.id, status: interaction.status, hasImage: Boolean(img?.data), usage: interaction.usage },
      };
    }

    if (path === "/api/paid/video") {
      const model = String(body.model || "gemini-omni-1.2-flash");
      const blocked = checkModelGuard(model, opts.allowPaidModels);
      if (blocked) return blocked;
      const input =
        body.imageBase64 && body.imageMimeType
          ? [
              {
                type: "image" as const,
                data: String(body.imageBase64),
                mime_type: String(body.imageMimeType) as "image/png" | "image/jpeg" | "image/webp",
              },
              { type: "text" as const, text: String(body.prompt || "") },
            ]
          : String(body.prompt || "");
      const interaction = await aiBeta.interactions.create(
        { model, input, response_modalities: ["video"] as never, store: false },
        { timeout: 180_000 },
      );
      const video = extractVideoOutput(interaction);
      return {
        ok: true,
        model,
        durationMs: Date.now() - startedAt,
        data: {
          videoBase64: video.data ?? "",
          videoUri: video.uri ?? "",
          mimeType: video.mimeType,
          text: interaction.output_text ?? "",
        } as T,
        usage: interaction.usage as Record<string, unknown>,
        raw: { id: interaction.id, status: interaction.status, hasVideoData: Boolean(video.data), videoUri: video.uri ?? null },
      };
    }

    if (path === "/api/paid/music-offline") {
      const model = String(body.model || "lyria-3.5");
      const blocked = checkModelGuard(model, opts.allowPaidModels);
      if (blocked) return blocked;
      const interaction = await aiBeta.interactions.create(
        { model, input: String(body.prompt || ""), response_modalities: ["audio"], store: false },
        { timeout: 120_000 },
      );
      const audio = interaction.output_audio;
      if (!audio?.data) throw new Error("模型未返回音乐音频数据。");
      return {
        ok: true,
        model,
        durationMs: Date.now() - startedAt,
        data: { audioBase64: audio.data, mimeType: audio.mime_type || "audio/wav", text: interaction.output_text ?? "" } as T,
        usage: interaction.usage as Record<string, unknown>,
        raw: { id: interaction.id, status: interaction.status, mimeType: audio.mime_type },
      };
    }

    if (path === "/api/paid/deep-research") {
      const agent = String(body.agent || "deep-research-preview-04-2026");
      const blocked = checkModelGuard(agent, opts.allowPaidModels);
      if (blocked) return blocked;
      const interaction = await aiBeta.interactions.create({
        agent,
        input: String(body.prompt || ""),
        background: true,
      });
      return {
        ok: true,
        model: agent,
        durationMs: Date.now() - startedAt,
        data: { interactionId: interaction.id, status: interaction.status, text: interaction.output_text ?? "" } as T,
        usage: interaction.usage as Record<string, unknown>,
        raw: interaction,
      };
    }

    return { ok: false, code: "UNSUPPORTED_PATH", message: `未知场景接口：${path}` };
  } catch (error) {
    return formatDirectError(error);
  }
}

export async function pollDirectDeepResearch(
  interactionId: string,
  opts: DirectCallOptions,
): Promise<ApiResult<{ interactionId: string; status: string; text: string }>> {
  const startedAt = Date.now();
  try {
    const aiBeta = new GoogleGenAI({ apiKey: opts.apiKey, apiVersion: "v1beta" });
    const interaction = await aiBeta.interactions.get(interactionId);
    return {
      ok: true,
      model: "deep-research",
      durationMs: Date.now() - startedAt,
      data: {
        interactionId: interaction.id,
        status: interaction.status,
        text: interaction.output_text ?? "",
      },
      usage: interaction.usage as Record<string, unknown>,
      raw: interaction,
    };
  } catch (error) {
    return formatDirectError(error);
  }
}
