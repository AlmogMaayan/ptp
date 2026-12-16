# Design — 0009_02_archive-and-deploy-command

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement the tasks in
> `tasks.md` task-by-task.

**Goal:** Add a `/ptp:archive-and-deploy` command + a `ptp-archive-and-deploy` orchestration skill
that archives every resolved change (through the existing, unweakened archive gates, in story order)
and then deploys the current feature branch **exactly once**, but only if **every** archive succeeded.

**Architecture:** A thin command (`commands/archive-and-deploy.md`) that defers to a two-phase
orchestration skill (`skills/ptp-archive-and-deploy/SKILL.md`), mirroring `/ptp:full` →
`skills/ptp-full/SKILL.md`. The skill chains **Phase A (archive each resolved change)** → an
**archive-convergence gate** → **Phase B (single deploy)**, reusing the existing `/ptp:archive` flow
(`commands/archive.md`) and `ptp-deploy` skill (`skills/ptp-deploy/SKILL.md`) verbatim. A one-line §5
edit to `skills/ptp-change-selector/SKILL.md` registers the command as a set-capable consumer. No
source other than these three files is touched, and all three are edited only in apply, not in this
planning slice.

## Two-phase state machine

```
RESOLVE selector  (skills/ptp-change-selector/SKILL.md §2/§3)
   epic:all | epic:XXXX | bare id | story:NN | empty→archive's openspec-list disambiguation
        │  (use the RESOLVED id(s), never the raw selector string — §3 output rule)
        ▼
OUTER ABORT-PRECONDITIONS  (outer session, before ANY spawn — a guaranteed abort never spawns)
   ├── HEAD != master/main   (git rev-parse --abbrev-ref HEAD)  else STOP   (deploy exemption)
   ├── gh authenticated      (gh auth status)                   else STOP
   └── selector resolves     (empty → archive's default disambiguation; NO silent archive-all)
        │
        ▼
PHASE A — ARCHIVE each resolved change in (epic, story) ascending order:
   for change c in resolved-set:                                ← one blocking subagent per change
      OUTER session (interactive, BEFORE the spawn — subagent is non-interactive):
         · resolve c's id · branch guard SKIPPED (deploy exemption) · inspect gates to build payload
         · review-clean confirmation     (ptp-archive step 4)   → if user does NOT confirm: STOP whole
         · confirm-action confirmation   (ptp-archive step 5)      command before THIS change's archive
                                                                   spawn, name the blocker (no deploy)
      ptp-run-at-model @ sonnet.medium → ONE foreground sonnet subagent:
         · re-enforce tasks-complete + validation as HARD refusals
         · openspec archive <c> --yes  (move folder + sync specs + validate)
      relay c's terminal state:
         completed → continue to next change
         refused   → RECORD c as the blocking change, STOP whole command   ← no deploy
        │  (every change reached completed)
        ▼
ARCHIVE-CONVERGENCE GATE:  enter Phase B ONLY if all archives == completed
        │
        ▼
PHASE B — DEPLOY exactly once on the CURRENT branch  (deploy operates on the branch, not per change):
   ptp-run-at-model @ sonnet.medium → run ptp-deploy (start phase commit, mode deploy)
      · deploy runs INLINE at one nesting level (wrapped ptp-deploy resolves fix loops inline, no nested spawn)
      · relay terminal state:
           completed          → ship summary (PR merged, branch deleted, deploy conclusion, clean base)
           refused            → gate/precondition reason (NOT success)
           needs-human-action → reason + PR URL + /ptp:deploy-pr-approved   (never self-approve)
        │
        ▼
REPORT  (ship summary | blocking-change STOP | needs-human-action follow-up)
```

## Component map

```
commands/archive-and-deploy.md                     (thin command — mirrors commands/full.md)
  frontmatter: description + argument-hint (<change-selector> …)
  ## Inputs            → $ARGUMENTS resolved via ptp-change-selector (Role B set-capable consumer)
  ## Branch safety — special case → deploy exemption (refuses on master/main, does NOT cut a branch)
  ## Steps             → defer to the ptp-archive-and-deploy skill; relay terminal state; STOP
  ## Hard rules

skills/ptp-archive-and-deploy/SKILL.md             (orchestration — mirrors skills/ptp-full/SKILL.md)
  ## Purpose           → two phases + archive-convergence gate + glue; reuse archive & deploy as-is
  ## Inputs            → the selector
  ## Outer preconditions (once, up front)
  ## Phase A — archive (the /ptp:archive flow), per resolved change in story order
  ## Archive-convergence gate
  ## Phase B — deploy (the ptp-deploy flow), exactly once, only on convergence
  ## Terminal report
  ## Hard rules        (incl. branch-guard exemption, nesting caveat, never-self-approve)

skills/ptp-change-selector/SKILL.md §5             (one-line edit)
  Role B set-capable consumers list → ADD `archive-and-deploy`
```

## Ordering and side-effect ordering

Phase A **must** precede Phase B, and within Phase A changes are archived in `(epic, story)` ascending
order (`ptp-change-selector` §3 ordering). The ordering is load-bearing for **side effects**:

- The deploy in Phase B squash-merges the **current feature branch**. The archive moves (change folder
  relocations into `openspec/changes/archive/` + spec rewrites into `openspec/specs/`) must already be
  committed-into-the-branch state *before* the deploy commits/pushes/merges — otherwise the shipped
  branch would not contain the archive result. Hence archive-then-deploy, never the reverse.
