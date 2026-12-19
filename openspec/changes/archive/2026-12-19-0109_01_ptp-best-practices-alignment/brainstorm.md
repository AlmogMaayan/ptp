## Decision

Ship one release (0.50.0) that passes effort natively, adds report-only CI, adds a version consistency check, calms five shouted lines, and bumps the version, as `../0109_00_ptp-best-practices-alignment/brainstorm.md` asks.

The Agent tool takes an `effort` parameter, and the Workflow `agent()` call takes `opts.effort` (`'low' | 'medium' | 'high' | 'xhigh' | 'max'`, per the workflow-authoring script reference), so both spawn surfaces pass effort natively.

The `ptp-run-at-model` Claude spawn (`skills/ptp-run-at-model/SKILL.md:186-192`) passes `effort` and keeps one short effort line, `Work at **<effort>** effort.`, in its prompt.

`workflows/ptp-full-apply.js` passes `effort` at all three `agent()` calls (lines 286, 308, 340), and its `effortDirective()` helper returns only that effort line, without the deliberation sentence.

The deliberation-sentence table survives only for in-run use, because the inline fix path restates it verbatim and spawns nothing (`skills/ptp-review-loop/SKILL.md:206-209`).

## Alternatives

- Delete the table entirely — rejected: the inline fix path has no spawn, so the table is its only effort lever.
- Drop the effort line from prompts too — rejected: both agents expect their effort named in the prompt (`agents/ptp-apply.md:16`, `agents/ptp-review.md:11-12`).
- Keep the workflow prose-only, as its line-11 comment says — rejected: the script reference documents `opts.effort`.
- Inline the version check into `scripts/ptp-test.js` — rejected: every suite step is a spawned sibling script with an exit code (`scripts/ptp-test.js:69-137`).

## Assumptions

- `openspec/` is tracked, not gitignored, so the spec deltas ship with the change — `.gitignore` has no `openspec` entry, and `git ls-files openspec/specs` lists 62 files.
- `prompt-budgets` already fails on master with 8 violations in two backlog commands, so CI will report red until that is fixed elsewhere — `node scripts/ptp-test.js` on `epic-0109`.
- An unknown effort token falls back to `high` before it reaches `agent()`, which mirrors the existing fallback (`workflows/ptp-full-apply.js:18`).
- A suite run with `HOME` pointed at an empty folder stands in for a clean runner — no suite step reads `~/.claude` (grep of the spawned scripts).
- Prose that calls the spawn's effort line "the effort directive" stays accurate, so only text claiming effort is never a parameter changes (`skills/ptp-parallel-fanout/SKILL.md:23`, `skills/ptp-full-apply/SKILL.md:43`, `skills/ptp-full/SKILL.md:266`, `commands/plan-multiple.md:112-113,296`).
- The `review-loop` spec's dispatched-mode clause (`openspec/specs/review-loop/spec.md:613`) is outside the three named specs and stays as it is.
