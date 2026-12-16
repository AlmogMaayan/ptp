# backlog-run — delta for 0046_02_ready-split-consumer-alignment

`0046_01_status-enum-and-default-columns` splits the old `pending` status into two: `backlog` (parked,
explicitly **not** runnable) and `ready` (the ready set). It owns the schema, the default board-option
table, the ready-set definition, and the transition table. This delta carries that split into the
**runner's own capability text**, which today names `pending` in nine places as the status the runner
takes, the status a `never-started` or `take-failed` epic still holds, and the status a stranded WRITE-0
baseline sits on.

**Every occurrence is re-pointed to `ready`, and no occurrence is re-pointed to `backlog`.** The runner
never touches a `backlog` entry: it takes from the ready set, and every entry it leaves untaken was in the
ready set when it read the store. `backlog` enters the runner's world only by *not* being in the ready
set, which needs no statement here.

**Three deliberate non-substitutions, so a reviewer can see they were considered rather than missed:**

- **`applied (review pending)`** is `ptp-full-apply`'s per-slice bucket name, an unrelated English sense of
  *pending*. It is kept verbatim, and the requirement that forbids reusing it as a backlog-level bucket is
  unchanged in substance.
- **The scenario reading *not one of the five enum values*** is re-pointed to *not one of the schema's
  `status` enum values*. The count belongs to `0046_01`, which is widening it; a consumer capability that
  hardcodes a count would be a second owner of it and would go stale the next time the enum moves.
- **The requirement *Ready-set computation and ordering are consumed from `ptp-backlog`, never redefined*
  is NOT modified.** It names no status value, and its whole content is *the runner cites the owner*. That
  citation is exactly what makes the ready-set redefinition `0046_01`'s to make and not this slice's.

**Two of the reproduced scenarios state the normal case where their requirement states a disjunction**
— *A failed take is bucketed distinctly* prints `ready` where its requirement also admits an **unknown**
status under `unresolved-commit`, and *A failed take halts rather than moving on* says the epic is not
taken where its requirement admits that an `unresolved-commit` take may in fact have landed. Both readings
are **pre-existing**: the scenarios are reproduced from the capability verbatim, with `pending` re-pointed
to `ready` and nothing else. Tightening them would change normative content of requirements this slice
only re-points, and would break the verbatim-reproduction property that makes this delta reviewable — so
they are carried forward as they stand, and recorded here rather than left to look unnoticed. Each
requirement's own `unresolved-commit` scenario already carries the unknown branch.

**One pre-existing residual is carried forward verbatim rather than silently repaired:** the
load-and-validate requirement still names `openspec/backlog.json`, a leftover of `0042`'s migration to the
GitHub Projects board that its deltas did not sweep from this capability. Repairing it here would widen a
status-rename slice into a store-rename sweep and would collide with any slice that does that properly.
It is recorded here as known, and left as it stands.

**This delta ADDS no requirement and REMOVES none.** The slice creates no obligation; it re-points existing
ones at a renamed value.

## MODIFIED Requirements

### Requirement: The backlog is loaded and validated before any epic runs

After the branch guard, `/ptp:backlog-run` SHALL read and validate `openspec/backlog.json` through
the `ptp-backlog` skill, which owns the file location, schema, IO protocol, and validator.

- An **absent file, or a file holding zero epics**, SHALL be a **STOP** reported as a clean no-op
  **with respect to `openspec/backlog.json`** — not a defect — pointing the user at
  `/ptp:backlog-add`.
- **Any** problem the `ptp-backlog` validator reports SHALL be a **STOP** naming that problem by its
  `ptp-backlog` code. The runner SHALL never guess past one. This capability SHALL NOT reproduce the
  validator's problem-code vocabulary — that enumeration is `ptp-backlog`'s, and a partial copy here
  would be exactly the enumeration drift this capability avoids elsewhere.

