# Tasks — 0032_02_otel-sink-and-csv

**Goal:** Add the Claude-side span source — a local OTLP receiver, the confirm-first Claude Code
telemetry opt-in, and a 26-column `spans.csv` dual-written as spans arrive.

**Architecture:** One local receiver — the bundled Node script on the `http/json` branch, the recorded
collector plus its continuous flatten helper on the protobuf branch (task 1.4) — flattens each span,
joins it to slice 1's run ledger, and appends to both the raw NDJSON store and the CSV in the same
breath. `/ptp:telemetry` gains `setup`,
`start`, `stop`, and `export`; the `ptp-telemetry` skill remains the single source of truth.

**Tech stack:** Node (already a hard prerequisite via `npx openspec`), OTLP/HTTP JSON, Markdown prompt
contracts, `.gitattributes`.

## Global constraints

- **Depends on `0032_01_agent-telemetry-tracking`.** It supplies `telemetry.mode` / `telemetry.root`,
  the `<telemetry.root>/<epic>/` store, `runs.ndjson`, `runs.csv`, the `ptp-telemetry` skill, the
  `/ptp:telemetry` command, and the fire-and-forget never-fail rule. Do not redefine any of them —
  with exactly one documented exception, task 7a.6a, which **amends slice 1's fire-and-forget statement
  in place** so the shipped contract carries one reconciled rule instead of two conflicting ones. That
  amendment is additive and bounded (lifecycle preflight may emit one advisory line and consume one
  bounded readiness window; data writes stay exactly as slice 1 specifies) and is the only permitted
  change to a slice-1 contract in this slice.
- `telemetry.port` default `4318`. Bind `127.0.0.1` only.
- 26 CSV columns, in exactly this order: `schema_version`, `epic`, `change_id`, `command`, `phase`,
  `agent_role`, `agent_label`, `cli`, `run_id`, `session_id`, `trace_id`, `span_id`, `parent_span_id`,
  `span_kind`, `tool_name`, `tool_class`, `model`, `start_ts`, `end_ts`, `duration_ms`, `success`,
  `error`, `input_tokens`, `output_tokens`, `cost_usd`, `notes`.
- `tool_class` buckets: `search`, `read`, `write`, `build_test`, `git`, `agent`, `other`.
- CSV hygiene inherited unchanged from slice 1: RFC-4180, UTF-8 with BOM, CRLF.
- Timestamps ISO-8601 UTC with milliseconds; `duration_ms` an integer **when populated**, and empty
  when the record has no usable duration (2.3a) — never a fabricated zero.
- The raw NDJSON store is authoritative, **append-only, immutable, and single-writer** (the receiver);
  `spans.csv` is a materialized view. Nothing — `export` included — ever appends a re-derived copy, a
  marker, or any second representation of a stored record, so there is no `record_id`, no supersession,
  and no last-entry-wins rule anywhere in this slice.
- No ptp command may stop the receiver automatically or require it to be running. The one exception runs
  the other way and is not automatic: `/ptp:telemetry export` requires the receiver to be **stopped** and
  refuses (without stopping it) while it is live — and `export` is not a pipeline command, so no pipeline
  command stops or requires the receiver. The receiver
  **auto-starts** from the shared preamble (§7a) when `telemetry.mode=on` and the telemetry env is
  already configured; `start` / `stop` / `status` remain as the manual override.
- `/ptp:telemetry setup` is the only ptp step that writes a Claude Code setting, only on confirmation,
  and is **never** reached automatically — including from the auto-start preamble.
- Telemetry still never fails a ptp command. The **one** permitted effect on a pipeline command's output
  is at most **one non-blocking advisory line** for a lifecycle condition the user can act on (no
  environment, a port conflict, a failed auto-start). Terminal state, ordering, and every other output
  line stay identical to telemetry-off, and telemetry *writes* stay silent per slice 1. No artifact may
  claim byte-identical output in a case where that advisory is emitted.
- The receiver is a telemetry write point and inherits slice 1's write ordering in full — the
  `telemetry.mode` gate and the store-policy write included — the latter being create-if-absent for
  `.gitattributes` and a managed-line reconciliation for `.gitignore` (2.1c), not create-if-absent for
  both. Living in its own process exempts it from nothing.

---

## 1. Spike the OTLP protocol (RISK-B) — gates everything after it

- [x] 1.1 Start a throwaway Node listener on `127.0.0.1:4318` that logs the `Content-Type` and the
  first bytes of every `POST /v1/traces` and `POST /v1/logs` body, without parsing.
- [x] 1.2 Run a Claude Code session with `CLAUDE_CODE_ENABLE_TELEMETRY=1`,
  `OTEL_EXPORTER_OTLP_PROTOCOL=http/json`, `OTEL_EXPORTER_OTLP_ENDPOINT=http://127.0.0.1:4318`, and
  `OTEL_BSP_SCHEDULE_DELAY=5000`; perform one prompt that makes at least one tool call.
- [x] 1.3 Record in the change folder: whether bodies arrived, their content type, whether they parse
  with `JSON.parse`, and which span names were present (expecting `claude_code.llm_request` and a
  `claude_code.tool*` variant).
- [x] 1.3a Persist the spike's **outputs**, not just its verdict, since later tasks consume artifacts
  this is the only task that can produce. Save a **complete sanitized captured body per endpoint** —
  one for `/v1/traces` and one for `/v1/logs` — as fixtures in the change folder; 2.7 and 2.7a both say
  "POST a captured OTLP body" and have nothing to post without them. Record the **observed attribute
  shapes** for every column 2.3b's mapping table must fill, since 2.3b is defined as recording the
  mapping "from task 1's spike" and 1.3's span-name list does not supply it. If Claude Code emits no
  `/v1/logs` traffic during the spike, say so explicitly and construct a protocol-correct log fixture
  by hand, recording that provenance — an assumed input surface with no fixture leaves 2.7a unrunnable.
- [x] 1.4 **Decision gate.** If bodies are JSON → continue to task 2 with the bundled receiver. If they
  are protobuf only → **do not add a protobuf decoder**; switch task 2 to shipping the documented
  `otelcol-contrib` file-exporter configuration plus a flatten step that reads the collector's output
  files. What is skipped is **only the construction of the bundled script and its JSON parsing** — the
  parts of 2.1 and 2.2 that write and serve `scripts/ptp-otel-sink.js` itself. The rest of 2.1 and 2.2
  is **not** skipped, because it states behavior the requirement imposes on whatever receives spans, not
  on the script: resolving `telemetry.port` / `telemetry.root` by the documented resolution, **binding
  `127.0.0.1` only and never `0.0.0.0`**, accepting **both** `POST /v1/traces` and `POST /v1/logs`, and
  rejecting a malformed or truncated body with a non-success status and a log line **without
  terminating collection**. On this branch those become explicit obligations of the collector
  configuration and the 1.4a supervising process; a branch that skipped them would satisfy its task list
  while violating the receiver requirement — including by binding a non-loopback interface. **2.1a is
  not skipped** either: that branch still needs the loopback identity/health response, which likewise
  becomes an obligation of the 1.4a supervising process. Everything else in task 2 is branch-independent
  and remains an
  obligation, met by the collector configuration and its flatten step instead of by the script: the
  `telemetry.mode` gate (2.1b), the store-policy write (2.1c), the credential contract and its ingest
  verification (2.1c1, 2.1d — enforced at the collector's own ingest point), the 26-field flatten and
  encodings (2.3, 2.3a, 2.3b), `tool_class` derivation and the retained command text (2.4, 2.4a), the
  UTC day-rotated raw append (2.5), and the same-moment CSV append with atomic header initialization
  (2.6). Skipping those would contradict this task's own claim that the column set, schema, and store
  layout are unchanged either way. On that branch, every task,
  requirement, and success criterion naming `scripts/ptp-otel-sink.js` names the collector
  configuration and its flatten step instead — the script does not exist. Two obligations do **not**
  relax and must be met explicitly: the flatten step runs **continuously**, not on `export`, so the CSV
  stays current mid-run (an export-triggered flatten is the post-processing posture the requirement
  forbids); and tasks 7 and 7a apply unchanged to the collector process, including the lockfile, the
  identity probe, and idempotent start. Everything else — store layout, ledger join, column set,
  packaging, config, docs — is genuinely unchanged either way.
- [x] 1.4a **On the protobuf branch only**, before task 2 proceeds, record the branch's concrete
  deliverables so "the collector configuration and its flatten step" stops being an abstraction: the
  **collector configuration file's path**, in whatever format the collector requires (it is
  configuration, not an executable, and is **not** subject to the `scripts/*.js` rules below); **and the
  path of every executable this branch ships — the flatten helper and the supervising process**, which
  MAY be one and the same file, in which case record it once and say so explicitly. Each recorded
  executable **SHALL be a `.js` file under `scripts/`**, because section 8's protections are the globs
  `scripts/*.js`: merely living under `scripts/` pins nothing if the file is not `.js`, and an
  unrecorded executable cannot be checked at all — which would leave 8.4 passing vacuously against a
  `scripts/ptp-otel-sink.js` that does not exist on this branch. Also record the collector's output file
  format and
  rotation, and the **checkpoint/cursor rule** that stops the flatten step replaying the whole spool
  after a restart. State it as **at-least-once, not exactly-once**: the raw append, the CSV append, and
  the checkpoint update are three non-transactional writes, so a crash between them can always duplicate
  the bounded in-flight record(s) — advance the checkpoint **after** the appends so the failure mode is
  duplication rather than loss, and let 5.0a0's multiplicity rule absorb it. Promising no record is ever
  re-emitted would be unimplementable and would contradict the slice's own at-least-once framing. Reconcile the branch with the **single-process** lifecycle model of
  task 7 explicitly rather than assuming it carries over: the lockfile records one pid, the identity
  probe answers on one port, and `stop` terminates one process — but this branch has two components, and
  a live collector with a dead flattener would pass the listener probe while `spans.csv` silently went
  stale. Resolve it with **a single supervising process** that owns both components and holds the one
  pid the lockfile records. Keep **identity and health as separate fields** of its response, never one
  verdict: while alive it **always** reports its ptp identity (launch token, repo root,
  `telemetry.root`, port) and reports `healthy=false` when either component is unhealthy. Collapsing
  them backfires — a supervisor that went silent when unhealthy is indistinguishable from an unrelated
  listener, so `export` would not recognize it, would proceed, and would rewrite `spans.csv` while the
  flatten step restarted. So `start` and `status` act on `healthy` (a live collector with a dead
  flattener is reported unhealthy, not working), while `export` refuses on **matching identity alone,
  whatever the health verdict** (5.2b1). `start`, `stop`, and `status` thereby keep the single-pid
  lifecycle §7 and the lifecycle requirement define, literally unchanged. A branch-specific two-pid lockfile with a composite
  health/stop contract is **not** an option here: the shipped lifecycle contract records one process
  id and `stop` terminates one process, so a second pid would put this branch in conflict with the
  requirement rather than satisfying it. Say what "owns" means at **teardown**, since the collector is
  a separate OS process and `stop` kills only the recorded supervisor pid: the supervisor terminates
  and reaps **every** component it started — collector and flatten helper both — before exiting, and
  `stop` reports success only once the whole supervised set is down and the port is no longer served.
  Otherwise `stop` can orphan a collector that keeps holding the port, and the next `start`'s identity
  probe reports a conflict against a process ptp abandoned. On the JSON branch this task is not
  applicable.
