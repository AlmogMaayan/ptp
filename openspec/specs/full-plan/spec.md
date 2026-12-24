# full-plan Specification

## Purpose
TBD - created by archiving change 0034_03_full-plan-fanout. Update Purpose after archive.

## Requirements

### Requirement: full-plan fans out per-slice plan review under the parallel contract

`/ptp:full-plan` step 2 and `skills/ptp-full/SKILL.md` Phase A SHALL adopt the `ptp-parallel-fanout`
contract for their per-slice `review-plan-full` runs. Before fanning out they SHALL establish the
contract's four safety conditions and SHALL state where each is established. The conditions are named
below solely to record that establishment; their normative definition remains the
`ptp-parallel-fanout` skill's, and these commands SHALL name-and-cite rather than reproduce the
contract's rules:

1. **Disjoint writes** — each `review-plan-full` edits only its own slice's `proposal.md`,
   `design.md`, `tasks.md`, and spec deltas, and writes its convergence marker under that slice's own
   `openspec/changes/<id>/stages/` directory; there is no shared review store, and no other shared
   path is written.
2. **No git state change in members** — the `ptp-branch-guard` preamble ran once in the outer
   session, after the guaranteed-abort preconditions, and `review-plan-full` never branches, stashes,
   commits, or archives.
3. **Order-independent aggregation** — results are sorted by ascending change id before the
   convergence gate and before the report.
4. **Join-then-gate** — on the parallel path the gate is applied only after every member has
   returned.

Each fan-out member SHALL be exactly **one `ptp-run-at-model` main run** started by the outer session,
at the `opus.high` target, in whichever direction `ptp-agent-roles` resolves, and SHALL start no
further main run. The mechanics of that invariant are `0034_01`'s `run-at-model` amendment; these
commands SHALL cite it and SHALL NOT restate the per-direction mechanism.

When the effective parallel decision is `on` **and** all four conditions hold, the per-slice
`review-plan-full` runs SHALL execute concurrently at the `opus.high` target, capped by
`parallel.maxConcurrency` and batched per the contract — the contract's permission to fan out is
exercised, not merely available, so the feature is observable rather than optional. When the decision
is `off`, or when any condition is not established, the runs SHALL execute serially in ascending
story order exactly as before this change. These commands SHALL cite the `ptp-parallel-fanout` skill
for the conditions, cap, batching, aggregation, and gate rules rather than restating them.

#### Scenario: A member is one main run in either role direction

- **WHEN** the fan-out starts a member for a slice with `roles.main` resolved to `claude`, and again
  with `roles.main` resolved to `codex`
- **THEN** the member is exactly one `ptp-run-at-model` main run in each case, per `0034_01`'s
  direction rule, and in neither direction does the member start a further main run

### Requirement: A post-join cross-slice recheck preserves the coherence the serial path gave for free

On the parallel path, per-slice greenness alone SHALL NOT be treated as evidence that the slice set is
mutually coherent, and the commands SHALL NOT rely on the write-disjointness condition to establish
that coherence — that condition governs **writes** only.

After the join and before the gate, the main agent SHALL walk the slice set in ascending change id order, one slice at a time, and give one narrow recheck to each slice that declares a changed dependency.  The walk SHALL run once, after the last size re-cut.

A dependency in the slice set SHALL count as changed when its review reported fixes, when the before/after comparison shows an edit, or when either signal is missing.  The signals SHALL be read from every member, non-green ones included.

A recheck that edits its slice, or that fails to run, SHALL mark that slice changed for the rest of the walk.  Every dependency points to a lower change id, so one walk reaches every dependent.

The serial path SHALL run no recheck.

#### Scenario: A concurrently fixed dependency triggers a recheck of its dependents

- **WHEN** slices `XXXX_01`, `XXXX_02`, and `XXXX_03` are plan-reviewed concurrently, `XXXX_03`
  declares `XXXX_01` as a dependency, and `XXXX_01`'s member applied inline fixes during the fan-out
- **THEN** after the join and before the gate, `XXXX_03` gets one narrow recheck, and the gate reads its result

#### Scenario: Drift propagates transitively through the walk

- **WHEN** `XXXX_02` depends on `XXXX_01`, `XXXX_03` depends on `XXXX_02`, all three are reviewed
  concurrently, `XXXX_01`'s member applies inline fixes, and `XXXX_02`'s recheck then edits its own slice
- **THEN** `XXXX_02` counts as changed and `XXXX_03`, later in the walk, is rechecked as well

#### Scenario: Drift found by the recheck fails the gate

- **WHEN** the recheck of a dependent slice leaves a mismatch open
- **THEN** the convergence gate fails, the slice's state is reported, and `/ptp:full` does not enter
  Phase B

#### Scenario: An undeterminable fixes-applied signal fails safe

- **WHEN** a member returns without a usable fixes-applied signal, or a recheck returns without a usable list of edits
- **THEN** in both cases that slice counts as changed and its dependents later in the walk are rechecked

#### Scenario: A capped member's fixes still seed the dirty set

- **WHEN** a member terminates with `ITERATION CAP REACHED` having applied fixes before capping
- **THEN** its slice counts as changed and its dependents are rechecked, even though the gate will
  fail on that slice's own terminal state

#### Scenario: No fixes means no recheck, and the serial path never rechecks

- **WHEN** both signals show no change to any slice that another slice depends on; **AND WHEN** a run takes the serial path
- **THEN** no recheck runs in either case

#### Scenario: Default configuration keeps plan review serial

- **WHEN** `/ptp:full-plan` runs with no `parallel` key in any config file and no `parallel:` token
- **THEN** the per-slice `review-plan-full` runs execute serially in ascending story order and the
  command's behavior is identical to its behavior before this change

#### Scenario: Parallel mode fans out the per-slice reviews under the cap

- **WHEN** the effective parallel decision is `on`, all four conditions hold, four slices were
  captured, and `parallel.maxConcurrency` resolves to `3`
- **THEN** the `review-plan-full` runs execute concurrently in batches of three and then one, each
  batch joined before the next begins

#### Scenario: The reviews marker does not break write-disjointness

- **WHEN** several `review-plan-full` members run concurrently and each writes its convergence marker
- **THEN** each marker is written under its own slice's `openspec/changes/<id>/stages/` directory, so
  no two members write to the same path

### Requirement: The convergence gate keeps one decision rule with a path-dependent join point

The plan-convergence gate's decision rule SHALL be identical on both the serial and the parallel
path: the gate passes only if **every** slice in the set reached `BOTH PHASES DONE` or
`PHASE 1 DONE — CODEX SKIPPED (mode=…)` in its full review, and no slice in the set has a failed recheck.

A passed recheck SHALL NOT clear a full review that ended in any other state.

Only the join point SHALL differ by path.  On the **serial** path the command SHALL stop after the first non-green slice and review no later slice.  On the **parallel** path it SHALL join every member, recording a failed or refused one, and apply the gate over the whole set once the recheck has run.

A gate that does not pass SHALL block Phase B of `skills/ptp-full/SKILL.md` under either path. The commands SHALL document
that the two paths therefore produce different reports for the same failing input — the parallel path
reporting every slice and the serial path reporting up to and including the first non-green slice —
and that this reflects the different amounts of work actually performed.

#### Scenario: A capped slice blocks the apply phase on the parallel path

- **WHEN** four slices are plan-reviewed concurrently and one terminates with
  `PHASE 2 ITERATION CAP REACHED`
