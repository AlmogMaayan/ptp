# Design — 0010_02_config-editor-review-iteration-cap

## Component map

```
/ptp:config  (commands/config.md, thin entry point)
      │  invokes via Skill tool
      ▼
ptp-config   (skills/ptp-config/SKILL.md, the substance)
      ├── registry [ codex.mode (enum), review.maxIterations (integer) ]   ← TWO entries now
      ├── step 1  target select  → global | project path (unchanged)
      ├── step 2  parameter menu → shown (≥2 entries); pick by label       ← menu now appears
      ├── step 3  read + show current value of the selected parameter
      ├── step 4  value select — BRANCH on kind:
      │            ├── enum    → AskUserQuestion value menu (codex.mode, unchanged)
      │            └── integer → prompt + validate positive int >=1, re-prompt on bad
      └── step 5  safe merge-write at selected jsonPath (codex posture, now also review path)
```

This mirrors the existing `codex.mode` flow exactly; the only structural additions are the registry
`kind` field, the always-on parameter menu (a natural consequence of a second entry), and the
step-4 integer branch.

## Registry change

The registry is the single source of truth. Today (verbatim shape):

```
{ key: "codex.mode", label: "Use Codex for review", jsonPath: ["codex","mode"],
  values: [auto/required/off + descriptions], default: "auto" }
```

After this slice — every entry carries a `kind`; a second entry is appended:

```
parameters = [
  { key: "codex.mode", label: "Use Codex for review", jsonPath: ["codex","mode"],
    kind: "enum", values: [auto/required/off + descriptions], default: "auto" },
  { key: "review.maxIterations", label: "Max review-loop iterations",
    jsonPath: ["review","maxIterations"], kind: "integer", default: 5 }
]
```

`kind` is the dispatch key for step 4. `enum` entries carry `values`; `integer` entries do not
(their validity is the rule "positive integer `>= 1`", not a fixed list).

## Parameter-menu wiring (the flipped switch)

The old skill documented a deliberate non-obvious detail: `AskUserQuestion` requires ≥ 2 options, so
with exactly one registry entry the parameter menu was skipped and the skill announced `codex.mode`
directly. With a second entry that condition is no longer met, so the menu appears automatically —
built from each entry's `label`. This slice retires the single-parameter-skip note and replaces it
with the multi-parameter-menu description. No control-flow code exists to change (it is prose); the
spec scenario changes from "single registered parameter skips the parameter menu" to "multiple
registered parameters present a selection menu".

## Step 4 — value selection branch on `kind`

```
if kind == "enum":
    # unchanged codex.mode path
    AskUserQuestion over entry.values  → chosen string (verbatim, lowercase)
elif kind == "integer":
    loop:
        ask the user for an integer value (default shown: entry.default)
        if input parses as an integer AND input >= 1:
            chosen = that integer (a JSON number)   → break
        else:
            report why it is invalid (not a positive integer >= 1) and re-prompt
```

**Validity rule:** positive integer `>= 1`. Rejected inputs (re-prompt, never write): non-numeric
(`abc`), non-integer (`5.5`), string-typed numerics that are not plain integers, `0`, and negatives
(`-1`). The written value is a JSON **number**, never a string — writing `"5"` would be an invalid
value to slice 01's resolver.

## Strict editor vs forgiving resolver (load-bearing relationship)

| Surface | Posture | On an invalid `review.maxIterations` |
|---------|---------|--------------------------------------|
| slice 02 `/ptp:config` editor (interactive) | **STRICT** | reject the input and re-prompt; never write it |
| slice 01 `ptp-review-loop` resolver (non-interactive) | **FORGIVING** | ignore the invalid layer and continue resolution (a valid value from another layer still wins; defaults to `5` only when no layer supplies a valid value); never throw, never STOP |

Both enforce the SAME validity definition (positive integer `>= 1`). They differ only in what they
do with an invalid value, because their contexts differ: the editor has a human in the loop to
correct, the resolver runs unattended and must not stop a loop over a config typo. Stating both in
one place prevents a maintainer from "aligning" them by weakening the editor to also accept-and-
default (which would silently write a useless value) or by hardening the resolver to STOP (which
would break slice 01's forgiving contract).

## Safe merge-write — extended to the review path

Identical posture to codex, generalized to the selected parameter's `jsonPath`:

- Set only the selected key; preserve every other key (incl. `deploy` and unknown keys).
- Create parent dir + file when missing; empty/whitespace file ⇒ `{}`.
- STOP-without-clobber when: the existing file is unparseable JSON; the root is not an object; or the
  selected key's parent is present but not an object — for `review.maxIterations` that means
  `{"review":"x"}` or `{"review":null}` STOPs, exactly as `{"codex":"auto"}` / `{"codex":null}`
  STOPs for `codex.mode`.
- Absent parent (`review` not present) is fine — created as `{}` on write (not clobbering).
- Pretty-print 2-space; semantic preservation, not byte-for-byte.

## Error handling (additions to the skill's existing table)

| Situation | Behavior |
|-----------|----------|
| Integer input not a positive integer (`0`, `-1`, `5.5`, `"5"`, `abc`) | Reject, re-prompt; do NOT write. |
| `review` present but not an object (`"review":"x"`, `"review":null`) | STOP, report, do NOT overwrite. |
| `review` absent | Created as `{}` on write; not clobbering. |
| Integer equals current stored value | Report no-op; do not write. |

(All existing codex rows remain unchanged.)

## Files

- **Modify:** `skills/ptp-config/SKILL.md` — registry `kind` + new `review.maxIterations` entry;
  retire single-parameter-skip; multi-parameter menu prose; generalize step-2..5 to the selected
  parameter; add step-4 integer branch + validation; extend shape-check / merge-write / error table
  to the `review` path; state the strict-editor / forgiving-resolver relationship.
- **Modify (if needed):** `commands/config.md` — update "currently codex.mode" phrasing and qualify
  the "Enum-only writes" hard rule as `codex.mode`-specific (`review.maxIterations` is a positive
  integer).
- **Spec delta:** `openspec/changes/0010_02_config-editor-review-iteration-cap/specs/config/spec.md`.

## Test plan

Documentation (markdown) artifacts — no executable test suite. Verification is contract review plus
`openspec validate --strict`:

- Confirm the registry has two entries, each with a `kind`, and `review.maxIterations` matches the
  authoritative shape (label, jsonPath, kind, default).
- Confirm the integer branch validates `>= 1` and rejects/re-prompts on `0`, `-1`, `5.5`, `"5"`,
  non-numeric; confirm it writes a JSON number.
- Confirm the merge-write / shape-check / error table cover the `review` path and non-object
  `review` parent, and that the codex rows are unchanged.
- Confirm `codex.mode`'s enum prompt/validation/write prose is unchanged in substance.
- Confirm the `>= 1` rule and `jsonPath`/default match `0010_01`'s proposal/spec.
- `npx -y openspec validate 0010_02_config-editor-review-iteration-cap --strict` passes.

## Rollback

Purely additive doc edits. Rollback = revert the registry to a single `codex.mode` entry (drop the
`kind` field and the `review.maxIterations` entry), restore the single-parameter-skip prose, revert
the `commands/config.md` verbiage, and drop the spec delta. No data or state migration.
