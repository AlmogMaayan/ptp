# 0044_07_telemetry-analyze-leaf — give `analyze` its own skill and command

## Why

`skills/ptp-telemetry/SKILL.md` is a 3,459-line monolith, and the `analyze` contract inside it (§23,
~630 lines) is one of the densest invariant sets in the repo — yet reading or editing it costs a
reader the whole file. This slice extracts `analyze` into its own skill and its own command so the
contract is readable and editable on its own, without changing one engine behaviour or one rendered
figure.

## What Changes

- **Add `skills/ptp-telemetry-analyze/SKILL.md`** — the current §23 in full (§23.1–§23.10), plus a
  purpose header, an explicit section-citation convention, and the seven `analyze` hard rules moved
  out of the monolith.
- **Replace §23 in `skills/ptp-telemetry/SKILL.md` with a numbered forwarding stub** that restates no
  normative content, and replace its seven `analyze` hard-rules bullets with one pointer bullet.
- **Add `commands/telemetry-analyze.md`** — a direct front door, `/ptp:telemetry-analyze`, dispatching
  to the new skill. It is **not** an eighth `/ptp:telemetry` subcommand.
- **Rewire `commands/telemetry.md`'s `analyze` arm** to invoke `ptp-telemetry-analyze` instead of
  `ptp-telemetry`. The router still accepts **seven** subcommands and still dispatches `analyze`.
- **Repoint `scripts/ptp-telemetry-analyze.js`'s normative-contract header** at the new skill and
  record the `§` citation convention there. No logic change; the 34 `§23.x` comments stay
  byte-identical.
- **Spec deltas against `telemetry` only** — one ADDED requirement for the new arrangement, four
  MODIFIED requirements whose text named the monolith as the methodology's home (including the one
  whose scenario asserts the 0039_02 diff was *additive with no section renumbered*, which this
  change necessarily supersedes).

No behaviour is added, removed, or altered. No selector, no flag, no `write` keyword.

## Context

`analyze` is specified twice by construction: once as prose in `skills/ptp-telemetry/SKILL.md` §23
(lines 2730–3360), once as executable code in `scripts/ptp-telemetry-analyze.js` (1,504 lines), and
§23 states in terms that changing one is changing the other **in the same change**. Its front door is
the `analyze` arm of `commands/telemetry.md` — a frontmatter `description`, an `argument-hint`, a
subcommand-table row, a Step-1 enumeration entry, a Step-3 pass-through paragraph, a Step-4 terminal
state, and three hard rules. Seven further `analyze` bullets sit in the monolith's own *Hard rules*.

The monolith is also where `report`'s sections (§16–§21) record that `analyze` is *a separate
reader, not an exception*, citing `§23.8` twice and `§23.9` four times by number, plus four bare
`§23` references; `§23.7` is cited once more from the monolith's own *Hard rules*. And the script
cites `§23.x` on 34 comment lines. So §23's **section number is an interface**, not an internal
detail: it is named from eleven places inside its own file and from
`scripts/ptp-telemetry-analyze.js` — which, measured against the working tree, is the **only** other
file in the repo that cites `§23` at all.

The gap this slice closes is purely one of locality and editability. The gap it must **not** open is
a second source of truth: the monolith's *Hard rules* currently restate the wrapper set verbatim,
which is a harmless same-file summary today and becomes a genuine cross-file duplicate the moment the
definition lives elsewhere.

## Goals

- A reader who opens `skills/ptp-telemetry-analyze/SKILL.md` alone can implement or audit `analyze`
  completely — every caveat, measured figure, and degradation rule present.
- `/ptp:telemetry analyze` and `/ptp:telemetry-analyze` both dispatch to that skill and render the
  identical breakdown.
- The wrapper set and the navigation-no-op set each still live in **exactly two** files.
- Every pre-existing `§23.x` citation — in the monolith, in the script — still resolves in one hop.
- Every `§N` (N ≤ 22) citation inside the moved text still resolves, under a convention stated once.
- `report`'s methodology sections have no removed or reworded line.
- `openspec validate 0044_07_telemetry-analyze-leaf --strict` passes.

## Non-goals

- **No engine behaviour change.** `scripts/ptp-telemetry-analyze.js` gains no logic edit; only its
  header comment moves its pointer.
- **No new capability for `analyze`**: no selector, no day/session flag, no `write` keyword, no
  `analyze.md`, no second deletion point.
- **No README or `plugin-docs` edit** — docs belong to `0044_09_telemetry-router-and-docs`. Nothing
  here falsifies a `plugin-docs` requirement: the README documents `/ptp:telemetry analyze`, which
  still exists and behaves identically.
