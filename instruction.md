# Vantage — Build, Run & Maintain

---

## 1. Location

```
/Users/letmein/Desktop/deepseek_workspace/ai_app_security_hy4_flash
```

The project is standalone. It ships its own `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs` and lockfile where applicable.

## 2. Requirements

- Node ≥ 20.9 (Next.js 16 minimum)
- npm ≥ 10
- Next.js 16.4.x, React 19.3, TypeScript 5, Tailwind CSS 3.4

## 3. Commands

```bash
cd /Users/letmein/Desktop/deepseek_workspace/ai_app_security_hy4_flash
npm install          # first time; use the root node_modules symlink if offline
npm run dev          # http://localhost:3012
npm run typecheck    # tsc --noEmit
npm run build        # production build (Turbopack by default in Next 16)
npm start            # serve the production build
```

Port `3012` is fixed for this console. Dependencies are installed locally in this folder with `npm install`; there is no shared symlink to maintain.

## 4. First run

1. Open `http://localhost:3012`. The root route redirects to `/login`.
2. Enter an analyst name, choose a role (e.g. *AI Security Analyst*) and a shift, then **Enter console**.
3. The dashboard is pre-populated. The live feed begins advancing immediately.
4. Open **Alerts**, choose a saved view, open an alert, assign it to yourself, then close it with a disposition or escalate it to a case.
5. Open **Audit** to confirm the actions were recorded.
6. Refresh the browser to confirm state persisted.
7. **Settings → Reset session** restores the original seeded estate.

## 5. Keyboard shortcuts

| Key | Action |
|---|---|
| `⌘K` / `Ctrl+K` | Command palette — jump to any surface or entity |
| `Esc` | Close drawer, palette, popover or toast stack |
| `J` / `K` | Move selection down/up in the alert queue |
| `Enter` | Open the selected alert |
| `Space` | Toggle live feed pause (when not typing) |

## 6. Repository map

```
app/
  layout.tsx                 root layout, fonts, metadata
  globals.css                design tokens + all component CSS
  page.tsx                   redirect to /login
  login/page.tsx             analyst sign-in
  (console)/layout.tsx       provider + shell + overlays
  (console)/dashboard/page.tsx
  (console)/alerts/page.tsx
  (console)/cases/page.tsx
  (console)/cases/[id]/page.tsx
  (console)/traces/page.tsx
  (console)/hunt/page.tsx
  (console)/prompts/page.tsx
  (console)/models/page.tsx
  (console)/tools/page.tsx
  (console)/rag/page.tsx
  (console)/agents/page.tsx
  (console)/supply-chain/page.tsx
  (console)/identities/page.tsx
  (console)/detections/page.tsx
  (console)/playbooks/page.tsx
  (console)/intel/page.tsx
  (console)/audit/page.tsx
  (console)/reports/page.tsx
  (console)/settings/page.tsx
components/
  shell.tsx  ui.tsx  icons.tsx  drawer.tsx  command-palette.tsx
  toasts.tsx  alert-drawer.tsx  case-workbench.tsx
  trace-waterfall.tsx  charts.tsx  viz.tsx  filter-bar.tsx
lib/
  types.ts  rng.ts  format.ts  taxonomy.ts  seed.ts
  telemetry.ts  analytics.ts  store.tsx  query.ts
design.md  architect.md  prd.md  instruction.md
```

## 7. Conventions

- All console pages are client components (`"use client"`). Dynamic route pages use `useParams()` from `next/navigation`; do not await `params` in a client component.
- Import via the `@/` alias; never use deep relative paths across directories.
- All domain state comes from `useVantage()`. Pages must not keep their own copies of alerts/cases.
- All time is UTC. Use `fmtTime`, `fmtDate` and `fmtAge` from `lib/format.ts`.
- Every mutating handler dispatches an action to the store; never mutate state objects directly.
- Every mutating reducer branch appends an `AuditEntry`.
- Charts, icons and layout primitives are hand-built SVG/CSS. Do not add UI, icon or chart libraries.
- Do not use `dangerouslySetInnerHTML`.
- Status colours must always be accompanied by a label or shape.

## 8. Adding a new signal type

1. Add the layer/technique to `lib/taxonomy.ts` if needed.
2. Add a template to `EVENT_TEMPLATES` in `lib/telemetry.ts` with `layer`, `weight`, `severity`, `messages`, `spans`, `alertTitle` and `ruleId`.
3. Add a matching detection rule to `lib/seed.ts` so the alert can explain why it fired.
4. Verify it appears in the live feed and, when it scores high enough, in Alerts.

## 9. Adding a surface

1. Create `app/(console)/<name>/page.tsx`.
2. Add a nav entry to `components/shell.tsx` with a group, number, path and icon name.
3. Add the route to the command palette catalogue in `components/command-palette.tsx`.
4. Add the entity type to `lib/types.ts` and the seed generator to `lib/seed.ts` if it owns data.
5. Update `prd.md` and `architect.md` route tables.

## 10. Troubleshooting

| Symptom | Fix |
|---|---|
| `Module not found` after a fresh clone | Run `npm install` or create the `node_modules` symlink from step 3 |
| Fonts look like system fonts | Offline or blocked Google Fonts; expected fallback, not a bug |
| Live feed stops | Feed is paused; press `Space` or use the topbar control |
| Changes disappeared | Session was reset or `localStorage` was cleared |
| Hydration warning | Check that a page is not calling `Date.now()` or `Math.random()` during render; use the provider's virtual clock and seeded RNG |
| Build fails on webpack config | Next 16 uses Turbopack by default; remove custom webpack config or use `--webpack` deliberately |

## 11. Design reference

Read `design.md` before changing any colour, spacing or type token. The palette is intentionally narrow; adding a new accent colour should be a last resort. Severity colours are semantic and shared across every surface.


## 12. Extending the feature tour

1. Add or edit a stop in `STOPS` in `components/guide.tsx`.
2. Give the nav link a matching `data-tour` value in `components/shell.tsx`; the spotlight finds it by `[data-tour="<href>"]`.
3. Keep each stop to one idea: what the tab is, why it matters, and one action to try.
4. Keep the total between 15 and 20 stops. The current tour has 18; every rail tab is covered once.
5. Test at 1440×900 and 390×844. On mobile the highlight is hidden and the card docks to the bottom.

## 13. Theme changes

Theme tokens live in `app/globals.css` under `:root` (dark) and `html[data-theme="light"]`. The toggle is `components/theme-toggle.tsx`; the saved key is `vantage.theme`. Keep the bootstrap script in `app/layout.tsx` in sync with that key so there is no flash on reload.
