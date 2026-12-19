## Decision

Add one authoring rule to `skills/ptp-artifact-contract/SKILL.md` §2, and add no new check.

The rule has three parts:

- A requirement's description, the text between `### Requirement:` and its first `####` heading, holds at most 500 characters, not counting blank lines and fenced code.
- Extra detail goes into scenarios or a separate requirement.
- A `MODIFIED` block never lengthens a description that is already over the limit.

`openspec validate <change-id> --strict` stays the only enforcement, because `commands/plan.md:131` stops the planner on it.

## Alternatives

- Rule plus a per-requirement check in `scripts/ptp-compact-lint.js` — gain: also covers OpenSpec older than 1.14.1.  Rejected: a second mechanism for one rule.  The linter runs at plan step 5, after the validator stopped at step 4 (`commands/plan.md:131`, `:141-145`).  It spawns no subprocess (`scripts/ptp-compact-lint.js:16-18`), so it would copy OpenSpec's extraction and growth logic, which can drift.
- Drop `--strict` — gain: no authoring change.  Rejected: every warning then passes (`openspec@2.4.1/dist/core/validation/validator.js:909-911`), including a missing SHALL/MUST (`:264-269`), and 54 call sites in 27 files change.
- Stay on OpenSpec below 1.14.1 — gain: no ptp change.  Rejected: it refuses the request, and the session-start hook keeps recommending the update (`scripts/ptp-openspec-version-check.js:49`).
- Rewrite the long requirements already in `openspec/specs/` — rejected: no ptp step needs it.  A change is checked only for ADDED text and MODIFIED growth, and archive validates without strict mode (`openspec@2.4.1/dist/core/archive.js:1160`, `:1492`).

## Assumptions

- The rule is a contract shape rule, not upstream grammar — §2 already owns two rules that OpenSpec behavior drives (`skills/ptp-artifact-contract/SKILL.md:95-103`), and `commands/plan.md:85-86` makes the contract the planner's shape source.  So `schemas/ptp-compact/schema.yaml:78-85`, its copy, and `commands/plan.md:125-128` only point to §2.  The other reading: upstream states the rule in its own schema (`openspec@2.4.1/schemas/spec-driven/schema.yaml:109`).
- `skills/ptp-writing-plans/SKILL.md` gets no rule, despite the prompt — it writes `tasks.md` and only reads spec deltas (`:18-24`).
- The limit is "more than 500", and blank lines and fenced code do not count — `openspec@2.4.1/dist/core/parsers/requirement-text.js:62-84`, `validator.js:275`.  A 2.4.1 scratch trial passed 500 characters, failed 501, and passed a long scenario.
- A `MODIFIED` block is flagged only when its description is over 500 and longer than the current one — `validator.js:675-679`.  The trial passed an unchanged 617-character description, and failed it with one added sentence.
- The `MODIFIED` clause is needed — 578 of 691 requirements in `openspec/specs/` are over the limit (`openspec validate --specs --strict --json` on 1.13.0).
- The rule needs no minimum OpenSpec version to be correct, but only OpenSpec 1.14.1 or newer enforces it, and `--strict` fails on it from there; an older install accepts a long requirement unchecked, which is acceptable because the session-start hook already recommends updating.
- OpenSpec 2.4.1 needs Node 22.20.0 or newer, not the prompt's 22.12 — `openspec@2.4.1/package.json:41`.
