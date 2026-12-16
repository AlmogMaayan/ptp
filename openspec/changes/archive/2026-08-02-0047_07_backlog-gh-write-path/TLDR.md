# TLDR — 0047_07_backlog-gh-write-path

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** the backlog's write path stops being written against an abstract transport and is
bound to concrete `gh` CLI calls, which restores creating entries, running epics, editing bodies and
resuming halted epics — on draft-issue cards; an issue- or PR-backed card stays status-writable only.

## What changes

- **Each write stage names a real command.** Creating an entry is `gh project item-create` carrying the
  title **and** the whole composed body in one call; updating a body is `gh project item-edit --title
  --body`; committing a status is `gh project item-edit` against the `Status` field.
- **Title and body are written together.** `gh` sets both in one mutation and, given only one, refills the
  other from its own read — so ptp always sends both, composed from a fresh read, or it would quietly
  overwrite a body it never composed.
- **A second identifier appears, and is kept in its place.** `gh`'s title/body route needs the card's
  *draft-issue content id*, not the item id that is the entry's identity. It is treated purely as a
  dispatch coordinate: it never appears as an entry's identifier, in any argument, or in any report.
- **The composed body is protected in transit.** One argument, LF endings, no shell expansion on any byte,
  and a delimiter check that refuses rather than truncating — because one mangled line silently destroys
  an entry's change links, warnings, run baseline and notes.
- **Creation-failure handling comes back to life.** The board scan, the `unidentified` journal rows, the
  `unresolved-create` verdict and the orphan repair were unreachable under the old transport and are
  reachable again, with the same six outcomes and six terminal verdicts as before.
- **Refusals get sharper, not broader.** An issue- or PR-backed card is refused only when a write actually
  touches its title or body; its status writes still work, and ptp never edits a real repository issue or
  pull request to get around it.
- **The four writer commands and the README are rewired**, each inside its one existing refusal contract.

## Surface area

- **Files** — `skills/ptp-backlog-write/SKILL.md`; `commands/backlog-add.md`;
  `commands/backlog-edit.md`; `commands/backlog-run.md`; `commands/backlog-continue.md`; `README.md`;
  spec deltas under `openspec/changes/0047_07_backlog-gh-write-path/specs/` for `backlog`,
  `backlog-github-projects`, `backlog-run` and `backlog-continue`.
- **Classes / components** — None. ptp ships prose contracts, not code.
- **Methods / functions** — None. The `gh` invocations described (`gh project item-create`,
  `gh project item-edit`, `gh project item-list`) are external commands this change documents, not
  functions it defines.
- **Models / data** — None added. The ten-field entry model, its five board carriers, the sentinel-fenced
  metadata block and the status option table are all unchanged; the draft-issue content id is a transient
  dispatch coordinate and is not stored, modelled, or carried by any entry.
