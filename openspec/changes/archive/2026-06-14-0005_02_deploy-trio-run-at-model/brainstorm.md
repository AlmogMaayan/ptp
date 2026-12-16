# Brainstorm — 0005_02 deploy trio run-at-model

> Autonomous brainstorm written by `/ptp:plan` (no clarifying questions; assumptions documented).
> Source slice of epic 0005 (migrate ptp commands to the shared `ptp-run-at-model` skill).
> Depends on `0005_01_shared-run-at-model-skill`.

## Context explored

Read before brainstorming:

- `commands/deploy.md` — step 1 invokes `ptp-model-effort-check`; step 2 invokes `ptp-deploy`
  (start phase `commit`, mode `deploy`); step 3 STOPs and points an unmet-required-approval case at
  `/ptp:deploy-pr-approved`.
- `commands/deploy-pr-approved.md` — no `ptp-model-effort-check` step today; step 1 invokes
  `ptp-deploy` (start phase `merge`, mode `deploy`).
- `commands/merge-to-master.md` — step 1 invokes `ptp-model-effort-check`; step 2 invokes
  `ptp-deploy` (start phase `commit`, mode `merge-only`).
- `skills/ptp-deploy/SKILL.md` — the shared pipeline. Step 4 (PR-stage fix loop) and step 8
  (deploy-stage fix loop) say "delegate substantial resolution/fixes to a fix subagent via the Agent
  tool". Step 5 is the approval gate (`reviewDecision` REVIEW_REQUIRED/CHANGES_REQUESTED → STOP and
  hand off). Step 8 cuts `ptp/deploy-fix-*` branches.
- `skills/ptp-model-effort-check/SKILL.md` — the soft model/effort gate being retired.
- `openspec/changes/0005_01_shared-run-at-model-skill/design.md` and
  `openspec/changes/0005_01_shared-run-at-model-skill/specs/run-at-model/spec.md` — the
  `ptp-run-at-model` contract this slice consumes. Crucially, 0005_01 already forward-references the
  deploy trio in its `## Nesting caveat` section and leaves `deploy.md`/`merge-to-master.md` still
  referencing `ptp-model-effort-check` for this slice to finish.
- `openspec/specs/deploy/spec.md` — the existing deploy capability requirements (the MODIFIED
  targets must match these headers exactly).

## The problem

Epic 0005 replaces the soft, in-session `ptp-model-effort-check` prompt ("you're not on
sonnet/medium — switch or continue?") with a deterministic mechanism (`ptp-run-at-model`) that runs
each ship/archive command's work in a foreground subagent pinned to a target model+effort. Slice
0005_01 built the shared skill and migrated `archive`/`archive-force`/`master`. This slice is the
**last consumer migration**: the deploy trio. Once it lands, `ptp-model-effort-check` has zero
consumers and is deleted.

Two things make the deploy trio harder than the archive/master trio that 0005_01 already migrated:

1. **The approval STOP is a human handoff, not a refusal.** `/ptp:deploy` legitimately stops mid-run
   when branch protection requires an approving review the author cannot give. Inside a subagent
   there is no user to prompt and no second collaborator to summon. This is exactly the
   `needs-human-action` terminal state `ptp-run-at-model` defined (and 0005_01's spec scenario
   "deploy that needs PR approval" forward-references). The subagent must return it; the outer
   session must surface the reason + PR URL + the exact follow-up command.

2. **`ptp-deploy` itself may spawn a fix subagent.** Steps 4 and 8 currently delegate substantial
   conflict/CI/deploy fixes to a fix subagent via the Agent tool. But the run-at-model contract is
   one-level nesting: the wrapping sonnet.medium subagent **cannot** spawn another subagent. If we
   wrap naively, a hard conflict triggers a nested Agent spawn that fails.

## Design tensions and the options considered

### Tension A — where to run deploy's cheap abort-preconditions

`ptp-deploy`'s preconditions (gh auth, in a repo, **refuse on master/main**) guarantee an abort when
they fail. The run-at-model contract says a guaranteed abort must not spawn a subagent — but it also
says the subagent can run the command's actual work (which already includes those preconditions).

- **Option A1 — let the subagent run all preconditions (simplest).** The wrapping skill spawns the
  subagent unconditionally; the subagent runs `ptp-deploy`, whose first action is the preconditions,
  and returns `refused` if (say) HEAD is master. Downside: spawns a doomed subagent just to refuse,
  wasting a model round-trip on a guaranteed-abort case (e.g. user ran `/ptp:deploy` on master).
- **Option A2 — outer session runs the cheap refuse-on-master + gh-auth check first (chosen).** The
  command runs the two cheapest guaranteed-abort checks (`git rev-parse --abbrev-ref HEAD` is not
  master/main; `gh auth status` ok) in the outer session as abort-preconditions, and only spawns the
  sonnet.medium subagent if they pass. This mirrors run-at-model's "outer preconditions first" rule
  and the analogous archive empty-selector handling in 0005_01. The subagent still re-runs the full
  precondition block (defense in depth) — it is cheap and idempotent.

**Chosen: A2.** It honors the contract's "a guaranteed abort must never spawn a subagent" rule and
avoids a pointless spawn for the common on-master mistake. The branch-guard *branch-cut* path does
NOT apply (the deploy trio is a documented branch-guard exemption — it never cuts a branch), so the
outer work here is purely the abort-precondition, not a `ptp-branch-prep` workflow launch.

### Tension B — the approval handoff inside a subagent

- **Option B1 — subagent returns `refused`.** Wrong: a required-approval STOP is not a gate refusal;
  the work is resumable by a human action + a specific follow-up command. Collapsing it to `refused`
  loses the follow-up command and misleads the user into thinking deploy failed.
- **Option B2 — subagent returns `needs-human-action` (chosen).** The subagent runs to the approval
  gate (`ptp-deploy` step 5), and when `reviewDecision` is REVIEW_REQUIRED/CHANGES_REQUESTED returns
  the `needs-human-action` terminal state: reason = "PR requires an approving review (you cannot
  approve your own PR)", payload = the PR URL, follow-up = `/ptp:deploy-pr-approved` (for
  `/ptp:deploy`) or "re-run `/ptp:merge-to-master`" (for `/ptp:merge-to-master`). The outer session
  surfaces all three verbatim. This is exactly the terminal state `ptp-run-at-model` defined for this
  case.

