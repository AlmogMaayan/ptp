# Tasks — 0044_06_telemetry-export-leaf

Sequential. Each task ends in an independently verifiable state. There is no test framework in this
repository (Markdown skills/commands + two Node scripts, no `package.json`), so verification is
grep- and diff-based and every check below is an exact command. Run them from the repo root.

**Global constraints (every task inherits these):**

- `scripts/ptp-otel-sink.js`, `scripts/ptp-telemetry-analyze.js`, and `README.md` are **never**
  modified by this slice — not even their `§12.x` comments.
- **No behavior change.** Every clause moves with its meaning intact; nothing is reworded into a
  weaker or stronger rule, and no flag, argument, or selector is added to `export`.
- **Exactly one copy (I1).** Each moved clause ends up in the new skill and nowhere else.
- **Every `§12.x` citation resolves in ≤ 1 hop (I2).**
- Cite substrate contracts by **anchor id + skill name** in the form `` `ptp-telemetry` [anchor-id] ``,
  and sibling behavior by **command name** (`/ptp:telemetry stop`) — never by a section number or a
  sibling skill file path this slice cannot guarantee exists (`design.md` §6, the forward-reference
  rule). There is no contract-name fallback: `0044_01` is a precondition (task 2).
- **§12.1 is never renumbered, retitled, moved, copied into the export skill, or deleted.** It stays
  verbatim at `### 12.1` beneath a retained `## 12. export` heading (`design.md` §4).
- **The new skill preserves section numbers.** Its sections are `§12.2`–`§12.6`, not `§1`–`§5`.
  `0044_01` requires an extracted leaf to preserve the leaf's subsection numbering so pre-existing
  `§N.M` citations still resolve; renumbering breaks that and is not an option (`design.md` §2, I2).
- **Neither frontmatter `description` is edited** — not the monolith's, not the router's. `0044_01`
  reserves the monolith's for `0044_09` (`design.md` §7).
- Do not commit. `/ptp:apply` leaves the branch dirty for review.

---

## 1. Read the source of truth

- [x] Read `skills/ptp-telemetry/SKILL.md` lines 1023–1185 in full (`## 12. export`, subsections
      §12.1–§12.6). §12.2–§12.6 is the material being moved; §12.1 is read for context only and stays
      where it is (task 2). `design.md` §3 is the clause-level map, not a substitute for the text.
- [x] Read `commands/telemetry.md` in full — specifically step 1 of `## Steps` (the router arm) and the
      four `## Hard rules` entries that mention `export`.
- [x] Read `commands/version.md` and `commands/master.md` frontmatter for the no-argument
      `argument-hint` precedent, and `skills/ptp-backlog-continue/SKILL.md` frontmatter for the
      long-`description` shape.
- [x] Verify: `grep -n "^### 12\." skills/ptp-telemetry/SKILL.md` lists exactly six subsections.

## 2. Establish the §12.1 disposition and the substrate-landed state

§12.1's destination is **not** a judgment call. `0044_01` classifies §12.1 `class=substrate` **in
place** and creates no separate substrate file, so §12.1 stays exactly where it is, verbatim, at its
own number, beneath a retained `## 12. export` heading (`design.md` §4). Do **not** re-derive this
by scanning for clause coverage elsewhere — there is nowhere else; the monolith *is* the substrate.

- [x] Confirm the disposition holds against the file: `grep -n "^### 12\.1" skills/ptp-telemetry/SKILL.md`
      matches, and after task 5 it must still match at the same heading text and number.
