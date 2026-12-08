import React, { useEffect, useRef, useState } from "react";
import { GoogleGenAI, Modality, type Session } from "@google/genai";
import type { FreeScenarioSpec } from "../../shared/catalog";
import { getRuntimeMode, getSessionApiKey } from "../api";

interface Props {
  scenario: FreeScenarioSpec;
}

interface LogEntry {
  id: number;
  role: "system" | "user" | "input_transcript" | "output_transcript" | "model";
  text: string;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export const LivePanel: React.FC<Props> = ({ scenario }) => {
  const [activePreset, setActivePreset] = useState<"assistant" | "translate" | "transcribe">("assistant");
  const [model, setModel] = useState(scenario.defaultModel);
  const [responseMode, setResponseMode] = useState<"audio" | "text">("audio");
  const [systemInstruction, setSystemInstruction] = useState(
    "You are a concise bilingual assistant. Reply naturally and briefly in Chinese.",
  );
  const [connected, setConnected] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const directSessionRef = useRef<Session | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const playCtxRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const logIdRef = useRef(1);

  const appendLog = (role: LogEntry["role"], text: string) => {
    setLogs((prev) => [...prev, { id: logIdRef.current++, role, text }]);
  };

  const playPcm24k = (base64: string) => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768;

    if (!playCtxRef.current) {
      playCtxRef.current = new AudioContext({ sampleRate: 24000 });
    }
    const ctx = playCtxRef.current;
    const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(float32, 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    const now = ctx.currentTime;
    const startAt = Math.max(now, nextPlayTimeRef.current);
    source.start(startAt);
    nextPlayTimeRef.current = startAt + audioBuffer.duration;
  };

  const stopMic = () => {
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    micCtxRef.current?.close();
    micCtxRef.current = null;
    setMicActive(false);
  };

  const disconnect = () => {
    stopMic();
    if (directSessionRef.current) {
      try {
        directSessionRef.current.close();
      } catch {
        // ignore
      }
      directSessionRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.send(JSON.stringify({ type: "close" }));
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    setConnected(false);
  };

  useEffect(() => {
    return () => {
      disconnect();
      playCtxRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connect = async () => {
    disconnect();
    setLogs([]);

    if (getRuntimeMode() === "direct") {
      const apiKey = getSessionApiKey();
      if (!apiKey) {
        appendLog("system", "错误：纯静态直连模式下，请先在顶部填入免费/默认 API Key。");
        return;
      }
      appendLog("system", `正在通过浏览器直连 Google Live API (${model})...`);
      try {
        const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
        const isTranscribeOnly = model.includes("transcribe");
        const modalities =
          isTranscribeOnly || responseMode === "text" ? [Modality.TEXT] : [Modality.AUDIO];
        const session = await ai.live.connect({
          model,
          config: {
            responseModalities: modalities,
            ...(systemInstruction.trim()
              ? { systemInstruction: { parts: [{ text: systemInstruction.trim() }] } }
              : {}),
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
          callbacks: {
            onopen: () => {
              setConnected(true);
              appendLog("system", `已直连 ${model}（模态：${modalities.join(", ")}）`);
            },
            onmessage: (serverMsg) => {
              const sc = serverMsg.serverContent;
              if (sc?.inputTranscription?.text) appendLog("input_transcript", sc.inputTranscription.text);
              if (sc?.outputTranscription?.text) appendLog("output_transcript", sc.outputTranscription.text);
              for (const part of sc?.modelTurn?.parts ?? []) {
                if (part.text) appendLog("model", part.text);
                if (part.inlineData?.data) playPcm24k(part.inlineData.data);
              }
            },
            onerror: (err) => {
              appendLog("system", `错误：${err.message || "Live API 连接失败"}`);
            },
            onclose: (ev) => {
              setConnected(false);
              stopMic();
              directSessionRef.current = null;
              appendLog("system", `会话已关闭：${ev.reason || ""}`);
            },
          },
        });
        directSessionRef.current = session;
      } catch (err) {
        appendLog("system", `错误：${err instanceof Error ? err.message : String(err)}`);
      }
      return;
    }

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live`);
    wsRef.current = ws;

    ws.onopen = () => {
      appendLog("system", `正在通过本地代理连接 ${model}...`);
      ws.send(
        JSON.stringify({
          type: "init",
          model,
          responseMode,
          systemInstruction,
          apiKey: getSessionApiKey() || undefined,
        }),
      );
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "ready") {
        setConnected(true);
        appendLog("system", `已连接 ${msg.model}（模态：${(msg.modalities || []).join(", ")}）`);
      } else if (msg.type === "input_transcript") {
        appendLog("input_transcript", msg.text);
      } else if (msg.type === "output_transcript") {
        appendLog("output_transcript", msg.text);
      } else if (msg.type === "model_text") {
        appendLog("model", msg.text);
      } else if (msg.type === "model_audio") {
        playPcm24k(msg.audioBase64);
      } else if (msg.type === "error") {
        appendLog("system", `错误：${msg.message}`);
      } else if (msg.type === "closed") {
        setConnected(false);
        stopMic();
        appendLog("system", `会话已关闭：${msg.reason || ""}`);
      }
    };

    ws.onerror = () => {
      appendLog("system", "WebSocket 连接异常，请确认本地后端已启动。");
    };
  };

  const startMic = async () => {
    if ((!wsRef.current && !directSessionRef.current) || !connected) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = new AudioContext({ sampleRate: 16000 });
      micCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      processor.onaudioprocess = (e) => {
        const input = e.inputBuffer.getChannelData(0);
        const audioBase64 = float32ToPcm16Base64(input);
        if (directSessionRef.current) {
          directSessionRef.current.sendRealtimeInput({
            audio: { data: audioBase64, mimeType: "audio/pcm;rate=16000" },
          });
          return;
        }
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
        wsRef.current.send(
          JSON.stringify({
            type: "audio",
            audioBase64,
            mimeType: "audio/pcm;rate=16000",
          }),
        );
      };
      source.connect(processor);
      processor.connect(ctx.destination);
      setMicActive(true);
      appendLog("system", "麦克风已开启（16kHz PCM 实时推流中），直接说话即可...");
    } catch (err) {
      appendLog("system", `无法打开麦克风：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const sendText = () => {
    if ((!wsRef.current && !directSessionRef.current) || !connected || !textInput.trim()) return;
    const text = textInput.trim();
    if (directSessionRef.current) {
      directSessionRef.current.sendRealtimeInput({ text });
    } else {
      wsRef.current?.send(JSON.stringify({ type: "text", text }));
    }
    appendLog("user", text);
    setTextInput("");
  };

  return (
    <div className="panel-stack">
      <div className="card">
        <div className="form-grid">
          <label>
            Live 模型
            <select value={model} onChange={(e) => setModel(e.target.value)} disabled={connected}>
              {scenario.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.quotaHint})
                </option>
              ))}
            </select>
          </label>
          <label>
            输出模态
            <select
              value={responseMode}
              onChange={(e) => setResponseMode(e.target.value as "audio" | "text")}
              disabled={connected}
            >
              <option value="audio">实时语音 + 字幕 (AUDIO)</option>
              <option value="text">纯文本字幕 (TEXT)</option>
            </select>
          </label>
        </div>

        <label className="field-block">
          系统指令（预设可切换对话 / 同传场景）
          <div className="preset-row">
            <button
              type="button"
              className={`btn-tab ${activePreset === "assistant" ? "active" : ""}`}
              onClick={() => {
                setActivePreset("assistant");
                setModel("gemini-3.8-live");
                setResponseMode("audio");
                setSystemInstruction("You are a concise bilingual voice assistant. Reply briefly in Chinese.");
              }}
            >
              预设：双语语音助手
            </button>
            <button
              type="button"
              className={`btn-tab ${activePreset === "translate" ? "active" : ""}`}
              onClick={() => {
                setActivePreset("translate");
                setModel("gemini-3.5-live-translate-preview");
                setResponseMode("audio");
                setSystemInstruction("Translate spoken English into natural Simplified Chinese in real time.");
              }}
            >
              预设：英译中同声传译
            </button>
            <button
              type="button"
              className={`btn-tab ${activePreset === "transcribe" ? "active" : ""}`}
              onClick={() => {
                setActivePreset("transcribe");
                setModel("gemini-3.5-transcribe-live");
                setResponseMode("text");
                setSystemInstruction("");
              }}
            >
              预设：实时会议字幕
            </button>
          </div>
          <input
            type="text"
            value={systemInstruction}
            onChange={(e) => setSystemInstruction(e.target.value)}
            disabled={connected}
          />
        </label>

        <div className="action-row">
          {!connected ? (
            <button className="btn-primary" onClick={connect}>
              建立 Live 会话
            </button>
          ) : (
            <>
              <button className="btn-danger" onClick={disconnect}>
                断开会话
              </button>
              {!micActive ? (
                <button className="btn-primary" onClick={startMic}>
                  开启麦克风推流
                </button>
              ) : (
                <button className="btn-warn" onClick={stopMic}>
                  停止麦克风
                </button>
              )}
            </>
          )}
        </div>

        {connected && (
          <div className="inline-input-row">
            <input
              type="text"
              placeholder="也可以直接发一段文字测试 Live 会话回复..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendText()}
            />
            <button className="btn-primary" onClick={sendText}>
              发送文字
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <h4>实时事件与字幕流</h4>
        {logs.length === 0 ? (
          <p className="muted">建立会话后，这里会实时显示语音转写字幕与模型回复。</p>
        ) : (
          <div className="live-log">
            {logs.map((item) => (
              <div key={item.id} className={`log-item log-${item.role}`}>
                <span className="log-tag">{item.role}</span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
