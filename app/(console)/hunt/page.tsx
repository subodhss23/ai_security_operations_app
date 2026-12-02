"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Badge, Card, CodeBlock, EmptyState, PageHead, SeverityBadge, SectionHead } from "@/components/ui";
import { Pagination, usePagination } from "@/components/pagination";
import { Histogram, ScatterPlot } from "@/components/viz";
import { hunt } from "@/lib/analytics";
import { useVantage } from "@/lib/store";
import { fmtDateTime } from "@/lib/format";
import type { Severity } from "@/lib/types";

const PRESETS = [
  { label: "Prompt injections", query: "sev:critical layer:prompt" },
  { label: "Tool violations", query: "layer:tool ASI02" },
  { label: "Cross-tenant", query: "LLM09 retrieval" },
  { label: "Agent risk", query: "layer:agent hijack" },
  { label: "Leaked keys", query: "KEY geovelocity" },
  { label: "Open only", query: "new" },
];

export default function HuntPage() {
  const { state } = useVantage();
  const [query, setQuery] = useState("sev:critical layer:prompt");
  const [view, setView] = useState<"signals" | "requests">("signals");
  const [saved, setSaved] = useState<string[]>(["sev:critical layer:prompt"]);

  const result = useMemo(() => hunt(state, query), [state, query]);
  const alerts = result.alerts.flatMap((id) => { const a = state.alerts.find((x) => x.id === id); return a ? [a] : []; });
  const traces = result.traces.flatMap((id) => { const t = state.traces.find((x) => x.id === id); return t ? [t] : []; });
  const signalPager = usePagination(alerts, query);
  const tracePager = usePagination(traces, query);
  const pager = view === "signals" ? signalPager : tracePager;

  const histogram = useMemo(() => {
    const buckets = Array.from({ length: 12 }, () => 0);
    alerts.forEach((a) => {
      if (!a) return;
      const age = state.virtualNow - a.createdAt;
      const idx = Math.min(11, Math.floor(age / 7_200_000));
      buckets[11 - idx]++;
    });
    return buckets;
  }, [alerts, state.virtualNow]);

  const scatter = useMemo(() => alerts.slice(0, 40).map((a) => ({
    x: a.confidence / 100,
    y: ({ critical: 0.95, high: 0.75, medium: 0.5, low: 0.28, info: 0.12 } as Record<Severity, number>)[a.severity],
    label: `${a.id} · ${a.technique}`,
    color: ({ critical: "var(--crit)", high: "var(--high)", medium: "var(--med)", low: "var(--low)", info: "var(--info)" } as Record<Severity, string>)[a.severity],
  })), [alerts]);

  return (
    <>
      <PageHead eyebrow="Threat hunting · cross-layer" title="Hunt console"
        sub="Query the unified signal and request lake. Field:value filters compose with free text. Hunts read the same live state as the triage queue."
        actions={<span className="chip">{alerts.length} signals · {traces.length} requests</span>} />

      <Card title="Query" meta={view === "signals" ? "signal lake" : "request lake"}>
        <div className="field">
          <label className="field-label">KQL-like query</label>
          <div className="search-input">
            <Icon name="search" size={14} />
            <input className="input" style={{ paddingLeft: 32, fontFamily: "var(--mono)" }} value={query}
              onChange={(e) => setQuery(e.target.value)} placeholder="sev:critical layer:prompt ignore instructions" />
          </div>
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: "wrap" }}>
          {PRESETS.map((p) => <button className="btn btn-sm" key={p.label} onClick={() => setQuery(p.query)}>{p.label}</button>)}
          <button className="btn btn-sm btn-primary" style={{ marginLeft: "auto" }}
            onClick={() => { if (query.trim() && !saved.includes(query)) setSaved([query, ...saved]); }}>Save hunt</button>
        </div>
        <div style={{ marginTop: 12 }}>
          <CodeBlock title="query.syntax" tag="reference">{`sev:critical  layer:tool  technique:ASI02  status:new\ntext tokens match id, title, user, tenant, model, summary\nmultiple filters are ANDed`}</CodeBlock>
        </div>
      </Card>

      <SectionHead title="Saved hunts" note={`${saved.length} in this session`} />
      <div className="pill-row">{saved.map((s) => <button className="entity-chip" key={s} onClick={() => setQuery(s)}>{s}</button>)}</div>

      <SectionHead title="Result shape" note="distribution & confidence" />
      <div className="split">
        <Card title="Signal distribution" meta="12 × 2h buckets">
          <Histogram values={histogram} labels={histogram.map((_, i) => `${i * 2}h`)} color="var(--acc)" />
        </Card>
        <Card title="Confidence vs severity" meta="top 40 matches">
          <ScatterPlot points={scatter} xLabel="confidence" yLabel="severity" />
        </Card>
      </div>

      <SectionHead title="Results" note={view === "signals" ? "matching signals" : "matching requests"} />
      <div className="seg" style={{ marginBottom: 12 }}>
        <button className={`seg-btn ${view === "signals" ? "active" : ""}`} onClick={() => setView("signals")}>Signals ({alerts.length})</button>
        <button className={`seg-btn ${view === "requests" ? "active" : ""}`} onClick={() => setView("requests")}>Requests ({traces.length})</button>
      </div>
      {(view === "signals" ? alerts.length : traces.length) === 0 ? (
        <EmptyState title="No matches." note="Try a broader field filter or a shorter text token." />
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          <div className="table-wrap">
            <table className="data">
              <thead><tr>
                {view === "signals" ? <><th>Signal</th><th>Severity</th><th>Layer</th><th>Technique</th><th>Confidence</th><th>Created</th><th /></>
                  : <><th>Request</th><th>Verdict</th><th>Model</th><th>Surface</th><th>User</th><th>At</th><th /></>}
              </tr></thead>
              <tbody>
                {view === "signals" ? signalPager.rows.map((a) => a && (
                  <tr key={a.id}>
                    <td><span className="table-title">{a.title}</span><span className="table-sub mono">{a.id} · {a.ruleId}</span></td>
                    <td><SeverityBadge severity={a.severity} /></td>
                    <td className="mono">{a.layer.toUpperCase()}</td>
                    <td><Badge>{a.technique}</Badge></td>
                    <td className="mono">{a.confidence}%</td>
                    <td className="mono nowrap">{fmtDateTime(a.createdAt).slice(0, 16)}</td>
                    <td><Link href={`/alerts?q=${encodeURIComponent(a.id)}`} className="icon-btn"><Icon name="arrow" size={13} /></Link></td>
                  </tr>
                )) : tracePager.rows.map((t) => t && (
                  <tr key={t.id}>
                    <td><span className="table-title mono">{t.id}</span><span className="table-sub">{t.requestId}</span></td>
                    <td><Badge tone={t.verdict === "blocked" ? "critical" : t.verdict === "flagged" ? "high" : "ok"}>{t.verdict}</Badge></td>
                    <td className="mono" style={{ fontSize: 10.5 }}>{t.model}</td>
                    <td>{t.surface}</td><td>{t.user}</td>
                    <td className="mono nowrap">{fmtDateTime(t.at).slice(0, 16)}</td>
                    <td><Link href={`/traces?q=${encodeURIComponent(t.id)}`} className="icon-btn"><Icon name="arrow" size={13} /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <Pagination page={pager.page} pages={pager.pages} total={pager.total} start={pager.start} end={pager.end} onPage={pager.setPage} noun={view === "signals" ? "signals" : "requests"} />
      <div style={{ marginTop: 14 }}><Badge tone="acc">LIVE</Badge> <Badge>read-only</Badge> <Badge>audited query</Badge></div>
    </>
  );
}
