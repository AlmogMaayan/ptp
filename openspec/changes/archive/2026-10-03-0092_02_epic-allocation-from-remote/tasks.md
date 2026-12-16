## 1. Selector §4 (change-selector)

- [x] 1.1 `skills/ptp-change-selector/SKILL.md` §4 (lines 170-185): producers run `node scripts/ptp-allocate-epic.js --workspace <root>`, citing the `epic-allocation` capability for its contract, and take exit 0's stdout `NNNN` as `epic_str`; rename the four-step block "the local scan", which the script folds into its max and falls back to. [prose-exempt: §4 producers]; verify: `grep -c "ptp-allocate-epic.js"` ≥ 1.
- [x] 1.2 Same section: on exit 1 or 2, stderr is relayed verbatim and nothing is written; exit 0's stderr notice means the no-remote fallback and goes into the producer's report; a claimed number is never released. [prose-exempt: §4 producers]; verify: `grep -c "relayed verbatim"` prints 1 and `grep -c "stderr notice"` ≥ 1.
- [x] 1.3 Replace lines 188-191's "that is intended" sentence with: with a seeded git remote, one workspace's number is unique across its branches, worktrees and clones, while two workspaces may still share one; keep the `ptp-branch-guard` deferral. [prose-exempt: §4 producers]; verify: `grep -c "that is intended"` prints 0 and `grep -c "branches, worktrees and clones"` prints 1.
- [x] 1.4 Add to §4: the claim push is the one push outside `ptp-deploy`; it writes an empty-tree commit to a non-branch ref under `refs/ptp/` and moves no branch; §4b re-cuts, §4c container input and a preserved full story id claim nothing. [prose-exempt: §4 producers]; verify: `grep -c "one push outside"` prints 1.
- [x] 1.5 Add a one-time seed paragraph: `openspec/` may be gitignored (ptp's `.gitignore:24`), so run the script once with `--seed` from the clone holding the workspace's `openspec/` history; until then another clone may reuse a number only that clone's folders hold. [prose-exempt: workspace operators]; verify: `grep -c -- "--seed"` ≥ 1.

## 2. Deploy exception (change-selector)

- [x] 2.1 `skills/ptp-deploy/SKILL.md:18-23`: drop "otherwise-absolute", scope the never-auto-push invariant to the user's branches, and name the `ptp-change-selector` §4 epic claim as the one other push, which moves no branch. [prose-exempt: deploy readers]; verify: `grep -c "otherwise-absolute"` prints 0 and `grep -c "ptp-change-selector"` ≥ 1 in that file.
- [x] 2.2 `skills/ptp-backlog-run/SKILL.md:631` and `:871` and `README.md:297`: except the §4 epic claim from "never … pushes", since each run's `/ptp:full` allocates a fresh epic. [prose-exempt: backlog-run readers]; verify: `grep -c "epic claim"` prints 2 in that skill and ≥ 1 in `README.md`.

## 3. Release (plugin-docs)

- [x] 3.1 `.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version`: `0.25.1` → `0.26.0`, nothing else; verify: `node -e` parses both and asserts both equal `0.26.0`.
- [x] 3.2 `README.md`: add a `0.26.0` changelog row above `0.25.1` saying epic numbers are now claimed on the git remote, tagged `0092_01–0092_02`. [prose-exempt: README readers]; verify: `grep -c '\*\*0.26.0\*\*' README.md` prints 1.

## 4. Verification

- [x] 4.1 Verifies the files above: `npx -y openspec validate 0092_02_epic-allocation-from-remote --strict` passes; `scripts/ptp-allocate-epic.js` exists and `grep -c -- "--seed"` on it ≥ 1; `node scripts/ptp-test.js 0092_02_epic-allocation-from-remote` passes except the 8 pre-existing `commands/backlog-*` `prompt-budgets` violations.
