# full-apply-review-target Specification (delta)

## ADDED Requirements

### Requirement: The ptp-full-apply launchers resolve per-story Codex targets under roles.main=codex

`skills/ptp-full-apply/SKILL.md` and `skills/ptp-full/SKILL.md` (Phase B) SHALL resolve
`roles.main` once, through the forgiving layered configuration reader (`ptp-workspace`
contract; default `claude`; never STOP on a config typo). When `roles.main` resolves to
`codex`, each launcher SHALL resolve, per story, two Codex targets and add them to that
story's `stories` entry as the optional fields `codexApplyModel`, `codexApplyEffort`,
`codexReviewModel`, and `codexReviewEffort`:

- the Codex **apply** target SHALL be resolved **exactly as** `ptp-run-at-model`'s
  `main==codex` branch resolves `/ptp:apply` — the story's own Codex `effort.md` line
  (`0076_03`) preferred, else that branch's fallback (`0076_02`: its tier default, else
  flat `codex.model`/`codex.reasoningEffort`);
- the Codex **review** target SHALL be the **judgment** tier default (`0076_01`), else flat
  `codex.model`/`codex.reasoningEffort`.

The launchers SHALL consume that resolution **by reference** and SHALL NOT restate the tier
keys, the classification algorithm, or the `effort.md` Codex-line format — the Codex-line
location and parse rule are `0076_03`'s. A missing or unparseable `effort.md` SHALL continue
to default the Claude line to `opus.high` and be noted, exactly as today.

When `roles.main` resolves to `claude`, the launchers SHALL add **no** Codex fields, so the
launched `stories` and every resulting prompt are byte-identical to before this change.

#### Scenario: A codex run resolves and passes per-story Codex targets

- **WHEN** `roles.main` resolves to `codex` and a story's `effort.md` carries a Codex line
- **THEN** the launcher adds `codexApplyModel`/`codexApplyEffort` from that line and
  `codexReviewModel`/`codexReviewEffort` from the judgment tier default to that story's
  `stories` entry

#### Scenario: A claude run adds no Codex fields

- **WHEN** `roles.main` resolves to `claude` (including unset)
- **THEN** the launcher adds none of the four Codex fields, and the `stories` array and the
  workflow prompts are byte-identical to before this change

#### Scenario: An unconfigured codex run falls back to flat keys

- **WHEN** `roles.main` resolves to `codex` but no tier keys and no Codex `effort.md` line
  are configured
- **THEN** both targets fall back to flat `codex.model`/`codex.reasoningEffort` (which may
  themselves be unset), matching what `agents/ptp-apply.md` resolves today

### Requirement: The workflow injects the resolved Codex target into the apply and review prompts

`workflows/ptp-full-apply.js` SHALL read the four optional per-story Codex fields with the
same forgiving discipline it uses for `reviewModel`/`reviewEffort` (a trimmed string, else
absent). It SHALL emit a single Codex dispatch directive — produced by one new helper
alongside `effortDirective`/`fastNote` — into `applyPrompt` **iff** an apply Codex field is
present, and into `reviewPromptLines()` **iff** a review Codex field is present, so the
directive reaches the apply spawn, the first review spawn, **and** the escalated review
re-spawn that reuses `reviewPromptLines()`. The directive SHALL name only the dimensions
that are set, so a set effort with an unset model leaves Codex's own default model in place.

When no Codex field is present the prompts SHALL be byte-identical to today. `APPLY_SCHEMA`,
`REVIEW_SCHEMA`, the `{ results, halted, total }` return shape, the apply and convergence
gates, the fix-target escalation logic, and the telemetry gating SHALL be unchanged.

#### Scenario: Apply and review prompts carry the Codex directive

- **WHEN** a story carries non-empty `codexApplyModel`/`codexApplyEffort` and
  `codexReviewModel`/`codexReviewEffort`
- **THEN** its `applyPrompt`, its first `reviewPromptLines()` prompt, and any escalated
  re-spawn prompt each carry the Codex dispatch directive naming the resolved target

#### Scenario: Absent Codex fields leave prompts unchanged

- **WHEN** a story carries none of the four Codex fields (a `claude` run, a resume, or a
  hand-built launch)
- **THEN** no Codex directive is emitted and the apply and review prompts are byte-identical
  to before this change

### Requirement: The apply and review agents prefer a prompt-supplied Codex target

`agents/ptp-apply.md` and `agents/ptp-review.md` SHALL each accept an optional
prompt-supplied **Codex dispatch target** (model and/or reasoning effort). Under
`roles.main=codex`, each agent SHALL use that supplied target in place of resolving flat
`codex.model`/`codex.reasoningEffort` for its write-capable `codex exec` main run
(`ptp-apply`) and its Codex review and write-capable fix shell-out (`ptp-review`). Absent a
supplied target, each agent SHALL resolve `codex.model`/`codex.reasoningEffort` per
`ptp-codex-mode` exactly as today, and SHALL never crash or stop over the difference. The
read-only reviewer flag-append rule, the sandbox posture, and the missing-`codex` handling
SHALL be unchanged.

#### Scenario: The apply agent uses the supplied Codex target

- **WHEN** the apply agent runs under `roles.main=codex` with a prompt-supplied Codex target
- **THEN** its `codex exec -s workspace-write` invocation uses that model/effort instead of
  flat `codex.model`/`codex.reasoningEffort`

#### Scenario: A legacy launch falls back to flat resolution

- **WHEN** the apply or review agent runs under `roles.main=codex` with no prompt-supplied
  Codex target
- **THEN** it resolves `codex.model`/`codex.reasoningEffort` per `ptp-codex-mode` as today,
  without crashing
