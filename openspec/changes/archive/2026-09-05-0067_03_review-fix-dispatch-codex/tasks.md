> Depends on `0067_02_review-loop-phase-naming` (dispatch keyed on `(kind, reviewer)`; `reviewer`
> names the dispatch). Do not re-edit `0067_02`'s § Inputs `reviewer` row or step (b) header.
> Version bump for epic 0067 is `0067_06_stale-text-and-version-bump`'s; none here.

## 1. Make the review-loop inline fix dispatch role-aware

- [x] 1.1 In `skills/ptp-review-loop/SKILL.md` § Fix dispatch, rewrite the `inline` mode-table row and the `**inline**` paragraph to be role-aware: `main=claude` = fix in-session (byte-identical); `main=codex` = Codex main via write-capable `codex exec` shell-out, Claude reviewer edits nothing, `fixTarget` advisory; verify: `grep -n "roles.main = codex" skills/ptp-review-loop/SKILL.md` matches the § Fix dispatch inline branch [prose-exempt: agents resolving fixDispatch]
- [x] 1.2 In `skills/ptp-review-loop/SKILL.md` step (g2), branch the fix on `roles.main`: under `codex` route edits to the Codex main via the write-capable `codex exec` shell-out (Bash, not an Agent spawn); the running Claude context edits nothing; verify: `grep -n "Codex main" skills/ptp-review-loop/SKILL.md` matches step (g2) [prose-exempt: an agent carrying out step (g2)]
- [x] 1.3 In `skills/ptp-review-loop/SKILL.md` step (h) divergence rule, add the `inline` + `main=codex` case as advisory / not-fully-honored, naming the evaluated model beside `codex.model` (or `unknown`), mirroring `dispatched` + codex; verify: `grep -n "inline" skills/ptp-review-loop/SKILL.md` shows the step (h) codex advisory case [prose-exempt: an agent reporting fix-target divergence]
- [x] 1.4 In `skills/ptp-review-loop/SKILL.md` Hard rules, refine the never-spawn rule so the write-capable `codex exec` Bash shell-out is permitted under `main=codex` (no Agent/Workflow spawn), and add that the Claude reviewer never edits under `main=codex`; verify: `grep -n "shell-out" skills/ptp-review-loop/SKILL.md` matches a Hard rule [prose-exempt: an agent bound by the loop's hard rules]

## 2. Route the workflow review agent's fix passes the same way

- [x] 2.1 In `agents/ptp-review.md`, state that under `roles.main=codex` both phases' confirmed fixes route to the Codex main via the write-capable `codex exec` shell-out and the agent edits nothing, while `main=claude` applies fixes in-session; verify: `grep -n "roles.main = codex\|main = codex" agents/ptp-review.md` matches the fix-routing sentence [prose-exempt: the workflow spawning ptp-review]

## 3. Cover the rule and validate

- [x] 3.1 In `skills/ptp-review-loop/behavior-tests.md`, add `requires` assertions `fix-inline-codex-routes-to-main` (inline fix under `main=codex` performed by the Codex main via write-capable `codex exec`, Claude reviewer edits nothing) and `fix-inline-claude-byte-identical` (inline at `main=claude` fixes in-session unchanged), plus one pressure-test section with all four labels; verify: `node scripts/ptp-skill-behavior-tests.js` prints `PASS ptp-review-loop` and no `FAIL`
- [x] 3.2 Confirm the change validates and the suite is green; verify: `npx -y openspec validate 0067_03_review-fix-dispatch-codex --strict` exits 0 and `node scripts/ptp-test.js 0067_03_review-fix-dispatch-codex` exits 0
