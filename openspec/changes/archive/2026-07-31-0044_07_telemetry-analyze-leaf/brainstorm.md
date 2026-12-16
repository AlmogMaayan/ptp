# Brainstorm — 0044_07_telemetry-analyze-leaf

**Autonomous brainstorm** (`superpowers:brainstorming` invoked from `/ptp:plan`). No clarifying
questions were asked; every ambiguity is resolved below with the assumption stated explicitly.

## Context

`skills/ptp-telemetry/SKILL.md` is a 3,459-line monolith holding seven subcommands' worth of
methodology plus the whole store/record/receiver substrate. Epic **0044** splits it into one skill +
one command per subcommand. This leaf owns **`analyze`**.

The material to move is **§23 (`analyze` — the predefined analysis engine)**, lines 2732–3360 of
`skills/ptp-telemetry/SKILL.md` — ten subsections (§23.1–§23.10, ~630 lines) preceded by the
top-level banner `# The analyze layer (0039_01_telemetry-analyze-engine)` at line 2730 — plus the
five `analyze` bullets in that file's *Hard rules* (lines 3416–3436 and 3450–3459). Its executable
half is `scripts/ptp-telemetry-analyze.js` (1,504 lines), whose header names
`skills/ptp-telemetry/SKILL.md` §23 as its normative contract and whose body carries **34** `§23.x`
citations. Its front door is the `analyze` arm of `commands/telemetry.md` (frontmatter
`description`, `argument-hint`, subcommand table row, Step 3, Step 4's terminal state, and five
`analyze` hard rules).

The gap: §23 is one of the most heavily cross-referenced, most invariant-dense sections in the repo
(the wrapper set, the banned subtraction, the mandatory footer, the raw-preferred degradation), and
it currently costs a reader the whole 3,459-line monolith to reach. Meanwhile §23 itself declares
that its methodology and `scripts/ptp-telemetry-analyze.js` are **one change, never two** — a
single-source rule that a split must not quietly turn into a two-place-plus-a-summary rule.

## Purpose, constraints, success criteria

**Purpose.** Give `analyze` its own skill and its own command, so the `analyze` contract is readable
and editable without the monolith, **without changing a single engine behaviour or figure**.

**Constraints (self-imposed, derived from the material):**

1. **No behaviour change.** `scripts/ptp-telemetry-analyze.js`'s logic is untouched; only its
   header comment's pointer moves. No selector is added, no write keyword, no flag.
2. **Fidelity.** §23 moves **in full**. Every caveat, every measured figure, every "stated rather
   than assumed" paragraph survives. Deletions are the failure mode this change is most exposed to,
   because a dropped caveat looks exactly like a clean diff.
3. **Single-source preserved, not diluted.** After the move, the wrapper set still lives in exactly
   two places, and the navigation-no-op set still lives in exactly two places.
4. **Every existing citation still resolves** — the 34 `§23.x` comments in the script, the `§23.x`
   citations in the monolith's §16–§21 and *Hard rules*, and §23's own ~40 outbound citations into
   §9–§21.
5. **Sibling-safe.** Eight sibling leaves are editing the same three files concurrently. This leaf
   touches only `analyze` regions.

**Success criteria.** A reader who opens `skills/ptp-telemetry-analyze/SKILL.md` alone can implement
or audit `analyze` completely; `/ptp:telemetry analyze` and `/ptp:telemetry-analyze` both dispatch;
`openspec validate --strict` passes; the monolith's `report` methodology has no reworded line.

## Decision 1 — Section numbering in the new skill

The relocated text is internally numbered `§23.1`…`§23.10`, and that numbering is load-bearing
**outside** the text: 34 script comments and a dozen monolith citations name it.

| Option | Cost | Verdict |
|---|---|---|
| **A. Keep `§23.x` verbatim** | A standalone skill that starts at "§23" reads oddly until the header explains why | **Chosen** |
| B. Renumber to §1–§10 with a was-§23.x mapping table | 34 script-comment edits + monolith citation edits + spec-text edits, all pure churn, all reviewable only by cross-checking a mapping table; and every sibling leaf faces the same choice, so the family either all renumbers (a huge coordinated diff) or reads inconsistently | Rejected |
| C. Renumber and annotate each heading `(was §23.4)` | Costs B's edits and keeps A's oddity | Rejected |

**Why A wins beyond diff size.** Keeping the numbers makes the *whole family* collision-free: the
substrate keeps §1–§22 slots, `status` keeps §8, `export` keeps §12, `report` keeps §16–§21, and
`analyze` keeps §23. A bare `§N` is then globally unambiguous across the epic's files, which is what
makes Decision 3's citation convention possible at all. The oddity is paid for once, in a header
sentence.

