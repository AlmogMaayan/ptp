# Spec delta — 0041_06_github-projects-runner-wiring → `backlog-run`

**Capability placement, stated decisively.** This delta extends the existing **`backlog-run`** capability
(`openspec/specs/backlog-run/spec.md`), which already owns every contract this slice changes: the
precondition order, the loop-terminal states and their ladder, the write protocol, the terminal report and
its buckets, the pre-run blast-radius announcement, the recomputation rule, and the no-fan-out rule.

Two placements were rejected. **No delta on `backlog`:** `0041_02` and `0041_05` both emit into that
capability, and a third concurrent delta is exactly how two requirements validate individually and then
silently overwrite each other at archive time — the hazard `0041_04` opened its own capability to avoid.
The one sentence of `ptp-backlog` this slice makes backend-conditional (*"only a hand edit can produce
this state"*) is therefore stated normatively **here**, where its **producer** — `/ptp:backlog-run`'s
settle write — lives. **No new capability:** `0041_03` and `0041_04` each opened one because their
requirements were entirely new *and* entirely backend-conditional; these are neither, and a third
backend-scoped capability would split the runner's contract across two files.

**MODIFIED is used only where the existing text would otherwise be false unconditionally** — and that is
**twelve** requirements here, in three kinds.

**Two are shape changes:** a four-step precondition list that becomes five, and a five-item announcement
that becomes six.

**Eight are store-genericity and consequence carry-forwards** — requirements whose pre-change text names
`openspec/backlog.json`, the whole-file IO protocol, or a count/marking this change falsifies, and which
an ADDED backend-scoped requirement cannot repair because the pre-change sentence is unconditional:
*The backlog is loaded and validated before any epic runs* (names the file and the IO protocol, states
the dependency-graph justification unconditionally, and counts **two** aborting preconditions);
*The ready set is recomputed after every epic* (names the file, states the whole-file no-locking window
and the promotion worked example unconditionally); *Per-epic execution uses a two-write status write-back
protocol* (names the file and the IO protocol and states each write point as **one write**, which on a
per-field store is one write **group**); and *Non-convergence halts the whole run* (states that a
non-converged epic **SHALL be marked `blocked`**, which a settle write group that does not complete
falsifies); *The `rounds:{count}` per-invocation token* (whose "counting epics **started**" leaves an
attempted-but-incomplete take outside the counting rule, and whose pre-guard guarantee names the file);
and *Fan-out across backlog epics is forbidden* (whose structural ground rests partly on **dependency
edges between epics**, which have no referent where the backend tracks no dependencies); and *Ready-set
computation and ordering are consumed from `ptp-backlog`, never redefined* (whose antichain reading note
reasons over unmet edges); and *The runner is documented in the README* (which obliges the command-catalog
entry to state that epics run **in dependency order**, false on a store with no edges). Each carries
every unchanged clause forward verbatim and adds only a reading rule or a
backend condition, pointing at the ADDED requirement that owns the substance — the same discipline as
the two closed-count carry-forwards below.

**The remaining two are closed-count enumerations** whose
counts are stated unconditionally and normatively, so a backend-scoped ADDED requirement alone cannot
extend them without leaving the merged spec self-contradictory: *Loop-terminal states are classified and
reported distinctly* fixes the set at "exactly one of the **six** states" and instructs that "every
artifact that enumerates them SHALL enumerate all six", and its ladder gives `halted` an unqualified
"full stop" priority; *The terminal report uses backlog-level buckets* fixes the report at "exactly three
buckets" and pins the `halted` row's entry status at `blocked`. Adding a seventh terminal state above
`halted` and a fourth bucket by ADDED requirements alone would validate requirement-by-requirement and
still archive into a spec that contradicts itself — the very hazard this delta cites when it declines a
third `backlog` delta. Both are therefore carried forward MODIFIED, with **only** their count sentences,
ladder ordering, table rows, and the `halted` entry-status cell made backend-conditional; the substance of
the new state and the new bucket stays in the ADDED requirements and is **not** duplicated.

Everything else is **ADDED and explicitly backend-scoped**, following the pattern `0041_05` established,
so that no existing requirement becomes true only sometimes. Sibling skill names are referred to abstractly ("the resolved
backend's write path") because the siblings disagree on them; the config values are `0041_01`'s.

## MODIFIED Requirements

### Requirement: Outer-session preconditions run in a fixed order with one branch guard

`/ptp:backlog-run` SHALL run its preconditions in exactly this order, all in the outer session:

1. **Resolve `codex.mode` once** per the `ptp-codex-mode` skill. Under `required`, run
   `codex --version`; if it is missing, **STOP** with the install-or-change-mode message, performing
   no work and writing nothing. Under `auto` or `off`, proceed.

   This up-front resolution is a **fail-fast gate, not a hand-off**. `ptp-full` declares only
   `big-change-id-or-request`, `fast`, and `parallel` as inputs and resolves `codex.mode` **itself**,
   once up front, per the same `ptp-codex-mode` skill — and this capability may not modify
   `ptp-full`. The runner SHALL therefore **not** claim to pass a pre-resolved mode into `ptp-full`,
   and SHALL NOT be written as though `ptp-full` accepts one. Each epic re-resolves the mode from the
   same layered config, which is idempotent: nothing in the run mutates ptp config, so every
   resolution in one invocation yields the same value.

   The safety property the up-front gate buys is unchanged and is the whole reason it exists: a
   `required` mode with no `codex` on PATH aborts **before** the branch guard and before any entry is
   marked `in-progress`, so an environment failure can never mark a real backlog entry `blocked`.
   Without it, the first epic's own `ptp-full` STOP would land after WRITE 0.
2. **Parse and strip `rounds:`**, then apply the residual-argument refusal.
3. **Resolve the backlog system and evaluate the backend preflight verdict, once.** The runner SHALL
   resolve `backlog.system` per its owning contract and SHALL obtain the resolved backend's preflight
   verdict record, and SHALL dispose of it as follows:

   | verdict | disposition |
   |---|---|
   | `not-applicable` (the local-files system) | **proceed** — behavior byte-identical to the pre-change contract |
   | `ready` | **proceed** |
   | `read-only` | **STOP**, stating that the runner's first act on a taken epic is a write |
   | `unavailable` | **STOP**, naming the reported cause, writing nothing |
   | `misconfigured` | **STOP**, naming the reported cause and the missing configuration keys, writing nothing |

   The verdict SHALL be resolved **once per invocation and never per epic**, the same discipline the
   branch guard and the `parallel` posture already keep. A backend that degrades **mid-run** SHALL
   surface as a write-group failure or as a mid-run re-read failure, and SHALL NOT trigger a second
   preflight. The preflight algorithm, the verdict record's fields, and the transport are the owning
   contracts' and SHALL NOT be restated.
4. **Resolve the `parallel` posture once** — read `parallel.mode` from layered ptp config, accepting
   **no** `parallel:` token of its own, and hold the resulting `on`/`off` value fixed for the whole
   invocation. One resolution per run, never one per epic, so every epic in an invocation behaves
   identically; this same value is supplied to every inline `ptp-full` invocation as that skill's
   declared `parallel` input. This step aborts nothing — a missing or invalid config value resolves
   per the config reader's own tolerant posture — so its position after the refusals is immaterial to
   safety and is fixed here only so that two implementations cannot order it differently.
5. **Run the `ptp-branch-guard` preamble exactly once**, for the whole run, per that skill. Every
   epic in the invocation runs on that one feature branch. The runner SHALL NOT re-run the guard per
   epic and SHALL NOT cut a branch per epic.

**All three** aborting preconditions — steps 1, 2, and 3 — SHALL precede the branch guard, so no
invalid invocation and no unusable backlog backend causes a branch to be cut. The placement of step 3
after step 2 SHALL be recorded as derived rather than arbitrary: a pure-argument refusal costs nothing
and must precede any act that touches the outside world, and the preflight is the first such act.

#### Scenario: A missing required Codex never touches the backlog store

- **WHEN** `codex.mode` resolves to `required` and `codex --version` fails
- **THEN** the command STOPs before the branch guard, marks no entry `in-progress`, and writes nothing to
  the backlog store

#### Scenario: One guard for the whole run

- **WHEN** an invocation processes several epics
- **THEN** the branch guard ran exactly once, before the first epic, and every epic landed on that
  same feature branch

#### Scenario: A read-only backend stops before a branch is cut

- **WHEN** the resolved backend's preflight verdict is `read-only`
- **THEN** the command STOPs, states that the runner's first act on a taken epic is a write, cuts no
  branch, and writes nothing

#### Scenario: The preflight is not re-run per epic

- **WHEN** an invocation processes three epics against a reachable backend
- **THEN** the preflight verdict was obtained exactly once, before the branch guard, and no epic
  boundary triggered a second evaluation

### Requirement: The pre-run blast-radius announcement

Before the first epic runs, and after the ready set is computed, `/ptp:backlog-run` SHALL emit an
announcement stating:

1. the effective round cap and its source (the default, or the `rounds:` token),
2. the feature branch every epic will land on,
3. the projected epic list — the currently-ready epics in order, up to the cap — explicitly labelled
   a **projection**, because recomputation may promote epics that are not yet ready. The promotion
   rationale is **`dependencyTracking: true`-only**; where the resolved backend tracks no dependencies
   nothing can be promoted, and the label is still required on the generic ground that a recomputation
   re-reads the store and may observe entries added, edited, or moved since the announcement,
4. that all of this work lands on that **one** branch, **uncommitted and unarchived**, and that the
   command never commits, pushes, merges, archives, or deploys,
5. what the user must do afterwards: review the branch, run `/ptp:archive <id>` per fully-processed
   slice, and ship manually,
6. the **resolved backlog system**, and — when it is not the local-files system — that backlog status
   writes land on a **shared store, immediately, outside git, visible to everyone with access to it**,
   and are **not undone by discarding the feature branch**. Item 4 SHALL be understood as a statement
   about the **code**; on a shared backlog store it is **not** true of the backlog, and the
   announcement SHALL say so rather than leaving the two conflated.

The announcement is an **announcement, not a confirmation gate**: the run proceeds without waiting
for user input, because the scope is already bounded by the round cap and by the store's own ready
set. Item 6 SHALL NOT be turned into a confirmation gate, and the existing judgment call SHALL stand
unchanged.

#### Scenario: The pile-up is announced before it happens

- **WHEN** an invocation is about to process five epics
- **THEN** the announcement names the branch, states that five epics of uncommitted and unarchived
  work will land on it, and states that the command never commits or archives

#### Scenario: A shared backlog store's blast radius is announced

- **WHEN** the resolved backlog system is a shared board rather than the local file
- **THEN** the announcement names the system and states that backlog status writes are immediate,
  outside git, visible to everyone with access, and not undone by discarding the branch

#### Scenario: The local-files announcement adds no board consequence

- **WHEN** the resolved backlog system is the local-files system
- **THEN** item 6 names that system and adds no shared-store consequence, and items 1 to 5 are
  unchanged

### Requirement: Loop-terminal states are classified and reported distinctly

The runner SHALL classify every loop-terminal outcome into exactly one of the states below — the **six**
tabulated here on a backlog store that supplies an **atomic whole-document write**, and a **seventh**,
`store-write halt`, whenever the resolved backlog system supplies **none** — and SHALL report it
distinctly. It SHALL never end as a silent no-op. All six of the unconditional states appear in the
table, the file-defect halt among them; `store-write halt` appears there too, marked backend-scoped.
**Ownership boundary, stated so the two requirements cannot drift:** this carry-forward states only what
the count, the ladder ordering, and the table need in order to remain well defined — the new state's
existence, its position, and its one-line condition. Its **substance** — the reason it outranks `halted`,
its per-write-group report content, and its repair paths — belongs to the ADDED requirement
*`store-write halt` is a loop-terminal state at the top of the ladder* and SHALL NOT be duplicated here.

**Reading rule for this requirement's pre-change wording.** Where the text below says *file* — "the
backlog file", "a file that passed validation", "no valid file at report time", "file-defect halt" — it
SHALL be read as **the resolved backlog store** whenever the resolved backlog system is not the
local-files system. This generalizes a **noun**, not a rule: every condition, ordering, derivation, and
report obligation below is unchanged, and on the local-files system the text reads exactly as it does
today. The one place the generalization is *visible* is the mid-run re-read rung's **reported label**,
which the ADDED requirement *The mid-run re-read failure state is relabelled, not renamed, off the
local-files path* fixes — that requirement being the single place both labels are named together, so this
one names neither pairing.

**Second reading rule — the dependency-scoped clauses of this requirement.** Every clause below that
reasons over `dependsOn` edges or edge satisfaction — both starvation conditions and their mechanical
reachability test, the transitive-chain argument and its example, the cycle carve-out, the
totality/defence-in-depth derivation, and the starvation scenarios — SHALL be read as
**`dependencyTracking: true`-only**, i.e. as binding wherever the resolved backend declares that it
tracks dependencies. Where it declares that it does **not**, those clauses have **no referent**, and what
applies instead is stated once, in the ADDED requirement *Where the resolved backend tracks no
dependencies…* — no clause is removed from the requirement, no condition is reworded, and both starvation
states remain defined and reachable on a dependency-tracking backend.

**`halted` takes control-flow priority over every rung below it, so "exactly one" is well defined.** The
states are not independent predicates evaluated together; they are read off the **one** way the run reached its end —
a loop exit, **or** a run-start ready set that was already empty, which reaches the same
classification without the loop ever iterating:

0. On a backlog store that supplies no atomic whole-document write, if a store write group returned a
   terminal verdict other than `complete`, the terminal state is **`store-write halt`**. This rung is
   evaluated **before** `halted`, for the reason the ADDED requirement records; on a store that does
   supply an atomic whole-document write it is unreachable and the ladder begins at step 1.
1. Otherwise, if an epic's `/ptp:full` did not converge, the loop exits **immediately** at WRITE 2 and
   the terminal state is **`halted`** — full stop as against every rung below it. The round cap and the
   ready set are not consulted, so a
   `rounds:1` invocation whose single epic failed is `halted`, **not** `rounds exhausted`, and a halt
   that leaves the backlog with no `pending` entries is `halted`, **not** under-supply.
2. Otherwise, if the round cap was consumed, the terminal state is **`rounds exhausted`**.
3. Otherwise, if a mid-run re-read failed `ptp-backlog` validation, the terminal state is
   **file-defect halt** (see below).
4. Otherwise the loop exited on an empty recomputed ready set, and exactly one of **under-supply**,
   **blocked-predecessor starvation**, or **structural starvation** applies, per the conditions below.

**The file-defect halt is a sixth loop-terminal outcome, not a pre-loop STOP only.** The
load-and-validate gate runs at run start **and** at every mid-run re-read, so the same validation
defect can end an invocation that has already processed epics. When it fires mid-loop it SHALL be
reported as its own terminal state — naming the defect exactly as the pre-loop STOP would, **plus**
every epic processed so far. Because the re-read happens at the **top** of an iteration, after the
previous epic's WRITE 2 completed, no epic is ever in flight when it fires: the run is left with no
`in-progress` entry of its own making. That holds on a store with no atomic whole-document write too,
because a write group that does not complete ends the run at rung 0 — so the entry a partial WRITE 1 or
WRITE 2 leaves `in-progress` is never carried into a later iteration's re-read. The other five tabulated states therefore classify how the loop
ended in the **absence** of a mid-run validation defect; together with the file-defect halt they are the
six exhaustive loop-terminal outcomes **on a store that supplies an atomic whole-document write**, and
every artifact that enumerates them SHALL enumerate all six — **plus `store-write halt` as a seventh**
wherever the resolved backlog system supplies no such write.

The empty-ready-set classification in step 4 SHALL be evaluated whenever the recomputed ready set is
empty — at run start and at every recomputation alike.

| Terminal state | Condition | Defect? |
|---|---|---|
| **rounds exhausted** | the round cap was consumed; ready epics may remain | no |
| **under-supply** | fewer than the cap were processed, the ready set is empty, and **no `pending` entries remain** | no — clean exhaustion, **unless** an `in-progress` entry lingers (see below) |
| **blocked-predecessor starvation** | the ready set is empty, `pending` entries remain, and every remaining `pending` entry **transitively reaches** a `blocked` or `in-progress` entry through a chain of unmet `dependsOn` edges | **no** — the designed consequence of `ptp-backlog`'s satisfaction rule for a `blocked` predecessor |
| **structural starvation** | the ready set is empty, `pending` entries remain, and at least one remaining `pending` entry reaches **no** `blocked`/`in-progress` entry through its unmet edges | **yes** — see the unreachability note below |
| **halted** | an epic's `/ptp:full` did not converge | run halted |
| **file-defect halt** | a **mid-run** re-read failed `ptp-backlog` validation (the mid-loop counterpart of the load-and-validate STOP) | **yes** — a file defect, reported with every epic processed so far |
| **`store-write halt`** — *backend-scoped: only where the resolved backlog system supplies no atomic whole-document write* | a store write group returned a terminal verdict other than `complete` | **no** — a transport or concurrency failure, reported |

**Under-supply SHALL NOT be reported as clean exhaustion while an `in-progress` entry lingers.** The
condition tests `pending` entries only, so a backlog whose sole remaining work is an `in-progress`
entry left by a previously crashed run satisfies it. That entry is un-reconciled work, not
exhaustion. When the ready set is empty and no `pending` entries remain but one or more `in-progress`
entries do, the terminal state is still under-supply, and the report SHALL name those entries as
un-reconciled and point at `/ptp:backlog-edit` rather than describing the backlog as exhausted. This
keeps the state set exhaustive — six, or seven where `store-write halt` applies — while denying the
misleading "clean" label.

**The blocked-predecessor label covers `in-progress` predecessors too.** Its condition names a
`blocked` **or `in-progress`** target, so a run starved solely by a crashed prior run's `in-progress`
entry is classified here despite the label naming only `blocked`. The report's requirement to name
the blocking entries **and their statuses** is what distinguishes the two cases to the reader.

The starvation classification SHALL be mechanical — *following unmet `dependsOn` edges from each
remaining `pending` entry, does every one of them reach a `blocked` or `in-progress` entry?* — never a
judgment call. Reachability SHALL be **transitive**, not direct-edge: on the chain
`BK-0003 → BK-0002 → BK-0001` with `BK-0003`/`BK-0002` `pending` and `BK-0001` `blocked`, `BK-0003`'s
only unmet edge points at a `pending` entry, yet it is starved by `BK-0001` and SHALL be classified as
such. A direct-edge test would leave that chain matching **no** terminal state at all.

**Cycles never reach this classification, and structural starvation is a defence-in-depth catch.** A
defect in the `dependsOn` graph, a cycle included, is a `ptp-backlog` validation problem, so the
load-and-validate gate STOPs on it — at run start and at every re-read alike — **before** any
starvation classification runs. Structural starvation SHALL therefore NOT be defined in terms of
cycles.

On a file that passed validation the classification is **total and structural starvation is
unreachable**, and the spec states the argument so an implementer can rely on it: the residual graph
is finite and acyclic and every edge resolves, so following unmet edges from any non-ready `pending`
entry must terminate — and it can only terminate at an entry with no unmet edges (which would be
`ready`, contradicting an empty ready set) or at a `blocked`/`in-progress` entry. Hence every
remaining `pending` entry reaches one, which is exactly blocked-predecessor starvation.

Structural starvation is retained as a **defence-in-depth** state for the case where that argument
does not hold — a validator that missed a defect, or a hand-edit racing the re-read. Reaching it SHALL
be reported as an internal inconsistency between the validator and the runner, naming the offending
entries and their unmet edges and pointing at `/ptp:backlog-edit`. Because the two conditions are
complementary by construction, they cannot both hold, and **no precedence rule between them is needed
or stated**.

A blocked-predecessor-starvation **report** SHALL name the blocking entries **and their statuses** and
point at `/ptp:backlog-edit`. It is a loop-terminal state, not a pre-loop STOP: it can fire after
epics have already been processed, and it therefore emits the full **bucketed** terminal report rather
than a bare message. An under-supply report SHALL state how many rounds were consumed of how many
requested and that no further `pending` epics remain.

#### Scenario: A halt outranks a consumed cap

- **WHEN** `/ptp:backlog-run rounds:1` is invoked and its single epic's `/ptp:full` does not converge
- **THEN** the terminal state is `halted`, **not** `rounds exhausted`, even though the cap was also
  fully consumed — the loop exited on non-convergence before the cap was consulted

#### Scenario: Rounds exhausted names what was left behind

- **WHEN** the round cap is consumed and ready epics still remain
- **THEN** the terminal state is `rounds exhausted`, and the report states the effective and consumed
  round counts and the remaining-ready count, so the user can re-run to continue

#### Scenario: Structural starvation reports itself as an internal inconsistency

- **WHEN** the defence-in-depth structural-starvation condition is somehow reached on a file that
  passed validation
- **THEN** the report names the offending entries and their unmet edges, states that this state should
  be unreachable on a validated file and therefore indicates a validator/runner disagreement, and
  points at `/ptp:backlog-edit` — it is not reported as ordinary user error

#### Scenario: Under-supply is reported, not treated as failure

- **WHEN** two epics are processed under a cap of 5 and the backlog then holds no `pending` and no
  `in-progress` entries
- **THEN** the run reports under-supply — two of five rounds consumed, backlog exhausted — as a clean
  outcome

#### Scenario: A lingering in-progress entry is not called exhaustion

- **WHEN** the ready set is empty and no `pending` entries remain, but one entry is still
  `in-progress` from a previously crashed run
- **THEN** the terminal state is under-supply, and the report names that entry as un-reconciled and
  points at `/ptp:backlog-edit` instead of describing the backlog as cleanly exhausted

#### Scenario: Blocked-predecessor starvation is not called a defect

- **WHEN** every remaining `pending` entry transitively depends on a `blocked` entry
- **THEN** the terminal state is blocked-predecessor starvation, the report names the blocking entries
  and their statuses, points at `/ptp:backlog-edit`, and does not describe the file as malformed

#### Scenario: Starvation through an intermediate pending entry is still blocked-predecessor

- **WHEN** `BK-0001` is `blocked`, `BK-0002` is `pending` depending on `BK-0001`, and `BK-0003` is
  `pending` depending on `BK-0002`
- **THEN** the terminal state is blocked-predecessor starvation for both `BK-0002` and `BK-0003`, and
  `BK-0001` is named as the blocking entry — `BK-0003` is not left unclassified merely because its
  own edge points at a `pending` entry

#### Scenario: A cycle is a validation STOP, never structural starvation

- **WHEN** the remaining `pending` entries are cyclic among themselves
- **THEN** the load-and-validate gate STOPs on the cycle before any starvation classification runs,
  and the run never reports structural starvation for it

#### Scenario: A seventh state exists only where the store has no whole-document write

- **WHEN** the resolved backlog system supplies an atomic whole-document write
- **THEN** the classification is over the six tabulated unconditional states and `store-write halt` is
  unreachable
- **AND** when the resolved system supplies no such write, the same classification is over seven states
  with `store-write halt` evaluated first

### Requirement: The terminal report uses backlog-level buckets with per-slice reports nested verbatim

The terminal report SHALL classify **the backlog epics this invocation processed, halted on, or could
have reached** into exactly three buckets — and, whenever the resolved backlog system supplies no atomic
whole-document write, into a **fourth**, `take-failed`. **Ownership boundary, as in the terminal-state
requirement:** the table below carries only what the count and the vocabulary need — the row's existence,
its entry status, and its one-line meaning. Its **substance** — why it fits none of the three existing
buckets, its no-per-slice-report row shape, and the report content it owes — belongs to the ADDED
requirement *`take-failed` is a fourth backlog-level bucket* and SHALL NOT be duplicated here.

**Reading rule — the dependency-scoped clauses of this requirement.** Every clause below that reasons over
`dependsOn` edges or edge satisfaction — the `never-started` row's "unmet dependency" reason, the
blocked-predecessor examples, and the **rationales** attached to the remaining-ready-count derivations
(*a `blocked` entry never satisfies an edge*, so no dependent can have been promoted; *`done` does satisfy
its dependents' edges*, so subtraction alone is insufficient) — SHALL be read as
**`dependencyTracking: true`-only**. What is scoped is the **rationale, never the derivation**: the
derivations themselves apply on **every** backend exactly as written — the non-convergence count is the last
validated read less the halted epic, and the rounds-exhausted count is that read plus the runner's own
WRITE 2 status change with the ready set recomputed over the result under whichever `ready-set` definition
the backend selects. So a rounds-exhausted report remains fully defined where dependencies are not tracked;
what has no referent there is only the edge-shaped reason the two derivations differ. No clause is removed
and no obligation is weakened on either path.

| Backlog-level bucket | Meaning | Entry status |
|---|---|---|
| `processed` | the epic's `/ptp:full` converged end to end | `done` |
| `halted` | the epic whose `/ptp:full` did not converge and stopped the run — and, where the resolved backlog system supplies no atomic whole-document write, also the epic whose post-`/ptp:full` write group failed and stopped the run, **whether or not** its `/ptp:full` converged (at most one per invocation either way) | `blocked` — except where a store write group failed, in which case the entry's **actual** status is printed instead, per the ADDED requirement |
| `never-started` | ready or pending epics the invocation never reached (rounds exhausted, halt, or an unmet dependency) | unchanged `pending` |
| `take-failed` — *backend-scoped: only where the resolved backlog system supplies no atomic whole-document write* | the epic whose take write did not complete — its cardinality, its exclusivity with `halted`, and its row shape being the ADDED requirement's | unchanged `pending` |

Entries that were already `done`, `cancelled`, or `blocked` before the invocation began are **outside**
the buckets, since the invocation neither processed them nor could have reached them. They appear only
where a terminal-state report names them — for instance the blocking entries and their statuses under
blocked-predecessor starvation, or a lingering un-reconciled `in-progress` entry under under-supply.

`ptp-full-apply`'s per-slice bucket `applied (review pending)` SHALL **not** be reused as a
backlog-level bucket: it is a per-slice state with no epic-level meaning.

Each `processed` or `halted` epic's own `/ptp:full` output SHALL be preserved **verbatim and nested
underneath** that epic's backlog row **when that output exists**, keeping `ptp-full-apply`'s three
per-slice buckets and their resume hints unrenamed and unreinterpreted. The runner adds a layer; it
does not redefine the existing vocabulary.

**An absent or empty report is itself a halt cause, so the nesting SHALL be conditional.** The
convergence rule treats an absent or empty `/ptp:full` report as non-convergence, which marks the epic
`blocked` and puts it in the `halted` bucket — the marking being, off the local-files path, the outcome of
a **completed** WRITE 2 group, a group that does not complete instead leaving the entry `in-progress` and
classifying the run as `store-write halt` per the ADDED requirements, with the row's labelling and nesting
rules below unchanged either way — and there is then no three-bucket output to nest. Such a
row SHALL NOT fabricate empty buckets to fill the slot, and SHALL instead be labelled per the two
conditions the attribution requirement distinguishes:

- **absent entirely** → labelled **"no `/ptp:full` terminal report was produced"**, and carrying the
  `changeEpics` ids WRITE 1 recorded plus the **attribution-unconfirmed** flag — with no report, the
  folder diff was the only evidence, which is exactly the state the user must inspect.
- **empty** → labelled **"`/ptp:full` reported no slices"**, and carrying the `attributionWarnings`
  prefixes WRITE 1 recorded. It SHALL **not** carry an attribution-unconfirmed flag, and **this
  attempt** SHALL have contributed no `changeEpics` id — any id the row shows is a retained prior
  attempt's, per the WRITE 1 merge rule — because a report that positively named nothing is evidence,
  not the absence of it.

**A plan-convergence STOP is a further row with no three-bucket report, and it is not an empty one.**
The convergence rule also treats a `/ptp:full` that stopped at its plan-convergence gate as
non-convergence — and that run never entered the apply phase, so `ptp-full-apply` never produced
buckets to nest. The same completion qualifier applies: off the local-files path the resulting `blocked`
status is a **completed** WRITE 2 group's, and a failed group classifies as `store-write halt` with the
entry still `in-progress`, without changing this row's label, nesting, or resume pointers. Such a `halted` row SHALL be labelled **"stopped at plan convergence — the apply phase
was never entered"**, SHALL nest `/ptp:full`'s own **plan-convergence STOP report verbatim** (which
already names every slice covered, its one-line scope, and its per-slice plan-review terminal state),
and SHALL carry that report's resume pointers. It SHALL NOT fabricate three-bucket per-slice output,
and SHALL NOT be presented as an absent or empty report — a plan-convergence STOP is a fully informative
report of a different shape.

A `never-started` epic ran no `/ptp:full` and therefore has **no** per-slice report to nest. Its row
SHALL carry only the entry id, its title, and the reason it was never reached (cap consumed, the run
halted, or an unmet dependency) — and SHALL NOT fabricate an empty three-bucket report to fill the
slot.

The report SHALL also carry: the terminal state, the effective and consumed round counts, the branch
name, the remaining-ready count, every `attributionWarnings` prefix recorded during the run, every
entry flagged attribution-unconfirmed, a restatement that nothing was committed or archived, and the
next-step pointers (`/ptp:backlog` to view; `/ptp:backlog-edit <id>` to disposition a halted entry;
and re-running `/ptp:backlog-run` once the halt or the remaining work is resolved).

**Reading rule for this requirement's pre-change wording.** As in the terminal-state requirement, where
the text says *file* it SHALL be read as **the resolved backlog store** whenever the resolved backlog
system is not the local-files system — a noun generalized, no rule changed. In particular the
remaining-ready-count clause below reads "a **file-defect halt** has no valid file at report time" as *the
mid-run re-read failure rung has no validated store state at report time*, and its derivation is
unaffected: the loop is entered only after the pre-loop load-and-validate gate passed, so a last
successfully validated **store read** always exists and the count is never `unavailable`. On the
local-files system the text reads exactly as it does today.

**The remaining-ready count SHALL be defined against the last successfully validated read**, and
SHALL be labelled as such — not recomputed at report time. Three terminal states make a fresh
computation impossible or stale, and none of them may be papered over with a fabricated number:

- a **non-convergence halt** exits at WRITE 2 and performs no further recomputation, so the count is
  the one derived from that iteration's validated read, **less the epic just halted**. No further
  recomputation is needed: that epic became `blocked`, and a `blocked` entry never satisfies an edge,
  so no dependent can have been promoted by it;
- a **rounds-exhausted** exit also leaves the loop at WRITE 2, but subtracting the processed epic is
  **not** sufficient there, because that epic reached `done` and `done` **does** satisfy its
  dependents' edges. The count SHALL instead be derived by taking the last validated read, applying
  the runner's **own** WRITE 2 status change to it, and recomputing the ready set over that snapshot
  using `ptp-backlog`'s rule. On the chain `BK-0001 ← BK-0002` a `rounds:1` run would otherwise report
  **0** remaining ready at the very moment `BK-0002` became ready — suppressing exactly the
  continuation information this report exists to give. This is a report-time derivation over the last
  validated snapshot plus a status change the runner itself made and therefore knows; it is **not** an
  in-memory model driving the loop, which remains forbidden. It SHALL be labelled as of that read and
  therefore stale with respect to any concurrent edit;
- a **file-defect halt** has no valid file at report time, so the count SHALL be the one from the last
  read that validated, reported with the defect named and explicitly marked **stale**. Such a read
  always exists: the loop is entered only after the pre-loop load-and-validate gate passed, and a
  file-defect halt is by definition a **mid-run** re-read failure. A pre-loop validation failure is
  the load-and-validate STOP instead, which emits no bucket report at all — so no terminal state
  reaches this report with no validated read behind it, and the count is never `unavailable`. The
  **same last-validated-read basis and stale labelling SHALL apply to the `never-started` rows** on a
  file-defect halt: there is no valid file from which to enumerate them at report time, so they are
  taken from that same read and marked stale rather than omitted, which would silently shrink the
  report exactly when the user most needs to see what was left untouched.

A remaining-ready count SHALL never be presented as current when it was not computed from the file as
it stands at report time.

A partial run SHALL never be presented as success.

#### Scenario: The two vocabularies stay distinct

- **WHEN** the report is emitted
- **THEN** the backlog-level buckets are `processed` / `halted` / `never-started` — plus `take-failed`
  where the resolved backlog system supplies no atomic whole-document write — and
  `applied (review pending)` appears only inside an epic's nested per-slice report

#### Scenario: A halt with no report says so instead of faking buckets

- **WHEN** an epic's `/ptp:full` returns no terminal report at all, halting the run
- **THEN** its `halted` row is labelled "no `/ptp:full` terminal report was produced", carries the
  `changeEpics` ids WRITE 1 recorded and the attribution-unconfirmed flag, and shows **no** fabricated
  three-bucket per-slice report

#### Scenario: A plan-convergence stop nests its own report, not fabricated buckets

- **WHEN** an epic's `/ptp:full` stops at its plan-convergence gate, halting the run
- **THEN** its `halted` row is labelled "stopped at plan convergence — the apply phase was never
  entered", nests `/ptp:full`'s plan-convergence STOP report verbatim with its per-slice terminal
  states and resume pointers, and shows **no** fabricated `ptp-full-apply` three-bucket report

#### Scenario: An empty report is distinguished from an absent one

- **WHEN** an epic's `/ptp:full` returns a terminal report that names no slices at all, halting the run
- **THEN** its `halted` row is labelled "`/ptp:full` reported no slices", this attempt contributed no
  `changeEpics` id,
  it carries the recorded `attributionWarnings` prefixes and **no** attribution-unconfirmed flag — the
  report is evidence that nothing was produced, not an absence of evidence

#### Scenario: A board-backed mid-run defect still reports a stale, labelled count

- **WHEN** a mid-run re-read fails validation against a store that supplies no atomic whole-document write
- **THEN** the rung is reported as `store-defect halt`, the remaining-ready count and the
  `never-started` rows come from the last successfully validated **store** read and are marked stale, and
  the count is never reported as unavailable

#### Scenario: A mid-run file defect reports the work already done

- **WHEN** the backlog file is hand-edited into a validation defect between epics, the edit is present
  at the next iteration's mandated re-read, and that re-read's validation catches it
- **THEN** the terminal state is the file-defect halt, the report names the defect exactly as the
  pre-loop STOP would **and** lists every epic already processed, and no entry is left `in-progress`
  by the runner

#### Scenario: The halted epic's slice detail survives

- **WHEN** an epic halts the run with a mixed slice outcome
- **THEN** its `/ptp:full` three-bucket per-slice report appears verbatim under its `halted` row, so
  the user can see which slices did land

#### Scenario: The fourth bucket exists only where the store has no whole-document write

- **WHEN** the resolved backlog system supplies an atomic whole-document write
- **THEN** the report's bucket vocabulary is exactly `processed` / `halted` / `never-started`
- **AND** when the resolved system supplies no such write, `take-failed` is available as a fourth bucket
  and no epic occupies both it and `halted`

### Requirement: The backlog is loaded and validated before any epic runs

**Reading rule.** The pre-change wording below SHALL be read store-generically. Where it says
`openspec/backlog.json`, *the file*, or *the file location and IO protocol*, it SHALL be read as **the
resolved backlog store, reached through the resolved backend's read path**, whenever the resolved
backlog system is not the local-files system — `ptp-backlog` remaining the owner of the schema, the
validator vocabulary, and the local-files IO protocol, and the backend owning only its own read path
and fatal-condition mapping. This generalizes a **noun**: every condition, STOP, posture, and scoping
claim below is unchanged, and on the local-files system the text reads exactly as it does today.

After the branch guard, `/ptp:backlog-run` SHALL read and validate `openspec/backlog.json` through
the `ptp-backlog` skill, which owns the file location, schema, IO protocol, and validator.

- An **absent file, or a file holding zero epics**, SHALL be a **STOP** reported as a clean no-op
  **with respect to `openspec/backlog.json`** — not a defect — pointing the user at
  `/ptp:backlog-add`.
- **Any** problem the `ptp-backlog` validator reports SHALL be a **STOP** naming that problem by its
  `ptp-backlog` code. The runner SHALL never guess past one. This capability SHALL NOT reproduce the
  validator's problem-code vocabulary — that enumeration is `ptp-backlog`'s (`0036_01`), and a
  partial copy here would be exactly the enumeration drift this slice avoids elsewhere.

This posture is **deliberately stricter than `0036_01`'s writer-eligibility rule**, and SHALL be
stated as such rather than left to look like a contradiction. That rule permits a writer to proceed
over the five **writer-eligible structural defects** that `0036_02` enumerates — named there, not
here. The permission exists so the **repair** path stays reachable: `/ptp:backlog-edit` is the
repair tool and must not be locked out of the write that fixes the defect. The runner is not a repair
tool. It **consumes** the `dependsOn` graph to compute the ready set, so a defective graph corrupts
its *input*, not merely its output — and `0036_01`'s own view requirement is already calibrated
against this posture, withholding the ready set on the same problems "so that the view can never
present a ready set that a backlog runner would refuse to consume". Declining an eligibility that is
granted is therefore the designed behavior, not an oversight.

**The graph half of that justification is `dependencyTracking: true`-only, and the posture is
unchanged without it.** Where the resolved backend declares that it tracks **no** dependencies there is
no `dependsOn` graph to consume, so the four graph-describing problem codes are unreachable per the
store contract and the "corrupts its input" argument has no referent. The stricter posture SHALL
nonetheless stand unchanged on the store's remaining problems, on the same ground that survives: the
runner is not a repair tool, and `/ptp:backlog-edit` is. No STOP is added, removed, or weakened by this
scoping.

**Scoping of every STOP from this gate onward.** The `ptp-branch-guard` preamble has already run and
MAY have stashed the working tree and cut a feature branch. Every "nothing was written" guarantee at
or after this gate SHALL therefore be scoped to `openspec/backlog.json`, and no such STOP SHALL be
described as having left the repository untouched. The **three** aborting preconditions — steps 1, 2,
and 3 of the precondition order above — run **before** the guard precisely to keep that window as
small as the ordering allows.

#### Scenario: An empty backlog is a no-op, not an error

- **WHEN** `openspec/backlog.json` is absent or holds no epics
- **THEN** the command STOPs, states that the backlog is empty, recommends `/ptp:backlog-add`,
  reports no defect, and does **not** claim the repository is untouched — the branch guard may
  already have cut a branch

#### Scenario: The runner declines an eligibility the writer rule grants it

- **WHEN** the backlog file carries a writer-eligible structural defect that `/ptp:backlog-edit` would
  be permitted to write past
- **THEN** the runner STOPs anyway, naming the defect, and states that it consumes the dependency
  graph rather than repairing it — so the stricter posture is visible as a decision rather than read
  as a conflict with `0036_01`'s writer-eligibility rule

#### Scenario: A hand-edited cycle stops the run

- **WHEN** the file contains a dependency cycle
- **THEN** the command STOPs naming the cycle, and no epic is marked `in-progress`

#### Scenario: The load gate is store-generic

- **WHEN** the resolved backlog system is not the local-files system and the resolved backend's read
  path reports a fatal problem
- **THEN** the command STOPs naming that problem by its `ptp-backlog` code, exactly as it would for the
  local file, and no epic is marked `in-progress`

### Requirement: Ready-set computation and ordering are consumed from `ptp-backlog`, never redefined

**Reading rule.** The **antichain reading note** below SHALL be read as **`dependencyTracking: true`-only**
— it reasons over *unmet edges*, which have no referent where the resolved backend declares that it tracks
no dependencies. What the ready set is on such a backend is the store contract's own no-dependency
`ready-set` definition, consumed exactly as this requirement already obliges; the runner still adds no
predicate, order, or sort of its own, and what follows from that is stated once in the ADDED requirement
*Where the resolved backend tracks no dependencies…* and SHALL NOT be duplicated here. The requirement's
**substance is unchanged on both paths**: the ready set and its order are the store contract's, and this
capability defines neither. Where the text says *backlog file* it SHALL be read as **the resolved backlog
store** off the local-files path.

The runner SHALL compute the ready set and its order using the definition **owned by the
`ptp-backlog` skill** — the `backlog` capability requirement *"The ready set and its deterministic
order are defined once"* (`0036_01`), which obliges any later backlog runner to **reference** that
definition rather than restate it.

`skills/ptp-backlog-run/SKILL.md` and `commands/backlog-run.md` SHALL therefore carry **no**
independent satisfaction table, ordering rule, or determinism claim of their own. Each SHALL cite
`ptp-backlog` as the owner and send the reader there — the same by-reference discipline the `rounds:`
grammar uses toward `ptp-run-at-model`. Two owners of one rule is exactly the enumeration drift this
repo forbids, and it would let `/ptp:backlog` and `/ptp:backlog-run` drift into disagreeing about
which epics are ready.

The runner SHALL add no ordering semantics on top of that definition. The one **reading note** it MAY
carry — which SHALL state a consequence only and SHALL NOT name or reproduce any part of
`ptp-backlog`'s ordering mechanism — is that every member of the ready set already has all
predecessors satisfied, so the ready set is an antichain with respect to unmet edges. Consequently
nothing in the ordering rule constrains the order *within* the ready set beyond whatever
`ptp-backlog`'s own tie-break yields, and no additional sort SHALL be introduced on top of it. The
note SHALL be labelled a reading note on `ptp-backlog`'s rule, not a rule of this capability, and
SHALL point at `ptp-backlog` for the mechanism itself. **Where the resolved backend tracks no
dependencies** the note is vacuous rather than wrong — there are no edges for the set to be an antichain
with respect to — and the operative half survives untouched: the order is whatever the store contract's
no-dependency definition yields, and **no additional sort SHALL be introduced** there either.

What this capability owns is only what is genuinely the runner's: the `rounds:` token, the
recompute-after-every-epic loop, the per-epic inline `ptp-full` invocation, the halt gate, the status
write-back, the terminal-state classification, and the terminal report.

#### Scenario: The runner cites the ready-set rule instead of restating it

- **WHEN** a reader looks up how the runner decides which backlog epics are ready and in what order
- **THEN** `skills/ptp-backlog-run/SKILL.md` points at the `ptp-backlog` skill's ready-set and
  ordering definition, and contains no satisfaction table or ordering rule of its own

#### Scenario: The runner and the read-only view can never disagree

- **WHEN** `/ptp:backlog` and `/ptp:backlog-run` are run over the same saved backlog store
- **THEN** both compute the identical ready set in the identical order, because both read the single
  definition `ptp-backlog` owns — and, where that definition is capability-conditional, both resolve it
  against the **same** backend declaration

#### Scenario: No intra-ready-set topological sort is invented

- **WHEN** an implementer orders a computed ready set
- **THEN** the antichain reading note tells them `ptp-backlog`'s own tie-break alone determines the
  order within the ready set, and no additional sort is introduced

#### Scenario: The no-dependency ready set is still consumed, not redefined

- **WHEN** the resolved backend declares that it tracks no dependencies
- **THEN** the runner consumes the store contract's no-dependency `ready-set` definition unchanged, adds
  no predicate or sort of its own, and the antichain note is read as the dependency-tracking case

### Requirement: The ready set is recomputed after every epic

**Reading rule.** The pre-change wording below SHALL be read store-generically. Where it says
`openspec/backlog.json` or *the file*, it SHALL be read as **the resolved backlog store** whenever the
resolved backlog system is not the local-files system — a noun generalized, no condition, ordering, or
obligation changed. On the local-files system the text reads exactly as it does today.

The runner SHALL **re-read and re-validate** `openspec/backlog.json` and **recompute** the ready set
and order **before every iteration** of the loop — not once up front.

The runner SHALL NOT carry an in-memory model of the backlog across iterations.

This is load-bearing: on a fresh backlog holding the chain `BK-0001 ← BK-0002 ← BK-0003`, a ready set
computed once contains only `BK-0001`, so a `rounds:5` invocation would process exactly **one** epic
and stop. Recomputation lets `BK-0001` reaching `done` promote `BK-0002` into the ready set within the
same invocation. **That worked example is the `dependencyTracking: true` case**: where the resolved
backend declares that it tracks no dependencies nothing is ever promoted, because every `pending` entry
is already in the ready set, and recomputation is load-bearing there on the two backend-agnostic grounds
the ADDED requirement *Where the resolved backend tracks no dependencies…* records. The rule itself is
unchanged either way, and the ready set SHALL NOT be cached on either backend.

A validation defect found on a mid-run re-read SHALL halt the run and report every epic processed so
far.

**The detection guarantee SHALL be scoped to edits present at the mandated re-read.** `0036_01`'s IO
protocol is whole-file read-modify-write **with no locking**, so an edit arriving *after* an
iteration's re-read and before the runner's next write is not guaranteed to be detected and may be
overwritten. Re-reading every iteration shrinks that window to a single iteration; it does not close
it, and no artifact SHALL claim that every mid-run hand edit is caught. **Where the resolved backlog
system supplies no atomic whole-document write**, the no-locking property is the resolved backend's
rather than `0036_01`'s — its pre-write field check is explicitly **not** a lock — and the window is
**widened** to a single iteration plus the duration of a write group, per the ADDED requirement
*Recomputation is unchanged, its cost is reported, and its detection window widens by one write group*,
which owns that amendment and is not restated here.

#### Scenario: A linear chain consumes rounds

- **WHEN** the backlog holds `BK-0001 ← BK-0002 ← BK-0003` with all three `pending` and
  `/ptp:backlog-run` is invoked with the default 5 rounds, and each epic's `/ptp:full` converges
- **THEN** all three epics are processed in one invocation, in that order

#### Scenario: A mid-run hand edit is caught

- **WHEN** the file is hand-edited into a defect between epics and the edit is present at the next
  iteration's mandated re-read
- **THEN** the next recomputation's re-validation halts the run and reports the epics already
  processed

#### Scenario: Recomputation is still mandatory without promotions

- **WHEN** an iteration completes against a backend that tracks no dependencies
- **THEN** the next iteration re-reads and recomputes rather than reusing the previous ready set, and
  the worked example above is read as the dependency-tracking case only

### Requirement: Per-epic execution uses a two-write status write-back protocol

**Reading rule for this requirement's pre-change wording.** Two nouns SHALL be generalized wherever the
resolved backlog system is not the local-files system, and **nothing else changes** — no field, no
ordering, no invariant, no transition, and no report obligation:

- `openspec/backlog.json` **and** *the `ptp-backlog` IO protocol* SHALL be read as **the resolved
  backlog store and the resolved backend's write path**; and
- a durable **write** SHALL be read as a durable **write group** — one group per write point,
  dispatched field by field with `status` last, exactly as the ADDED requirement *The three runner
  write points dispatch through the resolved backend's ordered write sequence* maps it. That mapping is
  that requirement's and SHALL NOT be restated here.

On the local-files system every sentence below reads exactly as it does today, one write meaning one
whole-file write.

For each epic the runner takes, it SHALL perform these durable writes to `openspec/backlog.json`
through the `ptp-backlog` IO protocol, in this order:

The protocol's name counts the **two writes that follow the take** — WRITE 1 and WRITE 2. WRITE 0 is
the take itself, and no wording here licenses coalescing it with either of them.

**WRITE 0 — take the epic.** Set `status` to `in-progress` **and** store `runBaseline` in the **same**
write, **before** `/ptp:full` is invoked. A session killed after this point is therefore
reconcilable. Where the resolved system supplies no atomic whole-document write, *the same write*
means **the same write group**, `runBaseline` landing as a payload dispatch and `status` as the group's
single last dispatch — so the take still never leaves `in-progress` without a baseline.

`runBaseline` holds the 4-digit change-prefix snapshot **as the `ptp-backlog` skill defines it**.
This capability SHALL NOT define, restate, or vary that membership rule, and SHALL NOT rule on
whether it covers `openspec/changes/archive/`. There SHALL be exactly **one** such definition, and it
SHALL be the same one `/ptp:backlog-edit`'s reconciliation uses when it computes
`recovered = current \ runBaseline`: a diff between two differently-defined sets is meaningless, and
a baseline narrower than the set it is later diffed against would sweep unrelated change prefixes
into a crashed entry. The runner's own corroborating after-snapshot SHALL use that identical
definition too.

**Invoke the `ptp-full` skill inline** with exactly that skill's three declared inputs and no others:
the epic's `description` passed **verbatim** as `big-change-id-or-request`, `fast = false` (the
runner accepts no `fast:` token, so it supplies that input at its default rather than leaving it
inferred), and the resolved `parallel` posture. `codex.mode` is **not** among them — `ptp-full`
resolves it itself, as the precondition requirement above states.

**WRITE 1 — record the link.** Persist `changeEpics` and `attributionWarnings` while the status
**stays** `in-progress` and `runBaseline` **stays** set. This SHALL be a separate durable write and
SHALL NOT be coalesced into WRITE 2: a crash between `/ptp:full` returning and the status write would
otherwise lose the link and orphan real change folders from the entry that produced them.
`changeEpics` SHALL be recorded on **every** epic, converged or not.

WRITE 1 SHALL **merge into** the entry's existing `changeEpics` and `attributionWarnings` rather than
replacing them. An epic re-taken after a `blocked` → `pending` reset still carries the **prior
attempt's** ids: `0036_03` retains those "in full — never clearing, pruning, or relabelling them" and
persists no attempt id, attempt boundary, or per-attempt grouping, so the retained ids are the only
durable record that the epic is not a clean slate, and a replacing write would destroy it
irrecoverably. The runner SHALL NOT drop, prune, or relabel an id it did not itself add in this
attempt. Ids SHALL remain unique within `changeEpics` (per `0036_01`'s schema). An id already present
SHALL keep its stored attribution, with exactly one exception: a `folder-diff-unconfirmed` id that
**this attempt's** report names SHALL be raised to `terminal-report`, since a report naming it is
strictly better evidence than the diff that first inferred it. A `user-confirmed-reconciliation`
attribution SHALL **never** be overwritten — the runner does not write that value and does not
displace it. The runner therefore only ever raises provenance, never lowers it.

**WRITE 2 — persist the terminal status.** On convergence, set `status` to `done` and clear
`runBaseline`. On non-convergence, set `status` to `blocked`, record the terminal state, clear
`runBaseline`, and **halt the run**. Where the resolved system supplies no atomic whole-document
write, both are the outcome of a **completed** write group — the baseline clear being a payload
dispatch and the terminal `status` the single commit dispatch — and a group that does not complete
leaves the terminal `status` unwritten, which the ADDED requirements *A partially landed WRITE 2 …* and
*`store-write halt` is a loop-terminal state at the top of the ladder* govern.

WRITE 2 SHALL be the **only** point at which **the runner** clears `runBaseline`. The other clears
are `0036_03`'s, and SHALL be cited as that slice states them rather than narrowed: **every** edit
that settles a stale `in-progress` entry clears the baseline in the same write — any disposition, the
**ungated reset** of the availability table's first row, and a **cancellation**. Two of those three
carry no disposition at all, so the runner SHALL NOT describe `/ptp:backlog-edit`'s disposition edit
as the sole other clear. Between them the two writers exhaust the clear set, which is what lets a
lingering `runBaseline` mean an un-reconciled run rather than a merely failed one.

That invariant SHALL be worded with the same qualifier `0036_01` and `0036_03` use: a lingering
`runBaseline` means an un-reconciled **crashed** run **only if no backlog run is currently live**. It
SHALL NOT be stated as an unconditional proof of a crash, and this capability in particular must not
overstate it, because **this runner is precisely what produces the indistinguishable live state**: WRITE 0
sets `in-progress` and `runBaseline` in one write before the epic's work begins, so between WRITE 0
and WRITE 2 a healthy in-flight run presents byte-identical on-disk state to a crashed one, and v1
has no multi-writer locking with which to tell them apart.

The runner SHALL record a halt's terminal state by **appending** a single line to the entry's `notes`
field, never replacing existing content, and SHALL write `notes` nowhere else. Where the resolved system
supplies no atomic whole-document write, that append is a **payload dispatch of the WRITE 2 group** and
therefore lands only if that dispatch lands; the obligation is unchanged, and a group that does not
complete SHALL have the report state whether the line landed, per the ADDED requirement *A partially
landed WRITE 2 produces a state the store contract previously attributed to a hand edit*. Because the
append is not idempotent, it SHALL NOT be re-dispatched.

The runner SHALL perform only the three rows that the status transition table **owned by the
`ptp-backlog` skill** assigns to `/ptp:backlog-run` (`pending` → `in-progress`, `in-progress` →
`done`, `in-progress` → `blocked`), SHALL cite that table rather than restate it, and SHALL introduce
no transition rule of its own. It SHALL never reset an entry, never revive a `cancelled` entry, never
retry a `blocked` entry, never disposition an `attributionWarnings` entry, and never write the
`user-confirmed-reconciliation` attribution.

#### Scenario: The epic is marked in-progress before any work starts

- **WHEN** the runner takes a ready epic
- **THEN** `status: in-progress` and `runBaseline` are persisted in one write — one write **group**
  where the resolved system supplies no atomic whole-document write — **before** the
  `ptp-full` invocation begins

#### Scenario: A non-converged epic still keeps its change ids

- **WHEN** an epic's `/ptp:full` minted change folders but did not converge
- **THEN** WRITE 1 records those ids in `changeEpics` while the status is still `in-progress`, and
  WRITE 2 then sets `blocked` — on a store with no atomic whole-document write, as the outcome of a
  **completed** WRITE 2 group, a group that does not complete leaving the entry `in-progress` per the
  ADDED requirements

#### Scenario: Re-taking a reset epic preserves the prior attempt's ids

- **WHEN** an epic that was `blocked` is reset to `pending` by `/ptp:backlog-edit` — which retains its
  `changeEpics` in full — and a later invocation re-takes it
- **THEN** WRITE 1 merges this attempt's ids into the retained ones rather than replacing them, every
  retained id keeps its existing attribution, and no prior-attempt id is dropped, pruned, or
  relabelled

#### Scenario: The baseline and the reconciliation diff share one definition

- **WHEN** WRITE 0 stores `runBaseline` and `/ptp:backlog-edit` later computes
  `recovered = current \ runBaseline`
- **THEN** both sets were computed from the single change-prefix definition owned by `ptp-backlog`,
  and this capability contributed no membership rule of its own — so no unrelated change prefix can
  be swept into the recovered set by a definition mismatch

#### Scenario: A crash between the two writes leaves a reconcilable entry

- **WHEN** the session is killed after WRITE 1 and before WRITE 2
- **THEN** the entry is left `in-progress` with `runBaseline` still set and `changeEpics` populated —
  the shape `/ptp:backlog-edit`'s reconciliation gate reads

#### Scenario: The runner never resets or retries

- **WHEN** a later invocation encounters a `blocked` entry
- **THEN** it is not in the ready set, is not retried, and is not reset — the reset is an explicit
  `/ptp:backlog-edit` act

#### Scenario: One write point is one write group on a per-field store

- **WHEN** any of the three write points runs against a resolved system supplying no atomic
  whole-document write
- **THEN** it is dispatched as exactly one write group with `status` last, the field-level decisions
  above are unchanged, and no write point is coalesced with another

### Requirement: Non-convergence halts the whole run

The convergence decision SHALL be mechanical, never a judgment call:

- **converged** — **every** slice of the epic's `/ptp:full` landed in `ptp-full-apply`'s `processed`
  bucket;
- **not converged** — anything else: any slice in `applied (review pending)`, any slice in
  `never-started`, a plan-convergence STOP that never entered the apply phase, or an empty, absent, or
  mixed report.

The slice-to-epic collapse SHALL be **all-or-nothing**. A non-converged epic SHALL be marked `blocked`
and SHALL **halt the whole run**: no further epic is taken, no ready set is recomputed, and the
terminal report is emitted. Applying the next epic on top of unreviewed code is the hazard this gate
exists to prevent.

**The marking is the outcome of a completed settle write, and only where the store supplies an atomic
whole-document write is that unconditional.** Where the resolved backlog system supplies **no** such
write, the `blocked` marking is what WRITE 2's write group records **when the group completes**; a
group that does not complete leaves the entry `in-progress` with no terminal `status` written. The run
SHALL still halt, and the terminal state SHALL then be `store-write halt` rather than `halted`, per the
ADDED requirement *`store-write halt` is a loop-terminal state at the top of the ladder*, whose report
also names the non-convergence. Nothing about the convergence decision itself, the all-or-nothing
collapse, or the halt changes.

#### Scenario: A partially-reviewed epic halts the run

- **WHEN** an epic's `/ptp:full` leaves one slice in `applied (review pending)` while the rest are
  `processed`
- **THEN** the epic is marked `blocked` by a completed WRITE 2, its change ids are still recorded, the
  run halts, and no later epic is started

#### Scenario: A plan-convergence stop is not convergence

- **WHEN** an epic's `/ptp:full` stops at its plan-convergence gate and never enters the apply phase
- **THEN** the epic is treated as not converged, is marked `blocked` by a completed WRITE 2, and the
  run halts

#### Scenario: A failed settle leaves the non-converged epic unmarked but still halts

- **WHEN** an epic did not converge and WRITE 2's write group does not complete against a store with no
  atomic whole-document write
- **THEN** the run still halts, the entry is still `in-progress` rather than `blocked`, and the terminal
  state is `store-write halt` naming both the store-write failure and the non-convergence

### Requirement: The `rounds:{count}` per-invocation token

`skills/ptp-backlog-run/SKILL.md` SHALL **own** the `rounds:{count}` token, following the ownership
precedent by which `ptp-parallel-fanout` owns `parallel:` and `ptp-run-at-model` owns `model:` and
`fast:` — the skill that owns the concept owns its token.

The token's **grammar**, two-stage **detect-then-validate** recognition, **lowercase-prefix-only**
candidate rule, **at-most-one-candidate** rule with all-candidates reporting on refusal,
**recognized-but-invalid refuses** behavior, and **outer-session strip-before-use ordering** SHALL be
defined **by reference** to `skills/ptp-run-at-model/SKILL.md` § *Optional caller-side `fast:`
switch*, read with `rounds:` substituted for `fast:`. Those mechanics SHALL NOT be restated.

Only these deltas SHALL be stated:

1. The body is a **positive integer ≥ 1**: valid if and only if the body matches `^[0-9]+$` **and**
   its integer value is at least 1. Leading zeros are accepted (`rounds:05` means 5).
2. An **absent** token resolves to the **default 5** — absent has a positive meaning here, unlike
   `fast:`, where absent and `off` coincide.
3. The token persists nothing: no ptp config file is read for it or written by it. There is **no**
   `backlog.rounds` configuration parameter in v1.
4. One round is **one backlog epic** run through `/ptp:full`, counting epics **started**; a halt
   consumes the invocation. **Where the resolved backlog system supplies no atomic whole-document
   write**, an epic whose **take write group was dispatched but did not complete** likewise consumes its
   round, even though `/ptp:full` was never invoked: the take was **attempted**, the attempt is what the
   cap meters, and the run halts there in any case, so the alternative — an invocation that dispatched a
   durable write and reports zero rounds consumed — would misreport what happened to the store. The
   accounting consequence and the halt are the ADDED requirement *A failed take leaves an inert baseline
   and never becomes a new stale shape*'s and SHALL NOT be duplicated here; this delta states only that
   such an attempt is inside the counting rule rather than outside it.

`rounds:0`, `rounds:-1`, `rounds:5.5`, `rounds:abc`, and `rounds:` SHALL each be
recognized-but-invalid and SHALL refuse. Two or more `rounds:` candidates SHALL refuse, reporting
**every** detected candidate — never "last one wins". A non-lowercase prefix such as `Rounds:3` SHALL
NOT be a candidate and SHALL fall through as absent.

Every refusal SHALL occur in the outer session **before** the branch guard and **before** any write
to `openspec/backlog.json` — read, off the local-files path, as **before any write to the resolved
backlog store**, per the ADDED store-scope reading rule.

#### Scenario: The default is five

- **WHEN** `/ptp:backlog-run` is invoked with no `rounds:` token
- **THEN** the effective round cap is 5

#### Scenario: A valid count overrides the default

- **WHEN** `/ptp:backlog-run rounds:3` is invoked
- **THEN** the effective round cap is 3 for that invocation only, and nothing is persisted

#### Scenario: A non-integer or non-positive body refuses

- **WHEN** the argument text contains `rounds:0`, `rounds:-1`, `rounds:5.5`, `rounds:abc`, or
  `rounds:`
- **THEN** the command refuses in the outer session, naming the offending candidate and the valid
  body form, before the branch guard and before any store write — and never falls through to the
  default 5

#### Scenario: Two candidates refuse

- **WHEN** the argument text contains both `rounds:3` and `rounds:4`
- **THEN** the command refuses and reports **both** candidates

#### Scenario: A non-lowercase prefix falls through to absent, then refuses as residue

- **WHEN** the argument text contains `Rounds:3`
- **THEN** no `rounds:` candidate is detected and the token resolves to the default 5 — but `Rounds:3`
  is left as residual argument text, so the **residual-argument refusal** then fires before the branch
  guard and **no run happens**. The fall-through is about candidate detection only; it never means the
  invocation proceeds at the default cap

#### Scenario: An attempted take that never completes still consumes its round

- **WHEN** the take write group is dispatched against a store with no atomic whole-document write and
  does not complete
- **THEN** the round is counted as consumed and the run halts, and the report does not claim that zero
  rounds were used

### Requirement: Fan-out across backlog epics is forbidden; per-epic fan-out is unchanged

`/ptp:backlog-run` SHALL process backlog epics strictly **one at a time** and SHALL NOT fan out across
them. `ptp-parallel-fanout`'s first safety condition — provably disjoint write sets — fails
structurally here, because backlog epics write shared source and carry dependency edges on each
other. **The two grounds are separately scoped, and the prohibition rests on neither alone:** the
shared-source ground is **generic**; the dependency-edge ground is **`dependencyTracking: true`-only** and
has **no referent** where the resolved backend tracks no dependencies. On such a backend the prohibition
is **not** weakened, because a third ground applies there — every concurrent epic writing the same shared
store, with no locking — which the ADDED requirement *No fan-out across backlog epics, now failing the
safety condition on a second ground* states and which SHALL NOT be duplicated here. The prohibition
SHALL be stated explicitly rather than left to inference.

This prohibition SHALL apply at the **backlog-epic level only**. `/ptp:full`'s own Phase-A per-slice
fan-out **inside** a single epic is unchanged and remains governed by `parallel.mode`; the runner
SHALL resolve `parallel.mode` from layered config and pass the resulting posture into each `ptp-full`
invocation, so per-epic behavior matches a hand-typed `/ptp:full`.

`skills/ptp-parallel-fanout/SKILL.md` SHALL NOT be modified by this capability — it is referenced
only.

#### Scenario: Two epics never overlap

- **WHEN** two epics are both ready
- **THEN** the second is not started until the first has reached WRITE 2

#### Scenario: A `/ptp:full` run inside one epic still honors `parallel.mode`

- **WHEN** `parallel.mode` is `on` and an epic's `/ptp:full` reaches its Phase-A per-slice planning
- **THEN** that fan-out proceeds exactly as a hand-typed `/ptp:full` would, unaffected by the
  epic-level prohibition

#### Scenario: The prohibition survives a backend with no dependency edges

- **WHEN** the resolved backend tracks no dependencies, so the dependency-edge ground has no referent
- **THEN** fan-out across backlog epics is still forbidden, on the generic shared-source ground and on
  the shared-store ground the ADDED requirement records

### Requirement: The runner is documented in the README

**Reading rule.** Obligation 1's phrase *in dependency order* SHALL be read as **in the resolved backend's
ready-set order** — which is dependency order wherever the backend declares that it tracks dependencies,
and ascending `BK-NNNN` order over the `pending` entries where it declares that it does not. The catalog
entry SHALL NOT tell a reader that a backlog held on a store without dependency tracking is run in
dependency order. Nothing else in this requirement changes: the five obligations, the manifest rule, and
every scenario stand as written.

`README.md` SHALL document `/ptp:backlog-run`:

1. a **command catalog** entry in the established bold-command + em-dash format, stating that the
   command runs backlog epics through `/ptp:full` in the resolved backend's ready-set order, five per
   invocation by default, halts on non-convergence, and never commits or archives;
2. a **Quick-reference card** line for `/ptp:backlog-run [rounds:{count}]`;
3. a **`rounds:{count}` bullet in the *Per-invocation switches* section**, stating the default of 5,
   the positive-integer body, that it is token-only with no configuration key, and pointing at
   `skills/ptp-backlog-run/SKILL.md` as the owning skill;
4. a **Skills-table row** for `ptp-backlog-run`;
5. a **version-history** entry.

`.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` SHALL each take a **patch version
bump** and **no other change**. In particular the manifests SHALL remain command-free, per the
plugin's auto-discovery mechanism: neither file gains a command list entry for `/ptp:backlog-run`.

#### Scenario: The manifests change only in their version field

- **WHEN** this slice's manifest edits are inspected
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` differ only by a patch
  version bump, and neither has gained a command registration

#### Scenario: The switches section lists `rounds:`

- **WHEN** a user reads the *Per-invocation switches* section
- **THEN** `rounds:{count}` is listed alongside `fast:` and `model:`, with its default of 5 and its
  owning skill named

#### Scenario: The catalog entry does not promise dependency order on a store without it

- **WHEN** a reader consults the command catalog entry
- **THEN** it describes the ordering as the resolved backend's ready-set order, naming dependency order as
  the dependency-tracking case rather than as the only case

## ADDED Requirements

### Requirement: Every pre-change reference to the backlog *file* SHALL be read as the resolved backlog store, so no obligation or guarantee of this capability goes vacuous

Such a mention SHALL be read as **the resolved backlog store**, whichever backend holds it — that is, every
pre-change mention of `openspec/backlog.json`, *the backlog file*, or *backlog file IO* in a requirement
this change does not otherwise carry forward. It applies to **obligations as well as guarantees**, and covers at least:

- every guarantee that a refusal or STOP occurred **before any write to `openspec/backlog.json`**, and
  every "nothing was written" claim scoped to that file — so none of them becomes **vacuously** true off
  the local-files path, where there is no such file to have been left untouched; and
- the **unwrapped-outer-session requirement's obligation that the runner perform "all backlog file IO" in
  the outer session** — which SHALL therefore bind **all resolved-store reads and writes**, at the same
  zero-nesting level and with the same inline-`ptp-full` substance. It SHALL NOT be read as leaving a
  board-backed store's IO unconstrained: the obligation is about **where** the IO happens, and generalizing
  the noun is what keeps it binding.

This is a **scope-preserving generalization, not a new obligation**: no condition, refusal, ordering, IO
level, or report obligation is changed by this reading, and on the local-files
system every such sentence reads exactly as it does today. Where a requirement's own carry-forward already
states the reading — the `rounds:` token requirement and the load-and-validate gate both do — that
statement governs and this rule adds nothing to it.

#### Scenario: A pre-guard refusal's guarantee is not vacuous on a shared store

- **WHEN** a pre-guard refusal fires against a resolved backlog system that is not the local-files system
- **THEN** the refusal's "nothing was written" guarantee is reported against the **resolved store** rather
  than against a file that does not exist, and no epic's entry was touched

#### Scenario: Store IO stays in the outer session

- **WHEN** the resolved backlog system is not the local-files system
- **THEN** every read of and write to that store happens in the outer session at the same nesting level the
  pre-change requirement fixes for backlog file IO, and no store IO is delegated into a nested agent

### Requirement: The three runner write points dispatch through the resolved backend's ordered write sequence

Each of the runner's three durable writes SHALL be dispatched as **one write group** through the resolved backend's ordered write sequence whenever the resolved backlog system has **no atomic whole-document write**, with the field-level decisions of each write **unchanged**. The mapping SHALL be stated in
exactly one place:

| Write | Payload stage, in the schema's canonical field order | Commit stage |
|---|---|---|
| **WRITE 0** — take the epic | `runBaseline` (set), `updatedAt` | `status: in-progress` |
| **WRITE 1** — record the link | `changeEpics`, `attributionWarnings`, `updatedAt` | **none — WRITE 1 writes no `status`** |
| **WRITE 2** — settle | `runBaseline` (a field-value clear), `updatedAt`, and on the halt path the appended `notes` line | `status: done` \| `blocked` |

The creation stages of the ordered sequence — item creation and the identity write — SHALL NOT be
reached by any runner write point, because every one of the three edits an entry that already exists.

Each of the three SHALL touch **exactly one** entry, and three consequences SHALL be recorded: the
sequence's multi-entry ordering rule is never exercised here; the backend's backstop refusal against an
operation writing `status` on more than one entry is trivially satisfied, so the status-commit
invariant's derivation holds with no new argument; and **dependency detection never runs**, because none
of the three touches `title`, `description`, `dependsOn`, or `dependencyRejected`. The detection
contract SHALL be cited for its trigger and SHALL NOT be restated.

WRITE 2's `runBaseline` clear SHALL be a **payload** write preceding the commit, and the contract SHALL
state that this keeps the *every settling edit clears `runBaseline`* enumeration **complete** — the clear
happens in the same write **group**, merely not in the same **dispatch**.

#### Scenario: The take dispatches the baseline before the status

- **WHEN** WRITE 0 runs against a backend with no whole-document write
- **THEN** `runBaseline` is dispatched as a payload write and `status: in-progress` is dispatched last
- **AND** no creation stage is planned, because the entry already exists

#### Scenario: WRITE 1 plans no status write at all

- **WHEN** WRITE 1 records `changeEpics` and `attributionWarnings`
- **THEN** the write group contains no `status` dispatch, and the entry's status remains `in-progress`
  by construction rather than by a write

### Requirement: `changeEpics` is dispatched before `attributionWarnings`, confirming the canonical order rather than excepting it

WRITE 1 SHALL dispatch `changeEpics` before `attributionWarnings`, and the contract SHALL state that
this is the schema's existing **canonical field order** rather than a new rule or an exception to the
ordered sequence. The reason SHALL be recorded: if the warning write is the one that fails, the durable
backlog↔change link is intact and the entry remains **gated**, because the reconciliation gate keys on
**any** `changeEpics` id whatever its attribution; the reverse order would **orphan real change folders**
from the entry that produced them, which is the failure WRITE 1 exists to prevent.

No second field-ordering rule SHALL be introduced anywhere by this capability.

#### Scenario: A lost warning still leaves a gated entry

- **WHEN** WRITE 1's `changeEpics` dispatch lands and its `attributionWarnings` dispatch fails
- **THEN** the entry holds the recorded change-epic ids and the reconciliation gate fires on them
- **AND** no change folder is orphaned from the entry

### Requirement: A write group that does not complete halts the run and is never re-dispatched

On any terminal verdict other than the backend's `complete`, the runner SHALL **halt** and SHALL
perform **no write-group-level re-dispatch** of that group, reporting the write journal in full per the
backend's own report obligation. Two independent reasons SHALL be recorded: an ambiguous outcome is
resolved by re-read and never by retry, which is the backend's rule; and the halt path's `notes` append
is **not idempotent**, so a re-dispatched WRITE 2 would duplicate the line.

Transport-level retry classes SHALL be cited to the owning contracts and SHALL NOT be restated here.

#### Scenario: A failed write group is reported, not repeated

- **WHEN** a dispatch inside a runner write group fails
- **THEN** the run halts, the journal is reported in full, and no dispatch of that group is re-issued

### Requirement: A failed take leaves an inert baseline and never becomes a new stale shape

When WRITE 0's verdict is not `complete`, the epic SHALL **not** be taken and `/ptp:full` SHALL **not**
be invoked. The round SHALL be counted as **consumed**, per the counting rule the MODIFIED
`rounds:{count}` requirement states for an attempted-but-incomplete take, which is not restated here. The
run SHALL **halt** rather than skip to the next ready epic, and the
reason SHALL be recorded: the transport is a shared resource, so the next epic almost certainly fails
identically, and skipping would burn rounds silently and scatter stranded baselines across several
`pending` entries.

A `runBaseline` stranded on a `pending` entry by such a failure SHALL be treated as **inert**: WRITE 0
precedes `/ptp:full`, so no work was done, and the next take overwrites the value. It SHALL **not** be
made a stale entry, SHALL **not** be gated, and SHALL **not** be flagged — the stale definition and the
recovery gate's trigger are cited and **not amended**. The report SHALL nevertheless **name** the
stranded value and state that it is inert and will be overwritten.

The contract SHALL state that `in-progress` with a **null** `runBaseline` is **unreachable** from
WRITE 0, derived from the commit-last ordering: `status` is dispatched only after `runBaseline` has
landed.

#### Scenario: A failed take never runs the epic

- **WHEN** WRITE 0's status dispatch fails
- **THEN** `/ptp:full` is not invoked, the entry is still `pending`, and the run halts

#### Scenario: A stranded baseline is named and called inert

- **WHEN** WRITE 0's baseline dispatch lands and its status dispatch fails
- **THEN** the report names the stranded `runBaseline`, states that no work was done, and states that
  the next take overwrites it
- **AND** the entry is not reported as stale and is not gated

### Requirement: A partially landed WRITE 1 halts before WRITE 2 and leaves the entry in the stale shape

When WRITE 1's verdict is not `complete`, the runner SHALL **halt and SHALL NOT dispatch WRITE 2**,
leaving the entry `in-progress` with `runBaseline` **still set**.

**Which dispatch failed SHALL be distinguished, because the two shapes differ in what landed** — the halt
rule, the resulting `in-progress`-with-baseline shape, and the recovery path being identical for both:

| Which dispatch did not land | What the entry holds | What the report SHALL and SHALL NOT claim |
|---|---|---|
| `changeEpics` — the **first** payload dispatch | **no** id and **no** warning from this attempt; any ids shown are a retained prior attempt's | it SHALL state that **no durable link landed this attempt**, and it SHALL NOT report a lost-warning residual, which requires a `changeEpics` id to reappear against |
| `attributionWarnings`, after `changeEpics` landed | the durable link, **without** its warnings | it SHALL name the prefixes the failed warning dispatch was carrying and record the lost-warning residual below |

In both shapes reconciliation remains available, because `runBaseline` is still set and the diff is against
local change folders; what differs is only whether an id is already present for the gate to key on.

The contract SHALL state that WRITE 1 has **no commit stage**, so the status-commit invariant that
renders every other partial failure inert **has nothing to defend** here, and that a partially landed
WRITE 1 is therefore a crash shape the local-files backend **cannot produce**.

The rule's justification SHALL be that the resulting state — `in-progress` with a non-null
`runBaseline` — **is** the stale-entry definition, so the entire recovery contract applies with **no new
recovery machinery**: no new field, no new state, no new disposition, and no amendment to the gate, the
availability table, or the dispositions. Every one of those SHALL be cited and none restated. The **one**
thing this change does add for it is a **reporting** obligation, not recovery machinery — the
backend-scoped clause in the next requirement, which makes a lingering un-taken `in-progress` entry
visible on every terminal state. Nothing about how such an entry is *recovered* changes.

#### Scenario: WRITE 2 is not dispatched after a partial WRITE 1

- **WHEN** WRITE 1's `attributionWarnings` dispatch fails after `changeEpics` landed
- **THEN** no WRITE 2 dispatch is issued, the entry is `in-progress`, and `runBaseline` is still set

#### Scenario: No new recovery machinery is introduced

- **WHEN** the contract is read for how the resulting entry is recovered
- **THEN** it resolves entirely to the existing recovery and reconciliation rules by citation

### Requirement: The partial-WRITE-1 shape reaches a resuming invocation through existing report clauses

The contract SHALL state, by citation and without adding a mechanism, how a partially-landed-WRITE-1
entry is surfaced to a **later** `/ptp:backlog-run` invocation:

1. the ready set contains `pending` entries only, so the entry is **structurally un-takeable** and can
   never be silently re-run;
2. **where the resolved backend declares that it tracks dependencies** — and only there — when a remaining
   `pending` entry reaches it through unmet edges, **blocked-predecessor starvation**
   fires, whose required report content already names the blocking entries **and their statuses** —
   which is what distinguishes an `in-progress` blocker from a `blocked` one. Where the resolved backend
   declares that it does **not** track dependencies, this clause is **unreachable** and SHALL NOT be cited
   as a surfacing path there, because the starvation condition is defined over unmet `dependsOn` edges and
   there are none;
3. when no `pending` entry remains, **under-supply**'s existing clause SHALL apply: with `pending` empty
   and `in-progress` non-empty, the report names those entries as **un-reconciled** and points at
   `/ptp:backlog-edit` instead of calling the backlog exhausted. This clause is **backend-agnostic** and is
   therefore the only pre-existing one that fires where dependencies are not tracked;
4. `/ptp:backlog`'s stale-`in-progress` Attention flag, which is likewise backend-agnostic, SHALL be cited
   and SHALL NOT be amended;
5. `/ptp:backlog-edit` is the repair path.

**Clauses 2 and 3 are not exhaustive over terminal states, and the gap SHALL be closed rather than
glossed.** A later invocation that finds unrelated ready work and exits on **rounds exhausted** — or on
any other rung — reaches neither clause, and the bucket contract places an entry that was already
`in-progress` before the invocation began **outside** the buckets, so nothing would name it. Therefore,
whenever the resolved backlog system supplies no atomic whole-document write, the terminal report SHALL
name every entry left `in-progress` that **this** invocation did not take, as **un-reconciled**, pointing
at `/ptp:backlog-edit` — on **every** terminal state, not only under-supply and blocked-predecessor
starvation. This is a **report** obligation only: no reconciliation step, gate trigger, disposition,
availability-table row, ready-set rule, or terminal-state classification changes, and on a store that
supplies an atomic whole-document write the report is unchanged, so the local-files path stays
byte-identical.

Where the resolved backend declares that it does **not** track dependencies, the contract SHALL state that
this listing carries the whole surfacing burden alongside clause 3, because clause 2 cannot fire and a
lingering entry blocks nothing — a resuming invocation may keep processing unrelated epics indefinitely
while the entry sits un-reconciled, which is exactly why the listing prints on every rung.

The **halting** invocation's own report SHALL state which clause a resuming invocation will surface the
entry through — clause 2 or 3 where one of them applies, and otherwise the un-reconciled listing above.
Where dependencies are not tracked it SHALL name clause 3 or the listing and SHALL NOT name clause 2.

A residual SHALL be recorded rather than glossed, **and it is scoped to the dispatch position that
produces it**: reconciliation **skips** a recovered prefix already present in `attributionWarnings`, so
when the `attributionWarnings` dispatch is the one lost — `changeEpics` having landed — that prefix is
instead appended to `changeEpics` as the provisional attribution: **a lost warning reappears as a
provisional claim**. The mitigation SHALL be stated (the provisional attribution is exactly what the
`disown` disposition drops) and the halting report SHALL **name the prefixes the failed warning write was
carrying**. Where the **`changeEpics`** dispatch is instead the one that failed, this residual SHALL NOT be
reported: nothing was skipped, because no warning was ever recorded, and reconciliation simply recovers
every prefix in the diff as it does for any stale entry. The report SHALL say which of the two occurred.

#### Scenario: A resuming run reports rather than re-runs

- **WHEN** a later `/ptp:backlog-run` runs against a **dependency-tracking** backlog holding a
  partially-recorded `in-progress` entry and one dependent `pending` entry
- **THEN** the entry is not taken, the run classifies as blocked-predecessor starvation, and the report
  names the entry together with its `in-progress` status

#### Scenario: Where dependencies are not tracked, the run keeps working and still names the entry

- **WHEN** a later `/ptp:backlog-run` runs against a backlog whose backend declares no dependency tracking,
  holding a partially-recorded `in-progress` entry and one unrelated `pending` entry
- **THEN** the `pending` entry is taken as the next id in ascending order, no starvation state is
  classified, and the terminal report still names the `in-progress` entry as un-reconciled through the
  every-rung listing
- **AND** the `in-progress` entry is neither taken nor re-run

#### Scenario: A stranded entry is still named when the run exits on rounds exhausted

- **WHEN** a later `/ptp:backlog-run` against a store with no atomic whole-document write processes two
  unrelated ready epics, consumes its round cap, and the partially-recorded entry is still `in-progress`
- **THEN** the terminal state is `rounds exhausted`, and the report still names that entry as
  un-reconciled and points at `/ptp:backlog-edit`

#### Scenario: The local-files report gains no listing

- **WHEN** the resolved backlog system supplies an atomic whole-document write
- **THEN** the terminal report names lingering `in-progress` entries exactly where it does today — under
  under-supply and blocked-predecessor starvation — and gains no additional listing

#### Scenario: The only remaining work is named un-reconciled

- **WHEN** the same entry is the only non-terminal entry left
- **THEN** the run classifies as under-supply, names the entry as un-reconciled, points at
  `/ptp:backlog-edit`, and does not call the backlog exhausted

### Requirement: A partially landed WRITE 2 produces a state the store contract previously attributed to a hand edit

When WRITE 2's verdict is not `complete`, the entry SHALL be left **`in-progress`** — the terminal `status`
being the group's single last dispatch — and the state of `runBaseline` SHALL be determined by **which
dispatch failed**, which the contract SHALL split rather than assert one way:

| Which dispatch did not land | Resulting shape | How it is recovered |
|---|---|---|
| the baseline clear **landed**, a later dispatch (the `notes` line or the commit) did not | `in-progress` with a **null** `runBaseline` | the shape the store contract attributed to a hand edit; **not reconciled**, nothing to diff |
| the baseline clear **did not land** | `in-progress` with `runBaseline` **still set** — the ordinary **stale-entry** shape | reconciled exactly as any stale entry is, with **no new machinery**, exactly as for a partial WRITE 1 |

On the halt path the `notes` line's fate follows from **fail-stop and the dispatch order**, and no report
SHALL imply otherwise: it can only have landed in the **first** row, where the baseline clear landed and a
later dispatch failed — and there it may or may not have, depending on which later dispatch failed. In the
**second** row the baseline clear is the failing dispatch, and fail-stop means nothing after it was
dispatched, so the `notes` line and the terminal `status` were **not** dispatched at all.

For the **first** row the contract SHALL state that the store contract's sentence attributing
`in-progress` with a null `runBaseline` to a **hand edit alone** is **backend-scoped**: on a backend with
no atomic whole-document write, an **interrupted settle write** produces it too. The correction SHALL be a
**provenance clause only** — no reconciliation step, gate trigger, availability-table row, disposition, or
guard SHALL change.

The existing handling of that first row SHALL be cited as already complete: such an entry is **not
reconciled** because there is nothing to diff; the **gate still applies**, evaluated on the entry's
existing `changeEpics` and `attributionWarnings` holdings; and any refusal **states that no diff was
possible**. Because WRITE 1 records the ids before WRITE 2 runs, the gate fires on ids in the ordinary
case. The **second** row needs no such clause, being the stale shape the recovery contract already owns.

The report SHALL name the entry's actual status, **which of the two shapes resulted** — i.e. whether the
baseline was cleared — whether the `notes` line landed, and the convergence verdict WRITE 2 was recording.

#### Scenario: The settle write's partial state is recognized, not undefined

- **WHEN** WRITE 2's baseline clear lands and its status dispatch fails on a converging epic
- **THEN** the entry is `in-progress` with a null `runBaseline`, the report names that state and the
  convergence verdict, and the recovery gate still applies on the entry's existing holdings with no diff
  possible

#### Scenario: A settle write that fails at its first dispatch leaves the ordinary stale shape

- **WHEN** WRITE 2's `runBaseline` clear is the dispatch that fails
- **THEN** the entry is `in-progress` with `runBaseline` **still set**, the report says so rather than
  claiming the baseline was cleared, and the entry is recovered as an ordinary stale entry with a diff
  available

### Requirement: A partial write can never reach `done`, so recovery-never-yields-`done` survives unchanged

The contract SHALL record a **check**, not a restatement: no partial write can reach `done` on either
runner or resume path, because `status` is the **single last dispatch** of its write group, so `done` is
either fully committed or never written. *Recovery never yields `done`* SHALL be cited and SHALL gain no
clause.

#### Scenario: No partial group reaches `done`

- **WHEN** any dispatch of WRITE 2 on a converging epic fails
- **THEN** `status` is not written and the entry does not reach `done`
- **AND** where the resolved backend tracks dependencies — and only there, since otherwise there is no edge
  to satisfy — no dependent's edge becomes satisfied either

### Requirement: `store-write halt` is a loop-terminal state at the top of the ladder

The loop-terminal state set SHALL gain **`store-write halt`** whenever the resolved backlog system supplies
no atomic whole-document write — and SHALL NOT gain it otherwise, leaving the state set exactly the
pre-change six on a system that does supply one. It is triggered when a store write group returns a
terminal verdict other than `complete`. It is **not** a store-content defect; it is a transport or concurrency failure,
reported.

It SHALL be evaluated **before** `halted` in the terminal-state ladder, and the reason SHALL be
recorded: on a non-converged epic whose WRITE 2 then failed, both conditions hold, but the `halted`
bucket asserts the entry's status is **`blocked`** and it is not — it is still `in-progress` — so
reporting `halted` would be false. When a non-convergence applies, `store-write halt`'s report SHALL
**also** name it, so no information is lost by the reclassification.

The remaining rungs — `halted`, then rounds exhausted, then the mid-run re-read failure, then the
three empty-ready-set states — SHALL be unchanged in order and in content.

`store-write halt`'s report SHALL carry, **in addition to** and never in place of the backend's journal
obligation, per write group: for WRITE 0, that the epic was not taken and `/ptp:full` not invoked, plus
any stranded inert baseline; for WRITE 1, that the entry is deliberately left `in-progress` with the
baseline set and WRITE 2 not dispatched, **which dispatch failed** and therefore whether a durable link
landed at all, the prefixes a failed warning dispatch carried and the provisional-claim residual **where
that is the dispatch that failed**, and which resuming-report clause will surface it; for WRITE 2, the
convergence verdict being recorded, the entry's actual status, and which of the two settle shapes resulted
— whether the baseline clear landed and whether the `notes` line landed. Every report SHALL name a repair
path.

**The remaining-ready count SHALL be defined for this state too, so the terminal report's count obligation
is never undefined.** `store-write halt` performs no recomputation after the failure, so the count SHALL be
derived from the **last successfully validated read**, adjusted **only** by status changes the journal
confirms this invocation committed — **none in the failed group itself**, since `status` is its last
dispatch, while a **prior completed** group's committed change (notably WRITE 0's `status: in-progress`)
does count — and SHALL be labelled as of that read and therefore **stale**:

- a **WRITE 0** failure committed no status, so the count is that read's unchanged;
- a **WRITE 1** failure likewise commits no status — WRITE 1 has no commit stage — so the epic taken this
  iteration is already excluded by its own WRITE 0, and the count is that read's less that epic;
- a **WRITE 2** failure committed no terminal status either, so the epic remains `in-progress` and is
  excluded on the same ground; the count SHALL NOT be derived as though the epic had reached `done`.

It SHALL never be reported as current, and SHALL never be reported as `unavailable`: the loop is entered
only after the pre-loop load-and-validate gate passed, so a last validated read always exists.

#### Scenario: A failed settle on a non-converged epic is not reported as `halted`

- **WHEN** an epic's `/ptp:full` did not converge and WRITE 2's status dispatch then fails
- **THEN** the terminal state is `store-write halt`, not `halted`
- **AND** the report names both the store-write failure and the non-convergence, and prints the entry's
  actual `in-progress` status rather than `blocked`

### Requirement: `take-failed` is a fourth backlog-level bucket

The terminal report's backlog-level bucket set SHALL gain **`take-failed`** whenever the resolved backlog
system supplies no atomic whole-document write: the epic whose take write did not complete, whose
entry status is unchanged **`pending`**, at most **one** per invocation, and **mutually exclusive with
`halted`** because a take failure halts before `/ptp:full` runs. On a system that does supply an atomic
whole-document write the bucket SHALL NOT exist and the vocabulary is exactly the pre-change three.

The contract SHALL record why it fits none of the three existing buckets: not `processed`, because no
`/ptp:full` ran; not `halted`, because that bucket's entry status is `blocked`; and not
`never-started`, because a write **was** attempted and may have landed a baseline, so calling it never
reached would be false.

Like `never-started`, a `take-failed` row has **no per-slice three-bucket output to nest** and SHALL say
so under its own label, carrying the entry id, its title, the failed write group, and the journal —
**never** a fabricated empty report.

A **WRITE-1 or WRITE-2** failure SHALL keep the epic in the **`halted`** bucket, with the entry's
**actual** status printed instead of that bucket's nominal `blocked` — and the bucket's **meaning** is
correspondingly widened by the MODIFIED requirement, because WRITE 1 or WRITE 2 can fail on an epic whose
`/ptp:full` **did** converge, which the pre-change meaning ("the epic whose `/ptp:full` did not
converge") would render false. The report SHALL therefore also state, for such a row, the epic's
convergence verdict, so a widened bucket never hides a converged epic behind a halt label.

#### Scenario: A take failure is bucketed as `take-failed`

- **WHEN** WRITE 0 fails on the first ready epic
- **THEN** the epic appears under `take-failed` with its entry still `pending`, and no epic appears
  under `halted`

#### Scenario: No empty per-slice report is fabricated

- **WHEN** a `take-failed` row is rendered
- **THEN** it states that no `/ptp:full` ran and nests no three-bucket report

### Requirement: The mid-run re-read failure state is relabelled, not renamed, off the local-files path

The mid-run re-read validation failure SHALL keep its rung, its trigger, and its contract name
**`file-defect halt`**, and SHALL be **reported** under the literal label **`store-defect halt`** whenever
the resolved backlog system is not the local-files system, its trigger then being that backend's own
fatal-condition mapping. The label is fixed text, not an implementation choice: two implementations SHALL
NOT be free to print different words for one rung. Both labels — `file-defect halt` on the local-files
system, `store-defect halt` elsewhere — SHALL be named together in exactly one place in the runner's
contract and described as **one** rung.

The contract SHALL record that an outright rename was **declined**, to avoid churning the terminal-state
table, the per-state report list, the command file, and the spec for a cosmetic gain.

#### Scenario: A board-backed run reports a store-generic label

- **WHEN** a mid-run re-read fails validation against a non-local-files backend
- **THEN** the state is reported as `store-defect halt` — that literal label — at the same ladder rung,
  with the defect named by its problem code
- **AND** on the local-files system the same rung is reported as `file-defect halt`

### Requirement: Recomputation is unchanged, its cost is reported, and its detection window widens by one write group

The recompute-before-every-iteration rule SHALL be unchanged, including its worked example of a `done`
epic promoting its dependent inside one invocation — which the contract SHALL mark as the
**dependency-tracking** case, since nothing is ever promoted where the backend tracks no dependencies and
the rule is load-bearing there for the two grounds the no-dependency requirement records instead. Two
amendments and no subtractions:

- **Cost is reported, not capped.** Each recomputation is a full read of the store, so the terminal
  report SHALL state the number of store reads performed. **No caching SHALL be introduced** and no
  read ceiling SHALL be imposed, because a mid-run hand edit is *more* likely on a shared board than on
  a local file and re-reading is precisely what catches it.
- **The undetected-edit window widens.** The existing scoping — re-reading shrinks the window to a
  single iteration and does not close it — SHALL become *a single iteration **plus the duration of a
  write group***, because a group is many round trips rather than one write. The backend's pre-write
  field check SHALL be cited as narrowing that window for the merge-written collection fields and
  `status`, and as closing it for nothing.

#### Scenario: The read cost is reported

- **WHEN** an invocation processes three epics against a shared store
- **THEN** the terminal report states how many store reads were performed and imposes no cap

### Requirement: The generic recovery and reconciliation machinery is inherited whole and restated nowhere, while the dependency-scoped half does not apply where the backend tracks no dependencies

The runner's contract SHALL cite, and SHALL NOT restate, every one of: the stale-`in-progress`
definition, the change-prefix set, additive **change-folder** reconciliation, the reconciliation gate and
both halves of
its key, the availability table and its rows, the disposition outcomes and their combining rules, *every
settling edit clears `runBaseline`*, and *recovery never yields `done`*. Each of these SHALL be labelled
**generic**, and the reason SHALL be stated: every one keys on `status`, `runBaseline`, `changeEpics`,
`attributionWarnings`, or the local change folders, and none keys on a dependency edge — so all of them
survive a backend that tracks no dependencies, unchanged.

The contract SHALL separately state that the **dependency-scoped** half of the inherited recovery
machinery **does not apply** where the resolved backend declares that it tracks no dependencies, and SHALL
use that wording rather than describing it as inherited unchanged. The machinery so scoped is: re-detecting
or reconciling **dependency edges** on a resume or a settling edit, settling `dependencyRejected`, writing
or deleting a `dependencyEvidence` entry, the edge-edit settlement clauses, and the satisfaction
consequence of an entry reaching `done`. The practical consequence SHALL be stated: recovery on such a
backend reconciles **change folders only**, there is no second edge-shaped reconciliation pending, and none
SHALL be introduced to "finish" a resume.

#### Scenario: Edge reconciliation is declared inapplicable, not inherited

- **WHEN** the contract is read for what a resume owes a backlog whose backend tracks no dependencies
- **THEN** it states that change-folder reconciliation applies in full and that edge reconciliation,
  evidence writes, and rejection settlement do not apply at all
- **AND** no requirement obliges the runner to reconcile an edge on such a backend

It SHALL state that the change-prefix set is **storage-independent** because it describes the
**repository** rather than the backlog store, so a board-backed backlog still snapshots and diffs
**local change folders** and the corroborating after-snapshot uses the identical definition, keeping the
reconciliation diff a diff between two identically-defined sets.

The only backend-specific facts it SHALL state about `runBaseline` are storage facts, each an
application of an existing rule rather than a new one: it is stored as a single serialized collection
value; it is **merge-written** and therefore carries a pre-write field check; and it is emptied as a
**field-value clear** rather than as an empty string.

#### Scenario: A board-backed run diffs local change folders

- **WHEN** the runner computes its corroborating after-snapshot on a board-backed backlog
- **THEN** both the snapshot and the diff are computed over local change folders under the identical
  definition, and the runner states no membership rule of its own

### Requirement: No fan-out across backlog epics, now failing the safety condition on a second ground

Fan-out across backlog epics SHALL remain forbidden, and the contract SHALL record a **second,
independent** ground for it on a shared backlog store: every concurrent epic would write **the same
store**, with no locking, and the backend's pre-write field check is explicitly **not** a lock. The
existing structural ground SHALL be unchanged and the rule SHALL gain a ground rather than a replacement;
the scoping of that existing ground into its generic shared-source count and its
`dependencyTracking: true`-only dependency-edge count is the MODIFIED fan-out requirement's and SHALL NOT
be restated here. What this requirement adds is the shared-store ground and its consequence: the
prohibition is never weakened, because the very backend that loses the edge count is the one that gains
the shared-store count. No requirement SHALL imply that fan-out becomes safer where dependencies are not
tracked.

The contract SHALL continue to state that "no fan-out" must **not** be misread as disabling per-epic
`parallel.mode`, which the runner passes through unchanged, and SHALL confirm that the runner still
never commits, pushes, merges, archives, or deploys.

#### Scenario: Two epics are never run concurrently against one board

- **WHEN** two ready epics exist and `parallel.mode` is `on`
- **THEN** the epics run one at a time, the second not starting until the first reached WRITE 2, while
  each epic's own per-slice fan-out is unchanged

### Requirement: Where the resolved backend tracks no dependencies, the runner's dependency-derived behavior SHALL resolve to its no-dependency form

The runner's contract SHALL resolve as follows whenever the resolved backlog system's backend declares that it does **not** track dependencies — no `dependsOn`, no dependency evidence, and no dependency rejection in any form — and SHALL state each item explicitly rather than leaving it to inference:

1. **Taking the next ready epic** means taking the next `pending` entry in **ascending numeric `BK-NNNN`
   order**, per the store contract's no-dependency ready-set definition. The runner SHALL perform no
   dependency-graph filtering, no topological ordering, no unmet-edge test, and no rejection lookup, and
   SHALL NOT reintroduce any of them to compensate for the backend not supplying them.
2. **Dependency detection never runs**, and the reason SHALL be given as *no referent* rather than only as
   *no trigger*: there is no edge to write, no evidence to co-locate, and no rejection to settle. The
   trigger-based reason SHALL also be retained, because it is what keeps the dependency-tracking path
   unchanged.
3. **Both starvation terminal states are unreachable**, because each is conditioned on unmet `dependsOn`
   edges and every `pending` entry is ready; "the ready set is empty" and "no `pending` entries remain" are
   therefore the same condition, so the empty-ready-set rung always resolves to **under-supply**. This is a
   reachability statement: no state SHALL be removed from the terminal-state set, no condition SHALL be
   reworded, and the classification SHALL remain "exactly one applies".
4. **Recomputation before every iteration remains mandatory**, on two backend-agnostic grounds — the entry
   just settled must leave the ready set, and a mid-run edit to the shared store must be observed. The
   contract SHALL NOT permit caching the ready set on the grounds that nothing can be promoted.
5. **WRITE 0, WRITE 1, WRITE 2, and their partial-failure handling are unaffected**, because a `runBaseline`
   snapshot, a `changeEpics`/`attributionWarnings` link record, and a terminal `status` are not dependency
   concepts.

No requirement of this capability SHALL assert that such a backlog holds dependency edges, that a
starvation state can be reported against it, or that the runner consults a dependency graph when taking an
epic.

#### Scenario: The take is plain ascending order

- **WHEN** the runner selects an epic against a backend that tracks no dependencies, with `BK-0002` and
  `BK-0007` both `pending`
- **THEN** `BK-0002` is taken because it is the lower id, with no dependency evaluation of any kind

#### Scenario: An empty ready set resolves to under-supply

- **WHEN** the recomputed ready set is empty against a backend that tracks no dependencies
- **THEN** the terminal state is under-supply, and neither starvation state is reported
- **AND** the terminal-state set is unchanged, both starvation states remaining defined and reachable on a
  dependency-tracking backend

#### Scenario: Recomputation is not skipped for want of promotions

- **WHEN** an iteration completes against a backend that tracks no dependencies
- **THEN** the next iteration re-reads the store rather than reusing the previous ready set
