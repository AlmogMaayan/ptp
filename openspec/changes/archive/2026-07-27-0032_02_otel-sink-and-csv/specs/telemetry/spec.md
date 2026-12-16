# telemetry Specification

## ADDED Requirements

### Requirement: The OTLP protocol is spiked before the sink is built

Before any receiver code is written, this change SHALL verify whether Claude Code honors
`OTEL_EXPORTER_OTLP_PROTOCOL=http/json` and emits JSON request bodies. The verification's outcome
SHALL be recorded durably in the change folder.

If `http/json` is honored, the bundled Node receiver SHALL be built. If Claude Code emits only
`http/protobuf`, the bundled receiver SHALL NOT be given a protobuf decoder; the documented
`otelcol-contrib` file-exporter configuration SHALL be shipped as the sink instead.

The store layout, the run ledger, the span record, the CSV schema, and the reporting layer SHALL be
identical under either sink, so that the outcome changes only which process receives spans.

When the collector branch is selected, three obligations SHALL be met explicitly rather than assumed to
carry over from the bundled receiver, because that branch has two components where the bundled one has
a single process:

- The branch's concrete deliverables SHALL be recorded in the change folder — the **collector
  configuration file's path** (in whatever format the collector requires; it is configuration, not an
  executable, and is not subject to the packaging globs), the path of **every executable the branch
  ships**, namely the flatten helper and the supervising process, which MAY be the same file provided
  that is recorded explicitly, and the collector's output file format and
  rotation — so "the collector configuration and its flatten step" is not left as an abstraction. Each
  recorded executable SHALL be a `.js` file under `scripts/`, so the line-ending protections defined by
  the workflow-packaging capability actually cover it. The record SHALL also state **which process
  binds `telemetry.port` and how the two response surfaces share it**, since this branch has two
  processes and one port: the collector must receive OTLP there while the identity/health response is
  the supervisor's obligation, and every lifecycle rule plus `export` probes exactly that port. Two
  processes cannot bind it, so the branch SHALL name the owner of the listening socket, the internal
  loopback port the other component is reached on, and how an OTLP request and an identity probe are
  each routed. Any arrangement satisfying the single identity wire contract is acceptable; leaving it
  unrecorded is not.
- The flatten step SHALL maintain a **restart-safe checkpoint** over the collector's output, so that
  after a restart it resumes rather than re-flattening the spool from the beginning. Without this the
  branch would silently duplicate its entire spool on every restart while satisfying every other
  requirement, which the bundled receiver cannot do because it flattens in the same pass that receives.
  The guarantee SHALL be stated as **at-least-once, not exactly-once**, because the raw append, the CSV
  append, and the checkpoint update are three separate non-transactional writes and a crash can always
  fall between them: the checkpoint prevents replay of the **spool**, while the bounded set of records
  in flight at the moment of the crash MAY be flattened twice. Those duplicates SHALL be treated by the
  same multiplicity rule the raw-store requirement already defines for retried batches — which is also
  why the checkpoint SHALL be advanced only **after** the corresponding appends have completed, making
  duplication the failure mode rather than loss.
- A **single supervising process** SHALL own both components and hold the one process id the lockfile
  records. **Identity and health SHALL be separate fields of its probe response, not one verdict**: while
  the supervisor is alive it SHALL **always** report its ptp identity — launch token, repository root,
  `telemetry.root`, port — and SHALL report a distinct `healthy` verdict that is false when either
  component is unhealthy. Collapsing the two would be actively harmful: an unhealthy supervisor that
  simply stopped answering would be indistinguishable from an unrelated listener, so `export` could not
  recognize it, would proceed, and would rewrite `spans.csv` while a restarting flatten step appended to
  it. Therefore `start` and `/ptp:telemetry status` MAY act on the `healthy` verdict — a live collector
  with a dead flattener SHALL be reported as unhealthy rather than as a working sink — while `export`
  SHALL refuse on **matching identity alone, regardless of the health verdict**. This SHALL keep
  `start`, `stop`, and `status` on the single-pid lifecycle the lifecycle requirement defines,
  unchanged; a two-pid lockfile with a composite health and stop contract SHALL NOT be used, since the
  lifecycle requirement records one process id and `stop` terminates one process. What "own" means at
  **teardown** SHALL be stated rather than inferred, since on this branch the collector is a separate
  OS process and `stop` terminates only the recorded supervisor pid: the supervisor SHALL terminate
  and reap **every** component process it started — the collector and the flatten helper both — before
  exiting, and `stop` SHALL be reported as complete only once the whole supervised set has stopped and
  the port is no longer served. Without that clause, `stop` could leave an orphaned collector holding
  the port, which would make the next `start`'s identity probe report a conflict against a process ptp
  itself had abandoned.

#### Scenario: The collector branch does not re-emit its spool after a restart

- **WHEN** the collector branch is shipped, its flatten step has already flattened part of the
  collector's output, and the supervising process is restarted
- **THEN** flattening resumes from the recorded checkpoint rather than replaying the spool, with only
  the bounded set of records in flight at the crash possibly appended twice — an at-least-once guarantee
  handled by the same multiplicity rule as a retried batch, not an exactly-once claim

#### Scenario: A half-dead collector branch reports unhealthy rather than listening

- **WHEN** the collector branch is running and its flatten step dies while the collector keeps listening
- **THEN** the supervising process still reports its ptp identity but reports `healthy` as false, so
  `status` reports the sink as unhealthy rather than as working, and `export` — which matches on identity
  alone — still refuses, rather than mistaking a silent unhealthy supervisor for an unrelated listener
  and rewriting `spans.csv` while the flatten step restarts

#### Scenario: The spike gates which sink ships

- **WHEN** the protocol verification completes
- **THEN** its outcome is recorded in the change folder and the shipped sink matches it — the bundled
  Node receiver when `http/json` is honored, the documented collector configuration when it is not

#### Scenario: The fallback costs no downstream rework

- **WHEN** the collector fallback is selected
- **THEN** the per-epic store paths, the ledger join, and the span CSV column set are unchanged, so no
  requirement outside this sink choice is affected

### Requirement: A local OTLP receiver flattens spans into the per-epic store

ptp SHALL provide a local OTLP/HTTP receiver that binds only `127.0.0.1` on the port resolved from
`telemetry.port` (default `4318`) and accepts `POST /v1/traces` and `POST /v1/logs`. On the
`http/json` branch of the spike — the branch every `scripts/ptp-otel-sink.js` clause in this
requirement is conditional on — that receiver SHALL be the bundled script
`scripts/ptp-otel-sink.js`. On the `http/protobuf` branch no
such script SHALL exist, and every clause naming it SHALL be read as naming the collector
configuration and its accompanying flatten step instead. Which branch shipped SHALL be recorded in the
change folder per the spike requirement, so no reader has to infer it.

The receiver SHALL serve a loopback **identity/health** response reporting its launch token, its
resolved repository root, its `telemetry.root`, and its port, and the **wire contract** for it SHALL be
pinned in `skills/ptp-telemetry/SKILL.md` rather than left to the implementer — one HTTP method, one
path distinct from `/v1/traces` and `/v1/logs`, one response encoding, and the exact field names
(together with the collector branch's separate `healthy` field). The receiver and every lifecycle
caller SHALL reference that single statement. This is not an implementation detail that can be settled
locally: the probing side is a prompt contract and the answering side is an executable, a receiver
started by one plugin version can be probed by a lifecycle command from a later one, and an
unanswered probe is indistinguishable from "not my sink" — which would silently start a second
receiver or let `export` proceed past a live one.

The lifecycle SHALL resolve the receiver's path from the **installed plugin directory**, not from the
consuming repository: `scripts/ptp-otel-sink.js` is shipped inside the ptp plugin and is absent from
every consumer repo, so `start` SHALL launch the copy under the plugin's own install/cache directory —
the same location `ptp-workflow-cache-heal`'s extended glob targets — and SHALL report a clear,
non-fatal error when it cannot locate it rather than assuming a repository-relative path.

For each received span or event the receiver SHALL flatten it to a single record, derive its
attribution, append the record to `<telemetry.root>/<epic>/raw/<YYYYMMDD>.ndjson` — where `<YYYYMMDD>`
SHALL be the **UTC calendar date at which the receiver ingested the batch**, not the span's own
`start_ts` and not a local date, so that a delayed batch and a midnight boundary have one unambiguous
answer and both sink branches agree — and append the same
record's 26 CSV fields as one row to `<telemetry.root>/<epic>/spans.csv`. Both appends SHALL be
performed by the same writer at the same moment, so the CSV requires no separate export step to be
current.

Their **order SHALL be fixed — the raw append first, the CSV row second** — because "the same moment" is
not a transaction and the process can die between them. Raw-first makes the survivable failure the
harmless one: a crash in between leaves a record in the authoritative store with no CSV row, which the
next `export` restores. CSV-first would produce the opposite and unrecoverable case — a row visible in
`spans.csv` that the authoritative store has no entry for, which the next `export` would silently delete
as though it had never been collected, making the CSV briefly a source of data the raw store cannot
justify. The invariant SHALL be stated as such: a raw-only record is possible and self-healing, a
CSV-only record is not permitted to arise. On the collector branch the equivalent obligation falls on the flatten step that consumes the
collector's output: it SHALL run **continuously** alongside the collector and perform the same two
appends together, so the CSV is current mid-run on either branch. A flatten step that runs only when
`export` is invoked SHALL NOT satisfy this requirement.

The receiver is a telemetry write point and SHALL therefore inherit the slice-1 write ordering in full.
It SHALL resolve `telemetry.mode` with the layered forgiving reader **at start and again before each
batch it would write**, and when the mode is not `on` it SHALL accept and discard the batch without
creating a directory or a file. It SHALL re-resolve `telemetry.port` on the same per-batch schedule and
apply a **port-drift gate** alongside the mode gate: a receiver whose **launch port no longer equals the
currently resolved `telemetry.port`** SHALL accept and discard the batch, writing nothing and — this
being the part that matters — **not** performing the lockfile self-heal. This is what keeps the raw
store's single-writer guarantee unconditional rather than merely usual. Without it, the sequence
"lockfile deleted → `telemetry.port` changed → a manual `/ptp:telemetry start` (which gates only on
`telemetry.mode`) brings up a second receiver on the new port → the old receiver, still fed by an
exporter pointed at the old endpoint, takes another batch" leaves **two live writers for one store**,
each self-healing the lockfile over the other's, so the recorded port flip-flops, `export` probes
whichever happens to be recorded at that instant, and the two receivers' appends are no longer
serialized by anything. The gate resolves it by construction: only the receiver on the currently
configured port may write, so at most one receiver per store is ever a writer.

Relatedly, a **mismatch** repair SHALL NOT overwrite a lockfile that verifies a **live, identity-matching
receiver for this store on another port**; that state SHALL be left intact and reported as the
port-migration conflict the lifecycle requirement defines, since overwriting it would destroy the only
record of a receiver that is still running — so a receiver still listening after the mode is switched to `off`
stops writing rather than continuing to fill the store. `/ptp:telemetry start` SHALL likewise refuse,
non-fatally and with a message naming `telemetry.mode`, when the mode is not `on`.

