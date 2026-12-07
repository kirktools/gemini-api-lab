import type { WebSocket, WebSocketServer } from "ws";
import { Modality, type Session } from "@google/genai";
import { assertModelAllowed, createGenAIClient, resolveApiKey } from "../../client.js";

interface ClientMessage {
  type: "init" | "text" | "audio" | "close";
  model?: string;
  apiKey?: string;
  systemInstruction?: string;
  responseMode?: "audio" | "text";
  text?: string;
  audioBase64?: string;
  mimeType?: string;
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

export function attachLiveWebSocketProxy(wss: WebSocketServer) {
  wss.on("connection", (ws) => {
    let liveSession: Session | null = null;

    const cleanup = () => {
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore close errors
        }
        liveSession = null;
      }
    };

    ws.on("message", async (rawData) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(rawData.toString()) as ClientMessage;
      } catch {
        sendJson(ws, { type: "error", message: "无效的 JSON 消息。" });
        return;
      }

      try {
        if (msg.type === "init") {
          cleanup();
          const model = msg.model || "gemini-3.8-live";
          assertModelAllowed(model);
          const apiKey = resolveApiKey(undefined, msg.apiKey);
          const ai = createGenAIClient(apiKey, { apiVersion: "v1beta" });

          const isTranscribeOnly = model.includes("transcribe");
          const modalities =
            isTranscribeOnly || msg.responseMode === "text"
              ? [Modality.TEXT]
              : [Modality.AUDIO];

          liveSession = await ai.live.connect({
            model,
            config: {
              responseModalities: modalities,
              ...(msg.systemInstruction?.trim()
                ? {
                    systemInstruction: {
                      parts: [{ text: msg.systemInstruction.trim() }],
                    },
                  }
                : {}),
              inputAudioTranscription: {},
              outputAudioTranscription: {},
            },
            callbacks: {
              onopen: () => {
                sendJson(ws, { type: "ready", model, modalities });
              },
              onmessage: (serverMsg) => {
                const sc = serverMsg.serverContent;
                if (sc?.inputTranscription?.text) {
                  sendJson(ws, {
                    type: "input_transcript",
                    text: sc.inputTranscription.text,
                  });
                }
                if (sc?.outputTranscription?.text) {
                  sendJson(ws, {
                    type: "output_transcript",
                    text: sc.outputTranscription.text,
                  });
                }
                const parts = sc?.modelTurn?.parts ?? [];
                for (const part of parts) {
                  if (part.text) {
                    sendJson(ws, { type: "model_text", text: part.text });
                  }
                  if (part.inlineData?.data) {
                    sendJson(ws, {
                      type: "model_audio",
                      audioBase64: part.inlineData.data,
                      mimeType: part.inlineData.mimeType || "audio/pcm;rate=24000",
                    });
                  }
                }
                if (sc?.turnComplete) {
                  sendJson(ws, { type: "turn_complete" });
                }
                if (sc?.interrupted) {
                  sendJson(ws, { type: "interrupted" });
                }
              },
              onerror: (err) => {
                sendJson(ws, {
                  type: "error",
                  message: err.message || "Live API 连接错误",
                });
              },
              onclose: (event) => {
                sendJson(ws, {
                  type: "closed",
                  code: event.code,
                  reason: event.reason || "会话已关闭",
                });
                liveSession = null;
              },
            },
          });
          return;
        }

        if (!liveSession) {
          sendJson(ws, { type: "error", message: "请先建立 Live 会话连接。" });
          return;
        }

        if (msg.type === "text" && msg.text) {
          liveSession.sendRealtimeInput({ text: msg.text });
        } else if (msg.type === "audio" && msg.audioBase64) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.audioBase64,
              mimeType: msg.mimeType || "audio/pcm;rate=16000",
            },
          });
        } else if (msg.type === "close") {
          cleanup();
          sendJson(ws, { type: "closed", reason: "已主动断开" });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        sendJson(ws, { type: "error", message });
      }
    });

    ws.on("close", cleanup);
  });
}
