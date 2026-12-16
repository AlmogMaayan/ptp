# Brainstorm — 0044_02_telemetry-status-leaf

> Produced by `superpowers:brainstorming` in autonomous mode (invoked from `/ptp:plan`). No clarifying
> questions were asked; every ambiguity is resolved below and recorded under **Assumptions**.

## Context

`skills/ptp-telemetry/SKILL.md` is **3459 lines** and 24 top-level sections. It is the single source of
truth for four separate layers — the run ledger (§§1–8), the span/OTLP layer (§§9–15), the report layer
(§§16–21), the Codex-telemetry mechanism (§22), and the analyze engine (§23) — and it is the delegate
for **all seven** `/ptp:telemetry` subcommands. `commands/telemetry.md` (114 lines) is a thin router
whose step 1 hands every subcommand to that one skill.

The consequence is that a reader who wants to know what `/ptp:telemetry status` does must hold a
3459-line file in context to find three sections scattered across it — §8 (the read-only status
methodology), §14.6 (what `status` reports about the environment gate, the receiver, and the lockfile),
and §22.6 (the four read-only Codex preflight checks) — and must not accidentally read the six other
subcommands' contracts as `status`'s. That is the defect the parent epic exists to fix: **one skill and
one command per subcommand.**

This slice is the **first** leaf extraction and therefore the **pattern-setter**. Every later leaf
(`setup`, `start`, `stop`, `export`, `analyze`, `report`) repeats whatever shape is chosen here, so the
shape matters more than the content. `status` was picked to go first precisely because it is **strictly
read-only**: it starts nothing, stops nothing, writes no file of its own, and resolves no change
selector, so a mistake in the extraction cannot corrupt a store or kill a process.

## Goals

1. `skills/ptp-telemetry-status/SKILL.md` exists and is the **only** place the `status` methodology is
   written down.
2. `commands/telemetry-status.md` exists and gives `/ptp:telemetry-status` as a direct front door onto
   that skill.
3. `commands/telemetry.md`'s `status` dispatch arm routes to the new skill; the other six arms are
   **byte-identical** to what they are today.
4. The monolith is smaller by the relocated prose and **carries a pointer at every place that prose
   used to be**, so no existing cross-reference dangles.
5. **Nothing about what `status` reports changes** — not one line of the report, not one verdict, not
   one posture clause.

## Non-goals

- Changing what `status` reports, or its read-only posture.
- Starting or stopping the receiver from anywhere.
- Touching the substrate text (config resolution, store layout, ledger record, the identity wire, the
  credential, the lockfile mechanics, the env gate, the Codex wiring rendering) — 0044_01 owns it.
- Touching the `setup` / `start` / `stop` / `export` / `analyze` / `report` arms or their prose — later
  siblings own those.
- README, `/ptp:status`, deprecation of `/ptp:telemetry status`, or any routing-policy decision —
  0044_09 owns docs and the router endgame.

## Options considered

### Option 1 — Move §8 only; the leaf cites §14.6 and §22.6 in place

The leaf skill holds the §8 methodology and, for the receiver/lockfile reporting and the Codex
preflight, points back at the monolith.

- **Pro:** the smallest possible diff to the monolith; zero chance of colliding with a sibling slice
  that edits §14 or §22.
- **Con:** the status contract stays split across the very file the split exists to shrink. A reader of
  the leaf skill still has to open the monolith to learn what `status` prints, which defeats the goal.
  It also sets the *wrong* pattern: later leaves (`start`, `stop`) would inherit "your contract lives
  half here, half there".
- **Con:** it contradicts the slice brief, which says the leaf **holds** the preflight's four checks and
  the receiver/lockfile-state reporting.

### Option 2 — Move all of §14 and all of §22 into leaves

Treat the whole lifecycle section and the whole Codex-telemetry section as leaf-owned.

- **Pro:** no subsection-level surgery.
- **Con:** wildly out of scope. §14.1–§14.5 are `start`/`stop` (0044_04/0044_05) and §22.1–§22.5 are the
  Codex wire mechanism the *substrate* owns and that `setup` writes. This slice would be making
  decisions for four siblings while they are being planned concurrently.
- **Con:** highest possible merge risk in a nine-way fan-out.