This posture is **deliberately stricter than the writer-eligibility rule**, and SHALL be stated as
such rather than left to look like a contradiction. That rule permits a writer to proceed over **every
structural defect** — the whole structural class being writer-eligible — so that the **repair**
path stays reachable: `/ptp:backlog-edit` is the repair tool and must not be locked out of the write
that fixes the defect. The runner is not a repair tool. No artifact of this capability SHALL refer to
*the writer-eligible structural defect* in the singular.

The ground for the stricter posture SHALL be stated as **`status`**, not as the dependency graph: the
runner consumes `status` to compute the ready set, which under `ptp-backlog`'s definition is the
`ready` entries in that skill's **canonical order**, and a `malformed-entry` covers an **out-of-enum
or unset `status`** — so that defect corrupts the runner's *input*, not merely its output. A runner that
guessed past an unreadable `status` could take an epic that is not `ready`, or skip one that is.
`ptp-backlog`'s own view requirement is already calibrated against this posture, withholding the
ready set on the same problems "so that the view can never present a ready set that a backlog runner
would refuse to consume". Declining an eligibility that is granted is therefore the designed
behavior, not an oversight.

**Scoping of every STOP from this gate onward.** The `ptp-branch-guard` preamble has already run and
MAY have stashed the working tree and cut a feature branch. Every "nothing was written" guarantee at
or after this gate SHALL therefore be scoped to `openspec/backlog.json`, and no such STOP SHALL be
described as having left the repository untouched. The two aborting preconditions run **before** the
guard precisely to keep that window as small as the ordering allows.

#### Scenario: An empty backlog is a no-op, not an error

- **WHEN** `openspec/backlog.json` is absent or holds no epics
- **THEN** the command STOPs, states that the backlog is empty, recommends `/ptp:backlog-add`,
  reports no defect, and does **not** claim the repository is untouched — the branch guard may
  already have cut a branch

#### Scenario: The runner declines an eligibility the writer rule grants it

- **WHEN** the backlog carries a `malformed-entry` on `status` that `/ptp:backlog-edit`
  would be permitted to write past
- **THEN** the runner STOPs anyway, naming the defect, and states that it consumes `status` to compute
  the ready set rather than repairing the store — so the stricter posture is visible as a decision
  rather than read as a conflict with the writer-eligibility rule

#### Scenario: A hand-edited out-of-enum status stops the run

- **WHEN** an entry's `status` is not one of the schema's `status` enum values
- **THEN** the command STOPs naming the `malformed-entry`, and no epic is marked `in-progress`

### Requirement: Loop-terminal states are classified and reported distinctly

The runner SHALL classify every loop-terminal outcome into exactly one state and SHALL report it
distinctly. It SHALL never end as a silent no-op.

The states are not independent predicates evaluated together; they are read off the **one** way the run
reached its end — a loop exit, **or** a run-start ready set that was already empty, which reaches the same
classification without the loop ever iterating. The ladder:

0. If a store write group returned a non-`complete` verdict, the terminal state is **`store-write halt`**.
   It is evaluated **first**, above `halted`, because on a non-converged epic whose WRITE 2 then fails both
   conditions hold while the `halted` bucket row asserts the entry is `blocked` and it is not — it is still
   `in-progress` — so reporting `halted` would be false.
1. Otherwise, if an epic's `/ptp:full` did not converge, the loop exits **immediately** and the terminal
   state is **`halted`**. The round cap and the ready set are not consulted, so a `rounds:1` invocation
   whose single epic failed is `halted`, **not** rounds exhausted, and a halt that leaves no `ready`
   entries is `halted`, **not** under-supply.
2. Otherwise, if the round cap was consumed, the terminal state is **rounds exhausted**.
3. Otherwise, if a mid-run re-read failed validation, the terminal state is **`store-defect halt`**.
4. Otherwise the loop exited on an empty recomputed ready set, and the empty-ready-set state applies.

