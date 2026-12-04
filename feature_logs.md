# Vantage — Feature Log

**Product:** Vantage — AI Security Operations Console  
**Path:** `/Users/letmein/Desktop/deepseek_workspace/ai_app_security_hy4_flash/ai_security_operations_app`  
**Version:** 1.0.0  
**Updated:** 2026-12-01

This is the feature ledger: what is built, what it does, and what comes next.  
Status legend: **Shipped** · **In progress** · **Planned** · **Deferred**.

---

## 1. Platform and shell

| Feature | Status | What it does |
|---|---|---|
| Analyst login | **Shipped** | Name, role and shift selection; client-side display identity |
| Console shell | **Shipped** | Grouped rail, topbar, command palette, toasts, global search |
| 19 rail surfaces | **Shipped** | Monitor, respond, surface, govern and system areas |
| Case workbench route | **Shipped** | `/cases/[id]` investigation workspace |
| Command palette | **Shipped** | `⌘K` / `Ctrl+K` navigation and quick actions |
| Live clock | **Shipped** | Virtual UTC clock with pause and 1×/2×/4× speed |
| Space to pause | **Shipped** | Keyboard pause/resume, guarded against input fields |
| Keyboard queue control | **Shipped** | `J`/`K` movement, `Enter` to open a signal |
| Session reset | **Shipped** | Regenerates the deterministic estate from seed |
| Route guard | **Shipped** | Console redirects to `/login` without an analyst (client-side) |
| Light/dark theme | **Shipped** | Topbar toggle; cookie-resolved before paint; no flash |
| 19-stop feature tour | **Shipped** | Auto first run, spotlight per tab, replay from **Tour** |
| Tour persistence | **Shipped** | `vantage.tour.v1`; clearing site data replays it |
| Responsive shell | **Shipped** | Rail collapses below 1024px; page padding adapts |
| Toast system | **Shipped** | Info / success / warning / critical feedback |
| Empty states | **Shipped** | Each surface has a designed no-data state |

---

## 2. Monitor

### Command center — `/dashboard`

- Live KPI row: untriaged, critical open, active cases, SLA breaches, MTTD, detection coverage.
- **Recomputed from** signal/event/trace counts, with `LIVE · TICK n`.
- Composite risk: critical backlog, SLA, retrieval poisoning, model drift, agent risk, provenance, coverage and telemetry pressure.
- Layer risk surface: critical + SLA + recent 15-minute events per layer; peak and recent counts.
- Request-flow diagram by layer.
- Signal creation vs closure trend.
- Mean span latency by layer.
- 24-hour stacked detection volume.
- Severity mix donut.
- Layer × hour heatmap.
- Needs-attention queue with SLA.
- Live event feed with scroll.
- Noisiest detections with incrementing hit counts.
- Layer posture grid.

### Alert triage — `/alerts`

- Saved views: my queue, unassigned critical, SLA at risk, new this shift, all signals.
- Filters: search, severity, status, layer, technique, assignee.
- 15-row pagination with numbered pages and `<` / `>`.
- Bulk assign, investigating, escalate, close.
- Alert drawer: rationale, confidence, entities, request ID, timeline, evidence, response.
- Assign to me, view case, close, evidence export.
- `J`/`K` navigation and `Enter` open.

### Request traces — `/traces`

- Verdict, surface and text filters.
- 15-row pagination.
- Request table with model, surface, span count, latency and time.
- Selected request inspector.
- Span waterfall from edge → authz → prompt → retrieval → model → tool → output → egress.
- Verdict mix donut, span-latency histogram and span-volume radar.

### Threat hunt — `/hunt`

- KQL-like `field:value` query language.
- Presets: prompt injections, tool violations, cross-tenant, agent risk, leaked keys, open only.
- Saved hunts for the session.
- Signal/request result toggle.
- 15-row pagination.
- Distribution histogram and confidence/severity scatter.
- Pivot links back to the alert queue and trace explorer.

---

## 3. Respond

### Cases — `/cases`

- 24 seeded cases; live cases can grow.
- P1–P4 priority, severity, status, signals, open/total tasks, layers, owner, SLA, updated.
- Filters: all, owned by me, open, investigating, contained, resolved.
- Search by id, title, owner or summary.
- 15-row pagination.
- New case creation.
- Case workbench with:
  - Owner, SLA, linked signals, evidence count.
  - Overview, impact, next action, tags.
  - Root-cause editor.
  - Attack chain graph and timeline.
  - Linked signals table.
  - Playbook runner.
  - Tasks tab with add/toggle.
  - Notes and handover.
  - Evidence bundles with hashes.
  - Containment and recovery actions.
  - Activity log.
  - **Ticket resolution checklist** and Resolve button.
- **Evidence pack export** with SHA-256 manifest hash.
- **Reassignment** to another analyst from the case header.

