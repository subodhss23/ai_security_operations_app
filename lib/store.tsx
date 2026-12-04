"use client";

import React, { createContext, useContext, useEffect, useReducer, useState } from "react";
import { PLAYBOOKS } from "./playbooks";
import { BASE_NOW, createInitialState, DEFAULT_SEED } from "./seed";
import { computeTick } from "./telemetry";
import type {
  Agent, Alert, AlertStatus, Analyst, AuditEntry, Case, Disposition, Identity,
  ApprovalKind, McpServer, Model, PlaybookStep, Role, Tool, VantageState,
} from "./types";

const STORAGE_KEY = "vantage.session.v3";

type Action =
  | { type: "HYDRATE"; state: VantageState }
  | { type: "SET_ANALYST"; analyst: Analyst }
  | { type: "SET_PAUSED"; paused: boolean }
  | { type: "TOGGLE_PAUSE" }
  | { type: "SET_SPEED"; speed: 1 | 2 | 4 }
  | { type: "SET_INTERVAL"; intervalMs: number }
  | { type: "TICK" }
  | { type: "ASSIGN_ALERT"; id: string; assignee: string }
  | { type: "SET_ALERT_STATUS"; id: string; status: AlertStatus }
  | { type: "CLOSE_ALERT"; id: string; disposition: Disposition }
  | { type: "ESCALATE_ALERT"; id: string }
  | { type: "BULK_ALERT"; ids: string[]; operation: "assign" | "investigating" | "escalate" | "close"; disposition?: Disposition }
  | { type: "ADD_NOTE"; target: "alert" | "case"; id: string; body: string }
  | { type: "CREATE_CASE"; title: string }
  | { type: "UPDATE_CASE"; id: string; patch: Partial<Case> }
  | { type: "RESOLVE_CASE"; id: string }
  | { type: "REQUEST_APPROVAL"; kind: ApprovalKind; targetId: string; label: string; detail: string; reason: string }
  | { type: "DECIDE_APPROVAL"; id: string; decision: "approved" | "denied" }
  | { type: "LOG_EXPORT"; caseId: string; digest: string }
  | { type: "ADD_CASE_ALERT"; caseId: string; alertId: string }
  | { type: "RUN_PLAYBOOK"; playbookId: string; caseId: string | null }
  | { type: "ADVANCE_RUN"; runId: string }
  | { type: "APPROVE_RUN"; runId: string }
  | { type: "TOGGLE_RULE"; id: string }
  | { type: "TUNE_RULE"; id: string; threshold: number }
  | { type: "TEST_RULE"; id: string; input: string; score: number; verdict: string }
  | { type: "SET_MODEL_STATUS"; id: string; status: Model["status"] }
  | { type: "SET_MCP_STATUS"; id: string; status: McpServer["status"] }
  | { type: "DELETE_ARTIFACT"; id: string }
  | { type: "SET_TOOL_STATUS"; id: string; status: Tool["status"] }
  | { type: "SET_AGENT_STATUS"; id: string; status: Agent["status"] }
  | { type: "QUARANTINE_COLLECTION"; id: string }
  | { type: "SET_IDENTITY_STATUS"; id: string; status: Identity["status"] }
  | { type: "DISMISS_TOAST"; id: string }
  | { type: "RESET_SESSION" };

function auditEntry(state: VantageState, entry: Omit<AuditEntry, "id" | "at" | "actor">): AuditEntry {
  return {
    id: `AU-${state.tick}-${state.audit.length + 1}-${Math.abs(entry.target.length)}`,
    at: state.virtualNow,
    actor: state.analyst?.name ?? "System",
    ...entry,
  };
}

function withAudit(state: VantageState, entry: Omit<AuditEntry, "id" | "at" | "actor">): AuditEntry[] {
  return [auditEntry(state, entry), ...state.audit].slice(0, 800);
}

