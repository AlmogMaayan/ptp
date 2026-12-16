# Tasks — 0060_01_workspace-root-resolver

## 1. `skills/ptp-workspace/SKILL.md`

- [x] 1.1 Create the skill as the single shipped owner of the workspace-root contract, naming
      `scripts/ptp-resolve-workspace.js` a derived surface and why the owner is not under the gitignored
      `openspec/`; verify: `node scripts/check-prompt-budgets.js` reports only the two pre-existing
      violations (`ptp-brainstorming` description-form, `ptp-verification-before-completion`
      description-present).
- [x] 1.2 State the bounded upward walk to the nearest `openspec/`, the `.git` marker (directory or
      file) as the git root, and that no ancestor above the git root is examined; verify:
      `grep -c "no-git-root" skills/ptp-workspace/SKILL.md` returns at least 1.
- [x] 1.3 State the git-root back-compat rule and the slug derivation — empty exactly at the git root, the
      `ws-<8 hex>` substitution that keeps a non-root workspace's slug non-empty, the path being
      identity, collisions owned by a later slice; verify:
      `grep -n "products-foo" skills/ptp-workspace/SKILL.md` matches and
      `grep -c "ws-" skills/ptp-workspace/SKILL.md` returns at least 1.
- [x] 1.4 State the `--workspace` override, its four ordered validation checks with their codes, and
      the emitted result fields and exit codes; verify:
      `grep -c "workspace-outside-git-root" skills/ptp-workspace/SKILL.md` returns at least 1.

## 2. `scripts/ptp-resolve-workspace.js`

- [x] 2.1 Implement the resolver — bounded walk, `.git`-marker git root, override with ordered
      validation, slug and result object on stdout, JSON failure on stderr exiting 1, usage error
      exiting 2, citing the owning skill; verify:
      `node --check scripts/ptp-resolve-workspace.js` exits 0, running it at the repository root prints
      `"slug":""` with `"isRoot":true`, and
      `grep -c ptp-workspace scripts/ptp-resolve-workspace.js` >= 1.

## 3. Harness and command-case fixture

- [x] 3.1 Add the third pass to `scripts/ptp-skill-behavior-tests.js`: discover `tests/cli/*.json`,
      materialize each case tree in a fresh temp directory, refuse absolute or `..` keys, substitute
      `<root>`, spawn `node <script>`, compare against the four expectation forms, clean up, report
      per case; verify:
      `node --check scripts/ptp-skill-behavior-tests.js` exits 0.
- [x] 3.2 Make an empty command-case discovery set fail rather than pass silently, mirroring the
      pressure pass; verify: with `tests/cli` temporarily renamed the harness exits non-zero naming the
      empty set, and it exits 0 again once restored.
- [x] 3.3 Add `tests/cli/workspace-resolver.json` covering the nested walk, the above-git-root bound,
      `no-git-root`, the git-root back-compat and its empty slug, a valid override, the nested slug,
      the `ws-` substitution, `workspace-missing`, `workspace-not-a-directory`,
      `workspace-outside-git-root`, and `workspace-no-openspec`; verify:
      `node scripts/ptp-skill-behavior-tests.js` exits 0 with a pass line for the fixture.
- [x] 3.4 Extend `tests/cli/workspace-resolver.json` with the malformed command lines — `--workspace`
      with no path, a repeated `--workspace`, and an unknown argument — each expecting exit 2, empty
      stdout, and the usage message; verify: `node scripts/ptp-skill-behavior-tests.js` exits 0.

## 4. `skills/ptp-workspace/behavior-tests.md`

- [x] 4.1 Add the fixture pinning the skill's clauses — bounded walk, git-root bound, empty root slug,
      the four override codes, path-as-identity — plus a pressure-test section carrying the four
      required labels; verify: `node scripts/ptp-skill-behavior-tests.js` prints a `PASS ptp-workspace`
      line.

## 5. Verification

- [x] 5.1 Confirm the harness stayed content-agnostic and no existing surface changed; verify:
      `grep -ci "workspace" scripts/ptp-skill-behavior-tests.js` returns 0, and `git status --porcelain`
      lists only the new files plus `scripts/ptp-skill-behavior-tests.js`, with no telemetry, command,
      agent, or workflow file among them.
- [x] 5.2 Run the full check set; verify: `npx -y openspec validate 0060_01_workspace-root-resolver
      --strict` and `node scripts/ptp-skill-behavior-tests.js` exit 0, and
      `node scripts/check-prompt-budgets.js` reports only the two pre-existing violations.
