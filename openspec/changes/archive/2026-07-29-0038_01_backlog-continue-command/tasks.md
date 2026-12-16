# Tasks — 0038_01_backlog-continue-command

## 1. Skill: `ptp-backlog-continue`

- [x] 1.1 Create `skills/ptp-backlog-continue/SKILL.md` with the target-selection rule (candidate
      predicate `status === "blocked" && changeEpics.length > 0`; zero/one/many-candidate handling).
- [x] 1.2 Document the bare flow: per-prefix folder lookup, checkbox sign-off, re-verify
      (`openspec validate --strict` + project build/test), `/ptp:review-full` convergence gate,
      `/ptp:archive`, then the `blocked → done` transition once every prefix has archived.
- [x] 1.3 Document the issue-text flow: fix-pass agent spawn (reusing `agents/ptp-apply.md`'s TDD
      discipline and no-invented-tasks rule), re-verification, no status transition, report contract.
- [x] 1.4 Document the report contract for all four terminal shapes (full success, partial, issue-text,
      no/multiple candidates).
- [x] 1.5 Document the `ptp-branch-guard` no-op expectation and the known sharp edge (stale base-branch
      checkout) per `design.md`.

## 2. Command: `/ptp:backlog-continue`

- [x] 2.1 Create `commands/backlog-continue.md`: thin command, optional free-text argument (issue
      notes), defers all methodology to `ptp-backlog-continue`.
- [x] 2.2 Wire the branch guard preamble (reference `ptp-branch-guard`, do not restate).
- [x] 2.3 Wire target selection (reference `ptp-backlog-continue`, reads `openspec/backlog.json` via
      `ptp-backlog`).
- [x] 2.4 Branch on argument presence: empty/whitespace-only → bare flow; non-empty → issue-text flow.
- [x] 2.5 Invoke `/ptp:review-full` and `/ptp:archive` as subordinate commands in the bare flow (not
      reimplemented inline).

## 3. `ptp-backlog` schema change (additive)

- [x] 3.1 Add row 8 (`blocked → done`, performer `/ptp:backlog-continue`, guard 4) to the status
      transition table in `skills/ptp-backlog/SKILL.md`.
- [x] 3.2 Narrow the existing "transitions absent from this table are refused" list: remove
      `blocked → done` from the unconditional-refusal enumeration and state the guard-4 exception
      inline, so the list stays accurate rather than contradicted by row 8.
- [x] 3.3 Confirm `/ptp:backlog-edit` is unaffected: it has no review-full/archive machinery to
      satisfy guard 4, so it continues to refuse `blocked → done` in every case — verify no code path
      in `commands/backlog-edit.md` needs an edit for this (expected: none).

## 4. Spec deltas

- [x] 4.1 `specs/backlog/spec.md` — MODIFIED requirement covering the transition table's new row 8
      and guard 4, plus the amended refusal-list wording.
- [x] 4.2 `specs/backlog-continue/spec.md` — ADDED capability covering target selection, the bare
      flow, the issue-text flow, and the report contract.

## 5. Docs

- [x] 5.1 Add `/ptp:backlog-continue` to `README.md`'s command table.

## 6. Verification

- [x] 6.1 `npx -y openspec validate 0038_01_backlog-continue-command --strict` passes.
- [x] 6.2 Manual trace-through: given a hand-constructed `openspec/backlog.json` with one `blocked`
      entry carrying a `changeEpics` prefix pointing at a real (test-fixture) change folder with a
      partially-checked `tasks.md`, confirm the bare-flow trace reaches `done` and the issue-text-flow
      trace leaves it `blocked`. (No existing automated test harness for ptp commands themselves —
      this repo's commands/skills are prose contracts exercised by an agent, not unit-tested code —
      so this task is a documented manual trace, matching how `0036_03`/`0036_04` verified their own
      transition and recovery logic.)
