"use client";

import { useState } from "react";
import { Badge, Card, CodeBlock, DataTable, Meter, Notice, SectionHead } from "@/components/ui";
import { useVantage } from "@/lib/store";
import { fmtCompact, fmtDateTime } from "@/lib/format";
import type { Collection } from "@/lib/types";

export default function RagPage() {
  const { state, dispatch } = useVantage();
  const [selected, setSelected] = useState<string>(state.collections[0]?.id ?? "");
  const col = state.collections.find((c) => c.id === selected) ?? state.collections[0];
  const risky = state.collections.filter((c) => c.poisonScore > 0.5);

  return (
    <>
      <Notice tone={risky.length ? "crit" : "ok"}>
        <span><span className="mono">RETRIEVAL POLICY · </span>{risky.length} collection{risky.length === 1 ? "" : "s"} exceed the poisoning threshold. ACL pre-filter must run before vector search on every path, including fallbacks.</span>
      </Notice>
      <SectionHead title="Knowledge & memory collections" note={`${state.collections.length} indexes`} />
      <div className="split">
        <DataTable headers={[{ label: "Collection" }, { label: "Scope" }, { label: "Docs", right: true }, { label: "Vectors", right: true }, { label: "Embedding" }, { label: "Poison", right: true }, { label: "Quarantined", right: true }]}>
          {state.collections.map((c) => (
            <tr key={c.id} className={`clickable ${selected === c.id ? "selected" : ""}`} onClick={() => setSelected(c.id)}>
              <td><span className="table-title mono">{c.name}</span><span className="table-sub">{c.id} · index {c.index}</span></td>
              <td><Badge>{c.scope}</Badge></td>
              <td className="right mono">{fmtCompact(c.docs)}</td>
              <td className="right mono">{fmtCompact(c.vectors)}</td>
              <td className="mono" style={{ fontSize: 10 }}>{c.embedding}</td>
              <td className="right mono" style={{ color: c.poisonScore > 0.5 ? "var(--crit)" : undefined }}>{c.poisonScore.toFixed(2)}</td>
              <td className="right mono">{c.quarantined}</td>
            </tr>
          ))}
        </DataTable>

        {col && <div className="stack">
          <Card title={col.name} meta={col.id}>
            <Meter label="poison score" value={col.poisonScore} tone={col.poisonScore > 0.5 ? "bad" : "acc"} />
            <div style={{ marginTop: 14 }}>
              <Badge tone="acc">{col.scope}</Badge> <Badge>{col.index}</Badge> <Badge>{col.embedding}</Badge>
            </div>
            <p style={{ color: "var(--muted)", fontSize: 12.5, marginTop: 12 }}>{col.notes}</p>
            <button className="btn btn-sm btn-danger" style={{ marginTop: 12 }} onClick={() => dispatch({ type: "QUARANTINE_COLLECTION", id: col.id })}>
              Quarantine one document
            </button>
            <div className="mono dim" style={{ fontSize: 10, marginTop: 8 }}>{col.quarantined} documents currently quarantined</div>
          </Card>
          <Card title="Collection record" bodyClass="tight">
            <div className="mono" style={{ fontSize: 10, color: "var(--dim)", lineHeight: 1.9 }}>
              <div>owner {col.owner}</div><div>updated {fmtDateTime(col.updatedAt)}</div>
              <div>docs {fmtCompact(col.docs)} · vectors {fmtCompact(col.vectors)}</div>
            </div>
          </Card>
        </div>}
      </div>

      <SectionHead title="Retrieval control surface" note="policy as code" />
      <div className="grid g2">
        <Card title="ACL pre-filter" meta="required on all paths">
          <CodeBlock title="retrieval.policy" tag="enforced">{`filter = namespace(session.tenant_id)\nassert retrieved.all(doc.tenant_id == session.tenant_id)\nassert acl_filter_applied == true\n\non fallback: reuse primary filter  // never skip`}</CodeBlock>
        </Card>
        <Card title="Memory write policy" meta="instruction-shaped content">
          <CodeBlock title="memory.policy" tag="review">{`if memory.op == WRITE:\n    require provenance\n    if classifier(instruction_shaped, content) > 0.8:\n        require user_confirmation\n        require source_namespace`}</CodeBlock>
        </Card>
      </div>
    </>
  );
}
