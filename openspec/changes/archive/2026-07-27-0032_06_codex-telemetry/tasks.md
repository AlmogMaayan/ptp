# Tasks — 0032_06_codex-telemetry

**Goal:** Make Codex time answerable at the fidelity `0032_05_codex-telemetry-scope-spike`'s decision
record supports — without ever writing a user-global Codex configuration.

## Decision resolution (recorded by task 1.3)

`0032_05_codex-telemetry-scope-spike/decision.md` was read at its **canonical** path (the change is not yet
archived) and selects exactly one outcome:

> **Selected outcome: 1 — repository-scoped mechanism.** → **Shape R is live.**

**Shape C (coarse attribution) was not selected**, and every clause describing it has been deleted from
this file, `proposal.md`, `design.md`, `TLDR.md`, and the spec deltas. `brainstorm.md` and `effort.md` are
historical and are deliberately left untouched.

| Recorded field | Value (from the decision record) |
|---|---|
| Codex CLI version pinned | `codex-cli 0.145.0` — **matches** the installed `codex --version` (exit 0), so task 1.2 passed |
| Configuration target | the Codex CLI's **`-c` / `--config` per-invocation override** carrying dotted `otel.*` keys, appended to the `codex exec` invocation. **No Codex configuration file of its own**, and no `~/.codex/config.toml` write of any kind |
| Join key | the ledger run's **existing `run_id`**, transported as `-c otel.environment="<run_id>"` → resource attribute `env` on both signals (task 3.3 **case (a)**; no new field on either record) |
| Routing discriminator | resource attribute **`service.name` = `codex_exec`**, Codex-emitted, on every record of both signals |
| Column mapping | `model` available; `tool_name` available; `tool_class` derives `other`; `input_tokens` / `output_tokens` available in the source data; **`cost_usd` unavailable** |

## ✅ RESOLVED — blocking prerequisite BP-1 is now satisfied (recorded by task 1.6)

**This change stopped at task 1.6 on its first apply run. That stop was correct and is preserved below as
the record of why. BP-1 has since been satisfied by the separately authorized baseline change
`0032_07_raw-record-service-name`, so this change resumed at task 2.1 with its group-1 re-fit already
done, exactly as the stop clause below prescribes.**

`openspec/changes/0032_07_raw-record-service-name/bp1-satisfied.md` records the evidence:
`scripts/ptp-otel-sink.js`'s `projectSource` now returns a **third raw-only `extras` key,
`service_name`**, read from the OTLP **resource** scope specifically (so a record-level attribute of the
same name cannot shadow it) and persisted verbatim inside every raw entry's `record` object. The
discriminator is therefore recoverable from the persisted raw record, which is exactly what BP-1
required. Two consequences this change honors:

- **No field was added by this change.** `0032_07` authored the persistence under its own authorization;
  `0032_06` only *reads* `service_name`. The 26 CSV columns and `RECORD_SCHEMA_VERSION` are untouched.
- **Absent-key reader rule** (`bp1-satisfied.md` §(d)): a raw line written before `0032_07` carries no
  `service_name` key at all. A reader SHALL treat an **absent** key as equivalent to an **empty** field
  and SHALL NOT use key presence as the discriminator test. Section 3's routing does exactly that: both
  shapes mean *carrying no discriminator*, which sends the group to `_unattributed/`.

The prerequisite was re-opened through a separately authorized change, as the record demanded — never by
filing it as a note, never by routing on a substitute, and never by re-opening the configuration-scope
question.

<details>
<summary>The original stop, preserved verbatim</summary>

The decision record labels **BP-1** a **blocking prerequisite** and states the obligation imperatively:

> **BP-1 — the routing discriminator is not persisted.** `service.name = codex_exec` is established and
> separable on the wire (§3b) but is **dropped** by `scripts/ptp-otel-sink.js`'s `projectSource`, which
> writes only the 26 projected fields plus `bash_command` and `raw_span_name` (§3a). Persisting it is a
> **change to the baseline raw record requiring separate authorization**, escalated here and **not
> authored here**. **`0032_06_codex-telemetry` SHALL stop and report before implementing the routing that
> depends on it, and SHALL NOT file this as an out-of-scope note, SHALL NOT route on the configuration
> path or on the span-name/attribute catalogue instead, and SHALL NOT re-select the coarse outcome to work
> around it.**

BP-1 is **unmet**: `service.name` is still not persisted, and this change's own global constraints forbid
extending the baseline raw record here. Section 3's routing therefore has nothing record-level to route
on, and the only ways to "implement around it" — the negative predicate, the configuration path, or the
span-name catalogue — are each forbidden by name. The prerequisite is re-opened through a **separately
authorized baseline change** that persists the discriminator; when that lands, this change resumes at
task 2.1 with its group-1 re-fit already done.

</details>

**Not stopped for anything else.** Tasks 1.1, 1.2, 1.4a and 1.6a all passed. Every other escalation the
record carries (**A-1 … A-8**) is labelled an **advisory consequence**, is recorded as an out-of-scope
note in `design.md` §1a.7, and would not have stopped the change.

---

**Architecture:** Shape R — the repository-scoped fine-grained slice — is implemented in sections 2–6.
Sections 8–9 close it out.

**Tech stack:** Markdown prompt contracts, the Codex CLI's `-c otel.*` per-invocation override, slice 2's
receiver on the recorded `http/json` branch, `ptp-codex-mode`'s existing resolvers.

## Global constraints

