# TLDR — 0057_06_prompt-and-codex-payload-compaction

Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Shrink everything PTP renders into a model's context — command files, skill
bodies, frontmatter descriptions, agent prompts, and the closed-book Codex review payload — behind a
checked-in budget checker, then measure the finished B1 epic against the 0057_01 baseline.

## What changes

- Every frontmatter `description` becomes a 10–25-word routing sentence; skill descriptions drop from
  4,931 to ≤800 words, command descriptions from 2,255 to ≤900.
- Commands that have an owning skill become ≤300-word front doors that parse arguments, invoke one
  owner, and report change id / state / failures / next command.
- Copied rubrics and duplicated hard-rule lists are deleted; the `ptp` skill becomes a ≤600-word router
  carrying a command index and a policy → owner index.
- The six skills over 10,000 words are sectioned: text moves verbatim into `references/*.md` and
  `SKILL.md` keeps a section index.
- Both agent prompts shrink to ≤1,500 words of task-specific input.
- The closed-book Codex payload carries a per-review-kind required set; `TLDR.md` and `effort.md` are
  never inlined; later fresh-process iterations carry only the current contract plus compact finding
  state. Closed-book stays the default; no sandbox reads, no resumed sessions.
- A new `scripts/check-prompt-budgets.js` enforces every budget with an exit code.
- A new `openspec/analysis/ptp-token-reduction-b1-result.md` records the B1 verdict.

## Surface area

**Files**
- `scripts/check-prompt-budgets.js` — added — enforces every prompt-surface budget with an exit code.
- `openspec/analysis/ptp-token-reduction-b1-result.md` — added — the final B1 measurement record.
- `skills/<six oversized>/references/*.md` — added — verbatim sections moved out of `SKILL.md`.
- `commands/*.md` (56) — modified — short descriptions, thin front doors, deduplicated policy.
- `skills/*/SKILL.md` (43) — modified — short descriptions; six also sectioned.
- `skills/ptp/SKILL.md` — modified — reduced to a router plus a policy-owner index.
- `agents/ptp-apply.md`, `agents/ptp-review.md` — modified — task-specific prompts only.
- `commands/codex-review*.md`, `skills/ptp-review-loop/SKILL.md` — modified — per-kind payload set.

**Classes / components**
- None.

**Methods / functions**
- `scripts/check-prompt-budgets.js` — added — budget evaluation entry point plus a `--self-test` mode
  and a `--list-exempt` mode.

**Models / data**
- None.
