# Proposal — 0032_05_codex-telemetry-scope-spike

## Why

Fine-grained Codex telemetry cannot be planned honestly until one empirical question is answered: can a
`codex exec` invocation ptp launches read a **repository-scoped** configuration, when
`0032_02_otel-sink-and-csv` guarantees per-repository stores, ports, and ingestion credentials while
Codex's documented configuration file is user-global? This slice answers that question — and six
smaller ones it depends on — from observed behavior, and records a binding decision.

## What Changes

- Add a feasibility spike change whose deliverable is a **decision record**, not a feature: it
  determines the installed Codex CLI's real configuration precedence and whether a repository-scoped
  configuration can be supplied per ptp-launched invocation.
- Determine whether a per-invocation correlation value — the ledger run's **existing `run_id`** — can be
  carried by that invocation's Codex telemetry, so a ptp-launched Codex is distinguishable from a
  developer's own concurrent Codex session in the same repository.
- Determine, from captured wire bodies, the **record-level origin discriminator** — an attribute Codex
  emits, or one the selected mechanism can set — that separates a Codex-originated record from a
  Claude-originated one at the shared receiver, and whether it is
  recoverable from the raw record `0032_02_otel-sink-and-csv` already persists; whether a configured
  custom OTLP header is actually transmitted; whether the emitted encoding is the one that sink parses;
  whether LLM records supply `input_tokens`, `output_tokens`, and `cost_usd`; and which span names map
  to LLM versus tool `span_kind`.
