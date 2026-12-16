# TLDR — 0054_02_rename-review-markers-to-stages

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Rename the review-convergence marker directory from
`openspec/changes/<id>/reviews/` to `openspec/changes/<id>/stages/` everywhere, changing nothing else.

## What changes

- The four marker files move from `reviews/` to `stages/`, keeping their names (`brainstorm.json`,
  `plan.json`, `prd.json`, `code.json`) and their entire schema.
- The atomic temp-then-replace write moves with them, so the temp file still sits in the *same*
  directory as the marker it replaces.
- The code-marker fingerprint's exclusion glob becomes `openspec/changes/*/stages/`, still wildcard,
  still on all three digests.
- `openspec archive` now carries `stages/` along with the archived change.
- 23 prompt files (1 agent, 13 commands, 9 skills) and 6 capability specs are updated.
- `openspec/prds/reviews/` is deliberately **not** renamed — it names a retired location, negatively.
- No schema change, no new fields, no new marker kinds, no migration. `BOTH_PHASES_DONE` is untouched.

## Surface area

**Files** — no source files; this is a prose-contract change.

- `skills/ptp-review-loop/SKILL.md` — modified — the owning contract: kind→file mapping, atomic write
  protocol, fingerprint exclusions, skip predicate, frontmatter description.
- `agents/ptp-review.md` — modified — the workflow review agent's combined `code.json` write.
- `commands/{review-full,review-plan-full,review-brainstorm-full,review-prd-full,review-loop,review-plan-loop,codex-review-loop,codex-review-plan-loop,codex-review-prd-loop,review-fix,status,backlog-continue,full-plan}.md` — modified — marker writers and readers.
- `skills/{ptp-review-brainstorm-full,ptp-review-prd-full,ptp-full,ptp-full-apply,ptp-backlog,ptp-backlog-continue,ptp-prd,ptp}/SKILL.md` — modified — combined writes and cross-references.
- `openspec/specs/{review-loop,status,backlog-continue,prd-location,review-prd,full-plan}/spec.md` — modified — normative path text.
- `openspec/changes/0054_02_.../specs/{same six}/spec.md` — added — the `MODIFIED` spec deltas.
- `README.md`, the `backlog` spec, and `workflows/` — **unchanged**; verified to carry no marker path.

**Classes / components** — None.

**Methods / functions** — None.

**Models / data** — the review-convergence marker's on-disk *location* changes; its record shape
(`kind`, `terminalState`, `reviewers`, `iterations`, `minSeverity`, `timestamp`, plus `gateState` and
`fingerprint` for `kind = code`) is unchanged.
