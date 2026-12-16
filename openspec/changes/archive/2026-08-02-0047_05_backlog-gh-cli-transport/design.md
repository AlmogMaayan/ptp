# Design — `0047_05_backlog-gh-cli-transport`

The architectural substance behind `proposal.md`: the preflight stage machine, the verdict mapping, the
record shape, the shell-invocation contract, and the retirement/migration path. Every `gh` output quoted
here was produced read-only in this repository during planning; no command that writes was run.

---

## 1. Verified `gh` evidence

Everything the design rests on, with the exact output relied upon.

### 1.1 The binary

```console
$ gh --version
gh version 2.89.0 (2026-03-26)
https://github.com/cli/cli/releases/tag/v2.89.0
```

### 1.2 Authentication, machine-readable

```console
$ gh auth status --active --json hosts
{"hosts":{"github.com":[{"state":"success","active":true,"host":"github.com",
"login":"git37","tokenSource":"keyring","scopes":"gist, read:org, repo",
"gitProtocol":"https"}]}}
$ echo $?
0
```

`gh auth status --help` states the property this design depends on:

> *"Note that when using the `--json` option, the command will always exit with zero regardless of any
> authentication issues, unless there is a fatal error."*

Two accounts are authenticated in this environment — `git37` (active) and `AlmogMaayan` (not) — which is
exactly why the identity must be **read and disclosed** rather than assumed.

### 1.3 The two scope tiers, in `gh`'s own words

Read tier, from a failing read command's **stderr**:

```console
$ gh project list --owner git37
error: your authentication token is missing required scopes [read:project]
To request it, run:  gh auth refresh -s read:project
$ echo $?
1
```

Write tier, from `gh project --help`:

```console
$ gh project --help
Work with GitHub Projects.

The minimum required scope for the token is: `project`.
You can verify your token scope by running `gh auth status` and
add the `project` scope by running `gh auth refresh -s project`.
```

The same scope failure reaches the board stage identically:

```console
$ gh project view 5 --owner git37 --format json
error: your authentication token is missing required scopes [read:project]
To request it, run:  gh auth refresh -s read:project
$ echo $?
1
```

**Load-bearing:** the failure exits **`1`**, not `4`. Any design branching on exit code `4` to detect an
authentication problem would miss the most common one.

### 1.4 `gh api graphql` — same binary, same auth, same scope

```console
$ gh api graphql -f query='query{viewer{login}}'
{"data":{"viewer":{"login":"git37"}}}
$ echo $?
0

$ gh api graphql -f query='query{user(login:"git37"){projectV2(number:5){id title}}}'
{"errors":[{"type":"INSUFFICIENT_SCOPES", … "The 'projectV2' field requires one of the
following scopes: ['read:project'], but your token has only been granted the:
['gist', 'read:org', 'repo'] scopes." …}]}
```

GraphQL works under the current token and fails on `projectV2` with the *same* `read:project`
requirement — which is what makes admitting it cost nothing and what makes §6's archive question
answerable.

### 1.5 Exit codes

```console
$ gh help exit-codes
- If a command completes successfully, the exit code will be 0
- If a command fails for any reason, the exit code will be 1
- If a command is running but gets cancelled, the exit code will be 2
- If a command requires authentication, the exit code will be 4
```

### 1.6 The subcommand surface

`gh project --help` lists: `close`, `copy`, `create`, `delete`, `edit`, `field-create`, `field-delete`,
`field-list`, `item-add`, `item-archive`, `item-create`, `item-delete`, `item-edit`, `item-list`,
`link`, `list`, `mark-template`, `unlink`, `view`.

Flags verified individually:

| Command | Verified flags |
|---|---|
| `gh project view [<number>]` | `--owner`, `--format json`, `--jq`, `--template`, `--web` |
| `gh project field-list [<number>]` | `--owner`, `--limit` (default 30), `--format json`, `--jq` |
| `gh project item-list [<number>]` | `--owner`, `--limit` (default 30), `--query`, `--format json`, `--jq` |
| `gh project item-create [<number>]` | `--owner`, `--title`, `--body`, `--format json`, `--jq` |
| `gh project item-edit` | `--id`, `--project-id`, `--title`, `--body`, `--field-id`, `--text`, `--number`, `--date`, `--single-select-option-id`, `--iteration-id`, `--clear`, `--format json` |
| `gh project item-archive [<number>]` | `--owner`, `--id`, `--undo`, `--format json` |

