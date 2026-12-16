# 0093 — `epic-id-generator` config key

## Decision

Add a top-level layered config key `epic-id-generator`, enum `self` (default) | `github`, owned by `ptp-change-selector` §4, and make `scripts/ptp-allocate-epic.js` read it itself through `configLayers`/`resolveConfigKey` (`scripts/ptp-resolve-workspace.js:190-279`, as `scripts/ptp-resolve-scout-gate.js:70` does) before it touches any remote.  The layers are anchored to `--workspace`, `configLayers({ cwd: root, workspaceRoot: root })`, never a bare call, whose layers follow `process.cwd()` (`scripts/ptp-resolve-workspace.js:192-212`).

Under `self` the script returns the local scan + 1 (`scanLocal`, `scripts/ptp-allocate-epic.js:144-155`), runs no `git remote`, `ls-remote` or `push`, and prints no stderr notice.  Under `github` it runs today's 0092 claim unchanged, no-remote fallback and notice included.  A missing or invalid value is skipped for that layer only, keeping an earlier layer's valid value (`scripts/ptp-resolve-workspace.js:268-277`); `self` is the default when no layer is valid, and nothing STOPs.

Producers keep calling the script exactly as §4 says (`skills/ptp-change-selector/SKILL.md:172`), so the seven producer entries and the four command files that cite §4 (`commands/plan.md:47`, `commands/brainstorm.md:51`, `commands/plan-multiple.md:40`, `commands/brainstorm-decompose.md:54`) need no edit.

## Alternatives

- Default `github`, with `self` as the opt-out — rejected: every unconfigured workspace would push a claim on each allocation and STOP wherever the remote refuses it (0092_02 `proposal.md`, Impact); `self` keeps the local scan until a workspace opts in.
- Gate in §4 prose: call the script only under `github`, else the agent runs steps 1-4 by hand — rejected: two implementations of one scan, and every producer resolves config itself.
- Nest the key as `epic.generator` — rejected: the user named it `epic-id-generator`, and `tdd-plugin` already shows the top-level shape (`skills/ptp-config/SKILL.md:201-210`, `:853-855`).
- Fold into unshipped 0092 — rejected: 0092_01 and 0092_02 are applied and dual-reviewed; reopening them reruns both reviews, while 0093 is a small layer on top.

## Assumptions

- `github` means "claim on the configured git remote": the 0092 mechanism is plain git and works on any host (`scripts/ptp-allocate-epic.js:162-179`).  The user chose the name; the registry and README describe it as the git-remote claim, and future values (an API counter, say) extend the enum.
- Validity owner is `ptp-change-selector` §4; `skills/ptp-workspace/SKILL.md:405-411` gains that owner row, `skills/ptp-config/SKILL.md` gains registry entry 33 with a value subsection and hard rule, and `README.md:67-108` gains a key row.
- `--seed` under `self` STOPs naming the key, like the existing `--seed needs a git remote` STOP (`scripts/ptp-allocate-epic.js:325`); seeding only makes sense once `github` is on.
- Spec deltas: `config` (new key), `epic-allocation` and `change-selector` (both MODIFIED on top of the unarchived 0092_01/0092_02 text, so 0093 archives after 0092), `plugin-docs` (bump + key row).
- The conditional wording lands in §4 (`SKILL.md:172, 189, 192, 194`), `skills/ptp-deploy/SKILL.md:21`, `skills/ptp-backlog-run/SKILL.md:631, 871` and `README.md:297`: the claim push exists only under `github`.
- Self-test: fixtures write `epic-id-generator: github` into the fixture workspace config and set `PTP_HOME_DIR` to an empty home, so the existing claim cases keep passing; new cases cover the default, an invalid value over a valid earlier layer, layering and `--seed` under `self`.
- Bump 0.26.0 → 0.27.0 with its own changelog row; the 0.26.0 row stays as written, since 0092_02's spec forbids editing existing rows.  0093 depends on 0092's uncommitted code on `ptp/epic-0092` and ships with it or after it.
- For ptp itself the user turns `github` on in the global layer: `/.claude/` is gitignored (`.gitignore:21`), so a project-layer value reaches no other clone or worktree, which would then allocate under `self` silently.  This brainstorm ran no git and did not check whether `refs/ptp/epics/` is seeded.
