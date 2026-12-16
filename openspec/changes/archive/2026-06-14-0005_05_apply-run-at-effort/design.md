# Design — 0005_05 apply runs at its change's effort.md model/effort

Depends on **0005_01** (`skills/ptp-run-at-model/SKILL.md`). Part of epic **0005**.

## Component overview

One command edit, one spec delta, a README line, and the version bump.

```
commands/apply.md                    (edit)  — execution model rewired to ptp-run-at-model (read-from-effort)
openspec/changes/0005_05_.../specs/run-at-model/spec.md  (new via delta) — apply-at-effort requirement
README.md                            (edit)  — Step 3 — Apply line gains the effort.md note
.claude-plugin/plugin.json           (edit)  — patch bump (current + 1)
.claude-plugin/marketplace.json      (edit)  — patch bump (same value)
```

No executable code changes — this is plugin documentation/skill wiring.

## Outer session vs subagent split

This mirrors the split 0005_01 established for `archive.md`/`archive-force.md`: the
**abort-guaranteeing preconditions and the branch guard run in the OUTER session**; the **work runs in
the subagent**. Concretely for `/ptp:apply`:

### Outer session (runs once, before any subagent)

1. **Resolve the selector.** `$ARGUMENTS` → an ordered list of change ids via `ptp-change-selector`
   (§3 resolution, ascending by `(epic, story)`). Any selector that STOPs — no such change, ambiguous
   bare `story:NN`, or empty with no command default — is an **abort-guaranteeing precondition**: abort
   in the outer session, **never spawn a subagent**. (Same "a guaranteed abort must never spawn" rule as
   `ptp-run-at-model` / `ptp-branch-guard`.)
2. **Branch guard.** Run the `ptp-branch-guard` preamble once. If HEAD is `master`, cut the feature
   branch (`ptp/<id>` for a single change, `ptp/epic-XXXX` for an epic selector — per `ptp-branch-guard`'s
   own naming, not redefined here) via the `ptp-branch-prep` Workflow **before** spawning anything; if
   already on a feature branch, no-op. This MUST be outer: a subagent cannot launch `ptp-branch-prep`
   (one-level nesting).

### Per change, sequentially (ascending story order)

3. Invoke **`ptp-run-at-model`** with:
   - **target** = "read from `effort.md`" for **this** change id, and
   - **work** = "run the `/ptp:apply` per-task implementation protocol for this single change."

   `ptp-run-at-model` then (per its 0005_01 contract): reads line 1 of `openspec/changes/<id>/effort.md`,
   parses `{model}.{effort}` (missing/unparseable → `opus.high`, **noted**), spawns **one foreground**
   Agent-tool subagent at the resolved model with the effort directive in its prompt, and tells the
   subagent its own `ptp-branch-guard` check is a **no-op** (HEAD already on the feature branch — must not
   launch `ptp-branch-prep`).
4. The **subagent** does the apply work for that one change: read artifacts → re-validate
   (`npx -y openspec validate <id> --strict`) → implement tasks one at a time with TDD → check `[x]`
   only after verification → final verification → return its terminal result. **Never archive, never
   invent tasks**, and **bounce to `/ptp:plan`** if the plan is wrong (these rules are textually
   preserved from the current `apply.md`); the subagent **also never commits** (apply defers commit to
   deploy, exactly as `ptp-full-run` instructs its apply agent — carried into the subagent here, not a
   pre-existing `apply.md` rule).
5. **Relay** the subagent's terminal result (completed / refused / needs-human-action) per
   `ptp-run-at-model`. The outer loop proceeds to the next change **only** after a `completed` return;
   a refusal is surfaced and does not silently continue.

## Data flow

