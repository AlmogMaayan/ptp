# backlog-run — delta for 0048_04_backlog-non-draft-take-consumers

`0048_03_backlog-write-non-draft-body` widens the write path's dispatch table so that **Issue-** and
**PR-backed** entries route their title/body writes through a **content-mutation route** instead of being
refused before dispatch. The per-content-type body-carrier refusal this capability consumes therefore no
longer applies, and the runner's take can no longer fail for an entry's content type.

**One requirement is REMOVED and one is MODIFIED.**

- The removal is total, not a narrowing: the requirement's **header** is the false claim, and OpenSpec
  matches MODIFIED blocks by header, so emptying its body would leave the falsehood standing.
- The modification is a **promotion**, not a rewrite: `skills/ptp-backlog-run/SKILL.md`'s blast-radius
  item 6 already discloses that a body-carried write against an issue- or pull-request-backed card edits
  **that issue's or pull request's own body**. That sentence is dead text while the write is refused and
  becomes the run's most consequential side effect once `0048_03` lands, so the capability text stops
  being silent about it.

**Nothing is reclassified.** The `take-failed` bucket, the `store-write halt` terminal state, the four
backlog-level buckets, the five loop-terminal states, the three write points and their transport
dispatches are all **unchanged and not restated here** — their subject is a write group that did not
complete, of which a transport failure and a `status` pre-write-check difference remain live causes. This
delta deletes a **cause**, never a classification.

## REMOVED Requirements

### Requirement: An entry whose body cannot be written fails its take rather than running

**Reason**: Its entire subject is a condition that no longer occurs. The requirement is keyed on an epic
whose entry's content type offers **no in-board path to update the body**, and it prescribes what follows:
the take refused before dispatch, `/ptp:full` not invoked, the epic reported in `take-failed`, and a
reason naming the content type and the missing in-board mutation. After
`0048_03_backlog-write-non-draft-body` routes Issue- and PR-backed title/body writes through the
content-mutation route, none of the **three** content types a board item can carry lacks that path, so
every branch of the requirement is unreachable. Its two scenarios go with it, both being keyed on an
issue-backed head of the ready set. `0048_03`'s **two fail-closed leaves** — a content type **outside those
three**, and a content type whose **content node id was not returned** — are the write path's own, survive
untouched, and are **not** what this requirement described: it was keyed on a content type that has no
in-board body path *by design*, not on an unroutable or unaddressable one.

**Migration**: Nothing is carried forward, because nothing in it survives its condition — and nothing is
lost either. The machinery it borrowed is **owned elsewhere and untouched**: a WRITE 0 group that does not
complete is still the `store-write halt` terminal state (*`store-write halt` is a loop-terminal state
ranked above `halted`*), the epic is still reported in the **`take-failed`** bucket with its entry status
handled by that bucket's own rules (*`take-failed` is a fourth backlog-level bucket*), and a take that
fails still halts the run without re-dispatch (*A write group that does not complete halts the run without
re-dispatch*). The at-most-one-`take-failed` rule, the halt-on-first-failure rule, and the prohibition on
skipping an entry to take a later one are all stated by those requirements and are unchanged. The
user-facing consequence of the widened write path is disclosed instead by *The pre-run blast-radius
announcement* below.

## MODIFIED Requirements

### Requirement: The pre-run blast-radius announcement

Before the first epic runs, and after the ready set is computed, `/ptp:backlog-run` SHALL emit an
announcement stating:

1. the effective round cap and its source (the default, or the `rounds:` token),
2. the feature branch every epic will land on,
3. the projected epic list — the currently-ready epics in order, up to the cap — explicitly labelled a
   **projection**, because recomputation may change what is ready,
4. that all of this **code** lands on that **one** branch, **uncommitted and unarchived**, and that the
   command never commits, pushes, merges, archives, or deploys,
5. what the user must do afterwards: review the branch, run `/ptp:archive <id>` per fully-processed slice,
   and ship manually,
6. that **backlog status writes are not covered by item 4**: they land on a **shared board, immediately,
   outside git, visible to the whole team**, and are **not undone by discarding the feature branch** — and
   that where an entry's card is **backed by a real issue or pull request**, a backlog write to a
   **body-carried field** also edits **that issue's or pull request's own body**, a repository artifact
   outside the board.

Item 6 SHALL be stated because item 4 is true of the **code** and false of the **backlog**, and leaving the
difference unstated would let a user believe a discarded branch undoes the run entirely.

Item 6's **issue-or-pull-request clause** SHALL be stated for the same reason at one remove: every one of
the runner's three write points dispatches body-carried fields — `runBaseline` at the take,
`changeEpics` and `attributionWarnings` at WRITE 1, the `runBaseline` clear and any `notes` line at
WRITE 2 — so on such an entry the run edits a repository artifact the board view does not show, and
discarding the feature branch does not undo that either. The clause SHALL name the artifact edited (the
issue's or pull request's own body) rather than only asserting that the write "leaves the board".

The announcement SHALL NOT describe such an entry as unwritable, un-takeable, refused, or in any way
excluded from the run: after the write path carries body-carried fields on all three content types, an
issue- or pull-request-backed entry is taken and run exactly like any other, and the clause exists to
disclose a **consequence**, not a **limitation**.

The announcement is an **announcement, not a confirmation gate**: the run proceeds without waiting for user
input, because the scope is already bounded twice — by the round cap and by the store's own ready set.
The issue-or-pull-request clause SHALL NOT be escalated into a gate, a prompt, or a per-entry
confirmation.

#### Scenario: The board consequence is announced before it happens

- **WHEN** an invocation is about to process five epics
- **THEN** the announcement names the branch, states that five epics of uncommitted and unarchived code
  will land on it, and states that the backlog status writes land immediately on a shared board and are not
  undone by discarding the branch

#### Scenario: An issue-backed entry's out-of-board edit is disclosed rather than refused

- **WHEN** the projected epic list contains an entry whose card is backed by a real issue
- **THEN** the announcement states that the run's body-carried writes for that entry also edit that
  issue's own body outside the board, the run proceeds without a confirmation gate, and no artifact
  describes the entry as unwritable or its take as refused for its content type

#### Scenario: The announcement still has six items and adds no gate

- **WHEN** the announcement is compared against this requirement
- **THEN** it carries the same six items in the same order, the sixth carrying both the shared-board
  consequence and the issue-or-pull-request clause, and the run starts without waiting for user input
