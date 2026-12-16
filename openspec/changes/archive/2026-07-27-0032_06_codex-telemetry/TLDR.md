# TLDR — 0032_06_codex-telemetry

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**Decision resolution:** `0032_05_codex-telemetry-scope-spike`'s decision record selects **outcome 1 —
the repository-scoped mechanism**, so **shape R is live**. The coarse shape was not selected and has been
deleted from the five forward-looking artifacts; `brainstorm.md` and `effort.md` keep the two-shape
history.

**✅ BP-1 satisfied — the change resumed and shipped.** The record's **BP-1** was an unmet blocking
prerequisite on the first apply run: the origin discriminator `service.name = codex_exec` is established
and separable on the wire but was dropped by the baseline receiver's `projectSource`, leaving nothing
record-level for the attribution join to route on. That stop was correct — persisting the discriminator
is a baseline raw-record change requiring separate authorization, and the record forbids filing it as a
note, routing on a substitute, or re-selecting the coarse outcome. The separately authorized baseline
change **`0032_07_raw-record-service-name`** then landed, persisting the discriminator as the raw-only
`service_name` field, so sections 2–9 resumed at task 2.1 with group 1's re-fit already done. This change
adds no field of its own; it only reads the one `0032_07` persisted.

**In one sentence:** Make Codex's time answerable at the fidelity
`0032_05_codex-telemetry-scope-spike`'s recorded decision supports — the full LLM-versus-tool breakdown,
provided every blocking prerequisite that record carried is satisfied, and a **stop-and-report** where one
is not, since an unmet prerequisite is never answered by re-opening the configuration-scope question — and
never write a user-global Codex configuration in any of those states.

## What changes

- **One selector, one live shape.** The first task group reads slice 5's decision record (canonical path
  first, archived copy second), records the live shape in these artifacts, deletes the other shape's
  clauses, and stops outright if the record is missing, undecided, pinned to a different Codex version, or
  pinned to a version that cannot be compared because `codex` is absent or the version query fails.
- **Escalations keep slice 5's label.** An *advisory consequence* is noted and the change proceeds; a
  *blocking prerequisite* — a non-recoverable Codex-origin discriminator, or an unresolved residual
  encoding re-check — **stops** this change rather than becoming an out-of-scope note. Unlabelled counts
  as blocking, and an unmet prerequisite is never worked around by re-opening the configuration-scope
  question.
- **Shape R (repository-scoped):** `/ptp:telemetry setup` gains a second, separately-consented step
  writing the repository-scoped target the decision selected, carrying the store's existing ingestion
  credential (reused, never re-minted, never printed, and protected at rest rather than only in the diff)
  via managed-key replacement — a per-invocation mechanism naming a ptp-written repository-scoped file is
  that same case, while one with no configuration file of its own records consent in a repository-scoped
  ptp telemetry-consent record that gates only the wiring, never whether Codex runs; Codex spans are
  attributed to their `cli=codex` ledger run by the decision's mechanism (`run_id` correlation with the
  window as a consistency check, or window containment under a proven-scoped config), routed at
  trace-group scope by the **record-level origin discriminator** slice 5 established against a real
  Claude-originated record; the one mapping table gains the Codex span
  shapes so `span_kind` splits LLM from tool time; `/ptp:telemetry status` gains a read-only preflight.
- **Unconditional:** no user-global Codex configuration, ever; `codex.mode` stays the only authority over
  whether Codex runs; no schema is extended; telemetry never fails or alters a ptp command; the
  `codex exec` command line changes only by the relaxation the decision record explicitly decided.
- `agent_role` always comes from the ledger, so the read-only reviewer and the `main=codex` implementer
  stay distinguishable.

## Surface area

**Files**
- `skills/ptp-telemetry/SKILL.md` — modified — the Codex setup step, the attribution join, the
  mapping extension, the preflight, the degradation ladder.
- `skills/ptp-codex-mode/SKILL.md` — modified — one reference stating a mode-skipped phase records
  nothing; the flag-append rule and all three resolvers change only by the decided relaxation.
- `scripts/ptp-otel-sink.js` — modified — routes Codex-origin records to the Codex join.
  On slice 2's collector branch, read this as the collector's flatten step instead.
- `commands/telemetry.md` — modified — reflects the shipped shape.
- `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — the shipped
  shape's walkthrough, plus the lockstep version bump.
- `openspec/changes/0032_06_codex-telemetry/specs/{telemetry,codex-mode,plugin-docs}/spec.md` — added —
  three spec deltas.

**Classes / components**
- Codex attribution joiner — new — the epic's second attribution algorithm, distinct from
  slice 2's session-id join.
- Codex preflight — new — four read-only checks that never invoke Codex.

**Methods / functions**
- Receiver internals: a Codex-origin record detector and a correlation/window resolver
  added alongside slice 2's session-id resolver.

**Models / data**
- Span record — unchanged. `cli` is already column 8; this slice only ensures it is populated as `codex`.
- Codex exporter configuration — added at the repository-scoped target the decision
  selected. Never at a user-global path.
- No field is added to the baseline raw record or the run-ledger record.