`gh project item-list`'s flag set is **complete** as listed and contains **no include-archived input**;
`--query` is documented as *"Filter items using the Projects filter syntax, e.g. `assignee:octocat
-status:Done`"*. `gh project item-archive --undo` confirms archived is a real item state.

`gh project item-edit --help` states the constraint `0047_07` will build on: *"For non-draft issues, the
ID of the project is also required, and only a single field value can be updated per invocation."*

---

## 2. Why the MCP mechanism has no successor, item by item

| MCP mechanism | Fate | Why |
|---|---|---|
| eight verbatim per-verb tool names | **deleted** | matches no live server (`0047_01` analysis); a `gh` subcommand's existence is a property of the binary, not the session |
| `mcp__` + `sanitize(serverName)` + `__` derivation | **deleted** | there is no tool prefix |
| the namespace-evidence table | **deleted** | it existed to justify the derivation |
| literal-namespace containment (*exactly one file may spell an `mcp__` literal*) | **deleted, and strengthened** | no live repository file spells a **GitHub-Projects** one at all. The invariant is scoped to *this* transport's namespace: `skills/ptp-prd/SKILL.md:151` spells `mcp__atlas-engine__engine_preflight` for an unrelated backend probe, and that literal is load-bearing and out of scope |
| anti-truncation result-count floor | **deleted** | it was a property of a tool-schema lookup mechanism |
| loaded-vs-deferred inventory taxonomy | **deleted** | no per-session inventory participates |
| corroboration (best-effort, skippable, non-mutation unestablished) | **deleted** | every preflight stage is provably non-mutating, so the hedge has no case |
| `present` / `missing` lists | **deleted** | nothing to enumerate; `stage` replaces them |
| the seven-label STOP message | **six labels** | five named MCP artifacts |
| the six-row conditional-repair table | **deleted** | replaced by the stage ladder, where each failure *is* the diagnosis |
| the three verdicts | **kept verbatim** | the two `gh` scope tiers land on the same two tiers |
| `archiveReachable` (name + three literals) | **kept verbatim** | its consumers are unchanged; only the establishment rule moves |
| once-per-invocation memoization, never persisted | **kept**, re-keyed on board identity | there is no server name to key on |
| never-silently-proceed, no fallback, no `--force` | **kept verbatim** | transport-independent |

---

## 3. The preflight stage machine

```
GH-PREFLIGHT(resolved backlog configuration):
  # PRECONDITION (0047_02, unchanged): the invoking command has already taken the
  # configuration gate as its own first action and did not refuse. The preflight is
  # therefore only ever reached with a COMPLETE configuration and a non-colliding
  # resolved status-option table.
  # Runs AT MOST ONCE per ptp invocation, memoized in memory on
  # (projectOwner, projectNumber). NEVER persisted.

  ghVersion = account = host = tokenSource = projectId = null
  scopes    = []
  writeScope = "indeterminate"
  archiveReachable = "unknown"   # SET AT INIT, NOT AFTER THE VERDICT. Every stage
                                 # below RETURNs, so a field first assigned after
                                 # the verdict branches would be assigned on NO
                                 # stopping path — leaving it undefined under
                                 # exactly the verdicts the record requires it to
                                 # carry a value under. Initializing it here is
                                 # what makes "never null" true on every path.

  ── S1 BINARY ────────────────────────────────────────────────────────────────
  stage = "binary"
  run `gh --version`
     not on PATH, or non-zero exit
        -> verdict = unavailable, cause = BINARY_CAUSE, RETURN
     zero exit
        -> ghVersion = the version token on the first output line

  ── S2 AUTHENTICATION ────────────────────────────────────────────────────────
  stage = "authentication"
  run `gh auth status --active --json hosts`
     # exits 0 unless FATAL: the state is read from the JSON, never from the exit
     # code, and never from the human-readable (non-JSON) rendering
     # `hosts` is a MAP keyed by host, so more than one host may carry an active
     # entry. ptp passes no --hostname and sets no GH_HOST, so the entry taken is
     # the one for the host `gh` itself would call — its own default host. Where
     # that cannot be decided from the payload, S2 FAILS rather than picking one:
     # a guessed host is a guessed identity, which is what §8 forbids.
     entry = the active entry for gh's own default host
     non-zero exit, or stdout does not parse as JSON,
       or no host entry, or no entry with active == true,
       or no single such entry can be identified for gh's default host,
       or that entry's `state` != "success"
        -> verdict = unavailable, cause = AUTH_CAUSE, RETURN
     otherwise
        -> account     = entry.login
           host        = entry.host
           tokenSource = entry.tokenSource

  ── S3 TOKEN SCOPE ───────────────────────────────────────────────────────────
  stage = "scope"
  # read from the SAME S2 payload — no second call, so no second observation
  scopes = split(entry.scopes, ",") each trimmed        # [] when absent/empty
     "project"      in scopes                  -> writeScope = "yes"
     "read:project" in scopes, "project" not   -> writeScope = "no"
     neither in scopes AND scopes is non-empty -> verdict = unavailable,
                                                  cause = SCOPE_CAUSE, RETURN
     scopes is []  (absent, empty, unparseable)-> writeScope = "indeterminate"

  ── S4 BOARD REACHABILITY ────────────────────────────────────────────────────
  stage = "board"
  run `gh project view <projectNumber> --owner <projectOwner> --format json`
     non-zero exit
        -> verdict = unavailable, cause = BOARD_CAUSE(gh stderr verbatim), RETURN
     zero exit, stdout does not parse as JSON
        -> verdict = unavailable, cause = BOARD_CAUSE(unparseable), RETURN
     zero exit, parsed, but `.id` is absent, null, or not a non-empty string
        -> verdict = unavailable, cause = BOARD_CAUSE(no board id), RETURN
           # S4 does NOT pass on a merely parseable payload. Passing here with a
           # null projectId would break the record's "non-null exactly where the
           # board stage passed" invariant AND leave 0047_07 unable to build the
           # --project-id every non-draft field write requires.
     zero exit, parsed, `.id` present
        -> projectId = parsed.id

  ── VERDICT ──────────────────────────────────────────────────────────────────
     writeScope == "yes"           -> verdict = ready,     cause = null
     writeScope == "no"            -> verdict = read-only, cause = WRITE_SCOPE_CAUSE
     writeScope == "indeterminate" -> verdict = read-only, cause = UNKNOWN_SCOPE_CAUSE

  ── ARCHIVE REACHABILITY (defined on every path; input to NO branch above) ────
     # The "otherwise" case needs no line here: it is the INIT value above, which
     # every early RETURN already carries out with it. This block only ever
     # UPGRADES the initialized "unknown", and only where S4 passed.
     S4 reached AND passed -> archiveReachable = this contract's established value
