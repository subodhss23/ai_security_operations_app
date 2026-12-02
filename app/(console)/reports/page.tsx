"use client";

import { useVantage } from "@/lib/store";
import { BarStack, Donut, Legend, SEVERITY_COLORS } from "@/components/charts";
import { Badge, Card, KeyValue, Meter, Notice, SectionHead, StatusDot } from "@/components/ui";
import { Gauge, Treemap } from "@/components/viz";
import { layerPosture, overallRisk } from "@/lib/analytics";
import { fmtDate, fmtDateTime, fmtNum, fmtPct } from "@/lib/format";
import { LAYERS, SEVERITIES } from "@/lib/taxonomy";
import type { Severity } from "@/lib/types";

export default function ReportsPage() {
  const { state } = useVantage();
  const now = state.virtualNow;
  const posture = layerPosture(state);
  const risk = overallRisk(state);
  const closed = state.alerts.filter((a) => a.status === "closed");
  const open = state.alerts.length - closed.length;
  const breach = state.alerts.filter((a) => a.status !== "closed" && a.slaDueAt < now).length;
  const dispositions = ["malicious", "suspicious", "benign", "policy-violation"].map((d) => ({
    label: d, value: closed.filter((a) => a.disposition === d).length,
  }));
  const counts = SEVERITIES.map((s) => ({ label: s, value: state.alerts.filter((a) => a.severity === s).length, color: SEVERITY_COLORS[s] }));
  const buckets = Array.from({ length: 12 }, (_, i) => {
    const start = now - (11 - i) * 7_200_000;
    const values = Object.fromEntries(SEVERITIES.map((s) => [s, 0])) as Record<Severity, number>;
    state.alerts.forEach((a) => { if (a.createdAt >= start && a.createdAt < start + 7_200_000) values[a.severity]++; });
    return { label: `${new Date(start).getUTCHours()}`, values };
  });
  const topTechniques = Object.entries(state.alerts.reduce<Record<string, number>>((acc, a) => {
    acc[a.technique] = (acc[a.technique] ?? 0) + 1; return acc;
  }, {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const mttr = closed.length ? Math.round(closed.reduce((s, a) => s + (state.virtualNow - a.createdAt) / 60000, 0) / closed.length) : 0;

  return (
    <>
      <Notice tone="ok"><span><span className="mono">SHIFT REPORT · </span>{fmtDate(now)} · generated {fmtDateTime(now)}Z · {state.analyst?.name ?? "Analyst"} · {state.analyst?.role ?? "Security analyst"}. This report reflects the current simulation state only.</span></Notice>
      <div className="grid g4" style={{ marginTop: 16 }}>
        <Card title="Signals processed" bodyClass="tight"><div style={{ fontSize: 24, fontWeight: 500 }}>{fmtNum(state.alerts.length)}</div><div className="mono dim" style={{ fontSize: 10 }}>{closed.length} dispositioned · {open} open</div></Card>
        <Card title="SLA compliance" bodyClass="tight"><div style={{ fontSize: 24, fontWeight: 500, color: breach ? "var(--high)" : "var(--ok)" }}>{fmtPct(1 - breach / Math.max(state.alerts.length, 1))}</div><div className="mono dim" style={{ fontSize: 10 }}>{breach} breaches</div></Card>
        <Card title="MTTR" bodyClass="tight"><div style={{ fontSize: 24, fontWeight: 500 }}>{mttr}m</div><div className="mono dim" style={{ fontSize: 10 }}>signal → disposition</div></Card>
        <Card title="Cases opened" bodyClass="tight"><div style={{ fontSize: 24, fontWeight: 500 }}>{state.cases.length}</div><div className="mono dim" style={{ fontSize: 10 }}>{state.cases.filter((c) => c.status === "resolved").length} resolved</div></Card>
      </div>

      <SectionHead title="Risk decomposition" note="layer area · composite gauge" />
      <div className="split">
        <Card title="Open signal mass by layer" meta="area = open signals" bodyClass="tight">
          <Treemap items={posture.map((l) => ({
            label: l.layer.toUpperCase(),
            value: Math.max(1, l.signals),
            color: l.risk > 0.6 ? "var(--crit)" : l.risk > 0.35 ? "var(--high)" : l.risk > 0.2 ? "var(--med)" : "var(--acc)",
          }))} width={640} height={230} />
        </Card>
        <div className="stack">
          <Card title="Composite risk" meta={risk.band}>
            <div className="row" style={{ gap: 20, alignItems: "center" }}>
              <Gauge value={risk.score} label={risk.band}
                color={risk.band === "SEVERE" ? "var(--crit)" : risk.band === "ELEVATED" ? "var(--high)" : "var(--acc)"} />
              <div style={{ flex: 1 }}>
                <div className="mono" style={{ fontSize: 10.5, color: "var(--muted)", lineHeight: 2 }}>
                  <div>severe layers · {posture.filter((l) => l.risk > 0.6).length}</div>
                  <div>critical signals · {state.alerts.filter((a) => a.severity === "critical" && a.status !== "closed").length}</div>
                  <div>coverage gap · {state.rules.filter((r) => !r.enabled).length} rules</div>
                </div>
              </div>
            </div>
          </Card>
          <Card title="SLA adherence" meta={`${breach} breaches`}>
            <Gauge value={1 - breach / Math.max(state.alerts.length, 1)} label="MET"
              color={breach > 20 ? "var(--high)" : "var(--ok)"} />
          </Card>
        </div>
      </div>

      <SectionHead title="Disposition quality" note="analyst decisions" />
      <div className="split">
        <Card title="24h signal volume" meta="12 × 2h buckets"><BarStack buckets={buckets} height={150} />
          <div style={{ marginTop: 12 }}><Legend items={SEVERITIES.map((s) => ({ label: s, color: SEVERITY_COLORS[s] }))} /></div>
        </Card>
        <Card title="Severity mix" meta="all time">
          <div className="row" style={{ gap: 20 }}><Donut data={counts} size={128} center={String(state.alerts.length)} sub="signals" />
            <div style={{ flex: 1 }}>{counts.map((c) => <div className="mini-row" key={c.label}><span>{c.label}</span><span className="mono" style={{ marginLeft: "auto" }}>{c.value}</span></div>)}</div>
          </div>
        </Card>
      </div>

      <SectionHead title="Layer risk & technique concentration" note="current state" />
      <div className="split">
        <Card title="Open signals by layer" bodyClass="tight">
          <div className="stack">{LAYERS.map((l) => {
            const v = state.alerts.filter((a) => a.layer === l.id && a.status !== "closed").length;
            const risk = state.alerts.filter((a) => a.layer === l.id && a.severity === "critical").length;
            return <Meter key={l.id} label={l.short} value={Math.min(1, v / 60)} tone={risk > 6 ? "bad" : risk > 2 ? "warn" : "acc"} />;
          })}</div>
        </Card>
        <Card title="Top techniques" meta="by signal count" bodyClass="tight">
          <div className="mini-list">{topTechniques.map(([t, n]) => (
            <div className="mini-row" key={t}><Badge>{t}</Badge><span className="grow bar-track"><i style={{ width: `${(n / topTechniques[0][1]) * 100}%` }} /></span><span className="mono">{n}</span></div>
          ))}</div>
        </Card>
      </div>

      <SectionHead title="Case handover" note="open work" />
      <Card title="Cases requiring attention" bodyClass="tight">
        <div className="mini-list">{state.cases.filter((c) => c.status !== "resolved").slice(0, 10).map((c) => (
          <div className="mini-row" key={c.id}><StatusDot state={c.severity === "critical" ? "bad" : "warn"} />
            <span className="grow"><span style={{ display: "block", color: "var(--ink)" }}>{c.title}</span>
              <span className="mono" style={{ fontSize: 9.5 }}>{c.id} · {c.owner} · {c.status}</span></span>
            <Badge tone={c.severity === "critical" ? "critical" : "high"}>{c.severity}</Badge></div>
        ))}</div>
      </Card>
      <div style={{ marginTop: 16 }}><KeyValue items={[
        ["report scope", "Current in-browser simulation state"],
        ["generated by", state.analyst?.name ?? "Analyst"],
        ["telemetry ticks", state.tick],
        ["audit entries", state.audit.length],
        ["data source", "Seeded generator + analyst actions"],
      ]} /></div>
    </>
  );
}
