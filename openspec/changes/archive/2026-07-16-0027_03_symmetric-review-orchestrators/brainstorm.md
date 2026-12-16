# Brainstorm — 0027_03_symmetric-review-orchestrators

## Context / problem

ptp's dual-reviewer orchestrators hardcode phase ordering as **"Superpowers (Claude) loop then
Codex loop."** This appears in:
- The four `*-full` review commands + skills: `commands/review-full.md`,
  `commands/review-plan-full.md`, `commands/review-brainstorm-full.md`,
  `commands/review-prd-full.md`, and skills `ptp-review-brainstorm-full`, `ptp-review-prd-full`,
  plus the shared loop protocol `skills/ptp-review-loop/SKILL.md` (phase labels / markers).
- The `-full` family that runs a `-full` review as a phase: `full`, `full-run`,
  `brainstorm-full`, `prd-full` and skills `ptp-full`, `ptp-full-run`, `ptp-brainstorm-full`,
  `ptp-prd-full`.
- The workflow `workflows/ptp-full-run.js`, whose review-agent prompt literally says
  "Run the review-full protocol (Superpowers loop then Codex loop)" and whose `terminalState`
  enum is `['BOTH_PHASES_DONE','PHASE1_CAP','PHASE2_CAP']` with `superpowersFixes`/`codexFixes`
  fields.

Slice 0027_02 already generalized the *gate primitive* (`ptp-codex-mode`) to a symmetric
"main phase always runs; reviewer phase gated" contract and generalized the skip/terminal
*vocabulary*. This slice rewires the orchestrators' **phase ordering and print sites** to consume
that contract, so review flows run **MAIN-agent loop then REVIEWER-agent loop** — with the default
(`roles.main=claude`) byte-identical to today.

## The mapping

| roles.main | Phase 1 (main, always runs) | Phase 2 (reviewer, gated) | Reviewer gate |
|------------|------------------------------|----------------------------|---------------|
| `claude` (default) | Superpowers (Claude) loop | Codex loop | `codex.mode` (today) |
| `codex` | Codex main loop | Claude (Superpowers) loop | always runs (per 0027_02) |

