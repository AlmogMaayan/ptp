# Design — 0034_03_full-plan-fanout

`proposal.md > Design` is the summary. This is the drill-down: the two-path gate, the token
threading seam, and the exact Phase-A edits.

## 1. Flow, before and after

**Before** (`commands/full-plan.md`; `skills/ptp-full/SKILL.md` Phase A is the same shape)

```
precond 1  codex.mode                     [guaranteed abort under `required`]
precond 2  parse+strip fast:              [invalid -> STOP before handoff and branch guard]
precond 3  delegated sub-steps get stripped text, no `fast` input
branch guard (once)
step 1     ptp:plan-multiple -> capture ordered id list
step 2     for id in ids (ascending):
              review-plan-full(id)
              if not green: STOP        <-- fail-fast; later slices never start
step 3     report
```

**After**

```
precond 1  codex.mode                     [unchanged]
precond 2  parse+strip fast:  AND  parse+strip parallel:
precond 3  stripped text down; `fast` threads nowhere;
           RESOLVED PARALLEL POSTURE threads into ptp:plan-multiple
branch guard (once)
step 1     ptp:plan-multiple(stripped text, posture)
              -> consume its step-6 report (ids + one-line scopes)
              -> single-change fallback report -> one-element set
              -> refusal / failed member       -> STOP before step 2
step 2     assert 4 conditions; resolve effective decision
           PARALLEL: fan out review-plan-full per slice (capped, batched)
                     join ALL members
                     post-join cross-slice recheck
                       (ascending walk; dependents of fixed slices get
                        one further pass; a pass that fixes marks itself dirty)
                     gate over the joined set as updated by the recheck
           SERIAL:   review in ascending order, STOP after first non-green   [unchanged]
step 3     report, sorted ascending by change id
```

## 2. The gate: one decision rule, two join points

The decision rule is unchanged and single-sourced:

> Pass only if **every** slice reached `BOTH PHASES DONE` or
> `PHASE 1 DONE — CODEX SKIPPED (mode=…)`. Any `ITERATION CAP REACHED` or
> `PHASE 2 ITERATION CAP REACHED` fails it.

What differs is only **when** it is evaluated:

| Path | Join point | Slices reviewed when a slice caps out |
|---|---|---|
| Serial (`off`, or any condition unestablished) | After each slice | Up to and including the first non-green slice |
| Parallel (`on` + all conditions) | After every member returns | All of them (they had already started) |

Both paths apply the **same pass/fail rule** and reach the **same verdict**, but they do not evaluate
the same amount of evidence: the serial path decides as soon as the first non-green result is known
and never produces results for the slices after it, while the parallel path decides over results for
every slice. Same rule, same verdict, different evaluated set and different report coverage.
In `skills/ptp-full/SKILL.md` Phase A this
verdict is also what blocks Phase B, and under fan-out the block is **strengthened**: the gate sees
every slice's outcome before deciding rather than short-circuiting on the first failure, so its
report names every problem the user must fix rather than only the earliest one.

### Why fail-fast is kept on the serial path

Fail-fast is an **economy** mechanism, not a safety one — its purpose is to avoid spending tokens on
later slices once the run is doomed. `ptp-parallel-fanout` condition 4 requires giving it up
*because fan-out makes it impossible*: later members have already started. That reason simply does
not apply to the serial path, where stopping early is both possible and free.

The cost of this choice is that the two paths produce different reports for the same failing input:
parallel lists every slice, serial lists up to the first non-green one. That is correct rather than
inconsistent — two different amounts of work were done.

**Why this differs from the sibling slice, deliberately.** `0034_02` made the opposite call for
`/ptp:plan-multiple`: it unified failure handling to join-then-gate on **both** paths, so a failing
member never stops the members after it and there is exactly one failure semantics. Two sibling
slices under one epic choosing differently deserves an explicit reason rather than an inconsistency
a reader has to discover.

The reason is that the two stages produce different things. `plan-multiple`'s product is the **slice
set itself**: a member that stopped early leaves an unplanned slice in a set the user is about to
carry forward, so every member must run to completion for the output to be coherent — which is also
exactly why its report is byte-identical between paths. `full-plan`'s per-slice reviews produce
**independent verdicts** over slices that are already fully planned; once one slice is non-green the
gate is already decided, and every later review is pure waste with no effect on the outcome. Where
completing every member buys correctness, `0034_02` completes them; where it buys nothing,
`full-plan` stops. The one place the two must agree — that no non-green slice may be proceeded past —
holds identically on all four paths.

