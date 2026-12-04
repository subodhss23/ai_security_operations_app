"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

interface TourStop {
  href: string;
  title: string;
  body: string;
  hint: string;
}

const STOPS: TourStop[] = [
  {
    href: "/dashboard",
    title: "Command center",
    body: "The shift picture: live signal creation, composite risk, layer posture, request propagation, and the attention queue. Every number is derived from the running telemetry engine.",
    hint: "Let the feed tick for a few seconds — untriaged counts and trend charts move as spans arrive.",
  },
  {
    href: "/alerts",
    title: "Alert triage",
    body: "The detection queue. Signals are ranked by severity and SLA; each row opens a rationale, linked entities, request trace, and recommended response.",
    hint: "Use J/K to move and Enter to open. Filter by layer or severity, then bulk-assign a batch to yourself.",
  },
  {
    href: "/traces",
    title: "Request traces",
    body: "Span waterfalls for every model request: edge, authz, prompt guard, retrieval, model, tools, output filter, and egress. This is where you confirm what actually happened.",
    hint: "Find the span where a guardrail or tool policy fired — that is usually the containment point.",
  },
  {
    href: "/hunt",
    title: "Threat hunt",
    body: "A composable field:value query language across signals and requests, with saved hunts, histograms, and a severity/confidence scatter.",
    hint: "Start broad — layer:prompt and severity:high — then pivot on a request id or identity.",
  },
  {
    href: "/cases",
    title: "Cases",
    body: "Correlated signals become an investigation: severity, owner, SLA, linked alerts, timeline, evidence, and an attack graph in the case workbook.",
    hint: "Promote a cluster from the alert queue instead of opening a case from scratch.",
  },
  {
    href: "/playbooks",
    title: "Response playbooks",
    body: "Repeatable containment procedures with ordered steps, owners, and audited execution. Use them when the clock is running and the sequence must be consistent.",
    hint: "Run a playbook from a case so every step lands against the right evidence.",
  },
  {
    href: "/approvals",
    title: "Approval queue",
    body: "Destructive containment is dual-control. Revoking a key, killing an agent, rolling back a model, deleting an artifact or disconnecting an MCP server waits here for a second analyst.",
    hint: "Request an action from a case Response tab, then approve or deny it here.",
  },
  {
    href: "/audit",
    title: "Audit trail",
    body: "The append-only record: every assignment, disposition, containment, playbook step, and configuration change with actor and timestamp.",
    hint: "This is the answer to 'who changed this, and when?' during an investigation.",
  },
  {
    href: "/prompts",
    title: "Prompts & guards",
    body: "Prompt traffic, injection and jailbreak detections, classifier verdicts, and the guardrail policy that decides what reaches the model.",
    hint: "Inspect the payload, then check whether the guard fired in block or monitor mode.",
  },
  {
    href: "/models",
    title: "Models",
    body: "Model versions, canary state, drift, safety metrics, and rollback. A behaviour change is a detection problem before it is an incident.",
    hint: "Compare the current version with its baseline before rolling back a production endpoint.",
  },
  {
    href: "/tools",
    title: "Tools & MCP",
    body: "Tool and MCP server inventory: trusted manifests, granted scopes, call volume, and restrictions. Tool descriptions are model input, not documentation.",
    hint: "A manifest digest change is a supply-chain event, even when the tool still works.",
  },
  {
    href: "/rag",
    title: "Retrieval & memory",
    body: "Collections, ingestion paths, retrieval health, and poisoning indicators. A poisoned document persists across every future session that retrieves it.",
    hint: "Quarantine the document, then check how many sessions retrieved it.",
  },
  {
    href: "/agents",
    title: "Agent fleet",
    body: "Running agents, goals, tool grants, egress, and kill switches. Agency is the blast radius: an injection only matters when the model can act.",
    hint: "Terminate the session first, then revoke the grant and block the destination.",
  },
  {
    href: "/supply-chain",
    title: "Supply chain",
    body: "Model artifacts, datasets, SBOM entries, signatures, and provenance. Verify what was deployed, not only what was requested.",
    hint: "An unsigned artifact or digest mismatch should freeze promotion.",
  },
  {
    href: "/identities",
    title: "Identities & keys",
    body: "People, service accounts, API keys, scopes, and session health. A leaked key is a model-access incident, not just a secret-hygiene ticket.",
    hint: "Block an account to revoke sessions; revoke keys separately to stop model access.",
  },
  {
    href: "/detections",
    title: "Detections",
    body: "Detection rules, coverage by layer, thresholds, enablement, and test benches. Coverage gaps are named here instead of hidden in a dashboard.",
    hint: "Test a rule with a known payload before enabling it on production traffic.",
  },
  {
    href: "/intel",
    title: "Threat intel",
    body: "Actors, indicators, campaigns, and watchlists. Intel is useful only when it changes a block decision or explains a correlation.",
    hint: "Block the indicator only after checking whether it appears in existing cases.",
  },
  {
    href: "/reports",
    title: "Shift report",
    body: "The handover: signal and case metrics, SLA performance, open work, and the actions taken during the shift.",
    hint: "Write the handover before you leave, not from memory the next morning.",
  },
  {
    href: "/settings",
    title: "Settings",
    body: "Feed speed, pause, interval, reset, and console preferences. Change the pace when you want to practise a longer window or a quiet shift.",
    hint: "Reset regenerates the environment from the deterministic seed.",
  },
];