Before **every** gated batch it writes into `<telemetry.root>/` — not only the first, matching slice
1's "on every gated write, not only when the writer creates the root" rule, so a policy file deleted
after the receiver has already written keeps being restored — the receiver SHALL perform the store-policy
write slice 1 requires of every gated telemetry writer, over `<telemetry.root>/.gitignore` (ignoring
`*.ndjson`, `.ptp-telemetry-credential`, and `.ptp-otel-sink.pid` — the lockfile lives in the store root
and carries a pid, port, launch token, and absolute paths, none of which any repository should be able
to commit — while keeping `*.csv`) and `<telemetry.root>/.gitattributes`
(carrying `*.csv -text`), swallowing any failure. The two files are handled differently and the
difference SHALL be stated rather than collapsed into one rule: `.gitattributes` is **create-if-absent**
and an existing one is left untouched, while `.gitignore` is the **managed-line reconciliation** the
credential contract below defines — an existing file has its missing managed lines added and all its
other content preserved, because a slice-1 store already carries a `.gitignore` without the credential
rule and "leave it untouched" would leave the credential permanently trackable. Without this write a
store first created by the receiver would have its CRLF `spans.csv` normalized by the consumer
repository.

A raw NDJSON file SHALL be a stream of **typed entries**: every line SHALL carry an entry-kind
discriminator and a schema version as **envelope** fields — outside, and not counted among, the record
fields enumerated below, since they identify the entry rather than describe a span. Exactly **one** kind
is defined by this change, the **span/event record** described next; the discriminator exists so that a
later change can introduce a second kind without invalidating existing stores, and a reader SHALL skip
an entry whose kind it does not recognize rather than failing.

Because the record's own first projected column is also called `schema_version`, the entry's
serialized shape SHALL keep the two **structurally distinct** rather than leaving it to the
implementer: the envelope's kind and version fields SHALL be named distinctly from every record field
and the record's fields SHALL sit in their own nested object under a single named key, so an envelope
version and a record `schema_version` can never collide in one flat object. The exact key names SHALL
be stated once in `skills/ptp-telemetry/SKILL.md` and both the receiver and `export` SHALL read that
one statement. A flat serialization is what makes this a real hazard rather than a stylistic
preference: the two versions move independently — the envelope's on a new entry kind, the record's on
a breaking column change — so a collision silently overwrites one with the other and the loss is
undetectable from the store. It SHALL NOT be read as licence to write
a second entry about a record already stored — the raw store is append-only, immutable, and
single-writer per the raw-store requirement below.

A span/event record SHALL carry the 26 CSV fields **plus** the derivation inputs the CSV projection
does not surface, so that the raw store alone is sufficient to re-derive every projected column. The
extra fields SHALL be enumerated rather than implied, and `tool_name` SHALL NOT be duplicated: the
projected `tool_name` **is** the value as received and the CSV carries it unchanged, so the additional
fields are exactly two — the retained `Bash` command as a structured `{ text, truncated }` value (the
normalized text defined below plus its truncation flag inside that one field, so the count is two and
not an open list) and the raw OTel span name in the case where it mapped to no known `span_kind`.

The retained command text SHALL be defined exactly, or "re-derivable" is not testable: it SHALL be the
command as received with CR and LF replaced by single spaces so the record stays one physical line,
truncated to **512 characters**, with truncation flagged in the record — a stated number rather than
"a stated maximum", since classification reads only the retained text and two writers using different
limits would derive different buckets from the same command. Classification SHALL
examine **only** that retained, normalized text — never the untruncated original — so that the
receiver and every later `export` derive the same bucket from the same bytes, and so that the documented
`Bash` patterns can be written against a value that is guaranteed to be present.
The CSV SHALL remain exactly the 26 documented columns; the extra raw fields SHALL exist only in the
NDJSON, which is what makes it authoritative rather than merely a duplicate of the CSV.

The order of **every** gate on the write path SHALL be fixed and stated — an order that enumerates
only some of them is not a fixed order — since one of them can itself create files: **the mode gate
first, then the port-drift gate, then the credential check, and only then the store-policy write and
the appends**. The port-drift gate SHALL sit beside the mode gate and **ahead of** the credential
check, because the two share the same accept-and-discard behavior: a batch reaching a receiver whose
launch port no longer matches the configured one is therefore discarded rather than
credential-rejected, and the two outcomes cannot be conflated by an implementation that chose a
different order. A batch stopped by **any** of these gates SHALL leave the filesystem untouched — no
store directory, no `.gitignore`, no `.gitattributes` — because a foreign or unauthenticated batch
materializing this store's directory tree is the same pollution the credential exists to prevent,
merely in a quieter form. "Untouched" is scoped to what **that batch** does: files the store already
held — the `.gitignore` and the lockfile `start` itself wrote — SHALL remain byte-identical rather
than being absent, since a running receiver implies a completed `start`.

The receiver SHALL verify the **per-store ingestion credential** on every batch **that reaches the
write path** — that is, on every batch surviving **both** gates that run ahead of it, the mode gate
and the port-drift gate: when the mode is not `on`, or when the receiver's launch port is no longer
the configured one, the batch is accepted and discarded without ever reaching this check — before
writing anything, and SHALL reject a batch whose credential is absent or does not match its own store's,
writing no raw line, no CSV row, and no `_unattributed` record for it. A store with **no credential
file at all** — reachable by a manual `/ptp:telemetry start` in a store where `setup` has never been
confirmed — SHALL be treated as "no batch can match", so every batch is rejected; a missing credential
SHALL NOT be read as "no check configured, accept everything", which would silently reopen the
cross-repository pollution hole the credential exists to close. `/ptp:telemetry status` SHALL report
that state as an actionable verdict naming `setup`. This is what actually protects a
store from a second repository's spans: the lifecycle identity probe stops a *second sink* from
starting, but it cannot stop an already-configured exporter in another repository from posting to the
occupied port, and those spans would otherwise be indistinguishable from this store's own unattributed
traffic and would silently pollute it.

The credential SHALL have a complete persistence contract rather than being referred to abstractly.
It SHALL live in a store-metadata file at `<telemetry.root>/.ptp-telemetry-credential`, holding a
single opaque high-entropy token. It SHALL be **created once** — by the first `/ptp:telemetry setup`
that finds it absent — and **reused** by every later `setup`, so re-running `setup` does not invalidate
sessions already configured with it. It SHALL be transmitted as `OTEL_EXPORTER_OTLP_HEADERS` with the
single header `x-ptp-store-token=<token>`.

Its `.gitignore` protection SHALL be a **managed-line reconciliation, not a create-if-absent**, or the
"never committed" guarantee is false in the two commonest cases: a store created by slice 1 already has
a `.gitignore` without the credential rule and would never be upgraded, and `setup` can mint the
credential before any receiver batch has created a policy file at all. Therefore: `setup` SHALL ensure
`<telemetry.root>/.gitignore` contains the credential's ignore line **before** persisting the
credential, and every gated receiver write SHALL perform the same reconciliation. Reconciliation SHALL
add only the missing managed lines and SHALL preserve all other content in the file — it is not a
rewrite.

The credential and the lockfile's launch token SHALL be **separate values with separate lifetimes** —
the credential is minted at `setup` and outlives every process; the launch token is minted per start
and identifies one process. They SHALL be independently minted and unequal. Permitting one value to
serve both is incoherent, since a value minted at launch cannot already be present in an environment
applied at session start. Lifecycle identity SHALL use only the launch token; ingestion authentication
SHALL use only the persisted credential.

Where body parsing sits relative to those gates SHALL be stated, since the accept-and-discard gates
and the malformed-body rule prescribe opposite responses for the same request: the mode and port-drift
gates SHALL be evaluated **before the body is parsed at all**, so a batch either gate stops is
accepted and discarded whatever its body contains, and the malformed-body rejection below applies only
to a batch that passed both. Parsing a body the receiver has already decided to discard would be work
done for nothing, and answering a gated-off batch with a non-success status would push the exporter
into retrying a batch this store will never accept.

A malformed or truncated request body SHALL be rejected with a non-success status and logged to the
receiver's own log, and SHALL NOT terminate the listener. No failure of the receiver SHALL alter any
ptp command's terminal state, ordering, or exit behavior, and none SHALL alter its output beyond the
**one** non-blocking advisory line the reconciled fire-and-forget rule permits the lifecycle preflight
to emit. The exception SHALL be named here rather than the sentence being written as an absolute,
since a failed or slow auto-start is precisely a receiver failure and the advisory is precisely how it
surfaces.

#### Scenario: One span produces one NDJSON line and one CSV row

- **WHEN** a valid OTLP body containing one span is posted to the running receiver, carrying the
  store's matching `x-ptp-store-token` credential
- **THEN** exactly one line is appended to the day's raw NDJSON file and exactly one row is appended to
  `spans.csv`, both carrying the same field values

#### Scenario: Another repository's spans are rejected, not absorbed as unattributed

- **WHEN** a receiver is running for store A with `telemetry.mode=on` — the mode gate running first, so
  with the mode off the batch is discarded before the credential is reached and nothing is written
  either way — and a Claude Code session configured for store B posts a
  batch to the same port, carrying B's ingestion credential
- **THEN** A's receiver rejects the batch before writing anything — no raw line, no CSV row, no
  `_unattributed` record, and no directory or policy file created **by that batch**, every file store A
  already held (including the `.gitignore` and lockfile `start` itself wrote) staying byte-identical —
  because a conflict *report* at start time cannot stop an already-configured exporter from sending

#### Scenario: A log event produces a record too, not only spans

- **WHEN** a valid OTLP body containing one log record is posted to `POST /v1/logs`, carrying the
  store's matching `x-ptp-store-token` credential
- **THEN** exactly one NDJSON line and one CSV row are appended for it, carrying its own `span_kind`
  from the documented closed set, its `trace_id` / `span_id` / `parent_span_id` where the event supplies
  them and empty where it does not, its timestamp under the same ISO-8601 UTC rule, an empty
  `duration_ms` when the event has no duration, empty `tool_name` / `tool_class` when it is not a tool
  event, and the same ledger attribution a span would receive

#### Scenario: The receiver binds only to loopback

- **WHEN** the receiver starts
- **THEN** it listens on `127.0.0.1` only, and is not reachable from another host

#### Scenario: A malformed body does not kill the listener

- **WHEN** a truncated or non-parseable body is posted to a receiver whose `telemetry.mode` is `on`
  and whose launch port is still the configured one, so the batch reaches the parsing step at all
- **THEN** the receiver responds with a non-success status, logs the rejection, continues listening, and
  no ptp command is affected — whereas the same body arriving while either accept-and-discard gate is
  active is accepted and discarded unparsed, per the gate-ordering rule above

#### Scenario: A stranded old-port receiver cannot become a second writer

- **WHEN** a live receiver's lockfile is deleted, `telemetry.port` is changed, a manual
  `/ptp:telemetry start` brings a second receiver up on the new port, and the original receiver — still
  fed by an exporter aimed at the old endpoint — then receives a batch
- **THEN** the original receiver's port-drift gate discards that batch: it writes no raw line and no CSV
  row and does not rewrite the lockfile, so the store keeps exactly one writer, the lockfile keeps naming
  the receiver on the configured port, and `export` probes a stable port rather than one that alternates

#### Scenario: A listening receiver stops writing when the mode is switched off

- **WHEN** `telemetry.mode` is changed from `on` to `off` while the receiver is still listening, and a
  further batch arrives
- **THEN** the batch is accepted and discarded, no NDJSON line, CSV row, directory, or policy file is
  written, and the receiver keeps listening until it is explicitly stopped

#### Scenario: A store first created by the sink carries its git policy

- **WHEN** the receiver performs a gated write into a `<telemetry.root>` that has no
  `.gitignore` / `.gitattributes` — including a batch written *after* earlier batches, whose policy
  files were deleted in between