Within the parallel path, `ptp-parallel-fanout` condition 3 still holds exactly: the report is sorted
by ascending change id and is byte-stable with respect to member completion order.

## 3. The token-threading seam

`parallel:` differs from `fast:` in one decisive way: it governs **two** fan-outs — the decompose's
per-slice planning (owned by `/ptp:plan-multiple`, slice `0034_02`) and this command's per-slice
reviewing.

`commands/full-plan.md` precondition 3 currently states that delegated sub-steps get stripped text
and no `fast` input, and justifies it: stripping plus one outer preflight is sufficient because the
`fast` posture is only ever this command's business. That justification does not transfer. If
`full-plan` stripped `parallel:` and threaded nothing, `full-plan parallel:on` would parallelize the
reviews and silently leave the planning serial — a half-effect that would be very hard to diagnose
from the outside.

Resolution: parse once, strip once, resolve once, **thread the resolved boolean down**, mirroring how
`skills/ptp-full/SKILL.md` threads its resolved `fast` boolean into the workflow launch. The
delegated `plan-multiple` accepts a pre-resolved posture and skips its own parse when given one; a
token and a pre-resolved posture can never both be present, because the token was stripped upstream.

The alternative — leaving the token unstripped so `plan-multiple` re-parses it — was rejected: it
violates the strip-before-use rationale (a leftover token can contaminate a derived slice description
or a branch name) and would make one user token refusable in two separate places.

Because this clause lives on `plan-multiple`'s surface, this slice carries it in the `plan-multiple`
capability rather than in `0034_02`'s delta — keeping `0034_02` shippable on its own, and keeping the
orchestrator seam with the orchestrator that owns it.

It is expressed as a **`## MODIFIED Requirements`** delta over `0034_02`'s "plan-multiple adopts the
parallel fan-out contract", not as a second `ADDED` requirement. An `ADDED` requirement would have
left two live SHALLs after aggregation — `0034_02`'s unconditional "token when present, otherwise
`parallel.mode`" alongside this slice's "use the supplied posture and do not parse" — and prose
saying one "narrows" the other is not how a spec resolves a conflict. The `MODIFIED` delta restates
the requirement with a single three-level precedence list, so exactly one rule survives aggregation.

**Two** requirements need the `MODIFIED` treatment, not one. `0034_02`'s "plan-multiple runs as three
outer-session beats" makes beat 1 parse and strip `parallel:` unconditionally, so amending only the
fan-out requirement would leave that unconditional parse standing against the new "supplied posture ⇒
do not parse" rule. The delta therefore also restates the beats requirement with beat 1's parse
conditioned on no supplied posture, leaving the rest of beat 1's ordering — epic allocation, branch
guard, step 1's gather-and-gate — exactly as `0034_02` wrote it.

`0034_02` archives first (lower story), so both requirements are in `openspec/specs/` by the time
this slice archives.

The capability's implementing file is
`commands/plan-multiple.md`, so this slice edits that file too — for this clause and for the
report-exposure clause in §4. Those are the only two edits it makes there; `0034_02`'s beat
structure, its own token parse (used on the direct-invocation path), and its step-6 report fields are
otherwise untouched.

## 4. Consuming the reported slice set

Today step 1 says only "Capture that ordered id list", and step 3 separately needs each slice's
one-line scope for the report. After `0034_02`, `plan-multiple`'s **step-6 report** already carries
both: it is emitted after the join, sorted by ascending change id, and lists every slice's scope,
dependency, validation result, and recommended apply model/effort, plus every member failure. Its
content is a function of the joined member results plus beat-2's terminal metadata alone, so it does
not vary with completion order — which is exactly what makes it safe for `full-plan` to consume.

**Not the beat sentinels.** `PLAN-MULTIPLE-SLICES` / `PLAN-MULTIPLE-FALLBACK` are `0034_02`'s
**internal beat-2 → beat-3 handoff**, consumed by `plan-multiple`'s own outer session and never
returned to a caller. An earlier draft of this slice had `full-plan` parse them; that would reach
inside another command's internals and would break the moment `plan-multiple` restructured its beats.
`full-plan` consumes the public report instead, and this slice adds the matching clause to
`plan-multiple`'s contract so the report is *specified* to expose ids and scopes rather than merely
happening to.

Two benefits beyond the saved `npx openspec list` cold start: there is exactly one place the slice
set is defined, so the two commands cannot disagree about it; and the report's scope column no longer
has to be re-derived.

