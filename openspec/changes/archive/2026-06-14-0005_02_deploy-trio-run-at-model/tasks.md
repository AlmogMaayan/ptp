# Tasks — 0005_02 deploy trio run-at-model

> For Claude: implement task-by-task with Superpowers discipline. This is plugin-markdown work; there
> are no executable tests — verification is structural (grep) + `openspec validate --strict`.
> Depends on `0005_01_shared-run-at-model-skill` (provides `skills/ptp-run-at-model/SKILL.md`).

## 1. Edit `skills/ptp-deploy/SKILL.md` — inline-fix degradation + approval payload

- [x] 1.1 In **step 4 (PR-stage fix loop)**, change both "delegate substantial resolution to a fix
  subagent via the Agent tool" mentions (conflict resolution and check fixes) to: resolve **inline**
  when running inside a run-at-model subagent (never spawn a nested subagent); only an unwrapped
  outer-session invocation may optionally delegate to a fix subagent. Leave the git operations (merge
  base, commit, push) and the bounded-loop/`maxFixRounds` behavior unchanged.
- [x] 1.2 In **step 8 (deploy-stage fix loop)**, change "delegate substantial fixes to a subagent" the
  same way (inline inside a run-at-model subagent, never nested; optional delegation only in an
  unwrapped outer session). Leave the `ptp/deploy-fix-*` branch-cut + commit→PR→merge mini-flow and the
  "never commit a deploy fix to the base branch directly" invariant unchanged.
- [x] 1.3 In **step 5 (approval gate)** and **step 6 (merge fallback when approval required)**, add that
  besides the STOP-with-guidance text, the skill emits a `needs-human-action` terminal payload —
  reason = "PR requires an approving review (you cannot approve your own PR)", data = the PR URL,
  followUp = `/ptp:deploy-pr-approved` in `deploy` mode and "re-run `/ptp:merge-to-master`" in
  `merge-only` mode — so a wrapping `ptp-run-at-model` subagent can return it. State that the
  `/ptp:deploy-pr-approved` still-missing-approval precondition also returns `needs-human-action` (get
  it approved, then re-run `/ptp:deploy-pr-approved`), not a refusal.
- [x] 1.4 Add a **hard rule** to `ptp-deploy`: "When running inside a run-at-model subagent, resolve all
  fixes inline and never spawn a nested fix subagent; only an unwrapped outer-session invocation may
  optionally delegate to a fix subagent. Git branch-cutting (`ptp/deploy-fix-*`) is unaffected — git is
  not an Agent spawn." Add a second hard rule that a required-but-unmet approval is reported as
  `needs-human-action` (reason + PR URL + the mode-correct follow-up), never swallowed.

## 2. Edit `commands/deploy.md` — wrap at sonnet.medium + approval relay

- [x] 2.1 Replace step 1 ("Invoke the `ptp-model-effort-check` skill …") with: run the cheap
  guaranteed-abort checks in the outer session first (HEAD is not `master`/`main` → else STOP, nothing
  to deploy; `gh` authenticated → else STOP with guidance), then invoke the `ptp-run-at-model` skill
  with target `sonnet.medium` and work = "run the `ptp-deploy` skill, start phase `commit`, mode
  `deploy`". Note that the deploy trio is a branch-guard exemption (never cuts a branch), so the outer
  step is only the abort-precondition, not a `ptp-branch-prep` workflow.
- [x] 2.2 Update step 3 (STOP/terminal) to describe the relay: the subagent returns one of `completed`
  (ship summary), `refused` (a gate/precondition reason), or `needs-human-action`; for the
  required-approval case the outer session surfaces the reason + PR URL + the follow-up command
  `/ptp:deploy-pr-approved` (get a *different* collaborator to approve first).
- [x] 2.3 Update the Hard rules / Branch-safety section as needed so they remain consistent with the
  wrapping (still refuses on master/main; still never self-approves; the model/effort baseline is now
  enforced deterministically by `ptp-run-at-model` at `sonnet.medium`, not the soft check). Remove any
  lingering `ptp-model-effort-check` mention.

## 3. Edit `commands/deploy-pr-approved.md` — wrap at sonnet.medium for parity

