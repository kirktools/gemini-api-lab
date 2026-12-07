import React, { useEffect, useState } from "react";
import {
  FREE_SCENARIOS,
  PAID_CATEGORIES,
  type FreeScenarioId,
  type FreeScenarioSpec,
} from "../shared/catalog";
import { getSessionApiKey, setSessionApiKey } from "./api";
import {
  AgentsRoboticsPanel,
  DecisionsPanel,
  EmbeddingsPanel,
  MusicPanel,
  TextMultimodalPanel,
  TranscribePanel,
  TtsPanel,
  type SharedAudioPayload,
} from "./components/FreePanels";
import { LivePanel } from "./components/LivePanel";
import { PaidCatalogView } from "./components/PaidCatalogView";
import { PaidImageEditPanel } from "./components/PaidImageEditPanel";

type ActiveTab = FreeScenarioId | "paid" | "paid-image-edit";

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>("text-multimodal");
  const [hasEnvApiKey, setHasEnvApiKey] = useState(false);
  const [allowPaidModels, setAllowPaidModels] = useState(false);
  const [sessionKey, setSessionKeyState] = useState(() => getSessionApiKey());
  const [keyInput, setKeyInput] = useState("");
  const [sharedAudio, setSharedAudio] = useState<SharedAudioPayload | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok) {
          setHasEnvApiKey(Boolean(data.hasEnvApiKey));
          setAllowPaidModels(Boolean(data.allowPaidModels));
        }
      })
      .catch(() => {
        // backend may still be starting
      });
  }, []);

  const saveSessionKey = () => {
    setSessionApiKey(keyInput);
    setSessionKeyState(keyInput.trim());
    setKeyInput("");
  };

  const clearSessionKey = () => {
    setSessionApiKey("");
    setSessionKeyState("");
  };

  const activeScenario: FreeScenarioSpec | undefined = FREE_SCENARIOS.find(
    (s) => s.id === activeTab,
  );

  return (
    <div className="layout">
      <header className="topbar">
        <div className="brand">
          <strong>Gemini API Lab</strong>
          <span className="badge badge-ok">
            {allowPaidModels ? "付费模型已解锁" : "免费模式安全锁 ON"}
          </span>
        </div>

        <div className="key-bar">
          {sessionKey ? (
            <>
              <span className="badge badge-warn">使用浏览器临时会话 Key（不落盘）</span>
              <button className="btn-ghost" onClick={clearSessionKey}>
                清除临时 Key
              </button>
            </>
          ) : hasEnvApiKey ? (
            <span className="badge badge-ok">已加载本地 .env GEMINI_API_KEY</span>
          ) : (
            <span className="badge badge-danger">未配置 .env Key</span>
          )}
          <input
            type="password"
            placeholder="临时粘贴 AIza... Key（仅存当前会话）"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && keyInput.trim() && saveSessionKey()}
          />
          <button className="btn-ghost" disabled={!keyInput.trim()} onClick={saveSessionKey}>
            应用
          </button>
        </div>
      </header>

      <div className="main-grid">
        <aside className="sidebar">
          <div className="nav-section-title">免费部分 · 8 大场景</div>
          {FREE_SCENARIOS.map((item, idx) => (
            <button
              key={item.id}
              className={`nav-item ${activeTab === item.id ? "active" : ""}`}
              onClick={() => setActiveTab(item.id)}
            >
              <div className="nav-item-top">
                <span>
                  {idx + 1}. {item.title}
                </span>
                {item.depth === "minimal" && <span className="tag-mini">最小演示</span>}
              </div>
              <small>{item.apiSurface}</small>
            </button>
          ))}

          <div className="nav-section-title">付费部分 · Tier 1+</div>
          <button
            className={`nav-item ${activeTab === "paid-image-edit" ? "active" : ""}`}
            onClick={() => setActiveTab("paid-image-edit")}
          >
            <div className="nav-item-top">
              <span>AI 修图与美颜 (Nano Banana)</span>
              <span className="tag-mini">付费</span>
            </div>
            <small>人像美颜 / 调色 / 换背景 / 对比</small>
          </button>
          <button
            className={`nav-item ${activeTab === "paid" ? "active" : ""}`}
            onClick={() => setActiveTab("paid")}
          >
            <div className="nav-item-top">
              <span>全部付费模型分类 ({PAID_CATEGORIES.length} 类)</span>
              <span className="tag-mini">Tier 1+</span>
            </div>
            <small>Carbon / Nano Banana / Omni / Genie 4</small>
          </button>
        </aside>

        <main className="workspace">
          {activeTab === "paid-image-edit" ? (
            <PaidImageEditPanel allowPaidModels={allowPaidModels} />
          ) : activeTab === "paid" ? (
            <PaidCatalogView categories={PAID_CATEGORIES} allowPaidModels={allowPaidModels} />
          ) : (
            activeScenario && (
              <>
                <div className="scenario-header card">
                  <div className="card-head">
                    <h2>{activeScenario.title}</h2>
                    <code>{activeScenario.apiSurface}</code>
                  </div>
                  <p className="muted">{activeScenario.subtitle}</p>
                  <ul className="usecase-list">
                    {activeScenario.useCases.map((u) => (
                      <li key={u}>{u}</li>
                    ))}
                  </ul>
                </div>

                {activeTab === "text-multimodal" && (
                  <TextMultimodalPanel scenario={activeScenario} />
                )}
                {activeTab === "decisions" && <DecisionsPanel scenario={activeScenario} />}
                {activeTab === "embeddings" && <EmbeddingsPanel scenario={activeScenario} />}
                {activeTab === "tts" && (
                  <TtsPanel
                    scenario={activeScenario}
                    onSendToTranscribe={(payload) => {
                      setSharedAudio(payload);
                      setActiveTab("transcribe");
                    }}
                  />
                )}
                {activeTab === "transcribe" && (
                  <TranscribePanel scenario={activeScenario} sharedAudio={sharedAudio} />
                )}
                {activeTab === "live" && <LivePanel scenario={activeScenario} />}
                {activeTab === "music" && <MusicPanel scenario={activeScenario} />}
                {activeTab === "agents-robotics" && <AgentsRoboticsPanel />}
              </>
            )
          )}
        </main>
      </div>
    </div>
  );
};
