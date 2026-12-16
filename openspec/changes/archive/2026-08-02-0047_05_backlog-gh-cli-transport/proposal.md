# 0047_05_backlog-gh-cli-transport

## Why

ptp's GitHub-Projects backlog transport is an MCP contract that demands eight per-verb tools no live
server exposes, cannot create a draft item or write any title or body, and leaves five of the entry
model's ten slots unreadable — so this slice replaces it with a `gh` CLI transport contract whose
verified surface carries all ten.

## What Changes

- **BREAKING** `skills/ptp-github-projects-mcp/SKILL.md` is **deleted** and replaced by
  `skills/ptp-github-projects-gh/SKILL.md`, which owns the `gh` transport contract: the `backlog.*`
  configuration, the acting identity, the enumerated `gh` surface, the capability preflight, the
  preflight record, archive reachability, the STOP message, and the shell-invocation contract.
- **BREAKING** The `github-projects-mcp` spec capability is **retired whole** — all **ten** of its
  requirements (its eight published ones plus the two `0047_02_backlog-config-gate-enforcement` adds) —
  and replaced by a new `github-projects-gh` capability.
- **BREAKING** `backlog.mcpServer` is **retired**: removed from the configuration schema, from
  `skills/ptp-config/SKILL.md`'s parameter registry, from `commands/config.md`'s parameter enumerations
  (sixteen parameters become fifteen), and from `README.md`'s table, prose, and example JSON.
  `backlog.projectOwner`, `backlog.projectNumber`, and `backlog.statusOptions` survive **semantically
  unchanged**. No replacement key is added. `mcpServerInvalid` leaves the completeness verdict.
- **BREAKING** The step-0 configuration refusal drops from **three grounds to two** — an incomplete
  `backlog.*` configuration and a colliding resolved status-option table. The `mcpServerInvalid` ground
  retires with the key it named, in `skills/ptp-backlog/SKILL.md`, `commands/backlog.md`, and the four
  writer commands.
- **BREAKING** The eight-verbatim-tool-name probe, the `mcp__…__` namespace derivation, the
  literal-namespace containment invariant, the anti-truncation result-count floor, the
  loaded-versus-deferred inventory fallback, the corroboration mechanism, and the six-row
  conditional-repair table are **deleted**. No live repository file spells a **GitHub-Projects** `mcp__`
  literal. `mcp__` literals belonging to **unrelated** integrations — `skills/ptp-prd/SKILL.md`'s
  `mcp__atlas-engine__engine_preflight` backend probe — are outside this contract's scope and are left
  untouched.
- The capability preflight becomes a **four-stage ordered ladder** — binary (`gh --version`),
  authentication (`gh auth status --active --json hosts`), token scope (read from that same payload),
  and board reachability (`gh project view <n> --owner <o> --format json`) — with the last stage reached
  published on the record.
- The verified two-tier scope model maps onto the **existing three verdicts, inventing none**:
  `project` → `ready`; `read:project` alone → `read-only`; neither, logged out, no binary, or an
  unreachable board → `unavailable`. Verdict names and consumer semantics are unchanged.
- The seven-label STOP message becomes **six labels** — `stage:`, `gh:`, `account:`, `board:`,
  `likely cause:`, `repair:` — plus the unlabeled trailing prohibition, with a **self-naming repair
  ladder** in which `gh` supplies two rows verbatim (`gh auth refresh -s read:project`,
  `gh auth refresh -s project`).
- The preflight record drops `serverName`, `namespace`, `present`, and `missing`, and **adds
  `projectId`**, the board's node id.
- `archiveReachable` survives by **field name and value domain**, with a new establishment rule: because
  this contract admits `gh api graphql`, the fact is determinate wherever the board stage passed, and
  `"unknown"` is reachable only where it did not.
- **NEW** A **shell-invocation contract** — argument construction, multi-line `--body` quoting on
  Windows/Git-Bash, exit-code handling, `--format json` / `--jq` parsing, the stderr error surface, and
  a closed prohibited-verb list — which `0047_06` and `0047_07` build every concrete call from.
