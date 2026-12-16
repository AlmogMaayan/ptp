# Design — 0083_01_remove-prd-surface

## Decisions

**Retire three specs by hand, not with REMOVED deltas.**  `prd-authoring`, `prd-location` and `review-prd` are wholly about PRD.  A REMOVED delta that empties a spec aborts `openspec archive`.  So the apply agent deletes `openspec/specs/prd-authoring/`, `openspec/specs/prd-location/` and `openspec/specs/review-prd/` directly.  `openspec/` is gitignored, so this is a local-only edit.

**Use REMOVED deltas only where a whole requirement is PRD-only and the spec survives.**  That is three requirements:

- `change-selector`: "`/ptp:prd` is a limited/hybrid producer for the free-text case".
- `change-selector`: "The base grammar's bare-id resolution is unchanged for consumers".  Its free-text reinterpretation is confined to `ptp-prd`.  Consumer STOP behavior stays owned by the base resolution requirements.  `/ptp:prompt-write` owns its own free-text rule in its own skill.
- `run-at-model`: "prd-full honors the caller-side model: override token".

These give the change its mandatory delta and archive cleanly.

**Sweep incidental mentions by hand, not with MODIFIED deltas.**  About 35 mixed requirements in 15 other main specs mention PRD in passing.  A MODIFIED block must reproduce each requirement in full.  That would be thousands of copied lines for one-word edits.  The apply agent edits those spec files in place instead.  The sweep rules:

- Drop `prd` from a list of kinds, commands or files, and fix the count word ("four" becomes "three").
- Delete a scenario whose only subject is PRD.
- Keep every other behavior of the requirement unchanged.
- **Invariant:** do not touch the three REMOVED-target requirement blocks.  Archive must still find them by header.

**`ptp-review-loop` keeps three kinds.**  `code`, `artifact` and `brainstorm` remain.  The `prd` kind row, the change-folder input variant, the PRD dispatch, fix, verify and budget branches, and the `stages/prd.json` marker path all go.  Every count that included `prd` drops with it: "four kinds" becomes "three", the "six-kind" stage-record family "five-kind" (also `commands/status.md`), "nine loop-driving callers" "seven".

**The linter keeps its soft-budget machinery.**  `scripts/ptp-compact-lint.js` drops the `'prd.md': 1200` entry and its comment clause.  `SOFT_BUDGETS` stays as an empty map, and the `BUDGET_OVERRUN` code stays.  The `compactness-linter` spec fixes a nine-code vocabulary, and deleting the code would change it.

**`ptp-artifact-contract` goes from nine rows to eight.**  `brainstorm.md` becomes the only soft budget with no key.  The prose-readability file list loses `prd.md`.

**Re-cut artifact moves lose `prd.md`.**  In `ptp-change-selector` §4b, `commands/plan-multiple.md` and `ptp-full`, the move-before-delete rule stays.  It now names `brainstorm.md` and `analysis.md` as its examples.  The "lowest-numbered story anchors the PRD" reasoning is deleted.

**Hybrid producer wording becomes generic.**  `ptp-change-selector` §5 loses `/ptp:prd` from the Role A list and loses its limited/hybrid bullet.  `ptp-prompt-write` drops "the same role `/ptp:prd` plays".  It keeps its own citation of §5.

**`check-prompt-budgets.js`** drops the `codex-review-prd.md` exemption.  A stale entry is itself a violation ("names an existing command").  It also drops `'PRD'` from `ACRONYM_ALLOWLIST`, because no scanned file uses it any more.

**What "prd" hits are kept on purpose.**

- README changelog rows.
- `baselines/*.json`.
- The "PRD to PR" tagline in `.claude-plugin/*.json`, which is the product name, and whose file slice 0083_06 owns.
- The external `prd:*` plugin.

The final grep excludes exactly these.

## Risks

Sibling slices 0083_02 to 0083_06 were planned from the pre-sweep spec text.  A sibling MODIFIED block on a swept requirement (for example `change-selector` "A `NEEDS SPLIT` change is replaced by its own children", or `plan-multiple`'s re-cut requirement) would bring PRD wording back at archive.  Those siblings must drop the PRD text from their MODIFIED blocks.