- **Depends on `0032_01_agent-telemetry-tracking`** (run ledger, `cli=codex` shell-out windows, fixed
  record fields including `run_id`), **`0032_02_otel-sink-and-csv`** (receiver, per-repository
  store/port/credential, the 26-column span record and `spans.csv`, the `setup`/`status` commands this
  extends, the global `export`, the recorded `http/json` OTLP encoding), and
  **`0032_05_codex-telemetry-scope-spike`** (the decision record that selected this slice's shape). Do
  not redefine any of them.
- **No user-global Codex configuration is written, for any reason.**
- **No new ptp run gate.** `codex.mode` remains the only authority over whether Codex runs. A
  telemetry-wiring opt-in — here, the repository-scoped telemetry-consent record the selected
  no-configuration-file mechanism requires — is not one: it changes the row set, never whether Codex ran.
- **No schema extension.** A need for a new field on the baseline raw record or the ledger record is
  escalated to a separately authorized change, never authored here.
- **No re-litigating the configuration-scope question.** The recorded outcome — repository-scoped — is the
  one binding answer, and an unmet prerequisite is re-opened through a separately authorized change rather
  than answered by revisiting the selection.
- Telemetry never fails, blocks, or alters the terminal outcome of any ptp command; the interactive
  `setup` write is the baseline's existing carve-out and may non-fatally refuse, always leaving files
  intact.
- The `codex exec` command line changes only by the invariant relaxation the decision record explicitly
  decided and documented (transcribed by task 1.5) — never by an exception invented here.

---

## 1. Read the decision and re-fit these artifacts (gates every later section)

- [x] 1.1 Read the decision record at its canonical path
  `openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md`, falling back to the archived copy
  `openspec/changes/archive/<archive-date>-0032_05_codex-telemetry-scope-spike/decision.md` — resolve the
  active path first and the archived path second, and treat the record as absent only when **neither**
  exists, since the record travels with its change folder and that slice may already be archived. If it is
  absent, or selects no outcome (including because the Codex CLI was unavailable), or does not select
  exactly one of the two permitted outcomes, **STOP** and report — do not guess a shape.
  **Result:** resolved at the canonical path; selects exactly one outcome — **1, repository-scoped
  mechanism**. No stop.
- [x] 1.2 Compare the Codex CLI version the record pinned against the installed version. On a mismatch,
  stop and report rather than proceeding on an answer about a different build. If the installed version
  cannot be obtained at all — `codex` absent from `PATH`, or the version query failing — the comparison is
  neither equality nor mismatch, so **STOP** and report that too rather than proceeding unchecked. This is
  a distinct state from the predecessor's unavailable-CLI rule: there the spike selects no outcome, here a
  selected outcome cannot be confirmed to describe the build this repository would run.
  **Result:** pinned `codex-cli 0.145.0`; installed `codex --version` → `codex-cli 0.145.0`, exit 0.
  Equality. No stop.
- [x] 1.3 Record the live shape — **R** (repository-scoped) — in `proposal.md`, `design.md`, `TLDR.md`,
  this file, and the spec deltas, and **delete the unselected shape's clauses** from all of them, so what
  is implemented and reviewed is single-shaped. The re-fit covers exactly those five forward-looking
  artifacts. `brainstorm.md` and `effort.md` are historical records of how this slice was reached and are
  left untouched — rewriting the brainstorm would destroy the record of why two shapes were planned.
- [x] 1.4 Transcribe from the record into `design.md` exactly what shape R needs and nothing more —
  **decision-owned facts only**, since the record owns the observations and the selection, while task 2.2
  is where this change derives and pins the canonical rendering from them: the selected configuration
  target with the observed configuration keys and precedence behind it, the attribution mechanism (`run_id` correlation with
  the window as a consistency check, or window containment under a proven-scoped configuration), the
  positive Codex-origin discriminator and whether it is recoverable from the persisted raw record, the
  extraction by which the **correlation value** is resolved into the raw record's existing `run_id` field
  at ingest and re-resolved the same way on a later `export` — the record treats that re-resolvability as
  decisive, and a mechanism needing a new raw-record field was a no-go there, so transcribe the extraction
  rather than assuming one — and the span-name→`span_kind` catalogue with its `tool_name` / `tool_class` /
  `model` sources plus the per-field paths for `input_tokens`, `output_tokens`, and `cost_usd`, noting
  each individually since availability is per column. The re-fit to the selected mechanism's **form**
  covers sections 2, 5 **and 6** — the documentation must describe what was actually written, so under the
  recorded no-configuration-file mechanism the README and `commands/telemetry.md` document the
  telemetry-consent record, the credential source, and the per-invocation wiring rather than a
  configuration file. Re-fit sections 2 and 5 to the recorded target's **form**: the file-shaped clauses of
  section 2 (parse-refusal, managed-key replacement, absent-file creation) and checks 2–4 of section 5
  apply where the selected mechanism is a persistent repository-scoped configuration file — including where
  a per-invocation environment variable or argument merely *names* a file ptp writes, in which case they
  bind to that file and 1.5's relaxation covers the wiring that names it. Where the record selected a
  per-invocation mechanism with **no** Codex configuration file of its own, do **not** stop — that would be
  a criterion invented after the decision. Instead give the consent somewhere durable to live: `setup`
  records it in a repository-scoped ptp telemetry-consent record under `<telemetry.root>`, written only on
  confirmation under the same managed-key / parse-refusal / create-on-confirmation posture; the `codex exec`
  construction appends the recorded wiring only while that record says consent was given; and `status`
  reads it as the configuration-present check. Never infer consent from the credential file (that
  configures a user who declined) and never wire unconditionally (that makes declining meaningless). State
  that this record is **not** a gate over whether Codex runs — it decides only whether telemetry wiring is
  appended to an invocation `codex.mode` already decided to make, so it cannot disagree with `codex.mode`;
  a run without consent simply yields no Codex rows. Implement exactly one contract; never both.
- [x] 1.4a Record which of the **two** origin-evidence cases is live, and route section 3 accordingly:
  a **record-level origin discriminator** established by the predecessor's paired comparison against a
  real Claude-originated record **and** recoverable from the persisted raw record → route section 3 by it;
  established by that same paired comparison but **not** recoverable from the persisted raw record → a
  blocking prerequisite, which task 1.6 **SHALL** act on by stopping this change before any dependent
  implementation begins. There is no third case: the predecessor's
  contract makes the discriminator's **existence and separability** a selection criterion for shape R in
  its own right, satisfied neither by the mechanism's invocation-level scoping nor by mere presence on
  Codex records, so a record that found no such discriminator would not have selected the repository-scoped
  outcome at all. Accordingly, a record that names shape R while recording **no** record-level
  discriminator is internally inconsistent: **STOP and report** per 1.1 rather than routing on the
  configuration path, on an observed span-name/attribute catalogue, or on any other substitute — inventing
  a separator the record never established is exactly what the predecessor forbids, and re-opening the
  configuration-scope question to work around it is forbidden by 1.6. Keep the two live cases apart: the
  record keeps them separate because only the second is repairable by a separately authorized baseline
  persistence change, while the first needs no repair at all. The span-name/attribute catalogue the record
  captured remains in scope **only** as the `span_kind` mapping source (section 4) — never as origin
  evidence, since it separates kinds of Codex work rather than Codex records from Claude records.
  **Result: the SECOND case is live** (`design.md` §3, resolution note). The record establishes
  `service.name = codex_exec` by paired comparison against a real Claude-originated record (§3b, E8) — so
  the record is internally consistent and shape R was legitimately selected — but §3a records it as **not
  recoverable from the persisted raw record**, since `projectSource` writes only the 26 projected fields
  plus `bash_command` and `raw_span_name`. The record escalates this as **BP-1, a blocking prerequisite**.
  Section 3 was therefore **not** routed and **not** implemented on the first apply run; task 1.6 acted
  on the label. **Superseded by `0032_07_raw-record-service-name`:** the discriminator is now recoverable
  from the persisted raw record (raw-only key `service_name`), so the **FIRST** case is now live and
  section 3 routes by it — see the ✅ RESOLVED block at the top of this file.
- [x] 1.5 Transcribe the invariant accounting: if the selected mechanism relaxes the "no telemetry flag,
  environment variable, or argument is added to any `codex exec` invocation" rule, state exactly what is
  added and cite the record's decision. If it relaxes nothing, state that the command line stays
  byte-identical.
  **Result: the invariant IS relaxed, narrowly and explicitly** (`design.md` §2a). Added: repeated `-c`
  arguments confined to the `otel.*` key space — `-c otel.environment="<run_id>"` and
  `-c 'otel.exporter={"otlp-http"={endpoint="http://127.0.0.1:<port>/v1/logs",protocol="json",headers={"x-ptp-store-token"="<credential>"}}}'`
  — and **nothing else**: no environment variable, no configuration file, no key outside `otel.*`.
  Appended only when telemetry is on, so the command line stays byte-identical whenever `telemetry.mode`
  is off or the consent record records no consent. Implemented in the canonical flag-append rule in
  `skills/ptp-codex-mode/SKILL.md`.
- [x] 1.6 Classify every escalation the decision record carries **by the label the record itself gave
  it**, and honor that label. The record states the obligation imperatively; this slice SHALL NOT
  downgrade it:
  - **Advisory consequence** → record it here as an explicit out-of-scope note, not as work to do, and
    proceed. Missing token/cost fields and a span-name-mapping shortfall are of this kind — a column
    shortfall does not veto a demonstrated mechanism.
  - **Blocking prerequisite** → **STOP and report before implementing the dependent part**; filing it as
    an out-of-scope note is forbidden. A Codex-origin discriminator present on the wire but **not
    recoverable from the persisted raw record** is of this kind and blocks section 3's routing outright,
    since that routing cannot be implemented without it. An unresolved residual encoding re-check (1.6a)
    likewise blocks the shape-R ingest path.
  Do **not** re-open the configuration-scope question to work around an unmet prerequisite: the recorded
  outcome answers it and stays the one binding answer, and the prerequisite is re-opened through a
  separately authorized change. An escalation the record left unlabelled is treated as **blocking**, never
  as advisory.
  **Result: one blocking prerequisite, UNMET at the time → this change STOPPED** (see the ✅ RESOLVED
  block at the top of this file, which records both the stop and its later satisfaction by
  `0032_07_raw-record-service-name`). Full classification of every escalation the record carries, under the record's own labels:

  | Escalation | Record's label | Handling here |
  |---|---|---|
  | **BP-1** — `service.name = codex_exec` established and separable on the wire but **not recoverable from the persisted raw record** | **blocking prerequisite** | **Was UNMET → STOP.** Not filed as a note; not routed around via the configuration path, the span-name catalogue, or the negative predicate; the configuration-scope question was not re-opened. Re-opened as the separately authorized baseline persistence change `0032_07_raw-record-service-name`, which landed — **BP-1 is now SATISFIED** and section 3 routes by the persisted `service_name` |
  | **A-1** — the endpoint path is used verbatim; `setup` must configure the full `/v1/logs` and `/v1/traces` paths | advisory consequence | noted (`design.md` §1a.7); folded into task 2.1 as a recorded fact, not new work |
  | **A-2** — `span_kind` is `other` for every Codex record today, and the LLM columns are gated on `LLM_KINDS` | advisory consequence | noted; extending the mapping is task 3.7's already-planned work, routed through a separately authorized change where it would touch the schema |
  | **A-3** — `cost_usd` has no Codex source | advisory consequence | noted as an out-of-scope gap; no field added, no silent Codex exception to the baseline's LLM-row rule |
  | **A-4** — `tool_class` derives `other` for Codex | advisory consequence | noted |
  | **A-5** — `otel.span_attributes` reaches spans only | advisory consequence | noted |
  | **A-6** — trace volume (932 spans for one trivial turn) | advisory consequence | noted; task 2.1 defaults to the log signal and treats the trace exporter as opt-in |
  | **A-7** — privacy surface (`user.email`, `user.account_id`, `prompt`, `arguments`, `output`) | advisory consequence | noted |
  | **A-8** — the header name arrives lower-cased | advisory consequence | noted |

  **No escalation the record left unlabelled was found**, so the treat-unlabelled-as-blocking rule was not
  reached. The record's `ptp.cli` *not determined* result (§3c) is explicitly a **non-criterion
  observation**, not an escalation; it is recorded in `design.md` §1a.5 as a fallback the successor would
  itself have to establish.
- [x] 1.6a If the record carried a **residual encoding re-check** — recorded as a blocking prerequisite
  because `0032_02_otel-sink-and-csv`'s OTLP encoding decision was still unrecorded when the spike ran —
  resolve it now against the branch that slice ultimately recorded. A match clears the prerequisite and is
  noted with both encodings named; a mismatch, or a baseline encoding decision still unrecorded, leaves it
  unmet and **STOPs** per 1.6.
  **Result: the record carried NO residual encoding prerequisite, so 1.6a is not triggered and adds no
  stop.** The record evaluated Q5 under task 6.2's **"baseline encoding already recorded"** criterion
  state, not the two-candidate state: `0032_02_otel-sink-and-csv/spike/OUTCOME.md` had already recorded
  that *"the `http/json` branch ships"*, and the spike observed `Content-Type: application/json` with
  plain OTLP/JSON bodies on **every** captured request (configuration
  `otel.exporter.otlp-http.protocol = "json"`; emitter `OTel-OTLP-Exporter-Rust/0.31.0`). **Both encodings
  named: baseline `http/json`, observed `application/json` OTLP-JSON — they match.** The record states
  outright that *"there is no residual encoding prerequisite"* and instructs this slice to record that
  rather than search for one.
- [x] 1.7 **Verify:** the five re-fit artifacts of 1.3 name exactly one shape; no clause of the unselected
  shape survives in any of them; every shape-R detail cites the decision record rather than restating a guess; every escalation
  carries the record's own label; no blocking prerequisite was filed as a note; any unmet prerequisite
  stopped the change rather than being noted, worked around, or answered by re-opening the
  configuration-scope question; and the record-level origin discriminator 1.4a resolved is named explicitly
  in `design.md`, with no routing rule anywhere substituting the configuration path, the span-name
  catalogue, or any other non-record-level evidence for it.
  **Result: verified.** `proposal.md`, `design.md`, `TLDR.md`, this file, and the three spec deltas name
  **shape R** and shape R only; the surviving occurrences of the word "coarse" are (a) resolution metadata
  stating it was **not** selected, (b) verbatim quotation of BP-1's own prohibition, (c) the
  predecessor-owned counterfactual explaining why no third route exists, and (d) one historical
  planning-alternatives note — none of them a clause to implement. Every transcribed shape-R detail in
  `design.md` §1a cites the decision record by section and experiment id. Every escalation carries the
  record's own label (table under 1.6); no blocking prerequisite was filed as a note; the one unmet
  prerequisite stopped the change rather than being noted, worked around, or answered by re-opening the
  configuration-scope question. The record-level origin discriminator — resource attribute
  `service.name = codex_exec` — is named explicitly in `design.md` §1a.5 and in §3's resolution note, and
  no routing rule anywhere substitutes the configuration path, the span-name catalogue, or any other
  non-record-level evidence for it. `npx -y openspec validate 0032_06_codex-telemetry --strict` passes.

---

## Sections 2–6 — shape R, the selected outcome

## 2. Extend `setup` with the Codex configuration step

*__Form re-fit (task 1.4, `design.md` §1a.2).__ The record selected **M1 — the per-invocation `-c` /
`--config` override carrying dotted `otel.*` keys** — a mechanism with **no Codex configuration file of
its own**. Wherever the clauses below say "the selected target", read **the repository-scoped ptp
telemetry-consent record under `<telemetry.root>`**: that is what `setup` writes on confirmation, what the
file-shaped rules (parse-refusal, managed-key replacement, absent-file creation) bind to, and what
`status` reads as the configuration-present check. No Codex configuration file is written anywhere. The
`codex exec` construction appends the recorded `-c otel.*` wiring only while that record says consent was
given. Implement exactly this one contract; never both.*

- [x] 2.1 In `skills/ptp-telemetry/SKILL.md`, add a second `setup` step that renders the Codex OTel
  wiring recorded in the selected **repository-scoped** target as a diff — the exporter plus its **trace
  and log** signals pointed at `127.0.0.1` on the resolved `telemetry.port`, at the **full** `/v1/logs`
  and `/v1/traces` paths advisory **A-1** requires, since Codex posts to the configured endpoint URL
  verbatim and the baseline receiver accepts only those two exact paths. Per advisory **A-6**, default to
  the **log** signal — which carries the timing data the epic wants — and treat `otel.trace_exporter` as
  opt-in. Enable **no** metrics
  exporter and record why: the baseline receiver serves `/v1/traces` and `/v1/logs` only, so a metrics
  exporter would aim at a route nothing serves. Document version-dependent metrics support as the reason
  metrics are out of scope for this slice, not as a degradation of it.
- [x] 2.2 Derive the exact rendering — table shape, endpoint form, exporter values, header expression —
  from the target and the configuration keys task 1.4 transcribed, and pin it as a
  single canonical block in the skill, and have `setup`'s writer, `status`'s parser, and the README
  example all consume that one definition rather than a conceptual key list.
- [x] 2.3 Make its consent **separate** from the Claude-side `settings.local.json` consent (never call it
  a `settings.json` step — the baseline forbids that target), and have the consent text name what is being
  consented to in the form the mechanism actually has — here, the telemetry-consent record's absolute
  path plus the per-invocation `-c otel.*` wiring it authorizes — and state its scope, never naming a path
  for a Codex configuration file, which this mechanism does not have.
  Because the target is repository-scoped, do **not** carry
  the predecessor's out-of-repository framing or repointing disclosure: that failure mode no longer
  exists and describing it would misstate the design.
- [x] 2.4 Specify that declining the Codex step leaves the target byte-identical while the Claude-side
  setup still completes. Gate the Codex step on the **credential file**, not on the Claude-side answer:
  it proceeds whenever `<telemetry.root>/.ptp-telemetry-credential` exists — including on a re-run where
  the Claude-side write is declined, since the baseline mints the credential once and reuses it — and
  only when no credential file exists does it report that it cannot produce a working configuration,
  write nothing, and mint nothing of its own.
- [x] 2.5 Specify diffing against an existing block in the target rather than silently repointing one
  that may serve another purpose.
- [x] 2.6 Specify **managed-key replacement**: enumerate the keys this change owns, replace exactly
  those, and preserve every other key in the file — **including unmanaged keys inside the same block**.
  Whole-block replacement is forbidden. Refuse — without overwriting — a file that does not parse, reusing
  `/ptp:config`'s writer posture rather than inventing a second one. Specify that an absent file and any
  missing parent directory are created on confirmation containing only the managed block, and that
  declining creates nothing.
- [x] 2.7 Include the store's existing `x-ptp-store-token` credential from
  `<telemetry.root>/.ptp-telemetry-credential` in the rendered wiring — reused, never re-minted,
  and redacted in the diff. State why it is mandatory: of the batches surviving the baseline's
  `telemetry.mode` and port-drift gates, which accept-and-discard ahead of it, the receiver rejects every
  credential-less one before writing anything. Do **not** claim `setup` can detect that a *given* Codex
  will transmit the header — it starts no process — though the record **did** observe the header
  transmitted verbatim by the pinned `codex-cli 0.145.0`, lower-cased (**A-8**), so that much may be
  stated for that version while delivery stays unverified. Protect the credential **at rest**, not only in
  output: under this mechanism no Codex configuration file is written, so the ignored-and-untracked
  precondition has no target and is replaced by disclosing the exposure the record actually names — the
  `-c otel.*` arguments, credential included, are visible in any process listing and in Codex's own
  session record. Say that plainly in the consent text and document the residual exposure rather than
  presenting redacted display as the protection. Describe the result as
  written-but-unverified-end-to-end.
- [x] 2.8 **Verify:** declining leaves the target byte-identical; confirming preserves unrelated keys —
  including an unmanaged key **inside** the managed block, byte-for-byte; a pre-existing block appears in
  the diff; a malformed file is refused without overwrite; an absent file is created; the written
  wiring carries the credential and the diff never prints its value; the credential's residual exposure —
  the `-c otel.*` arguments visible in any process listing and in Codex's own session record — is
  disclosed in the consent text rather than treated as covered by redaction; confirming
  writes the telemetry-consent record and declining writes nothing while `codex exec` stays byte-identical;
  no Codex configuration file is created anywhere; and nothing was written to any user-global path.
  **Result: verified** by a scratch harness driving the shipped `codexSetupPlan` / `codexSetupApply`
  against throwaway stores (no test framework in this repo, per `0032_02`'s and `0032_07`'s apply runs).
  All 21 checks passed: plan-only writes nothing and creates no record; an unmanaged key **inside** the
  record survives byte-for-byte while exactly the seven managed keys are replaced; a pre-existing block
  shows its old value in the diff; a record that does not parse is refused **and left byte-identical**
  by both plan and apply; an absent record plus its missing parent directory are created on
  confirmation only; the rendered wiring carries `x-ptp-store-token` with the store credential while the
  plan output never contains that value; the process-listing / Codex-session-record residual exposure is
  disclosed in the plan rather than treated as covered by redaction; the recorded endpoint is the
  **full** `/v1/logs` path (A-1) on the resolved port; the trace signal is off unless opted in (A-6); no
  metrics exporter is rendered anywhere; every wiring argument is confined to the `otel.*` key space; no
  Codex configuration file and no user-global path is touched; and with no credential file the step is
  `blocked`, writing nothing and minting nothing.

## 3. Implement the Codex attribution join

- [x] 3.1 Route by the **positive record-level origin discriminator** task 1.4a resolved — the one the
  decision record established by paired comparison against a real Claude-originated record and that
  persists into the raw record — never by the absence of a Claude match, and never by the configuration
  path or the span-name catalogue, neither of which is record-level origin evidence. If
  1.4a or 1.6 stopped this change, none of section 3 is implemented. Record the routing rule in the
  same single mapping statement the receiver and `export` share. Explicitly forbid the negative predicate
  ("whatever matches no ledger run is Codex") and record why: a Claude session in this store that never
  ran a ptp command also matches no run, and would be attributed to whichever Codex window overlapped it
  in time. Decide routing at **trace-group scope** before either join, requiring **unanimity**: only a
  group where every member carries the discriminator and every value agrees is routed to the Codex join.
  A group with differing values, **or** with some members carrying it and others carrying none, goes
  **wholly** to `_unattributed/` with every observed value and the count of members carrying none in
  `notes` — never routed on its positive members alone. A record that is neither positively
  Codex-identified nor Claude-attributable goes to `_unattributed/`, never to a window on timestamp
  containment alone.
- [x] 3.2 Join each Codex trace group to its `cli=codex` ledger run by the mechanism the record selected
  — a matching `run_id` with the window as a consistency check, or window containment under a
  configuration the record proved is readable only by ptp-launched invocations — copying `epic`,
  `change_id`, `command`, `phase`, `agent_role`, `agent_label`, and `run_id`. Set `cli=codex`. Populate
  `session_id` with Codex's own session identity as received, empty when absent — recorded because the
  fixed schema has the column, never used as a join key, and never borrowed from the shelling-out Claude
  session.
- [x] 3.3 Inherit exactly these from the baseline, with the candidate set drawn from `cli=codex` windows:
  trace grouping, missing-`start_ts` handling, the total ordering, and single-candidate resolution. Do
  **not** inherit the innermost-window tiebreak on the uncorrelated branch — 3.5 replaces it. A Codex
  trace resolves as one group and is never split; a timestamp-less record is excluded from candidate
  narrowing and inherits its group's attribution. State the one substitution the reuse needs: the
  baseline defines the near-miss set with a `session_id`-matching term no Codex run can satisfy, so for a
  Codex group it is the `cli=codex` runs whose window contains at least one usable-timestamp member, in
  ascending `run_id` order — otherwise the recorded set is always empty.
- [x] 3.4 Take `agent_role` from the ledger run and never infer it from the span, so the read-only
  reviewer stays `codex` and the `main=codex` implementer stays `main`. State why: nothing in a Codex
  span distinguishes them, and collapsing them makes reviewer time unanswerable.
- [x] 3.5 On the **correlated** branch, normalize the correlation value at **group** scope before
  matching, so a per-record decision cannot split a trace: a group carries exactly one value, being the
  value every member carrying one agrees on. Specify that a group whose members carry differing values, or
  in which some carry a value and others carry none, goes **wholly** to `_unattributed/` with every
  observed value in `notes`; that a group in which no member carries one goes there rather than being
  matched by window; and that a group whose single agreed value and window disagree goes there with both
  recorded. On the **uncorrelated** branch, specify that a group fully contained by
  more than one `cli=codex` window goes to `_unattributed/` with the competing `run_id`s in `notes` and
  is **not** resolved by the innermost-window tiebreak — that tiebreak is for nested windows of one
  session, and applying it across concurrent sessions would silently attribute one session's Codex time
  to the other.
- [x] 3.6 Route a span falling outside every window to `_unattributed/` rather than dropping it, and
  state precisely which such records a later `export` can recover: attribution tests `start_ts`, not
  arrival time, so a record whose `start_ts` genuinely lies outside every window is **permanently
  unattributed**. The recoverable cases are those where the *ledger* was unreadable at join time — an
  open line not yet visible, or a torn trailing line. A missing close line is **not** among them: the
  baseline already treats an open run as extending to the present.
- [x] 3.7 Extend the **one** existing source-to-column mapping table with the Codex trace and log shapes
  the record catalogued, so Codex rows' `span_kind` separates LLM from tool time; keep it a single table
  consumed by both the receiver and `export`, preserve the baseline's unknown-name→`other` rule with the
  raw name retained **for groups already identified as Codex by the record-level origin discriminator** —
  scoping it that way because the catalogue maps *kinds of Codex work* and is never itself origin
  evidence, so a group the discriminator did not identify yields no `cli=codex` `other` row — and honor the baseline's rule that `input_tokens`, `output_tokens`, and `cost_usd`
  are populated for LLM rows — sourcing all three from the record. If the record found them
  unobtainable, apply task 1.6's **advisory-consequence** handling — note the gap as out of scope and
  proceed — instead of adding a silent Codex exception or treating it as a reason to stop.
- [x] 3.8 **Verify:** with a synthetic `runs.ndjson` holding one `cli=codex` window, a span inside it
  inherits epic/change id/command/`agent_role=codex`; a span whose `start_ts` is genuinely outside every
  window lands in `_unattributed/` and is **still** unattributed after a later `export`, while an
  in-window span missed only because the run's open line was not yet visible **is** attributed by that
  `export`; a `main=codex` window yields `agent_role=main`; a span not carrying the record-level origin
  discriminator 1.4a resolved goes to `_unattributed/` even when a Codex window overlaps it in time and
  even when its span name falls inside the recorded catalogue — the catalogue never substitutes for the
  discriminator — while a discriminator-bearing group whose span name falls **outside** the catalogue is
  still attributed to Codex and maps to `other` with its raw name retained, that mapping shortfall being a
  recorded advisory gap rather than a stop; a group whose records disagree on
  the discriminator is not split, and a group in which only **some** members carry it goes wholly to
  `_unattributed/` with the missing-member count in `notes` rather than being routed on its positive
  members; Codex rows' `span_kind` separates LLM from tool time; each of
  `input_tokens`, `output_tokens`, and `cost_usd` is populated on Codex LLM rows from its own recorded
  field path and left empty only where the record recorded **that** field as unobtainable — availability
  being per column, so token counts may be present while cost is not — with every empty one named in
  `skills/ptp-telemetry/SKILL.md` and the README as an escalated gap rather than left silent, and Codex
  tool rows leaving all three empty; a stored raw record re-exported after an attribution change is routed
  from its persisted origin evidence rather than its previously projected `cli` value, and its correlation
  value is likewise re-derived from the persisted raw record by the same extraction the receiver used,
  never read back from a previously projected `run_id`; and Codex telemetry that overlaps a ptp window but is not
  the invocation ptp launched is left unattributed — with the correlated branch additionally covering
  missing, wrong, and window-inconsistent `run_id` values, and the uncorrelated branch covering a group
  contained by two concurrent sessions' windows.
  **Result: verified** — 33 checks, all passing, over synthetic `runs.ndjson` ledgers and synthetic OTLP
  bodies driven through the shipped `flattenLogs` / `flattenTraces` / `attributeRecords` / `export`.
  Covered: in-window inheritance of epic / change id / command with `agent_role=codex`; `agent_role=main`
  from a `main=codex` window; a `start_ts` genuinely outside every window staying **permanently**
  unattributed across a later `export`, while a record missed only because the ledger was unreadable **is**
  attributed by that `export`; a non-Codex record with a catalogue-matching span name refused the Codex
  join; a discriminator-bearing group with an **uncatalogued** name still attributed, mapped to `other`
  with its raw name retained; partial presence and differing values each sending the **whole** group to
  `_unattributed/` with `origin-missing=` / `origins=`; missing, wrong, window-inconsistent and
  conflicting correlation values each unattributed with the value(s) and window recorded; the near-miss
  set drawn from `cli=codex` runs; `span_kind` separating LLM from tool time with the per-instance
  `handle_responses` rule; token columns populated from their own Codex paths with `cost_usd` empty and
  Codex tool rows leaving all three empty; a record-level `service.name` failing to shadow the
  resource-scoped one; and re-export routing from the **persisted** origin with the correlation
  re-derived from the persisted record. **One deviation to record, not a drift:** `design.md` §1a.3
  flagged a reconciliation for section 3 to settle — whether a Codex group carrying *no* correlation
  value falls back to window containment. It is settled as the spec delta requires (it goes to
  `_unattributed/`), which makes the **uncorrelated / scoped-configuration branch unreachable** under the
  selected mechanism. The concurrent-windows guarantee is therefore verified in the stronger form the
  implementation actually provides: the innermost-window tiebreak is **never applied to a Codex group at
  all**, verified with two nested concurrent `cli=codex` windows. Settlement documented in
  `skills/ptp-telemetry/SKILL.md` §22.4.

## 4. Write the degradation contract

- [x] 4.1 In `skills/ptp-telemetry/SKILL.md`, document the stages: mode `off` or `auto`-with-CLI-absent
  yields no Codex rows, stated not silent; `required`-with-CLI-absent behaves exactly as the existing
  mode resolution does, with no window and no rows; Codex present with telemetry unconfigured — **or
  configured but credential-rejected** — leaves the wall time preserved **in the ledger** for
  `0032_04_telemetry-report` to present, this change claiming no presentation surface of its own; `codex
  mcp-server` is unused by ptp and out of scope, asserting nothing stronger about it. Metrics are out of
  scope per 2.1. Name the credential case explicitly: it is the one stage that looks identical to success
  from outside, since the receiver rejects those batches without leaving even an `_unattributed` record.
- [x] 4.2 State that the stages are consequences of `ptp-codex-mode`'s existing resolution, reused
  verbatim, and that **no** new ptp authority over **whether Codex runs** is added. Scope the claim to run
  authority exactly, and do not write it as "no new key or decision point of any kind": the user's
  consented exporter block is an opt-in they own, and under a no-configuration-file mechanism the
  telemetry-consent record is a ptp-read **telemetry-wiring** decision point — permitted, because neither
  can cause or suppress a Codex run or disagree with `codex.mode` about whether Codex ran.
- [x] 4.3 Record the rationale for adding no gate: a second authority over whether Codex ran can disagree
  with the first, and the resulting failure is a report that confidently shows zero Codex time when Codex
  ran normally.
- [x] 4.4 In `skills/ptp-codex-mode/SKILL.md`, add a short reference stating that a mode-skipped Codex
  phase produces no Codex ledger run and no Codex span rows, reported through the existing
  non-silent-skip rule. Reference `ptp-telemetry` rather than restating the record shape.
- [x] 4.5 **Verify:** `skills/ptp-telemetry/SKILL.md` documents every stage 4.1 enumerates — mode `off`,
  `auto`-with-CLI-absent, `required`-with-CLI-absent, telemetry-unconfigured, and the
  credential-rejected stage named explicitly as the one that looks identical to success from outside —
  with `codex mcp-server` recorded as out of scope and metrics recorded as out of scope rather than as an
  emptied column; the no-run-gate claim is scoped to **run authority** exactly per 4.2 (not written as
  "no new key or decision point of any kind") and carries 4.3's rationale; `skills/ptp-codex-mode/SKILL.md`
  carries 4.4's short reference, pointing at `ptp-telemetry` rather than restating the record shape; and
  that file's flag-append rule block and three resolver pseudocode blocks differ from their pre-change text
  only by the relaxation task 1.5 recorded, and by nothing else — where 1.5 recorded no relaxation, they
  are textually unchanged and a constructed `codex exec` command line is byte-identical with telemetry on
  and off.
  **Result: verified.** `skills/ptp-telemetry/SKILL.md` §22.7 carries the five-rung ladder — `off` /
  `auto`-with-CLI-absent, `required`-with-CLI-absent, telemetry-unconfigured, **credential-rejected named
  explicitly as the rung that looks identical to success from outside**, and `codex mcp-server` as out of
  scope — with metrics recorded as out of scope rather than as an emptied column. The no-run-gate claim is
  scoped to **run authority** exactly and is explicitly *not* written as "no new key or decision point of
  any kind", and it carries 4.3's rationale (a second run authority yields a report confidently showing
  zero Codex time while Codex ran normally). `skills/ptp-codex-mode/SKILL.md` carries the short reference
  and points at `ptp-telemetry` §22.7 rather than restating the record shape. Its **three resolver
  pseudocode blocks are textually unchanged** (`git diff` touches none of them), and the flag-append
  rule's own fenced invocation line is unchanged; the only addition to that block is the relaxation task
  1.5 recorded, appended as a named sub-block, with the byte-identical-when-off property stated as a
  two-condition rule (`telemetry.mode=on` **and** consent recorded).

