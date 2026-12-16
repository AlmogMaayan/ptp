# Brainstorm — 0082_01_per-command-config-registry

Classification: bounded (one existing skill file, `skills/ptp-config/SKILL.md`, plus the release bump).

## Decision

Add ten `string`-kind registry rows to `/ptp:config`:

- `models.<family>` (Claude), value `<model>.<effort>`, default `opus.high`.
- `codex.<family>` (Codex), value `<model>--<effort>`, default `gpt-6-astra--high`.

The families are analyze, prompt, brainstorm, plan-review and apply-review.

- **Validation by reference, never copied.** A `models.*` value must match the grammar that
  `skills/ptp-run-at-model/SKILL.md` § *Optional caller-side `model:` override token*
  (Grammar + step 2) defines, applied to the bare value with no `model:` prefix.
  A `codex.<family>` value must satisfy `skills/ptp-run-at-model/references/codex-model-token.md`
  (§ Grammar + step 2, split on the last `--`), applied to the bare value with no prefix.
  Invalid input is rejected and re-prompted. Both source files stay byte-identical.
- **Namespaces.** `models` is a new parent, with the usual STOP-if-non-object and create-if-absent
  rows. The `codex.<family>` keys are string siblings inside the existing `codex` object, beside
  `mode`, `model`, `reasoningEffort` and the hand-edited `judgment`/`mechanical` objects.
  The merge-write sets only the targeted key, so those siblings survive.
- **Targets** are unchanged: User, Project, and Workspace (Workspace only when its path differs from Project's).
  The label "global" becomes "User" in wording only.
- **Family membership** is defined once in the skill, as a table. Nothing consumes the entries yet,
  so the editor says so at the point of selection.
- **Release:** bump `plugin.json` and `marketplace.json` from 0.17.0 to 0.18.0 and add a README changelog row.
  README key-reference rows are added for the ten keys.

## Alternatives rejected

- **One object per family** (for example `models.analyze = {model, effort}`). This mirrors
  `codex.judgment`, but it breaks the requested single-string shape and would need a map-kind menu.
- **Nesting Codex keys under `codex.families.*`.** This avoids sharing a namespace with the flat keys,
  but the brainstorm names `codex.<family>`. The family names collide with no existing `codex` member.
- **Copying the token enums into the registry `values`.** This was rejected because the brainstorm
  says to reuse the rules and not copy them.

## Assumptions

- The Codex default shown by the editor is `gpt-6-astra--high`. It becomes the built-in default when
  0082_03 lands. Until then, the point-of-selection note says that no consumer reads the key.
- Input is trimmed before validation and written as a JSON string.
- The label rename covers every place a target is labelled "global/Global" in the skill:
  L258, L266, L416, L590 and L752. L266 and L752 are the same label, so this is still
  "wording only". The README layer table is left alone, because the scope names only the skill.
- No spec requirement is MODIFIED for the rename. The existing `config` spec already says
  "user/global", which stays accurate. One ADDED requirement carries this slice.
