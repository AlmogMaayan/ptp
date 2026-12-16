# 0048_04_backlog-non-draft-take-consumers

## Why

`0048_03_backlog-write-non-draft-body` widens `ptp-backlog-write`'s WRITE 2 dispatch table so that
**Issue- and PR-backed** board items route their title/body writes through a **content-mutation route**
instead of being refused before dispatch. The moment that lands, the per-content-type body-carrier
refusal — *only a draft-backed item has an in-board title/body write path* — stops being reachable.

Every **consumer** of that refusal is still written as though it fires. The `backlog-run` capability
still carries a normative requirement that an issue- or PR-backed entry's **take is refused before
anything is dispatched** and that `/ptp:full` is not invoked for it; the `backlog-continue` capability
still carries the matching resume-write refusal; and four command files plus the README still tell users
that such a card is *`Status`-writable only*, that its body has *no in-board write path*, and that ptp
*never writes to the underlying issue or pull request*.

Left un-retired, the plugin ships a refusal that never fires and a documented limitation that is false.
Worse, the two halves point in opposite directions: `skills/ptp-backlog-run/SKILL.md`'s blast-radius
announcement **already** tells the user that a write to a body-carried field on an issue- or PR-backed
card edits *that issue's or pull request's own body* — a statement that is dead text today (the write is
refused before it can reach anything) and becomes the run's single most consequential side effect once
`0048_03` lands. A user reading the README would conclude ptp cannot touch a repository artifact while
the runner is about to edit one.

## What Changes

- **`openspec/specs/backlog-run/spec.md` delta** — **REMOVED** *An entry whose body cannot be written
  fails its take rather than running*, the requirement whose entire subject is the now-unreachable
  refusal, together with its two issue-backed-take scenarios. **MODIFIED** *The pre-run blast-radius
  announcement*, whose item 6 gains the out-of-board consequence the runner skill already states, so the
  announcement's normative text and the shipped skill agree and both are true of the widened write path.
- **`openspec/specs/backlog-continue/spec.md` delta** — **REMOVED** *The resume write names its transport
  dispatches and refuses an unwritable body per entry* and **ADDED** *The resume write names its transport
  dispatches*. The header itself binds two obligations, one of which lapses, so it cannot be repaired by
  editing a body (the `0045_01` precedent). Every surviving obligation — the joint title/body dispatch,
  the one-group shape, the `changeEpics` retention by planning no row, the untouched issue-text flow — is
  carried forward.
- **`openspec/specs/backlog-github-projects/spec.md` delta** — **MODIFIED** *The board write path is
  documented with its transport prerequisites*, the requirement that mandates the README's write-surface
  paragraph. Its `Status`-writable-only clause is replaced by the true statement: title/body updates work
  on all three content types a board item can carry, and on an issue- or PR-backed card the write edits
  that issue's or pull request's own title or body — the carrier the update targets — outside the board. The authorization-prerequisite half is unchanged.
- **`commands/backlog-run.md`** — the per-content-type ground is struck from the single refusal contract,
  along with its *What that means for this command specifically* paragraph (the refused take, the
  `take-failed` landing, the field-value-route aside). Every other ground, and the *exactly one refusal*
  shape, are untouched.
- **`commands/backlog-edit.md`**, **`commands/backlog-continue.md`**, **`commands/backlog-add.md`** — the
  same ground and its per-command consequence paragraphs are struck from each file's one refusal
  contract. The remaining grounds keep their order, their wording and their precondition anchors.
- **`skills/ptp-backlog-run/SKILL.md`** — blast-radius item 6's issue/PR sentence is **kept** and
  reconciled: it stops being a dead aside and is stated as a live consequence of the run, phrased as the
  spec delta requires.
- **`README.md`** — the *The board's write surface, for all four writers* paragraph stops saying an
  issue- or PR-backed card is `Status`-writable only and that ptp never writes the underlying issue or
  pull request, and says instead what now happens; the `/ptp:backlog-run` bullet's gloss of the six-item
  announcement gains the same repository-artifact clause its item 6 now carries. The token-scope paragraph
  beside it, and the version-history table, are untouched.

**No new bucket, no new terminal state, no new verdict, no new refusal, no new report shape.** The
`take-failed` bucket, `store-write halt`, the four backlog-level buckets and the five loop-terminal states
all survive **unchanged** — they are cause-agnostic and a transport failure still reaches every one of
them. This slice deletes one *cause*, never a classification.

## Context

