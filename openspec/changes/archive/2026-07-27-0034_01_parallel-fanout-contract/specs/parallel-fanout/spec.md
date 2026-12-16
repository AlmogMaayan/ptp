## ADDED Requirements

### Requirement: Single canonical contract for parallel fan-out

The system SHALL provide a single canonical skill (`ptp-parallel-fanout`) that owns the contract
under which a ptp command MAY run several `ptp-run-at-model` main runs concurrently — the same
single-source-of-truth pattern as `ptp-branch-guard` (branch safety), `ptp-codex-mode` (the reviewer
gate), and `ptp-agent-roles` (role resolution). Commands SHALL reference this skill rather than
restating fan-out rules. The skill SHALL be a pure prose contract: it SHALL NOT spawn, SHALL NOT run
git, SHALL NOT probe any CLI, and SHALL edit nothing.

The skill SHALL state that each fan-out member is exactly **one** `ptp-run-at-model` main run,
started by the outer session in whichever direction `ptp-agent-roles` resolves: when the main agent
is `claude`, one foreground Agent-tool subagent at the target model with the effort directive
injected; when the main agent is `codex`, one write-capable `codex exec` main run — never an
Agent-tool subagent. In either direction the member runs the wrapped command's work inline without
starting a further main run, so a `claude` member consumes exactly one Agent nesting level and
fan-out changes only whether such invocations overlap in time. The invariant SHALL be stated as
**one main run per invocation**, not as "one foreground subagent" universally.

#### Scenario: Commands reference the skill rather than restating fan-out rules

- **WHEN** a ptp command needs to run several per-item main runs concurrently
- **THEN** it references the `ptp-parallel-fanout` skill for the safety conditions, the concurrency
  cap, the aggregation rule, and the gate rule, rather than restating any of them

#### Scenario: The skill performs no side effects

- **WHEN** the `ptp-parallel-fanout` skill is consulted
- **THEN** it resolves configuration and states obligations only — it spawns nothing, runs no git
  command, probes no CLI, and writes no file

### Requirement: Four safety conditions gate every fan-out

The `ptp-parallel-fanout` skill SHALL define exactly four conditions that a caller MUST establish
**before** fanning out, and SHALL require that a caller unable to establish all four runs its items
**serially** instead:

1. **Write sets are provably disjoint by construction** — each member's write set is a distinct
   filesystem subtree known before the fan-out begins, not merely unlikely to overlap. Per-slice
   OpenSpec change folders (`openspec/changes/<id>/`) with **pre-allocated** change ids SHALL be
   named as the canonical qualifying case; shared source code SHALL be named as not qualifying.

   The condition SHALL be scoped to the **work product** a member writes. Writes a member makes into
   the shared `ptp-telemetry` store through that store's **existing protocols, already specified to
   be concurrency-safe**, SHALL be named as an explicit exception that does **not** defeat this
   condition — covering both the append-only NDJSON ledger (every write a single append of one
   complete line; no writer reads before writing; no writer rewrites an existing line) and its
   documented CSV dual-writes, whose uniquely-named-temp-plus-atomic-rename initialization is
   specified precisely to survive writers racing to create the header. The exception SHALL be
   closed: it covers the `ptp-telemetry` store only, admits nothing by analogy, and a member writing
   any other shared path fails the condition. Adding a further store SHALL require amending this
   contract.
2. **No member performs a git state change** — no branch cut, stash, checkout, or commit. The
   `ptp-branch-guard` preamble SHALL run once, up front, in the outer session, and every member
   SHALL reach only the guard's no-op path.
3. **Aggregation is order-independent** — members MAY finish in any order; results SHALL be joined
   and then sorted by ascending change id (story order) before any report is emitted, so the report
   is byte-stable regardless of completion order.
