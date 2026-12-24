# plan-multiple Specification

## Purpose
TBD - created by archiving change 0016_01_preserve-brainstorm-on-decompose. Update Purpose after archive.

## Requirements

### Requirement: A slice is one unit of work, sized against the design budget

Independent shippability SHALL remain necessary but SHALL NOT be sufficient as the granularity test. A
slice SHALL be **one unit of work** — one migration, or one import, or one service change, or one
spec-vocabulary change — and where a slice's design cannot be stated within the resolved
`artifact.maxDesignWords`, it SHALL NOT be one change and SHALL be split further.

The decomposition SHALL state the diagnostic that a slice needing 5,000+ words of design is typically
five changes wearing one folder, and that splitting it also surfaces ordering bugs a combined slice
hides by containing both sides of the dependency.

Dependency edges SHALL be **verified against the code** — constructor injection, call sites,
registration — and SHALL NOT be inferred from topic similarity.

#### Scenario: An oversized slice is split further

- **WHEN** a candidate slice's design cannot be stated within the resolved design budget
- **THEN** it is not one change and the decomposition splits it further, rather than accepting it as
  independently shippable

#### Scenario: A dependency is verified rather than inferred

- **WHEN** three slices look independent by topic but share a single constructor and one nested call
  site
- **THEN** the decomposition records the real dependency edges found in the code, rather than treating
  the slices as independent

### Requirement: Compilability is not a cut constraint

Slices SHALL be cut by **concern**, to bound review cost, rather than to keep the build green at every
step. Two concerns SHALL NOT be merged into one slice so that a constructor still resolves.

A slice that does not build on its own SHALL declare its `RED` build state in its `proposal.md`, the
field and its consequences being owned by the `compact-artifact-contract` capability. "Independently
shippable" SHALL be read at **group** granularity for such a slice.

#### Scenario: A breaking slice declares RED rather than absorbing a second concern

- **WHEN** removing an ingestion path leaves the build broken until a replacement slice lands
- **THEN** the removal stays its own slice and declares `RED — … until <that slice>`, rather than
  absorbing the replacement to keep the build green

### Requirement: `/ptp:plan-multiple` re-cuts a change that returned `NEEDS SPLIT`

`/ptp:plan-multiple` SHALL operate in three modes differing only in how slices are named and what the
parent-deletion step preserves; the beats, the fan-out contract, the join, and the report SHALL be
identical.

**Container mode**, selected by an epic container id and tested before a size halt, SHALL follow the
`change-selector` capability's container decomposition requirement, with the container id as the
branch-guard leaf and the container named as untouched in the step-6 report.

**Fresh decomposition**, selected by a free-text request or by a monolithic change id passed no opus
re-cut input, SHALL allocate a fresh epic and name slices `XXXX_01`, `XXXX_02`, … . **Re-cut**,
selected by a change **id** that halted for size — its plan returned `NEEDS SPLIT`, or its plan review
returned `ARTIFACT BUDGET EXCEEDED` — or by a planned change id passed the opus re-cut input, SHALL
allocate **no epic** and SHALL name the slices as children of that change per the `change-selector`
capability's sub-story allocation.

Re-cut mode SHALL be selected by a change **id** and never by free text: every recommendation issued
from a size halt SHALL pass the resolved id, a scope-shaped argument otherwise taking
fresh-decomposition mode and allocating a new epic instead of replacing the halted change. Where
re-cut is entered from `ARTIFACT BUDGET EXCEEDED` the parent carries no planner-supplied division, and
the command SHALL derive one as it does for a fresh decomposition.

**Opus re-cut input.** An orchestrating command MAY supply an explicit opus re-cut input beside the request, carried the same way as the pre-resolved parallel posture.  The command SHALL NOT parse it from the request text and SHALL NOT infer it from `effort.md`.  Without it, a planned change id that has not halted for size SHALL keep fresh-decomposition mode.

The command SHALL refuse the input in beat 1, right after the token parse and before epic allocation, the branch guard and any main run, writing nothing, when the argument names no existing `openspec/changes/<id>/` folder that is not an epic container, when the epic has no container `brainstorm.md`, or when `openspec/brainstorms/<id>-brainstorm.md` already exists.  The input SHALL NOT change the "implementation already started" STOP.

Under the input, the beat-2 prompt SHALL carry the marker line `opus re-cut: <id>`.  On a split, the parent's `brainstorm.md` SHALL move to `openspec/brainstorms/<parent-id>-brainstorm.md` and its `analysis.md` SHALL move to the first child.  On `PLAN-MULTIPLE-FALLBACK`, the outer session SHALL NOT invoke `/ptp:plan`, SHALL leave the change folder untouched, and the step-6 report SHALL name the id as "no split, plan kept".

**Folderless re-cut.** A full story id (story path not `00`) that names no `openspec/changes/<id>/` folder and no archived change (date prefix stripped), and whose epic has an active container `XXXX_00_*` under `openspec/changes/`, SHALL select re-cut mode.  This reading SHALL be tested after the existing-folder reading and before the fresh-request reading.

