## 1. The anchoring rule in `ptp-workspace`

- [x] 1.1 **Extend** `skills/ptp-workspace/behavior-tests.md`, keeping `0060_01`'s content: append
  assertions `resolve-once-at-entry`, `openspec-workspace-relative`, `telemetry-exception`,
  `cli-cwd-same-invocation`, `scripts-take-root-not-cd`, `child-never-resolves` inside its single
  `json` fence, plus one pressure-test section after it; verify: on that file `grep -c '"id"'` rises by
  exactly 6 and `grep -c '## Pressure test:'` by 1, and `node scripts/ptp-skill-behavior-tests.js`
  fails naming exactly those six ids and no `fixture`/`structure` failure.
- [x] 1.2 Add to `skills/ptp-workspace/SKILL.md` the rule that every `openspec/…` literal in ptp text
  is workspace-relative, with `openspec/telemetry` as the one closed exception; verify:
  `node scripts/ptp-skill-behavior-tests.js` no longer names `openspec-workspace-relative` or
  `telemetry-exception`.
- [x] 1.3 Add to `skills/ptp-workspace/SKILL.md` the openspec-CLI rule — cwd at the resolved root in
  the same shell invocation, because the CLI is cwd-local and the harness resets cwd between calls —
  and that ptp's own scripts instead take the root as an argument; verify: the harness no longer names
  `cli-cwd-same-invocation` or `scripts-take-root-not-cd`.
- [x] 1.4 Add to `skills/ptp-workspace/SKILL.md` the once-at-entry resolution rule — cite `0060_01`'s
  contract rather than restating it, make the stripped `--workspace <path>` its override, and STOP on a
  failed resolution naming the reported code with no working-directory fallback; verify: the harness no
  longer names `resolve-once-at-entry`.
- [x] 1.5 Add to `skills/ptp-workspace/SKILL.md` the invariant that a spawned agent or workflow never
  resolves a root of its own and uses the parent's verbatim; verify:
  `node scripts/ptp-skill-behavior-tests.js` prints `PASS ptp-workspace` and exits 0.

## 2. `ptp-change-selector`

- [x] 2.1 In `skills/ptp-change-selector/SKILL.md` §2, strip `--workspace <path>` and
  `--workspace=<path>` before classification, add `--workspace` to the reserved prefixes, and state the
  closed typo list is not extended; verify: `grep -c -- '--workspace' skills/ptp-change-selector/SKILL.md`
  is at least 3 and the reserved-prefix sentence names it.
- [x] 2.2 Anchor §3 step 1's folder listing and §4's active plus archive scan to the resolved workspace
  root, resolved once per invocation, and record that epic counters are per-workspace with branch
  naming left to `ptp-branch-guard`; verify: `grep -n 'resolved workspace root' skills/ptp-change-selector/SKILL.md`
  matches inside both §3 and §4.
- [x] 2.3 Make the `no change <id>` and `no active changes` STOPs state the workspace root that was
  scanned; verify: `grep -n 'no active changes' skills/ptp-change-selector/SKILL.md` shows the root
  named on the same STOP description.
- [x] 2.4 Add `[--workspace <path>]` to the `argument-hint` frontmatter line of the eight producers
  and producer-orchestrators named in the verify below, and to no other command; verify:
  `grep -l 'argument-hint:.*--workspace' commands/{plan,plan-multiple,brainstorm,brainstorm-only,analyze,prd,full,full-plan}.md`
  lists all eight.

## 3. The compactness linter

- [x] 3.1 In `scripts/ptp-compact-lint.js`, accept `--workspace <path>` and `--workspace=<path>` into
  the same `args.repo` field, last occurrence winning, and name it in the usage line; verify:
  `--workspace <root> --change 0060_04_workspace-scoped-openspec-paths` produces byte-identical output
  to `--repo <root>`, both orders of the two flags resolve to the last one, and neither exits 2.
- [x] 3.2 In `commands/plan.md`, `commands/review-plan.md`, and `commands/codex-review-plan.md`, pass
  `--workspace <resolved workspace root>` on the lint invocation with no working-directory change;
  verify: each file's `ptp-compact-lint.js` line carries `--workspace` and no `cd` precedes it.
- [x] 3.3 Immediately before archiving, re-read `openspec/specs/compactness-linter/spec.md` and confirm
  this change's REMOVED header still matches byte for byte, or the retirement silently no-ops; verify:
  `grep -cx '### Requirement: The linter is not wired into any command or workflow'` on that file
  returns 1.

## 4. Propagation into spawned runs

- [x] 4.1 In `skills/ptp-run-at-model/SKILL.md`, add the resolved workspace root to the values the
  main-run prompt carries, marked verbatim and never re-derived; verify:
  `grep -n 'workspace root' skills/ptp-run-at-model/SKILL.md` matches inside the prompt-parts list.
- [x] 4.2 In `skills/ptp-parallel-fanout/SKILL.md`, state every member receives the caller's one
  resolved root; verify: `grep -n 'resolved workspace root' skills/ptp-parallel-fanout/SKILL.md`
  matches.
- [x] 4.3 Add a workspace-root input line to `agents/ptp-apply.md` and `agents/ptp-review.md` under
  their take-verbatim preamble; verify: `grep -l 'workspace root' agents/ptp-apply.md agents/ptp-review.md`
  lists both files.
- [x] 4.4 Carry the root through the workflow: `skills/ptp-full-apply/SKILL.md` and
  `skills/ptp-full/SKILL.md` add `workspaceRoot` beside `stories` in the documented `Workflow(…args)`
  object, and `workflows/ptp-full-apply.js` reads it, prefixes the `Change folder:` lines (:103, :248)
  and adds a `Workspace root:` line; verify: `node --check` passes,
  `grep -l workspaceRoot` lists all three, and `grep -c 'Workspace root'` on the workflow is 2.

## 5. Verification

- [x] 5.1 Verify the whole change: `npx -y openspec validate 0060_04_workspace-scoped-openspec-paths
  --strict` passes, `node scripts/ptp-skill-behavior-tests.js` exits 0,
  `node scripts/sync-openspec-skills.js --check` reports no drift, and `git status --porcelain` names
  no file under `scripts/ptp-otel-sink.js` or `skills/ptp-telemetry*`.
