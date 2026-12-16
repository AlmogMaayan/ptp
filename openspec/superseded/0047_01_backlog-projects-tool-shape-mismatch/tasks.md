# Tasks — 0047_01_backlog-projects-tool-shape-mismatch

> **For agentic workers:** implement task-by-task, in order. Each task is independently verifiable by a
> shell assertion that FAILS before the edit and PASSES after it.
>
> **Goal:** replace `ptp-github-projects-mcp`'s eight-per-verb required-tool table and the preflight
> built on it with the three-carrier method-dispatch shape live GitHub MCP servers expose.
>
> **Architecture:** prose-contract edit. One skill file carries the whole contract; two files restate a
> user-facing summary of it. No code, no MCP configuration, no plugin cache.
>
> **Tech stack:** Markdown. This repository has **no test framework** — the verification step of every
> task is a `rg` assertion over the edited file, plus `npx -y openspec validate --strict` at the end.

## Global constraints

- **Never commit, never push, never branch.** No task here has a commit step.
- **Write only inside `skills/`, `README.md`, and this change folder.** Never edit
  `openspec/specs/github-projects-mcp/spec.md` by hand — the spec delta at
  `openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/specs/github-projects-mcp/spec.md` is
  already authored, and `/ptp:archive` is what syncs it into the shipped spec.
- **Never edit the installed plugin cache** at `~/.claude/plugins/cache/ptp/...`. This repo is the
  canonical source.
- **No `mcp__…__` literal may be added to any file other than `skills/ptp-github-projects-mcp/SKILL.md`.**
  That containment (`SKILL.md` §*Literal-namespace containment*) predates this change and survives it.
- **The eight verb spellings are re-addressed, never discarded.** `list_projects`, `get_project`,
  `list_project_fields`, `list_project_items`, `get_project_item`, `add_project_item`,
  `update_project_item`, `delete_project_item` survive **verbatim**, in **that order**, as `method`
  values.
- The three carrier bare names, in canonical probe order, are exactly: `projects_list`, `projects_get`,
  `projects_write`.
- Run every `rg` command from the repository root, `E:\git\AlmogMaayan\ptp`.

---

## Task 1 — Replace the required-tool table with the carrier + method tables

**Files:** Modify `skills/ptp-github-projects-mcp/SKILL.md` §`## Required Projects tools` (L402–433).

- [ ] **Step 1: Write the failing assertion.** Run:
      `rg -c '^\| `projects_list` \| read \|' skills/ptp-github-projects-mcp/SKILL.md`
      Expected now: exit 1, no match.
- [ ] **Step 2: Retitle the section** to `## Required Projects tools and methods` and replace the opening
      sentence (L404) with: *"Three carrier tools and eight required methods, in two tiers. The
      method order below is the canonical order every `missing` list and every `missing:` message line
      uses."*
- [ ] **Step 3: Insert the carrier table**, in canonical probe order, with columns
      `Carrier bare name | Serves tier | Required methods`:
      `projects_list` / read / `list_projects`, `list_project_fields`, `list_project_items`;
      `projects_get` / read / `get_project`, `get_project_item`;
      `projects_write` / write / `add_project_item`, `update_project_item`, `delete_project_item`.
- [ ] **Step 4: Replace the eight-row tool table with the required-method table**, columns
      `Tier | Method | Carrier | Why a backlog needs it`, keeping all eight rows in their existing order
      and their existing "Why" text verbatim, and adding the `Carrier` column per Step 3's mapping.
