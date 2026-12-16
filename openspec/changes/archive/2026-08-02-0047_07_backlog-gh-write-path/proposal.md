# 0047_07_backlog-gh-write-path

## Why

`ptp-backlog-write`'s W1/W2/W3 sequence names no transport: it delegates every dispatch obligation to
`ptp-github-projects-mcp`, which `0047_05` retires, while its own §*The constraint* already cites
**`gh project item-create`** and **`gh project item-edit`** as verified backend facts. The write path is
therefore argued from one transport and wired to another, and until it is re-grounded on `gh` no writer
can name a single concrete invocation for creating an entry, updating a body, or committing a status.

## What Changes

- **BREAKING** `skills/ptp-backlog-write/SKILL.md` re-grounds **W1**, **W2** and **W3** on concrete `gh`
  invocations — `gh project item-create --owner --title --body --format json`,
  `gh project item-edit --id <draft-content-id> --title --body`, and
  `gh project item-edit --id <item-id> --project-id --field-id --single-select-option-id` — and its
  transport delegation moves from `ptp-github-projects-mcp` to `0047_05`'s gh transport contract.
- **BREAKING** the title and body carriers become **co-dispatched** on this transport — one
  `item-edit` invocation writes both — generalizing the sentence the contract already applies to W1
  (*"one carrier write of two carriers"*) from W1 to W2. A title-only edit therefore rewrites the body,
  which makes the existing compose-from-a-fresh-read rule **load-bearing rather than prudent**.
- The **draft-issue content id** (`DI_…`) is introduced as a **dispatch coordinate, never an identity**,
  obtained from the compose read the contract already mandates. The entry `id` remains the
  `ProjectV2Item` node id (`PVTI_…`) unchanged from `0045_01`.
- W1 **captures the created item's node id** from `item-create --format json`, under a fail-closed
  boundary: only an exit `0047_05` classifies as unambiguously pre-application yields `failed` without a
  scan; every other non-success is an **ambiguous create** routed to the board scan.
- The composed **multi-line, sentinel-fenced body** gains explicit emission obligations — one argv
  element, LF-only, no shell expansion applied to any byte, a nonce heredoc delimiter whose absence is
  verified before dispatch — applying `0047_05`'s shell contract rather than restating it.
- **`unresolved-create`, the journal's `unidentified` value, the board scan and the orphan repair are
  re-derived as REACHABLE**, reversing `0047_04`'s unreachable-by-construction derivation. The **six
  outcomes and six terminal verdicts are unchanged** in number, name and meaning; `committed-partial`
  alone stays unreachable.
- The board scan gains a **completeness test** — `length(.items) == .totalCount` from
  `gh project item-list --format json` — and names the **`--limit` default of 30** as the concrete way to
  produce a scan that may not yield `failed`.
- W3's **by-name option selection rule and its zero/ambiguous-match refusal survive in substance**; one
  resolution step maps the selected **name** to the `field-list` **option id**, plus one fail-closed leaf
  for a name that matches with no id published.
- **BREAKING** the per-content-type premise is re-grounded and **narrowed to a per-carrier refusal**:
  `gh project item-edit`'s title/body route refuses a non-`DI_` id by explicit prefix check, so an
  **issue- or PR-backed entry has no in-board body write path** and is refused **iff the operation plans
  a title or body row** — while its `Status` writes still succeed.
- `commands/backlog-add.md`, `backlog-edit.md`, `backlog-run.md` and `backlog-continue.md` are rewired
  onto the gh transport **inside each one's single existing refusal contract** per `0047_02`, restoring
  `/ptp:backlog-add`'s creation, `/ptp:backlog-run`'s WRITE 0 `runBaseline` write-back,
  `/ptp:backlog-edit`'s title/description/notes and settling edits, and `/ptp:backlog-continue`'s resume
  write. `README.md` states the resulting write surface.
- Spec deltas land in `backlog`, `backlog-github-projects`, `backlog-run` and `backlog-continue`.

