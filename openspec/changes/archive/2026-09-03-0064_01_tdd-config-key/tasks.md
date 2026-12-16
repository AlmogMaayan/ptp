# Tasks — 0064_01_tdd-config-key

## 1. ptp-config registry + editor

- [x] 1.1 Add an `enum`-kind registry entry to `skills/ptp-config/SKILL.md` (`key: "tdd"`, label
      "TDD enforcement", jsonPath `["tdd"]`, values `advisory`/`mandatory` each with a one-line desc,
      default `advisory`); verify: `grep -c '"tdd"' skills/ptp-config/SKILL.md` returns at least 1.
- [x] 1.2 Bump the registry-count sentence from "twenty-two entries" to "twenty-three" and add the
      menu line "23. **TDD enforcement** (`tdd`)" to step 2; verify:
      `grep -c 'twenty-three' skills/ptp-config/SKILL.md` returns at least 1 and
      `grep -c 'TDD enforcement.*tdd' skills/ptp-config/SKILL.md` returns at least 1.
- [x] 1.3 In step 3, add a note that `tdd` is a **top-level** key (one-segment jsonPath) so it adds
      **no** parent-shape STOP row — the existing root-object check covers it; in step 5, note the
      value is set on the root directly with no parent to create; verify:
      `grep -c 'top-level' skills/ptp-config/SKILL.md` returns at least 1.
- [x] 1.4 Add a step-4 `kind = enum (e.g. tdd)` subsection offering `advisory`/`mandatory` (written
      as a JSON string, verbatim lowercase), stating **no consumer reads the key yet** (the epic's
      enforcement slices are its first readers); verify:
      `grep -c 'advisory' skills/ptp-config/SKILL.md` returns at least 2.
- [x] 1.5 Add a step-6 error-table row (`tdd` selection outside `advisory|mandatory` — Not offered)
      and a hard-rule row ("Never write an out-of-enum value for `tdd`"); verify:
      `grep -c 'out-of-enum value for .tdd' skills/ptp-config/SKILL.md` returns at least 1.

## 2. ptp-workspace merge ownership

- [x] 2.1 In `skills/ptp-workspace/SKILL.md`'s *This contract owns no key's validity rule*
      paragraph, add `tdd` with owner `ptp-test-driven-development` to the key→owner list; verify:
      `grep -c 'tdd.*ptp-test-driven-development' skills/ptp-workspace/SKILL.md` returns at least 1.

## 3. README

- [x] 3.1 Add one `tdd` row to the README §Configuration key-reference table (after the `review.*`
      rows): `tdd` | `advisory \| mandatory` | `advisory` | effect line noting it is resolved but not
      yet consumed until the epic's enforcement slices land; verify:
      `grep -c '| .tdd. | .advisory' README.md` returns at least 1.

## 4. Verification

- [x] 4.1 Confirm the spec delta validates and the four edit sites agree; verify:
      `npx -y openspec validate 0064_01_tdd-config-key --strict` passes and `grep -c '"tdd"\|tdd'`
      across the four edited files each return at least 1.
