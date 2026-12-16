# Tasks — /ptp:status per-step lifecycle table

Sequential. The implementation edits exactly one file (`commands/status.md`) plus the spec delta already in this change folder. Each task is independently verifiable. All boxes UNCHECKED — this is planning only.

## 1. Establish the per-step derivation in `commands/status.md`

- [x] 1.1 Keep the existing front-matter, the `## Inputs` section, and the `ptp-change-selector` resolution + multi-change per-change loop (single id / `epic:XXXX` / `story:NN` / `epic:XXXX story:NN` / `epic:all` / empty = all active) unchanged in intent.
- [x] 1.2 Add a per-change derivation block that inspects `openspec/changes/<id>/` read-only: presence of `analysis.md`, `brainstorm.md`, `proposal.md`, `design.md`, `tasks.md`, `specs/`; and a `tasks.md` checkbox tally (count `- [x]` done and `- [ ]` open).
- [x] 1.3 Run `npx -y openspec validate <id> --strict` once per change and capture pass/fail as the second half of the plan signal (a failure is a derived signal, never an abort).

## 2. Render the per-step lifecycle table

- [x] 2.1 Emit, per change, a table with columns **Step | Status | Signal / Notes** and a heading identifying the change id (and its story-order position under a multi-change selector).
- [x] 2.2 Add the seven step rows in lifecycle order with these derivations: analysis (`analysis.md` exists; absence = neutral "not started (optional)"); brainstorm (`brainstorm.md` exists); brainstorm review (`inferred / not tracked`, tolerate marker absence); plan (`proposal.md`+`design.md`+`tasks.md` (+`specs/` if behavior deltas) present AND validate passes; partial or validate-fail = incomplete/invalid); plan review (`inferred / not tracked`, tolerate marker absence); apply (≥1 checkbox checked); apply completed (all checkboxes checked).
- [x] 2.3 Write the two review rows so a missing durable marker is never an error and always renders inferred / not-tracked, with a note that `0014_02_review-completion-markers` will supply the durable marker these rows read.

## 3. Recommendation row and read-only guarantee

- [x] 3.1 End each table with a recommendation row/line that consumes the existing recommendation ladder in `status.md` (no folder → brainstorm/plan-multiple; validate fails → plan; too big → plan-multiple; valid + no tasks → review-plan/apply; some tasks → apply; all tasks → review; reviewed clean → archive), now fed by the per-step signals.
- [x] 3.2 Preserve and strengthen the `## Hard rules` read-only clause: only `openspec list`/`list --specs`/`show`/`validate` and change-folder reads; no file edits, no `openspec apply`/`archive`, no branch guard.

## 4. Graceful tolerance and multi-change rendering

- [x] 4.1 Ensure a fresh folder with only `brainstorm.md` renders a sensible table (brainstorm done, downstream not started, reviews inferred), not an error; every absent artifact maps to a "not started" cell for its step.
- [x] 4.2 Ensure a multi-change selector renders one table per change in story order, and that one change with thin/missing artifacts does not abort the rest of the run.

## 5. Verification (maps to Success criteria)

- [x] 5.1 Run `npx -y openspec validate 0014_01_status-step-table --strict` and fix any errors without changing direction.
- [x] 5.2 Cross-read `commands/status.md`: confirm the seven step rows in lifecycle order, each step's documented signal, the two tolerant review rows, the validate-fed plan signal, the recommendation row, the per-change loop, and the preserved read-only Hard rules — mapping each Success criterion in `proposal.md` to evidence in the file.
- [x] 5.3 Confirm no instruction in `commands/status.md` *executes* an edit, `openspec apply`, `openspec archive`, or a branch guard (read-only invariant intact). Naming `/ptp:apply` / `/ptp:archive` in the recommendation ladder, and naming `openspec apply` / `openspec archive` in the Hard rules as prohibited, are expected and do NOT violate this — the check is about executed actions, not displayed recommendations or prohibitions.
