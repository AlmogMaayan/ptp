# Tasks — 0044_08_telemetry-report-leaf

Derived from `plan.md`. Sequential; each task ends with an independently verifiable deliverable.

**Standing constraints for every task** (from `plan.md > Global Constraints`):

- **Zero behaviour change.** Only the four permitted edit classes may alter the moved prose:
  (1) outbound retargeting — to the substrate **anchor id**, `0044_01`'s where it gave the target one
  and this slice's own (1.5) for the five it did not; the number is dropped;
  (2) **substrate citation in place of restatement** — §19's shared footer rationale, and every place
  the moved prose restated or leaned on §17.0/§17.1/§17.2, become citations (this is `0044_01`'s
  LR-1); (3) scope-word rebinding ("this skill", "§16–§21", "elsewhere in this skill");
  (4) **two new parent headings**, for the new skill's `## 17.` and `## 19.`, whose pre-split parents'
  own content is substrate and stays behind.
  Beyond these, exactly **two recorded exceptions** are permitted: the one
  added never-say-read-only surface (2.6, 6.3) and the one corrected mis-citation (2.7). Anything
  else is a defect.
- **NOTHING IS RENUMBERED — anywhere.** `0044_01`'s frozen-numbering rule requires an extracted leaf
  to preserve its numbering, so the new skill's sections are `§16`, `§17.3`–`§17.7`, `§18`,
  `§19.1`–`§19.5`, `§20`, `§21` **at those numbers**, and every cross-reference *between* moved
  sections is copied byte-identically. Any `n − 15`-style renumbering is a defect.
- **`§23` IS CITED AS `` `ptp-telemetry` [analyze-methodology] ``, NEVER AS `ptp-telemetry-analyze`.**
  §23 is still in the monolith when this slice applies — `0044_07` extracts it, and this slice depends
  on `0044_01` alone. Naming a skill that may not exist yet would be a forward reference that looks
  resolvable. Every `§23`/`§23.x` retarget below therefore names the substrate anchor, plus the
  subsection's **title** where the pre-split text pointed at one subsection (e.g. `§23.7` →
  *"`ptp-telemetry` [analyze-methodology]'s own mandatory data-quality footer"*). `0044_07` repoints
  these at `ptp-telemetry-analyze` when it extracts §23; until then they resolve unaided.
- **NO `class=substrate` REGION MOVES.** §17.0 (`banned-subtraction`), §17.1 (`aggregate-work-time`),
  §17.2 (`elapsed-wall-time`) and §19's footer obligation (`data-quality-footer-obligation`) stay in
  `skills/ptp-telemetry/SKILL.md`, byte-identical, and are **cited by anchor** from the new skill.
  They are the invariants `analyze` inherits; copying one creates a second source of truth for the
  contract's most-cited arithmetic.
- The canonical posture sentence, verbatim wherever the posture is stated: **creates no file, modifies
  no existing file, and deletes only aged raw files.**
- **The phrase "read-only" is never used for `report`**, not even qualified.
- `## 22.` and `## 23.` keep their numbers; `## 16.`–`## 21.` keep their headings.
- **Do not touch** the monolith's frontmatter `description`, its `## Hard rules` (10.5), §22, §23,
  `README.md`, either
  `.claude-plugin/*.json`, or anything under `scripts/`. §§1–15 are touched **only** by 1.5's five
  anchor sentinels, and §0 **only** by 10.6's registry update — both required by `0044_01`'s own
  rules, and neither adding a word of prose. `skills/ptp-config/SKILL.md` and
  `skills/ptp-change-selector/SKILL.md` are touched **only** in Task 10b, and only to change a skill
  name inside an anchor citation.
- **Never auto-commit.** Do not run `git commit` unless the user explicitly asks.

---

## 1. Dependency gate — confirm `0044_01_telemetry-substrate-core` landed

- [x] 1.1 `grep -n "ptp-telemetry:anchor" skills/ptp-telemetry/SKILL.md | head -60` — confirm the
  anchor sentinels exist. Record the ids and classes for §16, §16.1, §17.0, §17.1, §17.2, §17.3,
  §17.5, §18, §19, §19.1, §20, §21.
- [x] 1.2 Confirm the classification is what this slice assumes: §17.0/§17.1/§17.2 and §19 are
  `class=substrate`; §16, §16.1, §17.3, §17.5, §18, §19.1, §20, §21 are `class=leaf owner=report`.
- [x] 1.3 `grep -n "footer" skills/ptp-telemetry/SKILL.md | head -40` — locate §19's
  data-quality-footer **obligation** (the shared rule that a rendering subcommand's footer is mandatory
  and never suppressed, with its rationale) and record its anchor id.
- [x] 1.4 `grep -n "retentionDays\|calendar" skills/ptp-telemetry/SKILL.md | head -20` — locate
  `telemetry.retentionDays` (default 30, forgiving layered reader) in §1, anchor
  `config-resolution`, and the receiver's
  calendar-date basis for `YYYYMMDD.ndjson` filenames in §9.7, anchor `receiver-two-appends`. Both go
  in the *Substrate dependencies* list; 7.3 cites the second when it states the cutoff, so the pruner
  and the file writer can never disagree about what day it is.
