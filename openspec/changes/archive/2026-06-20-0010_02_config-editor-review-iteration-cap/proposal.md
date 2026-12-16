# Proposal — 0010_02_config-editor-review-iteration-cap

## Why

Slice 01 (`0010_01_configurable-review-iteration-cap`) made the review/codex loop iteration cap
configurable via a layered JSON key `review.maxIterations` (`{ "review": { "maxIterations": <int> } }`,
default `5`, forgiving resolver). But it deliberately left the interactive `/ptp:config` editor and
`skills/ptp-config`'s parameter registry untouched. So today the only way to set the cap is to
hand-edit JSON — there is no discoverable, guided path the way `codex.mode` already has one. This
slice closes that gap: it exposes `review.maxIterations` in the `/ptp:config` editor at parity with
`codex.mode`. It is a pure UX/discoverability layer on top of the already-working JSON knob from
slice 01.

## What Changes

- Add a second entry to the `skills/ptp-config` parameter registry: `review.maxIterations` —
  `{ key: "review.maxIterations", label: "Max review-loop iterations", jsonPath: ["review",
  "maxIterations"], kind: "integer", default: 5 }`.
- Introduce a parameter **kind** distinction in the registry (`enum` vs `integer`) so the editor
  knows how to prompt for and validate each parameter. `codex.mode` becomes `kind: "enum"`;
  `review.maxIterations` is `kind: "integer"`.
- Because the registry now holds **two** parameters, the editor SHALL present the
  parameter-selection menu (the previous "single registered parameter skips the parameter menu"
  case no longer applies). Retire the single-parameter-skip prose and document the multi-parameter
  menu.
- Add integer-prompt methodology to `skills/ptp-config/SKILL.md`: prompt for a number, validate a
  positive integer (`>= 1`), and reject/re-prompt on a non-positive-integer instead of writing an
  invalid value.
- Extend the safe merge-write contract to the `["review","maxIterations"]` path with the SAME
  posture as codex: preserve existing keys; STOP-without-clobber on unparseable JSON, non-object
  root, or a present-but-non-object `review` parent; create dir+file when missing; treat
  empty/whitespace as `{}`.
- Update `commands/config.md` if its prose hardcodes "currently codex.mode" or "Enum-only writes"
  in a way the second integer parameter makes inaccurate.
- Spec delta on `openspec/specs/config`: MODIFIED "Interactive config editor command" (two params;
  menu shown), MODIFIED "Safe merge-write preserves existing configuration" (review path /
  non-object review parent), MODIFIED "codex.mode value selection is enum-constrained" (unchanged
  behavior, plus the no-regression sentence), and ADDED a requirement for positive-integer-validated
  `review.maxIterations` value selection.

## Context

This repository is the source of the `ptp` Claude Code plugin — a documentation/instruction plugin
made of **markdown skills and commands**; there is no compiled code. "Implementation" here means
editing `skills/ptp-config/SKILL.md` (registry + integer prompt/validation methodology) and, if
needed, `commands/config.md`, plus the spec delta. There is no executable test suite; verification
is contract review of the markdown plus `npx -y openspec validate --strict`.

The canonical pattern to mirror already exists in the same skill: `codex.mode` is exposed through the
registry → target → parameter → value → safe-merge-write flow. This slice adds a second registry
entry of a new kind (integer) and the one branch the editor needs to prompt/validate it, leaving the
`codex.mode` path byte-identical.

Part of splitting the request "make the codex/review loop iteration cap configurable (same way
codex.mode is, user config overridden by project), default 5" into slices
`0010_01_configurable-review-iteration-cap` and `0010_02_config-editor-review-iteration-cap`. This
slice (02) depends on `0010_01_configurable-review-iteration-cap`, which introduces the
`review.maxIterations` key and resolver. The `jsonPath` (`["review","maxIterations"]`), default
(`5`), and validity rule (positive integer `>= 1`) MUST match slice 01 verbatim.

## Goals

