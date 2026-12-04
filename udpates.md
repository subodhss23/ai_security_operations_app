# Vantage — Updates & Delivery Log

**App:** Vantage — AI Security Operations Console  
**Current path:** `/Users/letmein/Desktop/deepseek_workspace/ai_app_security_hy4_flash/ai_security_operations_app`  
**Version:** 1.0.0  
**Last updated:** 2026-12-01  
**Runtime:** Next.js 16 · React 19 · TypeScript 5 · local-first, no backend

---

## Current snapshot

Vantage is a working analyst console for a fictional frontier lab. It is built around one loop: **detect → triage → assign → investigate → contain → recover → resolve**. The estate is seeded, the telemetry feed is live, and every table and dashboard value is derived from the running store.

| Area | Current state |
|---|---|
| Routes | 19 rail surfaces, case workbench and login |
| Alerts | 240 seeded signals; live additions from the feed |
| Traces | 200 seeded request traces |
| Cases | 24 cases with priority, tasks, evidence and attack chains |
| Playbooks | 12 authored, 6–8 steps each, 5 seeded runs |
| Detection rules | 60 |
| Estate objects | 14 models, 41 tools, 9 MCP servers, 24 agents, 48 identities, 20 collections, 15 datasets, 22 SBOM components |
| Audit | 180 seeded entries, append-only in the store |
| Pagination | 15 rows per page across long tables |
| Theme | Dark + light, cookie-resolved before paint |
| Onboarding | 19-stop feature tour, auto on first run, manual **Tour** button |
| Server | Stopped after verification; port 3012 is free |

---

## Completed work

### 1. Core console and login

- Analyst sign-in with name, role and shift.
- Client-side session stored under `vantage.session.v3`.
- Console shell with grouped rail, topbar, live clock, pause/speed controls, command palette and toasts.
- 20 routes: command center, alerts, traces, hunt, cases, case workbench, playbooks, audit, prompts, models, tools, RAG, agents, supply chain, identities, detections, intel, reports, settings, plus login.

### 2. Deterministic live estate

- Seeded PRNG and a deterministic 4-second telemetry engine.
- Live events, traces and alerts generated from templates.
- Alert cap of 260 and trace cap of 260 to keep the store bounded.
- Detection rules update hit counts and `lastFired` when live alerts fire.
- Case growth and SLA progression tied to virtual time.

### 3. Data depth

Expanded the estate from a thin demo to a populated environment:

- **240** alerts
- **200** request traces
- **24** cases
- **60** detection rules
- **14** models
- **41** tools
- **9** MCP servers
- **24** agents
- **48** identities and API keys
- **20** retrieval collections
- **15** datasets
- **22** SBOM components
- **180** audit entries
- **400** live events
- **12** playbooks
- **5** seeded playbook runs

### 4. Case workflow — ticket solving

Cases became investigation workspaces rather than read-only records:

- P1–P4 priority, severity, owner, SLA, status.
- Impact statement and next action.
- Tags and affected assets.
- 3–5 tasks per case with owner, due time and open/in-progress/done state.
- Root-cause recording.
- Evidence bundles with hashes.
- Notes and handover record.
- Five-step attack chain with graph and timeline.
- **Ticket resolution checklist**: root cause recorded, all tasks complete, evidence preserved.
- **Resolve ticket** action disabled until the checklist is satisfied.
- Containment/recovery actions generated from the actual linked case objects.

### 5. Response playbooks

- Expanded from 6 to **12** authored playbooks.
- Each playbook has severity, SLA, scope, version, approval count, prerequisites, success criteria, rollback and a named last runner.
- 6–8 ordered steps per playbook.
- Covers prompt injection, tool scope, cross-tenant retrieval, agent kill switch, model provenance, key compromise, MCP trust, poisoned documents, model regression, supply-chain artifacts, identity takeover and insider exfiltration.
- Search and severity filtering.
- Seeded run history, including one run paused at an approval gate.

### 6. Live command center

Every dashboard visual is derived from store data:

- KPI row recomputes on every tick and fades to show the change.
- **LIVE · TICK n** strip with signal/event/trace counts.
- Composite risk includes live **telemetry pressure**.
- Layer risk surface combines critical signals, SLA breaches and events from the last 15 minutes per layer.
- Severity mix, detection volume, heatmap, flow volumes, layer posture, trends and noisiest detections recompute.
- Rule hit counts increment when new alerts fire.
- Radar peak percentage and recent-event count change with the feed.

### 7. Pagination

- Shared 15-row pagination component.
- Range label, numbered pages, ellipsis and `<` / `>` controls.
- Filters/view changes reset to page 1.
- Live updates do not reset the page.
- Applied to alerts, traces, hunt, audit, detections, identities, tools, agents, cases and models.
- Tables with 15 or fewer rows render no controls.

### 8. Onboarding and theme

- 19-stop feature tour, one stop per rail tab.
- Spotlight highlights the active tab; card sits beside it.
- Skip, Back, Next, Open this tab and Finish.
- Auto-runs once on first console entry.
- Replay from the **Tour** button in the topbar.
- Completion stored under `vantage.tour.v1`.
- Light/dark toggle in the topbar.
- Theme resolved server-side from the `vantage.theme` cookie; no inline theme script and no flash.
- Full light token set (warm paper / dark olive).

### 9. Layout corrections

- Removed the stretched empty space in the live event feed by aligning split sections to the start and giving the feed a 500px scroll area.
- Applied the same fix to the signal heatmap section.
- Reduced the visual gap between cards with unequal content heights.

