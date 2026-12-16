# Tasks — 0044_09_telemetry-router-and-docs

Every edit is prose in markdown files plus two JSON version strings. There is no executable code and
no test suite in this repository (no `package.json`, no `tests/`), so "verification" means grepping
for the exact shapes named below, re-reading the amended text for internal consistency, and running
`openspec validate`.

`design.md` carries the exact target shape for every edit; when this file says "per `design.md` §N",
follow that section rather than improvising.

**Shell.** Every verification command below is **POSIX shell** (`rg`, `diff`, process substitution
`<(…)`, `sort -u`, `wc -l`) and is run through the **Bash tool** (Git Bash), not PowerShell — where
`<(…)`, `wc`, and Unix `sort -u` do not exist. Do not silently translate a check into a PowerShell
approximation and do not skip one because it errored in the wrong shell; a verification that did not
run is a task that is not done.

**Zero-match checks.** Several checks below assert a grep finds **nothing**. `rg` exits **1** on zero
matches, so a bare `rg …` that succeeds by finding nothing still looks like a failed command, and a
`&&`-chained or `set -e` script would abort on the very outcome it wanted. Write every such assertion
so the desired outcome exits 0 — e.g. `count=$(rg -c 'pattern' file || true); test "${count:-0}" = 0`
— and read "⇒ **0**" below as "the count is zero", never as "the command exits 0 with no output".
The same applies to `rg -c` inside a `$(…)`: capture with `|| true` or the substitution's nonzero
status will surface.

This slice depends on **all eight** prior slices of epic `0044`. Task 1 is a hard precondition gate:
if the leaves have not landed, STOP rather than write a pointer table full of dangling pointers.

**Do not commit.** This slice ends at verification; committing is a separate, explicitly-requested
step.

---

## 1. Precondition gate — the eight prior slices actually landed

- [x] 1.1 List `commands/telemetry-*.md`. Confirm **exactly seven** files exist, one per subcommand:
      `status`, `setup`, `start`, `stop`, `export`, `analyze`, `report`. Record the **actual**
      filenames — every later task names files from this listing, never from this plan.
- [x] 1.2 List `skills/ptp-telemetry-*/SKILL.md`. Confirm **exactly seven** exist, matching 1.1's
      subcommand set. Record each skill's `name:` frontmatter value verbatim — the router's pointer
      table must name the skill by the name the Skill tool resolves, not by its directory.
- [x] 1.3 If 1.1 or 1.2 finds fewer than seven, or a name that does not match the
      `telemetry-<name>` / `ptp-telemetry-<name>` pattern: **STOP and report which leaves are
      missing.** Do not write a partial pointer table and do not invent a filename.
- [x] 1.4 Read `skills/ptp-telemetry/SKILL.md`'s section headings **at the same depth range task 3.2
      asserts over** — `rg -n '^#{2,4} '`, not `^#{1,3}`: level-4 headings are address-bearing, so an
      inventory that stops at `###` could miss a retired `####` region that 3.2's `^#{2,4}` check
      would then compare against a map that never listed it — **and its anchor sentinels**
      (`rg -n 'ptp-telemetry:anchor'`). Record, per numbered section and subsection: does it survive
      as full substrate, as a **redirect stub**, as a **retained-substrate stub** still holding live
      substrate subsections, or as a **mixed subsection** holding live substrate prose alongside
      pointers to one or two leaves (`design.md` §3.1's fate vocabulary and its §14 note), and what
      its sentinel's `class=` / `owner=` now say. This is the input to task 3; `design.md` §3.1 is the
      *expected* answer, and where the shipped file differs, **the shipped file wins**.
- [x] 1.5 Run `git status --porcelain` and confirm every reported path is under
      `openspec/changes/0044_09_telemetry-router-and-docs/` or is a file a prior slice of this epic
      legitimately produced. This makes task 8's scope assertion meaningful.
- [x] 1.5a **Take the pre-slice snapshot** that every byte-identity assertion in task 8 is measured
      against. The eight sibling slices are already applied and uncommitted, so `HEAD` is **not** the
      baseline and `git diff` against it cannot express "this slice changed nothing here" — `0044_01`
      edited `skills/ptp-codex-mode/SKILL.md` and `0044_05` edited `scripts/ptp-otel-sink.js`, both of
      which task 8 asserts this slice leaves alone. Copy the working tree's current state of every
      file named in tasks 8.2, 8.3, and 8.3a into a scratch directory outside the repo (or record
      per-file hashes), and diff against **that** in task 8. Do not commit to create a baseline —
      committing is out of scope for this slice.

## 2. Rewrite `commands/telemetry.md` into a thin router

- [x] 2.1 **Homelessness check, before deleting anything.** For each of the 18 rows in `design.md`
      §2.1, `rg` the rule's distinctive phrase in the home named there (e.g.
      `rg -n 'takes no flag' skills/ptp-telemetry-export/SKILL.md`). Record hit/miss per row.
