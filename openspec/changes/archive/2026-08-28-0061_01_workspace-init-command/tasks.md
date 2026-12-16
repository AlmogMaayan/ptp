# Tasks — 0061_01_workspace-init-command

## 1. `skills/ptp-workspace-init/SKILL.md`

- [x] 1.1 Create the skill as the single owner of the creation rules — purpose, the `haiku.low`
      `ptp-run-at-model` target, `npx -y openspec init --tools none .` in the current directory, and
      the `{}`-only-when-absent config seed; verify: `node scripts/check-prompt-budgets.js` reports
      only the two pre-existing violations (`ptp-brainstorming` description-form,
      `ptp-verification-before-completion` description-present).
- [x] 1.2 State the four ordered preflight gates and their refusals — any supplied argument,
      `--workspace` named as its own case, a non-directory `openspec` entry, an existing `openspec`
      directory with its idempotent repair, `no-git-root` — plus the `no-workspace` and ancestor
      proceed cases; verify:
      `grep -cE "no-git-root|no arguments" skills/ptp-workspace-init/SKILL.md` returns at least 2.
- [x] 1.3 State the entry/post-creation resolution partition, the ancestor and seed-failure warnings
      inside a `completed` run, the one `needs-human-action` case with its follow-up command, and the
      report fields including the Project-vs-Workspace config target; verify:
      `grep -c "needs-human-action" skills/ptp-workspace-init/SKILL.md` returns at least 1.

## 2. Command and router registration

- [x] 2.1 Add the `commands/workspace-init.md` → `skills/ptp-workspace-init/SKILL.md` row to
      `skills/ptp/SKILL.md`'s command table in alphabetical position; verify:
      `node scripts/check-prompt-budgets.js` reports no `router-body` finding and still only the two
      pre-existing violations.
- [x] 2.2 Create `commands/workspace-init.md` as a thin front door carrying `## Arguments`,
      `## Owner`, `## Report` and the single owning-skill invocation line; verify:
      `node scripts/check-prompt-budgets.js` reports no `ordinary-command-shape`,
      `command-owner-map`, or `owner-command-unlisted` finding.

## 3. The resolution contract's boundary

- [x] 3.1 Add the boundary paragraph to `skills/ptp-workspace/SKILL.md` naming `ptp-workspace-init` as
      the creating surface, binding creation to the `openspec` **directory** predicate, and stating the
      one command-scoped exemption covering all three departures — `no-workspace` continue, second
      resolution, that resolution running inside the spawned run; verify:
      `node scripts/ptp-skill-behavior-tests.js` prints `PASS ptp-workspace` and exits 0.
- [x] 3.2 Add assertions to `skills/ptp-workspace/behavior-tests.md` pinning that paragraph — the named
      creating surface, the directory predicate, the command-scoped wording, and all three enumerated
      departures; verify: `node scripts/ptp-skill-behavior-tests.js` prints `PASS ptp-workspace` and
      exits 0.

## 4. Guard exemption and the second `haiku` site

- [x] 4.1 Add the `/ptp:workspace-init` exemption entry to `skills/ptp-branch-guard/SKILL.md`, in the
      prose form its membership section already uses (that file carries no table), with its
      reason — no tracked artifact written, and no resolved workspace root to pass as the prep's
      required argument; verify: `grep -c "workspace-init" skills/ptp-branch-guard/SKILL.md` returns at
      least 1.
- [x] 4.2 Rewrite the spawn-site audit's `haiku` row in `skills/ptp-run-at-model/SKILL.md` to name both
      sites; verify: `grep -c 'only .haiku. site' skills/ptp-run-at-model/SKILL.md` returns 0 and
      `grep -c "ptp-workspace-init" skills/ptp-run-at-model/SKILL.md` returns at least 1.

## 5. Fixture and assumption check

- [x] 5.1 Create `skills/ptp-workspace-init/behavior-tests.md` with one JSON fence declaring
      `"skill": "ptp-workspace-init"`, assertions over the gates, exemptions, warnings and terminal
      states, and at least one pressure-test section carrying the four required labels; verify:
      `node scripts/ptp-skill-behavior-tests.js` prints `PASS ptp-workspace-init` and exits 0.
- [x] 5.2 In a temporary directory outside the repository holding a `.git` marker, confirm the CLI
      assumption; verify: `npx -y openspec init --tools none .` exits 0 creating only
      `openspec/changes/archive/` and `openspec/specs/`, and
      `node <abs-repo-path>/scripts/ptp-resolve-workspace.js` run there prints that directory as
      `workspaceRoot` with `isRoot` true.

## 6. Catalog and verification

- [x] 6.1 Add `/ptp:workspace-init` to `README.md`'s command catalog under *Status, plugin,
      experimental* and to the quick-reference card's *Where am I / plugin* block; verify:
      `grep -c "ptp:workspace-init" README.md` returns at least 2.
- [x] 6.2 Run the full check set; verify: `npx -y openspec validate 0061_01_workspace-init-command
      --strict` and `node scripts/ptp-skill-behavior-tests.js` exit 0,
      `node scripts/check-prompt-budgets.js` reports only the two pre-existing violations, and
      `node scripts/ptp-compact-lint.js --change 0061_01_workspace-init-command --assume-contract=ptp-compact`
      produces a report whose findings are stated.