Such a re-cut SHALL read the container's `prompt.md`, `brainstorm.md` and `analysis.md` in place as the parent's input.  It SHALL allocate no epic, SHALL name its children per the `change-selector` capability's sub-story allocation, SHALL move and delete nothing, and SHALL NOT write the container.

Its member prompts SHALL name the container id as read-only context.  Its terminal report SHALL name the parent as folderless, with nothing moved.

A folderless full story id whose epic has no active container, or that names an archived change, SHALL keep the fresh-decomposition reading.

In re-cut mode the command SHALL move every artifact the children do not re-author —
`analysis.md`, `brainstorm.md` — out of the parent before deleting it, and SHALL repoint every active
sibling's dependency on the parent onto the split's last child. Both the artifact moves and the
dependency edits SHALL be named in the terminal report.

A member returning `NEEDS SPLIT` SHALL be recorded as **not planned but successful**, its proposed
child ids and scopes carried into the report with the recommended re-cut of that slice. It SHALL NOT
be recorded as failed, refused, or cross-reference-unverified, SHALL NOT be re-run unchanged, and
SHALL NOT permit an apply command to be offered.

#### Scenario: A re-cut allocates no epic

- **WHEN** `/ptp:plan-multiple 0001_03_bulk-load-seam` is invoked for a slice that returned
  `NEEDS SPLIT`
- **THEN** no fresh epic is allocated and the slices are named `0001_03_01_…` and `0001_03_02_…`

#### Scenario: The report names the artifact moves and dependency edits

- **WHEN** a re-cut moves an `analysis.md` into the first child and repoints one sibling's dependency
- **THEN** the terminal report names the replaced parent, where each artifact moved, and every
  repointed reference

#### Scenario: A NEEDS SPLIT member does not fail the run

- **WHEN** one member of a decomposition returns `NEEDS SPLIT`
- **THEN** it is reported as a success with its proposed child ids, no apply command is offered, and
  the member is not recorded as a failure

#### Scenario: A container id is not re-cut

- **WHEN** `/ptp:plan-multiple 0091_00_add-export` is invoked
- **THEN** it runs in container mode, allocates no epic, and deletes no folder

#### Scenario: A folderless story under an active container is re-cut

- **WHEN** `/ptp:plan-multiple 0091_01_add-export` is invoked, no `0091_01_add-export` folder exists
  active or archived, and `0091_00_add-export` is active
- **THEN** no epic is allocated, the slices are named `0091_01_01_…` and `0091_01_02_…`, the
  container's files are read in place, nothing is moved or deleted, and `0091_00_add-export` holds the
  same files afterward

#### Scenario: A folderless story with no active container stays a fresh request

- **WHEN** `/ptp:plan-multiple 0091_01_add-export` is invoked and neither `0091_01_add-export` nor any
  `0091_00_*` folder exists under `openspec/changes/`
- **THEN** it runs in fresh-decomposition mode and allocates a new epic

#### Scenario: An archived story id is not re-cut

- **WHEN** `/ptp:plan-multiple 0091_01_add-export` is invoked, `0091_01_add-export` exists only under
  `openspec/changes/archive/`, and `0091_00_add-export` is active
- **THEN** it runs in fresh-decomposition mode and allocates a new epic

#### Scenario: A typed run on a planned change keeps fresh decomposition

- **WHEN** a user types `/ptp:plan-multiple 0001_03_bulk-load-seam`, that folder holds a plan that did not halt for size, and its `effort.md` line 1 is `opus.medium`
- **THEN** it runs in fresh-decomposition mode and allocates a new epic

#### Scenario: The opus re-cut input re-cuts a planned change

- **WHEN** an orchestrating command supplies the opus re-cut input for `0001_03_bulk-load-seam`, whose epic container holds a `brainstorm.md`, and beat 2 splits it
- **THEN** no epic is allocated, the beat-2 prompt carries `opus re-cut: 0001_03_bulk-load-seam`, the children are named `0001_03_01_…` and `0001_03_02_…`, the parent's `brainstorm.md` is at `openspec/brainstorms/0001_03_bulk-load-seam-brainstorm.md`, and its `analysis.md` is in `0001_03_01_…`

#### Scenario: An opus re-cut fallback keeps the plan

- **WHEN** beat 2 returns `PLAN-MULTIPLE-FALLBACK` under the opus re-cut input for `0001_03_bulk-load-seam`
- **THEN** no `/ptp:plan` runs, `openspec/changes/0001_03_bulk-load-seam/` holds the same files afterward, and the report names it "no split, plan kept"

#### Scenario: The opus re-cut input is refused without a container brainstorm

- **WHEN** the opus re-cut input is supplied for a planned change whose epic has no container `brainstorm.md`
- **THEN** the command refuses in beat 1 before the branch guard, starts no main run, and writes nothing

### Requirement: Decomposition preserves the monolithic brainstorm before deletion