- Record a single decision selecting exactly one of two outcomes — a repository-scoped mechanism (with
  any relaxation of the "no telemetry flag, environment variable, or argument is added to any
  `codex exec` invocation" invariant decided explicitly and in the open), or coarse ledger-wall-time-only
  Codex attribution with no Codex OTel configuration write at all — which binds
  `0032_06_codex-telemetry`.
- No runtime behavior changes: no durable configuration is written (only the throwaway scratch Codex
  configuration the experiments require), no call site is touched, no feature code ships.

## Context

`0032_01_agent-telemetry-tracking` brackets every `codex exec` shell-out with a run-ledger record that
already knows the epic, change id, command, phase, agent role, and the exact process window, and fixes
that record's fields exactly. `0032_02_otel-sink-and-csv` adds the loopback receiver, the 26-column span
record and `spans.csv`, `/ptp:telemetry setup`, and — decisively for this slice — a **per-repository**
store, port, and `x-ptp-store-token` ingestion credential, with the receiver rejecting any batch that
does not carry that store's own credential before writing anything (see its `design.md` §6 and §7).

The deleted change `0032_03_codex-telemetry` planned to point Codex at that receiver by writing an
`[otel]` block into `~/.codex/config.toml`. That file is **user-global**. One global file holds one
endpoint and one credential, so `setup` in repository B repoints repository A, and A's `codex exec`
then posts to B's receiver *carrying B's own credential* — accepted, not rejected — landing in B's
`_unattributed/` when no window contains it and being **attributed to a B run** when one does. The
credential that exists to make cross-store pollution impossible is defeated because the polluting
process holds the receiving store's key. Underneath it sits a second gap: a Codex-origin span attribute
proves *some* Codex emitted the span, never *the `codex exec` ptp launched*, so a developer's own Codex
session in the same repository need only overlap a window to be adopted into that run.

`0032_03_codex-telemetry`'s own `tasks.md` §0 made both a go/no-go gate, but the rest of its artifacts
asserted the feature unconditionally; its dual-reviewer plan review capped out on exactly that tension.
A change cannot hold both an open go/no-go question and requirements presupposing its answer, which is
why the question is now its own change. The `codex exec` call sites this decision ultimately governs
live in `skills/ptp-codex-mode/SKILL.md` (the read-only reviewer path and the canonical flag-append
rule) and `skills/ptp-run-at-model/SKILL.md` (the write-capable `main=codex` implementer path).

## Goals

- A durable decision record exists in this change folder recording the tested Codex CLI version and a
  dated, evidence-backed answer to each of the seven questions below.
- **Q1 — repository scoping:** the installed CLI's configuration precedence is recorded, and it is
  established whether a repository-scoped configuration can be supplied for a ptp-launched
  `codex exec` invocation, together with what supplying it costs (an environment variable, an argument,
  or nothing).
- **Q2 — invocation correlation:** it is established **by observation** whether a per-invocation value
  standing in for the ledger run's existing `run_id` can be carried on that invocation's Codex telemetry
  and observed on the
  receiving side. The two halves that cannot be observed while `0032_01_agent-telemetry-tracking` is
  unimplemented — that the shelling-out session can mint the value *before* the shell-out, and that it can
  inject it into the constructed invocation — are recorded explicitly as **read from that sibling's record
  definition rather than observed** (task 3.1), never as observations. And — the separate and decisive
  question, since `0032_02_otel-sink-and-csv`'s `export`
  re-resolves attribution from the persisted raw record whose field set is closed — whether it is
  re-resolvable from that persisted record without adding a field to it.
- **Q3 — record-level origin discriminator:** a concrete attribute key and value — emitted by Codex, or
  set by ptp through the selected mechanism — is recorded from a captured body and shown by a **paired
  comparison against a real Claude-originated record** — one captured at this spike's own listener, or
  read from the baseline's persisted store where that has shipped **and** the candidate is known to
  survive into that persisted shape, the two sides having to be like for like — to be present and stable
  on
  every Codex record and absent or provably different on every Claude one; together with whether it is
  recoverable from the raw record `0032_02_otel-sink-and-csv` already persists — so `export` can
  re-derive routing without reading the stored `cli` value. Q1's invocation-level scoping does not
  answer this: it proves ptp launched the process and puts nothing on the record the **shared** receiver
  reads.
- **Q4 — header transmission:** it is recorded whether a configured custom OTLP header is actually
  transmitted, i.e. whether the store's `x-ptp-store-token` reaches the receiver.
- **Q5 — encoding:** it is recorded whether the emitted OTLP encoding is the one
  `0032_02_otel-sink-and-csv`'s spike selected — or, where that sibling decision is not yet recorded,
  which of its candidate encodings the observed one matches.
- **Q6 — LLM columns:** it is recorded whether LLM records supply `input_tokens`, `output_tokens`, and
  `cost_usd`, and from which fields.
- **Q7 — span-name mapping:** the observed span names are catalogued as LLM versus tool, with the
  sources of `tool_name`, `tool_class`, and `model`.
- Exactly one decision is selected — repository-scoped mechanism, or coarse ledger-wall-time-only — with
  its consequences for `0032_06_codex-telemetry` stated, including which of this change's own invariants
  the selected option requires relaxing.
- If the Codex CLI is unavailable, the record says so and **no** outcome is selected.

## Non-goals

- **No feature code.** No Codex `[otel]` block, no join, no mapping-table extension, no `status`
  preflight, no README or degradation-ladder documentation. Those are `0032_06_codex-telemetry`.
- **No durable configuration write.** No configuration file is created or modified in the repository, in
  the user's Codex configuration home, or anywhere else a later process would read — with exactly one
  exception, which the experiments cannot be run without: the **scratch** Codex configuration the
  experiments point Codex at, created inside the throwaway scratch directory and discarded with it. It
  is never a ptp configuration file, never inside the repository tree, and never `~/.codex/config.toml`.
- **No change to any `codex exec` call site**, and no change to the canonical flag-append rule or the
  three resolver blocks in `skills/ptp-codex-mode/SKILL.md`. Deciding that a future slice may add an
  environment variable is not the same as adding one, and this slice adds none.
- **No new gate.** `codex.mode` remains the only authority over whether Codex runs.
- **No schema extension.** The baseline raw record and the ledger record are read as fixed, and no field
  is added to either here. The consequence of needing one differs by *which* value needs it, and the two
  are never merged: a **Q2 correlation** value that cannot be re-resolved without a new ledger or
  raw-record field is a **no-go for that mechanism**; a **Q3 discriminator** that is established and
  separable on the wire but not recoverable from the persisted raw record does **not** veto the
  repository-scoped outcome — it is a **blocking prerequisite** on it, escalated as a separately
  authorized baseline change. Neither is authored here.
- **No edits to `0032_01_agent-telemetry-tracking`, `0032_02_otel-sink-and-csv`, or
  `0032_04_telemetry-report`.** They are read-only reference.
- **No committed harness.** The capture listener used for the experiments is throwaway and lives
  outside the repository tree.

## Alternatives considered

**Desk research only — read the Codex documentation and decide from it.** *Tradeoffs:* fastest, no
environment dependency, and no experiment to get wrong. Against it: this is exactly what
`0032_03_codex-telemetry` did and exactly what its review rejected. A documented configuration surface
routinely differs from an installed binary's real precedence, and Q4–Q7 are answerable *only* from a
captured wire body — no document states what a given build actually put on the wire. *Rejected.*

**Skip the question and ship the coarse path immediately** — declare fine-grained Codex telemetry out of
scope for the epic and keep only the ledger wall time. *Tradeoffs:* zero risk, zero work, already
delivered by `0032_01_agent-telemetry-tracking` plus `0032_04_telemetry-report`, and fully reversible
because there is nothing to reverse. Against it: it decides the question by avoiding it, leaving the
epic's actual question — "was the reviewer waiting on the model or on tools?" — unanswered for the agent
that consumes the largest share of review time under the default `codex.mode=auto`. *Rejected as the
goal; retained as one of the two outcomes this spike may select, with evidence.*

**Fold the spike back into a rewritten Codex slice as its task-group 0.** *Tradeoffs:* one change
instead of two, and no cross-change dependency. Against it: that is the arrangement that just failed
review, and it failed structurally rather than through reviewer churn — one change's artifacts describe
one intended end state, and a change whose end state is undecided cannot describe one. *Rejected.*

**Carve a third slice for the coarse documented path so something ships regardless.** *Tradeoffs:*
guarantees a shipped artifact even on a no-go. Against it: the coarse path is already delivered by
slices 1 and 4, so the incremental content is a paragraph of documentation. *Rejected — YAGNI.*

## Design

**Shape.** One capture harness, seven experiments, one decision record. The harness is a throwaway
loopback HTTP listener that accepts `POST /v1/traces` and `POST /v1/logs`, records the full request —
method, path, headers, `Content-Type`, and raw body — and returns success. It deliberately is **not**
`0032_02_otel-sink-and-csv`'s sink: this spike must observe what Codex sends, including bodies that
sink would reject, and must not depend on that sink running.

**Isolation.** Every experiment points Codex at a scratch configuration home or scratch config file,
never at the user's real `~/.codex/config.toml`, and the spike verifies afterwards that the real file is
byte-identical. A spike that answers "can we avoid touching the global file?" by touching the global
file has failed before it starts.

**Question order is a dependency order, not a preference.** Q1 (can a repository-scoped configuration
be supplied at all) gates the shape of every later experiment, because the later ones need *some*
configuration mechanism to point Codex at the harness. Q2 (correlation) and Q4 (header transmission) are
both about what an invocation can carry and are tested together on one captured request. Q3, Q5, Q6, and
Q7 are all read out of the captured bodies.

**The decision is binary and mandatory.** Exactly one of two outcomes is selected:

| Outcome | Selected when | Binds `0032_06_codex-telemetry` to |
|---|---|---|
| **Repository-scoped mechanism** | Q1 yields a per-invocation mechanism, Q4 confirms the credential reaches the receiver, Q5 meets the encoding criterion below, Q3 establishes a record-level origin discriminator, and Q2 or Q1 excludes a foreign same-repository Codex session | the fine-grained slice, with the recorded mechanism as its configuration target, the recorded discriminator as its routing key, and — as its join key — the recorded correlation value where Q2 supplied a qualifying one, otherwise the baseline's **existing ledger-window attribution** (a record's `start_ts` falling inside the `cli=codex` shell-out window), which the record names explicitly rather than leaving the join key blank |
| **Coarse attribution** | any of those fails | no Codex OTel configuration write at all; Codex time stays ledger wall time, documented as such |

