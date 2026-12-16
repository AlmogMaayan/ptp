# Design — 0044_02_telemetry-status-leaf

## 1. What is actually being moved — one unit, not three

**One unit.** `0044_01` has converged, and its anchor registry (`design.md` §3.1) is the authority on
what this slice may take:

| Section | Anchor id | Class | Consequence for this slice |
|---|---|---|---|
| §8 | `status-methodology` | **`leaf owner=status`** | **Moves.** Registry row 15: *"section; extracted by `0044_02`"* |
| §14.6 | `lifecycle-status-read` | `substrate` | **Stays.** Registry row 38: *"(c) the `status` leaf will cite it from its new file; also closes §14.5's leaf region"* |
| §22.6 | `codex-status-preflight` | `substrate` | **Stays.** Registry row 58: *"(c) the `status` leaf will cite it"* |

| Unit | Current location | Lines (approx.) | Content |
|---|---|---|---|
| U1 | `skills/ptp-telemetry/SKILL.md` §8 | 496–522 | The five report steps, the strictly-read-only posture, the three-states table |

**Why §14.6 and §22.6 cannot come along, stated as consequences rather than preference.**

1. **LR-5 forbids it three times over.** Substrate cites both: §13 cites §14.6 for the `setup`
   credential verdict, and §22.2 and §22.3 cite §22.6. Moving them would make three substrate rules
   depend normatively on a leaf skill — the precise dependency LR-5 forbids and for which `0044_01`'s
   remedy is *promotion to substrate*, which is exactly what `0044_01` did.
2. **§14.6's sentinel is structural.** `0044_01` Task 4.1 places
   `<!-- ptp-telemetry:anchor id=lifecycle-status-read class=substrate -->` above §14.6 specifically to
   **close §14.5's `stop` leaf region** (`0044_01` design §3, §2). Vacating §14.6's body is survivable;
   removing the heading or its sentinel would silently extend `0044_05`'s cut line over §14.7 and
   §14.8. The safest reading of a structural sentinel is: do not touch the section at all.
3. **The registry names this slice as the citer.** Both rows justify their anchor by criterion (c) —
   *the `status` leaf will cite it from its new file*. The anchors exist **because** this slice cites
   them. Consuming them instead would leave two anchors with no citer and no reason to exist.

So: **§8 moves; §14.6 and §22.6 are cited by anchor and left byte-unchanged.** Everything else in §14
(`start`, `stop`, idempotence, the lockfile states, the self-heal, the hard lifecycle rules) and
everything else in §22 (the wire mechanism, the canonical rendering, the consent record, the routing
rule, the degradation ladder) also stays, as do §§0–7, §9–§13, §15–§21, and §23.

**What the leaf therefore is.** A leaf that owns its subcommand's *methodology* and reads the substrate
for everything else — which is the shape `0044_01`'s LR-1/LR-4 prescribe and the shape the seven
remaining leaves will copy. It is a thinner file than the pre-`0044_01` plan assumed, and that is the
correct outcome, not a shortfall: `status` is the subcommand whose report is most nearly *made of*
substrate readings.

## 2. Frozen numbering — inherited from 0044_01, applied here

`0044_01` §0.3 already states the rule and its `## Hard rules` already pins it:

> **A section's number never changes and is never reused. Extracting a leaf leaves its heading and
> number here as a redirect stub, and the extracted skill preserves the leaf's subsection numbering.**

This slice is the first to **exercise** it. It therefore neither restates the rule as a competing spec
requirement (see `proposal.md` → Impact) nor relies on care: it applies the rule and verifies the
result.

**Inbound references to §8, all of which must keep resolving through the stub:** §20.1 (line 2237,
*"the same exemption `status` holds (§8)"*), §23.8 (line 3254), and §23.10's write-posture table
(line 3340).

