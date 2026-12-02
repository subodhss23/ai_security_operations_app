import React from "react";

/* Hand-built SVG visualisations. No chart library, no external assets. */

const PAD = 28;

export function RadarChart({ axes, size = 260, color = "var(--acc)" }: {
  axes: { label: string; value: number }[]; size?: number; color?: string;
}) {
  const cx = size / 2, cy = size / 2, r = size / 2 - 40;
  const n = axes.length;
  const point = (i: number, radius: number) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius] as const;
  };
  const poly = (radius: number) => axes.map((_, i) => point(i, radius).join(",")).join(" ");
  const data = axes.map((a, i) => point(i, r * Math.max(0.04, Math.min(1, a.value))).join(",")).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: "100%" }}>
      {[0.25, 0.5, 0.75, 1].map((f) => <polygon key={f} points={poly(r * f)} fill="none" stroke="var(--line)" strokeWidth="1" />)}
      {axes.map((_, i) => {
        const [x, y] = point(i, r);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" strokeWidth="1" />;
      })}
      <polygon points={data} fill={color} fillOpacity="0.13" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
      {axes.map((a, i) => {
        const [x, y] = point(i, r * Math.max(0.04, Math.min(1, a.value)));
        const [lx, ly] = point(i, r + 17);
        return (
          <g key={a.label}>
            <circle cx={x} cy={y} r="2.6" fill={color} />
            <text x={lx} y={ly + 3} textAnchor={lx > cx + 6 ? "start" : lx < cx - 6 ? "end" : "middle"}
              fontSize="9" fontFamily="var(--mono)" fill="var(--dim)">{a.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function AreaChart({ series, labels, height = 190, width = 720 }: {
  series: { label: string; color: string; values: number[] }[]; labels?: string[]; height?: number; width?: number;
}) {
  const n = series[0]?.values.length ?? 0;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const x = (i: number) => PAD + (i / Math.max(n - 1, 1)) * (width - PAD * 2);
  const y = (v: number) => height - PAD - (v / max) * (height - PAD * 1.5);
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ height }}>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line x1={PAD} x2={width - PAD} y1={y(max * f)} y2={y(max * f)} stroke="var(--line)" strokeWidth="1" />
          <text x="0" y={y(max * f) + 3} fontSize="9" fontFamily="var(--mono)" fill="var(--dim)">{Math.round(max * f)}</text>
        </g>
      ))}
      {series.map((s) => {
        const pts = s.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
        return (
          <g key={s.label}>
            <polygon points={`${PAD},${height - PAD} ${pts} ${width - PAD},${height - PAD}`} fill={s.color} fillOpacity="0.08" />
            <polyline points={pts} fill="none" stroke={s.color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
            {s.values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="1.9" fill={s.color}><title>{`${s.label} · ${labels?.[i] ?? i}: ${v}`}</title></circle>)}
          </g>
        );
      })}
      {labels?.map((l, i) => i % Math.max(1, Math.floor(labels.length / 6)) === 0 &&
        <text key={i} x={x(i)} y={height - 8} textAnchor="middle" fontSize="9" fontFamily="var(--mono)" fill="var(--dim)">{l}</text>)}
    </svg>
  );
}

export function FlowDiagram({ nodes, volumes, height = 250 }: {
  nodes: string[]; volumes: number[]; height?: number;
}) {
  const width = Math.max(760, nodes.length * 96);
  const max = Math.max(1, ...volumes);
  const gap = (width - 90) / Math.max(nodes.length - 1, 1);
  const nodeH = (v: number) => 26 + (v / max) * 78;
  const cx = (i: number) => 45 + i * gap;
  const cy = (i: number) => height / 2 - nodeH(volumes[i]) / 2;
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} style={{ height, minWidth: width }}>
      {nodes.slice(0, -1).map((_, i) => {
        const fromH = nodeH(volumes[i]), toH = nodeH(volumes[i + 1]);
        const y1 = height / 2 - fromH / 2, y2 = height / 2 - toH / 2;
        const x1 = cx(i) + 9, x2 = cx(i + 1) - 9;
        const w = Math.max(1, Math.min(fromH, toH) / 22);
        return (
          <path key={i}
            d={`M${x1},${y1 + fromH * 0.28} C${x1 + gap * 0.45},${y1 + fromH * 0.28} ${x2 - gap * 0.45},${y2 + toH * 0.28} ${x2},${y2 + toH * 0.28}`}
            fill="none" stroke="var(--acc-dim)" strokeWidth={w} strokeOpacity="0.32" />
        );
      })}
      {nodes.map((label, i) => (
        <g key={label}>
          <rect x={cx(i) - 9} y={cy(i)} width="18" height={nodeH(volumes[i])} rx="3"
            fill="var(--panel-3)" stroke="var(--line-2)" />
          <rect x={cx(i) - 9} y={cy(i)} width="18" height={Math.max(3, nodeH(volumes[i]) * (volumes[i] / max))} rx="3"
            fill="var(--acc)" fillOpacity="0.45" />
          <text x={cx(i)} y={height - 14} textAnchor="middle" fontSize="9.5" fontFamily="var(--mono)" fill="var(--muted)">{label}</text>
          <text x={cx(i)} y={cy(i) - 7} textAnchor="middle" fontSize="9" fontFamily="var(--mono)" fill="var(--dim)">{volumes[i]}</text>
          <title>{`${label}: ${volumes[i]} signals + events`}</title>
        </g>
      ))}
    </svg>
  );
}