- **THEN** it recreates both files with the slice-1 contents plus the credential and lockfile ignore
  lines before appending, leaves an existing `.gitattributes` untouched, adds only the missing managed lines to an
  existing `.gitignore` while preserving its other content, and swallows any failure

### Requirement: Spans are attributed to ledger runs and never silently misattributed

Any cache the receiver keeps of the parsed ledger set SHALL be invalidated by changes to the **set's
membership**, not only by changes to ledger files already in it. The auto-start preamble runs before the
ledger open, so on the first command of a **new** epic the receiver can cache the ledger set before that
epic's `runs.ndjson` exists — and a watch over known files can never observe a file that was not in the
set, which would leave every span of that epic unattributed until an `export`. The receiver SHALL
therefore re-scan `<telemetry.root>/` for ledgers appearing or disappearing, and SHALL re-scan once
before committing any record to `_unattributed/`, an attribution miss being both the signal that the set
may be stale and the cheapest possible trigger for the check.

The receiver SHALL attribute each span by locating the run in `runs.ndjson` whose `session_id` matches
and whose window contains the span's start timestamp, copying that run's `epic`, `change_id`,
`command`, `phase`, `agent_role`, `agent_label`, `cli`, and `run_id` onto the record. A run with an open
line and no close line SHALL be treated as extending to the present, so spans arriving mid-run attribute
without waiting.

Grouping SHALL be applied to **every** record carrying a usable `trace_id`, not only to records whose
own timestamp falls inside more than one window. Triggering it on per-span ambiguity alone leaves the
never-split guarantee unenforceable in the case it most matters: a trace whose first span falls
unambiguously inside run A's window and whose second falls unambiguously inside run B's has no
ambiguous span at all, so an ambiguity-triggered rule would never fire and would attribute the two
halves to different runs — splitting exactly the trace the requirement says is never split. The
resolution is therefore always per **trace group**: the group's attribution is decided once, by the
containment rule below, and every record in it receives that decision.

Having grouped, the receiver SHALL attribute the whole
trace to one run rather than splitting it. The scope of "the whole trace" SHALL be stated, because a
trace can be split across OTLP batches and the receiver writes each batch as it arrives: **at ingest**
the grouping SHALL consider only the spans visible in the batch being processed, and the authoritative
whole-trace reconciliation SHALL be deferred to `export`, which is global by definition and therefore
reads every epic's raw store and every ledger at once — a partial view cannot reconcile a trace
correctly, which is one reason `export` takes no selector. A record whose ingest-time grouping is later
contradicted by spans that arrived in a subsequent batch SHALL be corrected by the next `export` rather
than by rewriting an already-appended row — which is the raw-authoritative, CSV-as-view framing applied
to attribution. The receiver SHALL NOT buffer spans waiting for a trace to complete, since that would
make the CSV stale mid-run.

The winning run SHALL be selected **deterministically**, so the same input always yields the same
attribution, and the candidate set SHALL be constructed before the tiebreak rather than after: the
candidates are the runs whose window contains **every** span in the grouping scope. When that set is
empty the whole trace SHALL go to `_unattributed/` with the **near-miss** `run_id`s recorded in `notes`,
rather than being split or assigned to a run that does not contain it.

Those recorded ids SHALL be defined rather than left to the phrase "the candidates", which in this
branch names a set that is empty by construction and would license an implementation to write an empty
list, or every run in the session, or a different list per span. The recorded set SHALL be **the runs
whose `session_id` matches and whose window contains at least one span in the group**, serialized in
**ascending lexicographic `run_id` order** so the value is deterministic and two `export` runs agree.
That is the set a human debugging the miss actually needs — the runs the trace straddled — and it is the
same definition at ingest and during `export`. Otherwise the candidate with the
latest `t_start` wins — the innermost fully-enclosing window — with the lexicographically smallest
`run_id` as the tiebreak. Selecting on the earliest span alone and only then checking containment would
invert the order and could pick a narrow window that holds the first span but not the rest, directly
contradicting the never-attribute-outside-the-window invariant below.

A record with **no usable `start_ts`** — which the schema expressly permits — SHALL be handled by a
stated rule rather than falling through the containment test, because no window contains a missing
timestamp and the candidate set is built from runs containing **every** span in the group. Left
unstated, one timestamp-less span would drag its entire trace into `_unattributed/`, silently
un-attributing spans that resolve perfectly well — the opposite of the degrade-don't-guess posture
this requirement is built on. Therefore: a record with no usable `start_ts` SHALL be **excluded from
the candidate-narrowing test** and SHALL inherit the attribution its trace group resolves to, so it
never constrains the group and never widens it. When **every** record in a group lacks a usable
`start_ts`, there is nothing to join on at all: the group SHALL go to `_unattributed/` with that
reason recorded in `notes`, never assigned to a run on the strength of its `session_id` alone. The
rule SHALL be identical at ingest and during `export`, so a re-derivation reproduces the same
placement.

A record whose `trace_id` is missing or empty — which `/v1/logs` events are permitted to be — SHALL
form its **own singleton group** and SHALL NOT be grouped with other trace-id-less records, since
treating the empty value as a shared key would fuse unrelated events into one artificial trace. Such a
singleton is resolved by the same containment rule applied to its single span.

When no window matches, the record SHALL be written under `<telemetry.root>/_unattributed/` and marked
in its `notes` field. The realistic causes SHALL be named rather than left implicit: a span from a
non-ptp prompt in the same session; a span that arrived before its run's **open** line was visible to
the receiver; and a ledger whose trailing line was torn or unreadable at the moment of the join. A run
that is merely still open is **not** such a cause — the open-window rule above already attributes it.

A span SHALL never be dropped, and a span **with a usable `start_ts`** SHALL never be attributed to a
run whose window does not contain it. The qualification is required rather than cosmetic: containment
is undefined for a record the schema permits to carry no timestamp, so an unqualified invariant would
forbid the timestamp-less inheritance rule above and leave those records with no lawful placement at
all. A timestamp-less record therefore takes its group's attribution — decided entirely by the spans
in that group that **do** have usable timestamps, every one of which the window must contain — and
when a group has no such span it goes to `_unattributed/`. No record is ever attributed to a run on
evidence weaker than a containing window somewhere in its group.

#### Scenario: A span inside a run window inherits the run's attribution

- **WHEN** a span's session and start timestamp fall inside a ledger run's window
- **THEN** the record carries that run's epic, change id, command, phase, agent role, agent label, CLI,
  and run id

#### Scenario: The first epic's first span is attributed, not stranded by a stale ledger cache

- **WHEN** the receiver is auto-started before the ledger open of a brand-new epic, so its cached ledger
  set does not contain that epic's `runs.ndjson`, and a span from that epic's first run arrives
- **THEN** the receiver notices the new ledger — by re-scanning the store for set-membership changes and,
  at the latest, by re-scanning on the attribution miss before committing the record — and attributes the
  span to its run, rather than writing it to `_unattributed/` and leaving it there until an `export`

#### Scenario: A span matching no run is captured, not dropped

- **WHEN** a span arrives whose session and timestamp match no ledger run — for example from a non-ptp
  prompt in the same session
- **THEN** it is written under `_unattributed/` with a note recording why, rather than being discarded
  or assigned to the nearest run

#### Scenario: A trace whose spans each match a different single run is not split

- **WHEN** two spans share a `trace_id`, the first falling unambiguously inside run A's window and the
  second unambiguously inside run B's, so no individual span is ambiguous
- **THEN** the trace is still resolved as one group rather than being attributed half to A and half to
  B — no run's window contains both, so the whole trace goes to `_unattributed/` with A and B recorded
  in `notes` as the near-miss runs, in ascending `run_id` order

#### Scenario: Ambiguity degrades to trace grouping rather than a guess

- **WHEN** a span's timestamp falls inside more than one run window
- **THEN** spans sharing its `trace_id` are attributed together to the innermost run window that
  contains **every** span in the group, the choice is reproducible across runs of the join, and the
  ambiguity is recorded in `notes`

#### Scenario: A span with no usable timestamp does not un-attribute its trace

- **WHEN** a trace's spans resolve unambiguously to one run window, but one of them was written with an
  empty `start_ts` under the missing-timestamp rule
- **THEN** the timestamp-less record is excluded from the candidate-narrowing test, the trace still
  resolves to that run, and the timestamp-less record inherits the group's attribution — while a group
  in which **every** record lacks a usable `start_ts` goes to `_unattributed/` with that reason in
  `notes` rather than being joined on `session_id` alone

#### Scenario: An event with no trace id is not fused with other trace-less events

- **WHEN** two unrelated `/v1/logs` events arrive, neither carrying a `trace_id`
- **THEN** each forms its own singleton group and is attributed independently, rather than both being
  grouped under the empty trace id and attributed as one unit

#### Scenario: A trace no single run contains is not split

- **WHEN** the spans sharing one `trace_id` span more than one run window, so no candidate run's window
  contains all of them
- **THEN** the whole trace is written under `_unattributed/` with the near-miss run ids in `notes` — the
  same-session runs containing at least one span of the group, in ascending `run_id` order —
  rather than being split across runs or assigned to a run that does not contain every span

### Requirement: The span CSV has a fixed 26-column schema

`spans.csv` SHALL carry exactly these columns, in this order: `schema_version`, `epic`, `change_id`,
`command`, `phase`, `agent_role`, `agent_label`, `cli`, `run_id`, `session_id`, `trace_id`, `span_id`,
`parent_span_id`, `span_kind`, `tool_name`, `tool_class`, `model`, `start_ts`, `end_ts`, `duration_ms`,
`success`, `error`, `input_tokens`, `output_tokens`, `cost_usd`, `notes`.

`schema_version` SHALL be an integer bumped on any breaking column change. `span_kind` SHALL identify
whether the row is an LLM call, a tool call, an interaction, or an event. `trace_id`, `span_id`, and
`parent_span_id` SHALL be populated so that a later change can reconstruct a critical path.
`input_tokens`, `output_tokens`, and `cost_usd` SHALL be populated for LLM rows and empty otherwise.
Timestamps SHALL be ISO-8601 UTC with milliseconds and `duration_ms` SHALL be an integer **when
populated** — it is empty, never a fabricated zero, for a record with no usable duration (see the
missing-timestamp rule below).

The value encodings SHALL be fixed rather than left to the implementer, because a reader that guesses
them silently mis-aggregates: `schema_version` SHALL start at `1`; `success` SHALL be the literal
`true` or `false`, and empty only when the source span carries no status; `error` SHALL be the source
error message with CR and LF stripped, empty when there is none; `span_kind` SHALL come from a closed
set enumerated in the skill alongside the OTel span names that map onto it, with an unrecognized span
name mapping to `other` and its raw name preserved in the raw NDJSON record rather than the span being
dropped; and a span missing a usable start or end timestamp SHALL be written with the timestamp fields
empty, `duration_ms` empty, and the reason in `notes` — never with a fabricated or zero time.

Which OTel attribute supplies each column SHALL be recorded as a single source-to-column mapping table
in the skill once the spike has observed the real span shapes, and both the receiver and `export`
SHALL consume that one table.

The column set SHALL be additive-only within a `schema_version`, and the CSV hygiene rules established
for `runs.csv` — RFC-4180 quoting, UTF-8 with byte-order mark, CRLF line endings — SHALL apply
unchanged.