- [x] 3.1 Add a step 1 that runs the same cheap outer abort-checks (not master/main; `gh` auth) then
  invokes `ptp-run-at-model` with target `sonnet.medium` and work = "run the `ptp-deploy` skill, start
  phase `merge`, mode `deploy`". Renumber the existing steps accordingly.
- [x] 3.2 Update the terminal/STOP step to describe the relay, including that a *still-missing* required
  approval comes back as `needs-human-action` (get a different collaborator to approve, then re-run
  `/ptp:deploy-pr-approved`), not a success or a refusal.

## 4. Edit `commands/merge-to-master.md` — wrap at sonnet.medium

- [x] 4.1 Replace step 1 ("Invoke the `ptp-model-effort-check` skill …") with the cheap outer
  abort-checks (not master/main; `gh` auth) then invoke `ptp-run-at-model` with target `sonnet.medium`
  and work = "run the `ptp-deploy` skill, start phase `commit`, mode `merge-only`".
- [x] 4.2 Update step 3 (STOP) so the required-approval case is relayed as `needs-human-action` with the
  follow-up "re-run `/ptp:merge-to-master`" (idempotent re-run). Remove any lingering
  `ptp-model-effort-check` mention; keep the merge-only/no-deploy hard rules intact.

## 5. Delete `ptp-model-effort-check`

- [x] 5.1 Delete `skills/ptp-model-effort-check/SKILL.md` and remove the now-empty
  `skills/ptp-model-effort-check/` directory.
- [x] 5.2 Confirm the README has no `ptp-model-effort-check` reference to remove
  (`grep -rni "model-effort\|effort-check" README.md` returns nothing). If — contrary to the current
  finding — a reference exists, remove it. Do **not** touch the `ptp-run-at-model` Skills-table row.

## 6. Spec delta — `specs/deploy/spec.md`

- [x] 6.1 Author the spec delta: MODIFY `### Requirement: Approval is detected, never self-approved or
  admin-bypassed` to add the `needs-human-action` relay (reason + PR URL + per-mode follow-up); MODIFY
  `### Requirement: Bounded autonomous fix loops` to qualify its PR-stage scenario as inline-when-wrapped
  (deploy-trio default) / delegate-only-when-unwrapped, so it does not contradict the new inline-only
  ADDED requirement in the merged spec; MODIFY `### Requirement: Approved continuation command` to
  update its "Required approval still missing" scenario to surface `needs-human-action` (PR URL +
  re-run follow-up) instead of a plain STOP, matching the relay; ADD
  `### Requirement: Deploy trio runs at a deterministic model via run-at-model`; ADD
  `### Requirement: Fix loops run inline inside the run-at-model subagent`. Each requirement carries at
  least one `#### Scenario:` with WHEN/THEN. Ensure all three MODIFIED headers match
  `openspec/specs/deploy/spec.md` byte-for-byte.

## 7. Version bump

- [x] 7.1 Bump `version` in `.claude-plugin/plugin.json` and the nested `plugins[].version` in
  `.claude-plugin/marketplace.json` from whatever is current to the next patch (target `0.1.10`; if
  0005_01 has not merged, current is `0.1.8` → bump to the next patch and note for the reviewer). Keep
  both files in sync.

## 8. Verification

- [x] 8.1 `grep -n "ptp-run-at-model" commands/deploy.md commands/deploy-pr-approved.md
  commands/merge-to-master.md` — each file matches; `grep -n "sonnet.medium"` — each file matches.
- [x] 8.2 `grep -rn "ptp-model-effort-check" commands/ skills/ README.md` returns nothing; the
  directory `skills/ptp-model-effort-check/` does not exist.
- [x] 8.3 `grep -n "needs-human-action" commands/deploy.md commands/merge-to-master.md
  skills/ptp-deploy/SKILL.md` — present; `skills/ptp-deploy/SKILL.md` contains the no-nested-subagent /
  inline-fix hard rule.
- [x] 8.4 Both manifests read the bumped version.
- [x] 8.5 `npx -y openspec validate 0005_02_deploy-trio-run-at-model --strict` passes (maps to the
  Success criteria in `proposal.md`).