export function Guide({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const stop = STOPS[index];

  useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = document.querySelector(`[data-tour="${stop.href}"]`) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    el.scrollIntoView({ block: "center", inline: "nearest" });
    const id = window.setTimeout(() => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) {
        setRect(null);
        return;
      }
      setRect({ top: r.top - 5, left: r.left - 5, width: r.width + 10, height: r.height + 10 });
    }, 180);
    return () => window.clearTimeout(id);
  }, [open, stop.href]);

  if (!open) return null;
  const last = index === STOPS.length - 1;

  function finish() {
    try {
      localStorage.setItem("vantage.tour.v1", "seen");
    } catch {
      /* storage unavailable */
    }
    onClose();
  }

  const width = 396;
  const cardHeight = cardRef.current?.offsetHeight ?? 300;
  const cardLeft = rect ? Math.min(rect.left + rect.width + 22, window.innerWidth - width - 20) : (window.innerWidth - width) / 2;
  const cardTop = rect
    ? Math.max(72, Math.min(rect.top - 12, window.innerHeight - cardHeight - 24))
    : Math.max(72, window.innerHeight / 2 - cardHeight / 2);

  return (
    <div className="tour-overlay" role="presentation">
      {rect ? (
        <div
          className="tour-spot"
          style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
        />
      ) : (
        <div className="tour-dim" />
      )}

      <div
        ref={cardRef}
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-label="Feature tour"
        style={{ left: cardLeft, top: cardTop, width }}
      >
        <div className="tour-head">
          <div className="row" style={{ gap: 8, alignItems: "center" }}>
            <span className="brand-mark" style={{ width: 21, height: 21 }}>
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 1.5 13.5 3.5v4.2c0 3.2-2.1 5.6-5.5 6.8-3.4-1.2-5.5-3.6-5.5-6.8V3.5L8 1.5Z" />
                <path d="m5.5 8 1.7 1.8 3.4-3.6" />
              </svg>
            </span>
            <span className="mono" style={{ fontSize: 9.5, letterSpacing: "0.13em", color: "var(--dim)" }}>
              FEATURE TOUR
            </span>
          </div>
          <span className="mono" style={{ fontSize: 10, color: "var(--dim)" }}>
            {index + 1} / {STOPS.length}
          </span>
        </div>

        <div className="tour-body">
          <div className="tour-kicker">{stop.href}</div>
          <h2 className="tour-title">{stop.title}</h2>
          <p className="tour-copy">{stop.body}</p>
          <div className="tour-hint"><b>Try it.</b> {stop.hint}</div>
          <div className="tour-progress"><i style={{ width: `${((index + 1) / STOPS.length) * 100}%` }} /></div>
        </div>

        <div className="tour-foot">
          <Link href={stop.href} className="tour-open" onClick={finish}>
            Open this tab →
          </Link>
          <div className="tour-actions">
            <button className="btn btn-sm" onClick={finish}>Skip tour</button>
            {index > 0 && <button className="btn btn-sm" onClick={() => setIndex((i) => i - 1)}>Back</button>}
            <button className="btn btn-sm btn-primary" onClick={() => (last ? finish() : setIndex((i) => i + 1))}>
              {last ? "Finish" : "Next"} →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
