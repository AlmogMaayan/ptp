# Design — 0005_03 plan commands run at model

## Component overview

Two command edits plus a spec delta and a version bump. No new skill (the skill exists from
`0005_01`); this slice only *adopts* it.

```
commands/plan.md                       (edit) — wrap steps 2–6 via ptp-run-at-model @ opus.high
commands/plan-multiple.md              (edit) — wrap decompose+per-slice-plan via ptp-run-at-model @ opus.high
openspec/changes/0005_03_.../specs/run-at-model/spec.md  (new via delta) — ADDED requirement
.claude-plugin/plugin.json             (edit) — patch version bump (from current)
.claude-plugin/marketplace.json        (edit) — patch version bump (from current)
```

No README change: the `ptp-run-at-model` Skills-table row was added by `0005_01`.

## Outer-session vs subagent split

The invariant from `0005_01`: a guaranteed abort must never spawn a subagent, and the branch guard
must run in the outer session (a subagent cannot launch the `ptp-branch-prep` Workflow). So each
command keeps a thin outer preamble and wraps the rest.

### `commands/plan.md`

**Outer session keeps:**
- "Branch safety (first step)" — the `ptp-branch-guard` preamble (`commands/plan.md:17-19`). Verbatim,
  unchanged, and it stays *first* exactly as today.
- Step 1 — pick the change id. It is cheap, and stays outer.

