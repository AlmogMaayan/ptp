# Design — 0032_02_otel-sink-and-csv

Drill-down behind `proposal.md > Design`. This slice is the first in the epic to ship executable code —
`scripts/ptp-otel-sink.js` on the `http/json` branch, or the recorded collector configuration plus its
continuous flatten helper and supervising process on the protobuf branch (§1) — those two possibly one
recorded `.js` file under `scripts/`. Everything else remains prompt contracts.

## 1. Why the spike is task 1, not a risk note

The receiver's entire viability rests on one unverified fact: that Claude Code honors
`OTEL_EXPORTER_OTLP_PROTOCOL=http/json`. If it emits only `http/protobuf`, a ~150-line `JSON.parse`
receiver becomes a protobuf decoder with a real dependency, at which point the bundled-sink argument
collapses and the collector is simply better.

Ordering the spike first means the fallback is chosen *before* the receiver is written rather than
after it is debugged. The reason this is cheap rather than a schedule risk is that **the store layout,
the run ledger, the CSV schema, and slice 4's entire reporting layer are identical under either sink.**
Only the receiving process differs. So the spike's outcome is contained inside this slice: it cannot
invalidate slice 1's shipped contract, and it cannot reach slice 3 or 4.

The spike's outcome is recorded durably in the change folder so a later reader knows *why* the shipped
sink is the one it is.

**What "unchanged either way" does and does not mean.** The store layout, the ledger join, the column
set, and the lifecycle *contract* are branch-independent; the artifacts' `scripts/ptp-otel-sink.js`
clauses are not. On the collector branch that script does not exist, and each clause naming it names
the collector configuration plus its flatten step instead. Two obligations survive the branch change
unaltered and must be met by the collector branch explicitly rather than assumed: the flatten step runs
**continuously**, not on demand, so the CSV is current mid-run (an `export`-triggered flatten would be
exactly the "afterthought" posture the requirement forbids); and `start` / `stop` / `status` manage the
collector process with the same lockfile, identity probe, and idempotence rules §7 defines for the
bundled receiver.

## 2. Sink internals

```
POST /v1/traces  ─┐
POST /v1/logs   ─┤→ parse JSON body
                 ├→ for each span/event:
                 │     flatten → one record (26 projected fields + 2 raw-only,
                 │                            inside the typed envelope)
                 │     derive tool_class from tool_name + Bash command prefix
                 │     resolve attribution against runs.ndjson
                 │       hit  → epic/change_id/command/phase/agent_role/run_id
                 │       miss → _unattributed/, notes="unattributed"
                 ├→ append record to raw/<YYYYMMDD>.ndjson
                 └→ append same record as CSV row to spans.csv
```

A raw NDJSON file is a stream of **typed entries** — every line carries an entry-kind discriminator and
a schema version as *envelope* fields, outside and not counted among the record fields below, and a
reader skips a kind it does not recognize. Exactly **one** kind ships here, the span/event record
described next; the discriminator is cheap forward-compatibility so that a later change can introduce a
second kind without invalidating existing stores, not a hint that this slice writes more than one. It
notably does **not** license writing a second entry about a record already stored: the raw store is
append-only, immutable, and written only by the receiver (§4).

A span/event entry is a *superset* of the CSV row: it carries the 26 projected fields plus the
derivation inputs the CSV has no column for. There is no second copy of `tool_name` — the projected
`tool_name` **is** the value as received, and the CSV carries it unchanged — so the additional fields
are exactly two: the retained `Bash` command as a structured `{ text, truncated }` value — the
normalized text plus its truncation flag in one field, so the count stays two — and the raw OTel span
name when it mapped to no known `span_kind` (the `other` rule — `tasks.md` 2.3a). That superset is what makes "the
NDJSON is authoritative, the CSV is a materialized view" true rather than decorative, and it is what
lets `export` reclassify `tool_class` (§5) without re-collecting a single span. The CSV stays exactly
26 columns.

Two appends, one moment, one writer. That simultaneity is the whole argument for the bundled sink over
the collector: the flatten pass has to happen anyway to produce NDJSON, so the CSV row costs one extra
append. Under the collector the same flatten pass exists but in a **separate process** — which is why
§1 requires that process to run *continuously*, consuming the collector's output and dual-writing raw
and CSV as records arrive. What the requirement forbids is not the extra process, it is the flatten
happening *on demand*: a pass that ran only when `export` was invoked would make the CSV a
post-processing artifact, which is the "afterthought" posture rejected under *On-demand CSV generation
only*. The bundled sink's advantage over a correctly-implemented collector branch is therefore one
fewer moving part, not a difference in CSV currency.

The sink is a single process, so its own two appends are serialized and cannot interleave. It shares
the store directory with slice 1's ledger writers but writes different files, so there is no contention.

Their order is fixed — **raw first, CSV second** — because "the same moment" is not a transaction and
the process can be killed between them. That choice decides which half-write is survivable. Raw-first
leaves a record in the authoritative store with no CSV row, and the next `export` puts the row back.
CSV-first would leave the opposite: a row in `spans.csv` the raw store has no entry for, which the next
`export` deletes silently, so the data was never really collected but appeared to be. A raw-only record
is a self-healing state; a CSV-only record is not allowed to exist.