When `/ptp:plan-multiple` decomposes an existing monolithic change into slices in fresh-decomposition
mode, the system SHALL preserve that change's epic-level files before deleting the monolithic change
folder. Specifically, in plan-multiple step 4, after step 1 has confirmed an existing
`openspec/changes/<id>/` folder with no implementation started, the command SHALL — before deleting
the folder — move each of `prompt.md`, `brainstorm.md` and `analysis.md` that the folder holds into
the new epic's container `XXXX_00_<desc>`, per the `change-selector` capability's fresh-split
container requirement, and only then delete the monolithic folder. The command SHALL NOT delete a
monolithic folder whose `brainstorm.md` has not first been preserved. Other monolithic artifacts
(proposal/design/tasks/spec deltas/effort) are still discarded, since their thinking is folded into
the slices in step 2. In re-cut mode the parent's files SHALL instead move as the `change-selector`
capability's sub-story allocation states, and the epic container SHALL NOT be touched. In container
mode nothing is moved and nothing is deleted. This preservation behavior is inherited by `/ptp:full`
and `/ptp:full-plan`, which delegate to plan-multiple and do not restate the deletion.

#### Scenario: Monolithic change with a brainstorm is preserved then deleted

- **WHEN** plan-multiple step 4 runs in fresh-decomposition mode for an existing
  `openspec/changes/<id>/` (no implementation started) that contains `brainstorm.md`
- **THEN** the command moves `brainstorm.md` into the new epic's `XXXX_00_<desc>/` container, and
  only afterward deletes the `openspec/changes/<id>/` folder

#### Scenario: Monolithic change without a brainstorm is deleted unchanged

- **WHEN** plan-multiple step 4 runs in fresh-decomposition mode for an existing
  `openspec/changes/<id>/` (no implementation started) that does NOT contain `brainstorm.md`
- **THEN** the container's `brainstorm.md` is beat 2's decompose capsule, and the
  `openspec/changes/<id>/` folder is deleted

#### Scenario: No monolithic folder leaves step 4 a no-op

- **WHEN** plan-multiple splits a fresh request with no pre-existing `openspec/changes/<id>/`
  folder
- **THEN** step 4 moves and deletes nothing, and the new container's `brainstorm.md` is beat 2's capsule

#### Scenario: Destination directory differs from the brainstorm-only directory

- **WHEN** plan-multiple preserves a monolithic brainstorm in fresh-decomposition mode
- **THEN** it writes into the epic container, never under `openspec/brainstorms/`

### Requirement: plan-multiple runs as three outer-session beats

`/ptp:plan-multiple` SHALL be structured as three beats:

1. **Beat 1 — outer session**, in this order: parse and strip the per-invocation `parallel:on|off`
   token **unless an orchestrating command supplied a pre-resolved parallel posture, in which case
   this parse SHALL be skipped** (the orchestrator already stripped the token, so there is none to
   find); allocate the epic via `ptp-change-selector`; read `models.plan`;
   run the `ptp-branch-guard` preamble once; run step 1's gather-and-gate including the guaranteed-abort "implementation already started" STOP.
   Epic allocation SHALL precede the guard because the guard derives a fresh-request branch name
   from the allocated epic — the leaf `epic-XXXX`, under the branch-name shape `ptp-workspace` owns.
   No main run of any kind SHALL be started before this beat completes.
2. **Beat 2 — one `ptp-run-at-model` main run at the `opus.high` target**, in whichever direction
   `ptp-agent-roles` resolves: when the main agent is `claude`, one foreground `opus.high` Agent-tool
   subagent; when it is `codex`, one write-capable `codex exec` run at the resolved
   `codex.model`/`codex.reasoningEffort`. Run step 2 (autonomous decompose brainstorm)
   and step 3 (split-or-fall-back decision). Step 4 (preserve the monolith's `brainstorm.md`, then
   delete the monolithic change folder) SHALL run **only** when step 3 decided to split; when step 3
   falls back to a single `/ptp:plan`, beat 2 SHALL return the fallback sentinel **without**
   preserving or deleting anything, exactly as the pre-change command's fallback does. Beat 2 then
   **returns the ordered slice list as structured output**, and SHALL NOT perform per-slice planning.
3. **Beat 3 — outer session.** Run one `/ptp:plan` main run per slice, join them, verify each slice's
   cross-reference line, and emit the step-6 report.

Each beat-3 member SHALL be exactly **one `ptp-run-at-model` main run**, started by the outer session
in whichever direction `ptp-agent-roles` resolves: when the main agent is `claude`, one foreground
Agent-tool subagent at the target model with the effort directive injected; when the main agent is
`codex`, one write-capable `codex exec` main run. In either direction the member SHALL run
`/ptp:plan`'s steps 2-6 **inline in its own context**, and SHALL NOT invoke `ptp-run-at-model` and
SHALL NOT start any further main run — no Agent, no Workflow, no nested `codex exec` — so a `claude`
member consumes exactly one Agent nesting level. Each SHALL run at its *plan target* (or its
`codex.model`/`codex.reasoningEffort` equivalent under `codex`): a slice's `effort.md` does not exist
at planning time.

The member prompt SHALL carry the slice id, its scope paragraph, its dependency notes, the
cross-reference line to record, the run-inline / start-no-further-main-run directives above, a
statement that the member's `ptp-branch-guard` check is a no-op and it must not launch
`ptp-branch-prep`, and the prohibition on running `/ptp:apply`.

