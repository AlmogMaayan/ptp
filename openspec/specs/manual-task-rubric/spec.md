# manual-task-rubric Specification

## Purpose
TBD - created by archiving change 0053_03_plan-review-manual-task-rubric. Update Purpose after archive.

## Requirements

### Requirement: Superpowers artifact rubric detects banned manual tasks in `tasks.md`

The Superpowers artifact rubric authored inline in `commands/review-plan.md` step 3 SHALL, as a named
**banned-manual-task check** within the blocking condition *"a task is not agent-executable, or is not
verifiable by an automated check"*, flag every `tasks.md` checkbox whose completion depends on a
person acting outside the reach of the agent that runs `/ptp:apply`. This check is the detection half
of that blocking condition and SHALL NOT be a separate rubric item, so the rubric's exhaustive
block-list stays exhaustive.

The check SHALL be stated as an **executor** test — who must act — and SHALL NOT be stated as a list
of forbidden words. The rubric SHALL name illustrative banned shapes explicitly as illustrations of
the executor test rather than as the test itself. That vocabulary is owned by the `tasks-authoring`
capability (`0053_01_no-manual-tasks-authoring`) and SHALL be carried over from it rather than
independently invented: **manual QA**; **manual or exploratory testing**; **"manually verify"**;
**"verify by hand"**; **"check in the browser"**; **"have a human confirm"**; **"ask the user to
try"**. The rubric MAY name further illustrations in the same spirit (for example "visually inspect",
human sign-off or approval steps, "test on a physical device"), marked as additional illustrations of
the same executor test; it SHALL NOT drop or reword any shape `tasks-authoring` names, so the
authoring rule and its detection cannot drift.

The rubric SHALL state one explicit exception: a task that **authors an automated test**, or that runs
a command and asserts on its output, is acceptable even when its prose describes user-facing behavior,
because its executor is the implementing agent.

The exception SHALL be **narrow**: it applies only where the checkbox is otherwise completable by the
implementing agent unaided, as the `tasks-authoring` capability requires. The executor test SHALL be
applied to the checkbox **as a whole**, not to the clause that names a test or a command, so a mixed
checkbox that authors an automated test *and* additionally requires a human to perform, observe, or
confirm anything is still flagged.

The rubric SHALL name `0053_01_no-manual-tasks-authoring` as the normative source of the authoring
ban, so this check reads as detection of an existing rule and not as a second, competing rule.

#### Scenario: A human-executed checkbox is flagged

- **WHEN** `/ptp:review-plan` audits a change whose `tasks.md` contains a checkbox reading
  "manually verify the banner renders correctly in Chrome"
- **THEN** the review reports a banned-manual-task finding naming that checkbox

#### Scenario: A checkbox with no banned phrase but a human executor is flagged

- **WHEN** `/ptp:review-plan` audits a change whose `tasks.md` contains a checkbox reading
  "confirm with the design team before shipping"
- **THEN** the review reports a banned-manual-task finding, the executor being a person even though no
  illustrative banned phrase appears

#### Scenario: A task authoring an automated test is not flagged

- **WHEN** `/ptp:review-plan` audits a change whose `tasks.md` contains a checkbox reading "write a
  Playwright test asserting the banner renders" and whose remaining tasks are all agent-executable
- **THEN** no banned-manual-task finding is reported for that change

#### Scenario: A mixed checkbox is not saved by the exception

- **WHEN** `/ptp:review-plan` audits a change whose `tasks.md` contains a checkbox reading "write a
  Playwright test asserting the banner renders, then manually confirm it looks right in Chrome"
- **THEN** the review reports a banned-manual-task finding, the exception not applying because the
  checkbox **as a whole** still requires a human to act

#### Scenario: A change with no manual tasks is unaffected

- **WHEN** `/ptp:review-plan` audits a change whose `tasks.md` tasks are all executable end-to-end by
  the implementing agent, or whose `tasks.md` contains no tasks at all
- **THEN** the review reports no banned-manual-task finding and the verdict is unchanged from the
  behavior before this check existed

#### Scenario: The check survives the rubric rewrite

- **WHEN** the artifact rubric is read after being rewritten around semantic sufficiency
- **THEN** the banned-manual-task check is still present, still named, still an executor test, still
  classified High, and is anchored to the "task is not agent-executable or verifiable" blocking
  condition rather than to a numbered rubric item

### Requirement: Banned manual tasks are classified High

