# 0053_03_plan-review-manual-task-rubric

## Why

`tasks.md` must never contain manual-QA / manual-test / human-executed checkboxes, but no review gate
can currently see such a task: the artifact rubric's `tasks.md` item asks only for "small, sequential,
independently verifiable" tasks — a bar that *"manually verify the banner in Chrome"* clears. Without
a detection layer the authoring ban is unenforced, so violations that slip in (or that predate the
rule) survive every plan review untouched.

## What Changes

- `commands/review-plan.md` rubric item 5 (`tasks.md` quality) gains a named **banned-manual-task
  check**: flag any checkbox whose completion requires a human rather than the agent running
  `/ptp:apply`, with an explicit exception for tasks that *author* automated tests.
- `commands/review-plan.md` step 4 gains a **High** classification row naming that finding, so its
  severity is defined rather than left to reviewer taste.
- `commands/review-plan.md` defines the required **finding shape** (exact offending checkbox + a
  concrete intent-preserving remedy from `0053_01`'s ordered substitute-then-relocate rule, never
  deletion) and what does and does **not** count as a fix.
- `commands/codex-review-plan.md` step 4's audit-instruction list gains a matching bullet, so the
  closed-book Codex reviewer raises the same finding at the same severity from the already-inlined
  `tasks.md` text — with no protocol change (Codex still runs no commands).
- The three rubric-item summary sentences — `commands/review-plan-loop.md`,
  `commands/review-plan-full.md`, `skills/ptp-review-loop/SKILL.md` — name the new check so it is
  discoverable from the loop surfaces that inherit it.
- `README.md`'s `/ptp:review-plan` entry states that the gate enforces the no-manual-task rule.
- New spec capability `manual-task-rubric`; `plugin-docs` gains the README requirement.

## Context

The Superpowers artifact rubric is authored inline in `commands/review-plan.md` step 3 as eight
numbered items; item 5 covers `tasks.md` quality and reads, in full, *"small, sequential,
independently verifiable tasks; ends with a verification task that maps to `Success criteria`."*
Nothing there — and nothing in the step-4 Critical/High/Medium/Low classification — requires a task
to be executable by the implementing agent. The closed-book Codex counterpart in
`commands/codex-review-plan.md` step 4 (*"The audit instructions must tell Codex to:"*) is thinner
still: it covers proposal sections, cross-artifact consistency, spec-delta format and line-reference
accuracy, and says nothing about task shape at all.

Both rubrics are consumed **by reference**, never copied. `skills/ptp-review-loop/SKILL.md` dispatches
`superpowers`/`artifact` to "run the `review-plan.md` rubric inline" and `codex`/`artifact` to "run
the `codex-review-plan.md` closed-book protocol inline"; `commands/review-plan-loop.md` and
`commands/review-plan-full.md` restate the rubric only as a one-line list of item *names*. So editing
the two source files reaches `/ptp:review-plan`, `/ptp:review-plan-loop`,
`/ptp:codex-review-plan-loop`, `/ptp:review-plan-full`, and therefore `/ptp:full-plan` and `/ptp:full`,
with no orchestrator change — but it also means the three summary sentences must be edited in the same
breath or the check becomes invisible to a reader of the loop commands (that drift has already
happened once: the `ptp-review-loop` summary silently omits the `effort.md` sanity item).

This is the third of three slices. `0053_01_no-manual-tasks-authoring` bans authoring such tasks and
owns the banned-shape vocabulary; `0053_02_manual-finding-filter-carveout` keeps the loop's `(c1)`
manual-check / tests-required drop from swallowing a finding *about* a manual task. This slice is the
detection layer over both: a rule that nothing checks, and a filter that would otherwise eat the
check's output.

## Goals

- Given a `tasks.md` containing a checkbox that a human must perform, `/ptp:review-plan` reports a
  finding naming that checkbox, and the change's verdict is **WARN** at the default
  `review.minSeverity`.