- **THEN** all four members are joined, the gate fails over the joined set, every slice's terminal
  state is reported, and `/ptp:full` does not enter Phase B

#### Scenario: The serial path still fails fast

- **WHEN** the effective parallel decision is `off` and the second of four slices terminates with
  `ITERATION CAP REACHED`
- **THEN** the command STOPs after that slice, does not plan-review the third or fourth slice, and
  does not enter Phase B — exactly as before this change

#### Scenario: A mode-skipped slice is still converged

- **WHEN** a slice terminates with `PHASE 1 DONE — CODEX SKIPPED (mode=off)` while every other slice
  reaches `BOTH PHASES DONE` and no recheck failed
- **THEN** the gate passes, the skip remains visible in the report as its own state rather than being
  collapsed into a plain both-phases label, and `/ptp:full` may enter Phase B

#### Scenario: A passed recheck does not clear a capped review

- **WHEN** a slice's full review ends in `ITERATION CAP REACHED` and its recheck then passes
- **THEN** the gate still fails on that slice

### Requirement: One parallel token governs both the decompose and the review fan-out

`/ptp:full-plan` SHALL parse and strip the `parallel:on|off` token **once**, in its outer session,
alongside the existing `fast:` switch — after the `codex.mode` guaranteed abort, before the
`ptp:plan-multiple` handoff, and before branch-name derivation and the branch guard — citing
`ptp-parallel-fanout` for the grammar rather than restating it. An invalid or duplicated candidate
SHALL cause the command to refuse and stop in the outer session, before the handoff, before the
branch guard, and before any member or subagent is started — in either `roles.main` direction —
reporting every detected candidate.

Having resolved the effective parallel decision once, `/ptp:full-plan` SHALL thread that **resolved
posture** into the delegated `ptp:plan-multiple` as an explicit input, so that a single user token
governs both the decompose's per-slice planning fan-out and this command's per-slice review fan-out.
The command SHALL NOT leave the token unstripped for the delegated command to re-parse. The `fast:`
posture SHALL continue to stay in this command's outer session and SHALL NOT be threaded into
delegated sub-steps.

**`/ptp:full` SHALL parse the token on the same terms.** `/ptp:full` forwards its `$ARGUMENTS` to
`ptp:plan-multiple`, which per `0034_02` parses a `parallel:` token itself. Leaving `/ptp:full`
unaware of the token would therefore produce exactly the half-effect this requirement exists to
prevent — `/ptp:full <request> parallel:on` would fan out the decompose's per-slice planning while
`ptp-full` Phase A's per-slice reviews stayed on the resolved config. `commands/full.md` SHALL
therefore parse and strip `parallel:on|off` in its outer session on the same terms as
`/ptp:full-plan` — after the `codex.mode` guaranteed abort, before the `plan-multiple` handoff, and
before branch-name derivation and the branch guard — and SHALL refuse an invalid or duplicated
candidate there. `skills/ptp-full/SKILL.md` SHALL accept the resolved posture as an input alongside
its existing `fast` input, SHALL NOT re-parse it, and Phase A SHALL thread it into the delegated
`ptp:plan-multiple`. The posture SHALL NOT be threaded into Phase B, which stays strictly sequential.

#### Scenario: One token governs both stages under /ptp:full too

- **WHEN** a user runs `/ptp:full <request> parallel:on` and all safety conditions hold in both stages
- **THEN** `commands/full.md` parses and strips the token once, threads the resolved posture into
  `ptp-full`, and Phase A's delegated `/ptp:plan-multiple` planning **and** its per-slice plan reviews
  both run concurrently — neither stage is left on the resolved config

#### Scenario: The apply phase never receives the posture

- **WHEN** `/ptp:full` resolves the parallel posture to `on` and the plan phase converges
- **THEN** Phase B runs strictly sequentially as before, having been given no parallel input

#### Scenario: One token parallelizes both stages

- **WHEN** a user runs `/ptp:full-plan <request> parallel:on` and all safety conditions hold in both
  stages
- **THEN** the delegated `/ptp:plan-multiple` runs its per-slice planning concurrently and
  `/ptp:full-plan` runs its per-slice plan reviews concurrently — neither stage is left serial

#### Scenario: The token is stripped before the handoff

- **WHEN** `/ptp:full-plan` hands the request text to `ptp:plan-multiple`
- **THEN** the text contains no `parallel:` token, and the posture is supplied as an explicit
  resolved input instead

#### Scenario: An invalid token refuses before any work

- **WHEN** the argument text contains `parallel:yes`, or both `parallel:on` and `parallel:off`
- **THEN** the command refuses and stops before the `ptp:plan-multiple` handoff, before the branch
  guard, and before any member or subagent is started, reporting every detected candidate

### Requirement: full-plan consumes plan-multiple's reported slice set rather than re-deriving it

`/ptp:full-plan` step 1 and `skills/ptp-full/SKILL.md` Phase A step 1 SHALL obtain the slice set from
`ptp:plan-multiple`'s **step-6 report** — the deterministic, ascending-change-id report `0034_02`
specifies — taking both the change ids and the one-line scopes the plan-review report requires,
rather than re-deriving the slice set from `npx openspec list` or any other source.

The commands SHALL NOT consume `PLAN-MULTIPLE-SLICES` / `PLAN-MULTIPLE-FALLBACK`. Per `0034_02` those
sentinels are the **internal beat-2 → beat-3 handoff** inside `/ptp:plan-multiple` and are not that
command's return to an orchestrating caller; an orchestrator that parsed them would be reaching
inside another command's internals.

When `/ptp:plan-multiple` took its single-change fallback path, its report names exactly one change
id; that id SHALL be treated as a one-element slice set, preserving the existing
single-change-fallback behavior in which step 2 runs `review-plan-full` once. When
`/ptp:plan-multiple` reports a refusal, or reports any member as failed or cross-reference-unverified,
`/ptp:full-plan` SHALL NOT proceed to step 2.

#### Scenario: Slice ids and scopes come from the reported slice set

- **WHEN** `ptp:plan-multiple` reports three planned slices with their one-line scopes
- **THEN** `/ptp:full-plan` uses those three ids and their scopes directly, invoking no
  `openspec list` to determine the slice set and parsing no internal beat-handoff sentinel

#### Scenario: The single-change fallback yields a one-element set

- **WHEN** `ptp:plan-multiple` reports that no split was needed and names the one change id it planned
- **THEN** the slice set is that single change id and `review-plan-full` runs exactly once

#### Scenario: A refused or partially failed decompose does not reach plan review

- **WHEN** `ptp:plan-multiple` reports a refusal, or reports a slice whose planning member failed
- **THEN** `/ptp:full-plan` stops without plan-reviewing any slice and does not report the run as
  successful

### Requirement: The plan-review report is deterministic and complete

`/ptp:full-plan` and `skills/ptp-full/SKILL.md` Phase A SHALL report the reviewed slices sorted by
**ascending change id**, byte-stable with respect to member completion order, listing for each slice
its one-line scope and its plan-review terminal state, and never collapsing
`PHASE 1 DONE — CODEX SKIPPED (mode=…)` into a plain both-phases label. Every member failure or
refusal SHALL appear in the report, and a run in which any member failed SHALL NOT be reported as
successful.

A rechecked slice's entry SHALL show the recheck's result beside the full review's state, with each open mismatch.