**Chosen: B2.** It is the literal reason `needs-human-action` exists (0005_01's design names deploy's
needs-approval as the example), and it preserves the resumability that `refused` would destroy.

### Tension C — the nested fix-subagent problem

- **Option C1 — wrap deploy at a boundary that keeps the fix-spawn in the outer session.** I.e. run
  the fix loops in the outer session and only the non-spawning parts in the subagent. Rejected:
  fragments the pipeline across two contexts, defeats the point of pinning the *whole* ship at
  sonnet.medium, and is far more error-prone to specify.
- **Option C2 — `ptp-deploy` degrades to inline fixes when run inside a run-at-model subagent
  (chosen).** Edit `ptp-deploy` steps 4 and 8 so that the "delegate substantial fix to a fix
  subagent" is conditional: *if running inside a run-at-model subagent (the common case for the
  wrapped commands), do the fix **inline** (the subagent has Bash/Edit) and never spawn a nested
  subagent; only when running directly in an outer session may it optionally delegate to a fix
  subagent.* The git side of those steps — cutting `ptp/deploy-fix-*` branches, merging the base,
  committing — is **fine** inside a subagent: that is git, not an Agent/Workflow spawn.

**Chosen: C2.** Inline fixing is strictly within the subagent's capability (it has Bash/Edit), keeps
the entire ship pinned to one model, and is a one-paragraph graceful-degradation edit to the skill
rather than a structural pipeline split. The only cost is that a very large fix runs at sonnet.medium
inline rather than a fresh fix subagent — acceptable, and exactly the same soft-quality tradeoff
`ptp-run-at-model` already accepts.

### Tension D — deleting `ptp-model-effort-check` now vs. later

This slice migrates the last two consumers (`deploy`, `merge-to-master`); `archive`/`archive-force`/
`master` were migrated by 0005_01. So after this slice no command references it.

- **Option D1 — keep the skill file (dead).** Rejected: leaves a dead, misleading skill that future
  readers might wire back in, and contradicts the epic's stated end-state.
- **Option D2 — delete the skill directory and verify zero references (chosen).** Delete
  `skills/ptp-model-effort-check/SKILL.md` (and its directory), then grep to prove no command or
  README references it. **Finding:** the README has *no* `ptp-model-effort-check` row in the Skills
  table and no other mention (verified by grep), so "remove the README reference" reduces to
  *verifying none exists* — there is no README edit to make for the deletion. (0005_01 adds a
  `ptp-run-at-model` row; this slice does not touch it.)

**Chosen: D2.**

## Assumptions

1. **0005_01 is applied before this slice.** `skills/ptp-run-at-model/SKILL.md` exists and the
   `archive`/`archive-force`/`master` migrations + the README `ptp-run-at-model` row are in place.
   `deploy.md`/`merge-to-master.md` still reference `ptp-model-effort-check` (0005_01 explicitly left
   them for this slice). Tasks are written to be robust if applied out of order (they assert the
   end-state, not a diff from a specific base).
