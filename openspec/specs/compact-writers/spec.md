# compact-writers Specification

## Purpose
TBD - created by archiving change 0057_03_compact-plan-brainstorm-effort-writers. Update Purpose after archive.

## Requirements

### Requirement: design.md is written only for non-obvious content and stale copies are removed

`commands/plan.md` SHALL make `openspec/changes/<id>/design.md` **conditional**. It SHALL be created only
when the change carries at least one **non-obvious decision, invariant, interface, or failure/migration
behavior** that no other artifact owns. A mechanical change SHALL receive no `design.md`.

When `/ptp:plan` writes artifacts into a change folder that already contains a `design.md` and that
condition no longer holds, the writer SHALL delete the file. When the condition does hold, the writer SHALL
rewrite the file in place to current truth rather than appending to it.

#### Scenario: A mechanical change gets no design.md

- **WHEN** `/ptp:plan` plans a change whose every decision is obvious from the proposal, the spec deltas, and
  the tasks
- **THEN** no `design.md` is written, and `npx -y openspec validate <id> --strict` still passes

#### Scenario: A change with a non-obvious invariant gets a design.md

- **WHEN** a change turns on an ordering invariant that no requirement or task states on its own
- **THEN** `design.md` is written and records that invariant, and it contains no restatement of the proposal
  and no copy of the task list

#### Scenario: A stale design.md is deleted on re-plan

- **WHEN** `/ptp:plan` re-plans a change whose folder holds a `design.md` from an earlier direction, and the
  new plan has no non-obvious decision, invariant, interface, or failure/migration behavior left
- **THEN** the writer deletes `design.md` rather than leaving the superseded file in place

### Requirement: The brainstorm writers persist a decision capsule only

Each brainstorm writer SHALL persist a **decision capsule** and nothing more — `commands/brainstorm.md`,
`commands/brainstorm-only.md`, and `skills/ptp-brainstorm-full/SKILL.md`'s Phase A alike: the **decision** (the chosen direction
and why), the **material alternatives** with their tradeoffs and why each lost, and the **assumptions** made
in autonomous mode. They SHALL NOT persist a full design document, an implementation plan, or a history of
the deliberation.

Material alternatives SHALL be required **only when a material design choice exists**. When only one
direction is viable, the capsule SHALL record that fact and its reason, and the writer SHALL NOT manufacture
an alternative to fill a slot. No surface SHALL instruct a fixed number of options.

The capsule shape SHALL be identical across all three surfaces; only the destination differs
(`openspec/changes/<id>/brainstorm.md` for `/ptp:brainstorm` and Phase A,
`openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md` for `/ptp:brainstorm-only`).

The rewrite SHALL replace step bodies in place and SHALL add or remove no step, so that every cross-file
reference by step number (`steps 2–8` in `/ptp:brainstorm`, `steps 2–7 of /ptp:brainstorm` in
`ptp-brainstorm-full`, `steps 1–7` in `/ptp:brainstorm-only`) remains correct.

#### Scenario: A single viable direction produces no manufactured alternatives

- **WHEN** a brainstorm finds exactly one viable direction
- **THEN** the persisted capsule records the decision, one sentence stating that only one direction is viable
  and why, and the assumptions — and it invents no second or third option

#### Scenario: A material design choice records its alternatives

- **WHEN** a brainstorm weighs two genuinely different directions
- **THEN** the capsule records each alternative with its tradeoff and why it lost, without expanding into a
  design document or an implementation plan

#### Scenario: Step numbers stay valid across files

- **WHEN** the capsule rewrite lands in `commands/brainstorm.md`, `commands/brainstorm-only.md`, and
  `skills/ptp-brainstorm-full/SKILL.md`
- **THEN** `/ptp:brainstorm` still has eight steps, `/ptp:brainstorm-only` still has seven, Phase A still has
  five items, and every by-number cross-reference in `commands/brainstorm-full.md` and
  `skills/ptp-brainstorm-full/SKILL.md` still points at the step it named before

### Requirement: The compactness linter runs in the plan write path as a reporting check

`commands/plan.md` SHALL run the compactness linter published by the `compact-artifact-contract` capability
over the change id, in one `scripts/ptp-check.js` run with `npx -y openspec validate <id> --strict`, **after every artifact the run
writes — `effort.md` included — is on disk**, and SHALL carry its findings into the terminal report. Linting
before the last artifact is written SHALL NOT satisfy this requirement: on a new change it would grade an
incomplete set, and on a re-plan it would grade the previous contract's `effort.md`.

The linter SHALL be a **reporting** check only and SHALL NOT rewrite any artifact. Only a keyed overrun it
reports SHALL bind the run; no other finding SHALL block the STOP or abort planning. When the check gives no lint result,
`/ptp:plan` SHALL say so in one line and continue.

