# Brainstorm — 0032_06_codex-telemetry

Autonomous brainstorm (run inline from `/ptp:plan-multiple` → `/ptp:plan`; **no clarifying questions
were asked** — assumptions are tagged **[ASSUMPTION]**). Successor to the deleted
`0032_03_codex-telemetry`, whose brainstorm is preserved at
`openspec/brainstorms/0032_03_codex-telemetry-brainstorm.md`, and downstream of the decision recorded by
`0032_05_codex-telemetry-scope-spike`.

## Scope of this slice

Slice 6 of epic 0032, and the last of the epic's Codex path. Slice 1 shipped the run ledger and its
`cli=codex` shell-out windows; slice 2 shipped the receiver, the 26-column span record, `spans.csv`,
`setup`, `status`, and `export`, all per repository; slice 4 owns the report; slice 5 answered the one
open empirical question. This slice makes Codex time answerable at whatever fidelity slice 5's decision
supports.

## The mistake this slice must not repeat

`0032_03_codex-telemetry` planned all of this at once — the `[otel]` write, the join, the mapping
extension, the `status` preflight, the degradation ladder, the docs — while its own `tasks.md` §0 held
an unresolved go/no-go about whether the whole thing was possible. Its `proposal.md`, `design.md`, and
spec deltas asserted the feature unconditionally anyway. Every honest edit describing the gate re-opened
tension with a requirement promising the feature works, and its dual-reviewer plan review capped out at
10/10 rounds on exactly that.

The diagnosis is structural, not editorial: **one change's artifacts describe one intended end state,
and a change whose end state is undecided cannot describe one.** The fix is not better prose. It is that
the question now lives in `0032_05_codex-telemetry-scope-spike` and is *answered before this slice is
implemented*, so this slice's conditionality is on a **recorded fact** rather than an open question.

That distinction is the whole design of this change, so it is worth stating precisely:

- **Question-conditioned** (what failed): "if the spike finds X, then …" — a requirement no reviewer can
  check, because nobody knows whether X.
- **Decision-conditioned** (what this does): "implement exactly the shape
  `0032_05_codex-telemetry-scope-spike`'s decision record selected" — a requirement that is checkable
  the moment the record exists, and that at implementation time has exactly one live branch.

## Two shapes, one selector

Slice 5 selects exactly one of two outcomes, so this slice has exactly two shapes:

**Shape R — repository-scoped.** The decision found a per-invocation, repository-scoped Codex
configuration mechanism, confirmed a custom OTLP header reaches the receiver, and confirmed the emitted
encoding is the one slice 2's sink parses. This slice then ships the full thing: a separately-consented
`setup` step writing that repository-scoped target, the store's existing `x-ptp-store-token` credential
reused into it, the Codex attribution join, the mapping-table extension so `span_kind` splits LLM from
tool time, the `status` preflight, the degradation ladder, and the docs.

**Shape C — coarse.** The decision found otherwise. This slice then writes **no** Codex configuration at
all and ships the honest surface instead: the degradation contract, a `status` line reporting that
fine-grained Codex telemetry is unavailable *with the recorded reason*, and documentation that Codex
time is the slice-1 ledger's wall time which slice 4 presents. Small, but real: it converts an
undocumented hole in the report into a stated, explained one, and it forecloses the cross-repository
hazard by construction.

## What is true in both shapes

These are stated unconditionally, because they do not depend on the decision at all:

- **No user-global Codex configuration is ever written.** This is the invariant the predecessor broke.
  Shape R writes a repository-scoped target; shape C writes nothing. Neither writes
  `~/.codex/config.toml`.
- **`codex.mode` remains the only authority over whether Codex runs.** No new ptp gate, key, or decision
  point. A second authority can disagree with the first, and the failure is a report confidently showing
  zero Codex time when Codex ran fine.
- **Telemetry never fails, blocks, or alters the terminal outcome of any ptp command.** The interactive
  `setup` write is the baseline's existing carve-out: it may decline or non-fatally refuse a write,
  always leaving files intact.
