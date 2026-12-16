## ADDED Requirements

### Requirement: A predefined analysis engine renders the work breakdown without re-derivation

ptp SHALL ship a dependency-free Node helper at `scripts/ptp-telemetry-analyze.js`, invoked
`node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root>` — the same invocation shape
`scripts/ptp-otel-sink.js` already uses — which SHALL render, in **one** invocation, all six of:

1. the leaf-work split (LLM versus tools);
2. the inside-subagent versus main-agent split, including per-tool and per-model sub-rows;
3. token burn by model;
4. tool work by `tool_name`;
5. bash-by-command, grouped on the leading **segment head** of the raw record's `bash_command`;
6. a mandatory data-quality footer.

It SHALL additionally accept `--format=json` for machine consumers, and SHALL refuse any other flag and
any positional argument with a non-zero exit rather than silently running a different analysis.

**Output 5's group key SHALL be derived with the `tool_class` table's segment rule, not with a plain
whitespace split.** The retained command text SHALL be split on the segment separators that table
already uses, the first token of each segment SHALL be taken and normalised by that table's existing
head normalisation — directory prefix and a `.exe` / `.cmd` / `.bat` / `.ps1` suffix stripped,
lowercased — and the group key SHALL be the first resulting head that is not a shell **navigation
no-op** (`cd`, `pushd`, `popd`), falling back to the first head when every head is one. Splitting on
whitespace alone would key a majority of real rows on `cd`: on the reference store 163 of the 303 Bash
leaf rows carrying command text begin with `cd` and 263 of 303 hold more than one distinct segment
head, so a token-0 key would file 53.8% of those rows — and, because the compound commands are the
long-running ones, **93.6% of their total duration** — under a single `cd` bucket that describes none
of it.

**Where the retained text is flagged as truncated, the final segment SHALL be discarded before a head
is taken, and the row SHALL NEVER be keyed on a partial token.** The truncation limit can fall inside a
word, leaving a final segment whose head is a fragment; reporting that fragment would fabricate a
command name that looks real and is not — a worse outcome than any honest degradation. Where no
complete non-navigation head survives, the row SHALL be bucketed under an explicit truncated-command
label. The footer SHALL report the count of truncated rows alongside the navigation-keyed,
no-command-text, and no-command-name counts, so no degradation of this key can grow unobserved.

**A segment head that cannot name a command SHALL NOT be reported as one, and SHALL supply no group
key.** Truncation is not the only way a head turns out to be a fabrication: a segment beginning with a
shell **assignment** (`NAME=value`) begins with no command, and a head with **no command-name shape**
(shell grouping such as `{`, a quote fragment, regex text) names nothing — both arise on real command
text, the second because the segment split is quote-blind and a separator inside a quoted argument
yields a phantom segment whose head is argument text. Such a segment SHALL supply no candidate and the
search SHALL continue to the next head; where **no** candidate survives, the row SHALL be bucketed
under an explicit no-command-name label, never under a head that names nothing and never under the
no-command-text label, which would deny that text existed. This SHALL use the `tool_class` table's
tokenisation and normalisation **unchanged** — it decides only which of the identical heads may be
*reported* as a name, exactly as the navigation-no-op and truncated-segment rules do — because that
table feeds every head into a fixed bucket vocabulary where a nonsense head matches nothing, whereas
this output prints the head verbatim. It SHALL remain a **stated limit** that a phantom head which
happens to have a legitimate name shape is indistinguishable from a real command and is still
reported: reaching that case would require a quote-aware split, which would diverge from the shared
tokenisation and make this output and `tool_class` disagree about the same row.

This SHALL NOT be read as re-deriving
`tool_class`: that table examines **every** segment head and resolves a row to one of its ordered
buckets, whereas this output takes one head and reports it verbatim as a command name. Only the
tokenisation and normalisation are shared, which is what makes the two agree on what a command's name
is. The navigation no-op set SHALL live in the same two places as the wrapper set, and changing one
SHALL be the same change as changing the other.

**That the model relays this output instead of re-deriving the parsing and aggregation on every
invocation SHALL be treated as the requirement, not as an optimisation of it.** Hand-derivation costs
tokens and wall-clock time on every use and two hand-derivations over the same store are not guaranteed
to agree — the same reproducibility problem the single-source rule for the receiver's mapping tables
exists to prevent.

The engine SHALL be a **separate script** from `scripts/ptp-otel-sink.js` rather than a new subcommand
on it. It consumes records the receiver's OTel-attribute mapping and `tool_class` mapping have
**already** applied, and SHALL re-derive neither table, so the rule that exactly one executable copy of
each table exists is left untouched rather than needing to be re-verified.

The helper SHALL depend on no package outside the Node standard library, SHALL build every path through
the platform path API rather than by shell interpolation so it runs unchanged under Windows Git Bash,
and SHALL require no edit to the repository's `.gitattributes` line-ending pin or to the cached-script
CRLF self-heal glob, both of which already match `scripts/*.js` by glob.

#### Scenario: Six outputs from one invocation

- **WHEN** `node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root>` is run against a store
  holding raw span records
- **THEN** all six outputs are rendered by that single call, with no dependency installation and no
  second command

#### Scenario: An unknown flag is refused rather than ignored

- **WHEN** the helper is invoked with a flag other than `--repo` or `--format`, or with a positional
  argument
- **THEN** it refuses with a non-zero exit and a message naming the accepted arguments, and renders no
  analysis

#### Scenario: A navigation prefix does not become the command name

- **WHEN** a Bash leaf row's retained command text is `cd repo && npm test`
- **THEN** the bash-by-command group key is `npm`, not `cd`, because the text is split on the segment
  separators before a head is taken and a navigation head is skipped

#### Scenario: A truncated command never yields a fragment as a command name

- **WHEN** a Bash leaf row is flagged truncated and its retained text ends mid-token, so the final
  segment's head is a fragment such as `gi`
- **THEN** that final segment is discarded, no group key equal to the fragment is emitted, and the row
  is keyed on an earlier complete non-navigation head or else under the explicit truncated-command
  label

#### Scenario: An assignment prefix is not reported as a command name

- **WHEN** a Bash leaf row's retained command text is `SP="C:/tmp/scratchpad" && node "$SP/snap.js"`
- **THEN** the group key is `node`, not `scratchpad"`, because a segment beginning with a shell
  assignment supplies no candidate head and the search continues to the next segment

#### Scenario: A row whose every head names nothing is labelled rather than fabricated

- **WHEN** a Bash leaf row's retained text is untruncated and every one of its segment heads is an
  assignment or has no command-name shape
