# Tasks — `0045_02_configurable-status-options`

Sequential. Each task is independently verifiable. This repo ships **prose contracts**, not code, so the
test cycle per task is a targeted `rg` assertion, plus `npx -y openspec validate --strict` at the end.

**Global constraints, binding on every task:**

- **Apply `0045_01_node-id-entry-identity` first.** This slice is written against its end state
  (`design.md` §0). If `0045_01` has not been applied, STOP and report — do not adapt this slice to the
  pre-`0045_01` text.
- The authoritative decisions are `design.md` §§0–9. Where this file and `design.md` disagree,
  `design.md` wins; where `design.md` and the spec deltas under `specs/` disagree, the deltas win.
- **Never restate a contract in a consumer.** The default table, the merge, and the collision rule live
  in `skills/ptp-backlog/SKILL.md` **only**; the key's resolution lives in
  `skills/ptp-github-projects-mcp/SKILL.md` **only**; the option-selection and its refusal live in
  `skills/ptp-backlog-write/SKILL.md` **only**. Every other **executable** surface (skills and command
  files) cites rather than restates.
  **`README.md` is the one carve-out, and it is a narrow one:** it is user documentation, not an
  executable contract, so it MAY *describe* a rule in user-facing terms. Where it does, it SHALL name the
  owning skill as authoritative and SHALL NOT introduce any obligation, bound, or exception the owner
  does not state. If the README and an owning skill ever disagree, the skill wins.
- **Do not touch** the five entry `status` values, the name-matching semantics, the status transition
  table and its guards, the out-of-enum/unset repair, the problem-code vocabulary, the status-commit
  invariant, the write sequence's stages, the preflight and its record, the version marker and gate, the
  item-body grammar, or the recovery/reconciliation machinery.
- **Do not commit.** No task ends in `git commit`.
- **The resolved table, verbatim, wherever it must be stated:** *the built-in default table with each
  status's row replaced by that status's resolved override where one exists, and left at its default row
  where none does.*

---

## 1. `skills/ptp-github-projects-mcp/SKILL.md` — the key and its resolution

- [x] In **§Backlog configuration**, replace the opening sentence *"Three keys, one new two-level
      `backlog` parent, matching every existing ptp parameter's depth"* with the four-key form from
      `design.md` §1, which states that `backlog.statusOptions` is a **map** whose members sit at
      `["backlog","statusOptions",<status>]` — the **first three-level path in the schema** — and names
      that as the reason `/ptp:config`'s parent rules gain a second level.
- [x] Add a fourth row to the `backlog.*` key table: `backlog.statusOptions` |
      `["backlog","statusOptions"]` | **map** | **unset** | *per-status board option names; unset means
      the built-in default table, and each unconfigured status keeps **its own** default row*.
- [x] Extend the **Layered resolution** pseudocode with the `overrides` loop from `design.md` §2
      verbatim in substance: skip the layer unless `statusOptions` is an object; validate and apply each
      of the five status keys **independently**; trim, drop empty elements, drop case-insensitive
      duplicates preserving first-seen order; ignore keys outside the five.
- [x] Restate the four consequences (a)–(d) of `design.md` §2 in that section — per-status independence;
      the default applying **per row** last **and applied by `ptp-backlog`'s merge, never substituted by
      this resolver** (a status with no valid override simply gets no entry); trimming applying to the
      resolved value; and an empty row being **invalid rather than a wildcard** because it would make a
      status unreadable *and* unwritable, while an empty element **among non-empty ones is dropped, not
      fatal**.
- [x] Add `"statusOptionOverrides": { … }` — the validated per-status overrides, `{}` when none — to the
      **completeness verdict** JSON block, stating it is **always an object, never null**, so a consumer
      reads it without a presence check (the same property `complete`/`missing`/`mcpServerInvalid`
      already carry). State that a status **absent** from it means *no override resolved*, that the
      verdict never substitutes that status's default row, and that the verdict carries **no** collision
      field, resolved table, or default table.
- [x] Add a short **ownership split** paragraph: this skill owns the key, its validity, its layering,
      and the published overrides; `ptp-backlog` owns the default table, the merge, the resolved table's
      semantics, and the collision rule. State that this skill therefore never needs to know the default
      table. Cross-reference the existing *SHALL NOT define … the backlog's entry model* clause.
