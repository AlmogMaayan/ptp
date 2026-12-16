# Design — 0005_02 deploy trio run-at-model

## Component overview

Three command edits, one skill edit, one skill deletion, one spec delta, version bump.

```
commands/deploy.md                    (edit)   — step 1: model-effort-check → run-at-model @ sonnet.medium; approval relay
commands/deploy-pr-approved.md        (edit)   — wrap @ sonnet.medium for parity; still-missing-approval relay
commands/merge-to-master.md           (edit)   — step 1: model-effort-check → run-at-model @ sonnet.medium; merge-only relay
skills/ptp-deploy/SKILL.md            (edit)   — steps 4/8 inline-fix degradation; step 5 needs-human-action payload
skills/ptp-model-effort-check/SKILL.md (DELETE)
openspec/specs/deploy/spec.md         (delta via specs/deploy/spec.md) — 3 MODIFIED + 2 ADDED requirements
README.md                             (verify) — no ptp-model-effort-check reference to remove
.claude-plugin/plugin.json            (edit)   — version 0.1.10
.claude-plugin/marketplace.json       (edit)   — version 0.1.10
```

This slice **consumes** `skills/ptp-run-at-model/SKILL.md` (built by 0005_01) and **does not** edit
it. The run-at-model contract (outer preconditions + branch guard first → one foreground subagent at
the target model → effort as prompt directive → relay terminal state) is taken as given.

## Data flow — the wrapped command

Each deploy-trio command, after this slice, has this shape (using `/ptp:deploy` as the worked
example; the other two differ only in start-phase/mode and the follow-up command):

```
/ptp:deploy (outer session)
  1. Outer abort-preconditions (cheap, guaranteed-abort):
       - git rev-parse --abbrev-ref HEAD  → if master/main, STOP (nothing to deploy). No subagent.
       - gh auth status                   → if missing/logged-out, STOP with guidance. No subagent.
     (Branch-guard branch-CUT does NOT apply: the deploy trio is a documented guard exemption and
      never cuts a branch. So there is no ptp-branch-prep workflow in the outer session — only these
      abort checks. This is why the deploy trio's outer step is lighter than archive's.)
  2. Invoke ptp-run-at-model:
       target = sonnet.medium
       work   = "run the ptp-deploy skill, start phase `commit`, mode `deploy`"
     → run-at-model spawns ONE foreground subagent at sonnet, injects the `medium` effort directive,
       and tells the subagent to run ptp-deploy and return a structured terminal result.
  3. Subagent runs ptp-deploy end to end:
       - re-runs the full precondition block (defense in depth; idempotent)
       - commit → push → PR → bounded PR-stage fix loop (INLINE fixes — no nested subagent)
       - approval gate (step 5):
           reviewDecision APPROVED/empty/null → merge → deploy → deploy-fix (INLINE) → land → `completed`
           reviewDecision REVIEW_REQUIRED/CHANGES_REQUESTED → `needs-human-action`
             { reason: "PR requires an approving review (you cannot approve your own PR)",
               data:   <PR URL>,
               followUp: "/ptp:deploy-pr-approved" }
       - any bounded-loop exhaustion or hard precondition failure → `refused` (with reason)
  4. Outer session relays the terminal result VERBATIM:
       completed           → print the ship summary
       refused             → print the gate/precondition reason (NOT success)
       needs-human-action  → print reason + PR URL + the exact follow-up command
```

### Per-command differences

| Command | Outer abort-checks | Work passed to run-at-model | Approval `needs-human-action` follow-up |
|---|---|---|---|
| `/ptp:deploy` | not-master + gh-auth | ptp-deploy, start `commit`, mode `deploy` | `/ptp:deploy-pr-approved` |
| `/ptp:deploy-pr-approved` | not-master + gh-auth | ptp-deploy, start `merge`, mode `deploy` | (still missing) get a collaborator to approve, then re-run `/ptp:deploy-pr-approved` |
| `/ptp:merge-to-master` | not-master + gh-auth | ptp-deploy, start `commit`, mode `merge-only` | re-run `/ptp:merge-to-master` |

