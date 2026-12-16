## Decision

Make `scripts/ptp-scout-map-check.js` truncate an over-cap map instead of failing it.  After the uncited-line strip (`scripts/ptp-scout-map-check.js:28`) it cuts the kept lines to 60 by dropping the tail, keeps dropping until 900 words also holds but never below one line, judges `sentinel-not-alone` and `conclusion` on the survivors, rewrites the file in place as the strip does (`scripts/ptp-scout-map-check.js:49`), and reports `truncated: <n>` beside `stripped`.  Only `empty`, `no-cited-lines`, `sentinel-not-alone`, `conclusion`, `rewrite-failed`, and `too-many-words` when the lone kept line alone exceeds 900 words, stay failures, so the pre-step hands the map down and the cache `store`, which runs only after exit 0 (`skills/ptp-run-at-model/references/scout-map-cache.md:10`), fills again.

The check is the one deterministic owner of the cap (`openspec/specs/brainstorm-scout/spec.md:36`), so the fix lives there.  The pre-step gains `scout map truncated: <n> lines` beside the stripped line, and its carve-out covers truncation (`skills/ptp-run-at-model/references/scout-prestep.md:14`, `:25`).  The scout's `## Return` states the caps as a hard "count before returning" rule (`agents/ptp-brainstorm-scout.md:37`).  The cache script, the scout gate, `ptp-brainstorming` and the brainstorm-full drop rule (`skills/ptp-brainstorm-full/SKILL.md:59`) do not change.

## Alternatives

- Raise `MAX_LINES` to 80 — rejected: the cap guards the main run's prompt budget, and a higher cap only moves the cliff.
- Re-spawn the scout with a "trim to 60" prompt — rejected: the pre-step and its spec forbid a retry (`skills/ptp-run-at-model/references/scout-prestep.md:25`, `openspec/specs/run-at-model/spec.md:1846`), and a model-driven trim is neither cheap nor deterministic.
- Run `store` before the check — rejected: the cache would hold uncited lines and conclusions, and part (i) would still be omitted.
- Truncate in the outer session's prose — rejected: not deterministic, and `tests/cli/scout-map-check.json` can only pin script behavior.

## Assumptions

- Truncation drops the tail; the scout traces outward from the entry (`agents/ptp-brainstorm-scout.md:23`), so later lines sit farthest from it.
- A problem on a dropped tail line is forgiven, since that line reaches neither the main run nor the cache.
- `lines` and `words` report survivors; the rewrite runs when `stripped` or `truncated` is above 0 and no problem remains; each notice prints only above 0.
- `over-word-ceiling` (`tests/cli/scout-map-check.json:103`) flips to exit 0 like `sixty-one-lines` (`:85`) and becomes the word-cap case.
- Both spec requirements pinning the cap as a failure (`openspec/specs/brainstorm-scout/spec.md:36`, `openspec/specs/run-at-model/spec.md:1846`) take MODIFIED deltas.
- The pressure test at `skills/ptp-run-at-model/behavior-tests.md:268` is rewritten around `conclusion`, and a "truncated map is discarded" test mirrors line 308.
- The firmer scout rule stays within the section budget `scripts/check-prompt-budgets.js:44` pins.
- Single slice under epic 0094, with version bumps and a README changelog row.