```

### 3.1 Six properties, each separately load-bearing

**(a) Ordered, stopping at the first failing stage.** Running S4 after a failed S2 would report *"board
unreachable"* to a logged-out user — a transport error standing in for a one-command fix. That is
precisely the failure mode `skills/ptp-backlog/SKILL.md` §*Why the completeness verdict is step 0 and not
part of the preflight* already identifies at the configuration boundary; the ladder applies the same
principle **inside** the preflight.

**(b) The last stage reached is published**, so a consumer names the failing layer without parsing a
cause string.

**(c) Every stage's mechanism is provably non-mutating.** `gh --version`, `gh auth status`, and
`gh project view` are reads. This is why the MCP contract's *"the mechanism must be a lookup the caller
has established as non-mutating; where that cannot be established the step is skipped and the cause
degrades"* hedge is **deleted rather than carried forward** — it has no reachable case.

**(d) No short-circuit and no bypass.** Every stage runs on every invocation that reaches the preflight;
no configuration value skips one; nothing reaches `ready` without S1–S4 all passing. This preserves the
MCP contract's *"There are no short-circuit branches"* absolute in substance.

**(e) S3 costs no call.** The scopes ride S2's payload. A separate scope probe would be a second
authentication read that could observe a different state between the two calls.

**(f) `archiveReachable` is defined on every path and is an input to no branch.** Same structural reason
the MCP contract ordered its step 4 before the verdict branches: every stage RETURNs, so a field first
*assigned* after those branches would be assigned on no stopping path at all, leaving it undefined under
exactly the stopping verdicts the record requires it to carry a value under. The mechanism that closes
this is **initialization at entry, not placement**: `archiveReachable` is set to `"unknown"` in the init
block, so every early RETURN carries a defined value out, and the trailing block only ever **upgrades**
it — and only where S4 passed. Placing the block later and relying on it to run is the bug this property
exists to prevent; a reader who "tidies" the init line reintroduces it.

### 3.2 Memoization

At most once per ptp invocation, in memory, keyed on the resolved `(projectOwner, projectNumber)` pair
rather than on a server name, there being none. **Never persisted** — not to a cache file, not into any
store — because a stored verdict outlives the auth state that justified it and persisting anything would
turn a read-only command into a writer.

Three non-claims survive verbatim from the retired contract, and one is refined:

- **Not a liveness monitor.** A token revoked mid-invocation surfaces through the failing call's own
  error path.
- **Not a completeness check.** `ready` means *the ladder passed*, never *the configuration is complete*;
  completeness is the resolver's separate verdict and `0047_02` owns its gate.
- **Not an authorization guarantee — refined honestly.** The MCP contract said a visible write tool says
  nothing about token scope. Here S3 *does* read the token's granted scopes, so the contract **may** say
  *"the token carries the `project` scope"* — but it **SHALL NOT** say *"this write will be permitted."*
  Repository- and organization-level project permissions are not scopes; a 403 remains a runtime failure
  belonging to `0047_07`.

---

## 4. Verdict mapping

| Verdict | Reached when | Reader | Writers |
|---|---|---|---|
| `ready` | S1–S4 pass and `scopes` contains `project` | proceed | proceed |
| `read-only` | S1–S4 pass and `scopes` contains `read:project` but not `project` | **proceed** | **STOP** |
| `read-only` | S1–S4 pass and `scopes` could not be established | **proceed** | **STOP** |
| `unavailable` | S1 failed (no binary) | **STOP** | **STOP** |
| `unavailable` | S2 failed (not authenticated / active account unhealthy) | **STOP** | **STOP** |
| `unavailable` | S3 failed (neither project scope, scopes established) | **STOP** | **STOP** |
| `unavailable` | S4 failed (board unreachable or unparseable) | **STOP** | **STOP** |

**This is a mapping, not an invention.** `gh` states the two tiers itself (§1.3): `read:project` is what
a read command demands, `project` is the minimum the command group's help names for the whole surface.
`project` is the **superset** — a token carrying it reads as well as writes — so a token carrying both
resolves `ready`. The two tiers land exactly on the two tiers the MCP contract already had (read tier /
read + write tier), so the three verdict names, the closed set of three, and the per-verdict stop scoping
survive **byte-for-byte**. `0047_02`'s consumer table and `skills/ptp-backlog/SKILL.md`'s read-protocol
step-1 branch need no edit.

**Indeterminate scope fails closed toward `read-only`, and the asymmetry is not close.** By the time
scope is indeterminate, S4 has **demonstrated** reads by actually reading the board; nothing has
demonstrated writes. Resolving `unavailable` would refuse a provably-working read. Resolving `ready`
would send a writer at a token that may 403 partway through an ordered write sequence, on a store with
no backup, no history, and no compensating writes (`openspec/specs/backlog/spec.md` §*Writers fail-stop
on the first failure and never issue a compensating write*). `read-only` is the only honest cell.

**No fourth verdict is added**, and the two verdicts the MCP contract had already deleted
(`not-applicable`, `misconfigured`) stay deleted: there is no non-Projects store, and there is no
configuration under which the preflight does not apply.

---

## 5. The preflight record

```jsonc
{
  "ghVersion":        "2.89.0",                       // null ONLY when S1 failed
  "account":          "<login>",                      // null ONLY when S2 not passed
  "host":             "github.com",                   // null ONLY when S2 not passed
  "tokenSource":      "keyring",                      // null ONLY when S2 not passed
  "scopes":           ["gist", "read:org", "repo"],   // ALWAYS an array; [] when unestablished
  "writeScope":       "yes" | "no" | "indeterminate", // never null
  "stage":            "binary" | "authentication" | "scope" | "board",  // last stage REACHED
  "projectId":        "<board node id>" | null,       // null ONLY when S4 not passed
  "verdict":          "ready" | "read-only" | "unavailable",
  "cause":            "…" | null,                     // null ONLY when verdict is "ready"
  "archiveReachable": true | false | "unknown"        // never null
}
```

Per-verdict field table — *"unspecified" is not an available answer, because the record is a seam*:

| Verdict | `ghVersion` | `account` / `host` / `tokenSource` | `scopes` | `writeScope` | `stage` | `projectId` | `cause` | `archiveReachable` |
|---|---|---|---|---|---|---|---|---|
| `ready` | set | set | non-empty | `"yes"` | `"board"` | set | `null` | `true` \| `false` |
| `read-only` | set | set | non-empty or `[]` | `"no"` \| `"indeterminate"` | `"board"` | set | non-null | `true` \| `false` |
| `unavailable` | set unless S1 failed | set unless S2 not passed | as far as established | as far as established | the failing stage | `null` | non-null | `"unknown"` |

### 5.1 Why each dropped field is dropped

- **`serverName`** — there is no server. `account` + `host` are the *who am I acting as* fact, and,
  unlike `serverName`, they are **resolved by `gh`, never configured**, so there is nothing to adopt,
  substitute, or invent.
- **`namespace`** — there is no tool prefix, so there is no literal to contain.
- **`present`** — there is no per-session inventory (§2).
- **`missing`** — same. `stage` replaces both and is strictly more informative: a stage names a **layer
  and a repair**, where a missing-tool list named a **symptom**.

### 5.2 Why `projectId` is added

`gh project item-edit --help`: *"For non-draft issues, the ID of the project is also required."* Every
non-draft field write `0047_07` issues therefore needs `--project-id`. Publishing it on the record means
the write path pays **no board call per write**, and — more importantly — cannot observe a *different*
project than the one the preflight admitted.

It is a **transport dispatch coordinate, never an entry identity.** The entry's identity is the board
item's own node id, per `openspec/specs/backlog/spec.md` §*The entry identifier is the board item's own
node id*, which this slice does not touch. This is the same discipline superseded `0047_04` applied to
the numeric `item_id`, carried across the transport switch intact.

### 5.3 Invariants a consumer may rely on

- `scopes` is **always an array**, so it is iterated without a nullity check.
- `writeScope`, `stage`, `verdict`, and `archiveReachable` are **never null**.
- `cause` is null **only** under `ready`.
- Every field has a **defined value under every verdict**; the record defines no "value not produced"
  state, and no consumer is required to render one.

---

## 6. Archive reachability

`archiveReachable` keeps its **field name** and its **three literals** — `true`, `false`, `"unknown"` —
so `skills/ptp-backlog/SKILL.md` §*Degraded scope — when archived items are unreachable* and
`openspec/specs/backlog-github-projects/spec.md` §*Unreachable archived items degrade scope without
manufacturing defects* need **no edit**. That preservation is deliberate: the fact's consumers are
unchanged; only its establishment rule moves.

**The new rule.** The MCP contract established the fact from a *fetched tool schema* and fell back to
`"unknown"` wherever no schema was inspected — a fallback that fired often, because presence could be
established by a route that inspects nothing. Under `gh` the question is answerable, because this
contract **admits `gh api graphql`** (§1.4): same binary, same auth, same scope. The surface whose
documented inputs decide the question is therefore the **ProjectV2 GraphQL schema** rather than a
wrapper's flag list. Consequently:

> Where the preflight **reached and passed S4**, `archiveReachable` carries this contract's established
> value — determinate, never `"unknown"`. `"unknown"` is reachable **only** where S4 was not reached or
> not passed, i.e. only under `unavailable`, where nothing about the board was established at all.

**The established value is bound `false`, in exactly one line of the transport skill.** The evidence:
`gh project item-list`'s complete flag set (§1.6) contains no include-archived input, and the
`ProjectV2.items` connection behaviour the retired contract recorded — *only non-archived items, no
include-archived filter on the connection; `isArchived` is a field to read on an item that came back, not
a way to make archived items come back* — is unaffected by which client calls it. It is recorded as an
**assumption a later slice may correct upward on positive schema evidence only**, exactly as the retired
contract recorded its tool spellings, and `0047_06_backlog-gh-read-path` — which owns the read
protocol's concrete `gh` calls — is named as the single correction point. Re-verifying it first-hand was
not possible here: the active token lacks `read:project`, so no live `projectV2` query runs (§1.3, §1.4).

**Three absolutes carry over verbatim.**

1. **Never inferred from a result set.** A complete fetch of a board holding no archived cards is
   byte-identical to an archive-limited fetch.
2. **Fails closed.** Never `true` without positive schema evidence. Wrong toward `false` costs a
   withheld ready set, repaired by one line; wrong toward `true` costs the runner **executing the wrong
   epic**, discovered late.
3. **Never changes the verdict**, never adds a verdict, never adds a STOP label.

**Named consequence.** With the value `false`, `ptp-backlog` runs under degraded scope on every
invocation, so the ready set is **withheld on every invocation** and `/ptp:backlog-run` refuses. This is
identical to the consequence superseded `0047_03` had already bound for the MCP transport — it is not a
regression introduced here — and `0047_06` is the slice positioned to lift it.

---

## 7. The STOP message and the self-naming repair ladder

Six labels, **in this order**, followed by the **unlabeled** trailing prohibition line:

```
GitHub Projects backlog preflight FAILED — no backlog operation ran.
  stage:         token scope
  gh:            2.89.0
  account:       <login> on github.com   (resolved by gh; token from keyring)
  board:         <owner> / project #<n>  (backlog.projectOwner — project config;
                                          backlog.projectNumber — global config)
  likely cause:  the authenticated token carries neither the read:project nor the
                 project scope, so no Projects data can be read
  repair:        gh auth refresh -s read:project