- [x] 1.5 Record, from `0044_01`'s registry, the anchor id of every substrate section this slice will
  cite. Five cited subsections have **no** anchor, because `0044_01` had no citer for them and this
  slice is that citer; `0044_01`'s criterion (b) is therefore met and LR-3 admits no by-title
  alternative, so **this slice adds them** — sentinel plus registry row, purely additive:

  | Section | Sentinel to add |
  |---|---|
  | `### 3.2` (the `phase` enumeration) | `<!-- ptp-telemetry:anchor id=phase-enumeration class=substrate -->` |
  | `### 10.1` (the 26-column `spans.csv` schema) | `<!-- ptp-telemetry:anchor id=spans-csv-schema class=substrate -->` |
  | `### 10.2` (`duration_ms` written empty, never a fabricated zero) | `<!-- ptp-telemetry:anchor id=span-duration-rule class=substrate -->` |
  | `### 10.5` (the raw-only field rule and parent links) | `<!-- ptp-telemetry:anchor id=span-parent-links class=substrate -->` |
  | `### 11.4` (a span resolving to no run has no epic) | `<!-- ptp-telemetry:anchor id=join-unattributed-rule class=substrate -->` |

  These are the **only** edits this slice makes inside §§1–15, and they add no prose — a comment line
  each. **Merge rule, because siblings cite some of these too:** one sentinel per id. If the id is
  already present with the same class, leave it and add no second; the ids are fixed here so two
  slices cannot pick different ones for the same target.