#### Scenario: Per-slice planning runs in the outer session

- **WHEN** `/ptp:plan-multiple` reaches per-slice planning
- **THEN** the runs are spawned by the outer session, one per slice, rather than by the beat-2
  subagent — so no member is a second nesting level

#### Scenario: A member never spawns again

- **WHEN** a beat-3 member runs `/ptp:plan`'s steps 2-6
- **THEN** it runs them inline in its own context, invoking `ptp-run-at-model` for none of them and
  starting no further main run — no Agent, no Workflow, no nested `codex exec`

#### Scenario: The guaranteed abort still precedes every spawn

- **WHEN** step 1 finds that implementation has already started on the monolithic change
- **THEN** the command STOPs in beat 1 without spawning the beat-2 subagent and without spawning any
  beat-3 member

#### Scenario: Beat 1 skips the token parse when a posture was supplied

- **WHEN** an orchestrating command invokes `/ptp:plan-multiple` with stripped request text and a
  pre-resolved parallel posture
- **THEN** beat 1 performs no `parallel:` parse or strip, and the rest of its ordering — epic
  allocation, branch guard, step 1's gather-and-gate — is unchanged

#### Scenario: A pinned split runs every member at the entry

- **WHEN** `models.plan` is `sonnet.high` and beat 2 returns two slices
- **THEN** both members run at `sonnet.high`, each member's target line starts with its slice id, and beat 2 ran at `opus.high`

### Requirement: Beat 2 returns a parseable slice list or a fallback sentinel

Beat 2 SHALL end by returning either an ordered slice list or a fallback marker, in a format the
outer session can parse deterministically. The slice-list form SHALL begin with the sentinel line
`PLAN-MULTIPLE-SLICES`, followed by **two or more** slice lines in ascending story order — a split
requires at least two independently-shippable slices, so a one-slice list is not a split. Each slice
line SHALL have the fixed field order

```
<change-id> | depends: <dependency-list> | scope: <single-line scope>
```

where `<dependency-list>` is either the single character `-` (no dependencies) or one or more
lower-story change ids separated by `, ` (comma-space), with no trailing separator. Any other
dependency syntax is a malformed line. Each slice line SHALL be parsed by splitting on the
**first two** `|` characters only, so the scope field
consumes the remainder of the line and any `|` inside it is literal; the `<change-id>` and `depends:`
fields SHALL NOT contain `|`. The fallback form SHALL begin with the sentinel line
`PLAN-MULTIPLE-FALLBACK` followed by **exactly one non-empty line** carrying the id or request to
hand to a single `/ptp:plan`.

Every slice id SHALL be allocated in beat 2, before any member starts, and the slice ids SHALL be
**unique** and in **strictly ascending** story order, so that no two members can target the same
change folder and there is no id-allocation race.

A return that carries neither sentinel, carries `PLAN-MULTIPLE-SLICES` with fewer than two slice
lines, carries a malformed slice line, repeats a slice id, lists slices out of strictly ascending
story order, declares a forward or self dependency, or carries `PLAN-MULTIPLE-FALLBACK` with an
empty or multi-line payload SHALL be treated as a **refusal**:
the command SHALL report it and stop. It SHALL NOT proceed with a partial list and SHALL NOT report
a planned-nothing outcome as success.

#### Scenario: A well-formed slice list drives the fan-out

- **WHEN** beat 2 returns `PLAN-MULTIPLE-SLICES` followed by three well-formed slice lines
- **THEN** beat 3 runs one member per listed slice, using each line's id, dependencies, and scope

#### Scenario: The fallback sentinel skips beat 3

- **WHEN** beat 2 decides the work is one coherent unit and returns `PLAN-MULTIPLE-FALLBACK`
- **THEN** step 4 does not run — the monolithic folder's `brainstorm.md` is not moved and the folder
  is not deleted — beat 3 is skipped entirely, the outer session invokes `/ptp:plan` once with the
  returned payload as a single ordinary top-level command invocation that runs its own
  `ptp-run-at-model` main run at `/ptp:plan`'s own target, and reports that no split was needed

#### Scenario: An unparseable return is a refusal

- **WHEN** beat 2's return carries no sentinel line, or carries `PLAN-MULTIPLE-SLICES` with zero or
  exactly one slice line, or repeats a slice id, or carries a slice line declaring a dependency on a
  higher-story slice, or carries `PLAN-MULTIPLE-FALLBACK` with no payload line
- **THEN** the command reports a refusal and stops, rather than planning a partial set or reporting
  an empty success

### Requirement: plan-multiple adopts the parallel fan-out contract

`/ptp:plan-multiple` SHALL be the first consumer of the `ptp-parallel-fanout` contract. Before
running beat 3's members it SHALL establish the contract's four safety conditions and SHALL state in
the command where each is established. The conditions are named below solely to record that
establishment; their normative definition remains the `ptp-parallel-fanout` skill's, and the command
SHALL name-and-cite rather than reproduce the contract's rules:

1. **Disjoint writes** — every member's work product is written only within its own pre-allocated
   `openspec/changes/<id>/` folder; no other shared path is written.
