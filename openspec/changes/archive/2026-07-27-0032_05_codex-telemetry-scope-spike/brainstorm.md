# Brainstorm — 0032_05_codex-telemetry-scope-spike

Autonomous brainstorm (run inline from `/ptp:plan-multiple` → `/ptp:plan`; **no clarifying questions
were asked** — assumptions are tagged **[ASSUMPTION]**). Derived from the preserved predecessor
brainstorm at `openspec/brainstorms/0032_03_codex-telemetry-brainstorm.md` and from the artifacts of
the change this re-cut replaces, `0032_03_codex-telemetry` (deleted; its `tasks.md` §0 is the direct
ancestor of this slice).

## Why this slice exists

`0032_03_codex-telemetry` planned Codex OTel wiring, a process-window join, a `status` preflight, and a
degradation ladder — all of it resting on `~/.codex/config.toml`, a **user-global** file. Sibling slice
`0032_02_otel-sink-and-csv` guarantees the opposite shape: a **per-repository** store, port, and
ingestion credential, with the receiver rejecting any batch that does not carry *its* store's
credential.

Those two facts cannot both hold. One global file holds one endpoint and one credential, so `setup` in
repository B repoints repository A: A's `codex exec` then posts to B's receiver **carrying B's own
credential**, is accepted, and lands in B's store — in `_unattributed/` if no window contains it, and
attributed to a **B run** if one does. The credential that exists to make cross-store pollution
impossible is defeated because the polluting process is holding the victim's key.

A second, smaller gap sits underneath it: a Codex-origin span attribute proves *some* Codex process
emitted the span, never *the `codex exec` ptp launched*. A developer's own Codex session in the same
repository needs only to overlap one ptp window to be adopted into that run.

The predecessor's own `tasks.md` §0 already recognized both and made them a go/no-go gate — but its
`proposal.md`, `design.md`, and spec deltas asserted the feature unconditionally, so every honest edit
describing the gate re-opened tension with a requirement promising it works. Its dual-reviewer plan
review capped out (10/10 Codex rounds, 81 findings fixed) on exactly that. Artifact editing cannot fix
a change that holds both an open go/no-go question and requirements presupposing its answer.

## The decomposition question

**Should the spike be its own change, or stay task-group 0 of a rewritten Codex slice?**

Keeping it inline is precisely the arrangement that failed review, and it failed for a structural
reason rather than through reviewer churn: the artifacts of one OpenSpec change describe one intended
end state, and a change whose end state is undecided cannot describe one. Splitting gives the spike a
change whose end state *is* decided — "a decision exists and is recorded" is unconditionally
achievable, and is a real deliverable because it either unblocks or explicitly kills the feature.

**[ASSUMPTION]** Two slices, not three. A third slice carving out the coarse "Codex wall time only,
documented" path was considered and rejected: `0032_01_agent-telemetry-tracking` already brackets every
`codex exec` shell-out with a ledger run, and `0032_04_telemetry-report` already renders it, so the
incremental content of a coarse-only slice is a paragraph of documentation. YAGNI.

**[ASSUMPTION]** This slice is planned and shipped *before* its successor `0032_06_codex-telemetry` is
implemented, and the successor's implementation is re-fit to this slice's recorded decision. That
ordering is the whole point of the split.

## What the spike must actually settle

Seven questions, each of which the predecessor could only assert from a desk:

1. **Config resolution and repository scoping.** What are the installed Codex CLI's real configuration
   precedence rules, and can a *repository-scoped* configuration be supplied per invocation — a
   per-invocation configuration home, a `--config` / `-c key=value` override, a named profile — rather
   than relying on the user-global file? This is the question that controls whether the feature is
   possible at all.
2. **Invocation correlation.** Can the shelling-out session mint a per-invocation value and have that
   invocation's Codex telemetry carry it? The value must be the ledger run's **existing `run_id`** —
   the baseline fixes the ledger record's fields and this epic may not extend them — so a mechanism
   needing a new ledger field is a no-go rather than a silent addition.
