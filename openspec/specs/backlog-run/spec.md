# backlog-run Specification

## Purpose
TBD - created by archiving change 0036_04_backlog-run-and-rounds. Update Purpose after archive.

## Requirements

### Requirement: `/ptp:backlog-run` is an unwrapped outer-session command

`/ptp:backlog-run` SHALL run **entirely in the real outer session** and SHALL consume **zero** Agent
nesting levels. It SHALL perform the `count:` parse, the `codex.mode` resolution, the branch guard,
all backlog file IO, the ready-set loop, and the terminal report itself.

It SHALL NOT wrap itself — or any individual backlog epic — in a `ptp-run-at-model` main run, in
either the `claude` or the `codex` direction.

For each epic it SHALL invoke the **`ptp-full` skill inline** — the skill, driven in-session — and
SHALL NOT delegate the epic to a nested agent that "runs the `/ptp:full` command".

*Rationale, not a requirement on `ptp-full`:* that skill's own internal spawning — its per-slice
`ptp-run-at-model` subagents and its `ptp-full-apply` Workflow launch — is unchanged by this
capability and is governed entirely by `ptp-full` itself. It is described here only to explain **why**
the runner must consume no nesting level: those spawns are the one permitted level, and they are
reachable only because the runner took none. This capability imposes no requirement on `ptp-full` and
modifies nothing in it.

The reason SHALL be stated in both `skills/ptp-backlog-run/SKILL.md` and `commands/backlog-run.md`:
`ptp-run-at-model`'s nesting caveat forbids naively wrapping a command whose work spawns a subagent
or a Workflow, and `/ptp:full` does both — so a wrapped runner would make the first epic's Workflow
launch throw.

#### Scenario: The runner drives an epic without spawning

- **WHEN** `/ptp:backlog-run` takes a ready epic
- **THEN** it invokes the `ptp-full` skill inline in its own context, starting no Agent-tool
  subagent, no Workflow, and no `codex exec` run of its own

#### Scenario: The permitted nesting level belongs to `ptp-full`

- **WHEN** the inline `ptp-full` invocation reaches its per-slice planning and its `ptp-full-apply`
  Workflow launch
- **THEN** those spawns are the first and only nesting level, because the runner is at nesting
  level 0

#### Scenario: Wrapping is forbidden, not merely discouraged

- **WHEN** a reader looks for how to run `/ptp:backlog-run` at a deterministic model
- **THEN** both the skill and the command state that the runner is never wrapped in a
  `ptp-run-at-model` main run, and name the Workflow-launch failure that wrapping would cause

### Requirement: Outer-session preconditions run in a fixed order with one branch guard

`/ptp:backlog-run` SHALL run its preconditions in exactly this order, all in the outer session:

1. **Resolve `codex.mode` once** per the `ptp-codex-mode` skill. Under `required`, run `codex --version`;
   if it is missing, **STOP** with the install-or-change-mode message, performing no work and writing
   nothing. Under `auto` or `off`, proceed.

   This up-front resolution is a **fail-fast gate, not a hand-off**. `ptp-full` declares only
   `big-change-id-or-request`, `fast`, and `parallel` as inputs and resolves `codex.mode` **itself**, per
   the same skill, and this capability may not modify `ptp-full`. The runner SHALL therefore **not** claim
   to pass a pre-resolved mode into `ptp-full`. Each epic re-resolves the mode from the same layered
   config, which is idempotent.

   The safety property is unchanged: a `required` mode with no `codex` on PATH aborts **before** the branch
   guard and before any entry is marked `in-progress`, so an environment failure can never mark a real
   backlog entry `blocked`.
2. **Parse and strip `count:`**, then apply the residual-argument refusal.
3. **Resolve the backlog configuration and evaluate the capability preflight verdict.** A verdict that
   permits only reads SHALL **STOP** the runner, whose first act on a taken epic is a write — stating this
   converts a mysterious take failure into a clear precondition STOP — and a verdict reporting the store
   unusable or misconfigured SHALL **STOP** naming the cause and, where applicable, what is missing,
   having written nothing. The verdict SHALL be resolved **once per invocation, never per epic**, the same
   discipline as the branch guard and the `parallel` posture; a store degrading mid-run SHALL surface as a
   write failure or a store-defect halt, never as a re-preflight.
4. **Resolve the `parallel` posture once** — read `parallel.mode` from layered ptp config, accepting **no**
   `parallel:` token of its own, and hold the resulting `on`/`off` value fixed for the whole invocation.
   One resolution per run, never one per epic; this same value is supplied to every inline `ptp-full`
   invocation as that skill's declared `parallel` input. This step aborts nothing, so its position after
   the refusals is immaterial to safety and is fixed here only so that two implementations cannot order it
   differently.
5. **Run the `ptp-branch-guard` preamble exactly once**, for the whole run, per that skill. Every epic in
   the invocation runs on that one feature branch. The runner SHALL NOT re-run the guard per epic and SHALL
   NOT cut a branch per epic.

**All three aborting preconditions — steps 1, 2, and 3 — SHALL precede the branch guard**, so no invalid
invocation and no unusable store causes a branch to be cut. Every artifact that counts the aborting
preconditions SHALL count **three**.

The placement of step 3 SHALL be recorded as derived: pure-argument refusals cost nothing and must precede
any act that touches the outside world, and the preflight is the first such act.

#### Scenario: A missing required Codex never touches the backlog store

- **WHEN** `codex.mode` resolves to `required` and `codex --version` fails
- **THEN** the command STOPs before the branch guard, marks no entry `in-progress`, and writes nothing to
  the backlog store

#### Scenario: An unusable store aborts before a branch is cut

- **WHEN** the capability preflight reports the store unusable, misconfigured, or read-only
- **THEN** the command STOPs before the branch guard, naming the cause, having written nothing

#### Scenario: One guard for the whole run

- **WHEN** an invocation processes several epics
- **THEN** the branch guard ran exactly once, before the first epic, and every epic landed on that same
  feature branch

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

### Requirement: Ready-set computation and ordering are consumed from `ptp-backlog`, never redefined

The runner SHALL compute the ready set and its order using the definition **owned by the
`ptp-backlog` skill** — the `backlog` capability requirement *"The ready set and its deterministic
order are defined once over the produced document"*, which obliges any backlog runner to **reference**
that definition rather than restate it.

`skills/ptp-backlog-run/SKILL.md` and `commands/backlog-run.md` SHALL therefore carry **no**
independent readiness rule, ordering rule, or determinism claim of their own. Each SHALL cite
`ptp-backlog` as the owner and send the reader there — the same by-reference discipline the `count:`
grammar uses toward `ptp-run-at-model`. Two owners of one rule is exactly the enumeration drift this
repo forbids, and it would let `/ptp:backlog` and `/ptp:backlog-run` drift into disagreeing about
which epics are ready.

The runner SHALL add no ordering semantics on top of that definition and SHALL introduce no
additional sort. It SHALL carry **no antichain reading note**: that note existed to tell an
implementer that a topological ordering constrained nothing *within* a ready set, and `ptp-backlog`'s
definition performs no topological pass at all, so the note now explains a mechanism that does not
exist.

No artifact of this capability SHALL name **ascending numeric backlog-id order**, **`BK-NNNN`**, or an
allocated identifier when describing what the runner consumes; where it must characterize the order at
all it SHALL do so by citing `ptp-backlog`'s canonical order rather than by naming a key.

What this capability owns is only what is genuinely the runner's: the `count:` token, the
recompute-after-every-epic loop, the per-epic inline `ptp-full` invocation, the halt gate, the status
write-back, the terminal-state classification, and the terminal report.