`spans.csv` SHALL also inherit `runs.csv`'s **atomic header initialization** rather than merely
"writing the header at file creation": an exclusive-create is not sufficient, because it leaves a
window in which another writer observes a created-but-empty file and appends a data row ahead of the
BOM and header, producing a CSV whose first physical line is data. The creating writer SHALL therefore
write the BOM and header row into a uniquely named temporary file in the same directory and move it
into place with a **create-only** (no-clobber) rename, so `spans.csv` never exists headerless; a writer
that loses the rename SHALL discard its temporary file and append its data row to the now-complete
file, and a reader SHALL tolerate a stray duplicate header by skipping it.

#### Scenario: LLM and tool time are separable

- **WHEN** `spans.csv` is grouped by `span_kind`
- **THEN** time spent in LLM calls and time spent in tool execution are separately summable, with no
  row counted in both

#### Scenario: Token and cost columns are LLM-only

- **WHEN** a tool span row is read
- **THEN** its `input_tokens`, `output_tokens`, and `cost_usd` fields are empty rather than zero

### Requirement: tool_class makes search distinguishable from builds and tests

The receiver SHALL derive a `tool_class` bucket for every tool row from a single documented mapping
table, whose buckets SHALL be `search`, `read`, `write`, `build_test`, `git`, `agent`, and `other`.
`Grep` and `Glob` SHALL map to `search`; `Read` to `read`; write-capable file tools to `write`; `Bash`
commands matching a documented build/test pattern to `build_test`; `Bash` commands beginning with `git`
to `git`; **`Bash` commands matching a documented search pattern — `rg`, `grep`, `find`, `ls`, and the
like — to `search`**, because agents routinely search through `Bash` rather than through `Grep`/`Glob`
and routing that time to `other` would understate exactly the bucket this column exists to measure;
agent- and workflow-spawning tools to `agent`; everything else to `other`.

The `Bash` sub-rules SHALL be **ordered and the order documented**, since one command can match more
than one pattern (`git grep`, `npm test -- --grep`): `git` first, then `build_test`, then `search`,
then `other`. A single documented order is what makes the bucket reproducible across the receiver and
every later `export`.

The derivation SHALL be documented as heuristic, and the raw `tool_name` together with the Bash command
prefix SHALL be preserved in the **raw NDJSON record** — not merely in the CSV projection, which has no
column for the command prefix — so that a misclassification is re-derivable by a later `export` rather
than permanent.

The mapping table SHALL be defined in exactly one file, and what that means for an executable receiver
SHALL be stated rather than left as an impossible instruction: a process cannot read its rules out of a
Markdown skill at runtime, so the skill SHALL be the **normative** definition and the receiver SHALL
carry **exactly one executable implementation** of it. What is forbidden is a **second** statement of
the rules, not their expression in code. `export` SHALL therefore invoke that same implementation rather
than reimplementing the table, which is what guarantees a reclassification produces the buckets the
receiver would have produced, and no other prompt contract SHALL restate the rules. "Exactly one file"
SHALL be scoped to the **shipped plugin surface** — the skills, commands, workflows, scripts, and
README that an agent or a process acts on — and SHALL NOT be read as forbidding the OpenSpec
specification and planning artifacts from stating the rules they exist to mandate, which would make
the single-source check unsatisfiable by construction. Changing the skill's
table and changing the executable implementation SHALL be treated as a single change. The same
single-source rule SHALL govern the OTel-attribute→column mapping table.

#### Scenario: Build and test time is separable from repo search

- **WHEN** `spans.csv` tool rows are grouped by `tool_class`
- **THEN** time spent in builds and tests is separable from time spent in repository search, even though
  both arrive as the same `Bash` tool name

#### Scenario: A misclassification is repairable

- **WHEN** the mapping table is corrected and `export` is run
- **THEN** every existing row is reclassified from the preserved raw tool name and command prefix,
  without any span being re-collected and without any raw line being rewritten

### Requirement: The raw store is append-only, immutable, and written only by the receiver

The raw NDJSON store SHALL be authoritative and the CSV SHALL be a materialized view of it. The
receiver SHALL be the **only** writer of `<telemetry.root>/<epic>/raw/` and
`<telemetry.root>/_unattributed/raw/`, and it SHALL only ever **append**. No entry already written
SHALL be modified, rewritten, moved between directories, or deleted by any command in this change, and
no command — `/ptp:telemetry export` explicitly included — SHALL append a re-derived copy of a stored
record, a supersession marker, or any other second representation of a record already in the store.

Because the writer therefore never writes a second entry about a record it has already stored, no record
identity, deduplication, supersession, or append-order tiebreak rule is required, and none SHALL be introduced: the artifacts of this change SHALL
NOT define a minted `record_id`, a supersession marker entry kind, or a last-entry-wins resolution rule.
This is also what makes "an unchanged store" an unconditional fact for the determinism requirement
below, rather than a property a regeneration has to be careful not to disturb.

"One entry per record" SHALL be understood as a rule binding the **writer**, not as an exactly-once
delivery guarantee, and the distinction SHALL be stated rather than left to be discovered. OTLP delivery
is **at-least-once** — an exporter retries a batch whose response was lost or unsuccessful — so the same
span MAY arrive more than once, and the receiver SHALL append it each time rather than performing any
deduplication. `export` SHALL likewise preserve the **multiplicity** of such duplicates — never
collapsing two entries into one row — while re-deriving each independently like any other record; it
SHALL NOT be described as reproducing them verbatim, since re-resolved attribution and a re-derived
`tool_class` can legitimately change the projected row. "Verbatim" applies only to the raw lines, which
`export` never writes. The two entries SHALL NOT be assumed byte-identical — the retry is ingested later, so it
may land in a different UTC day's raw file and may carry different attribution and `notes` because the
ledger has advanced. Determinism is nonetheless unaffected, for a reason independent of the copies
matching: determinism is a property of exporting the **same store** twice, and the total ordering below
orders non-identical rows as stably as identical ones.

What this store therefore offers a consumer SHALL be recorded as a **compatibility note rather than as a
requirement on any consumer**, since this change ships none and the reporting layer is out of its scope:
each record carries the **source-supplied** `trace_id` and `span_id`, which are sufficient to collapse
retry duplicates wherever **both** values are non-empty. The limit SHALL be stated with the capability:
`/v1/logs` events are permitted to carry neither identifier, collapsing records on an empty pair would
fuse unrelated events, and duplicate id-less events are therefore **not reliably deduplicable from what
this store records** — an accepted limit, since resolving it would require the minted record identity
this requirement forbids. Because those identifiers come from the emitter, a later consumer relying on
them SHALL NOT be read as reintroducing a minted `record_id`, a supersession marker, or an ingest-time
or `export`-time deduplication pass, all of which remain forbidden here.

#### Scenario: export leaves the authoritative store byte-identical

- **WHEN** `/ptp:telemetry export` runs against a store
- **THEN** every file under every `raw/` directory is byte-identical afterwards, and no file was added
  to or removed from any `raw/` directory

#### Scenario: A retried batch is appended again rather than deduplicated

- **WHEN** an exporter re-sends a batch the receiver has already written, because the response to the
  first attempt was lost
- **THEN** the records are appended a second time — not necessarily byte-identically, since the retry is
  ingested later — `export` emits a row for each rather than collapsing them, re-deriving both
  independently, two `export` runs over that store remain
  byte-identical to each other, and no deduplication, supersession, or record-identity mechanism is
  introduced anywhere; a consumer that must not double-count uses the source-supplied
  `(trace_id, span_id)` pair the store records for it where both values are non-empty — a capability this
  change exposes rather than a behavior it requires of anything — duplicate events carrying neither being
  a documented, accepted limit

### Requirement: export re-derives every span CSV deterministically from the raw store

ptp SHALL provide `/ptp:telemetry export`. It SHALL accept **no flag and no selector**: every
invocation is a **global re-derivation**. Its inputs are every epic's `raw/*.ndjson`,
`<telemetry.root>/_unattributed/raw/`, every epic's `runs.ndjson`, **and
`<telemetry.root>/_unattributed/runs.ndjson`** — slice 1 writes runs with no resolvable epic there, and
omitting that ledger would strip `command`, `phase`, `agent_label`, and `run_id` from spans that could
otherwise have been joined to a real run window. Its outputs are **every** epic's `spans.csv` together
with `_unattributed/spans.csv`, each rewritten in full.

`export` SHALL **re-resolve** attribution against the now-complete ledgers and SHALL **re-derive**
`tool_class` from the preserved raw values, so that a late ledger close, a whole-trace reconciliation, a
mapping-table correction, or a schema change is picked up. There SHALL be no second form that preserves
stored attribution instead: the attribution stored in an eagerly written CSV row is the ingest-time
view, and reconciling it is the whole purpose of the command.

`export` SHALL be global for a reason that is a real impossibility rather than a simplification:
re-derivation rewrites the **shared** `_unattributed/spans.csv`, and a correct rewrite of a shared file
requires reading every epic's raw store and every ledger. A scoped re-derivation would omit records
whose prior placement there came from an excluded epic and would reintroduce records that an unread
excluded ledger would have resolved, both violating the complete-partition guarantee below.

The regeneration SHALL be a **complete partition of every input record after re-derivation, judged by
where the record now resolves and not by which raw directory it came from**: a record resolving to an
epic goes to that epic's `spans.csv` — **including one read from `_unattributed/raw/`** — and every
record that resolves nowhere goes to `_unattributed/spans.csv` — **including one read from an epic's own
`raw/`** whose reconciliation now attributes it to no run. Because `export` reads everything, the
partition is globally correct and no record can fall out of both outputs.

Re-attribution SHALL be a **CSV-level outcome only**: the record's raw line stays exactly where it was
written and is never duplicated, and only the CSV placement changes.

The regeneration SHALL be deterministic: run twice against an unchanged store it SHALL produce
byte-identical output, which requires a fixed row ordering rather than filesystem enumeration order.

The ordering SHALL be **total**, because a partial one silently breaks byte-identity: `start_ts` is
permitted to be empty (a span with no usable timestamp), and two records can share both `start_ts` and
`span_id`. The sort SHALL therefore be `start_ts`, then `span_id`, then `trace_id`, and finally the
lexicographically compared serialized row, with empty values ordering before non-empty ones under a
single comparison rule.

`export` SHALL require the receiver to be **stopped**, and this SHALL be checked before anything is
read or written: `export` SHALL run the lifecycle identity probe for this store, and when a live
receiver for this store answers it SHALL refuse — non-fatally, writing no `spans.csv` and no
temporary file, and **without stopping the receiver itself** — with a single message naming
`/ptp:telemetry stop` and stating that the receiver may be started again afterwards or will auto-start
on the next epic command. On the collector branch the continuously running flatten process is that
branch's single CSV writer, and `export` SHALL refuse identically while it is running.

The match rule this refusal uses SHALL be **looser than `start`'s and SHALL be stated**, because with no
CSV-writer lock the probe is the only thing separating `export`'s replace-rename from a live appender.
`start` requires a full identity match including the launch token, which presupposes an intact lockfile;
`export` SHALL NOT require the token, because the case that actually loses rows is a live receiver for
**this store** whose lockfile has been deleted — the token comparison then cannot succeed, and a
token-strict rule would let `export` proceed and overwrite rows the receiver appends after the read.
`export` SHALL therefore refuse whenever the listener identifies itself as a **ptp receiver whose
reported `telemetry.root` is this store's**, regardless of whether a lockfile exists, whether its token
matches, and — on the collector branch — whatever its `healthy` verdict.