- **THEN** no group key equal to any of those heads is emitted, the row is bucketed under the explicit
  no-command-name label, and the footer reports it in that label's count

#### Scenario: The mapping tables are not reimplemented

- **WHEN** `scripts/ptp-telemetry-analyze.js` is inspected
- **THEN** it reads `span_kind`, `tool_class`, `tool_name`, and `model` as already-derived values and
  contains no second implementation of the OTel-attribute mapping or the `tool_class` mapping

### Requirement: Wrapper spans are excluded from every leaf total and reported separately

A **wrapper** row SHALL be defined as a row whose `tool_name` is `Agent` or `Workflow`, **or** whose
`raw_span_name` is `claude_code.subagent_completed`. Every wrapper row SHALL be excluded from **every**
leaf total the analysis prints, and wrapper time SHALL be reported **separately**, under its own label,
with a per-key count.

The reason SHALL be stated rather than assumed: an `Agent` span's wall time is **gross** — it measures
the whole contained subagent, with the sum of the non-wrapper LLM and tool spans inside its own window
observed at **96–102% of that wall time** across every measured window in the reference store. The
ratio SHALL be stated in that direction, contained-work over wrapper duration, because that is the
quantity measured; inverting it silently changes the figure. Counting a wrapper alongside
its contained leaves therefore roughly **doubles** that subagent's measured work.

`Workflow` SHALL be in the wrapper set because the packaged fan-out workflow also spawns subagents, so a
`Workflow` row can be a container by exactly the same mechanism. `claude_code.subagent_completed` SHALL
be in the set keyed on `raw_span_name` because those rows carry an **empty `tool_name`**, so a predicate
keyed on `tool_name` alone would miss every one of them.

**The reason that disjunct is required SHALL be stated as the wrapper *window*, not the leaf
exclusion.** Because the raw source name is retained only on rows that mapped to the `other` span kind,
and `claude_code.subagent_completed` maps to `other`, such a row is already outside the LLM and tool
kind sets and therefore already outside every leaf total — the disjunct changes nothing there. What it
governs is the wrapper interval union the nesting classifier tests against, and the wrapper counts. The
specification SHALL record this explicitly, because an editor who observed only the leaf-exclusion
redundancy would otherwise remove the disjunct and silently disable containment for every background
dispatch.

**The wrapper key SHALL be `tool_name` and `raw_span_name`, and SHALL NEVER be `tool_class`.** The
`tool_class` value `agent` also holds `Skill`, which is not a wrapper; keying the exclusion on that
bucket would strip real leaf work out of every total while claiming to remove double counting — a worse
error than the one being corrected.

The wrapper set SHALL be stated in exactly two places — this capability's normative skill section and
the one executable copy — and changing one SHALL be the same change as changing the other.

**`Agent` durations SHALL be documented as bimodal, and the `claude_code.subagent_completed` twin SHALL
be documented as not bimodal.** A foreground `Agent` row records the subagent's whole wall time; a
background `Agent` row records only the dispatch. The paired `subagent_completed` row carries the
subagent's whole wall time in **both** modes — reproducing a foreground `Agent` row's window to within
**5 ms** (measured start offsets of `−1` to `+1` ms and end offsets of `−5` to `−2` ms across six
pairs, the twin always ending slightly before its `Agent` row), but exceeding a background one by the
entire subagent. It SHALL NOT be described as a duplicate
of its `Agent` row, and the twin SHALL be recognised as the only row that bounds a background subagent
at all. The analysis SHALL never present summed wrapper durations as a "subagent time" figure.

#### Scenario: A wrapper's duration is absent from the leaf totals

- **WHEN** the store holds an `Agent` row of 1000 ms whose window contains two 400 ms leaf rows
- **THEN** the leaf total is 800 ms, the wrapper's 1000 ms appears only in the separately labelled
  wrapper figure, and no total contains 1800 ms

#### Scenario: A Skill row stays in the leaf totals

- **WHEN** the store holds a `Skill` row, whose `tool_class` is `agent`
- **THEN** that row is counted as leaf work and appears in the per-`tool_name` breakdown, because the
  wrapper key is `tool_name` and `raw_span_name` rather than `tool_class`

#### Scenario: A subagent-completed row with no tool name is still a wrapper

- **WHEN** the store holds a row whose `tool_name` is empty and whose `raw_span_name` is
  `claude_code.subagent_completed`
- **THEN** it is excluded from every leaf total and counted under its own wrapper key in the footer

#### Scenario: The subagent-completed twin contributes its window, not just its exclusion

- **WHEN** a background `Agent` row of 3 ms is paired with a `claude_code.subagent_completed` twin
  spanning the subagent's whole wall time, and a leaf row starts inside the twin's window
- **THEN** that leaf is classified inside-subagent because the twin contributed its interval to the
  session's wrapper union — so removing the `raw_span_name` disjunct would change the split even
  though it would change no leaf total

### Requirement: Nesting is detected by a named method that the footer always reports

The analysis SHALL classify each leaf row as inside-subagent or main-agent, and SHALL **name in its
footer the method it actually used**.

When the records supply usable parent links the analysis SHALL prefer them, resolving span identity
within a single trace and dropping an edge that resolves to no in-scope span.

**Eligibility SHALL be stated exactly, because the two halves of the link are not needed by the same
row.** A **leaf** is eligible for parent-link classification when it carries a non-empty `trace_id` and
a `parent_span_id` that resolves to an in-scope span within that same trace; the leaf's **own**
`span_id` SHALL NOT be required, because a leaf needs no identity of its own to walk to its ancestors.
A populated `span_id` SHALL be required only of the records used as **ancestors** — the identity targets
an edge resolves against. Requiring `span_id` on the leaf as well would send otherwise-resolvable leaves
to timestamp containment and produce a different split from the same data.

**The ancestry walk SHALL terminate at the first wrapper ancestor, and fallback SHALL apply only to a
walk that ends unresolved.** On resolving an ancestor that is a wrapper the leaf SHALL be classified
inside by parent links and the walk SHALL stop; an unresolved edge, a cycle, or a root **above** that
wrapper SHALL NOT divert it to timestamp containment, because the deciding evidence has already been
found.

**A walk that reaches a root having passed no wrapper SHALL likewise be decided by parent links, as
main-agent, and SHALL NOT fall back to containment.** A complete chain of ancestors containing no
wrapper is direct evidence that the leaf is not inside one, exactly as reaching a wrapper is direct
evidence that it is; the same precedence that makes a resolved chain outrank a timestamp when it says
*inside* applies when it says *outside*. Diverting such a leaf to containment could place it
inside-subagent merely because an unrelated concurrent wrapper in the same session spans its start
timestamp — the limitation this specification already records for containment under fan-out. That leaf
SHALL be counted under the parent-links method count.

