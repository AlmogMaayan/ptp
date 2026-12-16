## ADDED Requirements

### Requirement: Spawn prompts instruct batching of independent tool calls

When the main agent is `claude`, the subagent prompt constructed by `ptp-run-at-model` SHALL include
an instruction to issue **independent** tool calls in one message — when several reads, greps, or
other calls do not depend on one another's results, they are to be batched rather than serialized.

The instruction SHALL be scoped explicitly to independent calls and SHALL NOT be phrased as a blanket
directive to batch every call, because batching a call with the call it depends on would be a
correctness error. The instruction SHALL concern the shape of tool calls only and SHALL NOT suggest
performing less investigation, reading fewer files, or truncating work in order to reduce round
trips.

Because every wrapped ptp command spawns its main run through this one site, the instruction SHALL be
stated here once rather than restated in individual command files.

#### Scenario: Every spawned main run receives the batching instruction

- **WHEN** any ptp command runs its work via `ptp-run-at-model` with the main agent resolved to
  `claude`
- **THEN** the spawned subagent's prompt contains the instruction to issue independent tool calls in
  one message

#### Scenario: The instruction does not license batching dependent calls

- **WHEN** a reader consults the instruction's wording
- **THEN** it applies only to calls that do not depend on one another's results, and it does not
  direct the agent to do less work or read fewer files

### Requirement: Callers may pass down already-derived context instead of having it re-derived

This requirement, like the batching instruction above, SHALL apply to the **`main == claude`**
direction only. The `main == codex` direction is a `codex exec` shell-out with its own prompt
discipline and its own model/effort source; it SHALL be given no equivalent part, and this change
makes no claim about it.

When the main agent is `claude`, `ptp-run-at-model` SHALL accept from a caller, as an **optional**
input, context the caller has already derived in its outer session that the main run would otherwise
re-derive — notably the output of `npx -y openspec list` and `npx -y openspec list --specs`. When such
context is supplied, the skill SHALL inline it verbatim into the spawn prompt together with an
instruction to use the inlined snapshot rather than re-running the command.

The subagent SHALL re-run the listing when either of exactly two conditions holds:

1. it has itself created, moved, or deleted anything under `openspec/changes/` during this run, so
   the snapshot is provably stale; or
2. it needs information the snapshot does not carry — for example a `--json` shape, or the `--specs`
   listing when only the plain listing was inlined.

Otherwise the snapshot SHALL be authoritative for the duration of the run. No time-to-live, timestamp,
or fingerprint check SHALL be used.

Those two triggers are scoped to writes the **consuming** run can observe, so they do not by
themselves cover a snapshot invalidated by a *different* run in the same flow. The supplying caller
therefore carries a matching obligation: a caller SHALL NOT supply a capture that its own flow has
already invalidated. When anything under `openspec/changes/` has been created, moved, or deleted
between the capture and the spawn — including by an earlier run the caller itself started — the
caller SHALL re-capture the listing before supplying it, or SHALL supply none and let the spawned run
derive it. A caller SHALL NOT rely on the consuming run's self-scoped trigger 1 to catch a staleness
the caller introduced.

#### Scenario: A caller re-captures after its own flow mutates the change folder

- **WHEN** a caller captured the listing, then a run it started created, moved, or deleted something
  under `openspec/changes/`, and the caller is about to start a further run
- **THEN** the caller re-captures the listing (or supplies none) rather than passing the pre-mutation
  capture down, because the new run did not itself perform the mutation and so would not re-derive on
  trigger 1

The prompt SHALL distinguish a supplied-but-empty snapshot from an absent snapshot, so that a listing
with zero active changes is honored as a value rather than mistaken for missing context.

`ptp-run-at-model` SHALL NOT run `npx openspec list` or any other repository query of its own: the
pass-down is opt-in per caller, so that commands whose work never needs the listing pay nothing. A
caller that supplies no such context SHALL have its spawn prompt unchanged **as regards this
requirement** — part (f) simply absent. This SHALL NOT be read as a guarantee that such a prompt is
byte-identical to today's: the batching instruction above is mandated on every `main == claude` prompt
regardless of whether any context is supplied.