## Context

`ptp-backlog` maps ten entry fields onto **five carriers** — the `Status` SINGLE_SELECT custom field, the
item's title, the item's body (whose prose is `description` and whose sentinel block carries
`changeEpics`, `attributionWarnings`, `runBaseline` and `notes`), and the two board stamps
(`skills/ptp-backlog/SKILL.md`, *The carrier table*). `skills/ptp-backlog-write/SKILL.md` dispatches a
write as W1 (create the item with its composed title and body, capturing its node id), W2 (the remaining
payload in canonical field order) and W3 (the single `status` commit), and owns the status-commit
invariant, the two re-read rules, the write journal with its six outcomes and six terminal verdicts,
fail-stop, the ambiguous-create board scan and the orphan repair. Every transport obligation in that file
points at `ptp-github-projects-mcp` — the skill `0047_05` retires — while its own three "verified backend
facts" are `gh` facts. This slice closes that gap.

The evidence was gathered read-only this session and is quoted in `design.md`. Two findings shape the
design beyond the briefed affordances. First, `gh project item-edit`'s title/body route begins
`if !strings.HasPrefix(config.opts.itemID, "DI_") { return cmdutil.FlagErrorf("ID must be the ID of the
draft issue content which is prefixed with `DI_`") }` — so that route needs the **draft-issue content id**,
not the `ProjectV2Item` node id that is the entry's identity. That content id **is** published:
`item-list --format json` serializes each item through `ProjectItem.DetailedItem()`, whose `DraftIssue`
branch emits it at `.items[].content.id`, and `0047_06` carries it as the handle cell `draftIssueId`. The
write path nonetheless obtains it from the compose read, which is fresh exactly where a snapshot-era
coordinate is destructively stale (`design.md` §0.6, §3). Second,
`buildEditDraftIssue` puts **both** title and body into one `UpdateProjectV2DraftIssueInput` and, when only
one flag is given, **fetches and re-sends the other verbatim** — so splitting the two carriers into two
invocations would write the body twice, the first time from `gh`'s own read rather than ptp's composed
one. Both findings are resolved inside machinery the contract already has: the compose read supplies the
coordinate, and the "several planned rows share one dispatch" rule supplies the co-dispatch.

`0047_04` was superseded **before it was applied**, so the live repository still carries the `0042_04`
write path and nothing is currently gated shut — each of the four writer commands still opens *"The board
write path has shipped, so this command writes."* The restoration claim is therefore made precisely: the
operations `0047_04` would have gated, and that the retired MCP transport could not perform, are
**restored relative to that transport and that plan**; relative to the repository as it stands they become
**performable** where they were only nominally so. Neither statement is dressed as the other.

Part of epic 0047's GitHub Projects backlog transport switch to the `gh` CLI, sliced as
`0047_02_backlog-config-gate-enforcement`, `0047_05_backlog-gh-cli-transport`,
`0047_06_backlog-gh-read-path`, `0047_07_backlog-gh-write-path`. This slice depends on
`0047_02_backlog-config-gate-enforcement`, `0047_05_backlog-gh-cli-transport` and
`0047_06_backlog-gh-read-path`. It supersedes the MCP-shaped write-path plan preserved at
`openspec/superseded/0047_04_backlog-write-path-transport-fit/`.

## Goals

- Each of W1, W2 and W3 names a **concrete `gh` invocation** with its required flags, so an implementer
  has no gap to improvise into.
- The write path can **address** every carrier it writes: the `PVTI_` item id for the `Status` route, the
  `DI_` content id for the title/body route, and neither confused for the other or for an identity.
- A composed **multi-line sentinel-fenced body** reaches `gh` as exactly one argument, byte-intact, on
  Windows/Git-Bash, or the operation refuses before dispatching.
- **`unresolved-create`, `unidentified`, the board scan and the orphan repair are reachable and are
  described as reachable**, with the six outcomes and six terminal verdicts intact.