The single-change-fallback report names one change id, which maps to a one-element slice set,
preserving step 1's existing fallback bullet verbatim — the slice set is one id and step 2 runs
`review-plan-full` once. A refusal, or any slice `plan-multiple` reports as failed or
cross-reference-unverified, stops `full-plan` before step 2: there is nothing coherent to plan-review.

## 5. The four conditions, established concretely

| Condition | How step 2 establishes it |
|---|---|
| 1. Disjoint writes | Each `review-plan-full` edits only its slice's `proposal.md` / `design.md` / `tasks.md` / spec deltas and writes its convergence marker under that slice's own `openspec/changes/<id>/reviews/`. Ids come pre-allocated from step 1. Telemetry-store appends are `0034_01`'s closed exception and do not defeat the condition; no other shared path is written. |
| 2. No git in members | The branch guard ran once in `full-plan`'s outer session, after the guaranteed-abort preconditions. `review-plan-full` never commits, never archives, never branches. |
| 3. Order-independent aggregation | Results are sorted by ascending change id before the gate and before the report. |
| 4. Join-then-gate | On the parallel path the gate runs only after every member returns. |

The `reviews/` marker deserves the explicit mention: a reader could plausibly assume a shared review
store, in which case condition 1 would fail. It is per-slice, so it does not.

**Each member is one main run.** Per `0034_01`'s `run-at-model` amendment, concurrency relaxes only
the *sequencing* of `ptp-run-at-model` invocations: a member is still exactly one main run at the
`opus.high` target, running `review-plan-full`'s two phases inline without starting a further main
run. The per-direction mechanism is that amendment's to state, and the command cites it rather than
reproducing it — the same name-and-cite discipline the four conditions get. The one place direction
leaks into this command's own wording is the refusal, which says "before any member or subagent is
started" rather than "before any subagent is spawned", because under `roles.main=codex` there is no
subagent to speak of.

**Cross-slice reads: the one property fan-out actually costs.** Condition 1 covers writes, and it
holds. But a plan review *reads* its dependency slices when checking cross-slice consistency, and the
serial path gave a second property for free that no contract condition names: a dependent slice was
always reviewed **after** its dependencies had finished being fixed, so per-slice greenness also
evidenced cross-slice coherence. Fan-out destroys that ordering, and it would be wrong to wave it
away with "condition 1 governs writes" — nothing is corrupted, but per-slice greenness stops being
evidence that the slice **set** is coherent. That is a real regression, not a cosmetic one: this very
slice was planned against sibling artifacts that changed underneath it.

The response is a **post-join cross-slice recheck**, on the parallel path only, between the join and
the gate. It must be **transitive** — a first attempt at this rechecked only the immediate dependents
of slices fixed during the fan-out, which is unsound: in `A → B → C`, a fix to `A` makes `B`'s
recheck apply fixes, and `C` is then stale but green.

**Where the dirty set comes from.** The walk needs to know which members applied fixes, and nothing
new has to be built to know it: `ptp-review-loop` already specifies that both terminal states report
the per-iteration fixes-applied counts and the total findings fixed, and `review-plan-full` relays
them. The signal is "that total is greater than zero", collected at the join from **every** member —
including capped ones, which may have applied fixes before capping. An unavailable signal marks the
slice **dirty**, so the unknown case costs an extra pass rather than skipping a needed one — and that
fail-safe applies at **every** point in the walk, to a recheck pass exactly as to an initial member.
An asymmetry there would reopen the hole from the other end: a recheck that fixed something but
reported no usable signal would leave its own dependents stale while every recorded outcome read
green. Neither `review-plan-full` nor `ptp-review-loop` is edited by this slice.

The transitive form is a single **ascending walk**, and it is sound precisely because of a property
`0034_02` already guarantees: slice ids are unique, strictly ascending, and carry no forward or self
dependencies, so every dependency edge points from a higher id to a lower one. Seed a `dirty` set with
the slices whose members applied fixes; walk the slice set in ascending change id order; recheck any
slice declaring a dirty dependency; if that recheck applies fixes, mark it dirty too. A fix can only
affect slices later in the walk, which have not been rechecked yet — so one pass reaches a fixed
point, every slice is rechecked at most once, and no iteration cap is needed. A slice still non-green
after its recheck fails the gate like any other. The serial path runs no recheck; its ordering
already establishes the property.

The recheck's cost is bounded by how many slices actually received inline fixes *and* are depended
upon, which is typically a small subset and is zero when the fan-out found nothing to fix. That is
strictly cheaper than the serial path it replaces, so the slice still buys wall-time. `0034_01`
reserves dependency-wave fan-out as the eventual structural remedy — running dependencies in earlier
waves would remove the need for the recheck entirely — and this slice does not implement it.

