# Design — 0030_01_brainstorm-full-model-tag

This is a documentation change to two Markdown protocol files (a command + its orchestration skill),
one sentence in a third (the single-source skill), and a version bump. There is no executable code. The
substance is (a) getting the outer-session precondition ordering right and (b) preserving the
"reference, never restate" single-source discipline.

## Component interactions

```
user: /ptp:brainstorm-full model:fable.high <request>
  │
  ▼
commands/brainstorm-full.md  (OUTER SESSION — preconditions, in order)
  1. resolve codex.mode        ── guaranteed-abort (required + no codex → STOP, zero work)
  2. parse model: override     ── NEW: cheap read-only parse
        ├─ Absent  → target = opus.high ;         $ARGUMENTS unchanged
        ├─ 1 valid → target = <model>.<effort> ;  strip token from $ARGUMENTS
        └─ Invalid → STOP (report candidate(s) + enums)   ← before steps 3 & 4
  3. allocate change id        ── over token-free $ARGUMENTS (no token in derived <desc>)
  4. branch guard              ── cut ptp/<change-id> if on master
  │
  ▼   pass: request, change-id, codex.mode decision, RESOLVED TARGET
skills/ptp-brainstorm-full/SKILL.md
  Phase A: ptp-run-at-model at the resolved target → brainstorm subagent
  brainstorm-gate
  Phase B: ptp-run-at-model at the resolved target → ptp-review-brainstorm-full
```

The token flows exactly like the reference `/ptp:brainstorm` → (implicit) target path, except
`brainstorm-full` threads the resolved `target` into an orchestration skill (as `/ptp:prd` threads it
into `ptp-prd`), and that one target drives **both** phases.

## Why the parse is precondition 2 (not 1, not inside the skill)

- **Not inside the skill.** `ptp-run-at-model`'s "Strip-before-use ordering" requires the parse-and-strip
  to run in the outer session **before** the command's own branch-name derivation and branch guard.
  `commands/brainstorm-full.md` runs the branch guard as an outer precondition before invoking the
  skill, so an invalid token must abort *before* that — inside the skill is too late.
- **Not precondition 1.** `codex.mode`'s `required`-with-no-codex STOP is the cheapest guaranteed abort
  (a pure config/PATH check that spawns nothing and cuts nothing) and is documented as running "first
  because it is the only guaranteed-abort condition." Leaving it first is correct. Both it and the
  `model:` invalid-token STOP are pre-branch, pre-spawn aborts, so their relative order is
  behaviorally irrelevant — but keeping the existing "codex.mode first" wording minimizes churn.
- **Before change-id allocation (precondition 3).** So a stripped token never contaminates the
  `<desc>` derived from `$ARGUMENTS`, and an invalid token aborts before any id is allocated.

## Data / contract changes

- **New skill input:** `ptp-brainstorm-full` gains a `target` input (a `<model>.<effort>` literal,
  `opus.high` by default). Contract mirrors `ptp-prd`'s `target` input verbatim in shape.
- **Changed invocation targets:** Phase A and Phase B `ptp-run-at-model` calls change from the literal
  `opus.high` to the resolved `target`.
- **No change** to Phase A/B logic, the brainstorm-gate, the terminal report, or the hard rules.

## Reference-only discipline (the single-source invariant)

The grammar, two-stage detect-then-validate, refusal contract, and strip-before-use ordering are
defined once in `skills/ptp-run-at-model/SKILL.md`. This change adds **no** new copy of any of that.
`commands/brainstorm-full.md`'s new step says, in effect, "parse per `ptp-run-at-model`'s override
section" with only the three outcome bullets (Absent / one-valid / Invalid) that the reference command
`commands/brainstorm.md` also carries locally — those bullets are the command's own outcome wiring, not
a restatement of the grammar.

## Spec delta

A `run-at-model` capability delta adds one requirement — "brainstorm-full honors the model: override
token" — with scenarios for absent / valid / invalid, mirroring the `0028_01` delta's brainstorm
requirement. `run-at-model` is the capability that owns "which commands run at what target via
ptp-run-at-model," so the override extension belongs there (the same capability `0028_01` modified).

## Test / verification plan

No automated tests (Markdown protocol files). Verification is by reading the edited files against the
success criteria in `proposal.md`, plus `npx -y openspec validate 0030_01_brainstorm-full-model-tag
--strict`. Manual read-throughs confirm: (1) the parse precedes change-id allocation + branch guard;
(2) no grammar is restated; (3) both phases receive the resolved target; (4) the supporting-callers
sentence lists `/ptp:brainstorm-full`; (5) versions match across `plugin.json` + `marketplace.json` and
a README row exists.

## Rollback plan

Revert the Markdown edits and the version bump. No data, no migration, no persisted state — rollback is
a pure `git revert`.
