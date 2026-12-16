## MODIFIED Requirements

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