The Critical/High/Medium/Low classification in `commands/review-plan.md` step 4 SHALL name the
banned-manual-task finding explicitly under **High**, so its severity is defined by the rubric rather
than left to reviewer judgement.

The finding SHALL NOT be classified Critical: the plan remains coherent, `openspec validate --strict`
still passes, and `/ptp:apply` is not prevented from running. The finding SHALL NOT be classified
Medium or Low: Medium is reserved for shallow or thin content, and a task either requires a human
executor or it does not.

The verdict arithmetic and the `review.minSeverity` threshold behavior SHALL be unchanged and remain
owned by the `review-severity` capability: the finding is actionable at a resolved threshold of `low`,
`medium`, or `high`, and is demoted to reported-only and listed under its own severity with the
standard non-blocking marker at a resolved threshold of `critical`, exactly as any other High finding.

#### Scenario: A banned manual task produces WARN at the default threshold

- **WHEN** `/ptp:review-plan` audits a change whose `tasks.md` contains a banned manual task, with
  `review.minSeverity` resolving to the default `low`, and no actionable Critical finding is present
- **THEN** the finding is listed under High and the change's verdict is `WARN`

#### Scenario: The threshold demotes the finding at `critical`

- **WHEN** the same change is audited with `review.minSeverity` resolving to `critical`
- **THEN** the finding is still classified High and still listed, marked non-blocking as a
  below-threshold finding, and it does not by itself produce a `WARN` or a `FAIL`

### Requirement: Banned-manual-task findings carry an actionable shape and an in-place fix contract

`commands/review-plan.md` SHALL require every banned-manual-task finding to (a) quote the **exact
offending checkbox**, identified as a task line inside the change's own `tasks.md`, and (b) state a
**concrete remedy that preserves the task's verification intent**, drawn from the ordered ladder the
`tasks-authoring` capability establishes in `0053_01_no-manual-tasks-authoring`:

1. **Substitute** — replace the checkbox with one the implementing agent can execute (an automated
   test, a command plus an assertion on its output, or a file/content check); or
2. **Relocate** — if and only if no automated equivalent exists, remove the checkbox from `tasks.md`
   and record its intent in `proposal.md > Success criteria` as a plain **non-checkbox** note.

This ladder SHALL have exactly these two branches, matching `tasks-authoring`'s ordered rule. The
finding SHALL NOT state its remedy as **deletion**, and SHALL NOT propose silently dropping the
verification intent: `tasks-authoring` preserves the intent in both branches and forbids deletion, and
this requirement SHALL NOT be read as licensing it. Where another task in the same `tasks.md` already
provides the coverage, that is branch 1 — the offending checkbox is folded into the task that already
carries the intent, and the remedy SHALL be stated that way rather than as a bare removal.

This shape SHALL be required so the finding satisfies **both** conjunctive conditions of the `(c1)`
carve-out established by `0053_02_manual-finding-filter-carveout` — its **subject** is a banned task
line inside the change's own `tasks.md`, quoted as evidence, and its **remedy** is a concrete edit to
that same `tasks.md` — and therefore reads as a concrete artifact-defect pointer rather than as a bare
"check this by hand" suggestion and survives the `ptp-review-loop` per-iteration manual-check /
tests-required filter (step `(c1)`).

`commands/review-plan.md` SHALL state what counts as a fix when a fixing loop resolves the finding:
the fixing loop applies the same two-branch ladder — the offending checkbox is **rewritten in place**
into something the implementing agent can execute (which, where an existing task already covers the
intent, means folding it into that task), else its intent is **relocated out of `tasks.md`** into
`proposal.md > Success criteria` as a non-checkbox note. Deleting the checkbox and preserving its
intent nowhere SHALL NOT count as a fix. It SHALL state explicitly that annotating the task, moving it
under a "manual follow-up" heading **inside `tasks.md`**, marking it optional, or demoting it to a
note that remains in `tasks.md` does **not** count as a fix. Relocation **out of** `tasks.md` per
branch 2 is a fix and SHALL NOT be confused with that banned in-file relocation.

`/ptp:review-plan` and `/ptp:codex-review-plan` themselves SHALL remain read-only; this fix contract
governs the fix pass of the fixing loops (`/ptp:review-plan-loop`, `/ptp:codex-review-plan-loop`,
`/ptp:review-plan-full`) and does not make either one-shot reviewer write.

