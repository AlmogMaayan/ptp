# 0044_02_telemetry-status-leaf

## Why

`skills/ptp-telemetry/SKILL.md` is a 3459-line monolith that serves all seven `/ptp:telemetry`
subcommands, so learning what `/ptp:telemetry status` does means reading its methodology buried at §8
while ignoring six other subcommands' contracts. This slice extracts the first leaf — `status`, the
only strictly read-only subcommand — and in doing so fixes the **shape** every remaining leaf will
copy.

**What `0044_01` settled, and what it leaves this slice.** `0044_01` has converged. It classifies
exactly **one** `status` region as extractable: §8 carries `class=leaf owner=status`, anchor
`status-methodology`. The two other sections that serve `status` — §14.6 (anchor
`lifecycle-status-read`) and §22.6 (anchor `codex-status-preflight`) — are classified **`substrate`**
and stay in `skills/ptp-telemetry/SKILL.md`. That is not an oversight to route around: substrate
depends on both (§13 cites §14.6; §22.2 and §22.3 cite §22.6), and §14.6's sentinel is what closes
§14.5's `stop` leaf region for `0044_05`. `0044_01`'s anchor registry names *this* slice as their
citer — both rows are justified *"(c) the `status` leaf will cite it from its new file."* So this
slice moves §8 and **cites** the other two through their anchors.

## What Changes

- Add `skills/ptp-telemetry-status/SKILL.md` — the single home of the `/ptp:telemetry status`
  **methodology**: the five report steps, the strictly-read-only posture, and the three-states table
  (the body of §8). It opens with the LR-4 *Substrate dependencies* list and reaches everything else it
  needs — including the environment / receiver / lockfile reporting list and the four Codex preflight
  checks — by **anchor citation** into the substrate, restating none of it.
- Add `commands/telemetry-status.md`, giving `/ptp:telemetry-status` as a direct front door onto that
  skill. It takes no argument and resolves no selector.
- Replace the body of `skills/ptp-telemetry/SKILL.md` **§8 only** with the plain **redirect stub**
  `0044_01` §0.3 defines, retaining its heading, its number, and its
  `<!-- ptp-telemetry:anchor id=status-methodology class=leaf owner=status -->` sentinel. **§14.6 and
  §22.6 are left byte-unchanged** — they are `class=substrate` and this slice may not move them.
- Rewire **only** the `status` arm of `commands/telemetry.md`'s step-1 dispatch — including the
  omitted-argument default, which *is* `status` — to the new skill, and repoint the three sentences in
  that file that name the delegate (the frontmatter `description`'s closing sentence, the framing
  sentence, and the last hard rule). The `report`, `analyze`, `setup`, `start`, `stop`, and `export`
  arms are unchanged, as is the `§16` → `[report-methodology]` citation `0044_01` places there.
- Add three spec requirements: **where the `status` methodology lives** (including the
  *Substrate dependencies* / anchor-citation obligations `0044_01`'s leaf reference contract imposes on
  a leaf skill, and the explicit carve-out that the two `status`-facing substrate regions are not
  "methodology"), **the second front door**, and **the extraction's scope** — exactly one region moves
  and everything else in the file is left untouched. The frozen-numbering and redirect-stub rules
  themselves are **not** restated: `0044_01` already adds them as capability requirements, and this
  slice **applies** them rather than re-asserting them.

No breaking changes and no behavior change. `/ptp:telemetry status` accepts the same input, performs
the same reads, and prints the same report; it simply reaches its methodology through a leaf skill.

## Context

