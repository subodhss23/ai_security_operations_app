# Vantage — Technical Architecture

**Document type:** architecture
**Version:** 1.0
**Status:** implementation baseline
**Runtime:** Next.js 16.4.x (App Router), React 19, TypeScript 5, Tailwind CSS 3.4, Node ≥ 20.9

---

## 1. Architecture summary

Vantage is a **local-first, client-driven simulation**. There is no backend service, no database and no external API call at runtime. A deterministic generator seeds a coherent production-like estate; an in-browser telemetry engine advances a virtual clock and injects new events on an interval. Analyst actions are applied to the same in-memory store and persisted to `localStorage`, so a refresh restores the session.

```
app/                      Route surfaces (App Router)
components/               Reusable UI primitives & domain widgets
lib/
  types.ts                Domain model (single source of truth)
  rng.ts                  Seeded PRNG — deterministic generation
  format.ts               Time, number and identifier formatting
  taxonomy.ts             OWASP LLM/ASI + ATLAS-aligned technique catalogue
  seed.ts                 Estate generator (models, tools, agents, rules, users…)
  telemetry.ts            Live event/alert injection engine
  analytics.ts            Derived risk, trends, posture, span stats, hunt DSL
  store.tsx               React context + reducer + persistence
  query.ts                Filtering/sorting helpers (client side)
```

The root `app/layout.tsx` owns global fonts and metadata. `app/(console)/layout.tsx` owns the simulation provider, rail, topbar, command palette, drawer host and toast host. All console pages are client components reading from the provider — no server actions and no route handlers are required for v1.

## 2. Why this shape

| Constraint | Decision |
|---|---|
| Must feel like a live console immediately | Generate a full estate synchronously on first mount; no loading states on initial render after hydration |
| Must produce new data on an interval | Single `setInterval` in the provider dispatches `TICK`; reducer computes new events/alarms from a seeded PRNG |
| Must be deterministic and repeatable | Every generator takes a seed; identifiers, timestamps and scores derive from `(seed, tick)` |
| Must survive refresh | Serialize only *mutations* (alert statuses, notes, actions, audit) to `localStorage`; regenerate base estate from a stored seed |
| Must not look like a generic dashboard | All charts, icons and layout primitives are purpose-built; no UI/chart/icon dependencies |
| Next.js 16 breaking changes | Use async request APIs where used, `useParams()` in client dynamic routes, no `experimental` config, default Turbopack, no `next lint` |

## 3. Domain model (`lib/types.ts`)

Core entities and their important fields:

- **Layer** — `edge | prompt | model | tool | rag | agent | data | identity | infra`. Every signal and detection is attributed to exactly one layer.
- **Alert** — id, title, severity, confidence, status (`new|triaged|investigating|escalated|closed`), disposition (`malicious|suspicious|benign|policy-violation|null`), layer, technique, ruleId, requestId, subject, summary, evidence[], createdAt, slaDueAt, assignee, notes[].
- **RequestTrace** — id (`REQ-A1B2C3`), sessionId, user, surface, tenant, region, model, latencyMs, tokens, verdict (`allowed|blocked|flagged|sanitized`), spans[].
- **TraceSpan** — id, name, layer, startMs, durationMs, status, detail, input/output excerpts, annotations.
- **Case** — id (`CASE-0142`), title, severity, status (`open|investigating|contained|eradicated|resolved`), owner, alertIds[], affected assets, attack chain steps, playbookRunId, notes[], evidence[], createdAt.
- **DetectionRule** — id, name, layer, technique, severity, enabled, threshold, hit count, precision, lastFired, logic (human-readable pseudo-query).
- **Model** — id, name, version, family, status (`production|staging|deprecated`), deployed regions, guardrail set, drift score, eval score, owner.
- **Tool / McpServer** — name, kind, scope, permissions, call count, risk, status (`active|restricted|disabled`), owner, lastCalled.
- **KnowledgeCollection** — name, documents, index, access scope, poisonScore, quarantinedCount, owner.
- **Agent** — id, name, goal, tools[], permissions, status (`running|paused|killed`), iterations, lastGoal, risk.
- **Identity / ApiKey** — subject, kind (`human|service|api-key`), role, scopes, risk, lastUsed, status.
- **SbomComponent / Dataset** — name, version, supplier, license, provenance, signed, vulnerabilities[].
- **AuditEntry** — timestamp, actor, action, target, detail, before/after — append-only in the reducer.
- **Playbook / PlaybookRun** — steps with status (`pending|running|completed|failed|skipped`), approvals, startedAt.
- **LiveEvent** — timestamp, layer, kind, message, severity, requestId — the ticker stream.