#### Scenario: The runner cites the ready-set rule instead of restating it

- **WHEN** a reader looks up how the runner decides which backlog epics are ready and in what order
- **THEN** `skills/ptp-backlog-run/SKILL.md` points at the `ptp-backlog` skill's ready-set and
  ordering definition, and contains no readiness rule or ordering rule of its own

#### Scenario: The runner and the read-only view can never disagree

- **WHEN** `/ptp:backlog` and `/ptp:backlog-run` are run over one document produced by a single read
- **THEN** both compute the identical ready set in the identical order, because both read the single
  definition `ptp-backlog` owns

#### Scenario: No antichain note, no extra sort, and no named ordering key are carried

- **WHEN** an implementer orders a computed ready set
- **THEN** `ptp-backlog`'s canonical order alone determines it, no additional sort is introduced, no
  antichain reading note appears in the skill, and no artifact of this capability names an
  ascending-numeric-id order

### Requirement: The ready set is recomputed after every epic

The runner SHALL **re-read and re-validate** the backlog store and **recompute** the ready set and order
**before every iteration** of the loop — not once up front. The runner SHALL NOT carry an in-memory model
of the backlog across iterations.

Recomputation is load-bearing for two reasons that survive independently of any ordering rule: the entry
just settled must leave the ready set, and a **mid-run hand edit on a shared board** — a card dragged, a
card added — must be picked up. **No caching SHALL be introduced**: a mid-run hand edit is *more* likely on
a board, where adding or moving a card is one click, than in a file, which is precisely what re-reading
exists to catch.

A validation defect found on a mid-run re-read SHALL halt the run and report every epic processed so far.

**Cost SHALL be reported, not capped.** Each recomputation is a full read through the read path, so the
terminal report SHALL state the number of store reads performed. No ceiling refusal SHALL be added.

**The detection guarantee SHALL be scoped to edits present at the mandated re-read, and the window SHALL
be stated at its true width.** The IO model has no locking, so an edit arriving after an iteration's
re-read and before the runner's next write is not guaranteed to be detected. Re-reading every iteration
shrinks that window to **a single iteration plus the duration of a write group** — a group being many
round trips rather than one write — and the pre-write check narrows it further for the merge-written
collections and `status` while **closing it for nothing**. No artifact SHALL claim that every mid-run hand
edit is caught, and none SHALL state the window as a single iteration alone.

**A withheld ready set SHALL NOT be reported as an empty one, and the refusal SHALL be conditional on what
the preflight record establishes rather than on a standing property of the backlog.** Archive reachability
being a property of the **resolved transport**, under a transport that returns archived items as complete
entries the ready set SHALL NOT be withheld on that ground and this refusal SHALL NOT fire at all; under a
transport that cannot, the refusal SHALL fire at the top of the run's **first** recomputation, SHALL
therefore be the run's terminal state, and SHALL say so — that the ready set is withheld for the whole
invocation rather than for this iteration, and what would lift it. Neither wording SHALL be classified as
the empty-recomputed-ready-set terminal state, and neither SHALL be reported as clean exhaustion, a
backlog that was never fully readable not being an exhausted one. No artifact SHALL cite a specific
earlier change as the standing source of the withholding.

#### Scenario: A mid-run hand edit is caught

- **WHEN** the store is hand-edited into a defect between epics and the edit is present at the next
  iteration's mandated re-read
- **THEN** the next recomputation's re-validation halts the run and reports the epics already processed

#### Scenario: A transport that reaches archived items lets the run start

- **WHEN** the preflight record establishes archive reachability and the recomputed read produces a ready
  set
- **THEN** the runner takes the first entry of that set and no archive-related refusal is issued

#### Scenario: A transport that cannot reach archived items halts the run at its first recomputation

- **WHEN** the preflight record does not establish archive reachability
- **THEN** the runner refuses at the top of its first recomputation, names archived unreachability and
  what would lift it, states that the withholding covers the whole invocation, and does not report the
  backlog as exhausted

#### Scenario: The report states the read cost

- **WHEN** an invocation processes several epics
- **THEN** the terminal report states the number of store reads performed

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
   state is **`halted`**. The round cap and the ready set are not consulted, so a `count:1` invocation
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

### Requirement: The pre-run blast-radius announcement

Before the first epic runs, and after the ready set is computed, `/ptp:backlog-run` SHALL emit an
announcement stating:

1. the effective round cap and its source (the default, or the `count:` token),
2. the feature branch every epic will land on,
3. the projected epic list — the currently-ready epics in order, up to the cap — explicitly labelled a
   **projection**, because recomputation may change what is ready,
4. that all of this **code** lands on that **one** branch, **uncommitted and unarchived**, and that the
   command never commits, pushes, merges, archives, or deploys,
5. what the user must do afterwards: review the branch, run `/ptp:archive <id>` per fully-processed slice,
   and ship manually,
6. that **backlog status writes are not covered by item 4**: they land on a **shared board, immediately,
   outside git, visible to the whole team**, and are **not undone by discarding the feature branch** — and
   that where an entry's card is **backed by a real issue or pull request**, a backlog write to a
   **body-carried field** also edits **that issue's or pull request's own body**, a repository artifact
   outside the board.

Item 6 SHALL be stated because item 4 is true of the **code** and false of the **backlog**, and leaving the
difference unstated would let a user believe a discarded branch undoes the run entirely.

Item 6's **issue-or-pull-request clause** SHALL be stated for the same reason at one remove: every one of
the runner's three write points dispatches body-carried fields — `runBaseline` at the take,
`changeEpics` and `attributionWarnings` at WRITE 1, the `runBaseline` clear and any `notes` line at
WRITE 2 — so on such an entry the run edits a repository artifact the board view does not show, and
discarding the feature branch does not undo that either. The clause SHALL name the artifact edited (the
issue's or pull request's own body) rather than only asserting that the write "leaves the board".

The announcement SHALL NOT describe such an entry as unwritable, un-takeable, refused, or in any way
excluded from the run: after the write path carries body-carried fields on all three content types, an
issue- or pull-request-backed entry is taken and run exactly like any other, and the clause exists to
disclose a **consequence**, not a **limitation**.

The announcement is an **announcement, not a confirmation gate**: the run proceeds without waiting for user
input, because the scope is already bounded twice — by the round cap and by the store's own ready set.
The issue-or-pull-request clause SHALL NOT be escalated into a gate, a prompt, or a per-entry
confirmation.

#### Scenario: The board consequence is announced before it happens

- **WHEN** an invocation is about to process five epics
- **THEN** the announcement names the branch, states that five epics of uncommitted and unarchived code
  will land on it, and states that the backlog status writes land immediately on a shared board and are not
  undone by discarding the branch

#### Scenario: An issue-backed entry's out-of-board edit is disclosed rather than refused

- **WHEN** the projected epic list contains an entry whose card is backed by a real issue
- **THEN** the announcement states that the run's body-carried writes for that entry also edit that
  issue's own body outside the board, the run proceeds without a confirmation gate, and no artifact
  describes the entry as unwritable or its take as refused for its content type

#### Scenario: The announcement still has six items and adds no gate

- **WHEN** the announcement is compared against this requirement
- **THEN** it carries the same six items in the same order, the sixth carrying both the shared-board
  consequence and the issue-or-pull-request clause, and the run starts without waiting for user input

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

### Requirement: Change-id attribution is report-authoritative and diff-corroborated

The ids recorded in `changeEpics` SHALL come from `/ptp:full`'s in-session terminal report, which is
**authoritative**. A before/after folder diff of `openspec/changes/` — `runBaseline` compared against
a post-run snapshot — SHALL be used as a **corroborating cross-check only**, never as an authority,
because forbidding fan-out prevents *this* run minting ids concurrently but cannot prevent a separate
session doing so.

