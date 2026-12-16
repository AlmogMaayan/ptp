# Brainstorm — 0043_01_opus-medium-effort-rubric

Make `opus.medium` reachable in the ptp effort rubric and stop the one-directional upward ratchet.

Run mode: **autonomous** (invoked from `/ptp:plan`). No clarifying questions were asked; ambiguities
were resolved by picking the most reasonable interpretation and recording it under *Assumptions*.

## Context

Two files state the model+effort rubric, and they must stay consistent:

- `commands/effort.md` — the authoritative statement. Step 3 is a signal-scoring table, step 4 is the
  decision table that produces the `{model}.{effort}` pair, step 5/6 define the strict file format.
- `commands/plan.md` — mirrors the rubric prose under *Model + effort rubric for `/ptp:apply`*
  (two dials, model bullets, effort bullets, an anchor chain, and the round-up rule at line 127), so
  that `/ptp:plan` can write `effort.md` without re-reading `commands/effort.md`.

A repo-wide grep confirms these are the **only** two statements of the rubric. `README.md` mentions
`/ptp:effort` in one line and in the cheatsheet but never restates the table; no skill under `skills/`
restates it; no capability under `openspec/specs/` covers it (the four specs that contain the word
"effort" — `telemetry`, `run-at-model`, `plan-multiple`, `fast-mode` — consume the `{model}.{effort}`
*token*, and none of them constrain how the token is *chosen*).

### The gap

`commands/effort.md` step 4 opens by promising two independent dials:

> Model and effort are **two independent dials** — pick each on its own, then combine.

and then immediately contradicts itself with a table whose rows are hard-wired **pairs**. All three
opus rows pin effort to `high` or `xhigh`:

| Complexity | Recommended model | Effort |
|------------|-------------------|--------|
| Trivial (1-file, no logic) | haiku | low |
| Standard feature, clear scope, <15 tasks | sonnet | medium |
| Standard feature with fiddly bits, 15–30 tasks | sonnet | high |
| Complex logic / novel pattern / >30 tasks | opus | high |
| Security / concurrency / migration (any size) | opus | high |
| Deep / easy-to-get-subtly-wrong (concurrency, invariants, intricate state) | opus | xhigh |

`opus | medium` has no row. Neither does `sonnet | low`. Six of a possible twelve combinations are
enumerated and the table reads as exhaustive, so in practice the model dial *determines* the effort
dial the moment any opus trigger fires — which is the opposite of the stated contract.

### The evidence

Across 73 archived `effort.md` files: **41 opus (56%)**, 29 sonnet, 3 haiku. The bias is worsening —
**16 of the last 20** changes are opus (80%). Only 3 of the 41 opus changes sit below `high`, and two
of those (`0040_02`, `0040_03`) reached `opus.medium` only because an author overrode the table by
hand. That hand-override is the tell: authors already believe `opus.medium` is right for this repo's
common case, and the table is standing in their way.

### The second cause — the ratchet

`commands/effort.md` step 3 already carries the counterweight, as the last row of the signal table:

> `| Already has a detailed tasks.md with TDD steps written | effort can be lower |`

But it is *advisory prose in a different step*, sitting beside a step-4 table that hard-pins the pair,
so it never overcomes the table. Meanwhile `commands/plan.md` line 127 states:

> When a change straddles two levels on either dial, round up to the safer (more capable / higher
> effort) option and say why in the justification.

There is **no matching round-down condition anywhere**. In a repo where nearly every change straddles
(ptp changes are prose-heavy, cross-cutting, and touch multiple command files), a straddle rule that
only fires upward is a ratchet with no pawl release. Cause 1 removes the destination; cause 2 removes
the path. Both must be fixed or the fix is cosmetic.

### Why this repo in particular

ptp's own workflow makes the common case unusual: `/ptp:plan` *always* produces a detailed `tasks.md`
before `/ptp:apply` runs, and `/ptp:review-plan-full` drives that `tasks.md` to convergence. By the
time the effort recommendation is consumed, the implementer is frequently transcribing decisions
rather than making them — the blast radius is broad (which the model dial should keep answering with
opus) but the per-task reasoning demand is ordinary (which the effort dial should be free to answer
with `medium`). That is exactly the cell the table cannot express.

