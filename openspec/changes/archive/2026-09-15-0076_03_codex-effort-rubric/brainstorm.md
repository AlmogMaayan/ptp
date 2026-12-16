# Brainstorm — 0076_03_codex-effort-rubric

## Decision

Give `/ptp:effort` (apply mode) a **Codex-flavored per-change rubric** that runs alongside the
existing Claude rubric, and make `effort.md` a **two-line** file:

- **Line 1** — the existing Claude recommendation `{haiku|sonnet|opus}.{low|medium|high|xhigh}`,
  computed exactly as today. **Unchanged.** Existing consumers keep reading line 1.
- **Line 2** — a fresh, standalone Codex recommendation `{codex-model}--{codex-effort}`, computed
  from the **same** apply complexity signals on the same two independent dials, then translated into
  Codex vocabulary. Written on **every** `/ptp:effort` apply run, **regardless of `roles.main`** — so
  the file stays byte-identical under either role and `/ptp:effort` still never resolves `roles.main`.

Then wire `skills/ptp-run-at-model/SKILL.md`'s `main==codex` apply branch to **prefer line 2** over
the command-tier default, exactly as the Claude direction prefers a change's own line-1 over any
session/tier default.

This is a **separate mechanism** from the per-command tier config of `0076_01`/`0076_02`: the rubric
scores the change's own artifacts and emits a fresh line each run — it is not a lookup against a stored
tier label, and it is not a cached snapshot of a global default.

## Two open decisions settled (carried verbatim from the beat-2 decomposition)

### (a) Concrete Codex model strings for the haiku/sonnet/opus tiers

**Settled: a config-sourced tier triple, `codex.effortRubricModels.{low, mid, high}`**, read fresh
each `/ptp:effort` run through the layered configuration contract owned by `ptp-workspace` (the same
forgiving read `ptp-codex-mode` uses for `codex.model` — a missing/wrong-type value leaves the slot
**unset**, never crashes). The rubric maps its own model dial onto the slots: `haiku → .low`,
`sonnet → .mid`, `opus → .high`. The **resolved concrete string** (or blank) is written into line 2 at
effort-write time — not a tier label the consumer would later look up.

- **Why config, not hardcoded literals** — Codex model names are free-form strings with no
  CLI-enforced enum (verified: `codex-cli 0.154.0`'s `-m/--model` help lists no `[possible values]`).
  Hardcoding `gpt-5.1-codex` etc. into the rubric would rot; a config triple lets the operator pick.
- **Why `low/mid/high` capability names, not `haiku/sonnet/opus`** — decouples the Codex config from
  Claude's model enum; the mapping from Claude dial to slot is stated once in the rubric.
- **Why blank when unconfigured** — leaving the model component empty makes the consumer omit `-m`,
  so **Codex's own CLI default model** applies. The rubric must not borrow the `0076_01` command-tier
  default for its model, because that would collapse it back into "a lookup against tier defaults" —
  the very thing this mechanism is defined to be separate from.
- **Rejected alternative** — storing a tier label in line 2 and resolving it in the consumer: that is
  explicitly "a lookup against a stored tier label," forbidden by the source request.

### (b) Mapping Claude's `xhigh` onto Codex's `{minimal, low, medium, high}`

**Settled: cap effort to `high`**, with an **optional, consumer-side soft prompt-hint escalation**.
Codex has no reasoning-effort dial above `high`, so `xhigh → high` on the runtime dial. Line-1 still
records `xhigh` (Claude vocabulary unchanged), so the consumer can **cross-reference** line 1: when
line 1's effort is `xhigh` and line 2's is the capped `high`, the `main==codex` apply arm MAY weave a
soft natural-language escalation hint into the piped prompt ("scored `xhigh` on the Claude scale, which
has no Codex equivalent above `high` — deliberate with maximum rigor"). This rides the **existing**
optional-soft-prompt-hint mechanism `ptp-run-at-model` already documents; it invents no new dial and
does not touch "effort is a soft hint" semantics.

- Rubric effort map: `low→low`, `medium→medium`, `high→high`, `xhigh→high`. `minimal` is on the Codex
  scale but is never emitted by this mapping (the Claude floor is `low`); documented, not used.

## Line-2 delimiter: `--` (double dash)

Line 2 joins model and effort with `--`, split on the **last** `--`; the part after must be a valid
Codex effort word (`minimal|low|medium|high`). A single dot or single dash is ambiguous because real
Codex model names contain both (`gpt-5.1-codex`, `gpt-5-codex`, `o3-mini`). No known Codex model name
contains `--`, making it currently safe (same evidence and same choice as the `0076_04` override
token, reached independently here — this slice does not depend on `0076_04`). A blank model yields
`--high` (empty before the delimiter → omit `-m`).

## Confirmed overturn (stated plainly)

Two existing statements are **deliberately overturned**, not broken by accident:

1. `commands/effort.md` lines ~8-11 — "effort.md records a complexity recommendation only and never a
   runtime setting … nothing about [the Codex direction] is persisted in effort.md." Line 2 now **is**
   a persisted Codex recommendation that `/ptp:apply` consumes.
2. The `effort-rubric` and `run-at-model` spec invariant that, under `roles.main=codex`, the runtime
   reasoning effort comes **solely** from `codex.reasoningEffort` and "an `effort.md` value SHALL NEVER
   be derived into … the `-c model_reasoning_effort` runtime value." For **apply** mode this is
   overturned: line 2's effort now drives `-c model_reasoning_effort`.

The **fix-mode** Codex branch (effort.md ~236-239) is a **different** path — it writes no file and is
consumed by review-fix, not `/ptp:apply`. Its prompt-hint-only rule is **kept**, and reconciled with a
one-line cross-reference so the two do not read as a contradiction. This avoids rippling into the
`review-loop` capability, which owns those consumers.

## Dependency & scope

- **Depends on `0076_02_run-at-model-codex-tier-consume`.** My consumer edit lands in the same
  `main==codex` sourcing branch `0076_02` restructures. I build on top: `0076_02` resolves model/effort
  by command-tier classification; I extend that branch to check the per-change `effort.md` **line 2**
  **first**, falling back to the tier default when line 2 is absent/unparseable.
- **OUT** — sandbox rules, shell-out/nesting mechanics, "effort is a soft hint" semantics,
  `ptp-codex-mode`'s mode/probe/skip logic, the fix-mode consumer contract, and
  `workflows/ptp-full-apply.js` (per-story Codex parity is `0076_05`).

## Assumptions

- `0076_02` has restructured the `main==codex` apply branch to resolve model/effort via command-tier
  classification (I cannot see its files; I write to this shape and extend it).
- The layered config contract exposes arbitrary `codex.*` keys to a forgiving reader; declaring
  `codex.effortRubricModels.{low,mid,high}` needs no change to the reader itself.
- Per project convention, the plugin/marketplace version and README changelog are bumped as part of
  implementation.
