---
name: party-map-ux
description: Change or review Party Map screens - timeline ruler, genre colors, track list, dialogs, menus, touch targets and mobile layout - while keeping the overview-first DJ workflow.
---

Read root AGENTS.md, docs/current-state.md and the views you touch (src/views/PartyPage.svelte, TracksPage.svelte, CloudPlanWorkspace.svelte, src/components/*) before changing UI. The website, local and connected HTML builds share these components; never fork UI per build.

Before building anything visible, agree the change with the user and show a mockup; wait for approval. After building, compare the result with the approved mockup and report differences honestly.

Keep the dark single-page layout: full-width timeline above tracks on desktop and phone, no Party/Tracks tabs. Prefer plain wording, readable text and 44px primary controls. Colors come from tokens in src/styles/tokens.css and must be defined for dark and light themes. Genre colors are user groups (src/lib/genre-colors.ts); the red group also drives the In/Out arrows. Keep timing/genre logic DOM-independent in src/lib and pass settings in rather than reading storage there.

Treat imported/saved text as untrusted (textContent, no HTML interpolation). Storage can be missing or blocked: fall back to defaults and say so instead of failing.

Verify at 1280x900 and 390x844 (plus a short viewport when layout changes): click, tap, Enter and Space, focus states, both themes. Run pnpm check, pnpm test, rebuild dist outputs (build:site, build:offline, build:connected) and the relevant Playwright specs. Report what was and wasn't checked.