- Spec deltas land in `github-projects-mcp` (removed), `github-projects-gh` (added),
  `backlog-github-projects` (modified), `backlog` (modified), and `config` (modified and removed).

## Context

The epic backlog **is** one GitHub Projects v2 board per repository; there is no local backlog file.
Two prose contracts govern reaching it. `skills/ptp-github-projects-mcp/SKILL.md` owns the layered
`backlog.*` resolution, the `mcp__…__` namespace derivation, the closed eight-tool required set, the
capability preflight and its three verdicts, the preflight record, and the seven-label STOP message.
`skills/ptp-backlog/SKILL.md` owns the entry model, the field mapping, the read protocol — whose step 0
refuses on configuration grounds before any board call — and the ready-set definition. Every
`/ptp:backlog*` command cites both and restates neither.

`openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/analysis.md` established, from live
observation, that the eight-tool table matches **no** reachable server: `mcp-github-git37` exposes three
consolidated method-dispatch tools (`projects_get` / `projects_list` / `projects_write`) and
`mcp-github-almogmaayan` exposes none, and both run the same `ghcr.io/github/github-mcp-server` image,
so no `--toolsets` flag produces the required shape. The superseded slices then audited the consolidated
shape against the entry model and found it inadequate rather than merely differently named:
`openspec/superseded/0047_03_backlog-read-path-transport-fit/proposal.md` records that the item payload
carries **no body on any content type**, leaving `description`, `changeEpics`, `attributionWarnings`,
`runBaseline`, and `notes` with no carrier at all, and
`openspec/superseded/0047_04_backlog-write-path-transport-fit/proposal.md` records that
`add_project_item` can only link an existing issue or pull request while `update_project_item` writes
exactly one project field and reaches neither title nor body — nine of ten fields unwritable. The `gh`
CLI clears both: `gh project item-create --title --body` creates a draft item carrying both, and
`gh project item-edit --title --body --field-id --single-select-option-id` writes them back.

Part of epic 0047's GitHub Projects backlog transport switch to the `gh` CLI, sliced as
`0047_02_backlog-config-gate-enforcement`, `0047_05_backlog-gh-cli-transport`,
`0047_06_backlog-gh-read-path`, `0047_07_backlog-gh-write-path`. This slice depends on
`0047_02_backlog-config-gate-enforcement`; slices `0047_06` and `0047_07` depend on it. It supersedes
the MCP-shaped plans preserved at `openspec/superseded/0047_01_…`, `openspec/superseded/0047_03_…`,
`openspec/superseded/0047_04_…`.

## Goals

- The transport contract's **name, its spec capability's name, and the mechanism it describes all
  agree** — no live artifact named `-mcp` documents a CLI.
- A capability preflight in which **each stage names its own failure and its own repair**, and in which
  two of the repairs are the strings `gh` itself emits.
- The **three verdicts, their names, and their consumer semantics survive unchanged**, so
  `0047_02`'s consumer table and `ptp-backlog`'s step-1 branch need no edit.
- A preflight record that is a **complete seam** for `0047_06` and `0047_07` — every field defined under
  every verdict, and carrying the `projectId` every non-draft field write needs.
- `archiveReachable` **determinate wherever the board was reached**, rather than falling to `"unknown"`
  because the mechanism could not answer.
- A **shell-invocation contract** that removes quoting, exit-code, JSON-parsing, and error-surface
  decisions from every later slice.
- One configuration key **retired with no replacement**, and no stored configuration, board, item, or
  node id invalidated.

## Non-goals

- **Not the read protocol's concrete `gh` calls or its JSON carrier mapping** — which subcommand fetches
  the `Status` field, how pagination works under `--limit`, and which JSON keys bind which entry slot
  are `0047_06_backlog-gh-read-path`'s. This slice defines the surface those calls are built from and
  makes none of them.
