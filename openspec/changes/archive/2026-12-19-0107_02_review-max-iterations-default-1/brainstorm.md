## Decision

Change only the built-in default of `review.maxIterations` from 5 to 1, and edit every place that restates the old default.

The key keeps its name, its domain (a positive integer, no upper bound) and its forgiving layered reader (`skills/ptp-review-loop/SKILL.md:64-88`).

The registry entry `default: 5` (`skills/ptp-config/SKILL.md:65`) is the one default `/ptp:config` shows, and the loop's resolution block (`skills/ptp-review-loop/SKILL.md:72`) is the one the loop applies.  Every other site only restates it: `skills/ptp-review-loop/SKILL.md:261`, `:802`, `README.md:54`, `:77`, `commands/review-full.md:131`, `commands/review-plan-full.md:129`, `skills/ptp-review-brainstorm-full/SKILL.md:51`, `:239`, `skills/ptp-config/SKILL.md:512`, `:772`.

The specs follow: `openspec/specs/review-loop/spec.md:8` and `:1595`, `openspec/specs/run-at-model/spec.md:282`, and `openspec/specs/config/spec.md:216`.

This slice lands after `0107_01_review-loop-fix-check`.  Without that fix check, a cap of 1 ends every run that fixed something in `ITERATION CAP REACHED` (`skills/ptp-review-loop/SKILL.md:461`, `:561-566`), which stops `/ptp:full` (`skills/ptp-full/SKILL.md:114`) and the apply workflow (`workflows/ptp-full-apply.js:382-385`).

## Alternatives

- Default 2, as the research suggested — rejected: the user asked for 1 (`openspec/changes/0107_00_orchestration-token-time-efficiency/prompt.md:36`).
- A new review-loop mode key — rejected: the user keeps raising `review.maxIterations` as the lever (`prompt.md:91`).
- Drop the default from every restating site and keep only the registry — rejected: it widens the slice into a doc rewrite, and the README table needs a value anyway.

## Assumptions

- The user's global file sets `"maxIterations": 5` (`C:\Users\maaya\.claude\ptp\config.json:8`), which beats the default.  It is outside the repo, so no task edits it.  The slice report tells the user to set it to 1 with `/ptp:config` after installing the release that carries slice 1.
- Sites that stay at 5: `skills/ptp-backlog-run/SKILL.md:98`, `:132`, `:652` and `commands/backlog-run.md:8` are the backlog `count:` default, and `scripts/ptp-resolve-workspace.js:425` passes 5 to a generic resolver as a test argument.
- The `"5"` and `5.5` invalid-value examples (`skills/ptp-review-loop/SKILL.md:82-83`, `skills/ptp-config/SKILL.md:778-779`) show bad input, not the default, so they stay.
- The delta for `review-loop/spec.md:8` is archived after slice 1's delta for the same requirement and replaces that requirement.  So it must carry slice 1's fix-check wording plus the new default.
