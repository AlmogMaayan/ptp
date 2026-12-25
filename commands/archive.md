---
description: Archive a completed, reviewed change and sync its delta specs into the main specs
argument-hint: "[change-selector] — id, epic:all, epic:XXXX, story:NN, or epic:XXXX story:NN; empty = `epic:all`"
---

You are running **step 5** (the final step) of the ptp flow. The change has been implemented and reviewed. Your job is to **enforce the ptp archive gates, then archive the change via the OpenSpec CLI** (which also syncs the delta specs into the main specs).

Archiving uses the native `openspec` CLI, not opsx — consistent with every other ptp command, and `openspec archive` already does "move to archive + update main specs + validate" in one step. There is no cross-plugin dependency.

## Inputs

Change id: $ARGUMENTS

Resolve `$ARGUMENTS` as a change selector per the `ptp-change-selector` skill, including its §3
archive-family resolution (`/ptp:archive` is a member of that family): the selector yields the
active stories to archive (never a container) and the epics it covers for the closing step (step 8
below), following that section's `epic:XXXX`, bare-container-id, `epic:all`, story-selector and
empty-selector rules. If it resolves to more than one story, archive each in story order, each
through the existing per-change archive gates below. An empty `$ARGUMENTS` resolves exactly as
`epic:all` per `ptp-change-selector` §5 and asks nothing; the branch guard names the branch after
the first resolved story id.

## Branch safety (first step)

Archiving moves the change folder and rewrites `openspec/specs/`, so before any move run the **`ptp-branch-guard`** preamble: check `git rev-parse --abbrev-ref HEAD`; if it is the base branch (`master`/`main`), derive a feature-branch name from the resolved change id (leaf: the change id; shape per `ptp-workspace`) and launch the minimal `ptp-branch-prep` workflow (stash → checkout the base branch → pull → cut the branch) **before** writing anything; if you are already on a feature branch it is a **no-op** — proceed as-is. The full rule lives in the **`ptp-branch-guard`** skill — do not restate it here.

## Steps

The archive work runs **at a deterministic model** via the **`ptp-run-at-model`** skill at
`sonnet.medium` — but only the **non-interactive** archive operation runs inside that subagent.
Everything that needs the outer session (id resolution, the branch guard, the gate *inspection* that
builds the notices, and the two non-blocking notices) runs **first, in the outer session**, in this
exact order. No step asks the user a question:

1. **Resolve the change id** (outer session). The branch guard and the spawn both need the resolved
   id, so resolve it first:
   - If `$ARGUMENTS` is empty, resolve it exactly as `epic:all` per `ptp-change-selector` §5 and ask nothing; a resolution STOP ("no active changes") aborts here. (This is an abort-guaranteeing precondition — a guaranteed abort must never spawn a subagent.)

2. **Run the `ptp-branch-guard` preamble** (outer session) per the *Branch safety* section above —
   the subagent cannot cut the branch (it cannot launch the `ptp-branch-prep` Workflow), so HEAD must
   already be on the feature branch before the spawn.

3. **Inspect the ptp archive gates** (outer session — *inspection only*, to build the step-4 and
   step-5 notices; the gates are **re-enforced as hard refusals inside the subagent**, step 6):
   - **Tasks complete** — read `openspec/changes/<change-id>/tasks.md`. If any `- [ ]` remain, **STOP**, list them, and refuse — without spawning. (ptp hard prohibition: never archive with unchecked tasks.)
   - **Validation passes** — run `npx -y openspec validate <change-id> --strict`. The gate passes when that run passes, or when it reports at least one finding and every finding is a WARNING whose message contains `Requirement text is very long (>500 characters)`; the report then carries one line per change naming each tolerated requirement. Any error, or any other warning, fails the gate: **STOP** and surface the error without spawning; do not archive a failing change. This step owns the rule; the other steps and the chained archive skills cite it.
   - **Spec-delta path** — determine whether `openspec/changes/<change-id>/specs/` contains at least one delta `<capability>/spec.md` (so the step-5 notice can state whether the archive will use `--skip-specs`).