Being a telemetry write point, the sink inherits slice 1's two write-path obligations rather than
being exempted by living in a separate process. It re-resolves `telemetry.mode` before each batch it
would write — so a sink still listening after the mode is switched to `off` discards instead of
continuing to fill the store — and it performs the store-policy write before **every** gated
batch, not merely the first, which is what slice 1 requires and what makes a policy file deleted
mid-epic come back on the next write. The two policy files are not handled identically:
`.gitattributes` (`*.csv -text`) is create-if-absent and an existing one is left alone, while
`.gitignore` (`*.ndjson`, `.ptp-telemetry-credential`, and `.ptp-otel-sink.pid` ignored — the lockfile
lives in the store root and carries a pid, port, launch token, and absolute paths — with `*.csv` kept)
is a **managed-line reconciliation** — missing managed lines are added and everything else in the file is preserved.
Create-if-absent would be wrong for it specifically because a slice-1 store already has a `.gitignore`
without the credential rule, so an "only if absent" writer would never upgrade it and the credential
would stay trackable forever (§6).
The second matters concretely: a store whose first writer is the sink rather than the ledger would
otherwise have its CRLF `spans.csv` normalized by the consuming repository.

## 3. The attribution join, concretely

Claude Code spans carry `session.id`, model, tool name, and duration — and nothing about epic, change
id, ptp command, or agent tier. `OTEL_RESOURCE_ATTRIBUTES` is fixed at process start, and one session
routinely touches several epics, so resource attributes cannot supply the missing dimensions.

Slice 1's ledger supplies them. For each span the sink finds the ledger run whose
`(session_id, [t_start, t_end])` window contains the span's `start_ts`, and copies that run's `epic`,
`change_id`, `command`, `phase`, `agent_role`, `agent_label`, `cli`, and `run_id` onto the record.

Three fallbacks, in order (the same three `effort.md` names):

1. **Open window.** A run with an open line but no close line yet is treated as extending to now, so
   spans arriving mid-run attribute correctly rather than waiting.
2. **`trace_id` grouping — applied to every trace, not only ambiguous spans.** The trigger has to be
   the trace, not per-span ambiguity, or the never-split rule fails in its most important case: a trace
   whose first span sits unambiguously inside run A and whose second sits unambiguously inside run B
   has no ambiguous span, so an ambiguity-gated rule never fires and the trace is split between the two.
   So every record with a usable `trace_id` is resolved as part of its group, once. Ambiguity — more
   than one window matching a single span — is then just one input to that same rule, and today it
   cannot happen anyway, because
   `ptp-run-at-model` spawns are foreground and serialized and `ptp-full-apply`'s loop is strictly
   sequential — spans sharing a `trace_id` are attributed as a unit to one run. This is the mitigation
   for the epic brainstorm's `[RISK-A]`: if `ptp-full-apply` is ever made concurrent, windows overlap
   and the join becomes ambiguous. Degraded-but-never-wrong beats precise-but-guessed.

   "Attributed as a unit to one run" needs a *rule*, or it is precise-but-guessed after all. The rule,
   in this order — the order is the rule: **first** narrow the candidates to runs whose window contains
   *every* span in the group; if that set is empty, the trace goes to `_unattributed/` with the
   **near-miss** runs listed in `notes` — meaning the same-session runs containing *at least one* span
   of the group, in ascending `run_id` order, since "the candidates" in this branch names a set that is
   empty by construction and would otherwise be anyone's guess; otherwise the candidate with the latest
   `t_start` wins (innermost
   fully-enclosing window), tiebroken by the lexicographically smallest `run_id`. Picking a winner from
   windows containing merely the *earliest* span and only then checking the rest inverts this and can
   select a narrow window holding the first span but not the others — which would violate the
   never-attribute-outside-the-window invariant exactly when a trace straddles two runs, the one case
   the rule exists for.

   A record with no usable `trace_id` — which `/v1/logs` events may legitimately lack — is its own
   singleton group. Grouping all of them under the empty key would fuse unrelated events into one
   invented trace, which is worse than no grouping at all.
3. **`_unattributed/`.** No match at all goes to `_unattributed/` rather than being dropped or guessed.
   The genuine causes are: a non-ptp prompt in the same session; a span arriving before its run's
   **open** line was visible to the sink; and a ledger whose trailing line was torn at the moment of
   the join. Note what is *not* a cause — a run that is merely still open, since fallback 1 already
   attributes those. It is also the health signal: a large `_unattributed/` means the join is broken,
   and slice 4's data-quality footer surfaces the count.

## 4. Dual-write plus export, and why both

| | Incremental only | On-demand only | Both (chosen) |
|---|---|---|---|
| CSV current mid-run | yes | no | yes |
| Recoverable after a parse bug | **no** | yes | yes |
| Re-derivable on schema change | **no** | yes | yes |
| Reads as first-class | yes | **no** | yes |

Each single strategy has a disqualifying flaw in a different column. Doing both costs one extra append
per record plus one deterministic regeneration path, and removes both flaws. The framing that makes
this coherent: **the raw NDJSON store is authoritative and the CSV is a materialized view that happens
to be maintained eagerly.**

**The raw store is append-only, immutable, and single-writer.** The receiver is the only process that
ever writes under `raw/`, it only ever appends, and nothing — `export` emphatically included — writes a
re-derived copy, a marker, or any second representation of a record already stored there. That one rule
is what keeps everything below small: because the writer never writes a second entry about a record it
has already stored, there is no duplicate identity to
resolve, so no minted record identity, no supersession, and no append-order tiebreak are needed at all;
and "an unchanged store" is a plain fact rather than something a regeneration has to take care not to
disturb.

**One entry per record is a rule about writers, not a delivery guarantee.** OTLP delivery is
**at-least-once**: an exporter retries a batch whose response was lost or non-success, so the same span
can legitimately arrive twice, and with no dedup pass the receiver appends it twice. That is stated
rather than engineered around, because the alternative is exactly the machinery this section deleted.
The consequences are bounded, but they must be stated accurately rather than waved through. The two
entries are **not** byte-identical: the retry is ingested later, so its raw file may be a different UTC
day, its attribution may differ because the ledger has advanced, and its `notes` may differ with it.
Determinism survives anyway, and for a reason that does not depend on the copies matching — determinism
is a property of exporting *the same store twice*, and the total ordering (`start_ts`, `span_id`,
`trace_id`, serialized row) orders two non-identical rows just as stably as two identical ones. `export`
preserves both *records* — it never collapses the multiplicity — while re-deriving each independently
like any other record, so the exported rows are not verbatim copies of the ingest-time rows either. The
only thing "verbatim" applies to is the raw lines, which `export` never touches at all.

