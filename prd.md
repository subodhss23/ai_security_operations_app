# Vantage — Product Requirements

**Document type:** PRD
**Version:** 1.0
**Status:** approved for build
**Owner:** Security Engineering / Product
**Fictional organisation:** Meridian AI (frontier research lab)

---

## 0. Product promise

> Give one security analyst a credible, living view of a production AI stack — and every action they need to investigate and contain a signal — without needing a real model deployment behind it.

Vantage is a **pure operations console**. It is not a course: there are no lessons, missions, XP, scores or completion certificates. The analyst becomes a security analyst by signing into a role, then doing the work.

## 1. Users

| Persona | Needs from Vantage |
|---|---|
| **AI Security Analyst (primary)** | A single triage queue across all layers, enough evidence to make a disposition, and response actions that are auditable |
| **Trust & Safety Analyst** | Prompt/classifier signals, jailbreak traces, system-prompt leakage, customer-facing surfaces, redaction views |
| **Model Security Engineer** | Model versions, drift/eval metrics, guardrail coverage, supply-chain provenance |
| **Agent Security Engineer** | Agent runs, goal hijack, tool misuse, MCP permissions, inter-agent traffic, kill switches |
| **Incident Responder** | Cases, attack chain, containment actions, playbooks, evidence and handover notes |
| **Security Lead** | Coverage, SLA, disposition quality, layer risk, shift report, audit trail |

On sign-in the user picks a role. The role changes the default saved view on Alerts and the analyst identity attached to every audit entry; it does not gate features. This keeps the whole console explorable while making the role real in the data.

## 2. Scope

### In scope
- Full multi-layer estate: edge/API gateway, prompt & guardrails, model/runtime, tool calling & MCP, retrieval/vector/memory, agent orchestration, training data & supply chain, identity, infrastructure.
- Live telemetry that creates new events, traces and alerts on a configurable interval.
- Alert triage with dispositions, assignment, notes, escalation and closure.
- Case management with attack chain, linked alerts, response actions, playbooks and evidence.
- Request/trace explorer with span waterfall and redaction.
- Guardrail and detection rule management with a deterministic test harness.
- Inventories and controls for models, tools/MCP, RAG collections, agents, identities/keys, SBOM/datasets.
- Threat-intelligence reference library mapped to OWASP LLM 2025/2026, OWASP Agentic 2026 and MITRE ATLAS-style tactics.
- Append-only audit trail, shift report, settings and command palette.

### Out of scope
- Real LLMs, real prompt execution, real network scanning, real malware or real credentials.
- Multi-user collaboration, backend services, database, authentication against a real IdP.
- Learning curriculum, scoring, gamification.
- Billing, tenant management, marketing surfaces.

## 3. Core workflows

### 3.1 Triage (primary loop)

```
Queue → filter/saved view → open alert → read why-it-fired + request trace
      → pivot to entity (model/tool/agent/key/collection) → decide
      → assign / investigate / close with disposition or escalate to case
      → note → audit entry → next
```

Requirements:
- Saved views: **My queue**, **Unassigned critical**, **SLA at risk**, **New this shift**, **All signals**.
- Facets: severity, status, layer, technique, source, assignee, surface, tenant, time range.
- Table shows: id, title, severity, confidence, layer, technique, subject, age, SLA, status, assignee.
- Alert drawer shows: detection logic, triggering request excerpt, span waterfall summary, linked entities, related alerts, notes, and actions.
- Closing without a disposition is blocked; closing a malicious/suspicious signal as benign is allowed but recorded in audit with a `groundTruth` field for honest reporting.
- Bulk actions: assign to me, set investigating, escalate selected to one case, close with disposition.

### 3.2 Investigation

- From any alert, pivot to the underlying request trace; spans show inputs/outputs with redaction markers.
- From a span, pivot to the model, tool, MCP server, collection, agent or identity involved.
- Detections page shows the rule that fired, its logic, threshold, precision and 24h hit history; analysts can tune threshold or disable with a reason recorded in audit.
- Intel page explains the technique with description, example attack, mitigation, and framework mappings.

### 3.3 Incident response

- Escalate one or more alerts into a case, or create one manually.
- Case workbench tabs: Overview, Attack chain, Assets, Alerts, Playbook, Notes, Evidence, Response, Activity.
- Attack chain is an ordered set of steps across layers (e.g. `edge.auth → prompt.guard bypass → tool.scope abuse → rag.exfil → output.filter fail`); each step links to evidence.
- Response actions available with confirmation and audit: revoke API key, disable tool, restrict MCP server, quarantine knowledge document, pause/kill agent, roll back model version, block subject, rotate key.
- Playbooks: run from library; steps advance over time with approval gates; failures are visible and recorded.