- The **status-option selection rule and its zero/ambiguous-match refusal survive in substance**, still
  evaluated on the pre-dispatch snapshot **before W1**.
- An **issue- or PR-backed entry** is refused **precisely** — per carrier, when the operation plans a
  title or body row — and never over-refused into losing its `Status` writes.
- All four writer commands and the README state the restored write surface, each **inside its single
  existing refusal contract**.

## Non-goals

- **The read protocol, the carrier mapping, the handle table and the ready-set scope** —
  `0047_06_backlog-gh-read-path`. This slice consumes its `Status` field-id and option-id resolution and
  its project-id, naming each **by role**, and decides none of them.
- **The preflight, the configuration surface and the shell-invocation contract** —
  `0047_05_backlog-gh-cli-transport`. This slice consumes its verdicts, its exit-code classification and
  its argument-construction rules and restates none of them.
- **`0047_02_backlog-config-gate-enforcement`'s retained rules** — the configuration gate's placement
  ahead of the branch guard, the three step-0 grounds, board-identity provenance, and above all the
  **one-refusal-contract-per-writer-command** rule. Every wiring edit here lands *inside* that one
  contract; none adds a second.
- **The entry model's ten fields, the sentinel-fenced metadata block, the status option table and the
  status transition table** — all unchanged.
- **Any board-setup migration, any new board custom field, and any change to the required-carrier floor**,
  which stays at one (`Status`).
- **Writing outside the board.** `gh issue edit` / `gh pr edit` are considered and rejected, not
  overlooked; no write reaches a real repository issue or pull request.
- **Any executable code.** Every artifact is a prose contract, a command file, a README section or a spec.

## Alternatives considered

**A. Re-ground W1/W2/W3 on `gh`, obtaining the draft coordinate from the compose read and co-dispatching
title with body (chosen).** *Risk:* low — no new read, no new handle, no new stage, no new verdict, and
the two novel facts land inside machinery the contract already carries. *Effort:* moderate; one skill,
four command files, a README section, four spec deltas, no code. *Reversibility:* high — prose in this
repository, `git revert`-restorable in one commit, and nothing on the board changes. *Blast radius:*
bounded and honest — every write becomes concretely performable on draft-issue entries, and issue-/PR-backed
entries lose only their **title and body** writes — both ride the one `DI_`-gated route — which they
never had, their `Status` writes being untouched. **Chosen** because it is the only option that
restores the full write surface without opening a sibling slice or inventing a store.

**B. Dispatch from `0047_06`'s handle-table cell `draftIssueId` — the snapshot — instead of the compose
read.** That cell **exists**: `0047_06` publishes it from `.items[].content.id`, so this option is a live
seam rather than a hypothetical one. *Risk:* medium — a snapshot-era coordinate goes stale exactly where
staleness is destructive (a card converted from draft to issue between the snapshot and the write would be
dispatched against a dead `DI_` id). *Effort:* low, the value already being at hand. *Reversibility:*
medium. *Blast radius:* two slices. **Rejected on freshness**, not on merit: the cell is real and may be
consumed as a **hint**, and the compose read — which happens anyway, immediately before the dispatch —
stays **authoritative** for the coordinate actually sent.

**C. Keep title and body as two separate `item-edit` dispatches.** *Risk:* high, and it is a **lost
update**, not a stylistic loss: `buildEditDraftIssue` re-sends the unspecified field from `gh`'s **own**
fetch, so a `--title`-only invocation writes a body ptp never composed, over a body a concurrent hand edit
may have changed. *Effort:* lower. *Reversibility:* high. *Blast radius:* silent data loss on the one
carrier holding four merge-written fields. **Rejected outright.**

**D. Bypass `gh` for the body and call `gh api graphql` with `updateProjectV2DraftIssue` directly.**
*Risk:* medium — it works, but it re-implements what `gh` already does correctly and puts ptp on the raw
GraphQL surface for one carrier while every other dispatch goes through the CLI the epic just adopted.
*Effort:* moderate. *Reversibility:* high. *Blast radius:* one carrier, plus a second transport idiom to
maintain. **Rejected**, and recorded as the fallback if `gh` ever removes the draft route.