- **Not any write** — `item-create`, `item-edit`, the W1/W2/W3 sequence, the write journal, and the
  affordance table are `0047_07_backlog-gh-write-path`'s.
- **Not `0047_02_backlog-config-gate-enforcement`'s retained rules.** Its gate-before-branch-guard
  ordering, its gate-as-the-command's-own-first-action rule, its exactly-one-refusal-per-writer rule,
  and its §*Rendered values carry their provenance* discipline **stand unweakened**. This slice amends
  only the three limbs those rules attach to `backlog.mcpServer`.
- **No change to the layered resolver's forgiving semantics** for the surviving keys — never throw,
  never STOP, per-key independence, trim-then-resolve — and no change to `backlog.statusOptions`'
  ownership split with `ptp-backlog`.
- **No change to the entry model, the field mapping, the problem-code vocabulary, the identity rule, or
  the ready-set definition** — all `ptp-backlog`'s.
- **No executable gate, no workflow script, no MCP configuration edit, and no `gh` command that
  writes.** ptp never runs `gh auth refresh`, `gh auth login`, or `gh auth switch`.
- **No migration tooling.** A `backlog.mcpServer` left in a config file is inert, not cleaned up.

## Alternatives considered

**Option A — replace the MCP contract in place, keeping `skills/ptp-github-projects-mcp/SKILL.md` and
the `github-projects-mcp` capability name.** *Risk:* medium — mechanically trivial, semantically bad.
*Effort:* lowest. *Reversibility:* high. *Blast radius:* one skill file, one spec capability.
**Rejected.** The effort saving is illusory: every consumer's prose changes anyway, because what
consumers cite — the namespace, the tool set, the verdict causes, the STOP labels — is exactly what is
being deleted. The only thing preserved is a misleading name, in the one place this repository makes
names authoritative. A durable spec capability called `github-projects-mcp` whose requirements describe
a CLI is worse than the churn it avoids: a later reader greps `mcp`, finds the `gh` transport, and
reasonably concludes an MCP server is still in the path.

**Option B — keep both transports and select between them with a new `backlog.transport` key.**
*Risk:* high. *Effort:* highest, and **recurring** — paid again by `0047_06` and `0047_07`, each of
which would need two read protocols, two affordance tables, and two error surfaces. *Reversibility:*
low; a published configuration key is a compatibility surface. *Blast radius:* largest — `ptp-backlog`
would branch on transport at every seam it currently states once. **Rejected outright.** It adds a
configuration key in a slice whose brief is to retire one, and it preserves a transport that
`0047_01`'s analysis established cannot serve a backlog **at all** — five entry slots unreadable, nine
unwritable. Optionality has value only between options that work.

**Option C (chosen) — retire the MCP skill and capability; add a `gh`-named transport skill and
capability.** *Risk:* low-to-medium, and the risk is **breadth rather than depth**: every citation of
the old skill name must move, and a missed one leaves a dangling reference — a `grep`-checkable class of
error, the cheapest kind in a prose repository. *Effort:* medium — one skill deleted, one added, five
command files re-pointed, `README.md` re-pointed, five spec deltas. *Reversibility:* high; prose only,
`git revert`-restorable, and **no stored data of any kind is invalidated** — not a board, not an item,
not a node id, not a config file. *Blast radius:* the whole `/ptp:backlog*` surface, but behaviourally
in one direction only — toward a transport that can carry the entry model. **Chosen** because it is the
only option under which the artifact's name, the capability's name, and the mechanism agree, and because
it **deletes more prose than it adds**: the namespace derivation, the evidence table, the containment
invariant, the eight-name table, the anti-truncation rule, the inventory taxonomy, the corroboration
mechanism, and the conditional-repair table all retire with the transport that needed them.

## Design