**References to §14.6 and §22.6 need no handling at all**, because neither section moves. For the
record, so a later reader can confirm nothing was overlooked: `§14.6` is cited by §13 (line 1261, the
`setup` credential verdict *"without printing it (§14.6)"*), by §22.6 check 4 (line 2673), and by the
`## Hard rules` `status` bullet (line 3392); `§22.6` is cited by §14.6's preflight bullet (line 1434),
by §22.2 (line 2450), and by §22.3 (lines 2490 and 2493). Every one of these is an intra-substrate
citation that this slice leaves untouched. An earlier draft of this slice planned to relocate both
sections and had to classify each of these six citations as surviving or travelling; that bookkeeping is
now moot, and its absence is the clearest signal that the rework simplified rather than complicated the
change.

Note that `commands/telemetry.md`'s hard rule *"`status`'s Codex preflight is read-only and honest"*
restates the preflight's constraints **without** a `§` citation, so it is not a numbering dependency —
but it is a second statement of invariants §22.6 also states. It stays exactly as written: §22.6 stays
too, so the two do not diverge, and the spec delta records that these router-level invariants are
behavior constraints rather than methodology.

**Outbound references into the file from elsewhere in the repo:** after `0044_01`,
`skills/ptp-run-at-model/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, `skills/ptp-config/SKILL.md`,
`skills/ptp-change-selector/SKILL.md`, `skills/ptp-full-apply/SKILL.md` and `commands/telemetry.md`
cite **anchors**; `agents/ptp-apply.md`, `agents/ptp-review.md`, `workflows/ptp-full-apply.js` reference
the skill by name; and `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js` keep `§N` under
`0044_01`'s closed exemption. This slice edits none of them.

The section-number gap §8's stub leaves is deliberate and is not debt to be cleaned up later. Numbering
is an addressing scheme with external consumers, not a presentation detail.

## 3. The redirect stub — exact text

**One stub.** §8's body is replaced; its heading, its number, and its `0044_01` sentinel are retained.

**The sentinel stays, unchanged and un-reclassified.** `0044_01` Task 3.1 places
`<!-- ptp-telemetry:anchor id=status-methodology class=leaf owner=status -->` immediately above
`## 8.`. The stub keeps it verbatim, for three reasons: `0044_01` §0.2 pins anchor ids as stable for
the life of the plugin, so `status-methodology` must not vanish or be renamed; §8 contains **no**
substrate subsection, so `0044_01` LR-5's substrate-stub form does not apply and the class stays `leaf
owner=status`; and the region rule is begin-only, so deleting the sentinel would fold §8's stub into
§7's substrate region. The edit is strictly *body text between the heading and `## 9.`*.

**What the stub may and may not contain — one line, per `0044_01`.** `0044_01` §0.3 and its
frozen-numbering requirement both specify the redirect stub as a body "replaced by **one line** naming
the skill it moved to". That is a converged sibling's requirement on this same capability, so this slice
complies with it literally rather than arguing for a richer stub: an earlier draft of this design
proposed a four-sentence stub carrying a topic inventory, which would have weakened `0044_01`'s rule
from a second requirement in the same capability. The stub is therefore **one line**, naming the skill —
plus a trailing clause pointing at the two `status`-facing substrate subsections that stayed, which
names sections *in this same file* rather than inventorying relocated content, and which exists so the
retained heading is not misread as evidence that the whole `status` contract left.

No procedure and no normative content: no numbered steps, no tables, no verdict strings, no thresholds,
no rules — nothing a reader could act on without opening the leaf.

### §8

```markdown
<!-- ptp-telemetry:anchor id=status-methodology class=leaf owner=status -->
## 8. `status` methodology (read-only)

**Relocated** to **`skills/ptp-telemetry-status/SKILL.md`** (reached from `/ptp:telemetry status` and `/ptp:telemetry-status`); the `status`-facing substrate stays here in §14.6 and §22.6.
```

### §14.6 and §22.6 — no stub, no edit

Both are `class=substrate` under `0044_01` and are left **byte-unchanged**: heading, sentinel, and body.
The leaf cites them as `` `ptp-telemetry` [lifecycle-status-read] `` and
`` `ptp-telemetry` [codex-status-preflight] ``. This is asserted, not merely intended — see `tasks.md`
3.2.

## 4. The two other monolith edits considered — and both dropped

