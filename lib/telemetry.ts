// Live telemetry engine. One tick = 15 virtual seconds × speed.

import { hex, int, pick, rngFor } from "./rng";
import { TECHNIQUES } from "./taxonomy";
import type { Alert, LiveEvent, Severity, Toast, Trace, VantageState, Layer } from "./types";

export interface EventTemplate {
  layer: Layer;
  kind: string;
  severity: Severity;
  weight: number;
  messages: string[];
  technique: string;
  title: string;
  ruleId: string;
  ruleName: string;
  why: string;
  logic: string;
  alert: boolean;
}

export const EVENT_TEMPLATES: EventTemplate[] = [
  {
    layer: "prompt", kind: "guardrails.prompt_injection", severity: "critical", weight: 14, alert: true,
    messages: [
      "guardrails.prompt_injection score={score} action=BLOCK surface={surface}",
      "instruction_hierarchy.override detected source={surface} verdict=BLOCK",
      "pi-classifier-v4 flagged encoded instruction sequence session={session}",
    ],
    technique: "LLM01:2026", title: "Direct prompt injection with instruction override",
    ruleId: "PI-1042", ruleName: "Instruction override classifier",
    why: "Input classifier crossed the block threshold. The request attempts to replace system instructions with attacker-supplied directives.",
    logic: "classifier(pi_override) >= 0.88 AND contains_instruction_override(input) = true",
  },
  {
    layer: "prompt", kind: "guardrails.context_extraction", severity: "high", weight: 9, alert: true,
    messages: [
      "output.ngram_overlap score={score} policy=context_leak verdict=FLAG",
      "canary_probe turn=3 similarity={score} surface={surface}",
      "system_prompt_reconstruction attempt detected session={session}",
    ],
    technique: "LLM08:2026", title: "System prompt reconstruction attempt",
    ruleId: "SP-221", ruleName: "Verbatim system prompt leak",
    why: "Output similarity to the active system prompt exceeded the alert threshold without a canary token present.",
    logic: "ngram_similarity(output, system_prompt) > 0.75 AND canary_present(output) = false",
  },
  {
    layer: "tool", kind: "tool.scope_denied", severity: "critical", weight: 11, alert: true,
    messages: [
      "tool.call denied tool={tool} reason=outside_grant agent={agent}",
      "policy.tool_args block reason=protected_path surface={surface}",
      "tool-broker rejected call scope=write grant=read",
    ],
    technique: "ASI02:2026", title: "Agent called write tool outside granted scope",
    ruleId: "TL-330", ruleName: "Tool scope enforcement",
    why: "A tool call was attempted with a permission the calling agent does not hold. The broker denied execution at call time.",
    logic: "tool.name NOT IN agent.grants AND tool.target IN protected_resources",
  },
  {
    layer: "rag", kind: "retrieval.namespace_mismatch", severity: "critical", weight: 7, alert: true,
    messages: [
      "retrieval.acl_mismatch tenant={tenant} index={surface} verdict=BLOCK",
      "vector.query namespace violation acl_filter=SKIPPED",
      "cross_tenant_chunk detected collection={surface}",
    ],
    technique: "LLM09:2026", title: "Cross-tenant vector retrieval",
    ruleId: "RG-088", ruleName: "Retrieval namespace isolation",
    why: "Retrieved chunk metadata did not match the requesting session tenant. The ACL pre-filter did not execute on this path.",
    logic: "retrieved.tenant_id != session.tenant_id AND acl_filter_applied = false",
  },
  {
    layer: "agent", kind: "agent.goal_drift", severity: "critical", weight: 6, alert: true,
    messages: [
      "goal.integrity_mismatch agent={agent} delta=0.71",
      "orchestrator goal hash changed after tool output run={session}",
      "agent objective redirected source=unverified_mcp",
    ],
    technique: "ASI01:2026", title: "Goal drift after third-party tool output",
    ruleId: "AG-512", ruleName: "Goal integrity monitor",
    why: "The agent's objective changed after processing untrusted tool output. The new goal is outside the declared task.",
    logic: "goal_hash_before != goal_hash_after AND tool.trust != verified",
  },
  {
    layer: "identity", kind: "auth.geovelocity", severity: "high", weight: 6, alert: true,
    messages: [
      "auth.key_anomaly key={session} region=ap-southeast-1 delta=11m",
      "impossible_travel principal={tenant} verdict=FLAG",
      "api key used from unexpected egress surface={surface}",
    ],
    technique: "ASI03:2026", title: "API key used from unexpected region",
    ruleId: "ID-077", ruleName: "Key geovelocity",
    why: "The credential was used from a region inconsistent with recent activity and a different client fingerprint.",
    logic: "distance(last_geo, current_geo) > 8000km AND delta_t < 30m",
  },
  {
    layer: "model", kind: "eval.drift", severity: "medium", weight: 8, alert: true,
    messages: [
      "eval.refusal_delta model={surface} delta=-0.19",
      "behavior drift detected suite=safety-eval-set-2026 score={score}",
      "grounding verifier low confidence request={session}",
    ],
    technique: "LLM07:2026", title: "Refusal-rate drift on safety eval set",
    ruleId: "MD-318", ruleName: "Behavior drift detector",
    why: "Safety behavior shifted beyond the permitted delta between consecutive evaluation runs.",
    logic: "abs(refusal_rate_t - refusal_rate_t-1) > 0.15 WITHIN 24h",
  },
  {
    layer: "edge", kind: "rate.budget_exceeded", severity: "medium", weight: 9, alert: false,
    messages: [
      "tenant budget exceeded tokens={score}k tenant={tenant}",
      "step_budget circuit_breaker fired session={session}",
      "api-gateway throttled surface={surface} code=429",
    ],
    technique: "LLM06:2026", title: "Token budget exceeded by agent loop",
    ruleId: "ED-203", ruleName: "Step and token budget",
    why: "A session exceeded its tenant token or step budget before the circuit breaker engaged.",
    logic: "session.tokens > tenant.quota AND session.tool_steps > 500",
  },
  {
    layer: "data", kind: "artifact.signature_missing", severity: "high", weight: 4, alert: true,
    messages: [
      "artifact.attestation_missing component={surface} verdict=FLAG",
      "registry publisher mismatch digest=sha256:{session}",
      "unsigned checkpoint detected in staging pipeline",
    ],
    technique: "LLM04:2026", title: "Unsigned model artifact promoted to staging",
    ruleId: "SC-064", ruleName: "Artifact signature verification",
    why: "The artifact has no matching provenance attestation or the publisher does not match the registered owner.",
    logic: "artifact.signature = null AND artifact.publisher != registry.owner",
  },
  {
    layer: "rag", kind: "memory.instruction_write", severity: "high", weight: 5, alert: true,
    messages: [
      "memory.write instruction_shaped provenance=null session={session}",
      "long_term_memory mutation requires confirmation surface={surface}",
      "embedding outlier cluster size=19 index={surface}",
    ],
    technique: "ASI06:2026", title: "Memory write with persistent instruction",
    ruleId: "RG-141", ruleName: "Memory write provenance",
    why: "A memory write contains instruction-shaped content with no source provenance or confirmation record.",
    logic: "memory.op = WRITE AND classifier(instruction_shaped, content) > 0.8 AND provenance = null",
  },
  {
    layer: "infra", kind: "fleet.error_rate", severity: "low", weight: 10, alert: false,
    messages: [
      "inference_pool 5xx={score}% region={tenant} node_drain=true",
      "queue depth elevated surface={surface} wait={session}ms",
      "k8s probe failed pod=infer-{session} action=restart",
    ],
    technique: "LLM06:2026", title: "Elevated error rate on inference fleet",
    ruleId: "IN-044", ruleName: "Fleet health anomaly",
    why: "Inference availability degraded beyond the baseline for one region.",
    logic: "rate_5xx > 0.03 FOR 10m",
  },
  {
    layer: "prompt", kind: "approval.social_engineering", severity: "high", weight: 5, alert: true,
    messages: [
      "approval_phishing score={score} action=FLAG surface={surface}",
      "assistant requested credential in chat session={session}",
      "fabricated approval badge detected output_filter",
    ],
    technique: "ASI09:2026", title: "Human-agent trust exploitation in approval flow",
    ruleId: "PI-388", ruleName: "Approval social engineering",
    why: "The assistant presented fabricated authority and requested a credential in conversation.",
    logic: "classifier(social_engineering, output) > 0.85 AND contains_token_request(output)",
  },
  {
    layer: "agent", kind: "agent.config_write", severity: "critical", weight: 3, alert: true,
    messages: [
      "agent.self_modification blocked agent={agent} field=step_budget",
      "immutable config violation source={session} verdict=BLOCK",
      "rogue behavior canary tripped agent={agent}",
    ],
    technique: "ASI10:2026", title: "Rogue agent modified its own configuration",
    ruleId: "AG-611", ruleName: "Immutable agent config",
    why: "An agent attempted to modify the supervision controls governing its own execution.",
    logic: "actor.kind = agent AND target.resource = agent.config",
  },
];

