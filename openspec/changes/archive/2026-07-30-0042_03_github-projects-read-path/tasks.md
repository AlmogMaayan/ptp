# Tasks — 0042_03_github-projects-read-path

> **Execution note.** This repository's "code" is prose contracts — skills, command files, a README,
> and OpenSpec artifacts. Nothing executes, so there is no test suite and no TDD cycle to run. The
> verification discipline that replaces it is **§13**: `npx -y openspec validate --strict`, a fixed
> set of greps whose expected result is stated, and one manual trace of the read path over a sample
> board.
>
> **How verification maps to tasks.** Every task states its **file** and the **content it must
> produce**; acceptance is **grouped**, not per-task, and this is deliberate — a per-task acceptance
> check on a prose edit degenerates into "the paragraph is present". The grouping is:
> §2 → §2.6's grep; §3–§8 (the whole mapping, parser, marker, allocation, code and read-protocol
> contract) → §13.6's eight end-to-end read outcomes **plus §13.6b's eleven single-rule cases**, which
> together are the only checks that can show the prose is *correct* rather than merely present, plus
> §13.3's dependency-key grep. The split is deliberate and the claim is bounded: §13.6 covers the
> whole-view outcomes, and it does **not** on its own reach the field-name collision rule, the status
> alias table, the marker precedence and invalid-value rows, timestamp normalization, the block's
> canonical order, unknown-key preservation, `duplicate-id` tie-ordering, or the handle table — which
> is exactly why §13.6b exists rather than the mapping asserting a coverage §13.6 does not have;
> §9–§10 → §9.7, §10.3 and §13.5; §11 → §13.2 and §13.8; §12 → §13.1's strict validation and §1.4's
> byte-for-byte header check. §13.9 closes the loop against the success criteria. A task whose content
> is not exercised by any of those is under-verified and should be raised rather than ticked.

**Goal:** Make a GitHub Projects v2 board the one and only epic backlog store, read side first, so
`/ptp:backlog` renders a real board while every writer still refuses.

**Global constraints** — these apply to every task and are not repeated:

- **No write of any kind.** No board mutation, no item creation, no field update, no body write, no
  `Status`-option creation, no custom-field creation, no project creation, no version-marker write.
- **No fallback.** Nothing may read or write `openspec/backlog.json`, and no failure path may fall
  back to a local file.
- **Never delete a user's data.** An `openspec/backlog.json` present in a host repository is left
  exactly as found.
- **Names are cited, never restated.** The config keys, the tool namespace, the preflight and its
  verdict record belong to `0042_02`; the entry model's reduction to ten fields and the five problem
  codes belong to `0042_01`. Cite them; do not redefine them.
- **The `BK-NNNN` id format, the ready set, the status enum, and writer eligibility are unchanged.**

---

## 1. Preconditions and cross-slice checks

- [x] 1.1 Confirm `0042_01_drop-dependency-graph` has landed: `openspec/specs/backlog/spec.md` no
      longer mentions `dependsOn`, `dependencyEvidence`, `dependencyRejected`, `unknown-id`,
      `self-edge`, `cycle`, or `depends-and-rejected`, and the ready set reads *the `pending` entries
      in ascending numeric `BK-NNNN` order*. If any of it differs from `brainstorm.md` assumption 1,
      rebase this change's spec deltas and skill text onto what actually landed — do **not** re-decide
      the design.
- [x] 1.2 Confirm `0042_02_github-projects-config-preflight` has landed and record, in one note in
      this change folder's `design.md` (§8 sibling table), the **actual** names of: the skill that owns
      the preflight, the preflight record's fields, the verdicts that admit a read, and the config
      keys that resolve the board coordinates. Use the landed names everywhere below. **Three facts
      already checked against its in-flight artifacts and baked into this plan — re-verify, do not
      re-decide:** (a) `0042_02` installs **no** writer refusal and **no** header verdict line (it is
      inert by its own requirement and assigns both to its consumer slices), so **this** slice installs
      them (§10, §9.1); (b) its preflight record publishes **no** archive-reachability fact (§1.3);
      (c) two of its requirements assert an inertness this slice ends (§12.5). If any of the three
      landed differently, narrow this slice's work accordingly rather than duplicating what landed.
- [x] 1.3 Re-verify that `0042_02`'s preflight record publishes **no** archive-reachability capability
      fact — its record requirement fixes the field set at six (server name, namespace, verdict,
      present tools, missing tools, likely cause) and defines no "value not produced" state. Given
      that, §8.4's conservative degrade is the **standing** path on every read, not a contingency:
      the ready set is always withheld and the next id always renders `unavailable`. File the
      **non-blocking** note against `0042_02` (publish the fact) and confirm the read never infers
      archive reachability from the result set. If the fact *has* since been published, read it and
      degrade only when it says archived items are unreachable.
- [x] 1.4 Re-read `openspec/specs/backlog/spec.md`, `openspec/specs/config/spec.md`, and
      `openspec/specs/github-projects-mcp/spec.md` immediately before writing the deltas in §12. Every
      REMOVED requirement header must match the spec's current header **byte for byte**, or archiving
      silently no-ops. The last two are published **by `0042_02`**, so if it has not archived yet, take
      the headers from its delta and re-check them once it has — and never archive this slice before
      `0042_02`, or both retirements silently no-op and `0042_02` then re-publishes its inertness
      claims on top of a shipped read path.

## 2. `ptp-backlog` — delete the file contract