## Assumptions

Recorded rather than asked, per autonomous mode:

1. **`sonnet | low` is in scope.** The prompt says "consider"; the same structural defect produces it
   (a fully-specified sonnet-scope change has nowhere to land below `medium`), and omitting it would
   leave the table asymmetric in a way that re-teaches "effort follows model."
2. **The round-down is capped at one step.** `xhigh`→`high`, `high`→`medium`, `medium`→`low`, and
   `low` is already the floor. No two-step drops, so a genuinely `xhigh` subject can never fall to
   `medium` on detail alone.
3. **The trigger is EFFORT-only and never touches the MODEL dial.** Stated explicitly in the rule
   text, not left to inference — this is the prompt's hard non-goal.
4. **The table stays a single combined table.** It is re-labelled as a non-exhaustive *anchor* set
   rather than being split into two per-dial tables (see Option B's rejection).
5. **Spec capability.** Verified: no *existing* `openspec/specs/` capability governs how the pair is
   chosen, so no existing capability is amended. The initial assumption was therefore "no spec delta"
   — corrected during validation: this repo tracks command prose contracts as capabilities
   (`review-loop`, `run-at-model`, `codex-mode`, …) and `openspec validate --strict` requires a delta,
   so the rubric is captured as a **new** all-ADDED capability, `effort-rubric`. No existing
   capability's behavior changes either way.
6. **Both files change in the same slice.** Splitting them would leave the two rubric statements
   contradicting each other between commits.

## Part (a) — the shape of the new table row(s)

### Option A1 — add rows only

Append two rows to the step-4 table and change nothing else:

```
| Opus-triggering subject, but tasks.md leaves no design judgment open | opus | medium |
| Sonnet-scope work, fully specified per task                          | sonnet | low |
```

- **Effort:** smallest possible diff, two lines.
- **Risk:** low.
- **Reversibility:** trivial.
- **Weakness:** the table still *reads* as an exhaustive enumeration of legal pairs. It fixes the two
  gaps we know about without fixing the property that generated them, so the next missing cell
  (`haiku | medium`? `opus | low`?) reproduces the bug. It also leaves the "no design judgment open"
  condition stated twice with no single normative home, which is precisely how the step-3 counterweight
  ended up ignored.

### Option A2 — split into two tables, one per dial

Replace the combined table with a MODEL table (complexity signals → haiku/sonnet/opus) and an EFFORT
table (reasoning-demand signals → low/medium/high/xhigh). All twelve combinations become reachable by
construction; the "two independent dials" sentence becomes structurally true instead of aspirational.

- **Effort:** substantial rewrite of step 4.
- **Risk:** medium-high. The combined rows currently double as *calibration anchors* ("standard
  feature, clear scope, <15 tasks" is a recognizable shape). Splitting discards that calibration and
  replaces it with two thinner tables that are individually vaguer.
- **Blast radius:** forces a matching restructure of `commands/plan.md`'s anchor chain (line 125),
  which is written as a combined-pair progression. Two documents diverging mid-edit is the main
  failure mode this change is trying to prevent.
- **Reversibility:** poor — it is a shape change, not an addition; reverting means restoring text.
- **Weakness:** solves a modelling complaint nobody has, at the cost of the anchors people actually
  use. Also over-corrects: some pairs (`haiku | xhigh`) are nonsense, and a fully-factored table
  silently blesses them.

### Option A3 — recommended: add the rows *and* demote the table to explicit anchors

Keep the single combined table and its existing six rows. Then:

1. Insert an `opus | medium` row and a `sonnet | low` row, positioned so the table still reads in
   increasing-capability order.
2. Add one sentence immediately above or below the table stating that the rows are **non-exhaustive
   calibration anchors, not an enumeration of the legal pairs** — any `{model} × {effort}` pair is
   legal when the two dials independently point there.
3. Move the round-down condition out of the rows and into a single normative rule below the table
   (see part (b)), so both new rows and the step-3 signal reference one statement rather than three.

- **Effort:** small — two rows, one framing sentence, one rule block, plus the mirrored `plan.md` edit.
- **Risk:** low. Purely additive to the table; no existing row changes meaning.
- **Reversibility:** high — every edit is an insertion.
- **Why it wins:** it fixes the immediate reachability gap (A1's strength) *and* the "table is the
  whole universe" reading that caused the gap (A2's goal), without discarding the calibration anchors
  or forcing a structural rewrite of `plan.md`. It is the only option where the step-3 counterweight
  gets a normative home instead of a second advisory mention.

**Chosen: A3.**

## Part (b) — phrasing the round-down trigger

The trigger must satisfy four constraints simultaneously: (i) fire on `tasks.md` detail; (ii) act on
the EFFORT dial only; (iii) beat `plan.md`'s round-up rule when both apply; (iv) *not* fire when the
risk lives in execution rather than in design.

### Option B1 — strengthen the step-3 signal row in place

Change `effort can be lower` to `effort SHOULD be one step lower`.

- **Effort:** one cell.
- **Weakness:** fatal. It stays a signal row in a *scoring* table whose output is then overridden by
  the step-4 pair table and by `plan.md`'s round-up rule, neither of which mentions it. This is
  approximately the status quo with a stronger adverb, and the status quo already lost this argument
  73 times.

### Option B2 — recommended: a named, normative, precedence-declaring round-down trigger

A dedicated rule block under the step-4 table, mirrored verbatim into `commands/plan.md` beside the
round-up rule. Draft text:

> **Round-down trigger (EFFORT dial only).** When `tasks.md` is already written at a level of detail
> that leaves **no design judgment open** — each task names the file to touch, the concrete edit, and
> how to verify it, so the implementer is *transcribing* decisions rather than *making* them — drop the
> EFFORT dial **one step** below the anchor row (`xhigh`→`high`, `high`→`medium`, `medium`→`low`) and
> say so in the justification.
>
> - **EFFORT only.** This never lowers the MODEL dial. An opus trigger (subtlety, blast radius,
>   security/concurrency/migration, cross-cutting reach) still resolves to opus; a detailed `tasks.md`
>   makes the work *cheaper to reason about per task*, not *smaller in reach*. The common landing spot
>   is therefore `opus.medium`.
> - **One step, never two.** `xhigh` rounds down to `high`, never to `medium`.
> - **Precedence.** When both the straddle round-up rule and this trigger apply to the same
>   recommendation, **this trigger wins** on the EFFORT dial and the justification MUST name it. The
>   round-up rule continues to govern the MODEL dial unchanged.
> - **Does not fire when the risk is executional, not design.** Detail in `tasks.md` removes the risk
>   of *deciding wrongly*; it does not remove the risk of *getting a correctly-decided edit subtly
>   wrong*. Concurrency, invariants, security, auth, and data migration keep their `high`/`xhigh`
>   effort no matter how precisely the tasks are written.

- **Effort:** one inserted block per file.
- **Risk:** low-medium. The judgment call moves to "does this `tasks.md` leave design judgment open?",
  which is a genuine judgment — but it is a *better* question than today's, which is "which of six
  hard-coded pairs is closest?", and the carve-out bullet bounds the damage when the call is wrong.
- **Reversibility:** high — delete the block, restore two words in step 3.
- **Why it wins:** it is the only option that names the precedence explicitly. Without an explicit
  "this trigger wins" sentence, a reader holding both rules picks the conservative one, which is the
  round-up — reproducing the ratchet with extra words.

### Option B3 — scope the round-up rule to the MODEL dial only

Rewrite `plan.md` line 127 as "when a change straddles two levels on the MODEL dial, round up…" and
let the EFFORT dial follow `tasks.md` detail unconditionally.

- **Effort:** small.
- **Risk:** high. It removes a legitimate effort round-up for work that genuinely straddles
  `medium`/`high` on fiddliness with no design-detail argument in play. It also over-rotates on this
  one signal: `tasks.md` detail is *one* input to the effort dial, not the only one.
- **Weakness:** trades a one-directional ratchet up for a one-directional ratchet down. The goal is a
  dial that moves both ways, not a dial pinned at the other end.

**Chosen: B2.**

## Combined design

**`commands/effort.md`**

1. Step 3, last signal row — repoint the advisory at the normative rule:
   `| Already has a detailed tasks.md with TDD steps written | Round down the EFFORT dial one step (see the round-down trigger under step 4) |`
2. Step 4 — insert the two rows into the decision table, keeping increasing-capability order:
   - `| Broad blast radius / opus-triggering subject, but tasks.md leaves no design judgment open | opus | medium |`
     placed **after** the `sonnet | high` row and **before** `Complex logic / novel pattern / >30 tasks | opus | high`.
   - `| Fully-specified, mechanical work in a sonnet-scope change | sonnet | low |`
     placed **after** the `haiku | low` row and **before** the `sonnet | medium` row.
3. Step 4 — add the non-exhaustive-anchors framing sentence next to the existing "two independent
   dials" sentence.
4. Step 4 — add the **Round-down trigger** block after the existing "Valid effort tokens" paragraph.

**`commands/plan.md`**

5. Line 112 — add `opus · medium` to the list of legitimate non-anchor pairs alongside `sonnet · high`
   and `opus · xhigh`.
6. Line 125 — insert `opus · medium` into the anchor chain between `sonnet · high` and `opus · high`,
   annotated *(broad reach, but tasks fully specified)*.
7. Line 127 — keep the round-up sentence and append the round-down trigger immediately after it, with
   the same four bullets, plus an explicit pointer that `commands/effort.md` step 4 is authoritative.

**Ordering note.** The rule text is authored once in `commands/effort.md` and mirrored into
`commands/plan.md`; if the two ever disagree, `commands/effort.md` wins. Stating that pointer in
`plan.md` is what keeps a future one-file edit from silently forking the rubric again.

## Risks & edge cases

- **Under-provisioning genuinely subtle work.** Mitigated by the carve-out bullet (executional risk
  keeps its effort) and the one-step cap (`xhigh` can only reach `high`). The model dial is untouched,
  so the capability floor for subtle work does not move at all.
- **"No design judgment open" is itself a judgment.** True, and deliberately so — it replaces a worse
  judgment. The three-part operational test (names the file, names the edit, names the verification)
  makes it checkable rather than vibes-based.
- **`tasks.md` that only *looks* detailed.** Long task lists that still say "handle the edge cases
  appropriately" do not satisfy the three-part test; the trigger does not fire.
- **Drift between the two files.** The precedence pointer plus a single-slice edit is the mitigation;
  a verification task re-reads both files side by side.
- **Over-correction into a downward ratchet.** Guarded by the carve-out and the one-step cap; the
  round-up rule survives intact for the MODEL dial and for effort straddles unrelated to task detail.

## Non-goals

- **Do not weaken the model dial's opus triggers.** Contract subtlety and blast radius genuinely
  warrant opus in this repo; every opus trigger in step 3 and step 4 keeps its current strength.
- **Do not add guidance to slice changes smaller in order to reach sonnet.** Epics 0027, 0036 and 0042
  were already sliced and still came out all-opus. Slicing is not the lever; the effort dial is.

## Success criteria

1. The step-4 decision table contains an `opus | medium` row and a `sonnet | low` row.
2. A single normative round-down trigger exists in `commands/effort.md` step 4, keyed on `tasks.md`
   detail, scoped to the EFFORT dial, capped at one step, with an executional-risk carve-out.
3. `commands/plan.md`'s round-up rule explicitly cedes precedence to that trigger on the EFFORT dial.
4. Re-running the rubric against `0040_02` and `0040_03` lands on `opus.medium` **from the table**,
   with no hand-override.
5. Both files describe the same rule, and `commands/effort.md` is named as authoritative.

## Self-review

- Placeholders: none — no TBD/TODO remains.
- Internal consistency: parts (a) and (b) both resolve to a single normative rule statement; the
  combined design lists every edit implied by A3 + B2 and no others.
- Scope: one slice, two files, prose only. No decomposition needed.
- Ambiguity: "effort can be lower" was the ambiguous phrasing being replaced; the replacement fixes
  direction (down), magnitude (one step), dial (effort), and precedence (over round-up).
