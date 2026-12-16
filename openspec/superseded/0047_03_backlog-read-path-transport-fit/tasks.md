# Tasks — `0047_03_backlog-read-path-transport-fit`

Sequential. Each task is independently verifiable. This repo ships **prose contracts**, not code, so the
test cycle per task is a targeted `rg` assertion, plus
`npx -y openspec validate 0047_03_backlog-read-path-transport-fit --strict` at the end.

**Global constraints, binding on every task:**

- The authoritative decisions are `design.md` §§0–8. Where this file and `design.md` disagree,
  `design.md` wins; where `design.md` and the spec deltas under `specs/` disagree, the **deltas** win.
- **`design.md` §8 carries the exact replacement text for every edit below.** Transcribe it; do not
  paraphrase it and do not re-derive a decision it already made.
- **Exactly three files may be modified:** `skills/ptp-backlog/SKILL.md`, `commands/backlog.md`,
  `skills/ptp-backlog-run/SKILL.md`. Nothing else outside
  `openspec/changes/0047_03_backlog-read-path-transport-fit/`.
- **Do not touch `skills/ptp-github-projects-mcp/SKILL.md`.** Slice `0047_01` is concurrently rewriting
  it, and the `archiveReachable` determination rule already yields `false` on the live schema — this
  slice *applies* the rule (`design.md` §2), it does not amend it.
- **Do not touch any write-path artifact** — `skills/ptp-backlog-write/SKILL.md`,
  `commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog-continue.md`,
  `commands/backlog-run.md`. Every write is slice `0047_04`.
- **Do not touch `README.md`.** No board-setup or user-facing migration change is in this slice.
- **Do not hand-edit `openspec/specs/**`.** Main specs are synced from the delta by `/ptp:archive`.
- **Compose no `mcp__…` literal.** Bare method names (`get_project`, `list_project_fields`,
  `list_project_items`) and bare input names (`fields`, `field_names`, `per_page`, `after`, `query`) are
  fine; a namespace prefix is not.
- **Introduce no fifth problem code and no new verdict.** The vocabulary stays
  `unparseable-file`, `unsupported-version`, `malformed-file`, `malformed-entry`, plus the
  `unreachable-store` outcome that is not a code.
- **Never restate a contract in a consumer.** The read protocol, the mask, the handle table, the version
  gate, and degraded scope live in `skills/ptp-backlog/SKILL.md` **only**; `commands/backlog.md` cites
  and renders.
- **Do not commit.** No task ends in `git commit`.

---

## 1. `skills/ptp-backlog/SKILL.md` — the identity fail-closed rule

- [ ] In **§Schema (v1) → Entry object**, replace the two-line paragraph at line 113 that begins
      *"**`id`'s requirement is satisfied by construction:** the transport supplies a node id on every
      board item…"* with the replacement paragraph in **`design.md` §8.1** verbatim. It must state: the
      requirement is satisfied by the transport's item payload carrying a node id; a payload with no node
      id **or no numeric item id** is `unparseable-file`, **fatal**, naming the item by whichever
      identifier it does carry; and that falling back to the numeric handle would change what an entry's
      identity *is*.

**Verify:** `rg -n "satisfied by construction" skills/ptp-backlog/SKILL.md` returns **nothing**, and
`rg -n "unparseable-file" skills/ptp-backlog/SKILL.md` now shows a hit inside §*Entry object* in addition
to the existing hits in §*Problem codes*.

---

## 2. `skills/ptp-backlog/SKILL.md` — the body-unreachable subsection

- [ ] In **§The board mapping → The item body — prose, then a sentinel block**, insert a new
      `#### When the body itself is unreachable` subsection **after** the malformed-body table and its two
      governing reasons, and **immediately before** the existing `#### `unavailable` is not empty`
      heading. Transcribe **`design.md` §8.2** verbatim, including its four-row comparison table
      (slots masked / problem raised / scope / repair) and its three consumer bullets.
- [ ] Do **not** edit the existing `#### `unavailable` is not empty` subsection, the malformed-body
      table, or any of its rows.

