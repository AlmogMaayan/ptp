# Tasks — 0051_01_backlog-run-board-column-order

> **For agentic workers:** implement task-by-task in the order given. Steps use checkbox (`- [ ]`) syntax
> for tracking. Source of truth: `proposal.md`, `design.md`, and `specs/` in this folder. `design.md` holds
> the **exact prose** to insert — transcribe it, do not re-derive it.

**Goal:** re-key the backlog's canonical order from the board's **creation stamp** to the board's **item
position**, so `/ptp:backlog-run` takes ready epics in the `Ready` column's visible top-to-bottom order,
and update every citation of the retired key in the same change.

**Architecture:** prose only. Five files carry the whole change:
`E:\git\AlmogMaayan\ptp\skills\ptp-backlog\SKILL.md` (the key, the read protocol, the join, writer
eligibility, the ready set),
`E:\git\AlmogMaayan\ptp\skills\ptp-github-projects-gh\SKILL.md` (two clauses on rule 8),
`E:\git\AlmogMaayan\ptp\skills\ptp-backlog-continue\SKILL.md` (one paragraph that enumerates the key while
claiming to cite it),
`E:\git\AlmogMaayan\ptp\commands\backlog.md` (two phrases), and
`E:\git\AlmogMaayan\ptp\README.md` (the board-setup material). The three spec deltas in `specs/` record the
contract and are synced by `/ptp:archive`, **not** by these tasks.

**Tech Stack:** Markdown prose contracts. **This repository ships no test framework**, so every task's
verification cycle is a `grep` / `Read` assertion, and the final task runs the whole set plus
`npx -y openspec validate --strict`. Run every command from the repository root, `E:\git\AlmogMaayan\ptp`.

## Global Constraints

Every task's requirements implicitly include all of these.

- **This repository is the plugin's source of truth.** Edit only the five files named above. **Never** edit
  `~/.claude/plugins/cache/ptp/...` — that is a mirror overwritten on plugin update.
- **Never commit, push, stage, merge, archive, or deploy.** No task ends in a commit.
- **Never edit anything under `openspec/changes/archive/`.** Those folders are frozen history.
- **The working tree carries unrelated uncommitted edits** to `README.md`, `commands/backlog-add.md`,
  `commands/backlog-edit.md`, `commands/backlog.md`, `skills/ptp-backlog/SKILL.md`,
  `skills/ptp-branch-guard/SKILL.md`, `skills/ptp-github-projects-gh/SKILL.md` — an unplanned removal of the
  legacy `openspec/backlog.json` notice, plus a branch-guard re-classification (see `proposal.md` >
  Context). **Anchor every edit on the quoted sentence, never on a line number**, and make **no** edit that
  ratifies or reverts that work. `commands/backlog-add.md`, `commands/backlog-edit.md` and
  `skills/ptp-branch-guard/SKILL.md` are **not** touched by this change at all.
- **No enumeration count changes anywhere**: ten entry fields, five carriers, four problem codes, seven
  statuses, eleven transitions, five loop-terminal states, four report buckets, nine `gh` invocation rules.
- **No date may survive as an ordering input** at any tie-break depth, in any **forward-looking** sentence.
  `README.md`'s **version-history rows are frozen history**: `0.2.25`'s and `0.2.27`'s descriptions of the
  `createdAt` key are true statements about what those releases did and are **never** rewritten — the same
  carve-out that already lets `Todo` and `pending` appear there and nowhere else.

## Task 1 — Re-key the canonical order in `ptp-backlog`'s schema section

- [x] Apply `design.md` §1.1 (frontmatter description), §1.2 (the `epics` schema comment), §1.3 (the `epics`
      table row's Notes cell), §1.4 (the canonical-key paragraph, replaced whole), and §1.5 (the
      instant-comparison paragraph, replaced whole by the ordinal paragraph) to
      `skills/ptp-backlog/SKILL.md`.

**Verify**

- [x] `grep -n "creation-stamp order\|canonical createdAt order" skills/ptp-backlog/SKILL.md` returns
      nothing.
- [x] `grep -n "compared as an \*instant\*" skills/ptp-backlog/SKILL.md` returns nothing.
- [x] The canonical key now reads position → no-position-last → node-id, and says the key carries no date at
      any depth.

## Task 2 — Retire `createdAt` from computation in §*Timestamps*

- [x] Apply `design.md` §1.6 (the churn paragraph, replaced whole) and §1.7 (three consequences → two).

