## ADDED Requirements

### Requirement: `/ptp:backlog-run` is an unwrapped outer-session command

`/ptp:backlog-run` SHALL run **entirely in the real outer session** and SHALL consume **zero** Agent
nesting levels. It SHALL perform the `rounds:` parse, the `codex.mode` resolution, the branch guard,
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
   consumes the invocation.

`rounds:0`, `rounds:-1`, `rounds:5.5`, `rounds:abc`, and `rounds:` SHALL each be
recognized-but-invalid and SHALL refuse. Two or more `rounds:` candidates SHALL refuse, reporting
**every** detected candidate — never "last one wins". A non-lowercase prefix such as `Rounds:3` SHALL
NOT be a candidate and SHALL fall through as absent.

Every refusal SHALL occur in the outer session **before** the branch guard and **before** any write
to `openspec/backlog.json`.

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
  body form, before the branch guard and before any file write — and never falls through to the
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

### Requirement: The runner accepts no selector and no other per-invocation token

`/ptp:backlog-run` SHALL accept **no** change-id, **no** `epic:`/`story:` selector, and **no** backlog
id — which epics run is determined by the ready set, and backlog ids are deliberately outside the
`ptp-change-selector` grammar.

It SHALL accept **no** `model:`, `fast:`, or `parallel:` token — but for **two different reasons**,
and the spec SHALL keep them apart rather than collapsing all three into "wrapping":

- **`model:` — structurally impossible.** The token means "run this work at a named target", which
  means spawning a main run, which is exactly the wrapping the unwrapped-execution requirement
  forbids.
- **`fast:` and `parallel:` — a v1 scope decision, not a structural impossibility.** `ptp-full`
  declares both as ordinary inline inputs, so a runner-level token for either **could** be threaded
  through without wrapping anything. v1 simply declines to offer them, and the two are declined on
  **different** grounds: `fast` is an invocation flag with **no** configuration key, so with no runner
  token offered it is **fixed to `false`** (and the runner spawns no opus agent of its own, so a
  `fast:` preflight here would announce nothing meaningful), whereas `parallel` **is** config-derived —
  resolved once from `parallel.mode` and passed through unchanged. The spec SHALL NOT claim either
  token would force a wrapper, and SHALL NOT describe `fast` as coming from configuration.

In particular, refusing a `parallel:` token SHALL NOT be justified as "it would imply fan-out across
epics". It would not — a runner-level `parallel:` would most naturally thread into each `ptp-full` as
its declared `parallel` input, governing that epic's **own permitted per-slice** fan-out. Fan-out
*across backlog epics* is forbidden separately and unconditionally, and the config-derived
`parallel.mode` continues to govern per-epic fan-out exactly as it does for a hand-typed `/ptp:full`.

After `rounds:` is parsed and stripped, any remaining non-whitespace argument text SHALL be a
**refusal** that names the residue and states why no other token is accepted. The residue SHALL NOT
be silently ignored.

#### Scenario: A stray `fast:on` refuses rather than being ignored

- **WHEN** `/ptp:backlog-run rounds:3 fast:on` is invoked
- **THEN** the command refuses, names `fast:on` as unaccepted residual text, and explains that v1
  offers the runner no `fast:` token — without claiming such a token would force a wrapper, since
  `ptp-full` accepts `fast` as an ordinary inline input

#### Scenario: A selector refuses

- **WHEN** `/ptp:backlog-run BK-0002` or `/ptp:backlog-run epic:0041` is invoked
- **THEN** the command refuses, stating that the runner takes no selector and that epic choice is the
  ready set's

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
3. **Resolve the `parallel` posture once** — read `parallel.mode` from layered ptp config, accepting
   **no** `parallel:` token of its own, and hold the resulting `on`/`off` value fixed for the whole
   invocation. One resolution per run, never one per epic, so every epic in an invocation behaves
   identically; this same value is supplied to every inline `ptp-full` invocation as that skill's
   declared `parallel` input. This step aborts nothing — a missing or invalid config value resolves
   per the config reader's own tolerant posture — so its position after the refusals is immaterial to
   safety and is fixed here only so that two implementations cannot order it differently.