2. **Version number.** This slice bumps the patch version. 0005_01 bumps to `0.1.9`, so this slice
   targets `0.1.10` — but the exact number depends on merge order. The apply step bumps from whatever
   is current (current tree is `0.1.8`; if 0005_01 has not merged, apply still bumps to the next
   patch above current and the reviewer reconciles).
3. **`ptp-deploy` is invoked the same way by all three commands** — only the start-phase/mode args
   and the wrapping differ. The inline-fix degradation is a property of `ptp-deploy` itself (keyed on
   "am I running inside a run-at-model subagent"), so it applies uniformly to all three.
4. **`deploy-pr-approved` is wrapped for parity** even though it never called
   `ptp-model-effort-check`. Determinism of the resume path is worth the consistency; the approval
   precondition (an approval is now present) is re-checked by `ptp-deploy` inside the subagent.

## Chosen design (summary)

Wrap all three deploy-trio commands with `ptp-run-at-model` at `sonnet.medium`:

- **`deploy.md`**: outer session runs the cheap guaranteed-abort checks (not on master/main; `gh`
  authenticated) → invoke `ptp-run-at-model` target `sonnet.medium`, work = `ptp-deploy` start
  phase `commit`, mode `deploy`. The subagent returns `needs-human-action` (follow-up
  `/ptp:deploy-pr-approved`) on a required-but-unmet approval; the outer session surfaces it.
- **`deploy-pr-approved.md`**: same outer cheap checks → `ptp-run-at-model` `sonnet.medium`, work =
  `ptp-deploy` start phase `merge`, mode `deploy`. If the approval is *still* missing the subagent
  returns `needs-human-action` (get it approved, then re-run `/ptp:deploy-pr-approved`).
- **`merge-to-master.md`**: outer cheap checks → `ptp-run-at-model` `sonnet.medium`, work =
  `ptp-deploy` start phase `commit`, mode `merge-only`. Required-but-unmet approval →
  `needs-human-action` with follow-up "re-run `/ptp:merge-to-master`".
- **`ptp-deploy/SKILL.md`**: steps 4 and 8 degrade gracefully — inline fix (never a nested Agent
  spawn) when running inside a run-at-model subagent; step 5 emits the `needs-human-action` terminal
  payload (reason + PR URL + per-mode follow-up) instead of a bare STOP, so the wrapping skill can
  relay it. Git branch-cutting in steps 4/8 is unchanged.
- Delete `skills/ptp-model-effort-check/SKILL.md`; verify zero references remain.
- Deploy spec delta: MODIFY the approval requirement to specify the `needs-human-action` relay; ADD a
  requirement that the deploy trio runs at `sonnet.medium` via `ptp-run-at-model`; ADD a requirement
  that the inner fix work runs inline (no nested subagent) when wrapped.
- Bump `plugin.json` + `marketplace.json` to `0.1.10`.

## Risks

- **R1 — nested-spawn regression.** If the `ptp-deploy` step 4/8 edit is too weak, a wrapped run
  could still attempt a nested Agent spawn on a hard conflict. Mitigation: make the inline-fix the
  default and state the no-nested-spawn rule as a hard rule in `ptp-deploy`. Flag for the
  orchestrator: this is the one place that needs a real design decision baked into the skill text.
- **R2 — relay fidelity.** A `needs-human-action` that the outer session downgrades to "done" would
  silently strand a deploy at an unmerged PR. Mitigation: spec scenario + hard rule that the outer
  session surfaces the follow-up command verbatim; `ptp-run-at-model` already forbids swallowing it.
- **R3 — version drift if applied out of order.** Mitigation: apply bumps from current, documented in
  assumptions.
- **R4 — `merge-to-master` has no deploy phase**, so the nested-spawn concern there is only the
  step-4 PR-stage fix loop, not step 8. The inline-fix edit covers both; no extra handling needed.

## Success criteria

- All three commands invoke `ptp-run-at-model` at `sonnet.medium` and none references
  `ptp-model-effort-check`.
- `ptp-deploy` documents the inline-fix degradation (no nested subagent inside a run-at-model
  subagent) and the `needs-human-action` approval relay with per-mode follow-up commands.
- `skills/ptp-model-effort-check/` is gone; grep finds zero references anywhere.
- Deploy spec delta validates; `npx -y openspec validate 0005_02_deploy-trio-run-at-model --strict`
  passes.
- Both manifests read the bumped version.