**The new skill.** `skills/ptp-github-projects-gh/SKILL.md` carries eight sections: §Backlog
configuration, §The acting identity, §The `gh` surface, §Capability preflight, §The preflight record,
§Archive reachability, §The STOP message, and §The shell-invocation contract. It stays a **pure prose
contract** in the pattern of `ptp-branch-guard`, `ptp-codex-mode`, `ptp-agent-roles`,
`ptp-parallel-fanout`, and `ptp-backlog`: it reads no file on its own, writes nothing, runs no git, and
edits nothing. `skills/ptp-github-projects-mcp/SKILL.md` is deleted in the same change.

**Configuration.** Three keys survive with their kinds, validity rules, layered per-key resolution,
trimming, and defaults untouched. `backlog.mcpServer` retires with **no replacement**: the gh account
and host are resolved by `gh` itself, from its own credential store and `gh auth switch` / `GH_HOST` /
`GH_TOKEN`, and a ptp key naming an account would be a second source that can silently disagree with the
first — structurally the same hazard `mcpServer` created, a ptp-held value deciding **whose GitHub
account a write lands under**. Retiring the key removes the hazard rather than restating a prohibition
against it. A stale `backlog.mcpServer` in a user's file is simply **not read**: never an error, never a
warning, never removed (`/ptp:config` writes values and never removes keys). The completeness rule is
unchanged — complete ⟺ `projectOwner` and `projectNumber` both resolved — and is now the *whole* rule,
`mcpServerInvalid` having left the verdict.

**The acting identity.** §*The server name has exactly two sources* is replaced by a **stronger,
structurally-guaranteed one-source rule**: the identity ptp acts as is `gh`'s own resolved active account
for the resolved host; ptp neither selects it nor overrides it, passes no `--hostname`, sets no
`GH_HOST` / `GH_TOKEN` / `GITHUB_TOKEN`, and never runs `gh auth switch`. No companion
never-adopt-from-observation absolute is needed, because there is no inventory of candidate identities
to observe and no name for ptp to choose. The hazard is not gone — it is relocated to a place the user
controls and ptp **discloses**, which is why the identity is a mandatory provenance-carrying rendering
position.

**The `gh` surface, enumerated and never probed.** A subcommand's existence is a property of the binary,
not of the session, so the contract probes no subcommand and publishes no `present` / `missing` list.
It **enumerates** the surface instead — `gh --version`, `gh auth status`, `gh project view`,
`gh project field-list`, `gh project item-list`, `gh project item-create`, `gh project item-edit`,
`gh project item-archive`, `gh api graphql` — each row naming the stage or the later slice that uses it,
so a future `gh` change is one table edit. `gh --version` **captures** the version onto the record;
`2.89.0` is named as the verified-against version, and a lower version is **reported, never refused**.

**The four-stage preflight.** Ordered, stopping at the first failing stage, memoized in memory once per
ptp invocation on the resolved board identity, never persisted. S1 binary; S2 authentication, read from
`gh auth status --active --json hosts`'s **JSON** rather than its exit code, because that command exits
zero unless fatal; S3 token scope, read from the **same S2 payload** so it costs no second call; S4
board reachability via `gh project view <n> --owner <o> --format json`, which also binds `projectId`
from `.id`. Every stage's mechanism is non-mutating, which is why the MCP contract's *corroboration is
best-effort and may be skipped where non-mutation cannot be established* hedge disappears rather than
being carried over. The configuration gate still precedes all four, per `0047_02`.

**Verdict mapping.** `project` → `ready`; `read:project` without `project` → `read-only`; neither → an
`unavailable` at the scope stage. Scopes that cannot be established resolve `read-only`, **failing
closed toward writes**: S4 has *demonstrated* reads by actually reading the board while nothing has
demonstrated writes, so refusing reads would refuse a provably working configuration and admitting
writes would send a writer at a token that may 403 mid-sequence on a store with no compensating writes.
The two tiers land exactly on the MCP contract's two tiers, so the three verdicts survive byte-for-byte.

