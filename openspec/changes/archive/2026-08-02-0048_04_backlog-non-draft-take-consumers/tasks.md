# Tasks — `0048_04_backlog-non-draft-take-consumers`

Sequential. Each task is independently verifiable. This repo ships **prose contracts**, not code, so the
test cycle per task is a targeted `rg` assertion, plus `npx -y openspec validate --strict` at the end.

**Global constraints, binding on every task:**

- **Apply `0048_03_backlog-write-non-draft-body` first.** Task 0 is the gate; do not start task 1 until it
  passes.
- The authoritative decisions are `design.md` §§0–6. Where this file and `design.md` disagree, `design.md`
  wins; where `design.md` and the deltas under `specs/` disagree, the deltas win.
- **`design.md` §1 is the complete deletion test.** A statement goes if and only if its truth depends on an
  entry's content type preventing a body write. An occurrence the §1 table does not cover is a **STOP**,
  not a choice.
- **Never delete or reword the `take-failed` bucket, the `store-write halt` rung, any of the five
  loop-terminal states, any of the four backlog-level buckets, or any write-point dispatch description**
  (`design.md` §6.1). They are cause-agnostic and survive.
- **Never edit `skills/ptp-backlog-write/SKILL.md`, `skills/ptp-github-projects-gh/SKILL.md`,
  `skills/ptp-backlog/SKILL.md`, or anything under `openspec/specs/`.** The first two are upstream
  siblings'; the last is written by `/ptp:archive` from this change's deltas.
- **Never run a global search-and-replace** on *draft*, *issue-backed*, or *refuse* (`design.md` §6.7).
  Creation is still a draft create, and the transport still refuses on eligibility, preflight,
  configuration and status-option grounds.
- **Add nothing.** No new refusal, ground, precondition, caveat, confirmation gate, bucket, terminal state,
  verdict, or "not yet supported" hedge.
- **Do not bump `.claude-plugin/plugin.json` or `marketplace.json`, and add no version-history row.**
- **Do not commit.**

---

## 0. Gate — verify the upstream slice landed as contracted

- [x] Confirm `skills/ptp-backlog-write/SKILL.md`'s WRITE 2 dispatch table routes **Issue-** and
      **PR-backed** entries' **title and body** writes through a content-mutation route, and that the
      per-content-type refusal *only a draft-backed item has an in-board title/body write path* is gone
      from that file. If the widening is **partial** — body but not title, or one content type but not the
      other — **STOP and report**; this slice's deletions would be premature (`proposal.md` *Assumptions*
      1).
- [x] Read **`0048_03_backlog-write-non-draft-body`'s own delta**
      (`openspec/changes/0048_03_backlog-write-non-draft-body/specs/backlog-github-projects/spec.md`, or
      the archived copy under `openspec/changes/archive/` if it has already been archived) and confirm it
      retires *The board's write surface is stated per content type and the refusal is per carrier* —
      whether by REMOVE + re-ADD under a new header or by MODIFY — and that its replacement no longer
      asserts that an issue- or PR-backed entry is `Status`-writable and body-unwritable, that the runner
      **never takes** such an entry, or that **no backlog write SHALL reach a repository issue or pull
      request**. If the upstream delta leaves any of those standing, **STOP and report**: that requirement
      is `0048_01`/`0048_03`'s and must not be edited from this slice (`design.md` §3).
- [x] **Do not read `openspec/specs/backlog-github-projects/spec.md` as the gate's evidence.** `/ptp:apply`
      never writes `openspec/specs/**` — only `/ptp:archive` does (the same rule this file's global
      constraints and `design.md` §6.5 state) — so between an applied and an archived `0048_03` the **main
      spec still carries the retired wording**. That staleness is **expected and is not a STOP**; the
      upstream delta above, plus `skills/ptp-backlog-write/SKILL.md` from the first check, are the gate's
      evidence.
- [x] Check whether any sibling slice's delta (`openspec/changes/0048_0{1,2,3}_*/specs/**/spec.md`) also
      carries a block headed *The board write path is documented with its transport prerequisites*. If one
      does, **STOP and report** the double ownership rather than merging two wordings.
- **Verify:** each of the checks above (the two evidence reads, the explicit no-STOP on the stale main
  spec, and the double-ownership scan) is recorded in the task log with the concrete text found.

