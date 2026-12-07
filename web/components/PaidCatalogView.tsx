import React from "react";
import type { PaidCategorySpec } from "../../shared/catalog";

interface Props {
  categories: PaidCategorySpec[];
  allowPaidModels: boolean;
}

export const PaidCatalogView: React.FC<Props> = ({ categories, allowPaidModels }) => {
  return (
    <div className="panel-stack">
      <div className="card banner-paid">
        <h3>付费部分（Tier 1+ 占位区）</h3>
        <p className="muted">
          这些模型在你的 Google AI Studio 免费层级额度为 <strong>0 / 0</strong>
          ，目前仅作分类整理与架构占位（对应后端 <code>server/scenarios/paid/</code>）。
        </p>
        <p className="muted">
          当前后端安全锁状态：
          {allowPaidModels ? (
            <span className="badge badge-warn">已解锁（ALLOW_PAID_MODELS=true）</span>
          ) : (
            <span className="badge badge-ok">已锁定（仅允许免费模型，绝不误产生费用）</span>
          )}
        </p>
      </div>

      <div className="paid-grid">
        {categories.map((cat) => (
          <div key={cat.id} className="card paid-card">
            <div className="card-head">
              <h4>{cat.title}</h4>
              <span className="badge badge-muted">付费占位</span>
            </div>
            <p className="muted">{cat.subtitle}</p>
            <div className="kv-row">
              <span>接口形态：</span>
              <code>{cat.apiSurface}</code>
            </div>
            <div className="kv-row">
              <span>解锁条件：</span>
              <span>{cat.unlockHint}</span>
            </div>
            <ul className="usecase-list">
              {cat.useCases.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="model-tags">
              {cat.models.map((m) => (
                <span key={m.id} className="model-pill" title={m.note}>
                  {m.label} · <code>{m.id}</code>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