The pre-`0044_01` draft of this slice made two further one-line edits to
`skills/ptp-telemetry/SKILL.md`. The rework removes both, so §8's body is the **only** thing this slice
changes in that file.

1. **Frontmatter `description` — dropped, assigned to `0044_09`.** It still claims the skill owns *"the
   read-only /ptp:telemetry status methodology"*, which becomes stale the moment §8 leaves. But
   `0044_01` explicitly reserves that string: *"Changing the skill's frontmatter `description` … belongs
   to `0044_09`, which will know what actually left."* Nine leaves each rewriting one routing sentence
   is nine chances to conflict on one line, for a staleness that misroutes nobody in the interim: the
   retained §8 stub names the leaf skill, and `commands/telemetry.md` dispatches `status` straight to
   it. Recorded under `proposal.md` → Impact as residual, deliberate staleness.
2. **`## Hard rules`, the `status` bullet — dropped, no longer stale.** The bullet reads *"`status` is
   read-only — it starts and stops nothing … which `status` reports (§14.6)"*. The draft repointed
   `(§14.6)` at the leaf skill. Since §14.6 stays put, the parenthetical still resolves to a live
   substrate subsection and the bullet is correct as written. Its invariant text was always going to
   stay — §20.1 and §23.8 both draw an explicit contrast against it — and now the whole bullet does.

The consequence is worth stating plainly, because it is the strongest evidence the rework is right: the
edit to `skills/ptp-telemetry/SKILL.md` is now a **single body replacement inside a single `leaf`
region**, touching nothing classified `substrate`. That is precisely the cut `0044_01` designed.

## 5. The leaf skill — structure

`skills/ptp-telemetry-status/SKILL.md`:

```
---
name: ptp-telemetry-status
description: <read-only status report: resolved mode and root, and per-epic run counts;
             reached from /ptp:telemetry status and /ptp:telemetry-status; cites the
             ptp-telemetry substrate by anchor and restates none of it>
---

# ptp-telemetry-status — the read-only status contract

## Purpose                      <- what it owns; the two front doors; the citation posture
## Substrate dependencies       <- LR-4, FIRST after Purpose: the anchor list (§6 below)
<!-- ptp-telemetry:anchor id=status-methodology class=leaf owner=status -->   <- carried in verbatim
## 8. `status` methodology (read-only)   <- relocated §8, number preserved per 0044_01 §0.3
### 8.1 The report              <- §8's five steps + the strictly-read-only posture
### 8.2 The three states        <- §8's table, unchanged
## What the substrate reports through this command   <- pure citation, no restatement
## Not to be confused with /ptp:status
## Hard rules
```

**Three structural points, each traceable to `0044_01`.**

- **`## Substrate dependencies` comes first**, immediately after `## Purpose`. LR-4: *"An extracted leaf
  **opens with** a *Substrate dependencies* list naming the anchors it relies on, so a substrate change
  can find its dependents by grep."* The pre-`0044_01` draft put an equivalent list last, as `## 5`; the
  position is the requirement, because grep-ability is the point.
- **The relocated section keeps its number.** `0044_01` §0.3: *"the extracted skill **preserves the
  subsection numbering**, so `§23.4` there means what `§23.4` meant here."* §8 has no subsections today,
  so this slice introduces §8.1 / §8.2 as the natural split and keeps the `## 8.` heading, making the
  correspondence exact and giving the seven following leaves an unambiguous precedent for a rule that
  otherwise only bites when a leaf *has* subsections.
- **The anchor sentinel is carried into the leaf, not merely left behind.** `0044_01` design §1 and §2
  both state the obligation on the extracting slice: *"the leaf slice that later extracts that section
  is obliged to carry the anchor id **into the new file** unchanged."* So
  `<!-- ptp-telemetry:anchor id=status-methodology class=leaf owner=status -->` is written **verbatim
  above the leaf's `## 8.` heading** as well as retained above the monolith's redirect stub (§3). The
  two are different obligations and both apply: the monolith copy keeps the region classified and the
  begin-only region rule intact; the leaf copy is what makes the anchor id resolve to the content it
  names, which is the entire point of a number-independent handle surviving extraction. The id appearing
  in two files is not a bijection violation — `0044_01` scopes both uniqueness ("unique file-wide") and
  its registry/sentinel bijection check to `skills/ptp-telemetry/SKILL.md`.
