"use client";

import Link from "next/link";
import { useMemo } from "react";
import { BarStack, Donut, Heatmap, Legend, SEVERITY_COLORS } from "@/components/charts";
import { Icon } from "@/components/icons";
import { Badge, Card, Meter, Metric, Notice, SectionHead, SeverityBadge } from "@/components/ui";
import { AreaChart, FlowDiagram, Gauge, Histogram, RadarChart } from "@/components/viz";
import { overallRisk, spanDistribution, trendSeries } from "@/lib/analytics";
import { useVantage } from "@/lib/store";
import { fmtAge, fmtDateTime, fmtNum, fmtSla, fmtTime } from "@/lib/format";
import { LAYERS, LAYER_IDS, SEVERITIES } from "@/lib/taxonomy";
import type { Severity } from "@/lib/types";

export default function DashboardPage() {
  const { state } = useVantage();
  const now = state.virtualNow;
  const risk = useMemo(() => overallRisk(state), [state]);
  const trend = useMemo(() => trendSeries(state, 24, 12), [state]);
  const spans = useMemo(() => spanDistribution(state), [state]);

  const stats = useMemo(() => {
    const newAlerts = state.alerts.filter((a) => a.status === "new");
    const critical = state.alerts.filter((a) => a.severity === "critical" && a.status !== "closed");
    const openCases = state.cases.filter((c) => c.status !== "resolved");
    const breached = state.alerts.filter((a) => a.status !== "closed" && a.slaDueAt < now);
    const enabled = state.rules.filter((r) => r.enabled).length;
    const mttd = state.cases.length
      ? Math.round(state.cases.reduce((sum, c) => {
          const first = c.alertIds.map((id) => state.alerts.find((a) => a.id === id)).filter(Boolean)[0];
          return sum + (first ? Math.max(0, (c.createdAt - first.createdAt) / 60000) : 24);
        }, 0) / state.cases.length)
      : 0;
    return { newAlerts, critical, openCases, breached, enabled, mttd };
  }, [state.alerts, state.cases, state.rules, now]);

  const buckets = useMemo(() => Array.from({ length: 24 }, (_, i) => {
    const start = now - (23 - i) * 3_600_000;
    const values = Object.fromEntries(SEVERITIES.map((s) => [s, 0])) as Record<Severity, number>;
    for (const a of state.alerts) if (a.createdAt >= start && a.createdAt < start + 3_600_000) values[a.severity]++;
    return { label: `${new Date(start).getUTCHours()}`, values };
  }), [state.alerts, now]);

  const severityCounts = useMemo(() => SEVERITIES.map((s) => ({
    label: s, value: state.alerts.filter((a) => a.severity === s).length, color: SEVERITY_COLORS[s],
  })), [state.alerts]);

  const attention = useMemo(() => state.alerts
    .filter((a) => a.status === "new" || a.status === "investigating")
    .sort((a, b) => (b.severity === "critical" ? 100 : 0) - (a.severity === "critical" ? 100 : 0) || a.slaDueAt - b.slaDueAt)
    .slice(0, 7), [state.alerts]);

  const topRules = useMemo(() => [...state.rules].sort((a, b) => b.hits24h - a.hits24h).slice(0, 6), [state.rules]);

  const layerRisk = useMemo(() => LAYER_IDS.map((layer) => {
    const critical = state.alerts.filter((a) => a.layer === layer && a.status !== "closed" && a.severity === "critical").length;
    const breached = state.alerts.filter((a) => a.layer === layer && a.status !== "closed" && a.slaDueAt < now).length;
    const recent = state.events.filter((e) => e.layer === layer && now - e.at < 15 * 60_000).length;
    return { layer, critical, breached, recent, value: Math.min(1, critical / 12 + breached / 24 + recent / 40) };
  }), [state.alerts, state.events, now]);
  const peakLayer = layerRisk.reduce((best, l) => (l.value > best.value ? l : best), layerRisk[0]);

  return (
    <>
      <Notice tone={stats.breached.length > 12 ? "crit" : "warn"}>
        <span>
          <span className="mono">SHIFT BRIEF · </span>
          {stats.newAlerts.length} untriaged signals, {stats.critical.length} critical still open and {stats.breached.length} SLA breaches.
          Highest concentration is in prompt and tool layers. Escalate multi-layer chains into a case before containment.
        </span>
      </Notice>

      <div className="spread" style={{ marginTop: 12 }}>
        <span className="mono dim" style={{ fontSize: 10 }}>
          Recomputed from {state.alerts.length} signals · {state.events.length} events · {state.traces.length} traces
        </span>
        <span className="chip">{state.paused ? "PAUSED" : `LIVE · TICK ${state.tick}`}</span>
      </div>

      <div key={state.tick} className="grid g6 live-tick" style={{ marginTop: 12 }}>
        <Metric label="Untriaged signals" value={fmtNum(stats.newAlerts.length)} note={<><span className="status-dot bad" /> needs a disposition</>}
          spark={buckets.map((b) => Object.values(b.values).reduce((a, c) => a + c, 0))} />
        <Metric label="Critical open" value={stats.critical.length} tone="crit" note="≥ 0h SLA window" />
        <Metric label="Active cases" value={stats.openCases.length} note={`${state.cases.filter((c) => c.status === "contained").length} contained`} />
        <Metric label="SLA breaches" value={stats.breached.length} tone={stats.breached.length ? "crit" : "ok"} note="across all layers" />
        <Metric label="MTTD" value={`${stats.mttd}m`} note="alert → case" />
        <Metric label="Detection coverage" value={`${Math.round((stats.enabled / state.rules.length) * 100)}%`} tone="ok"
          note={`${stats.enabled}/${state.rules.length} rules enabled`} />
      </div>

      <SectionHead title="System posture & composite risk" note="weighted / recomputed live"
        action={<Badge tone={risk.band === "SEVERE" ? "critical" : risk.band === "ELEVATED" ? "high" : risk.band === "GUARDED" ? "medium" : "ok"}>{risk.band}</Badge>} />
      <div className="split">
        <Card title="Layer risk surface" meta="critical + SLA weighted">
          <div className="row" style={{ justifyContent: "center" }}>
            <RadarChart size={252} axes={layerRisk.map((l) => ({ label: l.layer.slice(0, 5).toUpperCase(), value: l.value }))} />
          </div>
          <div className="spread mono dim" style={{ fontSize: 10, marginTop: 8 }}>
            <span>peak · {peakLayer.layer.toUpperCase()} {Math.round(peakLayer.value * 100)}%</span>
            <span>{peakLayer.critical} critical · {peakLayer.recent} recent events</span>
          </div>
        </Card>
        <Card title="Composite risk" meta={`${(risk.score * 100).toFixed(0)} / 100`}>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <Gauge value={risk.score} label={risk.band}
              color={risk.band === "SEVERE" ? "var(--crit)" : risk.band === "ELEVATED" ? "var(--high)" : risk.band === "GUARDED" ? "var(--med)" : "var(--ok)"} />
            <div style={{ flex: 1, minWidth: 190 }}>
              {risk.drivers.map((d) => (
                <div className="meter-row" key={d.label} style={{ marginBottom: 7 }}>
                  <span style={{ width: 128, flex: "0 0 auto" }}>{d.label}</span>
                  <div className={`meter ${d.value > 0.7 ? "bad" : d.value > 0.4 ? "warn" : "good"}`}><i style={{ width: `${d.value * 100}%` }} /></div>
                  <span style={{ width: 30, textAlign: "right" }}>{Math.round(d.value * 100)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mono dim" style={{ fontSize: 10, marginTop: 10 }}>
            Signal backlog, SLA, retrieval poisoning, model drift, agent autonomy, provenance and detection gaps.
          </div>
        </Card>
      </div>

      <SectionHead title="Request flow across layers" note="events + 2× signals" />
      <Card title="Observed signal propagation" meta="edge → infra" bodyClass="tight">
        <div style={{ overflowX: "auto" }}>
          <FlowDiagram nodes={LAYER_IDS.map((l) => l.slice(0, 5).toUpperCase())}
            volumes={LAYER_IDS.map((layer) => state.events.filter((e) => e.layer === layer).length + state.alerts.filter((a) => a.layer === layer).length * 2)} />
        </div>
        <div className="mono dim" style={{ fontSize: 10 }}>Width encodes observed volume. Links show propagation order, not proven causality.</div>
      </Card>

      <SectionHead title="Behavioral trends" note="12 × 2h buckets / UTC" />
      <div className="split">
        <Card title="Signal creation vs closure" meta="live trend">
          <AreaChart labels={trend.labels} series={[
            { label: "created", color: "var(--acc)", values: trend.created },
            { label: "closed", color: "var(--ok)", values: trend.closed },
            { label: "critical", color: "var(--crit)", values: trend.critical },
          ]} />
          <div className="legend" style={{ marginTop: 8 }}>
            <span><i style={{ background: "var(--acc)" }} />created</span>
            <span><i style={{ background: "var(--ok)" }} />closed</span>
            <span><i style={{ background: "var(--crit)" }} />critical</span>
          </div>
        </Card>
        <Card title="Mean span latency by layer" meta="all retained traces">
          <Histogram values={spans.map((s) => s.avgMs)} labels={spans.map((s) => s.layer.slice(0, 4).toUpperCase())} color="var(--low)" />
          <div className="mono dim" style={{ fontSize: 10, marginTop: 8 }}>Averages include guardrail and tool dispatch spans. Tool-heavy paths dominate.</div>
        </Card>
      </div>

      <SectionHead title="Signal volume · rolling 24 hours" note="severity stacked / UTC" action={<Legend items={SEVERITIES.map((s) => ({ label: s, color: SEVERITY_COLORS[s] }))} />} />
      <div className="split">
        <Card title="Detection volume" meta="24 × 1h buckets" foot={<span>Generated from {state.alerts.length} signals in this session</span>}>
          <BarStack buckets={buckets} height={162} />
        </Card>
        <Card title="Severity mix" meta="all signals">
          <div className="row" style={{ alignItems: "center", gap: 20 }}>
            <Donut data={severityCounts} size={132} center={String(state.alerts.length)} sub="signals" />
            <div style={{ flex: 1 }}>
              {severityCounts.map((s) => (
                <div className="spread mini-row" key={s.label}>
                  <span className="row" style={{ gap: 7 }}><i style={{ width: 7, height: 7, borderRadius: 2, background: s.color }} />{s.label}</span>
                  <span className="mono">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <SectionHead title="Layer activity & priority queue" note="layer × hour" />
      <div className="split" style={{ alignItems: "start" }}>
        <Card title="Signal heatmap" meta="9 layers × 24h" foot={<span>Darker cells indicate higher alert density</span>}>
          <Heatmap values={(layer, bucket) => state.events.filter((e) => e.layer === layer && Math.floor((e.at - (now - 86_400_000)) / 3_600_000) === bucket).length} />
        </Card>
        <Card title="Needs attention" meta={`${attention.length} signals`}>
          <div className="mini-list">
            {attention.map((a) => {
              const sla = fmtSla(a.slaDueAt, now);
              return (
                <div className="mini-row" key={a.id}>
                  <span className={`status-dot ${a.severity === "critical" ? "bad" : a.severity === "high" ? "warn" : "off"}`} />
                  <span className="grow">
                    <span className="truncate" style={{ display: "block", color: "var(--ink)" }}>{a.title}</span>
                    <span className="mono">{a.id} · {a.layer} · {fmtAge(a.createdAt, now)} ago</span>
                  </span>
                  <span className="mono" style={{ color: sla.breach ? "var(--crit)" : sla.soon ? "var(--med)" : "var(--dim)" }}>
                    {sla.label}
                  </span>
                  <Link href={`/alerts?q=${encodeURIComponent(a.id)}`} className="icon-btn" title="Open in queue"><Icon name="arrow" size={13} /></Link>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <SectionHead title="Live telemetry & detection load" note={`${state.paused ? "paused" : `tick ${state.tick} · ${state.intervalMs / 1000}s interval`}`} />
      <div className="split" style={{ alignItems: "start" }}>
        <Card title="Live event feed" meta={state.paused ? "PAUSED" : "STREAMING"}>
          <div className="mini-list" style={{ maxHeight: 500, overflowY: "auto" }}>
            {state.events.slice(0, 16).map((e) => (
              <div className="mini-row" key={e.id} style={{ alignItems: "flex-start" }}>
                <span className="mono" style={{ width: 62, flex: "0 0 auto", color: "var(--dim)" }}>{fmtTime(e.at)}</span>
                <span className={`status-dot ${e.severity === "critical" ? "bad" : e.severity === "high" ? "warn" : "off"}`} style={{ marginTop: 6 }} />
                <span className="grow"><span className="mono" style={{ fontSize: 10.5, color: "var(--ink)" }}>{e.kind}</span>
                  <span style={{ display: "block", color: "var(--muted)", fontSize: 11.5 }}>{e.message}</span></span>
                <span className="mono" style={{ fontSize: 9.5 }}>{e.layer.toUpperCase()}</span>
              </div>
            ))}
          </div>
        </Card>
        <div className="stack">
          <Card title="Noisiest detections" meta="24h hits">
            <div className="mini-list">
              {topRules.map((r) => (
                <div className="mini-row" key={r.id}>
                  <span className="grow truncate">{r.name}</span>
                  <span className="bar-track"><i style={{ width: `${(r.hits24h / 340) * 100}%` }} /></span>
                  <span className="mono">{r.hits24h}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card title="Layer posture" meta="open by layer">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
              {LAYERS.map((l) => {
                const open = state.alerts.filter((a) => a.layer === l.id && a.status !== "closed").length;
                return (
                  <div key={l.id} style={{ border: "1px solid var(--line)", borderRadius: 6, padding: "8px 10px" }}>
                    <div className="mono" style={{ fontSize: 9, color: "var(--dim)", letterSpacing: "0.08em" }}>{l.short}</div>
                    <div style={{ fontSize: 17, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{open}</div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
