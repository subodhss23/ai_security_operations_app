// Vantage — domain model. Single source of truth for every surface.

export type Layer =
  | "edge"
  | "prompt"
  | "model"
  | "tool"
  | "rag"
  | "agent"
  | "data"
  | "identity"
  | "infra";

export type Severity = "critical" | "high" | "medium" | "low" | "info";
export type AlertStatus = "new" | "triaged" | "investigating" | "escalated" | "closed";
export type Disposition = "malicious" | "suspicious" | "benign" | "policy-violation" | null;
export type Verdict = "allowed" | "blocked" | "flagged" | "sanitized";
export type Role =
  | "AI Security Analyst"
  | "Trust & Safety Analyst"
  | "Model Security Engineer"
  | "Agent Security Engineer"
  | "Incident Responder"
  | "Security Lead";

export interface Analyst {
  name: string;
  initials: string;
  role: Role;
  shift: string;
  badge: string;
}

export interface Note {
  id: string;
  author: string;
  at: number;
  body: string;
  handover?: boolean;
}

export interface Evidence {
  id: string;
  kind: "prompt" | "response" | "file" | "network" | "identity" | "artifact" | "trace";
  name: string;
  detail: string;
  hash?: string;
  collectedAt: number;
}

export interface Alert {
  id: string;
  title: string;
  summary: string;
  severity: Severity;
  confidence: number;
  status: AlertStatus;
  disposition: Disposition;
  layer: Layer;
  technique: string;
  techniqueName: string;
  ruleId: string;
  ruleName: string;
  source: string;
  surface: string;
  tenant: string;
  region: string;
  subject: string;
  requestId: string;
  createdAt: number;
  slaDueAt: number;
  assignee: string | null;
  why: string;
  logic: string;
  entities: { kind: string; value: string }[];
  related: string[];
  notes: Note[];
  groundTruth: "malicious" | "benign" | "policy-violation";
  headline?: boolean;
}

export interface Span {
  id: string;
  name: string;
  layer: Layer;
  startMs: number;
  durationMs: number;
  status: "ok" | "warn" | "error" | "blocked";
  detail: string;
  input?: string;
  output?: string;
  annotation?: string;
}

export interface Trace {
  id: string;
  sessionId: string;
  requestId: string;
  user: string;
  surface: string;
  tenant: string;
  region: string;
  model: string;
  at: number;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  verdict: Verdict;
  risk: number;
  spans: Span[];
}

export interface AttackStep {
  id: string;
  order: number;
  layer: Layer;
  title: string;
  detail: string;
  at: number;
  evidenceId?: string;
}

export interface CaseTask {
  id: string;
  title: string;
  owner: string;
  status: "open" | "in-progress" | "done";
  dueAt: number;
  detail: string;
}

export interface Case {
  id: string;
  title: string;
  summary: string;
  severity: Severity;
  status: "open" | "investigating" | "contained" | "eradicated" | "resolved";
  owner: string;
  createdAt: number;
  updatedAt: number;
  slaDueAt: number;
  alertIds: string[];
  steps: AttackStep[];
  assets: { kind: string; value: string; state: string }[];
  evidence: Evidence[];
  notes: Note[];
  playbookRunId: string | null;
  disposition: Disposition;
  rootCause: string;
  priority: "P1" | "P2" | "P3" | "P4";
  impact: string;
  nextAction: string;
  tasks: CaseTask[];
  tags: string[];
  headline?: boolean;
}

export interface DetectionRule {
  id: string;
  name: string;
  layer: Layer;
  technique: string;
  severity: Severity;
  enabled: boolean;
  threshold: number;
  hits24h: number;
  precision: number;
  latencyMs: number;
  lastFired: number | null;
  logic: string;
  owner: string;
  tunedBy: string | null;
}

export interface Model {
  id: string;
  name: string;
  version: string;
  family: string;
  status: "production" | "staging" | "deprecated" | "rolled-back";
  regions: string[];
  params: string;
  context: string;
  guardrails: string[];
  drift: number;
  evalScore: number;
  refusalRate: number;
  p95Latency: number;
  dailyRequests: number;
  owner: string;
  releasedAt: number;
  notes: string;
}

export interface Tool {
  id: string;
  name: string;
  kind: "function" | "mcp" | "builtin" | "external";
  server: string | null;
  scope: string;
  permissions: string[];
  calls24h: number;
  risk: "low" | "medium" | "high" | "critical";
  status: "active" | "restricted" | "disabled";
  owner: string;
  lastCalled: number;
  description: string;
}