- [x] 1.6 Record the **nine** `owner=report` anchors and their disposition, because `0044_01` requires
  every `##` in the numbered body to carry an anchor **and** the registry to be in exact bijection
  with the sentinels — so no heading may be left unsentinelled and no registry row orphaned:

  | Anchor | Section | Disposition |
  |---|---|---|
  | `report-methodology` | §16 | **Travels** to the new skill; §16's stub takes a new `report-methodology-stub` sentinel, `class=substrate`. |
  | `report-selector-delegation` | §16.1 | **Travels.** |
  | `report-headline-numbers` | §17 | **Stays**, reclassified `class=substrate`, `owner=` dropped — its subject *is* §17.0–§17.2, which is exactly what the retained stub holds. Moving it would point every citer at a section that no longer holds headline numbers. The new skill's `## 17.` is new prose and takes its own new id. |
  | `report-concurrency-factor` | §17.3 | **Travels.** |
  | `report-nested-chain-diagnostic` | §17.5 | **Travels.** |
  | `report-breakdowns` | §18 | **Travels**; §18's stub takes `report-breakdowns-stub`, `class=substrate`. |
  | `report-footer-items` | §19.1 | **Travels.** §19 itself keeps its own substrate anchor, untouched. |
  | `report-write-posture` | §20 | **Travels**; §20's stub takes `report-write-posture-stub`, `class=substrate`. |
  | `retention` | §21 | **Travels**; §21's stub takes `retention-stub`, `class=substrate`. |

  A redirect stub is substrate by construction: its body is a pointer, not subcommand methodology, and
  leaving it unsentinelled would silently fold it into the **preceding** region under `0044_01`'s
  begin-only rule (§16 into §15's, §18 into §17's, §20–§21 into §19's) — the exact failure
  `0044_01`'s total-coverage requirement exists to prevent.
- [x] 1.7 **Gate:** if the sentinels, the registry, or the footer obligation are absent, **STOP** and
  report that `0044_01` has not landed. Do **not** proceed by duplicating the rationale or by
  inferring the substrate/leaf boundary — the boundary is `0044_01`'s to state.
## 2. Create the new skill; move §16 (selector delegation and the `write` strip)

- [x] 2.1 Create `skills/ptp-telemetry-report/SKILL.md` with `name: ptp-telemetry-report` and a
  description covering: the selector delegation and the `write`-keyword strip; `concurrency_factor`
  and the report's derived figures; the breakdowns, top-N sinks, and per-iteration review view; the
  mandatory footer instantiated from the substrate obligation; the posture (canonical sentence,
  **never** the words "read-only"); and
  `telemetry.retentionDays` pruning as the one deletion. State that it is reached through two front
  doors and restates none of the substrate — including the banned subtraction and the two headline
  figures, which it cites.
- [x] 2.2 Add the **provenance block**, placed immediately **after** 2.3's *Substrate dependencies*
  list, which LR-4 requires the leaf to open with: these sections were `ptp-telemetry` §§16–21 and **keep their
  numbers** per `0044_01`'s frozen-numbering rule, so a pre-split `§17.4` is `§17.4` here; the
  substrate regions that stayed are named **by anchor only** — `` [banned-subtraction] ``,
  `` [aggregate-work-time] ``, `` [elapsed-wall-time] ``, `` [data-quality-footer-obligation] `` —
  never by their substrate section numbers, which 11.4 treats as a defect anywhere in this file; **no
  methodology was changed by the move** — only the four permitted mechanical edit classes, plus the
  two recorded exceptions (the added never-say-read-only surface, 2.6/6.3; the corrected mis-citation,
  2.7), both named in the block so a reader diffing against the pre-split text sees them as
  deliberate.
- [x] 2.3 Add, in this order, because `0044_01`'s LR-4 says a leaf **opens with** it: first the
  **Substrate dependencies**
  list naming every substrate anchor this skill cites — **the first body block after the
  frontmatter**, before the 2.2 provenance note and before anything else; then that provenance note;
  then the **outbound-reference rule**; then this skill's **own anchor
  registry**, carrying the eight ids that travelled plus **two new parent ids named here so no
  implementer invents a different pair**: `report-derived-figures` for `## 17.` and
  `report-footer-instantiation` for `## 19.`, both
  `<!-- ptp-telemetry-report:anchor id=<id> class=leaf owner=report -->` placed on the line
  immediately above their headings, in
  the same bijection-with-sentinels discipline `0044_01` pins for the substrate. Every anchored
  heading in this skill carries its sentinel on the line immediately above it, and each of the ten ids
  appears exactly once as a sentinel and once in the registry. The rule: every
  reference leaving this skill
  names the owning skill plus the target's **anchor id** — **never a section number**, and never a
  bare title now that every target this skill cites has an anchor (1.5 supplies the five that were
  missing); section numbers appear here only for this skill's own
  sections and in the `ptp-change-selector` citations.
- [x] 2.4 Move `skills/ptp-telemetry/SKILL.md:1644-1747` under
  `## 16. /ptp:telemetry report — the analysis methodology  *(moved from ptp-telemetry by 0044_08)*`,
  preserving the
  posture paragraph, the six-row selector table, the empty-argument default (`epic:all`), the
  story-projects-to-its-epic-store rule, the legacy-id outcome, the retention-does-not-narrow note,
  the adds-no-grammar rule, the two inherited rules, the why-epics-are-never-summed argument, and
  §16.2's three `write`-strip bullets, the reserved-token paragraph, and the rejected-`--write`-flag
  paragraph. **§16.1 and §16.2 keep those numbers**, and §16/§16.1 carry their anchor **ids**
  unchanged into the new skill (`report-methodology`, `report-selector-delegation`) — the ids never
  change, which is why the citations in `commands/telemetry.md` and
  `skills/ptp-change-selector/SKILL.md` need only their **skill name** corrected (9.4, 10b), not their
  anchor.
- [x] 2.5 Apply the reference edits. **Internal references to `§20.2`, `§20.3`, `§17.4`, `§21.2`,
  `§16.1`, `§16.2`, `§18` are copied unchanged** — those sections move with this skill and keep their
  numbers. Retarget only what leaves, pairwise and explicitly so no mapping can be read off by
  position: `§2` → `` [store-layout] ``; `§3` → `` [ledger-record] ``; `§10.1` →
  `` [spans-csv-schema] ``; `§12.1` → `` [raw-store-immutability] ``. Any lead-in
  to `§19`'s obligation → `` `ptp-telemetry` [data-quality-footer-obligation] ``; `§23` →
  `` `ptp-telemetry` [analyze-methodology] ``, and *"nothing in §16–§21 governs `analyze`"* → *"nothing in
  this skill governs `analyze`"*. Leave `skills/ptp-change-selector/SKILL.md` citations **exactly as
  written, numbers included** — this slice does not touch that file's numbering.
- [x] 2.6 Add `commands/telemetry-report.md` to §16's never-say-read-only surface enumeration
  (*"not here, not in `commands/telemetry.md`, not in the spec, not in the README"*). §16 carries this
  four-surface list in its opening paragraph **as well as** §20.1; both grow by the same one surface
  (see 6.3). This **adds a surface to an existing rule**, not a change of rule.
- [x] 2.7 **Correction, recorded deliberately:** §16's opening cites "the bounded retention deletion of
  §17", but retention is §21 — a pre-existing mis-citation, and now an actively misleading one, since
  §17 is substrate and holds nothing about retention. Fix it to `§21`.
- [x] 2.8 Verify: `grep -n "epic:all\|story:NN\|write\b" skills/ptp-telemetry-report/SKILL.md | head -30`
  shows the selector table and all three `write`-strip bullets intact.

## 3. Move §17.3–§17.7 under a new `## 17.`, leaving §17.0–§17.2 in the substrate

- [x] 3.1 Append **only** `skills/ptp-telemetry/SKILL.md:1859-1981` — §17.3 through §17.7 — under a
  **new parent heading** carrying the `report-derived-figures` sentinel named in 2.3:
  `## 17. The report's derived figures and inputs  *(the banned subtraction and both headline figures are substrate — `ptp-telemetry` [banned-subtraction], [aggregate-work-time], [elapsed-wall-time])*`.
  The heading names them by **anchor**, not by section number, per 11.4.
  **Do not append lines 1748–1858.** §17.0's BANNED INVARIANT block and §17.1/§17.2's two headline
  figures are `class=substrate`; they stay in the monolith and are cited here by anchor. This is the
  single highest-risk boundary in the slice.
- [x] 3.2 Open the new `## 17.` by citing `` `ptp-telemetry` [banned-subtraction] ``,
  `` [aggregate-work-time] `` and `` [elapsed-wall-time] `` as the figures these subsections derive
  from — naming them, restating **none** of them, and stating that the subsection numbering continues
  from them because numbers are frozen.
- [x] 3.3 Preserve `§17.3`: the ratio, its plain-language reading, **never phrased as a count of
  agents**, reported only when wall time is available and > 0 **and** work time is present, otherwise
  stated **undefined** — never `0`, never `∞`, never a dash; a value below `1` reported as-is and
  **never clamped**. Keep its anchor id `report-concurrency-factor`.
- [x] 3.4 Preserve `§17.4`: reads `spans.csv` and `runs.ndjson` and **never `raw/`**, with the
  prune-versus-`export` divergence as the stated reason; the `analyze`-is-a-separate-reader-not-an-
  exception paragraph; and `_unattributed/spans.csv` **for the footer's row count and nothing else**.
- [x] 3.5 Preserve `§17.5`: the nested-chain diagnostic as **secondary but required**; its three-row
  degenerate table; the `(trace_id, span_id)` identity rule with no edge crossing a trace and the
  empty-`trace_id` rule; the **row order** definition (`start_ts` ascending, ties by file position,
  empty `start_ts` last); and the "no usable parent links" versus "all present but dangling"
  distinction. Keep its anchor id `report-nested-chain-diagnostic`.
- [x] 3.6 Preserve `§17.6` (headline numbers printed before any breakdown — the figures themselves
  being cited, not restated) and `§17.7` (the wall-time source record: which sources contributed, and
  the uncovered-run share).
- [x] 3.7 Reference edits. `§19.2`, `§19.4`, `§18.2`, `§20` and `§21` are copied **unchanged** — all
  move with this skill and keep their numbers. Retarget only what leaves: `§17.2` →
  `` [elapsed-wall-time] ``; `§17.1` → `` [aggregate-work-time] ``; `§17.0` →
  `` [banned-subtraction] ``; `§9.7` → `` [receiver-two-appends] ``; `§10.4` →
  `` [otel-attribute-mapping] ``; `§12` → `` [export-methodology] ``; `§12.2` → `` [export-scope] ``;
  `§10.2` → `` [span-duration-rule] ``; `§23`/`§23.9` → `` `ptp-telemetry` [analyze-methodology] `` plus the subsection's title.
- [x] 3.8 Verify: `grep -n "BANNED\|wall − Σllm − Σtool" skills/ptp-telemetry-report/SKILL.md` returns
  **nothing but citations** — no BANNED INVARIANT block, no restatement of the subtraction — while the
  same grep against `skills/ptp-telemetry/SKILL.md` still returns the block, byte-identical to
  `git show HEAD:`.

## 4. Move §18 (breakdowns, sinks, review view)

- [x] 4.1 Append `skills/ptp-telemetry/SKILL.md:1982-2128` under
  `## 18. Breakdowns, top-N time sinks, and the per-iteration review view  *(moved from ptp-telemetry by 0044_08)*`,
  keeping its anchor id `report-breakdowns`.
- [x] 4.2 Preserve `§18.1` (the phase × `agent_role` × `span_kind` table) and `§18.2` (the `tool_class`
  sub-table, its seven buckets, the **`(unclassified)`** row **never merged into `other`**, and the
  sums-exactly-to-the-tool-figure argument).
- [x] 4.3 Preserve `§18.3`: `N` = **10 for all three lists and stated in the output**; a shorter list is
  never padded; slowest individual spans ranked on **populated durations only**; the tie-breaks (row
  order for list 1, key ascending by Unicode code point for lists 2 and 3, stated because `N` is a
  cutoff); the costliest-repeated-identical-call key/filter/ranking with **timed occurrences only** in
  the count, the mean, and the total; the named-for-cost-not-repetition paragraph; the key-resolution
  paragraph; the **degraded key is renamed** to "costliest repeated tool *class*" (today's schema
  supplies no command prefix, so the degraded heading is the one a reader sees); and the
  why-this-list-exists paragraph.
- [x] 4.4 Preserve `§18.4`: eligibility keyed on **`command`** (`/ptp:review*` or `/ptp:codex-review*`),
  **not** on `phase`, with the manufacturing-a-sequence reason; the three-step derivation (group by
  change id + `command` + `phase` + `agent_label`; order by `t_start` with ties by **line position in
  `runs.ndjson`**; number in that order); spans join through `run_id` and **never** by re-joining on
  time; **both** figures reported and **each labelled**, alongside the resolved `review.maxIterations`
  cap; the loop-boundary problem **surfaced, never solved**; **"likely", never "proven"**; and overlap
  as a **strictly positive** intersection, touching endpoints excluded.
- [x] 4.5 Reference edits. `§17.6`, `§17.4`, `§17.5`, `§19.5`, `§18.2`/`§18.3`/`§18.4` are copied
  **unchanged** — all move with this skill. Retarget only what leaves: `§17.1` →
  `` [aggregate-work-time] ``; `§19` → `` [data-quality-footer-obligation] ``; `§10.6` →
  `` [tool-class-mapping] ``; `§11` → `` [ledger-join] ``; the ledger append-only `§4` →
  `` [append-protocol] ``; `§10.1` → `` [spans-csv-schema] ``; `§10.5` → `` [span-parent-links] ``;
  **the substrate's `§3.2` `phase` enumeration → `` [phase-enumeration] ``**, never by number — with
  numbering preserved it no longer collides with this skill's own `§18.2` either.
  `skills/ptp-review-loop/SKILL.md`'s forgiving `review.maxIterations` resolver stays cited by path.

## 5. Move §19.1–§19.5 under a new `## 19.`, leaving the obligation in the substrate

- [x] 5.1 Append **only** `skills/ptp-telemetry/SKILL.md:2140-2230` — §19.1 through §19.5 — under a
  **new parent heading** carrying the `report-footer-instantiation` sentinel named in 2.3:
  `## 19. The report's data-quality footer items  *(the obligation itself is substrate and stays in ptp-telemetry)*`,
  keeping §19.1's anchor id `report-footer-items`. **Do not append lines 2129–2139**: §19's preamble
  *is* the substrate obligation.
- [x] 5.2 Open the new `## 19.` by **citing** `` `ptp-telemetry` [data-quality-footer-obligation] `` as
  the rule that this footer is mandatory and never suppressed — **do not re-assert it**. LR-1 forbids a
  leaf from restating a substrate normative statement, and "every report ends with this footer, never
  omitted, shortened, or suppressed" is that statement in narrower words, not a report-specific one.
  What is genuinely report-specific, and is carried: the enumeration of the three cases in which a
  reader might expect the footer to be skipped and it is not — **an empty store, a clean store, and
  every item nil** — written as an application of the cited obligation; and the rule that **every item
  appears in the footer itself**, so a reader of the footer alone sees every caveat. Where those sit in
  the pre-split preamble rather than in §19.1–§19.5, carry them and only them.
- [x] 5.2b Verify the boundary held: `grep -n "never omitted, shortened, or suppressed\|mandatory"
  skills/ptp-telemetry-report/SKILL.md` — the obligation's own wording appears **only** inside the
  citation of it, never as an independent assertion, and the same grep against the monolith still
  returns §19's statement of it.
- [x] 5.3 Preserve `§19.1` (store-wide unattributed count, labelled store-wide, with the **may**-never-
  **are** distinction and the only-use-of-that-store clause) and `§19.2` (unclosed run count, excluded
  from duration aggregates, with the exclusion-is-of-the-run-never-its-spans rule).
- [x] 5.4 Preserve `§19.3` **in full**: the two independent inputs (configuration state; ledger
  evidence) with the why-a-single-ladder-cannot-separate-them reason; the **seven-row** verdict table
  row for row; "not configured" and "did not run" as **two separate facts**; the ledger wall time
  reported whenever `cli=codex` runs exist; and absence reported the same way whether temporary or
  permanent.
- [x] 5.5 In `§19.3` only, retarget the configuration-state question to the substrate skill **by
  name**, and its Codex-contract reference to `` `ptp-telemetry` [codex-consent-record] `` — predicate,
  the two independent inputs, and every table row unchanged. This is reference retargeting,
  **not** a methodology change.
- [x] 5.6 Preserve `§19.4` (wall-time sources; the uncovered share; the three graph-repair counts
  **printed on every report that built the diagnostic, including as `0`**, with the single
  diagnostic-omitted exception that says so) and `§19.5` (the two review-loop flags: overlapping
  windows as **retry or concurrent invocation**, and a group larger than the configured cap as
  **likely** spanning more than one invocation with the numbering marked approximate).
- [x] 5.7 Reference edits. `§17.4`, `§17.5`, `§17.7`, `§18.4` are copied **unchanged**. Retarget:
  `§17.2` → `` [elapsed-wall-time] ``; `§11.4` → `` [join-unattributed-rule] ``; `§6.2` → `` [write-point-codex-exec] ``;
  `§23`/`§23.7`/`§23.9` → `` `ptp-telemetry` [analyze-methodology] `` plus the subsection's title, keeping the
  *neither replaces nor satisfies this one* clause.
- [x] 5.8 Verify: the substrate obligation is **cited**, not reproduced — `grep -n "worse than no
  report" skills/ptp-telemetry-report/SKILL.md` returns nothing and the same grep against the monolith
  still returns it; `§19.3`'s table still has seven data rows matching the pre-split text.

## 6. Move §20 (write posture and the two empty cases)

- [x] 6.1 Append `skills/ptp-telemetry/SKILL.md:2231-2293` under
  `## 20. Write posture, and the two empty cases  *(moved from ptp-telemetry by 0044_08)*`, keeping
  its anchor id `report-write-posture`.
- [x] 6.2 Preserve `§20.1` exactly — the highest-risk paragraph in the slice: prints to the session;
  **creates no file and modifies no existing file**; no git, no branch guard, no `openspec validate`;
  the one exception (retention) stated **every time the posture is stated** and as a **default**
  effect; the canonical posture sentence as a block quote; the *never "read-only" — anywhere, in any
  form, and **not qualified**, because readers keep the adjective and drop the parenthesis* rule; the
  `status`-deletes-nothing-and-**is**-read-only contrast; and the
  `analyze`-does-not-weaken-this paragraph.
- [x] 6.3 Add `commands/telemetry-report.md` to §20.1's never-say-read-only surface list. This **adds
  a surface to an existing rule**, not a change of rule — the one place the moved prose grows. The
  same one-surface growth applies to §16's copy of the list (2.6); the two lists must not diverge.
- [x] 6.4 Preserve `§20.2` (the optional `report.md`: **only** on the literal `write` keyword; **that
  file and nothing else**; keyed on the **resolved** epic; one per epic under `epic:all` with figures
  still never merged; the keyword stripped before the selector; and the **legacy-id scope writes
  nothing and reports that it wrote none**, with no fallback directory invented).
- [x] 6.5 Preserve `§20.3` (an empty scope is **stated**, not an error and **not a table of zeros**;
  the footer still renders; the spans-but-no-ledger-run case is **not** an empty scope) and `§20.4`
  (`report` works with collection off, notes it, never refuses; retention still applies).
- [x] 6.6 Reference edits. `§21`, `§16.1`, `§16.2` are copied **unchanged**. Retarget: `§8` →
  `` [status-methodology] ``; the gate-ordering `§5` → `` [gate-ordering] ``; `§19` →
  `` [data-quality-footer-obligation] ``; `§23.8`/`§23.9` → `` `ptp-telemetry` [analyze-methodology] `` plus the
  subsection's title.
- [x] 6.7 Verify: `grep -n "read-only" skills/ptp-telemetry-report/SKILL.md` — every hit is about
  `status`, about `analyze`, or is the prohibition itself. **Zero** hits describe `report` as
  read-only.

## 7. Move §21 (retention), leaving the config key in the substrate

- [x] 7.1 Append `skills/ptp-telemetry/SKILL.md:2294-2366` under
  `## 21. Retention — the one deletion in the telemetry contract  *(moved from ptp-telemetry by 0044_08)*`
  — the title's scope word **rebound** from "in this skill" — keeping its anchor id `retention`, which
  `skills/ptp-config/SKILL.md` cites twice.
- [x] 7.2 Open by **citing** `` `ptp-telemetry` [config-resolution] `` for `telemetry.retentionDays`
  (default 30, same forgiving reader as the other telemetry keys) — do not reproduce the
  reader. Keep the *deletes aged files under the reported epic's `raw/`, during `report` and nowhere
  else* statement and the `analyze`-adds-no-second-deletion-point clause.
- [x] 7.3 Preserve `§21.1`'s **two-condition candidate rule** stated exactly: (1) the name parses as
  the receiver's `YYYYMMDD.ndjson` form, and a name that does not parse is **never deleted, whatever
  its modification time**; (2) the parsed date is **strictly earlier** than
  `cutoff = today − telemetry.retentionDays` on the calendar-date basis of
  `` `ptp-telemetry` [receiver-two-appends] `` — cited, never restated — so the **boundary
  day is retained** and a retention of 30 keeps **30 days plus today, never 29**. Keep the
  today's-file-is-never-a-candidate **consequence** framing.
- [x] 7.4 Preserve `§21.2`'s five never-pruned bullets: `runs.ndjson` / `runs.csv` / `spans.csv`;
  anything under `_unattributed/`; any other epic's `raw/`; **nothing narrower than an epic** (a
  story-scoped report prunes its **whole epic's** `raw/`, because a raw file holds every story's
  records for a day and the raw store is immutable); and **nothing at all outside `report`** (no
  pipeline command prunes; `analyze` is **covered by** this bullet, not an exception to it).
