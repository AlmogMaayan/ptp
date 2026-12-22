## MODIFIED Requirements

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