function toast(state: VantageState, title: string, detail: string, tone: "info" | "success" | "warning" | "critical" = "info") {
  return [{ id: `TOAST-${state.tick}-${state.toasts.length}-${title.length}`, at: state.virtualNow, title, detail, tone }, ...state.toasts].slice(0, 4);
}

function escalate(state: VantageState, alert: Alert): { alerts: Alert[]; cases: Case[]; caseId: string } {
  const id = `CASE-${String(200 + state.cases.length).padStart(4, "0")}`;
  const existing = state.cases.find((c) => c.alertIds.includes(alert.id));
  if (existing) return { alerts: state.alerts, cases: state.cases, caseId: existing.id };
  const created: Case = {
    id,
    title: alert.title,
    summary: alert.summary,
    severity: alert.severity,
    status: "investigating",
    owner: state.analyst?.name ?? "Unassigned",
    createdAt: state.virtualNow,
    updatedAt: state.virtualNow,
    slaDueAt: state.virtualNow + 14_400_000,
    alertIds: [alert.id],
    steps: [{
      id: `STP-${alert.id.slice(-4)}`, order: 1, layer: alert.layer,
      title: `${alert.layer} signal detected`, detail: alert.why, at: alert.createdAt,
    }],
    assets: alert.entities.slice(0, 2).map((e) => ({ kind: e.kind, value: e.value, state: "under review" })),
    evidence: [{
      id: `EV-${alert.id.slice(-6)}`, kind: "trace", name: `Request ${alert.requestId}`,
      detail: alert.why.slice(0, 180), hash: `sha256:${alert.id.toLowerCase()}`, collectedAt: state.virtualNow,
    }],
    notes: [],
    playbookRunId: null,
    disposition: null,
    rootCause: "",
    priority: alert.severity === "critical" ? "P1" : alert.severity === "high" ? "P2" : alert.severity === "medium" ? "P3" : "P4",
    impact: alert.summary,
    nextAction: "Confirm scope, preserve the trace, then contain the affected identity or tool.",
    tasks: [
      { id: `TASK-${alert.id.slice(-4)}-1`, title: "Confirm scope and affected assets", owner: state.analyst?.name ?? "Unassigned", status: "open", dueAt: state.virtualNow + 3_600_000, detail: "Enumerate tenants, identities and data touched by the signal." },
      { id: `TASK-${alert.id.slice(-4)}-2`, title: "Preserve trace and payload evidence", owner: state.analyst?.name ?? "Unassigned", status: "open", dueAt: state.virtualNow + 3_600_000, detail: "Export the request trace and prompt payload before containment." },
      { id: `TASK-${alert.id.slice(-4)}-3`, title: "Apply containment and verify", owner: state.analyst?.name ?? "Unassigned", status: "open", dueAt: state.virtualNow + 7_200_000, detail: "Contain the entity, verify the action and write the closure note." },
    ],
    tags: [alert.layer, alert.technique],
  };
  return {
    alerts: state.alerts.map((a) => a.id === alert.id ? { ...a, status: "escalated" } : a),
    cases: [created, ...state.cases],
    caseId: id,
  };
}

