# backlog-continue spec delta — 0052_01_review-convergence-marker

## MODIFIED Requirements

### Requirement: A bare invocation finishes the halted epic end-to-end

Given no argument (or only whitespace), `/ptp:backlog-continue` SHALL, for each change-epic prefix in the
candidate entry's `changeEpics`, in array order:

1. Locate the corresponding `openspec/changes/<prefix>_*` folder(s); if none exists (already archived),
   skip this prefix and note it in the report.
2. Change every remaining `- [ ]` line in that change's `tasks.md` to `- [x]`, inventing no new task line
   and removing none.
3. Re-run `npx -y openspec validate <change-id> --strict` and the project's build and test suites for that
   change's touched area. A failure SHALL stop processing for this prefix and SHALL be reported as a
   refusal naming the failing check; the backlog entry's status SHALL NOT change.
4. Evaluate the change's `reviews/code.json` review-convergence marker against the `review-loop`
   capability's six-condition skip-eligibility predicate, **at this point in the flow** — after step 2's
   checkbox flip and after step 3's re-verification — and per change folder, never hoisted earlier and
   never carried across prefixes or stories. That evaluation SHALL include the predicate's condition 6,
   which requires the marker's `reviewers` to be sufficient for the reviewer set a `/ptp:review-full`
   invoked **at that moment** would run, per `ptp-codex-mode`'s decision contract — its `codex.mode`
   value and, under `auto`, its `codex` CLI-presence test. The command SHALL perform that one read-only
   resolution for the predicate
   and for nothing else, and SHALL NOT use it to gate, pre-resolve, or parameterize the
   `/ptp:review-full` it may go on to invoke — which still resolves and applies `codex.mode` itself.
   - When the marker is **eligible**, SKIP `/ptp:review-full` for this change and continue to step 5,
     treating the marker's recorded convergence as the review gate's satisfaction.
   - When it is **not eligible** — for any of the predicate's reasons, including an absent marker —
     invoke `/ptp:review-full <change-id>` and require its convergence gate (`BOTH PHASES DONE` or the
     `ptp-codex-mode` mode-skip terminal state) before continuing; non-convergence stops processing for
     this prefix without changing the backlog entry's status.
   An ineligible marker SHALL NOT be an error, a refusal, or a halt: it produces exactly the
   unconditional-review behavior this command had before the marker existed.
5. Invoke `/ptp:archive <change-id>` once the review gate is satisfied — by this invocation's own
   converged `/ptp:review-full`, or by the eligible marker.

**Only once every prefix in `changeEpics` has archived successfully** SHALL the command perform the
`blocked → done` transition on the candidate entry, as **one write group**: the `runBaseline` clear
dispatched as a payload write and `status: done` as the single commit, dispatched last. "In one write"
SHALL be read as **one write group**, the store offering no whole-document write, and the command SHALL NOT
describe the transition as a single durable write.

If any prefix does not complete steps 3–5, the entry SHALL remain `blocked`, and the report SHALL state
which prefixes finished and which did not. If the write group itself ends in a verdict that is neither
`complete` nor `unresolved-commit`, the entry SHALL likewise remain `blocked` with `changeEpics` intact and
the epic SHALL NOT be reported as finished. Under `unresolved-commit` the `done` commit may or may not have
landed, so the entry SHALL NOT be asserted to remain `blocked`; that verdict is reported as **unknown**
per the partial-resume requirement, and the epic is still not reported as finished.

The bare flow SHALL NOT check off, verify, review, or archive on behalf of a manual-only task itself — it
re-verifies the automated checks and defers entirely to the user's own invocation as the sign-off for the
manual ones.

#### Scenario: Full success

- **WHEN** a candidate entry's single `changeEpics` prefix has an existing change folder whose `tasks.md`
  has unchecked tasks, and re-verification, review-full, archive, and the write group all succeed
- **THEN** the command checks off the remaining tasks, archives the change, and transitions the backlog
  entry to `done`, the `runBaseline` clear having been dispatched before the commit

#### Scenario: Re-verification catches a stale automated failure

- **WHEN** the bare flow's re-run of the project's build or test suite fails after the checkbox sign-off
- **THEN** the command refuses, naming the failing check, and the backlog entry remains `blocked` with
  `changeEpics` unchanged

#### Scenario: Review does not converge

- **WHEN** `/ptp:review-full` for a prefix ends in an iteration-cap terminal state
- **THEN** the command stops processing that prefix, does not archive it, and the backlog entry remains
  `blocked`