**The Q5 encoding criterion, stated for both states of the sibling decision.** Where
`0032_02_otel-sink-and-csv`'s encoding decision is already recorded, the criterion is met when the
observed encoding matches it. Where it is **not yet recorded** — the state task 1.3 explicitly
anticipates, since that decision is the outcome of a sibling spike that may not have run — the criterion
is met when the observed encoding matches **at least one** candidate the sibling may select; the record
names the matching candidate(s) and carries the residual re-check to `0032_06_codex-telemetry` as a
**blocking prerequisite** it verifies and stops on. The criterion fails only when the observed encoding
matches neither candidate. An unrun sibling spike is not evidence about Codex, and must not be allowed
to select coarse attribution by default.

**A blocking prerequisite is not a deferred second decision.** The outcome answers the
configuration-scope question and remains the one binding answer. A prerequisite is a condition the
successor verifies before implementing the dependent part and **stops and reports** on when unmet,
re-opening the question through an authorized change — never silently re-selecting the other outcome.
Recording an outcome as conditional on a future sibling decision is exactly the question-conditioned
shape this change exists to replace, and is not permitted.

**An indeterminate criterion is not a met one.** Each criterion demands positive evidence, so a
criterion recorded as *not determined* counts as not met and selects coarse attribution, with the record
naming which one and why. That is deliberately different from the unavailable-CLI state, which selects
**no** outcome: an indeterminate criterion is an answer about Codex from a run that happened; an absent
CLI is no run at all.

