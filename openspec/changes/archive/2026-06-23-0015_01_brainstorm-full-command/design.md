# Design — 0015_01_brainstorm-full-command

## Architecture overview

`/ptp:brainstorm-full` = `/ptp:brainstorm` + `/ptp:review-brainstorm-full`, connected by a
brainstorm-gate. The command is a thin entry point (`commands/brainstorm-full.md`); the skill
(`skills/ptp-brainstorm-full/SKILL.md`) owns the orchestration.

```
/ptp:brainstorm-full <request>
  │
  ├─ outer session: resolve codex.mode (ptp-codex-mode) ← FIRST (abort-guaranteeing)
  │   required + missing codex → STOP (no work)
  │
  ├─ outer session: allocate change id (ptp-change-selector §4)
  │   fully-formed id supplied → preserve verbatim
  │   else → id = XXXX_01_<desc>
  │
  ├─ outer session: branch guard (ptp-branch-guard)
  │   master → cut ptp/<change-id>; feature branch → no-op
  │
  ├─ Phase A: brainstorm
  │   ptp-run-at-model (opus.high)
  │     └─ subagent: ptp:brainstorm steps 2–8
  │          writes openspec/changes/<id>/brainstorm.md
  │
  ├─ BRAINSTORM-GATE: brainstorm.md present?
  │   missing → STOP (do not enter review)
  │
  └─ Phase B: review
      ptp-run-at-model (opus.high)
        └─ subagent: ptp-review-brainstorm-full skill
             (with pre-resolved codex.mode)
             Phase 1: Superpowers loop (edits brainstorm.md)
             gate: Phase 1 DONE?
             Phase 2: Codex loop (mode-gated)
             → terminal state: BOTH PHASES DONE |
               PHASE 1 DONE — CODEX SKIPPED (mode=…) |
               ITERATION CAP REACHED |
               PHASE 2 ITERATION CAP REACHED
```

## Command file (`commands/brainstorm-full.md`)

Mirrors `commands/review-brainstorm-full.md` in structure:

- **Frontmatter** `description` and `argument-hint` fields.
- **Inputs section** — `$ARGUMENTS` is the change request (passed to brainstorm phase to derive id).
- **Branch safety** — defers to `ptp-branch-guard` skill; the id is not yet known when the guard
  runs in the outer session. Resolution: the command allocates the id first (step 1), then the
  branch guard runs on that id, before delegating to the skill. This mirrors `/ptp:brainstorm`.
- **Preconditions** — resolve `codex.mode`; if `required` + missing codex → STOP.
- **What this command does** — thin delegation to the `ptp-brainstorm-full` skill. The outer
  session performs: `codex.mode` check (first, abort-guaranteeing) → id allocation → branch guard
  → invoke the skill. The
  skill in turn documents two sequential `ptp-run-at-model` calls made from the **outer session**:
  once for Phase A (brainstorm subagent), once for Phase B (review subagent), with the
  brainstorm-gate check between them. Because both calls are made from the outer session — not
  from inside a subagent — there is no nesting concern. This mirrors `ptp-full`: Phase A calls
  `plan-multiple` (which itself spawns plan subagents) and Phase B launches the `ptp-full-run`
  workflow, both driven from the outer session.

## Skill file (`skills/ptp-brainstorm-full/SKILL.md`)

Sections:

1. **Purpose** — one-line: union of `/ptp:brainstorm` and `/ptp:review-brainstorm-full`; the seam
   between them is why this command exists.
2. **Inputs** — `request` (the change description, passed as `$ARGUMENTS`).
3. **Precondition** — `codex.mode` resolution (same contract as `ptp-full`).
4. **Phase A — brainstorm:**
   - Invoke `ptp-run-at-model` at `opus.high`, subagent runs the brainstorm work (steps 2–7 of
     `/ptp:brainstorm`). Step 8's STOP and `/ptp:plan` recommendation are suppressed — the outer
     session continues to the brainstorm-gate and Phase B.
   - Relay Phase A result (brainstorm.md path, not any /ptp:plan recommendation).
5. **Brainstorm-gate:**
   - Read `openspec/changes/<id>/brainstorm.md`. Present → proceed. Missing → STOP.
6. **Phase B — review (the `/ptp:review-brainstorm-full` flow):**
   - Invoke `ptp-run-at-model` at `opus.high`, subagent runs `ptp-review-brainstorm-full` skill.
   - Pass pre-resolved `codex.mode`.
   - Relay Phase B terminal state.
7. **Terminal report** — see *Terminal states* below.
8. **Hard rules** — mirrors `ptp-full`'s hard rules adapted for brainstorm context.

## Terminal states

| Terminal state | Meaning | Next-step recommendation |
|---|---|---|
| `BOTH PHASES DONE` | Both review phases converged | `/ptp:plan <change-id>` |
| `PHASE 1 DONE — CODEX SKIPPED (mode=…)` | Phase 1 converged; Codex skipped per mode | `/ptp:plan <change-id>` |
| `ITERATION CAP REACHED` | Phase 1 hit the cap | Fix open findings → re-run `/ptp:review-brainstorm-full <change-id>` |
| `PHASE 2 ITERATION CAP REACHED` | Phase 1 converged; Phase 2 hit the cap | Fix open findings → re-run `/ptp:review-brainstorm-full <change-id>` |
| Brainstorm-gate STOP | `brainstorm.md` not written after Phase A | Debug → re-run `/ptp:brainstorm <change-id>` |

## Branch-guard ordering

The brainstorm phase writes files, so the branch guard must run before Phase A. The codex.mode
check runs first (abort-guaranteeing — no work done if required + missing codex). The change id
must be allocated before the branch guard (to derive the branch name `ptp/<change-id>`). The outer
session therefore follows this order:

1. Resolve `codex.mode` — if `required` + codex missing, **STOP** (no further steps).
2. Allocate change id (`ptp-change-selector` §4).
3. Branch guard (`ptp-branch-guard`) for the allocated id.
4. Invoke Phase A (brainstorm subagent via `ptp-run-at-model`).

The subagent's own branch guard is a no-op (HEAD is already on the feature branch after step 2).

## Nesting caveat

`ptp-run-at-model` spawns one foreground subagent per call (nesting is one level only). Since Phase A
and Phase B are sequential and each is one `ptp-run-at-model` call, there is no nesting issue — the
outer session calls `ptp-run-at-model` twice in sequence, never concurrently.

## Spec delta

Adds a new `### Requirement: brainstorm-full command` and `### Requirement: ptp-brainstorm-full skill`
section to `openspec/specs/review-brainstorm/spec.md`. No existing requirements are modified.

## Non-obvious wiring

- **`codex.mode` threading:** Resolved in the outer preconditions, passed to the review subagent so
  it does not re-resolve. Prevents a race condition where `codex.mode` changes between phases (very
  unlikely, but consistent with how `ptp-full` works).
- **Branch name at guard time:** The change id is the first thing allocated so the branch guard can
  derive `ptp/<change-id>`. If the user passes a fully-formed id as `$ARGUMENTS` (unlikely for a
  producer command, but possible in a re-run scenario), it is preserved verbatim, consistent with
  `/ptp:plan`'s id-preservation rule.
- **Phase A subagent's own brainstorm-skill invocations:** The Phase A subagent calls
  `superpowers:brainstorming` inline (as the existing `/ptp:brainstorm` does). This is not a nested
  Agent spawn — it is a Skill invocation in the subagent's own context. No nesting concern.
