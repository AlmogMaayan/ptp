# Design — 0090_01_tldr-md-per-change

## Decisions

- **`TLDR_MISSING` takes the first code-order slot that `TLDR_PRESENT` held.**  The vocabulary stays at eleven codes, and the ordering stays stable for every other code.  Rejected: keeping `TLDR_PRESENT` for an uppercase file, because a case-insensitive match makes both spellings the same file.

- **The linter finds the file by scanning the change folder's top-level entries and comparing lowercased names.**  `fs.existsSync` is case-insensitive only on Windows and macOS, so Linux would disagree.  When both `tldr.md` and `TLDR.md` exist on a case-sensitive disk, the exact `tldr.md` wins and no extra finding is raised.

- **The soft budget is `SOFT_BUDGETS['tldr.md'] = 150`, looked up through the found file name.**  A `BUDGET_OVERRUN` finding and a budget-exception note name the real file, so an uppercase legacy file is reported under its own name.

- **The schema adds one `tldr` artifact that requires only `proposal`, and nothing requires `tldr`.**  The four inherited artifacts keep their ids, `generates` values and `requires` edges, so apply tracking is untouched.  The schema is dormant today, because `openspec/config.yaml` names `spec-driven` and no change carries `.openspec.yaml`.  The `version` bump to `2` is the compatible kind, because a v1 change without `tldr.md` reads as advisory rather than defective.

- **The installed copy under `openspec/schemas/ptp-compact/` is replaced wholesale from `schemas/ptp-compact/`.**  It has already drifted from its source, so a patch would keep the drift.

- **Only in-session artifact review checks `tldr.md` against `proposal.md`.**  The Codex payload keeps excluding it, so `prompt-compaction` stays unchanged, and the Codex readers skip that one check.  `commands/codex-review-plan.md` restates the six retired pressures, so its bullet is edited to match.

- **`tldr.md` absence stays a retired pressure, with the lint's `TLDR_MISSING` report included.**  Without that, the Medium mapping for lint reports would make every review-plan fix loop backfill old changes.

## Invariants / flow

- `/ptp:plan` writes `tldr.md` after `proposal.md` and never reads it as an input.  An epic container never receives one.

- `scripts/ptp-test.js <id>` fails its compact-lint step on any finding, low included.  Its grading is left unchanged.  This story has no `tldr.md`, so its verification runs the suite without a change id and runs the linter separately.

## Risks

- `npx -y openspec schema validate ptp-compact` could reject the new artifact → the task that adds it runs that command as its check.
