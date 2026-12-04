<div align="center">

<img src="docs/screens/dashboard-dark.png" alt="Vantage command center" width="100%" />

# VANTAGE

**AI security operations for the full model stack.**

A local, deterministic analyst console for a fictional frontier lab. Nine layers of visibility, one queue, and a response path that ends in an audit trail.

<br />

<img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-08090B?style=flat-square&logo=nextdotjs&logoColor=white" />
<img alt="React" src="https://img.shields.io/badge/React-19-08090B?style=flat-square&logo=react&logoColor=61DAFB" />
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-08090B?style=flat-square&logo=typescript&logoColor=3178C6" />
<img alt="Local-first" src="https://img.shields.io/badge/local--first-no%20backend-C8F24A?style=flat-square&labelColor=08090B" />

</div>

<div align="center"><sub><b>Command center.</b> Live telemetry, composite risk, layer posture, request flow, and the attention queue.</sub></div>

---

## What is Vantage

Vantage is a working security console for an AI lab. It models the surfaces a blue team actually owns: edge traffic, authorization, prompt guardrails, retrieval, model runtime, tool and MCP grants, agent orchestration, data provenance, and identity.

The console is built for practice and demonstration, not for connecting to production. Every tenant, model, key, prompt, and event is synthetic; nothing leaves the browser.

**New in this version**

- **Light and dark themes** — topbar toggle, persisted locally, with a full token set for both modes.
- **Feature tour** — a 19-section walkthrough, one section per tab, appears on first entry. Each stop highlights the tab in the rail and explains what it is for; reopen any time from the **Tour** button in the topbar.
- **Live command center** — the feed ticks every four seconds; pause, change speed, or inspect the generated telemetry in Settings.
- **Nine-layer visibility** — from edge request to agent tool call, with correlated traces and cases.
- **15-row pagination** — every long table shows at most 15 rows, with a range label, numbered pages, and `<` / `>` controls.
- **Dual-control approvals** — destructive actions wait in an approval queue for a second analyst.
- **Evidence packs** — every case can export a JSON manifest with a SHA-256 integrity hash.
- **Analyst workload** — owner load, open tasks, SLA breaches and an assignment desk for unassigned high/critical signals.

---

## Quick start

```bash
cd /Users/letmein/Desktop/deepseek_workspace/ai_app_security_hy4_flash
npm install
npm run dev
```

Open **http://localhost:3012**. Sign in with any name, choose a role, and enter the console. The feature tour opens automatically; use **Skip tour** or the **Tour** button to revisit it later.

```bash
npm run build     # production build
npm run start     # serve on 3012
npm run typecheck
```

The app has no backend, no API keys, and no runtime network calls. State persists in `localStorage` under `vantage.session.v3`; the theme lives under `vantage.theme`; the tour completion flag under `vantage.tour.v1`.

---

## Screens

<table>
<tr>
<td width="50%"><img src="docs/screens/dashboard-dark.png" alt="Command center in dark mode" /><br /><sub><b>Command center</b> — live signal creation, composite risk, layer posture.</sub></td>
<td width="50%"><img src="docs/screens/dashboard-light.png" alt="Command center in light mode" /><br /><sub><b>Light mode</b> — the same density with a warm paper palette.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screens/tour.png" alt="Feature tour spotlighting the Command center tab" /><br /><sub><b>Feature tour</b> — 19 stops, one per tab, with a spotlight on the rail.</sub></td>
<td width="50%"><img src="docs/screens/alerts.png" alt="Alert triage queue" /><br /><sub><b>Alert triage</b> — severity, SLA, layer, and linked evidence.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screens/playbooks.png" alt="Response playbooks" /><br /><sub><b>Playbooks</b> — repeatable containment with audited steps.</sub></td>
<td width="50%"><img src="docs/screens/pagination.png" alt="15-row alert pagination with page numbers" /><br /><sub><b>Pagination</b> — 15 rows, page numbers, and <code>&lt;</code> / <code>&gt;</code> controls.</sub></td>
</tr>
</table>

---

## Surfaces

| Area | Routes | What it is for |
| --- | --- | --- |
| Monitor | `/dashboard`, `/alerts`, `/traces`, `/hunt` | Shift picture, detection queue, span waterfalls, threat hunting |
| Respond | `/cases`, `/cases/[id]`, `/playbooks`, `/approvals`, `/audit` | Investigation, response procedure, dual-control decisions, signed record |
| Surface | `/prompts`, `/models`, `/tools`, `/rag`, `/agents` | Prompt guards, model versions and drift, MCP grants, retrieval, agent fleet |
| Govern | `/supply-chain`, `/identities`, `/detections`, `/intel` | Provenance, keys and identity, detection coverage, threat intel |
| System | `/reports`, `/settings` | Shift handover, feed speed, reset |

