# Tasks — 0048_03_backlog-write-non-draft-body

> **For agentic workers:** implement task-by-task in the order given. Steps use checkbox (`- [ ]`)
> syntax for tracking. Source of truth: `proposal.md`, `design.md`, and `specs/` in this folder.

**Goal:** widen `ptp-backlog-write`'s payload stage so it can write the title and body carriers on
**every** board content type — extending the compose read, adding a per-content-type route to the WRITE 2
dispatch table, re-deriving the joint-dispatch invariant per content type, retiring the per-carrier
refusal with its four consequences and premise 2's `none in-board` rows, and replacing the
`gh issue edit` / `gh pr edit` rejection with an honest recorded reversal that states the repository blast
radius.

**Architecture:** prose only. One file carries the whole change —
`E:\git\AlmogMaayan\ptp\skills\ptp-backlog-write\SKILL.md`. The two spec deltas in this folder record the
contract and are synced by `/ptp:archive`, not by these tasks.

**Tech Stack:** Markdown prose contracts. **This repository ships no test framework**, so every task's
verification cycle is a `grep` / `Read` assertion, and the final task runs the whole set plus
`openspec validate --strict`. Run every command from the repository root, `E:\git\AlmogMaayan\ptp`.

## Global Constraints

Every task's requirements implicitly include all of these.

- **This repository is the plugin's source of truth.** Edit only
  `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-write\SKILL.md`. **Never** edit
  `~/.claude/plugins/cache/ptp/...` — that is a mirror overwritten on plugin update.
- **Never commit, push, stage, merge, archive, or deploy.** No task ends in a commit.
- **Prose only.** No JavaScript, no workflow script, no executable gate, no configuration edit.
- **Never restate an inherited contract.** The mutation's argument construction, its body-emission rules
  and its token-scope preflight decision are `0048_01`'s; the read path's handle table is `0048_02`'s; the
  schema, validator, transition table, guards, recovery machinery and field mapping are `ptp-backlog`'s.
  Cite, never copy.
- **Do not touch the consumer surface.** `commands/backlog-*.md`, `README.md`, and the `backlog-run` /
  `backlog-continue` specs are `0048_04`'s.
- **The six outcomes and six terminal verdicts are frozen** — unchanged in number, name and meaning. No
  task adds, removes or renames one. The same holds for the three write stages and the five carriers.

## Task 1 — Widen the compose read's selection to every content type

**File:** `skills/ptp-backlog-write/SKILL.md`, §*What the compose read is, concretely, for the title/body
carriers*.

- [x] Replace the selection block so it reads
      `content { __typename ... on DraftIssue { id title body } ... on Issue { id title body } ... on PullRequest { id title body } }`.
- [x] Rewrite the paragraph beginning **"The shape is precise and the asymmetry is deliberate"**: the
      asymmetry is **retired**, its justification (a non-draft item being refused before anything is
      composed) having been retired with the refusal. State that `__typename` and the `id` / `title` /
      `body` triple now come back for **every** content type.
- [x] Keep the **two spellings, one value set** paragraph verbatim — `__typename` on GraphQL, `type` on
      `--format json`, the same three literals — and keep the prohibition on naming either key on the
      other surface.
- [x] Rewrite **purpose 3** of the three-purposes list: the content type is still established
      **immediately before dispatch**, but it now **selects the payload route** instead of deciding a
      refusal. Keep the stated reason for the placement (catching a card converted after the snapshot)
      word for word in substance.
- [x] Generalize **"The `DI_` id is a dispatch coordinate, never an identity"** to *the content node id*,
      covering all three content types. Keep the entry `id` as the `PVTI_` item node id, keep the ban on
      the coordinate entering the entry model, the argument grammar, or any report.
- [x] Generalize the **hint** paragraph: `0048_02`'s handle-table cells publish a content node id for
      every content type and may be consumed as a **hint**; the compose read stays **authoritative**.
- [x] Leave the **not a third check** claim, the **failure path** paragraph and the **residual** paragraph
      unchanged in substance.

**Verify:** `grep -n "on Issue { id title body }" skills/ptp-backlog-write/SKILL.md` matches; `grep -n
"asymmetry is deliberate" skills/ptp-backlog-write/SKILL.md` returns nothing; `grep -c "PVTI_"
skills/ptp-backlog-write/SKILL.md` is unchanged or higher.

## Task 2 — Give WRITE 2's dispatch table a per-content-type route

**File:** `skills/ptp-backlog-write/SKILL.md`, §*The dispatch table — one concrete invocation per stage*.