ptp does NOT silently proceed. No backlog operation ran and no local backlog file was
read, created, or written.
```

1. `stage:` 2. `gh:` 3. `account:` 4. `board:` 5. `likely cause:` 6. `repair:`

The set is **invariant at six**; a conforming implementation SHALL NOT substitute its own label names and
SHALL NOT reorder them — the shape exists to be reviewable and greppable, exactly as the seven-label set
did. Five of the retired seven (`server:`, `namespace:`, `required:`, `found:`, `missing:`) named MCP
artifacts and are deleted; `likely cause:` and `repair:` survive unchanged in purpose.

**Per-label content rules.**

- `stage:` renders the **last stage reached**, in words, matching the record's four values.
- `gh:` renders the captured version, or *"not found on PATH"* when S1 failed.
- `account:` renders `<login> on <host>`, annotated **resolved by gh** and carrying the token source.
  A configuration key **SHALL NOT** be named as its source — none supplied it.
- **`account:` where S2 has not passed** — a binary-stage or authentication-stage stop — renders
  *"not established — the `<stage>` stage did not pass"* and **no value at all**. This is the one seam
  where the invariant six-label set and `0047_02`'s *a value no source supplied has no legal rendering*
  absolute meet, and they are reconciled the way `gh:` already reconciles them: the **label** is
  mandatory, the **value** is not, and naming the absence is a disclosure rather than a rendering. The
  message SHALL NOT invent a login, SHALL NOT render `unavailable` as if it were the account, and SHALL
  NOT borrow an inactive account from `gh`'s own list. `board:` needs no such case — the configuration
  gate has already established that both its values resolved, which is why it is rendered on **every**
  stopping branch.
- `board:` renders owner and project number **each with its configuration layer, by role** (`global
  config` / `project config`), per `0047_02`'s provenance discipline. It is rendered on every stopping
  branch, because the configuration gate has already established that both resolved.
- `archiveReachable` gets **no label** — it is a record field consumers read, not a line this message
  renders, and adding one would breach the invariant set of six.

**The repair ladder — one row per stopping branch; `gh` writes two of the rows itself.**

| Stage / condition | Verdict | `repair:` renders |
|---|---|---|
| **binary** — `gh` not on PATH or `--version` failed | `unavailable` | install the GitHub CLI and put `gh` on PATH (`https://cli.github.com`). Names **no** ptp configuration key: no key can install a binary. |
| **authentication** — not logged in, or the active account's `state` is not `success` | `unavailable` | `gh auth login`; where an account exists but the intended one is not active, `gh auth switch`. |
| **scope** — neither tier present | `unavailable` | `gh auth refresh -s read:project` — **`gh`'s own words**, emitted verbatim by the failing command (§1.3). |
| **scope** — `read:project` only (writers) | `read-only` | `gh auth refresh -s project` — **`gh`'s own words**, from `gh project --help` (§1.3). |
| **scope** — indeterminate (writers) | `read-only` | states that the token's scopes could not be established, that reads are demonstrated by the successful board call while writes are not, and offers `gh auth refresh -s project` as the route. |
| **board** — non-zero exit or unparseable JSON | `unavailable` | `/ptp:config → backlog.projectOwner` / `backlog.projectNumber`, **carrying `gh`'s stderr verbatim**. The **only** stage where a ptp configuration change can help. |