A consumer that must not double-count — slice 4's report, principally — deduplicates on the
source-supplied `(trace_id, span_id)` pair carried in the record. That works **only where both values
are non-empty**, and the limit is real rather than theoretical: `/v1/logs` events are expressly
permitted to carry neither (§3), and collapsing records on an empty pair would fuse unrelated events
exactly as grouping trace-less records under the empty key would. So duplicate id-less events are **not
reliably deduplicable in this slice**, and that is recorded as an accepted limit rather than solved —
solving it needs the minted record identity this section deleted. Note what the `(trace_id, span_id)`
rule is *not*: those ids come from the emitter, so relying on them costs no minted `record_id`, no
supersession marker, and no ingest-time or `export`-time dedup pass, all of which stay forbidden.

**The CSV is maintained eagerly by the receiver** — one row per record, in the same write path and at
the same moment as the raw append (§2) — so `spans.csv` is openable in Excel mid-run with no export
step. That is the first-class-CSV requirement and it is untouched. Eager rows necessarily carry
**ingest-time** attribution: a span that arrives before its run's open line is visible to the receiver
is written as unattributed, and a trace split across OTLP batches is grouped from the spans in the batch
at hand (§3). That drift is real, and it is stated plainly rather than engineered around — `export` is
what reconciles it.

**`export` is one command, and it is always a global re-derivation.** There is no `--rebuild` flag and
no selector. `export` reads every epic's `raw/`, `<telemetry.root>/_unattributed/raw/`, every epic's
`runs.ndjson`, and `_unattributed/runs.ndjson`; re-resolves attribution against the now-complete
ledgers; re-derives `tool_class` from the preserved raw values; and rewrites **every** `spans.csv` —
each epic's and `_unattributed/spans.csv` — from scratch, writing each to a uniquely named temporary
file in the same directory and moving it into place with one replace-if-exists rename so no reader ever
sees a half-written file. The outputs are a complete partition of the input records judged by where each
record *now* resolves, not by which raw directory it came from: a record read from `_unattributed/raw/`
that now resolves lands in its epic's `spans.csv`, and a record read from an epic's own `raw/` that
reconciliation now attributes to no run lands in `_unattributed/spans.csv`.

There is deliberately no scoped form and no projection form. Global is what makes that partition
correct — `_unattributed/spans.csv` is shared, so rewriting it correctly requires reading every epic's
raw store and every ledger — and since re-derivation is the *only* behavior, the "a scoped projection
re-emits stale attribution" hazard has no surface left to appear on. The reasons a user reaches for
`export` are unchanged: regenerate after a schema change, after a `tool_class` mapping-table fix, after
a crash, or after `spans.csv` was deleted or damaged.

Determinism requirement: exporting twice against an unchanged store must produce identical bytes. That
means a fixed row ordering rather than filesystem enumeration order — and a **total** one, since
`start_ts` may legitimately be empty (the missing-timestamp rule — `tasks.md` 2.3a) and two records can share both
`start_ts` and `span_id`. So: `start_ts`, then `span_id`, then `trace_id`, then the serialized row
compared lexicographically, with empty sorting before non-empty. A partial ordering here fails
*silently* — the two runs differ only when the degenerate case happens to occur — which is exactly the
class of bug the byte-identity criterion exists to catch. "Unchanged store" now needs no qualification
whatsoever: `export` writes nothing into `raw/`, so the second run reads byte-for-byte what the first
one read.

The read can still land on a torn line — the receiver may have been killed between an entry's two
halves — so the reader skips an incomplete or unparseable **trailing** line, and skips-and-counts a
malformed **interior** line rather than aborting: the same torn-line tolerance slice 1 already requires
of ledger readers. What that tolerance does *not* do is recover the entry. Because the store is
append-only and immutable, nothing ever completes or repairs a torn line, so "left for the next export"
would be a comforting fiction — it is unrecoverable loss, bounded to the single record in flight when
the receiver died. The one thing worth spending a rule on is stopping it spreading: a receiver appending
to an existing raw file starts on a fresh line, emitting a leading newline if the file does not end with
one, so the next good record is not silently fused onto the fragment and lost with it.

**`export` requires the receiver to be stopped.** Before reading or writing anything it runs §7's identity probe,
and when a live receiver for this store answers it refuses with one line naming `/ptp:telemetry stop` —
noting that the receiver can be started again afterwards, or will auto-start on the next epic command
(§7a). It never stops the receiver itself. The collector branch inherits this unchanged: its
continuously running flatten process is that branch's single CSV writer, and `export` refuses while it
is running. The control endpoint therefore keeps only its identity/health role.

**What "a live receiver answers" means for `export`, since the probe is now the only protection.** With
the CSV-writer lock deleted, that probe is the *sole* thing standing between `export`'s replace-rename
and a live appender, so its match rule has to be looser here than in `start`'s. `start` demands a full
identity match including the launch token, which requires an intact lockfile; `export` must not, because
the one case that actually loses data is a live receiver for **this store** whose lockfile was deleted —
the token comparison then cannot succeed and a token-strict rule would let `export` proceed and clobber
rows the receiver appends after the read. So `export` refuses whenever the listener identifies itself as
a **ptp receiver whose reported `telemetry.root` is this store's**, whether or not a lockfile exists and
whether or not its token matches, and — on the collector branch — whatever its `healthy` verdict. A port
served by something that is not a ptp receiver, or by a ptp receiver for a *different* store, is not a
writer of these files and does not block `export`.

