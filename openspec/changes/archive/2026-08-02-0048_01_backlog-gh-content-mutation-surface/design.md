# Design — 0048_01_backlog-gh-content-mutation-surface

Five decisions, each of which a later slice would otherwise have to make for itself and would make
differently in each place.

---

## D1 — The mutation route is `gh api graphql` against the content node id, not `gh issue edit` / `gh pr edit`

### The two grounds the existing rejection rests on

`skills/ptp-backlog-write/SKILL.md` rejects the porcelain **as a decision rather than as an absence**, on
two grounds:

1. it writes a **real repository issue or pull request, outside the board** — the blast radius;
2. it needs **repository coordinates the board read does not publish**.

Only ground 2 is a transport fact, and only ground 2 dissolves.

### Why the node-id mutation dissolves ground 2

`gh issue edit` addresses its target as `<number>` plus `--repo <owner>/<repo>`. The board read publishes
neither: a `ProjectV2Item`'s content is addressed by **node id**, and deriving `owner/repo/number` from it
means a second read purely to construct the coordinates the first read already had a sufficient address
for. A global node id **is** the address; `UpdateIssueInput.id` and `UpdatePullRequestInput.pullRequestId`
are both `ID!` and take nothing else.

### Why it is the better route even where the porcelain would work

- **One mutation carries both carriers.** `title` and `body` are two fields of one input, so the joint
  title/body dispatch the draft route already has (`gh project item-edit --title … --body …`, one call)
  is **preserved in shape** on the non-draft route. A route that needed two calls would fracture the
  write path's dispatch/outcome accounting, which is built on one dispatch carrying both carriers.
- **One surface, already admitted.** `gh api graphql` is already an enumerated row with its version
  verified. Admitting the porcelain adds two subcommands whose flag sets are a second verification
  surface and a second failure vocabulary.
- **No `--body-file` gap to route around.** The passthrough takes the body as a variable argument, so the
  body-emission obligations apply unchanged rather than needing a porcelain-specific carve-out.

### What is verified, and what it cost

Introspected live at `gh` 2.89.0, read-only:

| Mutation | Target input field | Type | Carries |
|---|---|---|---|
| `updateIssue` | **`id`** | `ID!` | `title: String`, `body: String` |
| `updatePullRequest` | **`pullRequestId`** | `ID!` | `title: String`, `body: String` |

**The asymmetric field name is the trap this decision must bind.** Nothing about the two mutations warns
you that one says `id` and the other says `pullRequestId`; an implementation that assumed uniformity would
fail on exactly one of the two content types, and only against a PR-backed board item — the rarer case,
so discovered late.

`updateProjectV2DraftIssue` also exists, and is **deliberately not admitted**: drafts already have a
working in-board route through `gh project item-edit`, and admitting a second route to the same object
would create two ways to write one carrier with no rule deciding between them.

### Ground 1 is accepted, not dissolved — and the contract says so

The node-id route writes **the same object** the porcelain would. Widening the write path means backlog
metadata lands in a real repository issue's body, visible to that repository's watchers and recorded in
the object's own edit history. That is the epic's accepted consequence, not a side effect this slice can
argue away, and the transport contract states it in terms. Stating it here is what stops a later reader
from inferring — reasonably, from the fact that the porcelain was rejected and this was admitted — that
the admitted route is somehow board-confined.

### Blast-radius containment that *is* bound here

The admitted mutations write **title and/or body and nothing else**. `UpdateIssueInput` also accepts
`state`, `labels`, `assignees`, `milestoneId`, `projectIds`, and more; every one of them is outside the
admission. A closed admission is what keeps the widening from becoming *"the backlog can edit your
issues."*

---

## D2 — The surface table gains no row; the admitted mutations get their own enumeration

The surface table's stated invariant is **one row per subcommand**, and its stated purpose is that a
change in the `gh` surface is *one edit here*. Adding a second `gh api graphql` row would break the first;
overloading the existing row's *Used by* cell with mutation names would break the second, because the
information that actually needs enumerating is per **operation** — a name, an input coordinate, and which
path may issue it.

