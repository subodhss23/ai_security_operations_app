"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldIcon } from "@/components/icons";
import { useVantage } from "@/lib/store";
import type { Role } from "@/lib/types";

const ROLES: { value: Role; desc: string }[] = [
  { value: "AI Security Analyst", desc: "Triage signals across all nine layers of the stack." },
  { value: "Trust & Safety Analyst", desc: "Investigate jailbreaks, leakage and harmful outputs." },
  { value: "Model Security Engineer", desc: "Own model versions, drift, guardrails and provenance." },
  { value: "Agent Security Engineer", desc: "Monitor agent goals, tool grants and MCP trust." },
  { value: "Incident Responder", desc: "Command cases, containment and response playbooks." },
  { value: "Security Lead", desc: "Review coverage, SLA and shift-level risk." },
];

const SHIFTS = ["Shift A · 06:00–14:00", "Shift B · 14:00–22:00", "Shift C · 22:00–06:00"];

export default function LoginPage() {
  const router = useRouter();
  const { state, dispatch } = useVantage();
  const [name, setName] = useState("Dana Whitfield");
  const [role, setRole] = useState<Role>("AI Security Analyst");
  const [shift, setShift] = useState(SHIFTS[1]);

  function enter() {
    const trimmed = name.trim() || "Analyst";
    const initials = trimmed.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
    dispatch({
      type: "SET_ANALYST",
      analyst: {
        name: trimmed,
        initials,
        role,
        shift,
        badge: `MA-${String(1000 + state.audit.length).slice(-4)}`,
      },
    });
    router.push("/dashboard");
  }

  return (
    <main className="login-page">
      <section className="login-left">
        <div className="login-brand">
          <span className="brand-mark"><ShieldIcon size={16} /></span>
          <span className="brand-name">VANTAGE</span>
        </div>
        <div className="login-hero">
          <div className="login-kicker">Meridian AI · Internal systems</div>
          <h1 className="login-h1">Visibility at every layer of the <em>model stack.</em></h1>
          <p className="login-lede">
            One console for edge traffic, prompt guardrails, model runtime, tool calls, retrieval, agent
            orchestration, data provenance and identity. Triage the signal. Follow the request. Take action.
          </p>
          <div className="login-facts">
            <div className="login-fact"><div className="n">9</div><div className="l">Stack layers</div></div>
            <div className="login-fact"><div className="n">{state.alerts.length}</div><div className="l">Open signals</div></div>
            <div className="login-fact"><div className="n">{state.rules.length}</div><div className="l">Detections</div></div>
            <div className="login-fact"><div className="n">LIVE</div><div className="l">Telemetry feed</div></div>
          </div>
        </div>
        <div className="empty-note" style={{ marginTop: 32 }}>
          SIMULATION ENVIRONMENT · NO PRODUCTION SYSTEMS ARE CONNECTED
        </div>
      </section>

      <section className="login-right">
        <div className="login-card">
          <div className="eyebrow">Analyst access</div>
          <h2>Assume your post</h2>
          <p>Your identity is attached to every action in the audit trail.</p>

          <div style={{ display: "grid", gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="analyst-name">Analyst name</label>
              <input id="analyst-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
            </div>
            <div className="field">
              <div className="field-label">Role</div>
              <div className="role-list">
                {ROLES.map((r) => (
                  <label key={r.value} className={`role-opt ${role === r.value ? "active" : ""}`}>
                    <span className="role-radio" />
                    <span>
                      <span className="role-name">{r.value}</span>
                      <span className="role-desc" style={{ display: "block" }}>{r.desc}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="shift">Shift</label>
              <select id="shift" className="select" value={shift} onChange={(e) => setShift(e.target.value)}>
                {SHIFTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <button className="btn btn-primary" onClick={enter} style={{ height: 38, marginTop: 4 }}>
              Enter console <span aria-hidden>→</span>
            </button>
          </div>

          <div className="login-disclaimer">
            This is a local simulation. All tenants, models, keys, prompts and telemetry are synthetic.
            No prompts are sent to a real model and no actions reach a real system.
          </div>
        </div>
      </section>
    </main>
  );
}