**Why this replaces the six-row conditional-repair table wholesale.** That table needed corroboration
because *"is the server there at all?"* had no cheap answer, and it needed a catch-all default row
because corroboration was explicitly skippable — leaving a branch whose `repair:` was mandatory but whose
input might never arrive. Here **each stage's failure is itself the diagnosis**: there is no branch
without a defined repair and no best-effort step whose skipping degrades a line.

**The retired contract's rule survives:** *a configuration key SHALL NOT be named as the repair where no
configuration change can help.* It is now trivially satisfiable — exactly one of six rows names one.

**ptp never runs `gh auth refresh`, `gh auth login`, or `gh auth switch`.** They are named as the
**user's** action and never performed: `refresh` opens a browser consent flow and changes a credential
ptp does not own. This is the direct analogue of `ptp-branch-prep` being a user-facing repair rather than
something a read-only command performs.

**STOP scoping is unchanged.** `unavailable` stops **every** operation that would reach the store, read
or write. `read-only` stops **writers only**, because the tier gating reads passed — which is the entire
purpose of reporting it distinctly.

---

## 8. The acting identity

> **The identity ptp acts as has exactly ONE source: `gh`'s own resolved active account for the resolved
> host.** ptp neither selects it nor overrides it. ptp passes no `--hostname`, sets no `GH_HOST`,
> `GH_TOKEN`, or `GITHUB_TOKEN`, and never runs `gh auth switch`, `gh auth login`, or `gh auth refresh`.

