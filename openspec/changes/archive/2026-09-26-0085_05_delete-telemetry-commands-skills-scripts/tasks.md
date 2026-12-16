Apply after 0085_01 to 0085_04.  Locate each edit by its quoted anchor.

## 1. Delete the capability

- [x] 1.1 Delete the 8 `commands/telemetry*.md` files and the 8 `skills/ptp-telemetry*/` directories; verify: `ls commands | grep -c telemetry` prints 0 and `ls -d skills/ptp-telemetry* 2>/dev/null | wc -l` prints 0. [prose-exempt: router and skill loader]
- [x] 1.2 Delete `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js`; verify: `ls scripts | grep -cE 'otel|telemetry'` prints 0. [prose-exempt: their only callers, the 1.1 skills]
- [x] 1.3 Delete `openspec/specs/telemetry/` by hand; verify: `test ! -e openspec/specs/telemetry` succeeds and `npx -y openspec list --specs` lists no `telemetry`. [prose-exempt: openspec spec readers]

## 2. Clear the mentions

- [x] 2.1 `skills/ptp/SKILL.md`: delete the 8 `commands/telemetry*.md` router rows.  `skills/ptp-branch-guard/SKILL.md` read-only list: delete `` `telemetry`, ``; verify: `grep -ci telemetry` prints 0 for both files. [prose-exempt: router and guard readers]
- [x] 2.2 change-selector: in `skills/ptp-change-selector/SKILL.md` delete the "The precedent is `/ptp:telemetry report`" sentence, `telemetry report` from the Role B list, and the `**`/ptp:telemetry report`**` paragraph; verify: `grep -ci telemetry` prints 0. [prose-exempt: selector consumers]
- [x] 2.3 `skills/ptp-workflow-cache-heal/SKILL.md`: replace the two `ptp-otel-sink.js` examples with `ptp-compact-lint.js` and delete the `skills/ptp-telemetry/SKILL.md` call-site bullet, per `design.md`; verify: `grep -ci -E 'telemetry|otel'` prints 0. [prose-exempt: cache-heal callers]
- [x] 2.4 review-cycle-tally: delete the `## Telemetry` section of `skills/ptp-backlog-continue/SKILL.md`, the `(`ptp-telemetry` is off by default…)` parenthetical in `skills/ptp-review-loop/SKILL.md`, and the telemetry clauses in `references/review-cycle-tally.md`; verify: `grep -ci telemetry` prints 0 for all three. [prose-exempt: review-loop readers]
- [x] 2.5 `skills/ptp-brainstorming/pressure-tests.md`: re-target PT-B1 and PT-B6 per `design.md`; verify: `grep -ci -E 'telemetry|otel'` prints 0, and `grep -c 'ptp-scout-map-cache.js'` and `grep -c 'commands/status.md'` each print at least 1. [prose-exempt: pressure-test graders]
- [x] 2.6 compactness-linter: rewrite the `--workspace` alias comment in `scripts/ptp-compact-lint.js` per `design.md`; verify: `grep -ci otel scripts/ptp-compact-lint.js` prints 0 and `node --check scripts/ptp-compact-lint.js` exits 0. [prose-exempt: linter maintainers]

## 3. Verification

- [x] 3.1 Confirm the dependency-owned surfaces the fast-mode, prompt-compaction, review-severity and workflow-packaging deltas describe: `grep -ci telemetry` prints 0 for `workflows/ptp-full-apply.js`, `agents/ptp-apply.md` and `agents/ptp-review.md`, and `git check-attr eol -- scripts/ptp-compact-lint.js` reports `eol: lf`.
- [x] 3.2 Run the `design.md` citation sweep; remove any residual citation it finds, keeping the surrounding meaning; verify: the sweep prints nothing, and `node scripts/ptp-resolve-workspace.js --self-test` exits 0.
- [x] 3.3 Final check: `npx -y openspec validate 0085_05_delete-telemetry-commands-skills-scripts --strict` passes, and `git diff --stat -- .claude-plugin baselines` prints nothing.
