# 0043_01_opus-medium-effort-rubric

## Why

`commands/effort.md`'s decision table promises two independent dials but hard-pins every opus row to
`high` or `xhigh`, so `opus.medium` — the correct setting for this repo's most common shape, broad
blast radius with a `tasks.md` detailed enough to leave no design judgment open — is unreachable
without a hand-override. Combined with a straddle rule that only ever rounds up, the rubric ratchets
in one direction: 16 of the last 20 changes recommended opus.

## What Changes

- Capture the model+effort rubric as a tracked spec capability for the first time
  (`specs/effort-rubric/spec.md`, all-ADDED), encoding both the reachable-pairs property and the
  round-down trigger.
- Add an `opus | medium` row to the `commands/effort.md` step-4 decision table, conditioned on an opus
  trigger having fired *and* `tasks.md` leaving no design judgment open — with the executional-risk
  categories (concurrency, invariants, security, auth, migration) excluded in the row text, so they
  keep matching the existing `opus | high` / `opus | xhigh` rows.
- Add a `sonnet | low` row for mechanical work in a sonnet-scope change whose `tasks.md` leaves no
  design judgment open — the same clause the `opus | medium` row and the round-down trigger use.
- Re-frame the step-4 table as **non-exhaustive calibration anchors** rather than an enumeration of
  the legal `{model}.{effort}` pairs.
- Add a normative **round-down trigger** below the step-4 table: EFFORT dial only, one step only,
  taking precedence over the round-up rule, with a carve-out for executional (rather than design)
  risk.
- Repoint the step-3 signal row *"Already has a detailed tasks.md with TDD steps written → effort can
  be lower"* at that trigger, so the rule is stated once per file rather than twice at different
  strengths.
- Mirror all of the above into `commands/plan.md`: `opus · medium` added to the legal-pairs sentence
  and to the anchor chain, and the round-down trigger appended to the round-up rule with an explicit
  statement that `commands/effort.md` is authoritative.

No breaking changes. Every edit is additive or a clarification; no existing table row's condition text,
model, or effort changes, no effort token is added or removed, and no downstream consumer of
`effort.md` is affected. The one intended behavioral difference is the new round-down trigger: a change
that matched an `opus | high` row before, and whose `tasks.md` meets the detail test, now resolves to
`opus.medium`. That is the point of the change, and it is bounded by the trigger's four conditions.

## Context

The model+effort rubric that decides how `/ptp:apply` runs is stated in exactly two files. The
authoritative statement is `commands/effort.md`: step 3 scores complexity signals, step 4 converts
them into a `{model}.{effort}` pair via a six-row decision table, and steps 5–6 define the strict
two-part file format. `commands/plan.md` mirrors the rubric as prose under *Model + effort rubric for
`/ptp:apply`* so that `/ptp:plan` can write `effort.md` without re-reading `commands/effort.md`. A
repo-wide grep confirms no other file — no skill, no `README.md` section, no spec — restates the
table.

The gap is that step 4 opens by declaring model and effort to be "two independent dials — pick each on
its own, then combine," and then presents a table whose rows are hard-wired *pairs*. All three opus
rows pin effort to `high` or `xhigh`. Six of a possible twelve combinations are enumerated and the
table reads as exhaustive, so in practice the model dial determines the effort dial the moment any
opus trigger fires. `opus | medium` has no row; neither does `sonnet | low`.

The evidence is in the archive. Across 73 archived `effort.md` files: 41 opus (56%), 29 sonnet, 3
haiku — and 16 of the last 20 changes are opus (80%), so the bias is worsening. The 41 opus
recommendations break down as 32 `opus.high`, 7 `opus.xhigh` and exactly 2 `opus.medium`, so only two
sit below `high` effort at all — and both of them, `0040_02_review-loop-severity-threshold` and
`0040_03_full-apply-review-agent-severity`, reached `opus.medium` only because an author overrode the
table by hand. Their archived justifications argue the missing rule in longhand — `0040_03`'s reads
*"It is not `opus.high` because every decision is already written down… The apply run is faithful
transcription against that map."* Authors already believe `opus.medium` is right; the table is
standing in their way.

A second cause compounds the first. `commands/effort.md` step 3 carries the counterweight as its last
signal row — *"Already has a detailed tasks.md with TDD steps written → effort can be lower"* — but it
is advisory prose in a different step, sitting beside a step-4 table that hard-pins the pair, so it
never overcomes the table. Meanwhile `commands/plan.md` line 127 states *"When a change straddles two
levels on either dial, round up to the safer option"* with no matching round-down condition anywhere.
In a repo where nearly every change straddles — ptp changes are prose-heavy, cross-cutting, and touch
several command files at once — a straddle rule that fires only upward is a ratchet with no pawl
release. Removing only one cause leaves the fix cosmetic: cause 1 removes the destination, cause 2
removes the path.