- [x] Add `backlog.statusOptions` to the frontmatter `description`'s list of owned `backlog.*` keys.

**Verify:** `rg -n "statusOptions" skills/ptp-github-projects-mcp/SKILL.md` shows the table row, the
pseudocode, the verdict field, the ownership paragraph, and the frontmatter — and **no** default table.
`rg -n "matching every existing ptp parameter" skills/ptp-github-projects-mcp/SKILL.md` returns nothing.

## 2. `skills/ptp-backlog/SKILL.md` — the default table, the resolved table, the merge, the collision

- [x] Retitle **§The `status` option table** to **§The `status` option table — configurable, with a
      built-in default**, and relabel the existing five-row table's second column *Default accepted
      option names*. **Leave the five rows byte-identical.**
- [x] Under it, state the **resolved table** definition from the global constraint above, plus: matching
      is unchanged (case-insensitive, whitespace-trimmed); configuration changes *which names are in the
      table*, never *how a name is matched*; and configuration never adds a sixth status. Cite
      `ptp-github-projects-mcp` for the key itself — do **not** restate its validity rules here.
- [x] Add a short **replace, not extend** paragraph carrying both reasons from `design.md` §3: a board
      using `Todo` for something else must be able to stop it meaning `pending`, and extension would
      make a collision permanently unfixable.
- [x] Add the **collision rule** from `design.md` §3 verbatim in substance: no normalized option name on
      two rows; a colliding table is **unactionable**; the refusal names the key, the colliding name,
      and every status claiming it; **never** resolved by picking one. Add the three refinements — it is
      a property of the **resolved** table so configured-versus-default collisions count; within-row
      duplicates are not a collision; it is a **configuration** defect and therefore **not**
      `malformed-file`. Name the two precedents in place: `mcpServerInvalid` and this skill's own
      normalized-name carrier collision.
- [x] Rewrite the four-situation outcome table so row 1 reads *outside the **resolved** table* and row
      4's tail cites the write path's refusal (Task 3) instead of deferring to an undefined problem. Keep
      all four rows, all four outcomes, and the *never coerced* wording.
- [x] Add the **advisory** paragraph from `design.md` §4 under row 4, with its bounds as absolutes: no
      problem code, no addition to the vocabulary, withholds nothing, changes no verdict, does not affect
      writer eligibility.
- [x] In **§Read protocol**, add the collision as the **third ground** of the step-0 configuration gate,
      in the fixed order *incomplete → `mcpServerInvalid` → colliding resolved table*, stating that all
      three are decidable from configuration alone and therefore precede the preflight and every board
      call.

**Verify:** `rg -n "resolved table|collid" skills/ptp-backlog/SKILL.md` shows the definition, the merge,
the collision rule, the four-situation row 1, and the step-0 third ground.
`rg -n 'Todo' skills/ptp-backlog/SKILL.md` still shows the `pending` row carrying both its original
names, and every one of the five rows' name cells is byte-identical to the pre-edit text. (Match on a
backtick-free token — a pattern containing backticks is mangled by PowerShell's escape rules and would
fail against a correct edit.)

## 3. `skills/ptp-backlog-write/SKILL.md` — which option is written, and the refusal

- [x] In **§A field is the unit of planning; a carrier is the unit of dispatch**, extend the carrier
      table's `Status` row with the selection rule from `design.md` §5: the commit writes the option
      whose normalized name is the **first name in the resolved row that the board actually offers**.
      State the three properties — deterministic, user-controlled, and correct on a README-shaped board
      (`pending`, `Todo` → `Todo`) — and record that *always write the row's first name* is rejected.
- [x] Add a new subsection **The commit refuses when the resolved row does not identify exactly one board
      option**, holding the rule from `design.md` §5: refused **on the pre-dispatch snapshot, before W1**
      when the board offers **none** of the row's names **or more than one** option matching the selected
      name; nothing dispatched; verdict `refused`; the refusal names the entry, the target status, the
      row's accepted names, the board's actual options, and both repairs; and ptp creates no `Status`
      option. State that the ambiguous branch is **never** resolved by picking one (board order,
      position, and color are all the forbidden dependence), and that the ambiguity is a **write**
      concern only — the read stays unambiguous and raises nothing on that ground.