- [x] 2.1a **Two rows are exempt from 2.2's add-on-miss action**, because `design.md` §2.1 names the
      **substrate** as their home rather than a leaf: `setup`'s separately-consented Codex step
      (substrate §22.3 — `0044_03` reversed direction and left §22.3 uncarved, procedure included,
      with the setup leaf reaching it by the `[codex-consent-record]` anchor) and "Codex telemetry
      adds no ptp gate" (§22 + `ptp-codex-mode`). For these two, grep the **substrate**, not the leaf.
      A miss in the setup leaf is the expected result and must **not** be repaired by copying the
      rule there — that would manufacture the exact duplicate `0044_03` refused. Discharge each by
      confirming the substrate still states it; if the substrate does not, STOP and report.
- [x] 2.2 For every non-exempt row that **missed** in 2.1, copy the rule verbatim from today's
      `commands/telemetry.md` into the named leaf skill's `## Hard rules`. **Two rows name two
      owners** — "`status` and `export` never start or stop the receiver" and the selector row split
      between `ptp-telemetry-report` (the positive half) and `ptp-telemetry-analyze` (the negative
      half). For those, `rg` each owner separately in 2.1 and, on a miss, **decompose the rule into
      its per-subcommand clauses and copy only that subcommand's clause into that subcommand's leaf** —
      never the whole compound sentence into one leaf, which would place another subcommand's rule in
      the wrong owner and fabricate ownership the split just took away. This is the **only**
      permitted edit to a leaf skill in this slice. If a miss reveals something larger than a missing
      bullet (a whole subsection absent), report it rather than reconstructing it here.
- [x] 2.3 Rewrite the frontmatter per `design.md` §2 item 1: `description` becomes router language
      naming the seven leaf commands and the `ptp-telemetry` substrate; `argument-hint` keeps the
      seven subcommand names and drops the per-subcommand parentheticals (`analyze takes no
      selector; export takes no flag`) — those are leaf facts now.
- [x] 2.4 Replace the opening paragraph with the dispatcher statement plus the
      **two-doors-one-skill invariant** from `design.md` §1.1: a slash command cannot invoke another
      slash command, so `/ptp:telemetry <sub>` invokes the same leaf **skill** that
      `/ptp:telemetry-<sub>` invokes, and therefore the two doors cannot diverge.
- [x] 2.5 Convert the existing seven-row subcommand table into the **four-column pointer table**
      (`Subcommand | Leaf command | Leaf skill | What it does`). **Rewrite the fourth column** per
      `design.md` §2 item 3: one short phrase per subcommand saying what it is *for*, carrying **no**
      posture word — today's cells assert `analyze` "takes no selector", `report` "deletes only aged
      raw files", `export` is "global: no flag", `setup` is "confirm-first", `status` runs "four
      read-only checks", and lifting those verbatim would both restate leaf methodology at the door
      and make 2.8's zero-hit grep fail by construction. Add the substrate
      row (or a following sentence) naming `ptp-telemetry` as the owner of the store layout, ledger
      record, span record, mapping tables, ledger join, receiver, auto-start preamble, and Codex
      ingestion layer.
- [x] 2.6 Replace `## Steps` with the three steps in `design.md` §2 item 4: **select** the leaf from
      the pointer table (omitted argument ⇒ `status`; unknown token ⇒ report unsupported, write
      nothing, stop); **invoke** it with the argument remainder passed through **verbatim**; STOP
      relaying the leaf's result unaltered. Selection and invocation must land in that order and in
      separate steps — a step that invokes before the remainder is in hand cannot pass it. Today's
      steps 2 and 3 (the `report` `write`-strip, the `analyze` not-a-selector rule) are deleted, not
      merged — both are leaf facts.
- [x] 2.7 Replace `## Hard rules` with the five front-door bullets in `design.md` §2 item 5, and
      **nothing else**: no branch guard / no `openspec validate` / no git write; no
      `ptp-run-at-model` and therefore no auto-start preamble; the router owns no behavior and
      restates no methodology; an unsupported subcommand writes nothing; the one-line
      `/ptp:telemetry analyze` ≠ `/ptp:analyze` signpost pointing at the analyze leaf.
- [x] 2.8 Verify: `rg -ci 'no flag|deletes only aged raw files|no selector|confirm-first|read-only|store-wide|_unattributed|write.keyword' commands/telemetry.md`
      ⇒ **0**. And `rg -o 'ptp-telemetry-[a-z]+' commands/telemetry.md | sort -u | wc -l` ⇒ **7**.
- [x] 2.9 Verify the file is genuinely thin: `wc -l commands/telemetry.md` ⇒ materially fewer lines
      than the 114 it starts at (target 40–60). If it is not, per-subcommand methodology is still
      hiding in it — find it and move it.

## 3. Normalize the stubs and index them in `skills/ptp-telemetry/SKILL.md`