## 1. Retire the runner capability's take refusal (delta already authored)

- [x] Confirm `specs/backlog-run/spec.md` in this change folder REMOVES *An entry whose body cannot be
      written fails its take rather than running* with a `Reason` and a `Migration`, and MODIFIES *The
      pre-run blast-radius announcement*. No source file is edited by this task.
- **Verify:** `npx -y openspec show 0048_04_backlog-non-draft-take-consumers --json --deltas-only` lists
  one removed and one modified requirement for `backlog-run`; and the MODIFIED *pre-run blast-radius
  announcement* reproduces **all six** numbered items and both surviving paragraphs of the requirement as
  it stands in `openspec/specs/backlog-run/spec.md` (a MODIFIED block replaces wholesale, so anything not
  reproduced is silently deleted), plus its existing scenario.

## 1a. Confirm the `backlog-continue` delta carries every surviving obligation

- [x] Read `specs/backlog-continue/spec.md` in this change folder beside
      `openspec/specs/backlog-continue/spec.md`'s *The resume write names its transport dispatches and
      refuses an unwritable body per entry*. Confirm the REMOVED block carries a `Reason` and a `Migration`,
      and that the ADDED *The resume write names its transport dispatches* carries forward, in substance:
      the joint title/body dispatch; the `done` field-value commit; the **one** write group with the clear
      as payload and `done` as commit, touching no other entry; the `changeEpics` retention discharged by
      **planning no row**; the no-second-write-shape prohibition; the preconditions/target-selection/
      bare-issue-text/branch-safety unchanged sentence; and the untouched **issue-text flow**.
- [x] Confirm the ADDED requirement keeps `0048_03`'s **two fail-closed leaves** explicitly unaffected, and
      that its two surviving scenarios (one body dispatch + one commit; the issue-text flow) are present
      alongside the new issue-backed-resume scenario. Anything in the removed text that is neither carried
      forward nor named in the `Migration` is a **STOP**.
- **Verify:** `npx -y openspec show 0048_04_backlog-non-draft-take-consumers --json --deltas-only` lists
  one removed and one added requirement for `backlog-continue`, and the added requirement has ≥1 scenario.

## 1b. Confirm the `backlog-github-projects` delta reproduces its untouched halves

- [x] Read `specs/backlog-github-projects/spec.md` in this change folder beside
      `openspec/specs/backlog-github-projects/spec.md`'s *The board write path is documented with its
      transport prerequisites*. Confirm the **authorization-prerequisite** paragraph and the
      **SHALL NOT restate the preflight / spell a transport literal** paragraph are reproduced **verbatim**,
      and that only the write-surface half and its scenario changed. A MODIFIED block replaces wholesale, so
      a dropped paragraph is a silent deletion and a **STOP**.
- **Verify:** `npx -y openspec show 0048_04_backlog-non-draft-take-consumers --json --deltas-only` lists
  exactly one modified requirement for `backlog-github-projects`, and no other requirement of that
  capability appears.

## 2. `skills/ptp-backlog-run/SKILL.md` — reconcile blast-radius item 6

- [x] In *The pre-run blast-radius announcement*, keep all **six** items and keep item 6's existing
      issue/pull-request sentence. Restate it as a **live** consequence rather than an aside: name the
      artifact edited (the issue's or pull request's own body), state that it is outside the board and is
      not undone by discarding the branch, and state that the run's three write points all dispatch
      body-carried fields (`runBaseline`; `changeEpics`/`attributionWarnings`; the `runBaseline` clear and
      any `notes` line).
- [x] Add, in the same item or immediately under it, that such an entry is taken and run **like any
      other** — it is not unwritable, un-takeable, or refused.
- [x] Leave *This is an announcement, not a confirmation gate* and its recorded judgment call **exactly**
      as they are.
- **Verify:** assert over the **section**, not the whole file — an unscoped `rg` counts numbered lines
  elsewhere in `SKILL.md`. Print the section with one shell-agnostic command,
  `rg -n -A 40 '^## The pre-run blast-radius announcement' skills/ptp-backlog-run/SKILL.md` (stop reading
  at the next `## ` heading), and assert against that output: it contains exactly the numbered openers
  `1.`–`6.` and no `7.`; it still contains *announcement, not a confirmation gate*; it contains the new
  positive assertion (*taken and run like any other*); and every occurrence of *unwritable*, *un-takeable*
  or *refused* within it is a **denial** of the retired limitation — the required new sentence states them
  in the negative — never an assertion of it.

