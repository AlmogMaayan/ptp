# Tasks — 0047_07_backlog-gh-write-path

> **For agentic workers:** implement task-by-task in the order given. Steps use checkbox (`- [ ]`)
> syntax for tracking. Source of truth: `brainstorm.md`, `proposal.md`, `design.md`, and `specs/` in
> this folder. `TLDR.md` is **not** an implementation input.

**Goal:** re-ground `ptp-backlog-write`'s W1/W2/W3 sequence on concrete `gh` CLI invocations, restore
`unresolved-create` / `unidentified` / the board scan / the orphan repair as **reachable**, narrow the
per-content-type premise to a per-carrier refusal on a real backend fact, and rewire the four writer
commands and the README onto that transport.

**Architecture:** prose only. One skill carries almost all of it
(`skills/ptp-backlog-write/SKILL.md`); four command files and one README section are re-wired **inside**
each command's single existing refusal contract. Four spec deltas in this folder record the contract and
are synced by `/ptp:archive`, not by these tasks.

**Tech Stack:** Markdown prose contracts. **This repository ships no test framework** — ptp is prose plus
a few workflow scripts — so every task's verification cycle is a `grep` / `Read` assertion, and task 16
runs the whole set plus `openspec validate --strict`. Run every command from the repository root,
`E:\git\AlmogMaayan\ptp`.

## Global Constraints

Every task's requirements implicitly include all of these.

- **This repository is the plugin's source of truth.** Edit only
  `E:\git\AlmogMaayan\ptp\{skills,commands,openspec/specs}\…` and `E:\git\AlmogMaayan\ptp\README.md`.
  **Never** edit `~/.claude/plugins/cache/ptp/...` — that is a mirror overwritten on plugin update.
- **Never commit, push, stage, merge, archive, or deploy.** No task ends in a commit.
- **Prose only.** No JavaScript, no workflow script, no executable gate, no MCP configuration edit.
- **NEVER run a `gh` command that writes.** Read-only verification (`gh --version`, `gh auth status`,
  `gh … --help`, `gh api graphql` read queries) is fine. Forbidden: `item-create`, `item-edit`,
  `item-add`, `item-archive`, `item-delete`, `field-create`, `project create/edit/delete/close/copy/
  link/unlink/mark-template`, and `gh auth refresh`.
- **Exactly one refusal contract per writer command.** Every wiring edit lands as a **condition inside**
  each command's existing `## The refusal contract — exactly one, and it names its own cause` section.
  Adding a second refusal block violates `openspec/specs/backlog-github-projects/spec.md` §*The read path
  installs every writer's refusal* and `0047_02`.
- **Add no new stage, no new journal outcome, and no new terminal verdict.** The sequence stays W1/W2/W3;
  the journal stays at **six** outcomes and **six** terminal verdicts.
- **Three identifiers, never conflated.** The entry `id` is the **`ProjectV2Item` node id** (`PVTI_…`).
  The **draft-issue content id** (`DI_…`) is a **dispatch coordinate, never an identity** — it never
  enters the entry model, `/ptp:backlog-edit`'s argument grammar, or any report as an identifier. The
  **project node id** (`PVT_…`) is W3's `--project-id`.
- **Cite `0047_05` and `0047_06` by role; restate neither.** `0047_05` owns the preflight verdicts, the
  exit-code classification and the shell-invocation contract; `0047_06` owns the read, the project node
  id, the `Status` field id and its option ids.
- **Naming the sibling skills.** Where a task says *the gh transport contract*, resolve the actual skill
  name by reading `openspec/changes/0047_05_backlog-gh-cli-transport/proposal.md` §Design (or the landed
  `skills/` folder) and use it. If that slice has not landed, write the role phrase followed by the slice
  id — e.g. *the gh transport contract (`0047_05_backlog-gh-cli-transport`)* — and never a placeholder.
- **Do not write into any sibling change folder** (`0047_01`, `0047_02`, `0047_05`, `0047_06`) or into
  `openspec/superseded/`.
- **Never restate an inherited contract** — the schema, the validator, writer eligibility, the transition
  table, the guards, the recovery machinery, the field mapping and the read path are cited, never copied.

---

### Task 1: Re-ground §*The constraint* on the gh transport

**Files:**
- Modify: `skills/ptp-backlog-write/SKILL.md` — §*The constraint* (around `:33–45`) and the delegation
  table under §*Purpose* (around `:21–28`)

**Interfaces:**
- Produces: the transport premise every later task cites — that the store's write surface is the `gh`
  CLI, owned by *the gh transport contract*.

- [x] **Step 1:** In §*The constraint*, keep the three verified backend facts but bind them to their
      source: fact 1 becomes *"`gh project item-edit`'s field-value route updates exactly one field value
      per invocation"*, fact 2 becomes *"`gh project item-create`'s only **content** inputs are `--title`
      and `--body`, so it writes no field value"*, fact 3 is unchanged. **Do not write that the command
      takes *only* those two flags** — it is also addressed by a positional project number and `--owner`
      and accepts the output-format flags, which task 2's W1 invocation passes; the load-bearing fact is
      that no *field value* can ride the create. Add the version the facts were verified at —
      **`gh` 2.89.0**.