The structural invariants are preserved symmetrically:
- **Phase 2 starts only if Phase 1 converges.**
- **Mode-skip = gate success.** A reviewer phase skipped by its gate is still gate-success
  (green-class terminal state), and the convergence gates (`/ptp:full` plan-convergence,
  `ptp-full-run`'s review-convergence) treat it as converged.

## Print-site generalization

Terminal-state / skip strings must **name the actual reviewer** instead of hardcoding "Codex":
- Today: `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `Codex phase skipped (mode=…)`,
  `BOTH PHASES DONE`.
- Generalized: name the reviewer that was skipped. When reviewer=codex the strings stay
  **byte-identical** to today (so the default is unchanged). When reviewer=claude, a Claude
  reviewer **always runs**, so the CODEX-SKIPPED state is simply never reached from that direction
  (there is no mode gate for a Claude reviewer) — meaning in practice the skip state remains a
  Codex-only phenomenon and its today-string is preserved. `BOTH PHASES DONE` is reviewer-neutral
  and stays as-is.

Key realization: because a Claude reviewer is never gated (0027_02), the only *skip* terminal
state is still the Codex one. So the generalization is mostly: (a) Phase 1/Phase 2 **content**
becomes main/reviewer rather than Superpowers/Codex, and (b) any place that hardcodes "Superpowers"
as Phase 1 or "Codex" as Phase 2 gains the role-conditional. The skip string can remain
Codex-specific because only a Codex reviewer can be skipped.

## workflows/ptp-full-run.js

The review-agent prompt string and the fix-count field names (`superpowersFixes`/`codexFixes`)
are Claude-main-specific. Generalize the prompt to "main-agent loop then reviewer-agent loop"
and either keep the field names as-is (they are internal telemetry) or rename to
`mainFixes`/`reviewerFixes`. Assumption: keep `terminalState` enum and the `BOTH_PHASES_DONE`
gate-success value unchanged (the machine contract that `ptp-full-run.js` gates on), so the
mode-skip=gate-success mapping from 0027_02 continues to reach the workflow unchanged. Only the
human-facing prompt text and labels are generalized; the machine enum stays stable to avoid
breaking the gate.

## Assumptions (autonomous-mode, documented)

- **Default byte-identical is the hard invariant.** Every terminal state, skip line, convergence
  decision, and the `BOTH_PHASES_DONE` machine value is unchanged when `roles.main=claude`.
- **Claude reviewer always runs** ⇒ no new skip terminal state is introduced for a Claude
  reviewer; the existing CODEX-SKIPPED state stays Codex-specific.
- **Machine enum stability:** `terminalState` values in `ptp-full-run.js` are unchanged; only
  human-facing strings/labels and phase content are generalized. This keeps the convergence gates
  working without a workflow-schema migration.
- The Phase 1 "main" review loop when main=codex uses the Codex review path (the same
  `codex exec` read-only review mechanics `ptp-codex-mode` owns) — but as the *main/Phase-1*
  reviewer rather than the gated Phase-2 reviewer. This is a print/ordering change; the underlying
  Codex-review invocation already exists.

## Options considered

### A. Role-conditional phase ordering in the orchestrators, machine enum unchanged (CHOSEN)
Each orchestrator resolves roles (via 0027_02's contract) and labels/orders Phase 1 = main,
Phase 2 = reviewer; the `BOTH_PHASES_DONE` gate value and convergence semantics are untouched.
Pro: minimal blast radius, default byte-identical, no workflow schema migration. Con: touches many
files (all four `*-full` + family + workflow), but each edit is small and mechanical.

### B. Rename the machine `terminalState` enum to be role-neutral
Rename `BOTH_PHASES_DONE`→something, add role-specific skip states. Rejected: churns the machine
contract `ptp-full-run.js` gates on, risks the convergence-gate success mapping, and adds no user
value since `BOTH PHASES DONE` is already reviewer-neutral.

### C. Introduce a brand-new set of orchestrator commands for the reversed direction
Rejected: duplicates eight orchestrators, doubling maintenance; the direction is a parameter, not
a new command family.

## Chosen design (summary)

Rewire all eight orchestrators + `ptp-review-loop` labels + `ptp-full-run.js` prompt/labels to:
1. Resolve roles once (per 0027_02's symmetric contract).
2. Phase 1 = main-agent review loop (always runs); Phase 2 = reviewer-agent review loop (gated
   per 0027_02).
3. Preserve "Phase 2 only if Phase 1 converges" and "mode-skip = gate success" symmetrically.
4. Print sites name the actual reviewer; reviewer=codex strings stay byte-identical to today;
   `BOTH PHASES DONE` and the machine `BOTH_PHASES_DONE` value are unchanged.

## Risks

- **Default drift** across many files — mitigation: named byte-identical requirement + the
  reviewer=codex strings are preserved verbatim; a grep asserts the today-strings still exist.
- **Breaking the convergence gate** — mitigation: keep the machine `terminalState` enum values
  unchanged; only human labels/prompt text change.
- **Half-generalized print sites** — mitigation: enumerate every hardcoded "Superpowers"/"Codex"
  phase reference in the eight files + workflow and make each role-conditional.

## Success criteria

- All eight orchestrators + `ptp-review-loop` + `ptp-full-run.js` order phases as main-then-
  reviewer.
- Default (`roles.main=claude`): byte-identical terminal states, skip lines, convergence
  decisions, and machine enum values.
- Reversed (`roles.main=codex`): Phase 1 = Codex main loop, Phase 2 = gated Claude loop; labels
  name the actual reviewer; Claude reviewer always runs.
- Convergence gates and mode-skip=gate-success hold symmetrically.
