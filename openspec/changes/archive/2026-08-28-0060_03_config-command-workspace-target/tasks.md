# Tasks — 0060_03_config-command-workspace-target

Paths are repo-relative. Section and line references are to `skills/ptp-config/SKILL.md` as it stands
before task 1.1 — that is, with `0060_02` already landed, since this slice depends on it. Task 1.3 is
an assertion of that inherited state, not an edit.

## 1. skills/ptp-config/SKILL.md

- [x] 1.1 In `### Step 1 — Target selection`, add the **Workspace** target at
  `<workspace-root>/.claude/ptp/config.json`, resolved through `ptp-workspace` and offered only when
  its resolved config path differs from Project's under normalized absolute comparison; leave
  Project's own resolution and fallback unchanged; verify: that section names `ptp-workspace`, `Workspace`, and `differs`, and still names
  `git rev-parse --show-toplevel`.
- [x] 1.2 In the same section, state the two omission cases — one file behind both paths collapses
  to today's two entries, noted; a missing or failed resolution omits the entry with its reason,
  never STOPping — and that no separate outside-a-git-repository rule exists; verify: the section names `coincides`, `omit`, and `outside a git repository`.
- [x] 1.3 **Assert, do not edit** — `SKILL.md:202-203`'s "These are the same two files …" is
  `0060_02` task 2.5's, not this slice's (design §6); verify:
  `grep -c "same two files" skills/ptp-config/SKILL.md` prints `0`; if it prints `1`, apply
  `0060_02` first rather than editing the sentence here.
- [x] 1.4 In `### Step 3`, name the selected target in the current-value display, keep the
  authoritative read on the target file alone, and add the display-only provenance line, shown only
  when the effective layer is not the target and per member for maps; verify: the section names
  `provenance` and `display only` and stays the sole diagnosis site.
- [x] 1.5 In `### Step 5 — Safe merge-write`, state that the idempotency check compares the selected
  target file's stored value and never the effective value, so writing an already-effective value
  into a target that lacks it is a write; verify: the idempotency item names `target file` and
  `effective`.
- [x] 1.6 In the `kind = string (e.g. telemetry.root)` subsection, state that the value stays
  repository-relative and repository-root-validated under every target, workspace included; verify:
  `grep -n workspace skills/ptp-config/SKILL.md` prints a line inside that subsection asserting the
  repository root.
- [x] 1.7 In the `backlog.statusOptions` collision paragraph (`:565-566`), pluralize "Do not read the
  other config layer." and state the check stays single-layer over the selected target under all
  three targets; verify: `grep -c "the other config layer\." skills/ptp-config/SKILL.md` prints `0`
  and the paragraph names `single-layer`, `selected target`, and `all three targets`.
- [x] 1.8 In the error-handling table, add rows for a workspace root equal to the project root, an
  unresolvable workspace root, and a malformed workspace file, and update
  the `Not in a git repo` row to say no workspace entry is offered; verify: the table gains three
  rows naming `workspace` and the git-repo row names it too.
- [x] 1.9 In `## Hard rules`, keep `git rev-parse --show-toplevel` the one allowed git command and
  state that the `ptp-workspace` resolution invokes no git; add two rules: never offer two targets
  resolving to one file, never STOP over a non-target layer; verify: the list names `ptp-workspace`,
  `two targets`, `non-target layer`, and still `git rev-parse --show-toplevel`.

## 2. commands/config.md

- [x] 2.1 Change the frontmatter `description` to name the third target — "…writing it into the
  chosen user, project, or workspace config" — leaving the `## Arguments` / `## Owner` / `## Report`
  shape untouched; verify: `node scripts/check-prompt-budgets.js` prints no violation line naming
  `commands/config.md`.

## 3. Verification

- [x] 3.1 Run `npx -y openspec validate 0060_03_config-command-workspace-target --strict`,
  `node scripts/check-prompt-budgets.js`, and `node scripts/ptp-skill-behavior-tests.js`; verify:
  validate passes, the behavior tests exit `0`, and no budget violation line names
  `skills/ptp-config/SKILL.md` or `commands/config.md`.