## Goals

- The step-4 decision table in `commands/effort.md` contains an `opus | medium` row and a
  `sonnet | low` row, positioned to preserve the table's increasing-capability reading order.
- A single normative round-down trigger exists in `commands/effort.md` step 4, keyed on `tasks.md`
  detail, explicitly scoped to the EFFORT dial, capped at one step, and carrying an executional-risk
  carve-out.
- `commands/plan.md`'s round-up rule explicitly cedes precedence to that trigger on the EFFORT dial
  while retaining full force on the MODEL dial.
- Re-evaluating `0040_02` and `0040_03` against the amended table yields `opus.medium` directly from a
  table row, with no hand-override.
- Both files state the same rule, and `commands/effort.md` is named as authoritative in the mirror.
- The step-4 table is explicitly labelled non-exhaustive, so a future missing cell is not a defect.

## Non-goals

- **Do not weaken the model dial's opus triggers.** Contract subtlety and blast radius genuinely
  warrant opus in this repo. Every opus signal in `commands/effort.md` step 3 (concurrency, security,
  migration, novel architecture, cross-service coordination) and the Opus bullet in `commands/plan.md`
  line 117 keep their current strength and wording. The round-down trigger acts on the EFFORT dial
  only and says so explicitly.
- **Do not add guidance to slice changes smaller in order to reach sonnet.** Epics 0027, 0036 and 0042
  were already sliced into small stories and still came out all-opus. Slicing is not the lever that
  moves this number; the effort dial is.
- Do not restructure the step-4 table into two per-dial tables, and do not repeal or narrow the
  round-up rule.
- Do not implement any change to `commands/effort.md` or `commands/plan.md` in the planning run; this
  proposal produces artifacts only.

## Alternatives considered

**A1 — Add the two rows and change nothing else.** Append `opus | medium` and `sonnet | low` to the
step-4 table, leave the framing and the round-up rule alone.
*Tradeoffs:* lowest effort (two lines), lowest risk, trivially reversible. But it fixes only the two
gaps we happen to know about while leaving intact the property that generated them — the table still
reads as an exhaustive enumeration of legal pairs, so the next missing cell reproduces the bug. Worse,
it leaves the "no design judgment open" condition asserted in a table row with no normative home and
no stated precedence, which is exactly how the step-3 counterweight ended up ignored 73 times. A row
that a stronger rule elsewhere outranks is not a fix.
*Why it lost:* it addresses the symptom (`opus.medium` is missing) and not the mechanism (the effort
dial has no downward path).

**A2 — Split step 4 into two tables, one per dial.** A MODEL table mapping complexity signals to
haiku/sonnet/opus, and an EFFORT table mapping reasoning-demand signals to low/medium/high/xhigh. All
twelve combinations become reachable by construction and "two independent dials" becomes structurally
true instead of aspirational.
*Tradeoffs:* it is the most principled model, but it is a shape change rather than an addition —
substantially higher effort, poor reversibility (reverting means restoring deleted text, not deleting
added text), and a materially larger blast radius. The combined rows currently double as *calibration
anchors*: "standard feature, clear scope, <15 tasks" is a recognizable shape that authors match
against, and two thinner tables are individually vaguer. It would also force a matching restructure of
`commands/plan.md`'s anchor chain, which is written as a combined-pair progression — and two rubric
documents diverging mid-edit is precisely the failure this change exists to prevent. It over-corrects
as well: a fully-factored table silently blesses nonsense pairs like `haiku · xhigh`.
*Why it lost:* it discards the anchors people actually use in order to solve a modelling complaint
nobody has raised, at the highest risk of the three options.

**B1 — Strengthen the step-3 signal row in place.** Change *"effort can be lower"* to *"effort SHOULD
be one step lower"* and stop there.
*Tradeoffs:* one-cell edit, near-zero risk and effort. But it remains a signal row in a *scoring*
table whose output is then overridden by the step-4 pair table and by `commands/plan.md`'s round-up
rule, neither of which mentions it. This is the status quo with a stronger adverb, and the status quo
has already lost this argument 73 times.
*Why it lost:* strengthening advisory prose that sits beside a hard-pinning table changes nothing
about which pair the table produces.

**B3 — Scope the round-up rule to the MODEL dial only.** Rewrite `commands/plan.md` line 127 as "when
a change straddles two levels on the MODEL dial, round up…" and let the EFFORT dial follow `tasks.md`
detail unconditionally.
*Tradeoffs:* small edit, but high risk. It removes a legitimate effort round-up for work that
genuinely straddles medium/high on fiddliness with no design-detail argument in play, and it
over-rotates on a single signal — `tasks.md` detail is one input to the effort dial, not the only one.
*Why it lost:* it trades a one-directional ratchet up for a one-directional ratchet down. The goal is
a dial that moves both ways.

