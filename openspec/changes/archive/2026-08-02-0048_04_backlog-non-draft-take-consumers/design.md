# Design — `0048_04_backlog-non-draft-take-consumers`

This slice authors no mechanism. Its whole content is *which existing statements stop being true, and what
replaces them*. The sections below are the decisions the implementer transcribes; where this file and
`tasks.md` disagree, this file wins, and where this file and the deltas under `specs/` disagree, the
deltas win.

## §0 — The upstream fact this slice is written against

`0048_03_backlog-write-non-draft-body` widens `ptp-backlog-write`'s **WRITE 2 dispatch table** so that
**Issue-** and **PR-backed** entries route title/body writes through a **content-mutation route** instead
of being refused before dispatch. The per-content-type body-carrier refusal — *only a draft-backed item
has an in-board title/body write path* — therefore no longer applies.

Two consequences follow, and this slice exists to carry both:

1. **Nothing downstream refuses on content type any more.** The runner's take, the resume write, and the
   editing/adding commands all lose one refusal ground.
2. **A backlog body write now edits a repository artifact.** Writing an entry's `description`, `notes`,
   `runBaseline` or `changeEpics` on an issue-backed card writes **that issue's own body**. That is a
   larger blast radius than the board, and it is the thing users must be told.

Consequence 2 is why this is not a pure deletion slice.

## §1 — The deletion test

> **A statement is deleted if and only if its truth depends on an entry's content type preventing a body
> write. Every other statement stays byte-identical.**

The test is deliberately *not* "delete anything mentioning draft issues, issues, or refusals". Applying
the test:

| Statement | Verdict |
|---|---|
| *An entry whose body cannot be written fails its take rather than running* (whole requirement) | **delete** — its entire subject is the lapsed condition |
| Its two scenarios (issue-backed head refuses; the unwritable take is not silently skipped) | **delete** — both are keyed on the lapsed condition |
| The `take-failed` **bucket** | **keep** — its subject is *a take write group that did not complete*, of which transport failure and a `status` pre-write-check difference remain live causes |
| `store-write halt` and the five loop-terminal states | **keep** — cause-agnostic |
| The four backlog-level buckets and the at-most-one-`take-failed` rule | **keep** |
| The runner's three write points and their transport dispatches | **keep** — the joint title/body dispatch is unchanged |
| `backlog-continue`'s resume-write dispatch shape and one-group rule | **keep** |
| `backlog-continue`'s content-type refusal paragraphs and its issue-backed-refusal scenario | **delete** |
| Each command's *exactly one refusal contract* shape and every other ground | **keep** |
| README's *`Status`-writable only* / *no in-board write path* / *ptp never writes to the underlying issue or pull request* | **delete and replace** — the last is now false, not merely stale |
| README's token-scope paragraph (`read:project` vs `project`, ptp never runs `gh auth refresh`) | **keep** |

An occurrence the table does not cover is a **STOP**, not an implementer's choice.

## §2 — Item 6 is reconciled by promotion

`skills/ptp-backlog-run/SKILL.md`'s blast-radius item 6 already ends:

> Where an entry's content type is an **issue** or a **pull request**, a backlog write to a body-carried
> field also edits **that issue's or pull request's own body**, outside the board.

Today that sentence is dead — the write is refused before it reaches anything. After `0048_03` it is the
run's most consequential side effect. Three options were weighed:

- **Delete it** along with the rest of the content-type text. Rejected: it is the *only* place in the
  plugin that discloses the out-of-board edit.
- **Rewrite it.** Rejected: it already says the right thing in the right register.
- **Promote it** into the `backlog-run` capability, so the announcement requirement mandates what the skill
  already states. **Chosen.** The spec and the shipped skill then agree, and the agreement is testable.

The promotion also adds one constraint the current text leaves implicit: the announcement **SHALL NOT**
describe such an entry as unwritable, un-takeable, or refused. That sentence is what prevents an
implementer from "helpfully" re-adding the retired limitation as a caveat inside item 6.

**The announcement stays an announcement.** The existing judgment — bounded twice, by the round cap and by
the ready set — is unchanged. A repository-artifact edit is disclosed, not gated. Escalating it to a
confirmation gate would be a new user-facing stop, which this slice's whole claim is that it does not add.

## §3 — Delta shape, per capability

**`backlog-run` — REMOVED + MODIFIED.**
The take requirement's **header** is the false claim (*An entry whose body cannot be written fails its
take rather than running*), and OpenSpec matches MODIFIED blocks by header, so emptying its body would
leave the falsehood standing. It is REMOVED with a `Reason` and a `Migration` naming what survives
elsewhere. The announcement requirement's header is unchanged and correct, so it is MODIFIED in place with
its full body and scenarios reproduced.

**`backlog-continue` — REMOVED + ADDED.**
Its header — *The resume write names its transport dispatches **and refuses an unwritable body per
entry*** — binds a **surviving** obligation to a **lapsed** one. A MODIFIED block would keep a header that
promises a refusal the command no longer performs. This is exactly the case `0045_01` recorded when it
chose REMOVED + ADDED over MODIFIED, and the same reasoning applies unchanged. The ADDED requirement,
*The resume write names its transport dispatches*, carries the dispatch half forward in substance and adds
the one new fact: the resume write on a non-draft target now dispatches normally.