**The record.** `{ ghVersion, account, host, tokenSource, scopes, writeScope, stage, projectId,
verdict, cause, archiveReachable }`. `serverName` and `namespace` have no referent; `present` and
`missing` have no inventory to enumerate, and `stage` replaces both — strictly more informative, because
a stage names a layer and a repair where a missing-tool list named a symptom. `projectId` is added
because `gh project item-edit` requires `--project-id` for every non-draft field write, so re-fetching
it would cost a board call per write and could observe a different project; it is a **transport dispatch
coordinate, never an entry identity** — the entry's identity remains the board item's own node id per
`openspec/specs/backlog/spec.md`. `scopes` is always an array; every field is defined under every
verdict.

**The STOP message.** Six labels in fixed order — `stage:`, `gh:`, `account:`, `board:`,
`likely cause:`, `repair:` — plus the unlabeled trailing prohibition. Five of the old seven named MCP
artifacts and are deleted; `account:` and `board:` carry provenance. The **self-naming repair ladder**
has one row per stopping branch: install `gh`; `gh auth login` / `gh auth switch`;
`gh auth refresh -s read:project` (gh's own words); `gh auth refresh -s project` (gh's own words); the
indeterminate-scope wording; and `/ptp:config → backlog.projectOwner` / `backlog.projectNumber` carrying
gh's stderr verbatim. The retired contract's rule survives: **a configuration key is never named as the
repair where no configuration change can help** — now trivially satisfied, exactly one row naming one.
**ptp never runs `gh auth refresh`**; it is named as the user's action, because it opens a browser
consent flow and changes a credential ptp does not own.

**Archive reachability.** Field name and the three literals `true` / `false` / `"unknown"` are preserved
verbatim, so `skills/ptp-backlog/SKILL.md` §*Degraded scope* and
`openspec/specs/backlog-github-projects/spec.md` §*Unreachable archived items degrade scope without
manufacturing defects* need no edit. Only the establishment rule moves: because this contract admits
`gh api graphql` — same binary, same auth, same scope — the surface whose documented inputs decide the
question is the ProjectV2 GraphQL schema rather than a wrapper's flag list, so the fact is **determinate
wherever S4 passed** and `"unknown"` is reachable only where it did not. The established value is bound
**`false`** in one line, correctable upward by `0047_06` on positive schema evidence only. Three
absolutes carry over verbatim: never inferred from a result set; fails closed; never changes the verdict.

**The shell-invocation contract** — the piece with no predecessor, because MCP tool calls are
structured. One contract call is one `gh` process, with no pipeline, no chaining, and no substitution
that produces, filters, or transforms the call's data — the one admitted exception being materializing an
already-composed body from a temp file the caller itself wrote; `--jq` filters in-process. Every configuration-, board-, or entry-originated value is its **own argv element**,
never interpolated into a command string. A multi-line `--body` is built with a **single-quoted heredoc**
(`<<'EOF' … EOF`) or a temp file — never a PowerShell here-string, never a double-quoted heredoc (it
expands `$`), never `echo -e` — and must be **LF-only**, because a surviving CR is stored on the board
and then breaks the metadata block's byte-for-byte preservation rule on the next read. Only exit `0` is
success; every non-zero exit is a failure carrying gh's stderr, and the contract **never branches on
exit `4`** to detect authentication, because the scope failures verified this session exit `1`. Every
data-consuming `gh project` call passes `--format json` — `gh api graphql` takes no such flag and emits
JSON natively, so the rule binds it as *the response is consumed as JSON* rather than as *the flag is
passed* — and a **zero exit whose stdout does not parse as JSON is a
failure, never an empty result** — the most dangerous available misreading, since it turns a broken call
into *"the board has no entries"*, which `commands/backlog.md` already names *"the single worst outcome
this command can produce."* stdout and stderr are never merged (`2>&1` is prohibited: it corrupts the
JSON), and a failure's detail is gh's stderr **verbatim, untruncated and unparaphrased**, because those
messages are self-repairing precisely by naming their own fix. A closed prohibited-verb list covers every
mutating `gh project` verb plus `gh auth refresh` / `login` / `switch`; `gh api graphql` is admitted
read-only; `--web` and any interactive call are prohibited.