- [x] In that subsection, state the placement justification explicitly: a commit-time refusal on a
      **creation** would leave an item with no `Status` — post-`0045_01` an entry with a
      `malformed-entry` on `status` withholding the ready set — whose orphan repair is *set `Status` to
      `pending`*, the very write that has no option. It would manufacture an **unrepairable** orphan.
- [x] State the two non-interactions: this is **not** the existing no-op refusal (which fires when the
      board *does* carry the option), and it does **not** alter the status-commit invariant (which
      governs what must have landed *before* a commit, not whether one is dispatchable).
- [x] Confirm in place that this is a **state-derived** check under the existing snapshot rule — no new
      stage, no new verdict, no new ordering concept.

**Verify:** `rg -n "resolved row|no matching option|before W1" skills/ptp-backlog-write/SKILL.md` shows
the selection rule, the refusal, and the placement justification. The stage table still names exactly
W1/W2/W3.

## 4. `skills/ptp-config/SKILL.md` — the `map` kind

- [x] Add the `backlog.statusOptions` registry entry from `design.md` §6 verbatim — `kind: "map"`,
      `jsonPath: ["backlog","statusOptions"]` as a **prefix**, the five `members` in canonical status
      order each with its default row, `memberKind: "stringList"`, `default: undefined`.
- [x] Update the count sentence to **sixteen entries** and add **16. Backlog status option names**
      (`backlog.statusOptions`) to the step-2 menu.
- [x] Insert **Step 2b — Member selection** between steps 2 and 3, applying **only** to `map`-kind
      entries: an `AskUserQuestion` over the entry's `members`, each shown with its current or default
      row; the effective path becomes `jsonPath + [member]`. State that one invocation still sets
      **exactly one** key.
- [x] In step 3's parent-shape rules, add the two-level rule: for `backlog.statusOptions`, STOP if
      `backlog` is present and not an object, **and** STOP if `backlog.statusOptions` is present and not
      an object. Phrase it as *the same rule at a second level*, not a second rule.
- [x] In step 3's current-value display, state that an unset member displays **that member's own default
      row**, not the whole default table.
- [x] Add a step-4 subsection **kind = `map`, memberKind = `stringList`** holding the row-entry rule from
      `design.md` §6: comma-separated; accept ≥ 1 element with every element non-empty; normalize by
      dropping case-insensitive duplicates preserving first-seen order; reject and re-prompt on empty or
      whitespace-only input, on any empty element from a leading/trailing/doubled comma, and on a row
      that **would collide** with another row of the resolved table (checked against **the target layer
      merged onto the default table**), naming the colliding name and the other status.
- [x] In the same subsection, state the written form (one name → JSON **string**; several → JSON
      **array**), the idempotency check comparing the **normalized row** rather than the raw JSON, and
      the three point-of-selection statements: unset means the built-in default table; returning a row
      to its default needs a hand delete (with re-typing the default names noted as equivalent in
      effect); an option name **containing a comma** must be hand-edited into the config file.
- [x] State the STRICT/FORGIVING pairing and its **honest residual**: the editor's check is
      single-layer, so a **cross-layer** collision can still arise and is covered by the consuming
      command's refusal — the two surfaces are complementary and neither is redundant.
- [x] In step 5's parent-creation clause, add: for `backlog.statusOptions`, create `backlog` as `{}` and
      then `statusOptions` as `{}` when absent.
- [x] Add error-handling rows: `backlog.statusOptions` present but not an object → STOP; row input
      empty, whitespace-only, or containing an empty element → reject and re-prompt; a row that would
      collide → reject and re-prompt.
- [x] Add the hard rule: **Never write an invalid or colliding `backlog.statusOptions` row.**

**Verify:** `rg -n "sixteen|statusOptions|memberKind|Step 2b" skills/ptp-config/SKILL.md` shows every
edit above, and `rg -n "fifteen" skills/ptp-config/SKILL.md` returns nothing.

## 5. `commands/config.md` — the entry point

