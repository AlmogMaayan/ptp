# Brainstorm — 0010_02_config-editor-review-iteration-cap

> Autonomous brainstorm (no clarifying questions asked). Assumptions are documented inline.
> Co-located with the change folder per /ptp:plan, NOT in docs/plans/.

## Problem

Slice 01 (`0010_01_configurable-review-iteration-cap`) makes the review/codex loop iteration cap
configurable via a layered JSON key `review.maxIterations` (`{ "review": { "maxIterations": <int> } }`,
default 5, forgiving resolver that falls back to 5 on anything invalid). But that slice only wires
the **reader** (`ptp-review-loop`) and the loop command verbiage — it deliberately leaves the
interactive `/ptp:config` editor and `skills/ptp-config`'s parameter registry untouched.

So today a user who wants to change the cap must hand-edit JSON. There is no discoverable, guided way
to set `review.maxIterations` the way `codex.mode` already has one (`/ptp:config` walks you through
target → parameter → value, with a safe merge-write). This slice closes that gap: it adds
`review.maxIterations` to the `/ptp:config` editor at parity with `codex.mode`.

This is purely a UX/discoverability layer on top of an already-working JSON knob.

## Assumptions (documented, not asked)

- **A1 — Authoritative design decisions are given.** The /ptp:plan invocation supplied the exact
  registry entry shape, the integer-vs-enum type distinction, the validation rule (positive integer
  `>= 1`, reject-and-re-prompt), and the spec-delta plan. These are treated as settled, not
  re-litigated.
- **A2 — Doc-only repo.** This is a Claude Code plugin made of markdown skills/commands; there is no
  compiled code and no executable test suite. "Implementation" = editing
  `skills/ptp-config/SKILL.md` (registry + integer prompt/validation methodology) and possibly
  `commands/config.md`, plus the spec delta. Verification = contract review + `openspec validate
  --strict`.
- **A3 — Slice 01's semantics are the contract for validity.** The editor's integer validation must
  match slice 01's resolver validity rule (positive integer `>= 1`) so the editor never writes a
  value the resolver would silently reject. The two are complementary: the editor is STRICT
  (interactive — rejects and re-prompts on a bad value); the resolver is FORGIVING (non-interactive
  — falls back to default 5). This is stated explicitly so a maintainer does not "align" one to the
  other by weakening the editor.
- **A4 — `codex.mode` behavior is frozen.** Adding a second parameter must not change how
  `codex.mode` is prompted, validated, or written.
- **A5 — `AskUserQuestion` needs ≥ 2 options.** That is exactly why slice 01's environment skipped
  the parameter menu when the registry held one entry. With two entries the menu now appears
  naturally — this is the documented "wiring detail" flipping on.

## Approaches considered

### Approach A — Registry gains a `kind`/`type` field; integer params use a free-text validated prompt (CHOSEN)

Add a second registry entry `review.maxIterations` and introduce a parameter `kind` distinction:
`enum` (existing, `codex.mode`) vs `integer` (new, `review.maxIterations`). The editor branches on
`kind`:

- `enum` → existing `AskUserQuestion` value menu (unchanged for `codex.mode`).
- `integer` → prompt for a number, validate it is a positive integer (`>= 1`); on a non-positive,
  non-integer, or non-numeric input, reject and re-prompt rather than writing an invalid value.

The parameter-selection menu (step 2) now always shows, listing both parameters by `label`.

**Trade-offs:** + Minimal, data-driven extension that matches the registry's stated "single source of
truth" intent (add an entry + a kind, no control-flow rewrite). + Keeps `codex.mode` byte-identical.
+ The strict editor / forgiving resolver split is honest and documented. − Introduces a second
prompt modality (free-text-with-validation) the skill did not have before; needs careful prose so the
re-prompt loop is unambiguous.

### Approach B — Model the integer as an enum of preset values (e.g. 3/5/8/10)