#### Scenario: The finding names the checkbox and an intent-preserving remedy

- **WHEN** an artifact review reports a banned-manual-task finding
- **THEN** the finding text contains the exact offending checkbox and a concrete intent-preserving
  remedy — an automatable replacement (including folding the checkbox into an existing task that
  already carries the intent), or, where no automated equivalent exists, a relocation of the intent
  into `proposal.md > Success criteria` as a non-checkbox note — and never a deletion

#### Scenario: The finding satisfies both conjunctive carve-out conditions

- **WHEN** a banned-manual-task finding in the required shape reaches the review loop's step `(c1)`
- **THEN** its subject is a banned task line inside the change's own `tasks.md`, quoted as evidence,
  and its remedy is a concrete edit to that same `tasks.md`, so both conditions of the
  `0053_02_manual-finding-filter-carveout` carve-out hold and the finding is not dropped

#### Scenario: The fix pass rewrites or relocates rather than annotating

- **WHEN** `/ptp:review-plan-loop` confirms a banned-manual-task finding and runs its fix pass
- **THEN** the offending checkbox in `tasks.md` is rewritten into an agent-executable task, or its
  intent is relocated out of `tasks.md` into `proposal.md > Success criteria` as a non-checkbox note —
  and a fix that merely annotates it, moves it under a "manual follow-up" heading inside `tasks.md`,
  marks it optional, or deletes it while preserving its intent nowhere does not resolve the finding

#### Scenario: The one-shot reviewers still edit nothing

- **WHEN** `/ptp:review-plan` or `/ptp:codex-review-plan` reports a banned-manual-task finding
- **THEN** no artifact file is edited by that command

### Requirement: The closed-book Codex artifact rubric detects the same banned manual tasks

The audit instructions assembled in `commands/codex-review-plan.md` step 4 SHALL include a bullet
directing Codex to check `tasks.md` for banned manual tasks, carrying the same executor test, the same
automated-test-authoring exception, the same **High** severity, and the same finding shape as the
Superpowers rubric, so the two reviewers of `/ptp:review-plan-full` cannot disagree about this check.

The command SHALL remain closed-book: the added instruction SHALL NOT ask Codex to run any command, to
read any file itself, or to resolve any configuration. The evidence SHALL be the `tasks.md` text the
caller already inlines into the prompt under its `=== tasks.md ===` delimiter, so no change to the
prompt-assembly protocol, to the stdin invocation, or to the byte shape of the trailing `VERDICT:`
line is required.

#### Scenario: Codex flags a manual task from the inlined artifact text

- **WHEN** `/ptp:codex-review-plan` audits a change whose inlined `tasks.md` contains a checkbox a
  human must perform
- **THEN** the relayed Codex findings include a banned-manual-task finding classified High, naming the
  checkbox and a concrete automatable replacement — or, where no automated equivalent exists,
  relocation of its intent into `proposal.md > Success criteria` as a non-checkbox note

#### Scenario: The closed-book contract is preserved

- **WHEN** the closed-book prompt is assembled with the banned-manual-task audit instruction included
- **THEN** Codex is still instructed to run no commands, is still given the authoritative
  `openspec validate --strict` result, and still ends with exactly one `VERDICT:` line of the existing
  shape

### Requirement: The artifact-rubric summaries name the banned-manual-task check

Three human-facing summaries SHALL each name the banned-manual-task check alongside `tasks.md`
quality, so a reader of any artifact-loop surface can see the check exists without opening
`commands/review-plan.md`. Those three summaries are the rubric-item sentence in
`commands/review-plan-loop.md`, the same sentence in `commands/review-plan-full.md`, and the
`ptp` review pass in `skills/ptp-review-loop/references/artifact-kind.md`.

These summaries SHALL remain summaries: they SHALL NOT restate the executor test, the exception, the
severity, the finding shape, or the fix contract, all of which remain authored once in
`commands/review-plan.md`.

#### Scenario: A loop-command reader sees the check

- **WHEN** a reader opens `commands/review-plan-loop.md`, `commands/review-plan-full.md`, or
  `skills/ptp-review-loop/references/artifact-kind.md` at the sentence listing the artifact rubric's items
- **THEN** that sentence names the banned-manual-task check as part of `tasks.md` quality

#### Scenario: The summaries do not become a second definition

- **WHEN** the same three sentences are read
- **THEN** none of them restates the executor test, the exception, the severity, the finding shape, or
  the fix contract
