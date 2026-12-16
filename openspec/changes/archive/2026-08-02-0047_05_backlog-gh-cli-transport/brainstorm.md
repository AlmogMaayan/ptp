# Brainstorm — `0047_05_backlog-gh-cli-transport`

> Superpowers brainstorm, run in **autonomous mode**: no clarifying questions were asked and no
> approval pause was taken. Every ambiguity was resolved by the most reasonable reading of the
> repository's own source and of live, read-only `gh` observation, and each such resolution is
> recorded in [§Assumptions](#assumptions). This document is the **only** admissible source for
> `proposal.md`.

---

## 1. The idea

ptp's epic backlog lives on a GitHub Projects v2 board. The contract that reaches it,
`skills/ptp-github-projects-mcp/SKILL.md` (859 lines), talks to a **GitHub MCP server**. The user has
decided to **switch the transport to the `gh` CLI**. This slice is that switch's foundation: the
transport contract, its capability preflight, its published record, the `backlog.*` configuration
surface, and — new, with no predecessor — the **shell-invocation contract** every later consumer builds
its calls from.

## 2. Why the MCP transport is not repairable

Three independent, confirmed failures, each fatal on its own.

**(a) The required-tool table matches no live server.** `openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/analysis.md`
established that the contract's closed eight-name per-verb table
(`list_projects` … `delete_project_item`, `skills/ptp-github-projects-mcp/SKILL.md:404–416`) is exposed
by **neither** GitHub MCP server reachable in this environment. `mcp-github-git37` exposes three
consolidated method-dispatch tools (`projects_get` / `projects_list` / `projects_write`);
`mcp-github-almogmaayan` exposes none. The analysis further settled that this is **not** fixable by MCP
configuration: both servers run the same `ghcr.io/github/github-mcp-server` image, and
`--toolsets=default,projects` controls *whether* Projects tools appear, never their *shape*. The
contract's own "Honest caveat" (`:430–433`) — *"these spellings are… unverified against a live server"* —
has materialized.

**(b) The consolidated tools cannot carry the entry model.** The superseded plans record the audit.
`openspec/superseded/0047_03_backlog-read-path-transport-fit/proposal.md` found the item payload
carries **no body on any content type**, so **five of the ten entry slots** — `description`,
`changeEpics`, `attributionWarnings`, `runBaseline`, `notes` — have no carrier at all, and the project
payload carries no `url` and no `readme`.
`openspec/superseded/0047_04_backlog-write-path-transport-fit/proposal.md` found `add_project_item`
only **links an existing issue or PR** (it cannot create a draft item) and `update_project_item` writes
**exactly one project field**, reaching neither title nor body — so **nine of ten fields have no write
route**, `/ptp:backlog-add` stops writing entirely, and `/ptp:backlog-edit` degrades to status-only.

**(c) The preflight's whole mechanism is MCP-shaped.** The eight-verbatim-name probe, the
`mcp__…__` namespace derivation from a configured server name, the literal-containment invariant, the
anti-truncation result-count floor, the loaded-vs-deferred inventory fallback, and the seven-label STOP
message are all properties of *tool discovery in an MCP session*. None of them has a referent once the
transport is a binary on PATH.

**The `gh` CLI clears all three.** Verified read-only this session (see [§Evidence](#3-evidence--verified-read-only-this-session)):
`gh project item-create --title --body` creates a **draft item carrying both title and body**;
`gh project item-edit --title --body --field-id --single-select-option-id --text --clear` writes title,
body, and fields; `gh project item-list --format json` returns items. The five orphaned slots get their
carrier back and the write path becomes performable. That is why the switch is a repair rather than a
sideways move.

## 3. Evidence — verified read-only this session

Every fact below was produced by a command run in this repository this session. No command was run that
writes.

```console
$ gh --version
gh version 2.89.0 (2026-03-26)
https://github.com/cli/cli/releases/tag/v2.89.0
```

```console
$ gh auth status --active --json hosts
{"hosts":{"github.com":[{"state":"success","active":true,"host":"github.com",
"login":"git37","tokenSource":"keyring","scopes":"gist, read:org, repo",
"gitProtocol":"https"}]}}
$ echo $?
0
```

```console
$ gh project list --owner git37
error: your authentication token is missing required scopes [read:project]
To request it, run:  gh auth refresh -s read:project
$ echo $?
1
```

```console
$ gh project view 5 --owner git37 --format json
error: your authentication token is missing required scopes [read:project]
To request it, run:  gh auth refresh -s read:project
$ echo $?
1
```

```console
$ gh project --help
Work with GitHub Projects.

The minimum required scope for the token is: `project`.
You can verify your token scope by running `gh auth status` and
add the `project` scope by running `gh auth refresh -s project`.
```

```console
$ gh api graphql -f query='query{viewer{login}}'
{"data":{"viewer":{"login":"git37"}}}
$ echo $?
0
```

```console
$ gh api graphql -f query='query{user(login:"git37"){projectV2(number:5){id title}}}'
{"errors":[{"type":"INSUFFICIENT_SCOPES", … "The 'projectV2' field requires one of the
following scopes: ['read:project'], but your token has only been granted the:
['gist', 'read:org', 'repo'] scopes." …}]}
```

```console
$ gh help exit-codes
- If a command completes successfully, the exit code will be 0
- If a command fails for any reason, the exit code will be 1
- If a command is running but gets cancelled, the exit code will be 2
- If a command requires authentication, the exit code will be 4
```

`gh project item-list --help` enumerates its **complete** flag set: `--format`, `--jq`, `--limit`
(default 30), `--owner`, `--query`, `--template`. There is **no include-archived flag**.
`gh project item-archive --help` carries `--undo`, so archived is a real item state.
`gh project view --help` and `gh project field-list --help` both carry `--format json` and `--jq`.

**Five things this evidence establishes that the design leans on directly.**

1. `gh auth status --active --json hosts` is **machine-readable** and, per its own `--help`, *"will
   always exit with zero regardless of any authentication issues, unless there is a fatal error."* It
   yields `state`, `active`, `host`, `login`, `tokenSource`, and `scopes` in one call.
2. The two-tier scope model is **real and gh states it in its own words**: `read:project` for reads
   (named by the failing command's stderr) and `project` for writes (named by `gh project --help`).
3. `gh` **names its own repair** on the scope failure — `gh auth refresh -s read:project` — verbatim, on
   stderr.
4. A scope failure exits **`1`**, not `4`. Any design that branched on exit code `4` to detect an auth
   problem would miss the most common one.
5. `gh api graphql` works **right now**, under the same binary and the same token, and fails with the
   same `read:project` scope error on a `projectV2` field. Same binary, same auth, same scope.

## 4. Constraints this design must satisfy

- **`0047_02_backlog-config-gate-enforcement` is a landed dependency.** Its gate-before-branch-guard
  ordering, its one-refusal-per-writer rule, its gate-as-the-command's-own-first-action rule, and its
  §*Rendered values carry their provenance* discipline **stand and must not be contradicted**. This
  slice amends exactly the limbs it attached to `backlog.mcpServer` and nothing else.
- **ptp is a prose plugin.** The deliverable is Markdown contracts, not code. There is no test framework
  in this repository; verification is `grep` and `Read`.
- **Single source of truth.** Consumers *reference* a contract and restate none of it — the pattern
  `ptp-branch-guard`, `ptp-codex-mode`, `ptp-agent-roles`, `ptp-parallel-fanout`, and `ptp-backlog`
  already follow.
- **Out of scope:** the read protocol's concrete gh calls and JSON carrier mapping (`0047_06`), every
  write (`0047_07`).
- **This repository is the plugin's source.** `~/.claude/plugins/cache/ptp/...` is a mirror.

## 5. Options considered

### Option A — replace the MCP contract in place, keep the skill and capability names

Rewrite `skills/ptp-github-projects-mcp/SKILL.md`'s body onto `gh`; keep the file path and the
`github-projects-mcp` spec capability.

- **Risk:** medium — low mechanical risk, high *semantic* risk. The single place ptp makes names
  authoritative is skill names: every consumer cites the skill *by name*, and a skill named `-mcp`
  that documents a CLI is a lie at the citation site. A later reader greps `mcp`, finds the gh
  transport, and reasonably concludes an MCP server is still involved.
- **Effort:** lowest — no consumer citation churn.
- **Reversibility:** high (`git revert`).
- **Blast radius:** one skill file, one spec capability.
- **Rejected.** The effort saving is illusory: every consumer's *prose* changes anyway, because what
  they cite (namespace, tool set, verdict causes) is being deleted. The only thing kept is a misleading
  name — and the spec capability `github-projects-mcp` would then contain requirements about a CLI,
  which is worse, because a spec capability is the durable artifact.

### Option B — keep both transports, select with a new `backlog.transport` key

Keep `ptp-github-projects-mcp`, add `ptp-github-projects-gh`, add `backlog.transport: "mcp" | "gh"`.

- **Risk:** high. Two live transports means two preflights, two record shapes, two verdict-cause
  vocabularies, two STOP shapes, and — for `0047_06`/`0047_07` — **two read protocols and two write
  paths**, each with its own affordance table. `ptp-backlog` would have to branch on transport at every
  seam it currently states once.
- **Effort:** highest, and it is *recurring* effort, paid again by every later backlog slice.
- **Reversibility:** low — a configuration key, once published, is a compatibility surface.
- **Blast radius:** largest.
- **Rejected outright.** It adds a configuration key in a slice whose brief is to *retire* one, and it
  preserves a transport that `0047_01`'s analysis established **cannot serve a backlog at all** —
  five entry slots unreadable, nine unwritable. Optionality is only valuable between options that work.

### Option C — retire the MCP skill and capability; add a `gh`-named transport skill and capability ✅

Delete `skills/ptp-github-projects-mcp/SKILL.md`; add `skills/ptp-github-projects-gh/SKILL.md`. Retire
the `github-projects-mcp` spec capability whole; add `github-projects-gh`. Retire `backlog.mcpServer`;
`backlog.projectOwner` / `backlog.projectNumber` / `backlog.statusOptions` survive unchanged.

- **Risk:** low-to-medium. The risk is **breadth, not depth**: every citation of the old skill name must
  move, and a missed one leaves a dangling reference. That is a `grep`-checkable class of error, which
  is the cheapest kind of risk in a prose repository.
- **Effort:** medium. One skill deleted, one added, five command files re-pointed, README re-pointed,
  four spec deltas.
- **Reversibility:** high. Prose only, additive-or-deleted, `git revert`-restorable, and **no stored
  data of any kind is invalidated** — not a board, not an item, not a node id, not a config file.
- **Blast radius:** the whole `/ptp:backlog*` surface, but **behaviourally in one direction only**:
  toward a transport that can actually carry the entry model.
- **Chosen.** It is the only option under which the artifact's name, the spec capability's name, and
  the thing it describes all agree — and name agreement is the property this repository's
  single-source-of-truth architecture is built on. It also **deletes** far more prose than it adds:
  the namespace derivation, the evidence table, the containment invariant, the eight-name table, the
  anti-truncation rule, the loaded/deferred inventory taxonomy, the corroboration mechanism, and the
  six-row conditional-repair table all go away with the transport that needed them.

## 6. The design

### 6.1 Shape

```
skills/ptp-github-projects-gh/SKILL.md      ← NEW. The whole transport contract.
skills/ptp-github-projects-mcp/SKILL.md     ← DELETED.

  ├── §Backlog configuration        three keys, no mcpServer, no replacement key
  ├── §The acting identity          one source: gh's own resolved active account
  ├── §The gh surface               the subcommands this contract's calls use — enumerated,
  │                                 never probed
  ├── §Capability preflight         the four-stage ladder
  ├── §The preflight record         the seam 0047_06 / 0047_07 consume
  ├── §Archive reachability         archiveReachable, preserved by name and value domain
  ├── §The STOP message             six labels + the self-naming repair ladder
  └── §The shell-invocation contract   argument construction, quoting, exit codes,
                                       JSON parsing, the stderr surface, the closed
                                       prohibited-verb list
```

### 6.2 Configuration surface — one key retired, nothing added

| Key | Fate |
|---|---|
| `backlog.mcpServer` | **RETIRED.** Removed from the schema, from `ptp-config`'s registry, from `commands/config.md`'s parameter enumerations (sixteen → fifteen), and from `README.md`'s table, prose, and example JSON. |
| `backlog.projectOwner` | **Unchanged** — kind, validity rule, layered resolution, trimming, defaults. |
| `backlog.projectNumber` | **Unchanged.** |
| `backlog.statusOptions` | **Unchanged** — including the ownership split with `ptp-backlog`. |

**No replacement key, and that is a decision rather than an omission.** The gh account and host are
resolved by **`gh` itself** — from its own credential store, `gh auth switch`, `GH_HOST`, `GH_TOKEN`.
A ptp key naming an account would be a *second* source that can silently disagree with the first, which
is structurally the same hazard `backlog.mcpServer` created: a value ptp holds that decides **whose
GitHub account a write lands under**. Retiring the key and taking the identity from gh removes the
hazard instead of restating a prohibition against it.

**Migration is a no-op by construction.** A `backlog.mcpServer` left in a user's `config.json` is simply
**not read**: the forgiving reader ignores keys it does not know, exactly as it already ignores
unrecognized `statusOptions` members. ptp never removes it (`/ptp:config` writes values and never
removes keys), never errors on it, and never warns about it. `mcpServerInvalid` disappears from the
completeness verdict with the key.

Resulting completeness verdict:

```jsonc
{
  "projectOwner":  "…" | unset,
  "projectNumber": 7   | unset,
  "complete":      true | false,
  "missing":       ["backlog.projectOwner", …],   // [] when complete
  "statusOptionOverrides": { "done": ["Shipped"] } // always an object, never null
}
```

The completeness rule itself is **unchanged**: complete ⟺ `projectOwner` and `projectNumber` both
resolved. What changes is that it is now the **whole** rule — there is no second, key-specific
unactionability condition riding alongside it.

### 6.3 The acting identity — one source, structurally

The MCP contract needed §*The server name has exactly two sources* because a server name was a value
ptp **chose**, from a configuration key or from a constant, in a session where several plausible wrong
choices were visible. Under `gh` there is nothing to choose:

> **The identity ptp acts as has exactly one source: `gh`'s own resolved active account for the
> resolved host.** ptp neither selects it nor overrides it. ptp passes no `--hostname`, sets no
> `GH_HOST` / `GH_TOKEN` / `GITHUB_TOKEN`, and never runs `gh auth switch`, `gh auth login`, or
> `gh auth refresh`.

This is **stronger** than the two-source rule it replaces, and it needs no companion
never-adopt-from-observation absolute, because there is no inventory of candidate identities to observe
and no name for ptp to adopt. The identity is **read and disclosed**, never decided.

The hazard the old rule guarded against — *acting against the wrong GitHub account* — is not gone; it is
**relocated to a place the user controls and ptp discloses**. Hence the identity is a mandatory,
provenance-carrying rendering position (§6.8).

### 6.4 The `gh` surface — enumerated, never probed

The eight-verbatim-name probe has **no successor**, and stating why is load-bearing:

> A subcommand's existence is a property of the **binary**, not of the session. This contract therefore
> probes **no** subcommand, publishes **no** `present` list, and publishes **no** `missing` list.

The contract instead **enumerates** the surface it is built from, so that a future gh change is one
table edit rather than a hunt: `gh --version`, `gh auth status`, `gh project view`, `gh project
field-list`, `gh project item-list`, `gh project item-create`, `gh project item-edit`,
`gh project item-archive`, `gh api graphql`. Each row names the stage or the later slice that uses it.
The table is **documentation of the surface, not a probe target**.

**Version handling.** `gh --version` establishes presence and **captures** the version onto the record.
The contract names **2.89.0** as the version every flag in it was verified against, and states that a
lower version is **reported, never refused** — it appears on the `gh:` line of every failure report, so
an old binary is visible in any diagnosis without the preflight manufacturing a refusal against a
version nobody has tested. (Alternative considered: a hard minimum-version floor. Rejected — it fails
closed in the one direction where fail-closed refuses *working* setups, and gh's own errors are
self-describing enough to diagnose a too-old binary when a concrete call fails.)

### 6.5 The four-stage capability preflight

```
GH-PREFLIGHT(resolved config):        # at most once per ptp invocation, memoized in memory
                                      # on (projectOwner, projectNumber). Never persisted.

  S1  BINARY            run `gh --version`
        not on PATH, or non-zero exit         -> unavailable, cause BINARY_CAUSE
        zero exit                             -> bind ghVersion from the first line

  S2  AUTHENTICATION    run `gh auth status --active --json hosts`
        # this command exits 0 unless FATAL, so the state is read from the JSON —
        # never from the exit code and never from the human-readable text
        no host entry, or no entry with active=true,
          or that entry's state != "success"  -> unavailable, cause AUTH_CAUSE
        otherwise -> bind account = .login, host = .host, tokenSource = .tokenSource

  S3  TOKEN SCOPE       read .scopes from the SAME S2 payload — no second call
        contains "project"                    -> writeScope = "yes"
        contains "read:project", not "project"-> writeScope = "no"
        contains neither                      -> unavailable, cause SCOPE_CAUSE
        .scopes absent / empty / unparseable  -> writeScope = "indeterminate"

  S4  BOARD REACHABILITY
        run `gh project view <projectNumber> --owner <projectOwner> --format json`
        non-zero exit                         -> unavailable, cause BOARD_CAUSE
        zero exit, output not parseable JSON  -> unavailable, cause BOARD_CAUSE
        zero exit, parsed                     -> bind projectId = .id

  VERDICT
        writeScope = "yes"                    -> ready
        writeScope = "no"                     -> read-only
        writeScope = "indeterminate"          -> read-only     # fail closed for writes

  archiveReachable = this contract's established value where S4 was REACHED AND PASSED;
                     "unknown" where it was not
```

Six properties, each separately load-bearing:

- **Ordered, and the ladder stops at the first failing stage.** Running S4 after a failed S2 would
  report *"board unreachable"* to a logged-out user — a transport error standing in for a one-command
  fix, the exact failure mode `ptp-backlog`'s §*Why the completeness verdict is step 0* already
  identifies at the configuration boundary.
- **The last stage reached is published**, so every failure names its own layer without the reader
  inferring it from the cause string.
- **Every stage's mechanism is non-mutating.** `--version`, `auth status`, and `project view` are reads.
  Nothing in the ladder can change a board, a token, a git state, or a file. This replaces the MCP
  contract's *corroboration is best-effort and may be skipped when non-mutation cannot be established*
  hedge with a property that simply holds.
- **No stage is skipped and none short-circuits to `ready`.** The MCP contract's "no short-circuit
  branches" absolute survives verbatim in substance.
- **S3 costs no call.** The scopes come from S2's payload. A separate scope probe would be a second
  authentication read that could observe a different state.
- **The configuration gate still precedes all four.** `0047_02` owns that ordering; nothing here
  changes it. S4 is the first stage that consumes `projectOwner` / `projectNumber`, and by then they
  have been established as resolved.

### 6.6 Verdict mapping — two scope tiers onto three verdicts, inventing nothing

| Verdict | Condition |
|---|---|
| `ready` | S1–S4 all pass **and** the token carries `project` |
| `read-only` | S1–S4 all pass **and** the token carries `read:project` but not `project`, **or** the token's scopes could not be established |
| `unavailable` | any stage failed: no binary, not authenticated, neither project scope, or the board not reachable |

**Why this is a mapping and not an invention.** gh states the two tiers itself: `read:project` is what a
read command demands (the stderr verified above) and `project` is what the command group's help names as
the minimum for the whole surface. `project` is the superset — a token carrying it reads as well as
writes — so a token carrying both resolves `ready`. The two tiers land exactly on the two tiers the
MCP contract already had (read tier / read+write tier), so **the three verdicts, their names, and their
consumer semantics survive byte-for-byte**: `read-only` still stops writers only; `unavailable` still
stops every operation reaching the store; `ready` still admits both. `0047_02`'s consumer table and
`ptp-backlog`'s step-1 branch continue to work with no edit.

**Indeterminate scope fails closed toward `read-only`, not toward `unavailable`.** Where `.scopes` is
empty or unparseable — a fine-grained PAT, an unusual token source, a future gh output change — S4 has
*demonstrated* that reads work by actually reading the board, while nothing has demonstrated that writes
do. Refusing reads there would refuse a configuration that provably works; admitting writes would send
a writer at a token that may 403 mid-sequence, on a store with no compensating writes. `read-only` is
the only honest cell.

### 6.7 The preflight record

```jsonc
{
  "ghVersion":        "2.89.0",                     // null ONLY when S1 failed
  "account":          "…",                          // null ONLY when S2 was not passed
  "host":             "github.com",                 // null ONLY when S2 was not passed
  "tokenSource":      "keyring",                    // null ONLY when S2 was not passed
  "scopes":           ["gist","read:org","repo"],   // ALWAYS an array; [] when unestablished
  "writeScope":       "yes" | "no" | "indeterminate",
  "stage":            "binary" | "authentication" | "scope" | "board",  // last stage REACHED
  "projectId":        "PVT_…" | null,               // null ONLY when S4 was not passed
  "verdict":          "ready" | "read-only" | "unavailable",
  "cause":            "…" | null,                   // null ONLY when verdict is "ready"
  "archiveReachable": true | false | "unknown"      // never null
}
```

**Four fields are dropped, each for its own reason.**

| Dropped | Why it has no referent |
|---|---|
| `serverName` | There is no server. `account` + `host` replace it as the *who am I acting as* fact — and unlike `serverName` they are **resolved by gh, never configured**, so nothing can be adopted, substituted, or invented. |
| `namespace` | There is no tool prefix. The literal-containment invariant it existed to protect retires with it: **`mcp__` literals leave the repository entirely**, which is a stricter and cheaper invariant than "exactly one file may spell one". |
| `present` | There is no per-session tool inventory (§6.4). |
| `missing` | Same. `stage` replaces both as the record's *what went wrong* fact, and it is strictly more informative: a stage names a layer and a repair, whereas a missing-tool list named a symptom. |

**One field is added: `projectId`.** It is the board's node id, bound from S4's `.id`. It goes on the
record rather than being re-fetched because `gh project item-edit` **requires `--project-id`** for every
non-draft field write (verified in `item-edit --help`), so `0047_07` would otherwise pay a board call
per write — and a re-fetch could observe a *different* project than the one the preflight admitted. It
is a **transport dispatch coordinate, never an entry identity**: the entry's identity is the board item's
own node id, per `openspec/specs/backlog/spec.md` §*The entry identifier is the board item's own node
id*, and nothing here touches that.

**Every field has a defined value under every verdict**, and `scopes` is always an array so a consumer
iterates it without a nullity check — the same discipline the MCP record's `present`/`missing` carried.

### 6.8 Rendering and provenance — the `0047_02` seam

`0047_02` requires every rendered board identity to disclose, **per value**, where the value came from.
It listed three values: owner, project number, **server name**. This slice **retargets the third row and
leaves the other two untouched**:

| Rendered value | Provenance renders as | Changed? |
|---|---|---|
| owner | the configuration layer, by role (`global config` / `project config`) | no |
| project number | the configuration layer, by role | no |
| ~~server name~~ → **gh account + host** | **`gh`'s own resolved auth state**, named as such — **never** a ptp configuration layer, **never** a contract constant | **yes — this slice** |

`0047_02`'s absolute survives verbatim: **a value no source supplied has no legal rendering** — not as a
bare value, not as `unavailable`, not inferred. And its *"a configuration key SHALL NOT be named as the
source where none supplied the value"* clause now binds trivially, because **no** configuration key
supplies the identity. The set-but-invalid-server scenario retires with the key it tested.

### 6.9 The STOP message and the self-naming repair ladder

Six labels, in this order, followed by the **unlabeled** trailing prohibition line:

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

Five of the old seven labels (`server:`, `namespace:`, `required:`, `found:`, `missing:`) named MCP
artifacts and are **deleted**. `likely cause:` and `repair:` survive unchanged in purpose; `stage:`,
`gh:`, `account:`, and `board:` are new, and `account:` and `board:` each carry provenance per §6.8.

**The repair ladder — one row per stopping branch, and `gh` writes two of the rows itself.**

| Stage | `repair:` renders |
|---|---|
| **binary** | install the GitHub CLI and put `gh` on PATH (`https://cli.github.com`). Names **no** ptp configuration key — no key can install a binary. |
| **authentication** | `gh auth login` — or `gh auth switch` where an account exists but the intended one is not active. |
| **scope**, neither tier (`unavailable`) | `gh auth refresh -s read:project` — **gh's own words**, emitted verbatim by the failing command. |
| **scope**, read-only tier (`read-only`, writers only) | `gh auth refresh -s project` — **gh's own words**, from `gh project --help`. |
| **scope**, indeterminate (`read-only`, writers only) | states that the token's scopes could not be established, that reads are demonstrated by the successful board call while writes are not, and offers `gh auth refresh -s project` as the route. |
| **board** | `/ptp:config → backlog.projectOwner` / `backlog.projectNumber`, **carrying gh's stderr verbatim**. The **only** stage where a ptp configuration change can help. |

This **replaces the six-row conditional-repair table** and, with it, the entire corroboration mechanism:
the old table needed corroboration because *"is the server there at all?"* had no cheap answer, and it
needed a default row because corroboration was explicitly skippable. Here the ladder itself answers the
question — each stage's failure **is** the diagnosis — so there is no branch without a defined repair
and no best-effort step whose skipping degrades a line.

**The rule the old contract stated and this one keeps:** *a configuration key SHALL NOT be named as the
repair where no configuration change can help.* It is now trivially satisfiable — exactly one of six
rows names a configuration key.

**ptp never runs `gh auth refresh`.** It is named as the **user's** action and never performed: it opens
a browser consent flow and changes a credential ptp does not own. This is the direct analogue of
`ptp-branch-prep` being the user-facing repair rather than something a read-only command performs.

### 6.10 Archive reachability

`archiveReachable` is **preserved by field name and by value domain** — `true` / `false` / `"unknown"` —
so `ptp-backlog` §*Degraded scope* and `openspec/specs/backlog-github-projects/spec.md`
§*Unreachable archived items degrade scope without manufacturing defects* need **no edit at all**. That
preservation is the point: the fact's consumers are unchanged; only its establishment rule moves.

**The new establishment rule.** The MCP contract established it from a *fetched tool schema*, and fell
back to `"unknown"` wherever no schema was inspected. Under `gh` the question is answerable, because
this contract **admits `gh api graphql`** — same binary, same auth, same scope (§3, point 5) — so the
surface whose inputs decide the question is the **documented ProjectV2 GraphQL schema**, not a wrapper's
flag list. Consequently:

> Where the preflight **reached and passed S4**, `archiveReachable` carries this contract's established
> value — determinate, never `"unknown"`. `"unknown"` is reachable **only** where S4 was not reached or
> not passed, i.e. only under `unavailable`, where nothing about the board was established at all.

**The established value is bound `false`, in one line, correctable upward by `0047_06` on positive
schema evidence only.** The evidence for `false`: `gh project item-list`'s complete flag set contains no
include-archived input, and the `ProjectV2.items` connection behaviour the retired contract recorded is
unchanged by the transport switch. The `read:project` scope needed to run a live `projectV2` query is
not granted in this environment (§3), so re-verifying it first-hand was not possible here — and
`0047_06`, which owns the read protocol's concrete gh calls, is exactly the slice positioned to do it.

Three absolutes carry over **verbatim**: never inferred from a result set; fails closed (never `true`
without positive schema evidence); never changes the verdict, never adds a verdict, never adds a STOP
label.

**Named consequence, stated rather than buried:** with `archiveReachable` bound `false`, `ptp-backlog`
runs under degraded scope on every invocation, so the **ready set is withheld on every invocation** and
`/ptp:backlog-run` refuses. That is the same consequence superseded `0047_03` had already bound for the
MCP transport; it is **not a regression this slice introduces**, and `0047_06` is the slice that can
lift it.

### 6.11 The shell-invocation contract

This has **no predecessor** — MCP tool calls are structured, so the MCP contract needed nothing here.
It is the piece every consumer references and the piece most likely to be got subtly wrong.

1. **One contract call is one `gh` process.** No pipelines, no command substitution, no `&&` / `;` /
   `|` chaining inside a contract call. `--jq` performs, in-process, the filtering a pipe to `jq` would
   — so no second binary is required and no quoting crosses a pipe boundary.
2. **Argument construction.** Every value originating in configuration, on the board, or in an entry is
   passed as **its own argv element**, never interpolated into a single command string. This is what
   makes an owner login containing a hyphen, a title containing a quote, and a body containing `$` safe
   without an escaping rule per value.
3. **Multi-line `--body` on Windows / Git-Bash.** The environment is Windows 11 with Git-Bash as the
   POSIX shell, and an entry body carries newlines plus a sentinel-fenced JSON block containing `"`,
   `{`, `}`, and `$`. The rule: build the body with a **single-quoted heredoc** (`<<'EOF' … EOF`)
   captured into a shell variable and passed as `"$body"`, or write it to a temp file and pass
   `--body "$(cat "$f")"`. **Never** a PowerShell here-string (`@'…'@`), **never** a double-quoted
   heredoc (it expands `$`), **never** `echo -e`. **CRLF is prohibited in a body:** a carriage return
   that survives into `--body` is stored on the board and then breaks the metadata block's
   byte-for-byte preservation rule on the next read. This is the same CRLF discipline
   `ptp-workflow-cache-heal` already applies to cached scripts.
4. **Exit-code handling.** Per `gh help exit-codes`: `0` success, `1` failure, `2` cancelled, `4`
   requires authentication. The contract's rule: **only `0` is success; every non-zero exit is a
   failure carrying gh's stderr; no non-zero exit is ever read as an empty result.** Explicitly: the
   contract **SHALL NOT** branch on `4` to detect an authentication problem — the scope failures
   verified this session exit **`1`** — authentication is decided at S2 from `gh auth status`'s JSON.
5. **`--format json` and `--jq`.** Every data-consuming contract call passes `--format json`. A **zero
   exit whose stdout does not parse as JSON is a failure**, never an empty result — the single
   most dangerous misreading available, because it turns a broken call into *"the board has no
   entries"*, which is precisely the outcome `commands/backlog.md` calls *"the single worst outcome
   this command can produce."* `--jq` is permitted for **projection**, never for a decision this
   contract owns: record fields bind from the parsed JSON, so a `--jq` typo can never yield a `null`
   that reads as a value.
6. **The stderr surface.** gh writes diagnostics to **stderr** and data to **stdout**, and the contract
   **never merges them** — `2>&1` is prohibited, because it can corrupt the JSON on stdout. A failure's
   reported detail is gh's stderr **verbatim, untruncated and unparaphrased**: the scope errors verified
   in §3 are self-repairing *because* they name their own fix, and paraphrasing destroys that property.
7. **The closed prohibited-verb list**, for every call this contract admits outside `0047_07`'s write
   path: `item-create`, `item-edit`, `item-add`, `item-archive`, `item-delete`, `field-create`,
   `field-delete`, `create`, `edit`, `delete`, `close`, `copy`, `link`, `unlink`, `mark-template` — and,
   with no exception at all, `gh auth refresh`, `gh auth login`, and `gh auth switch`.
8. **`gh api graphql` is admitted, read-only.** A `gh api graphql` call in this contract is a **query**;
   `gh api` with `--method`/`-X` set to anything other than `GET` is prohibited outside `0047_07`.
9. **No `--web`** (it opens a browser) and **no interactive call**: every contract call is fully
   specified on argv, and a call that would prompt is a contract violation.

### 6.12 What `0047_06` and `0047_07` receive

- A **verdict** with unchanged names and unchanged consumer semantics.
- A **record** carrying `projectId` (the `--project-id` every non-draft field write needs), `account`,
  `host`, `scopes`, `writeScope`, `stage`, and `archiveReachable`.
- A **shell contract** to build every concrete call from, so neither slice re-decides quoting, exit
  codes, JSON parsing, or the error surface.
- An **enumerated gh surface** naming which subcommand each of them is expected to use.

## 7. Error handling

| Situation | Behaviour |
|---|---|
| `gh` not on PATH | `unavailable`, stage `binary`, repair names the install, no ptp config key named |
| logged out, or the active account's `state != "success"` | `unavailable`, stage `authentication`, repair `gh auth login` / `gh auth switch` |
| token carries neither project scope | `unavailable`, stage `scope`, repair is gh's own `gh auth refresh -s read:project` |
| token carries `read:project` only | `read-only` — **reads proceed**, writers STOP with `gh auth refresh -s project` |
| token scopes unestablished, board readable | `read-only` — fail closed for writes, honest cause |
| board not found / no access / non-zero exit | `unavailable`, stage `board`, gh's stderr verbatim, repair names `backlog.projectOwner` / `backlog.projectNumber` |
| zero exit, unparseable JSON | **failure**, never an empty result |
| configuration incomplete or status-option table collides | the preflight is **never reached** — `0047_02`'s gate refused first |
| a `backlog.mcpServer` still in a config file | ignored: never read, never an error, never removed, never warned about |

Unchanged absolutes: no fallback to `openspec/backlog.json` or any other store, under any verdict, with
no `--force`; refusals are non-silent; the preflight is not a liveness monitor.

**One honest refinement to the not-an-authorization-guarantee rule.** The MCP contract said a callable
write tool says nothing about the token's scope. Here the scope stage **does** read the token's granted
scopes, so the contract may say *"the token carries the `project` scope"* — but it **still SHALL NOT**
say *"this write will be permitted."* Repository- and organization-level project permissions are not
scopes; a 403 remains a runtime failure belonging to the write path.

## 8. Risks and edge cases

- **Breadth risk: a dangling `ptp-github-projects-mcp` citation.** Mitigated by a repository-wide
  `grep` for the old skill name and for `mcp__` as a completion assertion.
- **Contradicting `0047_02`.** Mitigated by naming the three amended limbs exhaustively and asserting,
  by `grep`, that its gate ordering, one-refusal rule, and provenance discipline survive.
- **Archive-order coupling.** This slice's deltas are written against the **post-`0047_02`** spec state,
  so `0047_02` must archive **first**. Stated in the proposal, the design, and the tasks.
- **Two grounds, not three.** Every artifact that `0047_02` made say *"three grounds"* must now say
  *"two"* — five command files plus two spec requirements. A missed one leaves a refusal ground with no
  referent. `grep`-asserted.
- **`archiveReachable: false` withholds the ready set on every invocation**, so `/ptp:backlog-run`
  refuses. Named, not hidden; `0047_06` is the correction point.
- **A body with CRLF or a `$`.** Covered by §6.11.3; the single-quoted-heredoc rule is stated as the
  contract's default rather than as advice.
- **Multiple gh accounts.** Two are authenticated in this environment (`git37` active, `AlmogMaayan`
  not). ptp reads `--active` and **never switches** — the account is disclosed in every rendering and in
  every failure, so acting as the wrong one is visible rather than silent.
- **A future gh output change.** `gh auth status --json hosts` is a contract with gh. If `scopes`
  disappears or changes shape, `writeScope` goes `indeterminate` and the verdict degrades to
  `read-only` — a graceful, fail-closed degradation rather than a crash.
- **`gh` prompting.** Prohibited by §6.11.9; every call is fully specified on argv.

## 9. Success criteria

1. No live repository file names `ptp-github-projects-mcp`, and no live repository file spells an
   `mcp__` literal.
2. `skills/ptp-github-projects-gh/SKILL.md` exists and carries all eight sections of §6.1.
3. The preflight is exactly four ordered stages, each with its own cause and its own repair row.
4. The three verdicts keep their names and their consumer semantics.
5. The record carries `projectId` and carries no `serverName`, `namespace`, `present`, or `missing`.
6. `archiveReachable` keeps its field name and its three literals, and is `"unknown"` only where S4 was
   not reached or not passed.
7. `backlog.mcpServer` appears in no live schema, no `/ptp:config` enumeration, and no README table.
8. `backlog.projectOwner`, `backlog.projectNumber`, and `backlog.statusOptions` are semantically
   unchanged.
9. The step-0 refusal has **two** grounds everywhere it is stated.
10. Each of the four writer commands still carries **exactly one** refusal contract, still ordered
    before its branch guard.
11. The shell-invocation contract exists and covers argument construction, Windows/Git-Bash multi-line
    `--body`, exit codes, `--format json` / `--jq`, and the stderr surface.
12. `npx -y openspec validate 0047_05_backlog-gh-cli-transport --strict` passes.

## Assumptions

Recorded because autonomous mode forbade asking. Each names what was assumed, why, and what would
change if it is wrong.

1. **The new skill is named `ptp-github-projects-gh` and the new spec capability `github-projects-gh`.**
   The brief said "a `gh`-named transport skill" without fixing the name; this follows the existing
   `ptp-<domain>` convention and mirrors the retired name one-for-one. *If wrong:* a rename, mechanical.
2. **`backlog.mcpServer` gains no replacement key.** §6.2. The brief said `projectOwner` /
   `projectNumber` survive and named no new key, so introducing one would exceed the scope. *If wrong:*
   an additive key in a later slice; nothing here blocks it.
3. **`archiveReachable`'s established value is bound `false`**, not `true` and not `"unknown"`. §6.10.
   The brief required it be "establishable rather than `unknown`", and `false` is what the available
   read-only evidence supports; `read:project` was not granted, so a live `projectV2` query could not be
   run. *If wrong:* one line in one skill, correctable by `0047_06` on positive schema evidence — the
   correction point is named in the contract itself.
4. **No minimum gh version is enforced.** §6.4 — presence and capture, not a floor. *If wrong:* adding
   a floor later is one clause, and the version is already on the record for any consumer to gate on.
5. **`project` is a superset of `read:project`.** §6.6, grounded in gh's own two error/help strings. A
   token carrying both resolves `ready`. *If wrong:* the mapping table gains one row.
6. **Indeterminate scope resolves `read-only`, not `unavailable`.** §6.6. *If wrong:* one cell.
7. **This slice's deltas are authored against the post-`0047_02` spec state**, per the brief's "treat as
   landed", which makes `0047_02` an archive-order prerequisite. *If wrong:* the two requirements
   `0047_02` adds would need handling in whichever change archives second.
8. **`0047_02`'s two `github-projects-mcp` additions retire with the capability**, their surviving
   discipline (a rendering-position exemplar never names a live identity) carried forward into the gh
   contract rather than dropped. The brief named three `mcpServer` limbs to amend; retiring the
   capability whole necessarily reaches these too, so each is retired with a **named migration** rather
   than silently. *If wrong:* the migration notes are the place to correct.
9. **`/ptp:config` is not given a key-removal capability.** It writes values and never removes keys —
   an existing, documented limitation. A stale `backlog.mcpServer` is therefore inert rather than
   cleaned up. *If wrong:* a separate, larger change to the editor.
