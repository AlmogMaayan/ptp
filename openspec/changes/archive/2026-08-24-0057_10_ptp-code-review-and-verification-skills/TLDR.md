# TLDR — 0057_10_ptp-code-review-and-verification-skills

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add PTP-owned replacements for the three Superpowers review/completion skills, plus an
automated pressure-test gate, without rewiring a single caller.

## What changes

- New skill `ptp-requesting-code-review` — contract compliance first, code quality second, structured
  findings only.
- New skill `ptp-receiving-code-review` — verify every finding, reject false positives, stale and
  unverifiable ones, fix only confirmed defects, re-verify.
- New skill `ptp-verification-before-completion` — fresh, risk-proportional evidence per completion claim,
  with a declared `N/A` kept distinct from an unresolved gap.
- New pressure-case corpus, plus passes in PTP's one shared skill harness
  (`scripts/ptp-skill-behavior-tests.js`, shared with `0057_09`) that gate rule coverage and rule-text
  retention, the soft word budget, agent-neutrality, and finding vocabulary.
- New `code-review-skills` spec capability.
- No caller is edited: every `superpowers:*` invocation stays until `0057_11`. The only pre-existing file
  this slice may touch is the shared harness, and only to add passes.

## Surface area

- **Files** —
  `skills/ptp-requesting-code-review/SKILL.md` — added — the review pass and the finding record;
  `skills/ptp-receiving-code-review/SKILL.md` — added — finding verification, verdicts, and fixes;
  `skills/ptp-verification-before-completion/SKILL.md` — added — evidence rules for completion claims;
  `tests/pressure/code-review-skills.json` — added — the pressure-case corpus;
  `scripts/ptp-skill-behavior-tests.js` — added, or modified if `0057_09` created it first — the one
  shared conformance and coverage gate.
- **Classes / components** — None.
- **Methods / functions** — None exported; `scripts/ptp-skill-behavior-tests.js` runs as a script and exits
  `0` or `1`.
- **Models / data** — The fixture's `meta` block, the pressure case record (`id`, `skill`, `ruleId`,
  `ruleAnchor`, `category`, `scenario`, `expectedOutcome`, `mustContain`, `mustNotContain`), and the
  six-field finding format `0057_07` owns (`key`, `severity`, `location`, `defect`, `evidence`, `remedy`).
