# backlog-run — delta for `0047_06_backlog-gh-read-path`

## MODIFIED Requirements

### Requirement: The ready set is recomputed after every epic

The runner SHALL **re-read and re-validate** the backlog store and **recompute** the ready set and order
**before every iteration** of the loop — not once up front. The runner SHALL NOT carry an in-memory model
of the backlog across iterations.

Recomputation is load-bearing for two reasons that survive independently of any ordering rule: the entry
just settled must leave the ready set, and a **mid-run hand edit on a shared board** — a card dragged, a
card added — must be picked up. **No caching SHALL be introduced**: a mid-run hand edit is *more* likely on
a board, where adding or moving a card is one click, than in a file, which is precisely what re-reading
exists to catch.

A validation defect found on a mid-run re-read SHALL halt the run and report every epic processed so far.

**Cost SHALL be reported, not capped.** Each recomputation is a full read through the read path, so the
terminal report SHALL state the number of store reads performed. No ceiling refusal SHALL be added.

**The detection guarantee SHALL be scoped to edits present at the mandated re-read, and the window SHALL
be stated at its true width.** The IO model has no locking, so an edit arriving after an iteration's
re-read and before the runner's next write is not guaranteed to be detected. Re-reading every iteration
shrinks that window to **a single iteration plus the duration of a write group** — a group being many
round trips rather than one write — and the pre-write check narrows it further for the merge-written
collections and `status` while **closing it for nothing**. No artifact SHALL claim that every mid-run hand
edit is caught, and none SHALL state the window as a single iteration alone.

**A withheld ready set SHALL NOT be reported as an empty one, and the refusal SHALL be conditional on what
the preflight record establishes rather than on a standing property of the backlog.** Archive reachability
being a property of the **resolved transport**, under a transport that returns archived items as complete
entries the ready set SHALL NOT be withheld on that ground and this refusal SHALL NOT fire at all; under a
transport that cannot, the refusal SHALL fire at the top of the run's **first** recomputation, SHALL
therefore be the run's terminal state, and SHALL say so — that the ready set is withheld for the whole
invocation rather than for this iteration, and what would lift it. Neither wording SHALL be classified as
the empty-recomputed-ready-set terminal state, and neither SHALL be reported as clean exhaustion, a
backlog that was never fully readable not being an exhausted one. No artifact SHALL cite a specific
earlier change as the standing source of the withholding.

#### Scenario: A mid-run hand edit is caught

- **WHEN** the store is hand-edited into a defect between epics and the edit is present at the next
  iteration's mandated re-read
- **THEN** the next recomputation's re-validation halts the run and reports the epics already processed

#### Scenario: A transport that reaches archived items lets the run start

- **WHEN** the preflight record establishes archive reachability and the recomputed read produces a ready
  set
- **THEN** the runner takes the first entry of that set and no archive-related refusal is issued

#### Scenario: A transport that cannot reach archived items halts the run at its first recomputation

- **WHEN** the preflight record does not establish archive reachability
- **THEN** the runner refuses at the top of its first recomputation, names archived unreachability and
  what would lift it, states that the withholding covers the whole invocation, and does not report the
  backlog as exhausted

#### Scenario: The report states the read cost

- **WHEN** an invocation processes several epics
- **THEN** the terminal report states the number of store reads performed
