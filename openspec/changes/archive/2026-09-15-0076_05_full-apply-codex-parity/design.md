# Design — 0076_05_full-apply-codex-parity

## Decisions

**Single-contract, consumed by reference.** There is exactly one Codex resolution contract
for this epic: `0076_01` (tier keys), `0076_02` (per-command-tier classification →
consumption in `ptp-run-at-model`'s `main==codex` branch, flat
`codex.model`/`codex.reasoningEffort` as the unconfigured fallback), and `0076_03` (the
change's own Codex `effort.md` line, preferred over the tier default). `/ptp:apply` consumes
it via `ptp-run-at-model`. This slice makes the `full`/`full-apply` path consume the **same**
contract so the two cannot drift.

The full family deliberately does not use `ptp-run-at-model` (one invocation is one
foreground main run — it cannot be looped per story inside a workflow — and the workflow
sandbox has no file/config access). So the slice **replicates the mechanism** the Claude arm
already uses: the launcher resolves per story and passes the result in `args.stories`; the
workflow injects it into the agent prompt. Launcher text **references** the contract ("resolve
exactly as `ptp-run-at-model`'s `main==codex` branch resolves `/ptp:apply`") rather than
restating tier keys or the classification — a second copy is what drifts.

**Review target is a tier default, not a floored `effort.md` line.** The Claude review target
floors the apply target at `sonnet`/`high` over `haiku < sonnet < opus`. Codex model values
are free-form strings with no CLI enum (verified against `codex-cli 0.154.0`), so there is no
ordering to floor. The judgment tier default (`0076_01`) is the structural replacement: Codex
**apply** target is axis-2 (per-change `effort.md`); Codex **review** target is axis-1
(judgment tier, per-command).

## Alternatives

1. **Agent re-implements tier + `effort.md` resolution itself** — rejected: a second copy of
   `ptp-run-at-model`'s logic, the exact drift this slice prevents.
2. **Launcher calls `ptp-run-at-model` per story** — rejected: the full family does not use
   that skill, and one invocation is one foreground main run (not loopable per story). The
   launcher consumes the contract by reference instead.
3. **Workflow resolves the target itself** — impossible: no file/config access in the sandbox,
   which is why the Claude line is resolved in the launcher today.

## Interfaces

`args.stories` entries gain four **optional** fields: `codexApplyModel`, `codexApplyEffort`,
`codexReviewModel`, `codexReviewEffort`.

- **Producer:** the launcher populates them only when `roles.main` resolves to `codex`; under
  `claude` it omits them.
- **Consumer:** the workflow reads each with the same forgiving discipline as
  `reviewModel`/`reviewEffort` (trim a string, else absent). One new helper
  (`codexDispatchDirective`) renders a directive naming only the set dimensions; it is emitted
  into `applyPrompt` iff an apply field is present, and into `reviewPromptLines()` (first spawn
  **and** escalated re-spawn) iff a review field is present.
- **Agents:** `agents/ptp-apply.md` and `agents/ptp-review.md` gain an optional
  prompt-supplied Codex dispatch target, reusing the existing input pattern (`effort level`,
  `workspace root`).
- **`effort.md` parse:** the launcher reads the story's Codex `effort.md` line using
  `0076_03`'s own location and parse rule. This slice defines no format — Codex model strings
  contain dots and dashes, so the parse is `0076_03`'s to own.

**Why the agents must change (proof).** `agents/ptp-apply.md` (lines 98-109) builds
`codex exec -s workspace-write [ -m <model> ] [ -c model_reasoning_effort=<effort> ]` from
flat `codex.*`; `agents/ptp-review.md` assembles its read-only review and write-capable fix
shell-out the same way. The Codex model is **not** the `agent()` `model` parameter (that is
the Claude harness enum), so the resolved target cannot be delivered by the `agent()` call —
it must arrive in the prompt and the agent must prefer it.

## Invariants

- **Byte-identical under `roles.main=claude`.** No Codex fields ⇒ no directive ⇒ prompts,
  schemas, return shape, halt/escalation, and telemetry are exactly as today.
- **Escalation coverage for free.** The escalated review re-spawn reuses
  `reviewPromptLines()`, so injecting there covers both review spawns with one edit. The
  escalation still concerns the Claude reviewer ladder (Phase 2 reviewer is Claude under
  `main=codex`); the Codex main-review target is unaffected by escalation.
- **Scope fence.** Only which model/effort a story's apply/review agents dispatch at changes.
  Sandbox posture, nesting mechanics, soft-hint semantics, `ptp-codex-mode`'s mode/probe/skip
  logic and mode-skip gate-success, and review convergence/escalation logic are untouched.

## Failure

- **Graceful degradation.** A resume or hand-built launch omitting the fields leaves the agent
  to resolve flat `codex.*` — today's behavior. Under `main=codex` the launcher always resolves
  and passes the fields; with no tier keys and no Codex `effort.md` line the apply and review
  targets bottom out at flat `codex.*` (empty when those are unset too, which the workflow reads
  as absent so the agent falls back). No crash.
- A missing or unparseable `effort.md` keeps defaulting the Claude line to `opus.high` and
  noting it, exactly as today.
