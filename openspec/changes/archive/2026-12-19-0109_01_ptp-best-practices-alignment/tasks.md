## 1. Version check, test first

- [x] 1.1 Create `scripts/check-version-consistency.js` per design.md: write the `--self-test` fixtures first, then `checkVersions({ pluginJson, marketplaceJson, readme })` and the CLI; verify: `node scripts/check-version-consistency.js --self-test` exits 0 and the CLI exits 0 at 0.49.0.
- [x] 1.2 In `scripts/ptp-test.js`, add steps `version-consistency` and `version-consistency-self-test` after `learnings-size-line-self-test`, and update the header comment, `printUsage` and `printList`; verify: `node scripts/ptp-test.js --list` prints both names before `compact-lint`.

## 2. Native effort

- [x] 2.1 In `workflows/ptp-full-apply.js`, per design.md: `effortDirective()` returns only the effort line, the apply effort is read by membership, all three `agent()` calls pass `effort`, and the line-11 and escalation comments are fixed; verify: a `node -e` run (AsyncFunction body, fake `agent`, `log`, `args`) shows each opts `effort`, one effort line per prompt, and `max` mapped to `high`.
- [x] 2.2 In `skills/ptp-run-at-model/SKILL.md`, retitle the effort section `## Effort as an Agent-tool parameter`, state the rules of the ADDED run-at-model requirement, and move the sentence table under `### Effort as a prompt directive (in-run only)`; verify: `grep -c "no effort knob\|soft hint\*\* — the directive" skills/ptp-run-at-model/SKILL.md` returns 0.
- [x] 2.3 In that file, add `effort` to the step-5 spawn, make part (a) the effort line, and reword the intro, constraint 4 and the Never bullet so Claude effort is the `effort` parameter; in `references/scout-prestep.md` step 2 replace the effort directive with `effort` and the effort line; verify: `grep -c "never an Agent parameter" skills/ptp-run-at-model/SKILL.md` returns 0.
- [x] 2.4 Reword the effort-as-prompt-directive claims in `skills/ptp-parallel-fanout/SKILL.md:23,222`, `skills/ptp-full-apply/SKILL.md:43`, `skills/ptp-full/SKILL.md:266` and `commands/plan-multiple.md:112-113,296`, adding no words to `ptp-full`; verify: `git grep -nE "never an Agent parameter|injected as a (\*\*)?prompt directive" -- skills commands workflows agents` prints nothing.

## 3. CI

- [x] 3.1 Create `.github/workflows/ptp-test.yml` per the `release-checks` spec and design.md, with a top comment saying it only reports; verify: `grep -c` finds `pull_request`, `push`, `master`, `ubuntu-latest`, `lts/*` and `node scripts/ptp-test.js`.
- [x] 3.2 Run the suite once normally and once with `HOME` and `USERPROFILE` set to an empty scratch folder.  If a step differs, make it `SKIP` with a message naming the missing input; verify: `diff` of the two outputs is empty.

## 4. Wording pass

- [x] 4.1 Calm `commands/plan.md:71` to `**Autonomous mode when invoked from \`/ptp:plan\`.**` with "run it autonomously", and change "It NEVER fixes anything." to "It does not fix anything." in `commands/review.md:133`, `commands/codex-review.md:157`, `commands/codex-review-plan.md:197` and `commands/codex-review-uncommitted.md:117`; verify: `git grep -c "NEVER fixes anything\|CRITICAL — autonomous" -- commands` prints nothing.

## 5. Release

- [x] 5.1 Set `version` to `0.50.0` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, add a `0.50.0` changelog row tagged `(0109_01)` above `0.49.0`, and name the version check in the README `ptp-test.js` paragraph; verify: `node scripts/check-version-consistency.js` exits 0.

## 6. Verification

- [x] 6.1 Run `node scripts/ptp-test.js 0109_01_ptp-best-practices-alignment`; verify: `version-consistency` and its self-test pass, and every other step passes except `prompt-budgets`, whose violations all name `backlog-add-multiple` or `backlog-draft-to-ready`.
- [x] 6.2 Run `npx -y openspec validate 0109_01_ptp-best-practices-alignment --strict` and `node scripts/ptp-compact-lint.js --workspace <root> --change 0109_01_ptp-best-practices-alignment --assume-contract=ptp-compact`; verify: validation passes and the linter reports no budget overrun.