- The same input under `/ptp:codex-review-plan` (and `/ptp:codex-review-plan-loop`) produces the same
  finding at the same severity, from the already-inlined artifact text and with Codex running no
  commands.
- Under `/ptp:review-plan-loop`, `/ptp:codex-review-plan-loop`, and `/ptp:review-plan-full`, that
  finding satisfies both conjunctive conditions of `0053_02`'s `(c1)` carve-out and survives the
  filter, and its fix pass **rewrites the offending checkbox in place** in `tasks.md` — or, where no
  automated equivalent exists, relocates its intent out of `tasks.md` into
  `proposal.md > Success criteria` as a non-checkbox note per `0053_01`; a cosmetic annotation, a move
  under a "manual follow-up" heading still inside `tasks.md`, or an outright deletion does not count
  as resolved.
- A `tasks.md` whose tasks are all agent-executable produces **no** such finding, including tasks that
  author automated tests for user-facing behavior.
- A reader of `commands/review-plan-loop.md`, `commands/review-plan-full.md`,
  `skills/ptp-review-loop/SKILL.md`, or `README.md` can see the check exists without opening
  `commands/review-plan.md`.

## Non-goals

- Establishing the authoring ban or the banned-shape vocabulary — `0053_01`.
- Editing the loop's `(c1)` manual-check / tests-required filter — `0053_02`.
- Any change to the *code* review gate (`commands/review.md`, `agents/ptp-review.md`): the rule is a
  `tasks.md` property, so it belongs to the artifact gate only.
- A mechanical lint script, grep pass, or literal banned-phrase blacklist (see *Alternatives*).
- Changing severity thresholds, verdict arithmetic, or anything owned by `review-severity`.
- Retrofitting archived changes whose `tasks.md` contains manual steps.
- A `/ptp:version` changelog row — that is `/ptp:version`'s job.

## Alternatives considered

**A — Extend rubric item 5 in place + a named High row (CHOSEN).** The check *is* a `tasks.md`-quality
property, so it belongs where a reader already looks for "what makes a task acceptable", and item 5
already appears in all three summary sentences — the new check inherits an existing propagation path.
Risk low, effort low, fully reversible (delete the clause); blast radius is "every artifact review
gains one check", which is the intent.

**B — A new top-level rubric item 9.** Same effort and reversibility, but it splits one cohesive
concern across two rubric items and takes a **new** propagation path: the three summary sentences
enumerate item names, and a ninth item not added to all three drifts silently. The `ptp-review-loop`
summary already omits `effort.md` sanity, which is direct evidence that this drift occurs. Rejected.

**C — Deterministic pattern check (script or inlined regex blacklist).** Rejected on two independent
grounds. Accuracy: a phrase list false-positives on tasks that *author* an automated test for a
click-and-see behavior and false-negatives on human-only tasks phrased without a banned word.
Structure: the Codex path is **closed-book by construction** — it runs no commands — so a script check
could never execute there and the two reviewers would permanently disagree. Highest effort (new
executable surface plus a `workflow-packaging` entry) and the worst reversibility.

## Design

**Detection (`commands/review-plan.md` step 3, item 5).** Item 5 keeps its existing sentence and gains
a labelled **Banned manual tasks** clause. The rule is stated as an *executor* test — a task is banned
when its completion depends on a person acting outside the implementing agent's tool reach — with
named shapes carried over from `0053_01`'s vocabulary (manual QA, manual or exploratory testing,
"manually verify", "verify by hand", "check in the browser", "have a human confirm", "ask the user to
try" — plus further illustrations in the same spirit: "visually inspect", sign-off/approval steps,
"test on a physical device") and one explicit **narrow** exception: a task that **authors an automated
test**, or runs a command and asserts on its output, is fine even when its prose describes user-facing
behavior — but only where the checkbox is otherwise completable by the agent unaided. The executor
test applies to the checkbox *as a whole*, so a mixed checkbox that writes a test **and** asks a human
to confirm anything is still flagged.
The clause names `0053_01_no-manual-tasks-authoring` as the normative authoring source, so the rubric
reads as detection of an existing rule rather than a second competing rule.