The two paths report different **coverage** by design, and the report SHALL make which one it is
evident: the parallel path lists every slice in the set, while the serial fail-fast path lists only
the slices actually reviewed, up to and including the first non-green one.

#### Scenario: Report order does not follow completion order

- **WHEN** the members for `XXXX_03_*`, `XXXX_01_*`, and `XXXX_02_*` return in that order
- **THEN** the report lists them as `XXXX_01_*`, `XXXX_02_*`, `XXXX_03_*`

#### Scenario: A failed member is reported, not dropped

- **WHEN** one member fails outright while the others converge
- **THEN** the joined report includes that member's failure, the gate fails, and the run is not
  reported as successful

#### Scenario: A recheck result stands beside the review state

- **WHEN** a slice's full review ends in `BOTH PHASES DONE` and its recheck fails
- **THEN** its entry shows both `BOTH PHASES DONE` and the failed recheck with its reason

### Requirement: The apply phase is unchanged by the plan-phase fan-out

This change SHALL NOT modify the apply phase in any way. `skills/ptp-full/SKILL.md` Phase B, the
`ptp-full-apply` flow, `/ptp:apply`, and `workflows/ptp-full-apply.js` SHALL remain strictly
sequential — one slice fully applied and code-reviewed before the next — and SHALL NOT be edited by
this change. The apply-convergence gate SHALL remain independent of the plan-convergence gate.

#### Scenario: Parallel mode does not reach the apply phase

- **WHEN** `parallel.mode` resolves to `on` and `/ptp:full` proceeds into Phase B after a fully
  converged plan phase
- **THEN** the apply phase still processes slices one at a time in plan order, with no concurrency

### Requirement: The plan-phase report renders one review-tally table per slice

`/ptp:full-plan` and `skills/ptp-full/SKILL.md` Phase A SHALL render, for every slice their report
covers, one review-tally table in the shared format defined by `0059_02_review-tally-table-format`,
placed with that slice's existing entry and emitted in the report's existing **ascending change id**
order. This SHALL apply to both plan-phase terminal points: the plan-convergence STOP report and the
plan-phase summary that precedes the apply-phase report. The tally SHALL be taken from that slice's
`review-plan-full` terminal outcome as joined, and SHALL NOT be re-derived by reading any file.

A slice whose member was unsuccessful or reported no tally SHALL render `unknown` per the shared
format's unknown rule, never a fabricated or zeroed table. A slice the run never reviewed — on the
serial fail-fast path, every slice after the first non-green one — SHALL render **no** table, the
report's existing coverage statement remaining the record of why.

A rechecked slice SHALL render the **key-wise sum** of that tally and each recheck's counts, or `unknown` if any is `unknown`, and SHALL name the number of passes.  Its caption SHALL carry the full review's terminal state.  The tables SHALL be byte-stable with respect to member completion order.

For `/ptp:full`, the combined terminal report SHALL render the plan-phase tables under this
requirement and SHALL defer the apply-phase tables to the `ptp-full-apply` three-bucket report,
restating neither. No tally SHALL be read by the plan-convergence gate.

#### Scenario: Serial and parallel paths render identical tables

- **WHEN** the same three slices are plan-reviewed once serially and once in a fan-out, with
  identical per-slice outcomes and tallies and no recheck
- **THEN** both runs render the same tables, in ascending change id order, byte-identical to each
  other

#### Scenario: A rechecked slice sums its passes

- **WHEN** a slice's initial member and one post-join cross-slice recheck each report a tally
- **THEN** that slice renders one table holding the key-wise sum of the two passes and names that two
  passes ran

#### Scenario: An unreviewed slice gets no table

- **WHEN** the serial path stops at the first non-green slice and later slices are never reviewed
- **THEN** those slices render no tally table and no fabricated tally, and the report still states
  that they were not reviewed

#### Scenario: The gate ignores the tally

- **WHEN** a slice with no failed recheck reports a tally showing capped or open findings while its terminal state is green
- **THEN** the plan-convergence gate still passes that slice, the tally changing no gate decision

### Requirement: Auto re-cut on plan-review budget exceeded

The system SHALL, when `review.autoRecutOnBudgetExceeded` resolves `true` and a slice's
`review-plan-full` terminal state is exactly `ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET
EXCEEDED`, invoke `/ptp:plan-multiple <that-slice-id>` in re-cut mode instead of stopping the run,
splice the returned children into the slice set at the parent's position in ascending story order,
plan-review each child, and apply the plan-convergence gate to the updated set. This trigger
SHALL NOT fire for `ITERATION CAP REACHED` or `PHASE 2 ITERATION CAP REACHED`, which SHALL still
STOP the run at the gate regardless of this setting's value.

This setting SHALL govern only a plan-review budget halt. A slice whose own `/ptp:plan` returns
`NEEDS SPLIT` SHALL be re-cut by the planner trigger whatever this setting's value. An
auto-triggered re-cut child whose own `/ptp:plan` returns `NEEDS SPLIT` SHALL likewise be re-cut by
the planner trigger, one lineage depth deeper, and SHALL NOT count as an immediate cap.

The system SHALL enforce a per-lineage depth cap of 2 before performing an auto re-cut by either
trigger (an original
slice is depth 0; its auto-recut children are depth 1; a depth-1 child's own auto-recut children are
depth 2; a depth-2 slice needing another re-cut SHALL fall back to stopping for that lineage).

The system SHALL enforce a total growth cap of `max(originalCount * 3, originalCount + 2)` slices in
the epic, where `originalCount` is the slice count the epic's decomposition originally produced, in
two passes because the actual child count is unknown until `/ptp:plan-multiple` returns. **Pre-check**
(before invoking `/ptp:plan-multiple`): using `/ptp:plan-multiple`'s guaranteed minimum growth of `+1`
net slice (at least 2 children replacing 1 parent), if `currentTotal + 1` would exceed the cap, the
re-cut SHALL be refused before invoking `/ptp:plan-multiple`, and that lineage SHALL fall back to
stopping — no parent SHALL be deleted in this case. **Post-check** (after a split returns): if the
actual child count makes the real total exceed the cap despite passing the pre-check, the children
SHALL still be spliced in and reviewed, the terminal report SHALL name the cap as exceeded for that
lineage, and no further slice in the same invocation SHALL be auto-re-cut.

If `/ptp:plan-multiple`'s re-cut invocation returns its single-change fallback (deciding the
budget-halted content is one coherent unit) rather than splitting, this SHALL be treated as a
recursion-cap outcome for that lineage: the run SHALL fall back to stopping, reporting that re-cut
analysis found no viable split.

A child produced by a split whose own `/ptp:plan` returns `NEEDS SPLIT` SHALL be excluded from
plan-review and re-cut by the planner trigger under the same caps before any review. Only when that
lineage stops SHALL the run fall back to stopping, reporting that child's proposed grandchild ids and
scopes as Phase A step 1 reports a standing `NEEDS SPLIT`. Only children that were
themselves successfully planned SHALL be plan-reviewed and folded into the gate.

This auto-recut step SHALL run identically — same trigger, same splice rule, same caps, same fallback
and `NEEDS SPLIT` handling, same report content — on both the serial and the parallel
plan-convergence gate paths. Only its place in the order SHALL differ by path.
When more than one non-green slice in a joined parallel set is eligible
for auto re-cut, the auto-recut *decision* for each SHALL be evaluated serially, in ascending change
id order, updating the running total after each one's pre-check/post-check outcome before the next.
Fan-out SHALL govern only how the resulting children's plan reviews run, so two concurrent
pre-checks can never both pass against a stale total and jointly exceed the growth cap.

