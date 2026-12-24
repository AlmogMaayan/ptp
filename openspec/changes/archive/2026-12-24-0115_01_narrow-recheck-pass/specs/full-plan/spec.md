## MODIFIED Requirements

### Requirement: A post-join cross-slice recheck preserves the coherence the serial path gave for free

On the parallel path, per-slice greenness alone SHALL NOT be treated as evidence that the slice set is
mutually coherent, and the commands SHALL NOT rely on the write-disjointness condition to establish
that coherence — that condition governs **writes** only.

After the join and before the gate, the main agent SHALL walk the slice set in ascending change id order, one slice at a time, and give one narrow recheck to each slice that declares a changed dependency.  Each slice is rechecked at most once per walk, and a repeated walk SHALL count only changes made since the previous one.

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

## ADDED Requirements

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

- **WHEN** a slice's full review ends in `ARTIFACT BUDGET EXCEEDED`, its recheck passes, and `review.autoRecutOnBudgetExceeded` resolves `true`
- **THEN** the auto re-cut still offers that slice a re-cut
