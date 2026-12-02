"use client";

import { useState } from "react";
import { Badge, Card, DataTable, Notice, SectionHead } from "@/components/ui";
import { Pagination, usePagination } from "@/components/pagination";
import { useVantage } from "@/lib/store";
import { fmtAge } from "@/lib/format";
import type { Identity } from "@/lib/types";

export default function IdentitiesPage() {
  const { state, dispatch } = useVantage();
  const [kind, setKind] = useState("all");
  const rows = state.identities.filter((i) => kind === "all" || i.kind === kind);
  const pager = usePagination(rows, kind);
  const tone = (r: Identity["risk"]) => r === "critical" ? "critical" : r === "high" ? "high" : r === "medium" ? "medium" : "";

  return (
    <>
      <Notice tone="warn"><span><span className="mono">DELEGATION · </span>Agent authority is derived from the identity that started the run. Short-lived scoped tokens only; ambient admin credentials are never inherited.</span></Notice>
      <div className="seg" style={{ marginBottom: 14 }}>
        {[["all", "All principals"], ["human", "Humans"], ["service", "Service accounts"], ["api-key", "API keys"]].map(([id, label]) =>
          <button key={id} className={`seg-btn ${kind === id ? "active" : ""}`} onClick={() => setKind(id)}>{label}</button>)}
      </div>
      <SectionHead title="Identity & key inventory" note={`${state.identities.length} principals`} />
      <DataTable headers={[{ label: "Principal" }, { label: "Kind" }, { label: "Role" }, { label: "Scopes" }, { label: "MFA" }, { label: "Risk" }, { label: "Status" }, { label: "Last used" }, { label: "Action" }]}>
        {pager.rows.map((i) => (
          <tr key={i.id}>
            <td><span className="table-title mono">{i.name}</span><span className="table-sub">{i.id} · {i.email}</span></td>
            <td><Badge>{i.kind}</Badge></td><td>{i.role}</td>
            <td className="mono" style={{ fontSize: 10 }}>{i.scopes.join(" · ")}</td>
            <td className="mono" style={{ fontSize: 10 }}>{i.mfa}</td>
            <td><Badge tone={tone(i.risk)}>{i.risk}</Badge></td>
            <td><Badge tone={i.status === "active" ? "ok" : i.status === "revoked" ? "critical" : "high"}>{i.status}</Badge></td>
            <td className="mono nowrap">{fmtAge(i.lastUsed, state.virtualNow)}</td>
            <td>
              {i.kind === "api-key" && i.status !== "revoked" ? (
                <div className="row" style={{ gap: 4 }}>
                  <button className="btn btn-sm" onClick={() => dispatch({ type: "SET_IDENTITY_STATUS", id: i.id, status: "rotated" })}>Rotate</button>
                  <button className="btn btn-sm btn-danger" onClick={() => dispatch({ type: "SET_IDENTITY_STATUS", id: i.id, status: "revoked" })}>Revoke</button>
                </div>
              ) : i.kind === "service" && i.status !== "disabled" ? (
                <button className="btn btn-sm btn-danger" onClick={() => dispatch({ type: "SET_IDENTITY_STATUS", id: i.id, status: "disabled" })}>Disable</button>
              ) : <span className="dim mono">—</span>}
            </td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={pager.page} pages={pager.pages} total={pager.total} start={pager.start} end={pager.end} onPage={pager.setPage} noun="principals" />

      <SectionHead title="Delegation record" note="read-only" />
      <div className="grid g3">
        <Card title="Token lifetime" bodyClass="tight"><div className="mono" style={{ fontSize: 11, lineHeight: 1.9, color: "var(--muted)" }}>max 15m for agent-scoped tokens<br />no ambient admin inheritance<br />rotation required every 90d</div></Card>
        <Card title="Observed anomalies" bodyClass="tight"><div className="mono" style={{ fontSize: 11, lineHeight: 1.9, color: "var(--muted)" }}>{state.identities.filter((i) => i.risk === "critical").length} critical principals<br />{state.identities.filter((i) => i.status === "revoked").length} revoked<br />{state.identities.filter((i) => i.status === "rotated").length} rotated</div></Card>
        <Card title="Scope registry" bodyClass="tight"><div className="mono" style={{ fontSize: 11, lineHeight: 1.9, color: "var(--muted)" }}>inference:call<br />tools:invoke<br />data:read · data:export<br />admin:all (restricted)</div></Card>
      </div>
    </>
  );
}