- `review.maxIterations` is settable through `/ptp:config` at parity with `codex.mode`.
- The registry carries a `kind` field (`enum` | `integer`) and the editor branches on it.
- The parameter-selection menu is shown (two parameters), listing both by label.
- Integer value selection validates a positive integer (`>= 1`) and rejects/re-prompts on invalid
  input rather than writing it.
- The integer value is written as a JSON number at `["review","maxIterations"]`; default presented
  is `5`.
- The safe merge-write preserves existing keys, refuses on malformed / non-object-root /
  non-object-`review`-parent files, and creates dir+file when missing — same posture as codex.
- `codex.mode` behavior (enum menu, validation, write) is unchanged.

## Non-goals

- The review-loop resolver, the `review.maxIterations` key semantics, and the loop command verbiage
  — those are slice 01. This slice does not touch `skills/ptp-review-loop/SKILL.md` or the four loop
  command files.
- An upper bound / clamping on the integer — slice 01 enforces none; the editor matches (validates
  only `>= 1`).
- A free-form override of `codex.mode` — it stays enum-only.
- New config parameters beyond `review.maxIterations`.

## Alternatives considered

- **Registry gains a `kind` field; integer params use a validated free-text prompt (CHOSEN).**
  Minimal, data-driven extension matching the registry's single-source intent: add an entry + a
  kind, branch value selection on kind, leave `codex.mode` byte-identical. Honors slice 01's
  any-positive-integer contract and keeps the strict-editor / forgiving-resolver split honest.
- **Model the integer as an enum of preset caps (e.g. 3/5/8/10) (REJECTED).** Reuses the enum path
  with no new validation, but arbitrarily limits the user — slice 01 allows any positive integer
  with no upper bound, so presets contradict the dependency's contract. A "custom" escape hatch
  would reintroduce free-text validation anyway, making the simplification illusory.
- **Unify both params as free-text-with-validation, drop the enum menu (REJECTED).** One prompt
  modality, but it changes `codex.mode`'s prompt UX (must stay the enum menu) and loses the strong
  "only enum values are even selectable" guarantee the existing spec makes.

## Design

**`skills/ptp-config/SKILL.md` (modify).** Add a `kind` field to every registry entry
(`codex.mode` → `kind: "enum"`) and append the new entry
`{ key: "review.maxIterations", label: "Max review-loop iterations",
jsonPath: ["review","maxIterations"], kind: "integer", default: 5 }`. Retire the
"single-parameter rule" note (the registry now has two entries, so the parameter menu always shows)
and replace it with prose describing the multi-parameter menu built from each entry's `label`.
Generalize the step-2 / step-3 / step-4 / step-5 prose from `codex.mode`-specific to
selected-parameter-generic, then add a step-4 branch on `kind`:

- `enum` → the existing `AskUserQuestion` value menu (unchanged for `codex.mode`).
- `integer` → prompt for a number; validate it is a positive integer (`>= 1`); on a non-numeric,
  non-integer (e.g. `5.5`), string (e.g. `"5"`), or non-positive (`0`, `-1`) input, reject and
  re-prompt; never write an invalid value. The written value is a JSON number.

Extend the step-3 shape-validation and step-5 merge-write prose / error-handling table so the
parent-not-an-object check covers the `review` parent for `review.maxIterations` exactly as it
covers `codex` for `codex.mode`. Add a sentence stating the editor's `>= 1` rule is the SAME rule
slice 01's resolver uses, and that the editor is STRICT (rejects/re-prompts) while the resolver is
FORGIVING (ignores the invalid layer and continues resolution, defaulting to 5 only when no layer
supplies a valid value) — complementary, by design.

**`commands/config.md` (modify if needed).** Its frontmatter `description` and the body say
"parameter (currently codex.mode)" and "Enum-only writes … for `codex.mode`". Update the
"currently codex.mode" phrasing to reflect two parameters and qualify the "Enum-only" hard rule as
applying specifically to `codex.mode` (with `review.maxIterations` validated as a positive integer),
so the thin entry point does not contradict the skill.