### Option 3 — Move exactly the three status-owned units (§8, §14.6, §22.6), freeze the numbering, leave a pointer stub at each — **CHOSEN**

The leaf skill holds all three; the monolith keeps all three **headings and numbers** with a
one-paragraph pointer body.

- **Pro:** the leaf is self-contained — a reader learns everything `status` does from one file — while
  the substrate stays exactly where every other consumer expects it.
- **Pro:** it is a clean, minimal, repeatable rule for the eight remaining slices: *move your own
  subsections, freeze the numbers, leave a stub.*
- **Pro:** subsection-level granularity means each sibling removes a **disjoint** set of subsections, so
  concurrent slices touch non-overlapping text.
- **Con:** three edit sites in the monolith instead of one, and a dependency on the numbering staying
  frozen. Both are bounded and both are verifiable mechanically.

**Chosen: Option 3.**

> **SUPERSEDED — Option 3's three-unit scope was overruled by `0044_01`.** This brainstorm was written
> before the substrate slice `0044_01_telemetry-substrate-core` converged, and it assumed §14.6 and
> §22.6 were `status`-owned. `0044_01`'s anchor registry classifies both **`class=substrate`**
> (`lifecycle-status-read`, `codex-status-preflight`) and marks only §8 as `class=leaf owner=status`.
> Substrate cites both (§13 → §14.6; §22.2/§22.3 → §22.6), and §14.6's sentinel terminates §14.5's
> `stop` leaf region, so moving them would violate `0044_01`'s LR-5 and destroy `0044_05`'s cut line.
>
> **The plan of record is now Option 1** — *move §8 only; the leaf cites §14.6 and §22.6 where they
> are* — with `0044_01`'s anchor-citation form (LR-3) and *Substrate dependencies* list (LR-4). The
> con recorded against Option 1 above (the leaf is not self-contained) is real and is accepted: a leaf
> owns its methodology, not the substrate it reads. Its third con — *"it contradicts the slice brief,
> which says the leaf **holds** the preflight's four checks and the receiver/lockfile-state
> reporting"* — no longer applies: that brief predates `0044_01`, and `0044_01`'s converged
> classification supersedes it. See `proposal.md` → *Alternatives considered* and `design.md` §1 for
> the settled reasoning.
>
> Everything below is retained as the historical record of how the decision was reached, not as the
> current plan. Where it conflicts with `proposal.md` / `design.md` / `tasks.md`, those govern.

## Design

### The four moving parts

| # | Part | What |
|---|---|---|
| P1 | `skills/ptp-telemetry-status/SKILL.md` | **new.** Holds the relocated §8 + §14.6 + §22.6 prose, verbatim in substance, plus a short framing header and a citation index. |
| P2 | `commands/telemetry-status.md` | **new.** `/ptp:telemetry-status` — thin wrapper: frontmatter, framing paragraph, `## Steps` (invoke P1 → STOP), `## Hard rules`. Takes no argument. |
| P3 | `skills/ptp-telemetry/SKILL.md` | **modified.** §8, §14.6, §22.6 bodies replaced with pointer stubs; the two `status` bullets in `## Hard rules` repointed at P1. Nothing else. |
| P4 | `commands/telemetry.md` | **modified.** Step 1's `status` branch (and the omitted-argument default, which *is* `status`) routes to P1. The other six arms and every table row untouched. |

### Why the section numbering is frozen

`§8` is cited from §20.1, §23.8 and §23.10; `§14.6` from §9.4, §22.6 and the Hard rules; `§22.6` from
§14.6, §22.2, §22.7 and `commands/telemetry.md`. Outside the file, `skills/ptp-run-at-model/SKILL.md`
cites §15, `skills/ptp-codex-mode/SKILL.md` cites §22, and `agents/*.md`, `workflows/ptp-full-apply.js`
and `scripts/*.js` all reference the skill by section. **Renumbering §9–§23 to close the gap left by a
deleted §8 would invalidate every one of those.** So the rule this slice establishes, and every later
leaf inherits:

> **A relocated section keeps its number and its heading forever. Its body becomes a pointer. Sections
> are never renumbered, and a stub is never deleted.**

A stub is not clutter — it is the redirect that makes `(§8)` in §20.1 keep resolving.

### The pointer stub's shape