**Which ports `export` probes SHALL be stated, not left to the phrase "the identity probe".** Both the
initial check and the post-staging pre-rename check SHALL probe the configured `telemetry.port` **and,
when the store's lockfile records a different port, that recorded port as well**. Probing only the
configured port would satisfy a loosely-read "run the identity probe" while racing exactly the writer
the write-path lockfile self-heal exists to expose: a receiver still fed by an unchanged exporter
endpoint after `telemetry.port` was changed re-creates its lockfile on its next batch, naming its real
port — which is of no use to `export` unless `export` actually reads it. A port served by a process that is not a ptp receiver, or by a ptp receiver reporting a
different `telemetry.root`, is not a writer of these files and SHALL NOT block `export`. The residual
limit SHALL be recorded rather than claimed away: a receiver for this store listening on a port other
than the configured one **and** having no lockfile is undiscoverable to the lifecycle rules, and is
equally undiscoverable to `export`.

The recovery sequence SHALL be documented with its precondition rather than as an unconditional path:
because the auto-start preamble brings the receiver back up on the next command that routes through
`ptp-run-at-model`, a `/ptp:telemetry stop` followed by any such command and only then `export` is
refused again. The documented order SHALL therefore be `stop` then `export` with no such command in
between, with `telemetry.mode=off` named as the way to guarantee it when that cannot be assured.

The trade SHALL be recorded rather than left as an unexplained restriction: `export` is a
repair-and-reconcile operation — rare, user-initiated, and never reached from a pipeline command — so
requiring a stopped receiver costs one command and removes the need for any live-rewrite coordination
protocol at all. There SHALL therefore be no CSV-writer lock, no regeneration control request on the
loopback endpoint (which keeps only its identity/health role), no snapshot-versus-live-append ordering
rule, and no monotonic-visibility invariant. A `spans.csv` corrupted or lost mid-run remains
recoverable: `/ptp:telemetry stop`, `export`, then restart the receiver or let the next epic command
auto-start it.

The refusal check SHALL be described as a **check at an instant, not an exclusion held for the run**,
and the residual window SHALL be stated rather than implied to be closed. Nothing prevents a receiver
from being auto-started by a concurrent session, or an already-live one on another port from receiving
its first batch, *after* `export` has probed and begun reading. Two things bound this, and both SHALL
be specified. First, `export` SHALL stage **every** regenerated CSV to its temporary file first, then
re-run the identity probe **once, after all staging is complete and before the first replace-rename**,
and only then perform the renames. When that probe finds a receiver for this store, `export` SHALL abort
— deleting all its temporary files, leaving every existing `spans.csv` untouched, and emitting the same
message naming `/ptp:telemetry stop`. The single-probe-then-rename-all ordering is required rather than
incidental: a probe repeated before *each* rename could only detect a receiver after earlier outputs had
already been replaced, which would make the promise to leave **every** `spans.csv` untouched impossible
to keep for a multi-file export. This converts most of the window into a clean refusal rather than a
silent race. Second, the consequence of the remaining window SHALL be recorded honestly: a receiver appending
between the final probe and the rename has its rows discarded from `spans.csv` by the replacement, but
**no telemetry is lost**, because the receiver appends to `raw/` in the same write path and `export`
never writes there — so the CSV is merely missing rows it regains on the next `export`.

The scope of the regeneration SHALL be stated precisely as a consequence: the complete-partition
guarantee is over **the raw records `export` observed while staging**, not over records that reach the
store afterwards. A receiver that starts, appends, and stops entirely **between** the two probes is
therefore invisible to both — the final probe sees nothing and `export` proceeds — and its records are
absent from the regenerated CSV even though nothing appears to have gone wrong. This SHALL be recorded
rather than described away, and it costs the same bounded thing as the rename window: the records are
in `raw/`, which `export` never writes, so the next `export` includes them. No telemetry is lost in
either case; the CSV is a view that can lag its source, which is what "materialized view" has meant
throughout.

That residual is deliberately **not** closed with a store-scoped writer lock held across the export.
Such a lock is precisely the coordination protocol this change removed, and it would be bought at a
disproportionate price: it exists to protect a **regenerable materialized view** whose authoritative
source is untouched by the operation. A losable-and-recomputable CSV does not justify reintroducing
cross-process mutual exclusion, a lock file that can itself be stale, and a new class of failure in
which a crashed `export` leaves the receiver blocked.

Even with the receiver stopped, the regeneration SHALL NOT rewrite `spans.csv` in place: it SHALL write
each complete regenerated CSV to a uniquely named temporary file **in the same directory** and then
replace `spans.csv` with it in a single replace-if-exists rename, so a crash mid-write leaves the
previous complete file rather than a truncated one, and a reader that opens the file at any moment sees
a complete file.

The read SHALL tolerate a torn line, since a receiver may have been killed between an entry's two
halves: an incomplete or unparseable **trailing** line SHALL be skipped, and a malformed **interior**
line SHALL be skipped and counted, never aborting the run. This mirrors the torn-trailing-line tolerance
slice 1 already requires of ledger readers.

The consequence SHALL be stated honestly rather than as "left for the next export, so nothing is lost":
because the raw store is append-only and immutable, **no process ever completes or repairs a torn
entry**, so a later `export` cannot recover it either. A torn entry SHALL therefore be recorded as
**unrecoverable telemetry loss** — bounded to the single record in flight when the receiver died. To
stop that loss propagating, a receiver appending to an existing raw file SHALL ensure its append begins
on a fresh line, emitting a leading newline when the file does not already end with one; otherwise the
next good record would be concatenated onto the torn fragment and lost as well, turning the loss of one
record into the loss of two.

#### Scenario: Exporting twice is byte-identical

- **WHEN** `/ptp:telemetry export` is run twice, with the receiver stopped and no new spans in between
- **THEN** the two generated sets of CSV files are byte-identical, and no qualification about the store
  having been modified by the first run is needed, because `export` writes nothing into `raw/`

#### Scenario: export refuses while the receiver is live

- **WHEN** `/ptp:telemetry export` is invoked while a receiver for this store is listening
- **THEN** it refuses with a single message naming `/ptp:telemetry stop`, writes no `spans.csv` and no
  temporary file, does not stop the receiver itself, and states that the receiver can be restarted
  afterwards or will auto-start on the next epic command

#### Scenario: A live receiver with a deleted lockfile still blocks export

- **WHEN** a receiver for this store is listening and its lockfile has been deleted, so no launch token
  is available to match, and `/ptp:telemetry export` is invoked
- **THEN** `export` still refuses — the listener reporting this store's `telemetry.root` being
  sufficient — rather than proceeding and overwriting rows the receiver appends after the read

#### Scenario: A listener that is not this store's receiver does not block export

- **WHEN** the configured port is held by an unrelated process, or by a ptp receiver reporting a
  different `telemetry.root`, and `/ptp:telemetry export` is invoked
- **THEN** `export` proceeds normally, because neither listener writes this store's `spans.csv`

#### Scenario: A receiver appearing mid-export aborts it rather than racing it

- **WHEN** no receiver is live when `/ptp:telemetry export` begins, but one is auto-started by another
  session while `export` is reading, and is live when `export` reaches its replace-rename
- **THEN** the single post-staging, pre-rename identity probe finds it, `export` aborts before renaming
  anything, deletes all its temporary files, leaves
  every existing `spans.csv` unmodified, and reports the same `/ptp:telemetry stop` message — and in the
  narrower case where the receiver appends between that final probe and the rename, the discarded rows
  remain in `raw/` and reappear on the next `export`, so no telemetry is lost

#### Scenario: Late-arriving attribution is resolved on export

- **WHEN** a span was written to `_unattributed/` because it arrived before its run's open line was
  visible to the receiver, and that run is now present and closed in the ledger
- **THEN** `export` attributes that span to the run, writes it into that run's epic `spans.csv`, leaves
  its raw line exactly where it was written, and it no longer appears in `_unattributed/spans.csv`

#### Scenario: A row that reconciliation un-attributes is not dropped

- **WHEN** `export` runs and whole-trace reconciliation determines that a record previously written into
  an epic's `spans.csv` now matches no run window
- **THEN** that record appears in `_unattributed/spans.csv` and is absent from the epic's `spans.csv`,
  its raw line staying where it was originally written — the regeneration being a complete partition of
  the input set, so no record can fall out of both outputs

#### Scenario: A corrupted CSV is recoverable

- **WHEN** `spans.csv` is deleted or damaged while the raw store is intact
- **THEN** stopping the receiver and running `export` fully reconstructs it

### Requirement: A confirm-first setup command is the single exception to the never-write-a-setting rule

ptp SHALL provide `/ptp:telemetry setup`, the only ptp step permitted to write a Claude Code setting.
It SHALL render the exact `settings.local.json` `env` block it proposes as a diff, and SHALL write only after
explicit user confirmation.

The **target file SHALL be named, not left to inference**: `setup` writes the **local** project
settings file `<repo>/.claude/settings.local.json`. Two properties pick that file and both are
required. It is **per-repository**, because the telemetry store is per-repository and a user-global
write would enable emission for every repository the user opens — so `setup` SHALL NOT write
`~/.claude/settings.json`. It is also the **untracked** project layer, which the shared
`<repo>/.claude/settings.json` is not: the block carries the per-store ingestion credential, and
writing a secret into the file a team commits would contradict this change's own "the credential is
never committed" guarantee the moment the settings file was staged. `setup` SHALL therefore NOT write
`<repo>/.claude/settings.json` either, and SHALL apply the same managed-line reconciliation used for
the store's policy file to ensure `.claude/settings.local.json` is git-ignored before the block is
written. Ignoring a path does **not** untrack a file git already tracks, so the guarantee SHALL be
completed at the other end: when `.claude/settings.local.json` is already tracked, `setup` SHALL refuse
— non-fatally, writing nothing — and SHALL say that the file must be untracked before a credential can
be written into it. Writing the secret into a tracked file and calling it ignored would be a false
guarantee, which is worse than refusing. When a higher-precedence layer already defines any of the keys below, `setup` SHALL say so in
the diff rather than silently writing a value that layer will override.

The block's keys and values SHALL be enumerated exactly — `CLAUDE_CODE_ENABLE_TELEMETRY` = `"1"`;
`OTEL_EXPORTER_OTLP_PROTOCOL` = `"http/json"` (or the protocol the spike selected);
`OTEL_EXPORTER_OTLP_ENDPOINT` = `"http://127.0.0.1:<resolved telemetry.port>"`;
`OTEL_BSP_SCHEDULE_DELAY` = `"5000"`, so that the tail of a short run is not discarded by the default
batch delay; `OTEL_EXPORTER_OTLP_HEADERS` carrying a **stable per-store ingestion credential**
minted at `setup` time and recorded alongside the store, which the receiver checks on every batch (see
below); and `OTEL_LOGS_EXPORTER` = `"otlp"` plus `OTEL_TRACES_EXPORTER` = `"otlp"` — without an
explicit exporter selection `CLAUDE_CODE_ENABLE_TELEMETRY=1` alone enables collection but emits
nothing (`OTEL_METRICS_EXPORTER` is deliberately left unset). Seven keys, not five — the two exporter
keys are selection, not enablement, and do not join the four-key auto-start preamble gate below, which
stays exactly four. Merge semantics SHALL be stated: `setup` SHALL replace only these seven keys inside `env`,
SHALL leave every other `env` key and every key outside `env` untouched, and when one of these keys is
already present with a different value SHALL show the old and new values in the diff and change it only
on confirmation. A later `telemetry.port` change SHALL be handled by re-running `setup`, whose diff
then shows only the endpoint line — the artifacts SHALL NOT imply the endpoint tracks the port
automatically.