- [x] 1.4b **On the protobuf branch only — record which process binds `telemetry.port`, and how the two
  response surfaces share it.** This branch runs more than one process — the collector and the
  supervisor, plus a separately-running flatten helper unless 1.4a recorded it as the same file as the
  supervisor — against one port: the collector must receive
  OTLP on `telemetry.port` (1.4), while the identity/health response on that same port is the
  supervisor's obligation (1.4, 2.1a) — and every lifecycle caller, plus `export`, probes exactly that
  port. Two processes cannot bind it, so the branch SHALL record one concrete answer and the routing
  that follows from it: which process owns the listening socket, on what internal loopback port the
  other component is reached, and how a `POST /v1/traces` / `POST /v1/logs` request and an identity
  probe are each routed to the right component. Any arrangement satisfying 2.1a's single wire contract
  is acceptable; leaving it unrecorded is not, because the probe answering on that port is what every
  identity rule in tasks 5, 7, and 7a depends on. On the JSON branch one process binds the port and
  serves both surfaces, so this task is not applicable.
- [x] 1.5 **Verify:** the recorded outcome exists in the change folder and unambiguously names which
  sink ships — and, on the protobuf branch, names the collector configuration path **and every
  executable path** from 1.4a (flatten helper and supervising process, or the single file recorded as
  serving both), each a `.js` file under `scripts/`.

## 2. Build the OTLP receiver

- [x] 2.1 Create `scripts/` and `scripts/ptp-otel-sink.js`. Resolve `telemetry.port` (default `4318`)
  and `telemetry.root` using the resolution the `ptp-telemetry` skill already documents. Bind
  `127.0.0.1` only — never `0.0.0.0`.
- [x] 2.1a Serve a loopback **identity/health** response carrying the sink's **launch token**, its resolved
  repository root, its `telemetry.root`, and its port, so `start` / `stop` / `status` can tell "my sink"
  from "some process on 4318" (see 7.2) and so `export` can detect a live receiver and refuse (5.2b).
  Pin the **wire contract** in `skills/ptp-telemetry/SKILL.md` — one HTTP method, one path distinct
  from `/v1/traces` and `/v1/logs`, one response encoding, and the exact field names (plus the
  collector branch's separate `healthy` field, 1.4a) — and have the receiver and every lifecycle
  caller reference that one statement. Leaving it to the implementer is not safe here even though both
  sides ship in this slice: the probing side is a prompt contract and the answering side is an
  executable, a user's already-running receiver can be probed by a lifecycle command from a later
  plugin version, and slices 3 and 4 probe the same endpoint. An unnamed path makes those pairings
  silently incompatible, and a probe that gets no answer is read as "not my sink".
  Identity/health is the endpoint's **only** role: it accepts no regeneration or control request, since
  `export` never runs while the receiver is live.
- [x] 2.1b Gate every write on `telemetry.mode`: resolve it at start **and before each batch the sink
  would write**, and when it is not `on` accept and discard the batch — no directory, no file, no row —
  so a sink still listening after the mode is turned off stops filling the store. Slice 1's write
  ordering applies to the sink unchanged; it is not exempt for living in its own process.
- [x] 2.1b1 Re-resolve `telemetry.port` on the **same per-batch schedule** as 2.1b's mode gate and apply
  a **port-drift gate** beside it: a receiver whose **launch port no longer equals the currently
  resolved `telemetry.port`** accepts and discards the batch, writes nothing, and — the load-bearing
  part — does **not** run the 7.4a/7.4b lockfile self-heal. This is what makes the raw store's
  single-writer rule unconditional. Without it: delete the lockfile, change `telemetry.port`, run a
  manual `/ptp:telemetry start` (which gates only on `telemetry.mode`, 7.1b) so a second receiver comes
  up on the new port, then let the old receiver — still fed by an exporter aimed at the old endpoint —
  take another batch. Now **two live writers share one store**, each self-healing the lockfile over the
  other's, the recorded port flip-flops, `export` probes whichever is recorded at that moment, and
  nothing serializes their appends. With the gate, only the receiver on the configured port writes at
  all.
- [x] 2.1b2 Add the matching rule to the heal itself: a **mismatch** repair must not overwrite a
  lockfile that verifies a **live, identity-matching receiver for this store on another port**. Leave it
  intact and report the 7.1c port-migration conflict instead — overwriting it destroys the only record
  of a receiver that is still running.
- [x] 2.1c Before **every** gated batch written into `<telemetry.root>/` — not only the first, matching
  slice 1's "on every gated write" rule — perform the store-policy write (`.gitignore`
  ignoring `*.ndjson`, **`.ptp-telemetry-credential`**, and **`.ptp-otel-sink.pid`** — the lockfile sits
  in the store root carrying a pid, port, launch token, and absolute paths, so it must not be
  committable either — and keeping `*.csv`; `.gitattributes` carrying `*.csv -text`). Treat `.gitignore` as a **managed-line reconciliation, not create-if-absent**:
  a slice-1 store already has that file without the credential rule and would otherwise never be
  upgraded, leaving the credential tracked. Add only missing managed lines, preserve all other content,
  leave `.gitattributes` untouched when present, and swallow failures. Without this a store whose first
  writer is the sink loses the CSV's CRLF to the consumer repo's normalization, and a policy file
  deleted mid-epic never returns.
- [x] 2.1c1 Define the credential's persistence contract, not just its existence: a single opaque
  high-entropy token in `<telemetry.root>/.ptp-telemetry-credential`, **created once** by the first
  `setup` that finds it absent and **reused** by every later `setup` (so re-running `setup` does not
  invalidate already-configured sessions), transmitted as `OTEL_EXPORTER_OTLP_HEADERS` =
  `x-ptp-store-token=<token>`, and added to the store's `.gitignore` so a consumer repo never commits
  it. It is a **separate value** from the lockfile's launch token, with a separate lifetime — a token
  minted at launch cannot already be in an environment applied at session start.
- [x] 2.1d0 Fix the **whole** gate order, since one of the gates can itself create files and an order
  that omits a gate is not a fixed order: **`telemetry.mode` (2.1b) → port drift (2.1b1) → credential
  (2.1d) → store-policy write (2.1c) → appends**. The port-drift gate sits **beside the mode gate and
  ahead of the credential check**, matching 2.1b1's "beside it" and its accept-and-discard behavior:
  both gates accept the batch and write nothing, so a batch arriving at a drifted receiver is
  discarded rather than credential-rejected, and the two branches cannot be conflated by an
  implementer choosing a different order. A batch stopped by **any** of these gates leaves
  the filesystem untouched — no store directory, no `.gitignore`, no `.gitattributes` — so a foreign or
  unauthenticated batch cannot materialize this store's directory tree. Say where **body parsing** sits
  too, since the accept-and-discard gates and 2.2's malformed-body rejection prescribe opposite
  responses to the same request: the mode and port-drift gates are evaluated **before the body is
  parsed**, so a batch either one stops is accepted and discarded whatever its body contains, and 2.2's
  non-success rejection applies only to a batch that got past both. Parsing a body already destined for
  the bin is wasted work, and a non-success answer to a gated-off batch just makes the exporter retry
  something this store will never take.
- [x] 2.1d Verify the **per-store ingestion credential** on every batch **that reaches the write path**
  — every batch surviving **both** the 2.1b mode gate and the 2.1b1 port-drift gate, the two that run
  ahead of it (2.1d0): with the mode not `on`, or with the receiver's launch port no longer the
  configured one, the batch is accepted and discarded before this check is reached — before writing
  anything, and
  reject a batch whose credential is absent or does not match — no raw line, no CSV row, no
  `_unattributed` record. The lifecycle identity probe stops a second *sink* from starting but cannot
  stop another repository's already-configured *exporter* from posting to the same port, and those spans
  would otherwise be indistinguishable from this store's own stray traffic. A store with **no credential
  file at all** — reachable by a manual `start` where `setup` was never confirmed — means "no batch can
  match", so every batch is rejected; never read a missing credential as "no check configured, accept
  everything", which reopens the exact hole this closes. `status` reports that state naming `setup`.
  The credential and the
  lockfile's per-start launch token are **independently minted and unequal**: lifecycle identity uses
  only the launch token, ingestion authentication only the persisted credential. One value cannot serve
  both — a token minted at launch is not present in an environment applied at session start.
- [x] 2.1e **On the protobuf branch only — implement the checkpoint 1.4a recorded**, which is otherwise
  a rule nothing builds: the flatten helper persists its cursor over the collector's output, resumes
  from it on restart instead of replaying the spool, and **advances it only after both appends have
  completed** (2.5 then 2.6), so the crash window duplicates the in-flight record rather than losing it.
  Without this task the branch can replay its entire spool after every restart with every box ticked.
- [x] 2.1e1 **Verify (protobuf branch):** flatten part of a spool, restart the supervising process, and
  confirm flattening resumes at the checkpoint — no already-flattened record re-appended beyond the
  bounded in-flight set, and none skipped. On the JSON branch 2.1e and 2.1e1 are not applicable.
- [x] 2.2 Accept `POST /v1/traces` and `POST /v1/logs`. Reject a malformed or truncated body with a
  non-success status, log it to the receiver's own log, and keep listening. Never let a bad body
  terminate the process.
- [x] 2.2a Make every raw NDJSON line a **typed entry**: an entry-kind discriminator plus a schema
  version, carried as **envelope** fields outside the counted record fields of 2.4 (they identify the
  entry, they do not describe a span), with readers skipping unrecognized kinds. Exactly **one** kind
  ships here — the span/event record (2.3). The discriminator is forward-compatibility so a later change
  can add a kind without invalidating existing stores; it is **not** licence to write a second entry
  about a record already stored, which the append-only immutable raw store (5.0) forbids. Keep the
  envelope and the record **structurally distinct**, since the record's own first column is also named
  `schema_version`: name the envelope's kind and version fields distinctly from every record field and
  nest the record's fields under a single named key, so a flat object cannot collide the two. State the
  exact key names once in `skills/ptp-telemetry/SKILL.md` and have both the receiver and `export` read
  that statement. The two versions move independently — the envelope's on a new entry kind, the
  record's on a breaking column change — so a collision would silently overwrite one and be
  undetectable from the store afterwards.
- [x] 2.3 Flatten each span/event to the 26-field record. Map OTel span names onto `span_kind`
  (`llm_request`, `tool`, `tool.execution`, `interaction`, `api_request`, `tool_result`, and `other`
  for any name outside that set, per 2.3a). Populate
  `trace_id`, `span_id`, `parent_span_id` so slice 4 can reconstruct a critical path. Populate
  `input_tokens`, `output_tokens`, `cost_usd` for LLM rows and leave them **empty** — not zero — for
  tool rows.