## Decision 2 — What the monolith keeps

**Chosen: a numbered pointer stub, carrying no normative content.**

`## 23. analyze — moved to skills/ptp-telemetry-analyze/SKILL.md`, four or five sentences: what
moved, where it went, that `§23.x` citations elsewhere in this file and in the script resolve there,
and that nothing normative is restated here on purpose.

**Why not simply delete §23.** Because the monolith's §16–§21 cite `(§23.9)`, `(§23.8)`, `(§23.7)`
in six places, and those citations are themselves load-bearing — they are how `report`'s sections
record that `analyze` is *a separate reader, not an exception*. A dangling `§23.9` in a file with no
§23 is a broken reference; a numbered stub that forwards keeps every one of them resolving in one
hop. The stub is a **forwarding slot**, not a courtesy note.

**The generalisation, which the epic needs:** if every leaf leaves a numbered forwarding stub, then
every bare `§N` citation in every leaf remains resolvable *in the substrate*, which forwards where
needed. That is what lets this leaf cite `§17.0` (the banned subtraction) and `§19.4` (the footer
principle) **as substrate citations** without caring whether the report leaf has yet moved §17/§19
out — exactly the "cite substrate, don't depend on the report leaf" posture this slice was given.

**The `analyze` *Hard rules* bullets move with the text.** Leaving them in the monolith would create
a genuine **cross-file duplicate** of the wrapper set (the bullet restates `Agent` / `Workflow` /
`claude_code.subagent_completed` verbatim) and break §23.3's "exactly two places" rule the moment the
definition lives in a different file. Today they are a same-file summary; after the split they would
be a second source. So: the five `analyze` bullets move into the new skill's own *Hard rules*, and
the monolith keeps **one** pointer bullet that restates nothing. The one exception is `report`'s own
footer bullet, whose parenthetical *"(`analyze` has its own mandatory footer, §23.7 …)"* is a
statement about `report` and stays where it is, its citation now forwarding through the stub.

## Decision 3 — Cross-file citation style

§23 makes ~40 outbound citations (`§9.6`, `§10.4`, `§10.5`, `§10.6`, `§10.7`, `§11.2`, `§12.4`,
`§17.0`, `§17.1`, `§17.4`, `§18.2`, `§19.1`, `§19.4`, `§20.1`, `§20.3`, `§21`, `§21.2`). Once the
text lives in another file, a bare `§10.6` needs a home.

| Option | Trade-off |
|---|---|
| **A. One declared convention block at the top of the new skill**: *bare `§N` for N ≤ 22 = `skills/ptp-telemetry/SKILL.md` (the substrate), which forwards where a section has itself moved; `§23.x` = this file* | Zero body edits, so the move stays a **verifiably verbatim** relocation — a reviewer diffs old §23 against new §23 and expects no textual difference. One place to fix if the substrate renumbers. Costs a reader one lookup of the convention. **Chosen** |
| B. Rewrite every citation to `ptp-telemetry §10.6` | Self-describing at every site, but ~40 edits inside the very text whose fidelity is the change's main risk, and it destroys the "diff shows no prose change" review property. Also guesses at sibling leaves' final homes | Rejected |

Chosen **A**, with the convention block stated in the skill body (not only the frontmatter) and
mirrored in the script header, so both copies of the contract explain their own `§` vocabulary.

**Assumption (stated because it is a real dependency):** the substrate skill keeps the path
`skills/ptp-telemetry/SKILL.md` and keeps §1–§22's numbering. The slice brief's "remove §23 from the
monolith leaving a pointer" implies exactly this. If 0044_01 landed something different, the fix is
**one block** in the new skill plus one line in the script header — which is the payoff of choosing A.

## Decision 4 — Command shape

Three arrangements were considered:

- **A (chosen).** `commands/telemetry-analyze.md` is a real, auto-discovered command
  (`/ptp:telemetry-analyze`) that dispatches to the new skill. `commands/telemetry.md` keeps its
  `analyze` row and Step-3 arm, now **delegating to `ptp-telemetry-analyze`** instead of to
  `ptp-telemetry`, and keeps its `analyze` hard rules trimmed to what a router must say.
- **B.** New command is a thin alias that re-enters the router. Rejected: two hops for no gain, and
  the router would still hold the methodology pointer.
- **C.** Skill only, no new command. Rejected: contradicts the epic brief, and leaves `analyze` the
  only subcommand without a direct front door once its siblings land.

