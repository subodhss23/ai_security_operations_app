"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Badge, Card, SectionHead, SeverityBadge, StatusDot } from "@/components/ui";
import { PLAYBOOKS } from "@/lib/playbooks";
import { useVantage } from "@/lib/store";
import { fmtDateTime } from "@/lib/format";
import type { Severity } from "@/lib/types";

export default function PlaybooksPage() {
  const { state, dispatch } = useVantage();
  const [severity, setSeverity] = useState("all");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => PLAYBOOKS.filter((p) => {
    if (severity !== "all" && p.severity !== severity) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return `${p.id} ${p.name} ${p.owner} ${p.trigger} ${p.scope}`.toLowerCase().includes(q);
  }), [severity, query]);

  return (
    <>
      <SectionHead title="Response playbooks" note={`${PLAYBOOKS.length} authored · ${state.runs.length} runs`} />
      <div className="filters" style={{ marginBottom: 14 }}>
        <div className="search-input" style={{ width: 300 }}>
          <Icon name="search" size={13} />
          <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="playbook, owner, trigger…" />
        </div>
        <select className="select" value={severity} onChange={(e) => setSeverity(e.target.value)}>
          <option value="all">All severities</option>
          {(["critical", "high", "medium", "low"] as Severity[]).map((s) => <option key={s}>{s}</option>)}
        </select>
        <span className="chip">{visible.length} shown</span>
      </div>

      <div className="grid g2">
        {visible.map((p) => (
          <Card key={p.id} title={`${p.id} · ${p.name}`} meta={`${p.owner} · v${p.version}`}>
            <p style={{ color: "var(--muted)", fontSize: 12.5, margin: 0 }}>{p.description}</p>
            <div className="row" style={{ marginTop: 12, flexWrap: "wrap", gap: 6 }}>
              <SeverityBadge severity={p.severity} />
              <Badge>{p.slaMinutes}m SLA</Badge>
              <Badge>{p.steps.length} steps</Badge>
              <Badge>{p.approvals} approval{p.approvals === 1 ? "" : "s"}</Badge>
              <Badge tone="acc">{p.runs} runs</Badge>
            </div>
            <div className="mono dim" style={{ fontSize: 10, marginTop: 10 }}>{p.trigger} · {p.scope}</div>

            <div className="grid g2" style={{ marginTop: 12 }}>
              <div>
                <div className="mono dim" style={{ fontSize: 9, letterSpacing: "0.08em" }}>PREREQUISITES</div>
                <div className="mini-list" style={{ marginTop: 5 }}>
                  {p.prerequisites.map((x) => <div className="mini-row" key={x}><span className="grow" style={{ fontSize: 11 }}>{x}</span></div>)}
                </div>
              </div>
              <div>
                <div className="mono dim" style={{ fontSize: 9, letterSpacing: "0.08em" }}>SUCCESS CRITERIA</div>
                <div className="mini-list" style={{ marginTop: 5 }}>
                  {p.successCriteria.map((x) => <div className="mini-row" key={x}><span className="grow" style={{ fontSize: 11 }}>{x}</span></div>)}
                </div>
              </div>
            </div>

            <details style={{ marginTop: 12 }}>
              <summary className="mono" style={{ cursor: "pointer", fontSize: 10, color: "var(--acc)", letterSpacing: "0.06em" }}>
                PROCEDURE · {p.steps.length} STEPS
              </summary>
              <div className="mini-list" style={{ marginTop: 8 }}>
                {p.steps.map((s) => (
                  <div className="mini-row" key={s.id} style={{ alignItems: "flex-start" }}>
                    <span className="mono dim" style={{ width: 20 }}>{s.id}</span>
                    <span className="grow"><span style={{ display: "block", color: "var(--ink)", fontSize: 11.5 }}>{s.name}</span>
                      <span className="mono dim" style={{ fontSize: 9.5 }}>{s.detail}</span></span>
                    <Badge>{s.kind}</Badge>
                  </div>
                ))}
              </div>
            </details>

            <div className="mono dim" style={{ fontSize: 10, marginTop: 12, lineHeight: 1.7 }}>
              <div><span style={{ color: "var(--ink)" }}>Rollback · </span>{p.rollback}</div>
              <div style={{ marginTop: 4 }}>Last run {p.lastRun ? fmtDateTime(p.lastRun) : "never"} · {p.lastRunBy}</div>
            </div>

            <div className="row" style={{ marginTop: 12, justifyContent: "flex-end" }}>
              <button className="btn btn-sm btn-primary" onClick={() => dispatch({ type: "RUN_PLAYBOOK", playbookId: p.id, caseId: null })}>Run playbook</button>
            </div>
          </Card>
        ))}
      </div>

      <SectionHead title="Run history" note="live step progression" />
      {state.runs.length === 0 ? (
        <div className="empty-note" style={{ padding: 24, border: "1px dashed var(--line)", borderRadius: 10 }}>No runs in this session. Start a playbook above or from a case workbench.</div>
      ) : (
        <div className="stack">
          {state.runs.map((r) => (
            <Card key={r.id} title={`${r.id} · ${r.playbookName}`} meta={r.status}>
              <div className="spread" style={{ marginBottom: 10 }}>
                <span className="mono dim" style={{ fontSize: 10 }}>started {fmtDateTime(r.startedAt)} · case {r.caseId ?? "none"}</span>
                <Link className="btn btn-sm" href={r.caseId ? `/cases/${r.caseId}` : "/cases"}>Open case</Link>
              </div>
              <div className="mini-list">
                {r.steps.map((s) => (
                  <div className="mini-row" key={s.id}>
                    <StatusDot state={s.status === "completed" ? "ok" : s.status === "awaiting-approval" ? "warn" : s.status === "failed" ? "bad" : "off"} />
                    <span className="grow">{s.name}<span className="mono dim" style={{ display: "block", fontSize: 9.5 }}>{s.detail}</span></span>
                    <Badge tone={s.status === "completed" ? "ok" : s.status === "awaiting-approval" ? "high" : ""}>{s.status}</Badge>
                  </div>
                ))}
              </div>
              {r.status === "awaiting-approval" && <button className="btn btn-sm btn-primary" style={{ marginTop: 12 }} onClick={() => dispatch({ type: "APPROVE_RUN", runId: r.id })}>Approve next step</button>}
              {r.outcome && <div className="mono" style={{ marginTop: 10, fontSize: 10.5, color: "var(--ok)" }}>OUTCOME · {r.outcome}</div>}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
