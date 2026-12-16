## 1. Config registry

- [x] 1.1 In `skills/ptp-config/SKILL.md`, add a `tdd-plugin` registry entry (label "TDD skill
  plugin", kind `enum`, values `superpowers`/`ptp`, default `ptp`, `jsonPath: ["tdd-plugin"]`) after
  the `tdd` entry, bump the parameter-count sentence, and add it to the Step 2 selection menu.
  `[prose-exempt: /ptp:config flow]`; verify: `grep -c "tdd-plugin" skills/ptp-config/SKILL.md` ≥ 4
  and the count sentence names the new total.
- [x] 1.2 In `skills/ptp-config/SKILL.md`, add a `tdd-plugin` enum value-selection subsection
  (mirroring the `tdd` one, stating no consumer reads it yet), the Step 5 top-level-key merge note,
  the error-handling table out-of-enum row, and the never-write-out-of-enum hard rule.
  `[prose-exempt: /ptp:config flow]`; verify: `grep -n "out-of-enum value for .tdd-plugin" skills/ptp-config/SKILL.md`
  returns the hard rule and the error-table row.

## 2. Resolution and ownership

- [x] 2.1 In `skills/ptp-run-at-model/SKILL.md` step 4 ("Resolve the main agent"), add a paragraph
  resolving `tdd-plugin` in the same slot as `roles.main` — a pure forgiving config read (default
  `ptp`, spawns nothing, never STOPs) whose value nothing consumes yet.
  `[prose-exempt: outer-session ptp-run-at-model reader]`; verify:
  `grep -n "tdd-plugin" skills/ptp-run-at-model/SKILL.md` shows the step-4 paragraph.
- [x] 2.2 In `skills/ptp-workspace/SKILL.md`, add `tdd-plugin` with owner `ptp-skill-contract` to the
  *This contract owns no key's validity rule* key-owner list. `[prose-exempt: ptp-workspace merge
  contract reader]`; verify: `grep -n "tdd-plugin.*ptp-skill-contract" skills/ptp-workspace/SKILL.md`
  matches.

## 3. Documentation

- [x] 3.1 In `README.md`, add a `tdd-plugin` Key-reference row beside the `tdd` row (values
  `superpowers`/`ptp`, default `ptp`, effect noting it is resolved but not yet consumed).
  `[prose-exempt: README reader]`; verify: `grep -n "tdd-plugin" README.md` returns the new row.

## 4. Spec delta

- [x] 4.1 Confirm `openspec/changes/0073_01_tdd-plugin-config-key/specs/config/spec.md` carries the
  ADDED *The top-level tdd-plugin configuration key* requirement with all its scenarios; verify:
  `npx -y openspec validate 0073_01_tdd-plugin-config-key --strict` exits 0.

## 5. Verification

- [x] 5.1 Verifies all files above: run `npx -y openspec validate 0073_01_tdd-plugin-config-key
  --strict` (exit 0) and `node scripts/ptp-skill-behavior-tests.js` (passes — no regression, the seven
  replacement-skill guards untouched), and grep-confirm `tdd-plugin` appears in the registry, menu,
  enum subsection, error table, hard rule, `ptp-run-at-model` step 4, `ptp-workspace` owner list, and
  `README.md`.
