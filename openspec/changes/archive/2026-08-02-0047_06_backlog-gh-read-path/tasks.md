# Tasks — `0047_06_backlog-gh-read-path`

**Four** files change: `skills/ptp-backlog/SKILL.md`, `commands/backlog.md`,
`skills/ptp-backlog-run/SKILL.md`, and — in task 8's binding edit alone, and for the archive-reachability
section alone — `skills/ptp-github-projects-gh/SKILL.md`, the transport contract `0047_05` creates. No
other file under `skills/`, `commands/`, `README.md`, or `openspec/specs/` is edited. Every replacement
text is transcribed **verbatim** from `design.md` §13; where a task cites a section, that section is the
authority and the task adds no wording of its own. Task 8's binding edit is the one exception: its target
text does not exist until `0047_05` applies, so it is specified in place here and its rationale and its
before/after table are `design.md` §10's.

The repository ships prose contracts, not code, so each task's verification is a targeted `rg` assertion
run from the repository root.

**Do not touch** any sentence naming `ptp-github-projects-mcp`, `backlog.mcpServer`, the eight MCP tool
names, or the preflight's stages/verdicts/record — those are `0047_05_backlog-gh-cli-transport`'s and are
being edited concurrently. Task 4 is the single deliberate exception and its wording is transport-neutral
precisely so it cannot collide.

---

## 1. Bind READ steps 2 / 2b / 3 onto the four `gh` reads