- [x] 2.3a Fix the value encodings rather than leaving them to the implementer: `schema_version` starts
  at `1`; `success` is literal `true`/`false`, empty only when the source span carries no status;
  `error` is the source message with CR/LF stripped, empty when there is none; an unrecognized span name
  maps to `span_kind=other` with its raw name preserved in the NDJSON rather than being dropped; a span
  with no usable start or end timestamp is written with those fields and `duration_ms` empty and the
  reason in `notes`, never with a fabricated or zero time.
- [x] 2.3b Record the observed OTel-attribute→column mapping (from task 1's spike) as a single table in
  `skills/ptp-telemetry/SKILL.md`, and have both the receiver and `export` derive from that one table
  under the single-source rule 2.3e defines — the skill is normative, one executable copy implements it,
  and both paths call that copy.
- [x] 2.3c In `skills/ptp-telemetry/SKILL.md`, add the `tool_class` mapping table as the single source of
  truth: `Grep`/`Glob` → `search`; `Read` → `read`; `Write`/`Edit`/`NotebookEdit` → `write`; `Bash`
  matching the documented build/test pattern → `build_test`; `Bash` beginning with `git` → `git`; `Bash`
  matching the documented **search** pattern (`rg`, `grep`, `find`, `ls`, …) → `search`;
  `Agent`/`Workflow`/`Skill` → `agent`; everything else → `other`. The `Bash` search row is not
  optional: agents search through `Bash rg` at least as often as through `Grep`, and routing that time
  to `other` would understate the exact bucket this column exists to measure.
- [x] 2.3d Write out the build/test **and search** patterns explicitly rather than describing them, state
  that the derivation is heuristic-but-transparent, document the `Bash` sub-rule **order** — `git`,
  then `build_test`, then `search`, then `other` — since one command can match several (`git grep`,
  `npm test -- --grep`) and only a stated order makes the bucket reproducible on a later `export`, and
  state that the raw `tool_name` and Bash command text are preserved **in the raw NDJSON record** so
  `export` reclassifies rather than requiring re-collection.
- [x] 2.3e Say what "the receiver consumes the table" **means for an executable**, since this slice is
  the first to ship code and a Node process cannot read rules out of a Markdown skill: the skill is the
  **normative** definition, and the receiver carries **exactly one executable implementation** of it. The
  prohibition is on a *second* copy, not on code — so `export` calls that same implementation rather
  than reimplementing the rules, and no third statement of them exists in any other prompt contract.
  This is what makes reclassification by `export` produce the same buckets the receiver produced, and it
  applies identically to 2.3b's attribute→column table. Record the conformance obligation explicitly:
  changing the skill's table and changing the executable copy are one change, never two.
- [x] 2.4 Implement `tool_class` derivation from the mapping table defined in 2.3c–2.3e. Preserve the derivation
  inputs in the **raw NDJSON record** so a misclassification is re-derivable. Do **not** duplicate
  `tool_name`: the projected `tool_name` is already the value as received and the CSV carries it
  unchanged, so the raw line's extra fields are exactly **two** — the Bash command
  as a structured `{ text, truncated }` value (normalized and truncated per 2.4a, the flag living inside
  that one field rather than beside it), and the raw OTel span name when it
  mapped to no known `span_kind` (2.3a). The CSV has no column for either, which is what makes the raw line a superset of the CSV row
  and therefore the authoritative store.
- [x] 2.4a Define the retained command text exactly, or "re-derivable" is untestable: the command as
  received with CR/LF replaced by single spaces (keeping the record one physical line), truncated to a
  **512 characters** with truncation flagged — a real number, since classification reads only the
  retained text and two writers with different limits would bucket the same command differently. Classification examines **only** that retained
  normalized text — never the untruncated original — so the receiver and every later `export` derive the
  same bucket from the same bytes, and write the documented `Bash` patterns against that value.
- [x] 2.5 Append the record to `<telemetry.root>/<epic>/raw/<YYYYMMDD>.ndjson`, day-rotated, where
  `<YYYYMMDD>` is the **UTC calendar date the receiver ingested the batch** — not the span's `start_ts`,
  not a local date — so a delayed batch and a midnight boundary have one answer on both sink branches.
- [x] 2.6 Append the same record as a CSV row to `<telemetry.root>/<epic>/spans.csv` in the **same
  write path, same moment** — with RFC-4180 quoting, UTF-8 BOM, and CRLF. Fix the **order**: the 2.5 raw
  append completes **first**, the CSV row second. "Same moment" is not a transaction and the process can
  die between them, so pick which half-write is survivable: raw-first leaves a raw-only record that the
  next `export` restores, while CSV-first leaves a row the authoritative store cannot justify and that
  the next `export` silently deletes. State the invariant — a raw-only record is possible and
  self-healing; a CSV-only record must never arise. Initialize the header the way
  slice 1 initializes `runs.csv`'s, not by "write it at file creation": an exclusive-create leaves a
  window in which another writer sees a created-but-empty file and appends data ahead of the BOM and
  header. Write BOM + header into a same-directory temporary file and move it in with a **create-only**
  rename; a writer that loses the rename discards its temp file and appends to the complete file; a
  reader skips a stray duplicate header.
- [x] 2.7 **Verify:** POST a captured OTLP body **in the protocol the spike selected** — JSON on the
  JSON branch, and the protobuf payload the collector actually receives on the protobuf branch, since
  that branch established Claude Code does not emit JSON — containing one span, **carrying the store's
  matching `x-ptp-store-token`** (without it 2.1d rejects the batch, so a success-path check must send
  it), and confirm exactly one NDJSON line and one CSV row appear, with 26 fields in the documented
  order.
- [x] 2.7a **Verify:** POST a captured OTLP body **in the protocol the spike selected** (as in 2.7 — not
  unconditionally JSON, since the protobuf branch established Claude Code does not emit JSON) to
  `/v1/logs` containing one log record, likewise
  carrying the store's matching `x-ptp-store-token`, and
  confirm the same — one NDJSON line, one CSV row — with its `span_kind` from the closed set, trace/span
  ids populated where the event supplies them and empty where it does not, `duration_ms` empty when the
  event has none, `tool_name` / `tool_class` empty when it is not a tool event, and the same ledger
  attribution a span would get. `/v1/logs` is an asserted input surface; without this it has no
  success-path coverage at all.
- [x] 2.8 **Verify:** with `telemetry.mode=on` and the receiver's launch port still the configured one —
  the conditions under which the body is parsed at all (2.1d0) — POST a truncated body and confirm a
  non-success response, a log line, and a still-listening process. Then, with the mode off, POST the
  same truncated body and confirm it is accepted and discarded unparsed instead, with nothing written.

## 3. Implement the ledger join

- [x] 3.0 Invalidate the 3.1 ledger cache on **set membership** changes, not only on changes to files
  already in the set — otherwise the commonest path silently degrades. The auto-start preamble runs
  **before** the ledger open (7a.5), so on the first command of a **new** epic the receiver caches the
  ledger set before that epic's `runs.ndjson` exists; a per-known-file change check can never notice a
  file that was not in the set, so every span of that epic stays unattributed until an `export`. So:
  re-scan `<telemetry.root>/` for new or removed ledgers as well as watching known ones, and re-scan
  once before committing any span to `_unattributed/` — an attribution miss is exactly the signal that
  the set may be stale, and it is the cheapest possible trigger because it fires only on the miss.
- [x] 3.1 Name the ledger set the ingest join reads, since a span carries no epic and the epic is the
  join's *output*, so it cannot select the input: scan `<telemetry.root>/` and read **every**
  `<telemetry.root>/<epic>/runs.ndjson` together with `<telemetry.root>/_unattributed/runs.ndjson`
  (where slice 1 records runs with no resolvable epic). Pair open and close lines by `run_id` per the
  slice-1 contract and build one combined set of `(session_id, t_start, t_end)` windows, each window
  carrying the epic of the ledger it came from. Cache the parsed set and refresh it when a ledger file
  changes, so the scan is not repeated per span.
- [x] 3.2 For each span, find the window whose `session_id` matches and whose interval contains
  `start_ts`; copy `epic`, `change_id`, `command`, `phase`, `agent_role`, `agent_label`, `cli`, and
  `run_id` onto the record.
- [x] 3.3 Treat a run with an open line and no close line as extending to the present, so mid-run spans
  attribute immediately rather than waiting for the close.
- [x] 3.4 Group by `trace_id` for **every** record carrying a usable one — **not only** when a span's own
  timestamp matches multiple windows. Ambiguity-triggered grouping cannot enforce the never-split rule in
  the case that matters most: a trace whose first span sits unambiguously in run A and whose second sits
  unambiguously in run B contains no ambiguous span, so the rule would never fire and the trace would be
  split between A and B — the exact outcome forbidden. Resolve per **group**, once, and give every
  record in it the same answer. Then attribute the whole trace to one run by
  a **deterministic** rule whose step order is itself the rule: **first** narrow the candidates to runs
  whose window contains **every** span in the group; if that set is empty send the trace to
  `_unattributed/` recording the **near-miss** run ids in `notes` — defined, not hand-waved as "the
  candidates", since in this branch that set is empty by construction: record **the same-session runs
  whose window contains at least one span in the group**, in ascending lexicographic `run_id` order so
  the value is deterministic and reproduced identically by a later `export`; otherwise the candidate with the latest `t_start` wins (innermost fully-enclosing
  window), tiebroken by the lexicographically smallest `run_id`. Selecting from windows containing only
  the *earliest* span and checking containment afterwards inverts this and can pick a narrow window
  holding the first span but not the rest — violating 3.5's never-attribute-outside-the-window
  invariant in exactly the straddling case the rule exists for. A record with no usable `trace_id`
  (permitted for `/v1/logs` events) forms its **own singleton group**; grouping them all under the empty
  key would fuse unrelated events into an invented trace. Scope the rule at ingest to **the spans visible in the batch being processed** — a trace can
  be split across OTLP batches, and the receiver must not buffer waiting for completion or the CSV goes
  stale mid-run — and defer authoritative whole-trace reconciliation to `export`, which is global by
  definition and therefore sees the entire raw store; a later batch that contradicts an ingest-time
  grouping is corrected by the next `export`, never by rewriting an appended row. When no single candidate contains **every** span in the
  batch's trace, send the whole trace to
  `_unattributed/` with the near-miss run ids in `notes` (same definition and ordering as above) rather than splitting it or forcing it into a
  window that does not contain it — otherwise the rule would contradict 3.5's never-attribute-outside-
  the-window invariant. Record the ambiguity in `notes` either way. This is the `[RISK-A]` mitigation
  for a future concurrent `ptp-full-apply`; today's loop is strictly sequential so it should not trigger.
- [x] 3.4a State the rule for a record with **no usable `start_ts`** (permitted by 2.3a), which 3.4's
  containment test otherwise silently mishandles: no window contains a missing timestamp, and the
  candidate set is runs containing **every** span in the group, so one timestamp-less span would drag
  its whole trace into `_unattributed/` — un-attributing spans that resolve fine. So **exclude a record
  with no usable `start_ts` from the candidate-narrowing test** and give it the attribution its group
  resolves to: it neither constrains nor widens the group. When **every** record in a group lacks one,
  there is nothing to join on — send the group to `_unattributed/` with that reason in `notes`, never
  attaching it to a run on `session_id` alone. Same rule at ingest and in `export`, so a re-derivation
  reproduces the placement.
- [x] 3.5 On no match, write the record under `<telemetry.root>/_unattributed/` with a `notes` value
  recording why. Never drop a span; never attach it to the nearest run. Document the real causes — a
  non-ptp prompt in the same session, a span arriving before its run's **open** line was visible, a torn
  ledger tail — and state explicitly that a merely-still-open run is **not** one of them, since 3.3
  already attributes those.
- [x] 3.6 **Verify:** with a synthetic `runs.ndjson`, a span inside a window inherits the epic and
  `run_id`; a span outside every window lands in `_unattributed/`; no span is lost in either case.
- [x] 3.6a **Verify the grouping rules themselves**, which 3.4 states in detail and nothing currently
  checks — leaving the join's hardest behavior implementable-but-unverified. With nested windows both
  containing a trace's spans, confirm the **innermost fully-enclosing** window wins and that the choice
  is reproducible across repeated runs of the join. With a trace whose spans straddle two windows so no
  candidate contains them all, confirm the **whole** trace goes to `_unattributed/` with the candidate
  run ids in `notes`, rather than being split or forced into a window that does not contain it. With
  two `/v1/logs` events neither carrying a `trace_id`, confirm each is attributed **independently** as
  its own singleton rather than fused under the empty key. With equal `t_start` on two candidates,
  confirm the lexicographically smallest `run_id` wins. With a trace whose spans all sit inside one
  window except for one span written with an empty `start_ts` (3.4a), confirm the trace still resolves
  to that run and the timestamp-less record inherits its attribution; and with a group whose records
  all lack a usable `start_ts`, confirm it goes to `_unattributed/` with the reason in `notes`.
- [x] 3.6b **Verify the new-epic cache case (3.0):** start the receiver before any ledger for a new epic
  exists, then create that epic's `runs.ndjson` and post a span inside its window; confirm the span is
  attributed to that run at ingest rather than written to `_unattributed/` and left for `export`.

## 4. Verify the `tool_class` table is single-sourced

The table itself is defined in tasks 2.3c–2.3e, ahead of the classification code that consumes it
(2.4), so this checklist can be worked top to bottom. What remains here is the single-source check.

- [x] 4.1 **Verify:** across the **shipped plugin surface** — `skills/`, `commands/`, `workflows/`,
  `scripts/`, and `README.md` — the table's rules appear as prose in exactly one file
  (`skills/ptp-telemetry/SKILL.md`), the receiver's executable copy is the **only** executable copy and
  `export` calls that same code path rather than a second implementation (2.3e), and no other shipped
  file restates the rules. Scope the check that way rather than to "no other file at all": this
  change's own OpenSpec planning artifacts (`proposal.md`, `design.md`, `tasks.md`, and the spec
  deltas) necessarily state the rules in order to specify them, and they persist under
  `openspec/changes/archive/` afterwards, so an unscoped check would be unsatisfiable by
  construction. The prohibition is on a second **operative** statement — one an agent or a process
  would act on — not on the specification that mandates the first.