Phase B's "captured slice ids" SHALL be Phase A's final slice set: when any auto re-cut split, every
split parent id SHALL already be replaced by its children ids in that set before Phase B is entered,
so Phase B SHALL NOT receive a deleted parent id and SHALL NOT omit a converged child.

#### Scenario: A budget-exceeded slice is auto re-cut when the setting is on

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `true` and slice `0099_02`'s plan review
  terminates in `ARTIFACT BUDGET EXCEEDED`
- **THEN** `/ptp:plan-multiple 0099_02` runs in re-cut mode, its children are spliced into the slice
  set at `0099_02`'s position, each child is plan-reviewed, and the gate is applied over the
  updated set — the run does not stop on `0099_02`'s original halt

#### Scenario: The setting off preserves today's STOP

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `false` and a slice's plan review terminates in
  `PHASE 2 ARTIFACT BUDGET EXCEEDED`
- **THEN** the run STOPs at the plan-convergence gate without a re-cut, recommending a manual
  `/ptp:plan-multiple <that-slice-id>`

#### Scenario: An iteration cap never triggers auto re-cut

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `true` and a slice's plan review terminates in
  `ITERATION CAP REACHED`
- **THEN** the run STOPs at the plan-convergence gate; no `/ptp:plan-multiple` re-cut is invoked for
  that slice

#### Scenario: The per-lineage depth cap falls back to stopping

- **WHEN** a depth-1 auto-recut child's own plan review again terminates in `ARTIFACT BUDGET EXCEEDED`
  and re-cutting it would produce a depth-2 child that itself halts on budget a third time
- **THEN** the third occurrence in that lineage falls back to stopping for that lineage, reporting the
  depth cap and recommending the manual command

#### Scenario: The total growth cap pre-check refuses before invoking plan-multiple

- **WHEN** an epic's original decomposition produced 2 slices, the current total is 6, and the cap is
  `max(2*3, 2+2) = 6`, so even the guaranteed minimum growth of `+1` would exceed it
- **THEN** the re-cut is refused before `/ptp:plan-multiple` is invoked, no parent is deleted, and
  that lineage falls back to stopping, reporting the growth cap that fired

#### Scenario: The total growth cap post-check accepts an over-cap split but blocks further auto re-cuts

- **WHEN** the pre-check passes but `/ptp:plan-multiple` splits the parent into 4 children instead of
  the minimum 2, pushing the actual total past the cap
- **THEN** the 4 children are still spliced in and plan-reviewed, the terminal report names the cap as
  exceeded for that lineage, and no further slice in the same invocation is offered auto re-cut

#### Scenario: A single-change fallback from re-cut mode is a cap outcome

- **WHEN** `/ptp:plan-multiple <that-slice-id>` in re-cut mode decides the budget-halted content is one
  coherent unit and returns its single-change fallback instead of splitting
- **THEN** the run falls back to stopping for that lineage, reporting that re-cut analysis found no
  viable split

#### Scenario: A split child returning NEEDS SPLIT is excluded from plan-review

- **WHEN** a re-cut splits a parent into two children and one child's own `/ptp:plan` returns
  `NEEDS SPLIT`
- **THEN** that child is excluded from plan-review and re-cut by the planner trigger while both caps
  have room, and only a stopped lineage leaves it standing, reported with its proposed grandchild ids
  and scopes; the other, successfully planned child is
  still plan-reviewed and folded into the gate

#### Scenario: Concurrent auto-recut candidates are decided serially, not concurrently

- **WHEN** a parallel-path joined set has two non-green slices both eligible for auto re-cut and the
  growth cap has room for only one of them to grow by its minimum
- **THEN** the two are evaluated one at a time in ascending change id order, the first's outcome
  updates the running total before the second is evaluated, and the second's pre-check correctly
  refuses if the updated total leaves no room

#### Scenario: Phase B receives the post-recut set, never a deleted parent

- **WHEN** slice `0099_02` was auto re-cut into `0099_02_01` and `0099_02_02`, both reaching a green
  plan-convergence state
- **THEN** Phase B's captured slice ids include `0099_02_01` and `0099_02_02` and do not include
  `0099_02`, which no longer exists as a change folder

#### Scenario: A slice's own NEEDS SPLIT is unaffected by this setting

- **WHEN** a slice's `/ptp:plan` (not its plan review) returns `NEEDS SPLIT`, once with
  `review.autoRecutOnBudgetExceeded` resolving `true` and once with it resolving `false`
- **THEN** both runs re-cut that slice by the planner trigger in the same way, and the setting
  changes nothing about it

### Requirement: Terminal report names every auto re-cut slice

The system SHALL, whenever any auto re-cut ran during a `/ptp:full` or `/ptp:full-plan` invocation, an `opus` fallback or failed attempt included, render an *Auto re-cut slices* section in the terminal report — on every STOP report and the ran-to-completion report — naming the trigger that fired, the parent id, each child id and its scope, and where each moved artifact (`brainstorm.md`, `analysis.md`) landed, relayed verbatim from the triggering `plan-multiple` re-cut's own step-6 report.  The trigger SHALL be named as `NEEDS SPLIT` for the planner trigger, as the budget halt's terminal state for the budget trigger, or as `opus` for the opus trigger.

For an `opus` split the section SHALL also name each child's own apply rating, relayed from that step-6 report.  It SHALL mark as kept each successfully planned child rated `opus` or whose `proposal.md` build state is `RED`.

The section SHALL name each `opus` fallback and each failed `opus` attempt.  A failed attempt is one that reached `/ptp:plan-multiple`, neither split nor fell back, and did not stop the run.

No `opus` decline, fallback or failed attempt SHALL be named as a stopped lineage or recommend `/ptp:plan-multiple <id>`.  A decline that never reached `/ptp:plan-multiple` SHALL NOT be named outside the *Opus re-cut* section.

#### Scenario: An auto re-cut is named in the terminal report

- **WHEN** slice `0099_02` was auto re-cut into `0099_02_01` and `0099_02_02` during a run that later
  reached its terminal state
- **THEN** the terminal report's *Auto re-cut slices* section names `0099_02` as the parent,
  `0099_02_01` and `0099_02_02` as its children with their scopes, and any moved `brainstorm.md` location

#### Scenario: The report names which trigger fired

- **WHEN** slice `0099_02` was re-cut on its own `NEEDS SPLIT` and slice `0099_04` on
  `ARTIFACT BUDGET EXCEEDED` in the same run
- **THEN** the *Auto re-cut slices* section names `NEEDS SPLIT` as `0099_02`'s trigger and
  `ARTIFACT BUDGET EXCEEDED` as `0099_04`'s

#### Scenario: An opus split names its trigger and each child's rating

- **WHEN** slice `0099_03` was re-cut by the opus trigger into `0099_03_01`, rated `sonnet.medium`,
  and `0099_03_02`, rated `opus.high`
- **THEN** the *Auto re-cut slices* section names `opus` as `0099_03`'s trigger and names each
  child's rating
- **AND** it marks `0099_03_02` as kept

#### Scenario: A RED child of an opus split is reported as kept

- **WHEN** an opus split's child is successfully planned, rated `sonnet.low`, and its `proposal.md`
  build state is `RED`
- **THEN** the *Auto re-cut slices* section marks that child as kept

#### Scenario: An opus fallback and a failed opus attempt recommend no manual re-cut

