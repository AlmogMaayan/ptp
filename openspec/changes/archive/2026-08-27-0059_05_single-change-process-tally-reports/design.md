# Design

## Decisions

### Three report outcomes, not two

A wrapper's terminal report is reached from three distinct positions, and each renders differently:

| Position | Wrapped review ran? | Tally rendering |
|---|---|---|
| Green (`BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED (mode=…)`) | yes | the returned aggregate, in the shared table format |
| Cap (`ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`) | yes, partially | the returned aggregate — a non-converged run still tallies its iterations |
| Gate STOP (brainstorm-gate / prd-gate) | no | `unknown` |

The cap row is the load-bearing one: a capped run is exactly when a reader most wants the counts, so
the table is printed *before* the "fix remaining findings and re-run" recommendation, never dropped
because the run was not green.

`unknown` is reserved for "the wrapped review step returned no tally". It is **not** a stand-in for
"no review was wrapped at all" — a process that runs no review prints no table. This is why
`/ptp:plan` and `/ptp:apply` carry an explicit negative rule rather than an `unknown` row set:
without it, a later reader of the epic's "every relevant process" goal would add a permanently
`unknown` table to every plan and apply report, which is noise that trains readers to skip the table
everywhere it *is* real.

### Relay, never recompute

The wrapper prints what its wrapped orchestrator's terminal result carried and nothing else. It does
not read `stages/*.json`, does not re-derive counts from the phase summaries' prose, and does not
merge across phases — the wrapped orchestrator already aggregated both phases for the one change
(`0059_04`). A wrapper that cannot find a tally in the result renders `unknown` rather than
reconstructing one, so a relay bug surfaces as a visible `unknown` instead of a plausible wrong
number.

**Where the aggregate comes from.** `0059_04` requires its four orchestrators to *aggregate, render
and print* the tally and to carry it into the combined marker write; for the two `-full` **skills**
this slice wraps it does not additionally define a structured caller-visible return field (only
`agents/ptp-review.md` gets one). So the relay source is the wrapped step's **terminal result** in
whichever form it carries the aggregate: a structured `reviewTally` where `0059_04` lands one, else
the rendered table that step printed, relayed verbatim. Relaying the already-rendered table is not
recomputation — it is the same bytes the wrapped step produced. If the terminal result carries
neither, the wrapper renders `unknown`.

### Gate-STOP renders a line, not an empty table

At a brainstorm-gate / prd-gate STOP, Phase B never ran, so there is no aggregate and no reviewer
phase resolved. The rendering is the **non-table line** `Review tally: unknown` — no caption, no
table header, no fabricated rows, no zero counts. This is deliberately distinct from the two
renderings `0059_02` owns: its per-**cell** `unknown` (a table that exists but has an unsourceable
count) and its caption-plus-`None` empty-configured-reviewer-set case (a run that reached a terminal
state having configured no reviewer phase). A gate STOP is neither — the wrapped review step never
started — so it borrows neither rendering and the owner format is not invoked at all.

### Placement in the existing report shape

Both skills already publish a numbered report format (`skills/ptp-brainstorm-full/SKILL.md` items
1–4, `skills/ptp-prd-full/SKILL.md` items 1–4). The table becomes a new item between the phase
summary and the next-step recommendation, so the ordering stays "what happened → how it tallied →
what to do next" and the existing item numbering shifts by one rather than the table being appended
after the recommendation. On `ptp-prd-full`'s multi-epic selector the table is per epic, inside that
epic's report block, because the aggregate the wrapped step returns is per change.