2. **No git state change in members** — the branch guard ran once in beat 1 and every member reaches
   only the guard's no-op path.
3. **Order-independent aggregation** — results are sorted by ascending change id before verification
   or reporting.
4. **Join-then-gate** — cross-reference verification and the step-6 report run only after every
   member has returned.

**Effective parallel decision (amended by `0034_03`).** The command SHALL resolve the effective
parallel decision in this precedence order:

1. a **pre-resolved parallel posture** supplied by an orchestrating command, when one is supplied;
2. otherwise the valid `parallel:on|off` token when present;
3. otherwise the resolved `parallel.mode`.

An orchestrating command that has already parsed and stripped the `parallel:on|off` token from the
request text MAY supply the posture it resolved. When a pre-resolved posture is supplied,
`/ptp:plan-multiple` SHALL use it as the effective decision for that invocation and SHALL NOT parse
the request text for a `parallel:` token. A pre-resolved posture and a `parallel:` token SHALL NOT
both be honored in one invocation, and cannot both be present: the orchestrator strips the token
before the handoff, so the request text a delegated `/ptp:plan-multiple` receives is free of it. On a
direct invocation no posture is supplied and the token-then-`parallel.mode` resolution applies
unchanged. Supplying a pre-resolved posture SHALL NOT override the four safety conditions.

When the effective decision is `on` **and** all four conditions hold, members SHALL run concurrently,
capped by `parallel.maxConcurrency` and batched per the contract — the contract's permission to fan
out is exercised, not merely available, so the feature is observable rather than optional. When the
effective decision is `off`, or when any condition is not established, members SHALL run **serially
in ascending story order**, producing the same artifacts and the same report content as before this
change on the all-members-succeed path. Failure handling SHALL be **join-then-gate on both paths**: a
failing member SHALL NOT stop the members after it, on the serial path either, so there is exactly one
failure semantics rather than a second code path. This is the one deliberate divergence from the
pre-change command, which left serial failure handling unspecified. The command SHALL cite the
`ptp-parallel-fanout` skill for the conditions, cap, batching, aggregation, and gate rules rather than
restating them.

An invalid or duplicated `parallel:` token SHALL cause the command to refuse and stop in beat 1,
before the branch guard is evaluated and before any subagent or member is spawned, reporting every
detected candidate. This refusal applies to the direct-invocation path; a delegated invocation
receives stripped text and therefore has no token to refuse. The `fast:` switch SHALL continue to be
parsed independently and unchanged, and `/ptp:plan-multiple` SHALL NOT gain the `model:` override
token.

#### Scenario: Default configuration keeps planning serial

- **WHEN** `/ptp:plan-multiple` runs with no `parallel` key in any config file, no `parallel:`
  token, and no pre-resolved posture
- **THEN** the members run serially in ascending story order and the slices, artifacts, and report
  content are identical to the command's behavior before this change

#### Scenario: Parallel mode on fans out under the cap

- **WHEN** the effective parallel decision is `on`, all four conditions hold, five slices were
  returned, and `parallel.maxConcurrency` resolves to `3`
- **THEN** the members run concurrently in batches of three and then two, each batch joined before
  the next begins

#### Scenario: A per-invocation token overrides the resolved mode

- **WHEN** `parallel.mode` resolves to `off`, no pre-resolved posture is supplied, and the argument
  text contains `parallel:on`
- **THEN** the effective decision for that invocation is `on`, and no config file is read for a
  written value or modified

#### Scenario: A supplied posture takes precedence over the resolved mode

- **WHEN** `/ptp:full-plan` resolves the parallel decision to `on` and invokes `ptp:plan-multiple`
  with stripped request text and that pre-resolved posture, while `parallel.mode` resolves to `off`
- **THEN** the effective decision is `on` and `/ptp:plan-multiple` fans out its per-slice planning
  without re-parsing the request text for a `parallel:` token

#### Scenario: A pre-resolved posture cannot override a failed safety condition

- **WHEN** a pre-resolved posture of `on` is supplied but one of the four safety conditions is not
  established
- **THEN** `/ptp:plan-multiple` runs its members serially in ascending story order

#### Scenario: An invalid token refuses before the branch guard

- **WHEN** the argument text of a direct invocation contains `parallel:true`, or contains both
  `parallel:on` and `parallel:off`
- **THEN** the command refuses and stops before evaluating the branch guard and before spawning
  anything, reporting every detected candidate

### Requirement: Fan-out results are joined, verified, and reported deterministically

After every beat-3 member has returned, `/ptp:plan-multiple` SHALL, in the outer session and in this
order: (1) join all member results, recording a failed or refused member rather than dropping it;
(2) read each slice's `proposal.md`, confirm the split cross-reference line is present, and append it
when missing or thin — the one sanctioned exception to letting `/ptp:plan` author the proposal —
except that when a failed or refused member left no `proposal.md`, the command SHALL record that
slice as unverified and preserve its failure outcome rather than creating a `proposal.md` or
attempting an undefined read; and
(3) emit the step-6 report sorted by **ascending change id**, listing every slice's scope,
dependency, validation result, and recommended apply model/effort, plus every member failure. The
report SHALL also carry two non-member fields:
whether a monolithic plan was deleted (and which id), and — **only when every member succeeded** —
the exact next command `/ptp:apply <first-slice-id>`. When any member failed or was left
cross-reference-unverified, the report SHALL name those slices and SHALL offer **no** apply command,
so a failed run never recommends applying an unplanned slice.