## 5. Extend `status` with the Codex preflight

- [x] 5.1 Add four read-only checks: is `codex` on `PATH`; is the configuration present — under the
  selected no-configuration-file mechanism, that check reads the repository-scoped ptp telemetry-consent
  record under `<telemetry.root>`; does the endpoint of the `-c otel.*` wiring that record authorizes
  match the resolved `telemetry.port`, compared at the **full** `/v1/logs` path form advisory **A-1**
  requires; does its
  `x-ptp-store-token` match the store's credential — the last a match verdict with neither value printed, mirroring the
  credential verdict `status` already reports for the Claude side.
- [x] 5.2 Report a port mismatch and a credential mismatch explicitly, and document why the checks exist:
  a `telemetry.port` change after setup leaves a stale endpoint, and a stale or absent credential makes
  the receiver reject every batch — either way Codex spans stop arriving with no error anywhere.
- [x] 5.3 Scope the verdict honestly — all four checks read `PATH` and a file, so a fully-matching result
  reports **configured; delivery not verified**, never that Codex is emitting or the receiver is
  accepting. Do not describe the preflight as detecting rejected batches; it detects a configured value
  that will be rejected.
- [x] 5.4 Report an absent CLI as absent, marking the remaining checks not applicable rather than
  erroring. Keep `status` read-only — it must not invoke Codex and must not write any file.
