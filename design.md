# Vantage — Product Design

> **Vantage** is an internal AI security & trust operations console for **Meridian AI**, a fictional frontier lab. It gives one analyst visibility across every layer of a production AI stack — edge, prompt, model, tools/MCP, retrieval/memory, agents, data/supply chain, identity and infrastructure — and lets them triage, investigate and act.

Design status: **v1.0 — dark operator console**. No curriculum, no gamification, no points. The interface is a working tool, not a tutorial.

---

## 1. Visual thesis

A **control room**, not a marketing site. Near-black canvas, warm off-white type, hairline borders, one electric-lime signal colour used sparingly for state and emphasis. Dense but legible. Every surface should look like it was written by an engineer who has spent a night shift in a real SOC: fixed-width identifiers, precise timestamps, muted status colours, no decoration that does not carry information.

The emotional register is *quiet competence*. Confidence comes from information density and restraint, not from illustration or animation.

Anti-thesis (explicitly avoided):
- Generic purple/indigo SaaS gradients, glassmorphism cards, oversized rounded corners.
- Emoji, mascots, confetti, progress bars for "fun", celebratory microcopy.
- Purple/blue "AI" glows, neural-network hero graphics, glowing orbs.
- Fake notification counts that never change, decorative charts with no underlying data.

## 2. Palette (CSS custom properties — exact values)

```css
:root {
  --bg:        #08090b;   /* canvas */
  --bg-2:      #0b0d10;   /* recessed canvas / table stripes */
  --panel:     #0e1013;   /* cards */
  --panel-2:   #13161a;   /* raised panels, drawer */
  --panel-3:   #191d22;   /* hover, inputs */
  --line:      rgba(238, 240, 232, 0.10);
  --line-2:    rgba(238, 240, 232, 0.18);
  --line-3:    rgba(238, 240, 232, 0.30);
  --ink:       #f2f3ed;   /* primary type */
  --muted:     #a8aca5;   /* secondary type */
  --dim:       #747a75;   /* tertiary type, timestamps */
  --acc:       #c8f24a;   /* signal lime */
  --acc-dim:   #9bc436;
  --acc-on:    #0a0b08;
  --acc-soft:  rgba(200, 242, 74, 0.10);
  --acc-line:  rgba(200, 242, 74, 0.34);
  --crit:      #ff6b5e;   /* critical / malicious */
  --crit-soft: rgba(255, 107, 94, 0.12);
  --high:      #ff9e4a;
  --med:       #e8cf5a;
  --low:       #79c9ef;
  --info:      #a295f5;
  --ok:        #8cd39b;
  --ok-soft:   rgba(140, 211, 155, 0.11);
  --sans: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --serif: "Instrument Serif", Georgia, serif;
  --mono: "JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, monospace;
  --rail: 248px;
  --topbar: 56px;
  --r: 10px;
}
```

Contrast targets: primary ≥ 13:1, secondary ≥ 7:1, tertiary ≥ 4.5:1 on --bg/--panel. Status colours are always paired with text or shape, never colour alone.

## 3. Typography

| Role | Spec |
|---|---|
| Body | 13.5px / 1.55, weight 400, tracking −0.006em |
| Dense table | 12.5px / 1.45 |
| Page title | 25px, weight 600, tracking −0.03em |
| Section heading | 14px, weight 600, tracking −0.01em |
| Mono label / pill | 10.5px, tracking 0.10em, uppercase where appropriate |
| Table header | 10px mono, uppercase, tracking 0.12em, colour --dim |
| Code / trace payload | 12px mono / 1.7 |
| Numeric metrics | 26px, weight 500, tabular-nums, tracking −0.04em |
| Serif accent | Instrument Serif italic, used only for the wordmark tagline and 2–3 empty-state lines |

Weights: 400, 500, 600 only. Never 700 for body. Tabular numerals everywhere numbers change. No text truncation without a `title` attribute.

Fonts are loaded from Google Fonts via a stylesheet link in the root layout with system fallbacks, so the app still renders correctly offline.

## 4. Shell layout

```
┌──────────────┬────────────────────────────────────────────────────────────┐
│              │  TOPBAR  breadcrumb · PROD · region · clock · LIVE · ⌘K   │
│   LEFT RAIL  ├────────────────────────────────────────────────────────────┤
│  248px       │                                                          │
│              │  PAGE HEADER  title · description · primary actions      │
│  brand       │                                                          │
│  org line    │  CONTENT  cards / tables / workspaces                    │
│  nav groups  │                                                          │
│  live counts │                                                          │
│  analyst     │                                                          │
└──────────────┴────────────────────────────────────────────────────────────┘
```

- Left rail: fixed 248px, brand mark (lime 22px square with a simple SVG crosshair glyph), `VANTAGE` in 12px uppercase tracked, org line `Meridian AI · Security`, grouped navigation with numbered group labels (`01 MONITOR`, `02 RESPOND`, `03 SURFACE`, `04 GOVERN`, `05 SYSTEM`). Active nav item gets a 2px lime bar at the left edge and lime text. Live counts appear as mono numbers at the right edge, not as coloured bubbles.
- Topbar: sticky 56px, translucent blur, hairline bottom border. Breadcrumb left; right side has environment chip `PRODUCTION`, region selector, simulation clock (`UTC 14:32:08`), a LIVE/PAUSED control with a 5px lime pulse, speed control (1×/2×/4×), command palette button `⌘K`, notification bell with real alert count, analyst avatar with initials.
- Content: max-width 1440px, 28px side padding, 48px bottom padding. Wide tables get horizontal scroll inside their own container.
- Right inspector drawer: 580px, slides in over content, used consistently for alerts, requests/traces, cases, models, tools, documents, agents, keys and rules. Tabs inside the drawer. `Esc` closes. Focus trap; body scroll lock.
- Command palette: centred 640px modal, 16px input, keyboard list, `↑/↓/Enter/Esc`, jump to routes, alerts, cases, traces, models, tools.
- Toasts: bottom-right stack, max 3, auto-dismiss 4s, mono timestamps, no icons beyond a 1px state bar.

