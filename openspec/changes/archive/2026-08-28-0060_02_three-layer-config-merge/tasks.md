# Tasks — 0060_02_three-layer-config-merge

Paths are repo-relative. Depends on `0060_01_workspace-root-resolver` having landed
`skills/ptp-workspace/SKILL.md` and `scripts/ptp-resolve-workspace.js`. "Cite the owner" means name
`ptp-workspace` and state no layer list and no precedence. Rationale lives in `design.md`.

## 1. Own the contract

- [x] 1.1 Put the layered config contract in `skills/ptp-workspace/SKILL.md`: layer order, dedupe, labels, posture.
  Dedupe keeps the earliest occurrence; the four labels are `default`, `global`, `project`, `workspace`;
  the four forgiving properties carry over; no per-key validity rule is stated. Verify: the file names
  all four labels and the dedupe rule, and `node scripts/check-prompt-budgets.js` reports no violation
  naming `ptp-workspace`.

- [x] 1.2 Extend `scripts/ptp-resolve-workspace.js` with the ordered deduplicated layer builder and per-key resolver.
  The builder honours `PTP_HOME_DIR`; the resolver takes a normalizer and catches a throwing one as a
  rejection. A header comment cites `skills/ptp-workspace/SKILL.md` as the owner and states no layer
  order and no precedence of its own. Verify: the file names `ptp-workspace`, and
  `node scripts/ptp-resolve-workspace.js --self-test` exits 0 covering equal roots, a distinct
  workspace override, an unparseable layer, and both normalizer outcomes.

- [x] 1.3 Replace the two-entry config layer arrays in `scripts/ptp-otel-sink.js`, `scripts/ptp-telemetry-analyze.js`, and `scripts/ptp-token-baseline.js` with that builder.
  Each consumer cites `ptp-workspace` at its call site, stating no layer order and no precedence.
  Verify: `grep -rn "'ptp', 'config.json'" scripts/` names only `ptp-resolve-workspace.js`, each of
  the three files names `ptp-workspace`, `node scripts/ptp-otel-sink.js status --repo .` exits 0, and
  `node scripts/ptp-token-baseline.js corpus` exits 0.

## 2. Delete every restatement

- [x] 2.1 Cite the owner in `skills/ptp-agent-roles/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, `skills/ptp-parallel-fanout/SKILL.md`.
  Each key keeps its own domain, default, and validity; only the layer pseudocode and its prose go.
  Verify: none of the three contains `.claude/ptp/config.json`, and each names `ptp-workspace`.

- [x] 2.2 Cite the owner for the review-loop and review-severity readers, and in `skills/ptp-github-projects-gh/SKILL.md`.
  The files are `skills/ptp-review-loop/SKILL.md`, `skills/ptp-review-brainstorm/SKILL.md`,
  `skills/ptp-review-prd/SKILL.md`, and the transport skill, whose per-key and per-status bodies stay.
  The transport skill's two layer walks (`:83-98`, `:130-140`) are this slice's, not `0060_06`'s.
  Verify: none contains `.claude/ptp/config.json`, and each names `ptp-workspace`.

- [x] 2.3 Cite the owner in `skills/ptp-deploy/SKILL.md`, `skills/ptp-deploy-master/SKILL.md`, `skills/ptp-archive-and-deploy/SKILL.md`.
  Verify: none contains `.claude/ptp/config.json` and each names `ptp-workspace`.

- [x] 2.4 Cite the owner for all four keys in `skills/ptp-telemetry/references/1-config-resolution.md`, keeping `telemetry.root` repository-relative.
  Verify: the file contains no `.claude/ptp/config.json`, still carries §1.1's rejection list and its
  anchor comments, and states the repository-relative rule.

- [x] 2.5 In `skills/ptp-config/SKILL.md` replace **only** the reader-side "same two files" sentence (`:202-203`) with a citation.
  `:565-566`'s "Do not read the other config layer." is `0060_03`'s task 1.7 and stays byte-identical.
  Verify: `git diff --unified=0 -- skills/ptp-config/SKILL.md | grep -c "^@@"` prints `1`,
  `grep -c "the other config layer\." skills/ptp-config/SKILL.md` still prints `1`, and that one hunk
  sits at `:202-203`.

- [x] 2.6 Cite the owner in the seven commands that restate the layers: `archive`, `review`, `review-plan`, `codex-review`, `codex-review-plan`, `codex-review-prd`, `codex-review-uncommitted`.
  Verify: none of the seven files under `commands/` contains `.claude/ptp/config.json`, and
  `node scripts/check-prompt-budgets.js` reports no new violation.

- [x] 2.7 Give the `README.md` `## Configuration` table its third layer row and cite the owner for the merge rule.
  Verify: the table lists three layers in contract order and the section states no precedence rule of
  its own.

## 3. Verification

- [x] 3.1 Sweep the tree with `grep -rn "\.claude/ptp/config\.json" skills/ commands/ agents/ README.md scripts/`.
  Verify: the only hits are `skills/ptp-workspace/SKILL.md`, `scripts/ptp-resolve-workspace.js`,
  the single-layer `PTP_HOME_DIR` doc comments in `scripts/ptp-otel-sink.js` and
  `scripts/ptp-telemetry-analyze.js`, `skills/ptp-config/SKILL.md`'s write targets plus its two
  example-output lines and its not-in-a-git-repo table row, `skills/ptp-branch-guard/SKILL.md`,
  `skills/ptp-version/SKILL.md`, the three `argument-hint` lines, and `README.md`'s table.

- [x] 3.2 Verify the whole change end to end.
  Verify: `npx -y openspec validate 0060_02_three-layer-config-merge --strict` passes, and
  `node scripts/ptp-resolve-workspace.js --self-test`, `node scripts/ptp-skill-behavior-tests.js`, and
  `node scripts/ptp-compact-lint.js --change 0060_02_three-layer-config-merge --assume-contract=ptp-compact`
  each exit 0.
