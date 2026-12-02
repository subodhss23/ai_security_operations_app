"use client";

import { Badge, Card, DataTable, Notice, SectionHead } from "@/components/ui";
import { useVantage } from "@/lib/store";
import { fmtCompact, fmtDateTime } from "@/lib/format";

export default function SupplyChainPage() {
  const { state } = useVantage();
  const unsigned = state.sbom.filter((c) => !c.signed).length;
  const vulnerable = state.sbom.filter((c) => c.vulnerabilities.length > 0).length;
  const unknown = state.datasets.filter((d) => d.provenance === "unknown").length;

  return (
    <>
      <Notice tone={unsigned || vulnerable ? "warn" : "ok"}>
        <span><span className="mono">AI BOM · </span>{unsigned} unsigned components, {vulnerable} components with known CVEs and {unknown} dataset{unknown === 1 ? "" : "s"} with unclear provenance. Promotion gates require signature and attestation.</span>
      </Notice>
      <div className="grid g4" style={{ marginBottom: 18 }}>
        <Card title="SBOM components" bodyClass="tight"><div style={{ fontSize: 24, fontWeight: 500 }}>{state.sbom.length}</div><div className="mono dim" style={{ fontSize: 10 }}>tracked in registry</div></Card>
        <Card title="Unsigned" bodyClass="tight"><div style={{ fontSize: 24, fontWeight: 500, color: unsigned ? "var(--high)" : undefined }}>{unsigned}</div><div className="mono dim" style={{ fontSize: 10 }}>attestation missing</div></Card>
        <Card title="Known CVEs" bodyClass="tight"><div style={{ fontSize: 24, fontWeight: 500, color: vulnerable ? "var(--crit)" : undefined }}>{vulnerable}</div><div className="mono dim" style={{ fontSize: 10 }}>components affected</div></Card>
        <Card title="Datasets" bodyClass="tight"><div style={{ fontSize: 24, fontWeight: 500 }}>{state.datasets.length}</div><div className="mono dim" style={{ fontSize: 10 }}>lineage records</div></Card>
      </div>

      <SectionHead title="Software & model bill of materials" note="signed = attested" />
      <DataTable headers={[{ label: "Component" }, { label: "Type" }, { label: "Supplier" }, { label: "License" }, { label: "Vulnerabilities" }, { label: "Signature" }, { label: "Digest" }]}>
        {state.sbom.map((c) => (
          <tr key={c.id}>
            <td><span className="table-title mono">{c.name} <span className="dim">{c.version}</span></span><span className="table-sub">{c.id}</span></td>
            <td><Badge>{c.type}</Badge></td><td>{c.supplier}</td><td className="mono" style={{ fontSize: 10 }}>{c.license}</td>
            <td>{c.vulnerabilities.length ? <Badge tone="critical">{c.vulnerabilities.join(", ")}</Badge> : <span className="dim mono">none</span>}</td>
            <td><Badge tone={c.signed ? "ok" : "critical"}>{c.signed ? "verified" : "missing"}</Badge></td>
            <td className="mono dim" style={{ fontSize: 9.5 }}>{c.hash.slice(0, 18)}…</td>
          </tr>
        ))}
      </DataTable>

      <SectionHead title="Dataset lineage" note="training & retrieval data" />
      <DataTable headers={[{ label: "Dataset" }, { label: "Purpose" }, { label: "Records", right: true }, { label: "Source" }, { label: "Provenance" }, { label: "Drift", right: true }, { label: "Last audit" }]}>
        {state.datasets.map((d) => (
          <tr key={d.id}>
            <td><span className="table-title mono">{d.name}</span><span className="table-sub">{d.id}</span></td>
            <td>{d.purpose}</td><td className="right mono">{fmtCompact(d.records)}</td><td>{d.source}</td>
            <td><Badge tone={d.provenance === "verified" ? "ok" : d.provenance === "third-party" ? "high" : "critical"}>{d.provenance}</Badge></td>
            <td className="right mono">{d.drift.toFixed(3)}</td><td className="mono nowrap">{fmtDateTime(d.lastAudit).slice(0, 10)}</td>
          </tr>
        ))}
      </DataTable>
      <div className="card" style={{ marginTop: 14 }}>
        <div className="card-head"><span className="card-title">Provenance notes</span><span className="card-meta">registry policy</span></div>
        <div className="card-body tight mono" style={{ fontSize: 10.5, color: "var(--muted)", lineHeight: 1.9 }}>
          <div>01 · Every model artifact must carry a Sigstore attestation before staging promotion.</div>
          <div>02 · Third-party datasets are indexed only under tenant-scoped namespaces.</div>
          <div>03 · Unknown provenance datasets are excluded from new training runs and flagged in the SBOM.</div>
          <div>04 · Tool and MCP versions are pinned; silent version bumps trigger a supply chain signal.</div>
        </div>
      </div>
    </>
  );
}