**Two report conditions SHALL be distinguished, because they resolve differently.** Both are
non-convergence, but they are not the same evidence situation:

- **absent entirely** — `/ptp:full` produced **no** terminal report at all; there is nothing to read.
  The diff is the only evidence available.
- **empty** — a terminal report exists and was read, but it names **no** slices and therefore no change
  ids. Evidence exists and says nothing was produced; it is *not* an absence of evidence.

An **empty** report SHALL be resolved exactly as a report that is present and names no ids — it
contributes **no** `changeEpics` id, and every diff prefix is persisted to `attributionWarnings` — and
SHALL **not** be resolved as "absent entirely". As everywhere in this requirement, that describes
**this attempt's contribution**, not the final array: under the WRITE 1 merge rule a re-taken entry
keeps whatever ids it already held. Collapsing the two would let a report that positively
named nothing silently mint `changeEpics` links, which is the opposite of what it reported.

Resolution rules:

- Ids the report names SHALL be recorded with attribution `terminal-report`.
- A diff prefix the report did **not** explain SHALL be persisted to `attributionWarnings`, naming the
  unexplained prefix, and SHALL **never** be unioned into `changeEpics` — a union could absorb another
  session's change id and permanently mislink it.
- When the report is **absent entirely**, the diff is the only evidence available: its prefixes SHALL
  be recorded in `changeEpics` with attribution `folder-diff-unconfirmed`, and the entry SHALL be
  flagged attribution-unconfirmed in the terminal report. Routing them to `attributionWarnings`
  instead would orphan the link.
- A report-named id that does not appear in the diff SHALL **not** produce a warning; warnings
  describe unexplained diff prefixes only.
- When the diff is **empty**, it contributes nothing in either direction: no
  `folder-diff-unconfirmed` id and no `attributionWarnings` prefix. An **absent** report SHALL still
  flag the entry attribution-unconfirmed even then, because what the flag records is that no report
  was produced — the flag is keyed on the missing evidence, never on the diff's content.
- These rules describe the ids **this attempt** resolves. Where a merge meets an id the entry already
  held, the WRITE 1 merge rule governs: the stored attribution stands, except that a
  `folder-diff-unconfirmed` id this attempt's report names is raised to `terminal-report`, and
  `user-confirmed-reconciliation` is never overwritten.
- Ids SHALL be unique within `changeEpics`, per `0036_01`'s schema.

`attributionWarnings` SHALL be **persisted, not merely printed** — a print-only warning would be lost
when the run ends, and with `runBaseline` cleared nothing could reconstruct it.

#### Scenario: The ordinary path records report-named ids as authoritative

- **WHEN** `/ptp:full`'s terminal report names change epics `0041` and `0042` and the folder diff finds
  exactly those two prefixes
- **THEN** both are recorded in `changeEpics` with attribution `terminal-report`, and
  `attributionWarnings` is empty

#### Scenario: A report-named id absent from the diff is not a warning

- **WHEN** `/ptp:full`'s report names change epic `0041` but the folder diff does not contain `0041`
- **THEN** `0041` is still recorded in `changeEpics` as `terminal-report` and **no**
  `attributionWarnings` entry is produced — warnings describe unexplained *diff* prefixes only, never
  unexplained report ids

#### Scenario: An unexplained folder is warned about, not absorbed

- **WHEN** the folder diff finds prefix `0043` that `/ptp:full`'s report did not name
- **THEN** `0043` is persisted to `attributionWarnings` and does not appear in `changeEpics`

#### Scenario: An absent report makes the diff the record

- **WHEN** `/ptp:full` returns no terminal report but the diff finds new prefixes
- **THEN** those prefixes are recorded in `changeEpics` as `folder-diff-unconfirmed` and the entry is
  flagged attribution-unconfirmed in the run's report

### Requirement: Non-convergence halts the whole run

The convergence decision SHALL be mechanical, never a judgment call, and the **gate it reads depends on the resolved `phase`**. Under **`phase:full`** (the default) the epic runs `/ptp:full`:

- **converged** — **every** slice of the epic's `/ptp:full` landed in `ptp-full-apply`'s `processed`
  bucket;
- **not converged** — anything else: any slice in `applied (review pending)`, any slice in
  `never-started`, a plan-convergence STOP that never entered the apply phase, or an empty, absent, or
  mixed report.

Under **`phase:plan`** the epic runs the **`/ptp:full-plan` flow (Phase A only, owned by `ptp-full`)** inline in place of `/ptp:full`: converged means every slice reached `/ptp:full-plan`'s plan-and-dual-review convergence gate; not converged is any slice whose plan-review did not converge, a slice whose `NEEDS SPLIT` Phase A's automatic re-cut left standing because its lineage stopped, or an empty, absent, or mixed plan report. `NEEDS SPLIT` SHALL introduce **no** new loop-terminal state and **no** new bucket.

The slice-to-epic collapse SHALL be **all-or-nothing**. A non-converged epic SHALL **halt the whole run**:
no further epic is taken, no ready set is recomputed, and the terminal report is emitted. Applying the next
epic on top of unreviewed code, or planning the next on top of a non-converged plan, is the hazard this gate exists to prevent.

Where the epic converged, WRITE 2's converged branch SHALL land the status defined for the resolved phase by *A converged epic lands on `in-review` and the runner writes `done` nowhere* — `in-review` under `phase:full`, `planned` under `phase:plan`. This requirement's `blocked` clauses govern the non-converged branch in **both** phases.

**The epic SHALL be marked `blocked` exactly when WRITE 2's write group completes.** Where that group ends
in a verdict that is neither `complete` nor `unresolved-commit`, the entry is left `in-progress` and the
invocation classifies as **`store-write halt`**
instead — the halt itself, the convergence decision, and the all-or-nothing collapse being unchanged. Where
that group ends **`unresolved-commit`**, the invocation likewise classifies as `store-write halt` but the
entry's status SHALL be reported as **unknown**: the `blocked` commit may or may not have landed, and no
artifact SHALL assert either. No
artifact SHALL state unconditionally that a non-converged epic is marked `blocked`.

#### Scenario: A partially-reviewed epic halts the run

- **WHEN** an epic's `/ptp:full` leaves one slice in `applied (review pending)` while the rest are
  `processed` and WRITE 2's group completes
- **THEN** the epic is marked `blocked`, its change ids are still recorded, the run halts, and no later
  epic is started

#### Scenario: A non-converged plan halts the run under phase:plan

- **WHEN** under `phase:plan` a slice's plan-review does not converge, or a slice's `NEEDS SPLIT` is left standing after its re-cut lineage stops, and WRITE 2's group completes
- **THEN** the epic is marked `blocked`, the run halts, and no new loop-terminal state or bucket is introduced

#### Scenario: A non-converged epic whose settle fails is not marked blocked

- **WHEN** an epic does not converge and WRITE 2's write group ends in a verdict that is neither `complete`
  nor `unresolved-commit`
- **THEN** the entry is still `in-progress`, the terminal state is `store-write halt`, and the report names
  the non-convergence WRITE 2 was recording

#### Scenario: A non-converged epic whose settle is unresolved asserts no status

- **WHEN** an epic does not converge and WRITE 2's write group ends `unresolved-commit`
- **THEN** the terminal state is `store-write halt`, the report names the non-convergence WRITE 2 was
  recording, and the entry's status is reported as unknown with both possibilities named and neither
  asserted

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

### Requirement: Fan-out across backlog epics is forbidden; per-epic fan-out is unchanged