## 5. Component catalogue

**Card.** 1px `--line` border, `--r` radius, `--panel` background, 16–18px padding. A 1px inset top highlight (`inset 0 1px 0 rgba(255,255,255,.03)`). Hover only when interactive: border to `--line-2`, no translate.

**Metric tile.** Label in 10px mono uppercase, value 26px tabular, small delta line with sign and sparkline (inline SVG, 2px stroke). Critical state uses `--crit` text and `--crit-soft` background wash.

**Badges / pills.** 10.5px mono, 5px radius (not full-round except status dots), hairline border. Severity variants use their colour at 12% background + 70% text. Status uses a 6px dot plus label. No filled solid badges except the single lime "LIVE" chip.

**Data table.** 10px uppercase mono headers; 12.5px cells; 34px row height; hairline row separators; hover row background `--panel-2`; selected row gets a 2px lime left inset. First column often a mono ID. Right-aligned numeric columns. Sticky header inside scroll containers. Empty state: a single sentence in Instrument Serif italic plus one action.

**Filters.** Native `<select>` styled flat with mono text, plus segmented buttons for saved views. Active view = lime underline, not a filled pill.

**Trace waterfall.** Horizontal bars on a fixed 100% scale with segment labels in mono. Each span is clickable and opens detail. Injection/guardrail/tool spans carry a coloured 2px left border.

**Code / payload blocks.** `--bg-2` background, mono 12px, line-height 1.7, line numbers in `--dim` at 40px width. Redacted values render as `████████` with a tooltip explaining what was redacted and why.

**Charts.** Hand-rolled SVG only: stacked bar volume (24 buckets), donut (severity), heatmap (layer × hour), sparkline. No chart library, no animation on load beyond a 240ms opacity fade.

**Tabs.** 11px mono uppercase, 2px underline for active, dim for inactive. Tab count shown in parentheses when non-zero.

**Buttons.** 32px height, 8px radius, 1px border. Primary action uses `--acc` background with `--acc-on` text; destructive uses `--crit` border/text on transparent; ghost uses `--line`. All buttons have a visible focus ring: 2px `--acc` outline, offset 2px.

## 6. Motion

- Drawer: 220ms `cubic-bezier(.2,.8,.2,1)` translate + fade.
- Palette: 140ms fade + 6px translate.
- Toast: 180ms slide from bottom.
- Live pulse: 2s ease-in-out opacity on a 5px dot only.
- Table rows, cards: no entrance animation.
- `prefers-reduced-motion: reduce` disables all transitions and the live pulse.

## 7. Responsive

- ≥ 1280px: full rail, 3-column card grids, 2-column workspace panes.
- 1024–1279px: rail collapses to 64px icon-only; labels hidden; tooltips on hover.
- 720–1023px: rail becomes off-canvas drawer behind a scrim; topbar keeps clock + palette; tables scroll horizontally.
- ≤ 719px: single-column content, page header actions wrap, drawer becomes full-width, topbar breadcrumb truncated. No horizontal page overflow at any width. Touch targets ≥ 40px in the mobile rail.

## 8. Voice and content rhythm

Short, declarative sentences. Operator tone: precise, not cute. Prefer *alert, signal, disposition, containment, provenance, request, span, rule, kill switch, audit, ground truth* over *task, journey, delight, win*. Every label names a real object. Timestamps are ISO-like and always UTC. Identifiers look generated by a system, not written by a copywriter (`REQ-7F3A21`, `tr_01J9X2…`, `ALRT-2026-11-27-0417`).

Never claim a feature is "AI-powered" inside the product. Vantage monitors AI systems; it does not advertise itself as one.

## 9. Deliverable

A Next.js 16 App Router application with the above system expressed as CSS custom properties in `app/globals.css`, component primitives in `components/ui.tsx`, and page-level composition. No external UI kit, no icon library (icons are hand-drawn inline SVG), no chart library. Both the visual system and the data model must survive a browser refresh.


## 10. Theme modes and the feature tour

**Theme.** Dark is the default. Light mode is a full second token set on `html[data-theme="light"]`: warm paper surfaces, dark olive accent, darker severity colours for contrast. The toggle lives in the topbar, writes `vantage.theme`, and a small bootstrap script in the root layout applies the saved value before paint.

**Feature tour.** The console teaches itself through an 18-stop tour in `components/guide.tsx` — one stop per rail tab, from Command center to Settings. Each stop:

- spotlights the matching `[data-tour]` nav item,
- positions the card beside it,
- states what the surface is for and one action to try,
- offers Skip, Back, Next, and Open this tab.

It opens automatically once per browser (`vantage.tour.v1`) and is replayed from the **Tour** button in the topbar. The tour is capped at 18 stops by design; it is an orientation, not a course.

The card uses the same panel, hairline, mono-kicker, and accent grammar as the rest of the console. On mobile the spotlight is suppressed and the card docks to the bottom of the viewport.