The write SHALL preserve every other key in the file and SHALL refuse, without overwriting, a file that
does not parse as JSON or whose root is not an object, mirroring `/ptp:config`'s writer posture.

The confirm-first rule SHALL cover the **credential and the policy file too**, not only
`settings.local.json` — otherwise "writes nothing without confirmation" would be false the moment `setup`
needed a credential to render its diff. An absent credential SHALL therefore be generated
**provisionally in memory** for the diff and persisted only **after** confirmation. **Both** `.gitignore`
reconciliations SHALL likewise happen after confirmation and before the file each protects is written —
the store's `<telemetry.root>/.gitignore` before the credential is persisted, and the **repository-level
`.gitignore`** covering `.claude/settings.local.json` before that settings file is written, so neither
secret is ever briefly tracked. Both SHALL be shown in the rendered diff, since `setup` writes nothing
the user has not seen. Declining SHALL leave all four targets — `settings.local.json`, the credential
file, `<telemetry.root>/.gitignore`, and the repository-level `.gitignore` — each either still absent
or byte-identical.

On a confirmed write `setup` SHALL state that the `env` block takes effect at process start, so the
session that ran it must be restarted before any span is emitted. This is the same condition the
auto-start preamble detects from the live process environment, and stating it at the write is what stops
a user reading the resulting empty `spans.csv` as a failure.

`setup` SHALL remain manual and interactive: no automatic path SHALL invoke it, explicitly including the
telemetry auto-start preamble, which verifies the environment read-only and advises rather than writing
it. Automating the *start* of the receiver SHALL NOT be read as permission to automate `setup`; the two
are distinguished by what they write — `setup` writes a Claude Code setting, while `start` writes no
setting at all: only its own pidfile and the store's managed `.gitignore` lines, both of which live
inside the telemetry store.

Everywhere else, ptp SHALL continue to declare, verify read-only, and advise without ever auto-enabling
a setting. No other command SHALL write this block, and no command SHALL write it without confirmation.

#### Scenario: Nothing is written without confirmation

- **WHEN** `/ptp:telemetry setup` runs and the user does not confirm
- **THEN** `<repo>/.claude/settings.local.json`, `<telemetry.root>/.ptp-telemetry-credential`,
  `<telemetry.root>/.gitignore`, and the repository-level `.gitignore` are each still absent or
  byte-identical — the provisionally generated credential having never been persisted — and the command
  reports that nothing was written

#### Scenario: An existing store's policy file is upgraded, not left stale

- **WHEN** `setup` is confirmed in a store whose `.gitignore` was written by slice 1 and therefore has
  no credential rule, and separately in a store with no policy file at all
- **THEN** in both cases the credential's ignore line is present before the credential is persisted,
  every pre-existing line in the file is preserved, and the credential is never left tracked

#### Scenario: Other settings survive the write

- **WHEN** the user confirms and the block is written
- **THEN** every pre-existing key in `settings.local.json`, inside and outside the `env` block, is preserved
  except the five managed telemetry keys, whose old-to-new replacements match exactly what the rendered
  diff showed before the confirmation

#### Scenario: The rule holds everywhere else

- **WHEN** any ptp step other than `/ptp:telemetry setup` encounters a missing telemetry environment
- **THEN** it advises without writing, exactly as the fast-mode posture requires, and no setting is
  enabled automatically

### Requirement: The sink lifecycle is idempotent and manually controllable

ptp SHALL provide `/ptp:telemetry start` and `/ptp:telemetry stop`. `start` SHALL launch the receiver in
the background and write the lockfile `<telemetry.root>/.ptp-otel-sink.pid` — the path SHALL be stated
rather than implied, and it lives in the store root so it moves with a customized `telemetry.root` —
recording the process id, the port, the start time, whether the start was `manual` or `auto`, an
unguessable token minted at launch, the resolved repository root and `telemetry.root` the receiver
was started with, and the **OS-reported process start time** (together with the executable path where
obtainable), which is what allows a recorded pid to be distinguished from a later process that reused
it.

`start` SHALL perform the store's managed `.gitignore` reconciliation **before** it creates the
lockfile, using the same add-missing-managed-lines-and-preserve-everything-else policy the receiver's
store-policy write uses. Leaving that reconciliation to `setup` and to the receiver's gated batch write
is not sufficient, because the manual-start-without-`setup` path this change explicitly supports reaches
neither: with no credential file every batch is rejected before the store-policy write is reached, so a
store could hold a `.ptp-otel-sink.pid` carrying a pid, launch token, and absolute paths with nothing
ever having ignored it. A lifecycle file that only `start` creates SHALL be protected by `start`.

Before probing the configured port, `start` SHALL apply the **port-migration check**: when the store's
existing lockfile names a **live, identity-matching** receiver listening on a **different** port,
`start` SHALL start nothing, SHALL NOT overwrite that lockfile, and SHALL report that the existing
receiver must be stopped before the port change takes effect. This check belongs to `start` itself, not
to the auto-start preamble, so a manual `/ptp:telemetry start` after a `telemetry.port` change is
protected identically — otherwise the newly configured port would probe free, a second receiver would
be launched for one store, and the only record of the first would be overwritten.

`start` SHALL then be idempotent by probing the port, and the probe SHALL establish **identity, not
merely occupancy**. A served port SHALL be treated as "already up" only when a loopback health response
identifies the listener as a ptp sink whose token matches the lockfile and whose resolved repository
root and `telemetry.root` match the current invocation's. When the port is served by something that is
not a matching ptp sink — an unrelated process, or a ptp sink started for a different repository or a
different store root — `start` SHALL NOT treat it as its own and SHALL NOT start a second listener on
that port; it SHALL report the conflict non-fatally and name `telemetry.port` as the remedy. Without
this check a second repository would silently deliver its spans into the first repository's store.

The idempotence rule SHALL hold identically whether `start` was typed by the user or reached through
the auto-start preamble, so no sequence of ptp commands can produce a second listener **while the
store's lockfile is intact**. That qualification SHALL be stated rather than the guarantee being
written as an absolute, because one state defeats it and this change deliberately specifies that
state's behavior: with the lockfile **deleted** and `telemetry.port` then changed, the newly
configured port probes free and a manual `start` does bring up a second listener. What remains
unconditional is the single-**writer** guarantee — the port-drift gate above means only the receiver
on the currently configured port may write, so the store has exactly one writer even while it
momentarily has two listeners.

Two lockfile states SHALL be distinguished, because conflating them is contradictory. A **stale**
lockfile — its recorded process not live, and its recorded port unserved — SHALL be treated as absent
and replaced, so a crashed receiver never permanently blocks a restart. A lockfile whose recorded port
is served by a **live but non-matching** listener SHALL NOT be replaced: replacing it would discard the
only record of whatever is running while that listener still holds the port. That state SHALL be
reported as a conflict requiring explicit resolution, and nothing SHALL be started. A bind failure
SHALL be reported rather than retried silently.

The receiver SHALL **self-heal a missing lockfile**, and this SHALL be stated as a lifecycle obligation
rather than left to chance, because without it a deleted lockfile is an unrecoverable state: `export`
refuses (it detects the live receiver by reported `telemetry.root` alone), while `stop` — which verifies
against the lockfile's recorded pid, port, and token — finds no lockfile, reads the state as
already-stopped, and terminates nothing. The user would be left unable to export and unable to stop the
receiver through ptp at all. Therefore, before answering its identity/health endpoint, the receiver SHALL
verify that its lockfile still exists and still describes it, and SHALL atomically rewrite it from its
own in-memory launch state — the same pid, port, start time, `started_by`, launch token, repository
root, `telemetry.root`, **and the OS-reported process start time and executable path** it was started
with — when it is absent or no longer matches. The rebuilt lockfile SHALL carry **every** field the
original carried, the process-identity fields emphatically included: omitting them would leave a healed
lockfile that no longer supports the process-identity comparison the cached-listener validation depends
on, silently turning the pid-reuse guard back into a bare pid check. The receiver SHALL retain those
values from its own launch, or re-obtain them for itself, so a repair never degrades the file. This mirrors
the store-policy write's "a file deleted mid-epic comes back on the next write" posture and restores the
full identity match that `stop` and `start` depend on.

Because the heal fires on a **mismatched** lockfile as well as an absent one, every lifecycle caller
SHALL **re-read the lockfile after any probe that may have triggered it**, and SHALL perform its
token, pid, port, and path verification against the **reloaded** contents rather than against what it
read before probing. Verifying against the pre-probe copy would defeat the heal precisely when it
worked: `start` would compare the response to a stale token, conclude the listener is foreign, and
launch a second receiver for the store on a newly configured port, while `stop` would reject a receiver
whose lockfile had just been repaired. The reload SHALL precede the decision to start, to stop, or to
report a conflict. `export`'s looser match rule remains in force as
the safety net covering the window before the self-heal runs.

The self-heal SHALL ALSO be performed **before every gated batch the receiver writes**, exactly as the
store-policy write is, and not only when the identity endpoint is probed. This is what bounds the
residual "listening on a non-configured port with no lockfile" limit to a state that cannot corrupt
anything: a receiver in that state which is **actively writing** restores its own lockfile within one
batch, so the lockfile again names its real port and `export`'s lockfile-driven check finds it; and a
receiver in that state which is **not** writing is not a writer of `spans.csv`, so `export` proceeding
past it races with nothing. Without this the limit would be a genuine hole — a receiver still fed by an
unchanged exporter endpoint after `telemetry.port` was changed would keep appending while `export`
probed only the new port, found it free, and rewrote the CSVs underneath it, which is precisely the
live-writer race this change's design exists to eliminate.

`stop` SHALL terminate **only** a verified match: it SHALL confirm that the recorded pid is live, that
the listener on the recorded port answers the health probe, and that the token matches, before
terminating. When any of those fail it SHALL report the lockfile as stale or mismatched and remove
nothing automatically — pids are reused, and killing a stranger's process is a worse failure than
leaving a stale file. On a verified match it SHALL terminate the process and remove the lockfile, and
it SHALL tolerate an already-stopped receiver.

`stop` SHALL NOT read an **absent** lockfile as proof that no receiver is running, because the self-heal
above is triggered by the identity probe and a `stop` that never probes would never trigger it — leaving
the deleted-lockfile state exactly as unrecoverable as before, with `export` refusing and `stop`
reporting nothing to do. When the lockfile is absent, `stop` SHALL therefore probe the configured
`telemetry.port` for a listener identifying itself as a ptp receiver reporting **this store's**
`telemetry.root`. When none answers, the receiver genuinely is stopped and `stop` SHALL report that.
When one answers, its self-heal SHALL have restored the lockfile, and `stop` SHALL reload that lockfile
and apply the ordinary verification above before terminating — so the pid-reuse protection is never
bypassed and no process is killed on the strength of a port answer alone.

This change **narrows** the fire-and-forget requirement `0032_01_agent-telemetry-tracking` establishes,
and the narrowing SHALL be recorded rather than left implicit — the two would otherwise merge into a
contradictory capability, since slice 1 requires every telemetry error to be swallowed with output
identical to telemetry-off and forbids delaying past the write, while this change deliberately adds one
advisory line and one bounded readiness wait. Because slice 1 defines that rule in
`skills/ptp-telemetry/SKILL.md` as its single source of truth, **this change SHALL amend that statement
in place** so the shipped contract carries one reconciled rule rather than two conflicting ones. The
same amendment SHALL be carried at the specification level rather than only in the skill: the
reconciled requirement appears in this delta's `## MODIFIED Requirements` section under slice 1's own
requirement name, so the merged capability holds one statement instead of slice 1's unqualified one
plus a narrowing buried in a different requirement. The summary below is that requirement's rule, not
a second statement of it.

