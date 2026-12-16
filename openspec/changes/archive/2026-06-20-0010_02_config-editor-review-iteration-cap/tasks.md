# Tasks — 0010_02_config-editor-review-iteration-cap

> For Claude: implement sequentially. These are markdown artifacts (no executable test suite);
> "verification" means contract review of the markdown plus `npx -y openspec validate --strict`.
> Depends on `0010_01_configurable-review-iteration-cap` (the `review.maxIterations` key + resolver);
> `jsonPath`, default `5`, and the positive-integer-`>= 1` validity rule MUST match slice 01 verbatim.

## 1. Parameter registry — `skills/ptp-config/SKILL.md`

- [x] 1.1 Add a `kind` field to the existing `codex.mode` registry entry: `kind: "enum"`. Do not
      change its `key`, `label`, `jsonPath`, `values`, or `default`.
- [x] 1.2 Append the second registry entry:
      `{ key: "review.maxIterations", label: "Max review-loop iterations",
      jsonPath: ["review","maxIterations"], kind: "integer", default: 5 }`. (No `values` field —
      integer validity is the rule "positive integer `>= 1`", not a fixed list.)
- [x] 1.3 Confirm `jsonPath`, default `5`, and the `>= 1` validity rule match
      `0010_01_configurable-review-iteration-cap` (`specs/review-loop/spec.md` +
      `proposal.md`). Note the cross-reference in the prose.

## 2. Parameter menu — retire the single-parameter skip

- [x] 2.1 Remove the "Single-parameter rule" note (the `AskUserQuestion` needs ≥ 2 options /
      "skip step 2" prose) — the registry now has two entries, so the menu always shows.
- [x] 2.2 Replace step 2 ("Parameter selection") prose: build an `AskUserQuestion` menu from the
      registry entries' `label` values, then use the selected entry's `jsonPath`, `kind`, `values`
      (enum only), and `default` for the remaining steps. Make it data-driven off the registry
      (adding a parameter = a new entry, no flow edits).

## 3. Value selection — branch on `kind`

- [x] 3.1 Generalize step 3 ("Read and show current value") and step 4 ("Value selection") prose
      from `codex.mode`-specific to selected-parameter-generic (use the selected entry's `jsonPath`
      and `default` when reporting current value / default).
- [x] 3.2 In step 4, branch on `kind`:
      - `enum` → the existing `AskUserQuestion` value menu (KEEP the `codex.mode` three-value
        menu and its descriptions exactly as today — no behavior change).
      - `integer` → prompt for a number; validate a positive integer (`>= 1`).
- [x] 3.3 Document the integer validation + re-prompt loop: reject and re-prompt (never write) on a
      non-numeric input, a non-integer (`5.5`), a string-typed numeric (`"5"`), `0`, or a negative
      (`-1`). The written value is a JSON **number**, not a string.
- [x] 3.4 Add a paragraph stating the editor's `>= 1` rule is the SAME validity rule slice 01's
      review-loop resolver uses, and that the editor is STRICT (rejects/re-prompts) while the
      resolver is FORGIVING (ignores the invalid layer and continues resolution, defaulting to `5`
      only when no layer supplies a valid value) — complementary by design; do not align one
      to the other.

## 4. Safe merge-write — extend to the `review` path

- [x] 4.1 Generalize step 3's shape-validation prose: the "parent present but not an object" STOP
      check applies to the selected key's parent — `codex` for `codex.mode`, `review` for
      `review.maxIterations` (`{"review":"x"}` / `{"review":null}` STOP-without-clobber; absent
      `review` is created as `{}`).
- [x] 4.2 Generalize step 5's merge-write prose to set the selected entry's `jsonPath` (preserve all
      other keys; create dir+file when missing; empty/whitespace ⇒ `{}`; pretty-print 2-space).
- [x] 4.3 Extend the error-handling table with the new rows: integer input not a positive integer →
      reject/re-prompt (no write); `review` present but not an object → STOP/report (no overwrite);
      integer equals current stored value → no-op report. Keep all existing `codex` rows unchanged.
- [x] 4.4 Update the "Hard rules" section: the "never write an out-of-enum value" rule stays scoped
      to `codex.mode`; add that `review.maxIterations` must be a positive integer (`>= 1`) and an
      invalid value is rejected/re-prompted, never written.

## 5. Thin entry point — `commands/config.md`

- [x] 5.1 Update the frontmatter `description` and body phrasing "parameter (currently codex.mode)"
      to reflect two parameters (`codex.mode` and `review.maxIterations`).
- [x] 5.2 Qualify the "Enum-only writes" hard rule as applying to `codex.mode` specifically, and
      add that `review.maxIterations` is validated as a positive integer (`>= 1`) — so the thin
      entry point does not contradict the skill. Do not restate the skill's full methodology.

## 6. Verification (maps to proposal Success criteria)

- [x] 6.1 Confirm the registry has two entries, each with a `kind`, and `review.maxIterations`
      matches the authoritative shape (key, label "Max review-loop iterations", jsonPath
      `["review","maxIterations"]`, kind "integer", default 5).
- [x] 6.2 Confirm the parameter-selection menu is documented as shown (single-parameter-skip prose
      removed).
- [x] 6.3 Confirm the integer branch validates `>= 1`, rejects/re-prompts on `0`/`-1`/`5.5`/`"5"`/
      non-numeric, and writes a JSON number.
- [x] 6.4 Confirm the merge-write / shape-check / error table cover the `review` path and a
      non-object `review` parent, and that the `codex` rows/prose are unchanged in substance.
- [x] 6.5 Confirm `codex.mode`'s enum prompt/validation/write behavior is unchanged.
- [x] 6.6 Confirm `commands/config.md` no longer says "currently codex.mode" only, and the
      enum-only rule is scoped to `codex.mode`.
- [x] 6.7 Run `npx -y openspec validate 0010_02_config-editor-review-iteration-cap --strict` and
      confirm it passes.