4. **Run the `ptp-branch-guard` preamble exactly once**, for the whole run, per that skill. Every
   epic in the invocation runs on that one feature branch. The runner SHALL NOT re-run the guard per
   epic and SHALL NOT cut a branch per epic.

Both aborting preconditions — steps 1 and 2 — SHALL precede the branch guard, so no invalid
invocation causes a branch to be cut.

#### Scenario: A missing required Codex never touches the backlog file

- **WHEN** `codex.mode` resolves to `required` and `codex --version` fails
- **THEN** the command STOPs before the branch guard, marks no entry `in-progress`, and writes
  nothing to `openspec/backlog.json`

#### Scenario: One guard for the whole run

- **WHEN** an invocation processes several epics
- **THEN** the branch guard ran exactly once, before the first epic, and every epic landed on that
  same feature branch

### Requirement: The backlog is loaded and validated before any epic runs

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

- **WHEN** the backlog file carries a writer-eligible structural defect that `/ptp:backlog-edit` would
  be permitted to write past
- **THEN** the runner STOPs anyway, naming the defect, and states that it consumes the dependency
  graph rather than repairing it — so the stricter posture is visible as a decision rather than read
  as a conflict with `0036_01`'s writer-eligibility rule

#### Scenario: A hand-edited cycle stops the run

- **WHEN** the file contains a dependency cycle
- **THEN** the command STOPs naming the cycle, and no epic is marked `in-progress`

### Requirement: Ready-set computation and ordering are consumed from `ptp-backlog`, never redefined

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
SHALL point at `ptp-backlog` for the mechanism itself.

What this capability owns is only what is genuinely the runner's: the `rounds:` token, the
recompute-after-every-epic loop, the per-epic inline `ptp-full` invocation, the halt gate, the status
write-back, the terminal-state classification, and the terminal report.

#### Scenario: The runner cites the ready-set rule instead of restating it

- **WHEN** a reader looks up how the runner decides which backlog epics are ready and in what order
- **THEN** `skills/ptp-backlog-run/SKILL.md` points at the `ptp-backlog` skill's ready-set and
  ordering definition, and contains no satisfaction table or ordering rule of its own

#### Scenario: The runner and the read-only view can never disagree

- **WHEN** `/ptp:backlog` and `/ptp:backlog-run` are run over the same saved backlog file
- **THEN** both compute the identical ready set in the identical order, because both read the single
  definition `ptp-backlog` owns

#### Scenario: No intra-ready-set topological sort is invented

- **WHEN** an implementer orders a computed ready set
- **THEN** the antichain reading note tells them `ptp-backlog`'s own tie-break alone determines the
  order within the ready set, and no additional sort is introduced

### Requirement: The ready set is recomputed after every epic

The runner SHALL **re-read and re-validate** `openspec/backlog.json` and **recompute** the ready set
and order **before every iteration** of the loop — not once up front.

The runner SHALL NOT carry an in-memory model of the backlog across iterations.

This is load-bearing: on a fresh backlog holding the chain `BK-0001 ← BK-0002 ← BK-0003`, a ready set
computed once contains only `BK-0001`, so a `rounds:5` invocation would process exactly **one** epic
and stop. Recomputation lets `BK-0001` reaching `done` promote `BK-0002` into the ready set within the
same invocation.

A validation defect found on a mid-run re-read SHALL halt the run and report every epic processed so
far.

**The detection guarantee SHALL be scoped to edits present at the mandated re-read.** `0036_01`'s IO
protocol is whole-file read-modify-write **with no locking**, so an edit arriving *after* an
iteration's re-read and before the runner's next write is not guaranteed to be detected and may be
overwritten. Re-reading every iteration shrinks that window to a single iteration; it does not close
it, and no artifact SHALL claim that every mid-run hand edit is caught.