**The `0047_02` seam, in three amendments and nothing more.** (1) The `mcpServerInvalid` step-0 refusal
ground retires **with the key it named**, so the three grounds become two everywhere they are stated.
(2) The board-identity provenance requirement's **server-name row** is retargeted to the resolved gh
account and host, whose provenance is `gh`'s own auth state, named as such and never as a ptp
configuration layer nor as a contract constant; the owner and project-number rows are untouched, and the
"a value no source supplied has no legal rendering" absolute survives verbatim. (3) §*The server name has
exactly two sources* is replaced by the one-source identity rule above. `0047_02`'s companion
requirement *The transport contract's examples are evidence, never an adoptable server menu* retires with
the capability, its surviving discipline — a rendering-position exemplar never names a live identity —
carried forward into the `gh` contract with a named migration.

## Risks & edge cases

- **A dangling `ptp-github-projects-mcp` citation.** Five command files, **five** skills
  (`ptp-backlog`, `ptp-backlog-run`, `ptp-backlog-continue`, `ptp-backlog-write`, `ptp-config`), and
  `README.md` cite it — the three `ptp-backlog-{run,continue,write}` skills additionally name *the tool
  namespace* as a fact that skill owns, so those need a content edit and not only a rename. Mitigated by
  naming every one of them in the tasks and by a repository-wide `grep` for the old skill name and for
  `mcp__`, run as the final verification task.
- **Saying "three grounds" where two now exist.** Seven artifacts state the count. A missed one leaves a
  refusal ground with no referent. `grep`-asserted per file.
- **Contradicting `0047_02`.** Mitigated by amending exactly the three named limbs and asserting by
  `grep` that its gate ordering, its one-refusal rule, and its provenance discipline survive.
- **Archive-order coupling.** These deltas are authored against the **post-`0047_02`** spec state, so
  `0047_02` must archive **before** this change. Stated in the tasks and in *Impact*.
- **`archiveReachable: false` withholds the ready set on every invocation**, so `/ptp:backlog-run`
  refuses. Named rather than hidden; identical to the consequence superseded `0047_03` had already
  bound; `0047_06` is the correction point.
- **A body carrying CRLF, `$`, or a sentinel-fenced JSON block.** Covered by the shell contract's
  single-quoted-heredoc rule, stated as the default rather than as advice.
- **Two authenticated gh accounts** (`git37` active, `AlmogMaayan` not, in this environment). ptp reads
  `--active` and never switches; the account is disclosed in every rendering and every failure, so acting
  as the wrong one is visible rather than silent.
- **A future `gh auth status --json` shape change.** If `scopes` disappears or changes shape,
  `writeScope` goes `indeterminate` and the verdict degrades to `read-only` — graceful and fail-closed
  rather than a crash.
- **A `gh` older than 2.89.0.** Reported on the `gh:` line of every failure, never refused. A missing
  flag surfaces as that call's own non-zero exit with gh's stderr.
- **Implementation risk: adding a second refusal block** to a writer while editing its grounds.
  Forbidden by `0047_02`; `grep -c` on the refusal heading must return `1` per writer file.
- **Implementation risk: an `mcp__` literal surviving in `README.md`.** Asserted absent across the live
  source tree, with `skills/ptp-prd/SKILL.md`'s unrelated `mcp__atlas-engine__` probe explicitly excluded
  so the sweep is neither falsely red nor a licence to delete a load-bearing literal from another skill.
- **Implementation risk: a residue sweep that silently passes.** The stale counts are written **bolded**
  (`**three** grounds`), which a plain `grep "three grounds"` does not match, so every sweep pattern is
  written markdown-tolerant.

## Impact

Affected spec capabilities:

- `openspec/specs/github-projects-mcp/spec.md` — **retired whole.** All **ten** requirements are
  REMOVED, each with a `**Reason**` and a `**Migration**` naming its successor in `github-projects-gh`
  or recording that its subject no longer exists. Eight are the published set; two —
  *The resolved server name has exactly two sources and is never adopted from observation* and
  *The transport contract's examples are evidence, never an adoptable server menu* — are added by
  `0047_02_backlog-config-gate-enforcement`.
