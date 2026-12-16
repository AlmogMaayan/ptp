# effort-rubric Specification (delta)

## MODIFIED Requirements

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

## ADDED Requirements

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