#### Scenario: A linear chain consumes rounds

- **WHEN** the backlog holds `BK-0001 ← BK-0002 ← BK-0003` with all three `pending` and
  `/ptp:backlog-run` is invoked with the default 5 rounds, and each epic's `/ptp:full` converges
- **THEN** all three epics are processed in one invocation, in that order

#### Scenario: A mid-run hand edit is caught

- **WHEN** the file is hand-edited into a defect between epics and the edit is present at the next
  iteration's mandated re-read
- **THEN** the next recomputation's re-validation halts the run and reports the epics already
  processed

### Requirement: Loop-terminal states are classified and reported distinctly

The runner SHALL classify every loop-terminal outcome into exactly one of the **six** states below —
all six appear in the table, the file-defect halt among them — and SHALL report it distinctly. It SHALL never end as a silent no-op.

**`halted` takes control-flow priority, so "exactly one" is well defined.** The states are not
independent predicates evaluated together; they are read off the **one** way the run reached its end —
a loop exit, **or** a run-start ready set that was already empty, which reaches the same
classification without the loop ever iterating:

1. If an epic's `/ptp:full` did not converge, the loop exits **immediately** at WRITE 2 and the
   terminal state is **`halted`** — full stop. The round cap and the ready set are not consulted, so a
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
`in-progress` entry of its own making. The other five tabulated states therefore classify how the loop
ended in the **absence** of a mid-run validation defect; together with the file-defect halt they are the
six exhaustive loop-terminal outcomes, and every artifact that enumerates them SHALL enumerate all six.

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

**Under-supply SHALL NOT be reported as clean exhaustion while an `in-progress` entry lingers.** The
condition tests `pending` entries only, so a backlog whose sole remaining work is an `in-progress`
entry left by a previously crashed run satisfies it. That entry is un-reconciled work, not
exhaustion. When the ready set is empty and no `pending` entries remain but one or more `in-progress`
entries do, the terminal state is still under-supply, and the report SHALL name those entries as
un-reconciled and point at `/ptp:backlog-edit` rather than describing the backlog as exhausted. This
keeps the six states exhaustive while denying the misleading "clean" label.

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
epics have already been processed, and it therefore emits the full three-bucket terminal report rather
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

### Requirement: The pre-run blast-radius announcement

Before the first epic runs, and after the ready set is computed, `/ptp:backlog-run` SHALL emit an
announcement stating:

1. the effective round cap and its source (the default, or the `rounds:` token),
2. the feature branch every epic will land on,
3. the projected epic list — the currently-ready epics in order, up to the cap — explicitly labelled
   a **projection**, because recomputation may promote epics that are not yet ready,
4. that all of this work lands on that **one** branch, **uncommitted and unarchived**, and that the
   command never commits, pushes, merges, archives, or deploys,
5. what the user must do afterwards: review the branch, run `/ptp:archive <id>` per fully-processed
   slice, and ship manually.

The announcement is an **announcement, not a confirmation gate**: the run proceeds without waiting
for user input, because the scope is already bounded by the round cap and by the file's own ready
set.

#### Scenario: The pile-up is announced before it happens

- **WHEN** an invocation is about to process five epics
- **THEN** the announcement names the branch, states that five epics of uncommitted and unarchived
  work will land on it, and states that the command never commits or archives

### Requirement: Per-epic execution uses a two-write status write-back protocol

For each epic the runner takes, it SHALL perform these durable writes to `openspec/backlog.json`
through the `ptp-backlog` IO protocol, in this order:

The protocol's name counts the **two writes that follow the take** — WRITE 1 and WRITE 2. WRITE 0 is
the take itself, and no wording here licenses coalescing it with either of them.

**WRITE 0 — take the epic.** Set `status` to `in-progress` **and** store `runBaseline` in the **same**
write, **before** `/ptp:full` is invoked. A session killed after this point is therefore
reconcilable.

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
`runBaseline`, and **halt the run**.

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
field, never replacing existing content, and SHALL write `notes` nowhere else.