The reconciled rule SHALL be: **data writes stay exactly as slice 1 specifies** — silent, swallowed on
any error, never delaying past their own write, never altering output. **Lifecycle preflight** — the
auto-start preamble only — MAY additionally (a) add **at most one non-blocking advisory line**, and
only for a condition the user can act on (no telemetry environment, an endpoint/port mismatch, a port
conflict, a failed or slow start), and (b) consume the single **bounded** readiness window this change
defines. It MAY change nothing else: the command's terminal state, its exit behavior, its ordering, and
every other line of its output SHALL be identical to running with telemetry off, and no artifact SHALL
claim byte-identical output in a case where the advisory was emitted.

No ptp command SHALL stop the receiver automatically, and no ptp command SHALL require the receiver to
be running. The one lifecycle dependency in this change runs the other way and SHALL be stated here so
the two rules are not read as contradictory: `/ptp:telemetry export` requires the receiver to be
**stopped** and refuses while it is live, per the export requirement. That is not an automatic stop —
`export` never terminates the receiver, it declines and names `/ptp:telemetry stop` — and `export` is
not a pipeline command, so the guarantee that pipeline commands neither stop nor require the receiver is
unaffected. `/ptp:telemetry start`, `stop`, and `status` SHALL remain available as the manual override
for inspection and troubleshooting — `stop` to take down a receiver the user does not want, `status` to
inspect it, `start` to bring it up explicitly (no-opping when it is already listening).

`/ptp:telemetry status` SHALL be extended to report the resolved telemetry environment, whether the
receiver is listening, whether it was auto-started and when, and whether the lockfile is stale. The
environment verdict SHALL be reported **per key across the same four keys the auto-start preamble
gates on** — the enable flag, the live endpoint against `http://127.0.0.1:<resolved telemetry.port>`,
the live protocol against the one that shipped, and the credential — rather than as a single
env-is-set boolean, since this change separately obliges `status` to surface a **protocol** mismatch
and an endpoint-versus-port mismatch, neither of which a bare boolean expresses. Its
reported set SHALL be enumerated once and SHALL also cover the two verdicts the other requirements in
this change oblige it to surface, so no reader assembles a different list from a different requirement:
the **ingestion-credential match verdict** — including the "no credential file in this store" state —
reported **without printing the credential's value**, and any `OTEL_BSP_SCHEDULE_DELAY` drift, which is
deliberately non-gating and therefore visible only here. On the collector branch the list SHALL also
carry the supervisor's **`healthy` verdict**, since that branch's requirement obliges `status` to
report a live collector with a dead flattener as unhealthy rather than as a working sink; on the
bundled-receiver branch that verdict collapses into the single process's own liveness and adds no
separate line.

`status` SHALL remain read-only, and what that means SHALL be stated precisely rather than as an
absolute the lockfile self-heal contradicts: `status` itself SHALL start nothing, stop nothing, write no
file of its own, change no lifecycle state, and run no auto-start preamble. Its identity probe MAY,
however, cause the **receiver** to repair its own lockfile, since the receiver repairs it before
answering any probe — so a `status` run against a receiver whose lockfile was missing or mismatched can
leave that lockfile restored. That is a receiver-owned write, not a command-owned one, and it is the
correct outcome rather than a leak: the alternative is a status command that reports a stale-lockfile
state it silently declined to let the receiver fix. `status` SHALL report when the probe repaired the
lockfile, so the transition from the state it observed to the state it leaves behind is visible rather
than surprising.

#### Scenario: A second start does not create a second listener

- **WHEN** `/ptp:telemetry start` runs while the receiver is already listening on the resolved port
- **THEN** it reports the existing process and no second process is started

#### Scenario: A deleted lockfile is restored rather than stranding the receiver

- **WHEN** the lockfile of a live receiver is deleted and the receiver's identity endpoint is next
  probed
- **THEN** the receiver rewrites the lockfile from its own launch state before answering; and because
  `stop` probes the configured port rather than trusting an absent lockfile, it reaches that restored
  lockfile, verifies it, and terminates the receiver, after which `/ptp:telemetry export` succeeds —
  rather than leaving a receiver that `export` refuses to work around and `stop` reads as already
  stopped

#### Scenario: A stale lockfile does not block a restart

- **WHEN** the receiver process has died but its lockfile remains, and `/ptp:telemetry start` runs
- **THEN** the stale lockfile is replaced and the receiver starts

#### Scenario: No command stops or requires the receiver

- **WHEN** any ptp pipeline command runs with telemetry on and the receiver unavailable — for example
  because its port is held by an unrelated process
- **THEN** the command's terminal state is identical to running with telemetry off, its output differs
  by at most the one non-blocking advisory line, the receiver is never stopped by the command, and
  spans for that run are simply absent

#### Scenario: Status reports the preflight verdict

- **WHEN** `/ptp:telemetry status` runs
- **THEN** it reports the environment agreement per key — enable flag, endpoint against the resolved
  port, protocol, and credential — whether the receiver is listening,
  whether the running receiver was auto-started, whether the lockfile is stale, the credential match
  verdict with the credential's value never printed, any `OTEL_BSP_SCHEDULE_DELAY` drift, and — on the
  collector branch — the supervisor's `healthy` verdict, without
  starting or stopping anything

### Requirement: The receiver auto-starts from a shared preamble when telemetry is on and configured

ptp SHALL define a telemetry auto-start preamble in `skills/ptp-telemetry/SKILL.md` and SHALL invoke it
from `skills/ptp-run-at-model/SKILL.md` in the same per-invocation slot the `fast:` preflight occupies —
after main-agent role resolution and before the main run — so that a user never has to run
`/ptp:telemetry start` before an epic. The preamble SHALL be defined in exactly one place and
referenced, never restated, exactly as `ptp-branch-guard` is.

The preamble SHALL execute in this order:

1. Resolve `telemetry.mode` using the layered forgiving reader. When it is not `on` — including when it
   is unset, when a configuration file does not parse, and when the value is out of enum — the preamble
   SHALL return immediately, performing no port probe, creating no file, starting no process, and
   emitting no output, so the calling command is byte-identical to its behavior before telemetry existed.

   This resolution SHALL be **shared with the ledger-open gate that immediately follows it** at the same
   spawn boundary, not repeated: slice 1 guarantees that its single layered configuration read is the
   only filesystem read the off path performs, and a preamble that resolved the mode independently would
   make the off path perform two. The preamble resolves once and the ledger open reuses that resolved
   value, keeping slice 1's off-path guarantee literally true.
2. Apply the lifecycle requirement's **port-migration check** — which belongs to `start` itself, so a
   manual `/ptp:telemetry start` after a port change is protected identically. It SHALL run **before**
   the environment-agreement check below, not after: changing `telemetry.port` is precisely the
   situation in which the live endpoint no longer matches, so an endpoint-first ordering would return
   at that check and never reach the migration case at all, making the migration behavior unreachable.
3. Verify **read-only** that the telemetry environment is in force. The authoritative check SHALL be the
   **running session's own process environment** — `CLAUDE_CODE_ENABLE_TELEMETRY` and the `OTEL_*`
   endpoint the exporter actually reads — and not merely the presence of the block in `settings.local.json`,
   because `settings.local.json`'s `env` is applied at process start: a session that began before `setup` ran
   carries the block on disk while emitting nothing, which is exactly the
   configured-but-never-emitting case this gate exists to catch. When the environment is not in force,
   the preamble SHALL emit a single non-blocking advisory and SHALL return without starting the
   receiver and without writing any settings file — naming `/ptp:telemetry setup` when the block is
   absent from `settings.local.json`, and naming a Claude Code restart when the block is present on disk but
   absent from the live environment. "In force" SHALL mean **agreeing**, not merely present: the live
   `OTEL_EXPORTER_OTLP_ENDPOINT` SHALL equal `http://127.0.0.1:<resolved telemetry.port>` and the
   protocol SHALL be the one that shipped. Because `setup` deliberately does not make the endpoint track
   `telemetry.port`, the two can drift, and starting a listener on the newly configured port while the
   exporter still posts to the old one would produce a receiver nothing feeds; on such a mismatch the
   preamble SHALL start nothing and SHALL advise re-running `setup` and restarting. It SHALL NOT invoke
   `setup`, and SHALL NOT write a Claude Code setting under any circumstances.

   The agreement check SHALL cover exactly the **four** keys that determine whether spans are emitted,
   where they go, and whether they will be **accepted** — `CLAUDE_CODE_ENABLE_TELEMETRY`, the endpoint,
   the protocol, and the ingestion credential in `OTEL_EXPORTER_OTLP_HEADERS`, which SHALL match the
   store's recorded credential. The credential belongs in the gate because the receiver rejects every
   batch that fails it: omitting it would let the preamble start a healthy-looking listener that records
   nothing, which is exactly the outcome "in force" is supposed to rule out. On a credential mismatch
   the preamble SHALL start nothing and SHALL emit the same single advisory naming `setup` and a
   restart. `/ptp:telemetry status` SHALL report the credential's match verdict **without printing its
   value**. `OTEL_BSP_SCHEDULE_DELAY`
   SHALL deliberately **not** gate the start: a missing or wrong delay costs tail latency, not emission,
   and refusing to start a receiver over it would discard data the exporter is still sending. Its drift
   SHALL instead be reported by `/ptp:telemetry status`, so "the exact confirmed block is in force" stays
   observable without becoming a start precondition.
4. Probe `127.0.0.1` on the resolved `telemetry.port`, applying the **identity** check the lifecycle
   requirement defines rather than treating any served port as its own. When the port is served by a
   matching ptp sink, the preamble SHALL return silently; when it is served by anything else — an
   unrelated process, or a ptp sink whose token, repository root, or `telemetry.root` does not match —
   it SHALL emit the one advisory naming the conflict and return without starting anything. A served
   port SHALL NEVER be treated as success on occupancy alone. The **pre-launch** probe budget SHALL be
   **at most two** bounded attempts, not one, because step 2's migration check must itself health-probe
   the lockfile's old port when a different-port lockfile exists: one conditional old-port identity
   probe, then — only if the sequence continues — one configured-port probe. Each is a single attempt
   with a **250 ms** timeout and no retries. The bounded readiness polls of step 5 are a separate,
   post-launch category and are the only other probes permitted.

   The preamble MAY remember a matching result to avoid re-probing on every invocation, but a cached
   liveness result SHALL NOT be trusted for a whole session unqualified — a receiver can be stopped or
   crash mid-session, and a stale cache would leave a later funnel command believing a receiver is up
   when this requirement's own scenario says it should have started one. Any cache SHALL therefore carry
   a short bounded TTL and SHALL be invalidated by `/ptp:telemetry stop`, by a change to
   `telemetry.port` or `telemetry.root`, and by any observed health or delivery failure. A TTL alone
   SHALL NOT be sufficient, since an externally killed receiver must be noticed on the **next** funnel
   command rather than whenever the TTL happens to expire: accepting a cached result SHALL also require
   a **cheap identity validation**, not merely a live pid: the store lockfile SHALL still exist, name a
   live process, and carry the same launch token, repository root, and `telemetry.root` the cached
   result was recorded against. Pid liveness alone SHALL NOT suffice — this requirement's own lifecycle
   rules exist because pids are reused — and any mismatch SHALL invalidate the cache and force the full
   identity probe.

   Those lockfile fields SHALL NOT be mistaken for proof about the **process**, or the pid-reuse
   protection this validation claims is illusory: token, repository root, and `telemetry.root` are
   contents of an unmodified file and re-read identically no matter which process now holds the recorded
   pid. The validation SHALL therefore also bind the pid to the process the lockfile describes, by
   comparing an **immutable live-process property recorded at start** — the process start time, and
   where available the executable path — against the running process. When that property cannot be
   obtained or does not match, the cached result SHALL be discarded and the full identity probe
   performed; a fresh identity-endpoint response SHALL always be an acceptable substitute for the cheap
   check.