- **`## What the substrate reports through this command` states nothing.** It is a short section whose
  entire content is two anchor citations plus one sentence each saying what the reader will find there —
  the environment / receiver / lockfile reporting list at
  `` `ptp-telemetry` [lifecycle-status-read] ``, and the four Codex preflight checks at
  `` `ptp-telemetry` [codex-status-preflight] ``. It exists so a reader of the leaf is not left
  wondering where the rest of the report is specified. Under LR-1 it may not paraphrase either; naming
  the topic and pointing is the whole permitted content.

The relocated §8 prose is moved **in substance verbatim** — same five steps, same posture paragraph,
same three-row table including the `0032 — total: 4, closed: 3, unclosed: 1` example. The only permitted
edits are the ones the move forces: §8's intra-file references `§1`, `§2`, `§4`, `§5` become anchor
citations (`config-resolution`, `store-layout`, `append-protocol`, `gate-ordering`) per LR-3.

## 6. The `## Substrate dependencies` list — LR-4, by anchor

The leaf reads the substrate and re-authors none of it. This is the LR-4 list, written into the leaf
directly after `## Purpose` so the dependency set is auditable — and greppable — in one place. **Every
entry is an anchor id, never a section number**, per LR-3: the `§N` form is retained only inside
`skills/ptp-telemetry/SKILL.md` itself and inside the two exempt bundled executables, and this leaf is
neither.

| Anchor (`ptp-telemetry`) | §  | What the leaf needs from it |
|---|---|---|
| `config-resolution` | §1 | resolving `telemetry.mode` / `root` / `port` with the forgiving reader, independently of whether a store exists |
| `store-layout` | §2 | the per-epic store layout and the `_unattributed/` bucket reported alongside the epics |
| `append-protocol` | §4 | the reader reduction that makes a run closed or unclosed, counted once per `run_id` |
| `gate-ordering` | §5 | why the `_unattributed` count is the health signal it is |
| `receiver-identity-wire-contract` | §9.2 | the identity/health wire contract the probe speaks |
| `lifecycle-identity-idempotence` | §14.2 | idempotence by identity, and the lockfile's two never-conflated states |
| `lockfile-self-heal` | §14.4 | where the receiver-owned lockfile repair, and the qualification it places on the read-only posture, are defined |
| `lifecycle-status-read` | §14.6 | **the environment / receiver / lockfile reporting list itself**, which stays in the substrate |
| `preamble-env-gate` | §15.2 | the four-key env agreement gate, per key, plus the non-gating drift keys |
| `codex-canonical-rendering` | §22.2 | the canonical Codex wiring rendering the endpoint and credential checks resolve against |
| `codex-consent-record` | §22.3 | the repository-scoped consent record the preflight reads |
| `codex-status-preflight` | §22.6 | **the four read-only preflight checks themselves**, which stay in the substrate |

The `§` column is a **reading aid for this design document only** and is deliberately *not* reproduced
in the leaf skill — reproducing it there would reintroduce exactly the number-keyed cross-file citation
LR-3 exists to eliminate.

**Two entries dropped from the pre-`0044_01` draft, and why.**

- **§9.4 (the ingestion credential).** `0044_01` gives §9.4 no anchor — it meets none of criteria
  (a)/(b)/(c) — so there is nothing to cite by anchor. The credential facts the report needs reach the
  leaf through `lifecycle-status-read`, which is where the "no credential file in this store" state is
  actually stated. A leaf may not cite an unanchored subsection cross-file, and does not need to.
- **§14.1 (`start`).** The draft cited the range "§14.1–§14.4" as lockfile mechanics. §14.1 is
  `start-methodology`, `class=leaf owner=start`, extracted by `0044_04` — citing it would point this
  leaf at another leaf's redirect stub, and would violate the leaf-cites-substrate posture. The shared
  facts live in §14.2 and §14.4, which are substrate and anchored; the range is replaced by those two
  entries above.