#### Scenario: An unchanged converged marker skips the review

- **WHEN** a prefix's change folder carries an eligible `reviews/code.json` and step 2's flip changed
  nothing
- **THEN** the command invokes no `/ptp:review-full` for that prefix, proceeds directly to
  `/ptp:archive`, and reports the prefix as review-skipped with the marker's evidence

#### Scenario: A checkbox flip invalidates the marker

- **WHEN** step 2 actually flips a remaining `- [ ]` to `- [x]` in a change whose `reviews/code.json` was
  written before that flip
- **THEN** the marker's recomputed fingerprint no longer matches, the marker is ineligible, and
  `/ptp:review-full` is invoked for that prefix exactly as it would be without any marker

#### Scenario: A single-reviewer marker does not skip a mandatory two-phase review

- **WHEN** a prefix's `reviews/code.json` records a converged single-reviewer run (`gateState:
  "LOOP_DONE"`, `reviewers: ["superpowers"]`) whose fingerprint still matches, and `codex.mode` resolves
  to `required` at step 4
- **THEN** the predicate's condition 6 fails, the marker is ineligible, and `/ptp:review-full` is invoked
  for that prefix and its convergence gate required exactly as it would be without any marker

#### Scenario: The marker is evaluated after the flip, never before

- **WHEN** the bare flow processes a prefix
- **THEN** the eligibility evaluation happens at step 4, after step 2 and step 3, and its result is not
  computed earlier, not cached from a previous prefix or story, and not reused for a sibling change folder

## ADDED Requirements

### Requirement: A skipped review-full is reported as skipped and supplies the archive's evidence

A prefix whose `/ptp:review-full` was skipped SHALL be reported as skipped, never as a review that ran.

When the bare flow skips `/ptp:review-full` for a prefix on the strength of an eligible
`reviews/code.json` marker, the report SHALL name that prefix as **review-skipped** and SHALL carry the
marker's `timestamp`, `reviewers`, `gateState`, and `minSeverity`, together with the statement that the
marker's fingerprint was verified against the working tree and the change's review contract as they
stand at that moment. The report SHALL NOT present the skip as a `/ptp:review-full` that ran in this
invocation, SHALL NOT flatten a `PHASE1_DONE_CODEX_SKIPPED` marker into a both-phases run, and SHALL
distinguish skipped prefixes from prefixes whose review actually ran.

When a marker was present but ineligible, the report SHALL name the reason (absent fingerprint,
unrecognized version, fingerprint mismatch and the component that changed, a `cap-reached` terminal
state, a recorded severity floor weaker than the resolved one, or a `reviewers` set insufficient for the
reviewer set a review run at check time would produce) alongside the review that consequently ran.

`/ptp:archive`'s review-clean confirmation SHALL remain **performed, never self-answered**, in the outer
session. For a skipped prefix its evidence SHALL be the marker — its `timestamp`, `reviewers`,
`gateState`, `minSeverity`, and the verified fingerprint — presented as proof that the reviewed content
is byte-identical to the content now being archived, and never as a review performed in this invocation.
A withheld or declined confirmation SHALL stop that prefix exactly as it does today. The command SHALL
NOT weaken, reorder, or remove any `/ptp:archive` gate, and SHALL NOT write, repair, or delete a marker.

#### Scenario: A skipped prefix is never reported as a review that ran

- **WHEN** the report renders a prefix whose review was skipped on marker evidence
- **THEN** it names the prefix as review-skipped with the marker's timestamp, reviewers, gate state, and
  severity floor, and no line claims a `/ptp:review-full` ran for it in this invocation

#### Scenario: A mode-skip marker keeps its distinct gate state in the report

- **WHEN** the eligible marker's `gateState` is `PHASE1_DONE_CODEX_SKIPPED`
- **THEN** the report names that state rather than reporting `BOTH PHASES DONE`

#### Scenario: The archive confirmation is still put to the user

- **WHEN** a prefix's review was skipped and the flow reaches `/ptp:archive`
- **THEN** the review-clean confirmation is still asked in the outer session, carrying the marker as its
  evidence, and a withheld or declined confirmation stops that prefix with the entry's status unchanged

#### Scenario: An ineligible marker's reason is reported alongside the review that ran

- **WHEN** a marker exists but fails one of the eligibility conditions
- **THEN** the report names the failing reason and the `/ptp:review-full` terminal state that resulted
