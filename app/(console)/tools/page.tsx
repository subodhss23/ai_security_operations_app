"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/icons";
import { Badge, Card, DataTable, Notice, SectionHead } from "@/components/ui";
import { Pagination, usePagination } from "@/components/pagination";
import { useVantage } from "@/lib/store";
import { fmtCompact, fmtDateTime } from "@/lib/format";
import type { Tool } from "@/lib/types";

function Workspace() {
  const params = useSearchParams();
  const { state, dispatch } = useVantage();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [selected, setSelected] = useState<string | null>(null);
  const tools = state.tools.filter((t) => `${t.name} ${t.id} ${t.kind} ${t.scope} ${t.server ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  const tool = state.tools.find((t) => t.id === selected) ?? null;
  const riskTone = (r: Tool["risk"]) => r === "critical" ? "critical" : r === "high" ? "high" : r === "medium" ? "medium" : "";
  const pager = usePagination(tools, query);

  return (
    <>
      <Notice tone="warn"><span><span className="mono">POLICY · </span>Tool calls are checked against the caller's grant at dispatch time. Restrict or disable a tool to block all new calls; existing grants are recorded in the audit trail.</span></Notice>
      <SectionHead title="Tool registry" note={`${state.tools.length} tools`} />
      <div className="filters" style={{ marginBottom: 14 }}>
        <div className="search-input" style={{ width: 280 }}><Icon name="search" size={13} />
          <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="tool name, kind, server…" /></div>
        <span className="chip">{state.tools.length - state.tools.filter((t) => t.status === "disabled").length} callable</span>
      </div>

      <DataTable headers={[{ label: "Tool" }, { label: "Kind" }, { label: "Server" }, { label: "Scope" }, { label: "Permissions" }, { label: "Risk" }, { label: "Calls 24h", right: true }, { label: "Status" }]}
        foot={<><span>{pager.total} tools</span><span>Select a tool to inspect its policy</span></>}>
        {pager.rows.map((t) => (
          <tr key={t.id} className={`clickable ${selected === t.id ? "selected" : ""}`} onClick={() => setSelected(t.id)}>
            <td><span className="table-title mono">{t.name}</span><span className="table-sub">{t.id}</span></td>
            <td>{t.kind}</td>
            <td className="mono" style={{ fontSize: 10.5 }}>{t.server ?? "—"}</td>
            <td><Badge>{t.scope}</Badge></td>
            <td className="mono" style={{ fontSize: 10 }}>{t.permissions.join(" · ")}</td>
            <td><Badge tone={riskTone(t.risk)}>{t.risk}</Badge></td>
            <td className="right mono">{fmtCompact(t.calls24h)}</td>
            <td><Badge tone={t.status === "active" ? "ok" : t.status === "restricted" ? "high" : "critical"}>{t.status}</Badge></td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={pager.page} pages={pager.pages} total={pager.total} start={pager.start} end={pager.end} onPage={pager.setPage} noun="tools" />

      {tool && (
        <div className="card" style={{ marginTop: 14 }}>
          <div className="card-head"><span className="card-title">Tool policy · {tool.name}</span><span className="card-meta">{tool.id}</span></div>
          <div className="card-body">
            <div className="split">
              <div className="stack">
                <p style={{ color: "var(--muted)", fontSize: 12.5, margin: 0 }}>{tool.description}</p>
                <div className="row" style={{ flexWrap: "wrap" }}>
                  <select className="select" style={{ maxWidth: 150 }} value={tool.status}
                    onChange={(e) => dispatch({ type: "SET_TOOL_STATUS", id: tool.id, status: e.target.value as Tool["status"] })}>
                    {(["active", "restricted", "disabled"] as Tool["status"][]).map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <span className="mono dim" style={{ fontSize: 10 }}>owner {tool.owner} · last call {fmtDateTime(tool.lastCalled)}</span>
                </div>
              </div>
              <Card title="Grant envelope" bodyClass="tight">
                <div className="pill-row">{tool.permissions.map((p) => <Badge key={p}>{p}</Badge>)}</div>
                <div className="mono dim" style={{ fontSize: 10, marginTop: 12 }}>scope={tool.scope} · kind={tool.kind} · calls={tool.calls24h}</div>
              </Card>
            </div>
          </div>
        </div>
      )}

      <SectionHead title="MCP servers" note={`${state.mcpServers.length} registered`} />
      <div className="grid g3">
        {state.mcpServers.map((m) => (
          <Card key={m.id} title={m.name} meta={m.id}>
            <div className="mono" style={{ fontSize: 10, color: "var(--dim)", lineHeight: 1.9 }}>
              <div>endpoint {m.endpoint}</div>
              <div>transport {m.transport} · {m.tools} tools · v{m.version}</div>
              <div>publisher {m.publisher}</div>
              <div>last seen {fmtDateTime(m.lastSeen)}</div>
            </div>
            <div className="row" style={{ marginTop: 12, justifyContent: "space-between" }}>
              <Badge tone={m.trust === "verified" ? "ok" : m.trust === "community" ? "medium" : "critical"}>{m.trust}</Badge>
              <Badge tone={m.status === "connected" ? "ok" : "high"}>{m.status}</Badge>
            </div>
            <p style={{ color: "var(--muted)", fontSize: 11.5, margin: "10px 0 0" }}>{m.notes}</p>
          </Card>
        ))}
      </div>
    </>
  );
}

export default function ToolsPage() {
  return <Suspense fallback={<div className="empty-note">Loading tools…</div>}><Workspace /></Suspense>;
}
