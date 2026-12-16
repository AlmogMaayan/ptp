# Brainstorm — 0009_02_archive-and-deploy-command

> Autonomous brainstorm (invoked from `/ptp:plan`). No clarifying questions were asked;
> ambiguities are resolved with documented assumptions in *Assumptions* below.

## Context

ptp has, today, two terminal-ish steps that a user runs separately at the end of a change's
lifecycle:

1. `/ptp:archive <selector>` — enforces the archive gates (tasks-complete, validation-passes,
   review-clean confirmation, confirm-action), then archives each resolved change via the OpenSpec
   CLI at `sonnet.medium` through `ptp-run-at-model`. Set-capable: `epic:XXXX` archives each change
   in story order, one blocking subagent per change.
2. `/ptp:deploy` — commits/pushes/PRs/squash-merges the **current feature branch**, runs the deploy
   CI/CD action, fixes failures within a bounded budget, and lands on a clean `master`. Operates on
   the branch (not per-change), refuses on `master`/`main`, is a documented `ptp-branch-guard`
   exemption (it never cuts a branch), and runs at `sonnet.medium` via `ptp-run-at-model`.

The common end-of-epic ritual is "archive everything that's done, then ship the branch." Doing it by
hand is two commands and an easy-to-forget ordering constraint (archive **before** deploy, because
the deploy squash-merges the branch that still contains the just-archived spec moves). This slice
adds a single `/ptp:archive-and-deploy` command that chains those two phases with a hard
**archive-convergence gate** between them: deploy runs **only if every** resolved change archived
successfully.

The established house pattern for a "thin command → orchestration skill chaining two phases with a
convergence gate between them" is `/ptp:full` → `skills/ptp-full/SKILL.md` (plan phase →
plan-convergence gate → run phase). `/ptp:archive-and-deploy` mirrors that shape exactly: archive
phase → archive-convergence gate → deploy phase. The command is thin (defers to the skill); the
skill owns the two phases, the gate, and the glue.

This slice depends on `0009_01_epic-all-selector`, which adds the `epic:all` selector form to the
shared `ptp-change-selector` grammar — `/ptp:archive-and-deploy` consumes `epic:all` along with
`epic:XXXX`, a bare id, and `story:NN`.

## Goals

- A single `/ptp:archive-and-deploy <selector>` command archives every resolved change (through the
  **existing, unweakened** archive gates, in story order) and then deploys the current feature branch
  **exactly once** — but only if **all** archives succeeded.
- The command is a thin command that defers to a new `ptp-archive-and-deploy` orchestration skill,
  mirroring `/ptp:full`'s shape.
- The selector resolves via `ptp-change-selector` (consuming `epic:all`, `epic:XXXX`, a bare id, or
  `story:NN`); the command registers as a **set-capable consumer** in §5 of
  `skills/ptp-change-selector/SKILL.md`.
- An **archive-convergence gate**: any archive gate-refusal STOPs the whole command **before** deploy
  and names the change that blocked. No partial deploy after a failed archive.
- Branch-guard posture matches `/ptp:deploy`: operates on the current feature branch, refuses on
  `master`/`main`, does **not** cut a branch (deploy exemption), per the `ptp-branch-guard` single
  source of truth.
- Never self-approves a PR — defers to `ptp-deploy`'s existing posture (a required-approval state
  surfaces as `needs-human-action` with the `/ptp:deploy-pr-approved` follow-up).

## Non-goals

- README / discoverability wiring and any other registration beyond the §5 set-capable-consumer
  entry — that is slice `0009_03_readme-and-registration` (explicit Non-goal here).
- Adding the `epic:all` selector grammar itself — that is slice `0009_01_epic-all-selector` (a
  dependency, not part of this slice).
- Weakening, reordering, or adding archive gates; changing `ptp-archive`'s or `ptp-deploy`'s internal
  methodology. This slice **reuses** both as-is.
- A per-change deploy, a "deploy then archive" ordering, or any auto-approve / `--admin` bypass.
- A force/gate-bypass variant (that role belongs to `/ptp:archive-force`, out of scope here).