- **No schema extension.** The baseline raw record and ledger record are fixed. A need for a new field is
  escalated to a separately authorized change, never authored here.
- **The `codex exec` command line changes only by whatever invariant relaxation slice 5's record
  explicitly decided and documented** — never by a silent exception invented here.
- The docs (`README.md`, `commands/telemetry.md`) and the lockstep
  `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` version bump reflect whichever shape
  shipped.

## Design question: what does `status` say in shape C?

Shape C's temptation is to say nothing — no configuration, no preflight, silence. That reproduces the
epic's original complaint one level up: a user sees Codex time as a single opaque number and has no way
to learn why. So shape C still reports, in one line, that fine-grained Codex telemetry is unavailable and
the recorded reason for it, citing the decision record. It is cheap and it is the difference between a
limitation and a mystery.

## Options considered

### Option A — one change, two shapes, selected by the recorded decision ⭐ recommended

Plan both shapes now; the first task group reads the decision record and re-fits the artifacts to the
selected shape before any implementation task runs.

- **Pros:** honest about what is and is not known at planning time without holding an open question;
  requirements are checkable against a named input; exactly one branch is live at implementation time;
  the both-shape invariants are stated unconditionally, so the parts that matter most — no user-global
  write, no new gate, no schema extension — are never conditional.
- **Cons:** the artifacts carry a branch a reader must resolve by opening the decision record.
- **Blast radius:** bounded by shape. Shape C touches documentation and one `status` line. Shape R
  touches the sink's routing and a consented configuration write, both already patterned by slice 2.

### Option B — plan only shape R and treat shape C as "the change is cancelled"

- **Pros:** single-shape artifacts, no branch to resolve.
- **Cons:** on a coarse decision the epic silently ships a report with an unexplained Codex hole, and the
  cancellation leaves no artifact saying why. It also reintroduces the predecessor's exact failure —
  requirements asserting the fine-grained feature unconditionally — with the go/no-go merely moved
  upstream rather than resolved. **Rejected.**

### Option C — wait: plan nothing now, and author this slice only after slice 5 completes

- **Pros:** perfectly single-shape artifacts, written against a known answer.
- **Cons:** the epic's plan then has a hole where its last Codex slice should be, nothing records what
  the successor is obliged to do in either outcome, and the both-shape invariants — the ones that
  actually protect the user — go unwritten until the last moment. **Rejected**, though its good idea is
  retained: the first task group re-fits these artifacts to the decision, which is Option C's benefit
  without its gap.

## Recommendation

**Option A.** The branch is confined to a single named selector, the invariants that matter are
unconditional, and the re-fit task group gives the implementer Option C's clarity at the moment it is
actually available.

## Assumptions

- **[ASSUMPTION]** `0032_05_codex-telemetry-scope-spike` is applied and its decision record exists before
  this slice is implemented. If it does not, this slice stops at task 1.1 rather than guessing a shape —
  that is the ordering the whole re-cut exists to enforce.
- **[ASSUMPTION]** Where slice 5 selected shape R, the configuration file format and the exact block
  rendering come from its record; this slice pins that rendering once and has the writer, the `status`
  parser, and the README example all consume that one definition, exactly as the predecessor intended.
- **[ASSUMPTION]** Slice 5 recording "no outcome selected" (its CLI-unavailable state) is **not** a
  shape. This slice stops in that case too; a missing tool is not a decision.
- **[ASSUMPTION]** Under shape R, `agent_role` continues to come from the ledger run — `codex` for the
  read-only reviewer path governed by `skills/ptp-codex-mode/SKILL.md`, `main` for the `main=codex`
  implementer path governed by `skills/ptp-run-at-model/SKILL.md`. Nothing in a Codex span distinguishes
  them, and collapsing them makes "how long does the reviewer take?" unanswerable.
- **[ASSUMPTION]** Under shape R, the attribution rules the predecessor got right are kept: routing by a
  positive Codex-origin discriminator (never by "matches no Claude run"), decided at trace-group scope,
  with anything neither positively Codex-identified nor Claude-attributable going to `_unattributed/`
  rather than to a window it merely overlaps.