All three pin `sonnet.medium`. The effort directive injected is the `medium` one
("apply normal care; verify each task before moving on"), per `ptp-run-at-model`'s effort table.

## The two deploy-specific wirings

### Approval relay (ptp-deploy step 5)

Today step 5 is a bare **STOP** with printed guidance. After this slice it must additionally emit the
`needs-human-action` terminal payload so the wrapping `ptp-run-at-model` subagent can return it and
the outer session can surface the follow-up command. The payload's `followUp` is **mode-dependent**:
`deploy` mode → `/ptp:deploy-pr-approved`; `merge-only` mode → re-run `/ptp:merge-to-master`. (Step 6's
"merge failed because approval required" fallback emits the same payload.) For an unwrapped
outer-session run, the same STOP-with-guidance text remains valid — the payload is the
machine-readable form of the same human guidance, so the two views are consistent.

`/ptp:deploy-pr-approved`'s own precondition (an open PR with the required approval now present) is
re-checked inside the subagent; if the approval is *still* missing, the subagent returns
`needs-human-action` with follow-up "get a different collaborator to approve, then re-run
`/ptp:deploy-pr-approved`" — not a `refused`, because it is still resumable by a human action.

### Inline-fix degradation (ptp-deploy steps 4 & 8) — the nesting resolution

The core nesting fact: `ptp-run-at-model` spawns the wrapping subagent; one-level nesting means that
subagent **cannot spawn a nested subagent**. `ptp-deploy` steps 4 and 8 currently say "delegate
substantial resolution/fixes to a fix subagent via the Agent tool" — which would be that forbidden
nested spawn.

Resolution (graceful degradation keyed on execution context):

- **When `ptp-deploy` runs inside a run-at-model subagent** (the case for all three wrapped commands):
  resolve the conflict/CI/deploy fix **inline** using the subagent's own Bash/Edit tools. **Never**
  spawn a nested fix subagent.
- **When `ptp-deploy` runs directly in an outer session** (legacy/direct skill invocation): it MAY
  still optionally delegate a substantial fix to a fix subagent, as before.
- **Git is always fine.** Cutting `ptp/deploy-fix-*` branches, `git fetch`/`git merge origin/<base>`,
  committing, and pushing are git operations, not Agent/Workflow spawns — they work identically inside
  a subagent. The "never commit a fix to the base branch directly; use a `ptp/deploy-fix-*` PR
  mini-flow" invariant is **unchanged**.

This makes the inline path the default for the wrapped commands and removes the only nested-spawn
hazard. The cost — a large fix runs inline at sonnet.medium rather than in a dedicated fix subagent —
is the same soft-quality tradeoff `ptp-run-at-model` already accepts for the wrapped work.

The edit is expressed both at the step bodies (steps 4 and 8) and as a new **hard rule** in
`ptp-deploy`: *"When running inside a run-at-model subagent, resolve all fixes inline and never spawn
a nested fix subagent; only an unwrapped outer-session invocation may optionally delegate to a fix
subagent."*

## Deletion of ptp-model-effort-check

Order matters: edit the three commands to remove their `ptp-model-effort-check` invocation **first**,
then delete `skills/ptp-model-effort-check/SKILL.md` and its directory, then grep the whole repo to
prove zero references remain (excluding this change's own brainstorm/proposal/design, which mention
the name descriptively, and any archived changes under `openspec/changes/archive/`). 0005_01 already
removed the `archive`/`archive-force`/`master` references, so after this slice the consumer count is
zero.

**README finding:** `grep -rni "model-effort\|effort-check"` over `README.md` returns nothing — the
Skills table never had a `ptp-model-effort-check` row, and no prose mentions it. So "remove the README
reference" reduces to a verifying grep; there is no README edit. (The `ptp-run-at-model` Skills-table
row is added by 0005_01 and is untouched here.)

## Version bump