## Assumptions (autonomous-mode, documented inline)

1. **Archive reuses `/ptp:archive`'s methodology verbatim**, including its `ptp-run-at-model` spawn at
   `sonnet.medium`, its outer-session interactive confirmations (review-clean, confirm-action), and
   its hard gates re-enforced inside each per-change subagent. The new skill does not re-implement
   archiving; it drives the archive flow per resolved change.
2. **Deploy reuses `ptp-deploy` verbatim** at `sonnet.medium` via `ptp-run-at-model`, including the
   never-self-approve / `needs-human-action` posture and the bounded fix loops. The new skill does
   not re-implement deploy.
3. **Deploy runs exactly once**, at the end, on the current branch — because deploy operates on the
   branch, not per change. Even when the selector resolves to many changes, there is one deploy.
4. **Empty selector defers to archive's existing empty default / disambiguation** (`openspec list`
   ambiguity prompt). The command does **not** silently archive everything on empty, and does **not**
   auto-substitute `epic:all`. (If the user wants "everything", they pass `epic:all` explicitly.)
5. **The interactive confirmations stay in the OUTER session before any spawn** (per
   `ptp-run-at-model`): the Agent-tool subagent is non-interactive. The skill performs each change's
   review-clean and confirm-action confirmations outer, then spawns the non-interactive archive
   subagent — exactly as `/ptp:archive` already does.
6. **The deploy must run inline at one nesting level.** `ptp-deploy` may itself spawn a fix subagent;
   nesting is one level only. So the orchestration skill must **not** wrap the deploy phase inside a
   second subagent spawn of its own — it invokes the deploy at the same nesting boundary
   `/ptp:deploy` uses (one `ptp-run-at-model` spawn whose `ptp-deploy` work resolves fix loops
   inline), per the `ptp-run-at-model` *Nesting caveat*.
7. **Story order = `(epic, story)` ascending**, per `ptp-change-selector` §3 resolution ordering.
8. **No new config block** — deploy behavior stays tuned by the existing `deploy.*` config.

## Alternatives considered

- **Thin command → new `ptp-archive-and-deploy` orchestration skill chaining the two existing flows,
  with an archive-convergence gate (CHOSEN).** Mirrors the proven `/ptp:full` shape (two phases + a
  convergence gate + glue). Maximal reuse: archive phase drives the existing `/ptp:archive` gate +
  `ptp-run-at-model` methodology per change; deploy phase reuses `ptp-deploy` once on the branch. The
  gate is the whole reason the command exists — it guarantees no partial deploy after a failed
  archive. Low blast radius (two new files + one §5 registration line). Inherits every existing gate,
  the never-self-approve posture, and the branch-guard exemption for free.

- **A flag on `/ptp:deploy` (e.g. `/ptp:deploy --archive epic:XXXX`) (REJECTED).** Overloads the
  deploy command with a selector and a whole second phase, blurring its "operates on the branch, no
  selector" contract and its argument-hint. It would force the archive gates' interactive
  confirmations into the deploy command's pre-spawn step, muddying two distinct responsibilities. A
  dedicated command with its own orchestration skill is cleaner and matches the `/ptp:full`
  precedent.

- **A `workflows/` JS workflow (like `ptp-full-run.js`) looping archive-then-deploy (REJECTED).**
  Over-engineered (YAGNI). Workflows exist for sequenced multi-agent apply/review fan-outs where a
  single linear command cannot keep state. Here the orchestration is a single linear chain
  (resolve → per-change archive → gate → one deploy) with interactive confirmations that must stay in
  the **outer** session — a JS workflow agent is non-interactive and could not perform the
  review-clean / confirm-action prompts. A markdown orchestration skill in the outer session is the
  correct altitude.

- **Best-effort archive then deploy the changes that did archive (REJECTED).** Violates the explicit
  design point: any archive refusal must STOP before deploy. A partial deploy after a failed archive
  could ship a branch whose spec state is inconsistent (some changes archived, some not). The gate is
  all-or-nothing on archive.

