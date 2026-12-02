"use client";

import { useState } from "react";
import { Badge, Card, KeyValue, Notice, SectionHead } from "@/components/ui";
import { useVantage } from "@/lib/store";
import { fmtDateTime } from "@/lib/format";

export default function SettingsPage() {
  const { state, dispatch } = useVantage();
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <Notice tone="warn"><span><span className="mono">SIMULATION · </span>All data in Vantage is synthetic. No prompts are sent to a model, no actions reach production systems and no real credentials exist. Resetting the session restores the deterministic seed.</span></Notice>

      <SectionHead title="Analyst profile" note="attached to audit" />
      <Card title="Current session" meta={state.analyst?.badge ?? "—"}>
        {state.analyst ? <KeyValue items={[
          ["name", state.analyst.name], ["role", state.analyst.role], ["shift", state.analyst.shift],
          ["badge", <span className="mono">{state.analyst.badge}</span>],
          ["session started", <span className="mono">{fmtDateTime(state.virtualNow - state.tick * 15_000 * state.speed)}</span>],
        ]} /> : <div className="empty-note">No analyst signed in.</div>}
      </Card>

      <SectionHead title="Telemetry engine" note="live data injection" />
      <div className="grid g2">
        <Card title="Feed controls" meta={state.paused ? "paused" : "running"}>
          <div className="stack">
            <div className="spread"><span>Pause live feed</span><button className={`btn btn-sm ${state.paused ? "btn-primary" : ""}`} onClick={() => dispatch({ type: "TOGGLE_PAUSE" })}>{state.paused ? "Resume" : "Pause"}</button></div>
            <div className="spread"><span>Simulation speed</span>
              <div className="seg">{[1, 2, 4].map((s) => <button key={s} className={`seg-btn ${state.speed === s ? "active" : ""}`} onClick={() => dispatch({ type: "SET_SPEED", speed: s as 1 | 2 | 4 })}>{s}×</button>)}</div>
            </div>
            <div className="spread"><span>Tick interval</span>
              <select className="select" style={{ width: 130 }} value={state.intervalMs}
                onChange={(e) => dispatch({ type: "SET_INTERVAL", intervalMs: Number(e.target.value) })}>
                <option value={2000}>2 seconds</option><option value={4000}>4 seconds</option>
                <option value={8000}>8 seconds</option><option value={15000}>15 seconds</option>
              </select>
            </div>
          </div>
          <div className="mono dim" style={{ fontSize: 10, marginTop: 14, lineHeight: 1.8 }}>
            Each tick advances the virtual clock by 15s × speed, emits 1–3 events, and may create a correlated request trace and alert. Critical alerts raise a single toast.
          </div>
        </Card>
        <Card title="Engine state" bodyClass="tight">
          <KeyValue compact items={[
            ["seed", <span className="mono">{state.seed}</span>],
            ["tick", <span className="mono">{state.tick}</span>],
            ["virtual clock", <span className="mono">{fmtDateTime(state.virtualNow)}</span>],
            ["events retained", state.events.length],
            ["traces retained", state.traces.length],
            ["alerts in session", state.alerts.length],
            ["playbook runs", state.runs.length],
          ]} />
        </Card>
      </div>

      <SectionHead title="Session data" note="local to this browser" />
      <Card title="Reset simulation" meta="irreversible">
        <p style={{ color: "var(--muted)", fontSize: 12.5 }}>Clears all analyst dispositions, notes, case updates, policy changes and audit entries, then regenerates the original estate from the seed.</p>
        <div className="row" style={{ marginTop: 12 }}>
          {!confirm ? <button className="btn btn-sm btn-danger" onClick={() => setConfirm(true)}>Reset session…</button> : <>
            <button className="btn btn-sm btn-danger" onClick={() => { dispatch({ type: "RESET_SESSION" }); setConfirm(false); }}>Confirm reset</button>
            <button className="btn btn-sm" onClick={() => setConfirm(false)}>Cancel</button>
          </>}
          <span className="mono dim" style={{ fontSize: 10 }}>storage key · vantage.session.v2</span>
        </div>
      </Card>

      <SectionHead title="Coverage reference" note="frameworks" />
      <div className="grid g3">
        <Card title="OWASP LLM Top 10" bodyClass="tight"><div className="mono" style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.9 }}>2025 and 2026 editions<br />10 technique families mapped<br />Detection rules aligned</div></Card>
        <Card title="OWASP Agentic Top 10" bodyClass="tight"><div className="mono" style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.9 }}>ASI01–ASI10 (2026)<br />Goal hijack, tool misuse, rogue agents<br />Orchestrator controls</div></Card>
        <Card title="ATLAS-style tactics" bodyClass="tight"><div className="mono" style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.9 }}>Recon, exfiltration, poisoning<br />Mapping in Threat intel<br />Coverage matrix in Detections</div></Card>
      </div>
      <div style={{ marginTop: 14 }}><Badge tone="acc">v1.0</Badge> <Badge>local-first</Badge> <Badge>deterministic seed</Badge></div>
    </>
  );
}