4. **Review-assumed-clean notice** (outer session — non-blocking).

   **Severity threshold.** Resolve `review.minSeverity` from layered ptp config **once**, here in the
   **outer session** (the notice must display it), and hold it fixed — layered as `ptp-workspace`
   (`skills/ptp-workspace/SKILL.md`) defines, default `low`; a missing file, missing key,
   unparseable JSON, or unrecognized value falls back to the prior valid value (ultimately `low`)
   rather than erroring, and **never** STOPs the archive. The `/ptp:config` parameter registry
   (`commands/config.md`, `skills/ptp-config/`) owns the key, its domain, and its validation — this
   is a pointer to that contract, not a second reader definition.

   Print one line naming the resolved threshold **and the layer it resolved from** (a
   `ptp-workspace` provenance label), for example
   `review assumed clean (review.minSeverity = high, from project config)`. OpenSpec does not track
   review state and this command does not either: review findings are **not** an archive gate, and
   review state is the user's responsibility before invoking this command. This step never asks,
   never waits, and never STOPs — it prints the line and continues to step 5.

   **The two gates are unaffected by the threshold.** The **tasks-complete** gate (step 3) and the
   step-3 validation gate (re-enforced in step 6) are the only
   archive gates. They are not severity-based: they remain **absolute** at every threshold, and no
   threshold value can soften them. The `sonnet.medium` subagent gains **no new refusal** — it
   re-enforces exactly the tasks-complete and validation refusals it enforces today.

5. **Action summary notice** (outer session — non-blocking) — print exactly what will happen before this change's archive runs (which change moves to `openspec/changes/archive/`, that delta specs under `specs/` will be merged into `openspec/specs/`, and whether `--skip-specs` will be used per the step-3 inspection). Also list the container moves step 8 will attempt: each candidate epic (per the §3 archive-family resolution) that has a container names its planned target `openspec/changes/archive/archive_00/<today>-<container-id>`, even when this run resolved to no story. Then proceed — the user invoking this command counts as intent, and this step asks nothing.