Bump `.claude-plugin/plugin.json` `version` and `.claude-plugin/marketplace.json` `version` (the
nested `plugins[].version`) to `0.1.10`. The exact number is **merge-order dependent**: 0005_01 bumps
to `0.1.9`; if 0005_01 has merged before this slice's apply, current is `0.1.9` → `0.1.10`. If not,
current is `0.1.8` and the apply step bumps to the next patch above whatever is current, and the
reviewer reconciles. Tasks instruct the implementer to bump *from current*, not to hardcode the diff.

## Spec delta strategy

Against `openspec/specs/deploy/spec.md` (existing requirement headers must match exactly for
MODIFIED):

- **MODIFIED `### Requirement: Approval is detected, never self-approved or admin-bypassed`** — keep
  the detection/never-self-approve/never-admin contract, and add that the required-but-unmet approval
  is surfaced as a `needs-human-action` terminal state (reason + PR URL + the exact follow-up command)
  through the wrapping run-at-model subagent, including the merge-only follow-up variant. Carry forward
  the existing scenarios and add a scenario for the relayed follow-up.
- **MODIFIED `### Requirement: Bounded autonomous fix loops`** — keep the per-loop `maxFixRounds`
  bound and the STOP-on-exhaustion / never-merge-over-red contract, but qualify the existing
  PR-stage scenario's "delegating substantial fixes to a subagent" so it reads inline-when-wrapped
  (the deploy-trio default) and delegation-only-when-unwrapped. Without this, the merged spec would
  contain an unqualified "delegate to a subagent" scenario contradicting the new inline-only-when-
  wrapped ADDED requirement for what is now the default execution path.
- **MODIFIED `### Requirement: Approved continuation command`** — keep the re-enter-at-merge /
  re-verify-PR-exists-and-approved contract, but update its "Required approval still missing"
  scenario so a still-missing approval is surfaced as `needs-human-action` (PR URL + the re-run
  follow-up) rather than a plain STOP. Without this, the merged spec would describe the same
  still-missing-approval event as a plain STOP in one requirement and a `needs-human-action` relay
  in the MODIFIED "Approval is detected…" requirement.
- **ADDED `### Requirement: Deploy trio runs at a deterministic model via run-at-model`** — the three
  commands run their work via `ptp-run-at-model` at `sonnet.medium`, replacing `ptp-model-effort-check`,
  which is removed; the cheap guaranteed-abort checks run in the outer session before the subagent is
  spawned.
- **ADDED `### Requirement: Fix loops run inline inside the run-at-model subagent`** — when `ptp-deploy`
  runs inside a run-at-model subagent, the PR-stage and deploy-stage fix loops resolve inline and never
  spawn a nested subagent, while still cutting `ptp/deploy-fix-*` branches via git and never committing
  fixes to the base branch directly.

## Test / verification plan

Plugin markdown change — no executable unit tests. Verification is structural (final task in
`tasks.md`):

- `commands/deploy.md`, `commands/deploy-pr-approved.md`, `commands/merge-to-master.md` each contain
  `ptp-run-at-model` and `sonnet.medium`, and none contains `ptp-model-effort-check`.
- `deploy.md` + `merge-to-master.md` mention `needs-human-action` (or the relayed follow-up wording)
  with the correct per-command follow-up; `deploy-pr-approved.md` mentions the still-missing-approval
  relay.
- `skills/ptp-deploy/SKILL.md` contains the inline-fix / no-nested-subagent rule and the step-5
  `needs-human-action` payload.
- `skills/ptp-model-effort-check/` does not exist; `grep -rn "ptp-model-effort-check"` (excluding this
  change's own docs and `openspec/changes/archive/`) returns nothing.
- Both manifests read the bumped version.
- `npx -y openspec validate 0005_02_deploy-trio-run-at-model --strict` passes.

## Rollback

Revert the slice's commit: restore the three command files and `skills/ptp-deploy/SKILL.md`, restore
`skills/ptp-model-effort-check/SKILL.md`, revert the manifests, and drop the spec delta. No data
migration, no runtime state — pure plugin text.