## 4. State management

`lib/store.tsx` exposes `VantageProvider` and `useVantage()`.

```ts
interface VantageState {
  seed: number;
  tick: number;
  virtualNow: number;       // ms epoch, advances with each tick
  paused: boolean;
  speed: 1 | 2 | 4;
  analyst: Analyst;
  alerts: Alert[];
  traces: RequestTrace[];
  cases: Case[];
  rules: DetectionRule[];
  models: Model[];
  tools: Tool[];
  mcpServers: McpServer[];
  collections: KnowledgeCollection[];
  agents: Agent[];
  identities: Identity[];
  sbom: SbomComponent[];
  datasets: Dataset[];
  events: LiveEvent[];
  runs: PlaybookRun[];
  audit: AuditEntry[];
  toasts: Toast[];
}
```

Reducer actions (non-exhaustive): `TICK`, `SET_PAUSED`, `SET_SPEED`, `ASSIGN_ALERT`, `SET_ALERT_STATUS`, `CLOSE_ALERT`, `ESCALATE_ALERT`, `ADD_NOTE`, `CREATE_CASE`, `UPDATE_CASE`, `ADD_CASE_ALERT`, `RUN_PLAYBOOK`, `ADVANCE_RUN`, `TOGGLE_RULE`, `TEST_RULE`, `SET_MODEL_STATUS`, `SET_TOOL_STATUS`, `QUARANTINE_DOCUMENT`, `SET_AGENT_STATUS`, `REVOKE_KEY`, `CREATE_BLOCK`, `DISMISS_TOAST`, `RESET_SESSION`.

Rules for the reducer:
- Pure and synchronous. No `Date.now()` inside — all time comes from `state.virtualNow` or action payloads.
- Every mutating action appends exactly one or more `AuditEntry` records with the analyst identity as actor.
- `TICK` advances the clock by `15_000ms × speed` and injects 0–3 live events; with a fixed probability it creates a new alert and trace. It caps retained events at 400 and traces at 250 to bound memory.
- Alert SLA countdown and case age are derived from `virtualNow` at render time, never stored.

Persistence: a `useEffect` writes a whitelist of mutable slices to `localStorage` under `vantage.session.v1` on state change (debounced by React batching). On init, base estate is generated from `seed`; saved mutations are merged on top by id. `RESET_SESSION` clears the key and regenerates.

## 5. Telemetry engine (`lib/telemetry.ts`)

Each tick:
1. Advance clock.
2. Pick an event template weighted by layer (prompt injection and tool misuse are most frequent, supply chain rarest).
3. Build a `LiveEvent` with a realistic mono message, e.g. `guardrails.prompt_injection score=0.94 action=BLOCK surface=chat`.
4. With probability `p` (configured per template), emit a correlated `RequestTrace` with 5–9 spans: `edge.ingress → authz → prompt.guard → retrieval → model.generate → tool.call → output.filter → egress`.
5. If the trace verdict is `blocked|flagged`, create an `Alert` mapped to an OWASP technique with a confidence and severity.
6. Dispatch toast only for critical alerts, so the console stays quiet.

Templates live in one array in `telemetry.ts` with fields: `layer`, `kind`, `weight`, `technique`, `severity`, `messages[]`, `spans[]`, `alertTitle`, `ruleId`. Adding a new signal type is a data change, not a code change.

Default interval: **4 seconds** (one tick), adjustable in Settings; topbar pause/speed controls map to `SET_PAUSED` / `SET_SPEED`. The "new data in x time interval" requirement is satisfied by this engine and made visible in Settings and the live ticker.

## 6. Route map