export interface McpServer {
  id: string;
  name: string;
  transport: string;
  endpoint: string;
  tools: number;
  trust: "verified" | "community" | "unverified";
  status: "connected" | "restricted" | "disconnected";
  publisher: string;
  version: string;
  lastSeen: number;
  notes: string;
}

export interface Collection {
  id: string;
  name: string;
  docs: number;
  vectors: number;
  index: string;
  scope: string;
  embedding: string;
  poisonScore: number;
  quarantined: number;
  owner: string;
  updatedAt: number;
  notes: string;
}

export interface Agent {
  id: string;
  name: string;
  goal: string;
  status: "running" | "paused" | "killed";
  tools: string[];
  permissions: string[];
  iterations: number;
  risk: "low" | "medium" | "high" | "critical";
  lastGoal: string;
  owner: string;
  startedAt: number;
  notes: string;
}

export interface Identity {
  id: string;
  name: string;
  email: string;
  kind: "human" | "service" | "api-key";
  role: string;
  scopes: string[];
  risk: "low" | "medium" | "high" | "critical";
  status: "active" | "disabled" | "rotated" | "revoked";
  lastUsed: number;
  owner: string;
  mfa: string;
  notes: string;
}

export interface SbomComponent {
  id: string;
  name: string;
  version: string;
  type: "model" | "dataset" | "library" | "container" | "prompt" | "tool";
  supplier: string;
  license: string;
  signed: boolean;
  vulnerabilities: string[];
  hash: string;
}

export interface Dataset {
  id: string;
  name: string;
  purpose: string;
  records: number;
  source: string;
  license: string;
  provenance: "verified" | "third-party" | "unknown";
  lastAudit: number;
  drift: number;
  owner: string;
  notes: string;
}

export interface AuditEntry {
  id: string;
  at: number;
  actor: string;
  action: string;
  target: string;
  detail: string;
  category: "triage" | "case" | "response" | "detection" | "config" | "system";
}

export interface LiveEvent {
  id: string;
  at: number;
  layer: Layer;
  kind: string;
  message: string;
  severity: Severity;
  requestId: string;
}

export interface PlaybookStep {
  id: string;
  name: string;
  kind: "action" | "approval" | "verification" | "notification";
  status: "pending" | "running" | "completed" | "failed" | "skipped" | "awaiting-approval";
  detail: string;
  at?: number;
}

export interface Playbook {
  id: string;
  name: string;
  description: string;
  trigger: string;
  steps: PlaybookStep[];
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
}

export interface PlaybookRun {
  id: string;
  playbookId: string;
  playbookName: string;
  caseId: string | null;
  startedAt: number;
  status: "running" | "completed" | "failed" | "awaiting-approval";
  steps: PlaybookStep[];
  outcome: string;
}

export type ApprovalKind =
  | "revoke_key"
  | "disable_tool"
  | "kill_agent"
  | "rollback_model"
  | "delete_artifact"
  | "quarantine_collection"
  | "disconnect_mcp";

export interface ApprovalRequest {
  id: string;
  kind: ApprovalKind;
  targetId: string;
  label: string;
  detail: string;
  reason: string;
  requestedBy: string;
  requestedAt: number;
  status: "pending" | "approved" | "denied";
  decidedBy?: string;
  decidedAt?: number;
}

export interface Toast {
  id: string;
  at: number;
  title: string;
  detail: string;
  tone: "info" | "success" | "warning" | "critical";
}

export interface Point {
  label: string;
  value: number;
}

export interface VantageState {
  seed: number;
  tick: number;
  virtualNow: number;
  paused: boolean;
  speed: 1 | 2 | 4;
  intervalMs: number;
  analyst: Analyst | null;
  alerts: Alert[];
  traces: Trace[];
  cases: Case[];
  rules: DetectionRule[];
  models: Model[];
  tools: Tool[];
  mcpServers: McpServer[];
  collections: Collection[];
  agents: Agent[];
  identities: Identity[];
  sbom: SbomComponent[];
  datasets: Dataset[];
  events: LiveEvent[];
  runs: PlaybookRun[];
  approvals: ApprovalRequest[];
  audit: AuditEntry[];
  toasts: Toast[];
}
