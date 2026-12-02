// Derived analytics. All values are computed from simulation state — no stored scores.

import { LAYER_IDS, SEVERITIES } from "./taxonomy";
import type { Layer, Severity, VantageState } from "./types";

export interface LayerPosture {
  layer: Layer;
  signals: number;
  critical: number;
  breached: number;
  coverage: number;
  risk: number;
}

export function layerPosture(state: VantageState): LayerPosture[] {
  return LAYER_IDS.map((layer) => {
    const signals = state.alerts.filter((a) => a.layer === layer && a.status !== "closed").length;
    const critical = state.alerts.filter((a) => a.layer === layer && a.severity === "critical" && a.status !== "closed").length;
    const breached = state.alerts.filter((a) => a.layer === layer && a.status !== "closed" && a.slaDueAt < state.virtualNow).length;
    const rules = state.rules.filter((r) => r.layer === layer);
    const coverage = rules.length ? rules.filter((r) => r.enabled).length / rules.length : 0;
    const risk = Math.min(1, (critical * 0.09 + breached * 0.05 + signals * 0.012 + (1 - coverage) * 0.35));
    return { layer, signals, critical, breached, coverage, risk };
  });
}

export function overallRisk(state: VantageState): { score: number; band: string; drivers: { label: string; value: number }[] } {
  const posture = layerPosture(state);
  const critical = state.alerts.filter((a) => a.severity === "critical" && a.status !== "closed").length;
  const breached = state.alerts.filter((a) => a.status !== "closed" && a.slaDueAt < state.virtualNow).length;
  const poisoned = state.collections.filter((c) => c.poisonScore > 0.5).length;
  const drifted = state.models.filter((m) => m.drift > 0.25).length;
  const rogue = state.agents.filter((a) => a.risk === "critical" && a.status !== "killed").length;
  const unsigned = state.sbom.filter((c) => !c.signed).length;
  const disabled = state.rules.filter((r) => !r.enabled).length;
  const recentEvents = state.events.filter((e) => state.virtualNow - e.at < 15 * 60_000).length;
  const drivers = [
    { label: "Critical backlog", value: Math.min(1, critical / 24) },
    { label: "SLA breaches", value: Math.min(1, breached / 30) },
    { label: "Retrieval poisoning", value: Math.min(1, poisoned / 4) },
    { label: "Model drift", value: Math.min(1, drifted / 4) },
    { label: "Agent risk", value: Math.min(1, rogue / 3) },
    { label: "Provenance gaps", value: Math.min(1, unsigned / 8) },
    { label: "Coverage gaps", value: Math.min(1, disabled / 10) },
    { label: "Telemetry pressure", value: Math.min(1, recentEvents / 20) },
  ];
  const weights = [0.21, 0.18, 0.13, 0.11, 0.12, 0.07, 0.06, 0.12];
  const score = Math.min(1, drivers.reduce((s, d, i) => s + d.value * weights[i], 0) + posture.reduce((s, l) => s + l.risk * 0.012, 0));
  const band = score > 0.7 ? "SEVERE" : score > 0.5 ? "ELEVATED" : score > 0.3 ? "GUARDED" : "STABLE";
  return { score, band, drivers };
}

export function trendSeries(state: VantageState, hours = 24, buckets = 12) {
  const span = hours * 3_600_000 / buckets;
  const labels: string[] = [];
  const created: number[] = [];
  const closed: number[] = [];
  const critical: number[] = [];
  for (let i = 0; i < buckets; i++) {
    const start = state.virtualNow - (buckets - 1 - i) * span;
    labels.push(`${String(new Date(start).getUTCHours()).padStart(2, "0")}:00`);
    const window = state.alerts.filter((a) => a.createdAt >= start && a.createdAt < start + span);
    created.push(window.length);
    closed.push(window.filter((a) => a.status === "closed").length);
    critical.push(window.filter((a) => a.severity === "critical").length);
  }
  return { labels, created, closed, critical };
}

export function flowVolumes(state: VantageState): number[] {
  return LAYER_IDS.map((layer) => state.events.filter((e) => e.layer === layer).length + state.alerts.filter((a) => a.layer === layer).length * 2);
}

export function spanDistribution(state: VantageState): { layer: Layer; count: number; avgMs: number }[] {
  return LAYER_IDS.map((layer) => {
    const spans = state.traces.flatMap((t) => t.spans).filter((s) => s.layer === layer);
    return {
      layer,
      count: spans.length,
      avgMs: spans.length ? Math.round(spans.reduce((s, x) => s + x.durationMs, 0) / spans.length) : 0,
    };
  });
}

export function severityCounts(state: VantageState): Record<Severity, number> {
  return Object.fromEntries(SEVERITIES.map((s) => [s, state.alerts.filter((a) => a.severity === s).length])) as Record<Severity, number>;
}

export function hunt(state: VantageState, query: string): { alerts: string[]; traces: string[] } {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filters = tokens.map((t) => {
    const [key, ...rest] = t.split(":");
    return rest.length ? { key, value: rest.join(":") } : { key: "text", value: key };
  });
  const match = (text: string) => filters.every((f) => {
    if (f.key === "text") return text.toLowerCase().includes(f.value);
    if (f.key === "sev" || f.key === "severity") return text.toLowerCase().includes(`${f.value}`);
    return text.toLowerCase().includes(f.value) || text.toLowerCase().includes(f.key);
  });
  const alerts = state.alerts.filter((a) => match(`${a.id} ${a.title} ${a.severity} ${a.layer} ${a.technique} ${a.status} ${a.ruleId} ${a.subject} ${a.tenant} ${a.summary}`)).slice(0, 60).map((a) => a.id);
  const traces = state.traces.filter((t) => match(`${t.id} ${t.verdict} ${t.model} ${t.user} ${t.surface} ${t.tenant} ${t.region}`)).slice(0, 40).map((t) => t.id);
  return { alerts, traces };
}