- **No edit to `skills/ptp-change-selector/SKILL.md`** or to `openspec/specs/analyze/spec.md` — both
  are required by the existing `telemetry` spec to stay untouched.
- **No manifest edit.** Commands are auto-discovered from `commands/*.md`.
- **No restructuring of the substrate** beyond removing §23 and its hard-rules bullets. §§1–22 keep
  their numbers and content; whatever else happens to them is `0044_01`'s and the sibling leaves'.

## Alternatives considered

**1. Renumber the new skill's sections to §1–§10.** *(Rejected.)* Reads better in isolation, but the
`§23.x` numbering is cited from 34 script comments plus a dozen monolith and spec references. Every
one would need a mechanical edit whose only reviewable check is a mapping table — pure churn against
a fidelity-critical move, and it would leave the epic's other leaves choosing between an equally large
coordinated renumber and an inconsistent family. Keeping `§23.x` also makes bare `§N` globally
unambiguous across the split files, which is what makes the citation convention (below) work at all.
Cost of the choice: a standalone skill whose first section is "§23", paid for by one header sentence.

**2. Rewrite each of the 90 outbound citations as `ptp-telemetry §10.6`.** *(Rejected.)*
Self-describing at every site, but it puts 90 edits inside exactly the text whose byte-fidelity is
this change's main risk, and it destroys the review property that the relocation diff shows *no*
prose change. It also pre-guesses where sibling leaves will land §17 and §19. The chosen alternative
— one declared convention block, zero body edits — keeps the move verifiably verbatim and localises
the only thing that could go stale to a single paragraph.

**3. Delete §23 outright instead of leaving a stub.** *(Rejected.)* Six `§23.x` citations in §16–§21
would dangle. Worse, those citations are load-bearing: they are how `report`'s sections record that
`analyze` is a separate reader rather than an exception to their rules. A numbered stub keeps them
resolving and generalises into the epic's forwarding convention — every relocated section leaves a
numbered slot, so *every* bare `§N` in *every* leaf stays resolvable from the substrate.

**4. Keep the `analyze` hard-rules bullets in the monolith.** *(Rejected.)* They restate the wrapper
set verbatim. Same-file summary today; second source tomorrow. Moving them is what preserves §23.3's
"exactly two places" rule.

**5. Ship the skill without a new command** or **make the new command an alias that re-enters the
router**. *(Both rejected.)* The first contradicts the epic brief and leaves `analyze` the only
subcommand without a direct front door once its siblings land; the second adds a hop for no gain and
leaves the router holding the methodology pointer anyway.

## Design

**Files.** Create `skills/ptp-telemetry-analyze/SKILL.md` and `commands/telemetry-analyze.md`; modify
`skills/ptp-telemetry/SKILL.md` (delete §23 + seven hard-rule bullets, insert stub + one bullet),
`commands/telemetry.md` (three `analyze`-local edits), and `scripts/ptp-telemetry-analyze.js` (header
comment only).

**The relocation is verbatim with four enumerated exceptions**: the banner line is dropped, the
`§23.10` sentence naming the front door gains the new command (and states the router's count stays
seven), the frontmatter/purpose/convention header is new, and the hard rules are appended. Anything
else that differs is a defect — `design.md` makes this checkable with a `diff` against the extracted
range.

**The citation convention**, stated once in the new skill and mirrored in the script header: `§23.x`
is the analyze skill; every other `§N` (N ≤ 22) is `skills/ptp-telemetry/SKILL.md`, which keeps a
numbered forwarding stub wherever a section has itself relocated. §17.0's banned subtraction,
§17.1/§17.2's never-conflated figures and §19's footer obligation are classified **substrate** by
`0044_01` and stay in that file outright, so those citations resolve with no hop at all; the
forwarding stub carries the genuinely-relocating targets (§8, §12.4, §16, §17.4, §17.5, §18.2,
§19.1, §19.4, §20.1–§20.3, §21, §21.2). Either way this leaf names no sibling leaf skill.

**`0044_01`'s leaf reference contract is fully discharged, and the two conflicts this slice declared
against it are both closed by its post-convergence amendment.** Discharged here: the new skill opens
with the *Substrate dependencies* list LR-4 requires; §23's `analyze-methodology` anchor id is
carried into it; the anchor sentinel — which sits inside the extracted range and so must be
deliberately re-emitted, not merely left alone — is preserved byte-identically above the forwarding
stub; and the stub is the **single line** `0044_01`'s redirect-stub rule prescribes, not a summary.
Closed by `0044_01`: (i) the registry gap that made LR-3's anchor form unsatisfiable — six anchors
were minted for the substrate targets this file cites (`[receiver-artifacts-and-store]`,
`[raw-entry-envelope]`, `[span-value-encodings]`, `[span-kind-set]`, `[raw-record-superset]`,
`[ledger-join-window-rules]`), taking the registry from 60 to **66**, so all 21 anchored targets are
named in anchor form in the dependencies list, while the eight remaining unanchored targets (§12.4,
§17.4, §18.2, §19.4, §20.1–§20.3, §21.2) are sibling-leaf-owned and keep `§N` under LR-3's now
explicit, **closed third case**; and (ii) Goal 3, which is narrowed so that Task 5's single
file-identity comment repoint in `scripts/ptp-telemetry-analyze.js` is **explicitly permitted**
rather than forbidden. `design.md` § *Interaction with `0044_01`'s anchor contract* and § *The script
header* hold the full disposition; the *Amendment* section below is the provenance trail.