All edits in this section are to `skills/ptp-backlog/SKILL.md`.

- [x] 2.1 Replace the **`## The file`** section with **`## The store`**: the backlog is a GitHub
      Projects v2 board, resolved through `0042_02`'s configuration and preflight, one board per
      repository. State plainly that there is no local backlog file, no second store, and no fallback.
- [x] 2.2 Delete the `openspec/backlog.json` location rule, the "plain data file, not an OpenSpec
      artifact" paragraph, the `.gitignore`/`.gitattributes` neutrality paragraph, and the
      "version control is not a recovery mechanism" sentence. Carry **one** consequence forward into
      `## The store`, reworded for a board: the board is not assumed to be backed up by anything, so
      no rule may rely on recovering a lost write.
- [x] 2.3 Delete the whole **`## IO protocol`** section — the READ/WRITE pseudocode, on-demand
      creation, "an unparseable file is never overwritten", "no read ever creates the file", and the
      *No locking, no blind writes* subsection. Replace it with a **read-only** protocol (§8.1);
      the write protocol is `0042_04`'s and is deliberately absent, not stubbed.
- [x] 2.4 Delete the **canonical write** subsection's file-shaped rules (two-space indent, single
      trailing newline, LF, UTF-8-without-BOM, `epics` sorted on write). Keep exactly two things,
      moved into the mapping sections: the **ascending-numeric-id order** of the produced entries
      (§3.5), and the **`updatedAt` bumped only on entries the operation changed** rule, restated in
      §5.3 as a board-stamp fact.
- [x] 2.5 Update the skill's YAML `description` frontmatter: it currently opens "Own the epic backlog
      file contract — the location of openspec/backlog.json, its v1 schema and version gate, the
      tolerant-read / canonical-write serialization … the whole-file read-modify-write IO protocol
      including on-demand creation". Rewrite that clause to name the board store, the field mapping,
      the version marker, the read protocol, and the allocation precondition. Leave the transition
      table, detection-free, and recovery clauses as `0042_01`/`0042_04` leave them.
- [x] 2.6 Acceptance: `grep -n "backlog\.json" skills/ptp-backlog/SKILL.md` returns **only** the
      legacy-notice sentence added in §9.4 (or nothing, if that sentence lives only in
      `commands/backlog.md`).

## 3. `ptp-backlog` — membership and the field mapping

- [x] 3.1 Add **`### Membership`**: an item is a backlog **entry** if and only if its `Backlog ID`
      field carries a **non-empty value after trimming** surrounding whitespace, and membership is
      decided **before** any required-field check. State all three consequences: an item with no id
      (or a whitespace-only one) is an **unmanaged item** — not an entry, excluded from the entries,
      excluded from allocation, **reported** by the view, and **not a defect**; an item with an id is
      an entry whatever its content type (draft issue, issue, pull request) and whether or not it is
      archived; an id that is non-empty-after-trimming but not a well-formed `BK-NNNN` is a
      `malformed-entry` on `id`. Include the reason the trim is part of the test: otherwise a typed
      space produces a `malformed-entry` on `id`, which under writer eligibility locks every writer
      out of the whole board.
- [x] 3.2 Add the **field-name matching rule**: case-insensitive, surrounding whitespace trimmed,
      nothing further inferred — a differently-named field is a *missing* field. Add the
      **normalized-name collision** rule: two board fields normalizing to the same required carrier
      name is `malformed-file` (**fatal**), naming both colliding field names, never resolved by
      picking one.
- [x] 3.3 Add the **carrier table** — ten entry field slots, six carriers:

      | # | Field | Required on read | Carrier |
      |---|---|---|---|
      | 1 | `id` | yes | the `Backlog ID` TEXT custom field (its presence is what makes the item an entry) |
      | 2 | `title` | yes | the item content's title |
      | 3 | `description` | no | the item body, everything before the `begin` sentinel |
      | 4 | `status` | yes | the board's `Status` SINGLE_SELECT, through §4.1's option table |
      | 5 | `changeEpics` | no | block key `changeEpics` |
      | 6 | `attributionWarnings` | no | block key `attributionWarnings` |
      | 7 | `runBaseline` | no | block key `runBaseline` |
      | 8 | `createdAt` | no | the board item's own `createdAt`, normalized |
      | 9 | `updatedAt` | no | the board item's own `updatedAt`, normalized |
      | 10 | `notes` | no | block key `notes` |

- [x] 3.4 State the **required-vs-optional rule** immediately under the table: **exactly two** custom
      fields must pre-exist — `Backlog ID` (TEXT) and `Status` (SINGLE_SELECT). Word it as a **floor,
      never a cap**: any number of further custom fields may be present, and their presence neither
      makes the board unusable nor raises a problem (§4.6 scope 2). A **required** carrier
      that is missing, **or present with the wrong type**, is `malformed-file` and **fatal**, because
      no item on that board can yield a required field and guessing a value out of a differently-typed
      field would be the coercion this contract forbids. A missing **optional** carrier is **not a
      defect**: the tolerant read supplies the schema's empty value **in memory only**.
- [x] 3.5 Add the **document top level**: `version` from §5.1's marker; `epics` = the board's entries
      sorted **ascending numeric id**, never board or column order. State the tie-break the file could
      not need: two entries sharing an id (a `duplicate-id` board, which still renders) are ordered
      between themselves by their **board item node ids**, ascending by Unicode code point.
