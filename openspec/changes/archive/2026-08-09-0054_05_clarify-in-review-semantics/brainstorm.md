# Brainstorm — 0054_05_clarify-in-review-semantics

Autonomous brainstorm produced inside `/ptp:plan` (no clarifying questions asked; assumptions
documented below).

## Context

`in-review` is one of the seven backlog entry statuses. Its owning contract — `skills/ptp-backlog/SKILL.md`
— already defines it correctly and unambiguously:

> **`in-review`** means *converged but not yet archived*. (line 135)
> `in-review` is the honest resting state of a **converged but not yet archived** epic. (line 1352)

The name, however, reads as "awaiting review", and several surfaces around that owning contract still
carry text a reader can only interpret as "an automated code review is still outstanding for this
epic". After `0052_01` (durable code-review convergence marker) and the marker-skip rule now live in
`openspec/specs/backlog-continue/spec.md` lines 50–69 and `commands/backlog-continue.md` lines 120–123,
that reading is actively wrong: for an epic the runner left `in-review`, `/ptp:full` already drove
`/ptp:review-full` to convergence, and `/ptp:backlog-continue` **re-proves** that convergence from
`reviews/code.json` rather than re-running the review. What is genuinely outstanding for an `in-review`
epic is the **archive**, plus the human verification that `blocked` is missing.

The intended two-way distinction, stated nowhere as a single sentence today:

- **`blocked`** — missing the **human verification** (the `/ptp:full` did not converge, usually because
  an apply agent correctly refused a manual-only task).
- **`in-review`** — missing the **archive** (the `/ptp:full` did converge; nothing is archived or
  committed because `/ptp:backlog-run` performs neither).

## Real inventory (verified against the working tree, not the pre-supplied line numbers)

Grepped `in-review`, `In Review`, `review-full then`, `no performer`, `awaiting`, `automated review`
across `README.md`, `commands/`, `skills/`, and `openspec/specs/`.

**Genuinely wrong or misleading (must fix):**

1. `openspec/specs/backlog/spec.md:760` — `**`in-review` SHALL be part of the enum and SHALL have no
   performer in this version.**` A live normative SHALL, inherited from `0046_01`, contradicted twice
   within the same file: line 338–339 says the clause is superseded, and the requirement at line 1888
   ("The transition table brackets convergence with an `in-review` stage") supplies both performers.
   The sentence survived because the superseding text was added elsewhere rather than editing it.
2. `openspec/specs/backlog-continue/spec.md:377–380` — "The bare flow's steps SHALL be unchanged for an
   `in-review` target: … **drive `/ptp:review-full <change-id>` to its convergence gate**, and drive
   `/ptp:archive`." A live normative SHALL that describes the review as unconditional work, directly
   contradicting the marker-skip requirement at lines 50–69 of the same file, which makes the review
   conditional on marker ineligibility.
3. `README.md:245` — the `/ptp:backlog-continue` catalog row: "drives `/ptp:review-full` then
   `/ptp:archive`, and only then writes `done`." Presents the automated review as outstanding work for
   both source statuses; no mention that a converged epic's review is re-proved from its marker.
4. `commands/backlog-continue.md:2` (frontmatter `description`) — "sign off the change's remaining
   tasks, re-verify, **run /ptp:review-full to convergence**, archive, and land the entry on done."
   Same defect; this string is the command's user-facing one-liner.
5. `skills/ptp-backlog-continue/SKILL.md:3` (frontmatter `description`) — "…re-verification before the
   sign-off is trusted, **the review-full convergence gate**, archive…". Names the gate as if
   `/ptp:review-full` were its only satisfier.

**Ambiguous, un-glossed (should fix):**

6. `README.md:234` — board setup step 3 lists `Backlog`, `Ready`, `In Progress`, `In Review`, `Done`
   with no gloss. A first-time reader building the board learns the column names and nothing about what
   `In Review` means; the natural reading is "someone/something is reviewing it".
7. `openspec/specs/plugin-docs/spec.md:398–437` — the requirement that mandates that list mandates only
   the names and their order, so a compliant README is allowed to stay un-glossed. The obligation has to
   move for the README fix to be durable.

**Verified correct — deliberately NOT touched:**

- `skills/ptp-backlog/SKILL.md:135–139, 1352–1355, 1529–1556` — already the correct definition; line 139's
  "with no performer on any row" is historical narrative about `0046_01`, scoped by tense, not a live claim.
- `commands/backlog.md:56, 65–71` — "`in-review` is a healthy resting state" — correct.
- `commands/backlog-run.md:91, 115–116` and `skills/ptp-backlog-run/SKILL.md:967` — "a converged epic
  landing on `in-review`, never `done`", "awaiting `/ptp:backlog-continue`" — correct.
- `commands/backlog-edit.md:201–251`, `skills/ptp-config/SKILL.md:164, 241`, `README.md:105` — mapping
  and refusal text, no semantic claim.
- `commands/backlog-continue.md:120–123` — already carries the marker-skip caveat in the body; only the
  frontmatter lags.

## Assumptions

- **A1.** `README.md:105`'s default-option mapping table is a status→column-name mapping, not a
  semantic gloss, so it needs no explanation; one gloss at the board-setup step (item 6) is enough, and
  duplicating it would create a second place to drift. Not touched.