So: the `gh api graphql` row stays one row and gains the write path in its *Used by* cell, and a
**companion admitted-mutation table** sits beneath the surface table. The two tables answer different
questions — *which binary surface do we call* versus *which operations of the one non-porcelain surface
are admitted, and to whom* — and keeping them apart is what lets the mutation admission be **closed and
enumerable** while the subcommand table stays a plain inventory.

---

## D3 — Rules 7 and 8 are re-scoped to the write path, not loosened

**Rule 7 (prohibited verbs) changes membership not at all.** Its fifteen verbs are `gh project`
subcommands; the admission adds no `gh project` verb. What changes is its exception clause, which names
the archived slice `0047_07_backlog-gh-write-path`. An archived change id is a poor anchor for a live
prohibition, so it is re-anchored onto the **skill** that is the write path (`ptp-backlog-write`), with
the slice id kept as provenance. The absolute limb — `gh auth refresh` / `login` / `switch` / `logout`,
**no exception at all and in no slice** — is preserved verbatim and is deliberately *not* touched by the
re-scoping, because it is the one prohibition the write path does not get an exception from either.

**Rule 8 is internally inconsistent today and the fix is not a loosening.** It says a `gh api graphql`
call is *"a query, never a mutation"* absolutely, and then scopes only its `--method` limb to *"outside
the write path."* The repaired rule:

- **query everywhere**, and outside the write path **only** a query — unchanged for the preflight, for
  archive reachability, and for the read path;
- **mutation only on the write path, and only from the enumerated admitted set** — so admission is closed
  rather than open-ended;
- the explicit-method limb binds an **explicitly set** `--method` / `-X`. The GraphQL endpoint's own
  intrinsic method is not an `-X` setting, so the rule no longer reads as forbidding the very call it
  admits. This is a clarification of what the rule always meant, not a new permission: a `gh api` call
  that sets a non-`GET` method by flag is still prohibited outside the write path.

---

## D4 — The composed body on a GraphQL variable: same five obligations, no sixth

`ptp-backlog-write` §*The composed body's emission obligations* is the **one normative home** of the five
obligations, and this slice does not move it or restate it. What this slice binds is that the five apply
to the passthrough route **identically**, and it does so by making the passthrough route's argv shape
concrete enough that they can:

| Obligation | On `--body <value>` | On the passthrough |
|---|---|---|
| 1 — exactly one argument | the value is one argv element | the whole `body=<value>` **field argument** is one argv element |
| 2 — byte-identical but for trailing newlines | as composed | identical, and the `$( … )` trailing-newline caveat is the same caveat |
| 3 — LF only | as composed | identical |
| 4 — no shell expansion on any byte | single-quoted heredoc into a variable, passed `"$body"` | identical construction, passed as the field value |
| 5 — nonce delimiter, absence verified before dispatch | the heredoc delimiter | identical |

Three passthrough-specific *applications* — not new obligations:

1. **The body rides a variable; the query document is a constant.** Interpolating a composed body into a
   query string is the GraphQL form of interpolating a value into a command string, which rule 2 already
   prohibits for exactly the same reason: a body carrying `"`, `{`, `}`, or `$` would otherwise change the
   document's meaning rather than its data. So the document carries **no** value of configuration, board,
   or entry origin, and every value is a variable.
2. **Raw string field, never a typed field.** A typed field reads a leading `@` as a **file path** and
   coerces number- and boolean-shaped values. A body beginning `@` is ordinary prose; a title of `true`
   is an ordinary title. The typed form's `@file` variant is attractive — it would remove the `$(cat …)`
   substitution entirely — and is **deliberately deferred**, because whether the typed field coerces file
   contents was not verified first-hand and an unverified form has no place on the carrier that holds the
   metadata fence.
3. **`name=value` splits at the first `=`.** The value is everything after it, so a body or title
   containing `=` needs no escaping — which is the same *no per-value escaping rule* property rule 2
   exists to deliver.