If any of these anchors is renamed later, `0044_01` §0.2 classes that as a breaking change to every
citer, and the repair here is confined to this list and the inline citations beside it.

## 7. The command file

`commands/telemetry-status.md` follows the shape every ptp command already uses (compare
`commands/telemetry.md`, `commands/status.md`):

- Frontmatter: `description` (one sentence, read-only posture stated) and
  `argument-hint: "(no arguments)"`.
- Framing paragraph: what `/ptp:telemetry-status` is, and that `/ptp:telemetry status` is the same
  thing through the router.
- `## Steps`: (1) invoke the `ptp-telemetry-status` skill via the Skill tool; (2) **STOP** at the
  skill's terminal state — the rendered status report.
- `## Hard rules`: read-only (starts nothing, stops nothing, creates nothing, deletes nothing); takes
  **no** argument and resolves **no** change selector, and any argument is reported as unsupported
  without writing anything; no branch guard, no `openspec validate`, no git write; no auto-start
  preamble and no `ptp-run-at-model`; never restate the skill's contract here; and the `/ptp:status`
  disambiguation.

## 8. The router rewiring — exact replacement

`commands/telemetry.md` step 1 today:

```markdown
1. **Invoke the `ptp-telemetry` skill** via the Skill tool, naming the subcommand from `$ARGUMENTS` —
   one of `status`, `report`, `analyze`, `setup`, `start`, `stop`, `export`. Treat an omitted argument
   as `status`, and report any other subcommand as unsupported without writing anything. The skill
   holds the complete methodology; do not restate its steps here.
```

after:

```markdown
1. **Dispatch on the subcommand from `$ARGUMENTS`** — one of `status`, `report`, `analyze`, `setup`,
   `start`, `stop`, `export`. Treat an omitted argument as `status`, and report any other subcommand as
   unsupported without writing anything.
   - **`status`** (including the omitted-argument default) → invoke the **`ptp-telemetry-status`**
     skill via the Skill tool. It holds the `status` methodology and cites the `ptp-telemetry`
     substrate for the environment / receiver / lockfile reporting and the Codex preflight.
     `/ptp:telemetry-status` is the equivalent direct front door onto that same skill.
   - **`report`, `analyze`, `setup`, `start`, `stop`, `export`** → invoke the **`ptp-telemetry`** skill
     via the Skill tool, naming the subcommand.

   Whichever skill is invoked holds the complete methodology; do not restate its steps here.
```

Three further one-line edits in the same file, all about naming the delegate:

- **Frontmatter `description`, last sentence.** It currently ends *"Delegates all methodology to the
  shared `ptp-telemetry` skill."* — an ownership claim that becomes false the moment `status`'s
  methodology moves. Unlike the monolith's own frontmatter (§4 above, deferred to `0044_09`), this
  string belongs to a file this slice is already rewiring and describes the dispatch this slice changes,
  so it is repointed here: *"Delegates all methodology to the shared `ptp-telemetry` skill — and
  `status`'s to the `ptp-telemetry-status` skill."* Nothing else in the description changes; the
  seven-subcommand summary it carries is untouched.
- The framing sentence *"It is a thin wrapper. The config resolution, … all live in the `ptp-telemetry`
  skill."* gains *"— and the `status` methodology lives in the `ptp-telemetry-status` skill."*
- The last hard rule *"Never restate the skill's contract here — … defined once, in `ptp-telemetry`."*
  becomes *"… defined once, in `ptp-telemetry` and, for `status`, in `ptp-telemetry-status`."*

Steps 2–4, the seven-row subcommand table, and every other hard rule are **untouched**. In particular
the hard rules about `status`'s read-only posture, the Codex preflight's honesty, and `/ptp:telemetry`
running no auto-start preamble all stay exactly as written — they are statements about the router's
behavior, which does not change.

## 9. Interaction with the concurrently-planned siblings