const GROUP_COLORS = ["var(--acc)", "var(--crit)", "var(--high)", "var(--low)", "var(--info)", "var(--ok)"];

export function GraphNetwork({ nodes, edges, width = 760, height = 320, onNodeClick }: {
  nodes: { id: string; label: string; group: number; x: number; y: number }[];
  edges: { from: string; to: string; label?: string }[];
  width?: number; height?: number; onNodeClick?: (id: string) => void;
}) {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} style={{ height, width: "100%" }}>
      {edges.map((e, i) => {
        const a = byId[e.from], b = byId[e.to];
        if (!a || !b) return null;
        return (
          <g key={i}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--line-3)" strokeWidth="1.4" strokeDasharray="3 3" />
            {e.label && <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 5} textAnchor="middle" fontSize="8" fontFamily="var(--mono)" fill="var(--dim)">{e.label}</text>}
          </g>
        );
      })}
      {nodes.map((n) => (
        <g key={n.id} onClick={() => onNodeClick?.(n.id)} style={{ cursor: onNodeClick ? "pointer" : "default" }}>
          <circle cx={n.x} cy={n.y} r="16" fill="var(--panel)" stroke={GROUP_COLORS[n.group % GROUP_COLORS.length]} strokeWidth="1.6" />
          <circle cx={n.x} cy={n.y} r="4" fill={GROUP_COLORS[n.group % GROUP_COLORS.length]} />
          <text x={n.x} y={n.y + 28} textAnchor="middle" fontSize="9" fontFamily="var(--mono)" fill="var(--muted)">{n.label}</text>
          <title>{n.id} · {n.label}</title>
        </g>
      ))}
    </svg>
  );
}

export function ScatterPlot({ points, xLabel, yLabel, width = 620, height = 240 }: {
  points: { x: number; y: number; label: string; color: string }[];
  xLabel: string; yLabel: string; width?: number; height?: number;
}) {
  const px = (v: number) => PAD + v * (width - PAD * 2);
  const py = (v: number) => height - PAD - v * (height - PAD * 2);
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} style={{ height }}>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line x1={PAD} x2={width - PAD} y1={py(f)} y2={py(f)} stroke="var(--line)" />
          <line x1={px(f)} x2={px(f)} y1={PAD} y2={height - PAD} stroke="var(--line)" />
          <text x="0" y={py(f) + 3} fontSize="9" fontFamily="var(--mono)" fill="var(--dim)">{f.toFixed(2)}</text>
          <text x={px(f)} y={height - 8} textAnchor="middle" fontSize="9" fontFamily="var(--mono)" fill="var(--dim)">{f.toFixed(2)}</text>
        </g>
      ))}
      {points.map((p, i) => (
        <circle key={i} cx={px(Math.max(0, Math.min(1, p.x)))} cy={py(Math.max(0, Math.min(1, p.y)))} r="3.4"
          fill={p.color} fillOpacity="0.82" stroke="var(--bg)" strokeWidth="1">
          <title>{`${p.label} · ${xLabel} ${p.x.toFixed(2)} / ${yLabel} ${p.y.toFixed(2)}`}</title>
        </circle>
      ))}
      <text x={width - PAD} y={height - 8} textAnchor="end" fontSize="9" fontFamily="var(--mono)" fill="var(--dim)">{xLabel}</text>
      <text x={PAD} y="12" fontSize="9" fontFamily="var(--mono)" fill="var(--dim)">{yLabel}</text>
    </svg>
  );
}

