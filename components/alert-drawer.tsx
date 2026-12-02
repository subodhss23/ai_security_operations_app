"use client";

import { useState } from "react";
import { Drawer } from "./drawer";
import { CodeBlock, KeyValue, Notice, SeverityBadge, Tabs } from "./ui";
import { TraceSummary, TraceWaterfall } from "./trace-waterfall";
import { RadarChart } from "./viz";
import { useVantage } from "@/lib/store";
import { fmtDateTime, fmtSla } from "@/lib/format";
import type { Alert, Disposition } from "@/lib/types";

export function AlertDrawer({ alert, open, onClose }: { alert: Alert | null; open: boolean; onClose: () => void }) {
  const { state, dispatch } = useVantage();
  const [tab, setTab] = useState("overview");
  const [note, setNote] = useState("");
  const [disposition, setDisposition] = useState<Disposition>("suspicious");

  if (!alert) return null;
  const trace = state.traces.find((t) => t.id === alert.requestId) ?? state.traces[0];
  const sla = fmtSla(alert.slaDueAt, state.virtualNow);
  const related = alert.related.map((id) => state.alerts.find((a) => a.id === id)).filter(Boolean) as Alert[];

  function addNote() {
    if (!note.trim() || !alert) return;
    dispatch({ type: "ADD_NOTE", target: "alert", id: alert.id, body: note.trim() });
    setNote("");
  }

  return (
    <Drawer
      open={open} onClose={onClose} id={alert.id} title={alert.title}
      meta={<>
        <SeverityBadge severity={alert.severity} />
        <span className={`badge ${alert.status === "closed" ? "ok" : alert.status === "escalated" ? "high" : ""}`}>{alert.status}</span>
        <span className="badge layer">{alert.layer}</span>
        <span className="badge">{alert.technique}</span>
        <span className="badge acc">{alert.confidence}% confidence</span>
      </>}
      footer={<>
        <button className="btn btn-sm" onClick={() => dispatch({ type: "ASSIGN_ALERT", id: alert.id, assignee: state.analyst?.name ?? "Analyst" })}>
          Assign to me
        </button>
        <button className="btn btn-sm" onClick={() => dispatch({ type: "SET_ALERT_STATUS", id: alert.id, status: "investigating" })}>
          Investigating
        </button>
        <button className="btn btn-sm" onClick={() => dispatch({ type: "ESCALATE_ALERT", id: alert.id })}>
          Escalate to case
        </button>
        <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <select className="select" style={{ width: 140, height: 26, padding: "2px 22px 2px 8px", fontSize: 11 }}
            value={disposition ?? ""} onChange={(e) => setDisposition(e.target.value as Disposition)}>
            <option value="malicious">malicious</option>
            <option value="suspicious">suspicious</option>
            <option value="policy-violation">policy-violation</option>
            <option value="benign">benign</option>
          </select>
          <button className="btn btn-sm btn-danger" onClick={() => dispatch({ type: "CLOSE_ALERT", id: alert.id, disposition })}>
            Close signal
          </button>
        </div>
      </>}
    >
      <Tabs active={tab} onChange={setTab} tabs={[
        { id: "overview", label: "Overview" },
        { id: "trace", label: "Request trace" },
        { id: "evidence", label: "Evidence", count: alert.entities.length },
        { id: "notes", label: "Notes", count: alert.notes.length },
      ]} />

      {tab === "overview" && (
        <div>
          <div className="drawer-section" style={{ marginTop: 16 }}>
            <Notice tone={alert.severity === "critical" ? "crit" : "warn"}>
              <span><span className="mono">WHY THIS FIRED · </span>{alert.why}</span>
            </Notice>
          </div>
          <div className="drawer-section">
            <div className="drawer-section-title">Signal profile</div>
            <div className="row" style={{ gap: 10, alignItems: "center" }}>
              <RadarChart size={190} color={alert.severity === "critical" ? "var(--crit)" : "var(--acc)"} axes={[
                { label: "CONF", value: alert.confidence / 100 },
                { label: "SEV", value: ({ critical: 1, high: 0.78, medium: 0.54, low: 0.3, info: 0.14 } as const)[alert.severity] },
                { label: "LAYER", value: Math.min(1, state.alerts.filter((a) => a.layer === alert.layer && a.status !== "closed").length / 40) },
                { label: "SLA", value: Math.min(1, Math.max(0, (alert.slaDueAt - state.virtualNow) / 21_600_000)) },
                { label: "TECH", value: alert.technique.startsWith("ASI") ? 0.88 : alert.technique.startsWith("LLM") ? 0.78 : 0.5 },
              ]} />
              <div className="mono" style={{ fontSize: 10.5, color: "var(--muted)", lineHeight: 1.9 }}>
                <div>layer · {alert.layer}</div>
                <div>technique · {alert.technique}</div>
                <div>source · {alert.source}</div>
                <div>rule · {alert.ruleId}</div>
                <div>confidence · {alert.confidence}%</div>
              </div>
            </div>
          </div>
          <div className="drawer-section">
            <div className="drawer-section-title">Detection logic</div>
            <CodeBlock title={`${alert.ruleId} · ${alert.ruleName}`} tag={alert.source}>{alert.logic}</CodeBlock>
          </div>
          <div className="drawer-section">
            <div className="drawer-section-title">Signal record</div>
            <KeyValue items={[
              ["created", <span className="mono">{fmtDateTime(alert.createdAt)}</span>],
              ["SLA", <span style={{ color: sla.breach ? "var(--crit)" : sla.soon ? "var(--med)" : undefined }}>{sla.label} {sla.breach ? "overdue" : "remaining"}</span>],
              ["assignee", alert.assignee ?? <span className="dim">unassigned</span>],
              ["surface", alert.surface],
              ["tenant", alert.tenant],
              ["region", <span className="mono">{alert.region}</span>],
              ["subject", alert.subject],
              ["technique", `${alert.technique} · ${alert.techniqueName}`],
              ["ground truth", <span className="mono">{alert.groundTruth}</span>],
            ]} />
          </div>
          <div className="drawer-section">
            <div className="drawer-section-title">Summary</div>
            <p style={{ color: "var(--muted)", fontSize: 12.5, margin: 0 }}>{alert.summary}</p>
          </div>
          {related.length > 0 && (
            <div className="drawer-section">
              <div className="drawer-section-title">Correlated signals</div>
              <div className="mini-list">{related.map((r) => (
                <div className="mini-row" key={r.id}><span className={`status-dot ${r.severity === "critical" ? "bad" : "warn"}`} />
                  <span className="grow truncate">{r.title}</span><span className="mono">{r.id}</span></div>
              ))}</div>
            </div>
          )}
        </div>
      )}

      {tab === "trace" && trace && (
        <div style={{ marginTop: 16 }}>
          <div className="drawer-section">
            <div className="drawer-section-title">Request summary</div>
            <TraceSummary trace={trace} />
          </div>
          <div className="drawer-section">
            <div className="drawer-section-title">Span waterfall · {trace.spans.length} spans</div>
            <TraceWaterfall trace={trace} />
          </div>
        </div>
      )}

      {tab === "evidence" && (
        <div style={{ marginTop: 16 }}>
          <div className="drawer-section-title">Linked entities</div>
          <div className="pill-row">{alert.entities.map((e, i) => (
            <span className="entity-chip" key={i}><b>{e.kind}</b> {e.value}</span>
          ))}</div>
          <div className="drawer-section">
            <div className="drawer-section-title">Evidence bundle</div>
            <div className="mini-list">
              <div className="mini-row"><span className="badge acc">prompt</span><span className="grow">Raw user input · preserved with redaction</span><span className="mono">{alert.requestId}</span></div>
              <div className="mini-row"><span className="badge">trace</span><span className="grow">Request span tree · {trace?.spans.length ?? 0} spans</span><span className="mono">{trace?.requestId}</span></div>
              <div className="mini-row"><span className="badge">artifact</span><span className="grow">Detection decision · {alert.ruleId}</span><span className="mono">score {alert.confidence}</span></div>
            </div>
          </div>
          <div className="drawer-section">
            <div className="drawer-section-title">Raw excerpt</div>
            <CodeBlock title="trigger.input" tag="untrusted">
              {trace?.spans.find((s) => s.name === "prompt.guard")?.input ?? "No input captured on this path."}
            </CodeBlock>
          </div>
        </div>
      )}

      {tab === "notes" && (
        <div style={{ marginTop: 16 }}>
          {alert.notes.length === 0 && <div className="empty-note" style={{ marginBottom: 14 }}>No analyst notes on this signal.</div>}
          <div className="mini-list">
            {alert.notes.map((n) => (
              <div key={n.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
                <div className="spread"><span style={{ fontSize: 12, color: "var(--ink)" }}>{n.author}</span><span className="mono dim" style={{ fontSize: 9.5 }}>{fmtDateTime(n.at)}</span></div>
                <p style={{ margin: "5px 0 0", fontSize: 12.5, color: "var(--muted)" }}>{n.body}</p>
              </div>
            ))}
          </div>
          <div className="field" style={{ marginTop: 16 }}>
            <label className="field-label">Add analyst note</label>
            <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did you verify? What is the disposition rationale?" />
            <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={addNote} disabled={!note.trim()}>Record note</button>
          </div>
        </div>
      )}
    </Drawer>
  );
}