The report's content SHALL be a function of the joined member results, beat-2's deterministic
terminal metadata (the slice list and the monolith-deletion outcome) and the pre-member record check alone, and SHALL NOT vary with
member completion order, so that a parallel run and a serial run over the same joined results produce
the same report content. When any member failed, the command
SHALL NOT report the overall run as successful. The command SHALL NOT invoke or chain `/ptp:apply`
under any circumstance.

#### Scenario: Report order does not follow completion order

- **WHEN** the members for `XXXX_03_*`, `XXXX_01_*`, and `XXXX_02_*` return in that order
- **THEN** the report lists them as `XXXX_01_*`, `XXXX_02_*`, `XXXX_03_*`, with content identical to
  the report the same three member results would have produced in any other completion order

#### Scenario: Cross-reference verification happens after the join

- **WHEN** members are running concurrently
- **THEN** no `proposal.md` is read or amended for cross-reference verification until every member
  has returned

#### Scenario: A failed member is reported, not dropped

- **WHEN** one member fails while the others succeed, leaving no `proposal.md` for its slice
- **THEN** the joined report includes that member's failure, that slice is recorded as
  cross-reference-unverified rather than having a `proposal.md` created for it, the report offers no
  `/ptp:apply` next command, and the overall run is not reported as successful

#### Scenario: A record gap does not depend on completion order

- **WHEN** the record check found no capsule record, and the same member results arrive in two different orders
- **THEN** both reports name the missing record in the same place, with the same content

### Requirement: plan-multiple's report exposes the slice set to an orchestrating caller

`/ptp:plan-multiple`'s step-6 report SHALL present, for every planned slice, its **change id** and its
**one-line scope**, sorted by ascending change id, in a form an orchestrating command can consume
directly — so that `/ptp:full-plan` obtains the slice set from this report and never re-derives it
from `npx openspec list`. On the single-change fallback path the report SHALL name the one change id
that was planned.

The `PLAN-MULTIPLE-SLICES` / `PLAN-MULTIPLE-FALLBACK` sentinels SHALL remain the **internal**
beat-2 → beat-3 handoff defined by `0034_02` and SHALL NOT be relied on by any caller as
`/ptp:plan-multiple`'s return format. This requirement adds no new sentinel and changes neither the
report's existing fields nor the refusal and no-apply-command rules `0034_02` specifies for it.

#### Scenario: An orchestrator reads ids and scopes from the report

- **WHEN** `/ptp:full-plan` delegates to `ptp:plan-multiple` and that command's step-6 report lists
  three slices
- **THEN** `/ptp:full-plan` takes those three change ids and their one-line scopes from the report,
  without parsing any internal beat-handoff sentinel and without calling `openspec list`

#### Scenario: The fallback report still names its change id

- **WHEN** `/ptp:plan-multiple` decides the work is one coherent unit and plans it with a single
  `/ptp:plan`
- **THEN** its report names that one change id, which an orchestrating caller treats as a one-element
  slice set

### Requirement: The decompose run receives the scout map and members do not

`/ptp:plan-multiple` SHALL parse and strip the `scout:on|off` token in beat 1, in the same position as
the `parallel:` parse and on every path, per `ptp-run-at-model`'s scout gate, and SHALL refuse an
invalid token before the branch guard; beat 1's ordering SHALL name the `scout:` parse in sub-step
(1) and SHALL skip only the `parallel:` parse under a supplied posture. With the gate `on`, the outer session SHALL run the brainstorm
scout pre-step on beat 2's `ptp-run-at-model` call, only after beat 1 has passed, and beat 2 SHALL
carry the checked map as part (i) in both directions, inline in `$WORK_PROMPT` under
`roles.main=codex`. No beat-3 member SHALL carry part (i). A fallback `/ptp:plan` SHALL be invoked
with the stripped `scout:` token re-appended when one was given. With the gate `off`, every prompt
SHALL be byte-identical to today's.

#### Scenario: One scout for the decompose run

- **WHEN** `/ptp:plan-multiple scout:on <request>` splits into three slices
- **THEN** one scout runs before beat 2, beat 2 carries its map, and none of the three member prompts carries part (i)

#### Scenario: A guaranteed abort spawns no scout

- **WHEN** beat 1's "implementation already started" STOP fires with the gate `on`
- **THEN** no scout is spawned

### Requirement: An opus re-cut splits only when its cut rule holds

Beat 2 of `/ptp:plan-multiple` SHALL apply every rule below only when the opus re-cut input is present.  Without that input, neither its decompose step nor its decide step SHALL change.

The decompose step SHALL assign every checkbox in the parent's `tasks.md` and every requirement in the parent's spec deltas to exactly one child.  That child's scope SHALL carry their content and every parent-plan constraint on them: scope limits, `design.md` decisions and dependencies.