**`backlog-github-projects` — one MODIFIED.**
Only *The board write path is documented with its transport prerequisites* — the requirement that mandates
the README paragraph. Its authorization half is reproduced verbatim; only the write-surface half changes.

**Deliberately NOT deltaed here:** *The board's write surface is stated per content type and the refusal is
per carrier*. That requirement owns the transport table, the per-carrier refusal, the four recorded
consequences and the sentence *No backlog write SHALL reach a repository issue or pull request*. All of it
is `0048_01`/`0048_03`'s subject matter. Editing it here would put two slices on one header. Task 0
verifies it was retired upstream and **STOPs** if it was not — the contradiction is reported, never
patched from inside a consumer slice.

## §4 — What happens to the four command refusal contracts

Each of `commands/backlog-run.md`, `commands/backlog-edit.md`, `commands/backlog-continue.md`,
`commands/backlog-add.md` carries a section headed *The refusal contract — exactly one, and it names its
own cause*, whose second bullet enumerates the grounds in a single long semicolon-separated sentence. The
per-content-type ground is one clause of that sentence, in three files followed by a bolded *What that
means for this command specifically* elaboration.

**The edit is a clause excision, not a rewrite.** Removed per file:

- the clause beginning *an **issue- or pull-request-backed** entry on an operation that…* through the end
  of that ground, and
- the whole *What that means for this command specifically* elaboration attached to it, where present.

**Kept per file, unchanged:** the section heading; *The board write path has shipped, so this command
writes*; *Exactly one refusal exists in this file*; the writer-eligibility ground; the `read-only` /
`unavailable` preflight grounds with their precondition anchors (`3b` in `backlog-run`, `2b` in
`backlog-continue`, unanchored in `backlog-edit`/`backlog-add`); `backlog-run`'s degraded-scope ground;
the status-option-row ground; both `ptp-backlog` step-0 configuration grounds with their anchors (`3a`,
`2a`, `1b`); the *Degraded scope is not among them* sentences in `backlog-edit`, `backlog-continue` and
`backlog-add`; *No ground is worded over the write path being unshipped*; and *No fallback of any kind*.

The semicolons on either side of the excised clause are rejoined so the surviving sentence still reads as
one enumeration. **No ground changes position relative to another**, because the file's precondition
anchors are stated positionally and re-ordering them would silently re-point a numbered step.

`commands/backlog-run.md` loses one further sentence outside the bullet — nothing else in that file
mentions content types — and its *What this command does* paragraph, its four buckets, its five terminal
states, and its hard-rules list are **untouched**.

## §5 — README

The paragraph *The board's write surface, for all four writers* is rewritten to state:

- the board is written through the `gh` CLI (unchanged);
- **creating** an entry produces a **draft-issue** card (unchanged — creation is still a draft create);
- **updating** an entry's title or body works on **every** card, whatever backs it;
- on a card **backed by a real issue or pull request**, that update edits **that issue's or pull request's
  own carrier** — a title update edits its **title**, a body-carried field edits its **body** — either way a
  repository artifact, visible outside the board;
- `Status` writes work everywhere, as before.

The sentence *ptp never writes to the underlying issue or pull request to work around that* is **deleted
outright**, not softened: it is now the opposite of what happens.

The following paragraph (*What your GitHub token has to allow*) is **untouched** — different subject,
still true.

**One other README line moves: the `/ptp:backlog-run` bullet's gloss of the announcement.** That bullet
summarises the six-item blast radius and describes the sixth item as naming only the shared-board
consequence. After §2's promotion the sixth item also discloses the repository-artifact edit, so the gloss
gains that clause — otherwise the README's most-read command summary understates the very consequence this
slice exists to surface. The item **count stays six** and nothing else in the bullet changes.

**The version-history table is out of scope.** Its `0.2.28` row records what that release shipped —
including *an issue- or PR-backed entry's title and body have no in-board write path* — and a changelog
row is a statement about the past, not a live claim. It is **never edited**, and every verification grep in
`tasks.md` is scoped to prose lines so a historical row cannot register as a surviving falsehood.

## §6 — Forbidden implementation moves

1. **Never delete the `take-failed` bucket, the `store-write halt` rung, or any loop-terminal state.**
2. **Never renumber the blast-radius items.** Six before, six after.
3. **Never re-order the grounds inside a refusal contract**, and never renumber a precondition anchor.
4. **Never edit `skills/ptp-backlog-write/SKILL.md` or `skills/ptp-github-projects-gh/SKILL.md`** — both
   are upstream siblings'.
5. **Never edit `openspec/specs/**`** — `/ptp:archive` writes those from this change's deltas.
6. **Never add a confirmation gate, a caveat, a new refusal, or a "not yet supported" hedge** anywhere the
   old limitation used to live.
7. **Never do a global search-and-replace** on *draft*, *issue-backed*, or *refuse*. Every one of those
   words has surviving legitimate uses — the create path is still a draft create, and the transport still
   refuses on eligibility, preflight, configuration and status-option grounds.