- [x] Add `backlog.statusOptions` to the frontmatter `description`'s parameter list.
- [x] Add it to the body's parameter list and change *fifteen in all* to **sixteen in all**.
- [x] Add the hard rule mirroring Task 4's: only a non-empty, comma-separated, de-duplicated row that
      does not collide with another row of the resolved table may be written; a one-name row as a JSON
      string, a multi-name row as a JSON array; returning a row to its default requires deleting the key
      by hand; an option name containing a comma must be hand-edited.

**Verify:** `rg -n "sixteen|statusOptions" commands/config.md` shows all three edits;
`rg -n "fifteen" commands/config.md` returns nothing.

## 6. `commands/backlog.md` — the advisory

- [x] Add the advisory to the view's output contract: a note naming every status the board can carry no
      option for. State its bounds inline as a citation of `ptp-backlog` — no problem code, withholds
      nothing, changes no verdict — without restating the rule.

**Verify:** `rg -n "no option|advisory" commands/backlog.md` shows the note and its citation.

## 7. `README.md` — the user-facing surface

- [x] In the board-setup table (post-`0045_01`: **one row**, `Status`), re-frame the Notes cell: the
      listed option names are the **defaults**, and a board using different column names configures
      `backlog.statusOptions` **instead of renaming columns**. This is the slice's headline.
- [x] Add a `### backlog.statusOptions` subsection to the Configuration section holding the key's shape,
      its **default (unset = the built-in table)**, its per-status-key precedence, the
      **forgiving-reader posture**, stated as the two distinct cases it actually is: a layer that is
      missing, unreadable, unparseable, has a non-object root, a non-object `backlog`, or a non-object
      `statusOptions` supplies **no status key at all**, so it is skipped for **all five**; whereas an
      invalid value for **one** status key is ignored for **that key only** and never discards the same
      layer's valid siblings. Either way the value falls back to the prior valid layer and ultimately to
      that row's own default, and resolution never throws or STOPs. Also state the
      replace-not-extend rule and the per-row default fallback. Then **describe, in user-facing terms and
      citing the owning skill** (per the README carve-out in the global constraints), the collision
      refusal (`ptp-backlog`) and the writer's first-offered-name selection with its refusal
      (`ptp-backlog-write`) — adding no bound or exception those skills do not state. These five — key,
      shape, default, per-status-key precedence, forgiving-reader posture — are the delta's explicit
      README obligation.
- [x] In the `/ptp:config` walkthrough, change **fifteen** to **sixteen**, add the parameter to the
      step-2 list, and add the map case to the step-3 value description (member menu, then a
      comma-separated row).
- [x] Add the changelog row for this change.

**Verify:** `rg -n "statusOptions" README.md` shows the board-setup note, the config subsection, and the
walkthrough; `rg -n "fifteen" README.md` returns nothing. The `backlog.statusOptions` subsection states
all five required items — key, shape, default, per-status-key precedence, and the forgiving-reader
posture.

## 8. Verification

- [x] `npx -y openspec validate 0045_02_configurable-status-options --strict` passes.
- [x] `rg -n "fifteen" skills/ptp-config/SKILL.md commands/config.md README.md` returns nothing.
      Do **not** include `openspec/specs/config/spec.md` — main specs are synced from the delta by
      `/ptp:archive` and MUST NOT be hand-edited during apply, so it legitimately still reads *fifteen*
      until this change is archived.
- [x] `skills/ptp-backlog/SKILL.md` presents the built-in table as the **default**, defines the resolved
      table and the merge, defines the collision outcome, and still has a **four-row** situation table
      whose first row is `malformed-entry` on `status`, **never coerced**.
- [x] `skills/ptp-backlog-write/SKILL.md` states which option name the commit writes and refuses
      **before W1** when the board offers none; its stage table still names exactly W1/W2/W3.
- [x] `skills/ptp-github-projects-mcp/SKILL.md`'s `backlog.*` table has **four** rows, its resolution
      pseudocode resolves `statusOptions` per status key, its verdict carries the overrides (and **not**
      a collision fact, which needs the resolved table this skill does not hold), and it holds **no**
      default table.
- [x] `rg -n "duplicate-id|Backlog ID" skills/ commands/ README.md` returns only what `0045_01` left as
      history — this slice reintroduced nothing.
- [x] Each of `proposal.md > Success criteria`'s bullets is checked off against the edited files.
