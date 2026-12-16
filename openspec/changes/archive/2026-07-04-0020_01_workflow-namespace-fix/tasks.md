# Tasks — Workflow namespace fix (0020_01)

## 1. Update Workflow call sites to the `ptp:`-prefixed name

- [x] 1.1 In `skills/ptp-branch-guard/SKILL.md`, change `Workflow({ name: 'ptp-branch-prep', ... })` to `Workflow({ name: 'ptp:ptp-branch-prep', ... })`.
- [x] 1.2 In `skills/ptp-full-run/SKILL.md`, change **both** `Workflow({ name: 'ptp-full-run', ... })` invocations (the `args: { stories }` launch and the `resumeFromRunId` launch) to `Workflow({ name: 'ptp:ptp-full-run', ... })`, plus any inline-prose reference to the named form.
- [x] 1.3 In `skills/ptp-full/SKILL.md`, change `Workflow({ name: 'ptp-full-run', args: { stories } })` to `Workflow({ name: 'ptp:ptp-full-run', args: { stories } })`.
- [x] 1.4 In `commands/full-run.md`, change **every** occurrence — the code-block invocation and the inline-prose references — of `Workflow({ name: 'ptp-full-run' ... })` to the `ptp:ptp-full-run` form.
- [x] 1.5 In `commands/full.md`, change the code-block invocation `Workflow({ name: 'ptp-full-run', args: { stories } })` to the `ptp:ptp-full-run` form. (This file carries no inline-prose quote of the named-invocation form; the other `ptp-full-run` mentions are skill/flow-name references and stay unchanged.)
- [x] 1.6 In `skills/ptp-workflow-cache-heal/SKILL.md`, update the prose references to `Workflow({ name: 'ptp-full-run' })` to the `ptp:ptp-full-run` form for consistency (prose-only; no actual call).

## 2. Preserve what must not change

- [x] 2.1 Confirm no `meta.name` declaration in `workflows/*.js` was changed (must remain `ptp-full-run` / `ptp-branch-prep`).
- [x] 2.2 Confirm `workflows/ptp-full-run.js` / `workflows/ptp-branch-prep.js` filename references were left intact.

## 3. Verification

- [x] 3.1 Run `grep -rE "Workflow\(\{\s*name:\s*'ptp-(full-run|branch-prep)'" skills commands` and confirm it returns **no matches** (every invocation/reference is now `ptp:`-prefixed).
- [x] 3.2 Run `grep -rE "Workflow\(\{\s*name:\s*'ptp:ptp-(full-run|branch-prep)'" skills commands` and confirm the expected qualified invocations are present.
- [x] 3.3 Run `npx -y openspec validate 0020_01_workflow-namespace-fix --strict` and confirm it passes.