`⌘K` / `Ctrl+K` opens the command palette. `J` / `K` moves through the alert queue; `Enter` opens the selected signal. `Space` pauses or resumes the feed.

---

## The first ten minutes

If you are opening Vantage for the first time, follow the feature tour:

1. **Dashboard** — read the brief, the six metrics, and the attention queue. Watch the feed tick; numbers and charts change as spans arrive.
2. **Alerts** — pick one critical signal, read the rationale, open the linked trace.
3. **Traces** — follow the span waterfall from edge to egress. Identify where the guardrail or tool policy intervened.
4. **Cases** — promote correlated signals into a case, read the timeline, then run a playbook.
5. **Audit** — confirm the actions you just took are recorded with actor and timestamp.

Reopen the tour any time with the **Tour** button in the topbar.

---

## Live command center

Every number on the dashboard is derived from the running store — there are no hardcoded metrics:

- **KPIs** recompute on every 4-second telemetry tick (and immediately when you assign, triage or close a signal).
- **Composite risk** includes critical backlog, SLA breaches, retrieval poisoning, model drift, agent risk, provenance gaps, coverage gaps and **live telemetry pressure**.
- **Layer risk surface** combines critical signals, SLA breaches and events from the last 15 minutes per layer; the peak percentage and recent-event count change with the feed.
- **Severity mix**, **detection volume**, **heatmap**, **flow volumes**, **layer posture**, **trend lines** and **noisiest detections** all recompute from alerts, events, traces and rule hits.
- Rule hit counts increment when a live alert fires; the tick strip shows the current sweep and total objects being recomputed.
- The KPI row fades on each tick so a changing number is visible, not silent.

The `LIVE · TICK n` chip and the “recomputed from …” line are the quickest way to confirm the visual is moving.

---

## Dual control, evidence and workload

**Approvals.** Destructive actions — revoke key, disable tool, kill agent, roll back model, delete artifact, quarantine index, disconnect MCP — are requested from the case Response tab and executed only from `/approvals`. Approval and denial are both audited; duplicate pending requests are de-duplicated.

<p align="center"><img src="docs/screens/approvals.png" alt="Dual-control approval queue" width="100%" /></p>

**Evidence export.** A case header action builds a JSON evidence pack containing the case, linked signals, tasks, evidence hashes and activity, hashes the manifest with SHA-256, downloads it, and writes an audit entry.

**Workload and assignment.** `/reports` now shows per-analyst open cases, queue size, open tasks and SLA breaches, plus an assignment desk for unassigned high/critical signals. Case headers allow reassignment to another analyst, audited as a case update.

---

## Solve a ticket

Vantage is built around finishing work, not reading dashboards:

1. **Triage** the signal — read the rationale, confidence, entities and request trace.
2. **Assign** it to yourself or a teammate, or escalate it into a case.
3. **Investigate** — case priority, impact, next action, linked signals, attack chain and evidence.
4. **Work the tasks** — confirm scope, preserve evidence, contain, validate policy, notify, write the root cause.
5. **Contain** — revoke keys, disable tools, kill agents, quarantine indexes, roll back models, disconnect MCP servers, delete unsigned artifacts.
6. **Recover** — restore a tool, restart an agent, reset a model or reconnect a server after verification.
7. **Resolve** — the ticket closes only when root cause is recorded, evidence is preserved and every task is done.

<p align="center"><img src="docs/screens/case-resolution.png" alt="Case containment actions and ticket resolution" width="100%" /></p>

Cases carry **P1–P4 priority**, impact, next action, tags, an owner, SLA, linked signals, a five-step attack chain, evidence, notes and a resolution checklist.

---

## Estate data

The environment ships populated, not empty:

| Object | Seeded |
| --- | --- |
| Alerts / signals | **240** |
| Request traces | **200** |
| Cases | **24** with tasks, evidence and attack chains |
| Detection rules | **60** |
| Playbooks | **12** with 6–8 steps each |
| Playbook runs | **5** seeded, one awaiting approval |
| Models | **14** |
| Tools & MCP | **41 tools**, **9 MCP servers** |
| Agents | **24** |
| Identities & keys | **48** |
| Retrieval collections | **20** |
| Datasets | **15** |
| SBOM components | **22** |
| Audit entries | **180** |
| Live events | **400** |

Every table uses the shared 15-row pagination.

---

## Pagination

Long tables are capped at **15 rows per page** and share one pagination component:

- Range label: `1–15 of 71 signals`
- Numbered page buttons with ellipsis for long sets
- `<` and `>` previous/next buttons, disabled at the ends
- Changing a filter, saved view, or search resets to page 1
- Live telemetry updates do not throw you back to page 1