- **A2.** `skills/ptp-backlog/SKILL.md:139`'s historical sentence stays. It narrates what `0046_01` did
  and is immediately followed by "`0046_03` supplied its two transitions"; rewriting history to match
  the present would lose the provenance the file deliberately records.
- **A3.** The `blocked` = missing-human-verification / `in-review` = missing-archive sentence is
  authored **once**, in `skills/ptp-backlog/SKILL.md`'s `in-review` definition (the owning contract),
  and every other surface either cites it or states a shorter consequence of it. This follows the
  repo's existing single-source-of-truth convention and keeps this slice from creating five new
  drift sites.
- **A4.** The marker-skip is described in the corrected surfaces at **catalog altitude** — "the review
  gate, satisfied by an eligible convergence marker or by re-running `/ptp:review-full`" — without
  restating the six-condition eligibility predicate, which `review-loop` owns and
  `backlog-continue` already cites.

## Alternatives considered

**Option A — Correct the misleading text in place, single-source the new definition sentence
(recommended, chosen).** Edit the five wrong surfaces plus the two un-glossed ones; author the
blocked-vs-in-review distinction once in `ptp-backlog`; carry spec deltas for `backlog` (retire the
no-performer clause), `backlog-continue` (make the review step conditional in the normative text), and
`plugin-docs` (oblige the README gloss).
*Risk:* low — prose only, no executable behavior. *Effort:* low. *Reversibility:* total.
*Blast radius:* documentation and spec prose.
*Why it wins:* it removes the contradictions at their source rather than adding a third statement, and
the `plugin-docs` obligation makes the README gloss survive future edits instead of being one edit a
later rewrite silently drops.

**Option B — Rename the status (`in-review` → e.g. `converged` / `awaiting-archive`).** The name is the
root cause of the confusion; a correct name would need no gloss anywhere.
*Rejected:* it is a breaking change to the status enum, the default option table, `backlog.statusOptions`,
every transition-table row, every refusal message, and every user's existing board column — a large
behavioral change explicitly out of this slice's scope, which is documentation and spec prose only.
Sibling slice `0054_02` is already renaming *markers* to stages; adding a board-status rename on top
would collide with it. The gloss buys most of the clarity at none of the cost.

**Option C — Add a single "status glossary" section to `README.md` and leave every other surface
alone.** Cheapest possible edit.
*Rejected:* it adds a sixth statement of the semantics without removing the two live normative
contradictions (`backlog` spec line 760, `backlog-continue` spec line 377–380), which are the parts that
can actually mislead an *agent* rather than a human. A glossary a reader may never scroll to does not
repair a `SHALL` that says the opposite.

## Design

Nine edits across seven files, in dependency order (owning contract first, then consumers, then the
docs that cite them):

1. **`skills/ptp-backlog/SKILL.md`** — extend the `in-review` definition (~line 135) with the one
   authoritative distinction sentence: `blocked` is missing the human verification; `in-review` is
   missing the archive. Add, in the same paragraph, that the automated code review has already
   converged for an `in-review` epic and is re-proved from `reviews/code.json` rather than re-run.
2. **`openspec/specs/backlog/spec.md`** — replace the line-760 clause with a statement that `in-review`
   has both performers, cross-referencing the transition-table requirement that supplies them.
3. **`openspec/specs/backlog-continue/spec.md`** — reword the bare-flow step list so the review step is
   "satisfy the review gate — an eligible `reviews/code.json` marker or a converged `/ptp:review-full`",
   consistent with lines 50–69 of the same file.
4. **`openspec/specs/plugin-docs/spec.md`** — add the gloss obligation to the board-setup requirement
   and the catalog obligation to the migration requirement.
5. **`README.md:234`** — gloss `In Review` at the board-setup step.
6. **`README.md:245`** — reword the `/ptp:backlog-continue` catalog row.
7. **`commands/backlog-continue.md:2`** — reword the frontmatter description.
8. **`skills/ptp-backlog-continue/SKILL.md:3`** — reword the frontmatter description.
9. **Verification** — a grep-based check that no live surface pairs `in-review` with an
   awaiting-automated-review reading, plus `openspec validate --strict`.

## Risks

- **Restating a rule the owning skill does not state.** `plugin-docs` already forbids the README from
  introducing an obligation an owner does not state. Mitigation: A3 — the sentence is authored in
  `ptp-backlog` first (edit 1), and every later edit is a citation or a consequence of it.
- **Frontmatter length.** Both descriptions are already long; the reword must replace words rather than
  append. Mitigation: swap "run /ptp:review-full to convergence" for "satisfy the review gate", which is
  shorter than what it replaces.
- **Concurrent siblings.** `0054_01` reconciles marker specs and `0054_03` scopes the fingerprint; both
  touch review-gate prose. Mitigation: this slice changes no marker mechanics and no eligibility
  predicate, only how the gate is *described* at catalog altitude (A4), so a textual conflict is a merge
  conflict at worst, never a contradiction.

## Success criteria

- No live (non-historical) sentence in `README.md`, `commands/`, `skills/`, or `openspec/specs/`
  describes `in-review` as awaiting an automated code review.
- The blocked-vs-in-review distinction is stated in exactly one authoring location and cited elsewhere.
- `openspec validate 0054_05_clarify-in-review-semantics --strict` passes.
- No executable behavior changes: no transition table row, no runner step, no marker or fingerprint rule.
