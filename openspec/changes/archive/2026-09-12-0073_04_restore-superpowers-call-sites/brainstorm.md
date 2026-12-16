## Decision

Restore the 36 `superpowers:*` invocations that commit `205cfe4` removed, across exactly 18 caller
files, as a **directive-gated branch** at each site rather than a straight revert: where the run's
spawn-prompt skill-set directive (emitted by `0073_03`) names `tdd-plugin=superpowers`, invoke
`superpowers:<x>`; under `tdd-plugin=ptp` or an absent directive, invoke the existing `ptp-<x>`
(unchanged). Grounded in `git diff 205cfe4^ 205cfe4 -- <path>` per file. The branch lives **only in
callers**; the seven `ptp-*` replacement skills are not touched.

The 18 files and their removed-token counts (verified by `git diff` on `superpowers:[a-z-]+`):
agents/ptp-apply.md(2: tdd+verification), agents/ptp-review.md(2: requesting+receiving),
commands/analyze.md(1: systematic-debugging), commands/brainstorm-full.md(1), brainstorm-only.md(3),
brainstorm.md(3), plan-multiple.md(2), plan.md(7: brainstorming×4+writing-plans×3),
codex-review-loop.md(1), codex-review-plan-loop.md(1), codex-review-prd-loop.md(1), review-fix.md(1),
review-full.md(2), review-loop.md(1), review-plan-full.md(1) — all receiving-code-review;
skills/ptp-analyze/SKILL.md(2: systematic-debugging), skills/ptp-brainstorm-full/SKILL.md(2:
brainstorming), skills/ptp-review-loop/SKILL.md(3: requesting+receiving×2). By skill:
brainstorming 15, receiving-code-review 11, writing-plans 3, systematic-debugging 3,
requesting-code-review 2, verification-before-completion 1, test-driven-development 1 = 36.

Branch shape: agents/commands/skills cannot read config, so each site keys on the **directive TEXT**
the spawn prompt carries (per `0073_03` design). Each restored line carries the literal marker
`tdd-plugin=superpowers` beside its `superpowers:<x>` token (the convention `0073_07`'s rewritten gate
in brainstorm §7 assumes), making every site both self-documenting and greppable.

## Alternatives

- Straight `git revert` of the removed lines — rejected: it would drop the `ptp-<x>` default the whole
  epic preserves; the request is restore-**plus**-branch, not restoration.
- One checkbox per file (18) — rejected: exceeds the 15-checkbox tasks budget; cluster by skill family.

## Assumptions

- Restoration is adaptive, not verbatim: removed text is the ground truth for the `superpowers:<x>`
  token and its wording, re-expressed as a two-arm branch. Live invocations become "invoke X under
  the directive, else Y"; descriptive citations name both variants.
- Output/commit/gate behavior is OUT of scope (`0073_05`): restored `superpowers` arms initially point
  at Superpowers' own default output paths and behavior until `0073_05` redirects them. Declared, not a defect.
- The 7 replacement skills stay untouched, so the `scripts/ptp-skill-behavior-tests.js` guard
  (line 581, scanning only skills declared in `tests/pressure/*.json`, none of them a caller here) keeps passing.
