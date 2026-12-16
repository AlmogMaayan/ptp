# Design — 0005_01 shared run-at-model skill

## Component overview

One new skill file and three command edits, plus docs/version.

```
skills/ptp-run-at-model/SKILL.md     (new)  — the spawn-and-relay contract
commands/archive.md                  (edit) — step 1: model-effort-check → run-at-model @ sonnet.medium
commands/archive-force.md            (edit) — step 1: model-effort-check → run-at-model @ sonnet.medium
commands/master.md                   (edit) — step 2: model-effort-check → run-at-model @ sonnet.medium
openspec/specs/run-at-model/spec.md  (new via delta) — capability contract
README.md                            (edit) — Skills table row
.claude-plugin/plugin.json           (edit) — version 0.1.9
.claude-plugin/marketplace.json      (edit) — version 0.1.9
```

## The shared skill — `skills/ptp-run-at-model/SKILL.md`

Frontmatter mirrors the other shared skills (minimal `name` + one-line `description` naming the
single-source-of-truth role). Section structure:

### `## Purpose`
Why it exists: deterministic model+effort per command requires a sub-context (the session model
cannot be changed in place); this skill owns that spawn-and-relay so commands reference it instead
of restating it — the same pattern as `ptp-branch-guard` and `ptp-codex-mode`.

### `## Which commands use this skill`
A list, by target, of the commands that will adopt it across the epic (the table from the epic
decomposition), with a note that read-only commands skip the branch-guard step but still wrap.
This slice wires only `archive`, `archive-force`, `master` (sonnet.medium).

### `## The contract` (the ordered mechanism)
The caller passes a **target** (`<model>.<effort>`, or "read line 1 of `effort.md`") and a
**work description** (which underlying skill/steps the subagent must run). The skill then:

1. **Outer preconditions first.** The calling command runs its cheap, abort-guaranteeing
   preconditions *before* this skill spawns anything (missing change folder, empty-selector
   disambiguation, dirty-tree gate, etc.) — identical to the "abort-guaranteeing preconditions run
   before the guard" rule in `ptp-branch-guard`. A guaranteed abort must never spawn a subagent.
   **Interactive user confirmations stay outer too.** The Agent-tool subagent is non-interactive —
   it cannot pause to ask the user a question mid-run; it can only return a terminal state. The rule
   splits by *when the need for the confirmation is known*:
     - **Known before the work starts** (archive's review-clean confirm and its "confirm the action"
       step, archive-force's empty/all scope-confirm STOP): the outer session performs the
       confirmation *before* spawning, and the subagent then executes only the already-confirmed,
       non-interactive operation. This is the path for all three of this slice's commands. It also
       honors archive-force's "do not re-resolve / do not re-trigger the stop" rule — see the
       archive-force command-edit note below.
     - **Discovered only during the subagent's work** (e.g. deploy hitting a needs-PR-approval state,
       0005_02): the subagent returns the `needs-human-action` terminal state (see Result relay) with
       enough continuation data / a precise follow-up command, and the outer session surfaces it.
   The subagent itself never conducts an interactive prompt; it runs only the **non-interactive**
   enforcement + CLI/git work.
2. **Branch guard in the outer session** (write-capable commands only). Run the `ptp-branch-guard`
   preamble here, in the main session, because cutting a branch uses the `ptp-branch-prep`
   **Workflow**, and a subagent cannot launch a Workflow (one-level nesting). After this, HEAD is on
   the feature branch. `/ptp:master` is exempt from the guard (it deliberately lands on master) —
   the skill defers the run/skip decision to `ptp-branch-guard`'s own "which steps run the guard"
   list and does not re-decide it.
3. **Resolve the target.** If the caller passed `<model>.<effort>` literally, use it. If the caller
   passed "read from `effort.md`," read `openspec/changes/<id>/effort.md` line 1, parse
   `{model}.{effort}`; missing/unparseable → `opus.high`, noted. (The read-from-effort path is used
   by 0005_05; defined here so the contract is complete.)
4. **Spawn one foreground subagent** via the Agent tool with `model` = the resolved model. The
   prompt MUST contain: (a) the **effort directive** for the resolved effort (see below); (b) an
   instruction to perform the command's actual work — i.e. invoke the same underlying skill or run
   the same documented steps the command would have run in-session; (c) a note that the subagent's
   own `ptp-branch-guard` check will be a no-op because HEAD is already on the feature branch, so it
   must **not** attempt to launch `ptp-branch-prep`; (d) an instruction to return its final result
   (and any "needs human action" terminal state) as the relay payload. The spawn is **foreground**:
   the session blocks until the subagent returns.
5. **Relay.** When the subagent returns, the session surfaces its final result to the user
   **verbatim in meaning** — success report, gate refusal, or a structured "needs human action"
   state — never silently swallowing a STOP or downgrading a refusal to success.

### `## Effort as a prompt directive`
Effort is **not** an Agent-tool parameter; it is injected into the prompt. Mirror
`workflows/ptp-full-run.js` `effortDirective(effort)`:

| effort | directive injected into the subagent prompt |
|--------|----------------------------------------------|
| `xhigh` | reason explicitly about invariants, edge cases, and failure modes before every edit; prefer correctness over speed. |
| `high` | think carefully about interactions and edge cases before each edit. |
| `medium` | apply normal care; verify each task before moving on. |
| `low` | move directly on the obvious implementation. |
| (unknown) | fall back to the `high` directive. |

