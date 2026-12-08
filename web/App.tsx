import React, { useEffect, useState } from "react";
import {
  FREE_SCENARIOS,
  PAID_CATEGORIES,
  type FreeScenarioId,
  type FreeScenarioSpec,
} from "../shared/catalog";
import {
  getDirectAllowPaid,
  getSessionApiKey,
  getSessionPaidApiKey,
  setDirectAllowPaid,
  setRuntimeMode,
  setSessionApiKey,
  setSessionPaidApiKey,
  type RuntimeMode,
} from "./api";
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
  const [runtimeMode, setRuntimeModeState] = useState<RuntimeMode>("direct");
  const [hasEnvApiKey, setHasEnvApiKey] = useState(false);
  const [hasPaidEnvApiKey, setHasPaidEnvApiKey] = useState(false);
  const [allowPaidModels, setAllowPaidModels] = useState(() => getDirectAllowPaid());
  const [sessionFreeKey, setSessionFreeKeyState] = useState(() => getSessionApiKey());
  const [sessionPaidKey, setSessionPaidKeyState] = useState(() => getSessionPaidApiKey());
  const [keyDrawerOpen, setKeyDrawerOpen] = useState(false);
  const [freeKeyDraft, setFreeKeyDraft] = useState("");
  const [paidKeyDraft, setPaidKeyDraft] = useState("");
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
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    fetch("/api/health", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error("no backend");
        return r.json();
      })
      .then((data) => {
        if (data?.ok) {
          setRuntimeMode("local");
          setRuntimeModeState("local");
          setHasEnvApiKey(Boolean(data.hasEnvApiKey));
          setHasPaidEnvApiKey(Boolean(data.hasPaidEnvApiKey));
          setAllowPaidModels(Boolean(data.allowPaidModels));
        } else {
          setRuntimeMode("direct");
          setRuntimeModeState("direct");
        }
      })
      .catch(() => {
        setRuntimeMode("direct");
        setRuntimeModeState("direct");
      })
      .finally(() => clearTimeout(timer));
  }, []);

  const applyKeys = () => {
    if (freeKeyDraft.trim()) {
      setSessionApiKey(freeKeyDraft);
      setSessionFreeKeyState(freeKeyDraft.trim());
      setFreeKeyDraft("");
    }
    if (paidKeyDraft.trim()) {
      setSessionPaidApiKey(paidKeyDraft);
      setSessionPaidKeyState(paidKeyDraft.trim());
      setPaidKeyDraft("");
    }
    setKeyDrawerOpen(false);
  };

  const clearAllSessionKeys = () => {
    setSessionApiKey("");
    setSessionPaidApiKey("");
    setSessionFreeKeyState("");
    setSessionPaidKeyState("");
  };

  const toggleDirectPaidLock = () => {
    if (runtimeMode !== "direct") return;
    const next = !allowPaidModels;
    setDirectAllowPaid(next);
    setAllowPaidModels(next);
  };

  const activeScenario: FreeScenarioSpec | undefined = FREE_SCENARIOS.find(
    (s) => s.id === activeTab,
  );

  const freeReady = Boolean(sessionFreeKey || (runtimeMode === "local" && hasEnvApiKey));
  const paidReady = Boolean(
    sessionPaidKey || sessionFreeKey || (runtimeMode === "local" && (hasPaidEnvApiKey || hasEnvApiKey)),
  );

  return (
    <div className="layout">
      <header className="topbar">
        <div className="brand">
          <img src="./favicon.svg" alt="Gemini API Lab" width={24} height={24} />
          <strong>Gemini API Lab</strong>
          <span className="badge badge-muted">
            {runtimeMode === "local" ? "本地代理模式" : "纯静态直连模式"}
          </span>
          {runtimeMode === "direct" ? (
            <button
              className={`badge-btn ${allowPaidModels ? "badge-warn" : "badge-ok"}`}
              onClick={toggleDirectPaidLock}
              title="点击切换付费模型安全锁"
            >
              {allowPaidModels ? "付费模型已解锁（点击锁定）" : "免费安全锁 ON（点击解锁付费）"}
            </button>
          ) : (
            <span className={`badge ${allowPaidModels ? "badge-warn" : "badge-ok"}`}>
              {allowPaidModels ? "付费模型已解锁" : "免费模式安全锁 ON"}
            </span>
          )}
        </div>

        <div className="key-bar">
          {freeReady ? (
            <span className="badge badge-ok">
              {sessionFreeKey ? "免费/默认 Key (会话)" : "免费 Key (.env)"}
            </span>
          ) : (
            <span className="badge badge-danger">未配置 API Key</span>
          )}
          {sessionPaidKey ? (
            <span className="badge badge-warn">付费专属 Key (会话)</span>
          ) : runtimeMode === "local" && hasPaidEnvApiKey ? (
            <span className="badge badge-warn">付费 Key (.env)</span>
          ) : paidReady && allowPaidModels ? (
            <span className="badge badge-muted">付费区复用主 Key</span>
          ) : null}

          <button className="btn-ghost" onClick={() => setKeyDrawerOpen((v) => !v)}>
            {keyDrawerOpen ? "收起 Key 配置" : "配置 API Key"}
          </button>
          {(sessionFreeKey || sessionPaidKey) && (
            <button className="btn-ghost" onClick={clearAllSessionKeys}>
              清除会话 Key
            </button>
          )}
        </div>
      </header>

      {keyDrawerOpen && (
        <div className="key-drawer">
          <div className="key-drawer-inner">
            <p className="muted small">
              所有页面填写的 Key 仅保存在当前浏览器 <code>sessionStorage</code>（关闭标签页即清除）。
              {runtimeMode === "direct"
                ? "当前为纯静态直连模式，请求由你的浏览器直接发往 Google 官方端点，不经过任何第三方服务器。"
                : "当前为本地开发模式，页面填写的 Key 会临时覆盖本地 .env。"}
            </p>
            <div className="form-grid">
              <label>
                免费 / 默认 API Key（必填）
                <input
                  type="password"
                  placeholder={sessionFreeKey ? "已设置（重新输入可覆盖）" : "粘贴 AIza... 主 Key"}
                  value={freeKeyDraft}
                  onChange={(e) => setFreeKeyDraft(e.target.value)}
                />
              </label>
              <label>
                付费专属 API Key（选填，用于免费/付费项目分流）
                <input
                  type="password"
                  placeholder={
                    sessionPaidKey
                      ? "已设置（重新输入可覆盖）"
                      : "留空则付费区默认复用上面的主 Key"
                  }
                  value={paidKeyDraft}
                  onChange={(e) => setPaidKeyDraft(e.target.value)}
                />
              </label>
            </div>
            <div className="action-row">
              <button
                className="btn-primary"
                disabled={!freeKeyDraft.trim() && !paidKeyDraft.trim()}
                onClick={applyKeys}
              >
                保存到当前会话
              </button>
              <button className="btn-ghost" onClick={() => setKeyDrawerOpen(false)}>
                取消
              </button>
            </div>
          </div>
        </div>
      )}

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