Which ports get probed has to be said out loud, or "run the identity probe" is not implementable safely:
the configured `telemetry.port`, **and** the lockfile's recorded port when it differs — on both the
initial check and the pre-rename one. Probing only the configured port would pass a loose reading of the
rule while racing precisely the writer the write-path self-heal exists to reveal, since that receiver
re-creates a lockfile naming its real port and nothing would ever read it. The
residual limit is the one §7a already records: a receiver for this store on a port other than the
configured one *and* with no lockfile is undiscoverable, and `export` cannot see it either.

Two rules make that limit tolerable rather than a hole, and both are per-batch, sitting beside the
`telemetry.mode` gate the receiver already re-resolves before every write. The first is a **port-drift
gate**: a receiver whose launch port no longer equals the currently resolved `telemetry.port` accepts
and discards, writes nothing, and does not self-heal the lockfile. That is what keeps "one writer per
store" unconditional. Without it the sequence — delete the lockfile, change the port, manually `start`
(which gates only on the mode) so a second receiver comes up on the new port, then let the old one, still
fed by an exporter aimed at the old endpoint, take a batch — produces two live writers for one store,
each healing the lockfile over the other's, the recorded port oscillating, and nothing serializing their
appends. The second is that a mismatch repair never overwrites a lockfile that verifies a live
identity-matching receiver on another port; that is reported as the migration conflict instead.

Given those, the self-heal running **on every gated batch write** (§7) rather than
just on the identity probe is what closes the rest. Probe-only, it would be a real hole rather than a curiosity: change
`telemetry.port` while the exporter still posts to the old endpoint and the old receiver keeps appending
to `spans.csv`, while `export` probes only the new port, finds it free, and rewrites the file underneath
it — the live-writer race in full. With the write-path heal, a receiver that is *writing* re-creates its
lockfile within one batch, so the lockfile names its real port again and `export`'s lockfile check finds
it; a receiver that is *not* writing is not a writer of these files, so proceeding past it races with
nothing. The limit therefore covers only the state that cannot hurt anything.

**The probe is a check, not a lock, and the leftover window is stated.** Nothing stops a concurrent
session auto-starting a receiver after `export` has probed and started reading. Two things bound that.
`export` stages every output CSV first, then probes **once** after all staging and before the **first**
replace-rename, and aborts if a receiver has appeared — all temp files deleted, every `spans.csv`
untouched, same `/ptp:telemetry stop` message. Probing before *each* rename instead would be worse than
useless: it could only notice a receiver after earlier files had already been replaced, so the promise
to leave every CSV untouched would be unkeepable the moment a store held more than one epic. What is
left is two intervals, and both cost the same bounded thing. A receiver that starts, appends, and stops
entirely *between* the two probes is seen by neither, so its rows are simply not in the regenerated CSV
— which means the partition guarantee is over the raw records `export` observed while staging, not over
whatever the store holds at the instant the rename lands. The other is between the final probe and the
last rename, where a receiver's appends are discarded by the replacement. Both cost *the CSV only*: the
receiver appends to `raw/` in the same write path, `export` never writes there, so the rows come back on
the next `export` and no telemetry is lost. Closing the remainder would mean a store-scoped writer lock held across the whole export —
which is the protocol §4 just deleted, bought to protect a **regenerable view** whose source of truth
the operation does not touch, and paid for with cross-process mutual exclusion, a lock that can itself
go stale, and a crashed `export` that leaves the receiver blocked. That trade is not worth making.

**The stop → `export` → restart path assumes nothing re-starts the receiver in between.** With
`telemetry.mode=on` the §7a preamble brings the receiver back up on the next funnel command, so a user
who runs `/ptp:telemetry stop`, then any ptp command, then `export` is refused again — the auto-start
that makes recovery convenient afterwards is the same thing that can undo it beforehand. The sequence is
therefore stop → `export` with no funnel command between the two, or `telemetry.mode=off` first when
that cannot be guaranteed. Saying so is what stops the refusal reading as a bug.

**What was simplified away, and why.** An earlier version of this section kept `export` runnable while
the receiver was live — on the self-imposed rule that *no* command may require the sink to be down — and
persisted each re-derivation back into the raw store so that a later scoped projection could not undo
it. Those two commitments together generated an entire protocol: a projection-versus-re-derivation flag
split, a loopback control endpoint that `export` submitted regeneration requests to, a store-scoped
CSV-writer lock behind the probe to make the two paths actually exclusive, snapshot/swap ordering
against the writer's queued appends, a monotonic-visibility invariant stated at record identity across
the whole CSV output set, a `record_id` minted at ingest, source-local supersession markers,
append-order last-entry-wins resolution, and idempotent re-derived appends. Every one of those exists
only to protect a live rewrite and a mutable raw store; dropping the two commitments deletes all of them
at once. The price is one command. `export` is a repair-and-reconcile operation — rare, user-initiated,
and never on a pipeline path — so requiring a stopped receiver costs the user a `/ptp:telemetry stop`
and buys the deletion of a whole concurrency protocol plus the guarantee that the authoritative store is
literally immutable. Recovery is intact: a `spans.csv` corrupted or lost mid-run is repaired by stop →
`export` → restart, or by simply letting the next epic command auto-start the receiver again. What is
*not* traded away is the reason the live-rewrite rule looked load-bearing in the first place — the eager
dual-write still keeps `spans.csv` current mid-run, and no **pipeline** command stops or requires the
receiver. `export` is not a pipeline command.

## 5. `tool_class`: the column that answers the question

The request is "repo search versus builds and tests". `tool_name` alone cannot answer it, because every
build, every test run, and every git command arrives identically as `Bash`. So the bucket must be
derived from the Bash command text:

| Bucket | Rule |
|---|---|
| `search` | `Grep`, `Glob` |
| `read` | `Read` |
| `write` | `Write`, `Edit`, `NotebookEdit` |
| `git` | `Bash` whose command begins with `git` *(first of the `Bash` rules)* |
| `build_test` | `Bash` whose command matches a documented build/test pattern *(second)* |
| `search` | `Bash` matching a documented search pattern — `rg`, `grep`, `find`, `ls`, … *(third)* |
| `agent` | `Agent`, `Workflow`, `Skill` |
| `other` | everything else |

Two things about the `Bash` rows. First, **`Bash` search is a bucket, not an afterthought**: agents
search through `Bash rg` at least as often as through the `Grep` tool, and routing that time to `other`
would understate exactly the quantity this column exists to measure — the same argument that forces
`build_test` to be derived from command text rather than tool name applies unchanged to search.
Second, the `Bash` sub-rules **are ordered**, because one command can match several (`git grep`,
`npm test -- --grep`): `git`, then `build_test`, then `search`, then `other`. Stating the order is what
makes the bucket reproducible between the receiver and every later `export`.

The mapping is heuristic and it is stated as heuristic. What makes that acceptable is that both
classification inputs survive in the raw NDJSON record (§2) — `tool_name` as the projected column
itself, and the Bash command text as an extra raw field the CSV has no column for, which is precisely
why the raw store is the authoritative one — so a
wrong bucket is a *re-derivable*
error rather than a baked-in one — `export` reclassifies the whole store after a rule change. The
table is defined once, in the skill, for the same reason slice 1 defines the ledger record once.

## 6. The setup writer and the rule it excepts

`skills/ptp-run-at-model/SKILL.md` states that ptp never writes `fastMode` **or any other Claude Code
setting** to any settings file. Telemetry needs `CLAUDE_CODE_ENABLE_TELEMETRY` and `OTEL_*` in
`settings.local.json`'s `env` block, which is exactly such a setting.

The resolution is not to weaken the rule but to name a single exception. Everywhere else the fast-mode
posture is inherited intact — *declare, verify read-only, advise, never auto-enable*. `/ptp:telemetry
setup` is the one place ptp writes, and it borrows `/ptp:config`'s writer posture wholesale: show the
exact block as a diff, write only on explicit confirmation, preserve every other key, refuse rather
than overwrite a malformed or wrong-shape file.

**Which file, and exactly which keys.** "Writes `settings.local.json`" is not a specification — there are
four layers. `setup` writes the **local project** file `<repo>/.claude/settings.local.json`, never the
user-global one and never the shared `<repo>/.claude/settings.json`. Two independent properties are
needed and only that file has both. Per-repository, because the telemetry store is per-repository and a
global write would enable emission in every repository the user opens. And **untracked**, because the
block carries the per-store ingestion credential: the shared project settings file is the one a team
commits, so putting a secret there would break the "the credential is never committed" guarantee this
change makes everywhere else — the credential file itself is gitignored precisely to avoid that. `setup`
reconciles `.claude/settings.local.json` into `.gitignore` before writing, the same managed-line way it
reconciles the store's policy file. The block is exactly seven keys:
`CLAUDE_CODE_ENABLE_TELEMETRY="1"`, `OTEL_EXPORTER_OTLP_PROTOCOL="http/json"` (or whatever the spike
selected), `OTEL_EXPORTER_OTLP_ENDPOINT="http://127.0.0.1:<resolved telemetry.port>"`,
`OTEL_BSP_SCHEDULE_DELAY="5000"`, `OTEL_EXPORTER_OTLP_HEADERS` carrying the per-store ingestion
credential minted here, and `OTEL_LOGS_EXPORTER="otlp"` + `OTEL_TRACES_EXPORTER="otlp"` — the spike
measured that the enable flag alone selects no exporter and emits nothing, so these two are required
for emission even though they are not part of the four-key auto-start gate below
(`OTEL_METRICS_EXPORTER` stays unset). Only those seven are touched; a pre-existing value among them is
shown old-and-new in the diff and changed only on confirmation, and a higher-precedence layer already
defining one is called out rather than silently shadowed. The endpoint does **not** track
`telemetry.port` afterwards — changing the port means re-running `setup`, whose diff then shows a
single line. Saying so here prevents the "I changed the port and telemetry broke" failure.

Because `settings.local.json`'s `env` is read at process start, a confirmed write does not take effect in the
session that made it. `setup` therefore states that plainly on success, and the auto-start preamble
(§7a) detects the same condition from the live environment and advises a restart rather than starting a
receiver nothing will emit into.

The emitted block includes `OTEL_BSP_SCHEDULE_DELAY=5000`. Without it the default batch delay of about
60 seconds silently discards the tail of any short run — the failure mode where the data looks present
but is quietly incomplete, which is worse than no data.

No other command may write this block, and no command may write it without confirmation.

## 7. Lifecycle state machine

```
        ┌──────────── stop ────────────┐
        ▼                              │
   [not running] ── start ──▶ [listening] ── start ──▶ [listening]  (no-op, reports existing pid)
        ▲                              │
        │                              ├─ process dies ─▶ [stale lockfile]
        └──── start (replaces stale) ──┘
```

`start` writes `<telemetry.root>/.ptp-otel-sink.pid` — in the store root, so it follows a customized
`telemetry.root` instead of drifting from the data it describes — carrying pid, port, start time,
`started_by` ∈ `manual|auto`, a token minted at launch, and the repository root and `telemetry.root`
the sink was started with, plus the OS-reported process start time and executable path, which are what
let a recorded pid be told apart from a later process that reused it. Idempotence is by probing the
port, not by trusting the lockfile — a
lockfile whose pid is no longer live is treated as absent and replaced, so a crashed sink never
permanently blocks a restart.