**Ordering (unchanged from today's command):** "Branch safety (first step)" remains literally first.
The guard does not eagerly need the id: only *when HEAD is on `master`* does it derive the
feature-branch name, and at that point it reads "the change id you allocate in step 1" lazily
(`commands/plan.md:19`). So the outer preamble is, in order: run the branch guard (which, on `master`,
allocates the step-1 id to name the branch), then step 1's id allocation is settled, then spawn. The
edit does not reorder these two — it only moves steps 2–6 into the subagent. Both must stay outer
because the guard may consume the id and the id is too cheap to wrap.

**Subagent (`ptp-run-at-model` @ `opus.high`) runs:** steps 2–6 — the Superpowers brainstorming +
writing-plans skill invocations, authoring `proposal.md` / `design.md` / `tasks.md` / spec deltas,
`npx -y openspec validate <id> --strict`, `effort.md`, `TLDR.md`, and the final STOP + report.

**Why no other outer precondition:** `plan`'s `## Preconditions` section is *not* a guaranteed abort —
when no brainstorm doc exists, `plan` does **not** stop; it auto-runs brainstorming inline
(`commands/plan.md:32,120`). So brainstorm discovery runs inside the subagent with the rest of the
work. The only outer items are the guard and the id allocation.

### `commands/plan-multiple.md`

**Outer session keeps:**
- "Branch safety (first step)" — the `ptp-branch-guard` preamble run once up front
  (`commands/plan-multiple.md:22-24`). Verbatim, unchanged.
- Epic allocation (cheap; feeds the branch name).
- Step 1's **"implementation already started" STOP** (`commands/plan-multiple.md:36`) — a *guaranteed
  abort*: if the target monolithic change has a checked task or a matching code diff, `plan-multiple`
  STOPs and hands the decision to the user. This MUST run in the outer session, before the spawn, so a
  STOP never wastes a subagent.

**Subagent (`ptp-run-at-model` @ `opus.high`) runs:** the decomposition (autonomous
`superpowers:brainstorming`), the split-or-fall-back decision (step 3), the monolithic-plan deletion
if applicable (step 4), the per-slice `ptp:plan` Skill invocations + cross-reference confirmation
(step 5), and the final STOP + report (step 6).

## Nesting analysis (load-bearing)

When `plan-multiple`'s work runs inside the `opus.high` subagent, two things look like they might
breach the one-level nesting limit. Neither does.

**1. The `ptp-branch-guard` preamble (Workflow).** On `master`, the guard launches the
`ptp-branch-prep` **Workflow**, and a subagent cannot launch a Workflow. This is safe because the
**outer session runs the branch guard before spawning**: by the time the subagent exists, HEAD is
already on the feature branch, so the subagent's guard — and every delegated `/ptp:plan`'s guard — is
a **no-op** and never launches the workflow. This is exactly the `0005_01` contract ("branch is cut
before the subagent runs; the subagent's own branch-guard check is a no-op",
`0005_01/specs/run-at-model/spec.md` "Branch is cut before the subagent runs"). The subagent's
work-description prompt MUST state this so the subagent does not attempt to launch the workflow.

**2. The per-slice `ptp:plan` delegation (Skill, not spawn).** `plan-multiple` invokes `ptp:plan`
once per slice. This is a **Skill invocation, not an Agent/Workflow spawn** — `ptp:plan` runs *inline
in the subagent's own context*, the same way the subagent invokes `superpowers:brainstorming` inline.
A Skill invocation does **not** create a new sub-context and is therefore **not** a second nesting
level. The subagent may run the entire per-slice loop (N × `ptp:plan`) inline.

> APPLY NOTE: do not "fix" the per-slice `ptp:plan` delegation by converting it into an Agent/Workflow
> spawn. It is and must remain an inline Skill call. The only spawn in the whole flow is the single
> `ptp-run-at-model` foreground subagent created by the outer session.

The only thing that would breach the nesting limit is the subagent spawning an *Agent* or *Workflow*.
It does neither: branch-prep is handled by the outer guard, and per-slice planning is an inline Skill
call. So `plan-multiple` wraps cleanly, exactly like the three commands in `0005_01`.

(`/ptp:plan` itself spawns nothing — it only invokes Skills inline — so wrapping it is trivially safe.)

## Data flow (per command)

```
outer session
  ├─ run "Branch safety (first step)"  [ptp-branch-guard; on master, lazily reads the step-1 id to name the branch + may launch ptp-branch-prep Workflow]
  ├─ run cheap outer preconditions     [plan: settle step-1 id allocation; plan-multiple: epic alloc + impl-started STOP]
  │     └─ guaranteed abort? → STOP in outer session, no spawn
  └─ invoke ptp-run-at-model @ opus.high
        └─ ONE foreground Agent-tool subagent (model=opus, prompt carries the "high" effort directive)
              ├─ branch guard here is a no-op (HEAD already on feature branch) — do NOT launch the Workflow
              ├─ do the command's actual work
              │     plan:           steps 2–6 (brainstorm+plans skills, artifacts, validate, effort, TLDR)
              │     plan-multiple:  decompose, split/fallback, delete monolith, N× ptp:plan (INLINE Skill), x-ref
              └─ return terminal result (completed / refused / needs-human-action) + report
        └─ outer session relays the result verbatim in meaning
```

## Spec delta

Add one **ADDED** requirement to the `run-at-model` capability (created by `0005_01`):
*plan and plan-multiple run at `opus.high` via `ptp-run-at-model`.* Scenarios:
1. `/ptp:plan` runs its work in an `opus.high` subagent without prompting to switch the session model.
2. `/ptp:plan-multiple`'s outer branch guard runs before the spawn, so the subagent's guard no-ops.
3. The per-slice `ptp:plan` delegation inside the subagent is an inline Skill invocation, not a
   forbidden nested Agent/Workflow spawn.
4. `/ptp:plan-multiple`'s "implementation already started" STOP aborts in the outer session without
   spawning the subagent (the guaranteed abort never spawns).

ADDED (not MODIFIED) keeps slices independently archivable — we add a new requirement rather than
editing `0005_01`'s requirement text. Same `## ADDED Requirements` / `### Requirement:` /
`#### Scenario:` format as `0005_01/specs/run-at-model/spec.md`.

## Version bump

Bump the patch version in **both** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.
`0005_01` bumps `0.1.8 → 0.1.9`. The exact target for this slice depends on merge order across the
`0005_*` slices, so the apply step bumps **from whatever is current at apply time** by one patch (do
not hardcode `0.1.10`). Both manifests MUST end with the same version.

## Test / verification plan

Documentation/skill change to a Claude Code plugin — no executable unit tests. Verification is
structural (final task in `tasks.md`):
- `commands/plan.md` contains `ptp-run-at-model` and `opus.high`; "Branch safety (first step)" still
  precedes the `ptp-run-at-model` invocation; step 1 (id allocation) is still outer.
- `commands/plan-multiple.md` contains `ptp-run-at-model` and `opus.high`; "Branch safety (first
  step)" + the "implementation already started" STOP are still outer; the doc states the per-slice
  `ptp:plan` delegation is an inline Skill call (not a nested spawn).
- The spec delta file exists with the ADDED requirement + four scenarios.
- Both manifests carry the same, bumped patch version.
- `npx -y openspec validate 0005_03_plan-commands-run-at-model --strict` passes.

## Rollback

Revert the slice's commit: restore `commands/plan.md` and `commands/plan-multiple.md`, revert the two
manifests, and drop the spec delta. No new skill file, no data migration, no runtime state — pure
plugin text.