State explicitly that this is a soft hint, the same limitation `ptp-full-run` accepts.

### `## Result relay`
Define the relay payload contract abstractly: the subagent returns a **terminal state** that is one
of `completed` (with a human-facing summary), `refused` (a gate/precondition the subagent hit, with
the reason), or `needs-human-action` (with a machine-readable reason + the exact follow-up command
for the user — e.g. deploy's needs-approval → `/ptp:deploy-pr-approved`). The session prints the
summary/reason and, for `needs-human-action`, the follow-up command. Keep it general; 0005_02
populates the deploy-specific `needs-human-action` case. (Whether this is literally a JSON object or
a structured text block is an implementation choice; the observable contract is that the three
terminal states are distinguishable and surfaced.)

### `## Nesting caveat`
A wrapped command whose work itself spawns a subagent or a Workflow cannot be naively wrapped — the
inner spawn would be a second nesting level. For such commands (the deploy trio, whose `ptp-deploy`
skill may spawn a fix subagent) the wrapping subagent must perform that inner work **inline** rather
than spawning again, or the command must be wrapped at a boundary that keeps the nested spawn in the
outer session. Forward-reference 0005_02 for the deploy handling. The three commands in this slice
have no nested spawn, so they wrap cleanly.

### `## Hard rules`
- Never spawn before the outer branch guard (for write-capable commands) — the subagent cannot cut
  the branch.
- Never swallow a subagent STOP/refusal; relay it verbatim in meaning.
- The skill never hardcodes a per-command model/effort — the caller supplies the target.
- Effort is a prompt directive, never an Agent parameter.
- One foreground subagent per command invocation (not a fan-out, not a background Workflow).

## Command edits (data flow)

Each edit replaces the `ptp-model-effort-check` step with a `ptp-run-at-model` invocation, preserving
ordering:

- **`archive.md`** — the exact **outer order** is: (1) resolve / disambiguate the change id (the
  branch guard needs the resolved id to derive `ptp/<change-id>`, so id resolution executes first
  even though "Branch safety" is documented as the first section); (2) run the `ptp-branch-guard`
  preamble; (3) run the **non-interactive** gate *inspection* needed to build the confirmation
  payload — read `tasks.md` (tasks-complete), run `openspec validate --strict` (validation), and
  determine whether the change has spec deltas (so the "confirm the action" summary can state whether
  `--skip-specs` will be used and which path the archive will take); (4) perform the two interactive
  confirmations (the step-3 review-clean confirm and the step-4 "confirm the action" step, now backed
  by the inspected payload). Only then (5) invoke `ptp-run-at-model` at `sonnet.medium` to run the
  **already-confirmed** archive operation (the CLI archive or the manual fallback) + report in the
  subagent. The subagent's gate refusals still relay back. (The tasks-complete / validation gates are
  inspected outer to build the confirmation, and re-enforced as hard refusals inside the subagent;
  the safe split is: id resolution + branch guard + gate inspection + interactive confirms outer, the
  confirmed archive operation in the subagent.)
- **`archive-force.md`** — outer order: (1) resolve the selector to the id list; (2) run
  `ptp-branch-guard`; (3) perform the empty/all scope-confirmation **in the outer session** when
  `from_all` is true. Because that scope-confirm STOP lives *inside* the `ptp-archive-force` skill,
  the subagent must **not** re-enter the skill in its scope-confirming mode (that would re-trigger the
  STOP, which the subagent cannot service). So either: the outer session runs the scope-confirm
  itself and the subagent invokes `ptp-archive-force` with the **already-resolved list and
  `from_all = false`** (so the skill skips its scope stop and does not re-resolve), or the subagent
  performs the archive-force loop inline without invoking the skill's scope-confirming entry point.
  The subagent then runs the non-interactive force-archive + bypassed-gate reporting at
  `sonnet.medium`.
- **`master.md`** — step 1 runs the `ptp-master` skill (the work), step 2 was `ptp-model-effort-check`.
  New shape: run the `ptp-master` work via `ptp-run-at-model` at `sonnet.medium`; the
  branch-guard-not-applicable note stays. Because `/ptp:master`'s work (clean-tree gate + switch +
  pull) changes git state, wrapping it in a subagent is fine — the subagent's git operations persist
  in the shared repo. The relay surfaces the switch/pull result or the dirty-tree refusal.

## Why not change `ptp-model-effort-check` now

It is still referenced by `deploy.md` and `merge-to-master.md`. Removing it before those migrate
(0005_02) would break them. Leaving it untouched keeps each slice independently shippable.

## Test / verification plan

This is a documentation/skill change to a Claude Code plugin (no executable unit tests). Verification
is structural and is the final task in `tasks.md`:
- `skills/ptp-run-at-model/SKILL.md` contains all required sections (grep for the headings).
- `archive.md`, `archive-force.md`, `master.md` contain `ptp-run-at-model` and `sonnet.medium` and no
  longer contain `ptp-model-effort-check`.
- `skills/ptp-model-effort-check/SKILL.md` still exists; `deploy.md` + `merge-to-master.md` still
  reference it.
- both manifests read `0.1.9`; README has the new Skills row.
- `npx -y openspec validate 0005_01_shared-run-at-model-skill --strict` passes.

## Rollback

Revert the slice's commit: restore the three command files, delete `skills/ptp-run-at-model/`, revert
the manifests/README, and drop the spec delta. No data migration, no runtime state — pure plugin
text.