- [x] **Dependency gate.** A non-zero count of `ptp-telemetry:anchor` is **not** sufficient — a
      partial or abandoned application of `0044_01` would pass it while leaving the specific state
      this slice consumes absent. Gate on the exact ids instead. Every one of these must be present
      in `skills/ptp-telemetry/SKILL.md`, checked with
      `grep -c "id=<id>" skills/ptp-telemetry/SKILL.md` — **14 distinct ids**:
      the four this slice edits or moves — `export-methodology`, `raw-store-immutability`,
      `export-scope`, `export-requires-receiver-stopped` — and the eleven it cites, listed in
      `design.md` §6. (`raw-store-immutability` is in both groups, hence 14 rather than 15.) Also confirm `## 0` and its registry table exist
      (`grep -c "^## 0\." skills/ptp-telemetry/SKILL.md` is 1).
      - **Any id missing → `0044_01` has not landed, or landed differently. STOP.** Report which ids
        are absent and name `0044_01_telemetry-substrate-core` as the unmet dependency; apply nothing.
        Every remaining task depends on its anchors, registry, and stub rules, and there is no
        degraded mode that still satisfies the leaf reference contract (`design.md` §4).
      - **All present → proceed.** Cite substrate by anchor id per `design.md` §6's table; in task 5 flip
        the `## 12` sentinel's `class=leaf owner=export` to `class=substrate` (dropping the `owner=`
        attribute, which is well-formed only on a leaf) and leave §12.1's `raw-store-immutability`
        sentinel byte-identical; in task 3 carry the `export-scope` and
        `export-requires-receiver-stopped` sentinels onto the new skill's `## 12.2` and `## 12.5`.
- [x] Confirm the anchor ids named in `design.md` §6 exist verbatim:
      `grep -o "id=[a-z-]*" skills/ptp-telemetry/SKILL.md | sort -u` must include
      `id=raw-store-immutability`, `id=span-record`, `id=otel-attribute-mapping`,
      `id=tool-class-mapping`, `id=single-source-mapping-rule`, `id=ledger-join`, `id=store-layout`,
      `id=export-scope`, and `id=export-requires-receiver-stopped`. If an id is absent or spelled
      differently, use the spelling in the file — never invent one — and note the divergence in the
      final report rather than editing the substrate's registry, which is `0044_01`'s.
- [x] Hard rules for this task: §12.1's text is **never** copied into
      `skills/ptp-telemetry-export/SKILL.md`, **never** deleted, **never** renumbered to a different
      `§N`, and **never** retitled. Renumbering it would break `0044_01`'s frozen-numbering rule and
      strand the `§12.1` citations at `skills/ptp-telemetry/SKILL.md` lines 683, 1703, 2335, and 3382.

## 3. Create `skills/ptp-telemetry-export/SKILL.md`

- [x] Create the directory `skills/ptp-telemetry-export/` and the file `SKILL.md`.
- [x] Write frontmatter: `name: ptp-telemetry-export` and a `description` in the repo's
      contract-enumerating style — what it owns (global no-flag re-derivation, the total row ordering
      and staged replace-rename, torn-line tolerance, the refuse-while-a-receiver-is-live rule and its
      looser-than-`start` match, the partial-failure reporting) and what it delegates (the raw-store
      immutability / span-record / mapping-table contracts to the `ptp-telemetry` substrate; the
      derivation itself to `scripts/ptp-otel-sink.js`).
- [x] Write `## Purpose`: `export` is a rare, user-initiated repair-and-reconcile operation that no
      pipeline command reaches and no auto-start preamble precedes; state explicitly that this skill
      cites rather than restates the substrate contracts, and delegates derivation to the sink.
- [x] Write `## Substrate dependencies` immediately after `## Purpose` — the list `0044_01`'s leaf
      reference contract (LR-4) requires of every extracted leaf, naming **every** substrate anchor
      this skill relies on, each with one line saying what it is relied on for. Use `design.md` §6's
      table verbatim; it has eleven rows, and its first five correspond one-to-one to the `§N`
      citations the moved text actually makes (`§2.1` → `store-layout`, `§9.6` → `otlp-receiver`,
      `§9.7` → `receiver-two-appends`, `§14.4` → `lockfile-self-heal`, `§15` → `auto-start-preamble`),
      so omitting them would leave the rewrite in the next-but-two step with no declared dependency.
      The remaining six are `raw-store-immutability`, `span-record`, `otel-attribute-mapping`,
      `tool-class-mapping`, `single-source-mapping-rule`, and `ledger-join`.