- **WHEN** the opus trigger's attempt on slice `0099_05` fell back, and its attempt on slice
  `0099_06` was refused without changing anything and without stopping the run
- **THEN** the *Auto re-cut slices* section names `0099_05` as a fallback and `0099_06` as a failed
  attempt with the reason the re-cut reported
- **AND** it names neither as a stopped lineage and recommends no `/ptp:plan-multiple <id>` for
  either

#### Scenario: A declined opus slice is not named

- **WHEN** the only slice rated `opus` was declined before `/ptp:plan-multiple` ran, by the cheap
  check or by a guard or cap, and no other auto re-cut ran
- **THEN** the terminal report renders no *Auto re-cut slices* section
- **AND** its *Opus re-cut* section names that slice with the reason it was declined

### Requirement: Phase A re-cuts a slice whose own plan returns NEEDS SPLIT

`/ptp:full`, `/ptp:full-plan` and `ptp-backlog-run` under `phase:plan` SHALL NOT stop when `ptp:plan-multiple`'s step-6 report names a slice whose own `/ptp:plan` returned `NEEDS SPLIT`.  Phase A step 1 SHALL instead re-cut each such slice by invoking `/ptp:plan-multiple <that-slice-id>` in re-cut mode, with the resolved parallel posture, before any plan review.

Slices SHALL be re-cut one at a time, in ascending change id order.  A split's children SHALL replace the parent in the slice set at the parent's position, carrying the dependencies the re-cut reported, and every sibling dependency the re-cut repointed SHALL be repointed in the slice set too.  Plan review SHALL start only when no slice in the set stands as `NEEDS SPLIT`.

This planner trigger SHALL always be on and SHALL read no configuration key.  It SHALL share the auto re-cut step's procedure and its one cap budget with the budget trigger: every re-cut by either trigger SHALL count toward the per-lineage depth cap and the total growth cap.

No change id SHALL be re-cut more than once in one invocation.  When a planner-trigger re-cut returns the single-change fallback and that plan succeeds, the slice SHALL count as planned.  When that fallback plan returns `NEEDS SPLIT` again, its lineage SHALL stop.  A slice id that names no change folder and fails `/ptp:plan-multiple`'s folderless re-cut reading (an active epic container, no archived change of that id) SHALL NOT be handed to `/ptp:plan-multiple`, and its lineage SHALL stop.

When a lineage stops in step 1, Phase A SHALL stop before plan review.  It SHALL report each slice still standing as `NEEDS SPLIT` as a success, with its proposed child ids and scopes verbatim, the reason auto re-cut stopped, and the manual `/ptp:plan-multiple <that-slice-id>`.  Phase A SHALL also stop when a re-cut reports a refusal, a failed or cross-reference-unverified member, or its implementation-already-started STOP, reporting it as for the first decomposition.  Phase B SHALL NOT be entered after any of these stops.

#### Scenario: A NEEDS SPLIT slice is re-cut before plan review

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `false` and slice `0099_02`'s own `/ptp:plan`
  returns `NEEDS SPLIT` during the decomposition
- **THEN** `/ptp:plan-multiple 0099_02` runs in re-cut mode before any plan review, its children
  replace `0099_02` at its position, and plan review runs over the updated set

#### Scenario: A child returning NEEDS SPLIT is re-cut again

- **WHEN** the re-cut of `0099_02` yields child `0099_02_01` whose own `/ptp:plan` returns
  `NEEDS SPLIT`, and both caps have room
- **THEN** `0099_02_01` is re-cut too, its children are depth 2, and plan review starts only after it

#### Scenario: The depth cap stops a lineage

- **WHEN** a depth-2 slice's own `/ptp:plan` returns `NEEDS SPLIT`
- **THEN** it is not re-cut, Phase A stops before plan review, the report names the depth cap, the
  slice's proposed child ids and the manual `/ptp:plan-multiple <that-slice-id>`, and Phase B is not
  entered

#### Scenario: A fallback that still needs a split stops its lineage

- **WHEN** the re-cut of `0099_02` returns the single-change fallback and that plan returns
  `NEEDS SPLIT` again
- **THEN** `0099_02` is not re-cut a second time, and Phase A stops with `0099_02` reported as a
  standing `NEEDS SPLIT`

#### Scenario: A failed re-cut member stops the run

- **WHEN** a planner-trigger re-cut reports a failed member
- **THEN** Phase A stops before plan review and reports the failure as it would for the first
  decomposition

### Requirement: Phase A offers an explicitly opus-rated slice an optional re-cut

When `plan.recutOpusSlices` resolves `true`, `/ptp:full`, `/ptp:full-plan` and `ptp-backlog-run` SHALL run one opus trigger pass in Phase A, after step 1's `NEEDS SPLIT` re-cuts settle and before step 2's plan review.  The pass SHALL read no other configuration key.  It SHALL walk the slice set one slice at a time, in ascending change id order.  Every rule and scenario below assumes the key resolves `true`.

A slice SHALL be considered only when line 1 of its `effort.md` is an explicit `opus`.  A missing or unparseable `effort.md` SHALL never be considered.  A descendant of an opus split from the same invocation SHALL NOT be offered.

A cheap check SHALL only decline, never cut.  It SHALL decline `opus.xhigh`, an id already re-cut in this invocation, any slice while the over-cap lock is set, a slice at depth 2, and any slice once the real slice count has reached the growth cap.  It SHALL also decline a slice whose epic has no container `brainstorm.md`, a slice that declares `RED`, and a slice that an active `RED` change names as its closing change.  Otherwise it SHALL go on only when it can name a size signal: more than 30 tasks, more than 3 spec delta files, or broad blast radius.

A slice that passes SHALL be handed to `/ptp:plan-multiple <id>` with the opus re-cut input and the resolved parallel posture.

A decline, a fallback, the implementation-already-started STOP, and a refused, failed or `needs-human-action` run that changed nothing under `openspec/changes/` or `openspec/brainstorms/` SHALL be no-ops.  A no-op SHALL leave the slice's plan untouched, SHALL NOT add the id to the re-cut id set, and SHALL let the run carry on with no STOP and no manual-command recommendation.  Any other failure SHALL STOP the run before plan review.

A split SHALL be spliced in as an ordinary re-cut.  Its children SHALL keep the parent's depth.  Its net growth SHALL never be counted in the planner and budget triggers' growth-cap checks, so it SHALL never set the over-cap lock.

#### Scenario: A large opus slice is offered before plan review

- **WHEN** step 1 settled and slice `0099_02`'s `effort.md` line 1 is `opus.medium` and its `tasks.md` holds 35 checkboxes
- **THEN** `/ptp:plan-multiple 0099_02` runs with the opus re-cut input before any plan review

#### Scenario: A run with no explicit opus slice is unchanged

- **WHEN** every slice's `effort.md` line 1 is `sonnet` or `haiku`, or a slice's `effort.md` is missing
- **THEN** the pass invokes no `/ptp:plan-multiple` and changes no slice's plan, and the terminal report's *Opus re-cut* section names each slice whose `effort.md` is missing and ends with its summary line
- **AND** each slice rated `sonnet` or `haiku` is recorded `not-needed`, and the slice with no `effort.md` is recorded `declined`

#### Scenario: A declined slice is left untouched

- **WHEN** an `opus.high` slice has 10 tasks, 2 delta files and no broad blast radius
- **THEN** it is declined, its plan is untouched, its `stages/opus-recut.json` records `declined`, its id is not in the re-cut id set, and the run continues with no manual-command recommendation

