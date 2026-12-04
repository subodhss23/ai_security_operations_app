# Vantage — Security

**Application:** Vantage — AI Security Operations Console  
**Path:** `/Users/letmein/Desktop/deepseek_workspace/ai_app_security_hy4_flash/ai_security_operations_app`  
**Review date:** 2026-12-01  
**Status:** Local training/demonstration console. Not production-hardened.

---

## 1. Scope and security posture

Vantage is a local-first analyst console built to practise AI-security operations against a fictional tenant (`Meridian AI`). It has no backend, no database, no real model provider and no production integrations.

That makes several classes of risk **structurally absent**:

- No server-side data store to breach.
- No real prompts, secrets, customer records or model credentials.
- No SQL, shell execution, file upload or server-side request path.
- No authentication tokens, payment data or regulated personal data.
- No cross-tenant production boundary.

It also means the application does **not** yet provide a real security boundary. The login is a display identity; the browser owns all state. This document distinguishes what is implemented from what is deliberately deferred.

---

## 2. Trust boundaries and data flow

```mermaid
flowchart LR
    A[Analyst browser] --> B[Login screen<br/>client identity]
    B --> C[Console shell]
    C --> D[React surfaces]
    D --> E[Reducer store]
    E --> F[(localStorage<br/>vantage.session.v3)]
    C --> G[Theme cookie<br/>vantage.theme]
    C --> H[Google Fonts CDN]
    E --> I[Synthetic telemetry engine]
    I --> E
```

**Trust boundaries**

1. **Browser ↔ localStorage** — all operational state is client-controlled and editable through developer tools.
2. **Browser ↔ Google Fonts** — the only outbound request made by the app; no application data is sent.
3. **Analyst identity ↔ console** — role and name are selected client-side and are not verified.
4. **Future backend boundary** — not implemented; see §10.

**Data classification**

| Data | Classification | Storage |
|---|---|---|
| Analyst name, role, shift | Low / display identity | `localStorage` (`vantage.session.v3`) |
| Alerts, cases, notes, tasks, evidence hashes | Synthetic operational data | `localStorage` |
| Theme preference | Low | Cookie + `localStorage` (`vantage.theme`) |
| Tour completion | Low | `localStorage` (`vantage.tour.v1`) |
| Credentials, API secrets, customer PII | None | Not collected |

---

## 3. Security fixes applied

These are changes made in the current codebase, not aspirational items.

| # | Fix | Where | Effect |
|---|---|---|---|
| 1 | Added security response headers | `next.config.ts` | `nosniff`, frame denial, referrer policy, permissions policy, COOP, CORP, noindex |
| 2 | Disabled framework fingerprint | `next.config.ts` | `poweredByHeader: false` removes `X-Powered-By` |
| 3 | Added a partial CSP | `next.config.ts` | Blocks framing, `<base>` hijack, plugin content and cross-origin form posts |
| 4 | Added production HSTS | `next.config.ts` | `Strict-Transport-Security` only when `NODE_ENV=production` |
| 5 | Removed inline theme bootstrap | `app/layout.tsx` | Theme is read from a cookie server-side; no inline script and no theme flash |
| 6 | Cookie theme instead of script mutation | `components/theme-toggle.tsx` | `SameSite=Lax` cookie; no sensitive value |
| 7 | React-only rendering | All surfaces | No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function` or raw HTML injection |
| 8 | Safe free-text rendering | Login, notes, tasks, root cause, comments | React escapes all interpolated strings |
| 9 | Secret hygiene | `.gitignore` | Env files, keys, PEMs and local backups excluded |
| 10 | Dependency review | `npm audit` | Recorded below; no silent claim of a clean audit |

---

## 4. Security checks performed

| Check | Method | Result |
|---|---|---|
| Dangerous HTML sinks | `grep` for `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `document.write` | No matches |
| Raw network calls | `grep` for `fetch`, `axios`, `http://`, `https://` | Only Google Fonts links; no application data calls |
| Stored XSS | Entered `<img src=x onerror=alert(1)>` in analyst name and case note | Rendered as text; **0 dialogs**, **0 injected `<img>` nodes** |
| Secret scan | Pattern scan for API keys, private keys, passwords | No matches |
| Header verification | `curl -I` against production server | All headers below present |
| Type safety | `npm run typecheck` | Pass |
| Production build | `npm run build` | Pass |
| Dependency audit | `npm audit` | 1 moderate advisory group against Next 16.4.4, no fix available at review time |
| Route guard review | Console layout redirects unauthenticated analysts to `/login` | Client-side only; not a security boundary |
| Storage review | `localStorage` keys inspected | Synthetic state only; no secrets or tokens |
| Third-party review | Layout font links | Google Fonts CSS + font files only |