## 5. Add `export`

> **Execution gate — read this before starting the section.** `export`'s refuse-while-live check
> consumes the sink lifecycle, so **section 7 must be completed before this section**: the lockfile's
> path and fields (7.1), the identity probe (7.2), the two-state lockfile rules (7.3), the lockfile
> self-heal on probe and on every gated write (7.4a, 7.4b), and — for the 5.6 verification — `stop`
> (7.5, 7.5a). This file groups `export` with the raw-store contract it belongs to, and this is the one
> place where the checklist's topical order and its execution order differ; the gate is what reconciles
> them rather than leaving a sequential executor blocked halfway through 5.2b.

- [x] 5.00 Confirm section 7's lifecycle tasks are complete before proceeding with this section.
- [x] 5.0 Define the raw store's mutability contract **first**, because everything else in this section
  rests on it: `<telemetry.root>/<epic>/raw/` and `<telemetry.root>/_unattributed/raw/` are
  **append-only, immutable, and single-writer** — the receiver is the only writer and only ever appends.
  No command in this slice modifies, rewrites, moves between directories, or deletes a stored entry, and
  no command — `export` explicitly included — appends a re-derived copy, a supersession marker, or any
  other second representation of a record already in the store. State the consequence explicitly so the machinery is
  not reintroduced later: because the writer never writes a second entry about a record it has already
  stored, this slice defines **no** minted
  `record_id`, **no** supersession marker kind, **no** deduplication pass, and **no** last-entry-wins
  resolution rule.
- [x] 5.0a0 State that "one entry per record" binds the **writer** and is **not** an exactly-once
  delivery guarantee, so the gap is documented rather than discovered in the data. OTLP delivery is
  **at-least-once** — an exporter retries a batch whose response was lost or unsuccessful — so the same
  span may arrive twice and the receiver appends it twice; `export` preserves the **multiplicity** —
  a row for each, never collapsed — while re-deriving each independently, so "verbatim" applies only to
  the raw lines `export` never touches, not to the exported rows.
  Do **not** claim the two entries are byte-identical — the retry is ingested later, so it can land in a
  different UTC day file (2.5) and carry different attribution and `notes` as the ledger advances.
  Determinism holds for a reason that does not need them to match: it is a property of exporting the
  **same store** twice, and 5.2's total ordering orders non-identical rows just as stably. A consumer
  that must not double-count *can* deduplicate on the **source-supplied** `(trace_id, span_id)` pair
  already in the record, **only where both values are non-empty** — record this as a capability note,
  **not** as a requirement on a consumer, since this slice ships none and the report is slice 4's — `/v1/logs` events may carry neither
  (2.7a, 3.4), and collapsing on an empty pair would fuse unrelated events, so duplicate id-less events
  are **not reliably deduplicable in this slice**; record that as an accepted limit rather than solving
  it, since solving it needs the record identity 5.0 forbids. These are emitter-supplied ids, so this is
  **not** a minted `record_id` and licenses no dedup pass at ingest or in `export`; both stay forbidden
  per 5.0.
- [x] 5.0a Define `export` in the skill as **one command taking no flag and no selector** — every
  invocation is a global re-derivation — so no other file invents a second form or a second default.
  Reject `export --rebuild` and `export <selector>` with a message saying `export` is global and takes
  no arguments.
- [x] 5.0b State why it is global, so nobody "fixes" it later: re-derivation rewrites the **shared**
  `_unattributed/spans.csv`, and rewriting a shared file correctly requires reading every epic's raw
  store and ledger. A scoped re-derivation would omit records placed there from an excluded epic and
  would reintroduce records an unread excluded ledger would have resolved — both breaking the
  complete-partition guarantee. Note the corollary: because there is no scoped form and no
  attribution-preserving form, the "a scoped projection re-emits stale attribution" hazard has no
  surface left on which to appear.
- [x] 5.0c Define the inputs and outputs once. **Inputs:** every epic's `raw/*.ndjson`,
  `<telemetry.root>/_unattributed/raw/`, every epic's `runs.ndjson`, **and
  `<telemetry.root>/_unattributed/runs.ndjson`** — slice 1 writes runs with no resolvable epic there,
  and skipping that ledger would strip `command`, `phase`, `agent_label`, and `run_id` from spans that
  could otherwise have been joined. **Outputs:** every epic's `spans.csv` **plus**
  `_unattributed/spans.csv`, written as a **complete partition of every input record after
  re-derivation, judged by where it now resolves and not by which raw directory it came from** —
  resolved → its epic's CSV, *including* a record read from `_unattributed/raw/`; resolves nowhere →
  `_unattributed/spans.csv`, *including* a record read from an epic's own `raw/` that reconciliation now
  attributes to no run. Defining the unattributed output as "the `_unattributed` records that stayed
  unresolved" would leave that case with no output and silently drop the row.
- [x] 5.1 Implement the re-derivation: re-resolve attribution against the now-complete ledgers, re-derive
  `tool_class` from the preserved raw values, and rewrite every output CSV in full. There is deliberately
  **no** form that preserves stored attribution — an eagerly written row carries the ingest-time view,
  and reconciling that view is the whole purpose of the command.
- [x] 5.2 Make it deterministic with a **total** ordering, never filesystem enumeration order: sort by
  `start_ts`, then `span_id`, then `trace_id`, then the serialized row compared lexicographically, with
  empty values ordering before non-empty, under one comparison rule. `start_ts` may legitimately be
  empty (2.3a) and two records can share both `start_ts` and `span_id`, so a partial ordering breaks
  byte-identity silently. Note that "an unchanged store" needs no qualification here: `export` writes
  nothing into `raw/`, so a second run reads byte-for-byte what the first one read.
- [x] 5.2a Never rewrite `spans.csv` in place even though the receiver is stopped: write the full result
  to a uniquely named temporary file in the same directory and move it into place with one
  replace-if-exists rename, so a crash mid-write leaves the previous complete file rather than a
  truncated one and any reader sees a complete file at every moment.
- [x] 5.2b **Refuse while the receiver is live.** Before reading or writing anything, run the §7 identity
  probe for this store. When a live receiver for this store answers — or, on the collector branch, the
  supervising process of the continuously running flatten step — refuse **non-fatally** with one line
  naming `/ptp:telemetry stop`, noting the receiver can be started again afterwards or will auto-start on
  the next epic command (§7a). Write no `spans.csv` and no temporary file, and **never stop the receiver**:
  `export` declines, it does not terminate anything. Record the rationale in the skill so the restriction
  is not read as an oversight: `export` is a rare, user-initiated repair-and-reconcile operation and is
  never reached from a pipeline command, so requiring a stopped receiver costs one command and removes
  the need for any live-rewrite coordination at all — **no** CSV-writer lock, **no** regeneration control
  request on the loopback endpoint (which keeps only its identity/health role, 2.1a), **no**
  snapshot-versus-live-append ordering rule, and **no** monotonic-visibility invariant.
- [x] 5.2b1 State the **match rule this refusal uses, and why it is looser than `start`'s**, since with
  the lock gone the probe is the only thing between the replace-rename and a live appender. `start`
  requires a full identity match **including the launch token**, which presupposes an intact lockfile;
  `export` must **not** require the token, because the row-losing case is a live receiver for *this*
  store whose lockfile was deleted — the token cannot match, and a token-strict rule would let `export`
  proceed and overwrite rows appended after its read. So `export` refuses whenever the listener
  identifies itself as a **ptp receiver reporting this store's `telemetry.root`**, lockfile present or
  not, token matching or not. A non-ptp process, or a ptp receiver reporting a different
  `telemetry.root`, writes none of these files and does **not** block `export`. On the collector branch
  this matches on **identity alone, whatever the supervisor's `healthy` verdict** (1.4a) — an unhealthy
  supervisor is still a process whose flatten step can resume appending mid-rewrite.
  **Name the ports probed**, since "run the identity probe" is not specific enough to be implemented
  safely: both the initial check and 5.2b3's pre-rename check probe the configured `telemetry.port`
  **and, when the lockfile records a different port, that port too**. Probing only the configured port
  would technically satisfy 5.2b while racing the very writer 7.4b exposes — an old-port receiver still
  fed by an unchanged exporter endpoint re-creates its lockfile naming its real port, which helps
  nothing unless `export` reads it. Record the residual
  limit rather than claiming it away: a receiver for this store on a non-configured port **and** with no
  lockfile is undiscoverable to the lifecycle rules and equally undiscoverable here.