The decompose step SHALL predict each child's rating by applying the unchanged `commands/effort.md` apply rubric to what that child's scope carries.  A prediction SHALL NOT set any child's model.  Each child's apply model SHALL come only from the `effort.md` its own planner writes.

The decide step SHALL return the slice list only when all four conditions hold:

1. the work is two or more independently-shippable units;
2. no child would declare a `RED` build state;
3. the children predicted `haiku` or `sonnet` hold at least half of the parent's checkboxes;
4. at most one child is predicted `opus`, and that prediction comes from one of the rubric's subject rows (concurrency, security, migration, novel architecture, cross-app coordination), never from size alone.

In every other case the decide step SHALL return `PLAN-MULTIPLE-FALLBACK` and SHALL NOT run the step that deletes or moves anything.  A parent with no checkbox SHALL fall back.

#### Scenario: Every condition holds, so the change splits

- **WHEN** the input is present and a 40-checkbox parent cuts into three children, two predicted `sonnet` with 30 checkboxes and one predicted `opus` for a migration
- **THEN** beat 2 returns `PLAN-MULTIPLE-SLICES` with the three children

#### Scenario: A size-only opus child falls back

- **WHEN** the input is present and one child is predicted `opus` only because it has more than 30 tasks
- **THEN** beat 2 returns `PLAN-MULTIPLE-FALLBACK` and nothing is deleted or moved

#### Scenario: Too few checkboxes move below opus

- **WHEN** the input is present and the children predicted below `opus` hold 12 of the parent's 30 checkboxes
- **THEN** beat 2 returns `PLAN-MULTIPLE-FALLBACK`

#### Scenario: A RED child falls back

- **WHEN** the input is present and one child would declare `RED — … until <sibling>`
- **THEN** beat 2 returns `PLAN-MULTIPLE-FALLBACK`

#### Scenario: A parent constraint travels with its checkbox

- **WHEN** the input is present and a parent `design.md` decision governs two checkboxes
- **THEN** each child that receives one of those checkboxes carries the decision in its scope line

#### Scenario: The prediction does not pick the model

- **WHEN** a child was predicted `sonnet` but its own planner writes `opus.medium` to its `effort.md`
- **THEN** that child applies at `opus.medium`

#### Scenario: No input keeps today's decision

- **WHEN** `/ptp:plan-multiple` runs without the opus re-cut input and the work factors into two slices, one declaring `RED`
- **THEN** beat 2 splits exactly as it does today and predicts no rating

### Requirement: A split parent's stage records are dropped with it

When `/ptp:plan-multiple` step 4 splits a parent that has an `openspec/changes/<id>/` folder, the parent's `stages/` folder SHALL be deleted with it on either split path.

When step 4 moves `brainstorm.md` into another change folder, it SHALL first move `stages/brainstorm-run.json`, if present, unchanged into that folder's `stages/`.  A failed record move SHALL NOT stop the split.  No other `stages/` file SHALL move, and none SHALL move to `openspec/brainstorms/`.

On a path that moves nothing — container mode, a folderless re-cut, or a `PLAN-MULTIPLE-FALLBACK` under the opus re-cut input — the command SHALL leave `stages/` as it is.

#### Scenario: A re-cut drops the parent's stage records

- **WHEN** `/ptp:plan-multiple` re-cuts `0001_03_bulk-load-seam`, whose folder holds `brainstorm.md`, `analysis.md`, `stages/brainstorm.json` and `stages/plan.json`
- **THEN** `brainstorm.md` and `analysis.md` move as before, no child folder and no `openspec/brainstorms/` path holds a `stages/` file from the parent, and the parent folder is gone

#### Scenario: A fresh decomposition does not move stage records into the first slice

- **WHEN** `/ptp:plan-multiple 0090_01_big` splits in fresh mode under new epic `0092`, and `0090_01_big` holds `prompt.md`, `stages/plan.json` and one other file `notes.txt`
- **THEN** `prompt.md` moves into `0092_00_big/`, `notes.txt` moves into `0092_01_…`, and neither `0092_00_big/` nor any slice holds the parent's `stages/plan.json`

#### Scenario: An opus re-cut fallback keeps the stage records

- **WHEN** beat 2 returns `PLAN-MULTIPLE-FALLBACK` under the opus re-cut input for `0001_03_bulk-load-seam`, whose folder holds `stages/plan.json`
- **THEN** `openspec/changes/0001_03_bulk-load-seam/stages/plan.json` is still there afterward

#### Scenario: A moved brainstorm takes its run record along

- **WHEN** a fresh split of `0090_01_big` moves its `brainstorm.md` into `0092_00_big/`, and `0090_01_big/stages/` holds `brainstorm-run.json`, `brainstorm.json` and `plan-run.json`
- **THEN** `0092_00_big/stages/` holds only `brainstorm-run.json`, unchanged

#### Scenario: A brainstorm moved out of the change folders loses its record

- **WHEN** an opus re-cut moves the parent's `brainstorm.md` to `openspec/brainstorms/`
- **THEN** the parent's `stages/brainstorm-run.json` is deleted with the parent