`/ptp:backlog-run` SHALL process backlog epics strictly **one at a time** and SHALL NOT fan out across
them. `ptp-parallel-fanout`'s first safety condition — provably disjoint write sets — fails
structurally here, because backlog epics write shared source: two epics running concurrently would
both edit the repository's skills, commands, and specs with no way to establish disjointness in
advance. That ground SHALL be stated as sufficient on its own, and the prohibition SHALL NOT be
justified by dependency edges between backlog epics, there being none.

This prohibition SHALL apply at the **backlog-epic level only**. `/ptp:full`'s own Phase-A per-slice
fan-out **inside** a single epic is unchanged and remains governed by `parallel.mode`; the runner
SHALL resolve `parallel.mode` from layered config and pass the resulting posture into each `ptp-full`
invocation, so per-epic behavior matches a hand-typed `/ptp:full`.

`skills/ptp-parallel-fanout/SKILL.md` SHALL NOT be modified by this capability — it is referenced
only.

#### Scenario: Two epics never overlap

- **WHEN** two epics are both ready
- **THEN** the second is not started until the first has reached WRITE 2

#### Scenario: The prohibition rests on shared writes alone

- **WHEN** a reader looks up why epic-level fan-out is forbidden
- **THEN** the stated reason is the shared write set, and no dependency relationship between backlog
  epics is cited

#### Scenario: A `/ptp:full` run inside one epic still honors `parallel.mode`

- **WHEN** `parallel.mode` is `on` and an epic's `/ptp:full` reaches its Phase-A per-slice planning
- **THEN** that fan-out proceeds exactly as a hand-typed `/ptp:full` would, unaffected by the
  epic-level prohibition

### Requirement: The v2 inter-epic seam is named as a documentation-only extension point

`skills/ptp-backlog-run/SKILL.md` SHALL name the **inter-epic hook** as a reserved v2 extension point,
located at the loop's per-epic boundary — **after WRITE 2 completes and before the next
recomputation** — and SHALL name `/ptp:archive-and-deploy` as the intended v2 filler.

The seam SHALL be **documentation-only**. v1 SHALL ship no hook mechanism, no registration point, no
configuration key, and no behavior whatsoever at that boundary. The sole v1 obligation the seam
creates is that the per-epic boundary remains a real boundary: WRITE 2 completes and `runBaseline` is
cleared before the next recomputation begins.

The skill SHALL also record **branch-per-epic as explicitly rejected**, stating the reason:
`ptp-branch-prep` stashes the working tree and switches to the base branch, which would strand the
previous epic's uncommitted work in a stash.

#### Scenario: A future implementer finds the seam and the rejected alternative

- **WHEN** a reader asks where per-epic shipping would attach
- **THEN** the skill names the boundary after WRITE 2 and before the next recomputation, names
  `/ptp:archive-and-deploy` as the intended filler, states that v1 ships no hook, and records the
  branch-per-epic stash hazard as the reason that alternative was rejected

### Requirement: The runner's three write points are dispatched through the ordered write sequence

Each of `/ptp:backlog-run`'s three durable writes SHALL be dispatched as **one write group** — one
pre-dispatch snapshot, one journal, one ordered sequence, at most one commit — with its field-level
decisions unchanged, mapped as:

| Write point | Payload stage | Commit stage |
|---|---|---|
| **WRITE 0** — take the epic | `runBaseline` (set) | `status: in-progress` |
| **WRITE 1** — record the link | `changeEpics`, `attributionWarnings` | **none — WRITE 1 writes no `status`** |
| **WRITE 2** — settle the run | `runBaseline` (field-value clear), and on the halt path the appended `notes` line | `status: done` \| `blocked` |

The sequence's creation stages — item creation and the `id` write — SHALL NOT be reached by any of the
three, every one editing an entry that already exists. Each write point SHALL touch **exactly one entry**,
so the sequence's cross-entry ordering clause is never exercised and the backstop refusal against a
multi-entry `status` write is trivially satisfied.

The schema's canonical field order already **orders the planned row for `changeEpics` before the one for
`attributionWarnings`**, and that SHALL be recorded as **confirming** the inherited order rather than as
an exception to it. **It SHALL NOT be stated as dispatching one before the other**: under the field
mapping as `0042_03` landed it both ride the item body, so canonical order orders **rows within one
dispatch** and the two land together. The confirmation is therefore **conditional** — it is the order that
would be right **if** the two were ever placed on separate carriers, in which case a landed `changeEpics`
without its `attributionWarnings` leaves the durable backlog↔change link intact and the entry **gated**,
the reconciliation gate keying on *any* `changeEpics` id whatever its attribution, whereas the reverse
would orphan real change folders from the entry that produced them. No second field-order rule SHALL be
introduced, and no artifact SHALL present that split as a live outcome while the mapping keeps the two on
one carrier.

WRITE 2's `runBaseline` clear SHALL be a **payload** write preceding the commit. WRITE 2 SHALL remain the
**only** runner-side `runBaseline` clear, and the inherited *every settling edit clears `runBaseline`*
enumeration SHALL remain **complete**: the clear happens in the same write **group**, merely not in the
same **dispatch**. The halt path's `notes` append SHALL be an outright-set scalar carrying no pre-write
check.

#### Scenario: The take sets the baseline before it commits

- **WHEN** the runner takes a ready epic
- **THEN** `runBaseline` is dispatched as a payload write and `status: in-progress` is dispatched last, as
  the group's only commit

#### Scenario: The link record plans no commit

- **WHEN** WRITE 1 runs
- **THEN** its journal contains `changeEpics` and `attributionWarnings` and no `status` row at all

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

### Requirement: A partial WRITE 1 halts before WRITE 2 and leaves the entry exactly as it is

When WRITE 1's terminal verdict is not `complete`, the runner SHALL **HALT** and SHALL **NOT** dispatch
WRITE 2. WRITE 1 dispatches no `status` write, so the runner **commits no transition** and the entry is
left at the status its snapshot observed — `in-progress` — with `runBaseline` **still set**.

**That SHALL be phrased as what the operation knows, exactly as every other failed-group report in this
slice is.** WRITE 1 plans no `status` row, so no pre-write check reads `status` at this write point and the
check is in any case a detector and not a lock: the runner SHALL state that **it** committed no transition
and that the snapshot observed `in-progress`, and SHALL NOT assert that the entry is **certainly** still
`in-progress`, a concurrent hand edit being able to have moved the card. Where the halt was itself a
`status`-adjacent pre-write-check difference on any planned row, the **actual** observed value SHALL be
printed.

The reason SHALL be recorded: that state **is** the stale-entry definition, so the entire inherited
recovery contract applies with **no new machinery**. WRITE 1 has **no commit stage** — `status`
deliberately stays `in-progress` — so the status-commit invariant has nothing to defend at this write
point, which is what makes this the one genuinely new crash shape.

**Under the field mapping as `0042_03` landed it, WRITE 1 is ONE carrier write.** `changeEpics` and
`attributionWarnings` share the item body, so they land together or not at all: WRITE 1's journal carries
two rows and one dispatch, and the two-case split below is **unreachable through that carrier**. It SHALL
be stated as **conditional** — the rule that applies if the two are ever separately dispatchable — and no
report SHALL present the lost-warning residual as a live outcome while the mapping keeps them together.

**Where they are separately dispatchable, which dispatch failed SHALL decide what the report says**, and
the two cases SHALL NOT be conflated:

- **`changeEpics` (the first dispatch) failed** — the entry holds no id and no warning from this attempt.
  There is **no residual**: nothing was skipped, because no warning was ever recorded, and reconciliation
  recovers every diff prefix as it does for any stale entry. The report SHALL state that **no durable link
  landed this attempt** and SHALL NOT report a lost-warning residual.