```
/ptp:apply $ARGUMENTS
  └─ OUTER: ptp-change-selector.resolve($ARGUMENTS) → [id₁, id₂, …]  (ascending story)
  └─ OUTER: ptp-branch-guard  (cut branch if on master, else no-op)
     for each idᵢ in order:                      ← sequential, one fully before next
       └─ ptp-run-at-model(target = read effort.md for idᵢ, work = apply protocol for idᵢ)
            ├─ read line1 of openspec/changes/idᵢ/effort.md → {model}.{effort}  (default opus.high, noted)
            ├─ spawn ONE foreground subagent @ model, effort directive in prompt
            │    └─ SUBAGENT: read artifacts → validate --strict → TDD per-task loop
            │                 → check [x] after verify → final verification → return result
            └─ relay result; proceed to idᵢ₊₁ only on `completed`
```

## Effort as a prompt directive

Unchanged mechanism — `ptp-run-at-model` injects the effort token as a deliberation directive mirroring
`workflows/ptp-full-run.js` `effortDirective`:

| effort | directive |
|--------|-----------|
| `xhigh` | reason explicitly about invariants, edge cases, and failure modes before every edit; prefer correctness over speed. |
| `high` | think carefully about interactions and edge cases before each edit. |
| `medium` | apply normal care; verify each task before moving on. |
| `low` | move directly on the obvious implementation. |
| (unknown) | fall back to the `high` directive. |

It is a **soft hint** (the limitation `ptp-full-run` accepts). This slice writes nothing new here — it
relies on the shared skill.

## Relationship to `ptp-full-run` — converge in behavior, differ in mechanism

| | `ptp-full-run` (orchestrator) | `/ptp:apply` (this slice) |
|---|---|---|
| Per-change model from `effort.md` | yes | **yes (new)** |
| Effort as prompt directive | yes (`effortDirective`) | yes (via `ptp-run-at-model`, same mapping) |
| Mechanism | **Workflow** (`workflows/ptp-full-run.js`) | **foreground Agent-tool subagent** via `ptp-run-at-model` |
| Why that mechanism | also sequences `review-full` per story; benefits from workflow run-journal/resume | standalone apply is one level deep — Agent tool suffices, no nested Workflow |
| Default on missing `effort.md` | `opus.high`, noted | `opus.high`, noted (identical) |

The two entry points now produce the **same** per-change effort-aware apply behavior, via different
mechanisms chosen for their nesting depth. No code in `ptp-full-run` changes.

## Spec delta placement

The new requirement lives under **`run-at-model`** (the capability 0005_01 introduces), co-locating
adoption requirements with the skill they exercise — exactly as 0005_01 placed its archive/master
adoption requirement there. One ADDED requirement, three scenarios (single change; multi-change
sequential per-subagent; missing/unparseable default).

## Version bump

Patch bump in both manifests, kept in lockstep. The **absolute** number is resolved at apply time as
**current + 1** relative to whatever this slice merges on top of (it reads `0.1.8` today, but 0005_01
bumps to `0.1.9`, so if 0005_01 merged first the bump is `0.1.9 → 0.1.10`). The tasks deliberately say
"current + 1" rather than hardcoding a brittle absolute, so out-of-order merges don't produce a stale
version.

## Test / verification plan

Documentation/skill change to a Claude Code plugin — no executable unit tests. Verification is structural
(the final tasks):

- `commands/apply.md` contains `ptp-run-at-model` + a read-from-`effort.md` reference and no longer runs
  the per-task loop in the outer session.
- `commands/apply.md` documents one subagent per change, sequentially, ascending story order, and the
  `opus.high` default.
- `commands/apply.md` still contains the never-archive/one-task-at-a-time/bounce-to-`/ptp:plan`
  discipline, and the subagent never commits (apply defers commit to deploy).
- `specs/run-at-model/spec.md` exists with the ADDED requirement + three scenarios.
- Both manifests read the same bumped patch version; README Step-3 line updated.
- `npx -y openspec validate 0005_05_apply-run-at-effort --strict` passes.

## Rollback

Revert the slice's commit: restore `commands/apply.md`, drop the spec delta, revert the README line and
both manifest version bumps. No data migration, no runtime state — pure plugin text.