The runner SHALL perform only the three rows that the status transition table **owned by the
`ptp-backlog` skill** assigns to `/ptp:backlog-run` (`pending` → `in-progress`, `in-progress` →
`done`, `in-progress` → `blocked`), SHALL cite that table rather than restate it, and SHALL introduce
no transition rule of its own. It SHALL never reset an entry, never revive a `cancelled` entry, never
retry a `blocked` entry, never disposition an `attributionWarnings` entry, and never write the
`user-confirmed-reconciliation` attribution.

#### Scenario: The epic is marked in-progress before any work starts

- **WHEN** the runner takes a ready epic
- **THEN** `status: in-progress` and `runBaseline` are persisted in one write **before** the
  `ptp-full` invocation begins

#### Scenario: A non-converged epic still keeps its change ids

- **WHEN** an epic's `/ptp:full` minted change folders but did not converge
- **THEN** WRITE 1 records those ids in `changeEpics` while the status is still `in-progress`, and
  WRITE 2 then sets `blocked`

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

#### Scenario: A partially-reviewed epic halts the run

- **WHEN** an epic's `/ptp:full` leaves one slice in `applied (review pending)` while the rest are
  `processed`
- **THEN** the epic is marked `blocked`, its change ids are still recorded, the run halts, and no
  later epic is started

#### Scenario: A plan-convergence stop is not convergence

- **WHEN** an epic's `/ptp:full` stops at its plan-convergence gate and never enters the apply phase
- **THEN** the epic is treated as not converged, is marked `blocked`, and the run halts

### Requirement: The terminal report uses backlog-level buckets with per-slice reports nested verbatim

The terminal report SHALL classify **the backlog epics this invocation processed, halted on, or could
have reached** into exactly three buckets:

| Backlog-level bucket | Meaning | Entry status |
|---|---|---|
| `processed` | the epic's `/ptp:full` converged end to end | `done` |
| `halted` | the epic whose `/ptp:full` did not converge and stopped the run (at most one per invocation) | `blocked` |
| `never-started` | ready or pending epics the invocation never reached (rounds exhausted, halt, or an unmet dependency) | unchanged `pending` |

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
`blocked` and puts it in the `halted` bucket — and there is then no three-bucket output to nest. Such a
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
buckets to nest. Such a `halted` row SHALL be labelled **"stopped at plan convergence — the apply phase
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
- **THEN** the backlog-level buckets are `processed` / `halted` / `never-started`, and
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

### Requirement: Fan-out across backlog epics is forbidden; per-epic fan-out is unchanged

`/ptp:backlog-run` SHALL process backlog epics strictly **one at a time** and SHALL NOT fan out across
them. `ptp-parallel-fanout`'s first safety condition — provably disjoint write sets — fails
structurally here, because backlog epics write shared source and carry dependency edges on each
other. The prohibition SHALL be stated explicitly rather than left to inference.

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

### Requirement: The runner is documented in the README

`README.md` SHALL document `/ptp:backlog-run`:

1. a **command catalog** entry in the established bold-command + em-dash format, stating that the
   command runs backlog epics through `/ptp:full` in dependency order, five per invocation by default,
   halts on non-convergence, and never commits or archives;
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

#### Scenario: No command registration is required

- **WHEN** `commands/backlog-run.md` is added
- **THEN** neither `.claude-plugin/plugin.json` nor `.claude-plugin/marketplace.json` gains a command
  list entry — auto-discovery picks the command up, and the only manifest change is the patch version
  bump

#### Scenario: All five README obligations are discharged

- **WHEN** `README.md` is inspected after this slice lands
- **THEN** it contains all five: the command-catalog entry for `/ptp:backlog-run [rounds:{count}]`,
  the Quick-reference card line, the `rounds:{count}` bullet under *Per-invocation switches*, the
  `ptp-backlog-run` Skills-table row, and the version-history entry