- `openspec/specs/github-projects-gh/spec.md` — **new capability**, carrying the canonical-skill
  requirement, the one-source identity rule, the enumerated-never-probed surface, the four-stage
  preflight, the record, archive reachability, the STOP message and repair ladder, the shell-invocation
  contract, and the consumer obligations.
- `openspec/specs/backlog-github-projects/spec.md` — *The backlog store is read whole and read-only* and
  *The read path installs every writer's refusal* are MODIFIED from three configuration grounds to two;
  `0047_02`'s *A rendered board identity names the provenance of every value it carries* is MODIFIED to
  retarget its server-name row onto the resolved gh account and host.
- `openspec/specs/backlog/spec.md` — `0047_02`'s *Every backlog command takes the configuration gate as
  its own first action* is MODIFIED from three grounds to two. Without this delta the retired
  `backlog.mcpServer` would survive in the live `backlog` capability, which states the gate a second
  time — as the consuming commands' own obligation — and names the key twice there: once as the
  invalid-server ground and once as the key a missing-key set may never name. The `MODIFIED` header
  reproduces `0047_02`'s `ADDED` header byte-for-byte; every other clause it added is preserved.
- `openspec/specs/config/spec.md` — *backlog.\* value selection in the interactive editor*,
  *backlog.\* resolves from layered config with a forgiving per-key reader*, and *backlog.\*
  completeness is a verdict its consumers must act on* are MODIFIED to drop `backlog.mcpServer`.

**The `0047_02` seam, stated explicitly.** This slice touches exactly three of that change's artifacts —
the `mcpServerInvalid` step-0 ground, the board-identity provenance requirement's server-name row, and
§*The server name has exactly two sources* — and **nothing else it introduced**. Its gate-before-branch-
guard ordering, its gate-as-the-command's-own-first-action rule, its exactly-one-refusal-per-writer rule,
and its per-value provenance discipline are preserved and, where they pointed at `backlog.mcpServer`,
re-pointed at the resolved gh account and host. Because these deltas are authored against the
post-`0047_02` spec state, `0047_02` **must archive first**. Two consequences of that ordering are worth
stating: the `mcpServerInvalid` amendment reaches **two** capabilities — `backlog-github-projects` and
`backlog`, both of which state the gate and enumerate its grounds — and because a `MODIFIED` requirement
replaces its whole body, `0047_02`'s *"Own first action" SHALL carry the definition given in the backlog
capability's gate requirement* paragraph is **carried forward verbatim** into this slice's copy of
§*The backlog store is read whole and read-only*, in the position `0047_02` puts it. Omitting it would
have deleted it on archive.

**A pre-existing verdict-vocabulary inconsistency this slice absorbs.** The published
`openspec/specs/backlog-github-projects/spec.md` §*The read path installs every writer's refusal* names
the preflight verdicts `read-only` and **`unusable`**, while all four `/ptp:backlog*` command files —
and the new `github-projects-gh` capability — name them `read-only` and **`unavailable`**. The mismatch
predates this epic and no slice's brief covered it. This slice already MODIFIES that requirement and
defines the closed three-verdict set (`ready` / `read-only` / `unavailable`), so its delta aligns the
published wording to `unavailable`. This is a **vocabulary alignment, not a semantic change**: no
verdict is added, removed, renamed in the transport contract, or re-scoped, and every consumer already
read it as `unavailable`. The two other `unusable` occurrences in that file — an entry whose stamp is
unusable, and extra custom fields not making a board unusable — are a different sense of the word and
are deliberately left alone.

**Backwards compatibility.** Behaviourally breaking, in one direction: toward a transport that works.
No stored data is invalidated — no board, no item, no node id, no `backlog.projectOwner` /
`backlog.projectNumber` / `backlog.statusOptions` value. A `backlog.mcpServer` still present in a config
file becomes inert: never read, never an error, never removed. Users must have `gh` installed,
authenticated, and carrying `read:project` (reads) or `project` (writes) — a requirement the preflight
states, diagnoses per stage, and repairs with `gh`'s own commands.

