# Tasks — 0060_06_workspace-scoped-backlog-board

## 1. `skills/ptp-github-projects-gh/SKILL.md`

- [x] 1.1 **Assert only, edit nothing** — slice 02's task 2.2 owns replacing the layer walk in both
      layered-reader blocks (`:83-98`, `:130-140`); report a missing dependency if it has not landed;
      verify: on that file `grep -c "\.claude/ptp/config\.json"` returns `0`,
      `grep -c "ptp-workspace"` >= `1`, and
      `grep -c "never throw, never STOP\|never throws and never STOPs"` returns `3`.
- [x] 1.2 Below those blocks, add this slice's own granularity: the unit of override is the individual
      key for the two scalars and the individual status key for `backlog.statusOptions`; verify: on that
      file `grep -c "individual status key"` returns `1`.
- [x] 1.3 Add that the four load-bearing properties and the four `statusOptions` consequences survive
      the added layer, that a workspace root equal to the repo root resolves as today, and that
      `backlog.mcpServer` is read at no layer; verify: on that file `grep -c "at no layer"` returns `1`.
- [x] 1.4 In the same block, root board resolution at the workspace root path, keep the resolved
      identity owner-plus-number and **never on the slug**, own no slug-collision detection, and name
      the slug-keyed branch-naming capability as that concern's owner; verify: on that file
      `grep -c "never on the slug"` returns `1` and `grep -c "slug-collision detection"` returns `1`.
- [x] 1.5 In *Completeness verdict*, *Cross-layer half-configuration* and *Once per invocation*,
      evaluate the verdict once on the workspace-merged resolution, name the workspace layer in
      half-configuration, and keep the memo key the resolved board identity; verify: on that file
      `grep -c "workspace"` >= `3` and `grep -c -- "--owner <"` equals `grep -c -- "--owner "`.

## 2. `skills/ptp-backlog/SKILL.md`

- [x] 2.1 In *The store*, make it one board per **workspace root**, adding that a second workspace
      needs no repo-level edit and a repo whose workspace root is the repo root resolves unchanged;
      verify:
      `grep -c "per repository" skills/ptp-backlog/SKILL.md` returns `0` and
      `grep -n "workspace root" skills/ptp-backlog/SKILL.md` matches there.
- [x] 2.2 Anchor the change-prefix set at the resolved workspace root in
      `references/recovery-and-reconciliation.md:21-33` and at `runBaseline` (`:188`), require
      reconciliation to name the scanned root, and state no field is added and the version stays `1`;
      verify: `grep -c "workspace root"` on that reference file returns >= `2`.

## 3. `skills/ptp-backlog-run/SKILL.md`

- [x] 3.1 In *Preconditions* 3a, bind the workspace root once, adding no step and no aborting
      precondition, and state it is fixed for the invocation and never re-resolved per epic or
      iteration; verify: `grep -c "are the four aborting preconditions"` still returns `1` and
      `grep -c "fixed for the whole invocation"` returns >= `1`.
- [x] 3.2 Use that binding in *Recomputation*, *Recovery is inherited whole* (`:496`) and the terminal
      report, and name the root in the announcement preamble (not an item) and terminal report;
      verify: inside the announcement section `grep -c "^7\."` returns `0`, and its list still runs
      `^1. the **effective round cap` … `^6. that **backlog status writes`.

## 4. `skills/ptp-backlog-continue/SKILL.md`

- [x] 4.1 Bind the workspace root **inside** the existing configuration-and-preflight precondition
      (`:184`), which already precedes target selection, adding no step and no aborting precondition;
      verify: on that file `grep -c "are \*\*all\*\* aborting preconditions"` still returns `1`.
- [x] 4.2 Anchor the `:232` lookup under that binding keeping skip-and-note, name that root in **every**
      settle report, and add the all-prefixes-absent disclosure; verify: on that file
      `grep -c "archived nothing"` returns `1`, `grep -c "disclosure, never a refusal"` returns `1`,
      and `grep -c "resolved workspace root"` returns >= `2`.

## 5. `README.md`

- [x] 5.1 Add one sentence to §Epic backlog that the board resolves per workspace root, leaving the
      `backlog.*` config table rows to slice 02; verify:
      `sed -n '/^## Epic backlog/,/^## /p' README.md | grep -c workspace` >= `1` and
      `grep -c "backlog.projectOwner" README.md` still returns `2`.

## 6. Verification

- [x] 6.1 Confirm no edited surface re-authors the layered merge or the `openspec/…` path anchor, each
      citing the owning `ptp-workspace` skill by name rather than a change id; verify:
      `grep -rln "ptp-workspace" skills/ptp-github-projects-gh skills/ptp-backlog skills/ptp-backlog-run
      skills/ptp-backlog-continue` lists the four `SKILL.md` files, and `grep -rc "0060_0" ` on those
      four returns `0` each.
- [x] 6.2 Run `npx -y openspec validate 0060_06_workspace-scoped-backlog-board --strict`,
      `node scripts/ptp-skill-behavior-tests.js` and `node scripts/check-prompt-budgets.js`; verify:
      validate exits 0, behavior tests report OK, budgets report exactly the two pre-existing
      violations (`ptp-brainstorming`, `ptp-verification-before-completion`).