- [x] 5.2b2 Document the recovery sequence **with its precondition**, or the refusal reads as a bug: the
  §7a preamble re-starts the receiver on the next funnel command, so `stop` → *any funnel command* →
  `export` is refused again. The documented order is `stop` → `export` with **no** funnel command
  between them, naming `telemetry.mode=off` as the way to guarantee that when it cannot be assured.
- [x] 5.2b3 Treat 5.2b's refusal as a **check at an instant, not an exclusion held for the run**, and
  state the residual window rather than implying it is closed: a concurrent session can auto-start a
  receiver, or an already-live one on another port can take its first batch, *after* `export` probed and
  began reading. Bound it two ways. Stage **every** output CSV to its temporary file first, then run the
  identity probe **once, after all staging and before the first replace-rename**, and only then perform
  the renames; if a receiver for this store has appeared, abort — delete all temporary files,
  leave every `spans.csv` untouched, emit the same `/ptp:telemetry stop` message. The ordering is
  load-bearing, not incidental: probing before *each* rename could only catch a receiver after earlier
  outputs were already replaced, making "every `spans.csv` untouched" unkeepable for a multi-file
  export. This converts most of
  the window into a clean refusal. Then record the rest honestly: a receiver appending between that
  final probe and the rename loses those rows *from the CSV only*, since it appends to `raw/` in the
  same write path and `export` never writes there, so the next `export` restores them and **no telemetry
  is lost**. Scope the partition claim to match: it is over **the raw records observed while staging**,
  not over whatever the store holds when the rename lands — a receiver that starts, appends, and stops
  entirely *between* the two probes is seen by neither, so its records are simply absent from this
  regeneration and present in the next one. Same bounded cost, same reason. Do **not** close this with a store-scoped writer lock held across the export: that is the
  coordination protocol 5.2b deleted, and it would trade a regenerable view's brief staleness for
  cross-process mutual exclusion, a lock that can go stale, and a crashed-`export`-blocks-the-receiver
  failure mode.
- [x] 5.2c Tolerate a torn line in the read, since a receiver may have been killed between an entry's two
  halves: skip an incomplete or unparseable **trailing** line, and skip-and-count a malformed
  **interior** line rather than aborting — the same torn-line tolerance slice 1 requires of ledger
  readers. State the consequence honestly instead of "left for the next `export`, so nothing is lost":
  the raw store is append-only and immutable, so **nothing ever completes or repairs a torn entry** and
  no later `export` recovers it. It is **unrecoverable telemetry loss**, bounded to the one record in
  flight when the receiver died.
- [x] 5.2c1 Stop that loss propagating, which is the part a reader-side tolerance cannot do: a receiver
  appending to an existing raw file **begins its append on a fresh line**, emitting a leading newline
  when the file does not already end with one. Without it the next good record is concatenated onto the
  torn fragment and lost too, turning one lost record into two — and the corruption is silent, since the
  fused line simply fails to parse.
- [x] 5.3 Make re-attribution a **CSV-level outcome only**: a record whose raw line lives under
  `_unattributed/raw/` but whose run is now resolvable appears in its epic's `spans.csv`, and
  `_unattributed/spans.csv` is regenerated to hold only what is still unresolved. Raw lines never move,
  are never duplicated, and are never marked — only the CSV placement changes.
- [x] 5.4 **Verify:** with the receiver stopped, run `export` twice and diff the outputs — byte-identical.
  Also confirm every file under every `raw/` directory is byte-identical across both runs and that no
  file was added to or removed from any `raw/` directory, since `export` writes nothing there.
- [x] 5.5 **Verify:** delete `spans.csv`, run `export`, and confirm full reconstruction from the raw store.
- [x] 5.6 **Verify the refuse-while-live check:** with the receiver listening, run `export`; confirm it
  refuses with the single message naming `/ptp:telemetry stop`, that no `spans.csv` and no temporary file
  was written anywhere in the store, and that the receiver is still listening. Then run
  `/ptp:telemetry stop`, run `export`, and confirm it succeeds — the documented stop → `export` → restart
  recovery path. Then the two branches 5.2b1 distinguishes, which the identity-match wording otherwise
  leaves unchecked: with the receiver listening, **delete its lockfile** and confirm `export` still
  refuses and writes nothing; and with the configured port held by an unrelated process (no ptp
  receiver for this store), confirm `export` proceeds normally. In the deleted-lockfile case, confirm
  the 7.4a self-heal then restores the lockfile so `/ptp:telemetry stop` can verify and terminate the
  receiver and a following `export` succeeds — that state must not be a dead end.
- [x] 5.7 **Verify:** correct the `tool_class` table, run `export`, and confirm every affected row is
  reclassified from the preserved raw values and that no raw line was rewritten, added, or moved.
- [x] 5.8 **Verify the global contract**, which otherwise has tasks but no checks. With two epic stores
  and a non-empty `_unattributed/`: run `export` and confirm both epics' `spans.csv` **and**
  `_unattributed/spans.csv` are all rewritten; confirm a record whose raw line is under
  `_unattributed/raw/` and whose run is now resolvable appears in its epic's CSV and no longer in
  `_unattributed/spans.csv`, with its raw line unmoved; and confirm `export --rebuild` and
  `export <selector>` are each rejected with no CSV anywhere modified.
- [x] 5.8a **Verify whole-trace reconciliation across batches**, the deferral 3.4 makes to `export` and
  which no check currently exercises: deliver one trace's spans in **two separate batches** such that
  the first batch's visible spans group to one run but the complete trace does not fit that run's
  window; confirm the eagerly written rows reflect the ingest-time grouping, then run `export` with the
  receiver stopped and confirm the whole trace is re-resolved from the complete raw store — landing
  together in the correct epic's CSV or in `_unattributed/spans.csv` per 3.4's rule — with no raw line
  rewritten, added, or moved.

## 6. Add `/ptp:telemetry setup`

- [x] 6.1 In `skills/ptp-telemetry/SKILL.md`, add the `setup` methodology: render the proposed
  `settings.local.json` `env` block as a diff, write only on explicit confirmation, preserve every other key,
  and refuse — without overwriting — a file that does not parse as JSON or whose root is not an object.
  Mirror `/ptp:config`'s writer posture rather than inventing a second one.
- [x] 6.1a Name the **target file**: `setup` writes the **local** project settings file
  `<repo>/.claude/settings.local.json` — never `~/.claude/settings.json` and never the shared
  `<repo>/.claude/settings.json`. "Writes `settings.local.json`" is not a specification; there are four
  layers, and two properties are required at once. Per-repository, because the telemetry store is
  per-repository and a user-global write would enable emission in every repository the user opens. And
  **untracked**, because the block carries the ingestion credential (6.2) and the shared project
  settings file is the one a team commits — writing the secret there would contradict the
  never-committed guarantee 2.1c1 makes for the credential file itself. Reconcile
  `.claude/settings.local.json` into `.gitignore` before writing, the same managed-line way 2.1c
  reconciles the store's policy file — and, because ignoring a path does not untrack a file git already
  tracks, **refuse non-fatally** (writing nothing) when that file is already tracked, saying it must be
  untracked first. A secret written into a tracked file while claiming it is ignored is a false
  guarantee.
- [x] 6.2 Specify the block contents exactly, key by key: `CLAUDE_CODE_ENABLE_TELEMETRY="1"`,
  `OTEL_EXPORTER_OTLP_PROTOCOL="http/json"` (or the protocol the spike selected),
  `OTEL_EXPORTER_OTLP_ENDPOINT="http://127.0.0.1:<resolved telemetry.port>"`,
  `OTEL_BSP_SCHEDULE_DELAY="5000"`, `OTEL_EXPORTER_OTLP_HEADERS="x-ptp-store-token=<token>"` reading
  the **per-store ingestion credential** from `<telemetry.root>/.ptp-telemetry-credential`, reusing it
  when present and, when absent, generating it **provisionally in memory** for the diff only (task
  2.1c1), and `OTEL_LOGS_EXPORTER="otlp"` + `OTEL_TRACES_EXPORTER="otlp"` — per spike/OUTCOME.md §1,
  `CLAUDE_CODE_ENABLE_TELEMETRY=1` alone selects no exporter and emits nothing, so these two are
  required for emission (`OTEL_METRICS_EXPORTER` stays unset; they do not join the four-key preamble
  gate in 7a.1). Seven keys, not five. State why the delay
  is present: the ~60s default silently discards the tail of a short run, which looks like
  present-but-incomplete data rather than missing data.
- [x] 6.2a Specify merge semantics: touch only those seven keys; leave every other `env` key and every
  key outside `env` untouched; when one is already present with a different value show old and new in
  the diff and change it only on confirmation; and call out a higher-precedence layer that already
  defines one rather than silently writing a shadowed value. State that the endpoint does **not** track
  `telemetry.port` afterwards — changing the port means re-running `setup` — so "I changed the port and
  telemetry broke" is documented rather than discovered.
- [x] 6.3 In `skills/ptp-run-at-model/SKILL.md`, amend the never-write-a-setting hard rule to name
  `/ptp:telemetry setup` as its **only** exception, stating that it is confirm-first and limited to the
  telemetry env block. Do not weaken the rule for any other setting, command, or automatic path; leave
  the `fast:` preflight purely advisory. State that the §7a auto-start preamble is **not** a second
  exception: it writes no setting and never invokes `setup`.
- [x] 6.3a On a confirmed write, have `setup` state that the block takes effect at process start, so the
  session that just ran it must restart before spans are emitted. This is the same condition the §7a
  preamble detects from the live environment.
- [x] 6.3b Extend the confirm-first rule to the credential and **both** `.gitignore` files, not just
  `settings.local.json`: persist the credential only **after** confirmation, and perform each
  reconciliation after confirmation but **before** writing the file it protects — the store's
  `<telemetry.root>/.gitignore` before the credential, and the **repository-level `.gitignore`**
  covering `.claude/settings.local.json` (6.1a) before that settings file — so neither secret is ever
  briefly tracked. Show both reconciliations in the diff. Otherwise "writes nothing without
  confirmation" is false the moment `setup` needs a credential for its diff.
- [x] 6.4 **Verify:** declining the confirmation leaves `settings.local.json` byte-identical **and leaves
  `.ptp-telemetry-credential`, `<telemetry.root>/.gitignore`, and the repository-level `.gitignore` each
  still absent or byte-identical**; confirming in a
  store whose slice-1 `.gitignore` lacks the credential rule upgrades that file in place, preserving
  every pre-existing line, before the credential is written; confirming
  preserves all pre-existing keys; the amended hard rule names exactly one exception.

