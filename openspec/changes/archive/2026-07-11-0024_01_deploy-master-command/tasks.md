# Tasks — `0024_01_deploy-master-command`

> Implementation is markdown authoring (command + skill + docs) mirroring existing files. No
> executable code and no automated test suite; each task is verified by inspection and, at the end,
> by `openspec validate --strict` and `git diff` of the untouched shipping files.

## Task 1: Author the `ptp-deploy-master` skill [x]

**Files:**
- Create: `skills/ptp-deploy-master/SKILL.md`

**Steps:**
1. Write YAML front-matter (`name: ptp-deploy-master`, a `description` that says: use when the user
   wants to deploy the current `master` — trigger the project's deploy CI/CD action against `master`
   as-is, without commit/push/PR/merge; drives `/ptp:deploy-master`).
2. **Purpose** section: it is the "deploy master as-is" trigger — reuses `ptp-deploy` Phase `deploy`
   / step 7 but excludes commit, push, PR, PR-fix loop, approval gate, merge, branch delete,
   deploy-fix loop, and the `ptp-master` land phase.
3. **Configuration** section: read + merge the optional `deploy` block (global then project). State
   that only `deploy.workflow` and `deploy.inputs` are used (`mergeMethod`/`maxFixRounds` are
   irrelevant here) and that config typos fall back to defaults and never crash.
4. **Branch safety** section: it does NOT run `ptp-branch-guard`; it operates on `master`, authors
   no artifact, cuts no branch — the same land-on-master category as `/ptp:master`. Point at the
   `ptp-branch-guard` skill as the single source of truth.
5. **Preconditions** (read-only, abort before any action), in order: (1) `gh` present + authenticated
   → else STOP with install/`gh auth login` guidance; (2) inside a git repo → else STOP; (3) HEAD is
   `master`/`main` → else STOP, guide to `/ptp:master`; (4) clean tree (`git status --porcelain
   --untracked-files=all` empty) → else STOP, guide to commit/stash or `/ptp:deploy`.
6. **The action** section: reference `ptp-deploy` Phase `deploy` / step 7 as the single source of
   truth for the trigger (resolve `deploy.workflow` or auto-detect
   `.github/workflows/*.yml` matching `deploy`/`release`/`publish`, prefer `deploy.yml`; if
   `workflow_dispatch`, `gh workflow run <wf> [-f k=v …]` with `deploy.inputs`; then
   `gh run watch <run-id>`). Explicitly state the one divergence: the non-dispatch fallback of step 7
   (adopt the run the merge push triggered) does NOT apply — no push/merge here — so a
   non-`workflow_dispatch` workflow becomes a STOP.
7. **Edge/terminal outcomes**: no workflow detected → report "no deploy action detected" and STOP
   (graceful); non-dispatchable workflow → STOP with the "cannot trigger a non-dispatchable workflow
   on master" message; deploy run `failure` → report run id + logs, NO deploy-fix loop; no `land`
   phase.
8. **Terminal report** section: workflow resolved, run id + conclusion (or skip/refuse reason), and
   that nothing was committed/pushed/merged.
9. **Hard rules** section: never commit/push/PR/merge/delete-branch; never run a deploy-fix loop;
   operates only on `master`/`main` and refuses otherwise; refuses on a dirty tree; runs at
   `sonnet.medium`; degrades gracefully with no workflow; config typos never crash; references
   `ptp-deploy` step 7 rather than forking it.

**Verify:** section coverage matches `skills/ptp-deploy/SKILL.md` house style; all five refusal
paths + happy path each have a distinct message.

## Task 2: Author the `/ptp:deploy-master` command [x]

**Files:**
- Create: `commands/deploy-master.md`

**Steps:**
1. Front-matter: `description` (deploy the current `master` by triggering the project's deploy CI/CD
   action, without commit/push/PR/merge; refuses off `master` or on a dirty tree; requires `gh`);
   `argument-hint` ("(no arguments — deploys the current master; configure via deploy.* in
   .claude/ptp/config.json)"); `disable-model-invocation: true`.
