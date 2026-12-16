# Proposal — 0005_04 review family run-at-model

## Why

The 12-command review family runs its work at whatever model/effort the session happens to be set
to, so review quality is non-deterministic and depends on the human remembering to switch models.
Slice 0005_01 introduced `ptp-run-at-model`, the shared skill that runs a command's work in a
sub-context at a caller-named model; this slice adopts it across the review family at `opus.high` so
the review orchestration always runs at the strongest model. (For the Codex variants this means the
Claude-side work — closed-book prompt construction, independent finding confirmation, classification,
and relay — runs at `opus.high`; the external `codex exec` subprocess remains governed by its own
`codex` CLI configuration, which this slice does not change.)

## What Changes

- Adopt `ptp-run-at-model` at `opus.high` in all 12 review-family commands so each command's work
  runs in one foreground subagent: `review`, `review-loop`, `review-full`, `review-plan`,
  `review-plan-loop`, `review-plan-full`, `review-fix`, `codex-review`, `codex-review-loop`,
  `codex-review-plan`, `codex-review-plan-loop`, `codex-review-uncommitted`.
- Keep the existing `ptp-branch-guard` preamble outer for the 7 write-capable commands; the 5
  read-only commands run no branch guard but still wrap at `opus.high`.
- Extend the `run-at-model` spec capability (ADDED Requirements) to document the review-family wrap,
  the read-only vs write-capable split, the whole-orchestrator wrap for `-full`, and the outer
  abort-precondition rule. The `ptp-codex-mode` contract is referenced, not duplicated.
- Add a README note that the review family runs at `opus.high` via `ptp-run-at-model`.
- Bump the plugin patch version in **both** `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` from the then-current value (see Design).
- Non-breaking: no command's behavior, outputs, gating, or loop semantics change — only the execution
  model (work now runs in an `opus.high` subagent).

## Context

The review family is the dual-reviewer heart of ptp. The four `*-loop` commands and both `-full`
orchestrators drive the shared `ptp-review-loop` skill (`skills/ptp-review-loop/SKILL.md`); the
read-only reviewers (`commands/review.md`, `commands/review-plan.md`) run an inline rubric or the
Superpowers code-review skill; the Codex variants (`commands/codex-review.md`,
`commands/codex-review-plan.md`, `commands/codex-review-uncommitted.md`, and the codex `*-loop`
variants) shell out to `codex exec` as a Bash subprocess. Today all of this runs in-session at the
session's model/effort.

Slice 0005_01 added `skills/ptp-run-at-model/SKILL.md` and the `run-at-model` capability
(`openspec/changes/0005_01_shared-run-at-model-skill/specs/run-at-model/spec.md`): the outer session
runs cheap abort-preconditions then (write-capable only) `ptp-branch-guard`, then spawns one
foreground Agent-tool subagent at the caller's model with effort as a prompt directive, and relays
the terminal result. This slice is the largest consumer of that contract — 12 commands at once — and
the one with the most interaction surface (the read-only vs write-capable split and the dual-reviewer
orchestrators).

## Goals

- All 12 review-family commands run their work via `ptp-run-at-model` at `opus.high`, with the same
  observable behavior, outputs, and (for loop/orchestrator commands) convergence semantics as before.
- The 7 write-capable commands keep their `ptp-branch-guard` preamble in the outer session before the
  spawn; the 5 read-only commands run no branch guard but still wrap at `opus.high`.
- The cheap abort-preconditions (`codex --version`, `codex.mode` resolution for `-full`,
  change-folder existence, selector disambiguation, codex-review-uncommitted's single-change +
  non-empty-tree gate) stay outer so a guaranteed abort never spawns a subagent.
- The `run-at-model` spec capability documents the review-family wrap, the split, the whole-
  orchestrator wrap, and the outer-precondition rule, referencing (not duplicating) `ptp-codex-mode`.
- Both manifests are bumped to the slice's patch version; README notes the review-family target.

## Non-goals

- Changing **what** any command does — only **which model** runs it. Loop semantics (iteration cap 5,
  rejection carry-over, manual-check/test-only filter), the `codex.mode` gating incl. the mode-skip
  success terminal state, the read-only-never-fixes rule, the empty-argument review-all-active
  default, and codex-review-uncommitted's single-change-never-iterate constraint are all preserved.