Fallback to containment SHALL therefore occur in exactly two cases: an edge that resolves to no
in-scope span, and a cycle. Left unordered, a leaf whose direct parent is a wrapper that itself carries
a dangling parent link is classifiable both ways, and the two readings differ most visibly for an
untimestamped leaf — which containment can only ever place in main-agent.

**That preference SHALL be resolved per leaf row, and SHALL NOT be a store-wide switch.** A leaf is
classified by parent links when its own chain resolves within its own trace, and by timestamp
containment otherwise; a leaf whose chain is dropped mid-walk SHALL fall back to containment rather
than defaulting to main-agent. Selecting the method store-wide on the existence of **any** linked
record would flip an entire partially-linked store to parent links and silently reclassify every
unlinked leaf as main-agent, which is the failure mode a mixed or newly-linked emitter produces — the
very case this preference exists to accommodate. Where the two methods are both used in one run the
reported method SHALL be named **hybrid**, and the leaf count classified by each method SHALL be
reported alongside it.

**Where no leaf is classified at all — an empty store, or a store holding no leaf rows — the reported
method SHALL be `not-applicable`, with both per-method counts `0`.** It SHALL NOT be reported as
timestamp containment, which would name a method that never ran and would make the footer's method line
false in exactly the degenerate case the mandatory footer exists to keep honest.

When they do not, the analysis SHALL classify by **timestamp containment** inside a wrapper window: for
each `session_id`, the **union** of that session's wrapper intervals, with a leaf classified
inside-subagent when its start timestamp falls within that union. The union SHALL be taken before the
test so a nested or duplicated wrapper attributes a contained row once rather than twice.

**An absent `session_id` SHALL NOT be treated as a partition value.** Rows sharing a missing key are not
known to share a session, and pooling them would reconstruct the store-wide union this partitioning
exists to prevent, over precisely the rows there is least evidence to relate. A wrapper without a
`session_id` SHALL contribute to no union, and a leaf requiring containment without one SHALL be
classified main-agent and counted under a footer field distinct from the unclassifiable-by-time count —
the two are different unknowns and SHALL NOT be merged.

**A leaf missing both SHALL be counted in both, and the two counts SHALL NOT be summed.** A leaf
reaching containment with neither a `session_id` nor a usable start timestamp SHALL be classified
main-agent and SHALL increment **both** tallies, because each answers its own question and both answers
are true of that row. The two counts are therefore **not disjoint**, and no output SHALL add them into
a single unclassifiable-leaves figure, which would double-count. Leaving this case undefined would let
two conforming implementations report different footers from identical data, and assigning it to only
one tally would make the other under-report a condition that genuinely held.

Containment SHALL be the method today because the observed store populates `trace_id`, `span_id`, and
`parent_span_id` on **no** record, and because subagent rows carry the **parent's** `session_id` — so
neither the parent graph nor the session id can perform the separation on its own. `session_id` SHALL be
used as the partition key for containment and SHALL NOT be used as the classifier.

A leaf **that is classified by timestamp containment** and has no usable start timestamp SHALL be
classified main-agent, SHALL be counted in the footer as
unclassifiable by time, and SHALL NOT be dropped: its duration is real work, and placing it inside a
wrapper it may not belong to would invent an attribution.

**Precedence between the two methods SHALL be stated rather than left to collide.** A leaf whose parent
chain resolves SHALL be classified by that chain **irrespective of whether it carries a start
timestamp** — a resolved ancestry is direct evidence and does not depend on one — and SHALL NOT be
counted as unclassifiable by time. The unclassifiable count SHALL therefore mean *leaves that required a
timestamp and had none*, never *leaves without a timestamp*. Without that ordering the per-leaf
preference above and the no-timestamp rule give opposite answers for the same linked, untimestamped
leaf.

Two limits SHALL be stated rather than discovered.

First, under concurrent fan-out sibling wrapper windows overlap, so the analysis reports the
inside/outside **split** and never a per-subagent attribution.

Second — and this is the split's **largest** known error — a **background** dispatch runs its subagent
concurrently with the parent that dispatched it, and both carry the same `session_id`. Because the
`claude_code.subagent_completed` twin contributes the subagent's whole wall time to the session's
wrapper union, every **main-agent** leaf row starting inside that window is classified inside-subagent.
The **exposure** SHALL be stated as delimited by the **twin's** window — the whole subagent — and SHALL
NOT be stated as delimited by the background `Agent` row's dispatch, which is roughly three orders of
magnitude smaller. What the twin's window delimits SHALL be stated precisely: it is the *set of leaves
that can be misclassified* — those whose **start timestamp** falls inside it, containment being a test
on the start alone. It SHALL NOT be stated as a bound on the misattributed **duration**, because a leaf
starting one millisecond before that window ends contributes its whole duration to the inside column
however far past the window it runs. The split's magnitude is therefore not bounded by the window's
length, and asserting that it is would claim a bound the containment rule does not establish. No leaf work is lost or double-counted by this: wrapper rows are excluded from the totals
either way and the union attributes each contained row once. It is the **split** that over-attributes
to inside. The footer SHALL report the number of uncovered `subagent_completed` windows in scope so a reader can
tell a clean split from a heavily background-dispatched one.

**That figure SHALL be named for what it measures — the count of *uncovered* `claude_code.subagent_completed`
windows — and SHALL NOT be presented as a count of background dispatches, nor as a bound on one in
either direction.** Under concurrent fan-out a genuinely background window can lie wholly inside an
unrelated sibling's long foreground wrapper interval in the same session and so read as covered, which
makes the figure **under**-count; while a foreground completion whose own wrapper row is missing or
untimed contributes no wrapper interval at all and so reads as uncovered, which makes it
**over**-count. Because the error occurs in both directions, the figure SHALL NOT be described as a
lower bound, an upper bound, or a minimum: a directional claim refuted by a counter-example stated in
the same requirement is precisely the class of confidently-wrong statement this capability exists to
eliminate. An exact background count would require a pairing identity the records do not carry. The
footer SHALL instead state that the figure is an **imprecise signal that can both over- and
under-count** background dispatches rather than a measurement or a bound of them, and no narrative
SHALL assert a number of background subagents from it. Naming an approximation after the quantity it
approximates is the same class of error.

