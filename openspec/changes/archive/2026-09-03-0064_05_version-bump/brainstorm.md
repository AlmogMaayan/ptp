# Brainstorm — 0064_05_version-bump

## Decision

Ship epic 0064 by bumping the plugin from `0.6.2` to `0.7.0` in both manifests
(`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json`
`.plugins[0].version`, in lockstep) and adding **one** new top-of-table row to the README
`## Changelog` for `0.7.0`. `0.7.0` (minor bump) is correct: the epic adds a new `tdd` config key
and gates behavior on it under `mandatory`; the enforcement gates activate only under `mandatory`,
and the `advisory` default breaks nothing a consumer depends on, so it is additive, not breaking.

The single changelog row names the `tdd` key (`advisory | mandatory`, default `advisory`) and
summarizes all seven of the requester's numbered changes across the four prior slices, each tagged
with its owning slice id:

1. apply's conditional MUST-invoke of `ptp-test-driven-development` under `mandatory` (advisory
   keeps MAY) + the shared test-first sentence mirrored into both apply paths (0064_02).
2. the per-task RED/GREEN `tests` array on the apply stage record, with mandatory check-off gating
   returning `blocked` (0064_02).
3. the narrowed review-loop `(c1)` drop — spec-requirement-pointer findings survive under
   `mandatory`, vague ones still drop — mirrored into codex-review (0064_03).
4. the `ptp-writing-plans` testability shapes (`verify:` naming a test case, or
   `[prose-exempt: …]`) plus the new `review-plan` missing-shape finding (0064_04).
5. the reviewer rubric line catching a false `prose-exempt` / `RED: not applicable` claim on
   `scripts/` / `workflows/` files under `mandatory` (0064_03).
6. the new `scripts/ptp-test.js` single entry point wired into apply's final verification when the
   workspace root is the ptp repo itself (0064_02).
7. the retired dead effort round-down signal, replaced by a live "every checkbox names its test"
   signal (0064_04).

## Alternatives

- **One combined changelog row vs. one row per slice.** Chosen: one combined row. The requester
  asked for a single changelog row naming the key and all seven changes; the repo convention is one
  row per shipped version, not per slice, and epics 0057/0059/0060/0061/0062/0063 each landed as a
  single row.
- **`0.7.0` (minor) vs. `1.0.0` (major) vs. `0.6.3` (patch).** Chosen: `0.7.0`. A new configurable
  key + gated behavior is a feature (minor), matching how `0.5.0`/`0.6.0` marked feature epics.
  Patch understates a new key + gate; major would falsely imply a compatibility break the
  `advisory` default does not carry.
- **Spec delta vs. none.** The repo's prior version-bump-only change (`0057_12`) carried a minimal
  `plugin-docs` ADDED requirement, and `openspec validate --strict` requires at least one delta, so
  a minimal `plugin-docs` delta is added recording the lockstep bump + README entry (verified
  empirically at validate time; see tasks.md task 4).

## Exact changelog row to insert (apply pastes this verbatim at the top of the table)

`| **0.7.0** | New top-level `tdd` config key (`advisory` \| `mandatory`, default `advisory`, epic 0064) that makes ptp's TDD discipline enforceable; the enforcement gates activate only under `mandatory`, and the `advisory` default breaks nothing a consumer depends on. (1) Under `mandatory`, apply MUST load `ptp-test-driven-development` for any task touching executable code (advisory keeps the existing MAY), and one shared test-first sentence is mirrored into both apply paths, `agents/ptp-apply.md` and `commands/apply.md` (0064_02). (2) The apply stage record gains an optional per-task `tests` array recording RED/GREEN evidence (or a `prose contract` exemption); under `mandatory` an executable-code task with neither RED evidence nor a valid exemption may not be checked off — the executor returns `blocked` (0064_02). (3) The review-loop step-`(c1)` missing-test drop is narrowed: under `mandatory` a finding naming a specific spec requirement (its spec file and requirement name) survives, while a vague "needs more tests" with no pointer is still dropped — mirrored into `commands/codex-review.md` (0064_03). (4) `ptp-writing-plans` requires each checkbox to state its testability — a `verify:` clause naming the specific test file and case for behavior-changing work, or a literal `[prose-exempt: <reader>]` marker for prose-only work — and `review-plan` flags a behavior-changing checkbox carrying neither shape (High under `mandatory`, Medium under `advisory`) (0064_04). (5) Reviewers gain a rubric line: under `mandatory`, a `scripts/` / `workflows/` diff whose apply record or `tasks.md` falsely claims `prose-exempt` / `RED: not applicable` is a High finding (0064_03). (6) A new `scripts/ptp-test.js` single entry point (skill-behavior tests, prompt-budget check, openspec-skill sync check, compact lint) is wired into apply's final verification when the workspace root is the ptp repo itself (0064_02). (7) `commands/effort.md`'s dead "fine-grained TDD steps" round-down signal is retired and replaced with a live one — round the effort dial down when every behavior-changing checkbox already names its test case (0064_04). |`

## Assumptions

- Autonomous run, no clarifying questions. Assumed the four prior slices' proposals are the source
  of truth for the changelog wording; the summary claims only what those proposals state.
- The four prior slices are **planned, not applied**, so their README/config edits are NOT on disk
  yet. This slice touches only the changelog row; the `tdd` §Configuration table row belongs to
  `0064_01`'s own tasks and is out of scope here (verified: no `tdd` row exists in the live
  README §Configuration table).
- The README changelog convention prepends the newest row directly under `## Changelog` (the
  `0.6.2`/`0.6.1` rows already sit above the `| Version | Changes |` header line); the new `0.7.0`
  row goes at the very top, matching that placement.
- Both manifests currently read `0.6.2`; no build step generates either — both are hand-edited JSON
  bumped in lockstep.