- **`attributionWarnings` failed after `changeEpics` landed** — the entry holds the durable link without
  its warnings. Reconciliation **skips** a recovered prefix already present in `attributionWarnings`, so
  with that write lost the skip does not happen and the prefix is appended to `changeEpics` as
  `folder-diff-unconfirmed`: **a lost warning reappears later as a provisional claim** rather than as a
  warning. It SHALL be stated as a residual, not as an acceptable equivalence; the mitigation SHALL be
  named — the id is provisional and `disown` drops exactly the provisional ids — and the halt report SHALL
  name the prefixes the failed warning write was carrying.

The halt SHALL be reported rather than left to be discovered: leaving the baseline set means the entry
presents exactly as a healthy in-flight run does, and **no sentence SHALL assert that the store can tell**
the two apart. The halting invocation's report SHALL name the shape it is deliberately leaving and **which
clause** will surface it to a resuming invocation.

#### Scenario: A partial link record leaves a recoverable stale entry

- **WHEN** WRITE 1's write group does not complete
- **THEN** WRITE 2 is not dispatched, the entry is left `in-progress` with `runBaseline` set, and the
  report names that shape and the clause that will surface it

#### Scenario: A shared carrier makes the two cases one

- **WHEN** the field mapping carries `changeEpics` and `attributionWarnings` on the same body carrier and
  WRITE 1's carrier write fails
- **THEN** both rows share that outcome, the report states that no durable link landed this attempt, and no
  lost-warning residual is reported

#### Scenario: A lost warning is named as a residual

- **WHEN** the two are separately dispatchable, `changeEpics` landed, and the `attributionWarnings`
  dispatch did not
- **THEN** the report names the prefixes that write was carrying and states that they will later reappear
  as `folder-diff-unconfirmed` ids which `disown` would drop

#### Scenario: A lost link is not reported as a residual

- **WHEN** the `changeEpics` dispatch itself failed
- **THEN** the report states that no durable link landed this attempt and reports no lost-warning residual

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

### Requirement: Every terminal report names entries left `in-progress` that the invocation did not take

On **every** terminal state, `/ptp:backlog-run`'s terminal report SHALL name any entry left `in-progress`
that the invocation did not take, as **un-reconciled**, pointing at `/ptp:backlog-edit`, and SHALL
**distinguish the baseline-set shape from the null-baseline shape** rather than collapsing them, only the
former having a diff available.

The need SHALL be recorded: the pre-existing report clauses fire only when the lingering entry **blocks**
the remaining work or **is** the remaining work, and the bucket contract places a pre-existing
`in-progress` entry **outside** the buckets — so a resuming run with unrelated ready epics that exits on
**rounds exhausted** would otherwise reach none of them.

This SHALL be a **report obligation and nothing else**: it SHALL add no field, no state, no bucket, no
disposition, no gate trigger, and no ready-set rule. The wording SHALL keep the inherited conditional
register and SHALL NOT assert that a crash occurred.

#### Scenario: A lingering entry is named even on a clean rounds-exhausted exit

- **WHEN** a run works unrelated ready epics, consumes its round cap, and a previously-halted entry is
  still `in-progress`
- **THEN** the terminal report names that entry as un-reconciled and points at `/ptp:backlog-edit`

#### Scenario: The two lingering shapes are distinguished

- **WHEN** the report names a lingering `in-progress` entry
- **THEN** it states whether the entry's `runBaseline` is set or null, so the user knows whether a
  reconciliation diff is available

### Requirement: Fan-out across backlog epics is additionally forbidden by the shared store

`/ptp:backlog-run` SHALL NOT fan out across backlog epics, and the prohibition SHALL carry a **second,
independent ground** alongside the shared-source one: every concurrent epic would write **the same board**,
with no locking and with the pre-write check explicitly not a lock.

The prohibition SHALL be unchanged in scope. It SHALL apply at the **backlog-epic level only**, and no
artifact SHALL misread "no fan-out" as disabling `parallel.mode` **inside** one epic, which the runner
resolves once and passes into each `ptp-full` invocation unchanged.

#### Scenario: The shared store is a ground of its own

- **WHEN** a reader asks why backlog epics cannot run concurrently
- **THEN** both grounds are stated — shared source, and the shared board written with no locking — and
  per-epic `parallel.mode` is confirmed unaffected

### Requirement: A converged epic lands on `in-review` and the runner writes `done` nowhere

WRITE 2's **converged** branch SHALL commit, and clear `runBaseline`, the status the resolved `phase`
selects: `status: in-review` under `phase:full` (superseding the `done` branch), or `status: planned`
under `phase:plan` via the `in-progress` → `planned` row `0079_01_backlog-planned-status` added. WRITE 2's **non-converged** branch SHALL be unchanged:
`status: blocked`, the terminal-state line appended to `notes`, `runBaseline` cleared, and the run
halted. In both branches the `runBaseline` clear SHALL remain a payload write dispatched **before** the
`status` commit, and every other rule of the write protocol — the two-write split, the merge semantics
of WRITE 1, the append-never-replace rule for `notes`, and the conditional wording of the
lingering-baseline invariant — SHALL be untouched.

The runner's transition scope SHALL therefore be exactly `ready` → `in-progress` (WRITE 0),
`in-progress` → `in-review` (converged, `phase:full`), `in-progress` → `planned` (converged,
`phase:plan`), and `in-progress` → `blocked` (WRITE 2, not
converged). The runner SHALL write `done` **nowhere at all**; `done` is reachable only through the
transition table's guarded rows whose performer is `/ptp:backlog-continue`.

The never-yields-`done` check SHALL be restated in its stronger form and SHALL remain a **check**, not
a new rule: this runner writes `done` nowhere, so no write of its — partial or complete — can reach it.
The narrower prior form (a partial write can never reach `done` because `status` is the single last
dispatch of its group) SHALL be recorded as **subsumed**, and the mechanism it named SHALL be stated to
govern `in-review` and `planned`: each is WRITE 2's **commit**, so it is either fully committed or
never written, and a partial write can no more produce it than it could produce `done`.

The runner SHALL continue to cite the transition table rather than restate it, and SHALL introduce no
transition rule of its own.

#### Scenario: Convergence commits `in-review`

- **WHEN** an epic's `/ptp:full` lands every slice in `ptp-full-apply`'s `processed` bucket
- **THEN** WRITE 2's group clears `runBaseline` as a payload write and commits `status: in-review`, and
  the run continues to the next iteration

#### Scenario: Plan-convergence commits `planned` under phase:plan

- **WHEN** under `phase:plan` an epic's `/ptp:full-plan` reaches plan-and-dual-review convergence for every slice
- **THEN** WRITE 2's group clears `runBaseline` and commits `status: planned` via `in-progress` → `planned`, no code having been applied, and the run continues

#### Scenario: Non-convergence is unchanged

- **WHEN** an epic's `/ptp:full` leaves a slice in `applied (review pending)`
- **THEN** WRITE 2's group appends the terminal-state line to `notes`, clears `runBaseline`, commits
  `status: blocked`, and halts the whole run

#### Scenario: A partial WRITE 2 cannot produce `in-review`

- **WHEN** WRITE 2's body write lands but its `status` commit does not
- **THEN** the entry is still `in-progress`, `in-review` (or `planned` under `phase:plan`) having been the group's single last dispatch,
  and no `done` value is reachable by this runner on any path

### Requirement: The terminal report names `in-review` as the resting state of every processed epic