**Dispatch.** `commands/telemetry.md` keeps `analyze` in its subcommand table and Step-1 enumeration
— removing it would route the invocation to the unsupported path and break a spec scenario — and adds
one routing exception: `analyze` is the one subcommand whose methodology is not in `ptp-telemetry`.
`commands/telemetry-analyze.md` is the direct door for the same subcommand, carrying the posture, the
no-selector rule, the unsupported-argument rule, and the `/ptp:analyze` disambiguation, and restating
no methodology.

## Risks & edge cases

- **A caveat is silently dropped in a ~630-line move.** The dominant risk: a deletion looks like a
  clean diff. Handled by extracting the byte range mechanically rather than retyping, then diffing
  the extract against the landed file, plus presence checks on all ten subsections, the three tables,
  and the three block quotes.
- **The wrapper set ends up in three places.** Handled by moving the hard-rules bullets and verifying
  with a repo-wide grep that `claude_code.subagent_completed` appears in exactly two implementation
  files.
- **A `§23.x` citation dangles.** Handled by the numbered stub; verified by grepping the monolith and
  the script and confirming each resolves.
- **A `§N` citation in the moved text loses its home** — e.g. if `0044_01` renumbered the substrate.
  Handled by the single convention block (one place to fix) and a verification step that walks every
  distinct `§N` in the new skill and confirms a matching substrate heading.
- **Concurrent sibling edits** to `commands/telemetry.md` and the monolith. Handled by confining
  edits to `analyze` regions and instructing the implementer to locate every edit by anchor text
  rather than by the line numbers recorded at planning time.
- **The change contradicts its own spec.** The existing requirement *analyze is a subcommand rather
  than a report mode* carries a scenario asserting the diff is additive with no section renumbered.
  Handled by the MODIFIED delta; without it this change is spec-violating on arrival.
- **`/ptp:telemetry-analyze` read as an eighth subcommand.** Handled by stating the opposite in the
  new command, in §23.10, and by leaving the router's "seven" wording untouched.
- **Empty/degenerate inputs** are unaffected: the empty-store statement, the CSV-fallback
  degradation, and the never-suppressed footer are relocated unchanged and re-verified by running the
  engine once against the live repo.

## Impact

- **Capabilities:** `telemetry` (`openspec/specs/telemetry/spec.md`) — one ADDED, four MODIFIED
  requirements. No other capability is touched; `openspec/specs/analyze/spec.md` and
  `openspec/specs/plugin-docs/spec.md` are deliberately unmodified.
- **Backwards compatibility:** N/A — pre-production plugin. Both invocation paths that existed before
  (`/ptp:telemetry analyze`, and the engine invoked directly) behave identically; one new path is
  added.
- **Telemetry:** none of the store's records, columns, or figures change. `analyze` still reads the
  raw superset, still prunes nothing.
- **Docs/migration:** README updates are `0044_09`'s. No manifest edit, no version bump here.

## Success criteria

Checkable during `/ptp:review`:

1. `skills/ptp-telemetry-analyze/SKILL.md` contains §23.1–§23.10 and a `diff` against the extracted
   source range shows only the four enumerated exceptions.
2. `skills/ptp-telemetry/SKILL.md` contains a §23 stub with **no** normative restatement, and no
   `report` methodology line appears in its diff.
3. `claude_code.subagent_completed` and `pushd` each appear in exactly two implementation files:
   the new skill and `scripts/ptp-telemetry-analyze.js`.
4. `commands/telemetry-analyze.md` exists and dispatches to `ptp-telemetry-analyze`;
   `commands/telemetry.md` routes `analyze` to the same skill and still describes **seven**
   subcommands, with no occurrence of "six".
5. `git diff scripts/ptp-telemetry-analyze.js` shows only the header hunk;
   `node scripts/ptp-telemetry-analyze.js --repo .` exits `0` and `--bogus` exits `2`.