**The figure SHALL be derived by a stated, total rule rather than by a heuristic**, and the rule SHALL
live in this capability's normative skill section alongside its executable copy: a
`claude_code.subagent_completed` interval is **uncovered** when it is not covered by the
union of its own session's `Agent` and `Workflow` intervals, each dilated by **exactly 5 milliseconds**
at both ends. Pairing a wrapper with a specific "twin", and any duration-ratio threshold, SHALL NOT be
used — both require thresholds and both become ambiguous exactly when concurrent siblings share a
session, which is the case the count exists to describe. The tolerance SHALL be pinned to that exact
value rather than described as "small", because the count is reproducible only if two implementations
choose the same number, and a range is not a rule. The tolerance exists because a foreground twin can
begin about a millisecond before the `Agent` row it accompanies — measured start offsets across six
foreground pairs are `−1` to `+1` ms — so an **undilated** containment test misreports such a twin as
uncovered. The value SHALL be documented as a **chosen guard band above that observed 1 ms**, and SHALL
NOT be presented as a threshold the data singles out: on the reference store every dilation from 1 ms
upward produces the same six-covered / two-uncovered split, so the measurement bounds the choice from
below without determining it. Only the **start** offset requires the tolerance — a twin ends before its
`Agent` row in every measured pair — so the symmetric both-ends form is a simplification rather than a
necessity, and SHALL be stated as such.

Wrapper intervals SHALL be built only from wrapper rows carrying **both** a usable start timestamp and
a usable duration. A wrapper missing either SHALL contribute **no** interval and SHALL NOT be folded in
as a zero-length one — a zero-length wrapper would classify a leaf starting at exactly that instant as
inside-subagent on the authority of a wrapper whose extent is unknown. This differs deliberately from
leaf intervals, which do tolerate an absent duration as zero-length, so the two SHALL NOT share one
construction path.

#### Scenario: The footer names timestamp containment when no parent links exist

- **WHEN** no record carries a populated `parent_span_id`
- **THEN** the split is computed by timestamp containment and the footer names timestamp containment as
  the method used

#### Scenario: Rows with no session id are not pooled into one partition

- **WHEN** a wrapper row and an unrelated leaf row both carry an empty `session_id`, and the leaf's
  start timestamp falls inside the wrapper's interval
- **THEN** the wrapper contributes to no union, the leaf is classified main-agent, and it is counted
  under the footer's no-session-id field rather than under the unclassifiable-by-time count

#### Scenario: A wrapper reached before a broken edge still classifies by parent links

- **WHEN** an untimestamped leaf's parent link resolves to a wrapper, and that wrapper's own
  `parent_span_id` resolves to no in-scope span
- **THEN** the leaf is classified inside-subagent by parent links because the walk stopped at the
  wrapper, it is not diverted to timestamp containment by the broken edge above it, and it is not
  counted as unclassifiable by time

#### Scenario: A duplicated wrapper window attributes a contained row once

- **WHEN** an `Agent` row and its near-identical `claude_code.subagent_completed` twin both contain the
  same leaf row
- **THEN** that leaf is counted once as inside-subagent, because the wrapper intervals are unioned
  before containment is tested

#### Scenario: A partially linked store classifies per leaf and reports hybrid

- **WHEN** one leaf's `parent_span_id` resolves to a wrapper in its own trace, a second leaf inside the
  same wrapper window carries no parent link at all, and a third leaf's parent link resolves to no
  in-scope span
- **THEN** the first is classified inside by parent links, the second and third are classified inside by
  timestamp containment — the third by falling back after its edge is dropped, never by defaulting to
  main-agent — and the reported method is `hybrid` with the leaf count for each method

#### Scenario: A foreground twin starting just before its wrapper still reads as covered

- **WHEN** a `claude_code.subagent_completed` interval begins 1 millisecond before the `Agent` interval
  it accompanies and ends within it
- **THEN** the 5 millisecond dilation covers it, it is counted as covered, and the uncovered
  `subagent_completed` window count does not include it

#### Scenario: A wrapper with no usable duration contributes no window

- **WHEN** a wrapper row carries a usable start timestamp and an empty `duration_ms`, and a leaf row
  starts at exactly that timestamp
- **THEN** the wrapper contributes no interval, the leaf is not classified inside-subagent on its
  account, and the wrapper is not treated as a zero-length window

#### Scenario: A leaf with no start timestamp is kept, not guessed

- **WHEN** a leaf row carries no usable start timestamp
- **THEN** it is classified main-agent, its duration still contributes to the leaf totals, and the
  footer counts it as unclassifiable by time

### Requirement: analyze reads the raw superset and degrades honestly when it cannot

The analysis SHALL prefer, as its input, every `<telemetry.root>/<dir>/raw/*.ndjson` under the store —
the per-epic directories **and** the store-wide unattributed directory — because the raw record is the
superset carrying `bash_command` and `raw_span_name`, the two fields the bash grouping and the wrapper
key depend on. Where no raw file exists it SHALL fall back to `spans.csv`.

**That preference narrows the analysed scope, and the narrowing SHALL be disclosed rather than left
implicit.** Because retention prunes a reported **epic's** `raw/` and never prunes `spans.csv`, an aged
epic directory routinely holds recent raw files alongside older CSV-only history, and a single surviving
raw file anywhere suppresses the CSV path for the whole store — so an epic whose raw store has aged out
entirely becomes invisible.

**That narrowing SHALL NOT be generalised into a claim that the analysed input is retention-bounded.**
Retention prunes only the epic a `report` was actually run for, and prunes **nothing** under the
store-wide unattributed directory, so an unreported epic's `raw/` and the whole unattributed `raw/`
retain their complete recorded history. The narrowing SHALL therefore be stated as a property of pruned
epic directories, and neither this capability nor its normative skill section SHALL state or imply that
the analysed store as a whole, or its size, is bounded by the retention window.
The two sources SHALL NOT be merged: they overlap across the retained window, the raw record carries no
key identifying its projected CSV row, and merging without a deterministic duplicate rule would
double-count exactly the window the analysis is most often run over — a worse outcome than a narrowed
scope. Instead the footer SHALL name **both** the store
directories holding a `spans.csv` and no `raw/` — whose history is excluded entirely — **and** every
directory whose `spans.csv` went unread, **including** those that do hold `raw/`, whose pre-retention
history **may** be equally excluded. Naming only the first set would omit the case a reader is most
likely to be misled by: a directory with recent raw files and an older CSV is not CSV-only, so it would
never be listed, while its older records may be just as absent. The second list SHALL be stated with
that hedge and never as a definite exclusion, because the raw entry and the CSV row are appended
together for every record, so an unread `spans.csv` may hold nothing its `raw/` lacks. "Whole store" in this
capability means *not epic-scoped*; it SHALL NOT be read as *not retention-bounded* for a pruned epic
directory.

