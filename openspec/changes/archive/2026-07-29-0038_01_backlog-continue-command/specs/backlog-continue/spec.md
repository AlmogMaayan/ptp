# backlog-continue Specification (delta)

## ADDED Requirements

### Requirement: `/ptp:backlog-continue` identifies the single halted epic without guessing

`/ptp:backlog-continue` SHALL accept an optional free-text argument (issue notes) and SHALL take no
change id, backlog id, or other selector. It SHALL read `openspec/backlog.json` through the
`ptp-backlog` skill's IO protocol and compute the candidate set as every entry whose `status` is
`blocked` and whose `changeEpics` is non-empty.

- With **exactly one** candidate, the command SHALL act on it.
- With **zero** candidates, the command SHALL refuse, stating that no halted epic with a recorded
  change was found, and pointing at `/ptp:backlog-edit` for a possibly-reset entry.
- With **more than one** candidate, the command SHALL refuse, naming every candidate's id, title, and
  `changeEpics`, and SHALL NOT select one by recency or any other unstated heuristic.

#### Scenario: No halted epic exists

- **WHEN** `/ptp:backlog-continue` runs against a backlog with no `blocked` + non-empty-`changeEpics`
  entry
- **THEN** the command refuses, stating that no halted epic was found

#### Scenario: More than one halted epic exists

- **WHEN** two backlog entries are each `blocked` with non-empty `changeEpics`
- **THEN** the command refuses, naming both entries and their recorded `changeEpics`, and performs no
  action on either

### Requirement: A bare invocation finishes the halted epic end-to-end

Given no argument (or only whitespace), `/ptp:backlog-continue` SHALL, for each change-epic prefix in
the candidate entry's `changeEpics`, in array order:

1. Locate the corresponding `openspec/changes/<prefix>_*` folder(s); if none exists (already
   archived), skip this prefix and note it in the report.
2. Change every remaining `- [ ]` line in that change's `tasks.md` to `- [x]`, inventing no new task
   line and removing none.
3. Re-run `npx -y openspec validate <change-id> --strict` and the project's build and test suites for
   that change's touched area. A failure SHALL stop processing for this prefix and SHALL be reported
   as a refusal naming the failing check; the backlog entry's status SHALL NOT change.
4. Invoke `/ptp:review-full <change-id>` and require its convergence gate (`BOTH PHASES DONE` or the
   `ptp-codex-mode` mode-skip terminal state) before continuing; non-convergence stops processing for
   this prefix without changing the backlog entry's status.
5. Invoke `/ptp:archive <change-id>` once review converges.

**Only once every prefix in `changeEpics` has archived successfully** SHALL the command perform the
`blocked → done` transition (per the `backlog` capability's row 8) on the candidate entry, in one
write. If any prefix does not complete steps 3–5, the entry SHALL remain `blocked`, and the report
SHALL state which prefixes finished and which did not.

The bare flow SHALL NOT check off, verify, review, or archive on behalf of a manual-only task itself
— it re-verifies the automated checks and defers entirely to the user's own invocation as the sign-off
for the manual ones.

#### Scenario: Full success

- **WHEN** a candidate entry's single `changeEpics` prefix has an existing change folder whose
  `tasks.md` has unchecked tasks, and re-verification, review-full, and archive all succeed
- **THEN** the command checks off the remaining tasks, archives the change, and transitions the
  backlog entry to `done`

#### Scenario: Re-verification catches a stale automated failure

- **WHEN** the bare flow's re-run of the project's build or test suite fails after the checkbox
  sign-off
- **THEN** the command refuses, naming the failing check, and the backlog entry remains `blocked`
  with `changeEpics` unchanged

#### Scenario: Review does not converge

- **WHEN** `/ptp:review-full` for a prefix ends in an iteration-cap terminal state
- **THEN** the command stops processing that prefix, does not archive it, and the backlog entry
  remains `blocked`

### Requirement: An issue-text invocation drives a fix pass without transitioning status

Given a non-empty free-text argument, `/ptp:backlog-continue` SHALL treat it as a report of problems
found during manual verification and SHALL NOT perform any backlog status transition. It SHALL:

1. Select the first `changeEpics` prefix whose change folder still exists; if more than one prefix
   remains, it SHALL report that the entry halted with multiple prefixes and ask the user to specify
   which one the issue text concerns, rather than guessing.
2. Spawn a fix-pass agent, following `agents/ptp-apply.md`'s TDD discipline and its rule against
   inventing tasks not present in `tasks.md`, with a prompt carrying the change id, the current
   `tasks.md` state, and the user's issue text verbatim as the brief.
3. Require the fix-pass agent to re-run the relevant build/test/lint for touched files and re-validate
   `npx -y openspec validate <change-id> --strict` before reporting success.
4. Leave the candidate entry's `status` as `blocked` and `changeEpics` unchanged, and report what was
   fixed plus a reminder that a bare `/ptp:backlog-continue` is the next step once the user has
   manually re-verified.

It SHALL NOT re-check any manual-only task box, and SHALL NOT invoke `/ptp:review-full` or
`/ptp:archive`.

#### Scenario: A fix pass runs and the epic stays blocked

- **WHEN** `/ptp:backlog-continue` is invoked with issue text describing a problem in the halted
  change's UI behavior
- **THEN** a fix-pass agent patches the code/tests against the existing task list and the issue text,
  re-verifies, and the backlog entry remains `blocked` with `changeEpics` unchanged

#### Scenario: The fix pass needs a task not in the plan

- **WHEN** the fix-pass agent determines a genuinely new task is required to address the issue text
- **THEN** it stops and reports that rather than fabricating a new `tasks.md` entry, and the backlog
  entry remains `blocked`

### Requirement: `/ptp:backlog-continue` never chains into further backlog epics

`/ptp:backlog-continue` SHALL act on at most one backlog entry per invocation and SHALL NOT invoke or
resume `/ptp:backlog-run` after finishing (or failing to finish) that entry. Its report SHALL point at
`/ptp:backlog-run` as the separate, explicit next step for continuing the rest of the ready set.

#### Scenario: Finishing one epic does not start the next

- **WHEN** `/ptp:backlog-continue`'s bare flow transitions its candidate entry to `done`, and other
  backlog epics are now ready as a result
- **THEN** the command's report states those epics are ready and points at `/ptp:backlog-run`, without
  itself invoking it
