"use client";

import { useState } from "react";
import { Badge, Card, DataTable, Notice } from "@/components/ui";
import { Pagination, usePagination } from "@/components/pagination";
import { useVantage } from "@/lib/store";
import { fmtDateTime } from "@/lib/format";

export default function AuditPage() {
  const { state } = useVantage();
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const rows = state.audit.filter((e) => {
    if (category !== "all" && e.category !== category) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return `${e.id} ${e.actor} ${e.action} ${e.target} ${e.detail}`.toLowerCase().includes(q);
  });

  const pager = usePagination(rows, `${category}|${query}`);

  return (
    <>
      <Notice><span><span className="mono">APPEND-ONLY · </span>Every triage decision, policy change, response action and playbook step is recorded here with the acting analyst and virtual timestamp. Entries cannot be edited or removed in the simulation.</span></Notice>
      <div className="filters" style={{ marginBottom: 14 }}>
        <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All categories</option>{["triage", "case", "response", "detection", "config", "system"].map((c) => <option key={c}>{c}</option>)}
        </select>
        <input className="input" style={{ width: 260 }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="actor, action, target…" />
        <span className="chip">{pager.total} of {state.audit.length} entries</span>
      </div>
      <DataTable headers={[{ label: "Timestamp" }, { label: "Entry" }, { label: "Actor" }, { label: "Action" }, { label: "Target" }, { label: "Detail" }, { label: "Category" }]}
        foot={<><span>{pager.total} entries · newest first</span><span>Audit persists across refresh</span></>}>
        {pager.rows.map((e) => (
          <tr key={e.id}>
            <td className="mono nowrap" style={{ fontSize: 10 }}>{fmtDateTime(e.at)}</td>
            <td className="mono" style={{ fontSize: 10 }}>{e.id}</td>
            <td>{e.actor}</td>
            <td><span className="mono" style={{ fontSize: 11, color: "var(--ink)" }}>{e.action}</span></td>
            <td className="mono" style={{ fontSize: 10.5 }}>{e.target}</td>
            <td className="truncate" style={{ maxWidth: 360 }}>{e.detail}</td>
            <td><Badge tone={e.category === "response" ? "high" : e.category === "detection" ? "acc" : ""}>{e.category}</Badge></td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={pager.page} pages={pager.pages} total={pager.total} start={pager.start} end={pager.end} onPage={pager.setPage} noun="entries" />
    </>
  );
}