**The footer SHALL separate what is observed from what is inferred.** The list of directories whose
`spans.csv` went unread SHALL be reported as exactly that — a fact about which files were read — and
SHALL NOT be reported as evidence that records were omitted. Because the raw entry and the CSV row are
appended in the same step for every record, an unread `spans.csv` may be wholly duplicated by the
`raw/` beside it. Only a directory holding a `spans.csv` and **no** `raw/` is a **certain** exclusion,
because it contributed nothing at all.

**The narrowing statement itself SHALL be conditional, and SHALL be made at the strength its evidence
supports rather than at the strongest available wording.** Three cases SHALL be distinguished:

1. Where at least one directory holds a `spans.csv` and **no** `raw/`, the exclusion is **definite** —
   that directory contributed nothing — and the analysis SHALL state without hedging that its scope is
   the raw-retained window rather than all recorded history.
2. Otherwise, where a directory retention **can** prune has an unread `spans.csv`, the analysis SHALL
   state only that history **may** be narrowed, together with the mechanism. It SHALL NOT state that it
   is: retention prunes only the epic a report was actually run for, so a directory being prunable does
   not establish that it was pruned, and because the raw entry and the CSV row are appended in the same
   step for every record, an unread `spans.csv` may be wholly duplicated by the `raw/` beside it. The
   analysis can observe neither fact.
3. Otherwise, the footer SHALL state that no directory's history is known **or able** to be excluded by
   retention.

The narrowing statement SHALL NOT be made on the strength of the store-wide unattributed directory
alone, which retention never prunes, so an unread `spans.csv` there cannot be a retention artifact.
Printing a narrowing caveat over a store where nothing was narrowed asserts a limitation that did not
occur — the same class of unsupported claim as printing a figure that was never measured, merely in the
opposite direction — and stating case 2 in case 1's definite wording is that same error one degree
quieter.

**Under the fallback the bash-by-command output SHALL be OMITTED, with the reason stated in its place**,
rather than approximated from a coarser key. Its absence SHALL never be left to read as "no Bash work
happened".

The stated reason SHALL correct the premise rather than repeat it: `spans.csv` never *dropped* the Bash
command text — the 26-column schema never carried it, and it is raw-only by design.

Under the fallback the footer SHALL additionally state that the wrapper key ran **degraded**, because
`raw_span_name` does not exist as a column and the `claude_code.subagent_completed` disjunct therefore
cannot fire.

**Under the fallback the subagent-completed wrapper-key count and the uncovered `subagent_completed` window count
SHALL render as unavailable, and SHALL NOT render as `0`.** Both are defined in terms of
`claude_code.subagent_completed` records, which the CSV cannot identify at all, so a `0` would assert
from data that cannot support it that no such rows existed. This is the one place the
print-every-count-including-zero rule yields, and the two rules SHALL be stated as complementary rather
than as an exception: a count that was **taken** and came out zero prints `0`; a count that **could not
be taken** prints unavailable, with its reason.

The footer SHALL further state the **direction** of the resulting error rather than describing the
degradation as neutral: a background dispatch's short wrapper interval survives in the CSV while the
long completed-twin interval does not, so work genuinely inside a background subagent is classified
main-agent and the fallback's inside-subagent column is **understated**.

**Malformed CSV rows SHALL be skipped and counted under their own footer field.** A row whose field
count does not match the header SHALL NOT be accepted, partially mapped, or silently discarded; it SHALL
increment a distinct malformed-CSV-row count kept separate from the raw store's skip tallies — the two
sources are never read in the same run, so a shared counter would be unattributable — and that count
SHALL appear in the text and JSON footers alike.

Parsing SHALL be total: a line that is empty, is not JSON, or is JSON but carries no record object SHALL
be **skipped and counted**, never thrown on — the raw store is appended to live and a torn trailing line
is an expected state. **The unparseable-interior and torn-trailing cases SHALL be counted separately**,
because the raw store's existing torn-line contract distinguishes them — a trailing incomplete line is
skipped while a malformed interior line is skipped *and counted* — and a single combined tally would not
be comparable with any other reader of the same store. Reporting both discloses more than that contract
requires without altering what it means.

**An envelope whose entry kind is not `ptp.span_record`, or whose entry version is not `1`, SHALL
likewise be skipped and counted separately, and SHALL NOT be unwrapped for its record** — matching the
rule the raw store's existing torn-line contract already states, whose **kind** half the receiver's own
reader already implements, so that a future entry kind sharing the file cannot enter any total
silently. The **version** half SHALL be described as this capability's own addition rather than as an
existing implementation: the receiver declares the accepted version as a constant and writes it, but
does not test it on read, and claiming otherwise would credit a check to code that does not perform
it. Those two
accepted values SHALL be stated exactly rather than as "supported", which is a judgement two
implementations would resolve differently, and SHALL be the same values the raw envelope's own
definition pins. A store holding neither a raw file nor a `spans.csv` SHALL produce a statement that
no telemetry exists, together with the full footer, and SHALL NOT produce a table of zeros.

#### Scenario: A CSV-only store omits the bash table with a reason

- **WHEN** the store holds `spans.csv` and no `raw/` directory
- **THEN** the bash-by-command output is absent, the stated reason is printed in its place, and the
  footer records both the CSV source and the degraded wrapper key

#### Scenario: CSV-only degradation reports unavailable counts, not zeros

- **WHEN** the analysis runs against a store holding only `spans.csv`
- **THEN** the subagent-completed wrapper-key count and the uncovered `subagent_completed` window count are both
  reported as unavailable with their reason rather than as `0`, the reported wrapper row count and
  wrapper time are labelled as covering known `Agent`/`Workflow` rows only and therefore incomplete
  rather than printed as bare totals, and the footer states that the
  inside-subagent column is understated because the completed-twin intervals are absent

#### Scenario: A malformed CSV row is skipped and counted

- **WHEN** a `spans.csv` row's field count does not match the header
- **THEN** the row is skipped, no partially mapped record enters any total, and the malformed-CSV-row
  count is reported in both the text and JSON footers

#### Scenario: A torn trailing line is skipped and counted

- **WHEN** a raw NDJSON file ends in a truncated line
- **THEN** that line is skipped, the skip is counted in the footer, and the analysis completes normally

#### Scenario: A store with no data is stated, not zeroed

- **WHEN** the resolved store holds neither a raw file nor a `spans.csv`
- **THEN** the analysis states that no telemetry exists and still renders the full footer, rather than
  printing a table of zeros

### Requirement: analyze states its arithmetic so the banned subtraction is not reintroduced

The analysis SHALL compute the LLM-versus-tools overlap as the covered extent of the **intersection** of
the union of LLM intervals with the union of tool intervals. It SHALL NOT compute it as the sum of LLM
durations plus the sum of tool durations minus their union.