- **0044_01 (substrate) — converged, and read in full.** This slice is a strict consumer of it: it takes
  the one region `0044_01` marks `class=leaf owner=status` (§8), cites the anchors `0044_01` registers,
  and edits no `class=substrate` text at all. An earlier draft of this plan was written *before*
  `0044_01` converged and deliberately did not read it; that draft assumed §14.6 and §22.6 were
  `status`-owned and planned to relocate them. `0044_01` classifies both `substrate`. This plan was
  reworked accordingly — see §1 — and the assumption-based posture is retired: `0044_01` is now the
  authority this slice conforms to, not a prediction it hedges against.
- **0044_04 / 0044_05 (`start` / `stop`) — the siblings this rework protects.** Leaving §14.6 in place
  preserves the `lifecycle-status-read` sentinel that terminates §14.5's `stop` leaf region and keeps
  §14.1 (`start-methodology`) untouched for `0044_04`. Had this slice taken §14.6, it would have moved
  the boundary marker defining a sibling's cut line.
- **0044_03 (`setup`) — the same class of error, already caught.** `0044_03` assumed §13.2 and §22.3
  would move into the `setup` leaf; `0044_01` classifies both `substrate` and it was reworked. This
  slice's §14.6 / §22.6 assumption was the identical mistake in a different section, corrected the same
  way.
- **0044_06–0044_08 (the other leaves).** Each removes a *disjoint* set of regions from the monolith and
  adds its own two files, so the monolith edits do not overlap. All of them rewire one arm of
  `commands/telemetry.md` step 1; the two-branch shape introduced here is what makes that a line-level
  move (subcommand name out of the catch-all list, into its own bullet) rather than a rewrite.
- **0044_09 (router + docs).** Inherits a router whose arms are individually addressable, and owns
  README, the front-door policy, and any deprecation.

## 10. Verification approach

There is no test framework here — these are prompt-contract markdown files — so verification is
mechanical inspection, and each check maps to a success criterion:

| Check | Command / method |
|---|---|
| Leaf skill exists with correct frontmatter name | read `skills/ptp-telemetry-status/SKILL.md` |
| Monolith retains §8's heading **and its sentinel** | `grep -n -B1 "^## 8\." skills/ptp-telemetry/SKILL.md` → the `id=status-methodology class=leaf owner=status` sentinel on the line immediately above |
| Monolith holds no §8 methodology | grep for distinctive relocated phrases (`Strictly read-only`, `total: 4, closed: 3, unclosed: 1`) → hits only in the leaf |
| **§14.6 and §22.6 byte-unchanged** | `git diff skills/ptp-telemetry/SKILL.md` → the only hunk lies between `## 8.` and `## 9.`; no hunk touches lines in §14 or §22 |
| No renumbering | `grep -n "^## [0-9]" skills/ptp-telemetry/SKILL.md` → the same **24** numbers (`0`–`23`, `## 0` being the substrate map `0044_01` adds) in the same order as before the change |
| Every cited anchor resolves | for each anchor id in the leaf, `grep -c "^<!-- ptp-telemetry:anchor id=<id> " skills/ptp-telemetry/SKILL.md` → `1`, and the id appears in the §0.5 registry |
| **Leaf carries no `§N` citation of the monolith** | `grep -n "§[0-9]" skills/ptp-telemetry-status/SKILL.md` → hits only in the retained `## 8.` heading/self-references, never as a cross-file citation |
| Six arms untouched | `git diff commands/telemetry.md` → changes confined to step 1, the frontmatter description's last sentence, the framing sentence, and the last hard rule |
| Spec validity | `npx -y openspec validate 0044_02_telemetry-status-leaf --strict` |

## 11. Rollback

Every change is additive-or-textual in four markdown files and nothing reads state. Rollback is
`git revert` of the single commit: the two new files disappear, §8's stub returns to its prose, and
`commands/telemetry.md` returns to the single-delegate dispatch. No store, no process, no persisted
artifact is involved. After the rework the blast radius is smaller still — one body replacement inside
one `leaf` region and one router file — so a revert cannot disturb any `class=substrate` text, because
this slice never wrote any.