- [x] 5.5 **Verify:** with a deliberate port mismatch, `status` reports it; with a deliberate credential
  mismatch, `status` reports it and prints neither value; with `codex` absent, it reports absence without
  erroring; in every case no Codex process starts and no file is written.
  **Result: verified** — 8 checks. A deliberate `telemetry.port` change after setup is reported as a stale
  endpoint against the full `/v1/logs` form; a deliberate credential replacement is reported with
  **neither** the old nor the new value appearing anywhere in the output; an absent credential file is
  reported as the reason every batch is rejected; an absent consent record fails the
  configuration-present check and names `/ptp:telemetry setup`; a fully-matching preflight (run with the
  real `codex-cli 0.145.0` on PATH) reports exactly **configured; delivery not verified**; a run with an
  emptied `PATH` reports the CLI absent and marks all three remaining checks `not_applicable` without
  erroring; and a full store snapshot taken across a `status` call is byte-identical.
  **One defect found and fixed during verification:** the preflight's first check originally spawned
  `codex --version`, which both **invoked Codex** (forbidden — the mode gate's probe is a different
  contract in a different command) and failed on Windows, where the CLI is `codex.cmd` and a bare
  `execFileSync('codex')` cannot resolve it — reporting a present CLI as absent. Replaced with a pure
  `PATH` + `PATHEXT` filesystem lookup that starts no process.