2. Body mirroring `commands/deploy.md` + `commands/master.md`: an intro line; a **Branch safety —
   special case** note (land-on-master exception, no guard, no branch cut); a **Steps** list:
   (1) outer-session guaranteed-abort preconditions — HEAD is `master`/`main` and `gh` authenticated,
   else STOP, no `ptp-branch-prep` workflow; (2) run the `ptp-deploy-master` skill via
   `ptp-run-at-model` at `sonnet.medium`; (3) relay the subagent's terminal state verbatim
   (`completed` → deploy summary; `refused` → precondition/skip reason), then STOP — never report a
   refusal as success.
3. **Hard rules** parallel to the skill's: operates on `master`; never commits/pushes/merges; no
   deploy-fix loop; runs at `sonnet.medium`; requires `gh`; graceful when no workflow.

**Verify:** structure parallels `commands/deploy.md`; `disable-model-invocation: true` present.

## Task 3: Register the branch-guard exemption [x]

**Files:**
- Modify: `skills/ptp-branch-guard/SKILL.md` (the "Deliberate land-on-master exception — `/ptp:master`"
  paragraph in the "Which steps run the guard" section, ~line 24)

**Steps:**
1. Extend the land-on-master exception to name `/ptp:deploy-master` alongside `/ptp:master`: it does
   not run the guard because it operates on `master`, authors no artifact, cuts no branch, and
   commits nothing (it only triggers the deploy CI/CD action against `master`).

**Verify:** the new command is discoverable in the guard's exemption list; no other category
mentions it.

## Task 4: Document `/ptp:deploy-master` in the README [x]

**Files:**
- Modify: `README.md` (Shipping section around the `/ptp:merge-to-master` paragraph, ~line 371, and
  the cheat-sheet block, ~line 458)

**Steps:**
1. Add a Shipping-section paragraph for `/ptp:deploy-master`: deploys the current `master` by
   triggering the project's deploy CI/CD action (honoring `deploy.workflow`/`deploy.inputs`) without
   commit/push/PR/merge; refuses off `master` or on a dirty tree; the inverse of `/ptp:deploy` (which
   ships a feature branch). Note it reads the same `deploy` config block (only `workflow`/`inputs`).
2. Add a cheat-sheet line mirroring the existing deploy/merge lines, e.g.:
   `→ /ptp:deploy-master   # trigger deploy CI/CD against the current master (no commit/PR/merge)`.

**Verify:** README references the new command consistently with the existing deploy family entries.

## Task 5: Add the deploy-capability spec delta [x]

**Files:**
- Create: `openspec/changes/0024_01_deploy-master-command/specs/deploy/spec.md` (already drafted in
  this change — confirm it matches the authored command/skill behavior)

**Steps:**
1. Ensure the spec delta's requirements/scenarios exactly describe the authored command: the happy
   path, the five refusal paths (not-on-master, dirty tree, missing `gh`, no workflow,
   non-dispatchable), the failure-report-no-fix scenario, and the branch-guard-exception requirement.

**Verify:** wording matches the final command/skill; format matches `openspec/specs/deploy/spec.md`.

## Task 6: Bump the plugin version [x]

**Files:**
- Modify: `.claude-plugin/plugin.json` (`version`)
- Modify: `.claude-plugin/marketplace.json` (`plugins[0].version`)

**Steps:**
1. Bump `version` from `0.1.34` to `0.1.35` in **both** manifests for the new user-visible command
   (per repo release convention — the prior version-bump commit touched both files, so they must
   stay in lockstep or the marketplace advertises a stale version).

**Verify:** both files are valid JSON; `plugin.json` `version` and `marketplace.json`
`plugins[0].version` are each `0.1.35`.

## Task 7: Validation & regression check (maps to Success criteria) [x]

**Steps:**
1. Run `npx -y openspec validate 0024_01_deploy-master-command --strict` → passes with no errors.
2. `git diff --stat` shows `skills/ptp-deploy/SKILL.md`, `commands/deploy.md`,
   `commands/deploy-pr-approved.md`, and `commands/merge-to-master.md` are **unchanged** (existing
   shipping behavior untouched).
3. Read-through confirms every `## Success criteria` bullet in `proposal.md` is satisfied: the happy
   path and all five refusal paths are documented with distinct messages, and the trigger references
   (does not copy) `ptp-deploy` step 7.
