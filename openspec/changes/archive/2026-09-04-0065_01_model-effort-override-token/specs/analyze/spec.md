# analyze — spec delta (0065_01)

## MODIFIED Requirements

### Requirement: Analyze runs its investigation and doc write at opus.high via ptp-run-at-model

`/ptp:analyze` SHALL run its analysis work — input classification, routing, read-only investigation,
resolving-or-allocating the change folder, and writing the analysis doc — through the
`ptp-run-at-model` skill at a **resolved target** — `opus.high` by default, or the valid caller-side
`model:<model>.<effort>` override when one is present (see the "analyze honors the caller-side model:
override token" requirement) — in one foreground main run, rather than inline at whatever model and
effort the session happens to be set to. Root-cause investigation is judgment-carrying work whose
output `/ptp:plan` consumes without re-deriving it, so it SHALL NOT be left at the session's model.

That dispatch SHALL be carried as an **imperative step of `skills/ptp-analyze/SKILL.md`**, the owning
skill `commands/analyze.md` invokes, and SHALL NOT be carried by `commands/analyze.md` itself.
`commands/analyze.md` is an *ordinary* command in the `prompt-compaction` sense — an owning skill
exists for it — so it is bound to exactly the `## Arguments`, `## Owner`, `## Report` sections and
SHALL restate no model-dispatch policy; a non-normative `argument-hint` or `## Arguments` pointer that
names the owning skill without restating the token grammar or any dispatch policy does not violate
this. The owning skill's body executes in the outer session when the command invokes it, which is what
lets the token parse, the branch guard, and the `ptp-run-at-model` invocation all happen outside any
spawned run. A statement that merely *names* the target without instructing the reader to invoke
`ptp-run-at-model` SHALL NOT satisfy this requirement.

The `ptp-branch-guard` preamble SHALL run in the **outer session** before any main work starts. Its
only outer-session predecessor SHALL be the cheap, read-only `model:` parse-and-strip step (see the
"analyze honors the caller-side model: override token" requirement), which runs first and can itself
STOP on an invalid or duplicate token; apart from that step the branch guard remains `/ptp:analyze`'s
outer-session precondition. The command allocates no change id in the outer session (its branch name
is derived from a ≤5-kebab-word summary of the subject per `ptp-branch-guard` *Branch naming* case 3,
not from an id) and asks the user nothing.

Change-folder resolution-or-allocation via `ptp-change-selector` §4, `<subject-slug>` derivation,
folder creation, and the analysis-doc write SHALL all execute **inside** the main run, which SHALL
receive the **token-stripped** subject text (the raw subject with any valid `model:` override
removed). The main run's own `ptp-branch-guard` check SHALL be a no-op and SHALL NOT launch
`ptp-branch-prep`; `skills/ptp-analyze/SKILL.md` SHALL state this.

The outer session SHALL relay the main run's terminal result per `ptp-run-at-model`'s *Result relay*,
keeping `completed`, `refused`, and `needs-human-action` distinguishable.

The investigation methodology, the analysis-doc schema, the target path and filename-collision rule,
the hard rules, and the STOP-and-recommend contract SHALL be unchanged — only the executing context
and the resolved target move. `skills/ptp-run-at-model/SKILL.md`'s representative *Which commands use
this skill* table SHALL list `analyze` in its `opus.high` row, and that file's *Spawn-site audit*
table — whose `opus.high` row is taken from the site **files** themselves and names every one of them
"in full" — SHALL name `ptp-analyze` in that row's `skills/` half, because the file that names the
target is `skills/ptp-analyze/SKILL.md`; this mirrors `ptp-prd`, whose owning skill carries
`/ptp:prd`'s dispatch and is named there beside the command. That is what keeps the enumeration true
once `/ptp:analyze` becomes an `opus.high` spawn site.

#### Scenario: Analyze runs at opus.high regardless of the session model

- **WHEN** the user runs `/ptp:analyze "<subject>"` while the session is on a different model or effort
- **THEN** the investigation and the analysis-doc write run in one foreground `opus.high` main run, and
  the user is not prompted to switch the session model

#### Scenario: The dispatch is wired in the owning skill, not the command file

- **WHEN** a reader looks for the instruction that invokes `ptp-run-at-model` for `/ptp:analyze`
- **THEN** it is an imperative section of `skills/ptp-analyze/SKILL.md`, and `commands/analyze.md`
  still carries only `## Arguments`, `## Owner`, and `## Report`, naming exactly one owning skill and
  restating no model-dispatch policy (a non-normative `argument-hint` or `## Arguments` pointer to the
  owning skill is permitted)

#### Scenario: The model: parse is the only outer-session precondition ahead of the branch guard

- **WHEN** `/ptp:analyze "<subject>"` runs while HEAD is on the base branch
- **THEN** the outer session first parses and strips any `model:` override token, then cuts the feature
  branch via `ptp-branch-guard` (deriving the name from a ≤5-kebab-word summary of the subject and
  launching the `ptp-branch-prep` workflow), then immediately hands the work to `ptp-run-at-model` at
  the resolved target, allocating no change id and evaluating no other precondition in the outer session

#### Scenario: Change-folder resolution and allocation happen inside the main run

- **WHEN** the main run has completed its investigation and must decide whether an active change's
  scope overlaps the subject
- **THEN** that judgment, any `ptp-change-selector` §4 allocation, the folder creation, and the doc
  write all happen inside the main run — which received the token-stripped subject text — and no change
  folder is created in the outer session before the main work starts

#### Scenario: The main run's own branch guard is a no-op

- **WHEN** the `ptp-analyze` skill's investigation-and-write work runs as the main run spawned for
  `/ptp:analyze`
- **THEN** its own `ptp-branch-guard` check is a no-op because HEAD is already on the feature branch,
  and it does not attempt to launch the `ptp-branch-prep` workflow

#### Scenario: An inconclusive analysis is relayed as completed, not refused

- **WHEN** the investigation ends without a firm conclusion and the doc's *Recommended next step* reads
  "Needs more info: <what>"
- **THEN** the outer session relays the main run's own terminal state — `completed` — and surfaces the
  recommendation, rather than re-deriving a refusal from the doc's confidence section

#### Scenario: A refusal is never reported as success

- **WHEN** the main run returns a `refused` or `needs-human-action` terminal state
- **THEN** the outer session surfaces that state and its reason (and, for `needs-human-action`, the
  exact follow-up command) instead of reporting a successful analysis
