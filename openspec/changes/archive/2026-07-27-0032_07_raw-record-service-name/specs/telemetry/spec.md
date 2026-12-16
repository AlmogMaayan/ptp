# telemetry Specification

This delta restates one requirement owned by `0032_02_otel-sink-and-csv` — `A local OTLP receiver
flattens spans into the per-epic store` — with a single change: the raw record's enumerated closed set
of extra fields grows from **two** to **three**, the third being the OTel resource attribute
`service.name`. Every other clause is reproduced verbatim, because in OpenSpec the requirement is the
unit of modification and a partial restatement would delete the clauses it omits.

An `## ADDED` requirement was **not** used: it would leave the archived capability self-contradictory,
asserting "the additional fields are exactly two" beside a requirement adding a third. `0032_02` itself
restates `0032_01`'s requirement the same way, so this is the established pattern in this epic rather
than a new one.

## MODIFIED Requirements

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
does not surface, so that the raw store alone is sufficient to re-derive every projected column, **plus**
the emitting agent CLI's own `service.name` resource attribute, so that a later consumer can tell which
CLI emitted a record without consulting a column the receiver itself derived. The extra fields SHALL be
enumerated rather than implied, and `tool_name` SHALL NOT be duplicated: the projected `tool_name` **is**
the value as received and the CSV carries it unchanged, so the additional fields are exactly three — the
retained `Bash` command as a structured `{ text, truncated }` value (the normalized text defined below
plus its truncation flag inside that one field, so that carrier is one field and the set stays
enumerated rather than open), the raw OTel span name in the case where it mapped to no known
`span_kind`, and the OTel resource attribute `service.name` as received. "As received" SHALL NOT be read
as exempting it from the record-wide rule that no record field may contain a CR or an LF: like every
other field it SHALL be coerced to a string and stripped of line breaks by the same sanitizer, so the
entry stays one physical line. That sanitization is the **only** transformation permitted on it — the
value SHALL NOT be trimmed, lower-cased, mapped, normalized, or otherwise interpreted.

The `service.name` field SHALL be governed by four rules, stated here rather than left to the
implementer, because each one is a property a consumer's routing will rest on:

1. **Resource scope, not the merged map.** It SHALL be read from the OTLP **resource** attribute scope
   specifically. The receiver merges resource attributes into each record's attribute map for the
   projected columns, and in that merged map a span- or log-level attribute of the same name would
   shadow the resource one — so the persisted field would silently mean "the resource attribute, unless
   some record overrode it". A field a consumer routes on SHALL mean exactly one thing.
2. **Every record, whatever the emitter.** It SHALL be persisted for every record of both signals, not
   only for records of one CLI. It is a value to compare — `claude-code` from Claude Code, `codex_exec`
   from Codex — and SHALL NOT be reduced to a marker whose mere presence identifies one CLI, because
   deciding which values mean what is the consuming change's job and baking one answer into the receiver
   would make the baseline take that decision silently.
3. **Empty when absent, on both the writing and the reading side.** A source supplying no resource
   `service.name` SHALL yield a **present** field holding the empty value rather than an omitted key or
   an error. Because the raw store is append-only and its existing lines are never rewritten, entries
   written before this field existed carry **no such key at all**, and that is a different on-disk shape
   from the one the writer now produces — so the reader-side rule SHALL be stated too: a consumer SHALL
   read an **absent** key as equivalent to an empty field, and SHALL NOT use key presence as the test for
   whether a record carries a discriminator. Both shapes therefore mean *carrying no discriminator*, and
   neither is a malformed entry.
4. **No CSV column, and no routing.** The enumerated set stays closed at three and the CSV SHALL remain
   exactly the 26 documented columns — the field is a routing **input**, not a reported one. Persisting
   it SHALL NOT by itself route, group, or attribute any record: it makes the discriminator recoverable
   from the persisted store, and the change that consumes it is separate.

Adding this field SHALL NOT change the record's `schema_version`. The record version moves on a
**breaking column change**, and this is additive, raw-only, and invisible to the projected columns: a
reader that does not know the key is unaffected, and every existing store stays readable unchanged. A
version bump here would falsely signal to every consumer that something breaking had happened.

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

#### Scenario: The emitting CLI's service.name survives into the persisted record

- **WHEN** a valid OTLP body is posted to `POST /v1/traces` or `POST /v1/logs`, carrying the store's
  matching credential, whose resource carries `service.name` — `codex_exec` from Codex, `claude-code`
  from Claude Code
- **THEN** the raw NDJSON entry written for each of its records carries that value in the record's own
  dedicated field for that resource attribute — whose exact key name, like every raw-entry key, is stated
  once in `skills/ptp-telemetry/SKILL.md` rather than here, so it is deliberately **not** the dotted
  attribute name — unchanged apart from the record-wide CR/LF sanitization every field undergoes, on both
  signals, so a later consumer can determine the record's origin from the persisted store alone and
  without reading a column the receiver derived

#### Scenario: A record-level attribute cannot shadow the resource service.name

- **WHEN** a posted body's resource carries `service.name = codex_exec` while one of its spans or log
  records carries a span-level or log-level attribute also named `service.name` with a different value
- **THEN** the persisted field carries the **resource** value, not the record-level one, because the
  field is read from the resource scope rather than from the merged attribute map the projected columns
  are derived from

#### Scenario: A resource with no service.name persists an empty field, not a malformed record

- **WHEN** a posted body's resource carries no `service.name` attribute at all
- **THEN** the record is written normally with that field present and empty — no error, no dropped
  record, and no omitted key — and a raw entry written *before* this field existed, which carries no such
  key at all, is read as meaning the same thing: carrying no discriminator, not malformed, and not
  distinguishable from the empty case by any consumer

#### Scenario: Persisting the discriminator adds no CSV column and routes nothing

- **WHEN** any batch carrying `service.name` is ingested
- **THEN** `spans.csv` still carries exactly the 26 documented columns with an unchanged header, the
  record's `schema_version` is unchanged, and the record's attribution, epic bucket, and `cli` value are
  exactly what they would have been without the field — the receiver persists it and draws no conclusion
  from it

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