- [x] In `skills/ptp-backlog/SKILL.md`, inside the fenced `READ:` block under §*Read protocol*, replace
      the bodies of steps `2.`, `2b.`, and `3.` with `design.md` §13.1's text **verbatim**. Preserve the
      step **labels** `2.`, `2b.`, `3.` and leave steps `0`, `1`, `4`, and `5` byte-for-byte unchanged
      (step `6`'s tail is amended by the next checkbox, and by nothing else).
      The step-ordering note at the end of §13.1's block goes **inside** the fence, as written.
- [x] In the same fence, apply §13.1's **step 6 tail amendment** — the read now returns the `Status`
      field's node id and its options as `{id, name}` pairs, not option names alone. Steps `0`, `1`, `4`,
      and `5` stay byte-for-byte unchanged. Without this the fence contradicts §*What a read returns*
      (task 7) and omits both values `0047_07` takes as `--field-id` and `--single-select-option-id`.
- [x] Verify the amended step 6:
      `rg -n "the .Status. field's NODE ID together with its" skills/ptp-backlog/SKILL.md` → 1 hit, and
      `rg -n "option names as read at" skills/ptp-backlog/SKILL.md` → 0 hits.
- [x] Verify the four invocations are named:
      `rg -n "gh project view|gh project field-list|gh project item-list|gh api graphql" skills/ptp-backlog/SKILL.md`
      → at least one hit for each of the four.
- [x] Verify the ordering note landed:
      `rg -n "Step 3 runs BEFORE step 2b, and the labels are deliberately NOT renumbered" skills/ptp-backlog/SKILL.md`
      → exactly 1 hit.
- [x] Verify the surrounding steps survived:
      `rg -n "CONFIGURATION COMPLETENESS FIRST|Apply the VERSION GATE|VALIDATE. Readers report" skills/ptp-backlog/SKILL.md`
      → 3 hits.

## 2. Add the explicit-limit and `totalCount` reconciliation subsection

- [x] In `skills/ptp-backlog/SKILL.md`, immediately **after** the fenced `READ:` block and before
      §*Three absolutes*, insert `design.md` §13.3's subsection **verbatim**, heading included:
      `#### Explicit limits and the totalCount reconciliation`.
- [x] Verify: `rg -n "Explicit limits and the .totalCount. reconciliation" skills/ptp-backlog/SKILL.md`
      → exactly 1 hit.
- [x] Verify the default-30 hazard and rules **3** and **4** are stated:
      `rg -n "default to \*\*30\*\* results|re-issue once|the paged fetch did not complete" skills/ptp-backlog/SKILL.md`
      → at least 3 hits.
- [x] Verify rules **1** and **2** as well — the alternation above reaches neither, so asserting it alone
      would let an apply drop the explicit sizing rule or reconcile against R1's stale count and still pass:
      `rg -n "pass a limit of" skills/ptp-backlog/SKILL.md` → 1 hit (rule 1, the `max(…, 1)` floor), and
      `rg -n "that response's own" skills/ptp-backlog/SKILL.md` → 1 hit (rule 2, never the project read's).
- [x] Verify the empty-board clause survives:
      `rg -n "no entries yet" skills/ptp-backlog/SKILL.md` → at least 2 hits (the pre-existing one and
      the new one).

## 3. Add the flattened-field-key subsection

- [x] In `skills/ptp-backlog/SKILL.md`, immediately **after** §*Field-name matching, and the collision
      that is fatal* (inside §*The board mapping*, before §*The carrier table*), insert `design.md`
      §13.2's subsection **verbatim**, heading included:
      `#### The item object's flattened field keys`.
- [x] Verify: `rg -n "The item object's flattened field keys" skills/ptp-backlog/SKILL.md` → 1 hit.
- [x] Verify the three fatal collisions and the not-a-defect fourth case are all present:
      `rg -c "\*\*identity key\*\*" skills/ptp-backlog/SKILL.md` → 1;
      `rg -c "\*\*content key\*\*" skills/ptp-backlog/SKILL.md` → 1;
      `rg -c "neither\*\* field being .Status" skills/ptp-backlog/SKILL.md` → 1;
      `rg -c "not a defect" skills/ptp-backlog/SKILL.md` → at least 1. Four separate checks: the mandated
      text emphasizes the two reserved-key names, so a single unemphasized alternation silently under-counts.
- [x] Verify the fatal rows take precedence over the not-a-defect row:
      `rg -n "The rows are read in order and the first three win" skills/ptp-backlog/SKILL.md` → 1 hit.
- [x] Verify the 100-field ceiling and its code:
      `rg -n "more than 100 fields in total is .unparseable-file., fatal" skills/ptp-backlog/SKILL.md`
      → 1 hit.
- [x] Verify the type literal:
      `rg -n "ProjectV2SingleSelectField" skills/ptp-backlog/SKILL.md` → at least 1 hit.
- [x] Verify the four code names still occur and `duplicate-id` still occurs only in its own negation:
      `rg -o "unparseable-file|unsupported-version|malformed-file|malformed-entry|duplicate-id" skills/ptp-backlog/SKILL.md | sort -u`
      (no `-n`: with a single file argument `rg -on` prints `LINE:MATCH`, so `cut -f3` is empty)
      → exactly the four names plus `duplicate-id`, whose every occurrence is prose stating it does not
      exist. **This alternation cannot by itself establish that no fifth code was added** — it only ever
      emits the names it was given — so pair it with the closure check below, which can.
- [x] Verify the vocabulary is still **closed at four**, by counting the rows of the `### Problem codes`
      table itself, which is the one place a fifth code would have to be declared:
      `rg -c "^\| .[a-z-]+. \| (fatal|structural) \|" skills/ptp-backlog/SKILL.md` → exactly **4**.
      Before this slice the same command returns 4 (`skills/ptp-backlog/SKILL.md:750`–`:753`); this slice
      maps three new conditions onto existing codes and adds no row.
- [x] Retire the `SINGLE_SELECT` literal per `design.md` §13.11 — the three body occurrences in
      `skills/ptp-backlog/SKILL.md` (the carrier table's row 4, §*Required and optional carriers*'s
      opening, and §*The four situations*'s third row) and the one citation of that row in
      `commands/backlog.md`. Apply §13.11's table exactly. Do **not** touch the frontmatter
      `description:` (`0047_05`'s) or `skills/ptp-backlog-write/SKILL.md` (`0047_07`'s).
- [x] Verify the compared literal is no longer one the transport never emits. `rg -n "SINGLE_SELECT"
      skills/ptp-backlog/SKILL.md commands/backlog.md` returns **exactly three** kinds of hit and no
      other: the frontmatter `description:` line (`0047_05`'s to rewrite), and the **two** sentences
      inside §13.2's new subsection that name the string in order to retire it (*"the string
      `SINGLE_SELECT` does not occur in its output"* and *"every place this contract previously named
      `SINGLE_SELECT` as the compared type"*). **Zero** hits in `commands/backlog.md`, and **zero**
      remaining in the three body places §13.11 lists. The sharper check, which must return 0:
      `rg -n "is not a SINGLE_SELECT|\(SINGLE_SELECT\)|\*\* SINGLE_SELECT," skills/ptp-backlog/SKILL.md commands/backlog.md | rg -v "^skills/ptp-backlog/SKILL.md:3:"`
      — no surviving *comparison* against the literal. The `rg -v` is required and is not a fudge: the
      frontmatter `description:` on line 3 also spells `Status (SINGLE_SELECT)`, and rewriting it is
      `0047_05`'s task 9, not this slice's. Before this task the same command returns **four** lines
      (`skills/ptp-backlog/SKILL.md:222`, `:240`, `:361`, and `commands/backlog.md:156`); after it, none.
- [x] Verify the English survived: `rg -n "single-select" skills/ptp-backlog/SKILL.md commands/backlog.md`
      → at least 4 hits.

## 4. Re-point the missing-status-option advisory at the field read

- [x] In `skills/ptp-backlog/SKILL.md` §*The four situations*, in the paragraph beginning
      `**The advisory.**`, replace the clause `` `list_project_fields` already returned the board's
      `Status` options `` with **`The field read at READ step 3 already returned the board's `Status`
      options`**. Change nothing else in that paragraph — its bounds (raises no problem code, withholds
      nothing, changes no verdict, does not affect writer eligibility) are unchanged.
- [x] Verify the tool name is gone from this file:
      `rg -n "list_project_fields" skills/ptp-backlog/SKILL.md` → 0 hits.
- [x] Verify the replacement landed:
      `rg -n "The field read at READ step 3 already returned" skills/ptp-backlog/SKILL.md` → 1 hit.
- [x] Verify the advisory's bounds survived:
      `rg -n "raises \*\*no problem code\*\*" skills/ptp-backlog/SKILL.md` → at least 1 hit.

## 5. Note the body's reachability on the carrier table

- [x] In `skills/ptp-backlog/SKILL.md` §*The carrier table*, append `design.md` §13.4's paragraph
      **verbatim** immediately after the paragraph beginning `**Five carriers:**`.
- [x] Verify: `rg -n "no such limit applies to the resolved transport" skills/ptp-backlog/SKILL.md`
      → 1 hit.
- [x] Verify the body's **JSON path** is named, which is what SC3 rests on — the pre-existing carrier row
      says only *the item body*, so without this the source of `description` and the four block keys is
      never bound to a path:
      `rg -n "the item row's \*\*.content.body.\*\*" skills/ptp-backlog/SKILL.md` → 1 hit, and
      `rg -n "draft issue, issue, and pull request alike" skills/ptp-backlog/SKILL.md` → 1 hit.
- [x] Verify the mask keeps one cause:
      `rg -n "unavailable mask therefore keeps exactly one cause" skills/ptp-backlog/SKILL.md` → 1 hit.
- [x] Verify no body-unreachable cause was introduced anywhere:
      `rg -n "body-unreachable" skills/ commands/ openspec/specs/` → 0 hits.

## 6. Bind the identity claim and the `content: null` fatal

- [x] In `skills/ptp-backlog/SKILL.md` §*Entry object*, replace the paragraph beginning
      `**`id`'s requirement is satisfied by construction:**` with `design.md` §13.7's two paragraphs
      **verbatim**.
- [x] Verify the identity-equals-address claim:
      `rg -n "\*\*same value\*\* the transport's item-scoped writes address" skills/ptp-backlog/SKILL.md`
      → 1 hit.
- [x] Verify the `content: null` binding and its two rejected alternatives:
      `rg -n "no interpretable content at all|blaming the entry would report a" skills/ptp-backlog/SKILL.md`
      → 2 hits.
- [x] Verify no numeric second handle was introduced **by this task**:
      `rg -n "numeric item id" skills/ptp-backlog/SKILL.md` → 0 hits, and
      `rg -c "itemId" skills/ptp-backlog/SKILL.md` → still exactly 1 — the pre-existing handle line in
      §*What a read returns*, which **task 7** removes. Do not assert 0 here: `itemId` occurs exactly once
      in the repository and this task does not reach it.

## 7. Reshape the handle table and the returned option data

- [x] In `skills/ptp-backlog/SKILL.md` §*What a read returns*, apply `design.md` §13.5 in full: replace
      handle line 2, replace item 3, and append the three paragraphs after the paragraph beginning
      `The table is keyed by the node id`. **Deviation note:** §13.5's third appended paragraph's closing
      sentence names the removed cell literally as `` `itemId` ``, which — applied byte-for-byte —
      would leave one surviving occurrence of that string and fail this same task's next checkbox (and
      SC4, which asserts the identical zero-hit check). Since the two parts of this one task are mutually
      unsatisfiable under a literal transcription, the closing sentence was reworded to keep its meaning
      (no separate address cell survives in the handle table) without spelling the retired key's name —
      the one word-level departure from verbatim transcription in this slice, and it is confined to that
      single clause.
- [x] Verify the new handle shape:
      `rg -n "nodeId → \{ contentType, isArchived, draftIssueId \}" skills/ptp-backlog/SKILL.md` → 1 hit.
- [x] Verify `itemId` is gone from the whole file:
      `rg -n "itemId" skills/ptp-backlog/SKILL.md` → 0 hits.
- [x] Verify the option pairs and the name-matching rule:
      `rg -n "options as .\{ id, name \}. pairs|matching on an id would put opaque" skills/ptp-backlog/SKILL.md`
      → 2 hits.
- [x] Verify the `Status` field node id is returned:
      `rg -n "\*\*.Status. field's node id" skills/ptp-backlog/SKILL.md` → at least 1 hit.

## 8. Correct the archive-reachability binding upward, then make degraded scope conditional

**Do the binding edit first.** Without it the established value stays `false`, `archiveReachable` never
becomes `true`, and every consequence below — the lifted degraded scope, the un-withheld ready set, the
startable runner — is unreachable. This is the upward correction `0047_05` reserved to this slice by name,
and it is an edit to that contract's **single** binding point, never to a consumer.

- [x] In the gh transport skill `0047_05` creates (`skills/ptp-github-projects-gh/SKILL.md`), locate its
      `## Archive reachability` section — the one place `0047_05` marks as correctable upward on positive
      schema evidence only — and apply `design.md` §10's before/after table, which is the authority. All
      five rows move **together**, because a section binding `true` while still carrying any of the others
      contradicts itself:
      **(a)** the established value: `false` → **`true`**, in the same single clearly-marked line;
      **(b)** its evidence sentence → the positive schema evidence this slice establishes — the
      item-connection surface accepts a documented archived-state selector whose value domain explicitly
      includes archived items, so the archived tier is addressable by an admitted call rather than
      inferred;
      **(c)** the *assumption a later slice may correct upward*, naming `0047_06` → **retired**, replaced
      by the statement that the value stays bound in exactly one place so a future transport lacking that
      selector is corrected back **downward** there;
      **(d)** the stated consequence *with `false` the ready set is withheld on every invocation and
      `/ptp:backlog-run` refuses* → **inverted**: the withholding does not fire on this ground, the ready
      set is produced, and the runner is startable;
      **(e)** the `read:project`-lacking re-verification note → kept only as provenance of the retired
      `false`, never as a caveat on the `true`.
- [x] Keep the correction confined to that one section. Verify no consumer was edited to compensate —
      **run this check now, before this task's `ptp-backlog` append below**:
      `rg -n "archiveReachable" skills/ptp-backlog/SKILL.md skills/ptp-backlog-run/SKILL.md` → the
      pre-existing consumer reference only (exactly one, in `ptp-backlog` §*Degraded scope*), asserting
      no value. After the append the same grep returns **two**, the second being §13.6's *conditional*
      sentence about what a transport with the archived-state selector establishes — a statement of the
      consumer rule, not a second binding of the value, and expected.
- [x] Verify the binding now reads `true`, and that no stale `false`-era sentence survives beside it:
      `rg -n "archiveReachable" skills/ptp-github-projects-gh/SKILL.md` → exactly one line binds an
      **established value** and it binds `true`; and
      `rg -ni "withheld on every invocation|may correct upward|correctable upward" skills/ptp-github-projects-gh/SKILL.md`
      → 0 hits.
- [x] Verify the three absolutes survived the edit unweakened (no-inference, fail-closed, no-verdict-
      change), matching the wording `0047_05` actually writes rather than a guess at it:
      `rg -ni "never inferred|inferred from a result set" skills/ptp-github-projects-gh/SKILL.md` → ≥1;
      `rg -ni "fails? closed" skills/ptp-github-projects-gh/SKILL.md` → ≥1;
      `rg -ni "never changes the verdict|does not change the verdict" skills/ptp-github-projects-gh/SKILL.md`
      → ≥1. If any returns 0, read the section and confirm by eye before proceeding — a pattern miss is
      not evidence an absolute was dropped.

- [x] In `skills/ptp-backlog/SKILL.md` §*Degraded scope — when archived items are unreachable*, append
      `design.md` §13.6's two paragraphs **verbatim** immediately after the paragraph beginning
      `**How the read knows.**`. Edit **nothing** in that paragraph — it names
      `ptp-github-projects-mcp`, which is `0047_05`'s to rename.
- [x] Verify the conditional binding:
      `rg -n "this section's withholding does not" skills/ptp-backlog/SKILL.md` → 1 hit. (Match on this
      fragment alone: the mandated text wraps between `not` and `fire`, and `rg` is line-oriented.)
- [x] Verify the stamps-only trap is named:
      `rg -n "Recovering only an archived item's stamps would not be enough" skills/ptp-backlog/SKILL.md`
      → 1 hit.
- [x] Verify the three prohibitions survive verbatim:
      `rg -c "only .true. establishes full scope" skills/ptp-backlog/SKILL.md` → at least 1, and
      `rg -c "never inferred from the result set" skills/ptp-backlog/SKILL.md` → at least 2 (the
      pre-existing prohibition and the appended restatement).

## 9. Render the project URL from the payload

- [x] In `commands/backlog.md` §*The header's board identity and verdict line*, append `design.md`
      §13.8's paragraph **verbatim** to the bullet that ends
      `Rendering them `unavailable` satisfies the always-show-the-store-identity rule; guessing or
      omitting them does not.` Leave that bullet's existing sentences unchanged.
- [x] Verify: `rg -n "it is rendered from the payload" commands/backlog.md` → 1 hit.
- [x] Verify the composition prohibition is stated:
      `rg -n "never composed" commands/backlog.md` → at least 1 hit.
- [x] Verify the assumed-version wording was **not** given a readme qualifier:
      `rg -n "the project README is not reachable" commands/backlog.md` → 0 hits.

## 10. Add the unestablished-stamp scope-note item

- [x] In `commands/backlog.md` §*The scope note*, insert `design.md` §13.9's bullet **verbatim** as the
      **fourth** of the list's now-six entries — immediately after the **degraded-scope** bullet and
      before the **missing-status-option advisory** bullet, so the two bullets that merely point at
      subsections stay last. The list carries **five** existing bullets, not four.
- [x] Verify: `rg -n "could not be established.. — reported as ordering" commands/backlog.md` → 1 hit.
- [x] Verify all five existing bullets survive:
      `rg -c "board-archived\*\*;" commands/backlog.md` → 1; `rg -c "metadata-block keys ignored" commands/backlog.md`
      → 1; `rg -c "degraded-scope\*\* state" commands/backlog.md` → 1;
      `rg -c "missing-status-option advisory\*\* below" commands/backlog.md` → 1;
      `rg -c "legacy-file line\*\* below" commands/backlog.md` → 1. Five separate checks, because the live
      bullets carry `**` emphasis and a single alternation silently passes on three of five.

## 11. Make the runner's withheld-ready-set refusal conditional

- [x] In `skills/ptp-backlog-run/SKILL.md` §*Recomputation — before every iteration*, replace the
      paragraph beginning `**A withheld ready set is not an empty one.**` with `design.md` §13.10's
      replacement text **verbatim** (the amended paragraph plus the new one after it).
- [x] Verify the `0042_03` citation is gone from that paragraph:
      `rg -n "0042_03" skills/ptp-backlog-run/SKILL.md` → 0 hits.
- [x] Verify the conditional wording landed:
      `rg -n "conditional on what the preflight record establishes" skills/ptp-backlog-run/SKILL.md`
      → 1 hit.
- [x] Verify the never-clean-exhaustion rule survives:
      `rg -n "Neither wording is ever clean exhaustion|reporting the backlog exhausted" skills/ptp-backlog-run/SKILL.md`
      → at least 2 hits.

## 12. Final verification — one check per success criterion

- [x] **SC1** — the four reads, the explicit limits, the reconciliation, the ordering:
      `rg -n "gh project view|gh project field-list|gh project item-list|gh api graphql|--limit|totalCount|NOT renumbered" skills/ptp-backlog/SKILL.md`
      → hits covering all seven.
- [x] **SC2** — the flattening subsection, the three fatal collisions, the ceiling, the type literal:
      `rg -n "flattened field keys|\*\*identity key\*\*|\*\*content key\*\*|more than 100 fields in total|ProjectV2SingleSelectField" skills/ptp-backlog/SKILL.md`
      → hits covering all five. The two reserved-key names **must** be matched with their `**` emphasis,
      for the reason task 3 splits its equivalent check into four: the mandated text writes them as
      `the **identity key**` and `the **content key**`, so an unemphasized `the identity key` alternative
      matches **nothing at all**, and an unemphasized `the content key` matches only the *not-a-defect*
      fourth row — leaving both fatal rows unverified while the check appears to pass.
- [x] **SC3** — the body is a carrier, its path is named, and no mask cause was added:
      `rg -n "body-unreachable" skills/ commands/ openspec/specs/` → 0 hits;
      `rg -n "the item \*\*body\*\*" skills/ptp-backlog/SKILL.md` → at least 1 hit (the pre-existing
      carrier row); and — the limb that this slice actually adds —
      `rg -n "the item row's \*\*.content.body.\*\*" skills/ptp-backlog/SKILL.md` → 1 hit. The last is
      required: the first two both pass unchanged against the **pre-edit** file, so on their own they
      establish nothing this slice did.
- [x] **SC4** — the handle table:
      `rg -n "nodeId → \{ contentType, isArchived, draftIssueId \}" skills/ptp-backlog/SKILL.md` → 1 hit,
      and `rg -n "itemId" skills/ptp-backlog/SKILL.md` → 0 hits.
- [x] **SC5** — degraded scope is conditional and the prohibition is intact:
      `rg -c "withholding does not" skills/ptp-backlog/SKILL.md` → at least 1, and
      `rg -c "never inferred from the result set" skills/ptp-backlog/SKILL.md` → at least 2; and the
      correction landed cleanly:
      `rg -ni "withheld on every invocation|correctable upward|may correct upward" skills/ptp-github-projects-gh/SKILL.md`
      → 0 hits, with that file's one archive-reachability binding line reading `true`.
- [x] **SC6** — the URL and the assumed-version wording:
      `rg -n "rendered from the payload" commands/backlog.md` → 1 hit, and
      `rg -n "the project README is not reachable" commands/backlog.md` → 0 hits.
- [x] **SC7** — the runner's refusal:
      `rg -n "conditional on what the preflight record establishes" skills/ptp-backlog-run/SKILL.md`
      → 1 hit.
- [x] **SC8** — `npx -y openspec validate 0047_06_backlog-gh-read-path --strict` → passes.
- [x] **SC9** — vocabulary and containment. Two commands, because one alternation can only confirm the
      names it carries and can never reveal a fifth:
      `rg -o "unparseable-file|unsupported-version|malformed-file|malformed-entry" skills/ptp-backlog/SKILL.md | sort -u`
      → exactly those four **present**; and the closure check on the `### Problem codes` table, which is
      where a fifth would have to be declared:
      `rg -c "^\| .[a-z-]+. \| (fatal|structural) \|" skills/ptp-backlog/SKILL.md` → exactly **4**. And
      `rg -n "mcp__" skills/ptp-backlog/SKILL.md commands/backlog.md skills/ptp-backlog-run/SKILL.md`
      → 0 hits. **This one depends on `0047_05` having applied first**, which the epic's story order
      mandates: `commands/backlog.md` carries two `mcp__` sentences today (`:64`, `:254`) and both are
      `0047_05`'s task 10 to rewrite. This slice removes neither and must not. Running `0047_06`
      standalone against an un-applied `0047_05` will fail this check for that reason alone.
      **Confirmed against this working tree:** `0047_05`'s edits are already present (uncommitted) —
      `skills/ptp-github-projects-gh/SKILL.md` exists, `skills/ptp-github-projects-mcp/SKILL.md` is
      deleted — so all three sub-checks return the required result.
- [x] **SC10** — scope: `git diff --name-only` lists exactly `skills/ptp-backlog/SKILL.md`,
      `commands/backlog.md`, `skills/ptp-backlog-run/SKILL.md`, and
      `skills/ptp-github-projects-gh/SKILL.md` (task 8's binding edit alone) — no
      `skills/ptp-github-projects-mcp/SKILL.md`, no write-path file, no `README.md`, no
      `openspec/specs/**`. The change folder does **not** appear and must not be expected to: this
      repository gitignores `/openspec/` (`.gitignore:24`).
      **Environment note:** this working tree carries several prior slices' (`0042`–`0047_05`) edits
      uncommitted, so the literal `git diff --name-only` against `HEAD` lists those files too (`README.md`,
      `skills/ptp-backlog-write/SKILL.md`, etc.) — expected, since the apply protocol for this run does
      not commit between slices and SC10 presumes a baseline where `0047_05` already landed. What this
      task actually verifies — the set of files **this session's** edits touched — is exactly the four
      named above: `skills/ptp-backlog/SKILL.md`, `commands/backlog.md`, `skills/ptp-backlog-run/SKILL.md`,
      and `skills/ptp-github-projects-gh/SKILL.md` (the single `## Archive reachability` section only).
      No `skills/ptp-github-projects-mcp/SKILL.md` edit, no write-path file, no `README.md`, no
      `openspec/specs/**` edit was made by this slice.