## 3. `commands/backlog-run.md` — excise one ground

- [x] In *The refusal contract — exactly one, and it names its own cause*, remove the clause beginning
      *an **issue- or pull-request-backed** entry on an operation that…* together with its bolded *What
      that means for this command specifically* elaboration, through and including the sentence ending
      *…which works on every content type*. Rejoin the surrounding semicolons so the enumeration still
      reads as one sentence (`design.md` §4).
- [x] Keep, byte-identical: the writer-eligibility ground, the `read-only`/`unavailable` preflight ground
      with its **precondition 3b** anchor, the degraded-scope ground, the status-option-row ground, both
      step-0 configuration grounds with their **precondition 3a** anchor, *No ground is worded over the
      write path being unshipped*, and *No fallback of any kind*.
- [x] Change nothing in *What this command does*, the four buckets, the five loop-terminal states, or
      *Hard rules*.
- **Verify:** each pattern is a single unbroken string — a line-wrapped `rg` pattern silently embeds the
  wrap's spaces and stops matching. `rg -ni 'Exactly one refusal exists in this file' commands/backlog-run.md`
  returns one hit; `rg -n 'draft-backed|in-board title/body' commands/backlog-run.md` returns nothing;
  `rg -n 'precondition 3a|precondition 3b' commands/backlog-run.md` is unchanged; and
  `rg -n 'take-failed|store-write halt' commands/backlog-run.md` **loses exactly the one hit inside the
  excised elaboration** and keeps the bucket-and-terminal-state lines in *What this command does* — the
  excised span cites both names, so demanding an identical hit set here would make the task unsatisfiable.
  What must not change is the **definitions**: the four buckets and the five loop-terminal states with
  `store-write halt` at rung 0 (re-asserted in task 8).

## 4. `commands/backlog-edit.md` — excise one ground

- [x] Remove the same clause and its *What that means for this command specifically* elaboration (the
      title/description/notes edits, the settling edits, and the *pure status transitions still work*
      sentence), keeping the *And, on an invocation that commits a `status`…* continuation attached to the
      status-option ground that follows it.
- [x] Keep the writer-eligibility ground, the preflight verdicts, both step-0 configuration grounds with
      their **step 1b** anchor, the *Degraded scope is not among them* sentence, and both closing bullets.
- **Verify:** `rg -ni 'Exactly one refusal exists in this file' commands/backlog-edit.md` returns one hit;
  `rg -n 'draft-backed|writes are untouched' commands/backlog-edit.md` returns nothing;
  `rg -n 'step 1b|Degraded scope is not among them' commands/backlog-edit.md` is unchanged.

## 5. `commands/backlog-continue.md` — excise one ground

- [x] Remove the same clause and its *What that means for this command specifically* elaboration (the
      resume write's clear riding the title/body route, the `done` commit's field-value route, and the
      *refuses at the same point every other body write does* sentence).
- [x] Keep the writer-eligibility ground, the preflight verdicts with their **precondition 2b** anchor,
      the status-option ground, both step-0 configuration grounds with their **precondition 2a** anchor,
      the *Degraded scope is not among them* sentence, and both closing bullets.
- **Verify:** `rg -ni 'Exactly one refusal exists in this file' commands/backlog-continue.md` returns one hit;
  `rg -n 'draft-backed|in-board title/body' commands/backlog-continue.md` returns nothing;
  `rg -n 'precondition 2a|precondition 2b' commands/backlog-continue.md` is unchanged.

## 6. `commands/backlog-add.md` — excise one ground

- [x] Remove the clause beginning *an **issue- or pull-request-backed** entry on an operation that…*
      through *…such an entry's **`Status`** writes are untouched*, keeping the *and
      `ptp-backlog-write`'s refusal when the resolved status-option row…* ground that follows, including
      its *taken before the existence stage* qualifier.
- [x] Keep both step-0 configuration grounds with their **step 1b** anchor, the *Degraded scope is not a
      ground* sentence, and both closing bullets.