This **replaces** `0047_02`'s §*The server name has exactly two sources* and is strictly stronger. That
rule needed a companion never-adopt-from-observation absolute because a server name was a value ptp
**chose**, in a session where several plausible wrong choices were visible by name. Here there is no
inventory of candidate identities to observe and no name for ptp to pick: the identity is **read and
disclosed**, never decided.

The underlying hazard — *acting against the wrong GitHub account* — is not eliminated; it is **relocated
to a place the user controls and ptp discloses**. Two accounts are authenticated in this very environment
(§1.2). Hence the identity is a **mandatory, provenance-carrying rendering position**: it appears in
`/ptp:backlog`'s header line and in every failure's `account:` label, always annotated as resolved by
`gh`, never as a configured value and never as a contract constant.

**Rendering-position discipline carried forward.** `0047_02`'s *examples are evidence, never an adoptable
server menu* requirement retires with the capability, but its operative discipline survives in the `gh`
contract: **a rendering-position exemplar — any filled-in example of a value a consumer must itself emit
— SHALL NOT be populated with a live account, owner, or board.** The STOP exemplar above uses
`<login>` / `<owner>` / `<n>` placeholders for exactly that reason.

---

## 9. The shell-invocation contract

No predecessor: MCP tool calls are structured, so the MCP contract needed nothing here. This is the
section `0047_06` and `0047_07` build **every** concrete call from.

**9.1 One contract call is one `gh` process.** No pipelines, no `&&` / `;` / `|` chaining, and no
command substitution **that produces, filters, or transforms the call's data**, inside a contract call.
`--jq` performs in-process the filtering a pipe to `jq` would, so no second binary is required and no
quoting crosses a pipe boundary.

**Two body-construction forms are admitted, and they sit on opposite sides of the boundary.** §9.3's
heredoc capture, `body=$(cat <<'PTP_BODY' … )`, is a **separate statement executed before the call** —
the call itself then passes only `"$body"`, so no substitution occurs inside it and §9.1's prohibition
never engages. §9.3's temp-file form, `--body "$(cat "$f")"`, **is** a substitution at the call site, and
it is admitted narrowly and by name: it reads a file the caller itself just wrote, verbatim, and computes
nothing. Neither is a second process participating in the call's meaning; both deliver the same
already-composed bytes by a different route, which is why they are safe where a pipeline is not.

**No other substitution is admitted** — in particular none that invokes `gh`, `jq`, `git`, or any command
whose output the call would then act on, whether at the call site or in a statement feeding it.

**9.2 Argument construction.** Every value originating in configuration, on the board, or in an entry is
passed as **its own argv element**, never interpolated into a single command string. This is what makes
an owner login containing a hyphen, a title containing a quote, and a body containing `$` safe without a
per-value escaping rule.

**9.3 Multi-line `--body` on Windows / Git-Bash.** The environment is Windows 11 with Git-Bash as the
POSIX shell, and an entry body carries newlines plus a sentinel-fenced JSON block containing `"`, `{`,
`}`, and `$`.

- Build the body with a **single-quoted heredoc** captured into a shell variable and pass `"$body"`:

  ```bash
  body=$(cat <<'PTP_BODY'
  …prose…
  <!-- ptp-backlog-meta -->
  { "changeEpics": [ … ] }
  <!-- /ptp-backlog-meta -->
  PTP_BODY
  )
  gh project item-edit --id "$item" --body "$body"
  ```

  — or write the body to a temp file and pass `--body "$(cat "$f")"`.
- **Never** a PowerShell here-string (`@'…'@`); **never** a double-quoted heredoc (`<<EOF`, which expands
  `$`); **never** `echo -e`.
- **CRLF is prohibited in a body.** A carriage return that survives into `--body` is stored on the board
  and then breaks the metadata block's byte-for-byte preservation rule on the next read. Bodies are
  LF-only — the same CRLF discipline `ptp-workflow-cache-heal` already applies to cached scripts.

**9.4 Exit-code handling.** Per §1.5: `0` success, `1` failure, `2` cancelled, `4` requires
authentication. The rule: **only `0` is success; every non-zero exit is a failure carrying `gh`'s stderr;
no non-zero exit is ever read as an empty result.** Explicitly, the contract **SHALL NOT branch on exit
`4`** to detect an authentication problem — the scope failures verified in §1.3 exit **`1`**, and
authentication is decided at S2 from `gh auth status`'s JSON.

**9.5 `--format json` and `--jq`.** Every data-consuming **`gh project`** contract call passes
`--format json`. `gh api graphql` is the one admitted data call that does **not** take the flag — it
emits JSON natively (§1.4) — so the rule binds it as *the response is consumed as JSON*, not as *the flag
is passed*; the parse-or-fail rule below binds both identically. **A zero
exit whose stdout does not parse as JSON is a failure, never an empty result** — the single most
dangerous misreading available, because it turns a broken call into *"the board has no entries"*, which
`commands/backlog.md` already names *"the single worst outcome this command can produce."* `--jq` is
permitted for **projection**, never for a decision this contract owns: record fields bind from the parsed
JSON, so a `--jq` typo can never yield a `null` that reads as a value.