## 6. Edits to `skills/ptp-full/SKILL.md` Phase A

**`/ptp:full` must parse the token too — it cannot be deferred.** The tempting scope-saving move is to
leave `/ptp:full` unaware of `parallel:` and let Phase A use the resolved config. That does not work,
and the reason is the same one that forced threading in `full-plan`: Phase A forwards `$ARGUMENTS`
to `ptp:plan-multiple`, and per `0034_02` `plan-multiple` parses `parallel:` itself. So
`/ptp:full <request> parallel:on` would fan out the planning and leave the reviews on config — the
exact half-effect §3 rejects, arrived at by omission instead of by design. Refusing the token at
`/ptp:full` would avoid the half-effect but is user-hostile for a token the sibling entrypoint accepts.

So `commands/full.md` parses and strips `parallel:` on the same terms as `commands/full-plan.md`, this
skill's Inputs table gains a `parallel` input beside `fast`, and Phase A threads the resolved posture
into `plan-multiple`. Phase B receives nothing — it stays strictly sequential. This is the same
pattern in a third file, not a new mechanism.

Phase-A edits — four, and no more:

1. Step 1 consumes `plan-multiple`'s step-6 report (ids + scopes) rather than an unspecified
   "captured ordered set".
2. Step 2 gains the parallel path (fan out, capped, batched, join all) beside the serial path.
3. Step 3's gate becomes join-then-gate on the parallel path — join, then post-join cross-slice
   recheck, then gate — with the decision rule and the four-state vocabulary unchanged, and the
   Phase-B block restated as evaluated over the **rechecked joined set**.
4. The Inputs table gains a `parallel` input beside `fast`, resolved by `commands/full.md`'s outer
   session and threaded by Phase A into `ptp:plan-multiple` — never into Phase B.

Explicitly not edited: Phase B in its entirety, the workflow launch and its `stories`/`fast` args,
the apply-convergence gate (`halted`), the `codex.mode` precondition, the terminal-report bucket
math, and every hard rule about never applying on a non-converged plan, never archiving, and never
auto-committing. The `fast` threading into the workflow is likewise untouched.

## 7. Failure modes

| Failure | Handling |
|---|---|
| `codex.mode=required` and `codex` missing | Unchanged guaranteed abort, before token parsing and before any fan-out. |
| Invalid/duplicated `parallel:` token | Refuse in the outer session, before the `plan-multiple` handoff and before the branch guard, reporting all candidates. |
| `plan-multiple` reports a refusal, or a failed / cross-reference-unverified slice | Surfaces as `plan-multiple`'s own refusal or failed-member report per `0034_02`; `full-plan` does not proceed to step 2 and does not report success. |
| One member caps out (`ITERATION CAP REACHED` / `PHASE 2 ITERATION CAP REACHED`) | Parallel: join completes, gate fails over the joined set, every slice's state is reported, Phase B not entered. Serial: STOP after that slice, as today. |
| One member fails or refuses outright | Recorded in the join, reported, gate fails; the run is not reported as successful. |
| Rate limiting under fan-out | Bounded by `parallel.maxConcurrency`; a throttled member surfaces as a member failure; `parallel:off` is the documented escape hatch. |
| One-element slice set | Fan-out degenerates to a single member — identical to the serial path, and with no dependency in the set the recheck is a no-op. |
| A concurrently-fixed dependency drifts from its dependents | Caught by the post-join cross-slice recheck: one further `review-plan-full` pass per affected dependent, before the gate. Still non-green after it ⇒ gate fails, Phase B not entered. |
| `/ptp:full <request> parallel:on` | Parsed and stripped by `commands/full.md`, threaded to `ptp-full` as a resolved posture, and threaded by Phase A into `plan-multiple` — both plan-phase stages fan out. Phase B receives nothing. |
| Invalid `parallel:` token at `/ptp:full` | Refused in `commands/full.md`'s outer session, before the `plan-multiple` handoff, before the branch guard, and before the workflow launch — mirroring `full-plan`'s refusal. |

## 8. Rollback

Revert `commands/full-plan.md`, the Phase-A section of `skills/ptp-full/SKILL.md`, this slice's two
clauses in `commands/plan-multiple.md`, and the `plan-multiple` spec delta.
`/ptp:plan-multiple` keeps its own token parsing from `0034_02`, so
reverting this slice leaves planning parallelizable and reviewing serial — a coherent intermediate
state, not a broken one. No config or data migration is involved.