`/ptp:plan` SHALL call the check as the `compactness-linter` capability defines it, and no brainstorm command SHALL run the linter — a brainstorm
precedes any OpenSpec artifact.

#### Scenario: Linter findings are reported without blocking

- **WHEN** the linter reports that an artifact exceeds its soft word budget
- **THEN** `/ptp:plan` includes the finding in its terminal report, still reports the validation result, and
  still ends with `/ptp:apply <change-id>` as the next command

#### Scenario: A missing linter does not abort planning

- **WHEN** the linter cannot be invoked
- **THEN** `/ptp:plan` reports that in one line and completes normally, having written every artifact

#### Scenario: The linter sees the effort.md the run just wrote

- **WHEN** `/ptp:plan` re-plans a change whose folder still holds a two-part `effort.md` from the previous
  contract
- **THEN** the run overwrites `effort.md` to its one-line shape **before** invoking the linter, so the linter
  grades the one-line file and never reports the superseded one

#### Scenario: A keyed overrun is trimmed and checked again

- **WHEN** the linter reports `tasks.md` over its keyed budget
- **THEN** `/ptp:plan` removes text and runs the whole check again, or returns `NEEDS SPLIT`

#### Scenario: A legacy change shows sizes that bind nothing

- **WHEN** the linter skips a legacy change and a word-count row shows `design.md` over its budget
- **THEN** `/ptp:plan` trims nothing because of that row

#### Scenario: A check without a validation result is not a pass

- **WHEN** the check output has no validation result
- **THEN** `/ptp:plan` runs `npx -y openspec validate <id> --strict` directly, and saves `stages/plan-run.json` only when that passes on the final text

### Requirement: Writers apply the current-state-only rule and the post-fix compaction pass

Every artifact `/ptp:plan` and the brainstorm writers produce or touch SHALL describe only the latest
intended state. Obsolete text SHALL be replaced **in place** and contradicted text deleted. A writer SHALL
NOT append an `Amendment`, `Correction`, `Previously`, `Earlier draft`, `Historical record`, or
`What changed` section, nor any review-iteration narrative, merely to preserve history.

`commands/plan.md` SHALL additionally instruct a **compaction pass**: after any review-fix pass over the
artifacts `/ptp:plan` writes, the writer removes stale alternatives, duplicated rationale, resolved open
questions, and review meta-commentary from the artifacts it touched, without changing semantics. Rewriting a
whole small section SHALL be permitted when that is the shortest way to restore one coherent current truth.
This obligation binds `commands/plan.md` only. The review and fix surfaces that actually conduct an artifact
fix pass (`commands/review-plan*.md`, `skills/ptp-review-loop/`, `skills/ptp-review-brainstorm*/`) are
outside this capability, so their compaction obligation is `0057_04`'s to state; the brainstorm writers
discharge the current-state-only half through the capsule's own replace-in-place rule and are bound to no
compaction pass here.

The rule itself is owned by the `compact-artifact-contract` capability; the writer surfaces SHALL reference
it rather than restating its full prohibition list beyond the named section headings above.

#### Scenario: A review fix replaces rather than appends

- **WHEN** a confirmed review finding contradicts a paragraph already in `proposal.md`
- **THEN** the writer replaces that paragraph in place, and the artifact afterwards contains the corrected
  statement only — not the obsolete statement plus a correction

#### Scenario: The compaction pass runs after a fix

- **WHEN** a fix pass edits `design.md` and `tasks.md`
- **THEN** the writer afterwards removes from those two files any stale alternative, duplicated rationale,
  resolved open question, or review meta-commentary, without changing what either file requires

#### Scenario: A reader keeps running but is not claimed to grade the new format

- **WHEN** `/ptp:review-plan` runs against a change planned under the compact contract before `0057_04` lands
- **THEN** the command still executes unmodified, and its High findings about missing `proposal.md` sections
  are understood as the reader-side gap `0057_04` closes — not as a defect this capability introduced into
  the change under review

### Requirement: This capability is writer-side only

This capability SHALL change only the writer surfaces: `commands/plan.md`, `commands/brainstorm.md`,
`commands/brainstorm-only.md`, `commands/brainstorm-full.md`, `commands/effort.md`, and
`skills/ptp-brainstorm-full/SKILL.md`.

It SHALL NOT modify any reader or review surface (`commands/apply.md`, `commands/review-plan*.md`,
`commands/codex-review-plan*.md`, `skills/ptp-review-loop/`, `skills/ptp-review-brainstorm*/`), any status,
archive, README, umbrella-skill or vendored OpenSpec copy, or any of `skills/ptp-agent-roles/`,
`skills/ptp-codex-mode/` and `skills/ptp-run-at-model/`. The `roles.main=codex` runtime invariant SHALL
remain owned by those three skills, unchanged.

