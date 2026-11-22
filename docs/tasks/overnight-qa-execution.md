# TASK-E28-MIDNIGHT — Saved midnight diagnosis and QA

Date: 2026-11-22. Integrator: primary Codex agent. Scope includes the user-selected website plan read-only, synthetic regressions across three local outputs, and the plan-actions menu accessibility correction. See the [follow-up plan](../../plan.md#follow-up--midnight-on-a-saved-plan-2026-11-22) and [QA checklist](../overnight-qa.md).

## 1. Middleware and ingestion

Verify exact midnight, persistence, ruler geometry and the correction of an already-saved wrong day. Read the selected plan through the user's authorized in-app browser session. Use synthetic plans for saves, export/restore, storage-denial and mocked Auth. Review the hosted prerequisites independently of the saved-plan diagnosis.

## 2. Evidence and decisions

The user signed in and selected the plan in the ChatGPT in-app browser at the local website. The selected plan reproduced the same saved-day problem as the synthetic fixture. The affected midnight entry appeared first in the ruler and the editor confirmed that its stored day placed it before the intended night sequence. The editor was canceled after each read. Private titles, times other than the reported reproduction, account identifiers and data exports were omitted from this record. The timestamp at which the affected day was originally saved is unknown.

The renderer correctly sorts what it was given. Keeping the day editable supports explicit repair and deliberate early inserts. The synthetic baseline also exposed a stacking issue where the sticky timeline covered the plan-actions menu. Raised the menu above the ruler so pointer users can export or restore around a saved correction.

## 3. Orchestration

One integrator ran the baseline, inspected the app, corrected the menu layering, and reran the local release gate. The plan document schema and inference rules required no timing changes for this diagnosis.

## 4. Tools and coverage

Playwright Chromium ran the website and both actual direct-file outputs. Each output ran at 1280×900, 390×844 and 1280×600. The local-only contexts blocked and audited automatic network requests. Connected browser tests used synthetic accounts. The ChatGPT in-app browser blocked direct file URLs and accepted the local HTTP website for the user-led sign-in and read-only inspection.

## 5. Access boundaries

No hosted mail, password resets or dashboard changes were required to inspect saved timing. Hosted recovery remains blocked pending separate authorization and a confirmed compatible sender/template with a disposable account and inbox.

## 6. Lifecycle evidence

The first focused run passed the exact-midnight case on all nine surface/viewport combinations. It exposed the export menu stacking issue and a test assertion that could match the plan heading before the save acknowledgment. The repaired regression waits for the actual toolbar status before reloading.

## 7. Guardrails and review

- **PASS · QA-01.** On each of the nine Chromium edition/viewport combinations, `23:35` to `00:00` spanned 25 minutes and `23:00` to `00:00` spanned 60 minutes. After adding `00:05`, the `00:00` tick moved to 25/30 of the first range. Selection and order survived readback.
- **PASS · QA-02 synthetic correction.** Wrong-day data reopened with its original ordering. Editing only the explicitly selected day and titles preserved the existing IDs and yielded `1415` and `1440` in the downloaded JSON. Restoring the actual download as a new plan reproduced the correct order and interval across all nine combinations. The user-selected website plan independently showed the same stored-day cause on read-only inspection.
- **PASS · QA-03 through QA-05 automated coverage.** Existing regressions passed for chaining and fallbacks, draft isolation, earlier inserts, overnight ends, backward-end validation, genre and peak cues, themes, keyboard/touch, sticky scrolling, notes and import errors, backup, edited copy/search, session-only storage, connected offline replay, and mocked recovery. These results cover the checked-in cases. The combined pasted and `.txt` checklist fixture was not replayed manually during this follow-up.
- **BLOCKED · hosted recovery.** An authorized disposable account, inbox and confirmed template/sender are still required for real recovery and account-isolation testing. The saved plan inspection was a read-only Auth session, with no recovery request.
- **PASS · local release gate.** All 11 operations passed under report `84790ac2-ee7b-467d-acdf-528d942de18c`, including 36 Node tests, 118 Chromium tests, all three builds, structure and offline reproducibility. The site entrypoint SHA-256 is `ff37b1a927ada36d71019810047b681dde6bf3da6b34501d3925dda98315ff0b`, the local HTML is `b7d1ec44ef073b3483aef6d88d48a6f6b27a4c264f02d6558e29f303b3992860`, and the connected HTML is `2fc9b23f0c2ab91015a0ab2e56bf155f4b0a263c4606587be339a843cd9ee2d7`.
- **Self-review [PASS]** for diagnosis, local menu correction and regression evidence. The affected plan awaits an explicit correction and readback at the user's direction. Hosted recovery and native accessibility remain open.

## 8. Deliverable and disposition

The cause of the user-selected plan's ordering is confirmed. Existing track data requires an explicit day correction for each intended after-midnight entry. The user-selected plan was inspected read-only and its saved correction remains pending. [Focused browser regressions](../../tests/browser/overnight.spec.ts).
