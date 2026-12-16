## 1. ptp-run-at-model prompt surfaces (sites i, ii)

- [x] 1.1 In `skills/ptp-run-at-model/SKILL.md` step 5, add part **(h)** after part (g) (`:234`) and
  before "The spawn is foreground" (`:236`): the skill-set directive for the resolved `tdd-plugin`
  value, both variants per `design.md`. `[prose-exempt: ptp-run-at-model spawn prompt]`; verify:
  `grep -n "Skill-set directive" skills/ptp-run-at-model/SKILL.md` shows a `(h)` part before the
  foreground-spawn line.
- [x] 1.2 In `skills/ptp-run-at-model/SKILL.md` `main=codex` block, add a `$WORK_PROMPT` bullet after
  the workspace-root bullet (`:595-596`) carrying the same directive verbatim.
  `[prose-exempt: codex $WORK_PROMPT]`; verify:
  `grep -c "Skill-set directive" skills/ptp-run-at-model/SKILL.md` ≥ 2.

## 2. Workflow directive emission (site iii)

- [x] 2.1 In `workflows/ptp-full-apply.js`, add a `tddPluginDirective(tddPlugin)` helper (beside
  `effortDirective`/`fastNote`) returning the two directive variants, and a module-level `tddPlugin`
  const parsed by strict identity (`=== 'superpowers' ? 'superpowers' : 'ptp'`) beside `fast`/
  `telemetry`/`workspaceRoot`. verify: `node -e "require('E:/git/AlmogMaayan/ptp/workflows/ptp-full-apply.js')"`
  is not required (module reads `args`); instead `grep -n "tddPluginDirective\|tddPlugin ===" workflows/ptp-full-apply.js`
  shows the helper and the strict-identity parse.
- [x] 2.2 Emit `tddPluginDirective(tddPlugin)` **unconditionally** in the `applyPrompt` array (after
  the effort line `:269`) and in `reviewPromptLines()` (after its effort line `:106`, before the
  escalated conditional), so the apply, first-review, and escalated re-spawn prompts all carry it.
  verify: `grep -c "tddPluginDirective(tddPlugin)," workflows/ptp-full-apply.js` == 2 (trailing comma
  counts the two call sites, excluding the declaration).

## 3. Launchers pass the arg

- [x] 3.1 In `skills/ptp-full-apply/SKILL.md`, resolve `tdd-plugin` via the forgiving layered reader
  (default `ptp`) once before launch and add `tddPlugin` to the `Workflow(... args)` snippet.
  `[prose-exempt: ptp-full-apply launcher]`; verify:
  `grep -n "tddPlugin" skills/ptp-full-apply/SKILL.md` shows both the resolution note and the arg.
- [x] 3.2 In `skills/ptp-full/SKILL.md` Phase B, resolve `tdd-plugin` (default `ptp`) and add
  `tddPlugin` to the Phase-B `Workflow(... args)` launch (`:186`). `[prose-exempt: ptp-full Phase-B
  launcher]`; verify: `grep -n "tddPlugin" skills/ptp-full/SKILL.md` shows the arg.

## 4. Spec deltas and validation

- [x] 4.1 Confirm the ADDED requirements exist:
  `specs/run-at-model/spec.md` (main-run prompts carry the directive) and
  `specs/full-apply-review-target/spec.md` (apply/review prompts carry it, strict `tddPlugin` arg,
  launchers pass it). verify: `grep -rl "skill-set directive" openspec/changes/0073_03_skill-set-directive-emission/specs`
  lists both files.
- [x] 4.2 Verifies all edits and the deltas with **static checks only** (RED slice: per the
  compact-artifact-contract RED rule the `scripts/ptp-skill-behavior-tests.js` regression run is
  **deferred to 0073_04**, not run here). verify:
  `npx -y openspec validate 0073_03_skill-set-directive-emission --strict` exits 0.