## 7. Add the sink lifecycle

- [x] 7.1 Add `start` to the skill: launch the receiver in the background and write the lockfile at the
  stated path `<telemetry.root>/.ptp-otel-sink.pid` — in the store root so it follows a customized
  `telemetry.root` — recording pid, port, start time, `started_by` ∈ `manual|auto`, a **launch token** minted at start, the
  **OS-reported process start time** (and the executable path where obtainable) so a recorded pid can be
  told apart from a later process that reused it, which is what makes 7a.8's cheap cache validation an
  actual pid-reuse guard rather than a re-read of an unchanged file — a
  separate value from the store's ingestion credential, which is minted at `setup` and outlives every
  process — and the repository root and `telemetry.root` the receiver was started with.
- [x] 7.1a0 Have `start` perform the store's managed `.gitignore` reconciliation (2.1c's policy: add
  missing managed lines, preserve everything else) **before** it writes the lockfile. Leaving this to
  `setup` and to the receiver's gated write does not cover the manual-start-without-`setup` path this
  change explicitly supports: with no credential file every batch is rejected at 2.1d, before the 2.1c
  policy write is ever reached, so the store can end up holding a `.ptp-otel-sink.pid` — pid, launch
  token, absolute paths — that nothing has ignored. Whoever creates the file protects it.
- [x] 7.1a Resolve the receiver script from the **installed plugin directory**, not from the consuming
  repository: `scripts/ptp-otel-sink.js` ships inside the ptp plugin and does not exist in a consumer
  repo. Report a clear non-fatal error when it cannot be located rather than assuming a
  repository-relative path.
- [x] 7.1b Refuse `start` non-fatally, naming `telemetry.mode`, when the mode is not `on` — so the
  manual path cannot bring up a receiver that slice 1's gate would forbid from writing.
- [x] 7.1c Apply the **port-migration check inside `start` itself**, before the port probe, so a manual
  `/ptp:telemetry start` after a `telemetry.port` change is protected identically to the auto-start
  path: when the store's lockfile names a **live, identity-matching** receiver on a **different** port,
  start nothing, do not overwrite that lockfile, and report that it must be stopped first. Putting this
  check only in the preamble would let a manual `start` find the new port free, launch a second
  receiver for one store, and destroy the only record of the first.
- [x] 7.2 Make `start` idempotent by **probing the port for identity, not occupancy**: treat the port as
  "already up" only when the listener answers the health probe as a ptp sink whose token matches the
  lockfile and whose repository root and `telemetry.root` match this invocation. A served port that is
  anything else — an unrelated process, or a sink started for another repo or store — is a reported,
  non-fatal conflict naming `telemetry.port`, and no second listener is started on it. Occupancy alone
  is not sufficient: it would silently deliver a second repository's spans into the first repository's
  store. State that this holds identically whether `start` was typed by the user or reached through the
  auto-start preamble (§7a), so no sequence of ptp commands can produce a second listener per store
  **while the store's lockfile is intact**. State that boundary rather than claiming an absolute 7.10a
  itself contradicts: with the lockfile **deleted** *and* `telemetry.port` changed, a manual `start`
  finds the new port free and a second *listener* does come up (7.10a) — which is exactly the sequence
  that verification exercises. What stays unconditional is the single-**writer** guarantee of 2.1b1's
  port-drift gate: only the receiver on the currently configured port ever writes, so the store keeps
  one writer even in the state where it briefly has two listeners.
- [x] 7.3 Distinguish two lockfile states rather than conflating them. **Stale** — recorded process not
  live *and* recorded port unserved — is treated as absent and replaced, so a crashed receiver never
  permanently blocks a restart. A lockfile whose recorded port is served by a **live but non-matching**
  listener is **not** replaced: doing so would discard the only record of what is running while that
  listener still holds the port. Report that as a conflict needing explicit resolution and start nothing.
- [x] 7.4 Report a bind failure (e.g. port in use by an unrelated process) rather than retrying silently;
  point at `telemetry.port` as the remedy.
- [x] 7.4a **Self-heal a missing lockfile in the receiver**, or a deleted lockfile is an unrecoverable
  state: `export` refuses (it detects the live receiver by reported `telemetry.root` alone, 5.2b1) while
  `stop` — which verifies against the recorded pid, port, and token — finds nothing, reads it as
  already-stopped, and terminates nothing, leaving the user unable to export **and** unable to stop the
  receiver through ptp. So before answering its identity/health response (2.1a) the receiver checks that
  its lockfile exists and still describes it, and atomically rewrites it from its own in-memory launch
  state when it is absent or mismatched — with **every** field the original carried: pid, port, start
  time, `started_by`, launch token, repository root, `telemetry.root`, **and the OS-reported process
  start time and executable path** (7.1). Dropping those last two would leave a healed lockfile that no
  longer supports 7a.8's process-identity comparison, quietly demoting the pid-reuse guard back to a
  bare pid check. Retain them from launch or re-obtain them, so a repair never degrades the file. Same posture as 2.1c's "a policy file deleted mid-epic comes back on the
  next write". 5.2b1's looser rule stays as the safety net for the window before this runs.
- [x] 7.4a1 Because the heal fires on a **mismatched** lockfile too, not only an absent one, have
  **every** lifecycle caller **re-read the lockfile after any probe that may have triggered it** and
  verify token / pid / port / paths against the **reloaded** contents — never against what it read
  before probing. Otherwise the heal is defeated exactly when it succeeds: `start` compares the response
  to a stale token, decides the listener is foreign, and launches a second receiver for the store on the
  new port; `stop` rejects a receiver whose lockfile it just caused to be repaired. Reload **before**
  deciding to start, to stop, or to report a conflict (7.1c, 7.2, 7.3, 7.5, 7.5a).
- [x] 7.4b Run that same self-heal **before every gated batch write**, exactly as 2.1c runs the
  store-policy write — not only on an identity probe. This is what keeps the "live on a non-configured
  port with no lockfile" limit harmless rather than a hole: a receiver in that state that is **writing**
  restores its own lockfile within one batch, so the lockfile names its real port again and `export`'s
  lockfile-driven check finds it; one that is **not** writing races with nothing. Without it, changing
  `telemetry.port` while an exporter still posts to the old endpoint would leave a live appender that
  `export` cannot see — it probes only the new port, finds it free, and rewrites the CSVs underneath the
  writer, which is exactly the race the stopped-receiver rule exists to remove.
- [x] 7.5 Add `stop`: verify first — pid live, listener on the recorded port answering the health probe,
  token matching — and terminate only on a match, then remove the lockfile. On any mismatch report the
  lockfile as stale or mismatched and remove nothing automatically: pids are reused, and killing a
  stranger's process is worse than leaving a stale file. Tolerate an already-stopped receiver.
- [x] 7.5a Do **not** treat an **absent** lockfile as "nothing is running", or 7.4a's self-heal is
  unreachable from `stop`: the heal fires on the identity probe, and a `stop` that reads the missing
  lockfile and returns never probes, leaving the deleted-lockfile state as dead as before (`export`
  refusing, `stop` reporting nothing to do). With no lockfile, probe the configured `telemetry.port` for
  a listener reporting **this store's** `telemetry.root`. Nothing answers → genuinely stopped, report
  that. One answers → its self-heal has just rewritten the lockfile, so reload it and run the ordinary
  7.5 verification before terminating. Never kill on a port answer alone — the pid-reuse protection
  stays in force.
- [x] 7.6 Extend `status` with the preflight verdict, enumerating its reported set **once** so no other
  task implies a different list: the **four-key env agreement verdict** 7a.1 step 3 gates on, reported
  per key rather than as one boolean — enable flag present, live endpoint versus
  `http://127.0.0.1:<resolved telemetry.port>`, live protocol versus the one that shipped, and the
  credential — since 7a.8c requires `status` to report a **protocol** mismatch and an endpoint/port
  mismatch, which a bare "is the env set" would not surface; is the receiver listening, was it
  auto-started and when, is the lockfile stale, the **ingestion-credential match verdict** (including
  the "no credential file in this store" state) reported **without printing the value**, and any
  `OTEL_BSP_SCHEDULE_DELAY` drift — non-gating per 7a.1 step 3 and therefore visible only here — and,
  **on the protobuf branch, the supervisor's `healthy` verdict** (1.4a), without which a live collector
  with a dead flattener would be reported as a working sink, which is exactly what 1.4a forbids. On the
  JSON branch that verdict is the single process's own liveness and adds no separate line. Keep
  `status` read-only — it must not start or stop anything, write a file of its own, change lifecycle
  state, or run the auto-start preamble. State the one qualification rather than claiming an absolute
  the 7.4a self-heal contradicts: `status`'s identity probe **may cause the receiver to repair its own
  lockfile**, because the receiver repairs it before answering any probe. That is a receiver-owned
  write, not a command-owned one, and it beats the alternative — a `status` that reports a stale
  lockfile it quietly refused to let be fixed. Have `status` report when the probe repaired it, so the
  state it leaves differs visibly from the state it found rather than silently.
- [x] 7.7 Add the hard rules that **no ptp command stops the receiver automatically** and **none
  requires it to be running**, naming the single lifecycle dependency that runs the other way so the
  rules are not read as contradictory: `/ptp:telemetry export` requires the receiver to be **stopped**
  and refuses while it is live (5.2b) — it never terminates it, and it is not a pipeline command, so no
  pipeline command stops or requires the receiver. Add that `start` / `stop` / `status` remain available as the manual
  override — `stop` to take down an unwanted receiver, `status` to inspect it, `start` to bring it up
  explicitly. Record the orphan tradeoff honestly: nothing auto-stops the receiver because no ptp step
  observes session end, so the orphan is made *visible* instead — one listener maximum via the port
  probe **while the store's lockfile is intact** (7.2's qualification, not an absolute; with the
  lockfile deleted and the port then changed a second listener can exist, and what holds
  unconditionally there is the port-drift gate's single *writer*), `started_by=auto` plus the start
  time in the lockfile, and `status` reporting both.
- [x] 7.8 **Verify:** `start`; `start` again (no second process); kill the process leaving the lockfile;
  `start` (replaces the stale lockfile); `stop`. Then, with telemetry on and the port held by an
  unrelated process so the start must fail, run a ptp command and confirm its terminal state is
  unchanged and its output differs by at most the one advisory line.
- [x] 7.9 **Verify:** hold the port with an unrelated listener and confirm `start` reports a conflict
  rather than no-opping. Start a receiver for store A, then run `start` from a repository resolving to
  store B and confirm it reports a conflict and starts no second listener. Then — the part the conflict
  report cannot cover — post a batch carrying **B's** ingestion credential to A's port and confirm A
  writes nothing for it: no raw line, no CSV row, no `_unattributed` record. Then, in a store where
  `setup` was never confirmed so no credential file exists, `start` manually, post a batch, and confirm
  it is rejected too — a missing credential must not mean "no check configured" (2.1d). Kill a receiver, have an
  unrelated process take its pid, and confirm `stop` refuses to terminate it and removes nothing.