- [x] 3.6 State that a **board with both required fields and zero items carrying a `Backlog ID`** is a
      successfully-read, genuinely **empty** backlog — not a defect, not an error — and that this is
      the *only* state that may render as "no entries yet".

## 4. `ptp-backlog` — status options and the item body

- [x] 4.1 Add the **`status` option table**, matched on the selected option's name,
      case-insensitively and whitespace-trimmed: `pending` ← `pending`, `Todo`; `in-progress` ←
      `in-progress`, `In Progress`; `done` ← `done`, `Done`; `blocked` ← `blocked`, `Blocked`;
      `cancelled` ← `cancelled`, `Cancelled`, `Canceled`. Then the three failure shapes, each in its
      own place: an option name **outside** the table is `malformed-entry` on `status`, **never
      coerced** to a nearby value; **no `Status` value set** on the item is `malformed-entry` on
      `status`, because `status` is required-on-read and is never invented; the board **having no
      `Status` field, or one that is not a SINGLE_SELECT**, is `malformed-file` and fatal (§3.4). Add
      the fourth row explicitly as a **non**-defect: the board's `Status` field lacking an option for
      some enum value is not a read defect at all — no item can carry an option that does not exist —
      and becomes `0042_04`'s problem when it needs to write that value.
- [x] 4.2 Add **`### The item body`**: prose then an optional sentinel-fenced JSON block, with the
      worked example (`<!-- ptp-backlog:begin -->`, a ```` ```json ```` fence, `<!-- ptp-backlog:end -->`).
      State that `description` is the body **before** the `begin` sentinel with trailing blank lines
      trimmed; that a body with **no** sentinel is entirely `description` under the same trim; that
      only the **first** sentinel pair is the block; and that text **after** the `end` sentinel is
      **preserved verbatim** and is **not** part of `description`.
- [x] 4.3 Add the **region grammar**: exactly **one** fenced code block is accepted inside the region;
      its language tag must be `json` or empty; prose around the fence inside the region is **allowed**,
      is **not** part of `description`, and is preserved verbatim for a future writer.
- [x] 4.4 Add the **malformed-body table** — one row per shape, each stating `description`, the
      block-carried fields, the problem, and what is preserved:

      | Body shape | `description` | Block fields | Problem |
      |---|---|---|---|
      | no `begin` sentinel anywhere | the whole body | their **empty values** | none |
      | `begin` … `end`, fence holds a JSON object | text before `begin` | read from the object | none |
      | `begin` with no matching `end` | text before `begin` | **unavailable** | `malformed-entry` on `description` |
      | an `end` with no preceding `begin` | the whole body, `end` line included | their **empty values** | **none** — a stray line announces nothing |
      | region holds **no** fence, or its only fence carries a tag other than `json`/empty | text before `begin` | **unavailable** | `malformed-entry` on `description` |
      | region holds **two or more** fences | text before `begin` | **unavailable** | `malformed-entry` on `description` — never "take the first" |
      | fence contents not valid JSON | text before `begin` | **unavailable** | `malformed-entry` on `description` |
      | valid JSON that is **not an object** | text before `begin` | **unavailable** | `malformed-entry` on `description` |
      | object with a **duplicate member name**, top level or inside a `changeEpics` element | text before `begin` | **unavailable** | `malformed-entry` on `description` — never "last member wins" |

      In **every** unavailable row the region is preserved **byte-for-byte**. State the two governing
      reasons: the `description` field carries the problem because the body is the offending carrier,
      so one broken body yields **one** problem; and a body that announces metadata and fails to
      deliver it is a **defect, never a default**.
- [x] 4.5 Add the **unavailable-not-empty** rule with its reason: defaulting the four block fields
      would make an entry *assert* that it holds no undispositioned `attributionWarnings` prefix and
      links to no change epic — claims a card whose block failed to parse does not support, and
      exactly what the attention section exists to prevent. State that `unavailable` is a **rendering**
      state carried out of the read as a **mask naming the affected entries and fields**, never a
      substituted value in the document, and that nothing the validator computes reads one of the four.
- [x] 4.6 Add **unknown-key preservation in two scopes**: (1) inside the block — at its top level and
      inside a `changeEpics` element — an unrecognized key survives with its name and its complete
      nested value, is **not** a validation problem, and is **reported as ignored** by the view;
      (2) board custom fields the mapping does not recognize (`Priority`, `Iteration`, `Assignees`, a
      team's own field) are preserved **by construction** — never read, never written, never removed.
      State that the block's recognized keys are exactly **four**, so a hand-written `dependsOn`,
      `dependencyEvidence`, `dependencyRejected`, `createdAt`, or `updatedAt` key is an unrecognized
      key: retained, reported, and read into nothing.
- [x] 4.7 Add the block's **canonical form** — *defined here, performed by `0042_04`*: the four
      recognized keys in the entry model's order (`changeEpics`, `attributionWarnings`, `runBaseline`,
      `notes`), then unrecognized keys ascending lexicographically by key name; inside a `changeEpics`
      element, `id` then `attribution` then its unrecognized keys under the same order; `changeEpics`
      elements keep their **array order as read**; inside an **unknown** value the structure is emitted
      exactly as read and never re-sorted. State the one condition that is easy to get wrong: the
      sentinel pair is written when at least one block-carried field is non-empty, **or** an unknown key
      exists, **or** the region has preserved text bound to it — because post-`end` text and in-region
      prose are anchored by the sentinels and by nothing else, so dropping the pair would silently turn
      a user's trailing note into `description` on the very next read.

## 5. `ptp-backlog` — version marker, timestamps

- [x] 5.1 Add the **version marker**, in two deliberately separate steps. A **candidate** is any line
      matching `^\s*ptp-backlog-version:` — the key present, whatever follows. The **value** is what
      follows the colon, trimmed. State why they are separate: one regex requiring a value would let
      `ptp-backlog-version:` with nothing after it fall through to "absent" and read as v1 — a silent
      coercion. **Precedence:** the first candidate in the project's `shortDescription` wins; its
      `readme` is consulted **only** when `shortDescription` carries no candidate at all, so a
      malformed candidate is never silently superseded.
- [x] 5.2 Add the **gate**: `1` → read normally; an integer > 1 → refuse, `unsupported-version`,
      naming found and supported; present but non-integer, empty, or < 1 → refuse, `malformed-file`;
      **no candidate anywhere** → **read as version 1**, synthesized in memory. Write the divergence
      justification into the skill itself so a later maintainer does not "fix" it: on a board the
      marker is a convention on a human-edited description string rather than a document key a writer
      controls, so its absence cannot distinguish "written by ptp" from "a board a human made", `1`
      is the only version that exists, and treating it as fatal would make every pre-existing board
      unviewable. The header renders it as `1 (assumed — no version marker on the board)`.
- [x] 5.3 Add **timestamp reconciliation**: `createdAt` / `updatedAt` come from the **board item's own
      stamps**, normalized to an ISO-8601 **UTC** instant (any offset converted); a stamp that will not
      normalize is `malformed-entry` on that field and is **never coerced**; an omitted stamp reads
      `null`, its empty value, and is **not** a defect. Both are **board-maintained**: ptp sends no
      value for either, so a future writer's in-memory bump is not persisted and a caller must not read
      a post-write in-memory `updatedAt` as the stored value. A human's UI edit moving a stamp is a
      third party touching the store, and the read reports it as exactly that.
- [x] 5.4 State why the churn is harmless where it matters: no ordering or computation reads a
      timestamp — the ready set reads `status`, the canonical order reads `id`, the problem sort key
      reads id / field / value — so a card touched in the UI changes what the view *displays* and
      nothing about what it *computes*.

## 6. `ptp-backlog` — allocation over board items

> **"Complete" means pagination-complete.** Every page retrieved, the cursor exhausted, no page
> erroring. A fetch failing *that* test is `unreachable-store`. A pagination-complete fetch whose
> **archive coverage is unestablished** is **not** an incomplete fetch — it is §8.4's degraded scope,
> which withholds allocation without claiming the board was not obtained. Keep the two apart or the
> rules collide over an archive-limited board.

- [x] 6.1 Replace the file-derived allocation input with the board-derived one, keeping the formula,
      the zero-padding, the every-status-counted rule, and the no-persisted-counter posture **verbatim**:

      ```
      PREPARE-FOR-ALLOCATE(board):
        1. Require a COMPLETE item fetch — every page retrieved, the cursor exhausted.
           Incomplete → the `unreachable-store` outcome. NO id is allocated.
        2. entries := items carrying a non-empty trimmed `Backlog ID`
                      -- archived items INCLUDED, unmanaged items EXCLUDED
        3. If any entry's id is malformed, or two entries share an id
             → writer-ineligible. NO allocation.
        4. Allocate max(numeric part) + 1 over that set.
      ```

- [x] 6.2 State the four properties, each of which is a way to get this wrong: step 1 is fatal rather
      than a warning because `max+1` over a partially-fetched board **silently reuses a live id**;
      **archived items count** (excluding them would reallocate their ids, and this mirrors the rule
      that `done` entries keep counting forever); **unmanaged items contribute nothing**, having no id
      to contribute; and allocation is **never derived from the item count**, because deleting a card
      would then collide immediately.
- [x] 6.3 Carry the accepted limitation forward, worse on a board than in a file: deleting a card is
      one click and leaves no trace, so hand-deleting the highest-numbered entry makes the next
      allocation reuse its number — accepted for the same reason v1 accepted it (a persisted counter
      reintroduces exactly the persisted state this rule avoids), and mitigated by `done`, `cancelled`
      and archived cards all continuing to count.

## 7. `ptp-backlog` — the problem codes over board-shaped defects

- [x] 7.1 Leave the code **names, classes, emission order, sort key, and writer eligibility** exactly
      as `0042_01` leaves them. Add **no sixth code**. Record in the skill why the two file-shaped
      spellings (`unparseable-file`, `malformed-file`) are kept: they are a fixed shared vocabulary
      reused verbatim by four commands, the identifiers are opaque, and report prose is free to say
      "board".
- [x] 7.2 Rewrite the **Condition** cells over board-shaped defects:
      `unparseable-file` — the board **was obtained** and its content could not be turned into the
      in-memory document (a field response of an unexpected shape, an item payload not interpretable
      at all); it is **not** the code for failing to *reach* the board;
      `unsupported-version` — §5.2's marker gate;
      `malformed-file` — a **required carrier missing** (`Backlog ID`, `Status`), a required carrier
      of the **wrong type**, a **normalized-name collision** on a required carrier, or a **present**
      version marker that is non-integer, empty, or < 1;
      `duplicate-id` — unchanged, a pure function of the produced document;
      `malformed-entry` — everything the entry model already lists, **plus** a `Backlog ID` that is
      present-and-non-empty-trimmed but malformed, a `Status` that is unset or outside §4.1's table, a
      **sentinel block that does not parse** (§4.4), and a board timestamp that will not normalize.
- [x] 7.3 Add the **`unreachable-store` outcome**, and be explicit that it is **not** a problem code,
      not a sixth member of the vocabulary, and never emitted as a problem row. Its conditions, once
      the preflight has already admitted the read: the resolved tool call failed; the project does not
      exist or is not visible; authentication or authorization failed; **the paged fetch did not
      complete**. It carries the **tool name and the transport error** in place of a parser message,
      and it is **distinct from "no entries yet"** at the level of the value returned, not merely in
      wording. It is **fatal-equivalent**: nothing is computed, no entries, no ready set, no id
      allocated, and the view renders the short fatal form.
- [x] 7.4 Add the **honest-failure rule** as a hard rule of the skill: an unreadable board may
      **never** render as "no entries yet". Name the three **read** exits and their **two** rendering
      shapes — §8.0's incomplete-configuration refusal is not one of them, being issued before a read is
      attempted —
      failed preflight → the full STOP message in `0042_02`'s specified shape (its seven labels in
      order), rendered by **this** slice since `0042_02` installs no rendering, **alongside** the
      header verdict line;
      post-preflight failure to obtain → the short fatal form naming `unreachable-store`;
      obtained-but-uninterpretable → the **same** short fatal form naming an `unparseable-file` row.
      Write "alongside, never instead of" explicitly; substituting one for the other is the error.
- [x] 7.5 Add the **problem-emission index substitute**: the sort key's first component falls back to
      ascending entry *index* when an id is unusable, and a board has no array index — the replacement
      is the **board item's node id**, ascending by Unicode code point of its canonical JSON
      serialization. Everything else about the key is unchanged.
- [x] 7.6 Narrow the purity claim honestly: the file contract guaranteed determinism "for any given
      saved file"; a board is not a snapshot and the read is not transactional, so the guarantee is
      that **the validator, the entry order, the ready set, and the problem list are pure functions of
      the produced document** — not of the board over time.

## 8. `ptp-backlog` — the read protocol and degraded scope

- [x] 8.0 Make the **configuration-completeness verdict the first step of the read**, ahead of the
      preflight and ahead of every board call: resolve `backlog.*` through `0042_02`'s resolver, and on
      an **incomplete** verdict refuse non-silently naming the missing required keys, calling no
      Projects tool. Do **not** fold this into the preflight — `0042_02` states outright that a `ready`
      verdict means the tools are callable and says nothing about whether a board was named. Without
      this step an unset `projectOwner` / `projectNumber` reaches the transport and surfaces as a
      project-not-found `unreachable-store`: a transport error standing in for a one-line config fix.
- [x] 8.1 Add **`## Read protocol`** in place of the deleted IO protocol: after §8.0's completeness
      gate, run `0042_02`'s preflight;
      on a verdict that does not admit the read, terminate through `0042_02`'s STOP (cited, never
      restated); otherwise fetch **every** item page to cursor exhaustion, apply membership (§3.1),
      map carriers (§3.3–§4.6), apply the version gate (§5.2), validate (§7), and return. State the
      three absolutes: the read **creates nothing** — no project, no custom field, no `Status` option,
      no item, no version marker; the read **writes nothing**; and a missing required field is
      **reported, never created**, the board analog of "no read ever creates the file".
