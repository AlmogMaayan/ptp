## Decision

Add `opus-recut` as a sixth stage-record kind in the lifecycle family, with the closed `terminalState` vocabulary `split` | `declined` | `fallback` | `failed` | `not-needed`.

Its optional fields are `reason`, `effortLine` (the `effort.md` line 1 the pass saw) and `opusParent` (the original opus parent id).

The family already gives the new kind its file rule, atomic write, tolerant read and archive carry (`openspec/specs/stage-records/spec.md:6-32`, `:168-196`).  This slice only widens the closed lists: the kind list (`:9-11`), "exactly five kinds" (`:55`), the field-exclusion rules (`:86-88`) and the non-deciding requirement (`:230-254`).

`/ptp:status` shows the record as one note in the plan row's notes cell, read through the tolerant read.  An absent or unusable record shows `opus re-cut: not checked`.  The table keeps its nine rows (`commands/status.md:177-189`), and a container renders no plan row, so it shows no note (`commands/status.md:26-32`).

The five-kind family text in `skills/ptp-review-loop/SKILL.md:299-312` becomes six kinds.

## Alternatives

- **A tenth `/ptp:status` row** — rejected.  The prompt and the container brainstorm fix nine rows (`0106_00` brainstorm, Assumptions), and the record describes planning, so it belongs beside the plan row.

- **Reuse the apply-note rule's silence on unknown** (`commands/status.md:150`) — rejected.  The point of the record is that a missing one is visible, so unknown renders as "not checked" (prompt default 11).

- **A review-family kind** — rejected.  The record has no reviewers, iterations or tally.  The lifecycle family already forbids `reviewTally`, `fingerprint` and `gateState`.

## Assumptions

- The field names `reason`, `effortLine` and `opusParent` are chosen here, because slice `0106_04_opus-recut-record-writer` writes them and needs a fixed name — the prompt names the facts but no field names.

- The note reads the record from the folder the table is rendered from, active or archived, like every other row (`commands/status.md:36`).

- `openspec/specs/review-loop/spec.md:1571-1580` stays unchanged.  It already says "no lifecycle stage record" is an input to the skip predicate, and that covers the new kind.

- No writer is added and the `/ptp:status` writer list (`commands/status.md:201`) names no new writer.  Slice `0106_04` adds the writer.

- The `ptp-review-loop` SKILL.md measures about 9,340 of its 10,000-word cap (`scripts/check-prompt-budgets.js:31`), so its edit must stay a few words long.