**9.6 The stderr surface.** `gh` writes diagnostics to **stderr** and data to **stdout**, and a contract
call **never merges them** — `2>&1` is prohibited, because it can corrupt the JSON on stdout. A failure's
reported detail is `gh`'s stderr **verbatim, untruncated and unparaphrased**: the scope errors in §1.3
are self-repairing *because* they name their own fix, and paraphrasing destroys that property.

**9.7 The closed prohibited-verb list**, binding every call this contract admits outside `0047_07`'s
write path: `item-create`, `item-edit`, `item-add`, `item-archive`, `item-delete`, `field-create`,
`field-delete`, `create`, `edit`, `delete`, `close`, `copy`, `link`, `unlink`, `mark-template` — and,
with **no exception at all and in no slice**, `gh auth refresh`, `gh auth login`, and `gh auth switch`.

**9.8 `gh api graphql` is admitted, read-only.** A `gh api graphql` call in this contract is a **query**;
`gh api` with `--method` / `-X` set to anything other than `GET` is prohibited outside `0047_07`.

**9.9 No `--web` and no interactive call.** `--web` opens a browser. Every contract call is fully
specified on argv, and a call that would prompt is a contract violation.

---

## 10. The `0047_02` seam — three amendments, exhaustively

| # | `0047_02` artifact | Amendment | What is preserved |
|---|---|---|---|
| 1 | the `mcpServerInvalid` **step-0 refusal ground** — `skills/ptp-backlog/SKILL.md` §Read protocol step 0, `commands/backlog.md` §*The three read exits*, the four writers' refusal contracts, `openspec/specs/backlog-github-projects/spec.md` §*The backlog store is read whole and read-only* + §*The read path installs every writer's refusal*, **and `openspec/specs/backlog/spec.md` §*Every backlog command takes the configuration gate as its own first action*** | **three grounds become two** — the ground retires **with the key it named**, not by being weakened | the gate as the command's own first action; the gate **before** `ptp-branch-guard`; **exactly one** refusal contract per writer; no board call on any ground; `backlog.mcpServer` never appearing in a missing-key set (now vacuous) |
| 2 | the **server-name provenance row** — `openspec/specs/backlog-github-projects/spec.md` §*A rendered board identity names the provenance of every value it carries* | the third rendered value becomes the **resolved gh account and host**, whose provenance is **`gh`'s own auth state**, named as such — never a ptp configuration layer, never a contract constant | the owner and project-number rows **untouched**, still rendering their layer **by role**; *a value no source supplied has no legal rendering*; provenance never attaching to title or URL; no resolver change and no new key |
| 3 | **§*The server name has exactly two sources*** — `openspec/specs/github-projects-mcp/spec.md` | replaced by the **one-source acting-identity rule** (§8), which is structurally guaranteed rather than prohibitively enforced | the intent — *ptp never acts against an identity the user did not establish* — strengthened: there is nothing to adopt |

**A fourth `0047_02` artifact is reached, and is handled with a named migration rather than silently.**
Its companion requirement *The transport contract's examples are evidence, never an adoptable server
menu* retires with the capability, because its subject is the namespace-evidence table and the
`mcp__…__` rendering exemplars. Its **operative discipline** — a rendering-position exemplar never names
a live identity — is carried forward into the `gh` contract (§8) and into the new capability's STOP
requirement.

**Amendment 1 reaches two capabilities, not one.** `0047_02` states its gate in **both**
`backlog-github-projects` (the store contract's step 0) and `backlog` (the consuming commands'
obligation to take it themselves), and **both** enumerate the grounds. A delta against only the first
would leave the second naming `backlog.mcpServer` — an invalid-server ground and a
never-name-this-key clause — after the key had ceased to exist, so this slice carries a `backlog`
delta as well. Its `MODIFIED` header reproduces `0047_02`'s `ADDED` header byte-for-byte, and the
requirement it replaces keeps every clause `0047_02` added except the two that name the retired key.

**A `MODIFIED` requirement replaces its whole body, so anything a sibling added to it must be carried
forward.** `0047_02` round 7 added the *"Own first action" SHALL carry the definition given in the
backlog capability's gate requirement* paragraph to `backlog-github-projects` §*The backlog store is
read whole and read-only*, immediately after the paragraph this slice reproduces verbatim. That
paragraph is reproduced here too, in the same position — omitting it would have silently deleted it on
archive. It is already transport-neutral (*store* / *transport* / *worktree*), so it carries over
unchanged.

**Nothing else `0047_02` introduced is touched.** Its gate placement, its refusal-count rule, and its
provenance discipline are the *mechanisms* this slice re-points; they are not the *values* it changes.

---

## 11. Retirement and migration path

**11.1 Files.**