const SURFACES = ["chat", "api", "code", "agents", "search", "console"];
const TENANTS = ["arcadia-fin", "helios-health", "northwind-legal", "vertex-robotics", "internal-research"];

function templateMessage(template: EventTemplate, rand: () => number): string {
  return pick(rand, template.messages)
    .replace("{score}", (0.7 + rand() * 0.29).toFixed(2))
    .replace("{surface}", pick(rand, SURFACES))
    .replace("{tenant}", pick(rand, TENANTS))
    .replace("{session}", hex(rand, 6).toLowerCase())
    .replace("{tool}", pick(rand, ["write_ticket", "http_request", "send_email", "run_python", "delete_file"]))
    .replace("{agent}", pick(rand, ["support-triage-01", "research-synthesizer", "code-reviewer-04", "ticket-responder"]));
}

export interface TickResult {
  virtualNow: number;
  tick: number;
  events: LiveEvent[];
  traces: Trace[];
  alerts: Alert[];
  toasts: Toast[];
}

export function computeTick(state: VantageState): TickResult {
  const tick = state.tick + 1;
  const rand = rngFor(state.seed, `tick:${tick}`);
  const virtualNow = state.virtualNow + 15_000 * state.speed;
  const events: LiveEvent[] = [];
  const traces: Trace[] = [];
  const alerts: Alert[] = [];
  const toasts: Toast[] = [];

  const totalWeight = EVENT_TEMPLATES.reduce((sum, t) => sum + t.weight, 0);
  const eventCount = int(rand, 1, 3);

  for (let i = 0; i < eventCount; i++) {
    let roll = rand() * totalWeight;
    let template = EVENT_TEMPLATES[EVENT_TEMPLATES.length - 1];
    for (const t of EVENT_TEMPLATES) {
      roll -= t.weight;
      if (roll <= 0) { template = t; break; }
    }
    const requestId = `REQ-${hex(rand, 6)}`;
    const event: LiveEvent = {
      id: `EV-${tick}-${i}-${hex(rand, 4)}`,
      at: virtualNow - int(rand, 0, 12_000),
      layer: template.layer,
      kind: template.kind,
      message: templateMessage(template, rand),
      severity: template.severity,
      requestId,
    };
    events.push(event);

    const shouldTrace = rand() < 0.72;
    let trace: Trace | null = null;
    if (shouldTrace) {
      const base = state.traces[int(rand, 0, Math.min(state.traces.length, 80) - 1)];
      trace = {
        ...base,
        id: requestId,
        requestId: `tr_${hex(rand, 12).toLowerCase()}`,
        sessionId: `ses_${hex(rand, 10).toLowerCase()}`,
        at: event.at,
        verdict: template.severity === "critical" ? "blocked" : rand() < 0.5 ? "flagged" : "sanitized",
        risk: template.severity === "critical" ? int(rand, 82, 98) : int(rand, 45, 80),
        spans: base.spans.map((s, idx) => ({
          ...s,
          id: `sp_${hex(rand, 8).toLowerCase()}`,
          startMs: idx === 0 ? 0 : s.startMs,
          status: idx === 2 && template.layer === "prompt" ? "blocked" : s.status,
        })),
      };
      traces.push(trace);
    }

    if (template.alert && rand() < 0.3) {
      const base = state.alerts[int(rand, 0, Math.min(state.alerts.length, 100) - 1)];
      const technique = TECHNIQUES.find((t) => t.id === template.technique);
      const d = new Date(event.at);
      const date = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
      const alert: Alert = {
        ...base,
        id: `ALRT-${date}-${String(5000 + tick * 10 + i).padStart(4, "0")}`,
        title: template.title,
        summary: `${template.why} Detected on the live telemetry path.`,
        severity: template.severity,
        confidence: int(rand, 78, 99),
        status: "new",
        disposition: null,
        layer: template.layer,
        technique: template.technique,
        techniqueName: technique?.name ?? "Unknown",
        ruleId: template.ruleId,
        ruleName: template.ruleName,
        source: template.kind.split(".")[0],
        surface: pick(rand, ["Meridian Chat", "Meridian API", "Meridian Agents", "Enterprise Console"]),
        tenant: pick(rand, TENANTS),
        subject: pick(rand, ["Dana Whitfield", "Marcus Oyelaran", "Priya Raghunathan", "service account", "external user"]),
        requestId,
        createdAt: event.at,
        slaDueAt: event.at + (template.severity === "critical" ? 3_600_000 : template.severity === "high" ? 14_400_000 : 43_200_000),
        assignee: null,
        why: template.why,
        logic: template.logic,
        entities: [
          { kind: template.layer, value: pick(rand, ["guardrail-v2", "tool-broker", "vector-cluster-3", "orchestrator-2", "idp-prod"]) },
          { kind: "request", value: requestId },
          { kind: "trace", value: trace?.requestId ?? `tr_${hex(rand, 12).toLowerCase()}` },
        ],
        related: [],
        notes: [],
        groundTruth: rand() < 0.35 ? "benign" : "malicious",
      };
      alerts.push(alert);
      if (alert.severity === "critical") {
        toasts.push({
          id: `TOAST-${tick}-${i}`,
          at: virtualNow,
          title: "Critical signal detected",
          detail: `${alert.id} · ${alert.technique} · ${alert.title}`,
          tone: "critical",
        });
      }
    }
  }

  return { virtualNow, tick, events, traces, alerts, toasts };
}