- [x] Write `## Anchor registry` — the three anchors this file hosts, one row each (id, section,
      class, owner): `export-scope` (§12.2), `export-determinism` (§12.3),
      `export-requires-receiver-stopped` (§12.5). It must be in exact bijection with this file's
      sentinels, the same invariant `0044_01` holds over the monolith's registry (`design.md` §2, I4).
      Write **no** `## Section provenance` map — the preserved section numbers are the map.
- [x] Write `## 12.2 One command, no flag, no selector` from §12.2 — every clause in `design.md` §3's
      §12.2 row. **Keep the section number 12.2**, per the global constraint. Precede it with the
      carried-over sentinel
      `<!-- ptp-telemetry:anchor id=export-scope class=leaf owner=export -->`, byte-identical to the
      one `0044_01` placed, so citers of that anchor survive the move.
- [x] Write `## 12.3 Determinism` from §12.3 — every clause in `design.md` §3's §12.3 row. Precede it
      with a **newly minted** sentinel
      `<!-- ptp-telemetry:anchor id=export-determinism class=leaf owner=export -->`. This anchor does
      not exist in `0044_01`'s registry and is not added to it; it exists so §12.1's retained pointer
      has a registered target to cite, as `0044_01` requires of any substrate→leaf pointer
      (`design.md` §4).
- [x] Write `## 12.4 Torn lines` from §12.4 — every clause in `design.md` §3's §12.4 row.
- [x] Write `## 12.5 It refuses while the receiver is live` from §12.5 — every clause in `design.md`
      §3's §12.5 row. Precede it with the carried-over sentinel
      `<!-- ptp-telemetry:anchor id=export-requires-receiver-stopped class=leaf owner=export -->`,
      byte-identical to `0044_01`'s.
- [x] Write `## 12.6 Running it` from §12.6 — every clause in `design.md` §3's §12.6 row.
- [x] Verify the numbering was preserved:
      `grep -n "^## 12\.[2-6] " skills/ptp-telemetry-export/SKILL.md` lists exactly five headings, and
      `grep -c "^## [1-5]\. " skills/ptp-telemetry-export/SKILL.md` prints `0` (no renumbered form
      survived).
- [x] Verify the registry bijection in this file: the sorted set of `id=` values from
      `grep -o "id=[a-z-]*" skills/ptp-telemetry-export/SKILL.md` equals the sorted set of ids in
      `## Anchor registry` — three each, no duplicates on either side.
- [x] Rewrite the moved text's internal cross-references. There are exactly seven `§N` tokens across
      §12.2–§12.6, and each maps to one anchor from the `## Substrate dependencies` table:
      `§2.1` ×3 → `` `ptp-telemetry` [store-layout] ``; `§9.6` → `[otlp-receiver]`;
      `§9.7` → `[receiver-two-appends]`; `§14.4` → `[lockfile-self-heal]`;
      `§15` → `[auto-start-preamble]`. Sibling behavior is cited by command name
      (`/ptp:telemetry stop`), per the forward-reference rule. Verify none survives:
      `grep -c "§[0-9]" skills/ptp-telemetry-export/SKILL.md` counts only the file's own
      `§12.2`–`§12.6` self-references. `§12.x` cross-references **within**
      the new skill stay as they are — they are now file-local and the numbers are unchanged, so they
      remain correct.
- [x] Verify LR-1 — the new skill **cites** and does not **restate** the substrate. Each of
      `grep -c "append-only" skills/ptp-telemetry-export/SKILL.md`,
      `grep -c "single-writer" skills/ptp-telemetry-export/SKILL.md`, and
      `grep -c "26 column\|26-column" skills/ptp-telemetry-export/SKILL.md` may match only inside
      `## Substrate dependencies` or a citing clause — never as a normative statement the skill makes
      on its own authority. Confirm by reading each hit, not by the count.