Part of splitting "Widen the epic backlog's board write path so it can write body-carried fields to
non-draft board items too" into slices `0048_01_backlog-gh-content-mutation-surface`,
`0048_02_backlog-read-path-content-node-id`, `0048_03_backlog-write-non-draft-body`,
`0048_04_backlog-non-draft-take-consumers`. This slice depends on `0048_03_backlog-write-non-draft-body`.

The backlog store is one GitHub Projects v2 board per repository. `skills/ptp-backlog/SKILL.md` owns the
entry model and the transition table; `skills/ptp-backlog-write/SKILL.md` owns how a write is dispatched
and what a partial failure means — including the per-content-type dispatch table `0048_03` widens;
`skills/ptp-github-projects-gh/SKILL.md` owns the transport surface; `skills/ptp-backlog-run/SKILL.md`
and `skills/ptp-backlog-continue/SKILL.md` own the runner and the resume path; and the five
`commands/backlog*.md` files are their front doors. This slice owns **none** of those contracts. It is a
consumer sweep: it deletes statements about a refusal it does not define and re-points documentation that
describes a limitation it does not own.

`0048_01`–`0048_03` are being planned concurrently. This slice is written against `0048_03`'s **stated**
contract — Issue- and PR-backed entries route title/body writes through a content-mutation route, and the
per-content-type body-carrier refusal no longer applies — and reads none of their change folders.

## Goals

- The `backlog-run` capability contains **no** requirement that an entry's take fails because it is
  **issue- or pull-request-backed**.
- The `backlog-continue` capability contains **no** refusal grounded on an entry being issue- or
  pull-request-backed, while every transport-dispatch obligation it currently carries survives word-for-word
  in substance.
- Both goals are bounded by the **three** content types a board item can carry. `0048_03` keeps **two
  fail-closed leaves** in the write path — a content type **outside those three**, and a content type whose
  **content node id was not returned** — and neither is retired, weakened or restated here. They are not
  per-content-type body-carrier limitations; they are the write path's own last-resort refusals.
- No command file lists the per-content-type body-carrier ground in its refusal contract, and each still
  carries **exactly one** refusal contract with its remaining grounds unweakened.
- `README.md` and `skills/ptp-backlog-run/SKILL.md` agree with each other and with the widened write path:
  a body write against an issue- or PR-backed card **succeeds** and edits a repository artifact.
- The pre-run announcement discloses that repository-artifact edit **before** the first epic runs.

## Non-goals

- **The write path itself.** `skills/ptp-backlog-write/SKILL.md`, the WRITE 2 dispatch table, the
  content-mutation route, its compose read and its coordinates are `0048_03`'s. Not read here, not edited
  here.
- **The transport surface.** `skills/ptp-github-projects-gh/SKILL.md` and the
  `backlog-github-projects` requirement *The board's write surface is stated per content type and the
  refusal is per carrier* — including its four recorded consequences and its **"No backlog write SHALL
  reach a repository issue or pull request"** sentence — belong to `0048_01`/`0048_03`. This slice
  **verifies** them at task 0 and edits neither. See *Risks*.
- **The read path.** `0048_02`'s.
- **No bucket, terminal state, verdict, refusal, precondition, or report shape is added, renamed, merged
  or removed.** The `take-failed` bucket in particular **stays**: its subject is a take write group that
  did not complete, of which a transport failure remains a live cause.
- **No change to the runner's write protocol** — WRITE 0/1/2, their order, their dispatch shapes, the
  halt rules, and the two-writes-after-the-take accounting are all untouched.
- **No plugin version bump and no version-history entry.** The epic's user-visible headline is the widened
  write path; the manifest bump and the changelog line belong with the slice that ships it, not with its
  consumer sweep.

## Assumptions

Recorded rather than asked, per the decomposition.

1. **`0048_03`'s widened route makes the refusal unreachable for *every* body-carried field, not just some.**
   The dependency statement is unqualified — title/body writes route through the content-mutation route —
   so `runBaseline`, `changeEpics`, `attributionWarnings`, `notes`, `title` and `description` are all
   writable on a non-draft card. If the widening turned out to be partial, this slice's deletions would be
   premature; task 0 is the gate that catches it.
2. **The out-of-board edit is a disclosure, not a confirmation gate.** The blast-radius announcement is
   already *an announcement, not a confirmation gate*, and that judgment is unchanged: the scope is still
   bounded twice, by the round cap and by the ready set. A repository-artifact edit is disclosed in item 6
   and the run proceeds.