**No sixth obligation is added.** A sixth would have to be restated at the normative home in
`ptp-backlog-write`, which this slice does not edit, and would leave two homes disagreeing about how many
there are.

---

## D5 — Token scope: disclose on the record, do not add a tier

### Why a new tier is not available

The scope a repository body write needs is **`repo`** (or `public_repo`, public repositories only). It is
not a Projects scope, and the closed set of three verdicts and the fixed four stages are both stated
invariants of the contract and of the spec. So the candidate shapes were:

| Option | Verdict | Why not / why |
|---|---|---|
| A — a fifth stage plus a fourth verdict | rejected | breaks *exactly four ordered stages* and *no fourth verdict SHALL be added*, both stated absolutes, to carry a fact that stops nothing |
| B — a stopping branch inside S3 | rejected | would refuse a configuration that provably works for every draft write and every board field write |
| C — no field; consumers test `scopes` themselves | rejected | duplicates a three-way membership test per consumer, in exactly the shape `writeScope` already exists to centralize, and gives the `[]` case no shared answer |
| **D — one new record field, disclosed, stopping nothing** | **chosen** | costs no stage, no call, no verdict, no label; mirrors `writeScope`'s literals so consumers read it the way they already read one |

### The mapping, and why `public_repo` is `"indeterminate"`

```
"repo"        in scopes                        -> contentScope = "yes"
"public_repo" in scopes, "repo" not            -> contentScope = "indeterminate"
neither in scopes, scopes non-empty            -> contentScope = "no"
scopes is []  (absent, empty, unparseable)     -> contentScope = "indeterminate"
```

`public_repo` is genuinely *not established* rather than yes-or-no: whether the item's repository is
public is a fact **no stage reads** — S4 reads the board, never a repository — so both answers would be
guesses. `"indeterminate"` is the honest cell, and because `"indeterminate"` never authorizes anything, it
fails closed without refusing.

### Why it stops nothing, stated as an asymmetry rather than as leniency

`writeScope`'s absent-both case **is** a stopping branch, and correctly so: with neither Projects scope,
*no* backlog operation can reach the store at all. `contentScope`'s absent case stops nothing, because
with no repository scope **every draft entry write and every board field-value write still works** — the
whole store remains readable and largely writable. Refusing the invocation would refuse a provably working
configuration, which is the same argument S3's indeterminate branch already makes one layer up.

### Where it is computed, and the init-block property it inherits

Inside **S3**, from **S2's payload**, adding no call and no observation — the *S3 costs no call* property,
unchanged. And it is **initialized in the init block** alongside `archiveReachable` and `writeScope`, for
the reason property (f) already spells out: every stage returns, so a field first assigned after the
verdict branches is assigned on **no** stopping path, leaving it undefined under exactly the verdicts the
record requires it to carry a value under.

### Disclosure is not authorization, even at `"yes"`

The contract already refuses to say *"this write will be permitted"* — repository- and organization-level
permissions are not token scopes. `contentScope: "yes"` therefore means *the token carries `repo`*, never
*the acting account may write that repository*. A 403 remains a **runtime failure of the write path**,
handled by the write path's own failure machinery, and is never retro-classified as a preflight failure.

### What consumers may and may not do with it

- **MAY** refuse a planned content write ahead of dispatch on a determinate `"no"` — cheap, fail-closed,
  and better than a 403 mid-sequence on a store with no compensating writes.
- **SHALL NOT** treat `"indeterminate"` as `"no"`. That would refuse every fine-grained-PAT session, which
  reports no scopes at all.
- **SHALL NOT** turn either value into a preflight stop, and SHALL NOT render such a refusal through the
  six-label STOP message, which renders **preflight-stopping verdicts** only. A consumer's own refusal is
  its own message, and it names `gh auth refresh -s repo` as the **user's** action — ptp running it
  remains prohibited with no exception.

Whether `ptp-backlog-write` takes the MAY is `0048_03`'s decision, not this contract's.
