# TASK-E28 — Overnight track entry, genre styling and recovery

Date: 2026-11-22. Integrator: primary Codex agent. Scope: shared planner and account UX, model helpers, regression coverage, setup guidance and three rebuilt artifacts. Hosted recovery remains an open acceptance item.

## 1. Middleware & Ingestion Analysis

Local implementation and synthetic tests are authorized. E28-S1 precedes E28-S2. E28-S3 preserves literal genre names and independent section controls. E28-S4 covers the website and connected HTML. Provider/dashboard changes, hosted tests that send mail or change passwords, and deployment require separate authorization.

## 2. RAG & Memory Strategy

Used the [handoff](planner-improvements-handoff.md), [current state](../current-state.md), [backlog](../../backlog.md#e28--recovery-overnight-track-entry-and-genre-styling), repository source and pinned Supabase SDK. The baseline Chromium direct-file editor placed `00:05` ahead of `23:30`; the old dialog assigned day zero to fresh entries. The model already sorted absolute minutes correctly. The new dialog suggests the occurrence nearest the final track’s explicit end or start evidence, in whole days, and exposes manual overrides. Unknown endings use the browser clock. Legacy note clock alignment precedes computing the fallback, and estimated endings never become explicit defaults.

The pinned SDK supports `verifyOtp` with `type: 'recovery'` and issues a session. Recovery uses an isolated, memory-only SDK client for that session. The browser tests route Supabase requests to synthetic responses. The actual project mail template and sender were outside the authorized local scope. [Supabase template options](https://supabase.com/docs/guides/auth/auth-email-templates), [SMTP requirements](https://supabase.com/docs/guides/auth/auth-smtp).

## 3. Orchestration & MAG Blueprint

One integrator reproduced the editor bug, implemented timing and chaining, then integrated category cues and the recovery flow. The website, local-only HTML and connected HTML use the same Svelte views and timing model.

## 4. Tools, Skills & Harness Definition

The host catalog listed `set-notes-parser` and `standalone-html-release`. Both repository packages were opened and applied. Local source inspection, Node, pinned pnpm and Playwright Chromium supplied the evidence. Existing synthetic notes and account fixtures were extended for the new cases.

## 5. MCP Architecture

Local source and synthetic browser routes cover implementation verification. Hosted prerequisites are documented in [Supabase setup](../supabase-setup.md#password-recovery-by-code).

## 6. Lifecycle Hooks (Observability)

The fixed workflow runner records operation IDs and exit status. The direct browser baseline reproduced the regression before builds changed. An initial type check caught a Svelte attribute expression in the code-input pattern, which was corrected. A focused browser run caught a reload race in the phone test’s drawer setup, which now waits for the control. The release gate passed with report `08e1dd96-1c38-49e6-a518-6af28c05164c` in ignored local evidence. The runner used pnpm 12.11.2 from the local cache.

## 7. Guardrails Inspection

- **PASS** for documentation links, privacy scan, workflow tooling, type checks, 36 Node model/database/packaging tests, all three builds, offline structure, 94 Chromium checks and byte-for-byte offline reproducibility. The supplemental connected HTML structural check passed. Both HTML files contain one embedded script. The local-only browser contexts audited requests with networking disabled.
- **S1/S2** verified on the local website and direct-file editions at 390×844 and 1280×900. Website and local-only HTML also passed at 1280×600. Browser evidence includes saved minutes `1410` and `1445`, `00:00` at 30/35 of the displayed interval, reload order, exact-midnight entry, explicit crossing end, earlier day override, chained defaults across filters and insertion order, plan-scoped canceled drafts and editable saved day offsets. Model tests cover fallback after imported clock alignment and preservation of source provenance. Existing browser coverage passed for keyboard selection, sticky scrolling, imports, copy/search, and storage denial.
- **S3** verified for separate red `Hip hop` and `100` controls, contiguous transitions, a real gap, visible `100` labels, peak styling, and Dark, Light and System themes. Imported `100` and re-entry after a red-category gap have model coverage.
- **S4** verified using the bundled pinned SDK with mocked Auth responses on the website and direct-file connected editions, desktop and phone. Coverage includes generic request responses, invalid/expired/used codes, retry/rate-limit/network responses, a mismatched recovery identity, password length and confirmation, cancellation, reload and normal sign-in. The mock verified that the password update used only the validated user’s access token and that the old password failed while the new password reopened the same synthetic plan. No hosted delivery or Auth behavior is inferred from the mock.
- **Self-review [PASS] for local scope.** The primary Codex integrator checked scope, model/display boundaries, plan isolation, direct-file behavior, documentation and regressions. Existing hosted E14/E15/E16 and native accessibility checks remain open. There was no independent review.

## 8. Final Validated Deliverable

[Website](../../dist/site/index.html), [local HTML](../../dist/party-map.html), [connected HTML](../../dist/party-map-connected.html), [setup requirements](../supabase-setup.md#password-recovery-by-code). E28-S4 hosted acceptance requires an authorized project with a reset template displaying `{{ .Token }}`, eligible SMTP delivery, and a disposable account and inbox. On each connected surface, verify receipt, reset, rejection of the prior password and successful sign-in with access to the same synthetic plan. The reported hosted failure stage remains unknown. E15-S2-T2 tracks the hosted configuration and verification.
