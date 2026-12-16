# Design — 0030_02_prd-full-model-tag

This is a documentation change to two Markdown protocol files (the `/ptp:prd-full` command + its
orchestration skill), one sentence in a third (the single-source skill), and a version bump. There is no
executable code. The substance is (a) getting the outer-session precondition ordering right for an
**epic-selector** command that can target multiple epics, and (b) preserving the "reference, never
restate" single-source discipline. It is the structurally-analogous sibling of `0030_01`
(`/ptp:brainstorm-full`), differing only in the argument shape (epic selector vs. free-text/id) and the
multi-epic loop.

## Component interactions

```
user: /ptp:prd-full model:sonnet.medium epic:0031
  │
  ▼
commands/prd-full.md  (OUTER SESSION — preconditions, in order)
  1. resolve codex.mode        ── guaranteed-abort (required + no codex → STOP, zero work)
  2. parse model: override     ── NEW: cheap read-only parse
        ├─ Absent  → target = opus.high ;         $ARGUMENTS unchanged
        ├─ 1 valid → target = <model>.<effort> ;  strip token from $ARGUMENTS
        └─ Invalid → STOP (report candidate(s) + enums)   ← before steps 3 & 4
  3. resolve epic selector     ── over token-free $ARGUMENTS (ptp-prd projection);
                                  nothing-to-do → exit WITHOUT cutting a branch
  4. branch guard              ── cut ptp/<epic-branch> if on master
  │
  ▼   pass: resolved epic(s), original selector, codex.mode decision, RESOLVED TARGET
skills/ptp-prd-full/SKILL.md   (per epic, in sequence for a multi-epic selector)
  Phase A: ptp-run-at-model at the resolved target → ptp-prd (author)
  prd-gate
  Phase B: ptp-run-at-model at the resolved target → ptp-review-prd-full (review)
  → next epic, same resolved target
```

The token flows exactly like `commands/prd.md`'s outer-session parse (the epic-selector reference),
except `prd-full` threads the resolved `target` into an orchestration skill (as `/ptp:prd` threads it
into `ptp-prd`), and that one target drives **both phases for every epic**.

## Why the parse is precondition 2 (not 1, not inside the skill)

- **Not inside the skill.** `ptp-run-at-model`'s "Strip-before-use ordering" requires the parse-and-strip
  to run in the outer session **before** the command's own branch-name derivation and branch guard.
  `commands/prd-full.md` resolves the epic selector (which drives the branch name) and runs the branch
  guard as outer preconditions before invoking the skill, so an invalid token must abort *before* that —
  inside the skill is too late.
- **Not precondition 1.** `codex.mode`'s `required`-with-no-codex STOP is the cheapest guaranteed abort
  (a pure config/PATH check that spawns nothing and cuts nothing) and is documented as running first
  "because it is the only guaranteed-abort condition." Leaving it first is correct. Both it and the
  `model:` invalid-token STOP are pre-branch, pre-spawn aborts, so their relative order is behaviorally
  irrelevant — but keeping "codex.mode first" minimizes churn.
- **Before the epic-selector resolution (precondition 3).** So a stripped token is never fed into the
  selector classification or the branch-name derivation, and an invalid token aborts before the
  resolve/project step runs.

## Data / contract changes

- **New skill input:** `ptp-prd-full` gains a `target` input (a `<model>.<effort>` literal, `opus.high`
  by default), resolved once and reused for every epic. Contract mirrors `ptp-prd`'s `target` input in
  shape, plus the multi-epic reuse note.
- **Changed invocation targets:** Phase A and Phase B `ptp-run-at-model` calls change from the literal
  `opus.high` to the resolved `target`, for every epic in the loop.
- **No change** to Phase A/B logic, the prd-gate, the multi-epic ordering, the terminal report, or the
  hard rules.

## Reference-only discipline (the single-source invariant)

The grammar, two-stage detect-then-validate, refusal contract, and strip-before-use ordering are defined
once in `skills/ptp-run-at-model/SKILL.md`. This change adds **no** new copy of any of that.
`commands/prd-full.md`'s new step says, in effect, "parse per `ptp-run-at-model`'s override section" with
only the three outcome bullets (Absent / one-valid / Invalid) that the reference command
`commands/prd.md` also carries locally — those bullets are the command's own outcome wiring, not a
restatement of the grammar.

## Spec delta

A `run-at-model` capability delta adds one requirement — "prd-full honors the model: override token" —
with scenarios for absent / valid / invalid / multi-epic-uniformity / reference-not-restate, mirroring
the `0030_01` delta's brainstorm-full requirement. `run-at-model` is the capability that owns "which
commands run at what target via ptp-run-at-model."

## Dependency handling (0030_01)

Two shared, additive touches — not code:

1. **Supporting-callers sentence in `ptp-run-at-model`.** `0030_01` adds `/ptp:brainstorm-full`; this
   slice appends `/ptp:prd-full`. The edit is additive to one sentence; applied in story order this slice
   appends to `0030_01`'s result. If `0030_01` has not landed, this slice adds both entries so the
   enumeration is complete — the spec delta's requirement asserts the final enumeration lists all four
   callers, which is satisfied either way.
2. **Version bump.** This slice bumps from whatever `0030_01` landed (e.g. `0.2.1` → `0.2.2`).

The command+skill files are disjoint from `0030_01`'s, so there is no code conflict.

## Test / verification plan

No automated tests (Markdown protocol files). Verification is by reading the edited files against the
success criteria in `proposal.md`, plus `npx -y openspec validate 0030_02_prd-full-model-tag --strict`.
Manual read-throughs confirm: (1) the parse precedes the epic-selector resolution + branch guard;
(2) no grammar is restated; (3) both phases receive the resolved target for every epic; (4) the
supporting-callers sentence lists `/ptp:prd-full`; (5) versions match across `plugin.json` +
`marketplace.json` and a README row exists.

## Rollback plan

Revert the Markdown edits and the version bump. No data, no migration, no persisted state — rollback is a
pure `git revert`.