**The probe must establish identity, not occupancy.** "The port answers, therefore my sink is up" is
wrong in two ways that matter. It contradicts this design's own risk note that an unrelated process on
4318 makes `start` fail — a served port would silently no-op instead of failing. And a sink is started
with *one* repository's `telemetry.root`: open a second repository and its preamble finds 4318 served
and starts nothing. So the probe asks the listener to identify itself — ptp sink, matching token,
matching repo root and `telemetry.root` — and only that counts as "already up". Anything else is a
reported, non-fatal conflict naming `telemetry.port` as the remedy, which is what makes the "exactly
one listener" claim true per-store rather than per-port — with the same qualification §7a states:
**while the store's lockfile is intact**. Delete it and change the port and a second listener can
exist; what stays unconditional there is the port-drift gate's single *writer*.

**But the probe alone does not stop the data.** Reporting a conflict at start time does nothing about
the second repository's *exporter*, which is already configured to post to that port and keeps doing
so; those spans reach the first store's sink, match none of its runs, and settle into its
`_unattributed/` indistinguishable from its own stray traffic. The lifecycle check is necessary but not
sufficient, and the real protection is at ingest: `setup` mints a per-store ingestion credential into
`OTEL_EXPORTER_OTLP_HEADERS`, and the receiver rejects any batch not carrying its own — before writing
anything. Authenticating ingestion and identifying a process are separate jobs, even if one minted
value serves both.

**The receiver re-creates its own lockfile.** Deleting it would otherwise produce a dead end rather than
a degraded state: `export` refuses (it recognizes a live receiver by reported `telemetry.root` alone,
§4), while `stop` verifies against the recorded pid, port, and token, finds no lockfile, reads that as
already-stopped, and kills nothing — so the receiver can be neither exported around nor stopped through
ptp. So before answering its identity/health response the receiver checks that its lockfile exists and
still describes it, and atomically rewrites it from its own launch state when it does not — with every
field the original held, including the OS-reported process start time and executable path, since a
healed lockfile missing those would silently demote the cache's pid-reuse guard back to a bare pid
check. That is the
same posture as the store-policy write, where a file deleted mid-epic comes back on the next write, and
it restores the full identity match `stop` and `start` need. `export`'s looser rule stays as the net for
the window before the self-heal runs.

Self-healing on the probe is only half of it, because `stop` is the command that has to reach the heal
and the naive `stop` never probes: it reads a missing lockfile as "already stopped" and returns, so the
heal never fires and the dead end survives intact. So `stop` treats an absent lockfile as *unknown*
rather than *stopped* — it probes the configured port, and if a listener there reports this store's
`telemetry.root`, that probe has just caused the lockfile to be rewritten, which `stop` then reloads and
verifies normally. Nothing answering means genuinely stopped. The pid-reuse protection is untouched:
the kill still requires the verified lockfile, never a bare port answer.

`stop` verifies before it kills: pid live, listener on the recorded port answering the health probe,
token matching. Pids get reused, and terminating a stranger's process because a stale file named its
pid is a far worse failure than leaving the stale file — so on any mismatch `stop` reports the lockfile
as stale and removes nothing automatically. On a verified match it terminates and removes the lockfile.

## 7a. Why `start` auto-runs and `setup` does not

Requiring the user to type `/ptp:telemetry start` before every epic is friction that buys nothing, so
the start runs itself. Requiring them to type `/ptp:telemetry setup` buys a great deal, so it does not.
The line between the two is not convenience, it is what each one writes:

| | `setup` | `start` |
|---|---|---|
| Writes | `settings.local.json` `env` — a **Claude Code setting** | its own pidfile, plus the store's managed `.gitignore` lines (§7) — **no Claude Code setting** |
| Effect if wrong | every future Claude Code session's environment changes | one loopback process exists |
| Reversal | edit `settings.local.json` back | `/ptp:telemetry stop` |
| Posture | **manual, interactive, confirm-first — unchanged** | automatic, idempotent, advisory-on-failure |

`skills/ptp-run-at-model/SKILL.md`'s hard rule is that ptp never writes a Claude Code setting; `setup`
is its single confirm-first exception and stays exactly as specified in §6. Auto-starting a process
does not touch that rule at all, because starting a listener is not enabling telemetry — the user
already enabled it, twice, by setting `telemetry.mode=on` and putting a telemetry environment in force
(normally by confirming `setup`; the preamble verifies the environment, not proof that `setup` ran,
since exporting the variables by hand is an equally deliberate opt-in). The preamble is
therefore gated on **both**: mode `on` *and* a read-only verification that the telemetry env is in
force. That second gate is what keeps ptp from ever running a listener for a session that was never
configured to emit into it, which was the original argument against implicit starts.

**"In force" means agreeing, not merely present.** Because §6's `setup` deliberately does *not* make
the endpoint track `telemetry.port`, the two can drift: change `telemetry.port` to `5000` and the
exporter still posts to `4318` while the preamble would happily start a listener on `5000` — a sink
nothing feeds, and no advisory. So the check compares values, over exactly four keys — the enable flag, the endpoint (which must equal
`http://127.0.0.1:<resolved telemetry.port>`), the protocol (the one that shipped), and the
`x-ptp-store-token` credential inside `OTEL_EXPORTER_OTLP_HEADERS`, which must match
`<telemetry.root>/.ptp-telemetry-credential`. The credential belongs in the gate rather than being left
to the receiver alone: since the receiver rejects every batch failing it (§7), omitting it here would
let the preamble start a healthy-looking listener that records nothing — the precise outcome the gate
exists to rule out. `OTEL_BSP_SCHEDULE_DELAY` deliberately does **not** gate: a wrong delay costs tail
latency, not emission, and refusing to start over it would discard data still being sent; `status`
reports its drift instead. Any of the four mismatching starts nothing and advises re-running `setup`
and restarting, and `status` reports the credential verdict without printing its value.
The same drift is what makes the **port-migration** case real: a matching sink may still be live on the
lockfile's *old* port while the newly configured port probes free, which would start a second sink for
one store and overwrite the lockfile that was the only record of the first. So the store's existing
lockfile is inspected before the configured port is probed, and a live identity-matching sink on
another port is reported — "stop it before migrating" — rather than silently duplicated.

