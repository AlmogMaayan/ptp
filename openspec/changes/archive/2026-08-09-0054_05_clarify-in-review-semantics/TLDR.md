# TLDR — 0054_05_clarify-in-review-semantics

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Stop every live doc and spec from implying that a backlog epic sitting in
`in-review` is waiting on an automated code review — it already passed one, and what it is actually
waiting for is the archive.

## What changes

- The `blocked` vs `in-review` distinction gets written down once, in `skills/ptp-backlog/SKILL.md`:
  **`blocked` is missing the human verification; `in-review` is missing the archive.**
- `openspec/specs/backlog/spec.md` drops its leftover "`in-review` … SHALL have no performer" clause,
  which two other passages in the same file already contradict.
- `openspec/specs/backlog-continue/spec.md` stops mandating an unconditional `/ptp:review-full` for an
  `in-review` target and calls it a **gate** — satisfied by an eligible convergence marker, or by running
  the review when the marker is absent or ineligible — matching the marker-skip rule already shipped in
  that same file.
- `openspec/specs/plugin-docs/spec.md` now requires `README.md` to gloss the `In Review` board column and
  to describe the settle command's review as a gate.
- `README.md` gets that gloss and a corrected `/ptp:backlog-continue` catalog row.
- The one-line `description` of `commands/backlog-continue.md` and `skills/ptp-backlog-continue/SKILL.md`
  stops advertising "run `/ptp:review-full` to convergence" as work the epic still owes.
- Nothing executable changes: no transition row, no runner step, no marker or fingerprint rule. The
  status keeps its name.

## Surface area

**Files edited by the implementing agent**
- `skills/ptp-backlog/SKILL.md` — modified — authors the `blocked` / `in-review` distinction once.
- `README.md` — modified — glosses the `In Review` column; corrects the settle-command row.
- `commands/backlog-continue.md` — modified — frontmatter `description` names the gate.
- `skills/ptp-backlog-continue/SKILL.md` — modified — frontmatter `description` names the gate.

**Spec changes — carried by deltas, applied by `/ptp:archive`, never hand-edited**
- `openspec/changes/0054_05_clarify-in-review-semantics/**` — added — the change artifacts and three spec
  deltas (`backlog`, `backlog-continue`, `plugin-docs`).
- `openspec/specs/backlog/spec.md` — retires the stale no-performer clause (`MODIFIED` delta).
- `openspec/specs/backlog-continue/spec.md` — bare-flow review step becomes a gate (`MODIFIED` delta).
- `openspec/specs/plugin-docs/spec.md` — adds the README gloss and catalog obligations (`ADDED` delta).

**Classes / components**
None.

**Methods / functions**
None.

**Models / data**
None — the status enum, the default option table, and `backlog.statusOptions` are untouched.