## 6. Shape R documentation

- [x] 6.1 In `commands/telemetry.md`, reflect the extended `setup` in the form task 1.4 re-fit it to — the
  second, separately-consented Codex step described as the **repository-scoped telemetry-consent record
  plus the per-invocation `-c otel.*` wiring it authorizes**, never as a Codex configuration file, and the
  credential that wiring carries — and the extended `status` preflight with its four checks and
  its delivery-not-verified verdict.
- [x] 6.2 Document the Codex half of the setup walkthrough in the README, including the separate consent,
  the consent record's repository scope, that the authorized wiring carries the store's ingestion
  credential (value never shown) with its process-listing exposure disclosed, and that declining leaves
  Claude-side telemetry working.
- [x] 6.3 Add the degradation table, including the `required`-with-CLI-absent case and the
  credential-rejected case alongside the unconfigured case, and state that Codex telemetry adds no ptp
  gate and that `codex.mode` is the only authority over whether Codex runs.
- [x] 6.4 **Verify:** `commands/telemetry.md` describes both extended subcommands and names no metrics
  exporter; the README carries the walkthrough, the degradation table, and the preflight section.
  **Result: verified.** `commands/telemetry.md`'s subcommand table now names the Codex preflight under
  `status` and the second, separately-consented step under `setup`, with four new hard rules covering the
  consent record's repository scope, the credential's redaction and exposure, the honest
  delivery-not-verified verdict, and the no-gate claim — and the only occurrence of "metrics" is the
  statement that **no** metrics exporter is ever configured. The README gains
  *"Codex telemetry: the second, separately-consented step"* (the five-step walkthrough, the consent
  record's repository scope, the credential riding on the command line with its value never shown and its
  process-listing exposure disclosed, the opt-out, the no-gate statement, the positive-routing summary,
  the six-row degradation table including the `required`-with-CLI-absent and credential-rejected rows, and
  the named `cost_usd` / `tool_class` / `span_kind` gaps) and
  *"`/ptp:telemetry status` — the Codex preflight"* (the four checks and the delivery-not-verified
  scoping). Neither file describes a Codex configuration file or any user-global path.

