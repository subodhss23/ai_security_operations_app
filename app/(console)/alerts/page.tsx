"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertDrawer } from "@/components/alert-drawer";
import { Icon } from "@/components/icons";
import { Badge, DataTable, EmptyState, PageHead, SeverityBadge } from "@/components/ui";
import { Pagination, usePagination } from "@/components/pagination";
import { useVantage } from "@/lib/store";
import { fmtAge, fmtPct, fmtSla } from "@/lib/format";
import { LAYERS, SEVERITIES, TECHNIQUES } from "@/lib/taxonomy";
import type { Alert, AlertStatus, Severity } from "@/lib/types";

type View = "my" | "critical" | "sla" | "today" | "all";

function AlertsWorkspace() {
  const params = useSearchParams();
  const { state, dispatch } = useVantage();
  const [view, setView] = useState<View>("my");
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const [layer, setLayer] = useState("all");
  const [technique, setTechnique] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const [drawerId, setDrawerId] = useState<string | null>(null);

  useEffect(() => { const q = params.get("q"); if (q) setQuery(q); }, [params]);

  const assignees = useMemo(() => Array.from(new Set(state.alerts.map((a) => a.assignee).filter(Boolean) as string[])).sort(), [state.alerts]);

  const rows = useMemo(() => {
    let list = state.alerts.slice();
    const me = state.analyst?.name;
    if (view === "my") list = list.filter((a) => a.assignee === me || a.status === "new");
    if (view === "critical") list = list.filter((a) => a.severity === "critical" && a.status !== "closed");
    if (view === "sla") list = list.filter((a) => a.status !== "closed" && a.slaDueAt < state.virtualNow + 3_600_000);
    if (view === "today") list = list.filter((a) => state.virtualNow - a.createdAt < 14_400_000);
    if (severity !== "all") list = list.filter((a) => a.severity === severity);
    if (status !== "all") list = list.filter((a) => a.status === status);
    if (layer !== "all") list = list.filter((a) => a.layer === layer);
    if (technique !== "all") list = list.filter((a) => a.technique === technique);
    if (assignee === "unassigned") list = list.filter((a) => !a.assignee);
    else if (assignee !== "all") list = list.filter((a) => a.assignee === assignee);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((a) => `${a.id} ${a.title} ${a.subject} ${a.tenant} ${a.ruleId} ${a.technique} ${a.requestId}`.toLowerCase().includes(q));
    }
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }, [state.alerts, state.virtualNow, state.analyst, view, severity, status, layer, technique, assignee, query]);

  const pager = usePagination(rows, `${view}|${severity}|${status}|${layer}|${technique}|${assignee}|${query}`);

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.key === "j") { e.preventDefault(); setCursor((c) => Math.min(c + 1, pager.rows.length - 1)); }
      if (e.key === "k") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
      if (e.key === "Enter" && pager.rows[cursor]) { e.preventDefault(); setDrawerId(pager.rows[cursor].id); }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [pager.rows, cursor]);

  const views: { id: View; label: string; count: number }[] = [
    { id: "my", label: "My queue", count: state.alerts.filter((a) => a.assignee === state.analyst?.name || a.status === "new").length },
    { id: "critical", label: "Unassigned critical", count: state.alerts.filter((a) => a.severity === "critical" && a.status !== "closed").length },
    { id: "sla", label: "SLA at risk", count: state.alerts.filter((a) => a.status !== "closed" && a.slaDueAt < state.virtualNow + 3_600_000).length },
    { id: "today", label: "New this shift", count: state.alerts.filter((a) => state.virtualNow - a.createdAt < 14_400_000).length },
    { id: "all", label: "All signals", count: state.alerts.length },
  ];

  const openAlert = state.alerts.find((a) => a.id === drawerId) ?? null;
  const toggle = (id: string) => setSelectedIds((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);

  function bulk(op: "assign" | "investigating" | "escalate" | "close") {
    if (!selectedIds.length) return;
    dispatch({ type: "BULK_ALERT", ids: selectedIds, operation: op, disposition: "suspicious" });
    setSelectedIds([]);
  }

  return (
    <>
      <PageHead
        eyebrow="Triage · all layers"
        title="Alert queue"
        sub="Read why a signal fired, follow the request, then assign, close or escalate. Every disposition is recorded in the audit trail."
        actions={<>
          <span className="chip">{pager.total} shown</span>
          <span className="chip">{selectedIds.length} selected</span>
          <button className="btn btn-sm" onClick={() => bulk("assign")} disabled={!selectedIds.length}>Assign to me</button>
          <button className="btn btn-sm" onClick={() => bulk("investigating")} disabled={!selectedIds.length}>Investigating</button>
          <button className="btn btn-sm" onClick={() => bulk("escalate")} disabled={!selectedIds.length}>Escalate</button>
          <button className="btn btn-sm btn-danger" onClick={() => bulk("close")} disabled={!selectedIds.length}>Close as suspicious</button>
        </>}
      />

      <div className="stack" style={{ marginBottom: 14 }}>
        <div className="seg">
          {views.map((v) => <button key={v.id} className={`seg-btn ${view === v.id ? "active" : ""}`} onClick={() => { setView(v.id); setCursor(0); }}>
            {v.label}<span className="count">{v.count}</span>
          </button>)}
        </div>
        <div className="filters">
          <div className="search-input" style={{ width: 260 }}>
            <Icon name="search" size={13} />
            <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="id, title, user, request…" />
          </div>
          <select className="select" value={severity} onChange={(e) => setSeverity(e.target.value)}>
            <option value="all">All severities</option>{SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            {(["new", "triaged", "investigating", "escalated", "closed"] as AlertStatus[]).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="select" value={layer} onChange={(e) => setLayer(e.target.value)}>
            <option value="all">All layers</option>{LAYERS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <select className="select" value={technique} onChange={(e) => setTechnique(e.target.value)} style={{ maxWidth: 190 }}>
            <option value="all">All techniques</option>{TECHNIQUES.map((t) => <option key={t.id} value={t.id}>{t.id} {t.name}</option>)}
          </select>
          <select className="select" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            <option value="all">Any assignee</option><option value="unassigned">Unassigned</option>{assignees.map((a) => <option key={a}>{a}</option>)}
          </select>
          {(severity !== "all" || status !== "all" || layer !== "all" || technique !== "all" || assignee !== "all" || query) &&
            <button className="btn btn-sm" onClick={() => { setSeverity("all"); setStatus("all"); setLayer("all"); setTechnique("all"); setAssignee("all"); setQuery(""); }}>Clear filters</button>}
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="Nothing in this view." note="Adjust the saved view or clear a filter to widen the queue." />
      ) : (
        <DataTable
          headers={[
            { label: "" }, { label: "Signal" }, { label: "Severity" }, { label: "Confidence", right: true },
            { label: "Layer" }, { label: "Technique" }, { label: "Subject" }, { label: "Age" },
            { label: "SLA" }, { label: "Status" }, { label: "Assignee" },
          ]}
          foot={<><span>{pager.total} signals · J/K to move, Enter to open</span><span>Sorted by newest</span></>}
        >
          {pager.rows.map((a: Alert, i) => {
            const sla = fmtSla(a.slaDueAt, state.virtualNow);
            return (
              <tr key={a.id} className={`clickable ${i === cursor ? "selected" : ""}`} onClick={() => { setDrawerId(a.id); setCursor(i); }}>
                <td onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={selectedIds.includes(a.id)} onChange={() => toggle(a.id)} aria-label={`Select ${a.id}`} /></td>
                <td><span className="table-title">{a.title}</span><span className="table-sub">{a.id} · {a.ruleId} · {a.source}</span></td>
                <td><SeverityBadge severity={a.severity} /></td>
                <td className="right mono">{fmtPct(a.confidence / 100)}</td>
                <td className="mono">{a.layer.toUpperCase()}</td>
                <td><Badge>{a.technique}</Badge></td>
                <td className="truncate" style={{ maxWidth: 140 }}>{a.subject}</td>
                <td className="mono nowrap">{fmtAge(a.createdAt, state.virtualNow)}</td>
                <td className="mono nowrap" style={{ color: sla.breach ? "var(--crit)" : sla.soon ? "var(--med)" : undefined }}>{sla.label}</td>
                <td><span className="mono" style={{ fontSize: 10.5 }}>{a.status}</span></td>
                <td className="mono" style={{ fontSize: 10.5 }}>{a.assignee ?? <span className="dim">—</span>}</td>
              </tr>
            );
          })}
        </DataTable>
      )}

      <Pagination
        page={pager.page}
        pages={pager.pages}
        total={pager.total}
        start={pager.start}
        end={pager.end}
        onPage={(p) => { pager.setPage(p); setCursor(0); }}
        noun="signals"
      />

      <AlertDrawer alert={openAlert} open={!!drawerId} onClose={() => setDrawerId(null)} />
    </>
  );
}

export default function AlertsPage() {
  return <Suspense fallback={<div className="empty-note">Loading queue…</div>}><AlertsWorkspace /></Suspense>;
}