| Path | Action |
|---|---|
| `skills/ptp-github-projects-mcp/SKILL.md` | **delete** |
| `skills/ptp-github-projects-gh/SKILL.md` | **create** — ten `##` sections: Purpose, Backlog configuration, The acting identity, The gh surface (§1.6, §2), Capability preflight (§§3–4), The preflight record (§5), Archive reachability (§6), The STOP message (§7), The shell-invocation contract (§9), Consumer obligations. §8 lands inside *The acting identity* |
| `commands/backlog.md` | re-point every citation; two grounds; header line names account/host, not server/namespace; drop *compose no `mcp__` literal* |
| `commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog-run.md`, `commands/backlog-continue.md` | re-point citations; two grounds inside the **existing single** refusal contract |
| `commands/config.md` | drop `backlog.mcpServer` from the front-matter description, the prose enumeration (sixteen → fifteen), and its hard-rule bullet |
| `skills/ptp-config/SKILL.md` | drop the registry entry, the numbered menu row, the string-kind subsection, the prompt-copy rule, the parent-creation clause mention, and the error-table row; re-point its four `ptp-github-projects-mcp` citations; sixteen → fifteen |
| `skills/ptp-backlog/SKILL.md` | re-point every citation of the transport skill; step 0's grounds three → two |
| `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`, `skills/ptp-backlog-write/SKILL.md` | re-point every `ptp-github-projects-mcp` citation, **including each frontmatter `description:`**, and replace *the tool namespace* in each delegation clause with *the acting identity and the `gh` surface* — a rename alone leaves a fact the new contract does not define |
| `README.md` | example JSON, the `backlog.*` table and prose, §The transport contract, the `/ptp:backlog` description, **three** skill-table rows (`ptp-backlog`, `ptp-backlog-write`, and the transport row), the `/ptp:config` parameter lists **and their stated total** (sixteen → fifteen) |

Historical `README.md` changelog rows are **not rewritten** — they describe what shipped at the time.

**11.2 Configuration migration is a no-op by construction.** A `backlog.mcpServer` left in a user's
`config.json` is **not read**: the forgiving reader consults only the keys it knows, exactly as it
already ignores unrecognized `statusOptions` members. It is never an error, never a warning, never
removed — `/ptp:config` writes values and never removes keys, an existing documented limitation.
`backlog.projectOwner`, `backlog.projectNumber`, and `backlog.statusOptions` keep their JSON paths,
kinds, validity rules, layered per-key resolution, trimming, and defaults, so **no user action is
required** and no stored board, item, or node id is invalidated.

**11.3 Spec-capability migration.** `github-projects-mcp` is retired whole — all **ten** requirements
REMOVED, each with a `**Reason**` and a `**Migration**` — and `github-projects-gh` is added. Eight are
the published set; two are `0047_02`'s additions. **Because these deltas are authored against the
post-`0047_02` spec state, `0047_02` must archive first**; archiving this change first would attempt to
remove two requirements that are not yet in the published spec.

**11.4 Rollback.** `git revert` of this change's commit restores the MCP skill, the MCP capability, and
`backlog.mcpServer` in one step. Nothing is migrated, nothing is deleted from a board, and no
user-visible state exists that a revert cannot restore. The only durable side effect of having shipped
is that a user may have run `gh auth refresh` — which is beneficial and independent of ptp.

---

## 12. Verification strategy

This repository ships **no test framework** — ptp is prose plus a few workflow scripts — so every check
is a `grep` or `Read` assertion, run from `E:\git\AlmogMaayan\ptp`.

| Claim | Assertion |
|---|---|
| the MCP skill is gone and uncited | `grep -rn "ptp-github-projects-mcp" skills/ commands/ README.md` → nothing. **`openspec/specs/` is deliberately excluded**: these tasks may not edit it, and `openspec/specs/github-projects-mcp/` clears when `/ptp:archive` syncs the REMOVED delta |
| no GitHub-Projects namespace literal survives | `grep -rn "mcp__" skills/ commands/ README.md --exclude-dir=ptp-prd` → nothing. `skills/ptp-prd/SKILL.md`'s `mcp__atlas-engine__…` probe is an unrelated integration and is **not** a residue of this transport |
| the new skill exists with all its sections | `grep -c "^## " skills/ptp-github-projects-gh/SKILL.md` → `10` |
| four stages, in order | `grep -n "S1 BINARY\|S2 AUTHENTICATION\|S3 TOKEN SCOPE\|S4 BOARD" skills/ptp-github-projects-gh/SKILL.md` |
| verdict names unchanged | `grep -n "ready\b.*read-only.*unavailable" skills/ptp-github-projects-gh/SKILL.md` |
| dropped record fields are gone | `grep -rn "serverName\|namespace\|\"present\"\|\"missing\"" skills/ptp-github-projects-gh/SKILL.md` → nothing |
| `archiveReachable` preserved | `grep -n "archiveReachable" skills/ptp-github-projects-gh/SKILL.md skills/ptp-backlog/SKILL.md` |
| the key is retired | `grep -rn "mcpServer" skills/ commands/ README.md` → nothing outside `README.md`'s historical changelog rows **and** the single migration sentence in `skills/ptp-github-projects-gh/SKILL.md` |
| two grounds everywhere | `grep -rniE "(^|[^a-z])(three\|THREE)\**[[:space:]]*\**[[:space:]]*grounds" skills/ commands/ README.md` → nothing. The pattern is **markdown-tolerant on purpose**: `commands/backlog.md` writes `**three** grounds`, which a plain `grep "three grounds"` does not match, so the naive sweep passes while the stale count survives |
| one refusal per writer | `grep -c "^## The refusal contract" commands/backlog-add.md` (and the other three) → `1` each. Anchoring on the heading matters: an unanchored `grep -c "refusal contract"` returns `2` today (heading plus an in-body reference) and would read as a second refusal block that does not exist |
| `0047_02`'s ordering survives | `grep -n "before.*branch guard\|precedes.*branch guard" commands/backlog-add.md commands/backlog-edit.md` |
| the change validates | `npx -y openspec validate 0047_05_backlog-gh-cli-transport --strict` |
