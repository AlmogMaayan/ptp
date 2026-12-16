# Tasks — 0085_03_unwire-codex-and-fanout-telemetry

## 1. Codex mode (`codex-mode` spec)

- [x] 1.1 In `skills/ptp-codex-mode/SKILL.md`, delete the "The one telemetry relaxation" paragraph (with its two-item list) and the "Both `codex exec` call sites, one rule" paragraph; change the Orthogonality note's "This rule applies" to "The canonical read-only invocation rule applies"; verify: `grep -nE "0032_05|call sites, one rule|This rule applies" skills/ptp-codex-mode/SKILL.md` prints nothing.
- [x] 1.2 In the same file, delete the whole "## Telemetry: bracketing a read-only `codex exec` window" section and the summary bullet starting "The **one telemetry relaxation**"; verify: `grep -niE "telemetry|otel|consent" skills/ptp-codex-mode/SKILL.md` prints nothing, and `node scripts/ptp-single-pass-role-tests.js` exits 0.

## 2. Parallel fan-out (`parallel-fanout` spec)

- [x] 2.1 In `skills/ptp-parallel-fanout/SKILL.md` condition 1, replace "It has exactly **one closed exception**:" through the "The exception is closed" paragraph (quote, table, both paragraphs) with one sentence: condition 1 has no exception, and a member writing any shared path outside its own subtree fails it; verify: `grep -nE "closed exception|telemetry.root" skills/ptp-parallel-fanout/SKILL.md` prints nothing.
- [x] 2.2 In the same file, drop `ptp-telemetry` from the config-resolution sentence, `telemetry.mode` from the "resolve independently" sentence, "and any future telemetry attribution" from the batching paragraph, and rewrite the summary's condition-1 exception bullet to state there is no exception; verify: `grep -ni telemetry skills/ptp-parallel-fanout/SKILL.md` prints nothing.

## 3. Callers (`plan-multiple`, `brainstorm-decompose`, `full-plan` specs)

- [x] 3.1 In `commands/plan-multiple.md`'s condition-1 table row, delete the sentence "Writes into the shared `ptp-telemetry` store … do **not** defeat this condition."; verify: `grep -n "telemetry" commands/plan-multiple.md` prints nothing.
- [x] 3.2 In `commands/brainstorm-decompose.md` step 1, delete "; the shared `ptp-telemetry` store is the contract's closed exception" and keep the closing parenthesis; verify: `grep -n "telemetry" commands/brainstorm-decompose.md` prints nothing.
- [x] 3.3 In `skills/ptp-full/SKILL.md` Phase A step 2, delete ", with `ptp-telemetry` appends as `0034_01`'s closed exception"; verify: `grep -n "closed exception\|ptp-telemetry" skills/ptp-full/SKILL.md` prints nothing.

## 4. Verification

- [x] 4.1 Run `grep -rnE "closed exception|otel\.\*" skills commands agents workflows --exclude-dir="ptp-telemetry*"` (expect no output), `node scripts/ptp-single-pass-role-tests.js` and `node scripts/ptp-apply-role-tests.js` (expect exit 0), `node scripts/check-prompt-budgets.js` (expect no violation naming a file edited here), and `npx -y openspec validate 0085_03_unwire-codex-and-fanout-telemetry --strict` (expect valid).