#### Scenario: A fallback keeps the slice eligible for a later budget re-cut

- **WHEN** the opus re-cut of `0099_02` returns the fallback, and its plan review later halts on `ARTIFACT BUDGET EXCEEDED` with `review.autoRecutOnBudgetExceeded` resolving `true`
- **THEN** `0099_02`'s plan is still untouched after the pass, and the budget trigger may re-cut it

#### Scenario: A failure that changed nothing is a no-op

- **WHEN** the opus re-cut of `0099_02` returns `refused` and nothing under `openspec/changes/` or `openspec/brainstorms/` changed
- **THEN** the pass moves to the next slice without stopping the run

#### Scenario: A failure after the cut stops the run

- **WHEN** the opus re-cut of `0099_02` split it and one child's `/ptp:plan` failed
- **THEN** the run STOPs before plan review

#### Scenario: An opus split skips the shared cap checks

- **WHEN** a depth-0 slice in an epic of 2 original slices is split by the opus trigger into 3 children
- **THEN** the children are depth 0, none of them is offered to the opus trigger again, `currentTotal` is unchanged, and the over-cap lock is not set

### Requirement: Terminal report always shows the opus re-cut outcome

Every `/ptp:full` and `/ptp:full-plan` terminal report rendered once Phase A has started SHALL carry an *Opus re-cut* section: each Phase A step-1 STOP, each opus-pass STOP, each plan-convergence STOP, and the ran-to-completion or apply-phase halt report.  The Phase 0 STOP and the Codex-missing report SHALL NOT carry it.  The section SHALL render beside *Auto re-cut slices* and SHALL NOT change that section's render rule.

The section SHALL hold one line per slice, in ascending change id order.  A slice the opus pass walked whose `effort.md` line 1 is `opus`, missing or unparseable SHALL read `split into <child ids>` or `not split, because <reason>`.  The reasons SHALL be the ones `skills/ptp-full/references/opus-recut.md` names: `opus.xhigh`; an id already re-cut, the over-cap lock, the depth cap or the growth cap; no container `brainstorm.md`; a declared `RED` or a closing change; no size signal; a fallback; no pre-call snapshot; a failed attempt; a kept opus child of a split parent; and a missing or unparseable line 1.  A walked slice rated `sonnet` or `haiku` SHALL have its own named reason but SHALL get no line.

A slice that a step-1 STOP or a pass STOP left unwalked SHALL read `did not run`.  A slice spliced into the set after the pass ended SHALL read `not checked`.  A walked slice SHALL keep its line after a later re-cut replaces it.

The section SHALL end with one summary line that counts the lines above it as split, not split, not run and not checked.  With no slice ids the section SHALL be the summary line `Opus re-cut: did not run` alone.  Every line SHALL come from in-session state, never from a file.

When `plan.recutOpusSlices` resolves `false`, the section SHALL be the one line `Opus re-cut: disabled by config (plan.recutOpusSlices is false)` alone, on every report that carries the section.  The per-slice lines and the summary line SHALL NOT render.  The rest of this requirement applies when the key resolves `true`.

#### Scenario: A declined opus slice gets a reason line

- **WHEN** slice `0099_02` is rated `opus.high`, has 10 tasks, 2 delta files and no broad blast radius, and the run completes
- **THEN** the *Opus re-cut* section reads `0099_02: not split, because no size signal`
- **AND** its summary line counts `0099_02` as not split

#### Scenario: An opus split and its kept child each get a line

- **WHEN** the opus trigger split `0099_03` into `0099_03_01`, rated `sonnet.medium`, and `0099_03_02`, rated `opus.high`
- **THEN** the section reads `0099_03: split into 0099_03_01, 0099_03_02` and `0099_03_02: not split, because kept opus child of split parent 0099_03`
- **AND** it prints no line for `0099_03_01`

#### Scenario: An unreadable effort line is reported

- **WHEN** slice `0099_04` has no `effort.md`
- **THEN** the section reads `0099_04: not split, because effort.md line 1 is missing or unparseable`

#### Scenario: A pass STOP leaves the later slices not run

- **WHEN** the opus attempt on `0099_02` failed after changing files, which STOPs the run, and `0099_03` is later in the set
- **THEN** the section reads `0099_02: not split, because failed attempt: <reason>` and `0099_03: did not run`

#### Scenario: A step-1 STOP leaves every slice not run

- **WHEN** Phase A step 1 stops on a lineage cap with `0099_01` and `0099_02` in the set
- **THEN** both slices read `did not run`, and the summary line counts 2 not run

#### Scenario: A slice added after the pass is not checked

- **WHEN** the pass walked `0099_05`, rated `opus.high`, and the budget trigger later re-cut it into `0099_05_01` and `0099_05_02`
- **THEN** both children read `not checked`, and `0099_05` keeps the line the pass gave it

#### Scenario: A run with no slice ids prints the summary alone

- **WHEN** `plan-multiple` refuses in Phase A step 1 and reports no slice ids
- **THEN** the section is the line `Opus re-cut: did not run` alone

#### Scenario: A brainstorm STOP shows no opus section

- **WHEN** Phase 0 ends in `ITERATION CAP REACHED`
- **THEN** the terminal report renders no *Opus re-cut* section

#### Scenario: A disabled pass prints one line

- **WHEN** `plan.recutOpusSlices` resolves `false` and the run completes with slices `0099_01` and `0099_02`
- **THEN** the *Opus re-cut* section is the line `Opus re-cut: disabled by config (plan.recutOpusSlices is false)` alone

### Requirement: The opus pass records each walked slice's outcome

The ptp-full outer session SHALL write `stages/opus-recut.json` for every slice the opus trigger pass walked, under `/ptp:full`, `/ptp:full-plan`, `ptp-backlog-run` and `/ptp:prompt-write-and-full`.  It SHALL write all of them in one batch when the pass ends or STOPs, after the failure check's last listing comparison.  No record and no temporary file SHALL be written between a listing and its comparison.  A slice the pass never reached SHALL get no record.

Each record SHALL carry one `terminalState`.  A slice whose `effort.md` line 1 is `sonnet` or `haiku` SHALL be `not-needed`.  Any other decline, a missing or unparseable line 1 included, SHALL be `declined`.  A fallback SHALL be `fallback`.  The implementation-already-started STOP and an unchanged refused, failed or `needs-human-action` run SHALL be `failed`.

A split SHALL be recorded `split` in every surviving descendant once its lineage settles, whatever that descendant's own rating, naming the original opus parent.  Every record SHALL carry the reason the pass kept for its slice, when it kept one, so a kept opus child's record carries the kept reason.

After a STOP caused by a changed listing, the failing slice SHALL be recorded `failed` if its folder still exists.  Otherwise the report SHALL say that no record was written for it.

A record SHALL be written only into a slice folder that already exists.  The writer SHALL NOT create a slice folder.  Each write SHALL be a temporary file in the same `stages/` folder renamed over the live file.  A re-run SHALL overwrite the record.  A failed write SHALL be reported and SHALL change no terminal state.  No step SHALL read the record to decide anything.

#### Scenario: Records are written once, after the last listing

- **WHEN** the pass walks `0099_01` (rated `sonnet.medium`), declines `0099_02`, and hands `0099_03` to `/ptp:plan-multiple`, which falls back
- **THEN** no record is written while the pass runs
- **AND** after the pass, `0099_01` records `not-needed`, `0099_02` `declined` and `0099_03` `fallback`, each with its reason