### Verified response headers

```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
X-Robots-Tag: noindex, nofollow
Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'
Strict-Transport-Security: max-age=63072000; includeSubDomains   # production
```

`X-Powered-By` is absent.

---

## 5. Threat model

### Assets

- Synthetic operational state: alerts, cases, tasks, notes, evidence hashes, audit entries.
- Analyst display identity and role.
- Local browser storage and theme cookie.
- The credibility of the training workflow (a user must not be able to “resolve” a ticket without doing the work).

### Adversaries

| Adversary | Capability | Relevant risk |
|---|---|---|
| Curious local user | DevTools, localStorage editing | Falsify case status, evidence, audit |
| Malicious input author | Controls note/task/title strings | Stored XSS if rendering is unsafe |
| Network observer | Local HTTP traffic | Theme cookie is not sensitive; no auth token exists |
| Supply-chain attacker | npm dependency compromise | Build-time code execution; audit/monitoring required |
| Future multi-user deployment | Shared server, real data | No RBAC, tenant isolation or server validation today |

### STRIDE summary

| Threat | Current exposure | Notes |
|---|---|---|
| **Spoofing** | High | Any name/role can be selected; no verification |
| **Tampering** | High | localStorage is fully client-editable |
| **Repudiation** | High | Audit entries are client-side and can be altered |
| **Information disclosure** | Low | Synthetic data only; no secrets |
| **Denial of service** | Low | Local only; bounded arrays |
| **Elevation of privilege** | High | No RBAC; every analyst sees every action |

These are acceptable for a local training environment and **not** acceptable for a production SOC.

---

## 6. Implemented controls in detail

### 6.1 Rendering and input

- All dynamic text is rendered through React JSX; no raw HTML injection.
- No `dangerouslySetInnerHTML` or `innerHTML` in the codebase.
- No `eval`, `new Function` or dynamic code execution.
- Notes, task titles, root cause and analyst name are treated as text.
- No file upload, URL fetch or server-side query parsing.

**Gap:** inputs do not yet enforce server-side length/content validation. Add `maxLength` and a schema when a backend is introduced.

### 6.2 Transport and headers

- `X-Frame-Options: DENY` and CSP `frame-ancestors 'none'` prevent framing.
- `nosniff` prevents MIME confusion.
- `Referrer-Policy` limits referrer leakage.
- `Permissions-Policy` disables camera, microphone, geolocation, payment and USB.
- `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy` isolate the browsing context.
- `X-Robots-Tag: noindex, nofollow` keeps the console out of indexes.
- HSTS is emitted in production.

**Gap:** the CSP does not define `script-src` or `style-src`. Next.js injects bootstrap scripts and styles; a strict policy needs a nonce/hash design. The current CSP is a defence-in-depth subset, not a complete XSS policy.

### 6.3 Cookies and local storage

- `vantage.theme` is `SameSite=Lax`, path `/`, one-year max-age.
- It contains only `dark`/`light`, not a session or secret.
- It is not `HttpOnly` because the client toggle writes it; this is acceptable for a non-sensitive preference.
- `vantage.session.v3`, `vantage.theme` and `vantage.tour.v1` contain synthetic state only.
- Reset clears session state; theme and tour preference persist by design.
- Case evidence packs are hashed in the browser with SHA-256 and the digest is written to the audit trail. This is an integrity aid, not a tamper-proof chain of custody.
- Destructive actions are routed through the client-side approval queue. It provides workflow discipline, **not** an authorization boundary; approvals are stored in the same editable localStorage state.

**Gap:** localStorage is not integrity-protected. A user can edit any case, evidence hash or audit row. Treat the UI as a training aid, not an evidentiary system.

### 6.4 Dependencies

`npm audit` at review time:

- **1 moderate** advisory group against `next@16.4.4` (information disclosure/cache issues and SVG image-optimization bypass).
- npm reported **no fix available** for the installed version at review time.
- No high or critical advisories were reported.