**Rungs 0 and 3 SHALL be disjoint by trigger, not merely ordered, because a write group's own pre-dispatch
snapshot is also a mid-run re-read.** The two are separated by **what the read did**, not by which read it
was: a read that **could not be completed** yields the write contract's `refused` verdict and therefore
rung 0, whereas a read that **completed and whose document failed validation** is a **store defect** and
yields rung 3 — wherever it was taken, a write group's snapshot included. A validation defect SHALL NOT be
reported as a write failure, which would name the transport for a defect in the data; and an incompletable
read SHALL NOT be reported as a store defect, which would assert a defect nobody observed. Where a write
group's snapshot fails validation the group dispatches nothing, so no journal row is dispatched and the
report carries the defect exactly as the pre-loop gate would, plus every epic already processed.

**`halted` no longer has an unqualified "full stop" priority**: rung 0 outranks it, and every artifact that
states the ladder SHALL state rung 0 first.

**The state formerly named `file-defect halt` SHALL be named `store-defect halt`.** There is no file; the
rung, its trigger — a **mid-run** re-read that fails validation — and its position are unchanged, and every
artifact SHALL print the literal `store-defect halt`, so that two implementations cannot print different
words for one rung. It remains a loop-terminal outcome and not a pre-loop STOP only: the load-and-validate
gate runs at run start **and** at every mid-run re-read, so the same defect can end an invocation that has
already processed epics, and when it fires mid-loop it SHALL name the defect exactly as the pre-loop STOP
would **plus** every epic already processed.

**Every artifact that enumerates the loop-terminal states SHALL enumerate the same set**, `store-write
halt` included, and no artifact SHALL assert a closed count that omits it — the skill body, its YAML
frontmatter `description`, the command file, and this specification alike.

#### Scenario: A store-write failure outranks a non-convergence halt

- **WHEN** an epic does not converge and its settle write group then fails
- **THEN** the terminal state reported is `store-write halt`, not `halted`

#### Scenario: The mid-run defect state is named for the store

- **WHEN** a mid-run re-read fails validation
- **THEN** the terminal state is reported as `store-defect halt`, with the defect named and every epic
  already processed listed

#### Scenario: No artifact asserts a stale closed count

- **WHEN** the skill, its frontmatter, the command file, and this specification are compared
- **THEN** all four enumerate the same loop-terminal state set, `store-write halt` among them

### Requirement: Per-epic execution uses a two-write status write-back protocol

For each epic the runner takes, it SHALL perform these durable **write groups** to the backlog store, in
this order. The protocol's name counts the **two groups that follow the take** — WRITE 1 and WRITE 2.
WRITE 0 is the take itself, and no wording here licenses coalescing it with either of them. Each of the
three is **one write group** — a payload stage followed by at most one commit write — and SHALL NOT be
described as a single durable write.

**WRITE 0 — take the epic.** Set `status` to `in-progress` **and** store `runBaseline` in the **same write
group**, `runBaseline` dispatched as a payload write and `in-progress` as the commit, **before**
`/ptp:full` is invoked. A session killed after this point is therefore reconcilable.

`runBaseline` holds the 4-digit change-prefix snapshot **as the store contract defines it**. This
capability SHALL NOT define, restate, or vary that membership rule. There SHALL be exactly **one** such
definition, and it SHALL be the same one `/ptp:backlog-edit`'s reconciliation uses when it computes
`recovered = current \ runBaseline`: a diff between two differently defined sets is meaningless, and a
baseline narrower than the set it is later diffed against would sweep unrelated change prefixes into a
crashed entry. The runner's own corroborating after-snapshot SHALL use that identical definition too.

**Invoke the `ptp-full` skill inline** with exactly that skill's three declared inputs and no others: the
epic's `description` passed **verbatim** as `big-change-id-or-request`, `fast = false`, and the resolved
`parallel` posture. `codex.mode` is **not** among them.

