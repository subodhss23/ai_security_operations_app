"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Badge, DataTable, EmptyState, PageHead, SeverityBadge, StatusDot } from "@/components/ui";
import { Pagination, usePagination } from "@/components/pagination";
import { useVantage } from "@/lib/store";
import { fmtAge, fmtSla } from "@/lib/format";
import type { Case } from "@/lib/types";

export default function CasesPage() {
  const router = useRouter();
  const { state, dispatch } = useVantage();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");

  const rows = useMemo(() => {
    let list = state.cases.slice();
    if (filter !== "all") list = filter === "mine" ? list.filter((c) => c.owner === state.analyst?.name) : list.filter((c) => c.status === filter);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((c) => `${c.id} ${c.title} ${c.owner} ${c.summary}`.toLowerCase().includes(q));
    }
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }, [state.cases, state.analyst, filter, query]);

  const pager = usePagination(rows, `${filter}|${query}`);

  const statusState = (s: Case["status"]): "ok" | "warn" | "bad" | "off" =>
    s === "resolved" ? "ok" : s === "contained" || s === "eradicated" ? "warn" : s === "investigating" ? "bad" : "off";

  return (
    <>
      <PageHead eyebrow="Incident response" title="Cases"
        sub="Correlated investigations across layers. Escalated alerts arrive here with their evidence bundle intact."
        actions={<>
          <div className="search-input" style={{ width: 230 }}><Icon name="search" size={13} />
            <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="case id or title…" /></div>
          <button className="btn btn-sm btn-primary" onClick={() => setCreating((v) => !v)}>New case</button>
        </>} />
      {creating && (
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="card-body tight row">
            <div className="field" style={{ flex: 1 }}>
              <label className="field-label">Case title</label>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Describe the investigation" />
            </div>
            <button className="btn btn-sm btn-primary" style={{ marginTop: 17 }} onClick={() => {
              dispatch({ type: "CREATE_CASE", title: title.trim() }); setTitle(""); setCreating(false);
            }}>Create</button>
            <button className="btn btn-sm" style={{ marginTop: 17 }} onClick={() => setCreating(false)}>Cancel</button>
          </div>
        </div>
      )}
      <div className="seg" style={{ marginBottom: 14 }}>
        {[["all", "All cases"], ["mine", "Owned by me"], ["open", "Open"], ["investigating", "Investigating"], ["contained", "Contained"], ["resolved", "Resolved"]].map(([id, label]) => (
          <button key={id} className={`seg-btn ${filter === id ? "active" : ""}`} onClick={() => setFilter(id)}>{label}</button>
        ))}
      </div>

      {rows.length === 0 ? <EmptyState title="No cases in this view." note="Create a case or adjust the filter." /> : (
        <DataTable
          headers={[{ label: "Case" }, { label: "Severity" }, { label: "Priority" }, { label: "Status" }, { label: "Signals", right: true },
            { label: "Tasks", right: true }, { label: "Layers", right: true }, { label: "Owner" }, { label: "SLA" }, { label: "Updated" }]}
          foot={<><span>{pager.total} cases</span><span>Owner changes and status updates are audited</span></>}
        >
          {pager.rows.map((c) => {
            const layers = new Set(c.alertIds.map((id) => state.alerts.find((a) => a.id === id)?.layer).filter(Boolean));
            const sla = fmtSla(c.slaDueAt, state.virtualNow);
            return (
              <tr key={c.id} className="clickable" onClick={() => router.push(`/cases/${c.id}`)}>
                <td><span className="table-title">{c.title}</span><span className="table-sub">{c.id} · {c.steps.length} chain steps</span></td>
                <td><SeverityBadge severity={c.severity} /></td>
                <td><Badge tone={c.priority === "P1" ? "critical" : c.priority === "P2" ? "high" : c.priority === "P3" ? "medium" : ""}>{c.priority}</Badge></td>
                <td><span className="row" style={{ gap: 7 }}><StatusDot state={statusState(c.status)} /><span className="mono" style={{ fontSize: 10.5 }}>{c.status}</span></span></td>
                <td className="right mono">{c.alertIds.length}</td>
                <td className="right mono">{c.tasks.filter((t) => t.status !== "done").length}/{c.tasks.length}</td>
                <td className="right mono">{layers.size}</td>
                <td>{c.owner}</td>
                <td className="mono" style={{ color: sla.breach ? "var(--crit)" : undefined }}>{sla.label}</td>
                <td className="mono nowrap">{fmtAge(c.updatedAt, state.virtualNow)}</td>
              </tr>
            );
          })}
        </DataTable>
      )}
      <Pagination page={pager.page} pages={pager.pages} total={pager.total} start={pager.start} end={pager.end} onPage={pager.setPage} noun="cases" />
    </>
  );
}