### 10. Documentation and repository hygiene

- README rewritten with hero screenshot, feature table, screenshots, architecture, ticket workflow, data estate and live dashboard notes.
- `design.md` updated with theme and feature-tour notes.
- `instruction.md` updated with tour and theme extension guidance.
- Screenshots refreshed in `docs/screens/`.
- `.gitignore` covers dependencies, Next.js output, env/secrets, tests, logs, OS files, editors and local backups.
- App moved from the external `100_apps` directory into this workspace.

### 11. Security hardening pass

- Added security headers in `next.config.ts`.
- Disabled the `X-Powered-By` header.
- Added a partial CSP (framing, base URI, object, form action).
- Added HSTS in production.
- Moved theme bootstrap off an inline script and onto a server-resolved cookie.
- Verified no dangerous HTML sinks.
- Ran a stored-XSS check with an `<img onerror>` payload: no execution.
- Ran `npm audit`: one moderate advisory group against Next 16.4.4, no fix available at the time of the check.
- Full details: [security.md](security.md).

### 12. Three workflow features

**Dual-control approval queue (`/approvals`).**

- Destructive actions are requested from a case instead of executing immediately.
- Requests wait for a second analyst with reason, target, requester and age.
- Approval executes the action and audits it; denial leaves the estate untouched.
- Duplicate pending requests are de-duplicated.
- Seeded queue with three pending requests.
- Added to the rail and the feature tour (19 stops).

**Case evidence export.**

- Case header exports a JSON evidence pack.
- Includes the case, linked signals, tasks, evidence hashes, activity and virtual timestamp.
- Manifest is SHA-256 hashed; the digest is written into the pack and into the audit trail.
- Download filename: `vantage-<case-id>-evidence.json`.

**Analyst workload and assignment.**

- Shift report gains per-analyst load: open cases, queue size, open tasks, SLA breaches and a load meter.
- Assignment desk lists unassigned high/critical signals with an assign-to select.
- Case headers allow reassignment to another analyst; owner changes are audited.

---

## Verification performed

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run build` | Pass |
| `/login` production response | 200 |
| Security headers | Present (CSP partial, HSTS in production) |
| XSS payload in analyst name and case note | Rendered as text; zero dialogs; zero image nodes |
| Case pagination | 24 cases, 15 rows per page |
| Ticket tasks / resolution | Verified: tasks can be completed, resolve enables and records closure |
| Containment actions | Verified: rollback, disable, revoke, kill, quarantine, disconnect, delete, restart, restore, reset |
| Playbook library | 12 cards, 5 seeded runs |
| Approvals | 3 pending seeded; approve/deny executes and audits |
| Evidence export | JSON pack downloaded, 64-char SHA-256 digest verified |
| Workload / assignment | Workload cards and assignment desk render; reassignment available |
| Live dashboard | Tick 0 → 2 changed KPIs, risk, layer peak, severity mix and rule hits |
| Console errors | None in the verified flows |

---

## What is next

### P0 — security and correctness

1. **Authentication and RBAC** — real sessions, server-validated roles, tenant scoping; the current login is a display identity, not a security boundary.
2. **Server persistence** — Postgres or SQLite with migrations; localStorage is tamperable and device-local.
3. **Approval gates for destructive actions** — require a second analyst for key revocation, artifact deletion, agent kill and model rollback.
4. **CSP nonce/hash** — replace the partial CSP with a nonce-based policy for scripts and styles; remove reliance on inline Next bootstrap.
5. **Dependency monitoring** — track the Next 16.4.4 advisories and upgrade when a fixed release is available.

### P1 — ticket lifecycle and analyst workflow

1. **Assignment and queues** — per-analyst queue, reassignment history, watchers and mentions.
2. **SLA automation** — escalation on breach, pause reasons, shift handover carry-over.
3. **More action verbs** — isolate workload, reboot service, delete document, reset credential, restore from backup.
4. **Evidence integrity** — content hashes, chain-of-custody metadata, export bundle.
5. **Case templates** — incident-type templates with preloaded tasks and playbook suggestions.
6. **Automated tests** — Playwright for resolve/containment/tour/pagination and Vitest for store reducers.

### P2 — product depth

1. **Reporting** — shift report export, post-incident review, trend comparison.
2. **Detection authoring** — create/test/enable a rule from the UI.
3. **Entity correlation graph** — pivot across alerts, cases, identities, keys, agents and tools.
4. **Accessibility audit** — keyboard traversal, focus trapping in drawer/tour, ARIA live regions.
5. **Responsive pass** — 1024, 768 and 390 widths for tables, drawers and the feature tour.
6. **Integration seams** — documented adapters for SIEM, ticketing, identity and model gateway.

---

## How to run

```bash
cd /Users/letmein/Desktop/deepseek_workspace/ai_app_security_hy4_flash/ai_security_operations_app
npm install
npm run dev          # http://localhost:3012
npm run typecheck
npm run build
npm start            # production on 3012
```

Sign in with any name, choose a role and enter the console. The feature tour opens automatically. Replay it from **Tour** in the topbar.

---

## Known limitations

- Authentication is client-side only.
- All state lives in `localStorage` and can be edited with developer tools.
- There is no server-side validation, rate limiting or tenant enforcement.
- No automated test suite is committed yet.
- Next 16.4.4 has a moderate audit advisory group with no fix available at the time of writing.
- Google Fonts are loaded from Google’s CDN; a fully self-hosted build is preferable for air-gapped deployments.
- The console is a training/demonstration environment; do not process real prompts, secrets or personal data.
