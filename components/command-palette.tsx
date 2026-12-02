"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { useVantage } from "@/lib/store";
import { fmtTime } from "@/lib/format";

interface Item { id: string; label: string; hint: string; group: string; href: string }

const ROUTES: Item[] = [
  { id: "r-dash", label: "Command center", hint: "/dashboard", group: "Navigate", href: "/dashboard" },
  { id: "r-alerts", label: "Alert triage queue", hint: "/alerts", group: "Navigate", href: "/alerts" },
  { id: "r-cases", label: "Cases", hint: "/cases", group: "Navigate", href: "/cases" },
  { id: "r-traces", label: "Request trace explorer", hint: "/traces", group: "Navigate", href: "/traces" },
  { id: "r-hunt", label: "Threat hunt console", hint: "/hunt", group: "Navigate", href: "/hunt" },
  { id: "r-prompts", label: "Prompts & guardrails", hint: "/prompts", group: "Navigate", href: "/prompts" },
  { id: "r-models", label: "Model inventory", hint: "/models", group: "Navigate", href: "/models" },
  { id: "r-tools", label: "Tools & MCP registry", hint: "/tools", group: "Navigate", href: "/tools" },
  { id: "r-rag", label: "Retrieval & memory", hint: "/rag", group: "Navigate", href: "/rag" },
  { id: "r-agents", label: "Agent fleet", hint: "/agents", group: "Navigate", href: "/agents" },
  { id: "r-supply", label: "Supply chain / AI SBOM", hint: "/supply-chain", group: "Navigate", href: "/supply-chain" },
  { id: "r-ident", label: "Identities & keys", hint: "/identities", group: "Navigate", href: "/identities" },
  { id: "r-detect", label: "Detection rules", hint: "/detections", group: "Navigate", href: "/detections" },
  { id: "r-play", label: "Response playbooks", hint: "/playbooks", group: "Navigate", href: "/playbooks" },
  { id: "r-intel", label: "Threat intelligence", hint: "/intel", group: "Navigate", href: "/intel" },
  { id: "r-audit", label: "Audit trail", hint: "/audit", group: "Navigate", href: "/audit" },
  { id: "r-report", label: "Shift report", hint: "/reports", group: "Navigate", href: "/reports" },
  { id: "r-settings", label: "Simulation settings", hint: "/settings", group: "Navigate", href: "/settings" },
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { state } = useVantage();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<Item[]>(() => {
    const dynamic: Item[] = [
      ...state.alerts.slice(0, 24).map((a) => ({ id: a.id, label: a.title, hint: `${a.id} · ${fmtTime(a.createdAt)}`, group: "Signals", href: `/alerts?q=${encodeURIComponent(a.id)}` })),
      ...state.cases.slice(0, 10).map((c) => ({ id: c.id, label: c.title, hint: c.id, group: "Cases", href: `/cases/${c.id}` })),
      ...state.traces.slice(0, 12).map((t) => ({ id: t.id, label: `Request ${t.id}`, hint: `${t.model} · ${fmtTime(t.at)}`, group: "Requests", href: `/traces?q=${encodeURIComponent(t.id)}` })),
      ...state.models.map((m) => ({ id: m.id, label: `${m.name} ${m.version}`, hint: m.id, group: "Models", href: `/models?q=${encodeURIComponent(m.name)}` })),
      ...state.tools.slice(0, 12).map((t) => ({ id: t.id, label: t.name, hint: `${t.kind} · ${t.id}`, group: "Tools", href: `/tools?q=${encodeURIComponent(t.name)}` })),
    ];
    const all = [...ROUTES, ...dynamic];
    if (!query.trim()) return all.slice(0, 24);
    const q = query.toLowerCase();
    return all.filter((i) => `${i.label} ${i.hint} ${i.id} ${i.group}`.toLowerCase().includes(q)).slice(0, 28);
  }, [query, state.alerts, state.cases, state.traces, state.models, state.tools]);

  useEffect(() => { setCursor(0); }, [query]);
  useEffect(() => { if (open) { setQuery(""); setCursor(0); setTimeout(() => inputRef.current?.focus(), 10); } }, [open]);
  useEffect(() => { if (!open) return; const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", fn); return () => window.removeEventListener("keydown", fn); }, [open, onClose]);

  if (!open) return null;

  function go(item: Item) { router.push(item.href); onClose(); }
  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, items.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
    if (e.key === "Enter" && items[cursor]) { e.preventDefault(); go(items[cursor]); }
  }

  let lastGroup = "";
  return (
    <div className="palette-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette" onKeyDown={onKey}>
        <div style={{ position: "relative" }}>
          <span className="palette-icon"><Icon name="search" size={16} /></span>
          <input ref={inputRef} className="palette-input" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search surfaces, signals, cases, requests, models…" />
        </div>
        <div className="palette-list">
          {items.length === 0 && <div className="empty-note" style={{ padding: 24, textAlign: "center" }}>No matches in this session.</div>}
          {items.map((item, i) => {
            const showGroup = item.group !== lastGroup;
            lastGroup = item.group;
            return (
              <React.Fragment key={`${item.group}-${item.id}`}>
                {showGroup && <div className="palette-group">{item.group}</div>}
                <div className={`palette-item ${i === cursor ? "active" : ""}`}
                  onMouseEnter={() => setCursor(i)} onClick={() => go(item)}>
                  <Icon name={item.group === "Navigate" ? "arrow" : item.group === "Cases" ? "folder" : item.group === "Signals" ? "alert" : "cube"} size={13} />
                  <span className="pi-label">{item.label}</span>
                  <span className="pi-hint">{item.hint}</span>
                </div>
              </React.Fragment>
            );
          })}
        </div>
        <div className="palette-foot"><span>↑↓ navigate</span><span>↵ open</span><span>esc close</span></div>
      </div>
    </div>
  );
}
