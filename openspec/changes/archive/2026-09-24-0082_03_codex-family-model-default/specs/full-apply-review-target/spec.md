## MODIFIED Requirements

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
- the Codex **review** target SHALL be the `apply-review` family's Codex lookup chain owned by
  `ptp-codex-mode`, so it is always set, ending at `gpt-6-astra` / `high`.

The launchers SHALL consume that resolution **by reference** and SHALL NOT restate the tier
keys, the classification algorithm, or the `effort.md` Codex-line format — the Codex-line
location and parse rule are `0076_03`'s. A missing or unparseable `effort.md` SHALL continue
to default the Claude line to `opus.high` and be noted, exactly as today.

When `roles.main` resolves to `claude`, the launchers SHALL add **no** Codex fields, so the
launched `stories` and every resulting prompt are byte-identical to before this change.

#### Scenario: A codex run resolves and passes per-story Codex targets

- **WHEN** `roles.main` resolves to `codex` and a story's `effort.md` carries a Codex line
- **THEN** the launcher adds `codexApplyModel`/`codexApplyEffort` from that line and
  `codexReviewModel`/`codexReviewEffort` from the `apply-review` chain to that story's
  `stories` entry

#### Scenario: A claude run adds no Codex fields

- **WHEN** `roles.main` resolves to `claude` (including unset)
- **THEN** the launcher adds none of the four Codex fields, and the `stories` array and the
  workflow prompts are byte-identical to before this change

#### Scenario: An unconfigured codex run falls back to flat keys

- **WHEN** `roles.main` resolves to `codex` but no tier keys and no Codex `effort.md` line
  are configured
- **THEN** the apply target falls back to flat `codex.model`/`codex.reasoningEffort` (which may
  themselves be unset), matching what `agents/ptp-apply.md` resolves today, and the review
  target follows the `apply-review` chain
