## 1. Dependency gate

- [x] 1.1 Confirm slices `0060_01` and `0060_04` have landed before editing anything; verify: for `0060_01`, `test -f skills/ptp-workspace/SKILL.md` and `grep -qi 'slug' skills/ptp-workspace/SKILL.md`; for `0060_04`, `grep -q 'resolve-once-at-entry' skills/ptp-workspace/behavior-tests.md` — stop and report if any fails.

## 2. Shape owner

- [x] 2.1 Add a "Branch-name shape" section to `skills/ptp-workspace/SKILL.md`: both forms (`ptp/<workspace-slug>/<leaf>`, root `ptp/<leaf>`), the leaf set, omit-when-empty, the non-root-empty / slug-with-`/` STOP, the two-direction ref conflict and remedy, no auto-rename, final-segment reading; verify: `grep -q` for `ptp/<workspace-slug>/<leaf>`, `ptp/<leaf>`, `deploy-fix-`, `show-ref`, `for-each-ref`, `final segment` all succeed.
- [x] 2.2 In the same section, record the workspace binding this capability owns: prep records `branch.<branch>.ptpWorkspace` on create and compares it before switching, absent means unknown and proceeds; verify: `grep -q 'ptpWorkspace' skills/ptp-workspace/SKILL.md` succeeds and `grep -q 'slug collision' skills/ptp-workspace/SKILL.md` (case-insensitive) succeeds.

## 3. Branch guard

- [x] 3.1 Rewrite the "Branch naming" section of `skills/ptp-branch-guard/SKILL.md` (currently lines 100-116) so cases 1-4 derive a `<leaf>` and the shape is referenced from `ptp-workspace` rather than restated; verify: `grep -c 'single `ptp/` prefix segment' skills/ptp-branch-guard/SKILL.md` is 0, `grep -q 'ptp-workspace' skills/ptp-branch-guard/SKILL.md` succeeds, and `grep -cE 'ptp/(<change-id>|epic-XXXX|<workspace-slug>/)' skills/ptp-branch-guard/SKILL.md` is 0.
- [x] 3.2 In the same section, rework 4a/4b to match `openspec/changes/<id>/` on workspace-relative paths while keeping the top-level / rename-destination / unquote normalisation and the switch-to-an-existing-branch sentence; verify: `grep -q 'relative to the resolved workspace root'` and `grep -q -- '--untracked-files=all'` both succeed on that file.
- [x] 3.3 Update the two `ptp/deploy-fix-*` restatements in `skills/ptp-branch-guard/SKILL.md` (lines 36 and 57) so they name the leaf and defer the shape; verify: `grep -cE 'ptp/(<workspace-slug>/)?deploy-fix' skills/ptp-branch-guard/SKILL.md` is 0 and `grep -q 'deploy-fix-<id>' skills/ptp-branch-guard/SKILL.md` succeeds.
- [x] 3.4 Have the guard pass the resolved workspace root to `ptp-branch-prep` as a `workspace` arg — git-root-relative with `/` separators, the literal `.` at the root workspace; verify: `grep -A8 "ptp:ptp-branch-prep" skills/ptp-branch-guard/SKILL.md | grep -q 'workspace'` succeeds.

## 4. Prep workflow

- [x] 4.1 In `workflows/ptp-branch-prep.js`, add a read-only preflight **before** the stash step checking each proper ref prefix (`git show-ref --verify --quiet`) and any ref beneath the target (`git for-each-ref --count=1`), returning `{ onBranch: false, stashed: false, error }` on either hit, plus `error` in `PREP_SCHEMA`; verify: `node --check` on a `.mjs` copy exits 0 and an assertion puts both lines before `git stash push`.
- [x] 4.2 In the same preflight, accept a `workspace` arg, record `git config branch.<branch>.ptpWorkspace` on create, and compare it before switching — absent and equal proceed, different returns `{ onBranch: false, stashed: false, error }`; verify: `node --check` on a `.mjs` copy exits 0 and an assertion puts the `ptpWorkspace` read before `git stash push` and finds all three dispositions.

## 5. Consumers

- [x] 5.1 Update `skills/ptp-deploy/SKILL.md`: change-id inference from the branch's final segment (reading two-segment names too) at line 150, the workspace-relative `openspec/changes/` fallback, and the `ptp/deploy-fix-*` restatements at lines 96, 238, 295, 300; verify: `grep -cE 'ptp/(<workspace-slug>/)?deploy-fix' skills/ptp-deploy/SKILL.md` is 0, `grep -q 'deploy-fix-<id>' skills/ptp-deploy/SKILL.md` succeeds, and `grep -q 'final segment' skills/ptp-deploy/SKILL.md` succeeds.
- [x] 5.2 Update the branch-guard preamble paragraphs in `commands/apply.md`, `archive.md`, `brainstorm.md`, `brainstorm-only.md`, `effort.md`, `plan.md`, `plan-multiple.md`, `review-fix.md`, `review-full.md`, `review-plan-full.md` to reference the shape instead of naming a literal; verify: `grep -rnE 'ptp/(<change-id>|epic-XXXX|<summary>|<≤5|<workspace-slug>)' commands/` prints nothing.
- [x] 5.3 Update the `ptp/epic-XXXX` branch-safety bullets in `skills/ptp-full/SKILL.md` (line 98) and `skills/ptp-full-apply/SKILL.md` (line 172) to name the leaf and defer the shape; verify: `grep -cE 'ptp/(<workspace-slug>/)?epic-XXXX' skills/ptp-full/SKILL.md skills/ptp-full-apply/SKILL.md` is 0 for each file and `grep -q 'epic-XXXX' <each file>` still succeeds.
- [x] 5.4 Confirm the `prd-authoring` and dual-reviewer brainstorm surfaces restate no branch shape in source, so those flips live only in the spec deltas; verify: `grep -rn 'ptp/' commands/prd.md commands/prd-full.md commands/review-brainstorm-full.md commands/brainstorm-full.md skills/ptp-prd/ skills/ptp-brainstorm-full/ skills/ptp-review-brainstorm-full/` prints no branch-name line.

## 6. Verification

- [x] 6.1 Run `npx -y openspec validate 0060_05_workspace-branch-segment --strict` (passes), `grep -rnE 'ptp/(<change-id>|epic-XXXX|deploy-fix|<summary>|<≤5|<workspace-slug>)' commands/ skills/ workflows/ --exclude-dir=ptp-workspace` (prints nothing — `skills/ptp-workspace/` is the one file allowed to write the shape), and `node scripts/check-prompt-budgets.js` (no reported line names `ptp-workspace`, `ptp-branch-guard`, `ptp-deploy`, `ptp-full`, `ptp-full-apply`, or a `commands/` file).