**Classification (`commands/review-plan.md` step 4).** A new **High** row: a `tasks.md` task requiring
manual QA / manual testing / human execution. High is structurally right — the existing High rows are
all "a rule says X must be present/resolvable; it isn't", which is exactly this finding's shape. It is
not Critical (the plan stays coherent and `validate --strict` still passes) and not Medium (Medium is
for *shallowness*; this is binary). At the default `review.minSeverity = low`, and equally at `medium`
and `high`, the finding is actionable → **WARN**; only `minSeverity = critical` demotes it, which is a
deliberate operator opt-out consistent with every other High.

**Finding shape (the `0053_02` seam).** The loop's `(c1)` drop removes findings "whose suggested fix
consists **only** of" phrases like `manually verify` / `needs manual QA` / `verify by hand` — the very
phrases a naive version of this finding would be made of. `0053_02` carves that out normatively under
**two conjunctive conditions** — the finding's subject is a banned task line inside the change's own
`tasks.md`, and its remedy is a concrete edit to that same file, never bare deletion. This slice makes
the finding *deserve* the carve-out by requiring exactly that shape: it SHALL quote the **exact
offending checkbox** and SHALL state a concrete **intent-preserving remedy** from `0053_01`'s ordered
two-branch rule — substitute with an automatable checkbox (which, where an existing task already
carries the intent, means folding the offending checkbox into it); else, only when no automated
equivalent exists, relocate the intent into `proposal.md > Success criteria` as a non-checkbox note.
Never deletion. That satisfies both conditions and makes the finding a concrete artifact-defect
pointer, which even `(c1)`'s own written exception already admits.

**Fix (`kind=artifact` fix pass).** The fix applies the same two branches: rewrite the offending
checkbox in place into something the apply agent can execute (an automated test, a command plus an
assertion on its output, a file/content check); else relocate its intent **out of** `tasks.md` into
`proposal.md > Success criteria` as a non-checkbox note. Explicitly **not** a fix: deleting the
checkbox with its intent preserved nowhere, annotating with "(manual)", moving under a "manual follow-up"
heading *still inside* `tasks.md`, marking it optional, or demoting it to a note that stays in
`tasks.md`. Relocation out of the file per `0053_01` is a fix and must not be confused with that
banned in-file move. Without this clause a loop could converge cosmetically on an artifact that still
violates the rule.

**Codex (`commands/codex-review-plan.md` step 4).** One added bullet in the *audit instructions must
tell Codex to* list, carrying the same executor test, the same exception, the same **High** severity
and the same finding shape. No protocol change: the prompt already inlines the full `tasks.md` under
`=== tasks.md ===`, so the evidence is present and Codex still runs no commands.

**Propagation.** No orchestrator edit. The three rubric-item summaries —
`commands/review-plan-loop.md`, `commands/review-plan-full.md`, `skills/ptp-review-loop/SKILL.md` —
each change `` `tasks.md` quality `` to name the banned-manual-task check, keeping the summaries a
faithful index of the rubric.

## Risks & edge cases

- **False positive on a test-authoring task** ("write a Playwright test that clicks the banner"). The
  D3 executor test plus the explicit exception is the mitigation; the exception is stated in both
  rubrics so the two reviewers cannot diverge on it.
- **Cosmetic fix / silent non-convergence.** A loop could annotate rather than rewrite. Mitigated by
  the explicit non-fix list in the fix clause.
- **A genuinely un-automatable task** (e.g. an external vendor action). The fix clause routes it to
  `0053_01`'s relocate branch — the intent leaves `tasks.md` for `proposal.md > Success criteria` as a
  non-checkbox note rather than being deleted — and the loop's existing rejection carry-over plus
  `review.maxIterations` cap bound the failure, so the loop reports rather than spinning.
- **The finding is eaten by `(c1)`** if `0053_02` is not in place. This slice depends on it; the
  required finding shape is the belt-and-braces half of that seam.