| Route | Purpose |
|---|---|
| `/login` | Analyst sign-in: identity, role, shift; establishes session, no scoring |
| `/` → redirect `/dashboard` | — |
| `/(console)/dashboard` | Command center: KPIs, volume chart, severity donut, layer heatmap, live feed, needs-attention |
| `/(console)/alerts` | Triage queue, saved views, filters, bulk actions, alert drawer |
| `/(console)/cases` | Case list |
| `/(console)/cases/[id]` | Case workbench: chain, assets, alerts, playbook, notes, evidence, response, activity |
| `/(console)/traces` | Request explorer: search, waterfall, span detail, verdict mix and latency analytics |
| `/(console)/hunt` | Threat hunt console: composable field:value DSL, saved hunts, result distributions |
| `/(console)/prompts` | System-prompt vault, classifier/guardrail rules, test harness |
| `/(console)/models` | Model inventory, deployments, drift/eval, guardrail coverage |
| `/(console)/tools` | Tool & MCP registry, permissions, tool-call audit |
| `/(console)/rag` | Knowledge collections, access scopes, poisoning signals, quarantine |
| `/(console)/agents` | Agent fleet, goal hijack signals, permission graph, kill switch |
| `/(console)/supply-chain` | AI SBOM, dataset lineage, provenance, vulnerabilities |
| `/(console)/identities` | Users, service accounts, API keys, revoke/rotate |
| `/(console)/detections` | Detection rules, coverage matrix, enable/tune/test |
| `/(console)/playbooks` | Response playbook library + run history |
| `/(console)/intel` | Technique library (OWASP LLM/ASI, ATLAS-style tactics), IOCs, actors |
| `/(console)/audit` | Append-only analyst action log |
| `/(console)/reports` | Shift report, SLA, disposition mix, layer risk |
| `/(console)/settings` | Simulation interval, seed reset, analyst profile |

Console routes use a route group `(console)` so the shell layout does not apply to `/login`.

## 7. Component boundaries

- `components/ui.tsx` — `Card`, `Metric`, `Badge`, `SeverityPill`, `StatusDot`, `Button`, `Tabs`, `Table`, `EmptyState`, `SectionHeader`, `KeyValue`, `CodeBlock`, `Sparkline`, `Donut`, `BarStack`, `Heatmap`, `Meter`, `Mono`.
- `components/icons.tsx` — hand-drawn 16px stroke SVG icons, one component per name; no external icon package.
- `components/shell.tsx` — rail, topbar, breadcrumbs, clock, live controls, notification popover.
- `components/command-palette.tsx` — global `⌘K` search over routes and entities.
- `components/drawer.tsx` — generic right-side overlay with title, tabs and footer actions.
- `components/toasts.tsx` — toast host reading provider state.
- `components/viz.tsx` — advanced hand-built SVG visualisations: radar, area, flow, graph network, scatter, gauge, histogram, treemap. No chart library.
- `components/alert-drawer.tsx`, `trace-waterfall.tsx`, `case-workbench.tsx`, `filter-bar.tsx` — domain-specific surfaces.

Pages compose these; no page owns simulation state.

## 8. Determinism and realism

- `lib/rng.ts` implements mulberry32 with string hashing so `rngFor('alert:41')` is stable across reloads.
- All timestamps are relative to a fixed virtual epoch seeded at session creation; display uses UTC `YYYY-MM-DD HH:MM:SS`.
- Identifiers encode meaning: `REQ-` + 6 hex, `ALRT-YYYY-MM-DD-NNNN`, `CASE-NNNN`, `tr_` + base36, `KEY-` + 4 hex.
- Names, tenants, users, models and regions are fixed catalogues in `seed.ts`, not random words, so the estate reads like one organisation.

## 9. Security posture of the simulator itself

- No real credentials, no network calls, no evaluation of user-supplied prompts by an actual model. The prompt test harness uses deterministic keyword/regex scoring.
- Text rendered in payload blocks is escaped by React; no `dangerouslySetInnerHTML`.
- `localStorage` contains only simulation state; a reset clears it.
- The UI is explicit that this is a simulation in the login screen and Settings.

## 10. Verification

- `npm run typecheck` must pass with strict TypeScript.
- `npm run build` must pass under Turbopack defaults.
- Manual smoke: login → dashboard → filter alerts → open drawer → assign/close → escalate → case workbench → run playbook → open trace → toggle rule → check audit → refresh → state persists → pause live feed → reset session.
- No console errors, no hydration warnings, no horizontal overflow at 1280/1024/768/390 widths.

## 11. Extension points

- New telemetry templates in `telemetry.ts`.
- New detection coverage mapping in `taxonomy.ts`.
- New surfaces: add a route under `(console)` and a nav entry in `components/shell.tsx`.
- Real backend later: replace provider's seed/reducer with API calls; reducer action names remain the contract.
