import React from "react";
import { Icon, type IconName } from "./icons";
import type { Severity } from "@/lib/types";

export function PageHead({ eyebrow, title, sub, actions }: {
  eyebrow?: string; title: string; sub?: string; actions?: React.ReactNode;
}) {
  return (
    <header className="page-head">
      <div className="page-head-text">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function Card({ title, meta, children, foot, className = "", bodyClass = "" }: {
  title?: string; meta?: string; children: React.ReactNode; foot?: React.ReactNode;
  className?: string; bodyClass?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || meta) && (
        <div className="card-head">
          <span className="card-title">{title}</span>
          {meta && <span className="card-meta">{meta}</span>}
        </div>
      )}
      <div className={`card-body ${bodyClass}`}>{children}</div>
      {foot && <div className="card-foot">{foot}</div>}
    </section>
  );
}

export function Metric({ label, value, note, tone, spark }: {
  label: string; value: React.ReactNode; note?: React.ReactNode;
  tone?: "crit" | "ok" | "acc"; spark?: number[];
}) {
  return (
    <div className={`card metric ${tone ?? ""}`}>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-note">
        <span>{note}</span>
        {spark && <Sparkline values={spark} width={58} height={16} />}
      </div>
    </div>
  );
}

export function Sparkline({ values, width = 58, height = 16, color = "var(--acc)" }: {
  values: number[]; width?: number; height?: number; color?: string;
}) {
  if (!values.length) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const pts = values.map((v, i) => {
    const x = (i / Math.max(values.length - 1, 1)) * width;
    const y = height - 2 - ((v - min) / Math.max(max - min, 1)) * (height - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function SeverityBadge({ severity, label }: { severity: Severity; label?: string }) {
  return <span className={`badge ${severity}`}>{label ?? severity}</span>;
}

export function Badge({ children, tone = "", className = "" }: {
  children: React.ReactNode; tone?: string; className?: string;
}) {
  return <span className={`badge ${tone} ${className}`}>{children}</span>;
}

export function StatusDot({ state }: { state: "ok" | "warn" | "bad" | "off" }) {
  return <span className={`status-dot ${state}`} />;
}

export function Meter({ value, tone = "acc", label }: { value: number; tone?: string; label?: string }) {
  const pct = Math.max(0, Math.min(100, value * 100));
  return (
    <div className="meter-row">
      {label && <span style={{ width: 92, flex: "0 0 auto" }}>{label}</span>}
      <div className={`meter ${tone}`}><i style={{ width: `${pct}%` }} /></div>
      <span style={{ width: 38, textAlign: "right" }}>{pct.toFixed(0)}%</span>
    </div>
  );
}

export function KeyValue({ items, compact = false }: { items: [string, React.ReactNode][]; compact?: boolean }) {
  return (
    <dl className={`kv ${compact ? "compact" : ""}`}>
      {items.map(([k, v], i) => (
        <React.Fragment key={`${k}-${i}`}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

export function CodeBlock({ title, tag, children, maxHeight }: {
  title: string; tag?: string; children: React.ReactNode; maxHeight?: number;
}) {
  return (
    <div className="code-block">
      <div className="code-head">
        <span className="dots"><i /><i /><i /></span>
        <span>{title}</span>
        {tag && <span style={{ marginLeft: "auto", color: "var(--acc)" }}>{tag}</span>}
      </div>
      <div className="code-body" style={maxHeight ? { maxHeight } : undefined}>{children}</div>
    </div>
  );
}

export function Tabs({ tabs, active, onChange }: {
  tabs: { id: string; label: string; count?: number }[]; active: string; onChange: (id: string) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={active === t.id}
          className={`tab ${active === t.id ? "active" : ""}`} onClick={() => onChange(t.id)}>
          {t.label}{t.count !== undefined && <span className="tab-count">({t.count})</span>}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ title, note, action }: { title: string; note: string; action?: React.ReactNode }) {
  return (
    <div className="empty">
      <div className="serif">{title}</div>
      <p>{note}</p>
      {action}
    </div>
  );
}

export function SectionHead({ title, note, action }: { title: string; note?: string; action?: React.ReactNode }) {
  return (
    <div className="section-head">
      <div className="section-title">{title}</div>
      <div className="row" style={{ gap: 12 }}>
        {action}
        {note && <span className="section-note">{note}</span>}
      </div>
    </div>
  );
}

export function IconButton({ icon, label, onClick, active, title }: {
  icon: IconName; label: string; onClick?: () => void; active?: boolean; title?: string;
}) {
  return (
    <button className={`icon-btn ${active ? "on" : ""}`} onClick={onClick} aria-label={label} title={title ?? label}>
      <Icon name={icon} size={14} />
    </button>
  );
}

export function Notice({ tone, children }: { tone?: "warn" | "crit" | "ok"; children: React.ReactNode }) {
  return <div className={`notice ${tone ?? ""}`}>{children}</div>;
}

export function PillRow({ items }: { items: React.ReactNode[] }) {
  return <div className="pill-row">{items.map((x, i) => <React.Fragment key={i}>{x}</React.Fragment>)}</div>;
}

export function StepNum({ children }: { children: React.ReactNode }) {
  return <span className="step-num">{children}</span>;
}

export function DataTable({ headers, children, foot }: {
  headers: { label: string; mono?: boolean; right?: boolean }[];
  children: React.ReactNode; foot?: React.ReactNode;
}) {
  return (
    <div className="card" style={{ overflow: "hidden" }}>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>{headers.map((h, i) => <th key={i} className={`${h.mono ? "mono" : ""} ${h.right ? "right" : ""}`}>{h.label}</th>)}</tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
      {foot && <div className="table-foot">{foot}</div>}
    </div>
  );
}