### 3.4 Live operations

- Telemetry ticker on dashboard shows new events with timestamps, layer, severity and request id.
- New data appears every 4 seconds by default; pause and 1×/2×/4× speed controls in the topbar; interval editable in Settings.
- Critical alerts raise a single toast; no toast spam.
- Dashboard KPIs, volume chart, heatmap and "needs attention" list recompute from live state.

## 4. Functional requirements by surface

| Surface | Must have |
|---|---|
| Login | Analyst name, role selection, shift selection, enter console; no password, simulation disclaimer |
| Dashboard | 6 KPIs, 24h stacked volume, severity donut, layer×hour heatmap, live feed, needs-attention, top rules |
| Alerts | Saved views, filters, sortable table, multi-select, bulk actions, full alert drawer, note-taking |
| Cases | List with SLA, status filters, create/escalate, full workbench, response actions |
| Traces | Search by request/session/user/model, verdict filter, waterfall, span detail, source pivots, verdict mix and latency visuals |
| Hunt | Composable `field:value` DSL, saved hunts, result histogram, confidence/severity scatter, pivots into signals and requests |
| Prompts | System-prompt register with versions and digest, guardrail rule list, test harness with simulated scores |
| Models | Model cards, version/deployment, guardrail coverage, drift + eval meters, status control |
| Tools | Tool + MCP inventory, permission scopes, call volume, risk, restrict/disable |
| RAG | Collections, document counts, access scope, poison score, quarantine |
| Agents | Fleet, goals, tool grants, permission graph, goal-hijack signals, pause/kill |
| Supply chain | SBOM table, dataset lineage, signatures/attestations, vulnerability list |
| Identities | Human/service/key inventory, scopes, risk, last used, revoke/rotate |
| Detections | Rule table, OWASP/ATLAS coverage matrix, enable/tune/test |
| Playbooks | Library, run history, step progress, approvals, outcomes |
| Intel | Technique cards with mappings, example, mitigation; IOC list; actor profiles |
| Audit | Append-only entries with actor/action/target/time/detail; filters |
| Reports | Shift summary, SLA compliance, disposition mix, layer risk, top techniques |
| Settings | Tick interval, pause, speed, seed reset, analyst identity, simulation disclaimer |

## 5. Data requirements

- At first load, seed **140–220 alerts**, **80–140 request traces**, **12–20 cases**, **40–60 detection rules**, **8–12 models**, **20–30 tools**, **5–8 MCP servers**, **10–16 collections**, **12–20 agents**, **30–50 identities**, **40–70 SBOM components**, **8–14 datasets**, and **300+ audit/events**, all cross-referenced by ids.
- Alert volume over 24 hours must show a believable diurnal curve with a US-hours peak.
- Every alert must map to exactly one layer and one OWASP technique; every trace span to one layer.
- Severity distribution roughly: critical 8%, high 22%, medium 42%, low 20%, info 8%.
- At least 6 curated "headline" alerts tell a coherent multi-layer story (an intrusion that begins with prompt injection, moves through tool misuse and RAG exfiltration, and ends at an agent making an unauthorized call). These appear near the top of the default queue and are linked to a headline case.
- New data on interval must feel varied: no repeated exact message within a short window.

## 6. Non-functional requirements

- First meaningful render < 1s on a local dev server after hydration.
- No runtime network requests. Fonts degrade gracefully offline.
- State persists across refresh; reset restores the original seed.
- Strict TypeScript, no `any` in domain code, no console errors/warnings.
- Keyboard: `⌘K`/`Ctrl+K` palette, `Esc` closes overlays, `J`/`K` move alert selection, `Enter` opens the alert drawer.
- Responsive down to 390px without horizontal page overflow.
- `prefers-reduced-motion` respected.

## 7. Acceptance criteria

1. A new user can sign in as an analyst and reach a populated dashboard without configuration.
2. Every navigation item renders non-empty, domain-specific content with real-looking identifiers.
3. An analyst can assign, note, close and escalate an alert; each action appears in Audit immediately.
4. Escalation creates or extends a case with the alert linked.
5. Playbook runs progress and produce an outcome visible in the case and in Audit.
6. Pausing the live feed stops new events; resuming continues from the same virtual clock.
7. After refresh, analyst actions and audit entries are intact.
8. Settings → Reset session returns to the seeded state.
9. `npm run typecheck` and `npm run build` pass.

## 8. Release plan

- **v1.0 (this build):** all surfaces listed above, deterministic seed, live telemetry, persistence, audit.
- **v1.1 candidates:** saved custom views, CSV export, richer inter-agent message graph, comparison of two model versions.
- **Explicitly deferred:** backend, multi-user, real IdP, real model evaluation.