- [x] 7.5 Preserve `§21.3` (the next `export` after a prune rewrites `spans.csv` without the pruned
  rows; *"`spans.csv` is never pruned" is true of the pruning step and **not** of the store's eventual
  contents*, stated at every documentation site — `skills/ptp-config/SKILL.md`, `commands/config.md`,
  the README, and **this skill**; and the prune-cannot-change-the-numbers-just-printed ordering) and
  `§21.4` (a non-integer, zero, or negative value resolves to 30 and pruning runs **on that 30-day
  window** — never on the unparseable value and never "not at all"; the reader never throws and never
  STOPs).
- [x] 7.6 Reference edits. `§17.4` and `§16.1` are copied **unchanged**. Retarget: `§1` →
  `` [config-resolution] ``; `§9.7` → `` [receiver-two-appends] ``; `§12.1` →
  `` [raw-store-immutability] ``; `§12.2` → `` [export-scope] ``; `§23`/`§23.8` →
  `` `ptp-telemetry` [analyze-methodology] `` plus the subsection's title.
- [x] 7.7 Add the skill's own `## Hard rules` — **new prose in a new file**, not an excision from the
  monolith's tail, which this slice does not touch (10.5) — stating the **four** report-owned rules,
  citing their sections by number since they are this skill's own: (1) `concurrency_factor` is never a
  count of agents and is stated undefined rather than
  printed (`§17.3`); (2) `report` reads only the derived files, never `raw/`, with
  `_unattributed/spans.csv` reaching the footer count alone (`§17.4`); (3) creates no file, modifies
  no existing file, and deletes only aged raw files, `report.md` only on the literal `write` keyword
  stripped before the selector, and **the phrase "read-only" is never used for `report`, not even
  qualified** (`§16.2`, `§20.1`, `§20.2`); (4) pruning is `raw/`-only, reported-epic-only, and
  `report`-only (`§21`). The banned-subtraction bullet, the wall-time-union bullet and the
  mandatory-footer bullet are **substrate-owned and are not moved** — cite their anchors instead.