**The reason that alternative is rejected SHALL be stated accurately, and it is not the banned
subtraction.** Summed durations minus a union coverage is a different expression from wall time minus
component sums, and it cannot go negative — a union of intervals can never cover more than the
durations it was built from. Asserting either would itself be a confidently wrong statement of the kind
this capability exists to eliminate. The alternative is rejected because it measures **all** overlap
rather than the named quantity: two LLM spans overlapping each other, or two parallel tool calls
overlapping each other, inflate it exactly as much as an LLM span overlapping a tool span, and
within-kind overlap is the common case rather than the exotic one. Intersecting the two unions measures
the named quantity precisely, because each union has already absorbed its own within-kind overlap.

The analysis MAY compute `idle` as **wall window minus the union of intervals**, and this SHALL be
documented as permitted and well defined: the subtrahend is a union coverage, which is disjoint by
construction, so the result is a genuine measure of uncovered time within a known window and cannot go
negative.

**The banned form remains banned.** No field anywhere SHALL be computed as wall time minus the sum of
LLM durations minus the sum of tool durations, because those component sums overlap. The distinction
SHALL be stated as being about *what is subtracted* — a disjoint union coverage versus overlapping
component sums — rather than about whether a subtraction appears at all.

Total busy time (a sum of durations, in which overlaps are counted more than once), the union of
intervals (a covered extent), and the wall window (first start to last end) SHALL be presented as
**three separately labelled figures** and SHALL NEVER be conflated or printed as a single unlabelled
"time".

**Where no usable interval exists, every interval-derived figure SHALL be reported as absent rather
than as zero.** A store may hold leaf rows carrying a real duration and no usable start timestamp; total
busy time is then a genuine measurement while the union of intervals, the wall window, the overlap, and
`idle` have no defined value — first start and last end over an empty set are undefined, not zero, and
`idle` SHALL additionally be absent whenever either operand is. Reporting zero would convert a known
unknown into a measurement, the same error the existing rule against reporting an absent aggregate as
`0` prevents. The union SHALL further be labelled as covering the timestamped rows rather than as
covering the work, so total busy time is never read as decomposable into figures built from a smaller
population.

**A mean duration SHALL be divided by the count of rows carrying a usable duration, never by the row
count.** Both counts SHALL be reported and the mean SHALL render as absent when no row in the bucket is
timed. Dividing by every row would spread a sum across rows that contributed nothing to it, which is
the empty-is-zero error arriving in the one figure where it is least visible.

#### Scenario: Overlap is derived by intersection

- **WHEN** the analysis reports the LLM-versus-tools overlap
- **THEN** the figure is the covered extent of the intersection of the two unions, and no field is
  computed as the sum of components minus their union

#### Scenario: Untimestamped but timed work yields absent interval figures

- **WHEN** every leaf row carries a usable duration and no usable start timestamp
- **THEN** total busy time is reported as a real figure while the union of intervals, the wall window,
  the overlap, and `idle` are each reported as absent with the reason, and none of them is printed as
  `0`

#### Scenario: The three time figures are separately labelled

- **WHEN** the analysis prints its headline block
- **THEN** total busy time, the union of intervals, and the wall window each appear under their own
  label, and no single unlabelled time figure appears

#### Scenario: No field subtracts overlapping component sums from wall time

- **WHEN** the analysis's output fields and its normative section are inspected
- **THEN** no field is computed as wall time minus LLM time minus tool time, and the prohibition is
  stated explicitly alongside the permitted forms

### Requirement: analyze creates no file, modifies no existing file, and deletes nothing

`analyze` SHALL print its output to the session. It SHALL create no file, modify no existing file, and
**delete nothing** — it has no retention rule, no pruning step, and no `report.md` analogue. It SHALL
run no git command, no branch guard, and no `openspec validate`.

This posture SHALL be documented as **stronger** than `report`'s. Because `analyze` deletes nothing, it
introduces **no second deletion point**, and the rule that pruning happens during `report` and nowhere
else SHALL remain true without exception.

Because `analyze` genuinely deletes nothing, it MAY be described as read-only. The prohibition on that
word SHALL remain scoped to `report`, whose default invocation deletes data, and the contrast SHALL be
stated so the two postures are not homogenised in either direction by a later edit.

#### Scenario: Running analyze leaves the store byte-identical

- **WHEN** `analyze` runs against a populated store
- **THEN** no file under `<telemetry.root>` is created, modified, or deleted, and a recursive listing
  taken before and after the run is identical

#### Scenario: analyze introduces no second pruning point

- **WHEN** the retention rules are inspected after this change
- **THEN** pruning still happens only during `report`, and `analyze` — which reads `raw/` — prunes no
  file

### Requirement: analyze ends with a mandatory data-quality footer

Every `analyze` invocation SHALL end with a data-quality footer, and that footer SHALL never be omitted,
shortened, or suppressed — not on an empty store, not on a clean store, and not when every item is nil.
It SHALL be present in the text output and in the `--format=json` output alike, so a machine consumer
cannot lose a caveat the text renderer prints.

The footer SHALL carry at least: the source actually read and the files read; the number of records
parsed, the number of **interior** lines skipped as unparseable, the number of **torn trailing** lines
skipped, and the number skipped for an unrecognised entry
kind or version; **the nesting method actually used, named `hybrid` where both methods were used, with
the leaf count classified by each**; **every store directory excluded because it holds a `spans.csv`
but no `raw/`, and — separately, as a fact carrying no inference — every directory whose `spans.csv`
went unread; together with either the raw-retained-window statement or its complement, whichever the
condition stated in the source-selection requirement above selects**; **which
interval-derived figures rendered absent for want of a usable interval**; the wrapper
set applied with its per-key counts, the wrappers' separately reported time, and the statement that
wrapper rows are excluded from every leaf total; the wrapper bimodality note; **the number of
uncovered `subagent_completed` windows in scope (never a count of background dispatches, and **no bound on one in either direction**), together with the note that main-agent work concurrent with one is
classified inside-subagent**; the counts of rows
excluded from sums for an absent duration, of rows excluded from intervals for an absent start
timestamp, of leaves unclassifiable by time, and — separately — of leaves unclassifiable for want of a
`session_id`; whether the bash-by-command output was omitted and
why; **the counts of Bash rows keyed on a navigation head, keyed as truncated, keyed as carrying no
command text, and keyed as carrying no command name — the last with the stated quote-blind-split limit —
together with the total number of truncated rows**; the date range and session count covered; the statement that `analyze` created no file, modified
no existing file, and deleted nothing; and the statement that `analyze` is a separate reader from
`report` that changes no figure `report` prints.