**Chosen: A3 + B2** — keep the single combined table, add both rows, demote the table to explicitly
non-exhaustive anchors, and give the round-down condition one normative home with an explicit
precedence declaration. It captures A1's small diff and reversibility, achieves A2's structural goal
(any pair is reachable) without A2's rewrite, and unlike B1 it outranks the rule that was suppressing
it. The explicit precedence sentence is the load-bearing part: without it, a reader holding both a
round-up and a round-down rule picks the conservative one — the round-up — reproducing the ratchet
with extra words.

## Design

Full drill-down in `design.md`. Concretely:

**`commands/effort.md`**

1. **Step 3, line 58.** The signal row's "points toward" cell changes from `effort can be lower` to
   `Round the EFFORT dial down one step (see the round-down trigger under step 4)` — a pointer to the
   normative rule, not a second weaker statement of it.
2. **Step 4, line 60.** The framing sentence gains a clause declaring the rows to be non-exhaustive
   calibration anchors, so any `{model}` × `{effort}` combination is valid when the dials
   independently point there — plus the tie-break that when several rows match, the row with the more
   specific condition wins (the two new rows being the narrower ones), since row order is a capability
   ladder rather than a first-match order.
3. **Step 4, the table.** Two rows inserted, none modified or removed: `sonnet | low` for mechanical
   sonnet-scope work whose `tasks.md` leaves no design judgment open, placed after the `haiku | low`
   row; and `opus | medium` for a
   broad-blast-radius / opus-triggering subject *outside the executional-risk categories* whose
   `tasks.md` leaves no design judgment open,
   placed after the `sonnet | high` row and before the first `opus | high` row. Position is
   load-bearing — the table reads as an increasing-capability ladder.
4. **Step 4, after line 71.** The round-down trigger block, placed below the table because it modifies
   a table result. It fires when each task names the file, the concrete edit, and how to verify it, so
   the implementer is transcribing decisions rather than making them. Its opening sentence also states
   that it is **not applied twice** — the two new rows already encode this same condition, so an
   `opus | medium` match resolves to `opus.medium` and is never rounded again to `opus.low`. Four
   bullets bound it: EFFORT
   dial only (never lowers the model); one step, never two; precedence over the round-up rule with a
   mandatory mention in the justification; and no firing when the risk is executional rather than
   design (concurrency, invariants, security, auth, migration keep `high`/`xhigh` regardless of task
   detail).

**`commands/plan.md`**

5. **Line 112** adds `opus · medium` to the sentence listing legitimate non-anchor pairs.
6. **Line 125** inserts `opus · medium` (broad reach or contract subtlety, but `tasks.md` leaves no
   design judgment open) into the anchor chain between `sonnet · high` and `opus · high`.
7. **Line 127** keeps the round-up sentence verbatim and appends the round-down trigger with the same
   four bullets, plus a pointer that `commands/effort.md` step 4 is authoritative if the two ever
   disagree.

## Risks & edge cases

- **Under-provisioning genuinely subtle work.** The main risk of making `opus.medium` reachable is
  that subtle changes land there and get implemented sloppily. Three independent guards: the MODEL
  dial is untouched, so the capability floor for subtle work does not move at all; the round-down is
  capped at one step, so an `xhigh` subject can only reach `high`; and the executional-risk carve-out
  removes concurrency/invariant/security/migration work from the trigger's reach entirely.
- **"No design judgment open" is itself a judgment call.** True, and deliberately so — it replaces a
  worse judgment ("which of six hard-coded pairs is closest?"). The three-part operational test — the
  task names the file, names the edit, names the verification — makes it checkable rather than
  vibes-based.
- **A `tasks.md` that only looks detailed.** Long task lists that still say "handle the edge cases
  appropriately" fail the three-part test, so the trigger does not fire. The test is about
  specificity, not length.
- **The trigger swallowing cases that still need round-up.** Bounded by the carve-out bullet and by
  the precedence bullet's careful scoping: the round-up rule keeps full force on the MODEL dial, and
  keeps force on the EFFORT dial for straddles unrelated to task detail. Only the specific collision —
  a task-detail round-down against an effort round-up — resolves downward.
- **Over-correction into a downward ratchet.** The `sonnet | low` row plus a round-down trigger could
  in principle push work below where it belongs. The one-step cap and the untouched round-up rule
  bound this; the intended equilibrium is a dial that moves both ways, not one pinned at the other
  end.
- **Drift between the two files.** They are read by different commands and both write the same
  `effort.md`, so a half-applied change makes the recommendation depend on which command produced it.
  Mitigated by editing both in one slice, by the explicit authoritative-source pointer in the mirror,
  and by a verification task that reads both side by side.
