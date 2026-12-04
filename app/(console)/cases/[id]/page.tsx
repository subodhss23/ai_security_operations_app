"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { PLAYBOOKS } from "@/lib/playbooks";
import { useVantage } from "@/lib/store";
import { fmtDateTime, fmtSla } from "@/lib/format";
import { Icon } from "@/components/icons";
import { Badge, Card, CodeBlock, EmptyState, KeyValue, Notice, PageHead, SeverityBadge, StatusDot, StepNum, Tabs } from "@/components/ui";
import { GraphNetwork } from "@/components/viz";
import { LAYER_IDS } from "@/lib/taxonomy";
import type { ApprovalKind, Case } from "@/lib/types";

export default function CaseWorkbenchPage() {
  const params = useParams<{ id: string }>();
  const { state, dispatch } = useVantage();
  const [tab, setTab] = useState("overview");
  const [note, setNote] = useState("");
  const [rootCause, setRootCause] = useState("");
  const [pbChoice, setPbChoice] = useState(PLAYBOOKS[0].id);
  const [taskTitle, setTaskTitle] = useState("");
  const [exporting, setExporting] = useState<"idle" | "working" | "done" | "error">("idle");
  const [chainView, setChainView] = useState<"graph" | "timeline">("graph");
  const [focusNode, setFocusNode] = useState<string | null>(null);

  const c = state.cases.find((x) => x.id === params.id);
  if (!c) return <EmptyState title="Case not found." note="This case is not part of the current session." />;

  const linked = c.alertIds.map((id) => state.alerts.find((a) => a.id === id)).filter(Boolean);
  const run = state.runs.find((r) => r.id === c.playbookRunId);
  const sla = fmtSla(c.slaDueAt, state.virtualNow);
  const activity = state.audit.filter((e) => e.target === c.id || c.alertIds.includes(e.target)).slice(0, 30);
  const analysts = Array.from(new Set([
    state.analyst?.name, "Dana Whitfield", "Marcus Oyelaran", "Priya Raghunathan", "Tomas Lindqvist",
    ...state.cases.map((x) => x.owner),
  ].filter(Boolean))) as string[];

  async function exportEvidence() {
    if (!c) return;
    setExporting("working");
    try {
      const manifest = {
        format: "vantage.case.evidence/1",
        exportedAt: new Date().toISOString(),
        exportedAtVirtual: fmtDateTime(c.createdAt),
        exportedBy: state.analyst?.name ?? "Analyst",
        case: c,
        signals: linked,
        tasks: c.tasks,
        evidence: c.evidence,
        activity,
      };
      const encoded = new TextEncoder().encode(JSON.stringify(manifest));
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", encoded)))
        .map((b) => b.toString(16).padStart(2, "0")).join("");
      const pack = { ...manifest, integrity: { algorithm: "SHA-256", digest, scope: "manifest" } };
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `vantage-${c.id}-evidence.json`;
      link.click();
      URL.revokeObjectURL(url);
      dispatch({ type: "LOG_EXPORT", caseId: c.id, digest });
      setExporting("done");
      window.setTimeout(() => setExporting("idle"), 2200);
    } catch {
      setExporting("error");
      window.setTimeout(() => setExporting("idle"), 3000);
    }
  }

  const statusOptions: Case["status"][] = ["open", "investigating", "contained", "eradicated", "resolved"];
  const openTasks = c.tasks.filter((t) => t.status !== "done").length;
  const canResolve = !!c.rootCause.trim() && openTasks === 0 && c.evidence.length > 0 && c.status !== "resolved";

  const containment: {
    group: string; label: string; detail: string; danger?: boolean;
    run?: () => void;
    approval?: { kind: ApprovalKind; targetId: string; label: string; detail: string; reason: string };
  }[] = [];
  for (const asset of c.assets) {
    if (asset.kind === "model") {
      const model = state.models.find((m) => m.name === asset.value);
      if (model) containment.push({ group: "Model", label: "Roll back", detail: `${model.name} ${model.version}`, danger: true, approval: { kind: "rollback_model", targetId: model.id, label: `Roll back ${model.name}`, detail: `${model.name} ${model.version}`, reason: "Production behaviour regression; rollback requires a second analyst." } });
    }
    if (asset.kind === "tool") {
      const tool = state.tools.find((t) => t.name === asset.value);
      if (tool) containment.push({ group: "Tool", label: "Disable", detail: `${tool.name} · ${tool.scope}`, danger: true, approval: { kind: "disable_tool", targetId: tool.id, label: `Disable ${tool.name}`, detail: `${tool.name} · ${tool.scope}`, reason: "Tool grant exceeded its declared scope; disable pending review." } });
    }
  }
  state.identities.filter((i) => i.kind === "api-key" && i.risk === "critical" && i.status === "active").slice(0, 2).forEach((i) => {
    containment.push({ group: "Key", label: "Revoke", detail: i.name, danger: true, approval: { kind: "revoke_key", targetId: i.id, label: `Revoke ${i.name}`, detail: i.name, reason: "Credential used from an unexpected region; revoke requires a second analyst." } });
  });
  state.agents.filter((a) => (a.risk === "critical" || a.risk === "high") && a.status === "running").slice(0, 2).forEach((a) => {
    containment.push({ group: "Agent", label: "Kill", detail: a.name, danger: true, approval: { kind: "kill_agent", targetId: a.id, label: `Kill ${a.name}`, detail: a.name, reason: "Agent goal integrity failed; kill switch requires a second analyst." } });
  });
  state.collections.filter((col) => col.poisonScore > 0.5).slice(0, 1).forEach((col) => {
    containment.push({ group: "Index", label: "Quarantine", detail: col.name, danger: true, approval: { kind: "quarantine_collection", targetId: col.id, label: `Quarantine ${col.name}`, detail: col.name, reason: "Poison score above threshold; quarantine requires a second analyst." } });
  });
  state.mcpServers.filter((m) => m.trust !== "verified" || m.status === "disconnected").slice(0, 2).forEach((m) => {
    if (m.status === "disconnected") {
      containment.push({ group: "MCP", label: "Reboot", detail: `${m.name} · ${m.trust}`, run: () => dispatch({ type: "SET_MCP_STATUS", id: m.id, status: "connected" }) });
    } else {
      containment.push({ group: "MCP", label: "Disconnect", detail: `${m.name} · ${m.trust}`, danger: true, approval: { kind: "disconnect_mcp", targetId: m.id, label: `Disconnect ${m.name}`, detail: `${m.name} · ${m.trust}`, reason: "MCP trust is not verified; isolation requires a second analyst." } });
    }
  });
  state.sbom.filter((b) => !b.signed).slice(0, 2).forEach((b) => {
    containment.push({ group: "Artifact", label: "Delete", detail: `${b.name} ${b.version}`, danger: true, approval: { kind: "delete_artifact", targetId: b.id, label: `Delete ${b.name} ${b.version}`, detail: `${b.name} ${b.version}`, reason: "Unsigned artifact; deletion is destructive and requires a second analyst." } });
  });

  // Recovery controls: restart / restore after containment.
  state.tools.filter((t) => t.status === "disabled").slice(0, 2).forEach((t) => {
    containment.push({ group: "Recover", label: "Restore tool", detail: t.name, run: () => dispatch({ type: "SET_TOOL_STATUS", id: t.id, status: "active" }) });
  });
  state.agents.filter((a) => a.status === "killed").slice(0, 2).forEach((a) => {
    containment.push({ group: "Recover", label: "Restart agent", detail: a.name, run: () => dispatch({ type: "SET_AGENT_STATUS", id: a.id, status: "running" }) });
  });
  state.models.filter((m) => m.status === "rolled-back").slice(0, 2).forEach((m) => {
    containment.push({ group: "Recover", label: "Reset model", detail: `${m.name} ${m.version}`, run: () => dispatch({ type: "SET_MODEL_STATUS", id: m.id, status: "production" }) });
  });

  function response(action: string, target: string) {
    if (action === "revoke") dispatch({ type: "SET_IDENTITY_STATUS", id: target, status: "revoked" });
    if (action === "tool") dispatch({ type: "SET_TOOL_STATUS", id: target, status: "disabled" });
    if (action === "agent") dispatch({ type: "SET_AGENT_STATUS", id: target, status: "killed" });
    if (action === "model") dispatch({ type: "SET_MODEL_STATUS", id: target, status: "rolled-back" });
  }

  return (
    <>
      <PageHead
        eyebrow={`Case workbench · ${c.id}`}
        title={c.title}
        sub={c.summary}
        actions={<>
          <SeverityBadge severity={c.severity} />
          <Badge tone="high">{c.priority}</Badge>
          <select className="select" style={{ width: 150 }} value={c.owner}
            onChange={(e) => dispatch({ type: "UPDATE_CASE", id: c.id, patch: { owner: e.target.value } })}>
            {analysts.map((a) => <option key={a}>{a}</option>)}
          </select>
          <button className="btn btn-sm" disabled={exporting === "working"} onClick={exportEvidence}>
            {exporting === "working" ? "Hashing…" : exporting === "done" ? "Exported ✓" : exporting === "error" ? "Export failed" : "Export evidence"}
          </button>
          <select className="select" style={{ width: 138 }} value={c.status}
            onChange={(e) => dispatch({ type: "UPDATE_CASE", id: c.id, patch: { status: e.target.value as Case["status"] } })}>
            {statusOptions.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button className="btn btn-sm" onClick={() => dispatch({ type: "UPDATE_CASE", id: c.id, patch: { owner: state.analyst?.name ?? c.owner } })}>Take ownership</button>
        </>}
      />

      <div className="grid g4" style={{ marginBottom: 14 }}>
        <Card title="Owner" bodyClass="tight"><div style={{ fontSize: 15 }}>{c.owner}</div><div className="mono dim" style={{ fontSize: 10 }}>{state.analyst?.shift ?? "Shift B"}</div></Card>
        <Card title="Case SLA" bodyClass="tight"><div style={{ fontSize: 15, color: sla.breach ? "var(--crit)" : undefined }}>{sla.label}</div><div className="mono dim" style={{ fontSize: 10 }}>{sla.breach ? "overdue" : "remaining"}</div></Card>
        <Card title="Linked signals" bodyClass="tight"><div style={{ fontSize: 15 }}>{c.alertIds.length}</div><div className="mono dim" style={{ fontSize: 10 }}>{new Set(linked.map((a) => a?.layer)).size} layers</div></Card>
        <Card title="Evidence items" bodyClass="tight"><div style={{ fontSize: 15 }}>{c.evidence.length}</div><div className="mono dim" style={{ fontSize: 10 }}>preserved bundles</div></Card>
      </div>

      <div className="card">
        <Tabs active={tab} onChange={setTab} tabs={[
          { id: "overview", label: "Overview" },
          { id: "chain", label: "Attack chain", count: c.steps.length },
          { id: "signals", label: "Signals", count: c.alertIds.length },
          { id: "playbook", label: "Playbook" },
          { id: "tasks", label: "Tasks", count: c.tasks.length },
          { id: "notes", label: "Notes", count: c.notes.length },
          { id: "evidence", label: "Evidence", count: c.evidence.length },
          { id: "response", label: "Response" },
          { id: "activity", label: "Activity", count: activity.length },
        ]} />

        <div className="card-body">
          {tab === "overview" && (
            <div className="split">
              <div className="stack">
                <Notice tone={c.status === "resolved" ? "ok" : "warn"}>
                  <span><span className="mono">STATUS · </span>{c.status}. {c.status === "resolved" ? "Root cause recorded and containment verified." : "Containment options are under review. Do not close before root cause is written."}</span>
                </Notice>
                <Card title="Executive summary" bodyClass="tight"><p style={{ margin: 0, color: "var(--muted)", fontSize: 12.5 }}>{c.summary}</p></Card>
                <Card title="Impact & next action" bodyClass="tight">
                  <div className="mono dim" style={{ fontSize: 9.5, letterSpacing: "0.08em" }}>IMPACT</div>
                  <p style={{ margin: "4px 0 12px", color: "var(--muted)", fontSize: 12.5 }}>{c.impact}</p>
                  <div className="mono dim" style={{ fontSize: 9.5, letterSpacing: "0.08em" }}>NEXT ACTION</div>
                  <p style={{ margin: "4px 0 12px", color: "var(--ink)", fontSize: 12.5 }}>{c.nextAction}</p>
                  <div className="pill-row">{c.tags.map((t) => <Badge key={t}>{t}</Badge>)}</div>
                </Card>
                <Card title="Root cause" bodyClass="tight">
                  <textarea className="textarea" value={rootCause || c.rootCause} onChange={(e) => setRootCause(e.target.value)} placeholder="What control failed? Write the answer you would hand to a reviewer." />
                  <button className="btn btn-sm" style={{ marginTop: 8 }} disabled={!rootCause.trim()} onClick={() => dispatch({ type: "UPDATE_CASE", id: c.id, patch: { rootCause } })}>Save root cause</button>
                </Card>
                <Card title="Affected assets" bodyClass="tight">
                  {c.assets.length === 0 ? <div className="empty-note">No assets attached.</div> : c.assets.map((a, i) => (
                    <div className="mini-row" key={i}><Badge>{a.kind}</Badge><span className="grow mono">{a.value}</span><span className="mono dim">{a.state}</span></div>
                  ))}
                </Card>
              </div>
              <div className="stack">
              <Card title="Case record" bodyClass="tight">
                <KeyValue compact items={[
                  ["id", <span className="mono">{c.id}</span>],
                  ["priority", c.priority],
                  ["opened", <span className="mono">{fmtDateTime(c.createdAt)}</span>],
                  ["updated", <span className="mono">{fmtDateTime(c.updatedAt)}</span>],
                  ["owner", c.owner],
                  ["severity", c.severity],
                  ["status", c.status],
                  ["playbook", c.playbookRunId ?? "none"],
                  ["disposition", c.disposition ?? "pending"],
                ]} />
              </Card>
              <Card title="Ticket resolution" bodyClass="tight">
                <div className="mini-list">
                  <div className="mini-row"><StatusDot state={c.rootCause.trim() ? "ok" : "bad"} /><span className="grow">Root cause recorded</span></div>
                  <div className="mini-row"><StatusDot state={openTasks === 0 ? "ok" : "warn"} /><span className="grow">{openTasks === 0 ? "All tasks complete" : `${openTasks} task${openTasks === 1 ? "" : "s"} open`}</span></div>
                  <div className="mini-row"><StatusDot state={c.evidence.length ? "ok" : "bad"} /><span className="grow">{c.evidence.length} evidence items preserved</span></div>
                  <div className="mini-row"><StatusDot state={c.status === "resolved" ? "ok" : "warn"} /><span className="grow">Ticket {c.status}</span></div>
                </div>
                <button className="btn btn-sm btn-primary" style={{ marginTop: 10, width: "100%" }}
                  disabled={!canResolve}
                  onClick={() => dispatch({ type: "RESOLVE_CASE", id: c.id })}>
                  {c.status === "resolved" ? "Ticket resolved" : "Resolve ticket"}
                </button>
                {!canResolve && c.status !== "resolved" && <div className="mono dim" style={{ fontSize: 9.5, marginTop: 7 }}>Root cause, evidence and all tasks are required.</div>}
              </Card>
              </div>
            </div>
          )}

          {tab === "tasks" && (
            <div style={{ maxWidth: 820 }}>
              <div className="field">
                <label className="field-label">Add a response task</label>
                <div className="row">
                  <input className="input" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="What must be done before this ticket can close?" />
                  <button className="btn btn-sm btn-primary" disabled={!taskTitle.trim()} onClick={() => {
                    dispatch({ type: "UPDATE_CASE", id: c.id, patch: { tasks: [...c.tasks, {
                      id: `TASK-${Date.now().toString(36)}`, title: taskTitle.trim(), owner: state.analyst?.name ?? c.owner,
                      status: "open", dueAt: state.virtualNow + 3_600_000, detail: "Added during investigation.",
                    }] } });
                    setTaskTitle("");
                  }}>Add task</button>
                </div>
              </div>
              <div className="mini-list" style={{ marginTop: 14 }}>
                {c.tasks.map((t) => (
                  <div className="mini-row" key={t.id} style={{ alignItems: "flex-start" }}>
                    <StatusDot state={t.status === "done" ? "ok" : t.status === "in-progress" ? "warn" : "off"} />
                    <span className="grow"><span style={{ display: "block", color: t.status === "done" ? "var(--dim)" : "var(--ink)", textDecoration: t.status === "done" ? "line-through" : "none" }}>{t.title}</span>
                      <span className="mono dim" style={{ fontSize: 9.5 }}>{t.owner} · due {fmtDateTime(t.dueAt).slice(0, 16)} · {t.detail}</span></span>
                    <select className="select" style={{ maxWidth: 120, height: 26, fontSize: 10.5 }} value={t.status}
                      onChange={(e) => dispatch({ type: "UPDATE_CASE", id: c.id, patch: { tasks: c.tasks.map((x) => x.id === t.id ? { ...x, status: e.target.value as typeof t.status } : x) } })}>
                      <option value="open">open</option><option value="in-progress">in-progress</option><option value="done">done</option>
                    </select>
                  </div>
                ))}
                {c.tasks.length === 0 && <div className="empty-note">No tasks yet. Add the first response task.</div>}
              </div>
            </div>
          )}

          {tab === "chain" && (
            <div>
              {c.steps.length === 0 ? <EmptyState title="No chain recorded." note="Link signals to build an attack storyline." /> : (
                <>
                  <div className="spread" style={{ marginBottom: 12 }}>
                    <div className="seg">
                      <button className={`seg-btn ${chainView === "graph" ? "active" : ""}`} onClick={() => setChainView("graph")}>Attack graph</button>
                      <button className={`seg-btn ${chainView === "timeline" ? "active" : ""}`} onClick={() => setChainView("timeline")}>Timeline</button>
                    </div>
                    <span className="mono dim" style={{ fontSize: 10 }}>{c.steps.length} steps · {new Set(c.steps.map((s) => s.layer)).size} layers</span>
                  </div>
                  {chainView === "graph" ? (
                    <div className="split">
                      <Card title="Entity & technique graph" meta="select a node" bodyClass="tight">
                        <GraphNetwork
                          width={720} height={280}
                          nodes={[...c.steps].sort((a, b) => a.order - b.order).map((s, i) => ({
                            id: s.id,
                            label: `${s.order}:${s.layer.slice(0, 4).toUpperCase()}`,
                            group: Math.max(0, LAYER_IDS.indexOf(s.layer)),
                            x: 70 + i * 118,
                            y: 110 + (i % 2 === 0 ? -38 : 46),
                          }))}
                          edges={(() => {
                            const steps = [...c.steps].sort((a, b) => a.order - b.order);
                            return steps.slice(0, -1).map((s, i) => ({
                              from: s.id,
                              to: steps[i + 1].id,
                              label: `+${Math.max(1, Math.round((steps[i + 1].at - s.at) / 60000))}m`,
                            }));
                          })()}
                          onNodeClick={setFocusNode}
                        />
                      </Card>
                      <div className="stack">
                        <Card title="Selected step" meta={focusNode ? "inspected" : "none"}>
                          {(() => {
                            const step = c.steps.find((s) => s.id === focusNode);
                            return step ? (
                              <>
                                <div className="row" style={{ gap: 8 }}><StepNum>{step.order}</StepNum><Badge tone="acc">{step.layer}</Badge></div>
                                <h3 style={{ fontSize: 14, margin: "10px 0 6px" }}>{step.title}</h3>
                                <p style={{ color: "var(--muted)", fontSize: 12, margin: 0 }}>{step.detail}</p>
                                <div className="mono dim" style={{ fontSize: 10, marginTop: 10 }}>{fmtDateTime(step.at)}Z</div>
                              </>
                            ) : <div className="empty-note">Select a node in the graph to inspect the step evidence.</div>;
                          })()}
                        </Card>
                        <Card title="Layer sequence" bodyClass="tight">
                          <div className="mini-list">
                            {[...c.steps].sort((a, b) => a.order - b.order).map((s) => (
                              <div className="mini-row" key={s.id}>
                                <span className="mono dim" style={{ width: 20 }}>{String(s.order).padStart(2, "0")}</span>
                                <span className="grow">{s.title}</span><Badge>{s.layer}</Badge>
                              </div>
                            ))}
                          </div>
                        </Card>
                      </div>
                    </div>
                  ) : (
                    <div className="timeline" style={{ maxWidth: 800 }}>
                      {[...c.steps].sort((a, b) => a.order - b.order).map((s) => (
                        <div className={`tl-item ${s.layer === "agent" || s.layer === "tool" ? "hot" : ""}`} key={s.id}>
                          <div className="tl-time">{String(s.order).padStart(2, "0")} · {fmtDateTime(s.at)} · {s.layer.toUpperCase()}</div>
                          <div className="tl-title row" style={{ gap: 8 }}><StepNum>{s.order}</StepNum>{s.title}</div>
                          <div className="tl-detail">{s.detail}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tab === "signals" && (
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>Signal</th><th>Severity</th><th>Layer</th><th>Technique</th><th>Status</th><th>Created</th></tr></thead>
                <tbody>{linked.map((a) => a && (
                  <tr key={a.id}>
                    <td><Link className="table-title" href={`/alerts?q=${encodeURIComponent(a.id)}`}>{a.title}</Link><span className="table-sub">{a.id}</span></td>
                    <td><SeverityBadge severity={a.severity} /></td><td className="mono">{a.layer}</td><td><Badge>{a.technique}</Badge></td>
                    <td className="mono">{a.status}</td><td className="mono">{fmtDateTime(a.createdAt)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}

          {tab === "playbook" && (
            <div className="split">
              <div className="stack">
                <Card title="Start a response playbook" meta={`${PLAYBOOKS.length} available`}>
                  <div className="row">
                    <select className="select" value={pbChoice} onChange={(e) => setPbChoice(e.target.value)}>
                      {PLAYBOOKS.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.name}</option>)}
                    </select>
                    <button className="btn btn-sm btn-primary" onClick={() => dispatch({ type: "RUN_PLAYBOOK", playbookId: pbChoice, caseId: c.id })}>Run playbook</button>
                  </div>
                  <p className="mono dim" style={{ fontSize: 10, marginTop: 10 }}>
                    {PLAYBOOKS.find((p) => p.id === pbChoice)?.trigger} · approval gates pause the run until cleared.
                  </p>
                </Card>
                {run && <Card title={`Run ${run.id}`} meta={run.status}>
                  <div className="mini-list">
                    {run.steps.map((s) => (
                      <div className="mini-row" key={s.id}>
                        <StatusIcon status={s.status} />
                        <span className="grow"><span style={{ display: "block", color: "var(--ink)" }}>{s.name}</span>
                          <span className="mono" style={{ fontSize: 9.5 }}>{s.detail}</span></span>
                        <Badge tone={s.status === "completed" ? "ok" : s.status === "awaiting-approval" ? "high" : ""}>{s.status}</Badge>
                      </div>
                    ))}
                  </div>
                  {run.status === "awaiting-approval" &&
                    <button className="btn btn-sm btn-primary" style={{ marginTop: 12 }} onClick={() => dispatch({ type: "APPROVE_RUN", runId: run.id })}>Approve next step</button>}
                  {run.outcome && <Notice tone="ok"><span>{run.outcome}</span></Notice>}
                </Card>}
              </div>
              <Card title="Playbook library" bodyClass="tight">
                {PLAYBOOKS.map((p) => (
                  <div className="mini-row" key={p.id}><span className="grow"><span style={{ display: "block", color: "var(--ink)" }}>{p.name}</span>
                    <span className="mono" style={{ fontSize: 9.5 }}>{p.trigger} · {p.runs} runs</span></span><Badge>{p.owner}</Badge></div>
                ))}
              </Card>
            </div>
          )}

          {tab === "notes" && (
            <div style={{ maxWidth: 720 }}>
              <div className="field">
                <label className="field-label">Handover note</label>
                <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="State what you verified and what the next analyst should do." />
                <button className="btn btn-sm" style={{ marginTop: 8 }} disabled={!note.trim()} onClick={() => { dispatch({ type: "ADD_NOTE", target: "case", id: c.id, body: note.trim() }); setNote(""); }}>Add note</button>
              </div>
              <div style={{ marginTop: 18 }}>
                {c.notes.length === 0 && <div className="empty-note">No notes recorded yet.</div>}
                {c.notes.map((n) => (
                  <div key={n.id} style={{ padding: "11px 0", borderBottom: "1px solid var(--line)" }}>
                    <div className="spread"><span style={{ color: "var(--ink)", fontSize: 12.5 }}>{n.author}</span><span className="mono dim" style={{ fontSize: 10 }}>{fmtDateTime(n.at)}</span></div>
                    <p style={{ margin: "5px 0 0", color: "var(--muted)", fontSize: 12.5 }}>{n.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "evidence" && (
            <div className="mini-list">
              {c.evidence.map((e) => (
                <div className="mini-row" key={e.id}><Badge tone="acc">{e.kind}</Badge>
                  <span className="grow"><span style={{ display: "block", color: "var(--ink)" }}>{e.name}</span><span className="mono" style={{ fontSize: 9.5 }}>{e.detail}</span></span>
                  <span className="mono dim" style={{ fontSize: 9.5 }}>{e.hash?.slice(0, 22)}…</span></div>
              ))}
              {c.evidence.length === 0 && <div className="empty-note">No evidence collected.</div>}
            </div>
          )}

          {tab === "response" && (
            <div className="split">
              <Card title="Containment actions" meta={`${containment.length} available · audited`}>
                <div className="stack">
                  {containment.map((a, i) => (
                    <div className="spread" key={`${a.group}-${a.detail}-${i}`} style={{ borderBottom: "1px solid var(--line)", paddingBottom: 10 }}>
                      <span className="grow"><span style={{ display: "flex", gap: 7, alignItems: "center" }}><Badge>{a.group}</Badge><span style={{ color: "var(--ink)" }}>{a.label}</span></span>
                        <span className="mono dim" style={{ fontSize: 10 }}>{a.detail}</span></span>
                      <button className={`btn btn-sm ${a.danger ? "btn-danger" : ""}`} onClick={a.run}>{a.label}</button>
                    </div>
                  ))}
                  {containment.length === 0 && <div className="empty-note">No linked objects require containment.</div>}
                </div>
              </Card>
              <div className="stack">
                <Card title="Current policy state" bodyClass="tight">
                  <KeyValue compact items={[
                    ["keys revoked", state.identities.filter((i) => i.status === "revoked").length],
                    ["tools disabled", state.tools.filter((t) => t.status === "disabled").length],
                    ["agents killed", state.agents.filter((a) => a.status === "killed").length],
                    ["models rolled back", state.models.filter((m) => m.status === "rolled-back").length],
                  ]} />
                </Card>
                <Notice tone="warn"><span>Actions apply to simulation objects only. Each action creates an immutable audit entry with your analyst identity.</span></Notice>
              </div>
            </div>
          )}

          {tab === "activity" && (
            <div className="mini-list">
              {activity.map((e) => (
                <div className="mini-row" key={e.id}><span className="mono" style={{ width: 66, color: "var(--dim)" }}>{fmtDateTime(e.at).slice(11)}</span>
                  <Badge>{e.category}</Badge><span className="grow"><span style={{ color: "var(--ink)" }}>{e.action}</span>
                    <span className="mono dim" style={{ fontSize: 9.5 }}> · {e.detail}</span></span><span className="mono dim">{e.actor}</span></div>
              ))}
              {activity.length === 0 && <div className="empty-note">No activity recorded for this case yet.</div>}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function StatusIcon({ status }: { status: string }) {
  const tone = status === "completed" ? "ok" : status === "awaiting-approval" ? "warn" : status === "failed" ? "bad" : "off";
  return <span className={`status-dot ${tone}`} />;
}