6. Every `§` reference in the new skill and the script resolves under the stated convention —
   verified per `tasks.md` 7.4 at subsection granularity, not just at `##` granularity.
   The new skill also carries the *Substrate dependencies* list — naming **all 21** anchored
   substrate targets it cites, including the six `0044_01` minted for it — and names the
   carried-over `analyze-methodology` anchor id; the eight unanchored targets it cites are stated to
   be sibling-leaf-owned LR-3 case-3 citations, **not** an open conflict. The substrate's §23 stub is
   a **single** pointer line; the anchor sentinel above it is present and byte-identical to
   `0044_01`'s; and no sentinel appears in the new skill.
7. `README.md`, `.claude-plugin/*`, `skills/ptp-change-selector/SKILL.md`, and `openspec/specs/**` are
   unmodified. This bars edits to the **published** specs under `openspec/specs/`, which only
   `/ptp:archive` writes; it does **not** bar this change's own delta, which lives at
   `openspec/changes/0044_07_telemetry-analyze-leaf/specs/telemetry/spec.md` and is required by Task 6.
8. `npx -y openspec validate 0044_07_telemetry-analyze-leaf --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0044_07_telemetry-analyze-leaf\brainstorm.md`
- Design: `E:\git\AlmogMaayan\ptp\openspec\changes\0044_07_telemetry-analyze-leaf\design.md`
- Material relocated: `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` §23 (lines 2730–3360 at
  planning time) and its seven `analyze` *Hard rules* bullets
- Executable copy: `E:\git\AlmogMaayan\ptp\scripts\ptp-telemetry-analyze.js`
- Front door: `E:\git\AlmogMaayan\ptp\commands\telemetry.md`

Part of splitting "split the ptp-telemetry monolith into one skill + one command per subcommand" into
slices 0044_01_telemetry-substrate-core, 0044_02_telemetry-status-leaf,
0044_03_telemetry-setup-leaf, 0044_04_telemetry-start-leaf, 0044_05_telemetry-stop-leaf,
0044_06_telemetry-export-leaf, 0044_07_telemetry-analyze-leaf, 0044_08_telemetry-report-leaf,
0044_09_telemetry-router-and-docs. This slice depends on 0044_01_telemetry-substrate-core.

## Amendment — post-convergence, reconciling with `0044_01`'s own amendment

These artifacts converged, and were then amended **once**, in a targeted way, after the foundation
slice `0044_01_telemetry-substrate-core` amended itself in response to the two blocking prerequisites
this slice had recorded against it during its post-join recheck. Both prerequisites are **discharged**
and this slice's `Task 0` gate is **cleared**. Source of record: `0044_01/proposal.md` § *Amendment —
post-convergence, in response to `0044_07`'s cross-slice recheck* and
`0044_01/reviews/plan.json > amendments` (findings `XS-1`, `XS-2`). Full record of this side in
`reviews/plan.json > amendments`.

1. **LR-3 / registry gap — discharged (`0044_01` `XS-1`).** `0044_01` re-derived this slice's 90
   citations across 29 sections against the live monolith and upheld the finding. It minted anchors
   for the six **substrate** targets that had none — §9.1 `[receiver-artifacts-and-store]`,
   §9.6 `[raw-entry-envelope]`, §10.2 `[span-value-encodings]`, §10.3 `[span-kind-set]`,
   §10.5 `[raw-record-superset]`, §11.2 `[ledger-join-window-rules]` — taking its registry from
   **60 to 66**, and made criterion (c) exhaustive in the leaf→substrate direction. The other eight
   (§12.4, §17.4, §18.2, §19.4, §20.1–§20.3, §21.2) are private subsections of *sibling* leaves and
   stay deliberately unanchored, now covered by an explicit **closed** LR-3 third case. This slice's
   artifacts are updated accordingly: the registry is described as 66-anchor, the six new anchors are
   named in the new skill's *Substrate dependencies* list, and the eight are described as correct
   LR-3 case-3 citations rather than as unresolvable blockers.
2. **Goal 3 overreach — discharged (`0044_01` `XS-2`).** `0044_01` narrowed Goal 3 from "zero edits
   to either script" to the citation-resolvability guarantee, with a bounded permission to repoint a
   script header's *file-identity* pointer, naming this slice's repoint of
   `scripts/ptp-telemetry-analyze.js` as the sanctioned instance. Task 5 is therefore **explicitly
   permitted**, not an exception this slice argues for; wording that described it as conflicting with
   `0044_01` is corrected throughout.

**Nothing about this slice's plan of record changed.** No task's substance, no spec requirement's
force, no file in the surface area, and no verification step was altered — only the descriptions of
the two now-closed cross-slice conflicts and the anchor ids the dependencies list names. No sibling's
files were modified.