#### Scenario: A supplied snapshot replaces a re-derivation

- **WHEN** a caller that already ran `npx -y openspec list` and `npx -y openspec list --specs` in its
  outer session invokes `ptp-run-at-model` and supplies the captured output
- **THEN** the spawn prompt carries that output inlined, and the subagent uses it instead of running
  either command again

#### Scenario: A subagent that deletes a change folder re-derives

- **WHEN** a subagent working from an inlined snapshot creates, moves, or deletes anything under
  `openspec/changes/` and subsequently needs the listing again
- **THEN** it re-runs the listing rather than relying on the now-stale snapshot

#### Scenario: An empty snapshot is a value, not a missing input

- **WHEN** the caller supplies a listing that reports zero active changes
- **THEN** the subagent treats it as an authoritative empty listing and does not re-derive on that
  basis alone

#### Scenario: A caller with no derived context is unaffected

- **WHEN** a command that never runs `openspec list` invokes `ptp-run-at-model`
- **THEN** no context is inlined, no repository query is performed by the skill, and the spawn prompt
  is unchanged apart from the universally mandated batching instruction

### Requirement: The listing pass-down is wired at the caller that holds the capture and consumed by the callers that would re-derive it

Like the requirement it wires up, this requirement SHALL apply to the **`main == claude`** direction
only; under `main == codex` no context is inlined and no caller obligation arises.

The pass-down has two distinct sides, and a caller SHALL be wired only on the side it can actually
serve, determined by whether the listings run in that command's **outer** session or inside its
spawned main run.

`/ptp:plan-multiple` SHALL be wired on the **passing-down** side: its outer gather-and-gate already
runs `npx -y openspec list` and `npx -y openspec list --specs`, so it SHALL reuse that capture —
rather than re-running either command — when supplying the optional context input to the runs it
starts, subject to the supplying caller's freshness obligation above. Concretely, **on the split
path** its decompose run deletes the monolithic change folder before per-slice planning begins, so the
capture taken before that deletion SHALL NOT be supplied to the per-slice planning runs: the outer
session SHALL re-capture once after the deletion and supply that, or supply none. **On the
fall-back-to-a-single-plan path** the decompose run deletes nothing and starts no per-slice runs, so
no second capture SHALL be required. The saving is therefore bounded — at most two captures per flow
instead of one per planning run — and SHALL NOT be described as one capture serving every run
unconditionally.

Today the only run that can actually receive a snapshot is a run `/ptp:plan-multiple` starts: its
decompose run and its per-slice `/ptp:plan` runs. `/ptp:brainstorm` is wired on the consuming side for
uniformity of the contract, and its wiring is currently unexercised because no command supplies it a
snapshot; this SHALL be stated rather than implied, and `/ptp:brainstorm` SHALL NOT be described as
running as a `/ptp:plan-multiple` member.

`/ptp:plan` and `/ptp:brainstorm` run those listings **inside** their spawned main run, not in their
outer session, so they SHALL be wired on the **consuming** side instead: wherever their work would run
the listings, they SHALL use an inlined snapshot when one was supplied and SHALL run the listings
themselves when none was. The wiring SHALL preserve each command's existing posture rather than change
it — `/ptp:brainstorm` step 2 runs the listings unconditionally, whereas `/ptp:plan`'s autonomous
brainstorming only says the run **MAY** load that context, so the snapshot SHALL substitute for the
listings only on the occasions the run would have loaded them, and SHALL NOT be turned into an
obligation to consult context it would otherwise have skipped. Neither command SHALL be described as
passing context down, and neither SHALL add an outer-session `openspec list` call in order to become a
passer-down — that would add the `npx` cold start this change exists to remove.