**Spec delta `openspec/specs/config`.** MODIFIED "Interactive config editor command" (registry two
params with a `kind`; multi-parameter menu scenario replaces the single-param-skip scenario);
MODIFIED "Safe merge-write preserves existing configuration" (review path; non-object `review`
parent in the wrong-shape and missing-file scenarios); MODIFIED "codex.mode value selection is
enum-constrained" (unchanged behavior + explicit no-regression sentence); ADDED
"review.maxIterations value selection is positive-integer-validated" mirroring the structure of the
enum requirement.

## Risks & edge cases

- **Editor/resolver divergence.** If the editor's integer rule drifts from slice 01's `>= 1`, the
  editor could write a value the resolver silently rejects. Mitigation: the spec and skill state the
  shared rule and the strict/forgiving relationship explicitly; a verification task confirms the
  rule matches slice 01.
- **Non-object `review` parent.** `{"review":"x"}` or `{"review":null}` must STOP-without-clobber,
  mirroring the existing codex wrong-shape scenario. Covered by a merge-write scenario.
- **`codex.mode` regression.** The kind-branch must not alter the enum path. The MODIFIED enum
  requirement asserts `codex.mode` is unchanged; a verification task confirms the codex prose is
  untouched in substance.
- **Float / string / zero / negative / non-numeric input.** `5.5`, `"5"`, `0`, `-1`, `abc` are all
  rejected with a re-prompt (NOT written). A scenario asserts this.
- **Integer written as a JSON number, not a string.** Writing `"5"` would be an invalid value to
  slice 01's resolver; the skill prose and a scenario require a JSON number.
- **Slice ordering / key parity.** `jsonPath`, default, and validity rule must match slice 01
  verbatim. A verification task cross-checks against `0010_01`'s proposal/spec.

## Impact

- Affected spec capability: `config` (spec delta in this slice's `specs/config/spec.md`).
- Affected code/docs: `skills/ptp-config/SKILL.md` (registry `kind` + new entry + integer
  prompt/validation + generalized merge-write prose and error table) and, if needed,
  `commands/config.md` (thin-entry-point verbiage).
- Backwards compatibility: purely additive; `codex.mode` behavior unchanged. No config file a user
  has today breaks.
- Telemetry / migration: none.
- Dependency: requires `0010_01_configurable-review-iteration-cap` (the `review.maxIterations` key
  and resolver) to be meaningful end-to-end.

## Success criteria

- The `skills/ptp-config` registry contains two entries, each with a `kind`; `review.maxIterations`
  is `{ key, label "Max review-loop iterations", jsonPath ["review","maxIterations"], kind
  "integer", default 5 }`.
- The editor presents a parameter-selection menu (single-parameter-skip prose retired).
- Integer value selection validates a positive integer (`>= 1`), rejects/re-prompts on invalid
  input, and writes a JSON number.
- The merge-write contract covers the `review` path and a non-object `review` parent with the codex
  posture.
- `codex.mode` behavior is unchanged.
- The spec delta validates: `npx -y openspec validate 0010_02_config-editor-review-iteration-cap
  --strict` passes.

## Source

- Brainstorm: `openspec/changes/0010_02_config-editor-review-iteration-cap/brainstorm.md`
- Pattern to mirror: `skills/ptp-config/SKILL.md` (the `codex.mode` registry entry + target →
  parameter → value → safe-merge-write flow) and `openspec/specs/config/spec.md` (requirement and
  scenario style being deltaed).
- Dependency slice: `openspec/changes/0010_01_configurable-review-iteration-cap/` —
  `proposal.md` and `specs/review-loop/spec.md` define the `review.maxIterations` semantics
  (positive integer `>= 1` or default, `jsonPath ["review","maxIterations"]`, default `5`) this
  slice must stay consistent with.
- Cross-reference: Part of splitting the request "make the codex/review loop iteration cap
  configurable (same way codex.mode is, user config overridden by project), default 5" into slices
  0010_01_configurable-review-iteration-cap and 0010_02_config-editor-review-iteration-cap. This
  slice (02) depends on 0010_01_configurable-review-iteration-cap, which introduces the
  review.maxIterations key and resolver.
