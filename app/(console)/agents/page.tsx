"use client";

import { useState } from "react";
import { Badge, Card, CodeBlock, DataTable, Notice, SectionHead } from "@/components/ui";
import { Pagination, usePagination } from "@/components/pagination";
import { Icon } from "@/components/icons";
import { useVantage } from "@/lib/store";
import { fmtAge } from "@/lib/format";
import type { Agent } from "@/lib/types";

export default function AgentsPage() {
  const { state, dispatch } = useVantage();
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const rows = state.agents.filter((a) => filter === "all" || a.status === filter);
  const agent = state.agents.find((a) => a.id === selected) ?? null;
  const riskTone = (r: Agent["risk"]) => r === "critical" ? "critical" : r === "high" ? "high" : r === "medium" ? "medium" : "";
  const pager = usePagination(rows, filter);

  return (
    <>
      <Notice tone="warn"><span><span className="mono">AUTONOMY · </span>{state.agents.filter((a) => a.risk === "critical").length} agent flagged critical. Goal integrity, step budgets and kill switches are enforced by the orchestrator, not by the agent.</span></Notice>
      <div className="seg" style={{ marginBottom: 14 }}>
        {[["all", "All agents"], ["running", "Running"], ["paused", "Paused"], ["killed", "Killed"]].map(([id, label]) =>
          <button key={id} className={`seg-btn ${filter === id ? "active" : ""}`} onClick={() => setFilter(id)}>{label}</button>)}
      </div>
      <SectionHead title="Agent fleet" note={`${state.agents.length} registrations`} />
      <DataTable headers={[{ label: "Agent" }, { label: "Goal" }, { label: "Tools", right: true }, { label: "Iterations", right: true }, { label: "Risk" }, { label: "Status" }, { label: "Uptime" }]}
        foot={<><span>{pager.total} agents</span><span>Pause or kill actions are audited</span></>}>
        {pager.rows.map((a) => (
          <tr key={a.id} className={`clickable ${selected === a.id ? "selected" : ""}`} onClick={() => setSelected(a.id)}>
            <td><span className="table-title mono">{a.name}</span><span className="table-sub">{a.id} · {a.owner}</span></td>
            <td className="truncate" style={{ maxWidth: 300 }}>{a.goal}</td>
            <td className="right mono">{a.tools.length}</td>
            <td className="right mono">{a.iterations}</td>
            <td><Badge tone={riskTone(a.risk)}>{a.risk}</Badge></td>
            <td><Badge tone={a.status === "running" ? "ok" : a.status === "paused" ? "high" : "critical"}>{a.status}</Badge></td>
            <td className="mono nowrap">{fmtAge(a.startedAt, state.virtualNow)}</td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={pager.page} pages={pager.pages} total={pager.total} start={pager.start} end={pager.end} onPage={pager.setPage} noun="agents" />

      {agent && (
        <div className="card" style={{ marginTop: 14 }}>
          <div className="card-head"><span className="card-title">Agent control · {agent.name}</span><span className="card-meta">{agent.id}</span></div>
          <div className="card-body">
            <div className="split">
              <div className="stack">
                <div className="row" style={{ gap: 8 }}>
                  <button className="btn btn-sm" onClick={() => dispatch({ type: "SET_AGENT_STATUS", id: agent.id, status: "paused" })}><Icon name="pause" size={12} /> Pause</button>
                  <button className="btn btn-sm" onClick={() => dispatch({ type: "SET_AGENT_STATUS", id: agent.id, status: "running" })}><Icon name="play" size={12} /> Resume</button>
                  <button className="btn btn-sm btn-danger" onClick={() => dispatch({ type: "SET_AGENT_STATUS", id: agent.id, status: "killed" })}>Kill switch</button>
                </div>
                <div className="pill-row">{agent.permissions.map((p) => <Badge key={p}>{p}</Badge>)}</div>
                <p style={{ color: "var(--muted)", fontSize: 12.5, margin: 0 }}><span className="mono">last goal · </span>{agent.lastGoal}</p>
                <p style={{ color: "var(--muted)", fontSize: 12.5, margin: 0 }}>{agent.notes}</p>
              </div>
              <Card title="Granted tools" bodyClass="tight">
                <div className="mini-list">{agent.tools.map((t) => {
                  const tool = state.tools.find((x) => x.name === t);
                  return <div className="mini-row" key={t}><Badge tone={tool?.status === "disabled" ? "critical" : ""}>{tool?.status ?? "unknown"}</Badge>
                    <span className="grow mono">{t}</span><span className="mono dim">{tool?.scope ?? "—"}</span></div>;
                })}</div>
              </Card>
            </div>
          </div>
        </div>
      )}

      <SectionHead title="Orchestrator invariants" note="non-negotiable controls" />
      <div className="grid g2">
        <Card title="Goal integrity" meta="signed objectives">
          <CodeBlock title="goal.integrity" tag="enforced">{`goal_hash = hash(operator_goal + version)\nif tool_output changes goal_hash:\n    pause(run)\n    emit ASI01 goal_drift\n    require human review`}</CodeBlock>
        </Card>
        <Card title="Supervision" meta="immutable config">
          <CodeBlock title="agent.config" tag="enforced">{`agent.config.step_budget = 500\nagent.config.supervision_interval = 30s\ndeny runtime writes to agent.config\nkill_switch = always_available`}</CodeBlock>
        </Card>
      </div>
    </>
  );
}