### Playbooks — `/playbooks`

- 12 authored response procedures.
- 6–8 steps each.
- Severity, SLA, scope, version, approval count, lifetime runs.
- Prerequisites and success criteria.
- Expandable procedure.
- Rollback and last-run owner.
- Search and severity filter.
- Run from the library or from a case.
- Seeded run history; one run awaiting approval.
- Step-level status and approval action.

### Approvals — `/approvals`

- Dual-control queue for destructive actions.
- Request reason, target, requester and age.
- Approve executes the requested action; deny leaves state untouched.
- Decision history with approver and timestamp.
- Seeded pending queue.
- Approval actions are audited.
- Rail badge shows pending count.

### Audit trail — `/audit`

- 180 seeded entries.
- Category filter and text search.
- 15-row pagination.
- Timestamp, entry, actor, action, target, detail, category.
- Newest first; session actions append at the top.

---

## 4. AI surface

### Prompts & guards — `/prompts`

- Prompt traffic table.
- Injection/jailbreak classifications.
- Payload inspection and highlighted risky spans.
- Guardrail mode (block/monitor).
- Classifier scores and signatures.
- Test harness links.

### Models — `/models`

- 14 model versions and families.
- Production/staging/deprecated/rolled-back state.
- Regions, params, context window, eval score, drift, refusal rate, p95 latency, daily requests.
- Guardrail attachments.
- Runtime status control.
- Model cards and release notes.
- 15-row pagination.

### Tools & MCP — `/tools`

- 41 tools: function, MCP, builtin, external.
- Scope, permissions, calls, risk, status.
- Tool policy inspector and status change.
- 9 MCP servers with transport, endpoint, trust, publisher and version.
- Restrict/disable and MCP status controls.
- 15-row pagination.

### Retrieval & memory — `/rag`

- 20 collections.
- Docs, vectors, index type, scope, embedding, poison score, quarantined count.
- Collection inspector and quarantine action.
- ACL pre-filter and memory-write policy examples.
- 15-row pagination.

### Agent fleet — `/agents`

- 24 agents.
- Goal, tools, iterations, risk, status, uptime.
- Pause, resume and kill switch.
- Granted tools and policy.
- Goal-integrity and supervision invariants.
- 15-row pagination.

---

## 5. Govern

### Supply chain — `/supply-chain`

- 22 SBOM components including models, libraries and datasets.
- Supplier, license, vulnerabilities, signature state and digest.
- Dataset lineage: purpose, records, source, provenance, drift, last audit.
- Unsigned/vulnerable counts.
- Provenance policy notes.

### Identities & keys — `/identities`

- 48 principals: humans, service accounts, API keys.
- Role, scopes, MFA, risk, status, last used.
- Rotate/revoke keys; disable service accounts.
- Delegation and token-lifetime guidance.
- 15-row pagination.

### Detections — `/detections`

- 60 rules across 9 layers.
- Coverage radar and precision-vs-volume scatter.
- Rule detail with logic, threshold, owner, latency, last fired.
- Enable/disable and threshold tuning.
- Test harness link.
- 15-row pagination.

### Threat intel — `/intel`

- Adversary technique library (OWASP LLM, OWASP ASI, ATLAS).
- 12 named actors with origin, focus, confidence and last seen.
- Indicators from live alerts: domain, IP, hash.
- Technique cards with example, mitigation and signal count.

### Shift report — `/reports`

- Shift summary and handover metrics.
- Open work, SLA and disposition picture.
- Case and signal summaries.
- **Analyst workload** by owner: open cases, queue, tasks, breaches and load meter.
- **Assignment desk** for unassigned high/critical signals.

### Settings — `/settings`

- Feed interval, speed, pause.
- Session reset.
- Storage key visibility.
- Coverage references (OWASP LLM, OWASP ASI, ATLAS).

---

## 6. Response vocabulary

The case Response tab turns linked objects into concrete analyst actions.

| Group | Action | Objects |
|---|---|---|
| Isolate | Disable tool | Tool registry |
| Isolate | Disconnect MCP server | MCP registry |
| Quarantine | Quarantine index | Retrieval collection |
| Delete | Delete artifact | Unsigned SBOM component |
| Revoke | Revoke key | API key identity |
| Kill | Kill agent | Agent runtime |
| Roll back | Roll back model | Model runtime |
| Recover | Restore tool | Disabled tool |
| Recover | Restart agent | Killed agent |
| Recover | Reset model | Rolled-back model |
| Recover | Reboot/reconnect MCP | Disconnected server |

Every action writes an audit entry with the analyst identity.

---

## 7. Onboarding and learning

