## 1. Failing linter fixtures first

- [x] 1.1 `tests/cli/compact-lint.json` (compactness-linter): add cases `tldr-missing-is-low-advisory` (compliant story, no tldr: `findings` is exactly one low `TLDR_MISSING` on `tldr.md`), `uppercase-tldr-satisfies` (`TLDR.md`: `findings` `[]`, `contractVersion` `2`) and `tldr-over-soft-budget` (151-word `tldr.md`: one low `BUDGET_OVERRUN`); verify: `node scripts/ptp-skill-behavior-tests.js` fails exactly those cases.

## 2. Contract, schema fork, linter

- [x] 2.1 `skills/ptp-artifact-contract/SKILL.md` (compact-artifact-contract): swap the `TLDR.md` row for a soft 150-word `tldr.md` row owning "explain this openspec/change to an idiot"; rewrite §1's heading version and soft-budget sentence, §2's "No TLDR" rule and §5's version (`2`) per the delta. [prose-exempt: contract readers]; verify: `grep -c "No TLDR"` prints 0 and the phrase occurs once.
- [x] 2.2 `schemas/ptp-compact/schema.yaml` (schema fork): `version: 2`; add artifact `tldr` (generates `tldr.md`, description exactly "explain this openspec/change to an idiot", template `tldr.md`, requires `proposal`) plus `templates/tldr.md`; copy the folder over `openspec/schemas/ptp-compact/`; verify: `npx -y openspec schema validate ptp-compact` passes and `diff -r schemas/ptp-compact openspec/schemas/ptp-compact` prints nothing.
- [x] 2.3 `scripts/ptp-compact-lint.js` (compactness-linter): `CONTRACT_VERSION = 2`; replace `TLDR_PRESENT` with low `TLDR_MISSING` in the same order slot, found by a lowercased top-level directory scan preferring exact `tldr.md`; `SOFT_BUDGETS['tldr.md'] = 150`, read through the found name; update the header comment; verify: `node scripts/ptp-skill-behavior-tests.js` passes 1.1's three cases.

## 3. Writers and readers

- [x] 3.1 `commands/plan.md` (compact-writers, run-at-model): replace step 3's `TLDR.md` bullet with one writing `tldr.md` right after `proposal.md` per the contract, rewriting either spelling in place and never in an epic container; make hard rule "never read `tldr.md` as an input". [prose-exempt: plan runs]; verify: `grep -c "create \`TLDR.md\`" commands/plan.md` prints 0.
- [x] 3.2 `commands/review-plan.md` (review-loop): step 2 loads `tldr.md` in any case, a contradiction with `proposal.md` being condition 7, Codex payloads omitting it; Legacy tolerance exempts a `TLDR.md`'s presence, not that check; the fifth retired pressure becomes `tldr.md` absence, `TLDR_MISSING` included, mirrored at `commands/codex-review-plan.md:131`. [prose-exempt: artifact reviewers]; verify: both files contain `TLDR_MISSING`.
- [x] 3.3 `commands/archive.md`, `skills/ptp-archive-and-deploy/SKILL.md`, `skills/ptp-archive-and-merge-to-master/SKILL.md` (archive-and-deploy): change `TLDR.md` to `tldr.md` in each absent-artifact list. [prose-exempt: archive runs]; verify: `grep -c "TLDR.md"` prints 0 for all three.

## 4. Docs and release

- [x] 4.1 `README.md` (plugin-docs): add `tldr.md` (plain-language summary) to the `/ptp:plan` row; add the delta's `0.25.0` changelog row above `0.24.0`. [prose-exempt: README readers]; verify: that row contains `tldr.md` and `grep -c '\*\*0.25.0\*\*' README.md` prints 1.
- [x] 4.2 `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`: `0.24.0` → `0.25.0`, nothing else. [prose-exempt: plugin loader]; verify: `node -e` parses both and asserts `.version` and `.plugins[0].version` equal `0.25.0`.

## 5. Verification

- [x] 5.1 Verifies all files above: `npx -y openspec validate 0090_01_tldr-md-per-change --strict` passes; `node scripts/ptp-test.js` with no change id passes except the 8 pre-existing `prompt-budgets` violations; `grep -rn TLDR_PRESENT scripts tests skills commands` prints nothing.
- [x] 5.2 Verifies the linter on this story: `node scripts/ptp-compact-lint.js --workspace . --change 0090_01_tldr-md-per-change --assume-contract=ptp-compact --format=json` reports `contractVersion` `2` and exactly one finding, low `TLDR_MISSING`.