## Design

A two-phase linear state machine owned by the new `ptp-archive-and-deploy` skill, fronted by a thin
`/ptp:archive-and-deploy` command.

### State machine

```
resolve selector (ptp-change-selector: epic:all | epic:XXXX | bare id | story:NN | empty→archive default)
        │
        ▼
outer abort-preconditions (outer session, before any spawn):
   - HEAD is not master/main      → else STOP (nothing to deploy; deploy exemption)
   - gh authenticated             → else STOP (deploy needs it)
   - selector resolves            → empty defers to archive's openspec-list disambiguation (no silent all)
        │
        ▼
PHASE A — archive each resolved change in story order:
   for each change c in (epic, story) ascending:
       outer-session interactive confirmations for c (review-clean, confirm-action)  ← stay OUTER
       spawn ONE foreground archive subagent for c via ptp-run-at-model @ sonnet.medium
         (re-enforces tasks-complete + validation hard gates inside the subagent)
       if c archived → continue
       if c refused  → record blocking change, STOP the whole command (no deploy)   ← convergence gate
        │  (all changes archived)
        ▼
ARCHIVE-CONVERGENCE GATE: enter deploy ONLY if every resolved change archived successfully
        │
        ▼
PHASE B — deploy EXACTLY ONCE on the current branch:
   reuse ptp-deploy via ptp-run-at-model @ sonnet.medium (start phase commit, mode deploy)
   deploy runs inline at one nesting level (ptp-deploy may spawn a fix subagent)
   relay terminal state: completed | refused | needs-human-action (/ptp:deploy-pr-approved)
        │
        ▼
report (ship summary, or the blocking-change STOP, or needs-human-action follow-up)
```

### Phase A — archive (reuse `/ptp:archive`)

The archive phase drives the existing `/ptp:archive` flow per resolved change, in story order,
**without weakening any gate**. Per change, exactly as `/ptp:archive` already prescribes:

- The outer session resolves the id, runs the (no-op) branch guard, **inspects** the gates to build
  the confirmation payload, and performs the two **interactive** confirmations (review-clean,
  confirm-action) — these stay in the **outer** session because the subagent is non-interactive
  (`ptp-run-at-model` rule).
- Then one foreground `sonnet` subagent (medium directive) runs the **non-interactive** archive
  operation and **re-enforces** tasks-complete + validation as hard refusals.
- One blocking `ptp-run-at-model` invocation **per change in sequence** — never a parallel fan-out.

### Archive-convergence gate

Deploy runs **only if every** resolved change archived (`completed`). The first archive that returns
a `refused` terminal state STOPs the whole command **before** the deploy phase and the report names
the blocking change (and which gate it failed). There is **no** partial deploy after a failed
archive — this is the whole reason the command exists, mirroring `/ptp:full`'s plan-convergence gate
blocking the run phase.

### Phase B — deploy (reuse `ptp-deploy`, exactly once)

After full archive convergence, the deploy runs **exactly once** on the current feature branch
(deploy operates on the branch, not per change), reusing `ptp-deploy` at `sonnet.medium` via
`ptp-run-at-model` — start phase `commit`, mode `deploy`. The terminal state is relayed verbatim in
meaning:

- `completed` → ship summary (PR merged, branch deleted, deploy conclusion, clean base branch).
- `refused` → the gate/precondition reason (e.g. a fix-loop budget exhausted) — never as success.
- `needs-human-action` → the repo *required* an approving review; surface reason + PR URL + the exact
  follow-up `/ptp:deploy-pr-approved`. Never self-approves, never `--admin`-bypasses.

### Branch-guard posture (deploy exemption)