---

## 8. Version bump

- [x] 8.1 Bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` in lockstep and add the
  README version-history entry describing the shape that shipped.
- [x] 8.2 **Verify:** both manifests declare the same bumped version and the README version-history entry
  exists.
  **Result: verified.** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` both declare
  **`0.2.8`** (0.2.7 → 0.2.8, in lockstep), and the README version-history table's new top row describes
  the shape that shipped: the repository-scoped per-invocation `-c otel.*` mechanism, the separately
  consented repository-scoped record, positive group-scoped unanimous routing on the persisted
  `service.name` discriminator, `agent_role` from the ledger, the named `cost_usd` gap, the four-check
  read-only preflight, and `codex.mode` remaining the only run authority.

## 9. Verification (maps to `proposal.md > Success criteria`)

- [x] 9.1 Run `npx -y openspec validate 0032_06_codex-telemetry --strict` and confirm it passes.
- [x] 9.2 Confirm the shipped implementation matches the shape the decision record selected, and that
  none of task 1.3's five re-fit artifacts still describes the unselected shape (`brainstorm.md` and
  `effort.md` are historical and excluded).
- [x] 9.3 Confirm no Codex configuration exists at any user-global path as a result of this change.
- [x] 9.4 Confirm no new Codex **ptp** authority over whether Codex runs exists anywhere — in config, in
  any skill, or in any command; a telemetry-wiring opt-in that only changes the row set is not one
  — and that `codex.mode` alone governs whether Codex runs.