6. **Run the archive operation via `ptp-run-at-model` at `sonnet.medium`.** Invoke
   the **`ptp-run-at-model`** skill with target `sonnet.medium` and the work below; it spawns one
   foreground `sonnet` subagent (medium effort directive) that performs **only the non-interactive
   archive operation** and **re-enforces the gates as hard refusals** (any refusal relays back per
   `ptp-run-at-model`'s *Result relay*):
   - **Re-enforce tasks-complete and validation as hard refusals** — if `tasks.md` still has any `- [ ]`, or the step-3 validation gate fails, **refuse** (return a `refused` terminal state) and do not archive.
   - **Archive via the CLI**: `npx -y openspec archive <change-id> --yes` — this moves the change to `openspec/changes/archive/` **and** updates the main specs from the delta specs, then validates. For changes with no spec deltas (per the step-3 inspection), add `--skip-specs`.
   - **Fallback if the CLI rejects the change** (e.g. an older change folder whose name does not start with a letter, which the CLI refuses): perform the archive manually, preserving the CLI's semantics — sync each delta spec in `openspec/changes/<change-id>/specs/<capability>/spec.md` into `openspec/specs/<capability>/spec.md` (apply ADDED/MODIFIED/REMOVED/RENAMED; a pure-ADDED delta with no existing main spec becomes a new canonical spec); then move `openspec/changes/<change-id>` → `openspec/changes/archive/<YYYY-MM-DD>-<change-id>` (using today's date; fail clearly if the target already exists). Then continue into the **Stage record** bullet below, which is the **single** place `<archive-location>/stages/archive.json` is written on either path — the fallback performs no write of its own, so the record is written exactly once per successful archive, never twice. On this path the archive location is the folder this bullet just moved the change to, and `specsSynced` is `true` when at least one delta spec was manually synced and `false` when the change had none — this path never runs the CLI, so it can never carry `--skip-specs`.
   - **Stage record — a required step of this archive operation, not optional.** This bullet runs
     **once**, on whichever of the two routes above succeeded (the CLI archive or the manual fallback),
     and is the only writer of the record. The subagent **must attempt** this write whenever the
     archive succeeded — it is part of what "performing the archive operation" means in this prompt, and
     a subagent that returns a `completed`/success report without having attempted it has not correctly
     performed step 6. **Only after** the archive reports success (never before, and never into the
     pre-move change folder), resolve the archive location: take it from the archive operation's own
     report — for the fallback, the folder it moved the change to — else fall back to the deterministic
     `openspec/changes/archive/<YYYY-MM-DD>-<change-id>`. If that folder exists, run
     `node scripts/ptp-stage-record.js write --folder <absolute location> --kind archive`, the script
     being named relative to the ptp checkout, with one JSON object on stdin:
     `terminalState: "archived"`, `dispatch` (filled per
     `skills/ptp-run-at-model/references/dispatch-record.md`), and — when known — `archivedTo`
     (repo-relative) and `specsSynced`. The script adds `kind` and `timestamp`, and creates `stages/` on
     demand. Never write a script of your own for a record. A Codex main run may start outside the ptp
     checkout, so a Codex work prompt carries the script's absolute path. `specsSynced` is defined by
     **outcome, not by flag**: `true` when
     delta specs were synchronized into the main specs, `false` when none were — on the CLI path that
     `false` is exactly the `--skip-specs` case.
     A write that is **attempted** and honestly reported as failed (location could not be resolved, or
     the script failed, reported with its reason) is **not a gate**: report that and continue — the archive already
     succeeded, its terminal state is unchanged, and the archive stage simply reads as unknown. That
     leniency covers only a reported, attempted failure — it does not excuse never attempting the write
     at all, which is exactly what step 7's outer-session check below exists to catch. A refused archive
     writes no record anywhere.
   - **Report** — change id, archive location, whether specs were synced (or skipped), any gate
     warnings (each tolerated long-requirement warning named by requirement), and whether the stage record was written, skipped-with-reason, or attempted-and-failed.

7. **Relay** the subagent's result to the user verbatim in meaning — the success report, or a gate
   refusal — never reporting a refusal as success.

   **Outer-session stage-record check (per story).** After relaying a `completed` result for a change
   whose archive location resolved, check — in the outer session — whether
   `<archive-location>/stages/archive.json` actually exists on disk. If the subagent's report already
   disclosed an attempted-and-failed or skipped-with-reason stage record, this check only confirms that
   disclosure and changes nothing. If the report gave **no** such disclosure (i.e. it implied the write
   happened) but the file is **absent**, treat **this story** as failed rather than `completed` — report
   it as a stage-record omission (naming the change id and the expected path) rather than silently
   accepting the success report, and do not advance to the next story's notices as if this one had
   cleanly finished. This check exists precisely to catch a subagent that silently skips the stage-record
   write while still reporting success; it adds no new gate to a subagent that reports its own stage-record
   failure honestly, per the leniency in step 6 above. The flow is then complete for this story.

If `$ARGUMENTS` resolved to more than one change, repeat steps 1–7 per change in story order — one
sequential `ptp-run-at-model` invocation (one blocking subagent) per change, never a parallel
fan-out (the branch guard is a no-op after the first cut). A step 3 STOP ends only this
story loop — it does not end the whole command — so step 8 below still runs once, after the loop
ends, whether the loop finished every story or stopped at a blocker.