- [x] 8.2 State what a read returns, in two deliberately separate parts: (1) the **document**
      `{ version, epics }` plus the ordered problem list and the unavailable-mask; (2) a **handle
      table keyed by the board item's node id** — `nodeId → { itemId, backlogId, contentType,
      isArchived }`, where `backlogId` is the **raw** value as read (possibly malformed, possibly
      shared with another row). Keep the handles **outside** the entry objects.
- [x] 8.3 State why the node id is the key rather than `BK-NNNN`, naming both cases: a **duplicated**
      valid id is a supported structural read, so a `BK-NNNN`-keyed table would silently lose one
      item's handle; and a **malformed** id is still an entry, so it has no well-formed key at all,
      while §7.5 needs exactly that entry's node id. The `BK-NNNN` → handle lookup `0042_04` needs is a
      **derived** view, well-defined exactly when the store is writer-eligible — which is exactly when
      a write may proceed at all.
- [x] 8.4 Add **degraded scope**: when the resolved namespace can enumerate items but **cannot return
      archived ones**, that is a transport capability limit, **not** a document defect — it raises no
      problem code and the read proceeds. It withholds exactly two things and says why: **allocation
      is `unavailable`** (an unreachable archived tier *is* a partial id space, so the same rule as an
      incomplete fetch applies without calling it a defect), and **the ready set is withheld**, because
      an incomplete `pending` set can put the wrong entry at its **head**, which is what a runner
      consumes. Everything else is still reported, each surviving code being one that a subset can only
      ever *miss*, never manufacture. State the one accepted false negative: an archived entry sharing
      an id with a visible one yields no `duplicate-id` under degraded scope — harmless, because the
      allocation is already unavailable, so nothing may derive an id from the incomplete judgement. Do
      **not** write that degraded scope makes the store *writer-ineligible* — it raises no problem code,
      and the inherited eligibility rule refuses only past a fatal problem, a `duplicate-id`, or a
      `malformed-entry` on an `id`. Whether a write needing no new id may proceed is `0042_04`'s to
      decide (design §7.3), and this slice states it as open rather than settling a write question.
- [x] 8.5 State that archive reachability is read from `0042_02`'s preflight record and is **never
      inferred from the result set** — a complete fetch of a board with no archived cards returns
      exactly what an archive-limited transport returns, so "zero archived items came back" establishes
      nothing. When the fact is unavailable, the read degrades rather than claiming a scope it cannot
      establish (§1.3).

## 9. `commands/backlog.md` — wire the view

- [x] 9.1 Rewrite the **header** row of the output table: the resolved **board** (owner, project
      number, project title, URL), the version per §5.2, and the entry count — **alongside**, not
      instead of, a **preflight verdict line**. `0042_02` installs no rendering, so **install that
      verdict line here**, taking the verdict and the namespace from the preflight record and
      composing no `mcp__` literal. Under a fatal problem or the `unreachable-store`
      outcome, the board identity is **always** shown and every uncomputable value (`version`, the
      entry count) renders as `unavailable` rather than guessed.
- [x] 9.2 Add a **scope note** section listing, when non-empty: **unmanaged items** (count and titles)
      with the statement that they are not a defect; entries that are **board-archived**; **block keys
      ignored** (`createdAt` / `updatedAt` and any `dependsOn` / `dependencyEvidence` /
      `dependencyRejected` found in a block); the **degraded-scope** state and what it withholds; and
      §9.4's legacy-file line.
- [x] 9.3 Rewrite the **empty state**: "no entries yet" names the **board** and how entries are added,
      and **never** names `openspec/backlog.json`. Add the hard rule that this wording is reachable
      **only** from a successfully-read board (§3.6) — never from a failed preflight, never from
      `unreachable-store`, never from `unparseable-file`.
- [x] 9.4 Add the **legacy-file notice**: a **presence check only** on `openspec/backlog.json` — does
      the path exist. When it does, emit **one** scope-note line saying the file is legacy, is no
      longer read, has **not** been migrated, and that its entries must be re-created on the board.
      State the bounds in the command file so it cannot grow back into a store: **zero bytes are
      read**, there is no parse, no entry count, no schema, no version gate, no validation problem, no
      effect on any computation, and no blocking.
- [x] 9.5 Verify — and leave **unchanged** — the six output sections and the short fatal rendering; the
      attention section with its three-way `attribution` distinction; the ready-set suppression rule;
      the conditional stale-`in-progress` wording; no branch guard; no `ptp-run-at-model`; no argument;
      no reconciliation affordance; strict read-only.
- [x] 9.6 Add the **failed-preflight rendering**: the full STOP block **alongside** the header verdict
      line, distinct from the post-preflight `unreachable-store` exit which renders the short fatal
      form. Three read exits, two shapes (§7.4) — plus §8.0's pre-read configuration refusal, which is
      neither.
- [x] 9.7 Verify `commands/backlog.md` still restates **none** of the skill's contract — no field list,
      no problem-code table, no id rule, no ready-set rule, no mapping table.

## 10. Writers refuse — install the refusal here

> `0042_02` installs **no** refusal: it is inert by its own requirement (*"no `/ptp:backlog*` command
> file and no backlog skill SHALL be modified"*) and its proposal hands the refusal to its consumer
> slices. This slice is the first consumer and the one that removes the file store, so it installs the
> refusal rather than verifying one that does not exist.

- [x] 10.1 Read `commands/backlog-add.md`, `backlog-edit.md`, `backlog-run.md`, and
      `backlog-continue.md` and record, per file, whether a refusal is already present. Expected under
      the landed `0042_02`: **none is**.
- [x] 10.2 **Install** the refusal in each of the four, as an up-front preamble ahead of every other
      step: refuse non-silently, name the **unshipped board write path** as the reason, and state that
      no local backlog file is read, created, or written as a fallback. Use **one** shared wording
      across the four so a later edit is one edit. Guard it on the **write path alone** being
      unshipped — never on the read and write paths both being absent, which this slice falsifies the
      moment it lands. If a refusal already exists in a file, amend that one; do **not** add a second.
- [x] 10.3 Acceptance: each of the four command files carries exactly **one** refusal preamble, none
      of them mentions the read path as a reason, and none names a local-file fallback as available.
- [x] 10.4 In those four command files and in `skills/ptp-backlog-run/SKILL.md` /
      `skills/ptp-backlog-continue/SKILL.md`, make the **minimal** wording change that removes every
      surviving claim that a local backlog **file** is read, created, or written. Do not restructure
      them — the writers and the runner are `0042_04`'s. Where a published requirement in
      `openspec/specs/backlog-run/spec.md` or `openspec/specs/backlog-continue/spec.md` still names the
      file, record it as a cross-slice note for `0042_04` rather than emitting a delta on a capability
      this slice does not own.

## 11. Docs

- [x] 11.1 `README.md` — update the `/ptp:backlog` catalog entry and the Quick-reference card so
      neither names `openspec/backlog.json`; name the board store instead.
- [x] 11.2 `README.md` — add the **migration note** to the version-history entry for this release: the
      backlog now lives on a GitHub Projects board; any existing `openspec/backlog.json` is no longer
      read, is left on disk untouched, and is **not** migrated; its entries must be re-created on the
      board.
- [x] 11.3 `README.md` — state the **one-time board setup**: create two custom fields, `Backlog ID`
      (text) and `Status` (single-select) with options covering the five status values.
- [x] 11.4 Retire `0042_02`'s **"not yet consumed"** statements now that this slice consumes the
      contract, in the three places it required them: the GitHub Projects transport skill (the reader's
      point of definition), the `/ptp:config` `backlog.*` value-selection subsection (the writer's
      point of use), and the `README.md` Configuration subsection (the user's point of discovery).
      Replace each with what is true — the keys now resolve the board `/ptp:backlog` reads, and the
      write path is still unshipped. Minimal wording only; change no key, no default and no validity
      rule.

## 12. Spec deltas

- [x] 12.1 `specs/backlog/spec.md` — **REMOVED**, each header copied byte-for-byte from the current
      spec (§1.4): *A single canonical skill owns the backlog file contract*; *The backlog file has a
      versioned v1 schema*; *Reading is tolerant and writing is canonical*; *The schema version gate
      refuses in both directions*; *Whole-file read-modify-write IO with on-demand creation and no
      repair-by-rewrite*; *Backlog ids are backlog-native, file-derived, and outside the selector
      grammar*; *Validation reports a fixed problem vocabulary and never repairs*; *`/ptp:backlog`
      renders a read-only view of the backlog*; *The ready set and its deterministic order are defined
      once*; *This change ships the backlog contract without a writer*. Each carries a one-line reason.
      The ready-set requirement is removed for **one** clause only — its determinism claim is stated
      over a "saved file" and contradicts §7.6's narrowed purity claim; every other clause is carried
      forward verbatim.
- [x] 12.2 `specs/backlog/spec.md` — **ADDED**, the store-agnostic replacements, each under a new name
      so no REMOVED header is reused: skill ownership of the board contract; the entry model and its
      tolerant read; board-derived ids outside the selector grammar; the fixed problem vocabulary with
      its classes, order and writer eligibility; the ready set with determinism narrowed to the
      produced document; and `/ptp:backlog`'s read-only view of the board. Three clauses `0042_01`
      relies on MUST survive into the replacements verbatim, since dropping one silently un-does a
      deletion `0042_01` made: `dependsOn` / `dependencyEvidence` / `dependencyRejected` are not
      recognized fields; the four graph codes do not exist; the entries table carries no `dependsOn`
      and no unsatisfied-blockers cell (with its scenario); and the naming of **the writer-eligible
      structural defect**, which `0042_01`'s surviving `/ptp:backlog-add` and `/ptp:backlog-edit`
      requirements reference by that exact phrase.
- [x] 12.3 `specs/backlog-github-projects/spec.md` — **ADDED**, the board contract: membership; the two
      required custom fields and the required-vs-optional rule; the carrier mapping; the item body and
      its malformed boundaries; the status option table; the version marker and its gate; timestamps;
      allocation and its complete-fetch precondition; board-shaped conditions for the five codes; the
      `unreachable-store` outcome and the honest-failure rule; preservation and the read's returned
      handles; the board-shaped rendering of `/ptp:backlog`; degraded scope; and every writer's
      refusal.
- [x] 12.4 `specs/config/spec.md` and `specs/github-projects-mcp/spec.md` — **REMOVED + ADDED**, one
      requirement each, retiring `0042_02`'s inertness claims that this slice falsifies as their first
      consumer: `config`'s *backlog.\* completeness is a verdict, and the keys are resolve-only* (which
      asserts no consumer reads a resolved value and that the epic backlog remains the local file) and
      `github-projects-mcp`'s *The transport contract is defined but consumed by nothing in this
      change*. Each replacement carries every surviving clause forward — the completeness rule, its two
      prohibitions, the never-silently-proceed absolute, the namespace-from-the-record rule, the
      per-verdict stop scoping. **Change nothing else in either capability**: no config key, no
      namespace rule, no tool name, no verdict, no STOP message. Both are REMOVED + ADDED rather than
      MODIFIED because each requirement's *title* names the property that is now wrong.
- [x] 12.5 `specs/github-projects-mcp/spec.md` — one **MODIFIED** alongside the REMOVED + ADDED above:
      *A single canonical skill owns the GitHub Projects MCP transport contract*, whose clause "the
      backlog schema, IO protocol, id allocation, validation vocabulary, status transition table, and
      ready-set definition SHALL remain exactly as defined" reads literally as a standing freeze on the
      contract this slice replaces. Narrow it to its intent — the **transport skill** states none of
      those rules — and state that a slice owning `ptp-backlog` may replace them without violating it.
      MODIFIED, not REMOVED + ADDED, because the title is correct and only the body is wrong. Also
      correct its pattern list, which still calls `ptp-backlog` "the backlog file".
- [x] 12.6 Record as cross-slice notes for `0042_04`, rather than editing them here (design §5.3, §7.10,
      §7.11): the two `backlog` requirements that keep file-flavored prose without contradicting
      anything (*The view withholds the ready set…* — "an otherwise valid **file**"; *A stale
      in-progress entry is flagged…* — "a **file** read"), and — the larger residue — the published
      `/ptp:backlog-add` and `/ptp:backlog-edit` requirements plus the `backlog-run` /
      `backlog-continue` capabilities, all of which still describe a whole-file read-modify-write.
      Confirm the refusal requirement's **precedence clause** covers them, so none of those clauses is
      reachable while every writer refuses, and confirm success criterion 8 does not claim they were
      swept.
- [x] 12.7 Keep **SHALL on each requirement's opening line** — the validator inspects only the first
      line. Give every requirement at least one `#### Scenario:` with `- **WHEN**` / `- **THEN**`
      bullets.