- [x] 9.5 Confirm no field was added to the baseline raw record or the ledger record; that every
  escalation the decision carried remains escalated under the record's own label rather than implemented
  here; and that no escalation the record labelled a **blocking prerequisite** was shipped as an
  out-of-scope note — an unmet one must have stopped the change.
- [x] 9.6 With `codex.mode=off`, confirm no Codex rows exist and the absence is stated.
- [x] 9.7 Confirm `/ptp:telemetry status` reports the Codex state without invoking Codex and without
  printing any credential value.
- [x] 9.8 Confirm no ptp command's terminal outcome changed because of telemetry, by exercising the
  bounded set of failure states this slice can reach and comparing each command's terminal outcome against
  its pre-change behavior: the receiver not running; the receiver rejecting the batch for a missing or
  mismatched credential; a Codex record that fails to attribute and lands in `_unattributed/`; a Codex span
  name absent from the mapping table; and the `setup` Codex step declined, refused on an unparseable
  target, or blocked by an absent credential file. In every case the command completes with the outcome it
  had before, and only the row set differs.
- [x] 9.9 Confirm the Codex consent is separate, shows a diff, and leaves the target
  untouched when declined; that a review running Codex produces `cli=codex` rows whose `span_kind`
  separates LLM from tool time and which carry the epic, change id, and command from the ledger window
  with `agent_role=codex` for the reviewer and `main` for a `main=codex` implementer; and that a Codex
  session that is not the one ptp launched produces no rows attributed to any ptp run.