Reuse the existing enum machinery: offer a fixed `AskUserQuestion` list of common caps so no new
prompt modality is needed.

**Trade-offs:** + Zero new validation machinery; reuses the enum path verbatim. − Arbitrarily limits
the user to presets; slice 01 explicitly allows any positive integer with no upper bound, so this
contradicts the dependency's contract. − A "custom" escape hatch would reintroduce free-text
validation anyway, so the simplification is illusory. Rejected — it fights slice 01's semantics.

### Approach C — Free-text for both params, drop the enum distinction

Unify everything as free-text-with-validation, validating `codex.mode` against the enum set and
`review.maxIterations` against the integer rule.

**Trade-offs:** + One prompt modality. − Changes `codex.mode`'s prompt UX (violates A4 — it must stay
the enum menu), and loses the strong "only enum values are even selectable" guarantee the existing
spec makes. Rejected.

## Recommendation

**Approach A.** It is the only option consistent with all four hard constraints: slice 01's
any-positive-integer contract (rules out B), `codex.mode`'s frozen enum-menu UX (rules out C), the
registry's data-driven single-source intent, and the strict-editor/forgiving-resolver split.

## Design sketch (feeds writing-plans → OpenSpec artifacts)

1. **Registry** in `skills/ptp-config/SKILL.md` gains:
   - a `kind` field on every entry: `codex.mode` → `kind: "enum"`; new
     `review.maxIterations` → `kind: "integer"`.
   - new entry: `{ key: "review.maxIterations", label: "Max review-loop iterations",
     jsonPath: ["review","maxIterations"], kind: "integer", default: 5 }`.
2. **Parameter menu (step 2)** now always shows (two entries) — built from `label`s; the
   "single-parameter skip" note is removed/retired.
3. **Value selection (step 4)** branches on `kind`:
   - enum → existing menu (unchanged).
   - integer → prompt + validate positive integer `>= 1`; reject and re-prompt on invalid.
4. **Safe merge-write (step 5)** extends to `["review","maxIterations"]` with the SAME posture as
   codex: preserve existing keys; STOP-without-clobber on unparseable JSON, non-object root, or a
   present-but-non-object `review` parent; create dir+file when missing; empty/whitespace ⇒ `{}`.
5. **Spec delta** on `openspec/specs/config`:
   - MODIFIED "Interactive config editor command" — registry now two params; menu shown; scenario
     replaced from single-param-skip to multi-param menu.
   - ADDED requirement for integer-typed value selection (positive-integer validation), mirroring the
     structure of "codex.mode value selection is enum-constrained".
   - MODIFIED "Safe merge-write preserves existing configuration" — covers the `review` path and a
     non-object `review` parent.
6. **`commands/config.md`** — thin entry point; update only if its prose hardcodes
   "currently codex.mode" or "Enum-only writes" in a way that would now be inaccurate.

## Risks / edge cases (for design.md to expand)

- **Editor/resolver divergence.** If the editor's integer rule drifts from slice 01's `>= 1`, the
  editor could write a value the resolver rejects (or vice versa). Mitigation: state the shared rule
  and the strict/forgiving relationship explicitly in both prose and spec.
- **Non-object `review` parent.** `{"review":"x"}` or `{"review":null}` must STOP-without-clobber,
  mirroring the existing codex wrong-shape scenario.
- **`codex.mode` regression.** The kind-branch must not alter the enum path; an explicit "codex.mode
  unchanged" assertion guards this.
- **Float / string / zero / negative input.** `5.5`, `"5"`, `0`, `-1`, `abc` are all rejected with a
  re-prompt (NOT written) — the editor is stricter than the resolver on purpose.
- **Slice ordering.** This slice depends on 01; the key/default/jsonPath must match 01 verbatim
  (`["review","maxIterations"]`, default 5).

## Next step

Invoke writing-plans to turn this into the implementation plan that feeds tasks.md.
