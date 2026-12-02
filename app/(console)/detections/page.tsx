"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Card, CodeBlock, DataTable, SectionHead } from "@/components/ui";
import { RadarChart, ScatterPlot } from "@/components/viz";
import { LAYER_IDS } from "@/lib/taxonomy";
import { useVantage } from "@/lib/store";
import { fmtDateTime } from "@/lib/format";
import { LAYERS, TECHNIQUES } from "@/lib/taxonomy";
import { Pagination, usePagination } from "@/components/pagination";

export default function DetectionsPage() {
  const { state, dispatch } = useVantage();
  const [selected, setSelected] = useState<string | null>(null);
  const [layer, setLayer] = useState("all");
  const rows = state.rules.filter((r) => layer === "all" || r.layer === layer);
  const pager = usePagination(rows, layer);
  const rule = state.rules.find((r) => r.id === selected) ?? null;

  return (
    <>
      <SectionHead title="Detection engineering" note={`${state.rules.filter((r) => r.enabled).length}/${state.rules.length} enabled`} />
      <div className="filters" style={{ marginBottom: 14 }}>
        <select className="select" value={layer} onChange={(e) => setLayer(e.target.value)}>
          <option value="all">All layers</option>{LAYERS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <Link className="btn btn-sm" href="/prompts">Open test harness</Link>
      </div>
      <div className="split" style={{ marginBottom: 14 }}>
        <Card title="Coverage by layer" meta="enabled / total">
          <div style={{ display: "grid", placeItems: "center" }}>
            <RadarChart size={240} axes={LAYER_IDS.map((layer) => {
              const rules = state.rules.filter((r) => r.layer === layer);
              return { label: layer.slice(0, 5).toUpperCase(), value: rules.length ? rules.filter((r) => r.enabled).length / rules.length : 0 };
            })} />
          </div>
        </Card>
        <Card title="Precision vs volume" meta="all rules">
          <ScatterPlot
            xLabel="hits 24h" yLabel="precision"
            points={state.rules.map((r) => ({
              x: Math.min(1, r.hits24h / 340),
              y: r.precision,
              label: `${r.id} · ${r.name}`,
              color: r.enabled ? "var(--acc)" : "var(--dim)",
            }))}
          />
          <div className="mono dim" style={{ fontSize: 10 }}>Dimmed points are disabled rules. High volume with low precision is a tuning candidate.</div>
        </Card>
      </div>

      <DataTable headers={[{ label: "Rule" }, { label: "Layer" }, { label: "Technique" }, { label: "Severity" }, { label: "Threshold", right: true }, { label: "Hits 24h", right: true }, { label: "Precision", right: true }, { label: "Enabled" }]}>
        {pager.rows.map((r) => (
          <tr key={r.id} className={`clickable ${selected === r.id ? "selected" : ""}`} onClick={() => setSelected(r.id)}>
            <td><span className="table-title">{r.name}</span><span className="table-sub mono">{r.id} · {r.latencyMs}ms</span></td>
            <td className="mono">{r.layer.toUpperCase()}</td>
            <td><Badge>{r.technique}</Badge></td>
            <td><Badge tone={r.severity === "critical" ? "critical" : r.severity === "high" ? "high" : r.severity === "medium" ? "medium" : ""}>{r.severity}</Badge></td>
            <td className="right mono">{r.threshold.toFixed(2)}</td>
            <td className="right mono">{r.hits24h}</td>
            <td className="right mono">{r.precision.toFixed(2)}</td>
            <td onClick={(e) => e.stopPropagation()}>
              <button className={`btn btn-sm ${r.enabled ? "" : "btn-danger"}`} onClick={() => dispatch({ type: "TOGGLE_RULE", id: r.id })}>{r.enabled ? "Enabled" : "Disabled"}</button>
            </td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={pager.page} pages={pager.pages} total={pager.total} start={pager.start} end={pager.end} onPage={pager.setPage} noun="rules" />

      {rule && (
        <div className="card" style={{ marginTop: 14 }}>
          <div className="card-head"><span className="card-title">{rule.name}</span><span className="card-meta">{rule.id}</span></div>
          <div className="card-body">
            <div className="split">
              <div className="stack">
                <CodeBlock title="rule.logic" tag={rule.enabled ? "live" : "disabled"}>{rule.logic}</CodeBlock>
                <div className="field">
                  <label className="field-label">Threshold · current {rule.threshold.toFixed(2)}</label>
                  <input className="input" type="range" min={0.55} max={0.95} step={0.01} value={rule.threshold}
                    onChange={(e) => dispatch({ type: "TUNE_RULE", id: rule.id, threshold: Number(e.target.value) })} />
                </div>
                <div className="mono dim" style={{ fontSize: 10 }}>tuned by {rule.tunedBy ?? "original"} · owner {rule.owner} · last fired {rule.lastFired ? fmtDateTime(rule.lastFired) : "never"}</div>
              </div>
              <Card title="Rule performance" bodyClass="tight">
                <div className="mono" style={{ fontSize: 11, lineHeight: 2, color: "var(--muted)" }}>
                  <div>hits 24h · {rule.hits24h}</div>
                  <div>precision · {rule.precision.toFixed(2)}</div>
                  <div>evaluation · {rule.latencyMs}ms</div>
                  <div>layer · {rule.layer}</div>
                  <div>technique · {rule.technique}</div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}

      <SectionHead title="Framework coverage" note="techniques with active detections" />
      <div className="grid g3">
        {TECHNIQUES.slice(0, 20).map((t) => {
          const matching = state.rules.filter((r) => r.technique === t.id);
          const active = matching.filter((r) => r.enabled).length;
          return (
            <Card key={t.id} title={`${t.id} · ${t.name}`} meta={t.family}>
              <p style={{ color: "var(--muted)", fontSize: 11.5, margin: 0 }}>{t.description}</p>
              <div className="row" style={{ marginTop: 12, justifyContent: "space-between" }}>
                <Badge tone={active ? "ok" : "critical"}>{active}/{matching.length} rules active</Badge>
                <Badge>{t.layer}</Badge>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
