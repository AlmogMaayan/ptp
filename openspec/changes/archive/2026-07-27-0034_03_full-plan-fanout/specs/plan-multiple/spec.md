## MODIFIED Requirements

### Requirement: plan-multiple runs as three outer-session beats

`/ptp:plan-multiple` SHALL be structured as three beats:

1. **Beat 1 — outer session**, in this order: parse and strip the per-invocation `parallel:on|off`
   token **unless an orchestrating command supplied a pre-resolved parallel posture, in which case
   this parse SHALL be skipped** (the orchestrator already stripped the token, so there is none to
   find); allocate the epic via `ptp-change-selector`; run the `ptp-branch-guard` preamble once; run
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

#### Scenario: Beat 1 skips the token parse when a posture was supplied

- **WHEN** an orchestrating command invokes `/ptp:plan-multiple` with stripped request text and a
  pre-resolved parallel posture
- **THEN** beat 1 performs no `parallel:` parse or strip, and the rest of its ordering — epic
  allocation, branch guard, step 1's gather-and-gate — is unchanged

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

## ADDED Requirements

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