**Why A is honest about the router.** The spec requires `/ptp:telemetry` to accept **seven**
subcommands and to dispatch `analyze` rather than refuse it. A keeps that literally true: the arm
still exists, still dispatches, and now names a different skill. The subcommand count does not
change — a new top-level command is not an eighth subcommand.

**Argument handling is duplicated on purpose, once.** `/ptp:telemetry-analyze <anything>` must refuse
exactly as `/ptp:telemetry analyze <anything>` does — unsupported, **writing nothing**, never handed
to `ptp-change-selector`. The refusal *rule* lives in the skill; both command files cite it.

## Decision 5 — What "in full" permits changing

The move is verbatim **except** for a closed, enumerated list of self-references that would become
false in the new file:

1. `§23.10`'s *"`analyze` is the seventh `/ptp:telemetry` subcommand (`commands/telemetry.md`)"* —
   gains `commands/telemetry-analyze.md` as its direct front door, keeping the router arm named.
2. `§23.3` / `§23.6`'s *"stated in exactly two places — this section and
   `scripts/ptp-telemetry-analyze.js`"* — the phrase survives unchanged in wording; only its meaning
   of "this section" follows the text. No edit, verified rather than assumed.
3. `§23` heading text and the `# The analyze layer` banner become the new file's own headings.
4. The citation-convention block is **added** (new text, not a rewrite).

Everything else is a byte-for-byte move. Anything a reviewer finds outside this list is a defect.

## Decision 6 — Spec deltas

Behaviour is unchanged, but four `telemetry` requirements **name the file the methodology lives in**
and would become false:

- *A seventh /ptp:telemetry subcommand named analyze exposes the analysis engine* — says the
  methodology lives "in `skills/ptp-telemetry/SKILL.md`'s analyze section".
- *analyze is a subcommand rather than a report mode, for three recorded structural reasons* — names
  the monolith three times, and its *report is unchanged* scenario asserts the diff is **additive,
  one appended subsection, no section renumbered**. That scenario describes 0039_02's diff and this
  change necessarily violates it. **This is the single most important delta**: without it, the
  change contradicts its own capability.
- *analyze creates no file, modifies no existing file, and deletes nothing* — its posture-wording
  scenario enumerates the files the posture must appear in.
- */ptp:telemetry analyze is distinguished from the unrelated /ptp:analyze command* — same.

Plus **one ADDED** requirement recording the new arrangement itself: the two new file paths, the
forwarding stub, the citation convention, the script header pointer, and the no-duplication rule.

Deltas are filed against **`telemetry`** only. The `analyze` capability (the unrelated
`/ptp:analyze` investigation command) is **not** touched — the existing requirement says so in
terms, and this change is precisely the one most likely to get that wrong.

**README and the plugin-docs capability are out of scope** — 0044_09 owns docs. Nothing this leaf
does falsifies a `plugin-docs` requirement: the README documents `/ptp:telemetry analyze`, which
still exists and still behaves identically. Commands are auto-discovered from `commands/*.md`
(`plugin-docs` § *command registration is consistent with the plugin's discovery mechanism*), so the
new command needs **no manifest edit**.

## Risks

| Risk | Handling |
|---|---|
| A caveat is silently dropped during the ~630-line move | Tasks require a mechanical move (copy the byte range, then delete), plus a subsection-by-subsection presence check (§23.1–§23.10, the three tables, the two block quotes) and a line-count sanity check |
| The wrapper set ends up in three places | The monolith's `analyze` hard-rules bullets move rather than staying; an explicit grep-based verification task counts occurrences of the `subagent_completed` literal across the repo |
| A `§23.x` citation dangles | The numbered forwarding stub; verification greps the monolith and the script for `§23` and confirms each resolves |
| A `§N` citation in the moved text silently loses its home | The declared convention block; verification confirms the substrate still numbers §1–§22 |
| Sibling leaves conflict in `commands/telemetry.md` / the monolith | Edits are confined to `analyze` regions; tasks instruct re-reading current file state at apply time rather than trusting the line numbers recorded here |
| The change violates its own spec's "additive, no renumbering" scenario | The MODIFIED delta rewrites that scenario |
| `/ptp:telemetry-analyze` is treated as an eighth subcommand | The router's "seven" wording is explicitly left alone, and the new command says it is a front door onto the same subcommand |

## Recommendation

Proceed with A/A/A/A: keep `§23.x`, leave a numbered forwarding stub, declare one citation
convention, ship a real `/ptp:telemetry-analyze` command with the router arm rewired, move the
`analyze` hard rules, and file five `telemetry` deltas (four MODIFIED, one ADDED).