- [x] Split the **W2 — the title/body carriers** row into three, one per content type: the draft route
      (`gh project item-edit --id <DI_…> --title --body --format json`, unchanged), and the `Issue` and
      `PullRequest` routes through `0048_01`'s admitted `gh api graphql` content mutation
      (`updateIssue` / `updatePullRequest`), each **addressed by the content node id**.
- [x] State that the route is chosen from the **content type the compose read observed**, never from the
      snapshot.
- [x] Leave **W1** and **W3** rows untouched, and state explicitly that `Status` stays on the
      **field-value route for all three content types**.
- [x] Extend the identifier-by-role paragraph so the content node id joins `PVTI_`, `DI_` and `PVT_` with
      its role named and its source (the compose read) stated, and so no two are confusable.
- [x] Add the **two fail-closed leaves** — an **unrecognized content type** (no route) and a **routable
      content type whose content node id the read did not return** (a **transport defect**, no address) —
      both refusing **before** dispatch on that carrier, with the existing verdicts (`refused` where
      nothing had been dispatched, `uncommitted-partial` otherwise) and **no new verdict, outcome or
      stage**.
- [x] Keep **"W2 has no other carrier in v1"** and the `--project-id` / non-empty-title paragraphs.
- [x] Note in the journal's `dispatch` column description that the cell names the **route** that carried
      the row.
- [x] In §*The constraint*, add the content mutation to the recorded backend facts **by citation to
      `0048_01`** — do not restate its verification. Leave the three existing verified facts and the
      "no whole-document write at any layer" conclusion untouched.

**Verify:** `grep -n "updateIssue\|updatePullRequest" skills/ptp-backlog-write/SKILL.md` matches in the
dispatch table; the file still contains exactly one W1 row and one W3 row.

## Task 3 — Re-derive the joint-dispatch invariant per content type

**File:** `skills/ptp-backlog-write/SKILL.md`, §*On this transport the title and body carriers are
dispatched together*.

- [x] Restate the headline so **one dispatch carries both carriers on every content type**, each named
      route carrying both in a single mutation.
- [x] Split **consequence 1**. Keep *both flags are always passed* for the **draft** route with its
      existing ground (`gh` fetches and re-sends an omitted flag from its own read). For the **content
      mutation** route, state that an omitted input field is left **unchanged**, so **only the carriers
      with a planned row are sent** — and record the rejected alternative (*send both everywhere, for
      uniformity*) with its cost: an extra edit of a live repository object no instruction asked for.
- [x] Keep the compose-from-a-fresh-read rule **load-bearing** wherever a value **is** sent for a carrier
      with no planned row.