- [x] 7.8 Add one fifth bullet of the split's own — **new prose, not an edit to moved prose**, so
  the four permitted classes and the two recorded exceptions (which govern only what may be done *to*
  the moved material) do not bind it; recorded in `design.md > 6` so the extra bullet is not read as
  an unexplained addition: **two front doors, one methodology** — the router's
  `report` arm and `commands/telemetry-report.md` both delegate here and **neither parses the `write`
  keyword**; the strip happens in `§16.2`, before `ptp-change-selector` sees the argument.
- [x] 7.9 Verify: `grep -n "retentionDays" skills/ptp-telemetry-report/SKILL.md` — the key is **used**
  and its resolution **cited**; the layered forgiving reader is not reproduced.

## 8. Create `commands/telemetry-report.md`

- [x] 8.1 Write the frontmatter: a `description` naming what the command produces, in **neutral output
  labels** — the two headline timing figures, `concurrency_factor`, the breakdowns, the top-N sinks,
  the per-iteration review cost, the data-quality
  footer — and the canonical posture sentence, stating it runs the same methodology as
  `/ptp:telemetry report`. Name the outputs, never the invariants: **not** "never-conflated", **not**
  "mandatory footer", **not** "banned subtraction" — those are substrate-owned rules and 8.4 forbids
  restating them here.
  **The word "read-only" appears nowhere in it.**
