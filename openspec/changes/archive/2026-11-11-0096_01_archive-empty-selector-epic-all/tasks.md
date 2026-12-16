## 1. Selector owner

- [x] 1.1 `skills/ptp-change-selector/SKILL.md` §3 `empty:` branch (:145-147): an archive-family command (§5) resolves it exactly as `epic:all`; any other command defers to its own default as today; verify: `grep -cF "archive-family command (§5)"` on the file prints at least 1. [prose-exempt: skill read by selector consumers]
- [x] 1.2 Same file §5: add `archive-and-merge-to-master` to the Role B list (:309); drop the archive-force carve-out from the `epic:all` bullet (:330); replace :334 with "an empty selector resolves exactly as `epic:all` for all four commands and asks nothing"; verify: `grep -cF "empty/all"` prints 0, `grep -cF "empty-selector disambiguation"` prints 0. [prose-exempt: skill read by selector consumers]

## 2. Commands

- [x] 2.1 `commands/archive.md`: argument-hint (:3) ends "empty = `epic:all`"; Inputs (:19-20) and step 1 (:36) cite §5's empty rule, ask nothing, and name the first resolved id as the branch-name leaf; verify: `grep -cF "openspec list"` and `grep -cF "which change to archive"` both print 0. [prose-exempt: command read by the archive session]
- [x] 2.2 `commands/archive-force.md` :3 lists `epic:all` and "empty (= `epic:all`)"; :9 says empty resolves exactly as `epic:all` per `ptp-change-selector` §5; verify: `grep -cF "every active change"` prints 0. [prose-exempt: command read by the archive session]
- [x] 2.3 `commands/archive-and-deploy.md:3` and `commands/archive-and-merge-to-master.md:3`: selector becomes `[change-selector]`, hint ends "empty = `epic:all`"; verify: `grep -cF "empty = \`epic:all\`"` prints 1 in each. [prose-exempt: command read by the archive session]

## 3. Skills

- [x] 3.1 `skills/ptp-archive-force/SKILL.md`: delete the `from_all` input (:21); reword `covered-epics` (:22-24) per §5; replace `## Scope confirmation` (:36-45) with `## Scope line`, printed before the first archive for every selector, never waiting; hard rule :118 becomes "never ask a scope question"; verify: `grep -cE "from_all|empty/all|conversational STOP"` prints 0. [prose-exempt: skill read by the force-archive run]
- [x] 3.2 `skills/ptp-archive-and-deploy/SKILL.md` Inputs row (:34), empty text (:39-41) and "Selector resolves" precondition (:53-54): empty resolves exactly as `epic:all` per §5, a resolution STOP aborting before any spawn; verify: `grep -cE "openspec list|auto-substitute"` prints 0. [prose-exempt: skill read by the combined run]
- [x] 3.3 Same three edits in `skills/ptp-archive-and-merge-to-master/SKILL.md` (:35, :40-42, :54-55); verify: `grep -cE "openspec list|auto-substitute"` prints 0. [prose-exempt: skill read by the combined run]
- [x] 3.4 `skills/ptp-run-at-model/SKILL.md:88`: drop only "archive-force's empty/all scope-confirm STOP"; verify: `grep -cF "scope-confirm"` prints 0. [prose-exempt: skill read by run-at-model callers]

## 4. Docs and release

- [x] 4.1 `README.md` rows :252, :253, :257, :258: show `[selector]` and say empty = `epic:all`; the archive-force row adds that it prints its scope and asks nothing; keep :252's gate list; verify: `grep -cF "empty = \`epic:all\`" README.md` prints at least 4. [prose-exempt: README command-table readers]
- [x] 4.2 `.claude-plugin/plugin.json:4` and `.claude-plugin/marketplace.json:11`: `0.27.3` to `0.27.4`; add a `0.27.4` README changelog row above `0.27.3`, tagged `0096_01`; verify: `node -e` asserts both versions equal `0.27.4`, `grep -cF "**0.27.4**" README.md` prints 1. [prose-exempt: plugin installer and changelog readers]

## 5. Verification

- [x] 5.1 `npx -y openspec validate 0096_01_archive-empty-selector-epic-all --strict` passes; `node scripts/ptp-test.js 0096_01_archive-empty-selector-epic-all` fails only on the 8 pre-existing `prompt-budgets` violations; `grep -rnE "from_all|empty/all|auto-substitute" commands skills` prints nothing.
