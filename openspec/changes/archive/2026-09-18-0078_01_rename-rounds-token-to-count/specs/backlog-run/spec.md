# backlog-run — spec delta (0078_01)

Vocabulary-only rename of the `/ptp:backlog-run` per-invocation token `rounds:{count}` → `count:{count}`.
No behavior change: the grammar, the default of 5, the counting rule, and every refusal are unchanged.
The behavioral nouns `round`, `round cap`, and the `rounds exhausted` terminal-state literal are **not**
the token and are left unchanged.  The one requirement whose header names the token is removed and
re-added under its new name (per the `0029_01` rename precedent); every other requirement that names the
token is reproduced in full with `rounds:` substituted to `count:`.

## REMOVED Requirements

### Requirement: The `rounds:{count}` per-invocation token

**Removed** because its header names the old token spelling.  Re-added under its new name
`The count:{count} per-invocation token` in the ADDED section below, with identical behavior.

### Requirement: The runner is documented in the README

**Removed** so its `The switches section lists rounds:` scenario title can be renamed to name the
new token.  A MODIFIED block cannot rename a scenario title, so the requirement is re-added with the
renamed scenario in the ADDED section below.  Behavior is otherwise identical.

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: The runner accepts no selector and no other per-invocation token

`/ptp:backlog-run` SHALL accept the `count:{count}` token and nothing else. It SHALL accept no change
id, no `epic:` / `story:` selector, no **backlog entry identifier of any form**, and no `model:`,
`fast:`, or `parallel:` token.

Backlog entry identifiers SHALL remain outside the `ptp-change-selector` grammar, and *which* epics run
SHALL remain the ready set's answer rather than the caller's. No artifact of this capability SHALL name
a `BK-NNNN` identifier when stating this rule.

After `count:` is stripped, any remaining non-whitespace argument text SHALL be a **refusal** that names
the residue, rather than being ignored.

#### Scenario: An entry identifier is not an accepted argument

- **WHEN** `/ptp:backlog-run` is invoked with a board item node id as an argument
- **THEN** it refuses, naming the residual argument text, and runs nothing

#### Scenario: A valid rounds token is the only accepted argument

- **WHEN** `/ptp:backlog-run count:3` is invoked
- **THEN** the token is parsed and stripped, no residue remains, and the run proceeds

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