3. **The runner skill's existing item-6 sentence is the intended wording, not an accident.** It was written
   forward-looking and this slice adopts it rather than reinventing a phrasing, which is why the
   `backlog-run` delta is a MODIFY of the announcement rather than an ADD.
4. **`README.md`'s write-surface paragraph is this slice's** because README is named in this slice's scope
   and in no sibling's. The `backlog-github-projects` requirement that mandates it is therefore deltaed
   here.

## Alternatives considered

**Leave the refusal requirements in place as dead text.** Cheapest possible slice. Rejected: a normative
`SHALL` that the shipped code cannot satisfy is not inert — the next reviewer either "restores" the
refusal or files the write path as a spec violation. A capability that describes a behavior nothing
performs is worse than one that is silent.

**MODIFY the `backlog-run` take requirement instead of REMOVING it**, keeping the header and emptying the
body. Rejected: the header *An entry whose body cannot be written fails its take rather than running* is
the false claim. OpenSpec matches MODIFIED blocks by header, so the falsehood would survive the edit.

**REMOVE the `backlog-continue` requirement outright, adding nothing back.** Rejected: its first half —
the resume write's joint title/body dispatch and its one-group shape — is live, load-bearing and owned
nowhere else. Removing it would silently delete a transport obligation while claiming to retire a refusal.

**Fold this sweep into `0048_03`.** One diff, no cross-slice contract. Rejected on the same grounds the
`0046` decomposition recorded: the owner's failure mode (a wrong dispatch contract) and the consumer's
(a drifted citation) are different, and the consumer sweep is reviewable on its own.

**Also delete the `take-failed` bucket**, on the reading that its only cause was the content type.
Rejected as factually wrong: `take-failed` covers **any** WRITE 0 group that does not complete —
transport failure, a `status` pre-write-check difference, an `unresolved-commit`. It is recorded as a
**forbidden** implementation move in `tasks.md`, because it is the most plausible over-reach.

**Keep the README's "ptp never writes to the underlying issue or pull request" sentence** as a promise
about *repository* writes narrowly construed. Rejected: after `0048_03` a backlog write edits an issue's
body, which is exactly what the sentence denies. Preserving it would be the single most misleading line
in the plugin's documentation.

## Design

The full reasoning is `design.md`; this is its summary, and on any divergence `design.md` wins.

**One test decides every deletion (`design.md` §1).** A statement goes if and only if its truth depends on
*an entry's content type preventing a body write*. A statement about a write group failing for any other
reason stays. That test — not the words *draft*, *issue* or *refuse* — governs, which is why
`take-failed`, `store-write halt` and every transport ground survive intact.

**Item 6 is reconciled by promotion, not rewriting (`design.md` §2).** The runner skill's sentence is
already correct for the post-`0048_03` world; the delta lifts it into the capability text so the spec
stops being silent about the one consequence the announcement exists to disclose.

**Delta shape (`design.md` §3).** REMOVED + MODIFIED in `backlog-run`; REMOVED + ADDED in
`backlog-continue`, because that header binds a surviving obligation to a lapsed one; a single MODIFIED in
`backlog-github-projects` for the user-facing documentation requirement only.

**The refusal contracts shrink by one ground and change shape not at all (`design.md` §4).** Each command
file keeps its single refusal contract, its *exactly one refusal* sentence, its *no ground is worded over
the write path being unshipped* sentence, and its precondition anchors (`3a`/`3b`, `2a`/`2b`, `1b`).

## Impact

- **Spec capabilities:** `backlog-run` (1 REMOVED, 1 MODIFIED), `backlog-continue` (1 REMOVED, 1 ADDED),
  `backlog-github-projects` (1 MODIFIED). Deltas ship under `specs/` in this change folder.
- **Shipped surfaces:** `commands/backlog-run.md`, `commands/backlog-edit.md`,
  `commands/backlog-continue.md`, `commands/backlog-add.md`, `skills/ptp-backlog-run/SKILL.md`,
  `README.md`.
- **Backwards compatibility: user-visible, and inherited.** The behavior change is `0048_03`'s; this slice
  makes it *documented*. The one thing users must now know is that a backlog write can edit a real issue
  or pull request body.
- **Telemetry:** none. No write point, record shape, or span attribute changes.
- **Upstream:** depends on `0048_03_backlog-write-non-draft-body` and MUST be applied after it.
- **Downstream:** none within the epic.

## Risks & edge cases