Because this capability edits no reader, every reader SHALL keep running unmodified against both the old and
the new artifact formats. It SHALL NOT be read as a claim that readers *grade* the new format correctly:
`commands/review-plan.md`'s nine-section `proposal.md` completeness check, its `Source`-resolves check, and
its `Success criteria` assumption all mis-grade a compact proposal until `0057_04` relaxes them, and that
relaxation is `0057_04`'s obligation, not this capability's.

This capability SHALL NOT perform a repository-wide migration: no archived change SHALL be touched, and no
change SHALL be rewritten, re-validated, or invalidated merely because this capability landed. A user's
deliberate re-invocation of a writer over a named **active** change is not such a migration — `/ptp:plan`
rewrites the artifacts that run produces and deletes a stale `design.md` per the conditional test above,
and `/ptp:effort` overwrites that change's `effort.md` to the one-line shape.

#### Scenario: The role and codex skills are untouched

- **WHEN** this capability is implemented
- **THEN** `skills/ptp-agent-roles/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, and
  `skills/ptp-run-at-model/SKILL.md` are byte-identical to before it, and the `roles.main=codex` runtime
  resolution behaves exactly as it did

#### Scenario: Existing changes are not proactively migrated

- **WHEN** this capability is implemented while active and archived changes exist that carry `TLDR.md`,
  multi-line `effort.md`, and mandatory `design.md`
- **THEN** landing this capability edits, deletes, or re-validates none of those files — the new format
  reaches a change only when a writer is deliberately re-invoked over it, and an archived change is never
  touched at all

### Requirement: /ptp:plan emits the compact artifact set including tldr.md

`commands/plan.md` SHALL write each artifact in the compact artifact contract's shapes without
restating them, and SHALL keep OpenSpec's `## Why` and `## What Changes` headers verbatim. Step 3 SHALL
write `tldr.md` right after `proposal.md`, derived from it. A re-plan SHALL rewrite an existing
`tldr.md` or `TLDR.md` in place. `tldr.md` SHALL be an input to no other artifact and SHALL NOT be
written into an epic container. `commands/plan.md` SHALL point at `commands/effort.md` as the effort
rubric's only owner, with no copy. An empty `proposal.md` section SHALL be omitted, never filled with
"None".

#### Scenario: A newly planned story has a tldr.md

- **WHEN** `/ptp:plan` completes for a story
- **THEN** its folder holds `tldr.md` agreeing with `proposal.md`, and its epic container holds none

#### Scenario: A legacy TLDR.md is rewritten in place

- **WHEN** `/ptp:plan` re-plans a folder holding `TLDR.md`
- **THEN** that file is rewritten to match the current `proposal.md`, and no second summary file appears

### Requirement: /ptp:plan settles supplied open findings

An orchestrating caller MAY supply `/ptp:plan` an explicit list of open review findings beside the request.  The command SHALL NOT parse it from request text or save it.  The prompt of steps 2-6 SHALL carry the whole list.  A successful plan without `NEEDS SPLIT` SHALL settle every finding that touches its change or that its scope names: resolve it in the story's artifacts, or reject it with the check it ran.  An absent or empty list SHALL change nothing.

#### Scenario: A real finding is resolved

- **WHEN** a supplied finding says a requirement has no task, and the check confirms it
- **THEN** the written `tasks.md` covers that requirement

#### Scenario: A wrong finding is rejected

- **WHEN** a supplied finding names a missing file and the planner sees that the file exists
- **THEN** no artifact changes for it, and the report gives the check

#### Scenario: A finding about the container

- **WHEN** a confirmed finding is about the epic container's `brainstorm.md`
- **THEN** it is resolved in the story's own artifacts, and the container is not edited

#### Scenario: No list

- **WHEN** `/ptp:plan` runs without the list
- **THEN** its prompt, artifacts and report are the same as without this input

### Requirement: /ptp:plan reports each supplied finding

With a supplied list, a successful `/ptp:plan` report SHALL carry one line per finding, in list order: resolved with the artifact, rejected with the check and its result, out of scope, or open.  A `NEEDS SPLIT` report SHALL mark each finding in its scope open.  The planning artifacts SHALL NOT mention the list or its findings.

#### Scenario: Every finding has a line

- **WHEN** three findings are supplied, and the plan resolves one, rejects one and finds one outside its scope
- **THEN** the report has three finding lines in list order

#### Scenario: A split leaves findings open

- **WHEN** the run returns `NEEDS SPLIT`
- **THEN** its report marks each finding in its scope open
