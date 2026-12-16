# Tasks — 0076_03_codex-effort-rubric

Depends on `0076_02_run-at-model-codex-tier-consume` (task 4 extends its `main==codex` apply branch).
Edits are Markdown; each proof is a structural grep, then `openspec validate --strict` and the linter.

- [x] 1. In `commands/effort.md`, replace the opening statement (~lines 8-11) with the apply-mode
  overturn: `effort.md` now persists a second Codex line `/ptp:apply` consumes, while staying
  role-agnostic and not resolving `roles.main`.
  Check: `grep -ni "never a runtime setting" commands/effort.md` returns nothing.

- [x] 2. In `commands/effort.md`, add a "Codex apply line" subsection after step 6: line 2 grammar,
  the `codex.effortRubricModels.{low,mid,high}` model map, the effort cap, the `--` delimiter, both lines
  always written. Details in design.md.
  Check: `grep -n "codex.effortRubricModels" commands/effort.md` and `grep -n "xhigh" commands/effort.md` match.

- [x] 3. In `commands/effort.md`, add a one-line cross-reference in the fix-mode `roles.main=codex` branch
  (~lines 236-239) distinguishing the ephemeral fix hint from the apply-mode line-2 mechanism (fix
  behavior unchanged).
  Check: `grep -n "apply" commands/effort.md` matches within the fix-mode section; `grep -ni "prompt hint" commands/effort.md` still matches.

- [x] 4. In `skills/ptp-run-at-model/SKILL.md`, extend the `main==codex` apply branch to read `effort.md`
  line 2 first (parse on last `--`; `-m` when model non-empty; `-c model_reasoning_effort`; optional
  `xhigh` hint), else fall back to the `0076_02` tier default. Contract in design.md.
  Check: `grep -n "line 2\|effortRubricModels" skills/ptp-run-at-model/SKILL.md` matches near the `main==codex` apply text.

- [x] 5. Write the `effort-rubric` spec delta (`specs/effort-rubric/spec.md`): MODIFIED persisted-output
  requirement (two lines) + ADDED Codex-rubric requirement, each with scenarios.
  Check: `grep -n "MODIFIED Requirements\|ADDED Requirements" openspec/changes/0076_03_codex-effort-rubric/specs/effort-rubric/spec.md` shows both.

- [x] 6. Write the `run-at-model` spec delta (`specs/run-at-model/spec.md`): MODIFIED "apply and effort
  acknowledge the main agent may be Codex" for the line-2 consumer, with scenarios.
  Check: `grep -n "line 2" openspec/changes/0076_03_codex-effort-rubric/specs/run-at-model/spec.md` matches.

- [x] 7. Bump the version: `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` from
  `0.13.1` to the next patch, plus a `README.md` changelog row.
  Check: `grep -rn "0.13.1" .claude-plugin/` returns nothing; the new version appears in both files and the README row.

- [x] 8. Final verification: `npx -y openspec validate 0076_03_codex-effort-rubric --strict` (clean) and
  `node scripts/ptp-compact-lint.js --workspace "E:\git\AlmogMaayan\ptp" --change
  0076_03_codex-effort-rubric` (no keyed-budget overrun).