#### Scenario: A split's record reaches every surviving descendant

- **WHEN** `0099_02` is split into `0099_02_01`, rated `sonnet.medium`, and `0099_02_02`, and `0099_02_02` returns `NEEDS SPLIT` and is re-cut into `0099_02_02_01` and `0099_02_02_02`
- **THEN** `0099_02_01`, `0099_02_02_01` and `0099_02_02_02` each record `split` naming `0099_02`
- **AND** no record is written for `0099_02` or `0099_02_02`

#### Scenario: A kept opus child is recorded as kept

- **WHEN** an opus split of `0099_02` yields child `0099_02_02` rated `opus.high`
- **THEN** `0099_02_02` records `split` naming `0099_02`, with the kept reason

#### Scenario: A changed listing STOP records what it can

- **WHEN** `0099_01` was declined and the failed attempt on `0099_02` changed the listing
- **THEN** `0099_01` records `declined`, `0099_02` records `failed` if its folder still exists, and no later slice gets a record
- **AND** when `0099_02`'s folder is gone, the report says no record was written for it

#### Scenario: No folder is created for a record

- **WHEN** a walked slice has no `openspec/changes/<id>/` folder when the batch runs
- **THEN** no folder and no record are created for it

#### Scenario: A failed write blocks nothing

- **WHEN** the write of one slice's record fails
- **THEN** its temporary file is removed, the failure is reported, the batch writes the other records, and the run's terminal state is unchanged

### Requirement: plan.recutOpusSlices gates the opus trigger pass

The system SHALL resolve `plan.recutOpusSlices` once, up front, in `skills/ptp-full/SKILL.md`'s *Precondition* section, right after `review.autoRecutOnBudgetExceeded`, over the layered configuration contract owned by `ptp-workspace`.  A layer whose file is missing, whose key is absent, whose JSON is unparseable, or whose value is not a JSON boolean SHALL leave the previously resolved value unchanged.  The default `false` SHALL apply when no layer supplies a valid boolean.  Resolution SHALL NOT stop the command.  This one site SHALL cover `/ptp:full`, `/ptp:full-plan` and every caller that runs `ptp-full` inline.

When the key resolves `false`, the opus trigger pass SHALL NOT run.  No slice SHALL be offered or walked, no pre-call listing SHALL be taken, no `/ptp:plan-multiple` call SHALL carry the opus re-cut input, and no `stages/opus-recut.json` SHALL be written or changed.  Each slice SHALL keep its `effort.md` rating for plan review and Phase B.

When the key resolves `true`, the pass SHALL run as *Phase A offers an explicitly opus-rated slice an optional re-cut* specifies.  The key SHALL NOT govern the planner trigger or the budget trigger.

#### Scenario: The pass is off by default

- **WHEN** no configuration layer sets `plan.recutOpusSlices`, and slice `0099_02` is rated `opus.medium` with 35 checkboxes
- **THEN** no `/ptp:plan-multiple` call carries the opus re-cut input, no `stages/opus-recut.json` is written, and Phase B applies `0099_02` at `opus.medium`

#### Scenario: A non-boolean value resolves to false

- **WHEN** a configuration layer sets `plan.recutOpusSlices` to the string `"true"`
- **THEN** that layer is ignored, the value resolves `false`, and the command does not stop

#### Scenario: True runs the pass

- **WHEN** a configuration layer sets `plan.recutOpusSlices` to `true`, and slice `0099_02` is rated `opus.medium` with 35 checkboxes
- **THEN** `/ptp:plan-multiple 0099_02` runs with the opus re-cut input before any plan review

#### Scenario: The other triggers ignore the key

- **WHEN** `plan.recutOpusSlices` resolves `false` and slice `0099_02`'s own `/ptp:plan` returns `NEEDS SPLIT`
- **THEN** the planner trigger re-cuts `0099_02` before plan review, as it does when the key is `true`

### Requirement: A re-cut carries the lineage's open review findings

Phase A SHALL keep a session-only list of open review findings per slice.  A first-decomposition slice SHALL start with any findings passed to that decomposition, and a split's child with a copy of its parent's list.  A budget halt SHALL add the open findings of the slice's outcome.

Every auto re-cut, whatever its trigger, SHALL pass a non-empty list through `/ptp:plan-multiple`'s open-findings input, and omit it for an empty one.  No gate, guard or cap SHALL read the list.

#### Scenario: A budget re-cut passes the open findings

- **WHEN** `review.autoRecutOnBudgetExceeded` resolves `true` and slice `0099_02`'s plan review ends in `ARTIFACT BUDGET EXCEEDED` with two open findings
- **THEN** `/ptp:plan-multiple 0099_02` receives both findings through its open-findings input

#### Scenario: A later re-cut of a child passes them again

- **WHEN** child `0099_02_01` of that re-cut returns `NEEDS SPLIT` from its own `/ptp:plan`
- **THEN** the planner trigger's `/ptp:plan-multiple 0099_02_01` call receives the same two findings

#### Scenario: A child's findings do not reach its sibling

- **WHEN** child `0099_02_01` halts on budget with one new open finding, and sibling `0099_02_02` is re-cut later
- **THEN** the re-cut of `0099_02_01` receives three findings and the re-cut of `0099_02_02` receives the two inherited ones

#### Scenario: A re-cut without findings is unchanged

- **WHEN** slice `0099_03`, whose findings list is empty, returns `NEEDS SPLIT` during the first decomposition
- **THEN** its re-cut call carries no open-findings input

#### Scenario: A missing findings list does not block the re-cut

- **WHEN** a budget-halted slice's outcome carries no findings list
- **THEN** the re-cut still runs under the same guards and caps, and no finding is made up

### Requirement: The terminal report lists a budget-halted slice's open findings

The *Auto re-cut slices* entry of each budget-trigger re-cut, even a failed one, and the plan-convergence STOP entry of each budget-halted slice SHALL list its open findings (`none` if empty, `unknown` if missing) and relay the outcome's second-reviewer line, if any.

An *Auto re-cut slices* entry SHALL name the ancestor ids of inherited findings its re-cut passed.  An iteration-capped slice's STOP entry SHALL stay unchanged.

#### Scenario: A re-cut entry lists the findings

- **WHEN** slice `0099_02` was re-cut after `ARTIFACT BUDGET EXCEEDED` in its main review phase, with two open findings
- **THEN** its *Auto re-cut slices* entry lists both findings and carries `Second reviewer never ran: Phase 1 halted on the artifact budget.`

#### Scenario: The STOP lists the findings

- **WHEN** slice `0099_02` ends in `PHASE 2 ARTIFACT BUDGET EXCEEDED` with one open finding, and the key resolves `false` or a guard or cap stops its lineage
- **THEN** its STOP entry lists that finding without the second-reviewer line

#### Scenario: Inherited findings are named by their source

- **WHEN** child `0099_02_01` is re-cut on its own `NEEDS SPLIT` with findings inherited from `0099_02`
- **THEN** its entry names `0099_02` as the source of the findings it passed

#### Scenario: An unreported list is not shown as empty

- **WHEN** a budget-halted slice's outcome carries no findings list
- **THEN** the report shows `Open findings: unknown`, never `none`

### Requirement: review.autoRecutOnBudgetExceeded resolves to true unless a layer sets it