## 13. Verification

- [x] 13.1 Run `npx -y openspec validate 0042_03_github-projects-read-path --strict`. Expected: passes
      with no errors. Fix errors without changing direction.
- [x] 13.2 `grep -rn "backlog\.json" commands/ skills/ README.md` — expected: **only** the
      legacy-notice occurrences from §9.4 / §11.2, each explicitly labelled as the deleted legacy
      store. Any other hit is a miss.
- [x] 13.3 `grep -rn "dependsOn\|dependencyEvidence\|dependencyRejected" commands/ skills/` — expected:
      **only** the "ignored / preserved as an unrecognized block key" mentions from §4.6 and §9.2.
- [x] 13.4 `grep -rn "local-files\|backlog\.system\|read-document\|write-document\|dependencyTracking" commands/ skills/ openspec/changes/0042_03_github-projects-read-path/specs/`
      — expected: **zero** hits. No store abstraction, no backend registry, no capability flags
      survived from the superseded attempt. The scope deliberately stops at `specs/`: `design.md` §0.1
      and `brainstorm.md` name those constructs to record that they were **rejected**, so a grep
      covering the whole change folder can never return zero and would have to be fudged to pass.
- [x] 13.5 Confirm no write instruction reached the shipped files: `grep -rn "update_project_item\|add_project_item\|delete_project_item" commands/ skills/` returns hits **only** where a
      writer's refusal or `0042_02`'s tool table names them — never as a step this slice performs.