**E. Write issue- and PR-backed entries' bodies through `gh issue edit` / `gh pr edit`.** *Risk:* high —
it moves a backlog write **outside the board** onto a real repository issue or pull request, which is
exactly the blast radius `ptp-backlog-write`'s premise 2 flags, and it needs repository coordinates the
board read does not publish. *Effort:* moderate. *Reversibility:* poor — the write lands on a third party's
artifact. *Blast radius:* unbounded and outside the store. **Rejected**; the per-carrier refusal is its
consequence.

**F. Write the composed body to a temp file and pass `--body "$(cat <file>)"`.** *Risk:* low mechanically
— it eliminates heredoc delimiter collision entirely, which is a real advantage and is recorded as such.
*Effort:* low. *Reversibility:* high. *Blast radius:* it writes composed backlog content to disk, needs
cleanup on every fail-stop path, and creates an artifact a reader can mistake for the second store
`ptp-backlog` forbids absolutely. **Rejected on that last ground**, with the nonce-collision check adopted
in its place.

## Design

**The three stages, concretely** (`skills/ptp-backlog-write/SKILL.md`). **W1** is
`gh project item-create <number> --owner <owner> --title <title> --body <body> --format json` — one
dispatch carrying **two carriers**, whose `--title` requirement agrees with the schema's non-empty
`title`, and whose `--format json` response yields `.id`, the `PVTI_` node id. **W2**'s title/body
carriers are `gh project item-edit --id <DI_…> --title <title> --body <body> --format json` — draft-issue
entries only, **no `--project-id`**, and **one** dispatch for both carriers. **W3** is
`gh project item-edit --id <PVTI_…> --project-id <PVT_…> --field-id <PVTSSF_…> --single-select-option-id
<option-id> --format json`, where `--project-id` and `--field-id` come from `0047_06`'s read, named by
role. The stage set, the `status`-last order, the disjointness claim and the deleted identity stage are
all unchanged.

**Node-id capture and the ambiguity boundary.** Exit 0 with parseable JSON and a non-empty `.id` captures
the node id and **rebinds every `unidentified` journal row**, the report saying they were rebound. An exit
`0047_05` classifies as unambiguously pre-application yields the existing `failed` row with **no scan**.
**Everything else** — a non-zero exit that is not unambiguously pre-application, a timeout, a killed
process, unparseable stdout, valid JSON carrying no `.id` — is an **ambiguous W1** routed to the board
scan, because a create that landed and whose response was lost is indistinguishable from one that never
landed. Retrying an ambiguous create stays forbidden.

**The draft coordinate.** The compose read `ptp-backlog-write` already mandates before every carrier write
is bound, for the title/body carriers, to one read of the item's content returning `__typename`, `title`,
`body` and — for a `DraftIssue` — the content `id`. It serves three purposes in one call and is still
**not a third check**: it supplies the carrier contents the composed write carries through verbatim, the
`DI_` dispatch coordinate, and the `__typename` on which the per-content-type refusal is decided
**immediately before dispatch**, catching a draft-to-issue conversion the snapshot could not see. Its
existing failure path — halt before that carrier's dispatch, every non-`skipped-identical` row of the
dispatch `not-dispatched`, the report naming the carrier rather than a difference, verdict `refused` or
`uncommitted-partial` — is inherited verbatim.