- [x] 8.2 Write the `argument-hint`: `"[write] [selector]"` with `write` named as a literal keyword
  stripped before the selector, and the selector forms listed (`id | epic:XXXX | story:NN |
  epic:XXXX story:NN | epic:all`; omit for every active epic).
- [x] 8.3 Write the body as a thin wrapper: (1) invoke the `ptp-telemetry-report` skill via the Skill
  tool, passing `$ARGUMENTS` **as the user typed it** — parse, reorder, strip, and expand **nothing**;
  the skill owns both the `write`-keyword strip and the selector delegation, and **never** hands
  `write` to the change selector; (2) **STOP** when the skill reports its result — the rendered
  report, and on `write` the path of the one `report.md` per resolved epic.
- [x] 8.4 Write the hard rules in short imperative form, **wrapper-scoped only**: the canonical posture
  with the
  never-"read-only" prohibition and its reason; `report.md` only on the literal `write` keyword,
  stripped before the selector; **no selector grammar added** and nothing pruned outside the reported
  epic's `raw/`; **no branch guard, no `openspec validate`, no git write, and no auto-start preamble**
  (stated here because a direct invocation no longer sits under `/ptp:telemetry`'s blanket statement);
  **identical to `/ptp:telemetry report`**; and never restate the skill's or the substrate's contract
  here. **Do not** state the never-conflate-work-with-elapsed rule, the no-field-by-subtraction rule,
  or the footer-is-mandatory rule: all three are substrate-owned (`aggregate-work-time`,
  `elapsed-wall-time`, `banned-subtraction`, `data-quality-footer-obligation`), and a consumer
  references the contract rather than restating it. Where the command must gesture at them, it points
  at `ptp-telemetry-report`, which cites the anchors.
- [x] 8.5 Verify: `grep -n "read-only" commands/telemetry-report.md` returns only the prohibition.

## 9. Rewire the `report` arm of `commands/telemetry.md`

- [x] 9.1 Amend Step 1's dispatch sentence for the **`report` arm only**, so `report` targets
  `ptp-telemetry-report`; leave the other six arms byte-identical for the sibling slices rewiring
  them.
- [x] 9.2 Rewrite Step 2 **in place** so the `report` arm invokes `ptp-telemetry-report`, passing the
  rest of the argument through **as the user typed it**, and states that the skill owns both the
  `write`-keyword strip and the selector delegation. **Add, remove, and renumber no step** — Steps 1,
  3, and 4 are untouched.
- [x] 9.3 Update the `report` table row: keep its description, and append that it delegates to
  `ptp-telemetry-report` and is also reachable directly as `/ptp:telemetry-report`.
- [x] 9.4 Trim the report-owned hard rules to pointers: keep the canonical posture sentence
  **verbatim** and the never-"read-only" prohibition (the router renders text about `report`), cut
  their rationale to a citation of `skills/ptp-telemetry-report/SKILL.md`. Its `§16` citation, which
  `0044_01` repointed to `` [report-methodology] ``, keeps that anchor and now names the new skill.
  Touch no `analyze`, `status`, `setup`, `start`, `stop`, or `export` bullet.
- [x] 9.5 Verify: `git diff commands/telemetry.md` — hunks confined to the `report` clause of the
  frontmatter (if any), the `report` table row, Step 1's `report` arm, Step 2, and the report hard
  rules. **No** hunk touches Step 3, Step 4, or another subcommand's row or bullet.

## 10. Leave the six headings in the monolith, in the two stub forms

- [x] 10.1 `## 16.` — **plain redirect stub**: heading and number retained, body replaced by one line
  naming `skills/ptp-telemetry-report/SKILL.md`, stating that the section keeps its number there, and
  **naming the anchor ids it gave up** (`report-methodology`, `report-selector-delegation`), so the
  stub is a human-readable pointer for a reader who arrives holding either. The `class=leaf
  owner=report` sentinel and those ids leave with the section, and the stub takes a **new**
  `<!-- ptp-telemetry:anchor id=report-methodology-stub class=substrate -->` sentinel per 1.6 — an
  unsentinelled `##` would violate `0044_01`'s every-section-anchored rule and be swallowed by §15's
  region. Leave the
  `# The report layer (0032_04_telemetry-report)` banner at line 1642 **in place, unedited** — it is
  outside every range this slice touches and correctly still heads what remains of the layer.
- [x] 10.2 `## 17.` — **retained substrate stub**, per `0044_01`'s rule for a leaf `##` holding
  substrate `###`s: the heading text and number **unchanged**, its `report-headline-numbers` sentinel
  **kept but flipped** to `class=substrate` with the `owner=` attribute dropped (the id stays here per
  1.6 — it names the headline numbers, which is exactly what remains),
  §17.0/§17.1/§17.2 kept **verbatim** with their anchors, and **one** added line stating
  that §17.3–§17.7 moved to the report skill under those same numbers and naming the anchor ids that
  left (`report-concurrency-factor`, `report-nested-chain-diagnostic`). Delete only lines 1859–1981.
- [x] 10.3 `## 18.`, `## 20.`, `## 21.` — plain redirect stubs, as 10.1, each naming the anchor id it
  gave up (`report-breakdowns`; `report-write-posture`; `retention`) and each taking its own new
  `class=substrate` stub sentinel (`report-breakdowns-stub`, `report-write-posture-stub`,
  `retention-stub`). Delete lines 1982–2128, 2231–2293 and 2294–2366 respectively.
- [x] 10.4 `## 19.` — **not a stub**: it is a substrate section and keeps its heading, its sentinel,
  its anchor and its obligation text (lines 2129–2139) unchanged. Delete only lines 2140–2230 and add
  **one** line stating that §19.1–§19.5 moved to the report skill under those same numbers, naming the
  anchor id that left (`report-footer-items`).
- [x] 10.5 **Do not touch `## Hard rules` at all** — not one bullet, not the `report` bullets, not the
  neighbouring `analyze` ones. `0044_01` places `## Hard rules` **outside** the substrate/leaf
  partition and reserves it for `0044_09`: *"the file's normative tail … re-partitioned by `0044_09`,
  not by any single leaf slice"*, and *"`## Purpose` and `## Hard rules` … SHALL NOT be carried away
  by any leaf extraction."* Nine slices each excising "their" bullets **is** a per-slice
  re-partitioning of the tail, and a nine-way collision on one section. The monolith therefore keeps
  every bullet it has; the new skill states its own (7.7, 7.8); and `0044_09` reconciles the tail once,
  when it knows what actually left — the same deferral, for the same reason, that this slice already
  applies to the monolith's frontmatter `description`. The interim overlap is confined to bullets
  about `report`-owned material; **no** substrate-owned bullet is restated in the new skill, since
  those are cited (7.7).
- [x] 10.6 **Update `## 0`'s anchor registry** so the bijection `0044_01` requires still holds, in
  four moves: delete
  the rows for the eight ids that left; add rows for the four new `*-stub` ids; add rows for the
  **five** anchors 1.5 introduced (`phase-enumeration`, `spans-csv-schema`, `span-duration-rule`,
  `span-parent-links`, `join-unattributed-rule`); and change
  `report-headline-numbers`' row to `substrate` with no owner. This is an edit to §0, which is
  substrate — permitted and required, because §0 *is* the registry and a stale registry is a
  `0044_01` violation. Touch no **pre-existing** row beyond those two changes, and add a row for every
  sentinel 1.5 actually added (none, if a sibling landed it first — the merge rule is one row per
  id, exactly as it is one sentinel per id).
- [x] 10.7 Verify: `grep -n "^## \|^### 17\.\|^### 19\." skills/ptp-telemetry/SKILL.md` shows
  `## 16.`–`## 21.` present, `### 17.0`/`### 17.1`/`### 17.2` still present, `### 17.3`–`### 17.7`
  gone, `### 19.1`–`### 19.5` gone, and `## 22.` / `## 23.` still carrying those numbers;
  `grep -c "" skills/ptp-telemetry/SKILL.md` is roughly 2,890, down roughly 570 from 3,459.

## 10b. Repoint the three external anchor citations at the new skill

`0044_01` repointed four external citation sites at anchors that this slice moves. An anchor is a
sentinel-backed handle, so once the sentinel lives in `ptp-telemetry-report` a sentence naming
`ptp-telemetry` no longer names the file that defines it. The stub pointer lines are a reading aid,
not a resolution mechanism, so the citing sentences are corrected here. Each edit changes **only the
skill name**; the anchor id and the surrounding sentence are untouched.

- [x] 10b.1 `skills/ptp-config/SKILL.md` — the two `[retention]` citations (`0044_01` placed them at
  lines 469 and 635) name `ptp-telemetry-report` instead of `ptp-telemetry`.
- [x] 10b.2 `skills/ptp-change-selector/SKILL.md` — the `[report-selector-delegation]` citation
  (`0044_01` placed it at line 136) names `ptp-telemetry-report`. Its §Role B entry, and every section
  number in that file, are untouched.
- [x] 10b.3 `commands/telemetry.md`'s `[report-methodology]` citation is already handled in 9.4.
- [x] 10b.4 Verify: `grep -rn "\[retention\]\|\[report-selector-delegation\]\|\[report-methodology\]" skills/ commands/`
  — every hit names `ptp-telemetry-report`, and none names `ptp-telemetry`.

## 11. Verification — maps to `proposal.md > Success criteria`

- [x] 11.1 **(SC 1)** Read `commands/telemetry.md` Step 2 and `commands/telemetry-report.md` step 1
  side by side: both invoke `ptp-telemetry-report` with the raw argument; **neither** parses `write`.
- [x] 11.2 **(SC 3)** `grep -rn "read-only" commands/telemetry.md commands/telemetry-report.md skills/ptp-telemetry-report/SKILL.md`
  — every hit is about `status`, about `analyze`, or is the prohibition.
- [x] 11.3 **(SC 3)** `grep -rn "creates no file, modifies no existing file, and deletes only aged raw files" commands/telemetry.md commands/telemetry-report.md skills/ptp-telemetry-report/SKILL.md`
  — present in all three.
- [x] 11.4 **(SC 5)** `grep -noE "§[0-9]+([.][0-9]+)?" skills/ptp-telemetry-report/SKILL.md` — every
  match is one of this skill's own numbers (`§16`, `§17`, `§17.3`–`§17.7`, `§18`, `§19`,
  `§19.1`–`§19.5`, `§20`, `§21`) or a `ptp-change-selector` citation. Any `§17.0`, `§17.1`, `§17.2`,
  `§1`–`§15`, `§22` or `§23` is a defect. The check is **match-wise (`-o`), never line-wise:** a
  line-level `grep -v`
  drops the whole line whenever it contains any in-range token, so a line carrying both a correct
  `§17.4` and a stale `§10.2` would be silently filtered out — hiding exactly the defect this check
  exists to catch, in prose where internal and outbound references routinely share a line.