function reducer(state: VantageState, action: Action): VantageState {
  switch (action.type) {
    case "HYDRATE":
      return { ...action.state, toasts: [] };
    case "SET_ANALYST":
      return {
        ...state,
        analyst: action.analyst,
        audit: withAudit(state, { action: "session.created", target: action.analyst.badge, detail: `${action.analyst.name} signed in as ${action.analyst.role}`, category: "system" }),
      };
    case "SET_PAUSED":
      return { ...state, paused: action.paused };
    case "TOGGLE_PAUSE":
      return { ...state, paused: !state.paused };
    case "SET_SPEED":
      return { ...state, speed: action.speed };
    case "SET_INTERVAL":
      return { ...state, intervalMs: action.intervalMs };
    case "TICK": {
      const result = computeTick(state);
      const firedTechniques = new Set(result.alerts.map((a) => a.technique));
      return {
        ...state,
        ...result,
        events: [...result.events, ...state.events].slice(0, 400),
        traces: [...result.traces, ...state.traces].slice(0, 260),
        alerts: [...result.alerts, ...state.alerts].slice(0, 260),
        rules: state.rules.map((r) => firedTechniques.has(r.technique)
          ? { ...r, hits24h: r.hits24h + 1, lastFired: result.virtualNow }
          : r),
        toasts: [...result.toasts, ...state.toasts].slice(0, 4),
      };
    }
    case "ASSIGN_ALERT":
      return {
        ...state,
        alerts: state.alerts.map((a) => a.id === action.id ? { ...a, assignee: action.assignee, status: a.status === "new" ? "triaged" : a.status } : a),
        audit: withAudit(state, { action: "alert.assigned", target: action.id, detail: `Assigned to ${action.assignee}`, category: "triage" }),
        toasts: toast(state, "Alert assigned", `${action.id} → ${action.assignee}`, "success"),
      };
    case "SET_ALERT_STATUS":
      return {
        ...state,
        alerts: state.alerts.map((a) => a.id === action.id ? { ...a, status: action.status } : a),
        audit: withAudit(state, { action: "alert.status", target: action.id, detail: `Status set to ${action.status}`, category: "triage" }),
      };
    case "CLOSE_ALERT":
      return {
        ...state,
        alerts: state.alerts.map((a) => a.id === action.id ? { ...a, status: "closed", disposition: action.disposition } : a),
        audit: withAudit(state, {
          action: "alert.closed", target: action.id,
          detail: `Disposition=${action.disposition} groundTruth=${state.alerts.find((a) => a.id === action.id)?.groundTruth ?? "unknown"}`,
          category: "triage",
        }),
        toasts: toast(state, "Signal closed", `${action.id} · ${action.disposition}`, "success"),
      };
    case "ESCALATE_ALERT": {
      const alert = state.alerts.find((a) => a.id === action.id);
      if (!alert) return state;
      const result = escalate(state, alert);
      return {
        ...state,
        ...result,
        audit: withAudit(state, { action: "alert.escalated", target: action.id, detail: `Escalated to ${result.caseId}`, category: "case" }),
        toasts: toast(state, "Escalated to case", `${result.caseId} · ${alert.title}`, "warning"),
      };
    }
    case "BULK_ALERT": {
      let next = state.alerts.map((a) => action.ids.includes(a.id) ? {
        ...a,
        assignee: action.operation === "assign" ? state.analyst?.name ?? a.assignee : a.assignee,
        status: action.operation === "assign" ? "triaged" as AlertStatus
          : action.operation === "investigating" ? "investigating" as AlertStatus
          : action.operation === "close" ? "closed" as AlertStatus
          : "escalated" as AlertStatus,
        disposition: action.operation === "close" ? action.disposition ?? null : a.disposition,
      } : a);
      let cases = state.cases;
      if (action.operation === "escalate") {
        for (const id of action.ids) {
          const alert = next.find((a) => a.id === id);
          if (alert) {
            const r = escalate({ ...state, alerts: next, cases }, alert);
            next = r.alerts; cases = r.cases;
          }
        }
      }
      return {
        ...state, alerts: next, cases,
        audit: withAudit(state, { action: "alert.bulk", target: `${action.ids.length} signals`, detail: `Bulk ${action.operation}`, category: "triage" }),
        toasts: toast(state, "Bulk action applied", `${action.ids.length} signals · ${action.operation}`, "success"),
      };
    }
    case "ADD_NOTE": {
      const note = { id: `NOTE-${state.audit.length + 1}`, author: state.analyst?.name ?? "Analyst", at: state.virtualNow, body: action.body };
      return {
        ...state,
        alerts: action.target === "alert" ? state.alerts.map((a) => a.id === action.id ? { ...a, notes: [...a.notes, note] } : a) : state.alerts,
        cases: action.target === "case" ? state.cases.map((c) => c.id === action.id ? { ...c, notes: [...c.notes, note], updatedAt: state.virtualNow } : c) : state.cases,
        audit: withAudit(state, { action: "note.added", target: action.id, detail: action.body.slice(0, 120), category: action.target === "case" ? "case" : "triage" }),
      };
    }
    case "CREATE_CASE": {
      const id = `CASE-${String(200 + state.cases.length).padStart(4, "0")}`;
      const created: Case = {
        id, title: action.title || "Untitled investigation", summary: "Manually opened case. No signals linked yet.",
        severity: "high", status: "open", owner: state.analyst?.name ?? "Unassigned",
        createdAt: state.virtualNow, updatedAt: state.virtualNow, slaDueAt: state.virtualNow + 43_200_000,
        alertIds: [], steps: [], assets: [], evidence: [], notes: [], playbookRunId: null,
        disposition: null, rootCause: "",
        priority: "P2", impact: "Scope not yet established.", nextAction: "Link the first signal and confirm the affected tenant.",
        tasks: [], tags: ["manual"],
      };
      return {
        ...state, cases: [created, ...state.cases],
        audit: withAudit(state, { action: "case.created", target: id, detail: "Case opened manually", category: "case" }),
        toasts: toast(state, "Case opened", `${id} · ${created.title}`, "success"),
      };
    }
    case "UPDATE_CASE":
      return {
        ...state,
        cases: state.cases.map((c) => c.id === action.id ? { ...c, ...action.patch, updatedAt: state.virtualNow } : c),
        audit: withAudit(state, { action: "case.updated", target: action.id, detail: Object.keys(action.patch).join(", "), category: "case" }),
      };
    case "RESOLVE_CASE": {
      const c = state.cases.find((x) => x.id === action.id);
      if (!c) return state;
      return {
        ...state,
        cases: state.cases.map((x) => x.id === action.id
          ? { ...x, status: "resolved" as const, disposition: x.disposition ?? "malicious", updatedAt: state.virtualNow }
          : x),
        audit: withAudit(state, { action: "case.resolved", target: action.id, detail: "Ticket resolved after containment and root cause review", category: "case" }),
        toasts: toast(state, "Ticket resolved", `${action.id} · closure recorded`, "success"),
      };
    }
    case "ADD_CASE_ALERT":
      return {
        ...state,
        cases: state.cases.map((c) => c.id === action.caseId ? { ...c, alertIds: Array.from(new Set([...c.alertIds, action.alertId])) } : c),
        alerts: state.alerts.map((a) => a.id === action.alertId ? { ...a, status: "escalated" } : a),
        audit: withAudit(state, { action: "case.alert_linked", target: action.caseId, detail: `Linked ${action.alertId}`, category: "case" }),
      };
    case "RUN_PLAYBOOK": {
      const playbook = PLAYBOOKS.find((p) => p.id === action.playbookId);
      const steps: PlaybookStep[] = playbook
        ? playbook.steps.map((s, i) => ({ ...s, status: (i === 0 ? "running" : "pending") as PlaybookStep["status"], at: undefined }))
        : ([
            { id: "s1", name: "Isolate affected surface", kind: "action", status: "running", detail: "Applying containment." },
            { id: "s2", name: "Preserve evidence", kind: "verification", status: "pending", detail: "Exporting trace bundle." },
            { id: "s3", name: "Confirm with incident lead", kind: "approval", status: "pending", detail: "Approval required." },
            { id: "s4", name: "Apply remediation", kind: "action", status: "pending", detail: "Applying policy change." },
          ] as PlaybookStep[]);
      const runId = `RUN-${String(3000 + state.runs.length + 1).padStart(4, "0")}`;
      return {
        ...state,
        runs: [{
          id: runId, playbookId: action.playbookId,
          playbookName: playbook?.name ?? action.playbookId,
          caseId: action.caseId, startedAt: state.virtualNow, status: "running", steps, outcome: "",
        }, ...state.runs],
        cases: state.cases.map((c) => c.id === action.caseId ? { ...c, playbookRunId: runId } : c),
        audit: withAudit(state, { action: "playbook.started", target: action.caseId ?? action.playbookId, detail: `Run ${runId} started`, category: "response" }),
        toasts: toast(state, "Playbook started", `${action.playbookId} · ${runId}`, "info"),
      };
    }
    case "ADVANCE_RUN": {
      const run = state.runs.find((r) => r.id === action.runId);
      if (!run || run.status === "completed") return state;
      const idx = run.steps.findIndex((s) => s.status === "running");
      if (idx < 0) return state;
      const steps = run.steps.map((s, i) => {
        if (i < idx) return s;
        if (i === idx) return { ...s, status: "completed" as const, at: state.virtualNow };
        if (i === idx + 1) return s.kind === "approval"
          ? { ...s, status: "awaiting-approval" as const }
          : { ...s, status: "running" as const };
        return s;
      });
      const awaiting = steps.some((s) => s.status === "awaiting-approval");
      const done = steps.every((s) => s.status === "completed" || s.status === "skipped");
      return {
        ...state,
        runs: state.runs.map((r) => r.id === run.id ? {
          ...r, steps, status: done ? "completed" : awaiting ? "awaiting-approval" : "running",
          outcome: done ? "Containment applied. Evidence preserved. Tenant notified." : r.outcome,
        } : r),
        audit: done ? withAudit(state, { action: "playbook.completed", target: run.id, detail: "All steps completed", category: "response" }) : state.audit,
        toasts: done ? toast(state, "Playbook completed", `${run.id} · containment applied`, "success") : state.toasts,
      };
    }
    case "APPROVE_RUN":
      return {
        ...state,
        runs: state.runs.map((r) => r.id === action.runId ? {
          ...r,
          status: "running",
          steps: r.steps.map((s) => s.status === "awaiting-approval" ? { ...s, status: "running" as const, at: state.virtualNow } : s),
        } : r),
        audit: withAudit(state, { action: "playbook.approved", target: action.runId, detail: "Approval gate cleared by analyst", category: "response" }),
      };
    case "REQUEST_APPROVAL": {
      const duplicate = state.approvals.some((a) => a.status === "pending" && a.kind === action.kind && a.targetId === action.targetId);
      if (duplicate) return state;
      const approval = {
        id: `APR-${String(6000 + state.approvals.length + 1).padStart(4, "0")}`,
        kind: action.kind, targetId: action.targetId, label: action.label, detail: action.detail,
        reason: action.reason, requestedBy: state.analyst?.name ?? "Analyst", requestedAt: state.virtualNow,
        status: "pending" as const,
      };
      return {
        ...state,
        approvals: [approval, ...state.approvals],
        audit: withAudit(state, { action: "approval.requested", target: action.targetId, detail: `${action.kind} · ${action.reason}`, category: "response" }),
        toasts: toast(state, "Approval requested", `${action.label} is waiting for a second analyst`, "info"),
      };
    }
    case "DECIDE_APPROVAL": {
      const req = state.approvals.find((a) => a.id === action.id);
      if (!req || req.status !== "pending") return state;
      if (action.decision === "denied") {
        return {
          ...state,
          approvals: state.approvals.map((a) => a.id === req.id ? { ...a, status: "denied" as const, decidedBy: state.analyst?.name ?? "Analyst", decidedAt: state.virtualNow } : a),
          audit: withAudit(state, { action: "approval.denied", target: req.targetId, detail: `${req.kind} denied by ${state.analyst?.name ?? "Analyst"}`, category: "response" }),
          toasts: toast(state, "Approval denied", req.label, "warning"),
        };
      }
      let identities = state.identities;
      let tools = state.tools;
      let agents = state.agents;
      let models = state.models;
      let sbom = state.sbom;
      let collections = state.collections;
      let mcpServers = state.mcpServers;
      switch (req.kind) {
        case "revoke_key": identities = identities.map((i) => i.id === req.targetId ? { ...i, status: "revoked" as const } : i); break;
        case "disable_tool": tools = tools.map((t) => t.id === req.targetId ? { ...t, status: "disabled" as const } : t); break;
        case "kill_agent": agents = agents.map((a) => a.id === req.targetId ? { ...a, status: "killed" as const } : a); break;
        case "rollback_model": models = models.map((m) => m.id === req.targetId ? { ...m, status: "rolled-back" as const } : m); break;
        case "delete_artifact": sbom = sbom.filter((b) => b.id !== req.targetId); break;
        case "quarantine_collection": collections = collections.map((c) => c.id === req.targetId ? { ...c, quarantined: c.quarantined + 1, poisonScore: Math.max(0, c.poisonScore - 0.12) } : c); break;
        case "disconnect_mcp": mcpServers = mcpServers.map((m) => m.id === req.targetId ? { ...m, status: "disconnected" as const } : m); break;
      }
      return {
        ...state,
        identities, tools, agents, models, sbom, collections, mcpServers,
        approvals: state.approvals.map((a) => a.id === req.id ? { ...a, status: "approved" as const, decidedBy: state.analyst?.name ?? "Analyst", decidedAt: state.virtualNow } : a),
        audit: withAudit(state, { action: `approval.approved.${req.kind}`, target: req.targetId, detail: `${req.label} approved by ${state.analyst?.name ?? "Analyst"}`, category: "response" }),
        toasts: toast(state, "Approval granted", `${req.label} executed`, "success"),
      };
    }
    case "LOG_EXPORT":
      return {
        ...state,
        audit: withAudit(state, { action: "case.evidence_exported", target: action.caseId, detail: `Evidence pack hash ${action.digest.slice(0, 16)}…`, category: "case" }),
      };
    case "SET_MCP_STATUS":
      return {
        ...state,
        mcpServers: state.mcpServers.map((m) => m.id === action.id ? { ...m, status: action.status } : m),
        audit: withAudit(state, { action: "mcp.status", target: action.id, detail: `MCP status set to ${action.status}`, category: "response" }),
        toasts: toast(state, `MCP ${action.status}`, action.id, "info"),
      };
    case "DELETE_ARTIFACT": {
      const artifact = state.sbom.find((s) => s.id === action.id);
      return {
        ...state,
        sbom: state.sbom.filter((s) => s.id !== action.id),
        audit: withAudit(state, { action: "artifact.deleted", target: action.id, detail: `Removed ${artifact?.name ?? action.id} from the SBOM`, category: "response" }),
        toasts: toast(state, "Artifact removed", `${artifact?.name ?? action.id} deleted from the registry`, "warning"),
      };
    }
    case "TOGGLE_RULE":
      return {
        ...state,
        rules: state.rules.map((r) => r.id === action.id ? { ...r, enabled: !r.enabled, tunedBy: state.analyst?.name ?? r.tunedBy } : r),
        audit: withAudit(state, { action: "rule.toggled", target: action.id, detail: `Enabled=${!state.rules.find((r) => r.id === action.id)?.enabled}`, category: "detection" }),
      };
    case "TUNE_RULE":
      return {
        ...state,
        rules: state.rules.map((r) => r.id === action.id ? { ...r, threshold: action.threshold, tunedBy: state.analyst?.name ?? r.tunedBy } : r),
        audit: withAudit(state, { action: "rule.tuned", target: action.id, detail: `Threshold set to ${action.threshold}`, category: "detection" }),
      };
    case "TEST_RULE":
      return {
        ...state,
        audit: withAudit(state, { action: "rule.tested", target: action.id, detail: `input="${action.input.slice(0, 60)}" score=${action.score} verdict=${action.verdict}`, category: "detection" }),
        toasts: toast(state, "Rule test recorded", `${action.id} · score ${action.score.toFixed(2)} · ${action.verdict}`, "info"),
      };
    case "SET_MODEL_STATUS":
      return {
        ...state,
        models: state.models.map((m) => m.id === action.id ? { ...m, status: action.status } : m),
        audit: withAudit(state, { action: "model.status", target: action.id, detail: `Status set to ${action.status}`, category: "response" }),
      };
    case "SET_TOOL_STATUS":
      return {
        ...state,
        tools: state.tools.map((t) => t.id === action.id ? { ...t, status: action.status } : t),
        audit: withAudit(state, { action: "tool.status", target: action.id, detail: `Status set to ${action.status}`, category: "response" }),
        toasts: toast(state, "Tool policy updated", `${action.id} · ${action.status}`, "warning"),
      };
    case "SET_AGENT_STATUS":
      return {
        ...state,
        agents: state.agents.map((a) => a.id === action.id ? { ...a, status: action.status } : a),
        audit: withAudit(state, { action: "agent.status", target: action.id, detail: `Status set to ${action.status}`, category: "response" }),
        toasts: toast(state, "Agent state changed", `${action.id} · ${action.status}`, "warning"),
      };
    case "QUARANTINE_COLLECTION":
      return {
        ...state,
        collections: state.collections.map((c) => c.id === action.id ? { ...c, quarantined: c.quarantined + 1 } : c),
        audit: withAudit(state, { action: "collection.quarantined", target: action.id, detail: "Document quarantined from index", category: "response" }),
      };
    case "SET_IDENTITY_STATUS":
      return {
        ...state,
        identities: state.identities.map((i) => i.id === action.id ? { ...i, status: action.status } : i),
        audit: withAudit(state, { action: "identity.status", target: action.id, detail: `Status set to ${action.status}`, category: "response" }),
        toasts: toast(state, "Identity action applied", `${action.id} · ${action.status}`, "warning"),
      };
    case "DISMISS_TOAST":
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
    case "RESET_SESSION":
      return createInitialState(state.seed);
    default:
      return state;
  }
}

