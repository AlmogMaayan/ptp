## Decision

Make `/ptp:backlog-draft-to-ready` default its main run to `sonnet.medium` instead of `opus.high` (`commands/backlog-draft-to-ready.md:10`).  The `model:<model>.<effort>` override token stays, so a caller can still force `opus.high` for one invocation.

The step meets the mechanical test in `skills/ptp-run-at-model/SKILL.md:112`: the selection predicate is one equality on `status`, each promotion is one `status: ready` write, the order and the halt rule are fixed, and no design judgment is involved.  The `opus.high` default was copied from `/ptp:backlog-add` and `/ptp:backlog-edit` when the command was added (`1037b33`); the epic 0077 artifacts never weigh a model.

The audit table at `skills/ptp-run-at-model/SKILL.md:129` omits the whole backlog family, so the omission is closed in the same change.  `/ptp:backlog-add`, `/ptp:backlog-add-multiple` and `/ptp:backlog-edit` stay at `opus.high`: they compose or segment entries from free text, or interpret an edit instruction, so their output carries judgment.

## Alternatives

- `haiku.low` — rejected: the run still follows the full board contract (validate, classify defects, journal each write), and a misread would corrupt board state.  The table at `skills/ptp-run-at-model/SKILL.md:130` keeps comparable contract-following steps (`archive`, `master`) at `sonnet.medium`.
- Leave `opus.high` and rely on the override token — rejected: the default is what most invocations get, and it breaks the cheapest-model rule.
- Cut the target for the whole backlog family — rejected: add, add-multiple and edit carry judgment.

## Assumptions

- `openspec/specs/backlog/spec.md:2997` takes a MODIFIED delta; the add, add-multiple and edit requirements are unchanged.
- The audit's "Result: nil" line (`skills/ptp-run-at-model/SKILL.md:138`) is rewritten to name the one downgrade; no test pins it.
- `skills/ptp-backlog/SKILL.md:18` names all four commands and their targets.
- Single slice under epic 0095, release 0.27.2 with a README changelog row.
