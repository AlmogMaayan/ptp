# Tasks — 0064_02_apply-tdd-gate-and-test-entry

> Prose files get a grep-assertion RED (fails before the edit, passes after); `scripts/ptp-test.js`
> gets a real RED→GREEN via a `tests/cli/*.json` fixture run by `node scripts/ptp-skill-behavior-tests.js`.

## 1. `scripts/ptp-test.js` project suite (Change 6)

- [x] 1.1 Add `tests/cli/ptp-test.json` (script `scripts/ptp-test.js`, case runs `--help`, expects
      exit 0 + a usage line) **before** the script exists. verify (RED):
      `node scripts/ptp-skill-behavior-tests.js` exits non-zero on the missing case.
- [x] 1.2 Add `scripts/ptp-test.js`: run the four checks in order per design.md (optional change id
      feeds the compact-lint step, else skip it non-fatal), one pass/fail line each, non-zero on any
      failure, `--help`/`--list` bounded. verify (GREEN): behavior-tests pass; `--help` exits 0.
- [x] 1.3 Document `node scripts/ptp-test.js` on one README line near the `sync-openspec-skills.js`
      paragraph. verify: `grep -c 'scripts/ptp-test.js' README.md` >= 1.

## 2. Conditional TDD invocation (Change 1)

- [x] 2.1 In `agents/ptp-apply.md`, rewrite the line-67 MAY paragraph per design.md: resolve `tdd`
      (default `advisory`); under `mandatory` MUST load `ptp-test-driven-development` for
      executable-code tasks (never prose-only); under `advisory` MAY unchanged;
      `ptp-verification-before-completion` stays MAY. verify: `grep -c 'mandatory' agents/ptp-apply.md` >= 1.
- [x] 2.2 In `agents/ptp-apply.md` step 3, thread the `mandatory`/`advisory` conditional into the
      test-first sentence. verify: `grep -c 'test-first' agents/ptp-apply.md` >= 1.
- [x] 2.3 In `commands/apply.md` step 3, add the `agents/ptp-apply.md` step-3 test-first sentence with the
      same conditional. verify: `grep -c 'test-first' commands/apply.md` >= 1.

## 3. `tests` evidence array (Change 2)

- [x] 3.1 In `agents/ptp-apply.md` step 6, add the optional `tests` array to the JSON example (both
      shapes) and its prose per design.md (mandatory block-and-`blocked`; evidence only in the record;
      Return section unchanged). verify: `grep -c '"tests"' agents/ptp-apply.md` >= 1 and
      `grep -c 'exempt' agents/ptp-apply.md` >= 1.
- [x] 3.2 In `commands/apply.md` step 5 Stage-record bullet, add the `tests` array (both shapes) and
      the same `mandatory` block-and-`blocked` rule; relay unchanged. verify:
      `grep -c 'exempt' commands/apply.md` >= 1.
- [x] 3.3 Write `specs/stage-records/spec.md`: MODIFIED vocabulary requirement (name `tests`,
      apply-only) + ADDED `tests`-array requirement (two shapes, mandatory semantics, tolerant read,
      non-deciding). verify: `npx -y openspec validate 0064_02_apply-tdd-gate-and-test-entry --strict` passes.

## 4. Wire the ptp-repo suite into final verification (Change 6)

- [x] 4.1 In `agents/ptp-apply.md` step 5, state the ptp repo's project suite is
      `node scripts/ptp-test.js <change-id>` (detected by `.claude-plugin/plugin.json` naming `ptp`);
      generic path unchanged. verify: `grep -c 'scripts/ptp-test.js' agents/ptp-apply.md` >= 1.
- [x] 4.2 Add the same ptp-repo-only pointer to `commands/apply.md` step 4. verify:
      `grep -c 'scripts/ptp-test.js' commands/apply.md` >= 1.

## 5. TDD skill fixtures (RED→GREEN)

- [x] 5.1 In `skills/ptp-test-driven-development/behavior-tests.md`, add a `red-green-record-shape`
      `requires` assertion (matching the two-branch shape) and an "advisory is not silence" pressure
      test **before** the SKILL.md edit. verify (RED): `node scripts/ptp-skill-behavior-tests.js`
      exits non-zero on the unmatched assertion.
- [x] 5.2 Add a short `## Evidence` section to `skills/ptp-test-driven-development/SKILL.md` (two-branch
      shape; record even under `advisory`) plus a `<!-- budget-exception: … -->` line with a stated
      reason; touch nothing else. verify (GREEN): `node scripts/ptp-skill-behavior-tests.js` passes.

## 6. Whole-slice verification

- [x] 6.1 `npx -y openspec validate 0064_02_apply-tdd-gate-and-test-entry --strict` passes and
      `node scripts/ptp-test.js 0064_02_apply-tdd-gate-and-test-entry` exits 0 with one line per step.

> 5.1's assertion binds SKILL.md and is RED until 5.2 lands; they are one RED→GREEN unit, both in this slice.