**Docs.** `README.md`'s §Configuration `backlog.*` section, its example `config.json`, its
`/ptp:backlog` description, its `/ptp:config` parameter enumerations and their stated total
(sixteen → fifteen), and **three** skill-table rows (`ptp-backlog`, `ptp-backlog-write`, and the
transport row itself) all name `backlog.mcpServer` or `ptp-github-projects-mcp`; all are updated. The
MCP-era containment rule — *describe the derivation, never spell an `mcp__…__` literal* — is superseded
by the stronger invariant that no live repository file spells a **GitHub-Projects** one at all.

## Success criteria

1. `skills/ptp-github-projects-gh/SKILL.md` exists and carries all eight contract sections;
   `skills/ptp-github-projects-mcp/SKILL.md` does not exist.
2. `grep -rn "ptp-github-projects-mcp" skills/ commands/ README.md` returns nothing, and
   `grep -rn "mcp__" skills/ commands/ README.md --exclude-dir=ptp-prd` returns nothing.
   `openspec/specs/github-projects-mcp/` is **not** in either sweep: these tasks may not edit
   `openspec/specs/`, which `/ptp:archive` syncs from the deltas afterwards.
3. The preflight is exactly four ordered stages, each with its own cause and its own repair-ladder row,
   and the last stage reached is published on the record.
4. The three verdicts keep their names and their per-verdict stop scoping; no fourth verdict exists.
5. The record carries `projectId` and carries no `serverName`, `namespace`, `present`, or `missing`.
6. `archiveReachable` keeps its field name and its three literals, and `"unknown"` is reachable only
   where the board stage was not reached or not passed.
7. `backlog.mcpServer` appears in no live schema, no `/ptp:config` enumeration, and no `README.md`
   table; `commands/config.md`, `skills/ptp-config/SKILL.md`, and `README.md` each state **fifteen**
   parameters. The one permitted surviving mention of the key's *name* is the migration sentence in
   `skills/ptp-github-projects-gh/SKILL.md`, plus `README.md`'s historical changelog rows.
8. `backlog.projectOwner`, `backlog.projectNumber`, and `backlog.statusOptions` are semantically
   unchanged, and neither layered-resolver pseudocode block's surviving-key semantics are altered.
9. The step-0 refusal has **two** grounds in every artifact that states them.
10. Each of the four writer commands still carries **exactly one** refusal contract, still ordered
    before its branch guard.
11. The shell-invocation contract exists and covers argument construction, Windows/Git-Bash multi-line
    `--body`, exit-code handling, `--format json` / `--jq` parsing, and the stderr error surface.
12. `npx -y openspec validate 0047_05_backlog-gh-cli-transport --strict` passes.

## Source

- Brainstorm (the only admissible source for this proposal's content):
  `E:\git\AlmogMaayan\ptp\openspec\changes\0047_05_backlog-gh-cli-transport\brainstorm.md`
- Prior diagnostic (**read-only input, not modified by this slice**):
  `E:\git\AlmogMaayan\ptp\openspec\changes\0047_01_backlog-projects-tool-shape-mismatch\analysis.md`
- Superseded MCP-shaped plans (read-only): `E:\git\AlmogMaayan\ptp\openspec\superseded\0047_01_backlog-projects-tool-shape-mismatch\`,
  `E:\git\AlmogMaayan\ptp\openspec\superseded\0047_03_backlog-read-path-transport-fit\`,
  `E:\git\AlmogMaayan\ptp\openspec\superseded\0047_04_backlog-write-path-transport-fit\`
- Dependency (**read-only input, not modified by this slice**):
  `E:\git\AlmogMaayan\ptp\openspec\changes\0047_02_backlog-config-gate-enforcement\`
- Prior art: `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-07-30-0042_02_github-projects-config-preflight\`
