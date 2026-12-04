"use client";

import { Badge, Card, EmptyState, Notice, PageHead, SectionHead, StatusDot } from "@/components/ui";
import { useVantage } from "@/lib/store";
import { fmtAge, fmtDateTime } from "@/lib/format";
import type { ApprovalKind } from "@/lib/types";

const KIND_LABEL: Record<ApprovalKind, string> = {
  revoke_key: "Revoke key",
  disable_tool: "Disable tool",
  kill_agent: "Kill agent",
  rollback_model: "Roll back model",
  delete_artifact: "Delete artifact",
  quarantine_collection: "Quarantine index",
  disconnect_mcp: "Disconnect MCP",
};

export default function ApprovalsPage() {
  const { state, dispatch } = useVantage();
  const pending = state.approvals.filter((a) => a.status === "pending");
  const history = state.approvals.filter((a) => a.status !== "pending");

  return (
    <>
      <PageHead
        eyebrow="Response · dual control"
        title="Approval queue"
        sub="Destructive containment actions wait here for a second analyst. Approval executes the action; denial leaves the estate untouched."
        actions={<><span className="chip">{pending.length} pending</span><span className="chip">{history.length} decided</span></>}
      />

      <Notice tone={pending.length ? "warn" : "ok"}>
        <span><span className="mono">DUAL CONTROL · </span>Key revocation, tool disablement, agent kill, model rollback, artifact deletion, index quarantine and MCP disconnect require a second analyst. Requests and decisions are written to the audit trail.</span>
      </Notice>

      <SectionHead title="Pending requests" note={`${pending.length} awaiting a decision`} />
      {pending.length === 0 ? (
        <EmptyState title="Nothing waiting." note="Destructive actions requested from a case will appear here." />
      ) : (
        <div className="grid g2">
          {pending.map((a) => (
            <Card key={a.id} title={a.label} meta={`${a.id} · ${KIND_LABEL[a.kind]}`}>
              <p style={{ margin: 0, color: "var(--muted)", fontSize: 12.5 }}>{a.reason}</p>
              <div className="mono dim" style={{ fontSize: 10, marginTop: 8 }}>{a.detail}</div>
              <div className="spread" style={{ marginTop: 12 }}>
                <span className="mono dim" style={{ fontSize: 10 }}>requested by {a.requestedBy} · {fmtAge(a.requestedAt, state.virtualNow)} ago</span>
                <Badge tone="high">{KIND_LABEL[a.kind]}</Badge>
              </div>
              <div className="row" style={{ marginTop: 12, justifyContent: "flex-end" }}>
                <button className="btn btn-sm" onClick={() => dispatch({ type: "DECIDE_APPROVAL", id: a.id, decision: "denied" })}>Deny</button>
                <button className="btn btn-sm btn-primary" onClick={() => dispatch({ type: "DECIDE_APPROVAL", id: a.id, decision: "approved" })}>Approve & execute</button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <SectionHead title="Decision history" note="append-only in session" />
      {history.length === 0 ? (
        <div className="empty-note">No decisions recorded yet.</div>
      ) : (
        <div className="mini-list">
          {history.map((a) => (
            <div className="mini-row" key={a.id} style={{ alignItems: "flex-start" }}>
              <StatusDot state={a.status === "approved" ? "ok" : "bad"} />
              <span className="grow"><span style={{ display: "block", color: "var(--ink)" }}>{a.label}</span>
                <span className="mono dim" style={{ fontSize: 9.5 }}>{a.id} · {KIND_LABEL[a.kind]} · {a.reason}</span></span>
              <span className="mono dim" style={{ fontSize: 9.5, textAlign: "right" }}>{a.status} by {a.decidedBy ?? "—"}<br />{a.decidedAt ? fmtDateTime(a.decidedAt) : ""}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