- **Verify:** `rg -ni 'Exactly one refusal exists in this file' commands/backlog-add.md` returns one hit;
  `rg -n 'draft-backed|in-board title/body' commands/backlog-add.md` returns nothing;
  `rg -n 'step 1b|Degraded scope is not a ground' commands/backlog-add.md` is unchanged.

## 7. `README.md` — rewrite the write-surface paragraph

- [x] Rewrite *The board's write surface, for all four writers* per `design.md` §5: the board is written
      through the `gh` CLI; **creating** an entry produces a **draft-issue** card; **updating** an entry's
      title or body works on **every** card; on a card backed by a real issue or pull request that update
      edits **that issue's or pull request's own title or body** respectively — a repository artifact
      visible outside the board;
      `Status` writes work everywhere.
- [x] **Delete outright** — do not soften — the sentence *ptp never writes to the underlying issue or pull
      request to work around that*, and the `Status`-writable-only and *no in-board write path* clauses.
- [x] Extend the **`/ptp:backlog-run`** bullet's one-clause gloss of the announcement (it currently says
      the sixth item names only that backlog status writes land on a shared board and are not undone by
      discarding the branch) so it also names the **repository-artifact edit** on an issue- or PR-backed
      card. Item count stays **six**; nothing else in that bullet changes (`design.md` §5).
- [x] Leave the following paragraph (*What your GitHub token has to allow*) **untouched**, and add no
      version-history row. The **version-history table is out of scope and is never edited** — its
      `0.2.28` row records what that release shipped and stays byte-identical, including its
      *no in-board write path* sentence.
- **Verify:** every assertion is scoped to **prose lines**, because the version-history rows are single
  table lines beginning with `|` and legitimately keep the old wording:
  `rg -n 'never writes to the underlying issue|Status.-writable only|in-board write path' README.md | rg -v '^[0-9]+:\|'`
  returns nothing; `rg -n 'read:project|gh auth refresh' README.md` is unchanged; and `git diff README.md`
  touches only the write-surface paragraph and the `/ptp:backlog-run` bullet — no version-history row.

## 8. Consistency sweep

- [x] `rg -ni 'draft-backed|draft-issue card' commands/backlog*.md README.md skills/ptp-backlog-run/SKILL.md | rg -v '^[^:]+:[0-9]+:\|'`
      — table lines (README's version-history rows) are excluded because that table is out of scope and
      keeps its historical wording. Every surviving prose hit must be about **creation** producing a draft
      card, never about a body-write limitation. Any other hit is a **STOP**.
- [x] `rg -n 'take-failed' commands/backlog-run.md skills/ptp-backlog-run/SKILL.md` — the bucket is still
      defined and still reported, with **no content-type cause** attached.
- [x] `rg -n 'store-write halt' skills/ptp-backlog-run/SKILL.md commands/backlog-run.md` — unchanged, at
      rung 0 of five.
- [x] Confirm each of the four command files still contains **exactly one** occurrence of *Exactly one
      refusal exists in this file* (case-insensitively — the sentence is capitalised in the source), and
      that no file gained a second refusal contract.
- [x] Confirm no file outside this change folder under `openspec/` was modified.

## 9. Validate — and roll up every success criterion

- [x] `npx -y openspec validate 0048_04_backlog-non-draft-take-consumers --strict` passes.
- [x] `npx -y openspec show 0048_04_backlog-non-draft-take-consumers --json --deltas-only` lists exactly:
      `backlog-run` (1 removed, 1 modified), `backlog-continue` (1 removed, 1 added),
      `backlog-github-projects` (1 modified) — and no other capability.
- [x] **Restate `proposal.md` > *Success criteria* one bullet at a time and record, per bullet, the task
      whose verification discharged it and the concrete output observed** — strict validation (this task);
      the consumer-file prose grep, the `take-failed` bucket, the `store-write halt` rung and the
      one-refusal-contract-per-file count (task 8); the six blast-radius items with item 6 stating the
      issue/PR body edit (task 2); the README wording and the `/ptp:backlog-run` bullet's gloss (task 7);
      the delta inventory (this task, plus tasks 1, 1a and 1b for each delta's substance). A criterion with
      no discharging task and observed output is a **STOP**, not a pass.