- **Chicken-and-egg on this very change.** This change's own `effort.md` is produced under the *old*
  rubric while proposing the new one. Called out explicitly in `effort.md`'s justification rather than
  papered over.

## Impact

- **Affected spec capabilities: one new capability, `effort-rubric`** (`specs/effort-rubric/spec.md`,
  all `## ADDED Requirements`). The reasoning is worth recording because the first instinct was to
  skip `specs/` entirely. Only four existing capabilities mention effort at all — `run-at-model`,
  `plan-multiple`, `fast-mode`, and `telemetry` — and each consumes the `{model}.{effort}` *token*
  written to `openspec/changes/<id>/effort.md`; none constrains *how the pair is chosen*. So no
  **existing** capability's behavior changes, and none is amended here. But this repo's established
  convention is that a command/skill prose contract **is** a tracked capability — `review-loop`,
  `run-at-model`, `review-severity`, `change-selector`, and `codex-mode` are all prose contracts under
  `openspec/specs/` — and `openspec validate --strict` enforces that every change carries at least one
  delta. The rubric had simply never been captured as a capability. It is captured now, as a new one,
  covering the two properties this change establishes: the table is a non-exhaustive anchor set
  reaching `opus.medium` and `sonnet.low`, and the round-down trigger governs the effort dial with
  precedence over the round-up rule. No existing capability is touched.
- **Backwards compatibility: fully compatible.** `low`, `medium`, `high`, and `xhigh` are already the
  documented valid effort tokens (`commands/effort.md` line 71), so `opus.medium` and `sonnet.low` are
  already parseable by every consumer — `commands/apply.md`'s line-1 parse, `skills/ptp-run-at-model`,
  and the telemetry ledger. This change makes an already-legal token *reachable from the table*; it
  introduces no new value anywhere. Existing archived `effort.md` files remain valid.
- **Docs:** `README.md` needs no edit — it references `/ptp:effort` at line 669 and in the line-1193
  cheatsheet without reproducing the table. No skill under `skills/` restates the rubric. Confirming
  this is a verification task rather than an assumption.
- **Behavioral effect:** future `/ptp:effort` and `/ptp:plan` runs will recommend `opus.medium` for
  changes that today are pushed to `opus.high`. That is the intended effect, and it reduces apply cost
  without lowering the model floor.

## Success criteria

- [ ] The `commands/effort.md` step-4 decision table contains a row whose model column is `opus` and
      effort column is `medium`.
- [ ] The same table contains a row whose model column is `sonnet` and effort column is `low`.
- [ ] Both new rows are positioned so the table still reads in increasing-capability order.
- [ ] An explicit round-down trigger exists in `commands/effort.md` step 4 that references `tasks.md`
      detail, names the EFFORT dial as its only target, caps the adjustment at one step, carves
      out executional risk, and states that it is not applied a second time to the `sonnet | low` /
      `opus | medium` rows that already encode its condition.
- [ ] `commands/effort.md` step 4's framing states that the table rows are non-exhaustive calibration
      anchors rather than the enumeration of legal pairs, and states that the more specific row wins
      when several match.
- [ ] `commands/effort.md` step 3's detailed-`tasks.md` signal row points at the step-4 trigger rather
      than restating it as `effort can be lower`.
- [ ] `commands/plan.md`'s round-up rule text is updated to reference the round-down override and to
      name `commands/effort.md` as authoritative.
- [ ] `commands/plan.md` names `opus · medium` in both the legal-pairs sentence and the anchor chain.
- [ ] Re-evaluating `0040_02_review-loop-severity-threshold` and
      `0040_03_full-apply-review-agent-severity` against the amended table yields `opus.medium`
      directly from a table row, with no manual override.
- [ ] A counter-example check confirms the trigger does **not** fire for a concurrency/security/
      migration change with an equally detailed `tasks.md` — that change still lands `high` or
      `xhigh`.
- [ ] No **shipped** file other than `commands/effort.md` and `commands/plan.md` restates the decision
      table — `README.md` and every file under `skills/` still restate nothing. (This change's own
      planning artifacts under `openspec/changes/0043_01_opus-medium-effort-rubric/` are excluded by
      construction: `design.md` quotes the before/after table and `specs/effort-rubric/spec.md`
      normatively describes it, which is their job.) Neither command file's opus model triggers were
      weakened.
- [ ] Every requirement in `specs/effort-rubric/spec.md` is satisfied by the amended prose in the two
      command files, clause by clause.
- [ ] `npx -y openspec validate 0043_01_opus-medium-effort-rubric --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0043_01_opus-medium-effort-rubric\brainstorm.md`
- Supporting evidence: `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-07-29-0040_02_review-loop-severity-threshold\effort.md`
  and `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-07-29-0040_03_full-apply-review-agent-severity\effort.md`
  (the two hand-overridden `opus.medium` recommendations).