**Verify:** `rg -n "^#### " skills/ptp-backlog/SKILL.md` shows
`When the body itself is unreachable` immediately above `` `unavailable` is not empty ``, and
`rg -n "description\`, \`changeEpics\`, \`attributionWarnings\`, \`runBaseline\`, and \`notes\`" skills/ptp-backlog/SKILL.md`
returns at least one hit.

---

## 3. `skills/ptp-backlog/SKILL.md` — the version gate's readme limb

- [ ] In **§Version marker and gate → The gate**, append the paragraph in **`design.md` §8.3** verbatim
      to the paragraph ending *"The view renders it honestly as `1 (assumed — no version marker on the
      board)`."* (line 517). It must state: the readme limb is **inert** where the transport returns no
      readme; every **refusing** direction survives via the short description; an unreachable readme is
      **not fatal**; the exact assumed-case wording; and that another description-like field is **not**
      a substitute source.
- [ ] Do **not** edit the four-row gate table and do **not** change the last row's verdict.

**Verify:** `rg -n "the project README is not reachable through the resolved transport" skills/ptp-backlog/SKILL.md`
returns one hit, and `rg -n "read as \`version: 1\`" skills/ptp-backlog/SKILL.md` still shows the gate
table's last row unchanged.

---

## 4. `skills/ptp-backlog/SKILL.md` — the READ protocol's board steps

- [ ] In **§Read protocol**, inside the fenced `READ:` block, replace the bodies of steps `2.`, `2b.`,
      and `3.` with the dispatch in **`design.md` §6.2** / **§8.4**. Keep the labels `2.`, `2b.`, `3.`
      exactly as they are, and leave steps `0.`, `1.`, `4.`, `5.`, and `6.` **byte-for-byte unchanged**.
      The new bodies must name: `get_project` for the title and short description (and that the URL and
      readme are not carried); `list_project_fields` **paged to exhaustion** with the five things it
      establishes and the three fatal `malformed-file` outcomes; and `list_project_items` passing
      `fields: [<the Status field id>]`, `per_page: 50`, and `after` = the previous page's
      `pageInfo.nextCursor`, with an unobtained page or an incomplete loop being `unreachable-store`.
- [ ] Immediately **below** the fence, add the *"Step 3 runs before step 2b, and the labels are
      deliberately not renumbered"* paragraph from **`design.md` §8.4** verbatim.
- [ ] Add, as a short subsection under §*Read protocol* after the existing *Three absolutes*, the
      **`fields`-not-`field_names`** rule from `design.md` §6.3 — both reasons, the second stated as: a
      name-based input that returns a structured error would turn a fatal `malformed-file` into a
      transport error, and a post-preflight transport error is the `unreachable-store` outcome.
- [ ] Do **not** edit **§Why the completeness verdict is step 0 and not part of the preflight**.

**Verify:**
`rg -n "list_project_fields|list_project_items|get_project|nextCursor|per_page" skills/ptp-backlog/SKILL.md`
shows all five; `rg -n "field_names" skills/ptp-backlog/SKILL.md` shows the prohibition rather than a
use; `rg -n "^  0\. CONFIGURATION COMPLETENESS FIRST" skills/ptp-backlog/SKILL.md` still matches;
`rg -n "mcp__" skills/ptp-backlog/SKILL.md` returns **nothing**.

---

## 5. `skills/ptp-backlog/SKILL.md` — the handle table's bindings

- [ ] In **§Read protocol → What a read returns**, replace the numbered item 2 at line 623–624 (the
      `nodeId → { itemId, contentType, isArchived }` line) with the expanded form in **`design.md` §8.5**.
- [ ] Append, after the paragraph beginning *"The table is keyed by the node id"*, the
      *"The two identifiers are not interchangeable"* paragraph from **`design.md` §8.5** verbatim. It
      must state: the node id is the **identity**, the numeric item id is the **address**, `itemId` is
      **required not decorative**, the table is a **required input to every write**, neither is ever
      substituted for the other, and a payload carrying neither is `unparseable-file`.
- [ ] Do **not** edit numbered items 1 and 3, nor the paragraph explaining why the option names are
      returned rather than re-fetched.

**Verify:** `rg -n "required input to every write" skills/ptp-backlog/SKILL.md` returns one hit, and
`rg -n "the \*\*\`Status\`\*\* field's option names" skills/ptp-backlog/SKILL.md` still matches item 3
unchanged.

---

## 6. `skills/ptp-backlog/SKILL.md` — degraded scope's permanence

- [ ] In **§Read protocol → Degraded scope — when archived items are unreachable**, append the paragraph
      in **`design.md` §8.6** verbatim after the existing paragraph beginning *"**How the read knows.**"*
      (line 669). It must state: `false` makes the state **permanent** so the ready set is withheld on
      **every** invocation and `/ptp:backlog-run` can never proceed; a general-purpose **filter** input is
      **not** an include-archived affordance; it may not be established by **trying** one; and the repair
      is a **transport property, not a contract edit**.
- [ ] Do **not** edit the paragraphs above it — *Exactly one thing is withheld*, *Everything else is still
      reported*, or *Deliberately not claimed*.

**Verify:** `rg -n "withheld on \*every\* invocation|not a contract edit" skills/ptp-backlog/SKILL.md`
returns hits, and
`rg -n "only \`true\` establishes full scope" skills/ptp-backlog/SKILL.md` still matches the untouched
consumer rule.

---

## 7. `commands/backlog.md` — the header's two renderings

- [ ] In **§The header's board identity and verdict line**, replace the sentence at lines 74–76 beginning
      *"The **project title** and the **URL** require a board call…"* with the expanded form in
      **`design.md` §8.7**. It must add: a value the **retrieved** payload does not carry renders
      `unavailable` too and the header says which; and the URL is **never composed** from owner, owner
      type and project number.
- [ ] In the same section's first bullet (line 58–59), replace the version sentence with the expanded form
      in **`design.md` §8.7**, adding the readme-unreachable assumed-case wording.
- [ ] Do **not** edit the preflight-verdict-line bullet or the owner/project-number provenance sentences.

**Verify:** `rg -n "never composed|is not reachable through the resolved transport" commands/backlog.md`
returns both, and `rg -n "compose no \`mcp__\` literal|Compose no \`mcp__\` literal" commands/backlog.md`
still matches the untouched containment rules.

---

## 8. `commands/backlog.md` — the mask's cause, the stale flag, and the recommendation

- [ ] Append to **§The attention section**, after its four-bullet MUST list, the *"The unavailable mask
      carries its cause"* paragraph from **`design.md` §8.8** verbatim.
- [ ] Append to **§The stale `in-progress` flag** the *"Where `runBaseline` is covered by the unavailable
      mask"* paragraph from **`design.md` §8.8** verbatim — staleness **undeterminable**, the flag
      **neither raised nor withheld as "not stale"**.
- [ ] Immediately below the six-row **§Output** table, add the *"Where `changeEpics` is covered by the
      unavailable mask"* paragraph from **`design.md` §8.8** verbatim, alongside the existing
      *"The Recommendation's `changeEpics` qualifier is on both limbs deliberately"* paragraph. Do not
      edit that existing paragraph or the table's row 6 cell.
- [ ] Do **not** edit the existing entries-table `unavailable` rule (*a count of zero would be the very
      assertion…*): it already says the right thing and now simply fires on every row.

**Verify:** `rg -n "undeterminable|could not be computed" commands/backlog.md` returns hits in both the
stale-flag and recommendation locations, and
`rg -n "never a count and never \`0\`" commands/backlog.md` still matches the untouched cell rule.

---

## 9. `commands/backlog.md` — the scope note's two new items

- [ ] In **§The scope note**, replace the degraded-scope bullet at line 90 with the two bullets in
      **`design.md` §8.9**: the degraded-scope bullet extended with the **standing** condition, the
      runner consequence, and what would lift it; plus a new **unreachable-body** bullet reported **once
      for the board** naming the five slots.
- [ ] In **§Under a fatal problem the output is shorter**, add the two new scope-note items to the
      existing enumeration of board-derived items that are **withheld, not emptied**, under the short
      output — the same treatment archived entries, ignored block keys, degraded scope, and the
      missing-status-option advisory already receive. Do not change the legacy-file line's survival rule.

**Verify:** `rg -n "on \*\*every\*\* invocation|unreachable-body|five entry slots" commands/backlog.md`
returns hits, and `rg -n "The legacy-file line survives the short output" commands/backlog.md` still
matches unchanged.

---

## 10. `skills/ptp-backlog-run/SKILL.md` — the refusal is the run's terminal state

- [ ] In **§Recomputation — before every iteration**, append to the paragraph at line 311 beginning
      *"**A withheld ready set is not an empty one.**"* the text in **`design.md` §8.10** verbatim. It
      must state: under a standing condition the refusal fires on the **first** recomputation and is the
      run's **terminal state**; the refusal says the ready set is withheld for the **whole invocation**
      and what would lift it; and it is **still not** the empty-recomputed-ready-set state and **still
      not** clean exhaustion.
- [ ] Do **not** edit §*Terminal states*, the five-rung classification, the four report buckets, or any
      write point.

**Verify:** `rg -n "first recomputation|whole invocation" skills/ptp-backlog-run/SKILL.md` returns hits,
and `rg -n "empty-recomputed-ready-set terminal state" skills/ptp-backlog-run/SKILL.md` still matches the
retained distinction.

---

## 11. Final verification — maps to `proposal.md > Success criteria`

- [ ] **SC 1 — the dispatch.** Run
      `rg -n "get_project|list_project_fields|list_project_items|nextCursor|per_page|paged to exhaustion" skills/ptp-backlog/SKILL.md`.
      Expect: all three methods, both pagination mechanics, and the not-renumbered note present.
- [ ] **SC 2 — the body mask.** Run
      `rg -n "When the body itself is unreachable" skills/ptp-backlog/SKILL.md` and confirm the section
      masks five named slots, raises no problem code, distinguishes its cause in a table, and states that
      a writer needing to preserve the body cannot proceed while the store is **not** writer-ineligible.
- [ ] **SC 3 — the handles and the identity rule.** Run
      `rg -n "required input to every write|unparseable-file" skills/ptp-backlog/SKILL.md`. Expect the
      handle paragraph and the §*Entry object* fail-closed rule, with no *satisfied by construction*
      survivor.
- [ ] **SC 4 — archive.** Run `rg -n "filter|by \*\*trying\*\*|transport property" skills/ptp-backlog/SKILL.md`
      and confirm the four claims of `design.md` §8.6 are all present.
- [ ] **SC 5 — the view.** Run
      `rg -n "never composed|undeterminable|could not be computed|unreachable-body" commands/backlog.md`.
      Expect a hit for each.
- [ ] **SC 6 — the runner.** Run `rg -n "first recomputation" skills/ptp-backlog-run/SKILL.md`. Expect one
      hit inside the withheld-ready-set paragraph.
- [ ] **SC 7 — validation.** Run
      `npx -y openspec validate 0047_03_backlog-read-path-transport-fit --strict`. Expect: passes with no
      errors.
- [ ] **SC 8 — containment and vocabulary.** Run
      `rg -n "mcp__" skills/ptp-backlog/SKILL.md commands/backlog.md skills/ptp-backlog-run/SKILL.md` —
      expect **no output**. Run
      `rg -n -o "unparseable-file|unsupported-version|malformed-file|malformed-entry|unreachable-store" skills/ptp-backlog/SKILL.md | sort -u`
      — expect exactly those five strings and no sixth code.
- [ ] **SC 9 — scope.** Run `git diff --name-only`. Expect exactly `skills/ptp-backlog/SKILL.md`,
      `commands/backlog.md`, `skills/ptp-backlog-run/SKILL.md`, and files under
      `openspec/changes/0047_03_backlog-read-path-transport-fit/` — **no**
      `skills/ptp-github-projects-mcp/SKILL.md`, no write-path file, no `README.md`, no
      `openspec/specs/**`.