### Requirement: Beat 2 records the capsule it writes

When beat 2 of `/ptp:plan-multiple` writes its decompose capsule into the new epic container, it SHALL save `stages/brainstorm-run.json` in that container right after it, before any member starts.  The record SHALL carry `dispatch` under that field's copy and omit rules.

A failed record write or a left-out `dispatch` SHALL NOT change beat 2's return or add a line to it.

#### Scenario: A container capsule is recorded

- **WHEN** a fresh split of a free-text request writes its capsule into `0092_00_big/` in a Claude run at `opus.high`
- **THEN** `0092_00_big/stages/brainstorm-run.json` is `completed` with `dispatch` `opus` / `high` before any member starts

#### Scenario: A failed record write keeps the slice list valid

- **WHEN** beat 2 cannot write the capsule's record
- **THEN** it still returns only the `PLAN-MULTIPLE-SLICES` block, and the members run

### Requirement: The report names missing brainstorm records

Before any member starts, the outer session SHALL run a record check: when beat 2 put `brainstorm.md` into a change folder, it SHALL read `stages/brainstorm-run.json` there.

Step 6 SHALL report a capsule whose record is missing, unreadable or without a usable `dispatch`, SHALL name a record that moved with its brainstorm, and SHALL relay every record notice a member returned.  None of these SHALL block a step or make the run unsuccessful.

#### Scenario: A missing capsule record is reported

- **WHEN** beat 2 wrote a capsule into `0092_00_big/` and no `stages/brainstorm-run.json` is there
- **THEN** every member still runs, and the report says that the record for `0092_00_big` is missing

#### Scenario: An older parent without a record is not a gap

- **WHEN** a split moves a `brainstorm.md` whose parent holds no `stages/brainstorm-run.json`
- **THEN** the report names the moved file and reports no missing record

#### Scenario: A member's notice is relayed

- **WHEN** a successful member reports that its record has no `dispatch`
- **THEN** the report repeats that notice for its slice, and the slice still counts as a success

### Requirement: plan-multiple accepts an open-findings input

An orchestrating command MAY supply `/ptp:plan-multiple` an explicit list of open review findings beside the request, carried like the pre-resolved parallel posture.  The command SHALL NOT parse the list from the request text, scan it for tokens, or save it as a file.  An absent or empty list SHALL leave every prompt, decision and report as it is without this input.

#### Scenario: No list

- **WHEN** a user types `/ptp:plan-multiple <request>`
- **THEN** no prompt mentions findings, and the report has no findings section

#### Scenario: A finding quotes a token

- **WHEN** a supplied finding contains the text `parallel:on`
- **THEN** the parallel decision does not change, and the text reaches the planners unchanged

### Requirement: The open findings reach every planning run

In every mode, the decompose prompt, every member prompt and the single `/ptp:plan` call on the fallback path SHALL carry the whole list unchanged, under either `roles.main` value.  Each member prompt SHALL require its planner to settle and report the findings as `/ptp:plan` does.

#### Scenario: A re-cut passes the list on

- **WHEN** a re-cut with two findings splits into three children
- **THEN** the decompose prompt and all three member prompts carry both findings

#### Scenario: The fallback passes the list on

- **WHEN** the decompose run returns `PLAN-MULTIPLE-FALLBACK`, without the opus re-cut input
- **THEN** the single `/ptp:plan` call gets the list as an explicit input, and the payload is still one line

### Requirement: The decompose run gives every finding a slice

The decompose run SHALL settle no finding and SHALL add nothing about findings to its return outside the scope text.  On a split, it SHALL place every finding in the scope of each slice it affects, or of the first slice when it affects none.  Each of those scopes SHALL carry the parent text needed to check it.  Findings SHALL NOT change the rules that decide whether to split.

#### Scenario: The parent folder is gone

- **WHEN** a finding is about a decision in the parent's `design.md`, and the split deletes the parent
- **THEN** the scope of each slice the finding affects carries that decision

### Requirement: The report shows every finding's result

With a supplied list, step 6 SHALL list every finding in list order with each slice's result.  A finding is open when no slice resolved or rejected it, or when a slice marks it open or reports no line for it.  While a finding is open, the report SHALL name it and SHALL offer no `/ptp:apply`.  An opus fallback that starts no planner SHALL report every finding open.

#### Scenario: All findings are settled

- **WHEN** every slice gets planned, one slice resolves finding 1, another rejects finding 2, and other results are out of scope
- **THEN** the report shows both results, and offers `/ptp:apply <first-slice-id>`

#### Scenario: Nobody settles a finding

- **WHEN** every member reports finding 2 as out of scope
- **THEN** the report names finding 2 as open, and offers no `/ptp:apply`

### Requirement: The findings list is a report input

As the one exception to the closed input list in "Fan-out results are joined, verified, and reported deterministically", the step-6 report SHALL also depend on a supplied findings list.  It SHALL still not depend on the order in which members finish.

#### Scenario: Member order does not change the findings section

- **WHEN** the same member results arrive in two different orders
- **THEN** both reports list the same findings with the same results, in list order