The four backlog-level buckets SHALL be unchanged in name, meaning, and count. The `processed` bucket's **entry status** SHALL be `in-review` (never `done`) under `phase:full` and `planned` under `phase:plan`. The `halted`, `take-failed`, and `never-started` rows SHALL be unchanged. The report SHALL name the **phase in effect** (a report sentence, not a tenth field; the required-field list stays **nine**).

The report SHALL state that **`processed` means the runner finished with the epic, not that the epic is finished** — its entry is `in-review` under `phase:full` or `planned` under `phase:plan`, and `/ptp:backlog-continue` settles it.

**The nested "stopped at plan convergence — the apply phase was never entered" shape SHALL be labelled by phase-and-outcome, not by the shape alone.** It is a **halt** under `phase:full` (a failure); but under `phase:plan` a plan-converged epic is `processed`/`planned` with its nested `/ptp:full-plan` report labelled a **deliberate** stop, while a plan that did not converge is `halted`/`blocked` labelled "failed to converge".

Entries already `in-review` before the invocation began SHALL sit **outside** the four buckets, and under `phase:plan` entries already `planned` SHALL likewise sit outside them, alongside those already `done`,
`cancelled`, or `blocked`: the invocation neither processed them nor could have reached them.

The restatement that nothing was committed and nothing was archived SHALL additionally state that every
epic in `processed` is therefore `in-review` (under `phase:full`) or `planned` (under `phase:plan`) rather than `done`, awaiting `/ptp:backlog-continue`. The
next-step pointers SHALL gain `/ptp:backlog-continue` as the way to settle a processed epic, alongside the existing pointers to `/ptp:backlog`, `/ptp:backlog-edit <id>`, and a re-run of
`/ptp:backlog-run`.

#### Scenario: A fully successful run reports every epic as `in-review`

- **WHEN** a three-round `phase:full` run converges all three epics
- **THEN** all three appear in `processed` with entry status `in-review`, the report restates that
  nothing was committed or archived, and it points at `/ptp:backlog-continue` as the settling command

#### Scenario: A fully successful phase:plan run reports every epic as `planned`

- **WHEN** a three-round `phase:plan` run reaches plan-convergence for all three epics
- **THEN** all three appear in `processed` with entry status `planned`, and the report names the phase in effect and labels each nested report a deliberate stop, not a failure

#### Scenario: A pre-existing `in-review` entry is outside the buckets

- **WHEN** a run begins with one entry already `in-review` (or, under `phase:plan`, already `planned`) from an earlier invocation
- **THEN** that entry appears in none of the four buckets, and the report does not classify it as
  `never-started`

### Requirement: The runner's three write points name their transport dispatches

Each of the runner's three write points SHALL be stated in terms of the transport dispatches it produces,
so that a reader can tell which call carries which carrier without re-deriving the mapping.

**WRITE 0** — the take — SHALL be a body dispatch carrying the `runBaseline` set, followed by the
field-value commit writing `in-progress`. **WRITE 1** — the link record — SHALL be a body dispatch alone,
carrying `changeEpics` and `attributionWarnings`, with **no commit stage**. **WRITE 2** — the settle —
SHALL be a body dispatch carrying the `runBaseline` clear and, on the halt path, the appended `notes` line,
followed by the field-value commit writing `in-review` or `blocked`.

Every body dispatch of the three SHALL be the **joint title/body dispatch** the write contract defines, and
SHALL therefore send the title composed from the fresh read alongside the body even where the runner plans
no title row. The runner SHALL NOT be described as writing the body alone.

The **two-writes-after-the-take** accounting, the prohibition on coalescing WRITE 1 into WRITE 2, the
per-write-group verdicts, the `store-write halt` terminal state and the four backlog-level buckets SHALL
all be **unchanged**.

#### Scenario: The take is one body dispatch and one commit

- **WHEN** the runner takes a ready epic
- **THEN** WRITE 0 dispatches the joint title/body write carrying the `runBaseline` set and then the
  field-value commit writing `in-progress`, and the journal records the two dispatches distinctly

#### Scenario: WRITE 1 has no commit stage on this transport either

- **WHEN** the runner records an epic's change ids
- **THEN** WRITE 1 is a single joint title/body dispatch with no field-value call, and no `status` write is
  planned for that group

### Requirement: An epic reaches `in-review` only through every slice's converged review

The epic-level `in-review` status SHALL be reachable **only** through a chain in which every one of
the epic's slices reached a converged code review. The chain SHALL be, in order:

1. each slice's review returns `terminalState: "BOTH_PHASES_DONE"` at `ptp-full-apply`'s per-slice
   convergence gate (owned by the `full-apply-review-target` capability, **cited here and restated
   nowhere**);
2. no slice halts, so `ptp-full-apply` places **every** slice in its `processed` bucket;
3. the runner's slice-to-epic collapse — already specified as **all-or-nothing** — classifies the epic
   as `processed`;
4. WRITE 2's **converged** branch commits `status: in-review`.

Each link SHALL be a rule already specified elsewhere; this requirement SHALL introduce no new gate,
no new bucket, no new status value, no new write point, and no new transition. It exists so that a
future edit which weakens any single link is visibly a change to a stated end-to-end property rather
than a local adjustment whose consequence must be rediscovered.

The runner's convergence decision SHALL remain exactly the mechanical, report-derived classification
the existing collapse requirement specifies — every slice in `processed` is converged, anything else
is not — and the runner SHALL NOT add any **further** convergence check on top of it: no review of its
own, no re-running of a review, and no reading of any review-convergence marker. It SHALL NOT need
one: the per-slice
gate has already halted the run before a non-converged slice could be reported as `processed`, and the
collapse is all-or-nothing precisely so a partially-converged epic cannot present as epic-level
success. A slice left in `applied (review pending)` — code applied, review not converged — SHALL
therefore drive the epic down WRITE 2's **non-converged** branch, with the terminal-state line
appended to `notes` and the run halted, and SHALL NOT drive it to `in-review`.

Where that branch **lands** is the existing collapse requirement's to define; the outcomes are named
here only to fix their relation to `in-review`, and their definition, conditions, and any future
change to them remain that requirement's: the epic is marked `blocked` exactly when WRITE 2's write
group completes, a group
ending in any other verdict leaving the entry `in-progress` under `store-write halt`, and a group
ending `unresolved-commit` leaving its status to be reported as unknown. Nothing in this requirement
SHALL be read as asserting unconditionally that a non-converged epic is marked `blocked` — an
assertion that requirement expressly forbids of every artifact. What this requirement asserts across
all of those outcomes is the single property it exists for: **none of them is `in-review`**.

The runner SHALL continue to write `done` nowhere, and `in-review` SHALL remain WRITE 2's commit
stage, so a partially-completed write group can produce neither value. Both properties are **defined**
by the existing `A converged epic lands on 'in-review' and the runner writes 'done' nowhere`
requirement and are named here only as links in this chain; that requirement governs them, and this
one SHALL NOT be read as an independent source for either.

#### Scenario: The chain from per-slice convergence to `in-review`

- **WHEN** every slice of an epic returns `BOTH_PHASES_DONE`, no slice halts, and `ptp-full-apply`
  reports every slice in `processed`
- **THEN** the collapse classifies the epic as `processed` and WRITE 2's converged branch commits
  `status: in-review` — each step being a rule owned elsewhere and cited, not re-decided here

#### Scenario: One non-converged slice keeps the epic out of `in-review`

