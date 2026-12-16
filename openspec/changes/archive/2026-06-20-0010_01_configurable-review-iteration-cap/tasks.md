# Tasks — 0010_01_configurable-review-iteration-cap

> For Claude: implement sequentially. These are markdown artifacts (no executable test suite);
> "verification" means contract review of the markdown plus `npx -y openspec validate --strict`.
> Actual edits happen in `/ptp:apply`. SLICE BOUNDARY: do NOT modify `skills/ptp-config/SKILL.md`
> or `commands/config.md` — that is slice 02.

## 1. Resolver in `skills/ptp-review-loop/SKILL.md`

- [x] 1.1 Add a new **Resolution** subsection mirroring `skills/ptp-codex-mode/SKILL.md`'s
      "Resolution" block: read global `~/.claude/ptp/config.json` first, then project
      `<repo>/.claude/ptp/config.json` overriding key-by-key; extract `review.maxIterations` (JSON
      shape `{ "review": { "maxIterations": <int> } }`); default `5`.
- [x] 1.2 In that subsection, state the validity test: a valid value is a **positive integer
      (`>= 1`)**; no upper bound is enforced. A non-integer (`5.5`), a string (`"5"`), `0`, a
      negative number, a boolean (`true`), or any wrong type is invalid.
- [x] 1.3 In that subsection, adapt `ptp-codex-mode`'s reader-posture statement to this key while
      preserving its semantics, carrying its posture clause **"never crash, never STOP over a config
      typo" verbatim**: a layer whose file is missing / key is absent / JSON is unparseable / value is
      invalid is ignored, leaving the prior valid layer in force; the cap is the default `5` only when
      no layer supplies a valid value.
- [x] 1.4 State that resolution happens **once at the start of a loop run** and the value is held
      fixed for the duration of that run (it becomes the constant it is today).

## 2. State table + hard rule in `skills/ptp-review-loop/SKILL.md`

- [x] 2.1 Change the in-conversation state-table row
      `| MAX_ITERATIONS | 5 | constant (not configurable in v1) |`
      to describe `MAX_ITERATIONS` as *resolved from `review.maxIterations` (layered config) at loop
      start; default 5; held fixed for the run*.
- [x] 2.2 Replace the hard rule "**Iteration cap is fixed at 5.** There is no `--max-iterations`
      flag in v1. If the cap is hit, report and stop — do not silently increment past it." with a
      rule stating the cap is resolved from `review.maxIterations` (layered config, default 5),
      there is **no** `--max-iterations` CLI flag, and — unchanged — if the cap is hit the loop
      reports and stops and does NOT silently increment past it.
- [x] 2.3 Update the skill's frontmatter `description` so its "iteration cap (5)" phrasing reflects
      the configurable cap (default 5) and no longer contradicts the body.
- [x] 2.4 Rewrite the `ITERATION CAP REACHED` terminal-state sentence
      "Reached when step (a) increments `iteration` past `MAX_ITERATIONS` (5)." to drop the hardcoded
      `(5)` annotation — e.g. "Reached when step (a) increments `iteration` past `MAX_ITERATIONS`
      (the resolved cap)." — so it does not contradict a configured non-5 value.
- [x] 2.5 Confirm the per-iteration cap-check semantics (step (a) increment + `iteration >
      MAX_ITERATIONS` abort to `ITERATION CAP REACHED`) are otherwise unchanged — only the source of
      `MAX_ITERATIONS` changes from a literal to a resolved value.

## 3. The four loop command files (verbiage only)

- [x] 3.1 `commands/review-loop.md`: change "the iteration cap (5)" → "the configured iteration cap
      (default 5)"; change the hard rule "Iteration cap is **5** and is not configurable." →
      "Iteration cap is configurable via `review.maxIterations` in ptp config; default 5."
- [x] 3.2 `commands/codex-review-loop.md`: same two edits as 3.1; also update the frontmatter
      `description`'s "iteration cap (5)" → "configured iteration cap (default 5)". Leave the Codex
      stdin / sandbox rules untouched.
- [x] 3.3 `commands/review-plan-loop.md`: same two edits as 3.1 (intro "iteration cap (5)" and the
      "Iteration cap is **5** and is not configurable." hard rule).
- [x] 3.4 `commands/codex-review-plan-loop.md`: same two edits as 3.1; also update the frontmatter
      `description`'s "iteration cap (5)" → "configured iteration cap (default 5)". Leave the Codex
      stdin / sandbox rules untouched.

## 4. Spec delta

- [x] 4.1 Confirm `specs/review-loop/spec.md` exists with `## ADDED Requirements` and a requirement
      "Review-loop iteration cap resolved from layered config" using SHALL/MUST, plus scenarios:
      default-5-when-absent, project-overrides-global, valid-positive-integer-honored,
      no-valid-value-anywhere → default 5, an-invalid-layer-is-ignored-retaining-the-prior-valid-layer,
      and reaching-the-cap reports and stops.

## 5. Verification (maps to proposal Success criteria)

- [x] 5.1 Confirm `skills/ptp-review-loop/SKILL.md` has the new Resolution subsection (global →
      project override, positive-integer validity, default 5, "never throw, never STOP" posture),
      the updated state-table row, and the rewritten hard rule.
- [x] 5.2 Grep the skill and the four command files for any lingering cap wording — confirm no
      "fixed at 5", "not configurable", bare "iteration cap (5)", or any hardcoded cap-related `(5)`
      / `MAX_ITERATIONS (5)` annotation remains anywhere in the skill (including the terminal-state
      sentence); confirm each now reads "configured iteration cap (default 5)" / references
      `review.maxIterations`.
- [x] 5.3 Confirm `skills/ptp-config/SKILL.md` and `commands/config.md` are **unchanged** (slice
      boundary held) — e.g. `git diff --stat` shows neither touched.
- [x] 5.4 Run `npx -y openspec validate 0010_01_configurable-review-iteration-cap --strict` and
      confirm it passes.