8. **Close epic containers** (outer session, once per invocation, after the story loop above). This
   step runs in the outer session and spawns nothing, like `plan-multiple` step 5f. When no story ran
   this invocation, it first runs the `ptp-branch-guard` preamble (Branch safety, above), using a
   container id — rather than a story id — as the branch-name leaf. The outer session writes the
   report lines itself once the step finishes, after it relays the story results.

   **Candidates.** Two groups of epics, per the §3 archive-family resolution:
   - every epic with at least one story this run archived;
   - every epic the selector covers that has a container and no active story.

   **The move rule.** For each candidate epic that has a container:
   - Re-list `openspec/changes/` at closing time. If any folder of that epic has a story path other
     than exactly `00`, at any depth, keep the container and name those folders in the report.
   - If the epic has two container folders, move neither and report both.
   - Otherwise move the container, unchanged, to
     `openspec/changes/archive/archive_00/<YYYY-MM-DD>-<container-id>` (today's local date), creating
     `openspec/changes/archive/archive_00/` when missing.
   - If the target already exists, fail that epic and leave the container in place.

   Each epic is independent — a failure is reported and the step continues to the next epic.

   **Step 8 is never silently skipped.** Compute the candidate set above even when the story loop
   archived nothing, and always run through it to completion before the terminal report is emitted —
   this step is not conditional on step 6 or step 7 having produced output, and no earlier STOP in the
   story loop excuses skipping it (see the paragraph above the *Candidates* list).

   **Windows-safe move.** The move is one rename inside the same `openspec/` tree. It never copies
   and then deletes, and it never uses a form that nests the source inside an existing directory —
   no plain `mv` or `Move-Item` onto an existing folder. Check existence first, then rename with a
   form that itself refuses to nest: `mv -T` in Git Bash, or `[System.IO.Directory]::Move` in
   PowerShell (which throws when the target exists). Afterward confirm the target exists and the
   source is gone. A locked file on Windows fails the whole rename — report it as a failure with the
   tool's own error.

   **What the move never does.** It runs no `openspec validate`, no `openspec archive`, and no spec
   sync. It writes no `stages/archive.json`. Any `stages/` markers already inside the container move
   with it unchanged.

   **Report — required, one line per candidate epic.** The terminal report **must** carry exactly one
   step-8 line for every candidate epic computed above: its target (`moved to
   openspec/changes/archive/archive_00/<date>-<container-id>`) or why it was kept (no container, a non-`00` story path
   still present, two container folders, a colliding target, or a failed move). A terminal report that
   omits a step-8 line for a candidate epic, or that omits the step-8 section entirely when at least one
   candidate epic exists, is **not** a valid completion of this command — treat it as an error requiring
   the step to be re-run and the report corrected before the flow is considered done, exactly as a gate
   refusal would be. This is the single owning statement of the step-8 reporting requirement; a caller
   that drives this flow (e.g. `ptp-archive-and-merge-to-master`, `ptp-archive-and-deploy`,
   `ptp-archive-force`, `ptp-backlog-continue`) cites this paragraph rather than restating it.

If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.

## Hard rules

- **Never** archive a change with unchecked tasks or a failing step-3 validation gate. Refuse and redirect. Both refusals are absolute and unaffected by `review.minSeverity`. Review state is **not** a gate.
- **Never** silently skip the spec sync. Use `--skip-specs` only for changes that genuinely have no spec deltas, and say so in the report.
- Do **not** edit the spec deltas to make validation pass — if validation fails, bounce back to `/ptp:plan`.
- Prefer the `openspec` CLI; only fall back to a manual move when the CLI cannot handle the change name.
- The archive gates are exactly two: tasks-complete and strict validation. Steps 4 and 5 print
  their notices and never ask. Artifact presence is never a gate, so an absent `design.md` / `tldr.md` / `brainstorm.md` /
  `analysis.md` / `effort.md` never refuses, warns, or delays an archive.
- The archive rewrites, compacts, trims, reformats, or deletes **no** artifact of the change being
  archived and **no** artifact already under `openspec/changes/archive/` — its only writes are the
  folder move, the delta-spec sync, `stages/archive.json`, and step 8's unchanged move of an epic
  container into `openspec/changes/archive/archive_00/`.
