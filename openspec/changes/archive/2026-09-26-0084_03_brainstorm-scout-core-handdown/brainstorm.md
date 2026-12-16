## Decision
Ship the scout as a third plugin agent, `agents/ptp-brainstorm-scout.md`, with `tools: Read, Glob, Grep`. That makes it read-only by construction, like `agents/ptp-apply.md`. A new zero-dependency `scripts/ptp-scout-map-check.js` enforces its output cap, graded by `tests/cli/*.json` (`scripts/ptp-skill-behavior-tests.js:19`).

The hand-down and the pre-step live in a new reference, `skills/ptp-run-at-model/references/scout-prestep.md`, following `references/family-default-target.md`. `SKILL.md` gains only one pointer bullet: part (i) after part (h) (`skills/ptp-run-at-model/SKILL.md:270-285`). The reason is that the body is at 9968 of its 10000-word hard cap (`scripts/check-prompt-budgets.js:31,544`), and the cap cannot be exempted (`:79`). The reference carries four things:
- part (i)'s INDEX, NOT EVIDENCE rules, as a sibling of part (f) (`:239-259`);
- the `main=codex` inline carriage;
- the outer-session-only spawn (`:803`);
- the audit verdict and telemetry.

Because the harness evaluates `behavior-tests.md` against `SKILL.md` alone (`scripts/ptp-skill-behavior-tests.js:168`), assertions gain an optional `file` field scoped to the skill's own `references/`, so the rules in the reference are pinned by a durable test. Config gets `models.brainstorm-scout` (`skills/ptp-config/SKILL.md:272` pattern), and telemetry gets one §3.3 row plus two §3.4 rows (`skills/ptp-telemetry/references/3-the-ledger-record.md:89-118`). No caller runs the pre-step until 0084_04.

## Alternatives
- Keep the text in `SKILL.md` and trim other prose to make room. Rejected: it edits unrelated contract text, and the next slice hits the same wall.
- A `skills/ptp-brainstorm-scout/` skill. Rejected: a skill cannot restrict its tools, and it would add router and description budget load.
- Pin the reference literals only with one-time `grep` checks in the tasks. Rejected: they would not survive later edits.
- Re-letter the parts so the new part sits right after (f). Rejected: 28 references in `skills/`, `commands/` and `scripts/` outside the skill cite parts (f)-(h) by letter.

## Assumptions
- `models.brainstorm-scout` is a `<model>.<effort>` token (`skills/ptp-config/SKILL.md:713`), so its default is `sonnet.medium`. It is not a family and has no `codex.*` twin.
- Map cap: at most 60 non-blank lines and 900 words. Every line cites `path:line`, except the sole line `Nothing beyond the named files`.
- The scout restates 0084_01's stopping rule and names `ptp-brainstorming` as its owner, because the agent has no Skill tool.
- `check-prompt-budgets.js` already fails on 8 violations in the backlog commands. The gate is therefore "no new violation", never exit 0.
- Version: if the version still reads 0.19.0, bump it to 0.20.0. Otherwise add a "(0084_03)" sentence to the existing row.