The second gate reads the **live process environment**, not `settings.local.json`. The distinction is
load-bearing rather than pedantic: `settings.local.json`'s `env` block is applied at process start, so the
session in which the user just ran `setup` has the block on disk and no exporter — checking the file
would start a listener for a session that provably cannot emit into it, which is the precise failure
the gate exists to prevent. That case gets its own advisory (restart Claude Code) rather than the
`setup` one, because telling a user to re-run a command they just completed is worse than no advice.

### Where the preamble lives

Defined once in `skills/ptp-telemetry/SKILL.md`; invoked from `skills/ptp-run-at-model/SKILL.md` in the
per-invocation slot the `fast:` preflight and slice 1's ledger-open already occupy — after step 4 (role
resolution), before the ledger open and before step 5 (the main run). That is the funnel almost every
epic-touching ptp command passes through — 37 of the 44 files in `commands/` reference the skill — so
one documented insertion covers nearly the whole family, the same way `ptp-branch-guard` owns branch
safety for all of them. The exceptions are enumerated below rather than glossed. It runs
before the ledger open deliberately: the sink should be listening before the first span of the run it is
about to observe.

`/ptp:telemetry` itself does not run the preamble — it does not use `ptp-run-at-model` — which is what
keeps `status` read-only in the sense §7 defines — it starts no process and writes nothing of its own,
though its probe may let the receiver repair its own lockfile — rather than having a status check start
a process.

