# Design — 0059_02_review-tally-table-format

## Where the format lives, and why not a skill

`skills/ptp-review-loop/` already carries a `## Section index` of operation-scoped references loaded on
their own trigger (`code-marker-fingerprint.md`, `code-marker-skip-eligibility.md`). The tally format is
exactly that shape: one contract, loaded when a printer renders. A new top-level skill would add a
routing surface, a frontmatter description budget, and a router table row for something no request ever
routes *to*. Downstream printers in other skills cite the file by path, as
`skills/ptp-review-loop/SKILL.md` already cites `code-marker-fingerprint.md` by path.

## Why a new capability rather than a `review-loop` delta

`review-loop` holds 21 requirements and is where sibling `0059_01` lands its `reviewTally` capture. A
separate `review-tally-format` capability keeps the rendering contract citable by all six slices and
guarantees this slice's delta cannot textually collide with `0059_01`'s. The consumer rule (the loop
prints the table at both terminal states) rides in the new capability for the same reason — an ADDED
requirement naming the printer, not a MODIFIED requirement rewriting `review-loop`'s report list.

## The row set is the *configured* reviewer set

The non-obvious rule. "One row per reviewer" is ambiguous between *reviewers that ran* and *every
reviewer that exists*. Neither is right:

- **Reviewers that ran** silently drops a mode-skipped Codex phase — the exact omission the
  `codex-mode` capability forbids ("A skipped Codex phase is never silent").
- **Every reviewer that exists** would print a phantom `codex` row under a standalone
  `/ptp:review-loop`, which configures a single `ptp` phase and never contemplated Codex.

So the row set is the phases the run **was configured to run**. A two-phase `-full` run whose Codex
phase mode-skips still configured it, so it renders a skip row. A standalone `-loop` configures one
phase, so it renders one row — which is why this slice's five consumers never emit a skip row, and why
the skip row is still specified here for `0059_04` to consume.

## Why `droppedManual` gets no column

`0059_01` records **eight** per-reviewer fields: `cycles` plus seven counters (`found`, `accepted`,
`rejected`, `fixed`, `capped`, `belowThreshold`, `droppedManual`). This table renders seven of them —
`cycles` and all but `droppedManual` — because a step (c1) drop is a reviewer-noise measurement, not a
disposition a reader of a summary acts on, and an eighth count column costs more width than it repays.

The consequence must be stated, not discovered: because `droppedManual` is not rendered, `Found` will
exceed `Accepted + Rejected + Below threshold` by exactly the dropped count, and that gap is **not** a
lost finding. `0059_01`'s reconciliation identity
`found = droppedManual + belowThreshold + rejected + accepted` stays the place a consumer detects a
genuine loss; it is checked against the tally object, never against this table's visible columns. A
later slice that wants the gap on screen adds a column to the owner document rather than re-deriving it.

## Skip, unknown, and empty are three distinct renderings

| Situation | Rendering | Why not the alternative |
|---|---|---|
| Configured reviewer never ran | `<reviewer> — skipped (<reason>)`, `—` in all seven count cells | Omitting the row hides a skipped phase; zeros would assert it ran and found nothing |
| A count is absent or unreadable | the literal `unknown` **in that cell only** | `0` is a fabricated measurement; whole-row `unknown` would discard the counts that *are* known |
| No configured reviewer at all | caption, then the literal `None`, no table | A bare header reads as a rendering bug; the loop's below-threshold section already uses `None` for empty |

The totals row sums numeric cells only and never coerces `—` or `unknown` to `0`; when any row is a
skip row or carries an `unknown` count cell its label reads `Total (partial)`, so a partial sum is
never read as complete — `unknown` is a per-cell rendering, so a row with one unknown cell already
trips the label. The
totals row is rendered even for a single-reviewer table, so a downstream reader may rely on its presence
unconditionally.

## The terminal-state literal is borrowed, never re-derived

The caption carries the producing run's own terminal-state string verbatim — `DONE` /
`ITERATION CAP REACHED` for a standalone loop, and the `codex-mode` two-phase vocabulary for a `-full`
run. This format defines no state vocabulary of its own, so a mode-skipped run is never flattened into a
plain done run, mirroring how the `code` marker keeps `gateState` distinct from `terminalState`.

## Constraint the implementer must respect

`scripts/check-prompt-budgets.js` scans `skills/*/references/*.md` for the seven single-owner policy
headings, so no heading in the new reference may read `Terminal states` (nor any of the other six). The
caption section is headed for its own subject instead.
