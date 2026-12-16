# Design — 0076_03_codex-effort-rubric

## Decisions

**Format — two lines, both always written (not "in place of").** `effort.md` becomes two lines: line 1
the existing Claude `{model}.{effort}`; line 2 the Codex `{codex-model}--{codex-effort}`. Both are always
written, regardless of `roles.main`, so the file stays role-agnostic and line 1 is byte-identical for
every existing consumer (all read line 1).

**Decision (a) — concrete Codex model strings via a config triple.** Codex model names are free-form
strings with no CLI enum (verified against `codex-cli 0.154.0`: `-m/--model` help has no
`[possible values]`). The three model tiers resolve from config: `codex.effortRubricModels.low` (for the
`haiku` tier), `.mid` (`sonnet`), `.high` (`opus`), read fresh each run through the `ptp-workspace`
layered contract with the forgiving posture `ptp-codex-mode` uses for `codex.model`. The rubric resolves
the concrete string at write time and stores it in line 2 — never a tier label a consumer would look up
(that is the forbidden "lookup against a stored tier label"). An unset slot leaves the model blank
(`--<effort>`) so the consumer omits `-m` and Codex's CLI default applies; the rubric never borrows the
`0076_01` command-tier default, which would collapse it into the tier mechanism it is defined to be
separate from.

**Decision (b) — `xhigh` → Codex `high`, plus optional soft escalation.** Codex effort is
`{minimal, low, medium, high}` — no `xhigh`. Map `low→low, medium→medium, high→high, xhigh→high` (cap);
`minimal` is never emitted (Claude's floor is `low`). Line 1 still records `xhigh`, so no signal is lost:
the `main==codex` apply arm MAY cross-reference line 1 and, when it is `xhigh` against line 2's capped
`high`, weave an optional soft prompt hint. This rides the existing soft-hint mechanism; it adds no dial
and does not touch "effort is a soft hint" semantics.

**Delimiter — `--`.** Line 2 joins model and effort with `--`, split on the last `--`, suffix a valid
Codex effort word. A dot or single dash is ambiguous — real Codex model names contain both
(`gpt-5.1-codex`, `gpt-5-codex`, `o3-mini`). No known Codex model name contains `--` (same evidence and
choice as the `0076_04` override token, reached independently; this slice does not depend on `0076_04`).

**Fix-mode reconciliation (behavior kept).** The fix-mode Codex branch writes no file and is consumed by
review-fix, not `/ptp:apply`. Its prompt-hint-only rule and "effort solely from `codex.reasoningEffort`"
statement are kept; a one-line cross-reference distinguishes it from the apply-mode line-2 mechanism,
avoiding any ripple into the `review-loop` capability that owns the fix consumers.

## Alternatives

- **"In place of" (write only the Codex line under `main=codex`)** — rejected: it would force
  `/ptp:effort` to resolve `roles.main` at write time, breaking the invariant that the file is identical
  under either role and that apply-mode `/ptp:effort` never resolves `roles.main`.
- **Store a tier label in line 2, resolve it in the consumer** — rejected: that is explicitly "a lookup
  against a stored tier label," forbidden by the source request.
- **Borrow the `0076_01` command-tier default for an unset model slot** — rejected: collapses the rubric
  into the tier mechanism; blank + Codex CLI default keeps the two mechanisms separate.

## Interfaces

- **Config keys (rubric inputs, `effort-rubric`-owned):** `codex.effortRubricModels.{low,mid,high}`,
  read via the generic layered config; `ptp-codex-mode` is not modified.
- **Line-2 grammar:** `{codex-model}--{codex-effort}`, split on last `--`, suffix ∈
  `{minimal,low,medium,high}`; blank model ⇒ `--<effort>`.
- **Consumer precedence (extends 0076_02's `main==codex` apply branch):** (1) if line 2 parses, use it
  (non-empty model ⇒ `-m`, blank ⇒ omit; effort ⇒ `-c model_reasoning_effort`; optional `xhigh` hint) —
  it wins, as Claude apply prefers line 1; (2) if line 2 is absent/unparseable, fall back to `0076_02`'s
  command-tier default. Wires only the `/ptp:apply` arm; `workflows/ptp-full-apply.js` parity is
  `0076_05`.

## Assumptions

- `0076_02` has restructured the `main==codex` apply branch to resolve model/effort by command-tier
  classification (its files are not on disk here; this design extends that shape).
- The layered config reader exposes arbitrary `codex.*` keys to a forgiving reader, so declaring the
  triple needs no reader change.