Consequently a standalone `/ptp:plan` or `/ptp:brainstorm` invocation SHALL behave exactly as it does
today apart from the universal batching instruction, and the saving SHALL be realized on the
`/ptp:plan-multiple` split path.

#### Scenario: plan-multiple reuses its outer capture, re-capturing across its own deletion

- **WHEN** `/ptp:plan-multiple` has run both listings in its outer gather-and-gate, starts its
  decompose run, and that run decides to split
- **THEN** the decompose run receives that capture inlined and does not re-run the listings; and after
  it deletes the monolithic change folder, the outer session re-captures once before supplying
  context to the per-slice planning runs, rather than passing the pre-deletion capture down

#### Scenario: The fall-back path needs no second capture

- **WHEN** the decompose run falls back to a single `/ptp:plan` — deleting nothing and starting no
  per-slice planning runs
- **THEN** no re-capture is performed, because nothing under `openspec/changes/` was mutated and no
  further run is supplied

#### Scenario: A per-slice plan run consumes the snapshot it is given

- **WHEN** a per-slice `/ptp:plan` run started by `/ptp:plan-multiple` carries an inlined listing
  snapshot and its work reaches the point at which it would load that context
- **THEN** it uses that snapshot in place of running `npx -y openspec list` and
  `npx -y openspec list --specs`

#### Scenario: brainstorm's consumer wiring exists but has no supplier today

- **WHEN** the consuming side of `/ptp:brainstorm` is documented
- **THEN** it is recorded that no current command supplies it a snapshot — `/ptp:plan-multiple`'s
  members are `/ptp:plan` runs — so its wiring is uniform-contract groundwork rather than a realized
  saving, and it is not claimed to run as a `/ptp:plan-multiple` member

#### Scenario: The consumer wiring does not convert a MAY into a SHALL

- **WHEN** `/ptp:plan`'s autonomous brainstorming, which today **MAY** load the listings, is wired to
  consume a snapshot
- **THEN** it remains free not to load that context at all, and the snapshot only replaces the
  listings on the occasions it would have run them

#### Scenario: A standalone plan or brainstorm run is unchanged

- **WHEN** `/ptp:plan` or `/ptp:brainstorm` is invoked directly, with no snapshot supplied
- **THEN** it loads the listings exactly as it does today — unconditionally for `/ptp:brainstorm`,
  discretionarily for `/ptp:plan` — and no outer-session listing call is added to either command

### Requirement: Stage targets follow cheapest-model-that-suffices without downgrading judgment

`ptp-run-at-model` SHALL state, in one place, the rule for choosing a stage target: name the cheapest
model that suffices for the **work**, not for the command's importance — the reasoning that already
pins `ptp-branch-prep` to `haiku` as pure git plumbing. A step SHALL qualify as mechanical only when
it is fully specified, leaves no design judgment, and has a single verifiable correct outcome.

The rule SHALL include a prohibition: a step that carries judgment — planning, decomposition, review,
or any step whose output another step trusts without re-checking — SHALL NOT be downgraded to a
cheaper model. Applying the rule SHALL NOT require any existing site to change; concluding that no
existing spawn site qualifies for a downgrade SHALL be a valid outcome.

#### Scenario: A mechanical step may be named at the cheapest model

- **WHEN** a step is fully specified, leaves no design judgment, and has a single verifiable correct
  outcome
- **THEN** it may be targeted at the cheapest model that performs it correctly, following the
  `ptp-branch-prep`-at-`haiku` precedent

#### Scenario: A judgment-carrying step is never downgraded

- **WHEN** a planning, decomposition, or review step is considered for a cheaper target
- **THEN** the rule forbids the downgrade, because downstream steps trust that output without
  re-deriving it

#### Scenario: An audit that changes nothing is a valid result

- **WHEN** the existing spawn sites are audited against the rule and none meets the mechanical test
- **THEN** no site is changed and the nil result is recorded, rather than a downgrade being made in
  order to produce a visible change
