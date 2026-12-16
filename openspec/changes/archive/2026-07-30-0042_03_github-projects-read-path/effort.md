opus.high

The work is entirely prose — one skill's store half replaced (`skills/ptp-backlog/SKILL.md`), one
command file re-wired (`commands/backlog.md`), four writer commands that gain **one shared up-front
refusal preamble** plus two runner skills with minimal wording fixes, a README entry plus a migration
note, and four spec-delta files. Nothing executes, so there is no test suite to converge against and no runtime behavior to
regress. What lifts it well above transcription is that this slice **deletes a landed contract and
writes its replacement in the same pass**, and that the replacement is what `0042_04`'s writer inherits
verbatim: the field mapping, the metadata block's canonical form, the allocation precondition, the
preservation rules, and the handle table are all read straight out of this file by the change that
follows. A carrier defined a shade too loosely here becomes a writer that round-trips a card lossily,
and that loss is silent and unrecoverable — a board is not necessarily backed up by anything.

Five places need judgment during implementation rather than copying.

The **membership rule** (task 3.1) has to place "an item with no `Backlog ID`" outside the entry set
*before* the required-field check runs, and it has to test the **trimmed** value; get either backwards
and a hand-dragged card, or a typed space, becomes a `malformed-entry` on `id`, which under writer
eligibility locks every writer out of the whole board — a lockout produced by the single most likely
real-world event.

The **required-vs-optional carrier split** (task 3.4) decides whether a missing field is fatal or
invisible, and it has to stay consistent with the never-coerce rule three sections later. It is also
where the "a board that has never been used as a ptp backlog" case lands, and the wrong answer there is
the dangerous one: with no id field the entry set is trivially empty, so a naive implementation renders
"no entries yet" — a view the user acts on by adding an epic to a board that cannot hold it.

The **v1-default version divergence** (task 5.2) knowingly contradicts the gate the file contract used,
so its justification has to be written into the skill well enough that a later maintainer does not "fix"
it into a rule that makes every pre-existing board unviewable.

The **honest-failure rule** (task 7.4) is the one place where a plausible-looking implementation is
actively dangerous. Three exits and two rendering shapes have to be held apart, and the fatal
classification has to hold across the transport, the preflight and the pagination path alike — with no
local file left to fall back to, an unreadable board rendering as an empty backlog is now the *only*
way a user can be told their backlog is gone when it is not.

And the **spec-delta shape** (task 12, `design.md` §0.2) is a correctness decision, not a formatting
one: ten REMOVED headers in `backlog` plus one each in `config` and `github-projects-mcp` must match the
published spec byte-for-byte at apply time, and the choice of REMOVED + ADDED over MODIFIED is what stops
this slice silently reintroducing the dependency fields `0042_01` deletes. The ADDED replacements must
also carry forward four clauses `0042_01` relies on — the three unrecognized dependency fields, the four
non-existent graph codes, the no-dependency-columns rule, and the naming of *the writer-eligible
structural defect* that `0042_01`'s surviving writer requirements reference by that exact phrase — since
dropping any of them silently un-does one of `0042_01`'s deletions. Getting it wrong is not a review
comment; it is a spec that says the opposite of what two changes intended, discovered at archive time.

Opus for that inherited-contract blast radius, for the delete-and-replace nature of the skill edit
(where the failure mode is a *surviving* file-shaped rule that quietly contradicts the board contract),
and for the two rules that are correct only when worded precisely — the never-coerce boundary and the
unavailable-vs-empty distinction on an unparseable block, where the wrong default silently asserts that
an entry holds no undispositioned attribution warning and links to no change epic.

`high` rather than `xhigh` because `brainstorm.md` and `design.md` have already settled every
substantive decision with its rejected alternatives, the ready set and the problem vocabulary are
**referenced** rather than re-derived (`0042_01` owns them), there is no state machine and no
concurrency to reason about, and the single-store framing removed work rather than adding it — the
registry, the capability flags, the resolution seam and the four-part interface amendment the superseded
attempt needed are all gone. Tasks 9–13 — the command wiring, the one shared writer-refusal preamble
repeated across four files, the README sentences, the greps, and the manual trace — are checklist work.