- **WHEN** an epic's slices all converge except one, which reaches its review iteration cap
- **THEN** `ptp-full-apply` halts at that slice, the epic cannot be classified `processed` under the
  all-or-nothing collapse, and WRITE 2 takes its **non-converged** branch with the run halted —
  landing on `status: blocked` where its write group completes, and on the existing `store-write halt`
  outcomes (`in-progress`, or a status reported as unknown) where it does not; `in-review` is
  unreachable on every one of them

#### Scenario: The runner adds no convergence check of its own

- **WHEN** the runner receives `ptp-full-apply`'s per-slice report for an epic
- **THEN** it classifies the epic from that report alone, performing no independent review, no
  re-reading of any review-convergence marker, and no second convergence test — the per-slice gate and
  the all-or-nothing collapse together already establish the property

#### Scenario: No path marks a slice processed without a converged review

- **WHEN** any path is taken through `/ptp:backlog-run` → `/ptp:full` → Phase B → `ptp-full-apply`
- **THEN** no slice appears in the `processed` bucket, and no epic reaches `in-review`, unless that
  slice's review returned `BOTH_PHASES_DONE` at the per-slice gate

### Requirement: The runner binds one workspace root for the whole invocation

`/ptp:backlog-run` SHALL resolve the workspace root **once per invocation** and hold it **fixed for the
whole invocation**, joining the branch guard, the capability preflight verdict, and the `parallel`
posture in the once-per-run set.

The binding SHALL happen **inside precondition 3**, where the `backlog.*` configuration is already
resolved and which cannot be resolved without it. It SHALL add **no** precondition step and **no** new
aborting precondition: the ordered 3a-then-3b pair is unchanged, and no artifact's stated count of
aborting preconditions changes. This slice SHALL NOT reconcile the divergence that already exists
between the count `openspec/specs/backlog-run/spec.md` requires and the sub-step enumeration
`skills/ptp-backlog-run/SKILL.md` states; that divergence predates this slice, is left exactly as
found, and SHALL NOT be treated as licensed or settled by it.

Every act of the invocation SHALL use that one binding: each recomputed store read and its ready-set
computation, each write group, the `runBaseline` snapshot taken at the take, the reconciliation diff,
and each inline `ptp-full` invocation. The runner SHALL NOT re-resolve the workspace root per epic or
per loop iteration, and the mandated per-iteration re-read of the store SHALL NOT be read as licensing
one: that re-read exists to catch a mid-run hand edit to the **store**, whereas re-resolving the
workspace would let a directory change or a config edit arriving between epics repoint the board and
the change-folder anchor mid-loop.

The resolved workspace root SHALL be named in the **preamble** of the pre-run blast-radius
announcement, outside its numbered list; that list SHALL keep exactly its six items in the same order,
and no item SHALL be added, renumbered, or reworded by this requirement. The terminal report SHALL
likewise name the resolved workspace root.

#### Scenario: One binding survives the whole loop

- **WHEN** an invocation processes several epics and the store is re-read before every iteration
- **THEN** every read, write, snapshot, diff, and inline `ptp-full` used the workspace root resolved
  before the first epic, and the runner resolved it exactly once

#### Scenario: The precondition count is unchanged

- **WHEN** the runner's preconditions are inspected after this change
- **THEN** the workspace binding sits inside precondition 3, no step and no aborting precondition was
  added, and every aborting precondition still precedes the branch guard

#### Scenario: The announcement still has six items

- **WHEN** the pre-run announcement is emitted
- **THEN** its preamble names the resolved workspace root and its numbered list carries the same six
  items in the same order

### Requirement: The `count:{count}` per-invocation token

`/ptp:backlog-run` SHALL accept an optional `count:{count}` per-invocation token whose grammar,
detect-then-validate recognition, lowercase-prefix-only candidacy, at-most-one-candidate rule,
recognized-but-invalid refusal, and outer-session strip-before-use ordering are defined **by reference** to
`ptp-run-at-model`'s `fast:` switch section and SHALL NOT be restated.

Four deltas from `fast:` SHALL apply, and no fifth: the body is a **positive integer ≥ 1**, valid iff it
matches `^[0-9]+$` with an integer value of at least 1, leading zeros accepted; **absent resolves to the
default 5**; the token **persists nothing**, no configuration parameter existing for it; and **one round is
one backlog epic** run through `/ptp:full`.

**A round counts an epic the invocation *started*, and an epic whose take write group returned any verdict
other than `complete` counts as started — including `refused`, where nothing was dispatched at all.**
Otherwise a take write would report zero rounds consumed while having possibly landed a `runBaseline` on
the board, and a take **refused** at its first planned row — reachable, the take's first row being the
pre-write-checked `runBaseline` — would consume no round while the run has already halted on it. The
counting rule SHALL be keyed on the **verdict**, never on whether anything was dispatched, so that every
non-`complete` take falls inside it. No artifact SHALL state the counting rule in a way that leaves an
attempted-but-incomplete take, dispatched or not, outside it.

This capability SHALL register **no configuration parameter**; `count:` is token-only. The former
`rounds:` spelling is removed with no alias; a residual `rounds:…` argument refuses under the
residual-argument rule.

#### Scenario: An invalid body refuses rather than falling back

- **WHEN** `count:0`, `count:-1`, or `count:abc` is supplied
- **THEN** the command refuses, and no invalid body falls through to the default

#### Scenario: A failed take still consumes its round

- **WHEN** an epic's take write group is dispatched and does not complete
- **THEN** the report counts that epic as a consumed round and classifies it into the `take-failed` bucket

### Requirement: The runner and its `count:{count}` token are documented in the README

`README.md` SHALL document `/ptp:backlog-run`:

1. a **command catalog** entry in the established bold-command + em-dash format, stating that the
   command runs backlog epics through `/ptp:full` in the **backlog's canonical order**, five per
   invocation by default, halts on non-convergence, and never commits or archives. It SHALL NOT
   describe the order as a dependency order, and SHALL NOT name an ascending backlog-id order or any
   other ordering key, that key being `ptp-backlog`'s to state;
2. a **Quick-reference card** line for `/ptp:backlog-run [count:{count}]`;
3. a **`count:{count}` bullet in the *Per-invocation switches* section**, stating the default of 5,
   the positive-integer body, that it is token-only with no configuration key, and pointing at
   `skills/ptp-backlog-run/SKILL.md` as the owning skill;
4. a **Skills-table row** for `ptp-backlog-run`;
5. a **version-history** entry.

`.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` SHALL each take a **version
bump** and **no other change**. In particular the manifests SHALL remain command-free, per the
plugin's auto-discovery mechanism: neither file gains a command list entry for `/ptp:backlog-run`.

#### Scenario: The catalog entry names the order by reference

- **WHEN** a reader looks up `/ptp:backlog-run` in the README command catalog
- **THEN** the entry says the runner takes ready epics in the backlog's canonical order, names no
  ascending-backlog-id order, and does not call it a dependency order

#### Scenario: The manifests change only in their version field