- 19 tour stops — one per rail tab — in the same order as the navigation.
- The active tab is spotlit; the card remains beside it.
- Skip / Back / Next / Open this tab / Finish.
- Auto-runs once after first console entry.
- Replay from **Tour** in the topbar.
- Page copy explains what each surface is for and one concrete action.
- Tour completion stored locally.

---

## 8. Data estate

| Object | Count |
|---|---:|
| Alerts | 240 seeded |
| Request traces | 200 seeded |
| Cases | 24 seeded |
| Detection rules | 60 |
| Models | 14 |
| Tools | 41 |
| MCP servers | 9 |
| Agents | 24 |
| Identities & keys | 48 |
| Collections | 20 |
| Datasets | 15 |
| SBOM components | 22 |
| Audit entries | 180 |
| Live events | 400 |
| Playbooks | 12 |
| Seeded playbook runs | 5 |

The store is capped at 260 alerts, 260 traces, 400 events and 800 audit entries to keep local storage bounded.

---

## 9. Security and platform hardening — shipped

| Feature | Status |
|---|---|
| Security headers (nosniff, frame deny, referrer, permissions, COOP/CORP, noindex) | **Shipped** |
| Partial CSP (frame-ancestors, base-uri, object-src, form-action) | **Shipped** |
| Production HSTS | **Shipped** |
| `X-Powered-By` removed | **Shipped** |
| Server-resolved theme cookie (no inline theme script) | **Shipped** |
| React-only rendering; no raw HTML sinks | **Shipped** |
| XSS payload verification | **Shipped (manual check)** |
| Secret scan and `.gitignore` hardening | **Shipped** |
| Dependency audit | **Shipped (1 moderate advisory, no fix at review time)** |

See [security.md](security.md).

---

## 10. Future features

### P0 — required before any real deployment

| Feature | Status | Why |
|---|---|---|
| Real authentication and sessions | **Planned** | Client identity is not a boundary |
| Server-side RBAC and tenant scoping | **Planned** | Every analyst currently sees everything |
| Postgres/SQLite persistence | **Planned** | localStorage is tamperable and device-local |
| Server-enforced approvals | **Planned** | Destructive actions are currently client-side |
| CSP nonce/hash for scripts and styles | **Planned** | Current CSP is partial |
| CI with typecheck, build, audit and E2E | **Planned** | No automated gate today |
| Next advisory upgrade | **Planned** | Monitor 16.4.4 fixes |

### P1 — ticket lifecycle and analyst workflow

| Feature | Status | Acceptance sketch |
|---|---|---|
| Per-analyst queues and reassignment history | **In progress** | Workload + assignment shipped; full reassignment history and watchers pending |
| SLA automation and escalation | **Planned** | Breach triggers a queue event and handover item |
| More action verbs | **Planned** | Isolate workload, reboot service, delete document, restore backup |
| Evidence chain-of-custody | **In progress** | JSON pack + SHA-256 shipped; server-side custody still pending |
| Case templates | **Planned** | Incident type preloads tasks and suggested playbook |
| Detection authoring UI | **Planned** | Create, test, enable a rule without editing seed |
| Entity correlation graph | **Planned** | Pivot across alert, case, identity, key, agent, tool |
| Shift report export | **Planned** | Markdown/PDF handover with evidence links |
| Self-hosted fonts | **Planned** | Remove Google Fonts dependency |

### P2 — maturity and reach

| Feature | Status |
|---|---|
| Multi-tenant workspaces | **Planned** |
| SIEM/ticketing/identity adapters | **Planned** |
| Real model-gateway connector | **Deferred** |
| Mobile layout pass | **Planned** |
| Accessibility audit and focus traps | **Planned** |
| Query language autocomplete | **Planned** |
| Saved views shared across analysts | **Planned** |
| Billing/entitlements | **Deferred** |

### Explicitly not planned

- Executing real prompts or contacting real model providers.
- Sending real containment commands to production systems.
- Processing real customer data, secrets or regulated personal data.

Vantage is a training and demonstration environment. It should not be used as a production SOC.

---

## 11. Definition of done for the ticket workflow

A ticket is considered solved when:

1. A disposition is set and the signal is assigned.
2. A case exists with an owner and priority.
3. The affected assets are identified.
4. Evidence is preserved.
5. Containment or recovery actions are applied and audited.
6. Every case task is complete.
7. Root cause is written.
8. The resolution checklist passes.
9. The ticket is marked resolved.
10. The audit trail reflects the full chain.

The current UI enforces steps 6–9; steps 1–5 are available but not all are hard-gated yet.

---

## 12. Related documents

- [README.md](README.md) — product overview and run instructions
- [udpates.md](udpates.md) — delivery log and next steps
- [security.md](security.md) — security posture, checks and findings
- [design.md](design.md) — visual system
- [architect.md](architect.md) — runtime and state model
- [prd.md](prd.md) — product requirements
- [instruction.md](instruction.md) — commands and extension recipes