**WRITE 1 — record the link.** Persist `changeEpics` and `attributionWarnings` while the status **stays**
`in-progress` and `runBaseline` **stays** set. This SHALL be a separate durable write group and SHALL NOT
be coalesced into WRITE 2: a crash between `/ptp:full` returning and the status write would otherwise lose
the link and orphan real change folders from the entry that produced them. `changeEpics` SHALL be recorded
on **every** epic, converged or not.

WRITE 1 SHALL **merge into** the entry's existing `changeEpics` and `attributionWarnings` rather than
replacing them, an epic re-taken after a `blocked` → `ready` reset still carrying the prior attempt's
ids. The runner SHALL NOT drop, prune, or relabel an id it did not itself add in this attempt. Ids SHALL
remain unique within `changeEpics`. An id already present SHALL keep its stored attribution, with exactly
one exception: a `folder-diff-unconfirmed` id that **this attempt's** report names SHALL be raised to
`terminal-report`. A `user-confirmed-reconciliation` attribution SHALL **never** be overwritten. The runner
therefore only ever raises provenance, never lowers it.

**WRITE 2 — persist the terminal status.** On convergence, set `status` to `done` and clear `runBaseline`.
On non-convergence, set `status` to `blocked`, record the terminal state, clear `runBaseline`, and **halt
the run**. Those describe what WRITE 2 **dispatches**; what the entry ends up holding when the group does
not complete is governed by the write contract's verdicts and is not asserted here. In both cases the `runBaseline` clear SHALL be dispatched as a **payload write before** the
`status` commit.

WRITE 2 SHALL be the **only** point at which **the runner** clears `runBaseline`. The other clears belong
to `/ptp:backlog-edit` and SHALL be cited in full rather than narrowed: **every** edit that settles a stale
`in-progress` entry clears the baseline in the same write group — any disposition, the **ungated reset** of
the availability table's first row, and a **cancellation**. Two of those three carry no disposition at all,
so the runner SHALL NOT describe the disposition edit as the sole other clear. Between them the two writers
exhaust the clear set, which is what lets a lingering `runBaseline` mean an un-reconciled run rather than a
merely failed one.

That invariant SHALL be worded conditionally: a lingering `runBaseline` means an un-reconciled **crashed**
run **only if no backlog run is currently live**. It SHALL NOT be stated as an unconditional proof of a
crash, and this capability in particular must not overstate it, because **this runner is precisely what
produces the indistinguishable live state**: WRITE 0's group sets `runBaseline` then `in-progress` before
the epic's work begins, so between WRITE 0 and WRITE 2 a healthy in-flight run presents the same observable
state as a crashed one, and there is no multi-writer locking with which to tell them apart.

The runner SHALL record a halt's terminal state by **appending** a single line to the entry's `notes`
field, never replacing existing content, and SHALL write `notes` nowhere else. That append SHALL be a
payload write dispatched before the commit, and SHALL be noted as **not idempotent**, which is one of the
two grounds forbidding a write-group re-dispatch.

The runner SHALL perform only the three rows that the status transition table assigns to
`/ptp:backlog-run`, SHALL cite that table rather than restate it, and SHALL introduce no transition rule of
its own. It SHALL never reset an entry, never revive a `cancelled` entry, never retry a `blocked` entry,
never disposition an `attributionWarnings` entry, and never write the `user-confirmed-reconciliation`
attribution.

#### Scenario: The epic is marked in-progress before any work starts

- **WHEN** the runner takes a ready epic
- **THEN** `runBaseline` and then `status: in-progress` are persisted in one write group **before** the
  `ptp-full` invocation begins

#### Scenario: A non-converged epic still keeps its change ids

- **WHEN** an epic's `/ptp:full` minted change folders but did not converge
- **THEN** WRITE 1's group records those ids in `changeEpics` while the status is still `in-progress`, and
  WRITE 2's group then sets `blocked`

#### Scenario: A crash between the two groups leaves a reconcilable entry

- **WHEN** the session is killed after WRITE 1 and before WRITE 2
- **THEN** the entry is left `in-progress` with `runBaseline` still set and `changeEpics` populated — the
  shape the reconciliation gate reads