- [ ] **Step 5: Restate the closed-set absolutes over both vocabularies.** Keep the existing paragraph
      (*"Closed set. Verbatim spellings. No alias table, no fuzzy or suffix near-match, no 'or
      equivalent.'"*) and extend it to bind the carrier names **and** the method names, keeping the
      "one table, one edit, reviewed once" sentence.
- [ ] **Step 6: Add the subset-not-equality rule** as its own short paragraph: a carrier's `method` enum
      MAY enumerate methods beyond the required ones (live `projects_write` enumerates six; three are
      required); the requirement is that every required method appears, and extra methods are neither
      required, nor prohibited, nor used. State that reading an extra method as a closed-set violation
      would fail a working server.
- [ ] **Step 7: Keep the two-tier paragraph**, correcting it to say the read tier is carried by
      `projects_list` + `projects_get` and the write tier by `projects_write`, that **no carrier
      straddles the two tiers**, and that the gate is nevertheless defined over **methods** — so a future
      upstream server that moved a write method into `projects_list` would cost only the deletion of the
      no-straddle sentence.
- [ ] **Step 8: Run the assertion from Step 1.** Expected: exit 0.
- [ ] **Step 9: Verify the vocabulary survived.** Run:
      `rg -c 'list_projects|get_project\b|list_project_fields|list_project_items|get_project_item|add_project_item|update_project_item|delete_project_item' skills/ptp-github-projects-mcp/SKILL.md`
      Expected: a non-zero count — the eight spellings are still present.

## Task 2 — Delete the falsified "Honest caveat" and record the live evidence

**Files:** Modify `skills/ptp-github-projects-mcp/SKILL.md` L430–433.

- [ ] **Step 1: Write the failing assertion.** Run:
      `rg -c 'Honest caveat' skills/ptp-github-projects-mcp/SKILL.md`
      Expected now: `1`.
- [ ] **Step 2: Delete the whole "Honest caveat" paragraph.** It asserted the spellings were
      *"unverified against a live server"*; that is now falsified.
- [ ] **Step 3: Add a `### Live evidence` subsection in its place**, recording verbatim:
      observed 2026-08-02; image `ghcr.io/github/github-mcp-server`, launched
      `stdio --toolsets=default,projects`; server `mcp-github-git37`; the three carrier tools; and each
      carrier's `method` enum in schema order —
      `projects_list`: `list_projects`, `list_project_fields`, `list_project_items`,
      `list_project_status_updates`;
      `projects_get`: `get_project`, `get_project_field`, `get_project_item`,
      `get_project_status_update`;
      `projects_write`: `add_project_item`, `update_project_item`, `delete_project_item`,
      `create_project_status_update`, `create_project`, `create_iteration_field`.
- [ ] **Step 4: Add the corroborating negative:** the sibling server `mcp-github-almogmaayan` runs the
      **same image with no `--toolsets` flag** and exposes zero `projects_*` tools — so `--toolsets`
      controls *whether* Projects tools appear, never their *shape*, and no MCP-server reconfiguration
      can produce the old eight-tool shape.
- [ ] **Step 5: Add the surviving caveat, in weakened form:** this is one image at one version observed
      once, which is **not** a reason to distrust the required table but is the reason the `method` enum
      is read **per session, off the schema in hand**, rather than trusted from this table. The evidence
      grounds the *required* set; the runtime check establishes the *present* set.
- [ ] **Step 6: Run the assertion from Step 1.** Expected: exit 1, no match.
- [ ] **Step 7: Verify the replacement landed.** Run:
      `rg -c 'ghcr.io/github/github-mcp-server' skills/ptp-github-projects-mcp/SKILL.md`
      Expected: exit 0.

## Task 3 — Add the dispatch rule

**Files:** Modify `skills/ptp-github-projects-mcp/SKILL.md` — a new subsection immediately after
§*Literal-namespace containment* (L390–398), so the two containment rules sit together.

- [ ] **Step 1: Write the failing assertion.** Run:
      `rg -c 'carrier tool plus a .method. argument' skills/ptp-github-projects-mcp/SKILL.md`
      Expected now: exit 1.
- [ ] **Step 2: Add `### The dispatch rule`** stating: every board call is a **carrier tool plus a
      `method` argument**. A consumer composes `namespace + carrier` as the tool name and passes the
      required verb as the `method` argument.
- [ ] **Step 3: State the prohibition:** **no consumer names a bare verb as a tool.**
      `namespace + "list_project_items"` names nothing that exists; the call is
      `namespace + "projects_list"` with `method: "list_project_items"`.
- [ ] **Step 4: Bind documentation**, exactly as the literal-namespace rule already does: `README.md` and
      every sibling skill describe the methods without presenting one as a tool name.
- [ ] **Step 5: Run the assertion from Step 1.** Expected: exit 0.

## Task 4 — Rewrite the preflight algorithm onto three carriers plus a method check

**Files:** Modify `skills/ptp-github-projects-mcp/SKILL.md` §`### The algorithm` (L441–494).

- [ ] **Step 1: Write the failing assertion.** Run:
      `rg -c 'results as names probed \(>= 3\)' skills/ptp-github-projects-mcp/SKILL.md`
      Expected now: exit 1.
- [ ] **Step 2: Rewrite step 3** to establish **carrier callability** for the **three** `fullName(carrier)`
      values. Keep 3a/3b/3c and their retry rules structurally identical, changing only the count: 3a
      probes all three in ONE call by exact full name, requesting AT LEAST as many results as names
      probed (`>= 3`); 3b re-requests any carrier not yet returned under the same floor; 3c consults the
      visible inventory's **LOADED** entries. Keep both retry clauses verbatim in intent — *"retry ONCE;
      a resolved-but-short result is a truncation, not a failure"* and *"the retry-then-fall-back rule
      binds EVERY lookup, not just the initial probe."*
- [ ] **Step 3: Insert a new step 4, method presence.** A required method is **present** only where the
      carrier's schema — the one the step-3 lookup returned, **or** the one a LOADED inventory entry
      carries — enumerates that method **verbatim** in its `method` enum. Where no schema is in hand, or
      the schema carries no `method` enum, that carrier's required methods are **NOT established**.
      State the absolute: **method presence is never inferred from the carrier's existence.**
- [ ] **Step 4: Define the derived sets** after step 4: `present` = the required methods established;
      `missing` = the eight minus `present`, in the required-method table's order; `carriers` = each of
      the three carriers mapped to whether step 3 established it callable.
- [ ] **Step 5: Renumber** the former step 4 (`archiveReachable`) to step 5 and the former step 5
      (verdict branches) to step 6, leaving the branch bodies unchanged apart from reading
      *"any READ-tier **method** is missing"* / *"any WRITE-tier **method** is missing"*.
- [ ] **Step 6: Update the "why the establishment step sits before the verdict branches" paragraph**
      (L490–494) to name step 5 rather than step 4, and add that step 6 carries `carriers` out on the
      record without reading it, exactly as it does `archiveReachable`.
- [ ] **Step 7: Update the no-short-circuit paragraph** (L477–479) to say a carrier probe always runs.
- [ ] **Step 8: Run the assertion from Step 1.** Expected: exit 0.
- [ ] **Step 9: Verify no `>= 8` floor survives.** Run:
      `rg -c '>= 8' skills/ptp-github-projects-mcp/SKILL.md`
      Expected: exit 1, no match.

## Task 5 — Update presence, anti-truncation, and probe-failure prose to the new count and the two levels

**Files:** Modify `skills/ptp-github-projects-mcp/SKILL.md` §`### What counts as present` (L535–550),
§`### Anti-truncation` (L552–570), §`### Probe failure and the fail-safe direction` (L572–585),
§`### Cause precedence` (L587–599), §`### The two partial-presence causes` (L619–632), and
§`### Once per invocation` (L634–649).

- [ ] **Step 1: Write the failing assertion.** Run:
      `rg -c 'Establishes methods' skills/ptp-github-projects-mcp/SKILL.md`
      Expected now: exit 1.
- [ ] **Step 2: Replace the loaded/deferred table with a four-row, two-level table**, columns
      `Route | Establishes carrier callable? | Establishes methods?`:
      lookup returned the carrier's schema → yes / yes (read the `method` enum off it);
      **loaded** inventory entry (name **and** schema) → yes / yes;
      **deferred** inventory entry (name only) → no / no;
      schema in hand but carrying **no** `method` enum → yes / **no**, fails closed.
- [ ] **Step 3: Keep the deferred-trap paragraph**, correcting *"whose eight names"* to *"whose three
      carrier names"*, and add the symmetric new trap: a carrier established callable whose enum was
      never read establishes **no** method, so it cannot produce `ready`.
- [ ] **Step 4: Restate the anti-truncation floor at three** — *"whose default may be smaller than the
      number of names probed"* — and **explicitly keep the rule** with a sentence stating that the floor
      is a property of the **mechanism**, not of the count, so it is **not** deleted merely because three
      currently fits under a default cap. Change `(>= 8 for the initial probe)` to
      `(>= 3 for the initial probe)` and *"a server genuinely exposing five of eight"* to a
      carrier-and-method example: *"a server exposing both read carriers but no `projects_write`."*
- [ ] **Step 5: Update cause precedence** — the corroborated row reads *"the lookup **did** resolve and
      returned none of the three carriers"*. `LOOKUP_CAUSE`'s own fixed string is unchanged.
- [ ] **Step 6: Update `PARTIAL_CAUSE` and `WRITE_CAUSE`.** `PARTIAL_CAUSE`: *at least one required
      method present, at least one **read-tier** method missing* — the server exposes some Projects
      capability but not the required read set. `WRITE_CAUSE`: unchanged in wording apart from *tools* →
      *methods*; keep the *"one or more required write methods missing, never 'no write methods'"* rule
      and the *"all five read **plus any writes found**"* description of `present`.
- [ ] **Step 7: Update §Once per invocation.** `ready` now means *"the three carriers are callable and
      all eight required methods are enumerated"* and still **never** *"the backlog configuration is
      complete"*. Extend the not-an-authorization-guarantee bullet: **a method appearing in an enum is an
      advertised method, never a guarantee the call succeeds** — exactly as a visible `add_project_item`
      said nothing about token scope.
- [ ] **Step 8: Update the three-verdicts table** (L500–505): `ready` = all three carriers callable and
      all eight required methods enumerated; `read-only` = every read-tier method established, at least
      one write-tier method not; `unavailable` = at least one read-tier method not established,
      including the zero-carriers case. Correct the *"all eight, not probed"* aside at L517.
- [ ] **Step 9: Run the assertion from Step 1.** Expected: exit 0.

## Task 6 — Re-derive `archiveReachable` onto `projects_list` and close the generic-filter trap

**Files:** Modify `skills/ptp-github-projects-mcp/SKILL.md` §`### Archive reachability` (L652–692) and
the `archiveReachable` line inside the algorithm (Task 4 Step 5's renumbered step 5).

- [ ] **Step 1: Write the failing assertion.** Run:
      `rg -c 'generic free-text filter' skills/ptp-github-projects-mcp/SKILL.md`
      Expected now: exit 1.
- [ ] **Step 2: Move the establishment source** from *"the resolved `list_project_items` tool's fetched
      schema"* to *"the resolved `projects_list` carrier's schema"* in the section's opening sentence and
      in all three rows of the three-value table.
- [ ] **Step 3: Tighten the `true` row — tightening (1).** The affordance must be **explicitly about
      archived items**. Add, in the same row or immediately below it: a **generic free-text filter or
      query parameter is NOT positive evidence**, however capable the underlying filter syntax may be,
      because capability the schema does not document is not schema evidence. Name the concrete case:
      live `projects_list` carries a `query` parameter documented as *"advanced filtering using GitHub's
      project filtering syntax"* for `list_project_items`, and that parameter establishes **`false`**,
      not `true`.
- [ ] **Step 4: Tighten the `true` row — tightening (2).** The carrier's schema is shared by four
      methods and is therefore **coarser than the method**: the affordance must be documented as applying
      to the `list_project_items` **method**. An affordance documented for a different method of the same
      carrier establishes nothing about `list_project_items`.
- [ ] **Step 5: Re-word the `false` and `unknown` rows.** `false` = `projects_list` resolved with a
      schema in hand exposing no qualifying affordance — still the expected case for a GitHub Projects v2
      transport, and the GraphQL `ProjectV2.items` justification (L664–669) is unchanged. `unknown` =
      nothing was established: `projects_list` not present, the lookup never resolved, or **no schema was
      actually inspected**.
- [ ] **Step 6: Update the closing "recorded as an assumption" paragraph** (L684–686) — it currently
      says *"alongside the caveat that the eight tool spellings are themselves unverified against a live
      server."* That caveat is deleted by Task 2; replace the clause with a pointer to §*Live evidence*.
      Keep *"Nothing may infer it upward from a result set"* verbatim.
- [ ] **Step 7: Keep all three absolutes verbatim** — never inferred from a result set, it fails closed,
      it never changes the verdict — correcting only *"all eight tools are callable"* in absolute 3 to
      *"all eight required methods are enumerated."*
- [ ] **Step 8: Run the assertion from Step 1.** Expected: exit 0.
- [ ] **Step 9: Verify the source moved.** Run:
      `rg -n 'resolved .list_project_items. tool' skills/ptp-github-projects-mcp/SKILL.md`
      Expected: exit 1, no match.

## Task 7 — Update the preflight record: method-level `present`/`missing` plus the `carriers` field

**Files:** Modify `skills/ptp-github-projects-mcp/SKILL.md` §`## The preflight record` (L696–762).

- [ ] **Step 1: Write the failing assertion.** Run:
      `rg -c '"carriers"' skills/ptp-github-projects-mcp/SKILL.md`
      Expected now: exit 1.
- [ ] **Step 2: Change "Seven fields" to "Eight fields"** and add `carriers` to the JSONC block between
      `missing` and `cause`:
      `"carriers": { "projects_list": true, "projects_get": true, "projects_write": false },`
      with the comment `// exactly these three keys, booleans, always an object`.
- [ ] **Step 3: Re-comment `present` and `missing`** as **required method** bare names — `present`
      always an array; `missing` always an array, in the **required-method table's** order.
- [ ] **Step 4: Update the per-verdict table.** `ready`: `present` = all eight methods, `missing` = `[]`,
      `carriers` = all three `true`, `cause` = `null`. `read-only`: `present` = all five read **plus any
      write methods found**, `missing` = the missing write methods, `carriers` = `projects_list` and
      `projects_get` `true` with `projects_write` `true` **or** `false`. `unavailable`: `present` = the
      resolved subset, possibly empty; `missing` = the rest in table order; `carriers` = per what step 3
      established. `archiveReachable` column: `unknown` whenever `projects_list` is not established with
      a schema in hand; otherwise per the determination rule.
- [ ] **Step 5: Extend the every-field-is-defined paragraph** to `carriers`: always an object carrying
      **exactly** the three carrier keys with boolean values, never null and never partial, so a consumer
      reads it without a presence or nullity check — the same property `present`, `missing`, and
      `archiveReachable` already carry.
- [ ] **Step 6: State why `carriers` exists**, since a new seam field must justify itself: without it,
      *"the carrier is absent"* and *"the carrier is present but its enum lacks the method"* are
      indistinguishable — `projects_write`'s three required methods all sit in one carrier, so both
      failure modes empty the same three slots — and the conditional-repair table needs to tell them
      apart because they have **different repairs**.
- [ ] **Step 7: Leave §*The "value not produced" rendering rule is dropped* and §*Consumer obligations*
      unchanged**, apart from *tools* → *methods* where they name the required set.
- [ ] **Step 8: Run the assertion from Step 1.** Expected: exit 0.

## Task 8 — Update the STOP message: `required:` / `found:` / `missing:` and the repair table

**Files:** Modify `skills/ptp-github-projects-mcp/SKILL.md` §`## The STOP message` (L765–843).

- [ ] **Step 1: Write the failing assertion.** Run:
      `rg -c 'of 3 carrier tools' skills/ptp-github-projects-mcp/SKILL.md`
      Expected now: exit 1.
- [ ] **Step 2: Update the fixed example block**, keeping all seven labels in order and the unlabeled
      trailing prohibition line:
      `required:` → `3 Projects carrier tools (projects_list, projects_get, projects_write)` / continued
      `providing 8 methods (5 read, 3 write)`;
      `found:` → `0 of 8 methods, across 0 of 3 carrier tools`;
      `missing:` → the same eight bare method names, unchanged, in table order.
- [ ] **Step 3: Leave §*The label set is invariant at seven* untouched** — the count, the order, and the
      *"SHALL NOT substitute its own label names and SHALL NOT reorder them"* rule are unchanged, and no
      label is added for `carriers`.
- [ ] **Step 4: Rewrite the per-label content rules.**
      `missing:` — always the **bare method names** in the required-method table's order, never a count;
      **a missing carrier renders all of its required methods missing**, the honest consequence of no
      carrier meaning no method reachable through it.
      `found:` — carries **two counts under one label**: required methods established, and carriers
      established. State why: `0 of 8 methods, across 3 of 3 carrier tools` and
      `0 of 8 methods, across 0 of 3 carrier tools` are different faults with different repairs and
      render identically under a single count.
      `required:` — names the three carriers **and** the per-tier method counts.
      `server:` — unchanged.
- [ ] **Step 5: Extend the no-label note.** It currently says `archiveReachable` gets no label; add
      `carriers` to it, for the same reason — a record field consumers read, and a label would breach the
      invariant seven.
- [ ] **Step 6: Add one row to the conditional-repair table, positioned second** — directly below the
      `LOOKUP_CAUSE` row and above every configuration-keyed row. Situation: *every required carrier is
      present, but a carrier's `method` enum lacks one or more required methods.* Renders: the server
      exposes the Projects carrier tools but its `<carrier>` does not offer `<method>`; this is a
      **server-version mismatch rather than a configuration fault** — update the GitHub MCP server image.
      It names **no** configuration key, because the user named a server that is plainly there and
      plainly serving Projects, so `/ptp:config` cannot help.
- [ ] **Step 7: Update the sixth-row-is-the-default note** (L839–843) to say *seventh row* if the row
      count shifted it, and re-assert that **every stopping branch still has exactly one matching row**,
      so `repair:` always has a defined value.
- [ ] **Step 8: Leave §*STOP scoping* and §*Why never-proceed is an absolute* unchanged.**
- [ ] **Step 9: Run the assertion from Step 1.** Expected: exit 0.

## Task 9 — Update the skill's frontmatter description

**Files:** Modify `skills/ptp-github-projects-mcp/SKILL.md` L3.

- [ ] **Step 1: Write the failing assertion.** Run:
      `rg -c 'eight-tool Projects v2 required set' skills/ptp-github-projects-mcp/SKILL.md`
      Expected now: `1`.
- [ ] **Step 2: Replace that clause** with *"the closed two-tier required set of three Projects v2
      carrier tools and the eight methods they dispatch"*, and add *"the dispatch rule"* to the
      description's list of owned concepts. Change nothing else in the frontmatter — the `name` key and
      the sibling-contract sentence are untouched.
- [ ] **Step 3: Run the assertion from Step 1.** Expected: exit 1, no match.
- [ ] **Step 4: Verify the frontmatter still parses** — confirm the file still opens with `---`, the
      `name:` and `description:` keys are intact, and the description remains a single line.

## Task 10 — Propagate to `README.md`

**Files:** Modify `README.md` L432–442 (§`#### The transport contract`).

- [ ] **Step 1: Write the failing assertion.** Run:
      `rg -c 'Eight required Projects tools' README.md`
      Expected now: `1`.
- [ ] **Step 2: Replace the "Eight required Projects tools" bullet** with a
      **"Three carrier tools, eight required methods, two tiers"** bullet: `projects_list` and
      `projects_get` carry the read tier (`list_projects`, `get_project`, `list_project_fields`,
      `list_project_items`, `get_project_item`); `projects_write` carries the write tier
      (`add_project_item`, `update_project_item`, `delete_project_item`). The read tier gates reads; the
      read tier **plus** the write tier gates writes.
- [ ] **Step 3: Add one dispatch sentence** to that bullet: every board call is a carrier tool **plus a
      `method` argument** — the eight names above are methods, not tool names.
- [ ] **Step 4: Correct the verdicts bullet** (L436–438): `ready` = all three carriers callable and all
      eight required methods enumerated.
- [ ] **Step 5: Correct the failed-preflight bullet** (L439–442): *"exactly which tools are missing"* →
      *"exactly which required methods are missing"*.
- [ ] **Step 6: Run the assertion from Step 1.** Expected: exit 1, no match.
- [ ] **Step 7: Verify no `mcp__` literal was introduced.** Run: `rg -c 'mcp__' README.md`
      Expected: exit 1, no match. (This must have been true before the edit and must remain true.)

## Task 11 — Propagate to `skills/ptp-backlog/SKILL.md`

**Files:** Modify `skills/ptp-backlog/SKILL.md` L364 — the single bare-verb reference in the repository
outside the transport skill.

- [ ] **Step 1: Write the failing assertion.** Run:
      `rg -n '\*\*The advisory\.\*\* `list_project_fields` already returned' skills/ptp-backlog/SKILL.md`
      Expected now: one match.
- [ ] **Step 2: Reword that one sentence** so the verb is named as a **method**, not as a tool — e.g.
      *"**The advisory.** The read's `list_project_fields` **method** call already returned the board's
      `Status` options, so the read is the cheapest possible place to tell a user that their
      configuration and their board disagree: …"* — leaving the rest of the sentence and the whole
      paragraph after it untouched.
- [ ] **Step 3: Add no transport detail.** Do **not** name the carrier tool, the namespace, or the
      preflight here: `ptp-backlog` must not restate the transport contract, and this file's ownership
      boundary is explicit in `skills/ptp-github-projects-mcp/SKILL.md` §*Ownership split*.
- [ ] **Step 4: Run the assertion from Step 1.** Expected: exit 1, no match.
- [ ] **Step 5: Verify no other bare verb crept in.** Run:
      `rg -c 'projects_list|projects_get|projects_write|mcp__' skills/ptp-backlog/SKILL.md`
      Expected: exit 1, no match.

## Task 12 — Final verification against `## Success criteria`

**Files:** none modified. Read-only verification.

- [ ] **Step 1 (criterion 1): the required set is three carriers and eight methods.** Run:
      `rg -c 'Honest caveat' skills/ptp-github-projects-mcp/SKILL.md` → expect no match; and
      `rg -c 'projects_list|projects_get|projects_write' skills/ptp-github-projects-mcp/SKILL.md`
      → expect a non-zero count.
- [ ] **Step 2 (criterion 2): the probe count and the method check.** Run:
      `rg -c '>= 3' skills/ptp-github-projects-mcp/SKILL.md` → expect a match;
      `rg -c '>= 8' skills/ptp-github-projects-mcp/SKILL.md` → expect **no** match; and
      `rg -c '`method` enum' skills/ptp-github-projects-mcp/SKILL.md` → expect a match.
- [ ] **Step 3 (criterion 3): `archiveReachable`.** Run:
      `rg -n 'resolved .list_project_items. tool' skills/ptp-github-projects-mcp/SKILL.md`
      → expect no match; and `rg -c 'generic free-text filter' skills/ptp-github-projects-mcp/SKILL.md`
      → expect a match.
- [ ] **Step 4 (criterion 4): the STOP message.** Read §*The label set is invariant at seven* and confirm
      the seven labels are still `server:`, `namespace:`, `required:`, `found:`, `missing:`,
      `likely cause:`, `repair:` in that order, that the example block renders all seven plus the
      unlabeled trailing line, and that `found:` carries both counts.
- [ ] **Step 5 (criterion 5): containment.** Run:
      `rg -l 'mcp__' README.md skills/ commands/` → expect **only**
      `skills/ptp-github-projects-mcp/SKILL.md`. Then run
      `rg -n 'list_project_fields|list_project_items|get_project_item|add_project_item|update_project_item|delete_project_item|list_projects|get_project\b' README.md skills/ commands/ --glob '!skills/ptp-github-projects-mcp/**'`
      and confirm every remaining hit presents the name as a **method**, never as a tool.
- [ ] **Step 6 (criterion 6): the live shape now yields `ready`.** Walk the rewritten algorithm by hand
      against §*Live evidence*: three carriers established, all eight required methods enumerated by
      their carriers' `method` enums → no read-tier method missing, no write-tier method missing →
      `ready`. Confirm this is the exact inverse of the `found: 0` in
      `openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/analysis.md`.
- [ ] **Step 7 (criterion 7): validation.** Run:
      `npx -y openspec validate 0047_01_backlog-projects-tool-shape-mismatch --strict`
      Expected: passes with no errors.
- [ ] **Step 8: Confirm nothing out of scope changed.** Run: `git status --short`
      Expected: modifications limited to `skills/ptp-github-projects-mcp/SKILL.md`,
      `skills/ptp-backlog/SKILL.md`, `README.md`, and this change folder. **Do not commit.**

---

## Rollback plan

Every edit is prose in tracked files, and no data, schema, or configuration is migrated — so rollback is
`git checkout -- skills/ptp-github-projects-mcp/SKILL.md skills/ptp-backlog/SKILL.md README.md`, which
restores the previous contract exactly. Nothing outside the working tree is touched: no MCP server is
reconfigured, no `.claude.json` is edited, the installed plugin cache at `~/.claude/plugins/cache/ptp/`
is untouched, and the shipped `openspec/specs/github-projects-mcp/spec.md` is not modified until
`/ptp:archive` syncs the delta. Reverting before archive therefore leaves the shipped spec already
correct-by-non-modification.

**The one non-reverting consequence** is that reverting restores a preflight that returns `found: 0`
against every live GitHub MCP server — i.e. rollback restores the bug. There is no partial rollback that
is better than either end state: Tasks 1–9 are one contract and must land or revert together, while
Tasks 10–11 are independently revertible documentation propagation.
