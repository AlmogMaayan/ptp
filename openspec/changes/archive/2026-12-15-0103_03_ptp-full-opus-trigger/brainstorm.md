## Decision

Put the opus trigger's full contract in a new file, `skills/ptp-full/references/opus-recut.md`, and give `skills/ptp-full/SKILL.md` only short pointers.

The skill body is 8,061 words against a 10,000-word cap that no allowlist entry can waive (`scripts/check-prompt-budgets.js:31,80,545-546`).  A reference file is outside that cap: the checker reads `references/*.md` only for its policy-heading scan (`scripts/check-prompt-budgets.js:154-156,605-607`).

The file follows the existing convention: line 1 is `> Loaded from skills/ptp-full/SKILL.md when: …`, then a `##` heading (`skills/ptp-backlog-run/references/when-a-write-group-does-not-complete.md:1-2`).

The pointers go where a reader of today's rules would otherwise miss the exception: step 1's ordering (`skills/ptp-full/SKILL.md:108`), the *Auto re-cut* trigger list (`:124-137`), recursion safety (`:177-179`), the growth cap (`:196-211`), the guard recommendation (`:212-214`) and the hard rules (`:308-310`).

The spec delta is one ADDED requirement in `full-plan`, beside the two auto re-cut requirements (`openspec/specs/full-plan/spec.md:404,562`).

## Alternatives

- Write the whole contract inline in `SKILL.md` — rejected: it would add about 1,000 words to a file that already carries the two other triggers' long text, and every later trigger change would push it toward the hard cap.
- Rewrite the two existing auto re-cut requirements as MODIFIED blocks — rejected: each must be reproduced in full, and one ADDED requirement can state the opus exceptions without touching them.
- Detect "changed nothing" from `git status` — rejected: `openspec/` is gitignored, so git cannot see it.

## Assumptions

- The input `plan-multiple` takes is named the "opus re-cut input".  `0103_01_plan-multiple-opus-recut-input` defines it, and this slice cites it without restating it.
- The cut rule that decides whether to split is `0103_02_opus-recut-cut-rule`'s, so this slice only decides when to call and what each outcome means.
- "Changed nothing" is judged by a before-and-after listing of `openspec/changes/` and `openspec/brainstorms/`: each path with its size and last-write time.
- The depth cap is checked as today: a slice at depth 2 is declined.  A split's children keep the parent's depth.
- The real slice count reaching `max(originalCount * 3, originalCount + 2)` is a decline.  An opus split's net growth is then left out of `currentTotal`, so it never sets the over-cap lock.
- Slices created after step 2 begins, such as budget-trigger children, are never offered, because the pass runs once.