**Action:** track Next releases, upgrade when a patched version is available, and re-run `npm audit` in CI.

### 6.5 Third parties

- Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`) are loaded from the browser.
- No prompt, alert, case or analyst data is sent.
- For air-gapped or privacy-sensitive deployments, self-host the fonts and remove the external preconnect/link.

---

## 7. Findings and residual risk

| ID | Severity | Finding | Status |
|---|---|---|---|
| SEC-01 | **Critical** | No real authentication or authorization; login is a display identity | Open — deferred |
| SEC-02 | **High** | All state is client-side and tamperable; audit is not append-only at rest | Open — deferred |
| SEC-03 | **High** | No server-side RBAC/tenant isolation | Open — deferred |
| SEC-04 | **Medium** | Next 16.4.4 advisory group; no fix available at review time | Open — monitor |
| SEC-05 | **Medium** | CSP lacks `script-src`/`style-src`; Next inline bootstrap not nonce-protected | Open — hardening |
| SEC-06 | **Low** | Theme cookie is not `HttpOnly`/`Secure` on local HTTP (non-sensitive) | Accepted |
| SEC-07 | **Low** | Google Fonts external dependency | Accepted — self-host for production |
| SEC-08 | **Low** | No rate limiting or abuse controls (local only) | Open — with backend |
| SEC-09 | **Low** | No automated security regression suite | Open — CI backlog |

---

## 8. What is deliberately not implemented

- Authentication provider, session tokens or MFA.
- Server database and migrations.
- RBAC and tenant scoping.
- Server-side validation and audit persistence.
- Approval workflow enforced outside the browser.
- SIEM/ticketing/identity integrations.
- File upload or model-gateway proxying.
- Payment or billing.

These are product-scope decisions for this local training build, not claims that they are unnecessary.

---

## 9. Security checklist for every new feature

Before merging a change:

- [ ] No `dangerouslySetInnerHTML`, `innerHTML`, `eval` or dynamic code execution.
- [ ] All user-controlled strings rendered through React or escaped.
- [ ] No secrets, tokens or real customer data in source, fixtures or localStorage.
- [ ] New outbound requests documented and allowlisted.
- [ ] New state-changing actions audited with actor and timestamp.
- [ ] Destructive actions require confirmation or approval.
- [ ] New route respects the console guard; if auth is added, enforce it server-side.
- [ ] `npm run typecheck` and `npm run build` pass.
- [ ] `npm audit` reviewed.
- [ ] Headers still present after deployment.
- [ ] Keyboard/focus behaviour checked for new overlays and drawers.

---

## 10. Production hardening path

### P0 — before any real deployment

1. Replace client login with a real identity provider and server-side sessions.
2. Move state to Postgres (or SQLite for single-user) with migrations and server validation.
3. Implement RBAC (analyst, responder, lead, admin) and tenant scoping.
4. Enforce approval gates server-side for destructive actions.
5. Persist audit entries with append-only storage and tamper evidence.
6. Add a nonce/hash CSP and remove `unsafe-inline` requirements.
7. Add rate limiting, request size limits and CSRF protection for mutations.
8. Run a dependency and container scan in CI.

### P1 — operational hardening

1. Self-host fonts and remove external preconnects.
2. Add security headers tests and header snapshots in CI.
3. Add Playwright security regression tests (XSS payloads, route guards, approval bypass).
4. Add structured audit export with signatures.
5. Add secret scanning and dependency review to CI.
6. Add session timeout, re-authentication for destructive actions and step-up auth.

### P2 — maturity

1. Threat-model review for each new connector.
2. Red-team the ticket workflow for false closure.
3. Add data retention and deletion policy.
4. Add observability for security events.
5. Commission an external penetration test before production use.

---

## 11. Verification commands

```bash
cd /Users/letmein/Desktop/deepseek_workspace/ai_app_security_hy4_flash/ai_security_operations_app

npm run typecheck
npm run build
npm audit

# Header check (production server)
npm start
curl -sI http://localhost:3012/login | grep -Ei \
  "content-security|x-frame|x-content|referrer|permissions-policy|cross-origin|x-robots|strict-transport|x-powered"

# Dangerous sink scan
grep -rn "dangerouslySetInnerHTML\|innerHTML\|eval(\|new Function" \
  app components lib --include="*.ts" --include="*.tsx"
```

The review server was stopped after verification. Port **3012** is free.