**Multi-line body emission.** `item-create` and `item-edit` expose **no `--body-file`**, so the composed
body must arrive as an argv element. The obligations are stated transport-independently and `0047_05`'s
shell contract owns the realization: exactly one argument; byte-identical to the composed value except for
trailing newlines the store does not carry; **LF only**; **no shell expansion applied to any byte**, so
backticks, `$`, backslashes and the ```` ```json ```` fence pass through untouched; a **nonce** heredoc
delimiter whose absence from the body is **verified before dispatch**, a collision **refusing** rather
than truncating. W1's `--body` and W2's `--body` are bound identically.

**The status commit.** The existing by-name selection rule is kept **verbatim** and one resolution step is
appended: the option **id** is the `id` of the `field-list` `options[]` entry whose `name` normalizes to
the selected name, under the same trimmed, case-insensitive normalization the read and the selection
already use. The zero-match and ambiguous-match refusal is **untouched** — evaluated over names, on the
pre-dispatch snapshot, **before W1** — so no ordering concept moves. One fail-closed leaf is added: a name
that matches an option carrying **no published id** refuses before W1, naming the option and the missing
id, and is never reported as the ambiguity refusal. Board option order, position and colour stay unread.

**The per-content-type refusal, re-grounded and narrowed.** The premise-2 table becomes: **DraftIssue** →
`gh project item-edit --id <DI_…> [--title] [--body]`; **Issue** and **PullRequest** → **no in-board
path**, the route refusing a non-`DI_` id by explicit prefix check. Because the field-value route carries
**no** `DI_` check, such an entry is **status-writable and body-unwritable**, so the refusal fires **iff
the operation plans a row on the title or body carrier**. Its consequences are stated rather than left to
inference: `/ptp:backlog-edit`'s pure status transitions still work on such an entry; its
`title`/`description`/`notes` edits refuse; **every settling edit refuses**, the mandatory `runBaseline`
clear being a body row; and the runner **never takes** such an entry, WRITE 0 writing `runBaseline` with
`status` — which is the contract's existing *"the runner does not take it"*, now with a reason.

**Writer-command rewiring** (`commands/backlog-add.md`, `backlog-edit.md`, `backlog-run.md`,
`backlog-continue.md`). In each file the preflight-verdict ground moves from `ptp-github-projects-mcp` to
`0047_05`'s gh preflight — same verdict names, new owner — and the content-type ground is re-worded onto
the table above and scoped to an operation planning a title or body row. Everything stays **inside the
single existing refusal contract**: no heading is duplicated and no second refusal paragraph is added, per
`0047_02`. `/ptp:backlog-add` additionally states that a creation is **two dispatches** and that the node
id arrives **with** the item; `/ptp:backlog-run` that WRITE 0's `runBaseline` write-back and WRITE 1/2's
body writes ride the co-dispatched title/body route; `/ptp:backlog-continue` the same of its resume write.
`README.md` states the write surface plainly.

## Risks & edge cases

- **Partial write.** Unchanged: fail-stop at the first `failed` or `unresolved` row, no compensating
  writes, the journal reported in full, `uncommitted-partial` or `uncommitted-partial (orphan item)`. The
  co-dispatch makes the *unit* of a partial larger, not the rules different — title and body now fail
  together, which the contract's "fields sharing a carrier land together or not at all" already governs.
- **Body fence corruption.** Prevented before dispatch by the emission obligations; a delimiter collision
  refuses rather than truncating. A body that nevertheless arrives corrupt is a **read-side**
  `malformed-entry` on `description` on the next read, which the existing malformed-body table handles;
  the write path adds no repair and no compensating write.
- **CRLF.** A `\r` surviving into the body corrupts nothing at the sentinel lines, whose leading and
  trailing whitespace the read ignores, but it **does** persist into `description` prose and into the JSON
  fence's contents and accumulates on every rewrite. The LF-only obligation is stated for that reason, and
  this repository's existing CRLF discipline (`.gitattributes` `eol=lf`, the runtime self-heal) is the
  precedent.
- **Option-name ambiguity.** Unchanged refusal, before W1, on the snapshot; the added id-resolution leaf
  is a distinct fail-closed refusal and must not be reported as the ambiguity one.
- **Orphaned create.** Reachable again and unchanged in repair — set `Status` to `backlog`, or
  `/ptp:backlog-edit` against the node id — with the payload-restore step still **vacuous** because
  `item-create` carries title and body. Where the enumeration did not complete there may be no node id and
  no title to print, and the report says so.
- **Non-draft entry.** Per-carrier refusal naming the content type, the carrier, the fields riding it and
  the missing in-board mutation; `Status`-only operations proceed. The over-refusal hazard — treating such
  an entry as wholly unwritable — is named explicitly so an implementer does not take the shorter road.
- **A card converted from draft to issue mid-operation.** Caught at the compose read by `__typename`, with
  nothing dispatched on that carrier.
- **The `--limit 30` default.** A scan at the default limit on a board of more than 30 items is an
  **incomplete** enumeration and may not yield `failed`; the completeness test
  `length(.items) == .totalCount` is what establishes the difference. A false `failed` would report
  "nothing on the board" and invite the re-run that produces a second card.
- **Token scope.** Verified live this session: the active token carries `gist, read:org, repo` and
  `gh project list` fails with *"your authentication token is missing required scopes [read:project]"*.
  Reading needs `read:project`; **writing needs `project`.** Under `0047_05`'s preflight that is not a
  `ready` verdict, so every writer refuses inside its single refusal contract **before** the branch guard
  per `0047_02`. `gh auth refresh` is a **user action ptp never performs**.
- **Which account writes.** `gh` writes as the **active** account, and two are authenticated here. The
  write path's report names the actor of every dispatch so a card created under the wrong identity is
  legible immediately; resolving or switching accounts is `0047_05`'s surface.
- **Implementation risk: a second refusal contract.** The wiring edits are exactly where a naive edit adds
  a second refusal block. Pinned by a per-file `grep -c` assertion in the verification task.
- **Implementation risk: the two ids conflated.** Pinned by an assertion that no artifact calls the `DI_`
  id an identity and none passes a `PVTI_` id to the `--title`/`--body` route.

## Impact

**Affected spec capabilities.** `openspec/specs/backlog/spec.md` — the ordered write sequence's concrete
invocations, the co-dispatched title/body carriers, the node-id capture boundary, the orphan shape's
restored reachability, and the status commit's name-to-option-id resolution.
`openspec/specs/backlog-github-projects/spec.md` — the board write surface, the body-emission obligations
and the per-content-type write table. `openspec/specs/backlog-run/spec.md` — the runner's three write
points on the gh transport and its non-draft entry disposition.
`openspec/specs/backlog-continue/spec.md` — the resume write on the gh transport.

**Which backlog write operations are restored, plainly.**

- **`/ptp:backlog-add` creates entries again** — `item-create` writes the composed title **and body** in
  one dispatch, and `status: backlog` commits. This is the single affordance whose absence made the
  command impossible under MCP.
- **`/ptp:backlog-run` runs again** — WRITE 0 (`runBaseline` + `in-progress`), WRITE 1 (`changeEpics`,
  `attributionWarnings`) and WRITE 2 (the `runBaseline` clear, the halt-path `notes` append, and
  `in-review` | `blocked`) are all dispatchable.
- **`/ptp:backlog-edit` recovers its full surface** — `title`, `description` and `notes` edits, every
  recovery disposition, cancellation from a stale `in-progress`, and the unset-or-out-of-enum `status`
  repair with a non-null `runBaseline`.
- **`/ptp:backlog-continue`'s resume write works in every case**, including where a hand edit left
  `runBaseline` non-null.

**What still refuses, and why.** An **issue- or PR-backed entry** whose operation plans a **title or body**
row is refused per entry, per carrier: `gh project item-edit`'s title/body route accepts only a `DI_`
content id, and ptp declines to write outside the board. Such an entry's **`Status` writes still succeed**.
Every pre-existing refusal is unchanged: writer eligibility past a fatal problem, a non-`ready` preflight
verdict, degraded scope for a ready-set consumer, the status-option zero/ambiguous-match refusal, and the
backstop refusal on an operation writing `status` on more than one entry.

**Backwards compatibility.** Breaking in the contract's transport wiring, not in the store: no board, no
entry, no node id, no configuration value and no `Status` option is altered, no migration is required, and
a board that worked before still works. A board whose entries are issue- or PR-backed sees **title and
body** writes refuse where the abstract contract implied they might succeed — a refusal replacing a late
failure. Its `Status` writes are unaffected.

## Success criteria

1. `skills/ptp-backlog-write/SKILL.md` names a concrete `gh` invocation with its required flags for each
   of W1, W2 and W3, and carries no surviving reference to a retired MCP tool name or to
   `ptp-github-projects-mcp` as its transport owner.
2. The contract states that the **title and body carriers are co-dispatched** on this transport, on W1 and
   W2 alike, with the three consequences recorded: the compose read is load-bearing, the skip rule takes
   the joint dispatch as its unit, and halt propagation covers both carriers.
3. The **`DI_` content id is stated as a dispatch coordinate and never as an identity**; the entry `id` is
   the `PVTI_` node id everywhere; no artifact routes a `PVTI_` id to `--title`/`--body`.
4. W1's node-id capture states the three-way boundary — captured / `failed` without a scan / **ambiguous →
   board scan** — and the retry prohibition on an ambiguous create survives.
5. The composed body's emission obligations have **one normative home** — a single named subsection
   carrying all five together: one argv element, LF only, no expansion, a verified nonce delimiter,
   refusing on collision — and they bind W1 and W2 identically, with no second statement of them
   diverging from it.
6. **`unresolved-create`, the journal's `unidentified` value, the board scan and the orphan repair are
   each stated as REACHABLE**, `0047_04`'s opposite derivation is named as reversed, and the journal still
   enumerates **six** outcomes and **six** terminal verdicts with `committed-partial` alone unreachable.
7. The board scan carries the completeness test `length(.items) == .totalCount` and names the `--limit`
   default of 30 as the concrete incomplete-enumeration hazard.
8. W3's by-name selection rule and its zero/ambiguous-match refusal are unchanged in substance and still
   fire **before W1** on the snapshot; the name-to-option-id step and its missing-id leaf are stated and
   distinguished from the ambiguity refusal.
9. The per-content-type table names DraftIssue as writable and Issue/PullRequest as having **no in-board
   body path**, and the refusal is scoped to an operation that plans a **title or body** row, with
   `Status` writes explicitly still available.
10. Each of `commands/backlog-add.md`, `backlog-edit.md`, `backlog-run.md`, `backlog-continue.md` carries
    the rewiring **inside its single existing refusal contract** — `grep -c` on the refusal heading
    returns `1` in each file — and `README.md` states the restored write surface and the per-content-type
    limit.
11. `npx -y openspec validate 0047_07_backlog-gh-write-path --strict` passes.
12. No local-file fallback is introduced anywhere, no compensating write is added, no refusal offers a
    workaround ptp performs, and no write reaches a repository issue or pull request.

## Source

- Brainstorm:
  `E:\git\AlmogMaayan\ptp\openspec\changes\0047_07_backlog-gh-write-path\brainstorm.md`
- Prior diagnostic (slice 01, **read-only input, not modified by this slice**):
  `E:\git\AlmogMaayan\ptp\openspec\changes\0047_01_backlog-projects-tool-shape-mismatch\analysis.md`
- Closest prior art, superseded and preserved:
  `E:\git\AlmogMaayan\ptp\openspec\superseded\0047_04_backlog-write-path-transport-fit\`
- Live `gh` evidence: `gh --version`, `gh auth status`, `gh project item-create --help`,
  `gh project item-edit --help`, `gh project item-list --help`, `gh project field-list --help`,
  `gh project view --help`, and `cli/cli` source at tag `v2.89.0` — all read-only; **no `gh` write
  command was run**. Quoted line by line in `design.md`.