3. **Origin discriminator durability.** What positive attribute identifies a record as Codex-emitted,
   and is it recoverable from the raw record `0032_02_otel-sink-and-csv` already persists? `export`
   re-resolves attribution globally, so it cannot read the stored `cli` value to decide routing —
   that is circular. If the attribute is not already persisted, persisting it is a change to a baseline
   contract this epic may not redefine.
4. **Header transmission.** Does the installed Codex actually transmit a configured custom OTLP header,
   so the store's `x-ptp-store-token` reaches the receiver? Without it every batch is rejected before
   anything is written — not a degraded column, a silently empty store.
5. **Encoding.** Does it emit the exact OTLP encoding `0032_02_otel-sink-and-csv`'s own spike selected?
   That sink parses one encoding, not "any OTLP body".
6. **LLM columns.** Do its LLM records supply `input_tokens`, `output_tokens`, and `cost_usd`? The
   baseline requires all three on LLM rows and this epic may not carve a Codex exception.
7. **Span-name mapping.** Which span names map to LLM versus tool `span_kind`, and where do
   `tool_name`, `tool_class`, and `model` come from?

## Options considered

### Option A — a full empirical spike producing a decision record ⭐ recommended

Run targeted experiments against the installed Codex CLI behind a throwaway loopback capture listener,
answer all seven questions from observed behavior and observed wire bodies, and write one durable
decision record into the change folder selecting exactly one of two outcomes: a repository-scoped
mechanism (with any relaxation of the untouched-invocation invariant decided explicitly and in the
open), or coarse ledger-wall-time-only Codex attribution with no Codex OTel configuration write at all.

- **Pros:** answers the questions with evidence rather than documentation prose; the decision record is
  a durable artifact the successor slice cites instead of re-deriving; it is cheap — the whole thing is
  a handful of invocations against a capture server.
- **Cons:** its value is a decision rather than working code, which reads as an unusual OpenSpec change.
- **Blast radius:** none. It writes no configuration, ships no feature code, and touches no call site.

### Option B — desk research only: read the Codex docs and decide from them

- **Pros:** fastest; no environment dependency.
- **Cons:** this is exactly what the predecessor did, and it is what the review rejected. Documented
  configuration surfaces routinely differ from an installed binary's real precedence, and questions 4,
  5, 6, and 7 are answerable *only* from a captured wire body. **Rejected.**

### Option C — skip the question and ship the coarse path immediately

Declare fine-grained Codex telemetry out of scope for the epic and keep only the ledger wall time.

- **Pros:** zero risk, zero work, already delivered by slices 1 and 4.
- **Cons:** decides the question by avoiding it, and the epic's actual question — "was the reviewer
  waiting on the model or on tools?" — stays unanswered for the agent that consumes the largest share
  of review time under the default `codex.mode=auto`. **Rejected as the goal, retained as one of the
  two decision outcomes** — Option A may legitimately select it, with evidence.

## Recommendation

**Option A.** The deliverable is a decision record, the experiments are small, and the outcome is
binding on `0032_06_codex-telemetry`.

## Assumptions

- **[ASSUMPTION]** The Codex CLI is installed and invocable in the environment where this slice is
  applied. If it is not, the spike records the blocked state and stops; it must **not** default-select
  the coarse outcome, because "the tool was missing" is not evidence about the tool.
- **[ASSUMPTION]** The capture harness is a throwaway loopback listener living outside the repository
  tree (or in a temp directory) and is not committed. This slice ships no code.
- **[ASSUMPTION]** `0032_02_otel-sink-and-csv`'s encoding decision is readable from its change folder at
  the time this spike runs. If it is not yet recorded, question 5 is answered against both candidate
  encodings and the decision record says so, rather than guessing which shipped.
- **[ASSUMPTION]** Codex CLI mechanisms plausibly relevant to question 1 — a `CODEX_HOME`-style
  configuration home, `-c` / `--config` key overrides, named profiles — are **hypotheses to test**, not
  facts to assume. The decision record states what was observed on the tested version, with the version
  recorded alongside it.