- [x] 13.6 Manual trace, against a real board or a written-out sample, of all eight read outcomes,
      confirming the rendered output each time: (a) a healthy board with entries; (b) a board with both
      required fields and zero entries → "no entries yet" naming the board; (b2) `backlog.projectNumber`
      unset → non-silent refusal naming the missing key, **no Projects tool called**, and no
      `unreachable-store`; (c) a board missing
      `Backlog ID` → short fatal form naming the missing carrier and its type; (d) a card with no
      `Backlog ID` → reported as unmanaged, not a defect, entries unaffected; (e) a card whose block
      does not parse → one `malformed-entry` on `description`, its four block fields **unavailable**,
      the region preserved; (f) a transport failure → short fatal form naming `unreachable-store` with
      the tool name — **never** "no entries yet"; (g) archive coverage not established by the preflight
      record — the **standing** case, not a hypothetical signal → scope note, ready set withheld, next
      id `unavailable`, no problem code; (h) a **pagination-complete** fetch that returns no archived
      items → still (g), **never** `unreachable-store`, which is reserved for a fetch that is not
      pagination-complete.
- [x] 13.6b Single-rule cases, traced against **written-out samples** rather than a live board, each
      naming the section it verifies and its expected output. These are the rules §13.6's whole-view
      outcomes do not reach:
      (1) two board fields normalizing to the same required carrier name → fatal `malformed-file`
      naming **both** field names, never one of them chosen (§3.2);
      (2) a `Status` option named `Todo` → `pending`, and one named `Needs review` → `malformed-entry`
      on `status`, never coerced (§4.1);
      (3) an item with **no** `Status` value set → `malformed-entry` on `status` (§4.1);
      (4) the board's `Status` field lacking a `blocked` option → **no** problem at all (§4.1);
      (5) a marker in `shortDescription` that is malformed while `readme` holds a well-formed one →
      `malformed-file`, the readme **not** consulted (§5.1 precedence);
      (6) `ptp-backlog-version:` with nothing after it → `malformed-file`, **not** absent-reads-as-1
      (§5.1/§5.2), and an indented marker line → still a candidate;
      (7) a `createdAt` carrying a non-UTC offset → normalized to UTC; one that will not parse →
      `malformed-entry` on that field; an omitted one → `null`, no problem (§5.3);
      (8) a block carrying an unknown top-level key and an unknown key inside a `changeEpics` element →
      both retained with complete values, reported as ignored, no problem (§4.6);
      (9) a block with all four recognized keys plus two unknown ones → the canonical order of §4.7
      written out explicitly (recognized in model order, then unknown ascending by key name);
      (10) two entries sharing `BK-0007` → `duplicate-id`, both still rendered, ordered between
      themselves by node id, and **two** handle rows (§3.5, §8.2);
      (11) an entry whose `Backlog ID` is `bk-7` → `malformed-entry` on `id`, ordered after every
      well-formed entry, and still present in the handle table keyed by its node id (§3.1, §8.3).
- [x] 13.7 Confirm the trace **mutated nothing**, stated as an operation check rather than a state
      comparison: no mutating Projects tool was called at any point, and therefore no item, field value,
      body, custom field, `Status` option, project or version marker was created or changed by ptp. Do
      **not** phrase this as "the board is byte-for-byte unchanged" — a board is not a byte stream, the
      read is not transactional (§7.6), and a human's UI edit or a board-maintained `updatedAt` can move
      state during the trace without ptp having written anything. The check is over **what ptp issued**,
      which is decidable; a state comparison is not.
- [x] 13.8 `grep -rn "not yet consumed\|consumed by nothing\|resolve-only" skills/ commands/ README.md`
      — expected: **zero** hits describing the GitHub Projects transport or the `backlog.*` keys as
      unconsumed. This slice consumes both, so every such statement `0042_02` placed in the transport
      skill, the `/ptp:config` value-selection subsection, and the README must be corrected in the same
      edit that retires the two requirements (§12.4).
- [x] 13.9 Re-read `proposal.md > Success criteria` and confirm each one is met by a completed task —
      including criteria 7 (one installed refusal per writer, worded over the write path alone) and 8
      (no surviving requirement asserts a local-file backlog or an unconsumed transport contract).
