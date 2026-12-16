## MODIFIED Requirements

### Requirement: full-plan fans out per-slice plan review under the parallel contract

`/ptp:full-plan` step 2 and `skills/ptp-full/SKILL.md` Phase A SHALL adopt the `ptp-parallel-fanout`
contract for their per-slice `review-plan-full` runs. Before fanning out they SHALL establish the
contract's four safety conditions and SHALL state where each is established. The conditions are named
below solely to record that establishment; their normative definition remains the
`ptp-parallel-fanout` skill's, and these commands SHALL name-and-cite rather than reproduce the
contract's rules:

1. **Disjoint writes** — each `review-plan-full` edits only its own slice's `proposal.md`,
   `design.md`, `tasks.md`, and spec deltas, and writes its convergence marker under that slice's own
   `openspec/changes/<id>/stages/` directory; there is no shared review store. Writes a member makes
   into the shared `ptp-telemetry` store through that store's enumerated concurrency-safe protocols
   are the contract's **closed exception** per `0034_01` and SHALL NOT be treated as defeating this
   condition; no other shared path is written.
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

The reason: a plan review legitimately reads a **dependency slice's** artifacts when checking
cross-slice consistency. On the serial path a dependent slice is always reviewed after its
dependencies have finished being fixed, so per-slice greenness also evidenced cross-slice coherence.
Under fan-out that ordering is gone and a member may read a dependency slice mid-edit. Nothing is
corrupted — no member can write outside its own change folder — but the coherence evidence is lost.

On the **parallel** path, therefore, after joining every member and **before** applying the
convergence gate, the command SHALL perform a **post-join cross-slice recheck**, which SHALL be
transitive over the dependency graph rather than a single wave of immediate dependents:

1. Seed a `dirty` set with every slice whose own member applied inline artifact fixes during the
   fan-out. Each member SHALL report a per-slice **fixes-applied** signal alongside its terminal
   state, and the join SHALL collect it. No new marker file or artifact is required for this: a
   `review-plan-full` run already reports the per-iteration fixes-applied counts and the total
   findings fixed that `ptp-review-loop` specifies for both of its terminal states, so the signal is
   "that total is greater than zero" and neither `review-plan-full` nor `ptp-review-loop` is edited by
   this change. The signal SHALL be collected from **every** member, including one that terminated
   non-green, because a capped member may still have applied fixes before capping. If a member's
   fixes-applied signal is missing or cannot be determined, its slice SHALL be treated as **dirty** —
   the unknown case fails safe toward rechecking, never toward skipping.
2. Walk the slice set **once, in ascending change id order**. For each slice that declares any
   member of `dirty` as a dependency, run **one** additional `review-plan-full` pass over it,
   serially. If that pass itself applies inline fixes, add that slice to `dirty` before continuing
   the walk. The **same fail-safe rule applies to a recheck pass** as to an initial member: if a
   recheck's fixes-applied signal is missing or cannot be determined, its slice SHALL be added to
   `dirty` before the walk continues. The unknown case SHALL fail safe toward rechecking at **every**
   point in the walk, not only at the seed.
3. Apply the convergence gate over the set of slice outcomes as updated by that walk.

A single ascending walk SHALL be sufficient to reach a fixed point, and this SHALL be relied on
rather than an iteration cap: `0034_02` requires slice ids to be unique, strictly ascending, and free
of forward or self dependencies, so every dependency edge points from a higher change id to a lower
one. A fix to a slice can therefore only affect slices later in the walk, which have not been
rechecked yet. Each slice is rechecked **at most once**, and no slice can be left stale behind the
walk — including transitively, as in `A → B → C` where a fix to `A` causes `B`'s recheck to apply
fixes and `C`, later in the walk, is then rechecked because `B` has entered `dirty`.

Any slice still non-green after its recheck SHALL fail the gate. The **serial** path SHALL run **no**
recheck, because its ordering already establishes the property. Eliminating the stale read at its
source SHALL remain out of scope; `0034_01`'s reserved **dependency-wave fan-out** variant is the
named eventual remedy, and this change SHALL NOT implement it.

#### Scenario: A concurrently fixed dependency triggers a recheck of its dependents

- **WHEN** slices `XXXX_01`, `XXXX_02`, and `XXXX_03` are plan-reviewed concurrently, `XXXX_03`
  declares `XXXX_01` as a dependency, and `XXXX_01`'s member applied inline fixes during the fan-out
- **THEN** after the join and before the gate, `XXXX_03` gets one additional `review-plan-full` pass,
  and the gate is applied over the outcomes as updated by that pass

#### Scenario: Drift propagates transitively through the walk

- **WHEN** `XXXX_02` depends on `XXXX_01`, `XXXX_03` depends on `XXXX_02`, all three are reviewed
  concurrently, `XXXX_01`'s member applies inline fixes, and `XXXX_02`'s recheck then applies inline
  fixes of its own
- **THEN** `XXXX_02` enters the dirty set and `XXXX_03` — later in the ascending walk — is rechecked
  as well, so no slice is left stale behind the walk, and each slice is rechecked at most once

#### Scenario: Drift found by the recheck fails the gate

- **WHEN** the post-join recheck of a dependent slice does not reach a green terminal state
- **THEN** the convergence gate fails, the slice's state is reported, and `/ptp:full` does not enter
  Phase B

#### Scenario: An undeterminable fixes-applied signal fails safe

- **WHEN** a member returns without a usable fixes-applied signal — for example a member that failed
  outright — and another slice declares its slice as a dependency; **AND WHEN** a **recheck** pass
  likewise returns without a usable signal
- **THEN** in both cases that slice is treated as dirty and its dependents later in the walk are
  rechecked, rather than the unknown being read as "no fixes applied"

#### Scenario: A capped member's fixes still seed the dirty set

- **WHEN** a member terminates with `ITERATION CAP REACHED` having applied fixes before capping
- **THEN** its slice enters the dirty set and its dependents are rechecked, even though the gate will
  fail on that slice's own terminal state

#### Scenario: No fixes means no recheck, and the serial path never rechecks

- **WHEN** a parallel run's members applied no inline fixes to any slice that another slice declares
  as a dependency; **AND WHEN** a run takes the serial path
- **THEN** no additional pass runs in either case — in the first because there is no drift to catch,
  in the second because the serial ordering already established cross-slice coherence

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


