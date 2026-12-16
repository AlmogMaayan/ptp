## ADDED Requirements

### Requirement: plan-multiple runs as three outer-session beats

`/ptp:plan-multiple` SHALL be structured as three beats:

1. **Beat 1 — outer session**, in this order: parse and strip the per-invocation `parallel:on|off`
   token; allocate the epic via `ptp-change-selector`; run the `ptp-branch-guard` preamble once; run
   step 1's gather-and-gate including the guaranteed-abort "implementation already started" STOP.
   Epic allocation SHALL precede the guard because the guard derives a fresh-request branch name
   (`ptp/epic-XXXX`) from the allocated epic. No main run of any kind SHALL be started before this
   beat completes.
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
member consumes exactly one Agent nesting level. Members SHALL run at the `opus.high` target (or its
`codex.model`/`codex.reasoningEffort` equivalent in the `codex` direction), because a slice's
`effort.md` does not exist at planning time.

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
   `openspec/changes/<id>/` folder. Writes into the shared `ptp-telemetry` store through that
   store's enumerated concurrency-safe protocols are the contract's closed exception per `0034_01`
   and SHALL NOT be treated as defeating this condition; no other shared path is written.
2. **No git state change in members** — the branch guard ran once in beat 1 and every member reaches
   only the guard's no-op path.
3. **Order-independent aggregation** — results are sorted by ascending change id before verification
   or reporting.
4. **Join-then-gate** — cross-reference verification and the step-6 report run only after every
   member has returned.

The command SHALL resolve the effective parallel decision as the valid `parallel:on|off` token when
present, otherwise the resolved `parallel.mode`. When the effective decision is `on` **and** all four
conditions hold, members SHALL run concurrently, capped by `parallel.maxConcurrency` and batched per
the contract — the contract's permission to fan out is exercised, not merely available, so the
feature is observable rather than optional. When the effective decision is `off`, or when any condition is not established, members
SHALL run **serially in ascending story order**, producing the same artifacts and the same report
content as before this change on the all-members-succeed path. Failure handling SHALL be
**join-then-gate on both paths**: a failing member SHALL NOT stop the members after it, on the serial
path either, so there is exactly one failure semantics rather than a second code path. This is the
one deliberate divergence from the pre-change command, which left serial failure handling
unspecified. The command SHALL cite the `ptp-parallel-fanout` skill for the
conditions, cap, batching, aggregation, and gate rules rather than restating them.

An invalid or duplicated `parallel:` token SHALL cause the command to refuse and stop in beat 1,
before the branch guard is evaluated and before any subagent or member is spawned, reporting every
detected candidate. The `fast:` switch SHALL continue to be parsed independently and unchanged, and
`/ptp:plan-multiple` SHALL NOT gain the `model:` override token.

#### Scenario: Default configuration keeps planning serial

- **WHEN** `/ptp:plan-multiple` runs with no `parallel` key in any config file and no `parallel:`
  token
- **THEN** the members run serially in ascending story order and the slices, artifacts, and report
  content are identical to the command's behavior before this change

#### Scenario: Parallel mode on fans out under the cap

- **WHEN** the effective parallel decision is `on`, all four conditions hold, five slices were
  returned, and `parallel.maxConcurrency` resolves to `3`
- **THEN** the members run concurrently in batches of three and then two, each batch joined before
  the next begins

#### Scenario: A per-invocation token overrides the resolved mode

- **WHEN** `parallel.mode` resolves to `off` and the argument text contains `parallel:on`
- **THEN** the effective decision for that invocation is `on`, and no config file is read for a
  written value or modified

#### Scenario: An invalid token refuses before the branch guard

- **WHEN** the argument text contains `parallel:true`, or contains both `parallel:on` and
  `parallel:off`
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
report SHALL continue to carry the two non-member fields the pre-change command's step 6 required:
whether a monolithic plan was deleted (and which id), and — **only when every member succeeded** —
the exact next command `/ptp:apply <first-slice-id>`. When any member failed or was left
cross-reference-unverified, the report SHALL name those slices and SHALL offer **no** apply command,
so a failed run never recommends applying an unplanned slice.

The report's content SHALL be a function of the joined member results plus beat-2's deterministic
terminal metadata (the slice list and the monolith-deletion outcome) alone, and SHALL NOT vary with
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