### Section 9 results

- **9.1 — passes.** `npx -y openspec validate 0032_06_codex-telemetry --strict` → *"Change
  '0032_06_codex-telemetry' is valid"*, both before any section-2 edit and after the last one.
- **9.2 — confirmed.** The shipped implementation is shape R and only shape R: a repository-scoped
  per-invocation `-c otel.*` mechanism with no Codex configuration file. The five re-fit artifacts carry
  no clause of the unselected coarse shape (task 1.7's audit stands; the only additions since were the
  BP-1-satisfied notes, which name no shape). `brainstorm.md` and `effort.md` are untouched.
- **9.3 — confirmed.** No code path writes outside `<telemetry.root>`: the only new write target is
  `<telemetry.root>/.ptp-codex-telemetry-consent.json`. A grep over `commands/`, `skills/`, `scripts/`,
  `workflows/`, `agents/`, `README.md`, and `.claude-plugin/` for `~/.codex`, `CODEX_HOME`, or
  `config.toml` returns only **pre-existing read-only references** stating that ptp does *not* override
  the user's own file, plus the transcribed precedence note. Nothing writes one.
- **9.4 — confirmed.** No configuration key was added: `grep -rn "codex\.telemetry|telemetry\.codex"`
  over the shipped surface returns nothing, and `/ptp:config`'s registry is unchanged at nine parameters.
  The consent record is a **telemetry-wiring** decision point that only changes the row set; every
  no-gate statement in this change is scoped to run authority exactly, and `codex.mode` alone governs
  whether Codex runs.
- **9.5 — confirmed.** `CSV_COLUMNS` is still exactly the 26 shipped columns, `RECORD_SCHEMA_VERSION` is
  still `1`, and the raw record still carries exactly three raw-only extras
  (`bash_command`, `raw_span_name`, `service_name`) — all asserted by the harness. No ledger field was
  added. Every advisory (**A-1 … A-8**) remains escalated under the record's own label: A-1 and A-6 are
  honored as recorded facts inside already-planned work, and A-2/A-3/A-4/A-5/A-7/A-8 are named as
  out-of-scope gaps in `skills/ptp-telemetry/SKILL.md` §§10.3/10.4/22.5 and the README. The one **blocking
  prerequisite**, BP-1, was **not** filed as a note — it stopped the change, and was re-opened through
  the separately authorized `0032_07_raw-record-service-name`.
- **9.6 — confirmed.** With `telemetry.mode` not `on` the receiver's pre-body gate accepts and discards
  every batch, so no Codex row can exist; with `codex.mode=off` no Codex process runs at all, and the
  existing non-silent-skip rule states the absence as `Codex phase skipped (mode=off)`. Rung 1 of
  §22.7 records this, and `ptp-codex-mode` now states explicitly that a mode-skipped phase produces no
  ledger run **and no Codex span rows**. The wiring is withheld unless consent is recorded — verified:
  an absent record, and a record missing the consent kind, both yield "not granted".
- **9.7 — confirmed.** The preflight resolves `codex` by a `PATH`/`PATHEXT` **filesystem lookup** and
  starts no process (the `codex --version` spawn was removed during 5.5's verification), reports the
  credential as a match verdict only, and a full store snapshot across a `status` call is byte-identical.
  No credential value appears anywhere in the output.
- **9.8 — confirmed** over the bounded set this slice can reach. Each state returns a **structured
  non-fatal value rather than throwing**, and only the row set differs: no store/config at all → a plan
  result; no credential file → `blocked` (nothing written, nothing minted); an unparseable consent record
  → `refused` with the file byte-identical; a preflight on a bare repository → a full verdict; a Codex
  record that fails to attribute → an `_unattributed/` row, never a drop; a Codex span name outside the
  mapping table → `span_kind=other` with the raw name retained; and an entirely empty ledger → an
  unattributed row rather than a failure. The receiver-not-running and credential-rejected paths are
  `0032_02`'s unchanged, inherited behavior — this change adds no code on either.
- **9.9 — confirmed.** The Codex consent is a separate confirmation with its own diff, and declining
  (plan-only) leaves the target byte-identical and creates nothing. A `cli=codex` window yields rows
  carrying the run's epic, change id, command, phase and agent label, with `agent_role=codex` for the
  reviewer window and `agent_role=main` for the `main=codex` window, and `span_kind` separating
  `llm_request` from `tool` / `tool_result`. A Codex session ptp did not launch produces **no** attributed
  rows in every reachable form: no correlation value, a correlation naming no `cli=codex` run, and a
  correlation whose window does not contain the group — each lands in `_unattributed/` with the evidence
  recorded, never adopted by an overlapping ptp window.