- [x] 7.10 **Verify:** with the receiver listening, set `telemetry.mode=off`, post a batch, and confirm
  no NDJSON line, CSV row, or directory is created. After the receiver has already written at least one
  batch, delete the store's `.gitignore` / `.gitattributes`, post another batch, and confirm both are
  recreated with every managed line — `*.ndjson`, `.ptp-telemetry-credential`, `.ptp-otel-sink.pid`,
  `*.csv` kept — the every-write rule, not a first-write-only one. Then confirm the two existing-file
  behaviors 2.1c distinguishes: an already-compliant policy file is left byte-unchanged, an existing
  `.gitattributes` is never rewritten, and an existing `.gitignore` missing a managed line gains **only**
  that line with all its other content preserved.
- [x] 7.10a **Verify the two-writer sequence cannot happen (2.1b1, 2.1b2):** with a receiver live on
  `4318`, delete its lockfile, change `telemetry.port` to `5000`, and run `/ptp:telemetry start`
  manually so a second receiver comes up on `5000`. Then post a batch to `4318`. Confirm the old
  receiver writes **nothing** — no raw line, no CSV row — and does **not** rewrite the lockfile, so the
  lockfile keeps naming the `5000` receiver and `export` probes a stable port. Confirm a batch posted to
  `5000` is written normally.
- [x] 7.11 **Verify:** with a receiver live on `4318`, change `telemetry.port` to `5000` and run
  `/ptp:telemetry start` **manually**; confirm nothing is started, the existing lockfile is intact, and
  the report names the running receiver.

## 7a. Auto-start the receiver from a shared preamble

The user must not have to type `/ptp:telemetry start` before every epic. The start is idempotent and
writes no Claude Code setting, so it is safe to automate. `setup` is **not** — it writes `settings.local.json`
— so it stays manual and confirm-first per task 6. Do not conflate the two.

- [x] 7a.1 In `skills/ptp-telemetry/SKILL.md`, define the **telemetry auto-start preamble** as a single
  named, referenceable step, in the same single-source-of-truth style as `ptp-branch-guard`. Steps, in
  this fixed order — and the order is load-bearing, not incidental:

  1. Resolve `telemetry.mode` with the slice-1 forgiving reader and **return immediately** when it is
     not `on` — no port probe, no file touch, no process, no output.
  2. Apply task 7.1c's **port-migration check**: when the store's lockfile names a **live,
     identity-matching** receiver on a **different** port, start nothing, leave that lockfile intact,
     and advise stopping it before the port change takes effect. This runs **before** step 3, because a
     port change is exactly when the live endpoint stops matching — an endpoint-first order would
     return at step 3 and make this branch unreachable.
  3. Verify **read-only** that the telemetry env is in force **in the running process**
     (`CLAUDE_CODE_ENABLE_TELEMETRY` and the `OTEL_*` endpoint the exporter actually reads — not merely
     the block's presence in `settings.local.json`, which takes effect only at process start) **and that it
     agrees with the resolved port** (live `OTEL_EXPORTER_OTLP_ENDPOINT` equal to
     `http://127.0.0.1:<resolved telemetry.port>`, protocol as shipped). When it is not, emit one
     non-blocking advisory and return without writing anything — naming `/ptp:telemetry setup` when the
     block is absent from `settings.local.json`, a Claude Code restart when it is present on disk but absent
     from the live environment, and a re-run of `setup` plus a restart when the endpoint no longer
     matches the port. Gate on exactly **four** keys — enable flag, endpoint, protocol, and the
     ingestion credential in `OTEL_EXPORTER_OTLP_HEADERS`, which must match the store's recorded one.
     The credential belongs in the gate because the receiver (2.1d) rejects every batch failing it:
     without it the preamble would start a healthy-looking listener that records nothing, the exact
     outcome this gate exists to prevent. Report the credential verdict in `status` **without printing
     its value**. `OTEL_BSP_SCHEDULE_DELAY` deliberately does **not** gate: a wrong delay costs
     tail latency, not emission, and refusing to start over it would discard data still being sent. Its
     drift is reported by `status` instead.
  4. Probe `127.0.0.1` on the resolved `telemetry.port` — one **pre-launch** attempt, 250 ms timeout, no
     retries — returning silently only when the listener **identifies itself** as this store's ptp sink,
     and emitting one advisory when the port is served by anything else.
  5. Otherwise perform the §7 idempotent start with `started_by=auto`, then poll the identity endpoint
     for readiness within the capped window of 7a.7b: silent when it answers in time, one non-blocking
     advisory when the start fails or the cap elapses.
- [x] 7a.2 State the hard rule that the preamble never delays the command beyond its bounded probe
  budget and single bounded readiness window (7a.7b) — outside those it never waits on the receiver —
  and never retries, never STOPs, never alters
  a terminal state, and is never a precondition — and that it never writes a Claude Code setting and
  never invokes `setup`.
- [x] 7a.3 State the setup/start asymmetry and its reason, so a later reader does not "simplify" it away:
  `setup` writes a Claude Code setting and therefore stays the manual confirm-first exception to
  `ptp-run-at-model`'s never-write-a-setting rule; `start` writes no setting at all — only
  telemetry-store metadata, namely the store's managed `.gitignore` lines (7.1a0) and its own pidfile.
  Automating the start is not permission to automate `setup`.
- [x] 7a.4 State why the env check gates the start: auto-starting a receiver for a session that was never
  configured to emit into it would produce exactly the orphaned-listener-with-no-data failure the
  explicit-lifecycle posture existed to prevent. State that this is why the check reads the **live
  process environment** rather than `settings.local.json` — the session in which `setup` was just confirmed
  has the block on disk and no exporter, and is precisely the session that must not get a listener.
- [x] 7a.5 In `skills/ptp-run-at-model/SKILL.md`, invoke the preamble in the same per-invocation slot the
  `fast:` preflight occupies — after step 4 (role resolution), before the slice-1 ledger open and before
  step 5 (the main run), so the receiver is listening before the run it observes emits spans.
  **Reference** the preamble; do not restate the mode gate, the env check, the probe, or the lockfile
  rules.
- [x] 7a.5a Have the preamble's `telemetry.mode` resolution be **shared with the ledger-open gate that
  immediately follows it** at the same boundary, not repeated. Slice 1 guarantees its single layered
  config read is the only filesystem read the off path performs; an independently-resolving preamble
  would make the off path perform two, breaking that guarantee. Resolve once, reuse for both.
- [x] 7a.6 Add a bullet to that skill's `## Hard rules` that the auto-start never delays past its
  bounded readiness window, never waits on the receiver outside it, never alters the relayed terminal state, and writes no
  setting.
- [x] 7a.6a **Amend slice 1's fire-and-forget statement in `skills/ptp-telemetry/SKILL.md` in place**
  so the shipped contract carries one reconciled rule rather than two conflicting ones. Slice 1 requires
  every telemetry error swallowed with output identical to telemetry-off and forbids delaying past the
  write; this change adds one advisory line and one bounded readiness wait. The reconciled rule: **data
  writes stay exactly as slice 1 specifies** — silent, swallowed, non-delaying; **lifecycle preflight**
  (the preamble only) may additionally emit at most one actionable advisory line and consume the single
  bounded readiness window. Nothing else changes. Slice 1 owns that statement, so amend it there rather
  than stating a second, competing rule elsewhere. Carry the same amendment at the **spec** level: this
  change's `specs/telemetry/spec.md` has a `## MODIFIED Requirements` section restating slice 1's
  `Telemetry writes are fire-and-forget and never fail a ptp command` requirement in full with the
  narrowing folded in. Without it the archived capability would keep slice 1's unqualified wording
  beside this slice's advisory — the two-conflicting-rules outcome this task exists to prevent, merely
  moved from the skill to the spec. The skill amendment and the spec `MODIFIED` block are one change,
  never two.
- [x] 7a.7 State that `/ptp:telemetry` itself does not run the preamble (it does not use
  `ptp-run-at-model`), which is what keeps `status` strictly read-only.
- [x] 7a.7a State the coverage gap honestly instead of writing "every ptp command", and count **as of
  after slice 1 lands**, since slice 1 adds `commands/telemetry.md` (today's tree is 43 files with six
  non-referencing; that addition makes the seventh): 37 of the 44 files
  in `commands/` reference the skill. Enumerate the **seven** that do not with a verdict each —
  `/ptp:telemetry` itself, outside the funnel **by design** per 7a.7 so `status` stays read-only, plus
  `/ptp:config`,
  `/ptp:status`, `/ptp:update`, `/ptp:version` are read-only or trivial and need no receiver;
  `/ptp:archive-and-deploy` reaches the preamble through the commands it delegates to; and
  `/ptp:analyze` does substantial main work **outside** the funnel, so a session running only
  `/ptp:analyze` auto-starts nothing. Record that last one as an accepted, bounded gap.
- [x] 7a.7b Express "never delays" as a bound rather than an absolute, since a probe and a process
  launch cannot cost nothing: **at most two pre-launch probes** — one conditional old-port identity
  probe when the store's lockfile names a different port (7a.1 step 2), then, only if the sequence
  continues, one configured-port probe — each a single attempt with a 250 ms timeout and no
  retries. A one-probe budget cannot satisfy the migration branch and the configured-port check in one
  invocation. After a
  launch, wait for readiness **on a 250 ms start-to-start poll cadence whose interval contains that
  poll's own 250 ms timeout, for at most 8 attempts, under a hard 2-second deadline, whichever comes
  first** — the real numbers the run-at-model delta requires, stated so they cannot overrun each other
  — by polling the identity endpoint — not
  "launch and proceed", which would defeat the reason the receiver is started here at all, since a
  process that has not yet bound its socket drops the run's first spans. When the cap elapses first,
  emit the single advisory and proceed; never extend the wait, retry the launch, or block the spawn.
- [x] 7a.8 Allow, as a MAY, caching an observed "already listening" result so the preamble costs at most
  one probe per session on the hot path — but **not** an unqualified session-long cache: a receiver can
  be stopped or crash mid-session, and a stale cache would leave a later funnel command believing one is
  up when 7a.9's own case says it should start one. A TTL alone is not sufficient — an externally
  killed receiver must be noticed on the **next** funnel command, which 7a.8a asserts, not merely when
  the TTL expires — so accepting a cached result also requires a **cheap identity validation**, not a
  live pid alone (pids are reused, which is why 7.5 verifies before killing): the store lockfile must
  still exist, name a live process, and carry the same launch token, repository root, and
  `telemetry.root` the cached result was recorded against. Any mismatch invalidates the cache and
  forces the full identity probe. **Those fields are not evidence about the process**, though — they are
  contents of an unmodified file and re-read identically whichever process now holds the recorded pid,
  so on their own they do **not** deliver the pid-reuse protection this check claims. Bind the pid to
  the process too: record an **immutable live-process property at start** — process start time, plus the
  executable path where available — and compare it on validation. Unobtainable or mismatched → discard
  the cache and run the full probe. A fresh identity-endpoint response is always an acceptable
  substitute for the cheap check. Also require a short
  bounded TTL and invalidation on `/ptp:telemetry stop`, on a `telemetry.port` / `telemetry.root`
  change, and on any observed health or delivery failure.
- [x] 7a.8a **Verify:** with the cache warm, run `/ptp:telemetry stop` (and separately, kill the
  receiver), then run another funnel command; confirm it does not trust the stale cache and brings the
  receiver back up.
- [x] 7a.8b **Verify:** change `telemetry.port` without re-running `setup` and confirm no receiver is
  started on the new port and the advisory names `setup` + restart. With a receiver live on the old
  port and the port then changed, confirm the preamble reports the existing receiver, leaves its
  lockfile intact, and starts nothing. Run a session containing only `/ptp:analyze` and confirm no
  receiver is auto-started and the command is unchanged.
- [x] 7a.8c **Verify the remaining gate branches**, which the credential and protocol keys otherwise
  lack: with the enable flag and endpoint correct but the live protocol wrong, and separately with the
  `x-ptp-store-token` header absent or not matching `<telemetry.root>/.ptp-telemetry-credential`,
  confirm no receiver is started, exactly one advisory naming `setup` + restart is emitted, and
  `/ptp:telemetry status` reports the mismatch **without printing the credential value**. Also confirm
  `status` reports `OTEL_BSP_SCHEDULE_DELAY` drift, which is non-gating but must stay visible.
- [x] 7a.9 **Verify:** with `telemetry.mode` unset, a ptp command performs no probe, starts no process,
  and is byte-identical to today. With mode on and the block absent from `settings.local.json`, the advisory
  names `setup` and `settings.local.json` is byte-unchanged. With mode on and the block present on disk but
  absent from the live process environment, no receiver is started and the advisory names a Claude Code
  restart. With mode on and the env in force, the first ptp command brings the
  receiver up with `started_by=auto` and several further commands leave exactly one listener. With the
  port held by an unrelated process, the command completes unchanged apart from the advisory.
- [x] 7a.10 **Verify:** the preamble's steps appear in exactly one file
  (`skills/ptp-telemetry/SKILL.md`), and `skills/ptp-run-at-model/SKILL.md` references it rather than
  duplicating them.

## 7b. Expose the new subcommands in `commands/telemetry.md`

Slice 1 shipped `commands/telemetry.md` accepting exactly one subcommand, `status`. Without this task
`setup`, `start`, `stop`, and `export` are specified in the skill but unreachable from the command.

- [x] 7b.1 Extend the accepted-subcommand set to `status`, `setup`, `start`, `stop`, and `export`, and
  update the `argument-hint` frontmatter and the description accordingly. Keep the command a thin
  wrapper: it dispatches to the `ptp-telemetry` skill and does **not** restate the skill's methodology,
  the store layout, the CSV schema, the `tool_class` table, or the lifecycle rules.
- [x] 7b.2 Document in the `argument-hint` that `export` takes **no flag and no argument** (task 5.0a),
  and state in `## Hard rules` that `status` and `export` never start or stop the
  receiver — `export` refusing while one is live rather than stopping it (task 5.2b) — that `setup`
  writes only on confirmation, and that `/ptp:telemetry` runs no auto-start
  preamble (§7a.7).
- [x] 7b.3 **Verify:** every subcommand named in `skills/ptp-telemetry/SKILL.md` is accepted by
  `commands/telemetry.md` and vice versa, with no third list of subcommands anywhere.

## 8. Bring `scripts/` under the packaging protections

- [x] 8.1 Add `scripts/*.js text eol=lf` to the root `.gitattributes`, beside the existing
  `workflows/*.js` pin and above the repository-wide default. Leave both existing entries unchanged.
- [x] 8.2 Extend the `ptp-workflow-cache-heal` glob to cover cached `scripts/*.js` as well as cached
  `workflows/*.js`. Keep it idempotent, keep it a safe no-op when the cache is absent, keep it a plain
  shell step rather than a `Workflow()` call, and keep the logic in that one skill.
- [x] 8.3 Document why: a helper script is not subject to the named-workflow validator, but it is
  subject to the same carriage-return injection, and a stray `\r` fails in a way that is hard to
  diagnose.
- [x] 8.4 **Verify:** `git check-attr eol` reports `eol: lf` for **the executable this branch actually
  ships** — `scripts/ptp-otel-sink.js` on the JSON branch, the recorded `scripts/` flatten helper and
  supervisor on the protobuf branch (1.4a) — and `git check-attr eol -- workflows/ptp-full-apply.js`
  still reports `eol: lf`. Checking the Node receiver's path unconditionally would pass vacuously on the
  branch where that file does not exist, leaving the shipped helper unprotected.

## 9. Register `telemetry.port`

- [x] 9.1 Add `telemetry.port` (integer, default `4318`, jsonPath `["telemetry","port"]`) to the
  registry in `skills/ptp-config/SKILL.md`, reusing the existing `telemetry` parent shape validation and
  parent-creation clause rather than adding a second one.
- [x] 9.2 Update the parameter-count sentence, the Step-2 menu, the Step-4 integer value-selection
  subsection (rejecting non-integer, zero, negative, and out-of-TCP-range values), the error-handling
  table, and the hard rules.
- [x] 9.3 Update `commands/config.md`'s description, prose, and hard rules.
- [x] 9.4 Add the forgiving reader for `telemetry.port` to `skills/ptp-telemetry/SKILL.md` with slice
  1's **layered** posture, not a jump to the default: an invalid layer (missing file/key, parse error,
  non-integer, out of TCP range) is **ignored**, leaving whatever an earlier layer validly resolved, and
  `4318` applies only when no layer supplied a valid value — so a valid global port survives an invalid
  project one, exactly as `telemetry.mode` and `telemetry.root` behave. Never throw, never STOP.
