// Shared response playbook library. Used by the seed estate and by run execution.

import type { Playbook, PlaybookStep, Severity } from "./types";

const done = (id: string, name: string, kind: PlaybookStep["kind"], detail: string): PlaybookStep => ({
  id, name, kind, status: "completed", detail,
});

interface PlaybookSeed {
  id: string;
  name: string;
  description: string;
  trigger: string;
  owner: string;
  runs: number;
  lastRun: number | null;
  severity: Severity;
  slaMinutes: number;
  scope: string;
  version: string;
  approvals: number;
  lastRunBy: string;
  prerequisites: string[];
  successCriteria: string[];
  rollback: string;
  steps: PlaybookStep[];
}

const SEEDS: PlaybookSeed[] = [
  {
    id: "PB-01", name: "Prompt injection containment", owner: "Trust & Safety", runs: 41, lastRun: Date.UTC(2026, 10, 28, 12, 32, 8),
    description: "Block the session, preserve the request trace, confirm the classifier decision and notify the tenant owner.",
    trigger: "LLM01:2026 / LLM08:2026", severity: "critical", slaMinutes: 30, scope: "Model gateway · prompt guard", version: "2.4",
    approvals: 1, lastRunBy: "Dana Whitfield",
    prerequisites: ["Request trace retained", "Prompt guard in block mode", "Tenant contact on file"],
    successCriteria: ["Session cannot be reused", "Payload preserved with hash", "Classifier decision confirmed", "Tenant notified with trace id"],
    rollback: "Restore the session only after guard policy review; never re-enable an unpatched prompt path.",
    steps: [
      done("s1", "Freeze offending session", "action", "Session token revoked at the edge; refresh token denied."),
      done("s2", "Preserve request trace", "verification", "Trace, prompt payload and classifier scores exported to the evidence store."),
      done("s3", "Confirm guardrail decision", "verification", "Score 0.94 against pi-classifier-v4; block threshold 0.82."),
      done("s4", "Scope affected tenants", "verification", "One tenant, three sessions and two API keys touched the payload."),
      done("s5", "Tune or suppress the rule", "action", "Added the payload family to the regression corpus; threshold unchanged."),
      done("s6", "Notify tenant security contact", "notification", "Notification queued with trace id and containment summary."),
      done("s7", "Record closure evidence", "verification", "Case note and audit entry written; case eligible for closure."),
    ],
  },
  {
    id: "PB-02", name: "Tool scope violation response", owner: "Agent Systems", runs: 28, lastRun: Date.UTC(2026, 10, 28, 9, 32, 8),
    description: "Disable the tool grant, inspect the agent run and roll back any state changes made outside policy.",
    trigger: "ASI02:2026 / ASI05:2026", severity: "high", slaMinutes: 45, scope: "Tool broker · agent runtime", version: "3.1",
    approvals: 2, lastRunBy: "Marcus Oyelaran",
    prerequisites: ["Agent run id", "Tool grant record", "State-change journal"],
    successCriteria: ["Grant restricted or revoked", "All out-of-scope calls enumerated", "Affected records restored", "Agent config preserved"],
    rollback: "Re-grant only after the manifest and caller policy are verified; journal replay is reversible for 24h.",
    steps: [
      done("s1", "Restrict the tool grant", "action", "Grant set to restricted; new invocations denied at dispatch."),
      done("s2", "Freeze the agent run", "action", "Agent paused; step budget frozen at iteration 214."),
      done("s3", "Enumerate out-of-scope calls", "verification", "12 calls reviewed; 4 crossed the declared scope."),
      done("s4", "Approve state rollback", "approval", "Incident commander approved restoration of 4 records."),
      done("s5", "Roll back affected records", "action", "Four CRM records restored from the pre-run snapshot."),
      done("s6", "Preserve manifest and config", "verification", "Tool manifest hash and agent config archived."),
      done("s7", "Re-enable with narrowed grant", "action", "Grant reduced to read-only; re-enable after 24h observation."),
      done("s8", "Add regression case", "verification", "Tool-arg policy test added for the out-of-scope path."),
    ],
  },
  {
    id: "PB-03", name: "Cross-tenant retrieval exposure", owner: "Platform Security", runs: 12, lastRun: Date.UTC(2026, 10, 26, 19, 32, 8),
    description: "Isolate the namespace, enumerate exposed chunks, notify affected tenants and rebuild the ACL path.",
    trigger: "LLM09:2026", severity: "critical", slaMinutes: 30, scope: "Retrieval · vector index · ACL", version: "2.0",
    approvals: 2, lastRunBy: "Priya Raghunathan",
    prerequisites: ["Collection id", "Retrieval trace", "Tenant notification runbook"],
    successCriteria: ["Index read-only or quarantined", "Exposed chunks enumerated", "ACL applied on every retrieval path", "Tenant notification approved"],
    rollback: "Reopen the index only after ACL parity is verified on primary and fallback retrieval paths.",
    steps: [
      done("s1", "Quarantine the affected index", "action", "Index marked read-only; writes and deletes blocked."),
      done("s2", "Preserve retrieval traces", "verification", "17 traces and chunk ids exported to evidence."),
      done("s3", "Enumerate exposed chunks", "verification", "7 chunks across 2 tenants confirmed."),
      done("s4", "Legal and privacy review", "approval", "Notification language approved by legal."),
      done("s5", "Notify affected tenants", "notification", "Two tenant security contacts notified with scope."),
      done("s6", "Rebuild namespace ACL", "action", "ACL pre-filter enforced on primary and fallback paths."),
      done("s7", "Verify isolation", "verification", "Cross-tenant retrieval test returns zero chunks."),
    ],
  },
  {
    id: "PB-04", name: "Agent kill switch", owner: "Agent Systems", runs: 9, lastRun: Date.UTC(2026, 10, 25, 14, 32, 8),
    description: "Pause a rogue agent, revoke delegated tokens, preserve configuration and verify no further tool calls.",
    trigger: "ASI01:2026 / ASI10:2026", severity: "critical", slaMinutes: 15, scope: "Agent orchestrator · delegated identity", version: "1.8",
    approvals: 1, lastRunBy: "Sofia Marchetti",
    prerequisites: ["Agent id", "Delegated token list", "Kill-switch authority"],
    successCriteria: ["Agent status killed", "Delegated tokens revoked", "No new tool calls after timestamp", "Config snapshot archived"],
    rollback: "Restart only from a signed goal and a fresh token; never reuse the compromised run id.",
    steps: [
      done("s1", "Pause the agent", "action", "Agent status set to paused; in-flight step cancelled."),
      done("s2", "Kill the run", "action", "Kill switch applied; run marked killed."),
      done("s3", "Revoke delegated tokens", "action", "Three short-lived tokens revoked at the identity provider."),
      done("s4", "Snapshot configuration", "verification", "Goal hash, tool grants and system prompt archived."),
      done("s5", "Verify no residual calls", "verification", "No tool calls after the kill timestamp."),
      done("s6", "Notify the owner", "notification", "Agent owner and data owner notified."),
    ],
  },
  {
    id: "PB-05", name: "Model artifact provenance review", owner: "Model Reliability", runs: 23, lastRun: Date.UTC(2026, 10, 28, 6, 32, 8),
    description: "Verify signature, compare attestation to registry, block promotion on mismatch and open a supply-chain case.",
    trigger: "LLM04:2026 / LLM05:2026", severity: "high", slaMinutes: 60, scope: "Model registry · staging promotion", version: "2.2",
    approvals: 1, lastRunBy: "Tomas Lindqvist",
    prerequisites: ["Artifact digest", "Sigstore attestation", "Registry record"],
    successCriteria: ["Signature verified or mismatch proven", "Promotion blocked", "Supplier contacted", "SBOM updated"],
    rollback: "Unblock promotion only after a signed rebuild with a matching digest.",
    steps: [
      done("s1", "Verify Sigstore attestation", "verification", "Signature verified for 3 of 4 artifacts; one digest mismatch."),
      done("s2", "Compare supplier identity", "verification", "Publisher identity differs from the registry record."),
      done("s3", "Freeze staging promotion", "action", "Promotion gate closed; deployment frozen."),
      done("s4", "Preserve artifact and attestation", "verification", "Digest and attestation archived with hash."),
      done("s5", "Escalate to supply chain", "notification", "Supply-chain case opened; procurement notified."),
      done("s6", "Update SBOM", "action", "Component marked unsigned in the AI BOM."),
    ],
  },
  {
    id: "PB-06", name: "API key compromise", owner: "Identity Platform", runs: 17, lastRun: Date.UTC(2026, 10, 24, 14, 32, 8),
    description: "Revoke the key, rotate downstream secrets, review anomalous usage and notify the key owner.",
    trigger: "ASI03:2026", severity: "high", slaMinutes: 30, scope: "Identity · API gateway", version: "1.9",
    approvals: 1, lastRunBy: "Rahul Bhatt",
    prerequisites: ["Key id", "Usage window", "Downstream secret map"],
    successCriteria: ["Key revoked", "Downstream secrets rotated", "Anomalous regions reviewed", "Owner notified"],
    rollback: "Issue a new scoped key only after the compromise vector is closed.",
    steps: [
      done("s1", "Revoke the key", "action", "Key marked revoked; new calls rejected at the gateway."),
      done("s2", "Rotate downstream secrets", "action", "Three dependent credentials rotated."),
      done("s3", "Review 24h usage", "verification", "Two anomalous regions and one unfamiliar user agent found."),
      done("s4", "Block the source network", "action", "Source ASN added to the edge deny list."),
      done("s5", "Notify the owner", "notification", "Key owner and tenant contact notified."),
      done("s6", "Record rotation evidence", "verification", "Rotation record and usage export attached to the case."),
    ],
  },
  {
    id: "PB-07", name: "MCP server trust revocation", owner: "Platform Security", runs: 7, lastRun: Date.UTC(2026, 10, 27, 10, 12, 8),
    description: "Disconnect an untrusted MCP server, disable its tools, revoke tokens and enumerate affected runs.",
    trigger: "ASI04:2026 / LLM05:2026", severity: "critical", slaMinutes: 30, scope: "MCP registry · tool broker", version: "1.3",
    approvals: 1, lastRunBy: "Ingrid Solberg",
    prerequisites: ["Server id", "Tool inventory", "Call history"],
    successCriteria: ["Server disconnected", "All server tools disabled", "Affected runs enumerated", "Tokens revoked"],
    rollback: "Reconnect only with a verified publisher, pinned version and a signed manifest.",
    steps: [
      done("s1", "Disconnect the MCP server", "action", "Server removed from the broker; handshake blocked."),
      done("s2", "Disable server tools", "action", "Nine tools set to disabled."),
      done("s3", "Revoke server tokens", "action", "Relay credentials rotated and old tokens revoked."),
      done("s4", "Enumerate affected runs", "verification", "14 agent runs used the server in the last 24h."),
      done("s5", "Preserve manifest", "verification", "Tool descriptions and manifest digest archived."),
      done("s6", "Notify tool owners", "notification", "Three owning teams notified with replacement guidance."),
    ],
  },
  {
    id: "PB-08", name: "Poisoned knowledge document", owner: "Trust & Safety", runs: 14, lastRun: Date.UTC(2026, 10, 28, 8, 5, 8),
    description: "Quarantine the document, enumerate retrieval, re-scan adjacent chunks and repair the ingestion gate.",
    trigger: "LLM05:2026 / LLM08:2026", severity: "high", slaMinutes: 45, scope: "Retrieval · ingestion · memory", version: "2.1",
    approvals: 1, lastRunBy: "Nora Kowalski",
    prerequisites: ["Document id", "Collection id", "Retrieval audit"],
    successCriteria: ["Document quarantined", "Affected sessions listed", "Adjacent chunks re-scanned", "Ingestion gate patched"],
    rollback: "Restore the document only after content sanitisation and a manual review.",
    steps: [
      done("s1", "Quarantine the document", "action", "Document removed from retrieval and marked quarantined."),
      done("s2", "Enumerate retrieval", "verification", "19 sessions retrieved the document; 4 received the instruction block."),
      done("s3", "Re-scan adjacent chunks", "verification", "Two neighbouring chunks shared the injection signature."),
      done("s4", "Preserve document hash", "verification", "Original content and embedding hash archived."),
      done("s5", "Patch ingestion gate", "action", "Instruction-shaped content scanner moved ahead of indexing."),
      done("s6", "Notify affected users", "notification", "Session owners notified with remediation steps."),
    ],
  },
  {
    id: "PB-09", name: "Model behaviour regression", owner: "Model Reliability", runs: 19, lastRun: Date.UTC(2026, 10, 26, 22, 40, 8),
    description: "Pause rollout, compare evaluation against baseline, roll back the canary and capture drift evidence.",
    trigger: "LLM02:2026 / LLM06:2026", severity: "high", slaMinutes: 60, scope: "Model runtime · canary", version: "2.0",
    approvals: 2, lastRunBy: "Mei Lin",
    prerequisites: ["Model version", "Baseline eval", "Rollback authority"],
    successCriteria: ["Canary paused", "Regression reproduced", "Baseline restored", "Evaluation delta recorded"],
    rollback: "Re-promote only after the eval delta returns inside the agreed tolerance.",
    steps: [
      done("s1", "Pause the canary", "action", "Canary traffic set to zero; production untouched."),
      done("s2", "Reproduce the regression", "verification", "Refusal regression reproduced on the safety eval set."),
      done("s3", "Compare against baseline", "verification", "Refusal rate down 11.4%; toxicity up 0.7%."),
      done("s4", "Approve rollback", "approval", "Model reliability lead approved rollback."),
      done("s5", "Roll back the canary", "action", "Previous version restored; canary marked rolled-back."),
      done("s6", "Capture drift evidence", "verification", "Eval outputs and diff attached to the case."),
    ],
  },
  {
    id: "PB-10", name: "Supply-chain artifact compromise", owner: "Platform Security", runs: 6, lastRun: Date.UTC(2026, 10, 23, 17, 20, 8),
    description: "Freeze the pipeline, verify signatures, isolate the artifact and rebuild from a trusted source.",
    trigger: "LLM04:2026 / ASI04:2026", severity: "critical", slaMinutes: 45, scope: "Build · registry · deployment", version: "1.5",
    approvals: 2, lastRunBy: "Felix Brandt",
    prerequisites: ["Artifact id", "Build log", "Trusted source"],
    successCriteria: ["Pipeline frozen", "Signature verified or failed", "Artifact isolated", "Rebuild attested"],
    rollback: "Unfreeze only after a signed rebuild and a clean vulnerability scan.",
    steps: [
      done("s1", "Freeze the pipeline", "action", "Build and deploy stages paused for the affected repository."),
      done("s2", "Verify the signature", "verification", "Attestation failed for the affected artifact."),
      done("s3", "Isolate the artifact", "action", "Artifact removed from the staging registry."),
      done("s4", "Enumerate consumers", "verification", "Two services and one evaluation job consumed the artifact."),
      done("s5", "Approve rebuild", "approval", "Security and platform leads approved a clean rebuild."),
      done("s6", "Rebuild and scan", "action", "Rebuild signed; clean scan attached to the SBOM."),
      done("s7", "Restore the pipeline", "action", "Pipeline unfrozen with digest pinning enforced."),
    ],
  },
  {
    id: "PB-11", name: "Identity takeover", owner: "Identity Platform", runs: 11, lastRun: Date.UTC(2026, 10, 27, 15, 8, 8),
    description: "Lock the identity, revoke sessions, verify MFA state and restore access through a controlled reset.",
    trigger: "ASI03:2026 / ASI09:2026", severity: "high", slaMinutes: 30, scope: "Identity · SSO · sessions", version: "1.6",
    approvals: 1, lastRunBy: "Hana Sato",
    prerequisites: ["Identity id", "Session list", "Owner verification channel"],
    successCriteria: ["Account locked", "All sessions revoked", "MFA reset verified", "Owner contacted out-of-band"],
    rollback: "Restore only after out-of-band identity verification and a fresh MFA enrolment.",
    steps: [
      done("s1", "Lock the account", "action", "Account blocked; sign-in denied."),
      done("s2", "Revoke all sessions", "action", "Seven active sessions revoked."),
      done("s3", "Inspect authentication events", "verification", "Impossible-travel event and a new device found."),
      done("s4", "Contact the owner", "notification", "Owner reached through the verified phone channel."),
      done("s5", "Reset MFA", "action", "MFA factors reset; new enrolment required."),
      done("s6", "Restore with monitoring", "action", "Access restored under 24h enhanced monitoring."),
    ],
  },
  {
    id: "PB-12", name: "Insider data exfiltration via agent", owner: "Trust & Safety", runs: 5, lastRun: Date.UTC(2026, 10, 22, 11, 45, 8),
    description: "Suspend the principal, stop the agent, preserve export evidence and notify legal and the data owner.",
    trigger: "ASI03:2026 / LLM06:2026", severity: "critical", slaMinutes: 30, scope: "Identity · agent runtime · DLP", version: "1.2",
    approvals: 2, lastRunBy: "Amara Nwosu",
    prerequisites: ["Principal id", "Agent run id", "DLP export record"],
    successCriteria: ["Principal suspended", "Agent stopped", "Export bundle preserved", "Legal notified"],
    rollback: "Do not restore access without HR and legal approval.",
    steps: [
      done("s1", "Suspend the principal", "action", "Human identity suspended; sessions revoked."),
      done("s2", "Stop the agent", "action", "Agent run killed; tool grants frozen."),
      done("s3", "Preserve the export bundle", "verification", "DLP record, file manifest and destination archived."),
      done("s4", "Scope the data", "verification", "Two datasets and 4,812 records affected."),
      done("s5", "Notify legal and privacy", "notification", "Legal and privacy leads engaged."),
      done("s6", "Block the destination", "action", "External destination blocked at egress."),
      done("s7", "Prepare the handover", "verification", "Case package and timeline exported for review."),
    ],
  },
];

export const PLAYBOOKS: Playbook[] = SEEDS;