- Within Phase A, each change is a **separate** blocking `ptp-run-at-model` invocation in sequence —
  never a parallel fan-out (`ptp-run-at-model` hard rule: one foreground subagent per invocation; a
  multi-item selector invokes it once per item in sequence). The branch guard is a no-op after the
  first change (HEAD is already on the feature branch).

## Outer-session interactive confirmations

Per `ptp-run-at-model`, the Agent-tool subagent is **non-interactive** — it cannot pause to ask the
user. So everything interactive stays in the **outer** session **before** each archive spawn, exactly
as `/ptp:archive` already prescribes (steps 1–5 outer; only step 6, the non-interactive archive, runs
in the subagent):

- **review-clean confirmation** (archive step 4) — confirm `/ptp:review <c>` ran with no unresolved
  Critical/High findings.
- **confirm-action confirmation** (archive step 5) — show what will move and whether `--skip-specs`
  applies.

These are performed per change, in the outer session, before that change's archive subagent spawns.
The orchestration skill does **not** invent new confirmations; it drives `/ptp:archive`'s existing
ones. The deploy phase's confirmations (none beyond the outer abort-preconditions) follow
`/ptp:deploy`.

## Archive-convergence gate

Deploy runs **only if every** resolved change reached the `completed` terminal state from its archive
subagent. A change fails to converge in either of two ways, and **both** STOP the whole command before
Phase B (no partial deploy): (a) the **outer** review-clean or confirm-action confirmation is **not
given** — the command STOPs before that change's archive subagent is even spawned; or (b) the archive
subagent returns `refused` (its re-enforced gate finding unchecked tasks or failing `openspec
validate`). The first such failure **STOPs the whole command before Phase B**, and the terminal report
names the blocking change and the gate/confirmation it failed. There is **no** partial deploy after a
failed archive. This mirrors `/ptp:full`'s plan-convergence gate blocking the run phase
— the gate is the whole reason the command exists.

## Deploy nesting / inline caveat

`ptp-deploy` has PR-stage and deploy-stage bounded fix loops, and **nesting is one level only**
(`ptp-run-at-model` *Nesting caveat*). Only an *unwrapped* outer-session `ptp-deploy` invocation may
optionally delegate a fix to a subagent; wrapped in a `ptp-run-at-model` subagent — always the case
here — it resolves both fix loops **inline** and never spawns a nested fix subagent. Therefore the
deploy phase runs
at **one** nesting level: the orchestration skill invokes the deploy through a single
`ptp-run-at-model` spawn whose `ptp-deploy` work resolves its fix loops **inline** (no second nested
spawn), exactly as `/ptp:deploy` does — `ptp-deploy`'s methodology already resolves both fix loops
inline inside the subagent. The orchestration skill itself runs in the **outer** session and adds **no**
extra nesting level around either phase; Phase A is one blocking subagent per change, Phase B is one
blocking subagent total.

## Branch-guard exemption posture

Because the command ends in a deploy that commits/pushes/merges, it follows `/ptp:deploy`'s posture —
**not** the branch-cutting commands':

- It operates on the **current feature branch** and **refuses on `master`/`main`** (nothing to deploy
  from the base branch) — checked as an outer abort-precondition before any archive.
- It does **not** cut a branch — the documented `ptp-branch-guard` **deploy exemption**. The archive
  phase **does write** (moves folders, rewrites specs), but it writes on the **already-cut** feature
  branch; there is no branch to cut here and cutting one would break the deploy (which needs the
  existing branch). The exemption lives in `ptp-branch-guard` as the single source of truth — this
  command/skill references it, does not restate it. `ptp-run-at-model` defers the guard run/skip
  decision to `ptp-branch-guard`, so for this command the outer branch-guard step is intentionally
  skipped (matching `/ptp:deploy`).

## Files

- **Create (in apply, not this slice):** `commands/archive-and-deploy.md`,
  `skills/ptp-archive-and-deploy/SKILL.md`.
- **Modify (in apply, not this slice):** `skills/ptp-change-selector/SKILL.md` §5 — add
  `archive-and-deploy` to the Role B set-capable-consumers list.

## Test plan

These are documentation (markdown) artifacts — there is no executable test suite. Verification is by
contract review of the (planned) files against the spec delta plus an OpenSpec validation:

- Confirm `commands/archive-and-deploy.md` is thin, defers to the `ptp-archive-and-deploy` skill,
  declares the selector input (Role B), and carries the deploy-exemption branch-safety special case.
- Confirm `skills/ptp-archive-and-deploy/SKILL.md` specifies the two phases, the archive-convergence
  gate (deploy only if all archived; first refusal STOPs and names the blocker), the single deploy at
  the end, the outer-session interactive confirmations, the deploy nesting/inline caveat, the
  branch-guard exemption, and the never-self-approve posture — and reuses `/ptp:archive` and
  `ptp-deploy` rather than restating their methodology.
- Confirm `skills/ptp-change-selector/SKILL.md` §5 Role B list now includes `archive-and-deploy`.
- `npx -y openspec validate 0009_02_archive-and-deploy-command --strict` passes.

## Rollback

Purely additive and docs-only. Rollback = delete the two new files and revert the one-line §5 edit. No
data or state migration.