Every count SHALL be printed **including when it is `0`**. A count that vanishes when nil is
indistinguishable from a count that was never taken.

This footer SHALL be `analyze`'s own and SHALL NOT replace, relax, or satisfy the `report` footer
requirement, which is unchanged.

#### Scenario: The footer renders on a clean store

- **WHEN** `analyze` runs against a store with no skipped lines, no untimed rows, and no omitted output
- **THEN** the footer still renders in full, with each of those counts printed as `0`

#### Scenario: The JSON output carries every footer item

- **WHEN** `analyze` runs with `--format=json`
- **THEN** the emitted object carries a data-quality section containing every item the text footer
  prints, including the nesting method and the wrapper counts

#### Scenario: The nesting method is always named

- **WHEN** any `analyze` output is inspected
- **THEN** the footer names whether the inside/outside split came from parent links, from timestamp
  containment, from both, or from neither

#### Scenario: A store with no leaf rows names no method

- **WHEN** `analyze` runs against a store holding no leaf rows at all
- **THEN** the footer reports the nesting method as `not-applicable` with both per-method counts `0`,
  rather than naming timestamp containment as though it had run

## MODIFIED Requirements

### Requirement: Aggregate work time and elapsed wall time are never conflated

The report SHALL present aggregate work time and elapsed wall time as two separate figures, and
SHALL additionally present `concurrency_factor`, defined as aggregate work time divided by elapsed wall
time, with its plain-language reading.

That reading SHALL be stated as *how much counted work was in flight at once on average* — a factor of
2.4 means roughly 2.4 spans' worth of counted work overlapped on average. It SHALL NOT be stated as a
number of agents. The numerator sums LLM and tool spans that can overlap **within a single agent** — a
tool result streaming back during generation, or parallel tool calls from one agent — so a single-agent
workload can produce a factor well above one. Reporting the ratio as an agent count would be a
plausible-sounding, unsupported conclusion of exactly the kind this requirement exists to prevent.

Aggregate work time SHALL be the sum of LLM span durations plus the sum of tool span durations.

Wall time SHALL be **elapsed wall time**, defined as the total covered extent of the union of two
interval sets taken together: every in-scope span's `[start, start + duration_ms]` interval, **and** the
process window of **every** closed in-scope ledger run — not only the runs that happen to have no spans.
It SHALL be computed as a union of time intervals and never as a sum of durations.

Every closed run contributes unconditionally because a union cannot over-count: a run whose spans cover
its window adds nothing, while a run only partly covered by spans contributes exactly the uncovered
remainder. Making the contribution conditional on a run having *zero* spans would understate elapsed
time whenever instrumentation is partial — collection starting late, stopping early, or dropping spans
mid-run, all of which this change treats as expected rather than exceptional — and understating the
denominator inflates `concurrency_factor`. It also makes the coarse-Codex case fall out of the general
rule rather than needing one: under coarse attribution a scope routinely holds Claude spans *and*
`cli=codex` runs that will never have spans, and both are covered by the same union.

A run's window is legitimately elapsed time even where no span covers it: the process was alive. Only
unclosed runs are excluded, per the footer requirement below. An interval union is order-independent, is unaffected by
duplicate `span_id` values, cycles in `parent_span_id`, or partially missing parent links, and counts an
enclosing parent and its nested child once — so the figure is deterministic from the rows alone.

The report SHALL NOT present this figure as a critical path in the scheduling sense, and SHALL NOT claim
to compute one. The recorded rows carry containment (`parent_span_id`) but no dependency edges between
siblings, so nothing in the store distinguishes two siblings that ran in sequence because one *had* to
follow the other from two that merely happened to. Naming an interval union "critical path" would assert
a dependency structure the data does not contain — the same class of error as the banned subtraction.

A scope with ledger runs and no spans at all is simply the degenerate case of that same rule. The footer
SHALL name which sources contributed — span intervals, ledger run windows, or both — and SHALL report
how much of the union came from run windows no span covered, so a reader can tell a fully instrumented
scope from a partly coarse or partly dropped one.

The report SHALL additionally present, as a clearly secondary and clearly labelled diagnostic, the
longest chain of nested spans per trace, measured as that chain's interval union — omitting it, with the
omission stated, only when no usable `parent_span_id` values exist. It SHALL be computed
deterministically: an edge whose `parent_span_id` matches no in-scope `span_id` SHALL be
dropped, a duplicate `span_id` SHALL be resolved to its first occurrence by start time, and a cycle
SHALL be broken by dropping the edge that closes it — each of these SHALL be counted and reported in the
footer when it occurs. This chain SHALL NEVER be the denominator of `concurrency_factor`.

`concurrency_factor` SHALL be reported only when wall time is available and greater than zero; when
wall time is zero or unavailable, the report SHALL state that the factor is undefined rather than
printing a placeholder, a zero, or a division result.

The report SHALL read from `spans.csv` and `runs.ndjson` — the derived, already-attributed inputs — and
SHALL NOT read `raw/`. It SHALL additionally read `<telemetry.root>/_unattributed/spans.csv` **for the
footer's unattributed count only**: no record from that store SHALL contribute to aggregate work time,
elapsed wall time, `concurrency_factor`, any breakdown, or any top-N list. Those records resolved to no
run and therefore to no epic, so counting them in an epic's body figures would attribute to that epic
work that is not known to belong to it — and would count the same records into every epic's report.
Naming one
authoritative input set matters because pruning bounds `raw/` while `spans.csv` is only re-derived on
the next `export`, so the two intentionally diverge in between; a report that mixed them would report a
different history depending on when it ran.

The report SHALL NOT derive any output field by subtracting component sums from wall time. In
particular, an "other time" figure computed as wall time minus LLM time minus tool time SHALL NOT
appear anywhere, because parallel tool calls and concurrent agents make the component sums overlap, so
the remainder can be negative and carries no information. This prohibition SHALL be stated in the skill
as an invariant rather than left implicit.

**The `analyze` engine is a separate reader, not an exception to this rule.** The predefined analysis
engine added by this change reads the raw NDJSON store, including the store-wide unattributed
directory. Every sentence above is scoped to `report` and SHALL remain literally true: `report` still
reads `spans.csv` and `runs.ndjson` and never `raw/`, and still admits no unattributed record into any
body figure. The stated reason for the never-`raw/` rule — that pruning bounds `raw/` immediately while
`spans.csv` catches up only at the next `export`, so a reader that mixed them would describe a
different past depending on when it ran — is unaffected, because `analyze` prints no figure `report`
also prints and the two commands therefore share no number that could disagree. `analyze` has no
per-epic figure at all, so the failure the unattributed exclusion prevents — inventing an attribution
and counting the same records into every epic at once — cannot occur there. The artifacts SHALL carry
this cross-reference explicitly rather than leaving a reader to infer that the new reader either
violates or relaxes this requirement.

