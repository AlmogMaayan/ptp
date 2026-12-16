# Design — 0011_01_review-brainstorm-command

## Component map

```
/ptp:review-brainstorm  (commands/review-brainstorm.md, thin)
      │  outer abort-preconditions (selector disambiguation that STOPs; empty-arg default)
      │  invokes ptp-run-at-model at opus.high
      ▼
ptp-run-at-model  (existing skill)
      │  spawns ONE foreground opus subagent (high effort directive), read-only → no branch guard
      ▼
ptp-review-brainstorm  (skills/ptp-review-brainstorm/SKILL.md, the substance)
      ├── locate brainstorm   → openspec/changes/<id>/brainstorm.md (preferred)
      │                          → openspec/brainstorms/*-brainstorm.md (fallback)
      ├── run rubric           → existence / ≥2 options+tradeoffs / recommendation /
      │                          assumptions / scope / spec-interaction / handoff
      ├── classify             → Critical / High / Medium / Low
      ├── verdict              → PASS / WARN / FAIL
      └── report + next step   → PASS → /ptp:plan <id>; WARN/FAIL → re-run /ptp:brainstorm
```

This mirrors `commands/review-plan.md` (read-only audit wrapped at `opus.high` via
`ptp-run-at-model`) and the `commands/config.md` → `skills/ptp-config/SKILL.md` thin-command split
(command is a front door, skill is the single source of truth). The one structural addition over
review-plan is the **locate-the-brainstorm** precondition, because a brainstorm lives in one of two
places rather than a fixed artifact folder.

## Control flow (who runs what, in what order)

review-plan establishes the ordering this command copies:

1. **Outer session (the command file).** Run only the cheap, abort-guaranteeing preconditions:
   - **Selector resolution & STOP-and-ask disambiguation** — resolve `$ARGUMENTS` via
     `ptp-change-selector`. If it is ambiguous in a way that must STOP and ask the user, the outer
     session does that (the subagent is non-interactive and cannot ask). Preserve review-plan's
     empty-argument default: omitting `$ARGUMENTS` reviews **all active changes'** brainstorms.
   - The outer session does **not** run a branch guard — this command is read-only (like the five
     read-only reviewers and `/ptp:status`).
2. **`ptp-run-at-model` at `opus.high`.** Invoke the skill with target `opus.high` and the work
   being "run the `ptp-review-brainstorm` skill over the already-resolved scope." It spawns one
   foreground `opus` subagent (high effort directive) which performs the locate → rubric → verdict
   → report, **editing nothing**, and relays its terminal result per `ptp-run-at-model`'s *Result
   relay*. The subagent prompt notes its own branch-guard check is moot (read-only command — no
   guard ran outer, none should run inner) and it must not launch `ptp-branch-prep`.
3. **Relay.** The session surfaces the subagent's result verbatim in meaning.

The per-change **brainstorm-file existence** check is part of the rubric (a missing file is a
Critical finding, not an abort), so it runs **inside** the subagent, not as an outer abort
precondition — review-plan does the same with its per-change artifact load.

## Locating the brainstorm (the piece review-plan doesn't have)

Mirror `/ptp:plan`'s Preconditions ordering:

1. If the resolved scope is a **change id**, prefer `openspec/changes/<change-id>/brainstorm.md`
   (the `/ptp:brainstorm` output and the direct `/ptp:plan` source).
2. If that change-scoped file is **absent**, fall back to a general
   `openspec/brainstorms/*-brainstorm.md` (the `/ptp:brainstorm-only` output) **only if** exactly one
   such general file is **unambiguously associated** with the change. The skill defines association
   deterministically: a general file is associated iff it names the change id (or its
   `NN_` story / `epic:` token) in its filename or its body — and **exactly one** general file
   matches. Zero matches, or two-or-more matches (ambiguous), means **no** fallback: the missing
   change-scoped brainstorm is the finding (Critical — "no brainstorm to review"). The skill states
   this rule so the apply step does not have to invent an association heuristic.
3. For the **empty-argument** default, the scope is every active change; review each active
   change's `brainstorm.md`. A general `openspec/brainstorms/` file with no change folder is out of
   scope entirely (no change id to key on). The command is **selector-only** — `ptp-change-selector`
   resolves change selectors, not file paths — so a general file is reviewed **only** through the
   deterministic association fallback (step 2) for a resolved change; there is no standalone
   file-path entry point.

## The rubric (retargeted from review-plan, NOT copied)