- [x] 9.5 **Verify:** every enumeration in `skills/ptp-config/SKILL.md` lists the same parameter set.

## 10. Documentation and version bump

- [x] 10.1 Document `setup` / `start` / `stop` / `export` in the README, plus `telemetry.port` and the
  Node prerequisite for the receiver. State that `export` takes no flag and no argument, that it always
  re-derives every `spans.csv` globally, and that it requires the receiver to be **stopped** — the
  stop → `export` → restart sequence being the documented repair path when a CSV is damaged or a
  mapping-table fix needs applying. State its precondition too (5.2b2): run `export` directly after the
  `stop`, because any ptp command in between auto-starts the receiver again and `export` refuses;
  `telemetry.mode=off` first is the way to be sure.
- [x] 10.2 Add the opt-in walkthrough in order — configure, run `setup` **once** and confirm, restart
  Claude Code so the `env` block takes effect, do ptp work, read the CSV — with no per-epic `start`
  step. State the restart explicitly, and that until it happens the preamble advises it rather than
  starting a receiver. State that the receiver auto-starts from then on,
  that `start` / `stop` / `status` remain the manual override, that `setup` is never automatic because
  it writes a Claude Code setting, and how to opt back out (`telemetry.mode=off` disables the
  auto-start; `/ptp:telemetry stop` takes down a running receiver). Note that nothing auto-stops the
  receiver and that `status` reports an auto-started receiver's provenance and start time.
- [x] 10.3 Add the `spans.csv` 26-column reference and the `tool_class` bucket list.
- [x] 10.4 Document the `otelcol-contrib` alternative sink, stating that the store layout, ledger, and
  CSV schema are identical under it.
- [x] 10.5 State that `/ptp:telemetry setup` is the single, confirm-first exception to ptp's
  never-write-a-Claude-Code-setting rule.
- [x] 10.5a Document the per-store ingestion credential, since it is a new secret file appearing in the
  user's own repository: its path `<telemetry.root>/.ptp-telemetry-credential`, that `setup` creates it
  once and reuses it afterwards, that it is gitignored and must not be committed or shared, that the
  receiver rejects every batch **that reaches its write path** without it — a batch stopped by the
  earlier mode or port-drift gate being accepted and discarded rather than rejected, nothing written
  either way — (which is what keeps a second repository's spans out of this store), and that a mismatch is why the preamble may advise re-running `setup` plus a restart.
  Note that `status` reports its match verdict without printing its value.
- [x] 10.6 Bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` in lockstep and add
  the README version-history entry.

## 11. Verification (maps to `proposal.md > Success criteria`)

- [x] 11.1 Run `npx -y openspec validate 0032_02_otel-sink-and-csv --strict` and confirm it passes.
- [x] 11.2 Confirm the spike outcome is recorded and the shipped sink matches it.
- [x] 11.3 Confirm the receiver binds only `127.0.0.1` and that start/stop/idempotent-start/stale-
  lockfile/auto-start all behave as specified.
- [x] 11.4 After a one-time confirmed `setup`, in a Claude Code session started **after** the write,
  run a real ptp command **without** running
  `/ptp:telemetry start` and confirm the receiver came up by itself and `spans.csv` contains rows whose
  `span_kind` separates LLM from tool spans and whose `tool_class` separates `search` from `build_test`.
- [x] 11.5 Confirm `spans.csv` has exactly the 26 documented columns in order, starting with
  `schema_version`.
- [x] 11.6 Confirm `export` is byte-identical across two runs with the receiver stopped, that it leaves
  every `raw/` file byte-unchanged, and that it refuses with the `/ptp:telemetry stop` message — writing
  nothing and stopping nothing — while a receiver is live, including when that receiver appears only
  after `export` has started reading (5.2b3's pre-rename re-probe aborts rather than racing).
- [x] 11.7 Confirm no ptp command stops the receiver automatically or requires it to be running (the one
  lifecycle dependency being `export`, which requires it **stopped** and refuses rather than stopping
  it), that the auto-start
  preamble is defined in exactly one file and referenced from `ptp-run-at-model`, and that with
  `telemetry.mode` off **no pipeline command and no auto-start preamble** probes a port or starts a
  process. Scope that claim rather than writing "no command": `/ptp:telemetry status`, `export`, and
  `stop` probe regardless of mode by design (7.6, 5.2b, 7.5a) — a receiver still running after the mode
  was switched off is precisely what they exist to reveal and take down. None of them starts a process.
- [x] 11.8 Confirm `setup` writes nothing without confirmation, preserves other keys, is never invoked by
  the auto-start preamble or any other automatic path, and that the never-write-a-setting rule still
  holds everywhere else with `setup` named as its only exception.
- [x] 11.9 Confirm `git check-attr` reports `eol: lf` for both `scripts/*.js` and `workflows/*.js`, and
  that the self-heal glob covers both.
- [x] 11.10 With `telemetry.mode=on` (the mode gate runs first, so with it off the batch is accepted and
  discarded before the credential is examined — nothing is written either way), confirm a batch carrying
  another store's ingestion credential — and one carrying none, in a
  store where `setup` was never confirmed — is rejected before anything is written: no raw line, no CSV
  row, no `_unattributed` record, and no directory or policy file created (2.1d0, 7.9).