**Read this before touching the file.** This task does **not** delete stubs. `0044_01`'s
frozen-numbering rule is two-part — numbers never move **and** every extracted leaf leaves a numbered
stub — and the stub half is what lets `scripts/ptp-otel-sink.js` (159 `§N` citations) and
`scripts/ptp-telemetry-analyze.js` (95) stay unedited. `0044_02` additionally ships the stub as a live
spec requirement (*A relocated section keeps its number and leaves a pointer stub*). Deleting a stub
breaks both. This task **normalizes** the stubs' shape and adds one index over them.

- [x] 3.1 Using 1.4's inventory, bring each stub to its `design.md` §3.1 shape and **no further**:
      - a **redirect stub** keeps its heading, number, and anchor sentinel, and carries one pointer
        line naming the owning leaf skill plus (where the leaf slice published one) its provenance
        map — e.g. `0044_08`'s `§16→§1 … §21→§6` mapping stays **at the stub**, because that is where
        a `§N` reader lands;
      - a **retained-substrate stub** (§12, §13, §17) additionally keeps its substrate subsections
        **verbatim** — §13.2 and §17.0–§17.2 unconditionally, and §12.1 unless `0044_06`'s per-clause
        fallback legitimately relocated it (task 3.4a-bis decides which) — with its sentinel
        `class=substrate`, **and keeps
        its own provenance map too**: `0044_06` specifies §12 as heading + §12.1 verbatim + a pointer
        line + a `§12.2`–`§12.6` provenance map, and all four parts survive normalization. §12 is a
        retained-substrate stub, not a redirect stub, so do not read the redirect bullet's map clause
        as the only place a map is protected;
      - a **mixed subsection** (§14.2, §14.8 — see `design.md` §3.1's §14 note) keeps **whatever
        substrate prose the shipped file still holds there**, verbatim, and carries a pointer per
        moved fragment, which for §14.8 means **two** pointers (`start` and `stop`). Do **not**
        reduce either to a pointer line — §14.8's CRLF-heal sentence and `status` invocation line
        stayed in the substrate deliberately, and so did §14.2's single-listener/single-writer
        invariant. Equally, do **not** restore anything: `0044_04` describes §14.8's `stop` line and
        `not-stopped` paragraph as staying, but that predates `0044_05`, which extracts exactly those
        `stop` fragments — so read the shipped file and reinstate nothing it no longer has. These two
        subsections are exempt from the one-owner rule because they are not retired numbers.
      Trim only restated methodology and duplicated prose. **Delete no heading, no number, and no
      sentinel.** If a stub restates a rule its leaf owns, remove the restatement, not the stub.
- [x] 3.2 **Do not renumber anything and do not remove any heading — at every heading level.** Confirm
      with
      `diff <(rg '^#{2,4} [0-9]' <1.5a snapshot of SKILL.md>) <(rg '^#{2,4} [0-9]' skills/ptp-telemetry/SKILL.md)`
      — matching the **whole heading line**, not just the `[0-9][0-9.]*` number prefix. A
      number-prefix-only comparison passes when a retained heading is *renamed* (`## 13. setup` →
      `## 13. something-else`), which violates `0044_01` §5's "the leaf's heading and its number stay"
      and LR-5's "heading text unchanged". Note the **absence of `-n`**: inserting the retired-section
      map after `## 0` shifts every later line number, so a line-numbered diff would fail even when
      every heading is untouched. If you use `-n` for locating, strip the prefix on both sides
      (`sed 's/^[0-9][0-9]*://'`) before diffing. The two lists must be **identical** — not a subset:
      this slice deletes no section and renames none. Diff against
      the 1.5a snapshot, not `HEAD`, since the eight sibling slices already edited this file in the
      working tree. `^#{2,4}` rather than `^##`: live citations name **subsections** —
      `ptp-run-at-model` cites §15.4 and `ptp-codex-mode` cites §22.2, §22.3 and §22.7 — so a `###`
      renumbered under a surviving `##` breaks exactly the citations the frozen-number rule exists to
      protect, and a `^##`-only check would pass it. The check must also preserve heading **level**: a
      §22.2 demoted or promoted is a changed address even if the digits match. Treat **any**
      difference as a failure.
- [x] 3.3 Insert the **retired-section map** immediately after `## 0` (the substrate map and anchor
      registry that `0044_01` placed between `## Purpose` and §1) and before §1, in the shape given in
      `design.md` §3.2. It goes **after** `## 0`, never in place of it: `## 0` indexes anchor **ids**
      and is the file's own contract, the retired-section map indexes retired **numbers**. One row per
      retired section, naming **exactly one** leaf skill, prefaced by the sentence stating that retired
      numbers are never reused, that surviving sections keep their numbers, and that each retired
      number still carries a stub so every `§N` citation resolves in at most one hop. A **contiguous
      range** may share a row only when every number in it has the same sole owner — so `§16–§21` is
      **not** one row: §17.0–§17.2 and §19's preamble stay substrate, so §17 and §19 get
      subsection-level rows and a row must never name a number that stayed substrate. Every row's
      number comes from 1.4's inventory of the shipped file, reconciled against `design.md` §3.2's
      **exhaustive** row template (§8, §12.2–§12.6, §13.1/§13.3/§13.4/§13.5, §14.1, §14.5, §14.6,
      §16, §17.3–§17.7, §18, §19.1–§19.5, §20, §21, §22.6, §23) — where the shipped file differs, it
      wins, but a map missing a number the template lists is a defect, not a judgement call. Ship no
      combined row, no hedge, and no unresolved placeholder. A **mixed
      subsection** (§14.2, §14.8) gets **no row at all** — it is not a retired number, it survives as
      substrate, and its per-fragment pointers live at the subsection where a `§14.8` citer lands.
      Forcing §14.8 into a one-owner row would name one of its two leaves and hide the other.
- [x] 3.4 Confirm §15 (auto-start preamble) and §22 (Codex ingestion layer) **survive in the
      substrate**, per `design.md` §3.1 — §22 with a redirect stub at §22.6 only (`0044_02` extracts
      the `status` preflight), which is **not** a violation. If a leaf slice moved §15, or §22 beyond
      §22.6: **STOP and report the incompatibility** — do not absorb it. This slice's own spec delta
      requires both sections to remain in the substrate ("The auto-start preamble section and the
      Codex ingestion-layer section SHALL remain in the substrate"), so quietly retiring them and
      repointing `ptp-run-at-model`'s `[auto-start-preamble]` / `[preamble-readiness-bound]` and
      `ptp-codex-mode`'s six anchors would complete an apply that violates the requirement it just
      wrote, and would move an ownership boundary no design decision moved. The reconciliation —
      amend this slice's spec delta and §3.1, or fix the sibling leaf — is an explicit decision, not
      an implementer's improvisation. Same posture as 1.3.
- [x] 3.4a **The retained-substrate check — the one that catches the damaging mistake.**
      `rg -n '^#{2,4} (13\.2|17\.0|17\.1|17\.2)([.: ]|$)' skills/ptp-telemetry/SKILL.md`
      ⇒ **4 hits, unconditionally**, and §19's footer-obligation preamble prose is still present.
      These are substrate that `0044_01` promoted precisely because substrate rules depend on them
      normatively — §10.4 and §15.2 on §13.2, §23 on §17.0–§17.2. Trimming a retained-substrate stub
      as if it were a redirect stub deletes them, looks like tidying, and is caught only here. Fewer
      than 4 hits ⇒ restore from the 1.5a snapshot before continuing.
- [x] 3.4a-bis **§12.1 is the one conditional case — do not assert it unconditionally.** `0044_06`
      ships a deliberate **per-clause fallback**: it tests each of §12.1's four clauses
      (append-only/immutable/single-writer; no `record_id`/supersession/dedup/last-entry-wins;
      at-least-once delivery with preserved multiplicity; the `(trace_id, span_id)` capability note)
      against the rest of the substrate, and **if all four are already stated elsewhere it drops
      §12.1's text** and points the §12 stub's provenance map at those substrate locations instead.
      So verify **either**: (a) `rg -n '^#{2,4} 12\.1([.: ]|$)' skills/ptp-telemetry/SKILL.md` ⇒ ≥1
      hit and its text matches the 1.5a snapshot verbatim; **or** (b) §12.1 is absent **and** the §12
      stub's provenance map names, per clause, the substrate section that now carries it, and each
      named section actually states that clause. What is forbidden either way is §12.1 vanishing with
      **no** map row and no substrate home — that is the deletion this check exists to catch, and it
      is distinguishable from `0044_06`'s legitimate result only by reading the map.
- [x] 3.4b **Discharge `0044_01`'s two hand-offs to this slice.** `0044_01` design §2 and §3.1 state
      that `## Purpose` and `## Hard rules` sit outside its anchor partition and are "re-partitioned
      by `0044_09`". Give each an anchor sentinel with `class=substrate` (no `owner=`), add both to
      `## 0`'s registry so the bijection still holds in both directions, and retire §2's explicit
      "`## Hard rules` is the terminator of the last numbered region" clause, which existed only to
      stop a *leaf* region from swallowing the normative tail. Verify the registry bijection after
      the edit: every `id=` in a sentinel appears exactly once in the registry and vice versa, over
      **62 rows** — `0044_01`'s 60 plus these two. No registry row is removed by this slice: a stub
      keeps its heading, so it keeps its anchor.
- [x] 3.5 Prune `## Hard rules` to substrate bullets only: every bullet whose subject is a
      subcommand's behavior (`status is read-only`, `export requires the receiver stopped`, the
      `analyze` bullets, the `setup` bullet, the pruning bullet) leaves with its section — if its own
      leaf slice did not already move it. **The `never derives a field by subtraction` bullet is
      NOT one of them**: `0044_01` classifies §17.0's banned `wall − Σllm − Σtool` subtraction and
      §17.1/§17.2's never-conflated figures as **cross-subcommand substrate** that `analyze`
      inherits by reference, which is exactly why §17 is a retained-substrate stub. The bullet is
      substrate and **stays**; it is not `report`'s to take. Confirm §17.0–§17.2 are still present
      (3.4a) before touching it, and if the bullet is an exact duplicate of §17.0's own text, cite
      §17.0 rather than deleting the rule.
      Bullets about the record shape, `run_id`, append-only-ness, the raw store's immutability,
      byte-identical-when-off, never-fail, and the Codex configuration scope **stay**. **`0044_01`'s
      four bullets stay, unconditionally**: frozen numbering plus the redirect stub, the
      anchor-is-the-cross-file-citation rule, the leaf reference contract (LR-1…LR-5), and the
      non-normative substrate→leaf back-reference rule. They are the file's own contract, not a
      subcommand's behavior, and the frozen-numbering-plus-stub bullet in particular is the normative
      surface that forbids the stub deletion this task does not perform. Deleting it would remove the
      rule while leaving the mechanism unexplained.
- [x] 3.6 Rewrite the YAML `description` per `design.md` §3.3 to describe substrate only, ending with
      the sentence that each subcommand's methodology lives in its own `ptp-telemetry-<name>` skill.
      Verify `rg -n 'report layer|analyze layer|confirm-first setup writer' skills/ptp-telemetry/SKILL.md`
      finds no hit **in the frontmatter**.
- [x] 3.7 Verify every stub survives and none restates methodology: for each retired number in 1.4's
      inventory, `rg -n '^#{2,4} <N>([.: ]|$)' skills/ptp-telemetry/SKILL.md` ⇒ **≥1 hit** (the stub's
      heading is still there), and the stub's body contains a pointer to its leaf skill and — apart
      from a retained-substrate stub's substrate subsections and a published provenance map — no
      SHALL/MUST/never/always sentence. A stub that still carries a normative subcommand rule is the
      duplication this slice exists to remove; a stub that is *missing* is a broken `§N` citation.

## 4. Update `README.md` — the three surfaces

- [x] 4.1 `### Telemetry` (currently ~lines 722–763): keep the `/ptp:telemetry <sub>` heading line and
      add a **router↔leaf mapping table** naming all seven `/ptp:telemetry-<name>` commands beside
      their subcommand spellings, per `design.md` §4.
- [x] 4.2 In the same section, keep each of the seven behavior bullets' **behavioral clause
      byte-identical** (behavior did not change) and append **one standardized suffix** in a fixed
      shape — ` Leaf command: \`/ptp:telemetry-<name>\`.` — as a new final sentence. Appending a
      uniform suffix is the *only* permitted change: never reword, reorder, or re-punctuate a
      behavioral claim, because a wording change here is a methodology change by accident.
      Verify **per bullet**, not per section: within each of the seven existing behavior bullets, the
      diff adds only the standardized suffix and changes nothing else. The mapping table 4.1 adds to
      this same section is an expected new-lines addition and does not violate the check.
- [x] 4.3 `## Skills` table (currently ~line 1133): rewrite the single `ptp-telemetry` cell to
      describe **substrate only**, mirroring the frontmatter written in 3.6, and name
      `/ptp:telemetry` in it as the surviving router over the seven leaf rows added in 4.4.
- [x] 4.4 Add **seven new rows** to the `## Skills` table, one per leaf skill, each a single sentence
      naming what the leaf owns and **naming its driving command by its full `/ptp:telemetry-<name>`
      spelling** (the spec delta requires this surface to name all seven leaf commands, not only the
      seven skills). Keep the table's existing row ordering convention (leaf rows adjacent to the
      `ptp-telemetry` row).
