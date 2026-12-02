"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/icons";
import { Badge, Card, DataTable, Meter, SectionHead } from "@/components/ui";
import { Pagination, usePagination } from "@/components/pagination";
import { useVantage } from "@/lib/store";
import { fmtCompact, fmtDateTime } from "@/lib/format";
import type { Model } from "@/lib/types";

function Workspace() {
  const params = useSearchParams();
  const { state, dispatch } = useVantage();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [selected, setSelected] = useState<string>(state.models[0]?.id ?? "");
  const rows = state.models.filter((m) => `${m.name} ${m.id} ${m.family} ${m.version}`.toLowerCase().includes(query.toLowerCase()));
  const model = state.models.find((m) => m.id === selected) ?? state.models[0];
  const pager = usePagination(rows, query);

  return (
    <>
      <SectionHead title="Model inventory & runtime" note={`${state.models.length} registered`} />
      <div className="filters" style={{ marginBottom: 14 }}>
        <div className="search-input" style={{ width: 280 }}><Icon name="search" size={13} />
          <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="model name, version, id…" /></div>
        <span className="chip">{rows.length} models</span>
      </div>

      <div className="split">
        <DataTable headers={[{ label: "Model" }, { label: "Family" }, { label: "Status" }, { label: "Regions", right: true }, { label: "Eval", right: true }, { label: "Drift", right: true }, { label: "Requests/24h", right: true }]}>
          {pager.rows.map((m) => (
            <tr key={m.id} className={`clickable ${selected === m.id ? "selected" : ""}`} onClick={() => setSelected(m.id)}>
              <td><span className="table-title mono">{m.name} <span className="dim">{m.version}</span></span><span className="table-sub">{m.id} · {m.params} · {m.context} context</span></td>
              <td>{m.family}</td>
              <td><Badge tone={m.status === "production" ? "ok" : m.status === "staging" ? "high" : "info"}>{m.status}</Badge></td>
              <td className="right mono">{m.regions.length}</td>
              <td className="right mono">{m.evalScore.toFixed(3)}</td>
              <td className="right mono" style={{ color: m.drift > 0.25 ? "var(--crit)" : undefined }}>{m.drift.toFixed(3)}</td>
              <td className="right mono">{fmtCompact(m.dailyRequests)}</td>
            </tr>
          ))}
        </DataTable>

        {model && <div className="stack">
          <Card title={`${model.name} ${model.version}`} meta={model.id}>
            <div className="stack">
              <Meter label="eval score" value={model.evalScore} tone="good" />
              <Meter label="drift" value={model.drift * 2} tone={model.drift > 0.25 ? "bad" : "acc"} />
              <Meter label="refusal rate" value={model.refusalRate} tone="acc" />
              <Meter label="p95 latency" value={Math.min(1, model.p95Latency / 3000)} tone="warn" />
            </div>
            <div style={{ marginTop: 16 }}>
              <Badge tone="acc">{model.status}</Badge> <Badge>{model.family}</Badge> {model.regions.map((r) => <Badge key={r}>{r}</Badge>)}
            </div>
          </Card>
          <Card title="Runtime control" bodyClass="tight">
            <div className="row" style={{ flexWrap: "wrap" }}>
              <select className="select" style={{ maxWidth: 160 }} value={model.status}
                onChange={(e) => dispatch({ type: "SET_MODEL_STATUS", id: model.id, status: e.target.value as Model["status"] })}>
                {(["production", "staging", "deprecated", "rolled-back"] as Model["status"][]).map((s) => <option key={s}>{s}</option>)}
              </select>
              <span className="mono dim" style={{ fontSize: 10 }}>Status change is audited</span>
            </div>
          </Card>
          <Card title="Guardrails attached" bodyClass="tight">
            <div className="pill-row">{model.guardrails.map((g) => <Badge key={g} tone="acc">{g}</Badge>)}</div>
          </Card>
        </div>}
      </div>
      <Pagination page={pager.page} pages={pager.pages} total={pager.total} start={pager.start} end={pager.end} onPage={pager.setPage} noun="models" />

      <SectionHead title="Evaluation & deployment record" note="model cards" />
      <div className="grid g3">
        {state.models.slice(0, 6).map((m) => (
          <Card key={m.id} title={m.name} meta={m.version}>
            <div className="mono" style={{ fontSize: 10, color: "var(--dim)", lineHeight: 1.8 }}>
              <div>released {fmtDateTime(m.releasedAt)}</div>
              <div>owner {m.owner}</div>
              <div>regions {m.regions.join(", ")}</div>
              <div>p95 {m.p95Latency}ms · {fmtCompact(m.dailyRequests)} req</div>
            </div>
            <p style={{ color: "var(--muted)", fontSize: 12, margin: "10px 0 0" }}>{m.notes}</p>
          </Card>
        ))}
      </div>
    </>
  );
}

export default function ModelsPage() {
  return <Suspense fallback={<div className="empty-note">Loading models…</div>}><Workspace /></Suspense>;
}