- [x] **Step 2:** Leave the conclusion — *"there is no whole-document write on this store at any layer
      under any client"* — **byte-unchanged**. It is still a consequence of the three facts. **One
      trailing clause is narrowed**, because this slice records further verified backend facts below it:
      *"everything below follows from that and from nothing else"* is scoped to the **dispatch-ordering**
      derivation it was written for, and no longer claims to be the sole ground of everything in the file.
      Change nothing else in the paragraph.
- [x] **Step 3:** In the §*Purpose* delegation table, replace the `ptp-github-projects-mcp` row with a row
      delegating **the transport, its invocation mechanics, the capability preflight and its verdicts** to
      *the gh transport contract*. Update the frontmatter `description`'s matching clause identically.
- [x] **Step 4:** Verify no MCP transport owner survives in this file:
      `grep -n "ptp-github-projects-mcp\|add_project_item\|update_project_item\|list_project_fields\|projects_write" skills/ptp-backlog-write/SKILL.md`
      → **no matches**.
- [x] **Step 5:** Verify the version is recorded: `grep -n "2\.89\.0" skills/ptp-backlog-write/SKILL.md`
      → at least one match.

---

### Task 2: Bind W1, W2 and W3 to concrete `gh` invocations

**Files:**
- Modify: `skills/ptp-backlog-write/SKILL.md` — §*The ordered write sequence* (around `:60–91`) and
  §*Every recognized field is emitted — the store counterpart* (around `:150–166`)

**Interfaces:**
- Consumes: Task 1's transport premise.
- Produces: the three invocations tasks 3–7 and 11–14 refer to.

- [x] **Step 1:** Immediately after the existing three-row stage table, add a **dispatch table** giving
      one concrete invocation per stage, exactly as `design.md` §2 states:
      W1 = `gh project item-create <number> --owner <owner> --title <title> --body <body> --format json`;
      W2's title/body carriers = `gh project item-edit --id <DI_…> --title <title> --body <body> --format json`;
      W3 = `gh project item-edit --id <PVTI_…> --project-id <PVT_…> --field-id <…> --single-select-option-id <…> --format json`.
- [x] **Step 2:** State that **W2 has no other carrier in v1** — the mapping puts every non-`status` field
      on the title or the body — and that a future ptp-owned custom field would land there through the
      field-value route. Do **not** add such a field.
- [x] **Step 3:** State that `--project-id` is **not** a flag of `item-create`: the project is addressed
      positionally by number plus `--owner`.
- [x] **Step 4:** State that `--title` is **required by `gh`** on `item-create` and that this agrees with
      the schema's non-empty `title`, so it adds no new refusal.
- [x] **Step 5:** Leave the stage set, the `status`-last order, the deleted-identity-stage note and the
      disjointness claim **unchanged in substance**.
- [x] **Step 5a: resolve the empty-value rule against the two routes, because on this transport it now
      contradicts itself.** §*Every recognized field is emitted* says *"an **empty** value is written as a
      **field-value clear**, never as an empty string"*, while every mandatory `runBaseline` clear — the
      one a settling edit and `/ptp:backlog-continue`'s resume write both perform — rides the **body**.
      Split the rule by carrier, adding no new rule:
      - on a **board-field** carrier it **survives verbatim** and is presently **vacuous**, `Status`
        being the only such carrier and never written empty (so this contract dispatches **no `--clear`**
        in v1; `--clear` is reserved for a future ptp-owned custom field);
      - on the **body** carrier a "clear" is the **block key emitted with its empty value inside the
        composed body**, dispatched through the joint title/body route like every other body row — **not**
        a `--clear` invocation. The representation of that empty value is the field mapping's, cited from
        `ptp-backlog` and **not restated here**.
      State the backend reason the distinction cannot be blurred: `item-edit` tests `--clear` **before**
      the title/body route, so a `--clear` invocation would never reach the draft mutation at all.
- [x] **Step 6:** Verify: `grep -n "item-create\|item-edit" skills/ptp-backlog-write/SKILL.md` shows all
      three invocations, `grep -c "single-select-option-id" skills/ptp-backlog-write/SKILL.md` ≥ 1, and
      `grep -n "field-value clear" skills/ptp-backlog-write/SKILL.md` shows the rule **scoped by carrier**
      with no surviving sentence routing a body-carried empty value through `--clear`.

---

### Task 3: State that title and body are co-dispatched, with its three consequences

**Files:**
- Modify: `skills/ptp-backlog-write/SKILL.md` — §*A field is the unit of planning; a carrier is the unit
  of dispatch* (around `:167–219`), and, for step 4a's granularity sweep, §*The write journal*'s
  `dispatch` column (around `:505`), §*The six outcomes* (around `:574–588`), §*Fail-stop, never
  fail-forward* (around `:616–636`) and §*Rate limits, timeouts, and the ambiguity rule*'s
  mixed-verification bullet (around `:733–744`)

