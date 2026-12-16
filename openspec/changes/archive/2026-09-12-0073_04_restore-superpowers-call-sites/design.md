# Design — restore superpowers call sites

## Decisions

**Restore-plus-branch, not revert.** The request restores the removed `superpowers:<x>` tokens but
each site becomes a two-arm branch, not a straight revert. The `ptp-<x>` invocation that `205cfe4`
installed stays as the default arm; the restored `superpowers:<x>` becomes the arm taken only under
`tdd-plugin=superpowers`. Ground truth for the token, its skill, and its surrounding wording is
`git diff 205cfe4^ 205cfe4 -- <path>` per file; the wording is adapted into the branch, not pasted.

**Sites key on the directive TEXT, never on config.** Commands, agents, and caller skills cannot read
`tdd-plugin` (only the outer session resolves it, `0073_01`). Per `0073_03`, every main-run spawn
prompt carries a one-line skill-set directive naming the resolved value. Each restored site therefore
branches on that carried line: *"when the skill-set directive names `tdd-plugin=superpowers`, invoke
`superpowers:<x>`; otherwise invoke `ptp-<x>`."* `agents/ptp-apply.md` and `agents/ptp-review.md` —
called out in the request as unable to read config — use exactly this key, as `0073_03` intends.

**Same-line marker.** Each restored `superpowers` arm carries the literal `tdd-plugin=superpowers` on
the same line as its token. This serves three ends at once: it is the branch condition's own wording,
it documents why the token is present, and it is the mechanical hook the conditional invocation gate
keys on (the convention the original request §7 assumes for the rewritten gate).

**Live invocation vs. descriptive citation.** Most sites are live "invoke X" instructions and become
"invoke `superpowers:<x>` under the directive, else `ptp-<x>`." A few are descriptive citations
(e.g. `commands/plan.md` "it only invokes Skills (`ptp-brainstorming`, `ptp-writing-plans`, …)"); a
citation names both variants — `ptp-<x>` / `superpowers:<x>` under `tdd-plugin=superpowers` — so the
token is restored without asserting an unconditional invocation.

## Per-file restoration map (36 tokens / 18 files)

Verified via `git diff 205cfe4^ 205cfe4` on `superpowers:[a-z-]+`:

| File | Restored tokens |
|---|---|
| agents/ptp-apply.md | test-driven-development, verification-before-completion |
| agents/ptp-review.md | requesting-code-review, receiving-code-review |
| commands/analyze.md | systematic-debugging |
| commands/brainstorm.md | brainstorming ×3 |
| commands/brainstorm-only.md | brainstorming ×3 |
| commands/brainstorm-full.md | brainstorming |
| commands/plan-multiple.md | brainstorming ×2 |
| commands/plan.md | brainstorming ×4, writing-plans ×3 |
| commands/review-fix.md | receiving-code-review |
| commands/review-full.md | receiving-code-review ×2 |
| commands/review-loop.md | receiving-code-review |
| commands/review-plan-full.md | receiving-code-review |
| commands/codex-review-loop.md | receiving-code-review |
| commands/codex-review-plan-loop.md | receiving-code-review |
| commands/codex-review-prd-loop.md | receiving-code-review |
| skills/ptp-analyze/SKILL.md | systematic-debugging ×2 |
| skills/ptp-brainstorm-full/SKILL.md | brainstorming ×2 |
| skills/ptp-review-loop/SKILL.md | requesting-code-review, receiving-code-review ×2 |

Totals by skill: brainstorming 15, receiving-code-review 11, writing-plans 3, systematic-debugging 3,
requesting-code-review 2, verification-before-completion 1, test-driven-development 1.

## Invariants

- **The seven `ptp-*` replacement skills are never edited.** The branch lives only in callers. The
  guard `scripts/ptp-skill-behavior-tests.js` (line 581, `/superpower[s]:/`) scans only skills declared
  in `tests/pressure/*.json` (currently the three code-review skills); none of the 18 callers is one of
  the seven, so the guard keeps passing untouched. `ptp-analyze`, `ptp-brainstorm-full`, and
  `ptp-review-loop` are callers, not replacement skills, and are outside the fixture's scan set.
- **No executable code changes.** All 18 files are prose (`.md`) consumed by agents; there is no test
  to run for the restoration itself — verification is grep-based plus the unchanged behavior-test suite.

## Failure / deferred behavior

- **Output paths (deferred to `0073_05`).** The restored **writing** `superpowers` arms
  (brainstorming, `writing-plans`, and `systematic-debugging`) initially point at Superpowers' own
  default output paths, auto-commit, and approval-gate behavior; no site enforces the ptp
  redirection/no-commit posture for them until `0073_05` adds the per-site override. The **review-family**
  arms are different: they produce no committed output of their own, and their no-commit/no-approval-gate
  posture is discharged by the skill-set directive `0073_03` already carries into every main-run prompt —
  so `0073_05` adds no override for them (matching `0073_05`'s own review-family carve-out). This is
  coherent and shippable: the `ptp` default arm is unaffected, and the writing `superpowers` arm runs
  Superpowers' as-shipped output/commit behavior only until `0073_05` redirects it.
- **Closes `0073_03`'s RED group.** `0073_03` is RED until a consumer reads its directive; this slice is
  that consumer, making `0073_03` GREEN.

## Spec boundary with `0073_07`

This slice carries only the **minimal** `superpowers-migration` delta needed to keep the repo spec true
once tokens return: the "No active runtime surface invokes a Superpowers skill" requirement is narrowed
to admit the directive-gated branch lines. The full two-environment policy rewrite — the other
requirement changes in the original request §7 and the durable `ptp-skill-contract` copy — is
`0073_07`'s, which depends on this slice and supersedes this minimal delta. Leaving the requirement
unmodified was rejected: shipping call-site tokens the live spec forbids would leave the repo self-
contradictory before `0073_07` lands.