**The funnel is near-universal, not universal, and the gap is named.** The count is stated **as of after
slice 1 lands**, since slice 1 adds `commands/telemetry.md` and this slice extends it: 37 of the 44
files in `commands/` reference the skill. (Today's tree has 43 files, 37 referencing and six not; slice
1's addition makes the seventh.) The **seven** that do not are `/ptp:config`, `/ptp:status`,
`/ptp:update`, `/ptp:version`, `/ptp:archive-and-deploy`, `/ptp:analyze`, and `/ptp:telemetry` itself.
Four are read-only or trivial and want no receiver. `/ptp:telemetry` is outside the funnel **by
design**, not by omission — that is exactly what keeps `status` strictly read-only and stops a status
check from starting a process, and it is why `export` is never handed a receiver it would then refuse
over. `/ptp:archive-and-deploy` reaches the preamble through the commands it delegates to. That
leaves one real gap: **`/ptp:analyze` does substantial main work outside the funnel**, so a session in
which only `/ptp:analyze` runs auto-starts nothing, and its spans are captured only if a sink is
already up. That is an accepted, bounded gap — recorded here rather than papered over by the phrase
"every ptp command" — and closing it later is a one-line preamble reference in that command, not a
redesign.

### Sequence

```
resolve telemetry.mode (slice 1 forgiving reader)
  ├─ not "on" ────────────────────────────────► return. no probe, no file touch, no output.
  └─ "on"
       port-migration check FIRST (it belongs to start, and must precede the endpoint check —
       a port change is exactly when the endpoint stops matching, so checking the endpoint
       first would return here and make this branch unreachable):
         └─ store lockfile names a live, identity-matching sink on ANOTHER port
                                             ─► one-line advisory: stop it before migrating. return.
       verify (read-only) the telemetry env is in force in THIS process
         ├─ absent from settings.local.json ─► one-line advisory: run /ptp:telemetry setup. return.
         ├─ on disk but not in live env ─────► one-line advisory: restart Claude Code. return.
         ├─ live endpoint ≠ resolved port ───► one-line advisory: re-run setup, then restart. return.
         ├─ live protocol ≠ shipped one ─────► one-line advisory: re-run setup, then restart. return.
         ├─ credential absent / mismatched ──► one-line advisory: re-run setup, then restart. return.
         └─ in force and agreeing   (BSP delay drift is reported by status, it does NOT gate)
              probe 127.0.0.1:<telemetry.port>, one pre-launch attempt, 250 ms timeout, no retries
                ├─ served by a matching ptp sink ─► return silently (may cache for the session)
                ├─ served by anything else ───────► one-line advisory: port conflict. return.
                └─ not served
                     run the same idempotent start as /ptp:telemetry start,
                     recording started_by=auto in the lockfile, then poll the
                     identity endpoint for readiness: 250 ms start-to-start cadence
                     (interval contains that poll's own 250 ms timeout), <=8 attempts,
                     hard 2 s deadline, whichever comes first
                       ├─ ready in cap ───────► silent
                       └─ failed or timed out ► one-line non-blocking advisory; proceed
```

Every branch returns to the calling ptp command unchanged. Outside its bounded probe budget and the one
bounded readiness window, the preamble never waits on the sink, never
retries, never STOPs, and never alters a terminal state — telemetry never fails a pipeline command.

**The orphan tradeoff, accepted rather than hidden.** An auto-started sink can outlive the session that
wanted it. Nothing auto-stops it: no ptp step observes session end, and a preamble that killed a sink
another session was using would be a worse bug than an idle listener. What makes this acceptable is
that the orphan is now *visible and bounded* — identity-probing means at most one listener exists per
store **so long as the store's lockfile is intact**, which is what makes the existing listener
discoverable after a port change; delete the lockfile and change the port and the old listener becomes
undiscoverable, which is a recognized limit of the mechanism rather than a claim it covers (and a listener belonging to a different store is reported as a conflict, not adopted), the
lockfile records that it was auto-started and when, `status` reports both, and `/ptp:telemetry stop`
removes it. The original "an orphan is invisible, missing data is visible" argument held when nothing
recorded the orphan's provenance; recording it is what changes the answer.

## 8. Packaging a new surface

`scripts/` does not exist today. The two protections that currently apply to `workflows/*.js` exist
because Claude Code's named-workflow validator rejects scripts containing `\r`, and a Windows checkout
with `core.autocrlf=true` will inject them:

- `.gitattributes` pins `workflows/*.js text eol=lf`;
- `ptp-workflow-cache-heal` strips `\r` from cached `workflows/*.js` before invocation.

A Node script run via `node scripts/ptp-otel-sink.js` is not subject to the workflow validator, but it
*is* subject to the same CRLF injection, and a shebang line ending in `\r` is a classic silent
breakage. Both globs are extended to `scripts/*.js` rather than relying on the file happening to work.
This is a deliberate decision recorded here, not an incidental edit.

## 9. Testing approach

The sink is the first genuinely testable artifact in the epic. Verification, in order:

1. **Spike:** run Claude Code with `OTEL_EXPORTER_OTLP_PROTOCOL=http/json` against a trivial logging
   listener; record whether bodies are JSON. This gates everything after it.
2. **Receiver unit-ish checks:** POST a captured OTLP/JSON body to the running sink; assert one NDJSON
   line and one CSV row per span, with the documented column count and order.
3. **Join:** with a synthetic `runs.ndjson` and a span inside a window, assert the epic and `run_id` are
   copied; with a span outside every window, assert it lands in `_unattributed/`.
4. **Determinism:** with the receiver stopped, run `export` twice, diff the outputs, assert identical —
   and assert every file under `raw/` is byte-unchanged across both runs, since `export` writes nothing
   into the authoritative store.
5. **Lifecycle:** `start`; `start` again (assert no second process); kill the process leaving the
   lockfile; `start` (assert it replaces the stale lockfile); `stop`.
5a. **Auto-start:** with `telemetry.mode=on` and the env configured but no sink running, run a ptp
   command and assert the sink came up with `started_by=auto`; run several more and assert still exactly
   one listener; with `telemetry.mode` unset, assert no probe and no process; with the mode on but the
   block absent from `settings.local.json`, assert the advisory names `/ptp:telemetry setup` and that no
   `settings.local.json` write occurred; with the mode on and the block on disk but absent from the live
   process environment, assert no receiver is started and the advisory names the restart.
5b. **Identity, not occupancy:** hold the port with an unrelated listener and assert `start` reports a
   conflict rather than no-opping; start a sink for store A, then run `start` from a repository whose
   `telemetry.root` is store B and assert it reports a conflict and writes nothing into store A. Kill
   the sink, reuse its pid with an unrelated process, and assert `stop` refuses to terminate it. Then
   the part a start-time conflict report cannot cover: post a batch carrying store B's credential to
   store A's port and assert A writes nothing for it — no raw line, no CSV row, no `_unattributed`
   record — and, in a store where `setup` was never confirmed so no credential file exists, post a
   batch and assert it is rejected too rather than accepted unauthenticated.
5c. **Mode changes under a live sink:** with the sink listening, set `telemetry.mode=off`, post a
   batch, and assert no NDJSON line, CSV row, or directory appears.
5d. **Store policy:** delete `<telemetry.root>/.gitignore` and `.gitattributes`, post a batch, and
   assert the sink recreates both with the slice-1 contents plus the credential and lockfile ignore
   lines. Then the
   existing-file cases, which differ per file (§2): an existing `.gitattributes` is left untouched, an
   already-compliant `.gitignore` is left byte-identical, and an existing `.gitignore` missing a managed
   line gains only that line with its other content preserved.
5e. **`export` refuses under live collection:** with the receiver listening, run `export` and assert it
   refuses with the one-line message naming `/ptp:telemetry stop`, that no `spans.csv` and no temporary
   file was written, and that the receiver was not stopped. Then `/ptp:telemetry stop`, run `export`,
   and assert it succeeds — the documented stop → `export` → restart recovery path. Then the two
   branches the looser match rule distinguishes: with the receiver listening, delete its lockfile and
   assert `export` still refuses; and with the port held by an unrelated process, assert `export`
   proceeds.
6. **Packaging:** `git check-attr eol -- scripts/ptp-otel-sink.js` reports `eol: lf`; the self-heal glob
   matches `scripts/*.js`; and `start` resolves the script from the installed plugin directory, not
   from the consuming repository.
7. **Non-interference:** with telemetry on and the port occupied by an unrelated process so the
   auto-start must fail, run a ptp command and assert its terminal state and output are unchanged apart
   from the one-line advisory.

## 10. Rollback

Set `telemetry.mode=off` (which alone disables the auto-start preamble), `/ptp:telemetry stop`, remove
the telemetry `env` keys from `settings.local.json` — removing only the keys `setup` added and
restoring any pre-existing value it replaced, which the confirmed diff recorded old-and-new, rather
than deleting all five blindly and destroying prior configuration — delete
`<telemetry.root>/.ptp-telemetry-credential` and its `.gitignore` line,
remove the sink artifacts the recorded spike outcome (§1) selected — `scripts/ptp-otel-sink.js` on the
JSON branch, or the collector configuration, its continuous flatten helper, and their supervising
process on the protobuf branch — and revert the auto-start preamble
in `skills/ptp-run-at-model/SKILL.md` and the packaging glob extensions. Slice 1's ledger and `runs.csv` are untouched and keep working.
Nothing in the pipeline reads span data, so there is no dependent surface to unwind.
