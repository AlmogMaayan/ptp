# Tasks — 0058_01_wire-analyze-run-at-model

Paths are repo-relative. "The section" below means the new section added in task 1.1.

## 1. Wire the dispatch into the owning skill and record its spawn site

- [x] 1.1 In `skills/ptp-analyze/SKILL.md`, add a `## Run at model` section between `## Purpose` and
  `## Classify the input`, modelled on the same-named section of `skills/ptp-prd/SKILL.md`; verify:
  `grep -n "^## Run at model" skills/ptp-analyze/SKILL.md` prints one line whose number is below the
  `## Purpose` line and above the `## Classify the input` line.
- [x] 1.2 In the section, make the outer session run the `ptp-branch-guard` preamble first — branch
  name from a ≤5-kebab-word summary of the subject, *Branch naming* case 3 — as the command's only
  outer-session precondition, allocating no change id; verify: the section body contains
  `ptp-branch-guard`, `case 3`, and `only outer-session precondition`.
- [x] 1.3 In the section, make the outer session then invoke `ptp-run-at-model` once at target
  `opus.high`, the work being this skill's classification, routing, read-only investigation,
  change-folder resolution, and analysis-doc write; verify: the section body contains `invoke`,
  `ptp-run-at-model`, `opus.high`, and `investigation`.
- [x] 1.4 In the section, require the run's prompt to carry the raw subject text and the note that its
  own branch-guard check is a no-op so it must not launch `ptp-branch-prep`; verify: the section body
  contains `raw subject`, `no-op`, and `ptp-branch-prep`.
- [x] 1.5 In the section, require the outer session to relay per *Result relay* keeping `completed`,
  `refused`, and `needs-human-action` distinct, an inconclusive analysis relaying as `completed`;
  verify: the section body contains `Result relay` and all three state literals.
- [x] 1.6 Rewrite `## Purpose`'s *Model dispatch target* paragraph into a pointer to the section, and
  restate its write-capable paragraph so the outer session owns the guard; verify:
  `grep -c "Model dispatch target" skills/ptp-analyze/SKILL.md` prints `1`, and that line names
  `## Run at model`.
- [x] 1.7 Add one rule under `## Hard rules` of `skills/ptp-analyze/SKILL.md`: the dispatch wiring
  lives here, never in `commands/analyze.md`, an ordinary thin front door; verify:
  `grep -n "commands/analyze.md" skills/ptp-analyze/SKILL.md` prints a line below the `## Hard rules`
  line.
- [x] 1.8 In `skills/ptp-run-at-model/SKILL.md`, add `ptp-analyze` to the `skills/` half of the
  *Spawn-site audit* `opus.high` row (that row is taken from the site files themselves, and the file
  naming the target is now `skills/ptp-analyze/SKILL.md`); leave the row's `commands/` half and the
  *Which commands use this skill* table untouched; verify:
  `grep -c "ptp-analyze" skills/ptp-run-at-model/SKILL.md` prints `1`, and that occurrence is on the
  `opus.high` spawn-site row.

## 2. Correct the auto-start coverage surface

- [x] 2.1 In `skills/ptp-telemetry/references/15-the-auto-start-preamble.md` §15.6, drop the
  `/ptp:analyze` verdict row and stop the lead sentence conflating *references `ptp-run-at-model`*
  with *reaches this preamble*. Leave the `0032_01`-anchored reference count itself untouched — it
  still reads `37 of the 44`, because `commands/analyze.md` names the skill nowhere either before or
  after this change — and instead say there that a command reaching the preamble through its owning
  skill counts as covered and so carries no row, `/ptp:analyze` being that case, leaving **six**
  commands with a verdict each. Move the `/ptp:archive-and-deploy` row's running total from
  `38 covered in total` to `39 covered in total`, and re-point the bounded-gap paragraph off
  `/ptp:analyze` onto that residual set. Verify: no line of that file's §15.6 verdict table names
  `/ptp:analyze`, and
  `grep -cE "37 of the 44|39 covered in total" skills/ptp-telemetry/references/15-the-auto-start-preamble.md`
  prints `2`.

## 3. Verification

- [x] 3.1 Confirm `commands/analyze.md` is unchanged and no new heading collides with a single-owner
  policy; verify: `git diff --name-only -- commands/analyze.md` prints nothing, and
  `grep -nE "^#+ (Branch safety|Model dispatch)$" skills/ptp-analyze/SKILL.md` prints nothing.
- [x] 3.2 Run `npx -y openspec validate 0058_01_wire-analyze-run-at-model --strict`,
  `node scripts/check-prompt-budgets.js`, and `node scripts/ptp-skill-behavior-tests.js`; verify:
  validate passes, the behavior tests exit `0`, and no checker line names `commands/analyze.md`,
  `skills/ptp-analyze/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`, or the file edited in task 2.1.
