# Design — 0007_01 brainstorm commands run at model

## Component overview

Two command edits, a SKILL documentation-table edit, a spec delta, and a version bump. No new skill (it
exists from `0005_01`); this slice only *adopts* it. The direct analogue of `0005_03`, plus one extra
piece those plan commands did not need: an **interactive→autonomous rewrite**.

```
commands/brainstorm.md                 (edit) — wrap steps 2–8 via ptp-run-at-model @ opus.high; rewrite step 4 (clarifying Qs) to autonomous mode
commands/brainstorm-only.md            (edit) — wrap steps 1–7 via ptp-run-at-model @ opus.high; rewrite step 3 (clarifying Qs) to autonomous mode
skills/ptp-run-at-model/SKILL.md       (edit) — add brainstorm / brainstorm-only rows to the "Which commands use this skill" table @ opus.high, slice 0007_01
openspec/changes/0007_01_.../specs/run-at-model/spec.md  (new via delta) — ADDED requirement + scenarios
.claude-plugin/plugin.json             (edit) — version 0.1.14 → 0.1.15
.claude-plugin/marketplace.json        (edit) — version 0.1.14 → 0.1.15 (same value)
```

No README change: the `ptp-run-at-model` Skills-table row was added by `0005_01`.

## Outer-session vs subagent split

The invariant from `0005_01`: a guaranteed abort must never spawn a subagent; the branch guard must run
in the outer session (a subagent cannot launch the `ptp-branch-prep` Workflow); and any step requiring
an in-conversation user confirmation must run in the outer session, never inside the non-interactive
subagent. So each command keeps a thin outer preamble and wraps the rest.

### `commands/brainstorm.md`

**Outer session keeps:**
- "Branch safety (first step)" — the `ptp-branch-guard` preamble (`commands/brainstorm.md:14-16`).
  Verbatim, unchanged, and it stays *first* exactly as today.