#### Scenario: A nested child is not added to its enclosing parent

- **WHEN** a trace contains a parent span that fully encloses its child span
- **THEN** the union counts the enclosing interval once, and elapsed wall time does not exceed the union
  of the trace's actual span extents

#### Scenario: Malformed parent links do not change elapsed wall time

- **WHEN** the rows contain duplicate `span_id` values, a `parent_span_id` cycle, or parent links that
  match no in-scope span
- **THEN** elapsed wall time is unchanged, because it is a union of intervals that never consults the
  parent graph

#### Scenario: Unattributed records never enter an epic's figures

- **WHEN** `<telemetry.root>/_unattributed/spans.csv` contains records
- **THEN** they appear only in the footer's store-wide count, and no body figure, breakdown, or top-N
  list of any epic includes them

#### Scenario: A zero or unavailable wall time yields no concurrency factor

- **WHEN** wall time cannot be computed or resolves to zero
- **THEN** the report states that `concurrency_factor` is undefined rather than printing a number

#### Scenario: Ledger runs without spans still yield wall time

- **WHEN** the scope contains closed ledger runs but no spans
- **THEN** wall time is the union of those runs' process windows, the LLM and tool figures are reported
  as absent, and the footer names ledger run windows as the source of the figure

#### Scenario: A mixed scope includes span-less runs in wall time

- **WHEN** the scope contains Claude spans and also `cli=codex` ledger runs that have no spans
- **THEN** elapsed wall time covers both the span intervals and those runs' windows, and the footer names
  both sources — so Codex time is not silently excluded from the denominator of `concurrency_factor`

#### Scenario: A partly instrumented run contributes its uncovered remainder

- **WHEN** a closed ledger run has some spans but they cover only part of its process window
- **THEN** elapsed wall time includes the uncovered remainder of that window, and the footer reports how
  much of the total came from run windows no span covered

#### Scenario: Overlapping work produces a concurrency factor above one

- **WHEN** a fan-out produces overlapping spans whose durations sum to more than the elapsed wall time
- **THEN** aggregate work time exceeds elapsed wall time, `concurrency_factor` is greater than one, and
  no reported figure is negative

#### Scenario: No subtraction-derived field exists

- **WHEN** the report's output fields and the skill's methodology are inspected
- **THEN** no field is computed as wall time minus LLM time minus tool time, and the prohibition is
  stated explicitly

#### Scenario: Missing parent links do not degrade the headline figure

- **WHEN** `parent_span_id` values are absent or the trace forest is disconnected
- **THEN** elapsed wall time is unaffected, because it never depended on the parent graph, and only the
  secondary nested-chain diagnostic is omitted or reduced — with the omission stated

#### Scenario: The analysis engine reading raw is not an exception to the report input rule

- **WHEN** the report input rule is inspected after the analysis engine ships
- **THEN** the report still reads only `spans.csv` and `runs.ndjson` and never `raw/`, unattributed
  records still reach only the footer count, and the analysis engine is documented as a separate reader
  with its own input rule rather than as an exception to this one

### Requirement: The report creates and modifies no file, and deletes only aged raw files

`/ptp:telemetry report` SHALL print its output to the session and SHALL create or modify no file, except
that when explicitly asked it SHALL write `<telemetry.root>/<epic>/report.md` and nothing else. It SHALL
run no git command, no branch guard, and no `openspec validate`.

The request to write SHALL be expressed by a literal `write` keyword in the invocation, recognised and
removed by the `report` subcommand **before** the remaining argument is handed to the selector. This
keeps the selector grammar itself untouched — the selector never sees the keyword — so the "no new
selector grammar" rule holds. A bare selector value SHALL never be interpreted as a request to write,
and `write` SHALL never be interpreted as a selector.

Retention pruning is the single exception to the create-or-modify-nothing posture: a default `report`
deletes aged files under the reported epic's `raw/` per the retention requirement below. Because that
deletion is irreversible, the command SHALL NOT be described as "read-only" anywhere — not in this
specification, not in the skill, and not in the README. Every statement of its posture SHALL take the
form "creates no file, modifies no existing file, and deletes only aged raw files". A default invocation
that permanently removes data is not read-only, and calling it read-only would be exactly the kind of
plausible-sounding wrong description this change exists to eliminate.

**The `analyze` engine does not weaken this posture.** The predefined analysis engine added by this
change creates no file, modifies no existing file, and **deletes nothing** — so it introduces no second
deletion point, the retention requirement below still applies during `report` and nowhere else, and
every sentence above SHALL remain literally true word for word. The prohibition on the phrase
"read-only" SHALL remain scoped to `report`, whose default invocation deletes data; `analyze`, which
deletes nothing, may be described as read-only, and the artifacts SHALL state the contrast so the two
postures are not homogenised in either direction by a later edit. `analyze` is a separate reader, not
an exception.

#### Scenario: The write keyword is not a selector

- **WHEN** `/ptp:telemetry report write epic:0032` runs
- **THEN** the keyword is stripped before resolution, `epic:0032` alone reaches the selector, and
  `report.md` is written for that epic

An empty store SHALL produce a statement that no telemetry exists for the resolved scope, rather than an
error or a table of zeros that could be mistaken for a measurement. When telemetry collection is
currently off but a store exists from earlier runs, the report SHALL read it and note that collection is
off, rather than refusing.

#### Scenario: Nothing is written by default

- **WHEN** `/ptp:telemetry report epic:0032` runs without a request to write
- **THEN** the output is printed, no file is created and no existing file's contents are modified, and
  the only filesystem effect is the deletion of aged raw files described by the retention requirement

#### Scenario: An empty store is stated, not zeroed

- **WHEN** the report runs against a scope with no telemetry data
- **THEN** it states that no telemetry exists rather than emitting a table of zeros

#### Scenario: The report works with collection turned off

- **WHEN** `telemetry.mode` is `off` but a store exists from earlier runs
- **THEN** the report reads the existing data and notes that collection is currently off

#### Scenario: The report write posture is unchanged by the analysis engine

- **WHEN** the write postures are inspected after the analysis engine ships
- **THEN** the report still creates no file, modifies no existing file, and deletes only aged raw
  files, the phrase "read-only" is still never used for the report, and the analysis engine — which
  deletes nothing — is documented as a separate reader rather than as a relaxation
