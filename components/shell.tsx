"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CommandPalette } from "./command-palette";
import { Guide } from "./guide";
import { ThemeToggle } from "./theme-toggle";
import { Icon, ShieldIcon, type IconName } from "./icons";
import { useVantage } from "@/lib/store";
import { fmtAge, fmtDate, fmtTime } from "@/lib/format";
import type { Severity } from "@/lib/types";

interface NavItem { label: string; href: string; icon: IconName; count?: number; match?: string }
interface NavGroup { label: string; items: NavItem[] }

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, dispatch } = useVantage();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const counts = {
    alerts: state.alerts.filter((a) => a.status === "new").length,
    cases: state.cases.filter((c) => c.status === "open" || c.status === "investigating").length,
    traces: state.traces.length,
    rules: state.rules.filter((r) => !r.enabled).length,
    agents: state.agents.filter((a) => a.status === "running").length,
    keys: state.identities.filter((i) => i.status === "revoked" || i.status === "rotated").length,
    approvals: state.approvals.filter((a) => a.status === "pending").length,
  };

  const groups: NavGroup[] = [
    { label: "01 / Monitor", items: [
      { label: "Command center", href: "/dashboard", icon: "grid" },
      { label: "Alert triage", href: "/alerts", icon: "alert", count: counts.alerts },
      { label: "Request traces", href: "/traces", icon: "activity", count: counts.traces },
      { label: "Threat hunt", href: "/hunt", icon: "radar" },
    ] },
    { label: "02 / Respond", items: [
      { label: "Cases", href: "/cases", icon: "folder", count: counts.cases },
      { label: "Playbooks", href: "/playbooks", icon: "play" },
      { label: "Approvals", href: "/approvals", icon: "check", count: counts.approvals },
      { label: "Audit trail", href: "/audit", icon: "list" },
    ] },
    { label: "03 / Surface", items: [
      { label: "Prompts & guards", href: "/prompts", icon: "terminal" },
      { label: "Models", href: "/models", icon: "cube" },
      { label: "Tools & MCP", href: "/tools", icon: "wrench" },
      { label: "Retrieval & memory", href: "/rag", icon: "database" },
      { label: "Agent fleet", href: "/agents", icon: "network", count: counts.agents },
    ] },
    { label: "04 / Govern", items: [
      { label: "Supply chain", href: "/supply-chain", icon: "box" },
      { label: "Identities & keys", href: "/identities", icon: "key", count: counts.keys },
      { label: "Detections", href: "/detections", icon: "radar", count: counts.rules },
      { label: "Threat intel", href: "/intel", icon: "book" },
    ] },
    { label: "05 / System", items: [
      { label: "Shift report", href: "/reports", icon: "chart" },
      { label: "Settings", href: "/settings", icon: "settings" },
    ] },
  ];

  useEffect(() => {
    if (!state.analyst) return;
    try {
      if (!localStorage.getItem("vantage.tour.v1")) {
        const id = window.setTimeout(() => setGuideOpen(true), 650);
        return () => window.clearTimeout(id);
      }
    } catch {
      /* storage unavailable */
    }
  }, [state.analyst]);

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPaletteOpen((v) => !v); }
      if (e.key === "Escape") { setBellOpen(false); setMobileOpen(false); }
      const target = e.target as HTMLElement;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT");
      if (e.code === "Space" && !typing && !paletteOpen) { e.preventDefault(); dispatch({ type: "TOGGLE_PAUSE" }); }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [dispatch, paletteOpen]);

  const activeLabel = groups.flatMap((g) => g.items).find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))?.label ?? "Console";
  const critical = state.alerts.filter((a) => a.severity === "critical" && a.status === "new").slice(0, 6);

  return (
    <div className="app-shell">
      <aside className={`rail ${mobileOpen ? "open" : ""}`}>
        <div className="rail-brand">
          <div className="brand-row">
            <span className="brand-mark"><ShieldIcon size={15} /></span>
            <span className="brand-name">VANTAGE</span>
          </div>
          <div className="brand-sub">Security operations · v1.0</div>
        </div>
        <div className="rail-org"><strong>Meridian AI</strong>Frontier models · production</div>
        <nav className="rail-nav">
          {groups.map((g) => (
            <div className="nav-group" key={g.label}>
              <div className="nav-group-label">{g.label}</div>
              {g.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link key={item.href} href={item.href} className={`nav-item ${active ? "active" : ""}`}
                    data-tour={item.href}
                    onClick={() => setMobileOpen(false)} title={item.label}>
                    <Icon name={item.icon} size={14} />
                    <span className="nav-label">{item.label}</span>
                    {item.count !== undefined && item.count > 0 && <span className="nav-count">{item.count}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="rail-foot">
          <div className="rail-foot-line"><span>Environment</span><span>production</span></div>
          <div className="rail-foot-line"><span>Region set</span><span>4 active</span></div>
          <div className="rail-foot-line"><span>Simulation</span><span style={{ color: state.paused ? "var(--med)" : "var(--acc)" }}>{state.paused ? "paused" : "live"}</span></div>
        </div>
      </aside>

      <div className="main-area">
        <div className="topbar">
          <button className="icon-btn mobile-menu" onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle navigation"><Icon name="menu" size={15} /></button>
          <div className="crumb"><span>Meridian AI</span><span className="sep">/</span><strong>{activeLabel}</strong></div>
          <div className="topbar-right">
            <span className="chip prod"><span className={state.paused ? "paused-dot" : "live-dot"} />{state.paused ? "PAUSED" : "LIVE"}</span>
            <span className="chip clock">{fmtDate(state.virtualNow)} · {fmtTime(state.virtualNow)}Z</span>
            <button className="icon-btn" title={state.paused ? "Resume feed (Space)" : "Pause feed (Space)"}
              onClick={() => dispatch({ type: "TOGGLE_PAUSE" })}><Icon name={state.paused ? "play" : "pause"} size={13} /></button>
            <button className="icon-btn" title="Simulation speed"
              onClick={() => dispatch({ type: "SET_SPEED", speed: state.speed === 1 ? 2 : state.speed === 2 ? 4 : 1 })}>
              <span className="mono" style={{ fontSize: 10 }}>{state.speed}×</span>
            </button>
            <ThemeToggle />
            <button className="btn btn-sm" title="Feature tour — 19 sections" aria-label="Open feature tour" onClick={() => setGuideOpen(true)} style={{ height: 28 }}>
              Tour
            </button>
            <button className="search-trigger" onClick={() => setPaletteOpen(true)}>
              <Icon name="search" size={13} /> Search <kbd>⌘K</kbd>
            </button>
            <div style={{ position: "relative" }}>
              <button className={`icon-btn ${bellOpen ? "on" : ""}`} aria-label="Notifications"
                onClick={() => setBellOpen((v) => !v)}>
                <Icon name="bell" size={14} />
              </button>
              {bellOpen && (
                <div className="card" style={{ position: "absolute", right: 0, top: 34, width: 330, zIndex: 50, boxShadow: "0 18px 50px rgba(0,0,0,.6)" }}>
                  <div className="card-head"><span className="card-title">Untriaged critical</span><span className="card-meta">{critical.length} of {counts.alerts}</span></div>
                  <div className="card-body tight" style={{ maxHeight: 300, overflowY: "auto" }}>
                    {critical.length === 0 && <div className="empty-note">Queue clear.</div>}
                    {critical.map((a) => (
                      <Link href={`/alerts?q=${encodeURIComponent(a.id)}`} key={a.id} className="mini-row" onClick={() => setBellOpen(false)}>
                        <span className="status-dot bad" />
                        <span className="grow"><span className="truncate" style={{ display: "block" }}>{a.title}</span>
                          <span className="mono">{a.id} · {fmtAge(a.createdAt, state.virtualNow)} ago</span></span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <span className="avatar" title={state.analyst ? `${state.analyst.name} · ${state.analyst.role}` : "Analyst"}>
              {state.analyst?.initials ?? "—"}
            </span>
          </div>
        </div>
        <main className="page">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Guide open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}

export function SeverityLegend() {
  const sevs: Severity[] = ["critical", "high", "medium", "low", "info"];
  return <div className="legend">{sevs.map((s) => <span key={s}><i className={`badge ${s}`} style={{ width: 8, height: 8 }} />{s}</span>)}</div>;
}