| # | Check | Worst severity if failed |
|---|-------|--------------------------|
| 1 | Existence & non-placeholder — file exists, real content (not an empty stub / restated heading) | Critical (missing) / High (placeholder) |
| 2 | ≥2 real options with tradeoffs — each with the four axes (what it changes / risk-blast-radius / effort / reversibility) **and** interaction-with-existing-specs; a single option is OK only with an explicit reasoned "only one viable" | High (no real second option) / Medium (thin tradeoffs) |
| 3 | Clear recommendation with rationale — one option marked recommended, says *why* | High (no recommendation) / Medium (no rationale) |
| 4 | Assumptions documented — autonomous choices captured inline | Medium |
| 5 | Scope / blast-radius addressed | Medium |
| 6 | Interaction with existing specs considered | Medium |
| 7 | Usable handoff to `/ptp:plan` — enough substance to transcribe without re-deciding direction | High (unusable) / Medium (gaps) |

**Classification (vocabulary shared with `/ptp:review-plan`, retargeted):**
- **Critical** — brainstorm file missing entirely (nothing to review; `/ptp:plan` has no source).
- **High** — placeholder/empty content; no real second option (and no "only one viable" rationale);
  no recommendation; not a usable handoff.
- **Medium** — shallow tradeoffs, recommendation without rationale, undocumented assumptions,
  scope/blast-radius unaddressed, spec-interaction not considered, usable-but-gappy handoff.
- **Low** — nits: wording, formatting, ordering.

**Verdict:** PASS — no Critical or High. WARN — High present, no Critical. FAIL — any Critical.

## Deliberate difference from review-plan: NO `openspec validate`

review-plan's rubric step 1 runs `npx -y openspec validate <id> --strict` against the change's
proposal/spec. A brainstorm precedes any proposal/spec, so **there is nothing to validate**. The
skill omits that step and **states the omission explicitly**, so a maintainer does not "fix" the
skill by adding a validate call that would error (no proposal to validate).

## Report shape

- **Single change/file:** findings grouped by severity → verdict → next step. PASS →
  `/ptp:plan <change-id>`. WARN/FAIL → re-run `/ptp:brainstorm` to revise (never hand-edit the
  brainstorm here — mirrors review-plan's "report, don't fix").
- **All changes (empty argument):** a summary table (`change-id → PASS/WARN/FAIL` + finding counts)
  first, then a detail block for each non-PASS change. PASS changes need no detail.

## Read-only contract

`/ptp:review-brainstorm` performs **no** git operations, runs **no** `ptp-branch-guard`, edits no
file, and triggers no other ptp command. It reads the brainstorm (and existing specs/changes for
context) and reports. This is the same read-only posture as `/ptp:review-plan`, the other read-only
reviewers, and `/ptp:status`, all of which are exempt from the branch guard.

## Files

- **Create:** `skills/ptp-review-brainstorm/SKILL.md` — locate + rubric + classify + verdict +
  report methodology (the substance).
- **Create:** `commands/review-brainstorm.md` — thin front door: outer preconditions, then
  `ptp-run-at-model` at `opus.high` delegating to the skill.
- **Modify:** `README.md` — document `/ptp:review-brainstorm` (Step 1 area + Quick-reference card),
  add the `ptp-review-brainstorm` Skills-table row, and update the **Step 4 — Review** family blurb's
  read-only-reviewer count (`five` → `six`, both occurrences) since `/ptp:review-brainstorm` is a
  sixth read-only, no-branch-guard, `opus.high`-via-`ptp-run-at-model` reviewer that the blurb
  describes.
- **Modify:** `.claude-plugin/plugin.json` — `.version` `0.1.21 → 0.1.22`.
- **Modify:** `.claude-plugin/marketplace.json` — `.plugins[0].version` `0.1.21 → 0.1.22`.
- **Create:** `specs/review-brainstorm/spec.md` — new capability spec delta.

## Test plan

These are documentation (markdown) and manifest (JSON) artifacts — there is no executable test
suite. Verification is by contract review plus a manifest-consistency check:

- Confirm `commands/review-brainstorm.md` matches the house thin-command shape (frontmatter
  `description` + `argument-hint`; read-only wrapping prose invoking `ptp-run-at-model` at
  `opus.high`; `## Hard rules` read-only).
- Confirm `skills/ptp-review-brainstorm/SKILL.md` states the locate-the-brainstorm ordering, the
  full rubric, the Critical/High/Medium/Low classification, the PASS/WARN/FAIL verdict, the report
  shape, and the explicit **no-`openspec validate`** difference, and is marked read-only.
- Confirm `README.md` documents `/ptp:review-brainstorm` and the `ptp-review-brainstorm` skill, and
  that the Step 4 review-family blurb's read-only-reviewer count was bumped to `six` (no stale `five`
  remains).
- Grep both manifests and confirm each reads `0.1.22` (no `0.1.21` remains).
- `npx -y openspec validate 0011_01_review-brainstorm-command --strict` passes.

## Rollback

Read-only, purely additive. Rollback = delete `commands/review-brainstorm.md` and
`skills/ptp-review-brainstorm/`, revert the README entries, revert both manifests to `0.1.21`, and
drop the spec delta. No data or state migration.