interface VantageContextValue {
  state: VantageState;
  dispatch: React.Dispatch<Action>;
  now: number;
  hydrated: boolean;
}

const VantageContext = createContext<VantageContextValue | null>(null);

export function VantageProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => createInitialState(DEFAULT_SEED));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as VantageState;
        if (parsed && Array.isArray(parsed.alerts) && parsed.virtualNow) dispatch({ type: "HYDRATE", state: parsed });
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!state.analyst || state.paused) return;
    const id = window.setInterval(() => dispatch({ type: "TICK" }), state.intervalMs);
    return () => window.clearInterval(id);
  }, [state.analyst, state.paused, state.intervalMs]);

  useEffect(() => {
    if (!state.runs.some((r) => r.status === "running")) return;
    const id = window.setInterval(() => {
      for (const run of state.runs) if (run.status === "running") dispatch({ type: "ADVANCE_RUN", runId: run.id });
    }, 1800);
    return () => window.clearInterval(id);
  }, [state.runs]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const { toasts: _toasts, ...persisted } = state;
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
      } catch {
        // storage full or unavailable — simulation keeps running in memory
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [state]);

  const value = React.useMemo(() => ({ state, dispatch, now: state.virtualNow, hydrated }), [state, hydrated]);
  return <VantageContext.Provider value={value}>{children}</VantageContext.Provider>;
}

export function useVantage() {
  const ctx = useContext(VantageContext);
  if (!ctx) throw new Error("useVantage must be used inside VantageProvider");
  return ctx;
}

export const SESSION_START = BASE_NOW;
export type { Action as VantageAction, Role };
