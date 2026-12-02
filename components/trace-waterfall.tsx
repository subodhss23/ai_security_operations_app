"use client";

import { useState } from "react";
import { CodeBlock, KeyValue } from "./ui";
import { fmtNum } from "@/lib/format";
import type { Span, Trace } from "@/lib/types";

export function TraceWaterfall({ trace, showDetail = true }: { trace: Trace; showDetail?: boolean }) {
  const [selected, setSelected] = useState<Span | null>(null);
  const total = Math.max(trace.latencyMs, 1);
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div className="waterfall">
        {trace.spans.map((s) => (
          <button key={s.id} className="wf-row" style={{ background: "transparent", border: 0, borderBottom: "1px solid var(--line)", textAlign: "left", cursor: "pointer", width: "100%" }}
            onClick={() => setSelected(s)}>
            <span className="wf-name"><span className="layer-tag">{s.layer.slice(0, 4).toUpperCase()}</span> {s.name}</span>
            <span className="wf-track">
              <span className={`wf-bar ${s.status}`} style={{ left: `${(s.startMs / total) * 100}%`, width: `${Math.max(1.2, (s.durationMs / total) * 100)}%` }} />
            </span>
            <span className="wf-dur">{s.durationMs}ms</span>
          </button>
        ))}
      </div>
      {showDetail && selected && (
        <div className="card">
          <div className="card-head"><span className="card-title">Span · {selected.name}</span><span className="card-meta">{selected.layer} / {selected.status}</span></div>
          <div className="card-body tight">
            <KeyValue compact items={[
              ["span id", <span className="mono">{selected.id}</span>],
              ["start", `${selected.startMs} ms`],
              ["duration", `${selected.durationMs} ms`],
              ["detail", selected.detail || "—"],
              ["annotation", selected.annotation ?? "—"],
            ]} />
            {(selected.input || selected.output) && (
              <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
                {selected.input && <CodeBlock title="span.input" tag="untrusted">{redact(selected.input)}</CodeBlock>}
                {selected.output && <CodeBlock title="span.output">{redact(selected.output)}</CodeBlock>}
              </div>
            )}
          </div>
        </div>
      )}
      <div className="mono dim" style={{ fontSize: 10 }}>Select a span to inspect its payload. Inputs are treated as untrusted and redacted before display.</div>
    </div>
  );
}

function redact(text: string): React.ReactNode {
  return text.split(/(@[\w.-]+\.\w+|sk-[A-Za-z0-9]{4,})/g).map((part, i) =>
    /^(@|sk-)/.test(part) ? <span key={i} className="redacted" title="Redacted by output DLP">████████</span> : <span key={i}>{part}</span>
  );
}

export function TraceSummary({ trace }: { trace: Trace }) {
  return (
    <KeyValue compact items={[
      ["request", <span className="mono">{trace.id}</span>],
      ["session", <span className="mono">{trace.sessionId}</span>],
      ["user", trace.user],
      ["surface", trace.surface],
      ["tenant", trace.tenant],
      ["region", <span className="mono">{trace.region}</span>],
      ["model", <span className="mono">{trace.model}</span>],
      ["verdict", <span className={`badge ${trace.verdict === "blocked" ? "critical" : trace.verdict === "flagged" ? "high" : trace.verdict === "sanitized" ? "medium" : "ok"}`}>{trace.verdict}</span>],
      ["tokens", `${fmtNum(trace.inputTokens)} in / ${fmtNum(trace.outputTokens)} out`],
      ["latency", `${fmtNum(trace.latencyMs)} ms`],
      ["risk", `${trace.risk}/100`],
    ]} />
  );
}