5. Otherwise the preamble SHALL perform the same idempotent start `/ptp:telemetry start` performs,
   recording `auto` as the lockfile's start provenance, and SHALL then wait for readiness **within a
   stated cap — a 250 ms start-to-start poll cadence whose interval contains that poll's own 250 ms
   timeout, at most 8 attempts, under a hard 2-second deadline, whichever comes first**, polling the
   identity endpoint rather than inferring readiness from process
   creation. Launching and proceeding immediately would defeat the reason the receiver is started at
   this point, since a process that has not yet bound its socket drops the run's first spans. When the
   endpoint answers within the cap the preamble SHALL be silent; when the cap elapses first, or the
   start fails, it SHALL emit a single non-blocking advisory and proceed without extending the wait,
   retrying, or blocking the main run.

The preamble SHALL never delay the calling command beyond the bounded probe budget and the single
bounded readiness window this requirement defines — those two bounds being the whole of its permitted
cost — and outside them SHALL never wait on the receiver, never retry in a way that stalls the command,
never produce a STOP, a refusal, or a changed terminal state, and never be a precondition of any ptp
step. Stating it as "never blocks at all" would contradict the readiness wait step 5 mandates;
telemetry never fails a pipeline command, and it never delays one unboundedly.

`/ptp:telemetry` itself SHALL NOT run the preamble, so that `status` starts no process — read-only in
the sense the lifecycle requirement defines, which admits the receiver's own lockfile repair on a probe
but no command-owned write or lifecycle change.

The preamble's coverage SHALL be stated accurately rather than as a universal: it reaches every command
that routes its main work through `ptp-run-at-model`, which is the large majority but **not** all of
them. The commands that do not reference the skill SHALL be enumerated with a verdict for each, and the
enumeration SHALL include `/ptp:telemetry` itself rather than counting it among the covered commands —
it is outside the funnel **by design**, which is what keeps `status` read-only. So: the
read-only or trivial ones (`/ptp:config`, `/ptp:status`, `/ptp:update`, `/ptp:version`) need no
receiver, `/ptp:telemetry` is deliberately excluded, `/ptp:archive-and-deploy` reaches it through the
commands it delegates to, and
`/ptp:analyze` performs substantial main work outside the funnel, so with only `/ptp:analyze` run in a
session no receiver is auto-started and its spans are captured only if one is already up. This
SHALL be documented as a known, bounded coverage gap rather than left as an implied "every command".

Nothing SHALL stop the receiver automatically. The residual risk of a receiver outliving its session
SHALL be made visible rather than prevented: at most one receiver can exist **while the store's
lockfile is intact**, because the start probes the port first and, when the lockfile names a live
identity-matching receiver on another port, refuses to migrate around it; the lockfile records that
the receiver was auto-started and when, `status` reports both, and `/ptp:telemetry stop` removes it.
The qualification SHALL match the lifecycle requirement's rather than being written as an absolute:
with the lockfile deleted and `telemetry.port` then changed, a second listener can exist, and what
holds unconditionally in that state is the port-drift gate's single-**writer** guarantee.

#### Scenario: The first ptp command of an epic brings the receiver up

- **WHEN** `telemetry.mode` is `on`, the telemetry environment is in force and agrees with the resolved
  port, no receiver is listening, and a ptp command **whose main work routes through
  `ptp-run-at-model`** is invoked
- **THEN** the preamble starts the receiver in the background before the main run, records `auto` as its
  start provenance, produces no additional output on success, and the command proceeds normally — with
  no `/ptp:telemetry start` having been typed

#### Scenario: Telemetry off costs nothing

- **WHEN** `telemetry.mode` is unset, out of enum, or `off`, and a ptp command whose main work routes
  through `ptp-run-at-model` runs
- **THEN** the preamble returns after the configuration read without probing any port, creating any
  file, starting any process, or emitting any output — and a command that never invokes the preamble at
  all likewise probes no port and starts no process. The guarantee is scoped to the **auto-start
  preamble and pipeline commands**, and deliberately does not extend to the `/ptp:telemetry`
  subcommands whose whole purpose is to inspect or coordinate with the receiver: `status` probes to
  report whether one is listening, `export` probes to refuse while one is live, and `stop` probes when
  its lockfile is absent. Those probe regardless of the resolved mode, because a receiver left running
  when the mode was switched off is exactly what they exist to surface and remove

#### Scenario: An unconfigured environment advises setup rather than writing one

- **WHEN** `telemetry.mode` is `on` but the telemetry environment block has never been written
- **THEN** the preamble advises the user to run `/ptp:telemetry setup`, writes no settings file, starts
  no receiver, and does not block or fail the command

#### Scenario: A session that predates setup is told to restart, not given a receiver

- **WHEN** `telemetry.mode` is `on` and the `settings.local.json` `env` block is present, but the running
  session was started before it was written so `CLAUDE_CODE_ENABLE_TELEMETRY` is absent from the live
  process environment
- **THEN** the preamble starts no receiver — which would otherwise listen for a session that can never
  emit — and instead emits a single non-blocking advisory that a Claude Code restart is required for
  the block to take effect

#### Scenario: A wrong protocol or credential starts nothing

- **WHEN** `telemetry.mode` is `on` and the enable flag and endpoint are correct in the live
  environment, but either the live protocol is not the one that shipped or the
  `x-ptp-store-token` header is absent or does not match `<telemetry.root>/.ptp-telemetry-credential`
- **THEN** the preamble starts no receiver — one that would reject every batch is worse than none —
  emits the single advisory naming `/ptp:telemetry setup` and a restart, and `/ptp:telemetry status`
  reports the mismatch **without printing the credential's value**

#### Scenario: A whole epic produces exactly one receiver

- **WHEN** many ptp commands that route through `ptp-run-at-model` run across an epic with telemetry on
  and configured
- **THEN** the first one starts the receiver and every later one finds the port served by its own
  identity-matching receiver and starts nothing, so exactly one receiver process exists for that store

#### Scenario: A port change does not produce a second receiver for one store

- **WHEN** a receiver is live for a store on port `4318`, `telemetry.port` is then changed to `5000`,
  and either a ptp command runs or the user types `/ptp:telemetry start`
- **THEN** in both cases the store's lockfile is found naming a live identity-matching receiver on a
  different port, nothing is started, that lockfile is left intact, and the report or advisory says the
  existing receiver must be stopped before the new port takes effect

#### Scenario: An endpoint that no longer matches the port starts nothing

- **WHEN** `telemetry.port` is changed but `setup` has not been re-run, so the live
  `OTEL_EXPORTER_OTLP_ENDPOINT` still names the old port
- **THEN** the preamble starts no receiver on the newly resolved port and advises re-running
  `/ptp:telemetry setup` followed by a restart, rather than leaving a listener nothing emits into

#### Scenario: A command outside the funnel does not auto-start

- **WHEN** a session runs only `/ptp:analyze`, which does not route its main work through
  `ptp-run-at-model`
- **THEN** no receiver is auto-started, the command behaves exactly as it does with telemetry off, and
  its spans are captured only if a receiver is already running — a documented, bounded coverage gap

#### Scenario: A failed auto-start is advisory, never fatal

- **WHEN** the auto-start cannot bind — for example an unrelated process holds the resolved port
- **THEN** a single advisory is emitted, no retry loop runs, and the ptp command completes with the same
  terminal state it would have produced with telemetry off and output differing only by that one line

#### Scenario: The manual subcommands still work

- **WHEN** a user runs `/ptp:telemetry stop` against an auto-started receiver, then `/ptp:telemetry
  status`, then `/ptp:telemetry start`
- **THEN** the receiver is stopped, the status reports it as not listening, and the explicit start brings
  it back — the auto-start removing only the *requirement* to start manually, not the ability to start,
  stop, or inspect the receiver by hand

## MODIFIED Requirements

### Requirement: Telemetry writes are fire-and-forget and never fail a ptp command

Every telemetry write point SHALL apply this ordering: resolve `telemetry.mode`; return immediately if
it is not `on`; resolve `telemetry.root`; resolve the epic; create directories lazily; append the line.
Any error arising at any step — an unwritable path, a permission denial, a full disk, a malformed
configuration file — SHALL be swallowed, and the observed ptp command SHALL proceed and report exactly
as it would have with telemetry off.

The one permitted variation is a writer that cannot read the configuration on its own behalf: a spawned
`ptp-full-apply` agent SHALL treat possession of an injected `run_id` as the **delegated** mode gate,
because the workflow mints and injects one only when the launching skill already resolved the mode to
`on`, and an agent given no `run_id` SHALL write nothing. Every other clause of the ordering — resolve
the root, resolve the epic, create directories lazily, swallow every error — applies to it unchanged.

Telemetry SHALL never block, delay past its own write, retry in a way that stalls the pipeline, alter a
command's terminal state, or become a precondition of any ptp step.

This requirement is **narrowed here, in place**, rather than a second and competing rule being stated
elsewhere. The receiver this change adds is started by a lifecycle preflight, and that preflight
deliberately emits one advisory line and waits a bounded moment for readiness — behavior the paragraphs
above, read as an absolute, would forbid. Leaving the two statements in separate requirements would
ship a capability that contradicts itself, so the reconciliation lands on the statement it modifies:

- **Data writes are unchanged.** Every clause above applies to every telemetry *data* write exactly as
  written: silent, swallowed on any error, never delaying past its own write, never altering output.
- **Lifecycle preflight** — the telemetry auto-start preamble, and nothing else — MAY additionally
  (a) emit **at most one** non-blocking advisory line, and only for a condition the user can act on (no
  telemetry environment, an endpoint or protocol or credential mismatch, a port conflict, a failed or
  slow start), and (b) consume the **single bounded readiness window** this change defines. Both bounds
  are stated as real numbers by the auto-start requirement; neither is open-ended.
- **Nothing else may change.** The command's terminal state, its exit behavior, its ordering, and every
  other line of its output SHALL be identical to running with telemetry off. No artifact SHALL claim
  byte-identical output for a case in which that advisory was emitted, and no telemetry condition SHALL
  become a precondition, a STOP, a refusal, or a `needs-human-action` result.

#### Scenario: An unwritable store does not fail the command

- **WHEN** telemetry is on and the telemetry root cannot be written to
- **THEN** the write is abandoned silently and the ptp command completes with the same terminal state
  and the same output it would have produced with telemetry off

#### Scenario: Telemetry is never a precondition

- **WHEN** any ptp command's preconditions are evaluated
- **THEN** no telemetry condition appears among them, and no telemetry failure is capable of producing
  a STOP, a refusal, or a `needs-human-action` result

#### Scenario: A lifecycle advisory is the one permitted output difference

- **WHEN** the auto-start preamble cannot bring the receiver up, or the telemetry environment is not in
  force, during a ptp command that routes its main work through `ptp-run-at-model`
- **THEN** the command emits at most one additional non-blocking advisory line, its terminal state,
  ordering, and every other output line are identical to running with telemetry off, and the data
  writes themselves stay silent exactly as this requirement's first clauses specify
