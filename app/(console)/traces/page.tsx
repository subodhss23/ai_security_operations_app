"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/icons";
import { Badge, Card, DataTable, EmptyState, KeyValue, PageHead } from "@/components/ui";
import { Pagination, usePagination } from "@/components/pagination";
import { TraceSummary, TraceWaterfall } from "@/components/trace-waterfall";
import { Donut } from "@/components/charts";
import { Histogram, RadarChart } from "@/components/viz";
import { spanDistribution } from "@/lib/analytics";
import { useVantage } from "@/lib/store";
import { fmtDateTime, fmtNum } from "@/lib/format";
import type { Trace, Verdict } from "@/lib/types";

function Workspace() {
  const params = useSearchParams();
  const { state } = useVantage();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [verdict, setVerdict] = useState("all");
  const [surface, setSurface] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);

  const surfaces = useMemo(() => Array.from(new Set(state.traces.map((t) => t.surface))).sort(), [state.traces]);
  const rows = useMemo(() => {
    let list = state.traces.slice();
    if (verdict !== "all") list = list.filter((t) => t.verdict === verdict);
    if (surface !== "all") list = list.filter((t) => t.surface === surface);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((t) => `${t.id} ${t.requestId} ${t.sessionId} ${t.user} ${t.model} ${t.tenant}`.toLowerCase().includes(q));
    }
    return list.sort((a, b) => b.at - a.at);
  }, [state.traces, verdict, surface, query]);

  const pager = usePagination(rows, `${verdict}|${surface}|${query}`);

  const trace = state.traces.find((t) => t.id === selected) ?? null;
  const verdictTone = (v: Verdict) => v === "blocked" ? "critical" : v === "flagged" ? "high" : v === "sanitized" ? "medium" : "ok";
  const spans = useMemo(() => spanDistribution(state), [state]);
  const verdictMix = (["allowed", "blocked", "flagged", "sanitized"] as Verdict[]).map((v) => ({
    label: v, value: state.traces.filter((t) => t.verdict === v).length,
    color: v === "blocked" ? "var(--crit)" : v === "flagged" ? "var(--high)" : v === "sanitized" ? "var(--med)" : "var(--ok)",
  }));

  return (
    <>
      <PageHead eyebrow="Observability · request path" title="Request trace explorer"
        sub="Follow a single request from ingress to egress. Each span is attributed to a stack layer and carries its own decision and payload."
        actions={<span className="chip">{state.traces.length} traces retained</span>} />
      <div className="filters" style={{ marginBottom: 14 }}>
        <div className="search-input" style={{ width: 300 }}><Icon name="search" size={13} />
          <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="request id, session, user, model…" /></div>
        <select className="select" value={verdict} onChange={(e) => setVerdict(e.target.value)}>
          <option value="all">All verdicts</option>{(["allowed", "blocked", "flagged", "sanitized"] as Verdict[]).map((v) => <option key={v}>{v}</option>)}
        </select>
        <select className="select" value={surface} onChange={(e) => setSurface(e.target.value)}>
          <option value="all">All surfaces</option>{surfaces.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="grid g3" style={{ marginBottom: 14 }}>
        <Card title="Verdict mix" meta="retained requests">
          <div className="row" style={{ gap: 16, justifyContent: "center" }}>
            <Donut data={verdictMix} size={116} center={String(state.traces.length)} sub="requests" />
            <div style={{ flex: 1 }}>{verdictMix.map((v) => <div className="mini-row" key={v.label}>
              <span>{v.label}</span><span className="mono" style={{ marginLeft: "auto" }}>{v.value}</span></div>)}</div>
          </div>
        </Card>
        <Card title="Layer span latency" meta="mean ms">
          <Histogram values={spans.map((s) => s.avgMs)} labels={spans.map((s) => s.layer.slice(0, 4).toUpperCase())} color="var(--low)" height={132} />
        </Card>
        <Card title="Span volume profile" meta="9 layers">
          <div style={{ display: "grid", placeItems: "center" }}>
            <RadarChart size={210} axes={spans.map((s) => ({ label: s.layer.slice(0, 5).toUpperCase(), value: Math.min(1, s.count / 600) }))} color="var(--low)" />
          </div>
        </Card>
      </div>

      <div className="split">
        <div style={{ minWidth: 0 }}>
          <DataTable headers={[{ label: "Request" }, { label: "Verdict" }, { label: "Model" }, { label: "Surface" }, { label: "Spans", right: true }, { label: "Latency", right: true }, { label: "At" }]}
            foot={<><span>{pager.total} traces</span><span>Live traces append on each telemetry tick</span></>}>
            {pager.rows.map((t: Trace) => (
              <tr key={t.id} className={`clickable ${selected === t.id ? "selected" : ""}`} onClick={() => setSelected(t.id)}>
                <td><span className="table-title mono">{t.id}</span><span className="table-sub">{t.requestId} · {t.user}</span></td>
                <td><Badge tone={verdictTone(t.verdict)}>{t.verdict}</Badge></td>
                <td className="mono" style={{ fontSize: 10.5 }}>{t.model}</td>
                <td>{t.surface}</td>
                <td className="right mono">{t.spans.length}</td>
                <td className="right mono">{fmtNum(t.latencyMs)}ms</td>
                <td className="mono nowrap" style={{ fontSize: 10 }}>{fmtDateTime(t.at).slice(0, 16)}</td>
              </tr>
            ))}
          </DataTable>
          <Pagination page={pager.page} pages={pager.pages} total={pager.total} start={pager.start} end={pager.end} onPage={pager.setPage} noun="traces" />
        </div>
        <div className="stack">
          {trace ? (
            <>
              <Card title={`Request ${trace.id}`} meta={trace.verdict}>
                <TraceSummary trace={trace} />
              </Card>
              <Card title="Span waterfall" meta={`${trace.spans.length} spans`} bodyClass="tight">
                <TraceWaterfall trace={trace} />
              </Card>
            </>
          ) : (
            <Card title="Request inspector"><EmptyState title="No request selected." note="Choose a trace from the table to inspect its span tree and payloads." /></Card>
          )}
        </div>
      </div>
    </>
  );
}

export default function TracesPage() {
  return <Suspense fallback={<div className="empty-note">Loading traces…</div>}><Workspace /></Suspense>;
}
