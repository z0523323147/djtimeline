# QA instructions — overnight timeline and E28 regressions

Use this checklist with the [saved-plan fix plan](../plan.md#follow-up--midnight-on-a-saved-plan-2026-11-22) and [E28 acceptance criteria](../backlog.md#e28--recovery-overnight-track-entry-and-genre-styling). Record PASS, FAIL or BLOCKED per case, with the edition, build identifier or file hash, browser, viewport, steps, expected and observed result. Record track titles and saved timing from synthetic plans only.

The [execution record](tasks/overnight-qa-execution.md) covers the selected plan's read-only diagnosis, the synthetic correction and the rebuilt outputs.

## Set up the test surfaces

1. Use the documented Node and pinned pnpm toolchain. Serve `dist/site/` locally and open each standalone output directly in Chrome using `file://`. Identify which build is actually open before testing an existing plan. The three outputs share source but can be opened from different build dates. [Build instructions](../README.md#build-and-download).
2. Run timeline and Add track cases on the website, local HTML and connected HTML at 1280×900 and 390×844. Repeat the timeline and dialog layout checks at 1280×600. Use mock accounts for automated connected tests and an authorized staging account for real hosted checks. Open the standalone local HTML in a clean browser context with networking disabled and record any automatic requests.
3. Open the user's latest saved plan read-only where available. Select the plan with the most recent saved update, and record the edition and whether the timeline is already wrong on open. Compare the visible midnight order, labels and the saved Start day values from Edit track, then cancel. Use a synthetic plan for saving, reloading, sign-out, storage-denial or recovery tests.

## QA-01 — New plan at midnight

1. Create a synthetic plan. Treat 4 April 2025 as its first day. Add a House track at `23:35`, with **Start day** set to **First day** and no end.
2. Add a Hip-hop track at `00:00` without changing the suggested Start day. Expect **+ 1 day**. Save. Expect the first track above the second, the ruler to run `23:35` → `00:00`, and the midnight mark to sit at the right endpoint. Inspect synthetic saved starts `1415` and `1440`. The span is exactly 25 minutes.
3. Add a `00:05` track on day 1. Midnight should now sit at 25/30 of the range when the label fits. Select each available ruler section, then reload/reopen and verify order, geometry and selection behavior again. Repeat the main case with `23:00` → `00:00`, expecting a 60-minute span.

## QA-02 — Existing plans and edit correction

1. Reopen a synthetic saved plan with correct `23:35` and `00:00` offsets. Edit both titles with the same timing and confirm the offsets survive save/reload. Export JSON and restore into a new plan, then compare the order and interval.
2. Reopen a fixture where `00:00` was incorrectly saved as day 0. Confirm the older data explains the wrong ordering. In Edit track, set **Start day** to **+ 1 day**, save, reopen, and verify a 25-minute interval with the same track identity. Check there is no silent rewrite on open.
3. Try a deliberate earlier insert at `23:20` on day 0 after adding the midnight tracks. Confirm it slots before `23:35`. Enter an explicit end of `00:05` for a track starting `23:55` and verify next-day end and an explicit 10-minute duration. Test an overlap and a backward same-day end, then confirm the previous plan stays intact.

## QA-03 — Start from the previous end

1. In a fresh plan, save a track from `23:55` to `00:05` on the next day. Open **Add track** and verify the defaults are `00:05` and **+ 1 day**. Change both deliberately, cancel and reopen to verify the plan-scoped draft restores those values. Switch plans and verify the other plan gets its own defaults.
2. Verify the same default while a different genre is selected or the latest track is filtered out. Insert an earlier track and verify the default still comes from the chronological tail. In an empty plan or a plan whose final end is unknown or estimated, expect the editable current clock with the suggested day. Confirm that editing an existing track preserves its start/end unless changed explicitly.

## QA-04 — Genre, timeline and core interactions

- Add consecutive Hip hop, `100`, and House sections, then repeat with a real gap between Hip hop and `100`. Confirm shared red styling, a distinct `100` label in filters/details, continuous category cues when adjoining and exit/re-entry across a gap. Verify peak styling remains visible. Repeat with Dark, Light and System themes.
- Check the sticky timeline above tracks, Full scale, selection and scroll-follow. Use click, tap, Enter and Space. Verify the large section controls remain usable for narrow bars and that no label collision, clipped dialog or horizontal scrolling blocks a task on the tested viewports.
- Import pasted notes and a `.txt` with `23:35` and `00:00` markers, a genre line `(100)`, and multilingual track titles with parentheses. Check inherited genre/time, flags, rollover and unknown or `~` estimated endings. Cancel a preview and verify the original plan survives. Separately test an ambiguous 12-hour import and its clock-choice prompt.
- Edit a title, copy it and confirm **Find** opens a correctly encoded Google query for the edited title. Verify filter counts and numbering, JSON export/restore, and that no plan changes occur when selecting a ruler section. On denied storage, verify the app reports session-only behavior. On connected HTML, verify a synthetic pending edit survives an offline reopen and reconciles after reconnect under the same account.

## QA-05 — Supabase password recovery

- On the website and connected HTML, with mocked Auth, request a code for known and unknown emails. Expect a generic response for both. Test wrong, expired and reused codes, rate limits, network errors, resend, password confirmation/minimum, cancellation, reload and account switching. Expect no private workspace or password change until the intended account has a validated recovery session.
- In separately authorized staging with a disposable account and inbox, verify that the mail arrives, the code completes recovery from each connected surface, the old password fails and the new password reopens the same saved synthetic plan. Verify a second account cannot see that plan. Mark hosted recovery **BLOCKED** if the sender, template or test authorization is unavailable. Keep codes, emails, credentials and sessions out of the QA record. [Supabase setup](supabase-setup.md#password-recovery-by-code).
- On local-only HTML with networking disabled, confirm plan creation and the timeline still work and opening the file generates no Auth requests.

## Automated checks and sign-off

Run the release gate after any implementation or build changes. It runs the checked-in docs, privacy, tooling, static/model, site/offline/connected build, browser, structural and reproducibility operations. Use the [gate guide](workflow-gates.md) for what each result establishes.

```powershell
node scripts/workflow/runner.mjs gate TASK-E28-MIDNIGHT release
```

Report manual cases and actual hosted results alongside CI/local results. Close the saved-plan report only after the affected path has a confirmed cause or an agreed disposition, and its expected order survives reopening. A synthetic pass is supporting evidence for the current build. Hosted recovery and existing E14/E15/E16 gates require their own evidence.

## Planning evidence — 2026-11-22

Primary Codex integrator, documentation scope. Inspected the current E28 implementation, existing tests and release skill. Ran a focused Chrome probe on the existing local-only direct-file artifact with the browser clock set to 4 April 2025 at 23:35 and then 5 April 2025 at 00:00. It passed order, ruler labels, saved minutes and reopen at 1280×900 and 390×844. This run used a fresh synthetic plan. QA-01 beyond that probe and the remaining QA cases are instructions for a future execution run.
