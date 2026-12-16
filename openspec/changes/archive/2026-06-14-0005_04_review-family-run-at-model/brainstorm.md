# Brainstorm — 0005_04 review family run-at-model

*Autonomous brainstorm written from inside `/ptp:plan` (no user dialogue). Assumptions are
documented inline. Source-of-truth input for `proposal.md` / `design.md` / `tasks.md` / spec delta.*

## Context explored

- Read all 12 review-family command files: `commands/review.md`, `review-loop.md`, `review-full.md`,
  `review-plan.md`, `review-plan-loop.md`, `review-plan-full.md`, `review-fix.md`, `codex-review.md`,
  `codex-review-loop.md`, `codex-review-plan.md`, `codex-review-plan-loop.md`,
  `codex-review-uncommitted.md`.
- Read `skills/ptp-review-loop/SKILL.md` (the shared loop protocol the four `*-loop` commands and
  both `-full` orchestrators drive).
- Read the foundation slice 0005_01: `skills/ptp-run-at-model` contract via
  `openspec/changes/0005_01_shared-run-at-model-skill/design.md` and
  `…/specs/run-at-model/spec.md`, plus its `proposal.md`.

## What we are changing

Make the 12-command review family run its work at a deterministic `opus.high` model/effort by
adopting the shared `ptp-run-at-model` skill (introduced in 0005_01), instead of running at whatever
model/effort the session happens to be set to. This is the largest slice of epic 0005 (12 commands).

Split of the family:

| Class | Commands | Branch guard? |
|-------|----------|---------------|
| WRITE-CAPABLE (apply inline fixes) | `review-loop`, `review-plan-loop`, `codex-review-loop`, `codex-review-plan-loop`, `review-full`, `review-plan-full`, `review-fix` | YES — outer `ptp-branch-guard` before spawn |
| READ-ONLY (never write) | `review`, `review-plan`, `codex-review`, `codex-review-plan`, `codex-review-uncommitted` | NO — per `ptp-branch-guard` read-only exclusion; still wrap at `opus.high` |

## Grounded facts (so apply does NOT add defensive complexity)

1. **No nesting break.** Each command's actual work is one of:
   - invoke the `ptp-review-loop` SKILL (runs **inline**, in the same context — *not* the Agent tool);
   - run an inline review/audit rubric (the read-only Superpowers reviewers); or
   - shell out to `codex exec` as an external **Bash subprocess** (the Codex variants).
   None of these uses the Agent tool, and none launches a Workflow. A skill invocation and a Bash
   subprocess are perfectly legal **inside** a foreground subagent. So all 12 commands wrap cleanly
   in ONE `opus.high` subagent — the one-level Agent/Workflow nesting limit is never reached because
   the inner work uses neither.
2. **The `-full` orchestrators wrap whole.** `review-full` and `review-plan-full` resolve
   `codex.mode` (via `ptp-codex-mode`), run a Superpowers `ptp-review-loop` phase, then —
   mode permitting — a Codex `ptp-review-loop` phase, with a gate that Phase 2 starts only if Phase 1
   converged. *All of this is inline skill + Bash-subprocess work.* Wrapping the entire orchestrator
   (both phases + the gate + the combined summary) in ONE `opus.high` subagent is correct precisely
   because nothing inside spawns an Agent or a Workflow. Apply must NOT split the phases across
   subagents and must NOT add a nesting guard.

## Options for the wrapping boundary

### Option A — Wrap the whole command body in one `opus.high` subagent (RECOMMENDED)

Outer session keeps only the cheap, abort-guaranteeing preconditions (and, for write-capable
commands, the `ptp-branch-guard` preamble). Everything else — selector resolution that needs the
work, the review/loop/orchestrator body, the relay-worthy result — runs inside ONE foreground
`opus.high` subagent. `ptp-run-at-model` already owns the spawn/relay/effort-directive mechanics.