Three sentences, no methodology: *this section's contract now lives in
`skills/ptp-telemetry-status/SKILL.md`; it is stated there once and is not restated here; the heading
and number are retained so existing cross-references keep resolving.* Any reader arriving from `(§8)`
lands on a working redirect rather than a hole.

### Citation, never restatement

The leaf skill **cites** the substrate and copies none of it:

| Cited | For |
|---|---|
| §1 | resolving `telemetry.mode` / `root` / `port` independently of whether a store exists |
| §2 | the per-epic store layout and the `_unattributed/` bucket |
| §4 | the reduction that makes a run closed or unclosed, counted once |
| §9.2 | the identity/health wire contract the probe speaks |
| §9.4 | the ingestion credential whose match verdict is reported without printing either value |
| §14.1–§14.4 | the lockfile's fields, its two never-conflated states, and the receiver's self-heal |
| §15.2 | the four-key env agreement gate, reported per key, plus the non-gating drift keys |
| §22.2, §22.3 | the Codex wiring rendering and the consent record checks 2–4 read |

This is the substrate contract 0044_01 lands. The leaf reads it; it never re-authors it.

### Two front doors, one methodology

`/ptp:telemetry status` and `/ptp:telemetry-status` both invoke `ptp-telemetry-status` and produce the
same report. Neither command carries methodology. `/ptp:telemetry status` is **not** deprecated here —
that is a routing decision, and 0044_09 owns it.

### The naming collision, stated once

`ptp-telemetry-status` (the skill) and `/ptp:telemetry-status` (the command) are about the **telemetry
store**. `/ptp:status` is the unrelated OpenSpec lifecycle command. They collide by word and nothing
else. The monolith already carries the analogous note for `/ptp:telemetry analyze` versus `/ptp:analyze`
(§23.10) — the same note is written for this pair, in the new files.

## Assumptions

- **A1 — 0044_01 freezes the monolith's numbering.** This slice cites substrate sections by their
  current numbers. If the substrate slice renumbers or renames anything, the citations become a
  mechanical anchor update; `tasks.md` carries a verification step that every `§` the leaf cites
  resolves in the monolith at apply time. 0044_01's artifacts were deliberately **not** read — the
  siblings are being planned concurrently and none has been applied.
- **A2 — the extraction is behavior-preserving.** Zero user-visible change to what `status` prints.
- **A3 — §14.6 and §22.6 are status-owned.** They have no consumer other than `status`; nothing in
  `start`, `stop`, `export`, `report`, `setup`, or `analyze` executes them. If a reviewer disagrees,
  Option 1 above is the cheap fallback and this is the one decision to flip.
- **A4 — commands are auto-discovered.** `.claude-plugin/plugin.json` carries no command manifest, so a
  new file in `commands/` is a new command with no registration step.

## Risks

| Risk | Handling |
|---|---|
| Methodology ends up duplicated in both files and drifts | Stubs contain no methodology; a verification task greps the monolith for the relocated phrases. |
| A sibling slice renumbers sections and the leaf's citations dangle | The frozen-numbering rule is written into the spec delta, and apply-time verification resolves every cited `§`. |
| `(§8)` in §20.1 / §23.8 / §23.10 dangles | Stub retains heading + number; that is the whole reason stubs exist. |
| A stub is read as "status was removed" | Stub names the leaf skill and both front doors. |
| The two front doors drift apart later | Spec requirement: both are wrappers over one skill; neither may carry methodology. |
| The other six router arms get disturbed | Verification task diffs `commands/telemetry.md` and asserts only the `status` branch changed. |
| `/ptp:telemetry-status` confused with `/ptp:status` | Explicit disambiguation line in both new files. |

## Success criteria

1. `/ptp:telemetry status` and `/ptp:telemetry-status` both reach `ptp-telemetry-status` and report
   identically.
2. `skills/ptp-telemetry-status/SKILL.md` states the status methodology once; the monolith states none
   of it.
3. `skills/ptp-telemetry/SKILL.md` still has headings numbered `## 8.`, `### 14.6`, `### 22.6`, each a
   pointer, and no section between §1 and §23 is renumbered.
4. Every `§` the leaf cites resolves to a real heading in the monolith.
5. `commands/telemetry.md` differs from its prior content only inside the `status` dispatch branch.
6. `npx -y openspec validate 0044_02_telemetry-status-leaf --strict` passes.
