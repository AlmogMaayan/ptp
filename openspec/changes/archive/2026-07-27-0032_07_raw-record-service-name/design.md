# Design — 0032_07_raw-record-service-name

Drill-down behind `proposal.md > Design`. The change is small; what needs the words is *why* it is read
from the resource scope, *why* it is persisted for every emitter, and *why* the count-of-extras wording
is load-bearing rather than decorative.

## 1. Where the value already is, and where it dies

```
POST /v1/traces                    POST /v1/logs
      │                                  │
flattenTraces                       flattenLogs
  resAttrs = attrsToMap(rs.resource.attributes)   ← service.name is HERE, parsed, today
  attrs    = attrsToMap(span.attributes, {…resAttrs})
      │                                  │
      └──────────► projectSource(source) ◄┘
                     source = { rawName, traceId, spanId, parentSpanId,
                                startMs, endMs, attrs, status }
                     │
                     ├─ record  = the 26 CSV_COLUMNS      ← service.name maps to none
                     └─ extras  = { bash_command, raw_span_name }   ← and to neither of these
                                    │
                                    ▼  ✗ service.name is dropped here (decision record §3a)
                          appendRawEntry(record ∪ extras)
```

Nothing upstream is missing. The value is parsed on every batch, held in `resAttrs`, merged into `attrs`,
and then not written — because `projectSource`'s output shape has no slot for it. That is the whole gap,
and it is why this change is six lines of code rather than a plumbing exercise.

After:

```
      └──────────► projectSource(source)
                     source = { …, attrs, resourceAttrs: resAttrs, status }   ← NEW, optional
                     │
                     └─ extras = { bash_command, raw_span_name, service_name }   ← NEW third key
```

`appendRawEntry` (`scripts/ptp-otel-sink.js:249-256`) already writes
`record: Object.assign({}, record, extras)` inside the typed envelope, so the new key lands in the
persisted record with no serialization change and no risk to the envelope/record structural separation
the spec requires.

## 2. Resource scope, not the merged map — the one real design decision

`attrs` is `attrsToMap(span.attributes, Object.assign({}, resAttrs))`: resource attributes first, then
record attributes written over them. That merge order is correct for the **projected columns** — a span's
own `model` should beat a resource-level one — but it is wrong for a discriminator:

| Read from | A record with no `service.name` of its own | A record carrying `service.name = spoofed` |
|---|---|---|
| merged `attrs` | resource value ✔ | `spoofed` ✘ |
| `resourceAttrs` | resource value ✔ | resource value ✔ |