4. **Gate semantics are join-then-gate** — a gate that was previously fail-fast ("stop before
   starting the next item") SHALL become "join every member, then gate the joined set". The skill
   SHALL state explicitly that this preserves the safety property (never proceed past a failed
   gate) and knowingly gives up the economy property (later members' work is spent before an
   earlier failure is known).

The conditions SHALL be stated as caller obligations in prose; the skill SHALL NOT claim any runtime
enforcement mechanism.

#### Scenario: Disjoint change folders qualify

- **WHEN** a caller fans out one main run per slice, each writing only into its own pre-allocated
  `openspec/changes/<id>/` folder, with the branch guard already run once in the outer session and
  no member performing any other git state change, with the caller sorting the joined results by
  ascending change id before reporting, and with its gate applied over the joined set rather than
  before each next start
- **THEN** all four conditions are established and the caller MAY fan out

#### Scenario: Shared source files do not qualify

- **WHEN** a caller would fan out members that write source files under a shared working tree
- **THEN** condition 1 is not established and the caller runs the members serially, regardless of
  the resolved `parallel.mode` or any `parallel:on` token

#### Scenario: Report ordering does not depend on completion order

- **WHEN** members for `XXXX_03_*`, `XXXX_01_*`, and `XXXX_02_*` finish in that order
- **THEN** the joined report lists them as `XXXX_01_*`, `XXXX_02_*`, `XXXX_03_*` — sorted by
  ascending change id, byte-identical to the report a serial run would have produced

#### Scenario: A failed member gates the joined set rather than the next start

- **WHEN** one member of a fan-out fails its gate while later members are already running
- **THEN** every member is joined first and the gate is then applied over the whole joined set, so
  the caller does not proceed past the failed gate

### Requirement: parallel.mode and parallel.maxConcurrency resolve from layered config

The `ptp-parallel-fanout` skill SHALL resolve `parallel.mode` and `parallel.maxConcurrency` by
reading the global config (`~/.claude/ptp/config.json`) then the project config
(`<repo>/.claude/ptp/config.json`), with the project value overriding the global value key-by-key —
the same layered, forgiving reader `ptp-agent-roles` uses for `roles.main`.

`parallel.mode` SHALL be one of `on` or `off`, defaulting to `off`. `parallel.maxConcurrency` SHALL
be an integer in the inclusive range 1 to 10, defaulting to `3`. Each layer whose file is missing,
whose key is absent, whose JSON is unparseable, or whose value is out of range or of the wrong type
SHALL leave the previously resolved value unchanged; a valid global value SHALL NOT be overridden by
a missing or malformed project layer. Resolution SHALL NOT throw and SHALL NOT stop the command over
a configuration typo.

The concurrency cap SHALL bound how many members run simultaneously; when there are more members
than the cap, they SHALL be run in successive **batches**, each batch joined before the next begins.
Aggregation SHALL be unaffected by batching — every batch's results accumulate into one set that is
sorted once, at the end.

#### Scenario: Project value overrides global

- **WHEN** the global config sets `parallel.mode` to `off` and the project config sets it to `on`
- **THEN** the resolved mode is `on`

#### Scenario: No valid value anywhere yields the documented defaults

- **WHEN** neither config layer supplies a valid `parallel.mode` or `parallel.maxConcurrency`
- **THEN** the resolved values are `off` and `3`, and the command proceeds without stopping

#### Scenario: An out-of-range concurrency value is ignored, not fatal

- **WHEN** a config layer sets `parallel.maxConcurrency` to `0`, `-1`, `2.5`, `"3"`, or `11`
- **THEN** the previously resolved value (ultimately the default `3`) stands and the command
  proceeds without stopping

#### Scenario: More members than the cap run in batches

- **WHEN** seven members are fanned out with `parallel.maxConcurrency` resolved to `3`
- **THEN** they run as batches of three, three, and one — each batch joined before the next begins —
  and the final joined report is sorted by ascending change id across all batches

### Requirement: Per-invocation parallel:on|off token

The `ptp-parallel-fanout` skill SHALL define a per-invocation `parallel:on` / `parallel:off` token
whose grammar, two-stage detect-then-validate recognition, lowercase-prefix-only candidate rule,
at-most-one-candidate rule with all-candidates reporting on refusal, recognized-but-invalid refusal
behavior, and outer-session strip-before-use ordering SHALL be defined **by reference** to the
`fast:` switch contract in `skills/ptp-run-at-model/SKILL.md`, restating only the deltas rather than
duplicating those mechanics.

The stated deltas SHALL be: a valid token overrides the resolved `parallel.mode` for that invocation
only and persists nothing; an absent token means the resolved config applies, whereas an explicit
`parallel:off` means serial regardless of config; and the token is independent of `fast:` and
`model:` — any combination MAY appear in one argument text, all are stripped, and an invalid
candidate of any kind refuses.

A valid `parallel:on` SHALL NOT override the four safety conditions: when any condition is
unestablished the caller SHALL run serially even though the token requested parallelism.

**In this change no command SHALL parse or honor the token.** The token's contract SHALL be defined
only; its first consumer arrives in a later change.

#### Scenario: A valid token overrides resolved config for one invocation

- **WHEN** `parallel.mode` resolves to `off` and a caller's argument text contains `parallel:on`
- **THEN** the effective decision for that invocation is `on`, and nothing is written to any config
  file

#### Scenario: An absent token differs from an explicit off

- **WHEN** `parallel.mode` resolves to `on` and the argument text contains no `parallel:` token
- **THEN** the effective decision is `on`; **AND WHEN** the argument text contains `parallel:off`
  instead, the effective decision is `off`

#### Scenario: An invalid token refuses before anything is spawned

- **WHEN** a caller's argument text contains `parallel:true`, or contains both `parallel:on` and
  `parallel:off`
- **THEN** the caller refuses and stops, reporting every detected candidate and the two valid values
  (`on`, `off`), before any branch guard evaluation and before any subagent spawn — never silently
  falling back to a default

#### Scenario: A non-lowercase prefix falls through as absent

- **WHEN** the argument text contains `Parallel:on`
- **THEN** no candidate is detected and the resolved `parallel.mode` applies unchanged, mirroring
  the `fast:` and `model:` case rule

#### Scenario: The token cannot override a failed safety condition

- **WHEN** `parallel:on` is supplied but the members' write sets are not provably disjoint
- **THEN** the caller runs the members serially

### Requirement: The contract reserves a dependency-wave variant without specifying it

The `ptp-parallel-fanout` skill SHALL name **dependency-wave fan-out** — grouping members into waves
by declared dependency and running each wave concurrently — as a permitted future variant of this
contract, to be used if per-item independence ever fails to hold. The skill SHALL NOT specify the
wave mechanism in this change, and no caller SHALL implement it here.

#### Scenario: Waves are named but unspecified

- **WHEN** a reader consults the `ptp-parallel-fanout` skill for how to handle members that are not
  mutually independent
- **THEN** the skill names dependency-wave fan-out as the reserved fallback shape and states that it
  is not specified or implemented in this change

### Requirement: This change wires no consumer and changes no behavior

This change SHALL define the fan-out contract only. It SHALL NOT modify `/ptp:plan-multiple`,
`/ptp:full-plan`, `skills/ptp-full/SKILL.md`, `/ptp:apply`, `workflows/ptp-full-apply.js`,
`ptp-branch-guard`, `ptp-review-loop`, or `ptp-codex-mode`. No command SHALL **resolve or consume**
`parallel.mode` or `parallel.maxConcurrency` for fan-out or scheduling control, and no command SHALL
parse the `parallel:` token, as a result of this change. `/ptp:config` reading a key's current value
before editing it, and writing the value the user selects, is the config **editor's** behavior and is
expressly permitted — it is not a consumer of the setting. The
shipped default `parallel.mode` SHALL remain `off`. Every existing ptp flow SHALL remain
byte-identical in its **execution** behavior — what it runs, in what order, with what concurrency —
to its behavior before this change. The single intended user-visible difference is that `/ptp:config`
offers two additional parameters in its selection menu; no other command's prompts, output, or
sequencing changes.

The `ptp-parallel-fanout` skill SHALL carry an explicit statement that this change defines the
contract only and names the later change that first consumes it — mirroring the statement
`skills/ptp-agent-roles/SKILL.md` carries from change `0027_01`.

#### Scenario: No consumer reads the new configuration

- **WHEN** the repository is searched for readers of `parallel.mode`, `parallel.maxConcurrency`, or
  the `parallel:` token
- **THEN** the only match that governs behavior is the `ptp-parallel-fanout` skill's own contract
  definition — no command or other skill consumes them; `/ptp:config`'s registry entry, prompt, and
  merge-write are editor surfaces and are not such a consumer

#### Scenario: Default behavior is unchanged

- **WHEN** a user runs any ptp command other than `/ptp:config` after this change with no `parallel`
  key in any config file
- **THEN** the command behaves byte-identically to its behavior before this change; **AND WHEN** the
  user runs `/ptp:config`, the only difference is the two additional parameters offered in its menu

### Requirement: Concurrent telemetry ledger writes are verified, not modified

This change SHALL record a verified finding that `ptp-telemetry`'s existing append protocol is
already safe for concurrent writers — every write being a single append of one complete line, no
writer reading the ledger before writing, and no writer rewriting an existing line — and SHALL make
no change to the telemetry skill, its store layout, or the `telemetry` capability. If verification
were instead to find a gap, the contract SHALL require stopping and raising it as a separate change
rather than modifying telemetry from this change.

#### Scenario: Verification confirms the existing protocol suffices

- **WHEN** the telemetry append protocol is checked against concurrent fan-out members writing
  ledger lines
- **THEN** the finding is recorded that the existing single-append-per-line protocol is sufficient,
  and no telemetry file or spec is modified

#### Scenario: Telemetry-enabled members still satisfy write-disjointness

- **WHEN** `telemetry.mode` resolves to `on` and every fan-out member therefore writes into the
  shared per-epic telemetry store — appending ledger lines and their CSV dual-write rows — in
  addition to writing its own change folder
- **THEN** condition 1 is still established, because those writes go only through the store's
  enumerated concurrency-safe protocols, and the members' work products remain disjoint