### Requirement: The terminal report uses backlog-level buckets with per-slice reports nested verbatim

The terminal report SHALL classify the backlog epics this invocation processed, halted on, failed to take,
or could have reached into these buckets:

| Backlog-level bucket | Meaning | Entry status |
|---|---|---|
| `processed` | the epic's `/ptp:full` converged end to end and its settle write group completed | `done` |
| `halted` | the epic whose `/ptp:full` did not converge, **or** whose post-`ptp-full` write group did not complete whether or not it converged, and which stopped the run (at most one per invocation) | `blocked` when the settle group completed; otherwise the entry's **actual** status, printed in place of the nominal value |
| `take-failed` | the epic whose take write group did not complete (at most one per invocation, mutually exclusive with `halted`) | **unchanged by this runner** — normally `ready`; the entry's **actual** status wherever the take halted on a `status` pre-write-check difference; and **unknown, with both possibilities named and neither asserted**, where the take ended `unresolved-commit` |
| `never-started` | ready epics the invocation never reached (rounds exhausted, or the halt) | unchanged `ready` |

Entries that were already `backlog`, `done`, `cancelled`, or `blocked` before the invocation began are **outside** the
buckets. A pre-existing `in-progress` entry is likewise outside them and is instead named by the
un-reconciled listing requirement.

`ptp-full-apply`'s per-slice bucket `applied (review pending)` SHALL **not** be reused as a backlog-level
bucket: it is a per-slice state with no epic-level meaning.

Each `processed` or `halted` epic's own `/ptp:full` output SHALL be preserved **verbatim and nested
underneath** that epic's backlog row **when that output exists**, keeping the three per-slice buckets and
their resume hints unrenamed and unreinterpreted.

**An absent or empty report is itself a halt cause, so the nesting SHALL be conditional.** Such a row SHALL
NOT fabricate empty buckets and SHALL instead be labelled: **absent entirely** → "no `/ptp:full` terminal
report was produced", carrying the `changeEpics` ids WRITE 1 recorded plus the attribution-unconfirmed
flag; **empty** → "`/ptp:full` reported no slices", carrying the recorded `attributionWarnings` prefixes,
with no attribution-unconfirmed flag and no `changeEpics` id contributed by this attempt. A
**plan-convergence STOP** is a further row with no three-bucket report and is not an empty one: it SHALL be
labelled "stopped at plan convergence — the apply phase was never entered" and SHALL nest `/ptp:full`'s own
plan-convergence STOP report verbatim with its resume pointers.

A **`never-started`** epic ran no `/ptp:full` and SHALL carry only the entry id, its title, and the reason
it was never reached. A **`take-failed`** epic likewise ran none, and its row SHALL say so under its own
label, carrying the entry id, its title, and the fact that the take write group did not complete — neither
row SHALL fabricate an empty three-bucket report.

**No bucket row SHALL assert a status the runner does not know.** Every row's entry-status cell states what
**this invocation** did — it committed no transition on a failed group — and SHALL print the entry's
**actual** status wherever the nominal value may no longer hold, the pre-write check being a detector and
not a lock. This applies to the `halted` row's nominal `blocked` and to the `take-failed` row's nominal
`ready` alike; the discipline is the write contract's and is applied here rather than restated.

The report SHALL also carry: the terminal state, the effective and consumed round counts, the branch name,
the remaining-ready count, the **number of store reads performed**, every `attributionWarnings` prefix
recorded during the run, every entry flagged attribution-unconfirmed, every entry left `in-progress` that
the invocation did not take, a restatement that nothing was committed or archived, and the next-step
pointers.