- **`0048_01`/`0048_03` may leave the transport contract's four recorded consequences standing** — in
  particular *the runner **never takes** such an entry* and *No backlog write SHALL reach a repository
  issue or pull request*, both inside `backlog-github-projects`'s *The board's write surface is stated per
  content type and the refusal is per carrier*. That requirement is theirs, not this slice's. Task 0
  **STOPs and reports** if it still asserts them after the upstream slices are applied, rather than
  silently editing a sibling's requirement or silently shipping a contradiction.
- **`0048_01`/`0048_03` may also delta *The board write path is documented with its transport
  prerequisites*.** If both slices modify that header, the later archive wins and one wording is lost.
  Task 0 checks for it and reports; this slice's delta is the one that carries the README wording.
- **Over-deletion into `take-failed` / `store-write halt`.** The most likely wrong implementation. Guarded
  by a forbidden-moves rule in `tasks.md` and by a final `rg` assertion that both survive with their
  bucket and rung wording intact.
- **Under-deletion in the command files.** Each per-content-type ground is followed by a *What that means
  for this command specifically* paragraph whose sentences read as independent facts (`Status` writes are
  untouched; the field-value route works on every content type). Left behind, they re-assert the deleted
  limitation. `tasks.md` names the paragraph boundaries per file.
- **The `backlog-run` refusal contract's surrounding grounds are separated by semicolons inside one long
  bullet.** A careless cut takes the neighbouring degraded-scope or status-option ground with it. Each
  file's task states the first and last words of the span to remove.
- **`0048_03` lands with a narrower widening than stated** — e.g. body writable, title not. Task 0's gate
  STOPs rather than adapting.
- **Nothing here is testable by execution.** This repo ships prose contracts, so every task's verification
  is a targeted `rg` assertion plus `npx -y openspec validate --strict`.

## Success criteria

- `npx -y openspec validate 0048_04_backlog-non-draft-take-consumers --strict` passes.
- Searching the **prose** of the five consumer files (`commands/backlog-run.md`, `commands/backlog-edit.md`,
  `commands/backlog-continue.md`, `commands/backlog-add.md`, `README.md`) for *draft-backed*,
  *draft-issue card* and *Status-writable only* returns no hit that asserts a body-write limitation.
  README's **version-history table is excluded**: it is out of scope, is never edited, and its `0.2.28`
  row keeps its historical *no in-board write path* wording verbatim.
- `rg -n 'take-failed' commands/backlog-run.md skills/ptp-backlog-run/SKILL.md` still shows the bucket
  defined and reported, with no content-type cause attached.
- `rg -n 'store-write halt' skills/ptp-backlog-run/SKILL.md` still shows five loop-terminal states with
  `store-write halt` at rung 0.
- `skills/ptp-backlog-run/SKILL.md`'s blast-radius list still has **six** items, and item 6 states the
  issue/PR body edit as a live consequence.
- `README.md`'s prose (outside the version-history table) no longer contains "ptp never writes to the
  underlying issue or pull request" nor "`Status`-writable only", and states instead that a body write on
  an issue- or PR-backed card edits that issue's or pull request's own body; its `/ptp:backlog-run` bullet's
  gloss of the six-item announcement names that repository-artifact edit too.
- Each of the four command files still contains exactly one occurrence of the sentence "Exactly one
  refusal exists in this file" (matched case-insensitively — the source capitalises it).

## Source

- `E:\git\AlmogMaayan\ptp\openspec\specs\backlog-run\spec.md` — the capability carrying the retired
  requirement (*An entry whose body cannot be written fails its take rather than running*) and the
  announcement being modified.
- `E:\git\AlmogMaayan\ptp\openspec\specs\backlog-continue\spec.md` — *The resume write names its transport
  dispatches and refuses an unwritable body per entry*.
- `E:\git\AlmogMaayan\ptp\openspec\specs\backlog-github-projects\spec.md` — the write-surface and
  user-facing-documentation requirements; only the second is this slice's.
- `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-run\SKILL.md` — the blast-radius announcement, item 6.
- `E:\git\AlmogMaayan\ptp\commands\backlog-run.md`, `...\backlog-edit.md`, `...\backlog-continue.md`,
  `...\backlog-add.md`, `E:\git\AlmogMaayan\ptp\README.md` — the consumer surfaces.
- `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-08-02-0046_02_ready-split-consumer-alignment\` —
  the precedent for an owner-then-consumer split within one epic.
- `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-08-01-0045_01_node-id-entry-identity\` — the
  precedent for REMOVED + ADDED where the requirement's header is itself the thing that is wrong.