- [x] 11.5 **(SC 2 + SC 4)** Compare against `git show HEAD:skills/ptp-telemetry/SKILL.md`: in the
  **monolith**, the banned-invariant block, §17.1, §17.2 and §19's obligation are byte-identical; in
  the **new skill**, the `concurrency_factor` rules, the one-authoritative-set input rule, the
  nested-chain diagnostic, the seven-row Codex
  footer table, the three `N = 10` lists with their tie-breaks, the `(unclassified)`-never-merged
  rule, and the two-condition pruning candidate rule are present and unaltered.
- [x] 11.6 **(SC 8)** `grep -n "ptp-telemetry:anchor" skills/ptp-telemetry-report/SKILL.md` — the
  **eight** ids that travel are present exactly once each as sentinels and once each in the new
  skill's own registry; the same grep against the monolith no longer shows those eight, while
  `report-headline-numbers` is still there as `class=substrate` and every other substrate anchor is
  untouched. The monolith's `## 0` registry is in exact bijection with its sentinels after 10.6, the
  four `*-stub` ids included. Each
  retained heading **names** the anchor ids it gave up in its pointer line. The new skill's **Substrate
  dependencies** list names every substrate anchor it cites.
- [x] 11.7 **(SC 6)** Confirm the new skill uses `telemetry.retentionDays` and cites its resolution.
- [x] 11.8 **(SC 7)** `git status --short` — **not** `git diff HEAD --name-only`, which reports only
  tracked changes and would silently omit the two **new** files unless they happened to be staged —
  lists exactly six paths: `commands/telemetry.md`, `commands/telemetry-report.md` (untracked),
  `skills/ptp-telemetry/SKILL.md`, `skills/ptp-telemetry-report/SKILL.md` (untracked),
  `skills/ptp-config/SKILL.md`, `skills/ptp-change-selector/SKILL.md`. It lists **not** `README.md`,
  **not** either `.claude-plugin/*.json`, and **not** anything under `scripts/`.
  `/openspec/` is gitignored here, so the spec delta's presence
  is confirmed by **reading the file**, never by the diff.
- [x] 11.9 **(SC 9)** `npx -y openspec validate 0044_08_telemetry-report-leaf --strict` passes.
- [x] 11.10 **STOP.** Do not commit — this repo's standing instruction is never to auto-commit.