- **Summary drift** (the check exists in item 5 but the loop surfaces still say only `tasks.md`
  quality). Mitigated by editing all three in this slice and by a spec requirement naming all three
  files.
- **Vocabulary contradiction with `0053_01`.** Because the siblings are planned concurrently, this
  slice's rubric text is the **follower**: if `0053_01` lands differently-worded banned shapes, the
  rubric is aligned to it, not the reverse. That follower rule has already been exercised — this
  slice's shape list now carries `0053_01`'s seven-shape vocabulary verbatim and adds its extra
  illustrations on top, so the two cannot diverge on which shapes are named.
- **Boundary — empty or absent `tasks.md`.** No tasks, no banned tasks: the check yields nothing and
  the existing missing-artifact handling is untouched.
- **Boundary — `minSeverity = critical`.** The finding is classified and listed as a below-threshold
  High marked non-blocking, exactly like every other High; no special case.

## Impact

- **Capabilities:** new `manual-task-rubric` (`openspec/changes/0053_03_plan-review-manual-task-rubric/specs/manual-task-rubric/spec.md`);
  `plugin-docs` gains one README requirement
  (`openspec/specs/plugin-docs/spec.md`).
- **Referenced but not modified:** `review-severity` (owns the threshold and the verdict arithmetic
  this finding flows through unchanged) and `review-loop` (owns `(c1)` and the fix pass; the `(c1)`
  carve-out itself is `0053_02`'s delta, not this one's).
- **Files:** `commands/review-plan.md`, `commands/codex-review-plan.md`,
  `commands/review-plan-loop.md`, `commands/review-plan-full.md`, `skills/ptp-review-loop/SKILL.md`,
  `README.md`.
- **Backwards compatibility:** additive. Every existing verdict is unchanged for a `tasks.md` with no
  manual tasks; a `tasks.md` that has them moves from PASS to WARN, which is the intended behavior
  change. No config key, no CLI surface, no packaging entry.
- **Telemetry / migration:** N/A — prose-only rubric edits, no runtime code, no data.
- **Docs:** README `/ptp:review-plan` entry only; no new command, so no Quick-reference row.

## Success criteria

1. `commands/review-plan.md` step 3 item 5 contains a labelled banned-manual-task check stating the
   executor test and the automated-test-authoring exception, and naming `0053_01` as the authoring
   source.
2. `commands/review-plan.md` step 4's **High** bullet names the banned-manual-task finding.
3. `commands/review-plan.md` states the required finding shape (exact checkbox + an intent-preserving
   remedy from `0053_01`'s ordered substitute-then-relocate rule, never deletion) and the fix/non-fix
   rule.
4. `commands/codex-review-plan.md` step 4's audit-instruction list contains a matching bullet with the
   same severity, exception and finding shape, and adds no command for Codex to run.
5. `commands/review-plan-loop.md`, `commands/review-plan-full.md`, and
   `skills/ptp-review-loop/SKILL.md` each name the banned-manual-task check in their rubric-item
   summary.
6. `README.md`'s `/ptp:review-plan` entry states the gate enforces the no-manual-task rule.
7. `npx -y openspec validate 0053_03_plan-review-manual-task-rubric --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0053_03_plan-review-manual-task-rubric\brainstorm.md`
- Part of splitting `tasks.md must never contain manual QA / manual test tasks` into slices `0053_01_no-manual-tasks-authoring`, `0053_02_manual-finding-filter-carveout`, `0053_03_plan-review-manual-task-rubric`. This slice depends on `0053_01_no-manual-tasks-authoring` and `0053_02_manual-finding-filter-carveout`.
- Surfaces read: `commands/review-plan.md` (steps 3–4), `commands/codex-review-plan.md` (step 4),
  `commands/review-plan-loop.md`, `commands/review-plan-full.md`,
  `skills/ptp-review-loop/SKILL.md` (rubric dispatch and `### (c)` filter), `README.md`,
  `openspec/specs/review-severity/spec.md`, `openspec/specs/review-loop/spec.md`,
  `openspec/specs/plugin-docs/spec.md`.