- **WHEN** this capability's manifest edits are inspected
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` differ only by a version
  bump, and neither has gained a command registration

#### Scenario: The switches section lists `count:`

- **WHEN** a user reads the *Per-invocation switches* section
- **THEN** `count:{count}` is listed alongside `fast:` and `model:`, with its default of 5 and its
  owning skill named

### Requirement: The runner accepts an optional ticket selector and the `count:` token

`/ptp:backlog-run` SHALL accept the `count:{count}` token, an optional `ticket:<value>` selector token, and an optional `phase:{phase}` token (defined by *The `phase:{phase}` per-invocation token*), and nothing else.

It SHALL accept no change id, no `epic:` / `story:` selector, and no `model:`, `fast:`, or `parallel:` token.

**The `ticket:<value>` token is owned by `ptp-backlog-run`**, following the ownership precedent by which `ptp-run-at-model` owns `model:`/`fast:` and this skill owns `count:`.

Its detect-then-validate recognition, lowercase-prefix-only candidacy, at-most-one-candidate rule, and outer-session strip-before-use ordering are defined **by reference** to `ptp-run-at-model`'s `fast:` switch section and SHALL NOT be restated.

**One grammar delta from `count:` SHALL apply**: the `ticket:` body is either a single bare non-whitespace word or a **double-quoted string**, whose surrounding double quotes are stripped to yield `<value>`.  A double-quoted body is what lets a `title` containing whitespace be supplied.  The double-quoted body SHALL be consumed as a single unit before token candidacy is evaluated, so its interior text — including any substring resembling a `count:`, `ticket:`, or `phase:` prefix — is literal `<value>` data and SHALL NOT participate in candidate detection, in the at-most-one-candidate rule, or in the `count:` mutual-exclusion check.

`<value>` SHALL resolve against the **recomputed ready set**, not the whole board, with deterministic precedence: it is matched as an exact board node `id` of a ready entry first, and only if none matches is it matched as an exact `title` of a ready entry.

The "GitHub id" a user supplies SHALL be the board item node `id` — the same opaque `ProjectV2Item` node id `/ptp:backlog-edit` takes and `/ptp:backlog` displays — never a human issue or pull-request number.

A selector that matches **no** ready entry SHALL **refuse**, naming the value and stating that it is not in the ready set, and SHALL run nothing.

A selector value that matches **more than one** ready entry by `title` SHALL **refuse** as ambiguous, naming the colliding entries' node ids so the user can re-select by id, and SHALL run nothing.

**`ticket:` and `count:` SHALL be mutually exclusive.** Supplying both SHALL **refuse**, naming both tokens, because a round cap is meaningless for a single selected epic and silently ignoring it would mislead the user — the same judgment recorded for `fast:on`. **`phase:` SHALL be mutually exclusive with neither** `count:` nor `ticket:`.

When a `ticket:` selector is supplied and resolves, the runner SHALL run **exactly that one epic and then stop**.  Selector mode SHALL fix the **effective round cap at 1** with the selector as its source, so the existing loop-terminal ladder classifies a selector run **unchanged** and **no** additional loop-terminal state is introduced.

Backlog entry identifiers SHALL remain outside the `ptp-change-selector` grammar; the `ticket:` token is defined here and SHALL NOT be added to that grammar.  No artifact of this capability SHALL name a `BK-NNNN` identifier when stating this rule.

After `count:` is stripped, the residual argument text SHALL be matched against the `ticket:` and `phase:` grammars during the same residual-argument pass, and only text matching **none of** `count:`, `ticket:`, **nor** `phase:` SHALL be a **refusal** that names the residue.

When a selector is in effect, the pre-run blast-radius announcement's projected epic list SHALL be the one selected epic and its cap source SHALL be the selector; the announcement's six-item shape SHALL be otherwise unchanged, and the terminal report SHALL state that a selector was in effect.

`README.md` SHALL document the `ticket:<value>` selector in the *Per-invocation switches* section, the `/ptp:backlog-run` command-catalog entry, and its Quick-reference line, naming `ptp-backlog-run` as the owning skill and stating that the selector runs a single ready entry chosen by its board node id or exact title.

#### Scenario: A selector runs one ready entry and stops

- **WHEN** `/ptp:backlog-run ticket:<node-id-of-a-ready-entry>` is invoked
- **THEN** that one ready epic runs through `/ptp:full`, the effective round cap is 1 with the selector as its source, and the run stops after it

#### Scenario: A title selector resolves by exact title

- **WHEN** `/ptp:backlog-run ticket:"Add dark mode"` names the exact title of exactly one ready entry and matches no ready entry's node `id`
- **THEN** the quotes are stripped, the value matches no node id, it matches that entry's title, and that one epic runs

#### Scenario: A selector for a non-ready entry refuses

- **WHEN** the selector value resolves to no ready entry — because it matches neither a ready entry's node `id` nor a ready entry's `title`, whether it matches an entry whose status is not `ready` or matches no entry at all
- **THEN** the command refuses, names the value as not in the ready set, and runs nothing

#### Scenario: An ambiguous title selector refuses naming node ids

- **WHEN** the selector value matches no ready entry's node `id` but matches the `title` of more than one ready entry
- **THEN** the command refuses as ambiguous and names the colliding entries' board node ids

#### Scenario: A quoted title containing a token prefix is literal

- **WHEN** `/ptp:backlog-run ticket:"Document count:3 usage"` is invoked and that string is the exact `title` of exactly one ready entry
- **THEN** the whole quoted string is the `<value>`, the interior `count:3` is literal title text rather than a `count:` token, no `count:` mutual-exclusion refusal fires, and that one epic runs

#### Scenario: A selector and a count token together refuse

- **WHEN** `/ptp:backlog-run ticket:<id> count:3` is invoked
- **THEN** the command refuses, names both tokens, and runs nothing

#### Scenario: Unrecognized residual text still refuses

- **WHEN** argument text remains after `count:` and `ticket:` are stripped
- **THEN** that residue is a refusal that names it, and the run does not proceed

#### Scenario: The selector is documented in the README

- **WHEN** a user reads the README *Per-invocation switches* section and the `/ptp:backlog-run` catalog entry
- **THEN** the `ticket:<value>` selector is documented as running a single ready entry chosen by board node id or exact title, with `ptp-backlog-run` named as the owning skill

### Requirement: The `phase:{phase}` per-invocation token

`/ptp:backlog-run` SHALL accept an optional `phase:{phase}` token whose grammar, detect-then-validate
recognition, lowercase-prefix-only candidacy, at-most-one-candidate rule, recognized-but-invalid
refusal, and outer-session strip-before-use ordering are defined **by reference** to
`ptp-run-at-model`'s `fast:` switch section and SHALL NOT be restated.

The body SHALL be an **enum**, exactly `plan` or `full`. A candidate whose body is not one of those
(`phase:apply`, `phase:PLAN`, `phase:`) SHALL be recognized-but-invalid and refuse exactly as `count:0`
does, never falling through as absent. **Absent SHALL resolve to `full`**; `phase:full` SHALL be an
explicit synonym for the default flow. The token SHALL persist nothing.

`phase:` names **which flow each taken epic runs** — `/ptp:full-plan` under `phase:plan`, `/ptp:full`
under `phase:full` — and SHALL be **freely combinable** with both `count:{count}` and `ticket:<value>`,
mutually exclusive with neither: which flow runs is orthogonal to how many epics run and which one runs.
It SHALL join the residual-argument allowlist, stripped in the same residual pass.

#### Scenario: A valid phase body is recognized and an absent token resolves to full

- **WHEN** `/ptp:backlog-run phase:plan`, `/ptp:backlog-run phase:full`, or `/ptp:backlog-run` with no
  `phase:` token is invoked
- **THEN** the resolved phase is `plan`, `full`, and `full` respectively, `phase:full` and absent both
  selecting the default `/ptp:full` flow

#### Scenario: An out-of-enum phase body refuses rather than falling back

- **WHEN** `phase:apply`, `phase:PLAN`, or `phase:` is supplied
- **THEN** the command refuses as recognized-but-invalid, exactly as `count:0` does, and no invalid
  body falls through to the default `full`

#### Scenario: The phase token combines with count and with ticket

- **WHEN** `/ptp:backlog-run count:3 phase:plan` or `/ptp:backlog-run ticket:<id> phase:plan` is invoked
- **THEN** no mutual-exclusion refusal fires and the run plans the three ready epics, or the one selected ready epic, respectively
