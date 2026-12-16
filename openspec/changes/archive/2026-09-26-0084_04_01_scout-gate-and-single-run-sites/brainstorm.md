## Decision
Add the scout gate as a new section, `## The scout gate`, in `skills/ptp-run-at-model/references/scout-prestep.md`, the reference file 0084_03 creates. It does not go in `SKILL.md`, which is at 9968 of its 10000-word cap (0084_03 `proposal.md`). The section defines `scout:on|off` by reference to § *Optional caller-side `fast:` switch* (`skills/ptp-run-at-model/SKILL.md:436-500`), reading `scout:` for `fast:`. This is the same move `parallel:` makes (`skills/ptp-parallel-fanout/SKILL.md:180-198`). It states only the deltas:
- Absent is not `off`: with no token, `brainstorm.scout` decides.
- Only a command that names the section parses the token.
- The token is independent of `fast:`, `model:` and `parallel:`.
- The gate does not depend on `tdd-plugin`. Under `superpowers`, the map reaches `superpowers:brainstorming` through part (i) unchanged.
- With the gate off, the command adds nothing.

`brainstorm.scout` is an `on`/`off` enum with default `off`, under a new `brainstorm` parent object. It is appended at the end of the `ptp-config` registry, so the menu is not renumbered.

`scripts/ptp-resolve-scout-gate.js` is a derived surface, like `scripts/ptp-resolve-roles.js:7-13`. It embodies the rule through `resolveConfigKey` (`scripts/ptp-resolve-workspace.js:250`) and is tested, but no command runs it. Commands follow the reference prose, so raw user text is never passed through a shell.

Each site gains one added line that parses and resolves the gate and asks `ptp-run-at-model` for the pre-step when the gate is on:
- `commands/brainstorm.md`, after the `model:` parse at `:28-38`;
- `commands/brainstorm-only.md`, before the steps preamble at `:20`;
- `commands/plan.md`, in the outer section at `:50-60`. It fires only when *Preconditions* (`:37`, `:35`) leaves step (a) to brainstorm inline.

The dispatch lines (`brainstorm.md:86`, `brainstorm-only.md:47`, `plan.md:69`) stay byte-identical.

## Alternatives
- **The token in `SKILL.md`**: rejected, because the word cap leaves no room.
- **A separate `references/scout-gate.md`**: rejected. It would add a second owner file for one pre-step. The gate decides whether that pre-step runs, so it belongs beside it.
- **Commands run the resolver script**: rejected. It would pass free user text through shell quoting and turn a test embodiment into a runtime dependency, which `ptp-resolve-roles.js` deliberately avoids.
- **Proving off-identity with `git diff`**: rejected. The branch is shared and uncommitted, so other slices' edits pollute the diff. Instead, the apply snapshots each site file to the OS temp directory before editing, then checks that the snapshot is an ordered line subsequence of the edited file. A behavior-test assertion also pins the "gate off adds nothing" clause.
- **A scout for `/ptp:plan` whenever the gate is on**: rejected. It would spend a scout even when an existing brainstorm skips step (a).

## Assumptions
- `/ptp:plan-multiple` per-slice members run no scout: the site line sits in the outer section, which members skip. The multi-run sites belong to 0084_04_02, which adds its own commands to the list of commands that parse the token.
- A shallow brainstorm that still triggers step (a) gets no map. The map is optional, so this degrades safely.
- `tests/cli` cases inherit the real home directory, because the harness sets no env (`scripts/ptp-skill-behavior-tests.js:1171`). The default path and the invalid-layer fallback are therefore graded by `--self-test` under `PTP_HOME_DIR`. The CLI cases always pin a project-layer value, or test a token that overrides config.
- The token is stripped by removing it and one adjacent whitespace run. The rest of the argument text keeps its bytes, and the result is trimmed.
- Version rule: if `plugin.json` still reads 0.19.0, both manifests go to 0.20.0. Otherwise a "(0084_04_01)" sentence is added to the current row.