The second column is not hypothetical harm-modelling — it is what the field would *mean*. Read from the
merged map, `service_name` means "the resource attribute, unless some record overrode it", which is a
different proposition from the one `0032_05` proved separable (§3a: *"Position: resource attribute"*;
§3b's paired comparison was resource-level on both sides). `0032_06_codex-telemetry` routes **positively**
on this value and its own spec forbids routing by absence or by substitute evidence, so the field it
trusts must be the field that was proven. The cost of that precision is one optional parameter and two
call-site lines.

Threading `resourceAttrs` rather than filtering the merged map also keeps the merge itself untouched, so
no projected column's derivation changes.

## 3. Persisted for every emitter, not only for Codex

The tempting narrowing — persist the field only when it says `codex_exec`, or persist a boolean
`is_codex` — is wrong twice over:

1. **It takes `0032_06`'s decision.** What a value means, which values route where, and what an
   unrecognized value implies are that slice's questions. A baseline that stores a verdict instead of an
   observation has answered them silently, and a later Codex build changing its value would then look
   like "no discriminator" rather than "a new value".
2. **It misreads the evidence.** §3b's separability finding is a **value comparison** — `codex_exec` on
   26/26 Codex records vs `claude-code` on 26/26 Claude records — explicitly *not* a presence test. The
   record notes that the ptp-set `env` candidate satisfied test (ii) by **absence** and still failed to
   qualify. Storing presence would preserve the weaker of the two properties.

So the receiver stores what it saw and concludes nothing. That is also what makes the change safe to land
ahead of its consumer: with nothing reading the field, no behavior changes at all.

## 4. Why "exactly three" is the wording, and why the delta is a MODIFIED restatement

The shipped spec says the extras are *"exactly two … so the count is two and not an open list"*, and
`skills/ptp-telemetry/SKILL.md` §10.5 repeats it as *"by exactly two fields"*. The load-bearing property
is not the number — it is that the set is **enumerated and closed**. Going to three preserves it; going
to "an allowlist" or "the resource map" would not, which is the substance of the rejection of options B
and C in `proposal.md`.

Two consequences follow, and both are obligations rather than tidiness:

- **SKILL.md moves with the spec.** The spec states that the exact key names are *"stated once in
  `skills/ptp-telemetry/SKILL.md`"* and that both the receiver and `export` read that one statement. A
  stale "exactly two" there would make that clause false, not merely out of date.
- **The delta MODIFIES rather than ADDS.** OpenSpec's unit of modification is the requirement. An ADDED
  requirement would leave the archived capability asserting "exactly two" beside a requirement adding a
  third — a self-contradiction no reader could resolve. So the delta restates
  `Requirement: A local OTLP receiver flattens spans into the per-epic store` in full with one paragraph
  rewritten and four scenarios added. `0032_02` already restates `0032_01`'s requirement this way, so the
  pattern is this epic's own.

## 5. Compatibility, stated per-surface rather than as one assertion

| Surface | Effect |
|---|---|
| `spans.csv` | none — `CSV_COLUMNS` untouched, 26 columns, byte-identical header |
| Record `schema_version` | unchanged at `1`. The spec ties the version to a **breaking column change**; this is additive, raw-only, and invisible to a reader that does not know the key. Bumping would falsely signal a break |
| Existing raw stores | never rewritten (the store is append-only and immutable by requirement). Old lines lack the key entirely — they read back as `undefined`, **not** `''`, which is why the spec states the reader-side rule (absent key ≡ empty field) rather than relying on the writer-side "never omitted" guarantee that only covers lines written from now on |
| `export` | unchanged. Its re-read copies `CSV_COLUMNS` plus `bash_command`; `collectRawRecords` returns the whole raw object, so `0032_06` can read the new key at export time without a further baseline change |
| Exported `projectSource` | signature-compatible — `resourceAttrs` is optional; a caller omitting it gets `''` |
| Attribution / bucketing | untouched. `attributeRecords` is not modified |

## 6. Verification, given that this repo has no test framework

`scripts/` holds only `ptp-otel-sink.js`, and the module exports `projectSource`, `flattenTraces`,
`flattenLogs`, and `CSV_COLUMNS` precisely so they can be driven directly. Verification is therefore a
scratch Node harness (written **before** the source edit and run to confirm it fails first) that passes
OTLP-shaped bodies — modelled on the decision record's captures: a `codex_exec` resource, a
`claude-code` resource, a resource with no `service.name`, and a shadowing case — **directly** to the
exported `flattenTraces` / `flattenLogs`. No HTTP is involved at that level, deliberately: the harness
checks the projection, which is where the field is dropped today. The HTTP ingest-and-persist path is
checked separately and once, by task 3.3, and the export re-read path by task 3.4 — both through the CLI,
since `appendRawEntry`, `runExport`, and `collectRawRecords` are not exported and must not be exported to
make testing easier. `tasks.md` §1.2 carries the harness verbatim, plus
the closed-set assertion (`Object.keys(extras).sort()` is exactly the three names) and the CSV-invariant
assertion. The harness lives outside the repository tree and is deleted at the end — it is a check, not a
deliverable, and adding a test file would itself be an unauthorized change to a slice that ships none.

## 7. What this change deliberately leaves undone

`0032_05`'s decision record raises eight advisory consequences (A-1…A-8) alongside BP-1. **None** of them
is addressed here: the log-side token aliases (`input_token_count`), the `span_kind` mapping extension
(A-2), `cost_usd`'s absence (A-3), `tool_class`'s Codex derivation (A-4), the endpoint-path shape (A-1),
and the privacy retention question (A-7) all remain exactly where the record left them. They are
advisories the consuming slice notes and proceeds past; BP-1 is the only escalation labelled **blocking**,
and answering exactly it is what keeps this change a minimal, separately-authorized baseline delta rather
than a second attempt at `0032_06`.