**Interfaces:**
- Consumes: Task 2's W1/W2 invocations.
- Produces: the joint-dispatch unit tasks 4 and 8 rely on.

- [x] **Step 1:** Add a subsection stating that **on this transport the item's title carrier and its body
      carrier are always dispatched together** — on W1 (`item-create`) and on W2 (`item-edit --title
      --body`) alike — generalizing the sentence the contract already applies to W1 (*"one carrier write
      of two carriers"*) from W1 to W2. Give the backend reason: `gh` puts both into one
      `UpdateProjectV2DraftIssueInput` and mutates once as `EditDraftIssueItem`.
- [x] **Step 2:** State consequence 1 — **both flags are always passed**, even when only one carrier has a
      planned row, because omitting one makes `gh` fetch and re-send the other **from its own read**,
      which would write a body ptp never composed. So the compose-from-a-fresh-read rule is
      **load-bearing, not prudent**.
- [x] **Step 3:** State consequence 2 — the **skip rule** takes the joint dispatch as its unit: the
      dispatch is omitted only when **every** planned row on **both** carriers is `skipped-identical`; a
      row whose own value already matched is still `skipped-identical` even when the joint dispatch went
      out for a sibling row on the other carrier.
- [x] **Step 4:** State consequence 3 — **halt propagation covers both carriers**: a pre-write-check halt
      marks every other non-`skipped-identical` row of **both** `not-dispatched` (nothing sent), while a
      dispatched-then-failed or dispatched-then-ambiguous joint write is shared by every planned row of
      **both** (they were sent). Note explicitly that the two rules stay **disjoint**.
- [x] **Step 4a:** **Sweep every outcome rule written at *carrier write* granularity and re-express it at
      *dispatch* granularity.** Before the co-dispatch, one dispatch carried exactly one carrier and the
      two words were interchangeable; they no longer are, and every such sentence now under-reaches — a
      halt or a failure on a body row would leave the joint dispatch's **title** rows with **no outcome
      at all**, which the *exactly one outcome per planned row* rule forbids. Visit **each** of these and
      change **only** the granularity word, adding no rule and removing none:
      1. §*The write journal*'s `dispatch` column (around `:505`) — *"the carrier write that carries this
         row, shared by every row of **that carrier**"* → shared by every row of **that dispatch**;
      2. §*The six outcomes*' first awkward boundary and the `not-dispatched` covers-exactly sentence
         (around `:574–588`) — *"every other non-`skipped-identical` row of **that carrier** is
         `not-dispatched` too, whatever its ordinal"* → of **that dispatch**. Keep the reason verbatim:
         without it an earlier sibling whose own check passed would carry no outcome and the partition
         would not be exhaustive — which is now **more** true, not less;
      3. §*Fail-stop, never fail-forward* (around `:620–630`) — its forward rule (*"the other changed
         rows of a failing carrier write were physically sent with it, so they take that write's
         outcome"*) and its backwards halt rule (*"the carrier write was never sent, so all its
         non-skipped rows are `not-dispatched`"*), both → **dispatch**. The section already declares
         propagation to be *"at DISPATCH granularity, never at row granularity"*, so this makes its
         wording agree with a claim it already makes;
      4. §*Rate limits, timeouts, and the ambiguity rule*'s **mixed-verification** bullet (around
         `:733–744`) — *"every planned row of **that carrier** is settled together as `unresolved`"* →
         of **that dispatch**, and the load-bearing sentence *"rows sharing a carrier share that write's
         outcome"* → *rows sharing a dispatch*. The rule itself — no split landing, `landed`+`failed`
         forbidden, the operation halts, the report names the mixed observation field by field — is
         **unchanged**.
      Leave the **carrier table's five rows**, the *carrier is the unit of dispatch* headline and the
      *a carrier write rewrites the whole carrier* premise **as they are**: title and body remain two
      carriers, and what changed is only that one dispatch may carry two of them. The **disjointness** of
      the fail-stop rules — *nothing sent* versus *sent and failed* — is **unchanged**.
- [x] **Step 5:** Leave the carrier table's five rows **unchanged** — title and body remain two carriers;
      only their dispatch is joint.
- [x] **Step 6:** Verify: the carrier table still lists five carriers
      (`grep -n "the item's content \*\*title\*\*\|the item \*\*body\*\*" skills/ptp-backlog-write/SKILL.md`
      both match), and `grep -n "co-dispatch\|dispatched together" skills/ptp-backlog-write/SKILL.md`
      matches.

---

### Task 4: Bind the compose read, and introduce the draft-issue dispatch coordinate

**Files:**
- Modify: `skills/ptp-backlog-write/SKILL.md` — §*A carrier write is composed from a fresh read of the
  carrier* (around `:288–327`)

**Interfaces:**
- Consumes: Task 3's joint dispatch.
- Produces: the `DI_` coordinate rule task 9 scopes its refusal against.

- [x] **Step 1:** State that for the **title/body** carriers the compose read is **one `gh api graphql`
      node read** of the item, selecting `content { __typename … on DraftIssue { id title body } }`. State
      the shape precisely: the **content type returns for every content type**, while the **`id`, `title`
      and `body` return inside the `DraftIssue` fragment only** — which is correct, a non-draft being
      **refused on the type before anything is composed**, so it needs neither a coordinate nor carrier
      contents. Also state the two spellings and the one value set: `__typename` on the GraphQL
      surface this read uses, `type` on the `--format json` surface `0047_06` reads, both carrying the same
      three literals `DraftIssue` / `Issue` / `PullRequest`, over which task 9's table is written. Do
      **not** name `__typename` as a key of a `--format json` payload or `type` as a GraphQL selection.
- [x] **Step 2:** State its three purposes: the carrier contents carried through verbatim; the **`DI_`
      dispatch coordinate** `item-edit`'s title/body route requires; and the **content type** on which the
      per-content-type refusal (task 9) is decided **immediately before dispatch**, catching a card
      converted from draft to issue after the snapshot.
- [x] **Step 3:** State that the coordinate is a **dispatch coordinate, never an identity** — it never
      enters the entry model, `/ptp:backlog-edit`'s argument grammar, or any report as an identifier —
      and that the entry `id` remains the `PVTI_` node id.
- [x] **Step 4:** State why the coordinate is **not** taken from the pre-dispatch snapshot or from a
      read-path handle: a snapshot-era coordinate goes stale exactly where staleness is destructive — a
      card converted from draft to issue between snapshot and dispatch would otherwise be written through
      a `DI_` id that no longer addresses it. `0047_06` **does** publish this value as its handle-table
      cell `draftIssueId` (from `item-list --format json`'s `.items[].content.id`); state that it may be
      taken as a **hint** and that the compose read remains **authoritative**. Do **not** write that the
      read path cannot publish it — `design.md` §0.6 F5 establishes that it can.
- [x] **Step 5:** Keep the *"not a third check"* claim and the compose read's **failure path** unchanged
      in substance — bounded read retries, then a halt **before** that dispatch, a report naming **the
      carrier whose compose read could not be completed** rather than a difference, and the verdict
      `refused` where nothing had been dispatched and `uncommitted-partial` otherwise. **One wording
      change only, and it is not a substance change:** the clause reading *"every non-`skipped-identical`
      row of the **carrier** `not-dispatched`"* becomes *"of the **joint dispatch**"*, because under task
      3 a compose-read failure on either of the title/body carriers stops **one** dispatch carrying
      **both**; leaving it carrier-scoped would leave the sibling carrier's rows with no outcome, which
      the *exactly one outcome per planned row* rule forbids. The report still names the **carrier**.
- [x] **Step 6:** Verify: `grep -n "DI_" skills/ptp-backlog-write/SKILL.md` matches, and
      `grep -n "dispatch coordinate" skills/ptp-backlog-write/SKILL.md` matches.

---

### Task 5: State the composed-body emission obligations

**Files:**
- Modify: `skills/ptp-backlog-write/SKILL.md` — a new subsection under §*A carrier write is composed from
  a fresh read of the carrier*

**Interfaces:**
- Consumes: Task 2's W1/W2 invocations.

- [x] **Step 1:** State that `item-create` and `item-edit` expose **no `--body-file`**, so the composed
      body must arrive as an **argv element**, and that it carries a blank line, the two HTML-comment
      sentinels, a fenced JSON block, and any preserved post-`end` text — so backticks, `$`, backslashes
      and newlines are ordinary content.
- [x] **Step 2:** State the five obligations verbatim from `design.md` §4: exactly one argument;
      byte-identical except for **trailing** newlines; **LF only**; **no shell expansion applied to any
      byte**; a **nonce** delimiter whose absence is **verified before dispatch**, a collision
      **refusing** rather than truncating.
- [x] **Step 3:** State that W1's `--body` and W2's `--body` are bound **identically**.
- [x] **Step 4:** Name the shell-only realization — a single-quoted heredoc inside a command substitution
      — and state that where *the gh transport contract* offers a dispatch not passing through a shell,
      **that supersedes the realization while the obligations still bind**. Do not restate that contract's
      quoting rules.
- [x] **Step 5:** Record the rejected alternative — a temp file plus `--body "$(cat <file>)"` — with its
      genuine advantage (no delimiter collision) and its rejection ground (it writes composed backlog
      content to disk and creates an artifact a reader can mistake for the second store `ptp-backlog`
      forbids).
- [x] **Step 6:** Verify: `grep -n "argv\|--body-file\|LF" skills/ptp-backlog-write/SKILL.md` matches, and
      `grep -n "nonce" skills/ptp-backlog-write/SKILL.md` matches.

---

### Task 6: Resolve the selected `Status` option **name** to an option **id**

**Files:**
- Modify: `skills/ptp-backlog-write/SKILL.md` — §*Which `Status` option the commit writes* and §*The
  commit refuses when the resolved row does not identify exactly one board option* (around `:221–286`)

**Interfaces:**
- Consumes: Task 2's W3 invocation.

- [x] **Step 1:** Leave the **by-name selection rule byte-unchanged in substance**, including its three
      properties (deterministic, user-controlled, correct on a README-shaped board) and the rejection of
      *always write the row's first name*.
- [x] **Step 2:** Append **one** resolution step: the option **id** is the `id` of the entry in the read
      path's published `Status` options whose `name` **normalizes** to the selected name, under the same
      trimmed, case-insensitive normalization. Cite the read path (`0047_06`) as the source, by role.
- [x] **Step 3:** State explicitly that the **zero-match and ambiguous-match refusal is untouched** —
      evaluated over **names**, on the **pre-dispatch snapshot**, **before W1** — so no stage, verdict or
      ordering concept moves.
- [x] **Step 4:** Add **one** fail-closed leaf: a name that matches an option for which the read published
      **no id** refuses **before W1**, naming the option and the missing id. State that it is **not** the
      ambiguity refusal and **not** the no-op refusal, and must never be reported as either.
- [x] **Step 5:** Restate the existing absolute that board option **order, position and colour** stay
      unread, and add that the option id is a **consequence** of the selected name and never an
      alternative selection key.
- [x] **Step 6:** Verify: `grep -n "before W1" skills/ptp-backlog-write/SKILL.md` still matches the
      refusal placement, and `grep -n "option id\|option \*\*id\*\*" skills/ptp-backlog-write/SKILL.md`
      matches.

---

### Task 7: State W1's node-id capture and the ambiguity boundary

**Files:**
- Modify: `skills/ptp-backlog-write/SKILL.md` — §*An ambiguous creation is the one exception* (around
  `:759–770`) and §*Rate limits, timeouts, and the ambiguity rule* (around `:721–753`)

**Interfaces:**
- Consumes: Task 2's W1 invocation.
- Produces: the ambiguity boundary task 8's scan consumes.

- [x] **Step 1:** State that `item-create --format json` publishes `{"id","title","body","type"}` and that
      `.id` is the **`ProjectV2Item` node id** — the entry's `id`.
- [x] **Step 2:** State the three-way capture boundary as a table: exit 0 with parseable JSON and a
      **non-empty `.id`** → **captured**, every `unidentified` journal row **rebound**, the report saying
      they were rebound; an exit *the gh transport contract* classifies as **unambiguously
      pre-application** → the contract's **existing bounded retry with backoff** first and, **on its
      exhaustion**, the existing **`failed`** row with **no scan**; **anything else** — a non-zero
      exit that is not unambiguously pre-application, a timeout, a killed process, unparseable stdout,
      valid JSON carrying no `.id` — → an **ambiguous W1** routed to the board scan.
- [x] **Step 2a:** State why the second row **keeps** the inherited retry instead of narrowing it — a
      failure that provably performed no mutation cannot yield a second card, so the retry prohibition
      does not reach it — and that the two rows stay **disjoint**, the retry being licensed **only** by
      the unambiguous-pre-application classification the third row is defined by the absence of. Add
      **no** new retry rule, change **no** bound, and leave the boundary three-way.
- [x] **Step 3:** Give the reason the third row is broad: a create that landed and whose response was lost
      is **indistinguishable** from one that never landed, and `gh` exiting non-zero *after* the mutation
      succeeded is an ordinary way to reach that state.
- [x] **Step 4:** Keep the **retry prohibition** on an ambiguous create unchanged, and state that it is
      the existing *never retry an ambiguous outcome* rule reaching its one non-field-write case.
- [x] **Step 5:** Verify: `grep -n "unambiguously pre-application" skills/ptp-backlog-write/SKILL.md`
      matches, and `grep -n "rebound" skills/ptp-backlog-write/SKILL.md` matches.

---

### Task 8: Bind the board scan to `item-list` and add the completeness test

**Files:**
- Modify: `skills/ptp-backlog-write/SKILL.md` — §*The board scan* and §*"Bounded" bounds the effort, never
  the conclusion* (around `:772–830`)

**Interfaces:**
- Consumes: Task 7's ambiguity boundary.

- [x] **Step 1:** Bind the scan to
      `gh project item-list <number> --owner <owner> --limit <N> --format json`, still read **against the
      snapshot's pre-existing match set, never in isolation**, with the three-row resolution table
      unchanged.
- [x] **Step 2:** Add the completeness obligation: a scan may yield the **`failed`** row **only** where it
      enumerated **every** item, established by **`length(.items) == .totalCount`** on the same response.
- [x] **Step 3:** Name the concrete hazard: `item-list`'s `--limit` **defaults to 30**, so a scan run
      without an explicit limit on a larger board is an **incomplete** enumeration and SHALL yield
      **`unresolved-create`**, never `failed`. State the **remedy** alongside it — the scan passes an
      **explicit `--limit` sufficient for the board**, and a response failing the completeness test is
      **re-enumerated at a limit at least that response's own `.totalCount`** before any conclusion is
      drawn — and state that this is **not** a retry, the scan being a read: the
      never-retry-an-ambiguous-outcome rule governs re-dispatching the create and is untouched, and
      `unresolved-create` stays the floor where completeness still cannot be established.
- [x] **Step 4:** State that the **match predicate is unchanged** — the composed title and body W1 was
      dispatched with — and that `item-list --format json` publishes both, so the comparison needs no
      extra call.
- [x] **Step 5:** Leave the two named residuals (an identically-composed human card; a human editing the
      just-created card) unchanged.
- [x] **Step 6:** Verify: `grep -n "totalCount" skills/ptp-backlog-write/SKILL.md` matches, and
      `grep -n "limit" skills/ptp-backlog-write/SKILL.md` shows the default-30 hazard.

---

### Task 9: Re-ground the per-content-type premise as a per-carrier refusal

**Files:**
- Modify: `skills/ptp-backlog-write/SKILL.md` — §*Two premises this contract is claimed under*, premise 2
  (around `:1069–1084`)

**Interfaces:**
- Consumes: Task 4's `__typename` from the compose read.
- Produces: the refusal ground tasks 11–14 wire into each command.

- [x] **Step 1:** Replace premise 2's abstract table with the fact table: **DraftIssue** →
      `gh project item-edit --id <DI_…> --title … --body …`, one mutation, both flags, no `--project-id`;
      **Issue** and **PullRequest** → **no in-board path**, the route refusing a non-`DI_` id by explicit
      prefix check.
- [x] **Step 2:** State that the field-value route carries **no `DI_` check**, so an issue- or PR-backed
      entry is **`Status`-writable and body-unwritable**.
- [x] **Step 3:** **Narrow the refusal from entry scope to carrier scope**: it fires **iff the operation
      plans a row on the title or body carrier**. State the four consequences —
      `/ptp:backlog-edit`'s pure status transitions still work; its `title`/`description`/`notes` edits
      refuse; **every settling edit refuses**, the mandatory `runBaseline` clear being a body row; and the
      runner's **take is refused before dispatch**, WRITE 0 writing `runBaseline` with `status`, so the
      epic lands in the runner's **existing `take-failed` bucket** and no new machinery is added.
- [x] **Step 4:** State that the refusal names the **content type**, the **carrier**, the **entry fields
      riding it** and the **missing in-board mutation**, and offers **no workaround ptp performs**.
- [x] **Step 5:** Record the rejection of `gh issue edit` / `gh pr edit` **as a decision**: they write a
      real repository issue or pull request **outside the board** — the blast radius this premise already
      flags — and need repository coordinates the board read does not publish.
- [x] **Step 6:** Verify: `grep -n "DraftIssue" skills/ptp-backlog-write/SKILL.md` matches, and
      `grep -n "gh issue edit" skills/ptp-backlog-write/SKILL.md` matches (as a rejection).

---

### Task 10: Re-derive `unresolved-create`, `unidentified`, the scan and the orphan as **reachable**

**Files:**
- Modify: `skills/ptp-backlog-write/SKILL.md` — §*The six terminal verdicts* (around `:648–708`), §*The
  write journal*'s `unidentified` paragraphs (around `:527–550`), and §*The orphan repair* (around
  `:832–872`)

**Interfaces:**
- Consumes: Tasks 7 and 8.

- [x] **Step 1:** Add a short **reachability table** naming, for W1, the journal's `unidentified` value,
      the board scan, `unresolved-create` and the orphan repair, **how each is reached** on this
      transport, and stating that `0047_04`'s opposite unreachable-by-construction derivation is
      **reversed**.
- [x] **Step 2:** State that `committed-partial` **remains** unreachable, by the untouched backstop
      refusal, so exactly one construct keeps its derived-unreachable status.
- [x] **Step 3:** Confirm the journal still enumerates **six** outcomes and **six** terminal verdicts,
      unchanged in number, name and meaning. Add none, remove none, rename none.
- [x] **Step 4:** Leave the **orphan repair's shape and its single repair** unchanged — `Status` unset is
      a `malformed-entry` on `status`, structural, the ready set withheld; the repair is set `Status` to
      `backlog` or `/ptp:backlog-edit` against the node id; the payload-restore step stays **vacuous**
      because `item-create` carries title and body; where the enumeration did not complete the report
      names every observed candidate and says so.
- [x] **Step 5:** Verify the counts:
      `grep -c "^| \`landed\`\|^| \`landed (verified by re-read)\`\|^| \`skipped-identical\`\|^| \`failed\`\|^| \`not-dispatched\`\|^| \`unresolved\` " skills/ptp-backlog-write/SKILL.md`
      returns **6**, and the terminal-verdict table still lists `complete`, `refused`,
      `uncommitted-partial`, `uncommitted-partial (orphan item)`, `unresolved-create`,
      `unresolved-commit`.
- [x] **Step 6:** Verify: `grep -n "reachable" skills/ptp-backlog-write/SKILL.md` matches the new table.

---

### Task 11: Rewire `/ptp:backlog-add`

**Files:**
- Modify: `commands/backlog-add.md` — §*The refusal contract* (`:16–35`) and step 4.3 (`:94–109`)

**Interfaces:**
- Consumes: Tasks 1, 2, 7, 9.

- [x] **Step 1:** In the refusal contract, replace the `ptp-github-projects-mcp` citation with *the gh
      transport contract*, keeping the verdict names `read-only` and `unavailable` unchanged.
- [x] **Step 2:** Re-word the content-type ground onto task 9's table and **scope it to an operation that
      plans a title or body row**. Keep it a **condition inside** this one refusal contract.
- [x] **Step 3:** In step 4.3, re-ground the existing *"a creation is two dispatches"* note on
      `item-create` (title **and** body in one dispatch) plus the `Status` commit, and state that the
      node id arrives **with the item** from `--format json`.
- [x] **Step 4:** Leave the `unresolved-create` / `unresolved-commit` report-scoping paragraphs in step
      4.4 **unchanged** — they were already correct and are now reachable.
- [x] **Step 5:** Verify exactly one refusal contract survives:
      `grep -c "^## The refusal contract" commands/backlog-add.md` → **1**; and
      `grep -n "ptp-github-projects-mcp" commands/backlog-add.md` → **no matches**.

---

### Task 12: Rewire `/ptp:backlog-edit`

**Files:**
- Modify: `commands/backlog-edit.md` — §*The refusal contract* (`:23–42`)

**Interfaces:**
- Consumes: Tasks 1, 3, 9.

- [x] **Step 1:** Replace the `ptp-github-projects-mcp` citation with *the gh transport contract*, verdict
      names unchanged.
- [x] **Step 2:** Re-word the content-type ground onto task 9's table, scoped to an operation planning a
      title or body row, as a **condition inside** this one refusal contract.
- [x] **Step 3:** Add one sentence to the same contract stating that this command's `title` /
      `description` / `notes` edits and **every settling edit** ride the co-dispatched title/body route
      and therefore refuse on an issue- or PR-backed entry, while its **pure status transitions still
      work** there.
- [x] **Step 4:** Change nothing in *Argument grammar*, *Steps*, *Delegated methodology*, *Report
      obligations* or *Hard rules*.
- [x] **Step 5:** Verify: `grep -c "^## The refusal contract" commands/backlog-edit.md` → **1**; and
      `grep -n "ptp-github-projects-mcp" commands/backlog-edit.md` → **no matches**.

---

### Task 13: Rewire `/ptp:backlog-run`

**Files:**
- Modify: `commands/backlog-run.md` — §*The refusal contract* (`:13–31`) and precondition 3 (`:45–50`)

**Interfaces:**
- Consumes: Tasks 1, 3, 9.

- [x] **Step 1:** Replace both `ptp-github-projects-mcp` citations — in the refusal contract and in
      precondition 3 — with *the gh transport contract*, keeping the verdict names and the
      verdict-disposition-table delegation to `ptp-backlog-run` unchanged.
- [x] **Step 2:** Re-word the content-type ground onto task 9's table, scoped to an operation planning a
      title or body row, as a **condition inside** this one refusal contract.
- [x] **Step 3:** Add one sentence stating that **WRITE 0**'s `runBaseline` write-back and WRITE 1 /
      WRITE 2's body writes ride the co-dispatched title/body route, so an issue- or PR-backed entry's
      **take is refused before dispatch** and the epic lands in the runner's **existing `take-failed`
      bucket** under its existing `store-write halt` terminal state — **no new bucket, terminal state,
      verdict or skip-and-continue behaviour** — while each write group's `status` commit uses the
      field-value route.
- [x] **Step 4:** Leave the three aborting preconditions, their order, and the one-branch-guard rule
      unchanged.
- [x] **Step 5:** Verify: `grep -c "^## The refusal contract" commands/backlog-run.md` → **1**; and
      `grep -n "ptp-github-projects-mcp" commands/backlog-run.md` → **no matches**.

---

### Task 14: Rewire `/ptp:backlog-continue`

**Files:**
- Modify: `commands/backlog-continue.md` — §*The refusal contract* (`:26–44`) and precondition 2 (`:61–64`)

**Interfaces:**
- Consumes: Tasks 1, 3, 9.

- [x] **Step 1:** Replace both `ptp-github-projects-mcp` citations with *the gh transport contract*,
      verdict names and the `ptp-backlog-run` verdict-disposition-table delegation unchanged.
- [x] **Step 2:** Re-word the content-type ground onto task 9's table, scoped to an operation planning a
      title or body row, as a **condition inside** this one refusal contract.
- [x] **Step 3:** Add one sentence stating that the **resume write**'s `runBaseline` clear rides the
      co-dispatched title/body route while its `done` commit uses the field-value route, so an issue- or
      PR-backed target refuses at the same point every other body write does.
- [x] **Step 4:** Leave target selection, the bare/issue-text split, and the three ordered preconditions
      unchanged.
- [x] **Step 5:** Verify: `grep -c "^## The refusal contract" commands/backlog-continue.md` → **1**; and
      `grep -n "ptp-github-projects-mcp" commands/backlog-continue.md` → **no matches**.

---

### Task 15: State the restored write surface in the README

**Files:**
- Modify: `README.md` — the backlog section covering `/ptp:backlog-add`, `/ptp:backlog-edit`,
  `/ptp:backlog-run`, `/ptp:backlog-continue`

**Interfaces:**
- Consumes: Task 9's content-type table.

- [x] **Step 1:** Add a short paragraph stating the write surface plainly: the backlog board is written
      through the **`gh` CLI**; creation and title/body updates work on **draft-issue** entries; an
      **issue- or PR-backed** entry is **`Status`-writable only**, its body having no in-board write path.
- [x] **Step 2:** State that Projects v2 access needs the token scopes `read:project` to read and
      `project` to write, and that ptp **never runs `gh auth refresh`** — obtaining the scope is a user
      action. Do not restate the preflight.
- [x] **Step 3:** Do not spell any `mcp__…__` literal, and do not restate the write sequence, the journal
      or any refusal's full text.
- [x] **Step 4:** Verify: `grep -n "read:project" README.md` matches, and
      `grep -n "mcp__" README.md` → **no matches**.

---

### Task 16: Full verification against the success criteria

**Files:**
- Read-only across `skills/ptp-backlog-write/SKILL.md`, the four `commands/backlog-*.md`, `README.md`,
  and this change folder.

- [x] **Step 1 (criteria 1, 11):** `npx -y openspec validate 0047_07_backlog-gh-write-path --strict`
      passes; and
      `grep -n "ptp-github-projects-mcp\|add_project_item\|update_project_item" skills/ptp-backlog-write/SKILL.md commands/backlog-*.md`
      → **no matches**.
- [x] **Step 2 (criteria 1, 2):** all three stage invocations appear in
      `skills/ptp-backlog-write/SKILL.md`, and the co-dispatch statement plus its three consequences are
      present. **Also confirm task 3 step 4a's granularity sweep is complete.** Run
      `grep -n "carrier write\|of that carrier\|of the carrier\|sharing a carrier" skills/ptp-backlog-write/SKILL.md`
      and read **every** hit: each surviving *carrier*-scoped phrase must be one that is genuinely about a
      **carrier** (the carrier table, *a carrier write rewrites the whole carrier*, *a carrier is
      unwritable in part*), and **no** surviving phrase may scope a row's **outcome** to a carrier where
      the joint title/body dispatch would leave the sibling carrier's rows unaccounted for. Confirm the
      five sites — the journal's `dispatch` column, the backwards-halt boundary and its
      `not-dispatched` covers-exactly sentence, fail-stop's two rules, mixed verification, and the
      compose read's failure path — all read at **dispatch** granularity, that the two fail-stop rules
      are still **disjoint**, and that every planned row still carries **exactly one** outcome.
- [x] **Step 3 (criterion 3):** `grep -n "DI_" skills/ptp-backlog-write/SKILL.md commands/backlog-*.md`
      shows the coordinate described only as a **dispatch coordinate**; **no** occurrence calls it an
      identity, and **no** artifact routes a `PVTI_` id to `--title`/`--body`.
- [x] **Step 4 (criteria 4, 5):** the three-way capture boundary is stated as **one** table, in **one**
      section, with its three dispositions and no fourth; and **one named canonical subsection** carries
      **all five** body-emission obligations together and states that W1's `--body` and W2's `--body` are
      bound identically. Neither is checked by counting occurrences of a phrase — the obligation terms
      necessarily recur wherever a `--body` is named — but by confirming there is **one** normative home
      for each and that no **second** statement of either **diverges** from it. The retry prohibition on
      an ambiguous create survives.
- [x] **Step 5 (criteria 6, 7):** the reachability table is present; the journal still enumerates **six**
      outcomes and **six** terminal verdicts; `committed-partial` is still the sole derived-unreachable
      construct; and both `length(.items) == .totalCount` and the `--limit` default of 30 appear.
- [x] **Step 6 (criteria 8, 9):** the by-name selection rule is unchanged in substance, its
      zero/ambiguous refusal still fires **before W1**, the missing-id leaf is distinguished from it, and
      the content-type table names DraftIssue writable with Issue/PullRequest `Status`-only.
- [x] **Step 7 (criterion 10):** `grep -c "^## The refusal contract" commands/backlog-add.md
      commands/backlog-edit.md commands/backlog-run.md commands/backlog-continue.md` returns **1** for
      each file. **The heading count alone does not establish the invariant** — a refusal block added
      under a different heading, or an unheaded refusal paragraph elsewhere in the file, passes it — so
      also run `grep -n "refus" commands/backlog-*.md` and **read every hit**, confirming that each one
      is either inside that single section or a mere cross-reference to it, and that this slice's two
      grounds (the preflight verdict, the content type) were added as **conditions inside** the existing
      section rather than as prose of their own. `README.md` states the write surface and the
      per-content-type limit.
- [x] **Step 8 (criterion 12):** `grep -rn "backlog.json\|local backlog file" skills/ptp-backlog-write/SKILL.md commands/backlog-*.md`
      introduces **no** new fallback; no compensating write, no `gh issue edit` / `gh pr edit` dispatch,
      and no refusal offering a workaround ptp performs has been added.
- [x] **Step 9:** Confirm **no `gh` write command was run** during implementation, and that nothing under
      `~/.claude/plugins/cache/ptp/`, `openspec/superseded/`, or any sibling change folder was modified.