- Step 1 — pick the change id. Cheap; it is **not** a guaranteed abort (the command's own rule is "Do
  NOT pause to confirm — pick a reasonable description and proceed"). It stays outer because it is cheap
  and the branch guard reads the allocated id (on `master`) to name the branch — same reason `plan`'s
  step-1 id allocation stays outer in `0005_03`.

**Ordering (unchanged from today's command):** "Branch safety (first step)" remains literally first. On
`master` it lazily reads the step-1 id to name the branch (`commands/brainstorm.md:16`), so the outer
preamble is, in order: run the branch guard (which, on `master`, consumes the step-1 id), settle step
1's id allocation, then spawn. The edit does not reorder these — it only moves steps 2–8 into the
subagent.

**Subagent (`ptp-run-at-model` @ `opus.high`) runs:** steps 2–8 — load context (step 2), invoke
`superpowers:brainstorming` **in autonomous mode** (step 3), present options (step 5), recommend (step
6), persist `openspec/changes/<id>/brainstorm.md` (step 7), and the final STOP + report (step 8). **Step
4 is rewritten** (see *Autonomous-mode rewrite* below) and runs inside the subagent as
document-assumptions-inline rather than ask-the-user.

**Why no guaranteed-abort outer precondition:** `brainstorm` never STOPs on a precondition — when no id
is supplied it picks one and proceeds. So the only outer items are the guard and the id allocation;
there is no "implementation already started"-style STOP (unlike `plan-multiple`).

### `commands/brainstorm-only.md`

**Outer session keeps:**
- "Branch safety (first step)" — the `ptp-branch-guard` preamble (`commands/brainstorm-only.md:14-16`).
  Verbatim, unchanged. On `master` it derives the branch name from a ≤5-kebab-word summary of the topic
  (not from a change id — this command is epic-less).

**Epic-less:** `brainstorm-only` allocates **no** change id (it writes to `openspec/brainstorms/`, and
the epic is allocated later by `/ptp:plan`). So there is **no** step-1 id allocation to keep outer — the
branch guard is the *only* outer-session precondition.

**Subagent (`ptp-run-at-model` @ `opus.high`) runs:** steps 1–7 — load context (step 1), invoke
`superpowers:brainstorming` **in autonomous mode** (step 2), present options (step 4), recommend (step
5), persist `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md` (step 6), and the final STOP +
report (step 7). **Step 3 is rewritten** to autonomous-assumption mode and runs inside the subagent.

## Autonomous-mode rewrite (load-bearing)

This is the one piece `0005_03` did not need — `plan`/`plan-multiple` were already autonomous, but the
brainstorm commands still have an explicit interactive step:

- `commands/brainstorm.md` step 4: *"Ask only the clarifying questions you truly need to evaluate
  options. Use AskUserQuestion when there are 2-4 discrete choices; otherwise ask in prose."*
- `commands/brainstorm-only.md` step 3: *"Ask only the clarifying questions you truly need to explore
  the space. Use AskUserQuestion when there are 2-4 discrete choices; otherwise ask in prose."*

**Why it must be rewritten, not relocated outer.** The `ptp-run-at-model` contract says interactive
confirmations must run in the outer session. But these clarifying questions are *discovered during* the
brainstorm — they depend on the options being explored — so they cannot be enumerated and pre-asked
before the subagent starts. They are the "discovered only during the subagent's work" case, and for an
exploratory brainstorm the right resolution is **not** `needs-human-action` (which would defeat
running the brainstorm at all) but **autonomy**: the subagent makes reasonable assumptions and documents
them, exactly as `/ptp:plan` does.

**The rewrite (both commands), mirroring `/ptp:plan`'s autonomous contract:**

> Make reasonable assumptions instead of pausing to ask. Do **not** use AskUserQuestion and do **not**
> stop to ask the user clarifying questions — the brainstorm runs autonomously. Where a real choice
> exists, pick the most reasonable option, proceed, and **document the assumption inline in the
> brainstorm** so the reader can see what was assumed and revisit it. (This mirrors `/ptp:plan`'s
> autonomous, no-clarifying-questions contract.)

The persisted `brainstorm.md` / `...-brainstorm.md` thus carries an explicit assumptions trail instead of
a back-and-forth Q&A. This is the substantive design decision of the slice.

## Nesting analysis

Neither brainstorm command's work breaches the one-level nesting limit when run inside the `opus.high`
subagent:

1. **The `ptp-branch-guard` preamble (Workflow).** On `master`, the guard launches the `ptp-branch-prep`
   **Workflow**, which a subagent cannot do. Safe because the **outer session runs the branch guard
   before spawning** — by the time the subagent exists, HEAD is on the feature branch, so the subagent's
   own guard is a **no-op** that must NOT launch the Workflow. The subagent's work-description prompt
   MUST state this. (Identical to the `0005_01`/`0005_03` contract.)
2. **The brainstorm work itself.** It invokes `superpowers:brainstorming` **inline** (a Skill call, not
   an Agent/Workflow spawn — no new sub-context) and writes a markdown file. No Agent spawn, no Workflow
   launch. So there is nothing that could be a second nesting level.

`/ptp:brainstorm` and `/ptp:brainstorm-only` therefore wrap as cleanly as `/ptp:plan` (which "spawns
nothing — it only invokes Skills inline").

## Data flow (per command)

```
outer session
  ├─ run "Branch safety (first step)"  [ptp-branch-guard; on master may launch ptp-branch-prep Workflow]
  ├─ run cheap outer preconditions     [brainstorm: settle step-1 id allocation; brainstorm-only: NONE (epic-less)]
  └─ invoke ptp-run-at-model @ opus.high
        └─ ONE foreground Agent-tool subagent (model=opus, prompt carries the "high" effort directive)
              ├─ branch guard here is a no-op (HEAD already on feature branch) — do NOT launch the Workflow
              ├─ do the command's actual brainstorm work AUTONOMOUSLY (no AskUserQuestion; document assumptions inline)
              │     brainstorm:       steps 2–8 → persist openspec/changes/<id>/brainstorm.md
              │     brainstorm-only:  steps 1–7 → persist openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md
              └─ return terminal result (completed / refused / needs-human-action) + report
        └─ outer session relays the result verbatim in meaning
```

## SKILL table update

Add to the "Which commands use this skill" table in `skills/ptp-run-at-model/SKILL.md` (the
documentation roadmap, not the resolution mechanism) row(s) recording `brainstorm` and `brainstorm-only`
at target `opus.high`, slice `0007_01`. Match the existing table column layout (`Target | Commands |
Slice`). This is documentation only — the skill still resolves the target from the caller, never the
table.

## Spec delta

Add one **ADDED** requirement to the `run-at-model` capability (created by `0005_01`): *brainstorm and
brainstorm-only run at `opus.high` via `ptp-run-at-model`, with the interactive clarifying-question step
rewritten to autonomous-assumption mode.* Scenarios:

1. `/ptp:brainstorm` runs its work in an `opus.high` subagent without prompting to switch the session
   model.
2. The subagent runs autonomously — it does not use AskUserQuestion or pause to ask clarifying questions;
   it documents assumptions inline in the brainstorm instead.
3. `/ptp:brainstorm`'s outer branch guard + step-1 id allocation run before the spawn, so the subagent's
   guard no-ops.
4. `/ptp:brainstorm-only` is epic-less — only the branch guard is outer (no id allocation), and its work
   wraps at `opus.high`.

ADDED (not MODIFIED) keeps the slice independently archivable — a new requirement rather than editing
`0005_03`'s already-archived requirement text. Same `## ADDED Requirements` / `### Requirement:` /
`#### Scenario:` format as the `0005_03` delta.

## Version bump

Bump the version in **both** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` from
`0.1.14` to `0.1.15`. Unlike the `0005_*` slices (which bumped "from current at apply time" because
their merge order was undetermined), this is a single standalone slice with a known current version, so
the target `0.1.15` is pinned. Both manifests MUST end at `0.1.15`.

## Test / verification plan

Documentation/skill change to a Claude Code plugin — no executable unit tests. Verification is
structural (final task in `tasks.md`):
- `commands/brainstorm.md` contains `ptp-run-at-model` and `opus.high`; "Branch safety (first step)"
  still precedes the `ptp-run-at-model` invocation; step 1 (id allocation) is still outer; no interactive
  AskUserQuestion / "ask clarifying questions" instruction remains inside the wrapped steps (it is
  autonomous-assumption mode).
- `commands/brainstorm-only.md` contains `ptp-run-at-model` and `opus.high`; "Branch safety (first step)"
  is the only outer precondition; no interactive clarifying-question instruction remains inside the
  wrapped steps.
- `skills/ptp-run-at-model/SKILL.md` lists `brainstorm` and `brainstorm-only` at `opus.high` under slice
  `0007_01` in the "Which commands use this skill" table.
- The spec delta file exists with the ADDED requirement + scenarios.
- Both manifests carry version `0.1.15`.
- `npx -y openspec validate 0007_01_brainstorm-run-at-model --strict` passes.

## Rollback

Revert the slice's commit: restore `commands/brainstorm.md`, `commands/brainstorm-only.md`, and
`skills/ptp-run-at-model/SKILL.md`; revert the two manifests; and drop the spec delta. No new skill file,
no data migration, no runtime state — pure plugin text.