- [x] Leave **consequence 2** (the skip rule's unit) and **consequence 3** (halt propagation) in substance,
      re-reading them at **dispatch** granularity so a dispatch carrying one carrier's rows is covered.
- [x] Leave the **what does not change** paragraph (title and body remain two carriers; the five-row
      carrier table stands) and the **why every outcome rule is written at dispatch granularity**
      paragraph intact.
- [x] In §*Rate limits, timeouts, and the ambiguity rule*, state that the **mixed-verification** rule is
      unchanged and that its re-read now has a readable surface on **all three** content types, the
      compose read returning a title and a body for each.

**Verify:** `grep -n "skipped-identical" skills/ptp-backlog-write/SKILL.md | wc -l` is not lower than
before the task; the six outcome names and six verdict names are each still present exactly once in their
tables.

## Task 4 — Retire premise 2's `none in-board` rows, the per-carrier refusal, and its four consequences

**File:** `skills/ptp-backlog-write/SKILL.md`, §*Two premises this contract is claimed under*, premise 2.

- [x] Rewrite the per-content-type table so **no row records an absent title/body path**: draft keeps its
      item-edit route; `Issue` and `PullRequest` carry the content mutation addressed by the content node
      id; all three keep the field-value `Status` route.
- [x] Delete **"The refusal is therefore per CARRIER, not per entry"** and its *fires IFF* rule.
- [x] Delete the **four consequences** block. In its place, state that an issue- or PR-backed entry's
      `title` / `description` / `notes` edits, its **settling edits** and the runner's **take** are now
      ordinary writes — and state explicitly that **no bucket, terminal state, verdict or
      skip-and-continue behaviour is removed**: the runner's `take-failed` bucket and its `store-write
      halt` terminal state stand for genuine transport failures, and only the content-type **cause** stops
      routing into them.
- [x] Delete **"The refusal names the content type, the carrier, the entry fields riding it, and the
      missing in-board mutation"** — there is no missing mutation to name — and point instead at the two
      fail-closed leaves from task 2.
- [x] Delete or rewrite the sentence **"an issue- or PR-backed entry is `Status`-writable and
      body-unwritable"**; no artifact may say a content type is body-unwritable.
- [x] Leave **premise 1** (creation does not populate `Status`) entirely untouched.
- [x] In §*Every recognized field is emitted*, extend the `--clear` justification: on the draft route the
      clear flag is tested **before** the title/body route, and on the content-mutation route there is
      **no clear flag at all** — so on neither route can a body-carried clear be expressed as one. The
      board-field rule and its vacuity are unchanged.

**Verify:** `grep -n "none in-board\|body-unwritable\|per CARRIER" skills/ptp-backlog-write/SKILL.md`
returns nothing.

## Task 5 — Replace the rejection with an honest recorded reversal

**File:** `skills/ptp-backlog-write/SKILL.md`, the closing paragraph of premise 2.

- [x] Replace **"Rejected, as a decision rather than as an absence: `gh issue edit` / `gh pr edit`"** with
      a **reversal record** that keeps the history visible: state what was rejected, on which two grounds,
      and settle the two grounds **separately**.
- [x] State that the **coordinate ground dissolved** — the content mutation needs no repository
      coordinates, addressing the object by the content node id `0048_02` publishes.
- [x] State that the **blast-radius ground was accepted, not answered**, and give it in terms: a
      title/body write on a non-draft entry **edits that live repository Issue or Pull Request**, changing
      it for every viewer, entering its **edit history**, **notifying its subscribers**, and placing the
      backlog's **sentinel-fenced metadata block in that object's body**, visible to everyone who can see
      the repository.
- [x] Delete **"No backlog write reaches a repository issue or pull request"** and say in place that the
      absolute is **retired as a reversal rather than quietly dropped**.
- [x] Keep `gh issue edit` / `gh pr edit` **rejected as mechanisms**: they address an object by owner,
      repository and number, which the board read does not publish, and reach nothing the content mutation
      does not already reach by node id.
- [x] Add the **report obligation**: an operation that dispatched a content mutation names, per entry, the
      **content type** and that a **repository object was edited** — a statement of what happened, never a
      pre-write warning or confirmation prompt.
- [x] Extend §*The check is not a lock*'s attestation by **exactly one clause**: on a non-draft entry the
      concurrently-edited surface includes the **repository object** itself, and the existing
      compose-from-a-fresh-read rule is what preserves such an editor's text. Do not restate that rule.

**Verify:** `grep -n "No backlog write reaches a repository" skills/ptp-backlog-write/SKILL.md` returns
nothing; `grep -n "notif" skills/ptp-backlog-write/SKILL.md` matches the new disclosure.

## Task 6 — Update the skill's frontmatter description and sweep for stale statements

**File:** `skills/ptp-backlog-write/SKILL.md`.

- [x] Amend the frontmatter `description` so it names the **per-content-type payload route** and the
      **repository-edit disclosure** among the things this skill owns. Keep every other clause; do not
      restructure the description.
- [x] Run the sweep and fix every hit that still asserts retired behaviour:
      `grep -n -i "none in-board\|body-unwritable\|per CARRIER\|per-carrier\|No backlog write reaches\|refused on its content type\|non-draft item is refused\|DraftIssue fragment only" skills/ptp-backlog-write/SKILL.md`.
- [x] Confirm the frozen sets by inspection: three write stages (W1/W2/W3), five carriers, six outcomes,
      six terminal verdicts, and the `committed-partial` unreachability derivation — all unchanged.
- [x] Confirm §*The creation constructs are REACHABLE*, the node-id capture boundary, the board scan, its
      completeness test, `unresolved-create` and the orphan repair carry **no** content-type branch — the
      create call still produces a draft.

**Verify:** the sweep grep returns nothing; `grep -c "^| \`landed\`\|^| \`complete\`"` style inspection of
the outcome and verdict tables shows six rows each.

## Task 7 — Validate

- [x] Re-run every task's verification grep.
- [x] Run `npx -y openspec validate 0048_03_backlog-write-non-draft-body --strict` and fix any error.
- [x] Confirm nothing outside `skills/ptp-backlog-write/SKILL.md` and
      `openspec/changes/0048_03_backlog-write-non-draft-body/` was modified (`git status --short`).
- [x] Do **not** commit.
