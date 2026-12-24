# effort-rubric Specification

## Purpose
TBD - created by archiving change 0043_01_opus-medium-effort-rubric. Update Purpose after archive.

## Requirements

### Requirement: The model+effort decision table is a non-exhaustive anchor set covering opus.medium and sonnet.low

The model+effort rubric SHALL be stated authoritatively in `commands/effort.md` (step 3's signal
table and step 4's decision table) and SHALL have **no mirror**. `commands/plan.md` SHALL point at
`commands/effort.md` as the rubric's only owner and SHALL contain no copy of the signal table, the
decision table, the effort dial definitions, or the round-down trigger.

Model and effort SHALL be two independent dials. The step-4 decision table SHALL be presented as a set
of **non-exhaustive calibration anchors**, not as an enumeration of the legal pairs: any
`{model}` × `{effort}` combination SHALL be a valid recommendation when the two dials independently
point there. Where more than one row matches a change, the row with the **more specific condition**
SHALL win; the `sonnet | low` and `opus | medium` rows SHALL be understood as strictly narrower than the
rows they overlap, so a change matching both a broad row and one of them resolves to the narrower row.
Row order SHALL remain a capability ladder and SHALL NOT be read as a first-match order. The valid effort
tokens SHALL remain exactly `low`, `medium`, `high`, and `xhigh`, and the valid models SHALL remain exactly
`haiku`, `sonnet`, and `opus` — this requirement adds no token and removes none from **line 1**.

This capability governs the `{model}.{effort}` pair written to **line 1** of
`openspec/changes/<id>/effort.md`, which is a **complexity recommendation** in Claude vocabulary. A
second **Codex** line is governed by the separate "Codex-flavored per-change rubric" requirement below.
`/ptp:effort` apply mode SHALL NOT resolve `roles.main`: both lines are written on every apply run
regardless of the resolved main agent, so the resolution would have no observable effect on the output.

The decision table SHALL contain a row recommending `opus` with effort `medium`, conditioned on the
compound condition that an opus trigger has fired (broad blast radius or opus-triggering subject
matter) **and** `tasks.md` leaves no design judgment open. That row's condition SHALL itself exclude the
executional-risk categories (concurrency, invariants, security, auth, data migration), so an
executional-risk change SHALL NOT reach `opus.medium` by matching this row; it SHALL continue to match
the pre-existing `Security / concurrency / migration (any size)` row or the deep/subtle `xhigh` row. The
decision table SHALL also contain a row recommending `sonnet` with effort `low` for mechanical work in a
sonnet-scope change whose `tasks.md` leaves no design judgment open. Both rows SHALL express that condition
with the same wording the round-down trigger uses, so that each is demonstrably the narrower of the rows it
overlaps and demonstrably already carries the trigger's condition.
Both rows SHALL be positioned so the table continues to read top-to-bottom in increasing capability:
`haiku·low`, `sonnet·low`, `sonnet·medium`, `sonnet·high`, `opus·medium`, `opus·high`, `opus·high`,
`opus·xhigh`.

No pre-existing row SHALL change its condition text, its recommended model, or its effort. The opus
triggers in `commands/effort.md` step 3 (concurrency/locking/race conditions, security/auth/
permissions/encryption, database migration/schema change, novel architecture pattern, cross-app or
cross-service coordination) SHALL remain unweakened.

The persisted output contract SHALL be: `openspec/changes/<id>/effort.md` contains **exactly two lines**,
each followed by a trailing newline, and nothing else — no blank line, no justification, and no headers.
**Line 1** is `{model}.{effort}`, lowercase and dot-joined with no prefix, suffix, label, or backticks —
the Claude recommendation, byte-identical to the previous single-line contract. **Line 2** is the Codex
recommendation defined by the "Codex-flavored per-change rubric" requirement below. `/ptp:effort`'s
on-screen report SHALL be the single line `effort: <model>.<effort>` taken from line 1.

#### Scenario: An opus-triggering change with a fully-specified tasks.md reaches opus.medium from the table

- **WHEN** a change has broad blast radius or contract subtlety sufficient to fire an opus trigger, and
  its `tasks.md` names the file to touch, the concrete edit, and the verification for each task
- **THEN** the recommendation resolves to `opus.medium` directly from a decision-table row, with no
  manual override of the table, and line 1 of `effort.md` reads exactly `opus.medium`

#### Scenario: A pair absent from the table is still a legal recommendation

- **WHEN** the two dials independently point to a `{model}` × `{effort}` combination that no table row
  enumerates
- **THEN** that combination is a valid recommendation, because the table is stated to be a
  non-exhaustive anchor set rather than the list of legal pairs

#### Scenario: A newly written effort.md is one line

- **WHEN** `/ptp:effort` or `/ptp:plan` writes `openspec/changes/<id>/effort.md`
- **THEN** the Claude recommendation on **line 1** is exactly one `{model}.{effort}` line, lowercase and
  dot-joined with no prefix, suffix, label, or backticks, and **line 2** carries the
  `{codex-model}--{codex-effort}` Codex recommendation — each with a trailing newline and nothing else
  (no justification, no third line)

#### Scenario: Existing consumers parse the one-line file unchanged

- **WHEN** `ptp-run-at-model`'s Claude read-from-`effort.md` target or `full-apply-review-target`'s
  review-model derivation reads `effort.md`
- **THEN** each parses **line 1** exactly as before and resolves the same target it would have resolved
  from the former single-line file, unaffected by the added line 2

#### Scenario: A legacy multi-line effort.md still resolves

- **WHEN** a consumer reads an `effort.md` written under a previous contract (a single Claude line, or
  the older two-part shape) that carries no parseable Codex line 2
- **THEN** the Claude direction still parses line 1 and resolves normally, and the Codex apply consumer
  finds no parseable line 2 and falls back to its command-tier default — landing this change rewrites no
  existing `effort.md`, which gains a line 2 only when `/ptp:effort` or `/ptp:plan` is re-run over it

### Requirement: A tasks.md detail round-down trigger governs the effort dial and outranks the round-up rule

The rubric SHALL define a **round-down trigger** stated once in `commands/effort.md` step 4, below the
decision table, and mirrored nowhere. The step-3 signal row for a detailed `tasks.md` SHALL point at that
trigger rather than restating it as independent advisory prose.

The trigger SHALL fire when `tasks.md` is written at a level of detail that leaves no design judgment
open during implementation — each task naming the file to touch, the concrete edit to make, and how to
verify it, so the implementer transcribes decisions rather than making them. The verification half of
that test SHALL be satisfiable either per task or by a verification section that maps back to the same
edits and to the change's stated outcomes — `proposal.md > Success criteria` where that conditional section
exists, and otherwise the automated checks the change's own verification depends on; a per-task `Verify:`
clause SHALL NOT be required literally on every task. The test SHALL be about whether any decision is left
open, not about the presence of a keyword. When it fires, the EFFORT
dial SHALL be rounded down exactly one step (`xhigh`→`high`, `high`→`medium`, `medium`→`low`), and the
reasoning that selects the dial SHALL rest on the trigger.

The "SHALL say so" obligation SHALL be discharged **wherever a justification exists**, and only there. In
**apply** mode no justification exists: `effort.md` persists none and the on-screen report is the single
line `effort: <model>.<effort>`, so the obligation binds the internal reasoning that picks the dial and
produces no output of its own. In **fix** mode, whose two-part block carries a justification, that
justification SHALL name the trigger. Neither mode SHALL be read as requiring a justification line in
`effort.md` or a second reported line in apply mode.

The round-down SHALL NOT be applied twice on the same condition. The `sonnet | low` and `opus | medium`
rows already encode this trigger in their own conditions, so when the selected anchor row is one of
those two, the row's effort SHALL be taken as written and SHALL NOT be lowered again — an
`opus | medium` match resolves to `opus.medium`, never to `opus.low`. The rubric prose SHALL state this
explicitly.

The trigger SHALL be bounded by four conditions:

1. **EFFORT dial only.** It SHALL NEVER lower the MODEL dial. A fired opus trigger SHALL still resolve
   to `opus`.
2. **One step, never two.** `xhigh` SHALL round down to `high` and never to `medium`; `low` SHALL be
   the floor.
3. **Precedence.** When a change straddles two levels **and** this trigger fires, this trigger SHALL
   win on the EFFORT dial, and wherever a justification is emitted (fix mode) it MUST name the
   trigger. The round-up rule SHALL retain full
   force on the MODEL dial, and SHALL retain force on the EFFORT dial for straddles unrelated to
   `tasks.md` detail. The round-up rule SHALL NOT be deleted, narrowed, or re-scoped.
4. **Executional-risk carve-out.** The trigger SHALL NOT fire when the risk is executional rather than
   design. Concurrency, invariants, security, auth, and data migration SHALL keep their `high` or
   `xhigh` effort regardless of how precisely `tasks.md` is written.

#### Scenario: The round-down trigger outranks a competing round-up

- **WHEN** a change straddles two levels on the effort dial, so the round-up rule would raise it, and
  its `tasks.md` simultaneously leaves no design judgment open
- **THEN** the effort dial rounds down one step rather than up; in fix mode the emitted justification names
  the round-down trigger, and in apply mode the single reported `effort: <model>.<effort>` line carries the
  rounded-down value with no justification line added

#### Scenario: The trigger never lowers the model dial

- **WHEN** the round-down trigger fires on a change whose subject matter fired an opus trigger
- **THEN** the model remains `opus` and only the effort token is lowered, most commonly producing
  `opus.medium`

#### Scenario: Executional risk blocks the round-down

- **WHEN** a concurrency, invariants, security, auth, or data-migration change has a `tasks.md` that
  names the file, the edit, and the verification for every task
- **THEN** the round-down trigger does not fire, the change does not match the `opus | medium` row
  (whose condition excludes those categories), and the recommendation keeps its `high` or `xhigh`
  effort

#### Scenario: The round-down is not applied a second time to a row that already encodes it

- **WHEN** a change matches the `opus | medium` row (an opus trigger fired and its `tasks.md` leaves no
  design judgment open), which is the same condition the round-down trigger fires on
- **THEN** the recommendation is `opus.medium` — the row's effort stands as written and the trigger is
  not applied again to produce `opus.low`

#### Scenario: The round-down is capped at one step

- **WHEN** the round-down trigger fires on a change whose anchor row recommends `xhigh`
- **THEN** the effort resolves to `high`, never to `medium` or lower

#### Scenario: The trigger's test survives a proposal with no Success criteria section

- **WHEN** the change's compact `proposal.md` carries no `## Success criteria` section and its `tasks.md`
  discharges verification per task
- **THEN** the trigger's verification half is satisfied by those per-task checks, and the absence of the
  section neither blocks nor forces the round-down

### Requirement: /ptp:effort has a fix-scoped mode selected by an explicit token

`/ptp:effort` SHALL support two modes: `apply` (the default) and `fix`. The mode SHALL be selected
by an explicit `mode:` token in the invocation — `mode:fix` selecting fix mode, `mode:apply`
spelling the default. The `mode:` token SHALL be recognized and removed from the invocation
arguments **before** the remainder is resolved as a change selector, so it SHALL NEVER be resolved
as part of that selector; after removal an empty remainder SHALL be legal, denoting a selector-less
invocation that resolves no change folder. When no `mode:` token is present, the command SHALL behave exactly as it does
today, and every existing recommendation, table row, threshold, trigger, and output rule of the
apply rubric SHALL be unchanged by this capability. A `mode:` value outside `{apply, fix}` SHALL be
reported and treated as `apply`, and SHALL NOT stop the command.

Fix mode SHALL be stated authoritatively in `commands/effort.md` under its own titled section and
SHALL be pointed at — not copied into — `commands/plan.md`, preserving the existing rule that
`commands/effort.md` wins where the two disagree. This capability SHALL add no skill file; the
`/ptp:effort` surface is command-only.

Fix mode SHALL take as its input a **frozen set of confirmed review findings** supplied by the
caller. Fix mode SHALL NOT run a review, SHALL NOT confirm findings, and SHALL NOT invent a
finding; independent confirmation SHALL remain the caller's precondition. When the frozen set is
absent or empty, fix mode SHALL produce no recommendation, SHALL say so, and SHALL NOT be treated
as an error, so that a caller retains whatever dispatch target it already uses.

#### Scenario: Absent mode token leaves apply behavior unchanged

- **WHEN** `/ptp:effort <change-selector>` is invoked with no `mode:` token
- **THEN** the command runs the apply rubric exactly as before, scoring task count, spec-delta
  count, and subject matter, and writing `openspec/changes/<id>/effort.md`

#### Scenario: Fix mode is selected explicitly

- **WHEN** `/ptp:effort <change-selector> mode:fix` is invoked with a frozen set of confirmed
  findings
- **THEN** the command scores the findings under the fix rubric and emits a fix recommendation
  instead of running the apply rubric

#### Scenario: An empty frozen finding set declines rather than fails

- **WHEN** fix mode is invoked with no findings, or with a finding set that is empty after
  confirmation
- **THEN** no `{model}.{effort}` recommendation is produced, the reason is stated in one line, and
  the command does not error or stop the caller

#### Scenario: An out-of-enum mode value falls back to apply

- **WHEN** `/ptp:effort <change-selector> mode:review` is invoked
- **THEN** the unrecognized value is reported and the command runs in apply mode without stopping

### Requirement: The fix rubric scores four fix-specific signals on two independent dials

The fix rubric SHALL score a `{model}.{effort}` pair from exactly four signals computable from the
frozen finding set and the change artifacts:

1. **Finding count** — the number of confirmed findings, counted after confirmation so rejected
   findings never inflate the score.
2. **Severity mix** — the ceiling severity present (the highest, not the modal) and how many
   findings sit at it.
3. **File count and spread** — the number of distinct files the fixes touch and whether they sit
   in one surface or spread across command, skill, spec-delta, workflow, and source surfaces.
4. **Transcription vs open design judgment** — per finding, whether the review states a concrete
   remedy at a concrete location (transcription) or names a problem whose remedy must still be
   designed (open judgment).

Model and effort SHALL be two independent dials, independent in the sense that neither SHALL be
computed from the other. Each signal SHALL have a primary dial: the model dial SHALL be driven
primarily by severity ceiling, spread, and open judgment; the effort dial primarily by finding
count and the transcription test. Two cross-contributions SHALL be honored rather than pruned
into a disjoint split: three or more findings at the ceiling severity SHALL add one effort tier,
and file count and spread SHALL point at an effort level as well as at a model.
The fix rubric's calibration table SHALL be presented as a **non-exhaustive anchor set**, not as an
enumeration of the legal pairs, and where more than one row matches, the row with the more specific
condition SHALL win — the same reading the apply table already carries.

The anchor table and the tier adjustments SHALL be applied in a fixed, deterministic order so that
one frozen set cannot score two ways: (1) select the anchor row, (2) apply the single cumulative
tier adjustment — `≥3` findings at the ceiling severity adds one effort tier, applied once and
never to the model dial, while the spread signal is consumed at step 1 as an anchor-selection input
rather than as a second adjustment — (3) apply the round-down last, subject to its bounds and to
the executional-risk carve-out that outranks it.

The executional-risk test (concurrency, invariants, security, auth, data migration) SHALL NOT be a
fifth scoring signal. It SHALL be a one-directional **safety override** applied after scoring, per
the round-down requirement below: it SHALL be capable only of holding or raising the effort dial,
never of lowering either dial, and SHALL NOT participate in anchor selection or tier adjustment as
a scoring input.

The token vocabulary SHALL be unchanged: models exactly `haiku`, `sonnet`, and `opus`; efforts
exactly `low`, `medium`, `high`, and `xhigh`. This capability SHALL add no token, remove none, and
SHALL NOT introduce a second machine format or a separate fix-only scale.

The fix rubric SHALL be review-kind-agnostic, scoring code, artifact, brainstorm, and prompt
findings through the same four signals. An artifact finding whose fix edits a spec delta SHALL
count toward spread, because the edit must keep `proposal.md`, `tasks.md`, and the delta mutually
consistent and still pass `openspec validate --strict`.

When the signals cannot be read — findings carrying neither severity nor location, or a set whose
shape is indeterminate — the fix rubric SHALL fall back to `opus.high` and SHALL name the fallback
in the justification, matching the default already applied to a missing or unparseable `effort.md`.

#### Scenario: A high-severity finding raises the model dial regardless of count

- **WHEN** a frozen set holds nine `low` findings and one `high` finding
- **THEN** the ceiling severity is `high`, the model dial resolves to `opus`, and the nine `low`
  findings do not lower it

#### Scenario: Spread across surfaces outweighs raw file count

- **WHEN** one frozen set holds four fixes inside a single skill file's sections and another holds
  two fixes that must stay consistent across a command file and its spec delta
- **THEN** the cross-surface set scores higher on the spread signal than the single-surface set,
  despite touching fewer files

#### Scenario: The recommendation is emitted in the unchanged vocabulary

- **WHEN** fix mode produces a recommendation
- **THEN** its model is one of `haiku`/`sonnet`/`opus` and its effort one of
  `low`/`medium`/`high`/`xhigh`, so a consumer can pass it to `ptp-run-at-model` as a target
  without a new token or a new parser

#### Scenario: Unreadable signals fall back to opus.high

- **WHEN** the frozen findings carry no severities and no locations, leaving the signals
  indeterminate
- **THEN** the recommendation is `opus.high` and the justification names the fallback

#### Scenario: Prompt findings score as one surface

- **WHEN** fix mode scores prompt findings and no change selector resolves
- **THEN** it uses the same four signals, the text counting as one file on one surface

### Requirement: The fix effort dial rounds down on transcription and is carved out for executional risk

The fix rubric SHALL define a round-down trigger that fires when **every** confirmed finding in the
frozen set is a transcription of a stated remedy at a stated location. When it fires, the EFFORT
dial SHALL be rounded down exactly one step (`xhigh`→`high`, `high`→`medium`, `medium`→`low`) and
the justification SHALL say so. The trigger SHALL be bounded by four conditions:

1. **EFFORT dial only.** It SHALL NEVER lower the model dial; a severity or spread signal that
   resolved to `opus` SHALL still resolve to `opus`.
2. **One step, never two.** `low` SHALL be the floor.
3. **Not applied twice.** Anchor rows whose own condition already requires that every finding be a
   transcription SHALL have their effort taken as written and SHALL NOT be lowered again.
4. **Executional-risk carve-out.** The trigger SHALL NOT fire when the risk is executional rather
   than design. A fix in concurrency, invariants, security, auth, or data migration SHALL keep its
   `high` or `xhigh` effort however precisely the remedy is stated. This carve-out SHALL outrank
   the round-down.

#### Scenario: An all-transcription finding set rounds the effort down one step

- **WHEN** every confirmed finding names the file, the exact edit, and the location, so the fixer
  transcribes rather than decides, and the anchor row recommends `high`
- **THEN** the effort resolves to `medium` and the justification names the round-down trigger

#### Scenario: One open-judgment finding blocks the round-down

- **WHEN** a frozen set is all transcription except one finding that names a contradiction whose
  remedy must still be designed
- **THEN** the round-down does not fire and the anchor row's effort stands

#### Scenario: Executional risk blocks the round-down

- **WHEN** every confirmed finding is a transcription but one of them fixes a concurrency,
  invariants, security, auth, or data-migration defect
- **THEN** the round-down does not fire and the recommendation keeps its `high` or `xhigh` effort

#### Scenario: The round-down never lowers the model dial

- **WHEN** the round-down fires on a frozen set whose ceiling severity resolved the model dial to
  `opus`
- **THEN** the model remains `opus` and only the effort token is lowered

### Requirement: Fix scoring diverges from apply scoring and is neither floored nor capped by it

The contract SHALL state explicitly, in `commands/effort.md`, why fix scoring diverges from apply
scoring, so the divergence cannot be read as an oversight and re-collapsed by a later editor.

The apply rubric's task-count signal (`>30` / `15–30` / `<15` tasks) and its spec-delta-file-count
signal (`>3` files ⇒ `+1` complexity tier) SHALL NOT be inputs to fix scoring; they have no defined
value over a finding set. The contract SHALL record the counter-example that a 40-task apply scored
`opus.high` can yield three trivial `low` fixes.

The fix target SHALL be computed independently of the change's apply target. It SHALL NOT be
floored at the apply target and SHALL NOT be capped by it, and it SHALL be legal for a fix
recommendation to land above or below the apply recommendation on either dial. The contract SHALL
record the counter-example that a change scored `sonnet.medium` can attract one architectural
`high`-severity finding whose remedy is genuine `opus` work.

What the fix rubric SHALL inherit from the apply rubric is structure and not thresholds: two
independent dials, the same token vocabulary, the non-exhaustive-anchor reading of the table, a
one-step round-down on a no-design-judgment-left condition, and the executional-risk carve-out.

#### Scenario: A large apply with trivial findings scores low

- **WHEN** a change whose `effort.md` reads `opus.high` attracts three confirmed `low` findings,
  each a one-line transcription fix in a single file
- **THEN** the fix recommendation is well below `opus.high`, and the change's apply target does not
  floor it

#### Scenario: A small apply with one architectural finding scores high

- **WHEN** a change whose `effort.md` reads `sonnet.medium` attracts one confirmed `high` finding
  whose remedy must still be designed
- **THEN** the fix recommendation may resolve to `opus`, and the change's apply target does not cap
  it

#### Scenario: Task count is not consulted in fix mode

- **WHEN** fix mode scores a frozen finding set for a change with 40 tasks and 5 spec delta files
- **THEN** neither the task count nor the spec-delta-file count contributes to the recommendation,
  and the justification cites only the four fix signals

### Requirement: Fix mode writes no file and never overwrites effort.md

Fix mode SHALL emit its recommendation as a **two-part block** to its caller: line 1 exactly
`{model}.{effort}` — lowercase, dot-joined, with no prefix, suffix, label, or backticks — line 2
empty, and lines 3+ a short justification naming the signals that decided each dial. That block is
**ephemeral**, and its justification is the caller's only record of the score; it is deliberately **not**
the one-line shape apply mode persists to `openspec/changes/<id>/effort.md`, and `commands/effort.md` SHALL
state the fix block self-containedly rather than by reference to apply mode's persisted shape.

Because fix mode creates and modifies no file, the branch-safety preamble that protects the apply
mode's `effort.md` write SHALL NOT run in fix mode: fix mode SHALL NOT stash, switch, or create a
branch.

Fix mode SHALL NOT write, create, overwrite, or truncate any file. In particular it SHALL NOT write
`openspec/changes/<id>/effort.md`, which SHALL remain the apply recommendation that `/ptp:apply` and
`ptp-full-apply` read, and it SHALL NOT introduce a durable sibling artifact for the fix
recommendation. The recommendation SHALL be ephemeral because its input is: a fix score is valid
only for the frozen finding set that produced it, and one review loop can produce a different set
on each iteration.

#### Scenario: A fix evaluation leaves effort.md untouched

- **WHEN** fix mode runs for a change whose `effort.md` reads `sonnet.medium` and whose fix
  recommendation is `opus.high`
- **THEN** `effort.md` still reads `sonnet.medium` afterwards, and a subsequent `/ptp:apply` for
  that change still runs at `sonnet.medium`

#### Scenario: The fix block keeps its justification

- **WHEN** fix mode scores a frozen finding set
- **THEN** it returns line 1, an empty line 2, and a 1–4 sentence justification — the one-line persisted
  shape does not apply to it, and no file is written

#### Scenario: No durable fix artifact is created

- **WHEN** fix mode completes and emits a recommendation
- **THEN** the change folder gains no new file, and the recommendation exists only in the returned
  block

### Requirement: A codex main agent takes the fix evaluation as a prompt hint only

When `ptp-agent-roles` resolves `roles.main` to `codex`, the fix recommendation SHALL NOT determine
the Codex runtime settings. The runtime model SHALL come from `codex.model` and the runtime
reasoning effort SHALL be sourced **solely** from `codex.reasoningEffort`, both resolved by
`ptp-codex-mode`. A fix recommendation SHALL NEVER be derived into, defaulted into, or substituted
for the `-c model_reasoning_effort` runtime value.  A `kind = prompt` fix SHALL take model and effort from the `prompt` family instead.

The fix recommendation MAY inform an **optional natural-language prompt hint** to the Codex run,
and nothing more. The `{model}.{effort}` line SHALL still be emitted in the unchanged Claude
vocabulary so the block stays parseable, and no second machine format SHALL be invented for the
Codex direction.

#### Scenario: Codex runtime effort ignores the fix recommendation

- **WHEN** `roles.main=codex`, `codex.reasoningEffort` is `medium`, and the fix recommendation is
  `opus.xhigh`
  for any kind but `prompt`
- **THEN** the Codex run's `-c model_reasoning_effort` value is `medium` from
  `codex.reasoningEffort`, and `xhigh` is never passed as a runtime reasoning-effort value

#### Scenario: The fix recommendation survives as a prompt hint

- **WHEN** `roles.main=codex` and a fix recommendation of `opus.high` has been produced
  for any kind but `prompt`
- **THEN** the recommendation may appear only as natural-language deliberation guidance in the
  Codex prompt, while the model comes from `codex.model` and the reasoning effort from
  `codex.reasoningEffort`

### Requirement: This capability wires no consumer

Defining the fix rubric SHALL change no consumer of a model/effort target. `commands/review-fix.md`
SHALL keep its `opus.high` dispatch target, `commands/review-loop.md` and `commands/review-full.md`
SHALL keep theirs, and `skills/ptp-full-apply/SKILL.md`, `commands/full-apply.md`, and
`workflows/ptp-full-apply.js` SHALL keep their hardcoded `opus` review agent. `ptp-run-at-model`,
`ptp-review-loop`, `ptp-agent-roles`, and `ptp-codex-mode` SHALL be unmodified.

With no consumer wired, adding the fix rubric SHALL produce no observable behavior change in any
existing ptp flow.

#### Scenario: The review-fix dispatch target is unchanged

- **WHEN** `/ptp:review-fix` runs after this capability lands
- **THEN** it still invokes `ptp-run-at-model` at `opus.high`, exactly as before

#### Scenario: The full-apply review agent is unchanged

- **WHEN** `/ptp:full-apply` runs a story's review phase after this capability lands
- **THEN** the review agent still runs at the hardcoded `opus` model, independent of any fix
  recommendation

### Requirement: A Codex-flavored per-change rubric writes a second effort.md line

`/ptp:effort` apply mode SHALL compute a **Codex recommendation** from the **same** complexity signals
and two dials the Claude rubric uses and write it as **line 2**, `{codex-model}--{codex-effort}`. This is
a **separate mechanism** from the `0076_01`/`0076_02` tier config: a fresh per-change computation each
run, never a lookup against a stored tier label. Line 2 is split on the **last** `--`, whose suffix SHALL
be a Codex effort word (`minimal|low|medium|high`); a dot or single dash SHALL NOT delimit it, because
Codex model names contain both.

The **model** dial SHALL map to a config triple — `haiku`→`codex.effortRubricModels.low`,
`sonnet`→`.mid`, `opus`→`.high` — resolved fresh each run through the `ptp-workspace` layered config with
a forgiving posture (a missing/empty/mistyped value leaves the slot unset, never crashing). The resolved
**concrete** model string SHALL be written into line 2; an unset slot SHALL leave the model component
**blank** (`--<effort>`) so a consumer omits `-m` and Codex's CLI default applies. The rubric SHALL NOT
substitute the `0076_01` command-tier default for an unset slot.

The **effort** dial SHALL map `low→low`, `medium→medium`, `high→high`, `xhigh→high` (capped — Codex has
no level above `high`); `minimal` SHALL NOT be emitted. The cap loses no signal because line 1 still
records `xhigh` for a consumer to cross-reference. Line 2 SHALL be written on every apply run
irrespective of `roles.main`.

#### Scenario: The Codex line records a resolved model and a capped effort

- **WHEN** a change scores `opus.xhigh` on line 1 and `codex.effortRubricModels.high` resolves to
  `gpt-5.1-codex`
- **THEN** line 2 reads `gpt-5.1-codex--high` — the opus tier's configured model, `xhigh` capped to
  `high`

#### Scenario: An unset model slot leaves the model component blank

- **WHEN** a change scores `sonnet.medium` on line 1 and `codex.effortRubricModels.mid` is unset
- **THEN** line 2 reads `--medium`, so a consumer omits `-m` and uses Codex's own CLI default model

#### Scenario: The Codex line is computed fresh, not looked up from a tier label

- **WHEN** `/ptp:effort` runs twice for the same change with different `codex.effortRubricModels.*` between
  runs
- **THEN** each run resolves the config afresh and writes the then-current concrete model, storing no
  tier label for a consumer to resolve later

### Requirement: The planning-stage rubric scores a run before tasks exist

`commands/effort.md` SHALL state a *Planning-stage rubric* in its own section, and no other file SHALL copy it.  It SHALL read only text that exists before the run.  It SHALL weigh subject risk, reach and how much is undecided.

An unclear signal SHALL give `opus.high`.  When every signal is clear, high subject risk together with another high signal SHALL give `opus.xhigh`.  No result SHALL be below the stage's floor or use `haiku` or `fable`.

#### Scenario: An unclear signal gives opus.high

- **WHEN** the text does not show how far the work reaches
- **THEN** the result is `opus.high`

#### Scenario: A risky and open request reaches opus.xhigh

- **WHEN** the text asks for a permission change that several features rely on, and all three signals are clear
- **THEN** the result is `opus.xhigh`

### Requirement: The prompt stage scores the request

For the prompt stage, the scored text SHALL be the token-stripped request.  On a fix turn it SHALL be the correction and the held understanding, scored as one task.  The floor SHALL be `sonnet.medium`.

#### Scenario: A small clear request gets the floor

- **WHEN** the request is a settled wording fix in one place
- **THEN** the result is `sonnet.medium`

#### Scenario: A small correction to a risky request stays high

- **WHEN** a correction renames one label, and the held understanding is a clear data migration
- **THEN** subject risk reads high, and the result is at least `opus.high`

### Requirement: The brainstorm stage scores the slice or the request

For the brainstorm stage of the *Planning-stage rubric*, the scored text SHALL be a decompose slice's scope and dependency notes, else the token-stripped request plus the `prompt.md` and `analysis.md` that the epic-level file lookup finds.  A `brainstorm.md` SHALL NOT be scored, an epic container's included.  The floor SHALL be `sonnet.high`.

#### Scenario: A small settled task lands on the floor

- **WHEN** the request is a low-risk change in one place with nothing left to decide
- **THEN** the score is `sonnet.high`

#### Scenario: A story id does not score its epic's brainstorm

- **WHEN** `/ptp:brainstorm 0091_02_add-import` runs with no request text, and the epic container holds only `brainstorm.md`
- **THEN** that file is not scored, the signals are unclear, and the score is `opus.high`

#### Scenario: Container context files are scored

- **WHEN** a story id is given and only its epic container holds `prompt.md`
- **THEN** that `prompt.md` is scored together with the request

### Requirement: The plan stage scores the run's decision source

For the plan stage of the *Planning-stage rubric*, the scored text SHALL be the `brainstorm.md` that *Preconditions* of `commands/plan.md` makes the run's decision source, wherever it sits.  Without one, a `/ptp:plan-multiple` member SHALL be scored on its slice's scope and dependency notes, and any other run on the brainstorm stage's text.

For a story id, the epic container's `brainstorm.md` SHALL NOT be scored.  The floor SHALL be `sonnet.high`.

#### Scenario: A brainstormed story is scored on its own file

- **WHEN** `/ptp:plan 0120_02_x` runs and that folder holds `brainstorm.md`
- **THEN** that file is the scored text

#### Scenario: A file moved by a re-cut is scored

- **WHEN** a re-cut moved the parent's `brainstorm.md` into the first child's folder
- **THEN** the first child's member is scored on that file

#### Scenario: A container id is scored on the container's file

- **WHEN** `/ptp:plan 0120_00_x` runs and that container holds `brainstorm.md`
- **THEN** the container's file is scored in place

#### Scenario: A general brainstorm is scored before the copy

- **WHEN** the run would copy a file from `openspec/brainstorms/` as its decision source
- **THEN** that general file is the scored text

#### Scenario: A split member is scored on its slice

- **WHEN** a member's folder holds no `brainstorm.md` and the epic container does
- **THEN** the slice's scope and dependency notes are scored, and the container's file is not

#### Scenario: A run with nothing to plan from uses the brainstorm inputs

- **WHEN** `/ptp:plan` gets a raw request and no decision source exists
- **THEN** the token-stripped request is scored, with any `prompt.md` and `analysis.md` the epic-level lookup finds