**Q3's recoverability is deliberately not a selection criterion, and the record says so.** It is a
property of the baseline's persistence, not of Codex's configuration scope — the question this spike
exists to settle — and a shortfall is repairable by a separately authorized baseline change, whereas a
missing configuration mechanism is not. But it is not a mere note either: a discriminator established on
the wire yet not recoverable from the persisted raw record is recorded as a **blocking prerequisite** on
the first outcome, and `0032_06_codex-telemetry` may not implement the routing that depends on it until
that authorized baseline change exists.

**Q3's existence and separability, however, is a selection criterion, and for the opposite reason.** No
authorized baseline change can persist a discriminator that does not exist. `0032_02_otel-sink-and-csv`'s
receiver is **shared** — Claude and Codex records reach one endpoint, one store, one raw file, one
`spans.csv` — so unless something on the record separates them, `0032_06_codex-telemetry`'s Shape R
routing has nothing to route on, and its own contract forbids the negative predicate ("whatever matches
no ledger run is Codex"). The separability half is what makes the criterion real: an attribute merely
*present* on Codex records proves nothing until it is compared against an actual Claude-originated
record obtained from one of the two sources `tasks.md` task 4.1a admits — a scratch Claude Code session
pointed at this spike's own listener, or, where the candidate is known to survive persistence, a
persisted Claude record from a shipped baseline store — so the
spike runs that pairing rather than reasoning about it. Where Codex
emits nothing suitable, the spike tests whether the selected mechanism can **set** one — a ptp-authored
resource attribute — which turns the configuration path from invocation-level evidence into record-level
evidence.

**No discriminator at all is a real possible outcome, and it selects the coarse path.** Persistence
cannot recover an attribute that was never emitted, so that state is not a baseline-change prerequisite
at all; and it is not a third outcome either, since exactly two are permitted. The record states which
state holds — nothing emitted, nothing settable, or a candidate that failed the paired comparison — with
its evidence, and the criterion being unmet selects **coarse attribution**. The first outcome does *not*
stay selectable on Q1's invocation scoping alone: that scoping excludes a *foreign Codex* session, a
different job from telling a Codex record apart from a *Claude* record in the shared store, and leaving
that separation to be devised downstream is the gap this criterion closes. Routing by the *absence* of a
match is never an alternative, and a best-available separator the spike never verified against a real
Claude record is not evidence.

A partial result is not a third outcome. If Q6 or Q7 fails while Q1–Q5 succeed, that is recorded as a
**scoped consequence** of the first outcome — a schema question `0032_06_codex-telemetry` must route
through an authorized change rather than resolve by inventing a Codex exception — and the outcome
selected stays the first. If the CLI is unavailable, **no** outcome is selected and the record says so.

**Invariant accounting.** If the selected mechanism requires an environment variable or an argument on
the `codex exec` invocation, the decision record states that explicitly, names the invariant it
relaxes ("no telemetry flag, environment variable, or argument is added to any `codex exec`
invocation"), and states the argument for or against relaxing it — so `0032_06_codex-telemetry` inherits
a decided trade rather than a silent exception.

## Risks & edge cases

- **The Codex CLI is not installed.** The spike cannot answer anything empirically. Handling: record the
  blocked state with the environment detail, select **no** outcome, and stop. Defaulting to the coarse
  outcome would let a missing tool masquerade as evidence about the tool.
- **The experiments mutate the user's real Codex configuration.** This is the one way the spike can do
  harm. Handling: scratch configuration home or scratch file only, plus an explicit
  before/after byte-identity check on `~/.codex/config.toml` as a verification task.
- **A negative Q1 result is version-specific.** A mechanism absent from the tested build may exist in
  another. Handling: the record pins the tested version alongside every answer, so a later re-run is a
  cheap re-test rather than a re-derivation.
- **Findings drift before `0032_06_codex-telemetry` is implemented.** Handling: the record is dated and
  version-pinned, and `0032_06_codex-telemetry` cites it rather than restating it, so a stale answer is
  visible as a version mismatch rather than invisible as prose.
- **Q5 is unanswerable because `0032_02_otel-sink-and-csv`'s encoding decision is not yet recorded.**
  Handling: answer Q5 against both candidate encodings and record which was observed, rather than
  guessing which will ship.
- **No Claude-originated record can be obtained for the Q3 pairing.** Separability is then untested, and
  an untested criterion is an indeterminate one. Handling: record it as *not determined* with the reason,
  which the indeterminate-criterion rule already converts into the coarse outcome — rather than accepting
  presence-on-Codex-records as separability, which is the inference that produced this gap.
- **The captured body contains sensitive content.** A real `codex exec` invocation's telemetry may carry
  prompt-adjacent strings. Handling: the record quotes attribute *names*, span names, and shapes — never
  captured prompt content — and no credential value is ever written into it.
- **Scope creep into implementation.** The temptation on a positive Q1 is to start writing the
  `[otel]` block. Handling: an explicit non-goal, plus a verification task asserting no configuration
  file outside the scratch directory and no feature file was written.

## Impact

- **`openspec/specs/telemetry/spec.md`** — delta adds a decision-gate requirement: the Codex telemetry
  configuration target and invocation-attribution mechanism are settled by a recorded, version-pinned
  decision before any Codex telemetry implementation, and the user-global-file design is not a permitted
  outcome. The capability itself is introduced by `0032_01_agent-telemetry-tracking` and
  `0032_02_otel-sink-and-csv`; this delta adds to it and redefines nothing in it.
- **`openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md`** — added — the slice's entire
  deliverable and the single authoritative input `0032_06_codex-telemetry` reads.
- **Backwards compatibility:** N/A — nothing ships at runtime. No configuration, no command behavior, no
  schema.
- **Docs:** none. This slice adds no README content; the user-facing Codex documentation belongs to
  `0032_06_codex-telemetry`.
- **Migration:** none.

## Success criteria

- A decision record exists at the canonical path
  `openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md` recording the tested Codex CLI
  version, the date, and an evidence-backed answer to each of Q1–Q7. It travels with the change folder,
  so after archiving it is read from the corresponding
  `openspec/changes/archive/<archive-date>-0032_05_codex-telemetry-scope-spike/decision.md`; both paths
  are stated so a consumer's absent-record check cannot fire on a record that merely moved.
- Exactly one outcome is selected — repository-scoped mechanism or coarse attribution — with the
  evidence that selected it, or the record states that the CLI was unavailable and selects none.
- Where the selected mechanism requires relaxing the untouched-invocation invariant, the record names
  that invariant and states the trade explicitly.
- Q3's answer names the record-level origin discriminator by concrete key, value, and provenance
  (Codex-emitted, or ptp-set through the named mechanism), cites the paired comparison against a real
  Claude-originated record that established its separability, and states whether it is recoverable from
  the raw record `0032_02_otel-sink-and-csv` already persists, flagging any need to extend it as a
  baseline change requiring separate authorization. Where the repository-scoped outcome was selected, a
  discriminator was established; where none could be, the coarse outcome was selected and the record says
  which part failed — the discriminator is never left for `0032_06_codex-telemetry` to invent.
- Q2's answer states whether the ledger's **existing `run_id`** can serve as the correlation value, and
  states both where it arrives on the wire and whether it is re-resolvable from the persisted raw record,
  with a mechanism needing a new field on either the ledger record or the raw record recorded as a no-go
  for that mechanism.
- Every path in an **enumerated watch set** — `~/.codex/config.toml`, anything else directly under
  `~/.codex/`, `~/.claude/ptp/config.json`, and `<repo>/.claude/ptp/config.json` — is in its recorded
  before-state after the spike: each existing one byte-identical, each absent one still absent. The set
  is enumerated rather than stated as "no configuration file anywhere", because only an enumerated set
  is independently checkable. The scratch Codex configuration the experiments require is the one
  permitted write, and it lives outside that set, in the throwaway scratch directory.
- No feature file was added or modified: no `[otel]` block, join, mapping-table extension, `status`
  preflight, or README change ships from this slice.
- `skills/ptp-codex-mode/SKILL.md` and `skills/ptp-run-at-model/SKILL.md` are textually unchanged.
- `npx -y openspec validate 0032_05_codex-telemetry-scope-spike --strict` passes.

## Source

- Slice brainstorm:
  `E:\git\AlmogMaayan\ptp\openspec\changes\0032_05_codex-telemetry-scope-spike\brainstorm.md`
- Preserved predecessor brainstorm:
  `E:\git\AlmogMaayan\ptp\openspec\brainstorms\0032_03_codex-telemetry-brainstorm.md`
- Epic brainstorm:
  `E:\git\AlmogMaayan\ptp\openspec\changes\0032_01_agent-telemetry-tracking\brainstorm.md`
  (design question 6 and the Codex CLI platform research).
- Baseline contracts read as fixed: `0032_01_agent-telemetry-tracking` (run ledger and its fields),
  `0032_02_otel-sink-and-csv` (receiver, per-repository store/port/credential, raw record, selected
  encoding).
- Call sites the decision ultimately governs: `skills/ptp-codex-mode/SKILL.md`,
  `skills/ptp-run-at-model/SKILL.md`.

Part of re-cutting `0032_03_codex-telemetry` (originally: Codex CLI OTel telemetry wiring for ptp's
epic-0032 agent-telemetry feature) after its plan review surfaced an unresolved config-scope conflict
with slice `0032_02_otel-sink-and-csv`'s per-repo store guarantees. Split into
`0032_05_codex-telemetry-scope-spike` and `0032_06_codex-telemetry`. This slice depends on
`0032_01_agent-telemetry-tracking` and `0032_02_otel-sink-and-csv`.