Because the command ends in a deploy that commits/pushes/merges, it follows `/ptp:deploy`'s posture,
**not** the branch-cutting commands': it operates on the current feature branch, **refuses on
`master`/`main`**, and does **not** cut a branch (the documented `ptp-branch-guard` deploy exemption).
The archive phase **does write** (it moves change folders and rewrites specs), but it writes on the
already-cut feature branch — there is no branch to cut here, and cutting one would be wrong (deploy
needs the existing feature branch). The exemption is documented in `ptp-branch-guard` as the single
source of truth; this command does not restate it.

### Nesting / inline caveat

`ptp-deploy` may spawn a fix subagent, and nesting is one level only. So the deploy phase is run at
**one** nesting level: the orchestration skill invokes the deploy through a single `ptp-run-at-model`
spawn whose `ptp-deploy` work resolves its PR-stage and deploy-stage fix loops **inline** (no second
nested spawn), exactly as `/ptp:deploy` does. The archive phase similarly uses one blocking subagent
per change. The orchestration skill itself runs in the outer session and never adds an extra nesting
level around either phase.

### Files

- **ADD** `commands/archive-and-deploy.md` — the thin command (frontmatter `description` +
  `argument-hint`; `## Inputs`, branch-safety special-case section, `## Steps` deferring to the
  skill, `## Hard rules`).
- **ADD** `skills/ptp-archive-and-deploy/SKILL.md` — the orchestration skill (two phases + the
  archive-convergence gate + glue), mirroring `skills/ptp-full/SKILL.md`'s shape.
- **EDIT** `skills/ptp-change-selector/SKILL.md` §5 — register `archive-and-deploy` as a set-capable
  consumer (Role B).

## Risks & edge cases

- **Wrong ordering (deploy before archive).** Deploy squash-merges the branch; archiving must happen
  first so the spec moves are in the branch being shipped. The state machine fixes archive → gate →
  deploy and never reorders.
- **Partial archive then deploy.** Mitigated by the all-or-nothing archive-convergence gate; the
  first refusal STOPs before deploy and names the blocking change.
- **Interactive confirmation in a non-interactive subagent.** Mitigated by keeping review-clean and
  confirm-action in the **outer** session before each archive spawn (per `ptp-run-at-model`).
- **Nesting overflow.** `ptp-deploy` spawning a fix subagent could be a second nesting level if the
  deploy were itself wrapped in an extra spawn. Mitigated by running deploy at one nesting level
  (inline fix loops), per the `ptp-run-at-model` *Nesting caveat*.
- **Self-approving a PR.** Forbidden by GitHub and by ptp; deferred to `ptp-deploy`'s
  never-self-approve / `needs-human-action` posture — never bypassed here.
- **Empty selector silently deploying everything.** Mitigated: empty defers to archive's existing
  default / `openspec list` disambiguation; no silent archive-all, no auto-`epic:all`.
- **Deploy refuses on `master`/`main`.** The outer abort-precondition STOPs before any archive when
  HEAD is `master`/`main` (running from the base branch is meaningless — there is nothing to deploy).
- **Scope creep into README/registration.** Mitigated by the explicit Non-goal (that is slice
  0009_03).

## Success criteria

- `/ptp:archive-and-deploy` is a thin command deferring to a `ptp-archive-and-deploy` orchestration
  skill, mirroring `/ptp:full`.
- The selector resolves via `ptp-change-selector` and consumes `epic:all`, `epic:XXXX`, a bare id,
  and `story:NN`; `archive-and-deploy` is registered as a set-capable consumer in §5.
- Each resolved change is archived through the existing archive gates (unweakened) in story order,
  with the interactive confirmations in the outer session.
- The archive-convergence gate enters deploy **only if all** archives succeeded; any refusal STOPs
  before deploy and names the blocking change (no partial deploy).
- Deploy runs **exactly once** at the end on the current feature branch, reusing `ptp-deploy`.
- The command refuses on `master`/`main` and does **not** cut a branch (deploy exemption).
- The empty selector defers to archive's existing default (no silent archive-all).
- The command never self-approves a PR — a required approval surfaces as `needs-human-action` with
  `/ptp:deploy-pr-approved`.
- `npx -y openspec validate 0009_02_archive-and-deploy-command --strict` passes.
