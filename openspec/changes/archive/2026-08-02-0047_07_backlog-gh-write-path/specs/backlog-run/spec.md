## ADDED Requirements

### Requirement: The runner's three write points name their transport dispatches

Each of the runner's three write points SHALL be stated in terms of the transport dispatches it produces,
so that a reader can tell which call carries which carrier without re-deriving the mapping.

**WRITE 0** — the take — SHALL be a body dispatch carrying the `runBaseline` set, followed by the
field-value commit writing `in-progress`. **WRITE 1** — the link record — SHALL be a body dispatch alone,
carrying `changeEpics` and `attributionWarnings`, with **no commit stage**. **WRITE 2** — the settle —
SHALL be a body dispatch carrying the `runBaseline` clear and, on the halt path, the appended `notes` line,
followed by the field-value commit writing `in-review` or `blocked`.

Every body dispatch of the three SHALL be the **joint title/body dispatch** the write contract defines, and
SHALL therefore send the title composed from the fresh read alongside the body even where the runner plans
no title row. The runner SHALL NOT be described as writing the body alone.

The **two-writes-after-the-take** accounting, the prohibition on coalescing WRITE 1 into WRITE 2, the
per-write-group verdicts, the `store-write halt` terminal state and the four backlog-level buckets SHALL
all be **unchanged**.

#### Scenario: The take is one body dispatch and one commit

- **WHEN** the runner takes a ready epic
- **THEN** WRITE 0 dispatches the joint title/body write carrying the `runBaseline` set and then the
  field-value commit writing `in-progress`, and the journal records the two dispatches distinctly

#### Scenario: WRITE 1 has no commit stage on this transport either

- **WHEN** the runner records an epic's change ids
- **THEN** WRITE 1 is a single joint title/body dispatch with no field-value call, and no `status` write is
  planned for that group

### Requirement: An entry whose body cannot be written fails its take rather than running

An epic whose entry's content type offers **no in-board path to update the body** SHALL have its take
**refused before anything is dispatched**, because WRITE 0 writes `runBaseline` — a body-carried field —
in the same write group as its `status` commit.

The refusal SHALL be the write contract's existing **pre-dispatch refusal**: the write group's verdict is
`refused`, **nothing is dispatched**, and no `runBaseline` is stranded. `/ptp:full` SHALL NOT be invoked
for that epic, because a run whose outcome could not be recorded would leave applied code with no backlog
record on a store with no backup, no history and no compensating writes.

The outcome SHALL be classified through the runner's **existing** machinery and SHALL introduce none of its
own: a WRITE 0 group that does not complete is already the `store-write halt` terminal state, and the epic
is already reported in the **`take-failed`** bucket with its entry status **unchanged** — `ready`. **No new
bucket, no new terminal state, no new verdict, and no skip-and-continue behaviour SHALL be added**, and in
particular the runner SHALL NOT pass over such an entry to take a later one, the at-most-one-`take-failed`
rule and the halt-on-first-failure rule both being unchanged.

The reported reason SHALL name the **content type**, the **body carrier**, the entry fields riding it, and
the **missing in-board mutation**, so the row is not mistaken for a transport outage. The report SHALL name
the repair as a property of the entry — the epic's card is issue- or pull-request-backed and the backlog
requires a draft-backed card — and SHALL offer **no workaround ptp performs**.

#### Scenario: An issue-backed ready entry fails its take without running the epic

- **WHEN** the recomputed ready set's head is an issue-backed entry
- **THEN** WRITE 0 is refused before dispatch, `/ptp:full` is not invoked, no `runBaseline` is stranded,
  the epic appears in the `take-failed` bucket with entry status `ready`, and the reported reason names the
  content type, the body carrier, its fields and the missing in-board mutation

#### Scenario: The unwritable take is not silently skipped

- **WHEN** the ready set's head is an issue-backed entry and a draft-backed entry follows it
- **THEN** the run reaches its `store-write halt` terminal state on the first entry, the later entry is
  reported under the existing `never-started` bucket, and no new bucket, terminal state or verdict is
  introduced
