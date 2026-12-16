## ADDED Requirements

### Requirement: full-plan fans out per-slice plan review under the parallel contract

`/ptp:full-plan` step 2 and `skills/ptp-full/SKILL.md` Phase A SHALL adopt the `ptp-parallel-fanout`
contract for their per-slice `review-plan-full` runs. Before fanning out they SHALL establish the
contract's four safety conditions and SHALL state where each is established. The conditions are named
below solely to record that establishment; their normative definition remains the
`ptp-parallel-fanout` skill's, and these commands SHALL name-and-cite rather than reproduce the
contract's rules:

1. **Disjoint writes** — each `review-plan-full` edits only its own slice's `proposal.md`,
   `design.md`, `tasks.md`, and spec deltas, and writes its convergence marker under that slice's own
   `openspec/changes/<id>/reviews/` directory; there is no shared review store. Writes a member makes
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
- **THEN** each marker is written under its own slice's `openspec/changes/<id>/reviews/` directory, so
  no two members write to the same path

### Requirement: The convergence gate keeps one decision rule with a path-dependent join point

The plan-convergence gate's decision rule SHALL be identical on both the serial and the parallel
path: the gate passes only if **every** slice in the set reached `BOTH PHASES DONE` or
`PHASE 1 DONE — CODEX SKIPPED (mode=…)`; any slice reaching `ITERATION CAP REACHED` or
`PHASE 2 ITERATION CAP REACHED` SHALL fail the gate. The four terminal states and the `codex.mode`
treatment of a mode-skip as gate-success SHALL be unchanged.

Only the join point SHALL differ by path. On the **serial** path the command SHALL retain today's
fail-fast behavior: it STOPs after the first non-green slice and does not plan-review any later
slice, because fail-fast is an economy mechanism that remains both possible and free when runs are
sequenced. On the **parallel** path the command SHALL join every member — recording a failed or
refused member rather than dropping it — then perform the post-join cross-slice recheck required
below, and only then apply the gate over the whole joined set, because later members have already
started and cannot be prevented from running.

In `skills/ptp-full/SKILL.md` Phase A, this gate SHALL continue to block Phase B: if any slice in the
set is non-green, the apply phase SHALL NOT be entered under either path. The commands SHALL document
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
  reaches `BOTH PHASES DONE`
- **THEN** the gate passes, the skip remains visible in the report as its own state rather than being
  collapsed into a plain both-phases label, and `/ptp:full` may enter Phase B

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
successful. A parallel run's report SHALL additionally name any slice that received a post-join
cross-slice recheck, so the extra pass is visible rather than silent.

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

### Requirement: The apply phase is unchanged by the plan-phase fan-out

This change SHALL NOT modify the apply phase in any way. `skills/ptp-full/SKILL.md` Phase B, the
`ptp-full-apply` flow, `/ptp:apply`, and `workflows/ptp-full-apply.js` SHALL remain strictly
sequential — one slice fully applied and code-reviewed before the next — and SHALL NOT be edited by
this change. The apply-convergence gate SHALL remain independent of the plan-convergence gate.

#### Scenario: Parallel mode does not reach the apply phase

- **WHEN** `parallel.mode` resolves to `on` and `/ptp:full` proceeds into Phase B after a fully
  converged plan phase
- **THEN** the apply phase still processes slices one at a time in plan order, with no concurrency
