import React from "react";
import type { Layer, Severity } from "@/lib/types";
import { LAYER_IDS } from "@/lib/taxonomy";

const SEV_COLOR: Record<Severity, string> = {
  critical: "var(--crit)", high: "var(--high)", medium: "var(--med)", low: "var(--low)", info: "var(--info)",
};

export const SEVERITY_COLORS = SEV_COLOR;

export function BarStack({ buckets, height = 150 }: {
  buckets: { label: string; values: Record<Severity, number> }[]; height?: number;
}) {
  const order: Severity[] = ["critical", "high", "medium", "low", "info"];
  const totals = buckets.map((b) => order.reduce((s, k) => s + b.values[k], 0));
  const max = Math.max(...totals, 1);
  const width = Math.max(520, buckets.length * 22);
  const bw = (width - 40) / buckets.length;
  const baseline = height - 20;
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ height }}>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <line key={f} className="grid-line" x1="34" x2={width - 4} y1={baseline - f * (height - 30)} y2={baseline - f * (height - 30)} />
      ))}
      {[0, 0.5, 1].map((f) => (
        <text key={f} x="0" y={baseline - f * (height - 30) + 3}>{Math.round(max * f)}</text>
      ))}
      {buckets.map((b, i) => {
        let y = baseline;
        const x = 34 + i * bw;
        return (
          <g key={i}>
            {order.map((sev) => {
              const v = b.values[sev];
              if (!v) return null;
              const h = (v / max) * (height - 30);
              y -= h;
              return <rect key={sev} x={x + 1} y={y} width={Math.max(2, bw - 3)} height={Math.max(0.6, h)} fill={SEV_COLOR[sev]} opacity="0.88" />;
            })}
            {i % 4 === 0 && <text x={x + 1} y={height - 5}>{b.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export function Donut({ data, size = 140, thickness = 15, center, sub }: {
  data: { label: string; value: number; color: string }[]; size?: number; thickness?: number;
  center?: string; sub?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div style={{ position: "relative", width: size, height: size, flex: "0 0 auto" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--panel-3)" strokeWidth={thickness} />
        {data.map((d, i) => {
          const len = (d.value / total) * c;
          const el = (
            <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={d.color}
              strokeWidth={thickness} strokeDasharray={`${Math.max(0, len - 2)} ${c}`}
              strokeDashoffset={-offset} strokeLinecap="butt" />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "grid", placeContent: "center", textAlign: "center" }}>
        <div style={{ fontSize: 20, fontWeight: 500, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>{center ?? total}</div>
        <div className="mono" style={{ fontSize: 9, color: "var(--dim)", letterSpacing: "0.08em", textTransform: "uppercase" }}>{sub ?? "total"}</div>
      </div>
    </div>
  );
}

export function Heatmap({ values, layers = LAYER_IDS }: {
  values: (layer: Layer, bucket: number) => number; layers?: readonly Layer[];
}) {
  const cols = 24;
  const cell = 15;
  const gap = 2;
  const width = 46 + cols * (cell + gap);
  const height = layers.length * (cell + gap) + 16;
  const max = 8;
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", maxWidth: width }}>
      {[0, 6, 12, 18].map((h) => (
        <text key={h} className="heat-label" x={46 + h * (cell + gap)} y="9">{String(h).padStart(2, "0")}</text>
      ))}
      {layers.map((layer, li) => (
        <g key={layer}>
          <text className="heat-label" x="0" y={16 + li * (cell + gap) + 11}>{layer.slice(0, 5).toUpperCase()}</text>
          {Array.from({ length: cols }, (_, c) => {
            const v = Math.min(max, values(layer, c));
            const alpha = v === 0 ? 0 : 0.12 + (v / max) * 0.8;
            return (
              <rect key={c} className="heat-cell" rx="2"
                x={46 + c * (cell + gap)} y={16 + li * (cell + gap)}
                width={cell} height={cell}
                fill={v > 5 ? "var(--crit)" : v > 2 ? "var(--high)" : "var(--acc)"}
                opacity={alpha}
              >
                <title>{`${layer} · ${c}:00 · ${v} signals`}</title>
              </rect>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="legend">
      {items.map((i) => <span key={i.label}><i style={{ background: i.color }} />{i.label}</span>)}
    </div>
  );
}
