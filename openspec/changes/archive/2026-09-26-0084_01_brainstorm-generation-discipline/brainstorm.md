## Decision
Rewrite the body of `skills/ptp-brainstorming/SKILL.md` in place. It is the generation text that runs only under `tdd-plugin=ptp`, because `commands/plan.md:69` and the other dispatch sites swap in `superpowers:brainstorming` otherwise. The new order is Mode, Intent first, Inspect as a bounded search, Decide, Output, Never. The bounded search carries the stopping rule, outline reads and specs-as-index, replacing "Inspect before deciding" (`SKILL.md:27-31`). Decide absorbs "Alternatives" (`SKILL.md:33-37`) and adds the existing-architecture preference, the deliberate "materially simpler or more native" question and a mental flow walk. Mode gains the interactive-only question limits. The body is 479 words today (the `openspec/specs/ptp-brainstorming/spec.md:15` count, after the frontmatter fence) and must stay under 500, so the rules replace text rather than add to it. A draft carrying every rule measured 488. The capsule stays Decision/Alternatives/Assumptions. Fixtures: PT-B6 to PT-B9 in `pressure-tests.md`, plus a sibling `behavior-tests.md`, which `scripts/ptp-skill-behavior-tests.js:1268-1271` discovers automatically.

## Alternatives
- Append the rules and add a `budget-exception` line. Rejected: `spec.md:14` forbids claiming an exception, and the epic requires replacement.
- Guard the new rules only with one-off `node -e` greps in tasks. Rejected: they guard nothing after apply. `behavior-tests.md` is the native, persistent gate, following the `skills/ptp-writing-plans/behavior-tests.md` precedent.
- Use a `tests/pressure/*.json` corpus. Rejected: that shape demands a `## Rules` section with rule ids (`scripts/ptp-skill-behavior-tests.js:704-708`), which would restructure the skill. Slice 0084_02 owns the review corpus.

## Assumptions
- The budget is the body count (`spec.md:42`). The harness's whole-file count (`scripts/ptp-skill-behavior-tests.js:575-578`) binds only `tests/pressure` skills, and brainstorming is not one of them.
- Every existing spec clause survives the rewrite: the Skill-tool load route, no `superpowers` string, no `docs/plans` copy, no git, replace rather than append, and no option that inspection eliminated (`spec.md:26-33,93-96,116-122`).
- "Exactly five" pressure scenarios (`spec.md:138`) becomes exactly nine. No script parses `pressure-tests.md` today (a grep of `scripts/` finds no reference), so a task-level parse verifies it.
- Version: if `.claude-plugin/plugin.json:4` still reads 0.19.0 at apply time, bump to 0.20.0 with a new README row above `README.md:408`. Otherwise add a "(0084_01)" sentence to the row a sibling already created.
- These stay untouched: the superpowers dispatch lines, the `ptp-run-at-model` directive, and `ptp-review-brainstorm`, which 0084_02 owns.