**The remaining-ready count SHALL be defined against the last successfully validated read** and SHALL be
labelled as such, never recomputed at report time. A **non-convergence halt** takes that read less the epic
just halted. A **rounds-exhausted** exit takes that read, applies the runner's own settle status change to
it, and recomputes over that snapshot. A **`store-defect halt`** takes the count from the last read that
validated, marked **stale** with the defect named, and the `never-started` rows take that same basis and
are likewise marked stale rather than omitted. A **`store-write halt`** takes that read adjusted only by
status changes the journal confirms were **committed**, marked stale. The empty-ready-set exit needs no
correction, exiting at the top of an iteration on a fresh read. The count SHALL never be `unavailable`, a
validated read always existing, and SHALL never be presented as current when it was not computed from the
store as it stands at report time.

A partial run SHALL never be presented as success.

#### Scenario: A failed take is bucketed distinctly

- **WHEN** an epic's take write group does not complete
- **THEN** it appears in `take-failed` with entry status `ready`, and not in `halted` or `never-started`

#### Scenario: A halted row prints the entry's actual status when the settle failed

- **WHEN** an epic's post-`ptp-full` write group did not complete
- **THEN** its `halted` row prints the entry's actual status rather than the nominal `blocked`, and prints
  the convergence verdict

#### Scenario: The two vocabularies stay distinct

- **WHEN** the report is emitted
- **THEN** the backlog-level buckets are `processed` / `halted` / `take-failed` / `never-started`, and
  `applied (review pending)` appears only inside an epic's nested per-slice report

### Requirement: A write group that does not complete halts the run without re-dispatch

On any terminal verdict other than `complete`, the runner SHALL **halt**, SHALL perform **no
write-group-level re-dispatch**, and SHALL report the journal in full per the write contract's obligation.
Two independent grounds SHALL be recorded: ambiguity is resolved by re-read and never by retry, and the
halt path's **`notes` append is not idempotent**, so a re-dispatched WRITE 2 would duplicate the line.

**On a WRITE 0 failure other than `unresolved-commit`** the epic SHALL be reported as **not taken** and
`ptp-full` SHALL NOT be invoked. The round SHALL be **consumed**, the counting rule counting epics started.
The run SHALL **halt rather than skip** to the next ready epic, because the transport is a shared resource
so the next epic almost certainly fails identically, and skipping would burn rounds silently and scatter
stranded baselines across several `ready` entries. A `runBaseline` stranded on a `ready` entry SHALL be
described as **inert** — WRITE 0 precedes `ptp-full`, so no work was done — and SHALL be reported as such,
with the statement that the next take overwrites it. It SHALL **not** be treated as a stale entry, SHALL
**not** be gated, and SHALL **not** be flagged, and no stale definition, gate trigger, or flag SHALL be
amended to accommodate it.

**On a WRITE 0 that ends `unresolved-commit`**, per `ptp-backlog-write`'s scoping rule: WRITE 0 **has** a
commit (`status: in-progress`), so this is the one WRITE-0 verdict on which the take may in fact have
landed. The entry's status SHALL be reported as **unknown**, and the report SHALL name **both**
possibilities and assert **neither**. It SHALL NOT state that the entry is `ready`, SHALL NOT describe
the baseline as inert, and SHALL NOT promise that the next take overwrites it — none of which holds on the
`in-progress` branch, where the entry is instead the ordinary stale shape (`in-progress` with its baseline
set) that the runner never takes. The report SHALL direct inspection before any repair or retry. Every
other WRITE-0 rule above is scoped to the five verdicts on which no `status` write can have landed.

`in-progress` with a **null** `runBaseline` SHALL be unreachable from WRITE 0, `status` being dispatched
last and only after `runBaseline` landed — a derivation from the ordering, not an assertion, that holds on
the `unresolved-commit` branch too: an `in-progress` entry there carries its baseline.

**On a WRITE 2 failure other than `unresolved-commit`** the entry SHALL be left `in-progress`, `status`
being the group's last dispatch, and **which** shape results SHALL depend on whether the **body** carrier
write landed. Where it landed, the entry holds a **null** baseline **and the appended `notes` line** — the
residual the write contract accepts, not reconciled, still gated on existing holdings, with every refusal
stating that no diff was possible. Where it did not land, the baseline is **still set and no `notes` line
was appended**, and the entry is an ordinary stale entry with a diff available and no such refusal wording.