Applied to alert triage, request traces, threat hunt, audit trail, detections, identities, tools, agents, cases, models, and approvals. Tables with 15 or fewer rows do not render controls.

---

## Feature tour

The tour is deliberately capped at **19 sections** — one per tab — so it teaches the whole console without becoming a course:

`Command center → Alert triage → Request traces → Threat hunt → Cases → Playbooks → Approvals → Audit trail → Prompts & guards → Models → Tools & MCP → Retrieval & memory → Agent fleet → Supply chain → Identities & keys → Detections → Threat intel → Shift report → Settings`

- **Automatic once** on first console entry, after login.
- **Manual replay** from the Tour button in the topbar.
- **Skip**, **Back**, **Next**, or **Open this tab** at any stop.
- The active tab is spotlit in the rail; the card stays beside it.
- Completion is stored under `vantage.tour.v1`; clearing site data replays it.

---

## Response playbooks

Twelve authored procedures, each with prerequisites, 6–8 ordered steps, approval count, success criteria, rollback and a named last runner. The library covers prompt injection, tool-scope abuse, cross-tenant retrieval, agent kill switch, model provenance, key compromise, MCP trust revocation, poisoned documents, behaviour regression, supply-chain artifacts, identity takeover and insider exfiltration.

Run history is seeded and live; approval gates pause a run until cleared.

## What is modelled

- **Signals** mapped to OWASP LLM Top 10, OWASP Agentic Top 10, and ATLAS-style tactics.
- **Request traces** with span waterfalls: edge → authz → prompt guard → retrieval → model → tool → output filter → egress.
- **Layer inventories** — model versions and drift, tool/MCP grants and trust, RAG collections and poisoning, agent goals and kill switches, SBOM and dataset provenance, identities and API keys.
- **Response actions** — assignment, disposition, escalation, case updates, playbook execution, tool restriction, key revocation, agent kill switch, model rollback. Every action is audited.
- **Threat hunting** with a composable `field:value` query language, saved hunts, result histograms, and severity/confidence scatter.
- **Derived analytics** — composite risk, layer radar, signal propagation, trend areas, latency histograms, detection precision, treemaps, gauges, and case attack graphs. All charts are hand-built SVG.

---

## Design system

- **Palette** — near-black graphite with an acid-lime accent in dark mode; warm paper and deep olive in light mode.
- **Type** — Inter for UI, Instrument Serif for emphasis, JetBrains Mono for IDs and telemetry.
- **Layout** — 248px rail, 56px topbar, dense 13.5px working type, hairline separators, tabular numerals.
- **Motion** — 160–220ms ease-out; the tour card and overlays rise; reduced-motion is respected.
- **Components** — rail, topbar, cards, metric tiles, meters, drawers, command palette, toasts, feature tour.

The full token and component documentation lives in [`design.md`](design.md).

---

## Architecture

```mermaid
flowchart LR
    A[Analyst] --> B[Console shell]
    B --> C[Monitor · Respond · Surface · Govern]
    C --> D[Reducer store]
    D --> E[Telemetry engine<br/>deterministic seed]
    D --> F[(localStorage)]
    E -->|4s tick| D
```

- **Deterministic generation** — a seeded engine emits events, traces, signals, and case context. Reset regenerates from the seed.
- **Single reducer** — every analyst action flows through one state transition and appends an audit entry.
- **Local-first** — no backend, no credentials, no runtime calls. Hydration is explicit; storage is versioned.
- **Custom visuals** — every chart is hand-built SVG so the visual language stays consistent.

Deeper detail: [`architect.md`](architect.md).

---

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, plain CSS design system |
| State | React reducer + context, `localStorage` persistence |
| Visuals | Hand-built SVG charts |
| Language | TypeScript 5 |
| Fonts | Inter, Instrument Serif, JetBrains Mono |

---

## Documentation

| Document | Contents |
| --- | --- |
| [`design.md`](design.md) | Visual system, tokens, typography, components |
| [`architect.md`](architect.md) | Runtime, reducer, telemetry engine, routes |
| [`prd.md`](prd.md) | Personas, workflows, requirements, acceptance |
| [`instruction.md`](instruction.md) | Commands, conventions, extension points |
| [`security.md`](security.md) | Threat model, security controls, checks and residual risk |
| [`udpates.md`](udpates.md) | Delivery log, verification results and next steps |
| [`feature_logs.md`](feature_logs.md) | Shipped features and the future backlog |

---

## Scope

Vantage is a local training and demonstration environment. It is not connected to a model provider, a production identity system, or customer data. Do not use it to process real prompts, secrets, or personal data.

Every route, key, model, agent, and event in this repository is synthetic.
