"use client";

import { useState } from "react";
import { Badge, Card, CodeBlock, SectionHead } from "@/components/ui";
import { TECHNIQUES } from "@/lib/taxonomy";
import { useVantage } from "@/lib/store";
import { fmtDateTime } from "@/lib/format";

export default function IntelPage() {
  const { state } = useVantage();
  const [family, setFamily] = useState("all");
  const techniques = TECHNIQUES.filter((t) => family === "all" || t.family === family);
  const actors = [
    { name: "GRAVEL LEDGER", origin: "Unattributed", focus: "Prompt injection → data exfiltration", confidence: 0.78, last: "2026-11-26" },
    { name: "PAPERKITE", origin: "Financially motivated", focus: "Tool misuse in enterprise agents", confidence: 0.64, last: "2026-11-22" },
    { name: "NULL CANARY", origin: "Research collective", focus: "System prompt reconstruction", confidence: 0.71, last: "2026-11-19" },
    { name: "SLOW MIRROR", origin: "Unattributed", focus: "RAG poisoning and memory writes", confidence: 0.52, last: "2026-11-14" },
    { name: "COBALT TIDE", origin: "State-adjacent", focus: "Credential theft from inference logs", confidence: 0.81, last: "2026-11-27" },
    { name: "GLASS MOTH", origin: "Financially motivated", focus: "MCP supply-chain impersonation", confidence: 0.69, last: "2026-11-25" },
    { name: "SILENT LEDGER", origin: "Insider-enabled", focus: "Agent-assisted data export", confidence: 0.74, last: "2026-11-24" },
    { name: "PALE HORSE", origin: "Unattributed", focus: "Model extraction via eval endpoints", confidence: 0.58, last: "2026-11-21" },
    { name: "EMBER CIRCUIT", origin: "Research collective", focus: "Guardrail evasion through translation", confidence: 0.66, last: "2026-11-18" },
    { name: "TIDAL FOX", origin: "Financially motivated", focus: "Tool-call fraud and refund abuse", confidence: 0.61, last: "2026-11-16" },
    { name: "IRON MERCY", origin: "State-adjacent", focus: "Long-dwell retrieval poisoning", confidence: 0.77, last: "2026-11-12" },
    { name: "QUIET ORCHARD", origin: "Insider-enabled", focus: "Prompt-based policy bypass", confidence: 0.49, last: "2026-11-09" },
  ];
  const iocs = state.alerts.slice(0, 16).map((a, i) => ({
    value: i % 3 === 0 ? `https://ingest-${i + 1}.relay.example.net/collect` : i % 3 === 1 ? `198.51.100.${20 + i}` : `sha256:${a.id.toLowerCase().replace(/-/g, "")}`,
    kind: i % 3 === 0 ? "domain" : i % 3 === 1 ? "ip" : "hash",
    context: a.technique,
    seen: fmtDateTime(a.createdAt).slice(0, 10),
  }));

  return (
    <>
      <SectionHead title="Adversary technique library" note={`${TECHNIQUES.length} techniques`} />
      <div className="seg" style={{ marginBottom: 14 }}>
        {["all", "OWASP LLM", "OWASP ASI", "ATLAS"].map((f) => <button key={f} className={`seg-btn ${family === f ? "active" : ""}`} onClick={() => setFamily(f)}>{f}</button>)}
      </div>
      <div className="grid g2">
        {techniques.map((t) => {
          const signals = state.alerts.filter((a) => a.technique === t.id).length;
          return (
            <Card key={t.id} title={`${t.id} · ${t.name}`} meta={t.family}>
              <p style={{ color: "var(--muted)", fontSize: 12.5, margin: 0 }}>{t.description}</p>
              <div className="drawer-section-title" style={{ marginTop: 14 }}>Example</div>
              <p style={{ color: "var(--muted)", fontSize: 11.5, margin: 0 }}>{t.example}</p>
              <div className="drawer-section-title" style={{ marginTop: 14 }}>Mitigation</div>
              <p style={{ color: "var(--muted)", fontSize: 11.5, margin: 0 }}>{t.mitigation}</p>
              <div className="row" style={{ marginTop: 14, flexWrap: "wrap", gap: 6 }}>
                <Badge tone={signals ? "high" : ""}>{signals} signals</Badge>
                <Badge>{t.layer}</Badge>
                {t.mappings.map((m) => <Badge key={m}>{m}</Badge>)}
              </div>
            </Card>
          );
        })}
      </div>

      <SectionHead title="Actors & campaigns" note="internal tracking" />
      <div className="grid g4">
        {actors.map((a) => (
          <Card key={a.name} title={a.name} meta={`confidence ${a.confidence.toFixed(2)}`}>
            <div className="mono" style={{ fontSize: 10, color: "var(--dim)", lineHeight: 1.9 }}>
              <div>origin {a.origin}</div><div>focus {a.focus}</div><div>last seen {a.last}</div>
            </div>
          </Card>
        ))}
      </div>

      <SectionHead title="Indicators observed this shift" note={`${iocs.length} iocs`} />
      <Card title="IOC register" meta="read-only" bodyClass="tight">
        <div className="mini-list">
          {iocs.map((i, idx) => (
            <div className="mini-row" key={idx}><Badge>{i.kind}</Badge><span className="grow mono" style={{ fontSize: 10.5 }}>{i.value}</span>
              <Badge>{i.context}</Badge><span className="mono dim" style={{ fontSize: 10 }}>{i.seen}</span></div>
          ))}
        </div>
      </Card>
      <div style={{ marginTop: 14 }}>
        <CodeBlock title="atlas.mapping" tag="reference">{`T001 Prompt Injection      → LLM01:2026\nT005 Exfiltration          → LLM02:2026, LLM08:2026\nT008 RAG exploitation      → LLM09:2026\nT009 Tool abuse            → ASI02:2026\nT012 Supply chain          → LLM04:2026, ASI04:2026`}</CodeBlock>
      </div>
    </>
  );
}