**The `notes` line SHALL NOT be reported as an independent variable.** The mapping carries it on the same
body carrier as the baseline clear, so the two land **together**: no report SHALL describe a state in which
the baseline was cleared but the halt line was lost, or the reverse, while the mapping keeps them on one
carrier. Both shapes SHALL be recovered by the inherited
machinery unchanged, the gate firing on the ids WRITE 1 landed first.

**On a WRITE 2 that ends `unresolved-commit`** the entry's status SHALL be reported as **unknown** — the
commit may or may not have landed — and the report SHALL name both possible statuses, SHALL prescribe
**neither** of the two shapes above, and SHALL direct the user to inspect the item before any repair. The
terminal state is still `store-write halt`.

A partial write SHALL never reach `done` **through a half-applied commit**: `status` is the single last
dispatch of its group, so `done` is either fully committed or never written — never partially. This SHALL
be recorded as a check on *recovery never yields `done`* and SHALL add no rule to it. It SHALL NOT be
overstated into a claim that a non-`complete` group cannot have reached `done` at all: under
`unresolved-commit` a fully-applied `done` whose acknowledgement was lost is exactly the unknown case, and
the report SHALL say so rather than assert the entry is not `done`.

#### Scenario: A failed take halts rather than moving on

- **WHEN** WRITE 0's write group returns a non-`complete` verdict
- **THEN** the epic is not taken, `ptp-full` is not invoked, the round is consumed, the run halts, and no
  further ready epic is attempted

#### Scenario: A stranded take baseline is named and explained

- **WHEN** WRITE 0's baseline landed and its commit did not
- **THEN** the report names the stranded `runBaseline` on the `ready` entry, states that it is inert, and
  states that the next take overwrites it

#### Scenario: An unresolved take commit asserts no shape

- **WHEN** WRITE 0's write group ends `unresolved-commit`
- **THEN** the report states the entry's status is unknown, names both possibilities (`ready` with an
  inert baseline, or `in-progress` with its baseline set), asserts neither, and directs inspection before
  any repair or retry

#### Scenario: A failed settle reports which shape resulted

- **WHEN** WRITE 2's write group ends in a non-`complete` verdict other than `unresolved-commit`
- **THEN** the report states the entry is `in-progress` and states whether the body write landed, so
  the user knows whether a diff is available

#### Scenario: An unresolved settle commit asserts no shape

- **WHEN** WRITE 2's write group ends `unresolved-commit`
- **THEN** the report states the entry's status is unknown, names both possibilities, prescribes neither
  residual shape, and directs inspection before any repair

### Requirement: `store-write halt` is a loop-terminal state ranked above `halted`

A store write group returning a non-`complete` verdict SHALL be classified as the loop-terminal state
**`store-write halt`**, parameterized by which write group failed, and SHALL be placed at **rung 0** of the
terminal-state ladder — **above `halted`**.

The ranking SHALL be justified rather than asserted: on a non-converged epic whose WRITE 2 then fails, both
conditions hold, but the `halted` bucket row asserts the entry's status is **`blocked`** and it is not — it
is still `in-progress` — so reporting `halted` would be **false**. `store-write halt`'s report SHALL
therefore **also name the non-convergence** WRITE 2 was recording, so the information is reported under the
honest label rather than lost.

It SHALL be **one** state rather than three, the differences being carried by the report, which SHALL state
per failed write group:

| Failed group | The report SHALL also state |
|---|---|
| **WRITE 0** | the epic was **not taken** and `ptp-full` was **not invoked**; whether a `runBaseline` was stranded on a **`ready`** entry; and that the stranded value is **inert** and the next take overwrites it — **except on `unresolved-commit`**, where the entry's status is **unknown**, both possibilities are named and neither asserted, no inertness and no next-take promise is made, and inspection is directed before any repair |
| **WRITE 1** | the entry is left **`in-progress` with `runBaseline` set**, deliberately, and WRITE 2 was **not dispatched**; **which dispatch failed**, and therefore whether a durable link landed at all; on a failed `attributionWarnings` dispatch, the prefixes it was carrying and the residual; that a resuming `/ptp:backlog-run` cannot take the entry and will report it as un-reconciled, **naming which clause** will do so; and `/ptp:backlog-edit` as the repair |
| **WRITE 2** | the epic's convergence verdict that WRITE 2 was recording; the entry's actual status — or that it is **unknown**, under `unresolved-commit`; **which of the two shapes resulted**, the `notes` line's presence following from that shape rather than being reported as an independent fact; and, for the null-baseline shape, the settling-edit report obligation in full |

This report content SHALL be **additional to** the write contract's journal obligation and SHALL never
replace it. It SHALL belong to `/ptp:backlog-run` alone: `store-write halt` is a **loop**-terminal state
and `/ptp:backlog-continue` classifies none, so that command's failed-write report is its own capability's
and SHALL NOT appear here.

The **remaining-ready count** for this state SHALL be the last successfully validated read, adjusted only
by status changes the journal confirms were **committed** — none from the failed group, `status` being its
last dispatch, but a **prior completed** group's does count — labelled **stale** and never `unavailable`.

#### Scenario: A failed settle on a non-converged epic is not reported as `halted`

- **WHEN** an epic's `/ptp:full` did not converge and its WRITE 2 write group then fails
- **THEN** the terminal state is `store-write halt`, the entry's status is reported as `in-progress`, and
  the report also names the non-convergence WRITE 2 was recording

#### Scenario: The failed group determines the report content

- **WHEN** the terminal state is `store-write halt`
- **THEN** the report identifies which of WRITE 0, WRITE 1, or WRITE 2 failed and carries that group's
  required content

### Requirement: `take-failed` is a fourth backlog-level bucket

An epic whose take write group did not complete SHALL be classified into a fourth backlog-level bucket,
**`take-failed`**, **at most one** per invocation, and
**mutually exclusive with `halted`** — a take failure halts before `ptp-full` runs, so no epic can both
fail its take and fail to converge in one invocation.

Its entry-status cell SHALL be **unchanged by this runner** — normally `ready`; the entry's **actual**
status wherever the take halted on a `status` pre-write-check difference; and **unknown** where the take
ended `unresolved-commit`, in which case the row SHALL name both possibilities and assert neither, the
take's commit being `in-progress` and possibly landed. No nominal value SHALL be printed as fact.

Its need SHALL be justified against the three existing buckets: not **`processed`**, the epic's
`/ptp:full` never having run; not **`halted`**, whose row asserts the entry is `blocked` while this entry
is `ready`; and not **`never-started`**, a write having **been attempted** and possibly landed a
baseline, so "never reached" would be false.

Like `never-started`, a `take-failed` row SHALL have **no per-slice three-bucket output to nest** and SHALL
say so under its own label rather than fabricating buckets.

A **WRITE-1 or WRITE-2** failure SHALL keep the epic in the **`halted`** bucket, with the entry's
**actual** status printed instead of the bucket's nominal `blocked`, and the `halted` bucket's **meaning**
SHALL widen to cover an epic whose post-`ptp-full` write group failed **whether or not its `/ptp:full`
converged**. Such a row SHALL print the convergence verdict, so a converged epic is never hidden behind a
halt label.

#### Scenario: A failed take gets its own bucket

- **WHEN** WRITE 0's write group does not complete
- **THEN** the epic appears in the `take-failed` bucket with entry status `ready`, and no fabricated
  three-bucket per-slice report is shown for it

#### Scenario: A converged epic with a failed settle is not hidden

- **WHEN** an epic's `/ptp:full` converged and its WRITE 2 write group failed
- **THEN** the epic appears in the `halted` bucket with its actual status printed and its convergence
  verdict shown

