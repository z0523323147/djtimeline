# TASK-E28-PLAN — Party Map execution handoff

Date: 2026-11-22. Owner: primary Codex agent. Status: plan and backlog prepared. Implementation is queued under E28.

**Follow-up for the execution chat.** E28 was subsequently implemented locally. A saved plan was reported to still show incorrect overnight ordering. Use the [current fix plan](../../plan.md#follow-up--midnight-on-a-saved-plan-2026-11-22), [QA instructions](../overnight-qa.md) and [implementation evidence](planner-improvements.md) for that report. The brief below is the original E28 handoff.

## Paste into the new chat

> Execute E28 in this Party Map project. Read `AGENTS.md`, `README.md`, `plan.md`, `backlog.md`, `docs/current-state.md`, and `docs/tasks/planner-improvements-handoff.md`. Fix overnight track ordering first, then prefill each fresh Add track from the previous chronological track’s explicit end, including the day offset. Give the literal genre `100` the same red styling and entry/exit treatment as Hip-hop while preserving its own label. Implement Supabase password recovery for the website and connected HTML, prioritizing an in-app recovery code if it works with the pinned SDK and mail configuration. Proceed with local implementation and tests while any hosted prerequisites are pending. Use the acceptance criteria in E28, preserve the shared Astro/Svelte source and all three build contracts, and record actual verification and any remaining hosted blocker. Obtain separate authorization for dashboard/provider changes, hosted tests that send mail or change passwords, and deployment.

## 1. Scope and acceptance

The four requested outcomes are tracked in [plan](../../plan.md#next-execution-slice--recovery-overnight-timing-and-genre-styling-2026-11-22) and [backlog](../../backlog.md#e28--recovery-overnight-track-entry-and-genre-styling). This planning task owns those two documents and this record. The execution chat owns the app source, focused regression tests, appropriate setup guidance and rebuilt outputs. The local work is allowed. Hosted delivery, template/provider edits and any deploy have their own authorization and access requirements.

## 2. Evidence and assumptions

- **Password recovery.** [AccountService](../../src/lib/account.ts) exposes sign-in and sign-up with no reset method. The [Supabase adapter](../../src/lib/supabase.ts) has URL session detection disabled and the [setup guide](../supabase-setup.md) documents manual recovery and the original SMTP-free login choice. The app gap is confirmed by inspection. The cause of the reported reset failure and actual provider, template and mail-delivery settings are unverified. Supabase’s built-in sender is restricted to team addresses. [Supabase SMTP documentation](https://supabase.com/docs/guides/auth/auth-smtp).
- **Overnight ordering.** [TrackDialog](../../src/components/TrackDialog.svelte) defaults fresh entries to the browser clock on day zero and exposes manual day controls. [Documents](../../src/lib/documents.ts) already store absolute minutes and sort tracks by start. The [existing model test](../../tests/track-first.test.ts) covers a correctly offset `00:03`, so reproduce the normal editor path before changing the ruler. Check whether the reported display issue comes from stored offsets, derived intervals, rendering or a combination.
- **Previous end.** The proposed default uses the final track’s explicit end from the current document. With an empty plan or an unknown or estimated final end, use an editable current-time default. Preserve deliberate drafts and keep explicit earlier insertion available. Confirm day inference around midnight with tests and visibly expose the suggested day.
- **Genre `100`.** Interpret `100` as the literal genre name, with Hip-hop’s appearance and transition behavior. The [timeline helpers](../../src/lib/timeline.ts) currently recognize Hip-hop spelling variants. [PartyPage](../../src/views/PartyPage.svelte) uses that classification for color and label formatting. Keep genre identity and visual category distinct so the visible `100` name survives.

## 3. Execution order and ownership

One integrator. First add a failing editor regression for S1, then implement S1 and S2 together where they share timing context. Source entry points are [CloudPlanWorkspace](../../src/views/CloudPlanWorkspace.svelte), [TrackDialog](../../src/components/TrackDialog.svelte), [documents](../../src/lib/documents.ts) and [PartyPage](../../src/views/PartyPage.svelte). After the imported-clock choice, compute creation defaults from the aligned document. Use current plan order rather than filtered or selected tracks. Keep saved day offsets and allow explicit correction through Edit track.

S3 can be implemented independently in the [timeline helpers](../../src/lib/timeline.ts), [ruler and section controls](../../src/views/PartyPage.svelte), and [theme tokens](../../src/styles/tokens.css). Inspect current transition render paths and consumers before expanding the classifier. Preserve filter names, selectable sections and the peak cue.

S4 local work belongs in the existing [AccountArea](../../src/views/AccountArea.svelte), [account service](../../src/lib/account.ts), [Supabase adapter](../../src/lib/supabase.ts) and relevant [auth fixtures](../../tests/browser/cloud-fixture.ts). Use the [account browser tests](../../tests/browser/account.spec.ts) for reset and session regressions. Keep the new-password form tied to a verified recovery attempt. Guard the normal private workspace from early auth events during verification and cover cancellation, reload and account switching. Treat reset credentials as ephemeral and use password confirmation and the existing new-password minimum consistently.

## 4. Checks and tools

Use the [project workflow](../agentic-workflow.md) and [gate categories](../workflow-gates.md). For execution, run the relevant local state/UI and release gates, including type checks, Node tests, all three builds, Playwright and offline structure/reproducibility checks. Verify the exact scenario through normal UI entry points on the website and direct-file builds at 390×844 and 1280×900, plus a short viewport. Use synthetic notes and users. Check rollover, saved documents after reload, unknown ends, keyboard/touch selection, import/cancel, edited copy and Google search, and storage-denial behavior where touched. Record supported skills from the new chat’s catalog or the actual manual reads.

## 5. Hosted dependencies

Read-only product documentation grounds the plan. A recovery code is the proposed shared flow. Confirm that the pinned SDK and test project support using `resetPasswordForEmail`, a recovery template containing the email code, `verifyOtp` with recovery type and `updateUser` before committing to the flow. Prove it in authorized staging with a disposable inbox/account. If the installation uses a hosted callback, explicitly validate its redirect allowlist and document connected-file support before claiming parity. Keep sender credentials, reset codes, passwords, session data and private plan contents out of the record. Track production configuration and delivery under E15-S2-T2. [Supabase SDK reset](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail), [verification API](https://supabase.com/docs/reference/javascript/auth-verifyotp), [email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [redirect configuration](https://supabase.com/docs/guides/auth/redirect-urls), [SMTP documentation](https://supabase.com/docs/guides/auth/auth-smtp).

## 6. Planning evidence

Planning used repository inspection, official Supabase documentation and the local `docs` workflow gate under `TASK-E28-PLAN`. The initial run passed links and privacy but could not initialize a disposable Git repository for a tooling test under the sandbox. The approved rerun (`adbc2ace-9fd9-4c87-ba9a-072a127b1843`) passed all three checks. Hosted account and dashboard access were outside the planning scope.

## 7. Review

**PASS, planning self-review by the primary Codex agent.** The four requests map to testable backlog stories, each with a source entry point and completion evidence. The `100` interpretation and unknown-end fallback are stated as planning decisions. Product builds, browser scenarios and hosted verification belong to the implementation stories. Report actual local and hosted outcomes in the next chat.

## 8. Deliverables

The [plan](../../plan.md), [four backlog stories](../../backlog.md#e28--recovery-overnight-track-entry-and-genre-styling), and paste-ready brief above are the execution inputs. The first implementation checkpoint is a reproducible `23:30` → `00:05` editor failure with saved offsets and ruler behavior recorded from synthetic data.
