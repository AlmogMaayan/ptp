# TLDR — 0048_04_backlog-non-draft-take-consumers

*Human-facing summary. NOT a source of truth and NOT an implementation input — see `proposal.md` /
`design.md` / `tasks.md` / `specs/` for the authoritative detail.*

**In one sentence:** Once `0048_03` lets the backlog write an issue- or PR-backed card's title and body,
this slice retires every downstream statement that such a card's write is refused — and replaces the
README's now-false promise with the truth that a backlog write can edit a real issue's or pull request's
own body.

## What changes

- The `backlog-run` capability's take-refusal requirement is **REMOVED** (its whole subject is a condition
  that can no longer occur), and its pre-run blast-radius announcement is **MODIFIED** to disclose the
  out-of-board repository-artifact edit — six items before, six after, still an announcement and not a gate.
- The `backlog-continue` capability's *…and refuses an unwritable body per entry* requirement is **REMOVED**
  and re-**ADDED** without the refusal half, because the header itself bound a surviving obligation to a
  lapsed one. Every dispatch obligation survives in substance.
- The `backlog-github-projects` documentation requirement is **MODIFIED**: the docs must now say title/body
  updates work on all three content types a board item can carry and name the repository artifact edited,
  and must **not** call such a card `Status`-writable only.
- The four `commands/backlog-*.md` refusal contracts each lose exactly one ground; their shape, order,
  precondition anchors and *exactly one refusal* rule are untouched.
- `skills/ptp-backlog-run/SKILL.md`'s blast-radius item 6 is promoted from dead aside to live consequence.
- `README.md`'s write-surface paragraph is rewritten; the version-history table is never touched.
- **Nothing is reclassified**: the `take-failed` bucket, `store-write halt`, the four backlog-level buckets
  and the five loop-terminal states all survive — this slice deletes a *cause*, never a classification.

## Surface area

**Files**

- `openspec/changes/0048_04_.../specs/backlog-run/spec.md` — added — 1 REMOVED + 1 MODIFIED requirement.
- `openspec/changes/0048_04_.../specs/backlog-continue/spec.md` — added — 1 REMOVED + 1 ADDED requirement.
- `openspec/changes/0048_04_.../specs/backlog-github-projects/spec.md` — added — 1 MODIFIED requirement.
- `commands/backlog-run.md` — modified — one refusal ground and its consequence paragraph excised.
- `commands/backlog-edit.md` — modified — same ground excised.
- `commands/backlog-continue.md` — modified — same ground excised.
- `commands/backlog-add.md` — modified — same ground excised.
- `skills/ptp-backlog-run/SKILL.md` — modified — blast-radius item 6 restated as a live consequence.
- `README.md` — modified — write-surface paragraph rewritten; `/ptp:backlog-run` bullet's item-6 gloss
  extended.

**Classes / components:** None — this repo ships prose contracts, not code.

**Methods / functions:** None.

**Models / data:** None. No entry field, board field, bucket, terminal state or report shape changes.
