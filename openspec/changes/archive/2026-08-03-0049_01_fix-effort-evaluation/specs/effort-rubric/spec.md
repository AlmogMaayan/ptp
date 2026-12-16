# effort-rubric — spec delta (0049_01)

## ADDED Requirements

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

The fix rubric SHALL be review-kind-agnostic in structure, scoring code, artifact, and brainstorm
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

Fix mode SHALL emit its recommendation as the same two-part block apply mode emits: line 1 exactly
`{model}.{effort}` — lowercase, dot-joined, with no prefix, suffix, label, or backticks — line 2
empty, and lines 3+ a short justification naming the signals that decided each dial.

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

- **WHEN** fix mode runs for a change whose `effort.md` line 1 reads `sonnet.medium` and whose fix
  recommendation is `opus.high`
- **THEN** `effort.md` still reads `sonnet.medium` afterwards, and a subsequent `/ptp:apply` for
  that change still runs at `sonnet.medium`

#### Scenario: No durable fix artifact is created

- **WHEN** fix mode completes and emits a recommendation
- **THEN** the change folder gains no new file, and the recommendation exists only in the returned
  block

### Requirement: A codex main agent takes the fix evaluation as a prompt hint only

When `ptp-agent-roles` resolves `roles.main` to `codex`, the fix recommendation SHALL NOT determine
the Codex runtime settings. The runtime model SHALL come from `codex.model` and the runtime
reasoning effort SHALL be sourced **solely** from `codex.reasoningEffort`, both resolved by
`ptp-codex-mode`. A fix recommendation SHALL NEVER be derived into, defaulted into, or substituted
for the `-c model_reasoning_effort` runtime value — the fix effort dial includes `xhigh`, which is
not on the Codex reasoning-effort scale (`minimal`/`low`/`medium`/`high`).

The fix recommendation MAY inform an **optional natural-language prompt hint** to the Codex run,
and nothing more. The `{model}.{effort}` line SHALL still be emitted in the unchanged Claude
vocabulary so the block stays parseable, and no second machine format SHALL be invented for the
Codex direction.

#### Scenario: Codex runtime effort ignores the fix recommendation

- **WHEN** `roles.main=codex`, `codex.reasoningEffort` is `medium`, and the fix recommendation is
  `opus.xhigh`
- **THEN** the Codex run's `-c model_reasoning_effort` value is `medium` from
  `codex.reasoningEffort`, and `xhigh` is never passed as a runtime reasoning-effort value

#### Scenario: The fix recommendation survives as a prompt hint

- **WHEN** `roles.main=codex` and a fix recommendation of `opus.high` has been produced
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