**Verify**

- [x] §*Timestamps* states that **neither** stamp is an ordering input or is read by any computed result,
      and names the `malformed-entry` on an unnormalizable stamp as the one way either still reaches a
      computed outcome — validation **of** the stamp, not computation **with** it.
- [x] `grep -n "three consequences" skills/ptp-backlog/SKILL.md` returns nothing **in §*Timestamps***. One
      pre-existing, unrelated hit survives in §*Every settling edit clears `runBaseline`* ("Left set, the
      baseline would have three consequences") — it is about the stale baseline, not about a stamp, and is
      outside this change's scope.
- [x] The malformed-`createdAt` paragraph still names the withheld ready set and the writer-eligible
      outcome, and no longer names an ordering consequence.

## Task 3 — Pin the position source in the read protocol

- [x] Apply `design.md` §1.8 — the `orderBy: {field: POSITION, direction: ASC}` argument on the `all` alias
      and the new paragraph that follows the alias's existing prose — and §1.9 (step 6's return line).
- [x] Keep the ASCII-diagram indentation of the surrounding block intact; the inserted paragraph matches the
      block's existing style rather than introducing Markdown formatting inside it.

**Verify**

- [x] `grep -n "orderBy" skills/ptp-backlog/SKILL.md` shows **three** hits, not two: the argument on the
      `all` alias (line 714) plus **two** prose mentions inside the new paragraph — `design.md` §1.8's exact
      prose names `orderBy` twice ("Its `orderBy` is passed EXPLICITLY", and "The `archived` alias takes NO
      `orderBy`"). `design.md` holds the exact prose to transcribe, so the transcription was kept whole and
      this count is recorded rather than the sentence dropped. The load-bearing half of the check holds:
      **exactly one** hit is an argument in a query, and it is on the `all` alias.
- [x] The `archived` alias carries **no** `orderBy`.
- [x] The new paragraph states all four load-bearing facts: the argument is explicit and never a default;
      the rank is the arrival index across concatenated page rounds; no per-item position field exists; the
      order is the **project's**, not a view's.
- [x] Step 6 still returns the same six things, now naming the `epics` order.

## Task 4 — Re-ground the join's fail-closed argument

- [x] Apply `design.md` §1.10 (the content-row-without-roster binding cell) and §1.11 (the fail-closed
      paragraph).

**Verify**

- [x] `grep -n "a raced card carries no" skills/ptp-backlog/SKILL.md` returns nothing.
- [x] The join still argues that a raced card cannot reach the **head** of the ready set, now on the
      no-position ground.

## Task 5 — Re-key §*Ready set* → *Order*

- [x] Apply `design.md` §1.12 (the canonical-order paragraph plus the inserted *What ptp can and cannot see*
      paragraph), §1.13 (the appended sentence about the key's second change), §1.14 (§*Writer eligibility*'s
      considered-and-rejected candidate, replaced whole), and §1.15 (the determinism paragraph's opening
      clause).

**Verify**

- [x] The order section names position, no-position-last, and the node-id tie-break, and states that the
      head of the ready set is the top card of `Ready`.
- [x] §*Writer eligibility* still **rejects** the malformed-`createdAt` condition and still names the
      no-setter lockout as decisive; `grep -n "The canonical order now reads" skills/ptp-backlog/SKILL.md`
      returns nothing, and the rule's *"refuses past any fatal problem, and past no structural problem at
      all"* statement is byte-unchanged.
- [x] The membership predicate — the single equality on `status` — is **byte-unchanged** (`git diff` shows
      no removed line touching it).
- [x] The determinism claim is still scoped to the produced document.
- [x] `grep -rn "first-in-first-out" skills/ptp-backlog/SKILL.md` returns nothing.

## Task 6 — Admit the order argument and forbid the position write in the transport contract

- [x] Apply `design.md` §2 — the two appended clauses on rule 8's first and second bullets of
      `skills/ptp-github-projects-gh/SKILL.md`.

**Verify**

- [x] Rule 8 still numbers 8, the invocation rules still number nine, and no `gh` verb, subcommand row, or
      admitted-mutation row is added.
- [x] The added text presents the position prohibition as an **application** of the closed mutation set, not
      as a new rule.

## Task 6A — Stop `ptp-backlog-continue` from enumerating the key

- [x] Apply `design.md` §2A.1 and §2A.2 to `skills/ptp-backlog-continue/SKILL.md`.

**Verify**

- [x] `grep -n "createdAt" skills/ptp-backlog-continue/SKILL.md` returns **nothing** — the file's only two
      hits were the enumerated key, and the neighbouring paragraph that rejects `mtime`, `updatedAt` and id
      order as heuristics never named `createdAt`.
- [x] That heuristics-rejection paragraph is still present and byte-unchanged.
- [x] The paragraph still argues that among `in-review` candidates the open question is a **schedule**, that
      taking the head is not an invented heuristic, and that `ptp-backlog`'s *Order* section is the sole
      definition — and its *"cited, never redefined"* sentence is now **true** of the paragraph it sits in.
- [x] No selection rule, guard, transition, or refusal of `/ptp:backlog-continue` is edited; no spec delta
      is added for it (its capability already requires citation rather than definition).

## Task 7 — Update `/ptp:backlog`'s rendered order and its scope note

- [x] Apply `design.md` §3.1 (the entries-table row's order phrase) and §3.2 (the scope-note bullet) to
      `commands/backlog.md`, anchoring on the quoted sentences — the surrounding bullet list is
      **concurrently edited** in the working tree.

**Verify**

- [x] `grep -n "canonical creation-stamp order" commands/backlog.md` returns nothing.
- [x] The scope-note bullet makes no ordering claim from `createdAt`.
- [x] `git diff commands/backlog.md` shows the in-progress legacy-file removal still present and unreverted.

## Task 8 — Document the run order in the README board setup

- [x] Apply `design.md` §4 to `README.md`'s one-time board-setup material — **(a)** into the `Status`
      cell and **(b)** as its own paragraph after the creates-nothing/reorders-nothing paragraph, exactly as
      §4 splits them.

**Verify**

- [x] The run-order sentence is **in the `Status` cell**, and the caveat paragraph is **outside the table**;
      neither half is duplicated in the other location.

- [x] The material states that the `Ready` column's top-to-bottom order is the run order, that ptp reorders
      no card, and that a view sorted by another field shows an order ptp does not follow.
- [x] `grep -n "Todo\|pending" README.md` shows those strings only in version-history and migration prose,
      as before (plus one substring hit inside "appending").
- [x] `git diff README.md` shows the in-progress version-history-preamble removal still present and
      unreverted.

## Task 9 — Manual board verification of the position mapping

**If no `gh` account on this machine can see the configured board, this task is `SKIPPED — board not
visible`, recorded as exactly that in its checkbox line, and the change still completes.** That was already
the state during planning, and it is why the contract's wording is written to stay true either way (project
position, no view sort honored). A skip is **not** a silent pass: it leaves the drag-to-position mapping
carrying documented-behavior confidence only, and the first real `/ptp:backlog-run` after this ships is the
observation that settles it. Do **not** invent a substitute check, and do **not** re-key anything on the
strength of a board you could not read.

- [x] **PARTIAL — query accepted, mapping unobservable on this board.** The configured board
      `AlmogMaayan/1` ("ptp") *is* readable — not through the active `gh` account (`git37`) but through the
      machine's second, non-active account (`AlmogMaayan`), used read-only for this one-off spot check via
      `GH_TOKEN=$(gh auth token --user AlmogMaayan)` with **no** `gh auth switch` and no state change. The
      live API **accepted `orderBy: {field: POSITION, direction: ASC}`** and returned successfully, which
      confirms the argument this change pins. What could **not** be confirmed is the drag-to-position
      mapping: the board carries **exactly one item in total** (`totalCount: 1`, non-archived, status
      `In review`) and **zero `Ready` cards**, so there is no pair whose position order could be compared
      against `createdAt` order and no column to read top-to-bottom. Dragging a card and reading a browser
      is not available here, and no substitute check was invented. This lands exactly where the task's
      preamble puts a skip: the mapping keeps **documented-behavior confidence only**, and the first real
      `/ptp:backlog-run` after this ships is the observation that settles it. Nothing was re-keyed on the
      strength of it. The query run:

  ```
  gh api graphql -f query='query($login:String!,$n:Int!){user(login:$login){projectV2(number:$n){
    items(first:50, orderBy:{field:POSITION, direction:ASC}, archivedStates:[NOT_ARCHIVED]){
      nodes{ id createdAt fieldValueByName(name:"Status"){
        ... on ProjectV2ItemFieldSingleSelectValue{name} } } } } } }' \
    -f login=<backlog.projectOwner> -F n=<backlog.projectNumber>
  ```

- [x] **NOT OBSERVABLE — one item, no `Ready` cards.** The comparison this bullet asks for needs at least
      two cards in `Ready`; the board has one card in total and none in `Ready`. Recorded as unobserved
      rather than as a pass.
- [x] **Not reached** — nothing failed to match, because nothing could be matched. No re-keying was done,
      and the contract's wording (project position, no view sort honored) is left exactly as planned,
      which is what makes it stay true either way.

## Task 10 — Repository-wide consistency sweep and validation

- [x] `grep -rn "createdAt" skills commands README.md` — every surviving hit is about **storing,
      normalizing, displaying, or reporting** the stamp, and **none** about ordering. The two `README.md`
      version-history hits (`0.2.25`, `0.2.27`) are left byte-unchanged.
- [x] `grep -rni "creation stamp\|creation-stamp\|createdAt order\|orders last" skills commands README.md` —
      no surviving hit outside `README.md`'s version-history rows claims an ordering role for a date. Five
      hits survive in `skills/ptp-backlog/SKILL.md`, all of them either **negations** (the `epics` Notes cell
      and the "not a date" paragraph), the **retirement** of the churn argument, the **no-position**
      orders-last rule, or the release-note sentence recording the key's change. **One live citation of the
      retired key was caught by this sweep and fixed**: `README.md`'s `ptp-backlog` row in the skills table
      echoed the skill frontmatter's *"the `ready` entries in the board's **creation-stamp order**"* — the
      exact silent self-contradiction `proposal.md` > Risks names. It is re-worded to match `design.md`
      §1.1's replacement. No spec requirement pins that row's text (the `plugin-docs` capability governs the
      board-setup material, not the skills table), so it needs no further delta.
- [x] `grep -rn "never board order\|never column order\|any view's position" skills commands` returns
      nothing.
- [x] **Catch a citation that only claims to be by-reference** — scoped to the backlog surfaces, since
      `ascending` is used across the repository for the unrelated `(epic, story)` change-id order:
      `grep -rn "ascending\|unusable\|tie-break" skills/ptp-backlog-run skills/ptp-backlog-continue
      skills/ptp-backlog-write commands/backlog*.md` — every surviving hit must cite the canonical order
      **by name only**, naming no component of it. `ptp-backlog-continue`'s *"No tie-break exists among
      `blocked` candidates"* line is about a **different** question and stays as it is.
- [x] `grep -rn "canonical order" skills/ptp-backlog-run/SKILL.md commands/backlog-run.md` still shows
      by-reference citations only, with **no key named** — these files are deliberately unmodified.
- [x] Read `skills/ptp-backlog/SKILL.md` §*Degraded scope* and the problem sort key in §*Validation* and
      confirm neither contradicts the new key — neither needed an edit. Degraded scope argues over the
      **head of the canonical order** without naming a key; the problem sort key already reads *"the entry's
      position in the canonical `epics` order"*, still total via the node-id tie-break.
- [x] **Sweep the shipped specs too, not only the prose.** `grep -rn "createdAt\|creation stamp" openspec/specs`
      — every hit that makes an **ordering** claim must be covered by one of this change's three deltas
      (the `backlog` ordering + ready-set requirements, and `backlog-github-projects`'s timestamps,
      `/ptp:backlog` view and project-URL requirements). A hit under a heading that gives no hint it owns an
      ordering claim is exactly the failure this step exists to catch — the project-URL requirement was one.
      `openspec validate --strict` checks structure, never semantic agreement, so it cannot stand in for this.
- [x] Re-read this change's own three delta files for any surviving `createdAt`-as-order phrasing carried in
      from the requirements they restate — every surviving mention is a negation, a non-ordering consequence,
      or the explicit *"no ordering claim SHALL be made from it"* clause.
- [x] `npx -y openspec validate 0051_01_backlog-run-board-column-order --strict` passes.
- [x] `git status` shows changes to exactly the five files this change owns
      (`README.md`, `commands/backlog.md`, `skills/ptp-backlog/SKILL.md`,
      `skills/ptp-backlog-continue/SKILL.md`, `skills/ptp-github-projects-gh/SKILL.md`) plus the pre-existing
      in-progress files (`commands/backlog-add.md`, `commands/backlog-edit.md`,
      `skills/ptp-branch-guard/SKILL.md`), and **no** new file outside the change folder.