- **Tradeoff:** matches the 0005_01 contract exactly; one spawn per invocation; the relay surfaces
  the subagent's terminal state (review verdict, loop DONE/CAP, refusal). Effort `high` is injected
  as a prompt directive (soft hint). Minimal per-command edit: insert the same wrap step.
- **Reversibility:** high — pure plugin text; revert restores the in-session run.
- **Blast radius:** 12 command files, but each edit is the *same shape*.
- **Why it wins:** it is the pattern 0005_01 designed for, and the grounded facts prove it is safe
  for every command in the family including the orchestrators.

### Option B — Wrap only the `ptp-review-loop` skill invocation (the four `*-loop` commands), leave the rest in-session

Push only the loop body into the subagent; keep the report/next-command in the outer session.

- **Tradeoff:** smaller subagent prompt. Rejected: it splits one logical command across two contexts
  for no benefit, complicates the relay (the loop's terminal table must cross the boundary), and does
  not generalize to the read-only reviewers or the `-full` orchestrators. Inconsistent with the rest
  of the epic.

### Option C — Per-phase wrapping for the `-full` orchestrators (one subagent per phase)

Spawn a separate `opus.high` subagent for the Superpowers phase and another for the Codex phase.

- **Tradeoff:** superficially "isolates" phases. Rejected: it breaks the Phase-1-gates-Phase-2
  convergence contract (the gate decision and the shared combined summary would straddle subagents),
  doubles spawns, and is unnecessary since both phases are inline work that wrap fine together
  (grounded fact #2). Adds exactly the defensive complexity we want to avoid.

**Decision: Option A** for all 12 commands.

## Per-command outer-precondition / branch-guard split (the crux)

The rule (from `ptp-run-at-model`): a guaranteed abort must never spawn a subagent, and the branch
guard must run in the outer session (a subagent cannot launch the `ptp-branch-prep` Workflow). So the
cheap aborts and the write-capable branch guard stay OUTER; the actual work goes in the subagent.

WRITE-CAPABLE (outer = branch guard + cheap aborts; subagent = the work):

- `review-loop`, `review-plan-loop` — outer: `ptp-branch-guard`; change-folder-exists; selector
  resolution/disambiguation. Subagent: `ptp-review-loop` (superpowers, code / artifact).
- `codex-review-loop`, `codex-review-plan-loop` — outer: `ptp-branch-guard`; `codex --version`;
  change-folder-exists; selector resolution. Subagent: `ptp-review-loop` (codex, code / artifact).
- `review-full` — outer: `ptp-branch-guard`; `codex.mode` resolution (via `ptp-codex-mode`,
  including the `required` + codex-missing STOP); change-folder-exists. Subagent: the two-phase
  orchestrator (Phase 1 Superpowers loop, gate, Phase 2 Codex loop per mode, combined summary).
- `review-plan-full` — same as `review-full` but artifact kind.
- `review-fix` — outer: `ptp-branch-guard`. Subagent: locate latest review in conversation +
  confirm (`superpowers:receiving-code-review`) + inline fix + verify + report. (The "latest review"
  lives in the conversation the subagent is handed; the prompt instructs it to operate on the relayed
  review context. Assumption A1 below.)

READ-ONLY (no branch guard; outer = cheap aborts; subagent = the work):

- `review` — outer: change-folder-exists (per change); selector resolution; preserve empty-arg =
  review-all-active default. Subagent: load contract + invoke Superpowers code review + classify +
  outcome.
- `review-plan` — outer: existence; preserve empty-arg = review-all-active default. Subagent: the
  inline artifact rubric + verdict.
- `codex-review`, `codex-review-plan` — outer: `codex --version`; existence; (codex-review-plan
  preserves empty-arg = audit-all). Subagent: build closed-book prompt + `codex exec -s read-only` +
  relay + classify.
- `codex-review-uncommitted` — outer: `codex --version`; **resolve to exactly ONE change** (STOP if
  selector resolves to >1); **non-empty working tree gate** (`git status --porcelain`; STOP if
  empty). Subagent: capture diff/untracked + build prompt + `codex exec` + relay. Never iterates.

## Assumptions

- **A1 — review-fix conversation context.** `review-fix` reads "the latest review in the current
  conversation." Wrapping it in a subagent means the subagent must be handed that review context in
  its prompt. The `ptp-run-at-model` work description for `review-fix` will say: pass the latest
  review's findings (from the outer conversation) into the subagent prompt; if no review is present,
  the STOP precondition can be evaluated in the outer session before spawning (a guaranteed abort) —
  so "no review present → STOP without spawning" is treated as an OUTER cheap abort, consistent with
  the no-spawn-on-guaranteed-abort rule. This keeps review-fix's "runs only on explicit invocation /
  never invents findings" rule intact.
- **A2 — Selector that resolves to multiple changes.** Commands that iterate per change in story
  order keep doing so; the iteration can happen inside the subagent (one subagent runs the whole
  multi-change pass) — this is simplest and preserves per-change reporting. Empty-selector
  *disambiguation* that must STOP and ask the user (e.g. codex-review-uncommitted >1 change) stays an
  OUTER abort.
- **A3 — opus.high is a fixed caller-supplied target** for the whole family (not read from
  effort.md). The review family's quality bar warrants the strongest model; this mirrors how
  `ptp-full-run` runs review at `opus.high`.

## Spec approach

Extend the existing `run-at-model` capability via a spec delta (`## ADDED Requirements`) with a
requirement that the review family runs at `opus.high` via `ptp-run-at-model`, preserving the
read-only vs write-capable branch-guard handling. Scenarios: write-capable (review-loop) runs outer
guard then spawns opus.high; read-only (review) wraps at opus.high with NO guard; a `-full`
orchestrator (review-full) runs both inline phases in ONE opus.high subagent; a codex variant with
`codex --version` missing aborts in the outer session without spawning. **Reference** the
`ptp-codex-mode` contract for the mode decision/skip — do NOT restate it.

## Preserve (only the execution model changes)

Every command's behavior/outputs; `codex.mode` gating incl. the mode-skip success terminal state;
loop semantics (iteration cap 5, rejection carry-over, manual-check/test-only filter); the
read-only-never-fixes rule; the empty-arg = review-all default; codex-review-uncommitted's
single-change-never-iterate constraint. Do NOT modify `ptp-review-loop`, `ptp-codex-mode`, or the
iteration cap. The *only* change is that the work now runs inside an `opus.high` subagent.

## Risks

- **Swallowed STOP / downgraded refusal.** The relay must surface the subagent's terminal state
  verbatim in meaning — a loop ITERATION CAP REACHED, a `NEEDS FIXES` verdict, a `required`+codex
  STOP, codex-review-uncommitted's empty-tree refusal — never reported as success. Covered by the
  `ptp-run-at-model` relay contract; reaffirmed in this slice's requirement.
- **Codex precondition ordering.** `codex --version` for codex variants and `codex.mode` resolution
  for the `-full` orchestrators must stay OUTER aborts so a missing codex never spawns a pointless
  subagent. Explicit in tasks.
- **Orchestrator double-phase.** Must wrap whole (Option A), not per-phase (Option C). Stated as a
  grounded fact so apply does not split.
- **No nesting break** — restated: inline skill + Bash subprocess inside a subagent is legal.

## Version

Bump the patch version in BOTH `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`
from the then-current value. Current is `0.1.8`; 0005_01 bumps to `0.1.9`. The exact target number
for this slice depends on the merge order of the sibling slices in epic 0005, so apply bumps from
whatever the then-current value is — do NOT hardcode.

## Provenance

Depends on `0005_01_shared-run-at-model-skill` (the `ptp-run-at-model` skill + `run-at-model`
capability). Part of epic 0005 (`0005_01`…`0005_05`).
