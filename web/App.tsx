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
import {
  PaidDeepResearchPanel,
  PaidFlagshipPanel,
  PaidGenieWorldPanel,
  PaidMusicOfflinePanel,
  PaidVideoPanel,
} from "./components/PaidPanels";

type PaidTabId =
  | "paid-flagship"
  | "paid-image-edit"
  | "paid-video"
  | "paid-music-offline"
  | "paid-deep-agents"
  | "paid-world"
  | "paid-overview";

type ActiveTab = FreeScenarioId | PaidTabId;

const PAID_NAV_ITEMS: Array<{ id: PaidTabId; title: string; subtitle: string; tag: string }> = [
  {
    id: "paid-flagship",
    title: "1. 旗舰推理与代码",
    subtitle: "Gemini 4 Carbon / Neon / Argon",
    tag: "Tier 1+",
  },
  {
    id: "paid-image-edit",
    title: "2. AI 修图与美颜",
    subtitle: "Nano Banana 2.1 / Pro / Lite",
    tag: "Tier 1+",
  },
  {
    id: "paid-video",
    title: "3. 视频生成与编辑",
    subtitle: "Gemini Omni 1.2 Flash",
    tag: "Tier 1+",
  },
  {
    id: "paid-music-offline",
    title: "4. 离线高保真音乐",
    subtitle: "Lyria 3.5",
    tag: "Tier 1+",
  },
  {
    id: "paid-deep-agents",
    title: "5. 深度研究 Agent",
    subtitle: "Deep Research (后台轮询)",
    tag: "Tier 1+",
  },
  {
    id: "paid-world",
    title: "6. 实时交互世界模拟",
    subtitle: "Genie 4 (WebRTC 说明)",
    tag: "说明",
  },
  {
    id: "paid-overview",
    title: "付费模型总览表",
    subtitle: `全部 ${PAID_CATEGORIES.length} 大分类清单`,
    tag: "总览",
  },
];

const VALID_TABS = new Set<string>([
  ...FREE_SCENARIOS.map((s) => s.id),
  ...PAID_NAV_ITEMS.map((p) => p.id),
]);

function readTabFromHash(): ActiveTab {
  const raw = window.location.hash.replace(/^#\/?/, "").trim();
  return VALID_TABS.has(raw) ? (raw as ActiveTab) : "text-multimodal";
}

export const App: React.FC = () => {
  const [activeTab, setActiveTabState] = useState<ActiveTab>(() => readTabFromHash());
  const [hasEnvApiKey, setHasEnvApiKey] = useState(false);
  const [hasPaidEnvApiKey, setHasPaidEnvApiKey] = useState(false);
  const [allowPaidModels, setAllowPaidModels] = useState(false);
  const [sessionKey, setSessionKeyState] = useState(() => getSessionApiKey());
  const [keyInput, setKeyInput] = useState("");
  const [sharedAudio, setSharedAudio] = useState<SharedAudioPayload | null>(null);

  const navigate = (tab: ActiveTab) => {
    setActiveTabState(tab);
    const targetHash = `#/${tab}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  };

  useEffect(() => {
    const onHashChange = () => setActiveTabState(readTabFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok) {
          setHasEnvApiKey(Boolean(data.hasEnvApiKey));
          setHasPaidEnvApiKey(Boolean(data.hasPaidEnvApiKey));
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
          ) : (
            <>
              {hasEnvApiKey ? (
                <span className="badge badge-ok">免费 Key 已就绪</span>
              ) : (
                <span className="badge badge-danger">未配置免费 Key</span>
              )}
              {hasPaidEnvApiKey && <span className="badge badge-warn">付费 Key 已就绪</span>}
            </>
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
              onClick={() => navigate(item.id)}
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
          {PAID_NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeTab === item.id ? "active" : ""}`}
              onClick={() => navigate(item.id)}
            >
              <div className="nav-item-top">
                <span>{item.title}</span>
                <span className="tag-mini">{item.tag}</span>
              </div>
              <small>{item.subtitle}</small>
            </button>
          ))}
        </aside>

        <main className="workspace">
          {activeTab === "paid-flagship" ? (
            <PaidFlagshipPanel allowPaidModels={allowPaidModels} />
          ) : activeTab === "paid-image-edit" ? (
            <PaidImageEditPanel allowPaidModels={allowPaidModels} />
          ) : activeTab === "paid-video" ? (
            <PaidVideoPanel allowPaidModels={allowPaidModels} />
          ) : activeTab === "paid-music-offline" ? (
            <PaidMusicOfflinePanel allowPaidModels={allowPaidModels} />
          ) : activeTab === "paid-deep-agents" ? (
            <PaidDeepResearchPanel allowPaidModels={allowPaidModels} />
          ) : activeTab === "paid-world" ? (
            <PaidGenieWorldPanel allowPaidModels={allowPaidModels} />
          ) : activeTab === "paid-overview" ? (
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
                      navigate("transcribe");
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