`commands/telemetry.md` is a 114-line router whose step 1 hands every one of seven subcommands to the
same delegate, `skills/ptp-telemetry/SKILL.md`. That skill is the single source of truth for four
layers at once — the run ledger (§§1–8), the OTLP span layer (§§9–15), the report layer (§§16–21), the
Codex-telemetry mechanism (§22), and the analyze engine (§23) — and it is 3459 lines long. Every
consumer (`skills/ptp-run-at-model/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, `agents/ptp-apply.md`,
`agents/ptp-review.md`, `workflows/ptp-full-apply.js`, `scripts/ptp-otel-sink.js`) references it. After
`0044_01`, every referrer other than the two bundled executables cites it **by anchor**; the executables
`scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js` are a closed, named exemption that
keeps `§N`, which frozen numbering keeps valid.

The `status` contract is served by three regions of that file, and `0044_01` classifies them
differently. §8 (`status-methodology`, `class=leaf owner=status`) holds the read-only methodology and
the three-states table — it is `status`-owned and is what this slice extracts. §14.6
(`lifecycle-status-read`) holds what `status` reports about the environment gate, the receiver, and the
lockfile; §22.6 (`codex-status-preflight`) holds the four read-only Codex preflight checks. Both of
those are **`substrate`**, and both have consumers other than `status`: §13 cites §14.6 for the `setup`
credential verdict, §22.2 and §22.3 cite §22.6, and §14.6's sentinel closes §14.5's `stop` leaf region.
Moving either would make `0044_04`'s and `0044_05`'s cut lines and three substrate citations depend on
a file this slice creates — exactly the substrate→leaf dependency `0044_01`'s LR-5 forbids.

`status` is the right first extraction because it is the only subcommand that starts nothing, stops
nothing, writes no file of its own, prunes nothing, and resolves no change selector. A defect in this
slice cannot corrupt a store or kill a process — it can only mis-word a report — which makes it the
cheapest possible place to get the extraction shape wrong and fix it before eight siblings copy it.

## Goals

- `skills/ptp-telemetry-status/SKILL.md` exists and is the only **skill** that states the `status`
  methodology §8 holds. (The short `status` invariants already asserted in `commands/telemetry.md`'s
  hard rules and in the capability spec are behavior constraints, not methodology, and stay put. The
  substrate `status`-facing contracts §14.6 and §22.6 state are substrate, not this leaf's methodology,
  and stay put too.)
- `/ptp:telemetry-status` exists and reaches that skill; `/ptp:telemetry status` reaches the same skill
  and produces the same report.
- `skills/ptp-telemetry/SKILL.md` still contains the heading `## 8.` with its sentinel intact, carrying
  a redirect stub rather than methodology, and no section between §0 and §23 is renumbered.
- `### 14.6` and `### 22.6` are **byte-unchanged**, sentinels and bodies alike.
- Every citation the leaf skill makes into the monolith names a **registered anchor id** that exists as
  a sentinel there, per `0044_01`'s LR-3, and the leaf opens with the LR-4 *Substrate dependencies*
  list.
- `commands/telemetry.md` differs from its prior content only where the `status` arm is dispatched
  (plus the three sentences that name the delegate: the frontmatter description's closing sentence, the
  framing sentence, and the last hard rule).

## Non-goals

- **No change to what `status` reports.** Not a verdict, not a count, not a posture clause.
- **No receiver start or stop** from anywhere, and no change to the lifecycle.
- **No substrate text.** Config resolution (`config-resolution`), store layout (`store-layout`), the
  append protocol (`append-protocol`), gate ordering (`gate-ordering`), the identity wire
  (`receiver-identity-wire-contract`), the shared lifecycle contract
  (`lifecycle-identity-idempotence`, `lockfile-self-heal`), the `status` lifecycle read
  (`lifecycle-status-read`), the env gate (`preamble-env-gate`), and the Codex substrate
  (`codex-canonical-rendering`, `codex-consent-record`, `codex-status-preflight`) are all
  `class=substrate` under `0044_01`. This slice cites them and edits none of them.
- **No `start` text.** §14.1 (`start-methodology`) is `class=leaf owner=start` and belongs to
  `0044_04`. This slice neither moves nor cites it — the shared lifecycle facts the leaf needs live in
  §14.2 (`lifecycle-identity-idempotence`), §14.3, and §14.4 (`lockfile-self-heal`), which are
  substrate.
- **No frontmatter `description` edit to `skills/ptp-telemetry/SKILL.md`.** `0044_01` assigns that
  string to `0044_09`, "which will know what actually left". Editing it per-leaf would mean nine
  successive rewrites of one routing sentence; this slice leaves it and records the residual staleness
  under *Impact*.
- **No other subcommand.** `setup`, `start`, `stop`, `export`, `analyze`, and `report` — and their
  prose — belong to siblings 0044_03 through 0044_08.
- **No docs, no README, no deprecation.** Whether `/ptp:telemetry status` is eventually retired in
  favor of `/ptp:telemetry-status` is a routing decision owned by 0044_09.
- **No renumbering of the monolith**, now or as cleanup later.

## Alternatives considered

**Chosen — move §8 only, leave its redirect stub, and have the leaf cite §14.6 and §22.6 by anchor
where they are.** Smallest possible monolith diff and zero collision risk with the siblings that edit
§14 and §22. This is the only option consistent with `0044_01`'s converged classification, which marks
§8 `class=leaf owner=status` and §14.6 / §22.6 `class=substrate` while naming this slice as their
citer. The cost is real and accepted: the `status` **substrate** stays in the monolith, so a reader of
the leaf follows two anchors to learn everything `status` prints. That cost is what the *Substrate
dependencies* list (LR-4) exists to make cheap, and it is the same cost every other leaf pays — a leaf
owns its methodology, not the substrate it reads.

**Alternative A — move §8, §14.6, and §22.6, stubbing all three.** Makes the leaf self-contained: a
reader learns the whole `status` report from one file. **Rejected, and now rejected on hard grounds
rather than preference.** `0044_01` classifies both §14.6 and §22.6 `class=substrate`, so moving them
violates LR-5 twice over: three substrate citations (§13 → §14.6, §22.2 → §22.6, §22.3 → §22.6) would
come to depend normatively on a leaf skill, and §14.6's sentinel — the terminator of §14.5's `stop`
leaf region — would leave with it, destroying `0044_05`'s cut line. `0044_01`'s registry rows for both
anchors state the intended relationship explicitly: *"the `status` leaf will cite it from its new
file."* This was this slice's plan of record before `0044_01` converged; it is recorded here as the
rejected option so the reversal is legible rather than silent.

**Alternative B — move all of §14 and all of §22 into leaves.** Avoids subsection-level surgery.
Rejected as far out of scope and highest-risk: §14 and §22 are both `class=substrate` sections under
`0044_01`, §14.1/§14.5 are `start`/`stop` leaves (0044_04, 0044_05), and §22.1–§22.5 are the Codex wire
mechanism the substrate owns and `setup` writes.

**Alternative C — delete §8 and renumber §9–§23 to close the gap.** Rejected outright, and forbidden by
`0044_01`'s frozen-numbering requirement. `§8` is cited from §20.1, §23.8, and §23.10, and roughly 250
`§N` citations in the two unedited bundled executables are keyed to these numbers. Renumbering
invalidates all of them at once, silently, with no mechanical way to notice.

## Design

**Four parts, in dependency order.**

1. `skills/ptp-telemetry-status/SKILL.md` (new). Frontmatter `name: ptp-telemetry-status` and a
   `description` scoped to the read-only status report. Body: a framing paragraph, the LR-4
   ***Substrate dependencies*** list **first**, then the relocated §8 methodology (the five steps, the
   read-only posture, the three-states table) with its subsection numbering preserved per `0044_01`
   §0.3, a short *What the substrate reports through this command* section that **cites**
   `lifecycle-status-read` and `codex-status-preflight` without restating either, a disambiguation note
   against `/ptp:status`, and a `## Hard rules` block. It carries the anchor id `status-methodology`
   forward unchanged, as `0044_01` obliges the extracting slice to do.
2. `commands/telemetry-status.md` (new). The established ptp command shape: frontmatter with
   `description` + `argument-hint`, a framing paragraph, `## Steps` whose first step invokes the skill
   via the Skill tool and whose last step STOPs at the skill's terminal state, and `## Hard rules`.
   Takes **no** argument; any argument is reported as unsupported without writing anything.
3. `skills/ptp-telemetry/SKILL.md` (modified, **one section only**). §8's body becomes the plain
   redirect stub `0044_01` §0.3 defines, with its heading, number, and `status-methodology` sentinel
   retained. §14.6 and §22.6 are **not touched** — they are substrate. Consequently the `## Hard rules`
   bullet *"`status` is read-only …"* keeps both its invariant text **and** its `(§14.6)` parenthetical,
   which still resolves to a live substrate subsection, and the frontmatter `description` is left to
   `0044_09` per Non-goals.
4. `commands/telemetry.md` (modified). Step 1 becomes a two-branch dispatch: `status` (and the
   omitted-argument default) → `ptp-telemetry-status`; the other six → `ptp-telemetry`. The
   seven-subcommand table, steps 2–4, and every hard rule about `export` / `report` / `analyze` / `setup`
   are untouched; only the closing *"never restate the skill's contract here"* rule gains the second
   skill name.

**Citation, never restatement — by anchor, per LR-3.** Every citation the leaf makes into the monolith
names a registered anchor id, not a section number: `config-resolution`, `store-layout`,
`append-protocol`, `gate-ordering`, `receiver-identity-wire-contract`,
`lifecycle-identity-idempotence`, `lockfile-self-heal`, `lifecycle-status-read`, `preamble-env-gate`,
`codex-canonical-rendering`, `codex-consent-record`, and `codex-status-preflight`. It copies none of
them. The `§N` form stays inside `skills/ptp-telemetry/SKILL.md` and inside the two exempt bundled
executables, and appears nowhere in the leaf.

**Frozen numbering is applied here, not re-declared.** `0044_01` already states the rule — *a section
number never changes and is never reused; an extracted leaf leaves a numbered redirect stub, and the
extracted skill preserves the leaf's subsection numbering* — in `## Hard rules`, in §0.3, and as a
capability requirement. This slice is the first change to **exercise** it, so it applies the rule and
verifies the result rather than restating it in a second, competing requirement. The §8 stub is a
redirect, not clutter — it is what keeps `(§8)` in §20.1, §23.8, and §23.10 resolving.

**Two front doors, one methodology.** `/ptp:telemetry status` and `/ptp:telemetry-status` invoke the
same skill and print the same report. Neither command carries methodology, and neither is deprecated
here.

## Risks & edge cases

- **Duplication drift** — the methodology ending up in both files and diverging. Handled: the stub
  contains no methodology, and a verification task greps the monolith for §8's relocated phrases. The
  narrower risk this rework introduces — the leaf paraphrasing §14.6 or §22.6 while "citing" them —
  is covered by LR-1 and by a verification task asserting the leaf holds no copy of either.
- **Dangling anchor citations** — the leaf naming an anchor id that no sentinel carries. Handled: a
  verification task resolves every anchor id the leaf cites against the `id=` sentinels and the §0.5
  registry in `skills/ptp-telemetry/SKILL.md` at apply time, and fails on any id with no sentinel.
  `0044_01` has converged, so the anchor set this slice cites is the settled one rather than a
  prediction; anchor ids are additionally pinned "stable for the life of the plugin" by `0044_01`.
- **Re-classifying a substrate section by accident** — the failure this slice's plan was reworked to
  avoid. Handled: §14.6 and §22.6 are asserted **byte-unchanged** by a verification task, and the spec
  delta names §8 as the only relocated section.
- **A stub read as a removal** — someone concluding `status` was deleted. Handled: the §8 stub names the
  leaf skill and both front doors.
- **Front-door drift** — `/ptp:telemetry-status` and `/ptp:telemetry status` growing different behavior.
  Handled by a spec requirement that both are wrappers over one skill and neither may carry methodology.
- **Collateral damage to the other six arms** — an over-broad edit to `commands/telemetry.md`. Handled
  by a verification task that diffs the file and asserts nothing outside the `status` branch and the
  three named sentences changed.
- **Name collision** — `/ptp:telemetry-status` versus the unrelated OpenSpec `/ptp:status`. Handled by
  an explicit disambiguation line in both new files, following the precedent §23.10 already sets for
  `/ptp:telemetry analyze` versus `/ptp:analyze`.
- **Concurrent sibling edits to `commands/telemetry.md`** — every leaf slice rewires one arm of the same
  step-1 dispatch. Handled by the two-branch shape: each sibling moves its own subcommand from the
  catch-all branch into its own, which is a line-level rather than file-level conflict.
- **No unhappy runtime path exists.** These are prompt-contract markdown files; there is no network
  call, no concurrency, and no state to race. The only failure mode is prose that says the wrong thing.

## Impact

- **Spec capability:** `telemetry` (`openspec/specs/telemetry/spec.md`). One MODIFIED requirement
  (*A /ptp:telemetry command exposes a read-only status subcommand*) and three ADDED requirements: leaf
  ownership of the `status` methodology, the second front door, and *The status extraction takes exactly
  one region and leaves the rest untouched* — a **scope** requirement about this extraction, not a
  restatement of the stub / frozen-numbering pattern. That pattern is deliberately **not** re-asserted
  here: `0044_01` already adds *Section numbering is frozen and leaf extraction never renumbers* to this
  same capability, covering the redirect stub, the preserved subsection numbering, and the never-renumber
  rule. Restating it would put two requirements on one rule in one capability, and — because the earlier
  draft of this slice also named §14.6 and §22.6 as relocated — that second copy would have contradicted
  `0044_01` outright. This slice **applies** the inherited requirement and constrains its own scope
  against it.
  The requirement *Shape R status reports a read-only Codex preflight* is **not** modified: it constrains
  what `/ptp:telemetry status` reports, which is unchanged, and never states where the prose lives.
  **Known, deliberately-inherited tension, recorded so it is not mistaken for something this slice
  introduced:** that requirement's scenario *"A credential mismatch is reported without printing the
  credential"* triggers on a credential that is *"absent or does not match"* and reports both as *"the
  reason Codex rows will be absent"*, whereas §22.6 separates the two states, calling only the **absent**
  one delivery-breaking and a **fingerprint mismatch** stale consent with delivery unaffected. The
  tension pre-exists this change on both sides, and after the rework this slice does not even move the
  prose in question — §22.6 stays substrate. Reconciling it would alter a normative contract, which this
  behavior-preserving extraction may not do, so it is left to 0044_09, which owns the epic's spec
  cleanup. Recorded here only so a reader does not attribute it to this extraction.
- **Residual staleness deliberately not fixed here:** after §8 leaves, `skills/ptp-telemetry/SKILL.md`'s
  frontmatter `description` still claims the skill holds *"the read-only /ptp:telemetry status
  methodology"*. `0044_01` assigns that string to `0044_09`. Nothing routes on it incorrectly in the
  meantime — the retained §8 stub names the leaf skill, and `commands/telemetry.md` dispatches `status`
  to it directly.
- **Backwards compatibility:** fully compatible. `/ptp:telemetry status` keeps working identically; no
  argument, output, file, or store shape changes.
- **Telemetry:** none. This slice writes no telemetry, changes no write point, and adds no ledger or
  span field. `/ptp:telemetry-status` inherits `/ptp:telemetry`'s exemption from the auto-start preamble
  and the branch guard.
- **Docs / migration:** none in this slice. README and any deprecation of `/ptp:telemetry status` belong
  to 0044_09.

## Success criteria

1. `/ptp:telemetry status`, `/ptp:telemetry` with no argument, and `/ptp:telemetry-status` all reach
   `skills/ptp-telemetry-status/SKILL.md`.
2. `skills/ptp-telemetry-status/SKILL.md` states §8's methodology once — the five report steps, the
   strictly-read-only posture, and the three-states table — opens with the *Substrate dependencies*
   list, and restates no substrate contract, including no copy or paraphrase of §14.6's reporting list
   or §22.6's four checks.
3. `skills/ptp-telemetry/SKILL.md` contains no §8 methodology, still contains the heading `## 8.` with
   its `status-methodology` sentinel as a redirect stub, and has no renumbered section between §0 and
   §23.
4. `### 14.6` and `### 22.6` are byte-unchanged in `skills/ptp-telemetry/SKILL.md`, and the
   `## Hard rules` `status` bullet still carries its `(§14.6)` parenthetical.
5. Every anchor id cited by the leaf skill exists as an `id=` sentinel and as a §0.5 registry row in
   `skills/ptp-telemetry/SKILL.md`, and the leaf contains no `§N` citation of the monolith.
6. `commands/telemetry.md` still dispatches seven subcommands, and the six non-`status` arms still name
   `ptp-telemetry`.
7. `npx -y openspec validate 0044_02_telemetry-status-leaf --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0044_02_telemetry-status-leaf\brainstorm.md`
- Monolith under extraction: `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` (§8 only; §14.6 and
  §22.6 are cited, not moved)
- Substrate contract this slice conforms to: `openspec/changes/0044_01_telemetry-substrate-core/`
  (`design.md` §3.1 anchor registry rows for `status-methodology`, `lifecycle-status-read`, and
  `codex-status-preflight`; §5 frozen numbering and the stub forms; §6 LR-1 through LR-5)
- Router under rewiring: `E:\git\AlmogMaayan\ptp\commands\telemetry.md`
- Capability spec: `E:\git\AlmogMaayan\ptp\openspec\specs\telemetry\spec.md`

Part of splitting "split the ptp-telemetry monolith into one skill + one command per subcommand" into
slices 0044_01_telemetry-substrate-core, 0044_02_telemetry-status-leaf, 0044_03_telemetry-setup-leaf,
0044_04_telemetry-start-leaf, 0044_05_telemetry-stop-leaf, 0044_06_telemetry-export-leaf,
0044_07_telemetry-analyze-leaf, 0044_08_telemetry-report-leaf, 0044_09_telemetry-router-and-docs. This
slice depends on 0044_01_telemetry-substrate-core.