- [x] 4.5 Quick-reference card (currently ~lines 1202–1207): rewrite the telemetry block to list the
      router **plus all seven subcommands**, including **`analyze`**, which the card has been missing
      since 0.2.19 — and, because the spec delta requires each of the three surfaces to name the leaf
      **commands** too, give every line **both spellings** (e.g.
      `→ /ptp:telemetry analyze | /ptp:telemetry-analyze   # …`). Keep the card's existing
      `→ /ptp:… # comment` alignment style.
- [x] 4.5a **Per-surface verification** (4.7's whole-file count cannot prove per-surface coverage):
      for **each** of the three blocks separately — the `### Telemetry` section, the `## Skills`
      table's telemetry rows, and the quick-reference telemetry block — confirm the block contains
      `/ptp:telemetry` **and** all seven exact `/ptp:telemetry-<name>` strings. Extract each block by
      line range and grep it on its own; a hit in a neighbouring block does not count.
- [x] 4.6 Leave the deep-dive subsections (`#### /ptp:telemetry report`, `#### /ptp:telemetry analyze`,
      `#### Retention`, `#### Span telemetry: the one-time opt-in`, `#### The ingestion credential`,
      `#### Codex telemetry`, `#### /ptp:telemetry status — the Codex preflight`,
      `#### spans.csv — 26 columns`) **untouched**. They describe behavior, which is unchanged, and
      their `/ptp:telemetry <sub>` invocations stay valid because the router survives.
- [x] 4.7 Verify: `rg -o '/ptp:telemetry-[a-z]+' README.md | sort -u | wc -l` ⇒ **7**.

## 5. Repair the region citations (Class C)

**The repo has two citation notations and this task must not confuse them.** `0044_01` converted every
cross-file citation into `ptp-telemetry` to the **anchor** form `` `ptp-telemetry` [anchor-id] `` (21
sites in `ptp-run-at-model`, `ptp-codex-mode`, `ptp-config`, `ptp-full-apply`, `ptp-change-selector`,
`commands/telemetry.md`) and made that form mandatory by **LR-3**. The `§N` form survives in exactly
two places: inside `SKILL.md` itself, and inside the two bundled executables, which LR-3 names as a
**closed exemption** and which this slice therefore **does not edit at all**.

- [x] 5.1 Re-run the citation grep over the whole repo, matching **both** notations:
      `rg -n 'ptp-telemetry.{0,160}(§|\[[a-z0-9-]+\])' agents commands scripts skills workflows README.md`
      — note `.{0,160}` rather than `[^)]{0,120}`: the negated-`)` form silently drops any citation
      with an intervening parenthesis, which is a real shape in this repo. Cross-check against the
      **authoritative** sweep set (task 8.1's first grep) by classifying every citation-bearing hit;
      `design.md` §5's Class-C tables are the expected answer, and where the repo differs, the repo
      wins. A leaf slice may already have repaired a row — record it discharged and move on.
- [x] 5.1a **Repair loop.** If task 8.1's sweep later surfaces a moved-target citation this task did
      not repair, **return to 5.2–5.8 and repair it**, then re-run 8.1. The sweep is not allowed to
      end with a known-dangling citation recorded as merely "found".
- [x] 5.2 For each **anchor** citation whose target moved into a leaf, change the **skill name** only
      and keep the **anchor id byte-identical** — `0044_01` obliges the extracting leaf to carry the
      id unchanged into its new file, which is the whole point of an id being number-independent.
      Never convert an anchor citation to `§N` and never invent a new id.
- [x] 5.3 **Do not touch `scripts/ptp-telemetry-analyze.js` or `scripts/ptp-otel-sink.js`** — not the
      code, not the `Normative contract: … §23` header, not any `§N`. LR-3's exemption is closed, and
      `0044_01` made the retained stub the mechanism that keeps those ~254 citations resolving. An
      earlier draft of this slice repointed the analyze script's header; that was a direct violation
      of `0044_01`'s non-goal and would have re-opened a closed exemption inside a documentation pass.
      Verify instead: `§23` still exists as a heading in `SKILL.md` (the `0044_07` stub) ⇒ the header
      resolves, unedited.
- [x] 5.4 Repoint `skills/ptp-config/SKILL.md`'s moved-target anchors: `[retention]` ×2 →
      `ptp-telemetry-report`, `[setup-merge-semantics]` → `ptp-telemetry-setup`. Leave
      `[telemetry-root-validation]` alone (§1.1 stays substrate).
- [x] 5.5 Repoint `skills/ptp-run-at-model/SKILL.md`'s `[setup-methodology]` → `ptp-telemetry-setup`.
      Leave `[auto-start-preamble]` and `[preamble-readiness-bound]` **untouched** — §15 stays in the
      substrate. **Leave `[telemetry-env-keys]` untouched and still naming `ptp-telemetry`**: §13.2 is
      `class=substrate` per `0044_01` and stays in the monolith under `0044_03`'s retained §13 stub.
      Repointing it at `ptp-telemetry-setup` would name a skill that does not contain the section —
      the single most likely wrong edit in this task, because §13.2 sits inside a section that did
      move.
- [x] 5.5a Repoint `skills/ptp-change-selector/SKILL.md`'s `[report-selector-delegation]` →
      `ptp-telemetry-report` (an anchor `0044_01` added at a previously prose-only site).
- [x] 5.6 Leave `skills/ptp-codex-mode/SKILL.md`'s six anchors (`[config-resolution]`,
      `[codex-consent-record]` ×2, `[codex-canonical-rendering]` ×2, `[codex-degradation-ladder]`) and
      `skills/ptp-full-apply/SKILL.md`'s four **untouched** — every target stays in the substrate.
      Confirm each target sentinel still exists rather than assuming it.
- [x] 5.7 Preserve the citation **shape** — the anchor form `` `<skill>` [anchor-id] `` — in every
      repair, so the repo keeps the one convention LR-3 established. Do **not** "preserve" a `§N`
      shape at a cross-file site; LR-3 forbids it outside the two exempt executables.
- [x] 5.8 Verify every repaired citation resolves: for each,
      `rg -n 'ptp-telemetry:anchor id=<anchor-id>' <target skill>` ⇒ **≥1 hit**. The anchor sentinel,
      not a section number, is the address `0044_01` made stable, and a sentinel grep cannot be
      satisfied by a near-miss the way a loose `§1`-vs-`§10` number match can.

## 6. The epic's single version bump

- [x] 6.1 Read `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`. If both already
      read `0.2.24`, a prior slice bumped — **reconcile rather than bump again**: leave the version
      and go to 6.3. Otherwise set both to `0.2.24`.
- [x] 6.2 Confirm the two files agree: `rg -n '"version"' .claude-plugin/*.json` ⇒ both `0.2.24`.
- [x] 6.3 Add **one** row to README's `## Version history` table for `0.2.24`, describing the **whole
      epic** — the monolith split into one substrate skill plus seven command+skill leaf pairs, the
      surviving thin `/ptp:telemetry` router and why it was kept, the frozen section numbering with a
      retired-section map, and the fact that no behavior changed. If a `0.2.24` row already exists,
      **merge into it**; never leave two rows at one version.
- [x] 6.4 Verify: `rg -c '^\| \*\*0\.2\.24\*\*' README.md` ⇒ **1**.

## 7. Spec deltas and validation

- [x] 7.1 Confirm `openspec/changes/0044_09_telemetry-router-and-docs/specs/telemetry/spec.md` states
      the four requirements this slice adds (router survival, thin-router content boundary, frozen
      substrate numbering with retained stubs and the retired-section map, and the dispositioned
      reference sweep), and that each has at least one `#### Scenario:` block. The delta's expected
      shape is **four ADDED plus one MODIFIED**, with a **conditional second MODIFIED** resolved by
      7.1c — one of exactly three outcomes, never left undecided.
- [x] 7.1a Confirm the delta's `## MODIFIED Requirements` section still matches the shipped router:
      the amended *A seventh /ptp:telemetry subcommand named analyze exposes the analysis engine*
      requirement replaces the pre-split pins that this slice breaks — the `argument-hint`'s
      "preserved verbatim" `export` parenthetical (dropped by 2.3) and the "Step-1 enumeration"
      (replaced by the pointer table in 2.6). If the router as actually written keeps either pin,
      reconcile in the direction the router took, not by re-adding a rule to the front door.
- [x] 7.1b Confirm no **other** live requirement in `openspec/specs/telemetry/spec.md` pins a
      property of `commands/telemetry.md` that this slice changes: re-run
      `rg -n 'commands/telemetry\.md|argument-hint|Step-1|framing prose|thin wrapper' openspec/specs/telemetry/spec.md`
      and check each hit against the rewritten router. A hit that a **sibling** slice's delta already
      modifies is that slice's business — record it and move on; a hit no delta covers and this slice
      breaks needs a `MODIFIED` entry here.
- [x] 7.1c **The one known candidate**, checked by name rather than left to the grep: the live
      requirement *A /ptp:telemetry command exposes a read-only status subcommand* says
      `commands/telemetry.md` is "a thin wrapper over a new `ptp-telemetry` skill" whose "first step
      invokes **the skill** via the Skill tool", and its scenario *The command delegates rather than
      restating* asserts "it invokes the `ptp-telemetry` skill". After task 2 the router invokes the
      **leaf** skill, so that sentence is false unless amended. It is `status`-scoped, so slice
      `0044_02` is its natural owner. The rule is **exactly one live-spec amendment must exist**, and
      it is decided by reading, in this order:
      1. **The live spec** (`openspec/specs/telemetry/spec.md`). If the requirement already names the
         leaf skill — because `0044_02` archived — nothing is needed here. Record and move on.
      2. Otherwise **`openspec/changes/0044_02_*/specs/telemetry/spec.md`**. If it carries a
         `MODIFIED` entry for this requirement, add **none** here — two unarchived changes modifying
         one requirement collide at archive — but record it as an explicit **hand-off dependency**:
         this epic must not archive `0044_09` without `0044_02`, or the live spec keeps asserting a
         dispatch the shipped router no longer performs. Name that dependency in the 8.10 report.
      3. Otherwise **add a `MODIFIED` entry here**, keeping every read-only/structural guarantee
         verbatim and changing only the dispatch target to the leaf skill.
      Never leave case 1/2/3 undecided, and never end with zero amendment anywhere.
- [x] 7.2 Run `npx -y openspec validate 0044_09_telemetry-router-and-docs --strict`. Fix any
      structural error **without** changing the agreed direction.
- [x] 7.3 Run `npx -y openspec list --specs` and confirm the `telemetry` capability still parses and
      its requirement count is unchanged or higher — this slice removes no requirement.

## 8. Final verification — the consistency sweep (maps to `proposal.md > Success criteria`)

- [x] 8.1 Re-run `rg -n --glob '!openspec/**' 'ptp-telemetry|/ptp:telemetry' .` repo-wide — the
      `openspec/**` exclusion is **part of the definition**, per `design.md` §5: the sweep set is the
      shipped files, and this epic's own nine change folders are full of matching strings that no
      class describes and that the Class-A/B byte-identity rules would contradict on sight — and
      **disposition every hit** into
      Class A / B / C / D / E per `design.md` §5's five-step precedence: **D** by file first, then
      **C** (any region citation — anchor or `§N` — *whatever skill it names*), then **E**
      (non-citation hyphenated leaf names and leaf commands, which the sweep pattern matches by prefix
      and which no A/B/C rule describes), then **B**, then **A**. **C outranks E deliberately**: a
      repaired citation reads `` `ptp-telemetry-report` [retention] `` and is also a hyphenated leaf
      reference, so the other order would file every citation this slice repairs into the class that
      expects no edits. Class E is what makes the closure condition satisfiable at all now that seven
      leaves exist; for each E hit confirm only that the leaf it names was found by task 1.1/1.2, and
      report any that names a nonexistent leaf. This grep alone defines the set to disposition; §5's second grep is a Class-C
      candidate-finder whose hits are a subset of it, and a bare `§\s*[0-9]` sweep is deliberately
      **not** used — it matches unrelated citations that belong to no class. Write the disposition
      down; "I checked" is not the deliverable, the dispositioned list is. *(criterion 5)*
      **Every byte-identity assertion in 8.2–8.3a is measured against the task-1.5a pre-slice
      snapshot, never against `HEAD`.** The eight sibling slices are applied and uncommitted, and
      several of them touch files this slice must leave alone (`0044_01` → `skills/ptp-codex-mode/SKILL.md`,
      `0044_05` → `scripts/ptp-otel-sink.js`), so a `HEAD`-based diff would fail by construction and
      tell you nothing about *this* slice.
- [x] 8.2 Confirm **Class A carries no hunk from this slice**: diffing against the 1.5a snapshot names
      none of `agents/ptp-apply.md`, `agents/ptp-review.md`, `workflows/ptp-full-apply.js`,
      `skills/ptp-full/SKILL.md`, `skills/ptp-full-apply/SKILL.md`,
      `skills/ptp-parallel-fanout/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`,
      `skills/ptp-workflow-cache-heal/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`. *(criterion 5)*
- [x] 8.3 Confirm **Class B carries no hunk from this slice**: diffed against the 1.5a snapshot,
      **both bundled executables are untouched** — `scripts/ptp-otel-sink.js` (its ~40 hardcoded
      `/ptp:telemetry <sub>` remediation strings **and** its 159 `§N` citations) and
      `scripts/ptp-telemetry-analyze.js` (95 `§N` citations, header included). LR-3's exemption is
      closed; this slice edits neither. `commands/config.md`, `commands/backlog.md`,
      `commands/full-plan.md`, `commands/plan-multiple.md` are likewise unmodified.
      `skills/ptp-config/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`, and
      `skills/ptp-change-selector/SKILL.md` **are** modified — by task 5 only, citation text only.
      *(criteria 5, 6)*
- [x] 8.3a **Hunk-level check on the three mixed-class files.** Diff `skills/ptp-config/SKILL.md`,
      `skills/ptp-run-at-model/SKILL.md`, and `skills/ptp-change-selector/SKILL.md` against the 1.5a
      snapshot with `-U0` and confirm **every** changed line is a citation repair and nothing else
      changed — no `/ptp:telemetry <sub>` string (Class B) and no bare `ptp-telemetry` skill name
      (Class A) in those files was touched, and in `ptp-run-at-model` specifically that
      `[telemetry-env-keys]`, `[auto-start-preamble]`, and `[preamble-readiness-bound]` are **not**
      among the changed lines. A whole-file name-only assertion cannot prove this, which is why
      `design.md` §5 gives these files their own rule. *(criterion 5)*
- [x] 8.4 Confirm the router: pointer table has seven leaf rows + the substrate row, and
      `rg -c 'takes no flag|deletes only aged raw files|takes no selector' commands/telemetry.md` ⇒ 0.
      *(criterion 1)*
- [x] 8.5 Confirm every rule from `design.md` §2.1's 18-row table is locatable in its named home
      (re-run the 2.1 greps, and 2.1a's substrate greps for the two §22 rows; all 18 hit).
      *(criterion 2)*
- [x] 8.6 Confirm the substrate: **every** stub present and normalized to one of the two shapes with
      exactly one named owner; the heading-number list identical to the 1.5a snapshot (3.2); the five
      retained substrate subsections present (3.4a); the retired-section map placed after `## 0` and
      covering every retired § with no multi-owner row and no row naming a number that stayed
      substrate and no row for the mixed §14.2 / §14.8; `## Purpose` and `## Hard rules` anchored and
      in the registry (3.4b); frontmatter describes substrate only. *(criterion 3)*
- [x] 8.7 Confirm README: router + seven leaf commands present in all three surfaces; Skills table has
      one substrate row + seven leaf rows; the card lists seven subcommands including `analyze`.
      *(criterion 4)*
- [x] 8.8 Confirm both manifests read `0.2.24` and README has exactly one `0.2.24` row.
      *(criterion 7)*
- [x] 8.9 Re-run `npx -y openspec validate 0044_09_telemetry-router-and-docs --strict` ⇒ clean.
      *(criterion 8)*
- [x] 8.10 Read `commands/telemetry.md` and `skills/ptp-telemetry/SKILL.md` end to end one final time
      and confirm neither contradicts the other and neither restates the other's content. Report the
      five-class disposition summary (A/B/C/D/E) and stop. **Do not commit.**