export function Gauge({ value, label, size = 132, color = "var(--acc)" }: {
  value: number; label: string; size?: number; color?: string;
}) {
  const r = size / 2 - 12;
  const arc = `M ${size / 2 - r} ${size / 2} A ${r} ${r} 0 0 1 ${size / 2 + r} ${size / 2}`;
  return (
    <svg width={size} height={size / 2 + 24} viewBox={`0 0 ${size} ${size / 2 + 24}`}>
      <path d={arc} fill="none" stroke="var(--panel-3)" strokeWidth="9" strokeLinecap="round" pathLength={100} />
      <path d={arc} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" pathLength={100}
        strokeDasharray={`${Math.max(0.5, Math.min(100, value * 100))} 100`} />
      <text x={size / 2} y={size / 2 - 4} textAnchor="middle" fontSize="22" fontWeight="500" fontFamily="var(--mono)" fill="var(--ink)">
        {Math.round(value * 100)}
      </text>
      <text x={size / 2} y={size / 2 + 14} textAnchor="middle" fontSize="9" letterSpacing="1.2" fontFamily="var(--mono)" fill="var(--dim)">{label}</text>
    </svg>
  );
}

export function Histogram({ values, labels, height = 150, color = "var(--low)" }: {
  values: number[]; labels?: string[]; height?: number; color?: string;
}) {
  const max = Math.max(1, ...values);
  const width = Math.max(420, values.length * 26);
  const bw = (width - PAD * 2) / values.length;
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ height }}>
      {[0, 0.5, 1].map((f) => <line key={f} x1={PAD} x2={width - PAD} y1={height - PAD - f * (height - PAD * 2)} y2={height - PAD - f * (height - PAD * 2)} stroke="var(--line)" />)}
      {values.map((v, i) => {
        const h = (v / max) * (height - PAD * 2);
        return (
          <g key={i}>
            <rect x={PAD + i * bw + 2} y={height - PAD - h} width={Math.max(2, bw - 5)} height={Math.max(0.8, h)} rx="2" fill={color} fillOpacity="0.75">
              <title>{`${labels?.[i] ?? i}: ${v}`}</title>
            </rect>
            {labels?.[i] && <text x={PAD + i * bw + bw / 2} y={height - 8} textAnchor="middle" fontSize="8.5" fontFamily="var(--mono)" fill="var(--dim)">{labels[i]}</text>}
          </g>
        );
      })}
    </svg>
  );
}

interface Rect { x: number; y: number; w: number; h: number; item: { label: string; value: number; color: string } }

function treemap(items: { label: string; value: number; color: string }[], x: number, y: number, w: number, h: number): Rect[] {
  if (items.length === 0) return [];
  if (items.length === 1) return [{ x, y, w, h, item: items[0] }];
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  let split = 1;
  let best = Infinity;
  for (let i = 1; i < items.length; i++) {
    const a = items.slice(0, i).reduce((s, x2) => s + x2.value, 0);
    const diff = Math.abs(a / total - 0.5);
    if (diff < best) { best = diff; split = i; }
  }
  const a = items.slice(0, split), b = items.slice(split);
  const ra = a.reduce((s, i) => s + i.value, 0) / total;
  if (w >= h) return [...treemap(a, x, y, w * ra, h), ...treemap(b, x + w * ra, y, w * (1 - ra), h)];
  return [...treemap(a, x, y, w, h * ra), ...treemap(b, x, y + h * ra, w, h * (1 - ra))];
}

export function Treemap({ items, width = 620, height = 260 }: {
  items: { label: string; value: number; color: string }[]; width?: number; height?: number;
}) {
  const rects = treemap([...items].sort((a, b) => b.value - a.value), 2, 2, width - 4, height - 4);
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} style={{ height }}>
      {rects.map((r, i) => (
        <g key={i}>
          <rect x={r.x} y={r.y} width={Math.max(0, r.w - 2)} height={Math.max(0, r.h - 2)} rx="3"
            fill={r.item.color} fillOpacity="0.20" stroke={r.item.color} strokeOpacity="0.5" />
          {r.w > 56 && r.h > 28 && <text x={r.x + 8} y={r.y + 16} fontSize="9.5" fontFamily="var(--mono)" fill="var(--ink)">{r.item.label}</text>}
          {r.w > 56 && r.h > 44 && <text x={r.x + 8} y={r.y + 30} fontSize="10" fontFamily="var(--mono)" fill="var(--muted)">{r.item.value}</text>}
          <title>{`${r.item.label}: ${r.item.value}`}</title>
        </g>
      ))}
    </svg>
  );
}