- [x] Verify LR-4: `grep -c "Substrate dependencies" skills/ptp-telemetry-export/SKILL.md` is 1.
- [x] Verify presence (each must print a match):
      `grep -c "no flag and no argument" skills/ptp-telemetry-export/SKILL.md`,
      `grep -c "ordering before non-empty" skills/ptp-telemetry-export/SKILL.md`,
      `grep -c "unrecoverable telemetry loss" skills/ptp-telemetry-export/SKILL.md`,
      `grep -c "token-strict rule" skills/ptp-telemetry-export/SKILL.md`,
      `grep -c "directory key alone" skills/ptp-telemetry-export/SKILL.md`,
      `grep -c "monotonic-visibility" skills/ptp-telemetry-export/SKILL.md`,
      `grep -c "ptp-otel-sink.js export --repo" skills/ptp-telemetry-export/SKILL.md`.
- [x] Verify all five `action` values are present — five **separate** greps, each of which must print a
      non-zero count (a single OR'd `grep -c` would pass on one match and is not a substitute):
      `grep -c "exported" skills/ptp-telemetry-export/SKILL.md`,
      `grep -c "refused" skills/ptp-telemetry-export/SKILL.md`,
      `grep -c "aborted" skills/ptp-telemetry-export/SKILL.md`,
      `grep -c "noop" skills/ptp-telemetry-export/SKILL.md`,
      `grep -c "failed" skills/ptp-telemetry-export/SKILL.md`.

## 4. Create `commands/telemetry-export.md`

- [x] Create the file with frontmatter `description` (one paragraph: global re-derivation of every
      `spans.csv` from the raw store, no flag/argument/selector, refuses while a receiver is live
      naming `/ptp:telemetry stop` and stopping nothing, delegates all methodology to the
      `ptp-telemetry-export` skill) and
      `argument-hint: "(no flag, no argument, no selector — export is global and re-derives every spans.csv)"`
      — all three prohibitions stated, per the spec delta's `argument-hint` requirement.
- [x] Write the framing paragraph naming `/ptp:telemetry-export` and stating that the methodology lives
      in the `ptp-telemetry-export` skill and is not restated here.
- [x] Write `## Steps`: step 1 invokes the `ptp-telemetry-export` skill via the Skill tool; step 2 STOPs
      at the skill's terminal state (the `export` outcome or its single refusal line, relayed verbatim).
- [x] Write `## Hard rules` — command-surface rules only: no flag/argument/selector and any argument is
      rejected without writing anything; it refuses while a receiver for this store is live, names
      `/ptp:telemetry stop`, and stops nothing itself; it never writes into `raw/`; no branch guard, no
      `openspec validate`, no git write, and no auto-start preamble; never restate the skill's contract
      here.
- [x] Verify: `grep -n "ptp-telemetry-export" commands/telemetry-export.md` shows the skill named in
      `## Steps`, and `grep -c "argument-hint" commands/telemetry-export.md` is 1.

## 5. Retain `## 12. export` in the monolith as a substrate stub

- [x] Replace **only lines 1054–1185** of `skills/ptp-telemetry/SKILL.md` — that is §12.2 through
      §12.6. Leave `## 12. export` (line 1023) and the whole of `### 12.1` (lines 1025–1052)
      **verbatim and in place**, at their existing headings and numbers.
- [x] In their place write the stub body: **one line** stating that the `export` contract now lives in
      the `ptp-telemetry-export` skill, reachable as `/ptp:telemetry-export` or `/ptp:telemetry export`.
      `0044_01` permits the retained stub "a single added line pointing at the extracted leaf skill"
      and says nothing else of the section stays, so write **no** provenance map — the new skill keeps
      the section numbers, which is what makes the map unnecessary. The line goes **after** §12.1's
      text, so §12.1 keeps its position as the section's first subsection and the pointer reads as the
      section's tail.
- [x] Flip the `## 12` sentinel from `class=leaf owner=export` to `class=substrate`, dropping
      `owner=` — a `substrate` sentinel carrying `owner=` fails `0044_01`'s well-formedness check.
      Leave §12.1's `raw-store-immutability` sentinel byte-identical.
- [x] **Maintain the monolith's `## 0` anchor registry (I4).** Remove the rows for `export-scope` and
      `export-requires-receiver-stopped` — their sentinels left with the extracted sections, and
      `0044_01` requires the registry to stay in exact bijection with this file's sentinels — and
      change the `export-methodology` row's class from `leaf` / owner `export` to `substrate` with no
      owner, matching the flipped sentinel. Change nothing else in `## 0`: the classification rule,
      the anchor syntax, the frozen-numbering rule, and the leaf reference contract are `0044_01`'s.
- [x] Repoint §12.1's one outbound reference: its closing determinism aside currently reads "…§12.3's
      total ordering orders non-identical rows just as stably." Rewrite the `§12.3` token to cite
      `` `ptp-telemetry-export` [export-determinism] ``, leaving the rest of the sentence unchanged.
      `0044_01` permits a substrate→leaf pointer only through a registered anchor, which is why task 3
      mints that id. This is the only edit inside §12.1's text, and it changes no clause of its
      contract.
- [x] Convert §14.7's substrate→leaf pointer at line 1452 — `it refuses while it is live (§12.5)` —
      to cite `` `ptp-telemetry-export` [export-requires-receiver-stopped] ``. `0044_01` assigns this
      conversion to the slice that extracts the target, which is this one. Change only the citation
      token; the surrounding sentence stays byte-identical.
- [x] Do **not** convert §9.6's `(§12.1)` at line 683, or the `§12.1` citations at lines 1703, 2335,
      and 3382: §12.1 stays in this file at this number, so those remain correct as they are.
- [x] Verify absence — each of these must print `0`:
      `grep -c "no flag and no argument" skills/ptp-telemetry/SKILL.md`,
      `grep -c "ordering before non-empty" skills/ptp-telemetry/SKILL.md`,
      `grep -c "unrecoverable telemetry loss" skills/ptp-telemetry/SKILL.md`,
      `grep -c "token-strict rule" skills/ptp-telemetry/SKILL.md`,
      `grep -c "directory key alone" skills/ptp-telemetry/SKILL.md`,
      `grep -c "monotonic-visibility" skills/ptp-telemetry/SKILL.md`.
- [x] Verify §12.1 survived intact: `grep -n "^### 12\.1 The raw store's mutability contract" skills/ptp-telemetry/SKILL.md`
      still matches, and `git diff -- skills/ptp-telemetry/SKILL.md` shows exactly one changed line
      inside §12.1's body — the `§12.3` repoint — and no other. Every one of §12.1's four clauses is
      still present in this file: the append-only/immutable/single-writer contract, the absence of
      `record_id`/supersession/dedup/last-entry-wins, at-least-once delivery with preserved
      multiplicity, and the `(trace_id, span_id)` capability note with its id-less-events limit.
- [x] Verify resolvability (I2): `grep -n "^## 12\. " skills/ptp-telemetry/SKILL.md` still matches;
      `§12.1` resolves in **zero** hops (still in place); and the stub's single line names
      `ptp-telemetry-export`, where `§12.2`–`§12.6` still carry those numbers.
- [x] Verify the monolith's registry bijection (I4): the sorted set of `id=` values from
      `grep -o "id=[a-z-]*" skills/ptp-telemetry/SKILL.md` equals the sorted set of ids in the `## 0`
      registry table, checked both directions; and neither set contains `export-scope` or
      `export-requires-receiver-stopped`.
- [x] Verify nothing else in the monolith moved: run
      `git diff --unified=0 -- skills/ptp-telemetry/SKILL.md` and confirm **every** hunk header falls
      in the former §12.2–§12.6 region (lines 1054–1185), on §12.1's single repointed line, on line
      1452 (§14.7's pointer conversion), on the `## 12` sentinel line, or on the three `## 0` registry
      rows. In particular **no hunk touches the frontmatter** — the `description` is unchanged.
      `git diff --stat` is **not** sufficient here — it reports aggregate line counts and cannot show
      which regions changed.

## 6. Leave both frontmatter `description` lines untouched

This task exists to be *verified*, not performed. An earlier plan trimmed the monolith's `export`
clause here; `0044_01` reserves that `description` for `0044_09`, "which will know what actually
left", and seven leaf slices each excising one clause from one line is seven conflicts on that line
(`design.md` §7).

- [x] Make **no** edit to `skills/ptp-telemetry/SKILL.md`'s frontmatter, and none to
      `commands/telemetry.md`'s.
- [x] Verify: `grep -c "global export that re-derives" skills/ptp-telemetry/SKILL.md` still prints
      `1`, and `git diff -- skills/ptp-telemetry/SKILL.md` shows no hunk in the frontmatter block.

## 7. Rewire the `export` router arm in `commands/telemetry.md`

- [x] Under `## Steps`, add one `export`-specific sub-bullet (or a short numbered step immediately
      after the existing pass-through steps) stating that `export` is routed to the
      **`ptp-telemetry-export`** skill rather than to `ptp-telemetry`, and that its contract is not
      restated here.
- [x] Do **not** edit the subcommand table row for `export`, any of the four hard rules that mention
      `export`, or the frontmatter `description` — all of them remain true after the move, and every extra edit is
      conflict surface for the seven sibling slices editing this same file.
- [x] Verify: `grep -c "ptp-telemetry-export" commands/telemetry.md` is at least 1, and
      `git diff commands/telemetry.md` shows only the added routing lines.

## 8. Write the spec deltas

- [x] Create `openspec/changes/0044_06_telemetry-export-leaf/specs/telemetry/spec.md` with a single
      `## ADDED Requirements` section holding three requirements, each with at least one
      `#### Scenario:` block:
      1. the `export` contract lives in a dedicated command and skill, honoring the substrate's leaf
         reference contract (anchor citations, the *Substrate dependencies* list, no restatement);
      2. both entry points reach the one skill and behave identically;
      3. the extraction preserves every `§12.x` citation and changes no behavior — preserved section
         numbering, §12.1 retained in place under a one-line substrate stub, the registry bijection
         maintained in both files, and the monolith's frontmatter left for `0044_09`.
- [x] Verify the delta does not restate or modify the existing behavioral requirements *export
      re-derives every span CSV deterministically from the raw store* and *The raw store is append-only,
      immutable, and written only by the receiver* — behavior is unchanged, so neither is touched.

## 9. Validate

- [x] Run `npx -y openspec validate 0044_06_telemetry-export-leaf --strict` and fix any structural
      errors without changing the agreed direction.

## 10. Final verification (maps to `proposal.md > Success criteria`)

- [x] **Criterion 1** — `skills/ptp-telemetry-export/SKILL.md` and `commands/telemetry-export.md` exist,
      every presence grep from task 3 matches, the skill's five sections are numbered `12.2`–`12.6`,
      it carries its `## Substrate dependencies` list and `## Anchor registry`, and both inherited
      anchor sentinels are present verbatim.
- [x] **Criterion 2** — every absence grep from task 5 prints `0`, `## 12. export` is a retained
      substrate stub holding `### 12.1` verbatim plus a single pointer line and no provenance map,
      and the task-6 frontmatter grep still prints `1`.
- [x] **Criterion 3** — `commands/telemetry.md` routes `export` to `ptp-telemetry-export`, and its six
      other arms still route to `ptp-telemetry`.
- [x] **Criterion 4** — `git diff --name-only` lists exactly `commands/telemetry-export.md`,
      `commands/telemetry.md`, `skills/ptp-telemetry-export/SKILL.md`,
      `skills/ptp-telemetry/SKILL.md`, and files under
      `openspec/changes/0044_06_telemetry-export-leaf/` — and **not** `scripts/ptp-otel-sink.js`,
      `scripts/ptp-telemetry-analyze.js`, or `README.md`.
- [x] **Criterion 5** — for each hit of
      `grep -rn "§12\." scripts/ skills/ commands/`, confirm the citation resolves: `§12.1` in place
      at zero hops, and `§12.2`–`§12.6` in one hop via the stub's pointer line, with the same number
      identifying the same content in the new skill. No hit resolves to nothing.
- [x] **Criterion 6** — both registry bijections hold (the task-3 and task-5 checks), and neither
      file's registry lists an anchor whose sentinel lives in the other.
- [x] **Criterion 7** — `npx -y openspec validate 0044_06_telemetry-export-leaf --strict` passes.
