# Design — 0064_02_apply-tdd-gate-and-test-entry

## Decisions

**`mandatory`-blocking reuses the prose-contract boundary.** The gate uses the exact "touches
executable code" boundary the TDD skill's prose-contract exemption already defines — not a second
definition. An executable-code task under `mandatory` needs a `red` entry before its `[x]`; a
prose-only task records `{ task, exempt: "prose contract", reader }` and is checkable without one; a
task touching both is not exempt and needs the `red` entry. The apply files never load
`ptp-test-driven-development` for a prose-only task, because the exemption already covers that
boundary. Under `advisory` none of this blocks.

**`tests` array shape.** Optional, apply-only. Each entry is one of two closed shapes: an executed
`{ task, test, red, green }` (`red` = `<command> -> failed: <reason>`, `green` = `<command> ->
passed`) or an exempt `{ task, exempt: "prose contract", reader }`. The strings are an **audit trail,
not a re-runner** — evidence, never machine-executed — and are subject to the stage-records tolerant
read: a malformed array resolves the record to its terminal state, never to unknown, never an error.

**`tdd` is resolved in-executor.** Rather than thread a new resolved Input through an out-of-scope
upstream, each apply entry point resolves `tdd` itself via `ptp-workspace`'s forgiving layered read
(default `advisory`), keeping every edit inside the two in-scope apply files. This is a config read,
not a re-derivation of a parent-resolved Input, so it respects the Inputs "never re-derive" rule.
Forgiving-default-`advisory` means an unset key reproduces today's behavior exactly.

**`scripts/ptp-test.js`.** Runs `ptp-skill-behavior-tests.js`, `check-prompt-budgets.js`,
`sync-openspec-skills.js --check`, and `ptp-compact-lint.js --assume-contract=ptp-compact` in order,
one pass/fail line each, running all steps (not short-circuiting) and exiting non-zero on any failure.
The compact-lint step needs a change target, so the script takes an optional change id (positional /
`--change` / `PTP_TEST_CHANGE`); absent one, that step is `skipped (no change id)` and non-fatal. The
apply files wire it as the project suite **only when the workspace root is the ptp repo itself**
(detected by `.claude-plugin/plugin.json` naming `ptp`); a consuming project's generic test/lint path
is untouched.

## Invariants

- **The gate reads executor state, not the record.** The record is written once, atomically, at the
  terminal point — *after* tasks are checked. So the `mandatory` block is enforced from the executor's
  own per-task knowledge at check-off time; the `tests` array only records the outcome. This preserves
  the stage-records rule that no gate reads `stages/apply.json`; the array is strictly non-deciding.
- **The return contract is byte-identical.** `ptp-full-apply`'s halt gate reads the returned
  `stageReached`, never the record. Keeping `{ stageReached, tasksChecked, tasksTotal,
  validationPassed, notes }` unchanged means the evidence is invisible to every existing consumer:
  `blocked` is already legal, so the gate surfaces through the existing enum and `notes`, and the
  `tests` detail is available only to whoever opens `stages/apply.json`.

## Migration

Additive and forgiving: an absent `tests` array and an unset `tdd` each reproduce today's behavior.
No record version, no migration. Rollback = delete the new script and revert the prose. Version bump
(plugin/marketplace/README changelog) is slice `0064_05`, out of scope here.

## Risks

The `## Evidence` addition pushes `ptp-test-driven-development/SKILL.md` over the 500-word budget (496
today, failing at `>= 500`), so it carries an explicit `<!-- budget-exception: … -->` line with a
stated reason (new normative content, not duplication), which `ptp-skill-behavior-tests.js` honors and
the skill contract permits. Test plan: prose files verify via grep RED→GREEN; `behavior-tests.md`'s
new `requires` assertion is authored to match the `## Evidence` text (RED before the SKILL.md edit,
GREEN after), verified by `node scripts/ptp-skill-behavior-tests.js`; `scripts/ptp-test.js` gets a
`tests/cli/ptp-test.json` fixture asserting `--help` exit 0 (a bounded, sibling-free path) written
before the script (RED) then made GREEN by it.