`skills/ptp-full/SKILL.md`'s *Precondition* section SHALL resolve `review.autoRecutOnBudgetExceeded` once, up front, over the layered configuration contract owned by `ptp-workspace`.  This one site SHALL cover `/ptp:full` and `/ptp:full-plan`.

A layer without a valid JSON boolean for the key SHALL leave the previously resolved value unchanged.  The default `true` SHALL apply only when no layer supplies one.  Resolution SHALL NOT stop the command.

#### Scenario: Missing or malformed config defaults to true

- **WHEN** every configuration layer is missing, lacks the key, has unparseable JSON, or has a non-boolean value
- **THEN** the resolved value is `true` and the command proceeds without stopping

#### Scenario: An explicit false is honored

- **WHEN** a configuration layer validly sets the key to `false` and no more specific layer validly sets it
- **THEN** the resolved value is `false` for both `/ptp:full` and `/ptp:full-plan`, and a slice's plan-review budget halt stops the run

#### Scenario: A malformed layer does not hide a valid one

- **WHEN** the global layer sets the key to `false` and the project layer sets it to the string `"true"`
- **THEN** the resolved value is `false`

### Requirement: The recheck is one narrow main-agent pass

A recheck SHALL be one `ptp-run-at-model` main run at the `plan-review` target, with no second reviewer.  It SHALL look only for mismatches between the slice's plan and the current plan of its changed dependencies, using the before/after difference as a guide.

It MAY make small edits to its own slice's plan files and to nothing else.  It SHALL NOT check size, ask for a re-cut, or apply `review.minSeverity`.

#### Scenario: A small mismatch is fixed in place

- **WHEN** a dependency's review renamed a field that the slice's plan still uses under its old name
- **THEN** the recheck corrects the name in its own slice, leaves the dependency's files alone, and passes

#### Scenario: A low-severity mismatch still counts

- **WHEN** `review.minSeverity` resolves to `high` and the recheck finds a mismatch it would rate low
- **THEN** the recheck passes only once that mismatch is fixed

#### Scenario: An oversized slice does not fail the recheck

- **WHEN** the only problem left in a rechecked slice is a `tasks.md` over its word budget
- **THEN** the recheck passes and asks for no re-cut

#### Scenario: Without a copy the whole plan is read

- **WHEN** no copy of a dependency's plan exists
- **THEN** the recheck reads that dependency's whole current plan

### Requirement: Phase A copies each slice's plan before its first review

On the parallel path the outer session SHALL copy each slice's proposal, design, tasks and spec deltas to an OS temp folder outside the workspace before that slice's first review.  Children of a re-cut SHALL be copied too.  A failed copy SHALL NOT stop the run.

#### Scenario: An edit without a counted fix is still seen

- **WHEN** a dependency's review trims `tasks.md` for size and reports zero fixes
- **THEN** the comparison shows the edit and the slices that depend on it are rechecked

#### Scenario: A failed copy leads to a recheck

- **WHEN** a dependency's plan could not be copied and its review reported zero fixes
- **THEN** that dependency counts as changed and the run goes on

### Requirement: A failed recheck marks its slice as not converged

A recheck SHALL pass only when no mismatch is left and `openspec validate <id> --strict` is clean.  A recheck that fails to run SHALL count as failed.

After a failed recheck the outer session SHALL set the slice's `stages/plan.json` to `cap-reached`.  The report's `/ptp:full-apply` advice SHALL leave out that slice and every slice that depends on it, directly or not.

Whether a slice may be re-cut for size SHALL be read from its full review state only.

#### Scenario: A failed recheck changes the marker

- **WHEN** a slice's full review wrote `converged` and its recheck then leaves a mismatch open
- **THEN** `stages/plan.json` holds `cap-reached`, written with the atomic marker protocol, and keeps the full review's `reviewers` and `iterations`

#### Scenario: A failed recheck never triggers a re-cut

- **WHEN** a slice's full review is green and its recheck fails
- **THEN** the slice is not re-cut, Phase B is not entered, and the `/ptp:full-apply` advice names neither the slice nor its dependents

#### Scenario: A passed recheck leaves a size halt eligible

- **WHEN** a slice's full review ends in `ARTIFACT BUDGET EXCEEDED` and `review.autoRecutOnBudgetExceeded` resolves `true`
- **THEN** its re-cut is offered before the walk
- **AND** when a guard or cap stops that re-cut, a passed recheck clears nothing and starts no re-cut

### Requirement: Size re-cuts settle before one recheck walk

On the parallel path, Phase A SHALL finish every budget-trigger re-cut and review the children before one recheck walk over the final slice set, then apply the gate.  No slice SHALL be rechecked twice.

A budget split SHALL count as a change: the walk SHALL recheck every slice whose dependency it repointed, against the final replacement slices.  A slice with no plan SHALL NOT be rechecked.

A gate that must fail SHALL NOT skip the walk.  A re-cut that stops the run SHALL skip it.

#### Scenario: Re-cuts come before the walk

- **WHEN** a parallel run joins its first reviews, `0099_01` halted on size and may be re-cut, `0099_02`'s review applied fixes, and `0099_03` depends on `0099_02`
- **THEN** `0099_01` is re-cut and its children are planned and reviewed before `0099_03` is rechecked
- **AND** `0099_03` is rechecked once, and the gate follows

#### Scenario: A child that halts on size is re-cut before the walk

- **WHEN** child `0099_01_02` of a budget re-cut also halts on size, and may be re-cut
- **THEN** `0099_01_02` is re-cut and its children are reviewed before the walk starts

#### Scenario: A split whose reviews fixed nothing still triggers the recheck

- **WHEN** `0099_01` is split into `0099_01_01` and `0099_01_02`, neither child's review applied a fix, and `0099_02` depended on `0099_01`
- **THEN** `0099_02` is rechecked against the current plans of both children

#### Scenario: A replacement without a plan is left out

- **WHEN** `0099_02` depended on the split `0099_01`, and a child of `0099_01` stopped at `NEEDS SPLIT` with no plan
- **THEN** `0099_02` is rechecked against the replacements that have a plan, and the gate fails
- **AND** when no replacement has a plan, the recheck of `0099_02` counts as failed

#### Scenario: Two splits in one lineage give one recheck

- **WHEN** `0099_01` is split, its last child `0099_01_02` is split again, and `0099_02` was reviewed when it depended on `0099_01`
- **THEN** `0099_02` is rechecked once, against `0099_01_01` and the children of `0099_01_02`

#### Scenario: A gate that must fail does not skip the walk

- **WHEN** `0099_04` depends on a changed slice, and another slice's lineage was stopped by a guard or cap, or hit an iteration cap, or halted on size while `review.autoRecutOnBudgetExceeded` is `false`
- **THEN** `0099_04` is still rechecked, and the gate then fails

#### Scenario: One capped slice does not stop another slice's re-cut

- **WHEN** `0099_01` ends in `ITERATION CAP REACHED`, `0099_02` halts on size, and its re-cut is allowed
- **THEN** `0099_02` is still re-cut

#### Scenario: A re-cut that stops the run skips the walk

- **WHEN** a budget-trigger re-cut reports a refusal, a failed or cross-reference-unverified member, or its implementation-already-started STOP
- **THEN** the run STOPs there with no recheck walk

#### Scenario: The serial path keeps its order

- **WHEN** a slice halts on size on the serial path and is re-cut
- **THEN** its children are reviewed before any later original slice, and no walk runs
