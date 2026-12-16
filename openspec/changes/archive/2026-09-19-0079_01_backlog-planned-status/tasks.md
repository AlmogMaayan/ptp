# Tasks — `0079_01_backlog-planned-status`

Prose-only edits to the `ptp-backlog` contract. **RED** change: no tests run; every verification is a
static `rg`/`openspec`/lint check. Canonical enum order: `backlog`, `ready`, `in-progress`, `planned`,
`in-review`, `done`, `blocked`, `cancelled`. Do not touch `ptp-backlog-run`, `ptp-backlog-continue`,
`ptp-config`, `ptp-github-projects-gh`, or any command file.

## 1. Schema enum

- [x] 1.1 In `skills/ptp-backlog/SKILL.md` §Entry object, widen the `status` enum to the **eight**
      canonical values (first **six** pipeline) and add a `planned` meaning paragraph beside the
      `in-review` one; verify: `rg -n "in-progress.*planned.*in-review" skills/ptp-backlog/SKILL.md`
      and `rg -n "first six" skills/ptp-backlog/SKILL.md` both hit.
      `[prose-exempt: ptp-backlog schema readers and backlog commands]`

## 2. Board option table

- [x] 2.1 In `skills/ptp-backlog/references/the-board-mapping.md`, add the option-table row
      `planned` → `planned`, `Planned` between `in-progress` and `in-review`, and add `Planned` to the
      recommended layout as a pipeline column; verify:
      `rg -n "Planned" skills/ptp-backlog/references/the-board-mapping.md` shows row and layout.
      `[prose-exempt: ptp-backlog-write status-commit reader]`

## 3. Transition rows

- [x] 3.1 In `skills/ptp-backlog/references/status-transitions.md`, append the three rows
      `in-progress → planned`, `planned → in-review`, `planned → blocked` without renumbering, update the
      opening per-command counts (`/ptp:backlog-run` now performs **four** runner rows), and note
      `planned → cancelled` via any → `cancelled`; verify:
      `rg -n "planned" skills/ptp-backlog/references/status-transitions.md` shows all three rows.
      `[prose-exempt: transition-table readers and backlog commands]`

## 4. `planned`'s edges

- [x] 4.1 In the same file, add a *`planned`'s outgoing edges — exactly three* subsection mirroring the
      `in-review` one: the three outgoing edges, the one incoming edge, the refused edges, and why
      `planned` keeps a `→ blocked` edge `in-review` lacks; verify:
      `rg -n "exactly three|planned. → .blocked" skills/ptp-backlog/references/status-transitions.md`.
      `[prose-exempt: transition-table readers]`

## 5. Repair exclusion and edit refusals

- [x] 5.1 In the same file, add `planned` to the repair rule's **excluded** destinations (permitted set
      stays `backlog`/`ready`/`blocked`/`cancelled`) and add the `planned` refusals to §Refusals,
      including `in-progress → planned` in its runner-only enumeration; verify:
      `rg -n "may set|planned" skills/ptp-backlog/references/status-transitions.md` shows the
      four-item permitted set and the `planned` exclusion and refusals.
      `[prose-exempt: /ptp:backlog-edit repair and refusal reader]`

## 6. In-review dual-writer reconciliation

- [x] 6.1 Reconcile `in-review`'s writer count for new writer `planned → in-review`: in
      `skills/ptp-backlog/SKILL.md` change *written by exactly one row* to *two rows*, adding
      `planned → in-review`; and in `references/status-transitions.md` widen *the only transition into
      `in-review`* to both. Verify
      `rg -n "written by exactly two rows" skills/ptp-backlog/SKILL.md` and
      `rg -n "planned..→..in-review" skills/ptp-backlog/references/status-transitions.md`.
      `[prose-exempt: transition-table readers]`

## 7. Verification

- [x] 7.1 Verifies the whole change: `npx -y openspec validate 0079_01_backlog-planned-status --strict`
      passes; `node scripts/ptp-compact-lint.js --workspace <root> --change
      0079_01_backlog-planned-status --assume-contract=ptp-compact` reports no keyed-budget overrun; and
      `rg -n "planned"` finds the value in all three edited files. Verifies files from tasks 1–5.