- Modifying `skills/ptp-review-loop/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, or the iteration cap.
- Modifying `skills/ptp-run-at-model/SKILL.md` itself (that is 0005_01's; this slice only consumes it).
- Migrating non-review commands: archive/master (0005_01), deploy trio (0005_02), plan family
  (0005_03), apply (0005_05). The `full`/`full-plan`/`full-run` family is out of scope for the epic.
- Splitting the `-full` orchestrators across multiple subagents or adding nesting guards.

## Alternatives considered

1. **Wrap the whole command body in one `opus.high` subagent (chosen).** Outer session keeps only the
   cheap aborts (+ write-capable branch guard); the entire review/loop/orchestrator body runs in one
   foreground subagent via `ptp-run-at-model`. Tradeoff: exactly the 0005_01 pattern; one spawn per
   invocation; uniform per-command edit; relay surfaces the terminal state. Reversibility high (pure
   plugin text). Won because the grounded facts prove every command in the family — including the
   orchestrators — wraps cleanly (inline skill + Bash subprocess, no nested Agent/Workflow).
2. **Wrap only the `ptp-review-loop` invocation, leave report/next-command in-session.** Tradeoff:
   smaller subagent prompt. Rejected: splits one logical command across two contexts for no benefit,
   complicates the relay (the loop's terminal table must cross the boundary), and does not generalize
   to the read-only reviewers or the `-full` orchestrators.
3. **Per-phase wrapping for the `-full` orchestrators (one subagent per phase).** Tradeoff:
   superficially isolates the Superpowers and Codex phases. Rejected: breaks the
   Phase-1-gates-Phase-2 convergence contract (the gate decision and shared combined summary would
   straddle subagents), doubles spawns, and is unnecessary since both phases are inline work that
   wrap fine together — it adds exactly the defensive complexity we want to avoid.

## Design

See `design.md` for the full drill-down. Summary:

- **Uniform per-command edit:** after each command's outer abort-preconditions (and, for write-capable
  commands, the existing "Branch safety (first step)" `ptp-branch-guard` preamble), the command
  invokes `ptp-run-at-model` at `opus.high` to run its existing body (the `ptp-review-loop` skill
  invocation, the inline review rubric, or the `codex exec` protocol) in the subagent. The relay
  surfaces the subagent's terminal state (`completed` / `refused` / `needs-human-action`).
- **No nesting break (grounded fact):** the inner work is inline skill invocation or a `codex exec`
  Bash subprocess — neither uses the Agent tool nor launches a Workflow, so all 12 wrap inside ONE
  foreground subagent. Apply must NOT add nesting guards or defensive complexity.
- **`-full` orchestrators wrap whole (grounded fact):** `review-full` / `review-plan-full` run both
  inline phases + the gate + the combined summary inside ONE `opus.high` subagent. Apply must NOT
  split phases across subagents.
- **Outer vs subagent split** is enumerated per command in `tasks.md`, grouped write-capable vs
  read-only. Safe default: branch guard (write-capable) + cheap aborts outer; the actual work in the
  subagent.

## Risks & edge cases

- **Swallowed STOP / downgraded refusal.** The relay must surface the subagent's terminal state
  verbatim in meaning — a loop `ITERATION CAP REACHED`, a Codex `NEEDS FIXES`/`FIX BEFORE COMMIT`
  verdict, the `required`+codex STOP, codex-review-uncommitted's empty-tree refusal — never reported
  as success. Covered by the `ptp-run-at-model` relay contract and reaffirmed in this slice's
  requirement.
- **Codex precondition ordering.** `codex --version` (codex variants) and `codex.mode` resolution
  (`-full`) must stay OUTER aborts so a missing codex never spawns a pointless subagent. Explicit in
  tasks and the spec's outer-precondition scenario.
- **Orchestrator double-phase.** Must wrap whole (alternative 1), not per-phase (alternative 3).
- **review-fix conversation context.** review-fix operates on the latest review in the conversation;
  "no review present → STOP" is an outer abort (no spawn). When a review IS present, its findings are
  handed into the subagent prompt so confirm/fix runs at `opus.high`. The "runs only on explicit
  invocation / never invents findings" rule is preserved.
- **Read-only behavior unchanged.** Wrapping a read-only reviewer at `opus.high` changes only the
  model running the review — no fixes, no writes, empty-arg review-all and single-change constraints
  intact.

## Impact

- **Affected specs:** extends capability `run-at-model` (spec delta `## ADDED Requirements`). No
  change to `codex-mode`, `config`, `archive`, or `deploy` specs.
- **Affected commands:** the 12 review-family `commands/*.md` files (execution model only).
- **Unchanged skills:** `ptp-review-loop`, `ptp-codex-mode`, `ptp-run-at-model`, `ptp-branch-guard`.
- **Backwards compatibility:** N/A — pre-production plugin. No interface or argument changes; commands
  are invoked identically.
- **Docs:** README gains a note that the review family runs at `opus.high` via `ptp-run-at-model`.
- **Versioning:** patch bump in both manifests from the then-current value (current `0.1.8`; 0005_01
  bumps to `0.1.9`; this slice bumps from whatever is current at merge time — not hardcoded).

## Success criteria

- All 12 review-family command files invoke `ptp-run-at-model` at `opus.high` to run their work.
- The 7 write-capable commands still carry the `ptp-branch-guard` "Branch safety" preamble (outer);
  the 5 read-only commands carry no branch guard.
- Each command's existing preconditions, gates, outputs, `codex.mode` gating, and loop/convergence
  semantics are intact; codex-review-uncommitted still resolves to exactly one change and never
  iterates; the empty-argument review-all-active default is preserved on review / review-plan /
  codex-review-plan.
- `skills/ptp-review-loop/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, and the iteration cap are
  unchanged by this slice.
- The `run-at-model` spec delta validates: `npx -y openspec validate
  0005_04_review-family-run-at-model --strict` passes.
- Both manifests read the bumped patch version; README has the review-family `opus.high` note.

## Source

- `openspec/changes/0005_04_review-family-run-at-model/brainstorm.md` (the brainstorm source for this
  proposal).
- Depends on `0005_01_shared-run-at-model-skill` (provides the `ptp-run-at-model` skill and the
  `run-at-model` capability). Part of epic 0005 (`0005_01`…`0005_05`); this is slice `0005_04` (the
  review family). Sibling slices: `0005_02` (deploy trio), `0005_03` (plan family), `0005_05` (apply).
