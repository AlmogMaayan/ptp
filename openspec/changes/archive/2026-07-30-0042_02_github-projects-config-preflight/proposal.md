# 0042_02_github-projects-config-preflight

## Why

Epic `0042` moves ptp's epic backlog off the local `openspec/backlog.json` file and onto a **GitHub
Projects board as the only store**. Both consumer slices — the read path (`0042_03`) and the write path
plus wiring (`0042_04`) — need two things ptp does not have today: **which MCP server reaches Projects
and which board**, and **a way to know the server can actually serve a backlog before anything is
written to it**. Neither exists in any form: ptp has never had an MCP contract at all, and its backlog
location has always been a constant.

This slice adds exactly that vocabulary — three `backlog.*` config keys with their resolver, plus a new
transport contract owning the tool-namespace rule, the required Projects tool set, and a capability
preflight — and **consumes none of it**, so the two consumer slices are written against a frozen,
already-reviewed contract instead of inventing one each.

The preflight is not hypothetical insurance. In the authoring environment three GitHub MCP servers are
connected at once (`github`, `mcp-github-almogmaayan`, `mcp-github-git37`) and **none of them exposes a
single Projects v2 tool**. Without a gate, the first backlog write would fail somewhere deep inside a
tool call rather than at a config check with a repair path.

## What Changes

- Add **three** layered config keys under a new `backlog` parent:
  - **`backlog.mcpServer`** — string, default **unset**. The MCP server that reaches Projects. **Unset
    means the fixed official GitHub-plugin MCP server**; set means a server the user named (they run
    several per-account servers in Docker under different GitHub tokens).
  - **`backlog.projectOwner`** — string, default unset. The GitHub org or user **login** owning the
    board.
  - **`backlog.projectNumber`** — integer `>= 1`, default unset. The board's project number.
- Add all three to the `/ptp:config` parameter registry and to **every** enumeration the `config` spec's
  every-enumeration-agrees requirement binds — registry array, count sentence (**twelve → fifteen**),
  Step-2 selection menu, the single `backlog` parent shape-validation rule, the single `backlog`
  parent-creation clause, the per-kind value-selection subsections, the error-handling table, and the
  hard rules — plus `commands/config.md` (frontmatter description, prose list and count, hard rules).
- Add the **layered forgiving resolver**: global then project overriding key-by-key, each key evaluated
  independently, an invalid layer ignored for that key only, values resolved **trimmed**, never throwing
  and never STOPping, a default applying only when no layer supplied a valid value.
- Add the **completeness verdict**, evaluated **once on the resolved combination** and never per layer:
  complete when `projectOwner` and `projectNumber` both resolved. Its output is a verdict, never an
  action. It additionally carries **`mcpServerInvalid`**, because `unset` and `set-but-invalid` must not
  collapse: a hand-edited `mcpServer: ""` (or `3`, `true`, `null`) with no valid value in any layer
  would otherwise resolve to the **official** server, silently substituting a different GitHub account's
  server for the one the user meant — the exact thing the never-a-substituted-server prohibition forbids.
  Such a configuration is not actionable on that ground alone, even with owner and number resolved.
- Specify the **never-silently-proceed** prohibition: an incomplete or unactionable configuration must
  produce a non-silent refusal — never a warn-and-continue, never a partial operation, never a
  substituted server, and never a read, creation, or write of `openspec/backlog.json` in place of the
  configured board. A binding obligation on the consumer slices.
- Create **`skills/ptp-github-projects-mcp/SKILL.md`**, a new pure-prose contract owning: the
  tool-namespace derivation rule `mcp__` + `sanitize(serverName)` + `__` (empirically grounded, with
  **tool presence and not derivation** as the authority); the **closed eight-tool** Projects v2 required
  set in read (5) and write (3) tiers; the **once-per-invocation capability preflight** with its
  **three** verdicts (`ready`, `read-only`, `unavailable`), its full record, and its fixed **seven-label**
  non-silent STOP message carrying the never-proceed absolute.
- Publish **`archiveReachable`** (`true` | `false` | `unknown`) in the preflight record — a property of
  the **resolved transport and its tool set**, established once alongside the verdict, saying whether the
  item-listing tool can return **archived** board items. Determined from `list_project_items`'s fetched
  schema, **never** from a result set (a board with no archived cards is indistinguishable from an
  archive-limited transport), and **failing closed**: `true` only on an explicit include-archived
  affordance. It changes no verdict, adds no verdict, and adds no STOP-message label.
- Document all three keys and the transport contract in `README.md`.
- **No behavior change.** Nothing reads any `backlog.*` key and nothing runs the preflight in this
  slice. No `/ptp:backlog*` command or skill is touched, and the epic backlog remains
  `openspec/backlog.json` exactly as before. The sole user-visible difference is three extra parameters
  in `/ptp:config`'s menu and the docs describing them — exactly how `0034_01` and `0040_01` framed
  their own inert contracts. Not breaking.

## Context

ptp reads an optional JSON config from two layers, project overriding global key-by-key
(`~/.claude/ptp/config.json`, then `<repo>/.claude/ptp/config.json`). Two surfaces exist per parameter:
the **writer**, the interactive editor specified in `skills/ptp-config/SKILL.md` and `commands/config.md`,
which is STRICT (invalid input is rejected and re-prompted, never written); and the **reader**, a
resolver owned by the consuming skill, which is FORGIVING (an invalid layer is ignored, resolution never
throws and never STOPs). `review.*` resolves inside `skills/ptp-review-loop/SKILL.md`; `parallel.*`
inside `skills/ptp-parallel-fanout/SKILL.md`; `telemetry.*` inside `skills/ptp-telemetry/SKILL.md`. The
`config` capability spec additionally makes it a **spec violation** for any of the eight enumeration
sites in `ptp-config` to list a different parameter set from the others.

ptp has **no MCP contract of any kind today**. No skill states how a configured MCP server name maps to
the tool names Claude Code exposes, which tools a capability needs, or what happens when they are
absent. That gap is why this slice ships a transport contract alongside the config: without it, each
consumer slice would derive its own namespace and invent its own failure behavior.

A previous six-slice **dual-backend** attempt (`openspec/superseded/0041_*`) was planned and fully
reviewed, then superseded when the epic was re-scoped to GitHub Projects only. Two of its slices merge
into this one and their design work is carried forward — the key shape, board identity as owner-login +
project-number, the strict/forgiving asymmetry, the layered resolver, the completeness verdict, the
no-silent-downgrade prohibition, the namespace rule, the eight-tool set, the preflight algorithm, the
record, and the STOP shape. What is **not** carried forward: the `local-files` enum value and the
`backlog.system` key that held it, the `not-applicable` and `misconfigured` verdicts, and everything
about store abstractions, backend registries, capability flags, resolution seams, and dual-backend
scoping.

This slice closes only the *definition* half of the gap, following the precedent `0034_01` set and
`0040_01` repeated — a **deliberately inert** contract (registry, resolver, transport skill, docs, no
consumer) so the consumer slices land against frozen names and semantics that have had a review pass of
their own.

Part of splitting the GitHub-Projects-backlog migration into slices 0042_01_drop-dependency-graph,
0042_02_github-projects-config-preflight, 0042_03_github-projects-read-path,
0042_04_github-projects-write-path-and-wiring. This slice has no dependencies.

## Goals

- A user can run `/ptp:config`, select any of the three new parameters, and write a valid value into the
  `backlog` object in either the global or the project config, with every other key in that file
  preserved.
- The editor never writes an empty `backlog.mcpServer`, a `backlog.projectOwner` that is a URL rather
  than a login, or a non-positive/non-integer `backlog.projectNumber`.
- Exactly **one** `backlog` parent shape-validation rule and **one** parent-creation clause serve all
  three keys, matching how `codex`, `review`, `roles`, `telemetry`, and `parallel` are handled.
- The resolution contract is specified such that: project overrides global key-by-key; each key is
  evaluated independently, so one invalid key does not discard a layer's other valid keys; an invalid or
  missing layer is ignored rather than resetting a value; valid string values resolve **trimmed**; and a
  default applies only when no layer supplies a valid value.
- The completeness rule is specified as a **verdict** on the resolved combination — with the no-throw and
  never-silently-proceed prohibitions normative — so no consumer slice can implement a quiet fallback.
- A single canonical skill owns the transport contract, and no consumer ever composes an `mcp__` literal
  of its own: a GitHub-Projects namespace literal appears in exactly one repository file (the check
  excludes `skills/ptp-prd/SKILL.md`'s pre-existing, unrelated `mcp__atlas-engine__` probe and the
  archived change folder that introduced it — see Success criteria).
- The required tool set is a closed, verbatim, two-tier table of eight names, so a correction is one edit
  in one file rather than a per-consumer accommodation.
- The preflight's verdict is a function of **tool callability alone** — never of a connectivity listing —
  and its failure mode closes toward `unavailable`, never toward a false `ready`.
- A failed preflight produces a fixed, greppable, seven-label STOP message with a repair path defined for
  **every** stopping branch.
- `README.md` documents all three keys, the transport contract, and — plainly — that nothing reads them
  yet.
- Every enumeration of the parameter registry lists the same fifteen parameters.

## Non-goals

- **Any store read or store write.** No project resolution, no item list/create/update/delete, no field
  mapping. Those are `0042_03` and `0042_04`.
- **Any rendering change or command behavior change.** No `commands/backlog*.md` file is touched — the
  superseded `0041_03` added refusal preambles to five of them; this slice adds none, because that is
  command behavior and belongs with the slices that wire the paths.
- Changing `skills/ptp-backlog/SKILL.md` in any way. Its file contract is `0042_03`'s and `0042_04`'s to
  replace.
- Removing the local backlog store. `openspec/backlog.json` still exists after this slice; `0042_04`
  removes it.
- Enforcing the completeness verdict or the preflight verdict. This slice specifies both and the consumer
  obligations they create; the refusals themselves belong to the consumer slices.
- Any per-invocation switch (a `backlog:` token analogous to `fast:` / `parallel:`). Config only.
- Any environment-variable fallback.
- Any credential, token, or authentication key. Authentication is the MCP server's concern; ptp stores no
  secret.
- Any server discovery, scanning, or ambiguity handling. The derived namespace is probed and nothing
  else.
- A migration path from a local backlog to a board. That is `0042_04`'s question, if it is anyone's.

## Alternatives considered

1. **Keep an enum: `backlog.system` over `global-github-projects` | `custom-github-projects`, plus
   `backlog.mcpServer`.** *Tradeoff:* explicit rather than implicit; carries the superseded `0041_01`
   forward almost verbatim; lets the editor switch **back** to the official server in one step; preserves
   a `misconfigured` verdict. *Rejected:* with `local-files` deleted the enum's only remaining job is to
   say whether a sibling key is meaningful, and it makes **two incoherent states representable** —
   `custom` with no server name, and `global` with a set-but-ignored name. Each then needs machinery: the
   first forces an entire `misconfigured` verdict, a short-circuit branch in the preflight, nullable
   `serverName` / `namespace` fields, and a "value not produced" rendering rule for four STOP-message
   labels; the second forces a set-but-ignored reporting rule and leaves a stale name in the file. It
   also costs an extra key for both real configurations and keeps `…-github-projects` value names that
   are now redundant, since everything is GitHub Projects. Its one genuine advantage — a one-step revert
   — is answered below.
2. **One required name key defaulting to the official server's literal name (`backlog.mcpServer`,
   default `"github"`).** *Tradeoff:* no unset semantics at all, and the editor *can* revert by typing
   the name. *Rejected:* it writes a Claude-Code tool-naming detail into user-facing configuration **and**
   into the resolver — a second and third place the official server's concrete name lives, against the
   containment rule that keeps it in exactly one place so a rename is a one-line correction. It also
   creates a failure mode the chosen design does not have: a user who typed `github` explicitly breaks on
   an upstream rename, while a user who left the key unset does not.
3. **One board-identity key, `backlog.projectUrl` (string).** *Tradeoff:* a single key, and the user
   pastes what they see in the address bar; a URL is self-disambiguating about org-vs-user. *Rejected:*
   it converts the config from a data problem into a **parsing** problem, and the parse must be written
   **twice** — once in the strict editor and again in the forgiving reader — where every other parameter's
   rule is one sentence. The grammar is not trivial (scheme, host allow-list,
   `/orgs|users/<login>/projects/<n>`, and the trailing `/views/N` GitHub appends when you copy the
   address), and both consumer slices would re-derive owner and number from the string. The org-vs-user
   disambiguation it buys is not needed: a bare `--owner` login resolves for both account types.
4. **Skip the foundation slice; let `0042_03` define and consume the config and the transport contract
   together.** *Tradeoff:* one fewer slice. *Rejected:* two other slices consume these keys and this
   preflight, so defining them inside the first consumer would deny the key names, the tool set, the
   verdict set, and the STOP shape a review pass of their own before two slices are written against them.
   It would also break the one-config-churn-slice property that keeps the eight `ptp-config` enumeration
   sites from being edited twice.
5. **Trust connectivity instead of probing tools** — ask a connectivity listing whether the server is
   connected. *Tradeoff:* one cheap call instead of an eight-name probe. *Rejected on measured evidence,
   in both directions:* a connectivity listing **under-reports** (it can omit a server whose tools are
   plainly advertised in the same session), so a connectivity-first preflight would refuse a working
   configuration; and **"connected" does not mean "usable"** — two connected GitHub servers in the
   authoring environment expose **zero** Projects tools, so it would also pass a server that cannot serve
   a backlog. Connectivity survives only as a best-effort input to the *message*, never to the verdict.
6. **Put the resolver in `skills/ptp-backlog/SKILL.md`,** as the superseded `0041_01` did. *Tradeoff:*
   that skill is the declared single source of truth for the epic backlog, so "where the backlog lives"
   is arguably its business. *Rejected:* `0042_03` and `0042_04` rewrite that file's contract wholesale —
   they are replacing the store it describes — so this slice's foundation would sit inside a file two
   siblings are gutting. Keeping this slice's file surface to *one new skill plus config and docs* also
   makes its inertness trivially provable by `git status`. A skill owning its own config resolution is
   ptp's dominant pattern anyway (`ptp-review-loop`, `ptp-codex-mode`, `ptp-telemetry`,
   `ptp-parallel-fanout` all do it).

## Design

Full drill-down in `design.md`. Summary:

**Value model** — one new two-level `backlog` parent holding three keys:

| Key | Kind | Default | Meaning |
|---|---|---|---|
| `backlog.mcpServer` | string | **unset** = the fixed official GitHub-plugin MCP server | The MCP server that reaches Projects |
| `backlog.projectOwner` | string | unset | GitHub org or user **login** owning the board |
| `backlog.projectNumber` | integer `>= 1` | unset | The board's project number |

**Server choice is one optional key, not an enum.** Unset means the official server; set means the named
one. The decisive argument is *make illegal states unrepresentable*: the enum admits "custom with no
name" and "named but ignored", and specifying those two states costs a verdict, a branch, two nullable
record fields, and a rendering rule. The enum's one real advantage — reverting to the official server
through the editor — is answered by a caveat rather than a design: `/ptp:config` writes values and never
removes keys, so `codex.model` and `codex.reasoningEffort` **already** cannot be cleared through it. The
limitation is pre-existing and uniform, and the `backlog.mcpServer` value-selection prompt states it
plainly.

**Reader surface** — layered global-then-project, key-by-key, per-key forgiving, values resolved trimmed,
never throwing. The completeness verdict is evaluated once on the resolved combination: complete when
owner and number both resolved; `mcpServer` is never required and never ignored. Its two prohibitions:
never throw, and **never silently proceed** — including, concretely, never reading, creating, or writing
`openspec/backlog.json` in place of the configured board, a clause that is load-bearing precisely because
`0042_04` has not yet removed that file.

**Writer surface** — three registry entries after `parallel.maxConcurrency`; count twelve → fifteen;
**one** `backlog` shape-validation rule and **one** parent-creation clause for all three keys, as
`telemetry`'s four keys already share theirs. Strict rules: non-empty-after-trim for `mcpServer` (the
`codex.model` rule); non-empty-after-trim **and** no `/`, no internal whitespace, no `://` for
`projectOwner` — which catches the one realistic mistake, pasting the board URL into the owner field,
without inventing a GitHub-login charset gate that might reject a valid login; positive integer `>= 1`
with **no** upper bound for `projectNumber`, since project numbers are unbounded per owner.

**Transport contract** — a new `skills/ptp-github-projects-mcp/SKILL.md` owning four things: the
derivation rule `mcp__` + `sanitize(name)` + `__` (sanitize replaces every character outside
`[A-Za-z0-9_-]` with `_`, preserving hyphens and case), grounded in a ten-row table of observed tool
prefixes and stated as *a rule ptp applies*, never a documented guarantee; the closed eight-tool set in
read and write tiers; the preflight; and the STOP shape. **No fuzzy matching, ever** — three plausible
GitHub servers can be live at once, and the cost of guessing wrong is a write to the wrong
organization's board.

**Three verdicts, not five.** `not-applicable` served a system that no longer exists; `misconfigured`'s
one reachable condition is unrepresentable under a single optional key. Because both deleted verdicts
were the **non-probing** ones, the preflight now has no short-circuit branches at all — `serverName` and
`namespace` are never null, `missing` is always a real probe result, and the "value not produced"
rendering rule is dropped as unreachable rather than carried forward as dead prose.

**Tool presence is the authority.** A tool is present when callable, established either by the lookup
returning its schema or by the session inventory listing it **as a loaded, directly callable tool**; a
**deferred name-only** listing establishes nothing. Every lookup requests at least as many results as
names it probes, and a shortfall is resolved by re-requesting the outstanding names and then by the
loaded inventory before any name is counted missing. The fail-safe closes toward `unavailable`, never
toward `ready`.

**Spec placement** — the `config` capability takes a MODIFIED registry requirement plus three ADDED
requirements; the transport contract lands in a **new** `github-projects-mcp` capability. Justified in
`design.md` §8: it is a transport-and-capability gate rather than a file contract, ptp already gives each
single-source-of-truth skill its own capability (`codex-mode`, `agent-roles`, `parallel-fanout`,
`run-at-model`, `review-severity`), and `openspec/specs/backlog` is left clean for the two siblings that
must MODIFY it.

## Risks & edge cases

- **A doc reader assumes it works today** — the standard inert-slice risk, and the largest here because
  "put my backlog on a GitHub board" is a headline-sounding capability. *Handled:* the not-yet-consumed
  note appears in three places (the `/ptp:config` value-selection subsection, the new skill, the README
  Configuration subsection), each stating that nothing reads the keys and nothing runs the preflight.
- **A consumer slice implements a silent fallback anyway.** *Handled:* the never-silently-proceed
  prohibition is normative in the spec delta with its own scenario, stated in both the general form and
  the concrete "does not read, create, or write `openspec/backlog.json`" form — the concrete form
  mattering precisely because that file still exists until `0042_04` removes it.
- **The eight tool names are unverified.** No MCP server in the authoring environment exposes any
  Projects v2 tool, so the spellings are carried from the superseded design rather than confirmed
  against a live server. *Handled by structure rather than by verification:* the set is one closed table
  with no alias mechanism, so a wrong spelling is one edit in one file, reviewed once — which is the
  reason the closed-set discipline exists. Recorded as assumption A3 in `brainstorm.md` §7.
- **Archive reachability is assumed rather than verified.** The GitHub Projects v2 item-listing surface
  is understood to return only non-archived items with no include-archived filter, but that is
  community-established rather than crisply documented, and the `list_project_items` schema this rule
  reads is unverified against a live server for the same reason the eight spellings are. *Handled by
  choosing the direction of error:* the fact is schema-derived per resolved tool rather than hardcoded, so
  a server offering its own include-archived affordance reports `true` honestly; and absent positive
  evidence it closes to `false` / `unknown`, which costs a withheld allocation and is corrected by one
  edit, rather than to `true`, which costs a reused live id and a corrupted id space discovered late.
- **The derivation rule is inferred, not documented.** *Handled:* it is grounded in ten observed
  prefixes, stated explicitly as a rule ptp applies rather than a Claude Code guarantee, and — critically
  — the preflight makes **tool presence** the authority, so a wrong derivation surfaces as a loud
  `unavailable` naming the exact namespace probed, not as a silent misroute.
- **A truncated tool lookup manufactures a false failure.** The naive single call hits a default
  result-count cap smaller than eight every time. *Handled:* the anti-truncation rule binds **every**
  lookup including re-requests, and a shortfall must be resolved by re-request and then by the loaded
  inventory before any name is counted missing.
- **A deferred-only inventory manufactures a false `ready`.** *Handled:* a name-only listing establishes
  nothing callable; the deferred case is stated explicitly as the trap it is.
- **Enumeration drift across the eight `ptp-config` sites** — a spec violation, not a cosmetic miss.
  *Handled:* a dedicated verification task plus a scenario asserting every enumeration lists the same
  fifteen.
- **Three separate `backlog` parent rules get written instead of one.** *Handled:* a one-rule/one-clause
  grep check in the verification task, and the spec delta requires reuse of a single rule and clause.
- **The user cannot revert to the official server through `/ptp:config`.** *Accepted and documented:*
  the editor writes values and never removes keys — a pre-existing, uniform limitation that
  `codex.model` and `codex.reasoningEffort` already carry. The value-selection subsection says so at the
  point of use.
- **Cross-layer half-configuration** — a project layer setting only `projectNumber` inherits the global
  `projectOwner` and may resolve complete while pointing at the **wrong** board. *Accepted and
  documented, deliberately not enforced:* whole-block precedence for one key group would diverge from how
  every other ptp parameter resolves, and the divergence would be invisible at the point of use.
- **A pre-existing non-object `backlog` value** (e.g. `{"backlog": "github"}`). *Handled:* the new
  shape-validation rule STOPs without overwriting for the editor, and is an ignored layer for the reader —
  exactly the split every other parent already uses.
- **A hand-edited invalid value** (`projectNumber: "7"`, `projectNumber: 0`, `mcpServer: ""`,
  `projectOwner: "https://github.com/orgs/acme/projects/7"`). *Handled:* the key's layer is ignored, the
  prior valid layer's value or the default stands, nothing throws. **One carve-out:** an invalid
  `mcpServer` with no valid value in any layer does not simply fall back — the verdict records
  `mcpServerInvalid` and the configuration is not actionable, because falling back here means resolving
  to a *different server* rather than to a harmless default value.
- **After the epic lands, a backlog needs configuration to work at all.** Today ptp's backlog works with
  zero config; once `0042_04` removes the local store, `projectOwner` and `projectNumber` become
  prerequisites. *Named, not mitigated here:* it is the epic's premise rather than this slice's choice,
  and this slice is inert so nothing breaks yet. The completeness verdict exists so the eventual refusal
  can name exactly which keys are missing.
- **A sibling slice picks a different skill name.** `0042_03` and `0042_04` are being planned
  concurrently. *Handled by choosing the name they are most likely to guess* —
  `ptp-github-projects-mcp`, from the superseded documents all three slices read — and, failing that, a
  rename at review time is mechanical.
- **Empty / whitespace-only config file, missing file, missing directory.** *Handled:* unchanged existing
  behavior — treated as `{}`, created on write.

## Impact

- **Spec capability affected:** `openspec/specs/config` — one MODIFIED requirement (*Interactive config
  editor command*, whose text hard-codes "twelve parameters" and enumerates them) and three ADDED
  requirements: (1) `backlog.*` **value selection** in the interactive editor; (2) `backlog.*` **layered
  forgiving resolution** with its per-key independence and trimming rules; and (3) `backlog.*`
  **completeness as a verdict**, carrying the `mcpServerInvalid` boolean, both prohibitions, and the
  resolve-only inertness. Requirement count **11 → 14**.
- **New spec capability:** `openspec/specs/github-projects-mcp` — created by this change with ADDED
  requirements only (the canonical skill; the namespace rule; the closed two-tier tool set; the preflight
  and its three verdicts; the record; the **archive-reachability fact**; the non-silent STOP; and the
  defined-but-unconsumed statement).
- **This closes a real cross-slice blocker discovered during `0042_04`'s review.** `0042_03` allocates
  `BK-NNNN` ids as `max+1` over the board's items with **no persisted counter**, so an item-listing call
  that silently omits archived items computes `max+1` over a partial id space and can hand out an id an
  archived card already holds. `0042_03` therefore withholds id allocation unless archive reachability is
  affirmatively established, and its only admissible source is this preflight's record — which, as
  reviewed, published no such fact. The consequence was concrete rather than theoretical: with all four
  slices applied, `/ptp:backlog-add` would have **refused on every single invocation**, and `/ptp:backlog`
  would have withheld its ready set on every run. The `archiveReachable` field is the input that already-
  fixed contract consumes; **no rule** in `0042_03`'s degraded-scope contract is redesigned by it, that
  rule being written conditionally ("established only from the record, **when** it publishes the fact")
  and improving silently the moment the fact appears, and its defensive handling of `false` / `unknown`
  — which it treats identically, as archived items not being reachable — stays exactly as written.
- **Stale factual claims are left behind in BOTH consumer siblings, and this slice edits neither.**
  `0042_03` asserts, as a checked fact rather than a contingency, that this record's field set is
  **fixed at six and carries no archive-reachability fact**, that "there is no place to put one", and
  that degraded scope is therefore the **standing** state — including a spec sentence and a scenario
  labelled "the standing case". `0042_04` inherits the same premise and goes further: it records a
  **BLOCKING** risk that `/ptp:backlog-add` and `/ptp:backlog-run` refuse on every invocation, and a
  STOP-gate task written on the expectation that it **fires**, both resting on this record publishing no
  such fact. Every one of those assertions becomes false with this amendment — which is the point of it.
  They are a **correction owed to those two slices** — a sentence, a scenario label, a risk bullet, and
  a STOP-gate that should now pass — not a redesign of either contract, and not something this slice
  performs: a slice does not edit a concurrently-planned sibling's artifacts, and the Non-goals and the
  task list's Global Constraints both forbid it here. Named in this proposal so the correction is a known
  obligation carried by whoever next plans or applies those slices, rather than a contradiction
  discovered at apply time.
- **`openspec/specs/backlog` is deliberately NOT touched**, and left clean for `0042_03` and `0042_04`,
  which must MODIFY it when they replace the store — so no two slices of one epic contend over the same
  requirement. Same call, same reason, as `0040_01` and the superseded `0041_01`.
- **Files created:** `skills/ptp-github-projects-mcp/SKILL.md`.
- **Files modified:** `skills/ptp-config/SKILL.md`, `commands/config.md`, `README.md`.
- **One deliberate non-`backlog` edit,** in `commands/config.md`: its hard-rules list covers ten of the
  twelve current parameters — `codex.model` and `codex.reasoningEffort` have no rule there, though
  `skills/ptp-config/SKILL.md` has both — which is a **pre-existing** violation of the very
  every-enumeration-agrees requirement this change re-states at fifteen. Two bullets close it, so the
  parity assertion is actually true rather than nominally restated. Flagged here because it is the only
  edit in the change that is not about a `backlog.*` key or the transport contract.
- **Backwards compatibility:** fully compatible. All three keys are optional, no command reads any of
  them, no command runs the preflight, and the epic backlog remains `openspec/backlog.json`. Existing
  config files and existing backlog files are unaffected and unmigrated.
- **Telemetry:** none — no new run, span, or ledger field.
- **Migration:** none.
- **Docs:** README Configuration section, the `/ptp:config` subsection count, one `## Skills` table row,
  and one transport-contract paragraph. No version-history row is added by this slice (the epic's row
  lands with its final slice), and `plugin.json` / `marketplace.json` are untouched.
- **Security:** no credential is defined, read, or stored. `backlog.mcpServer` names a server; it carries
  no secret. The preflight explicitly does **not** claim authorization — a visible `add_project_item`
  says nothing about the token's `project` scope.

## Success criteria

- `skills/ptp-config/SKILL.md` contains three `backlog.*` registry entries with the labels, paths, kinds,
  and defaults given in `design.md`, and **every** enumeration in that file plus `commands/config.md`
  says fifteen and lists all three.
- Exactly one `backlog` parent shape-validation rule and exactly one `backlog` parent-creation clause
  exist in `skills/ptp-config/SKILL.md`.
- `commands/config.md`'s hard-rules list and `skills/ptp-config/SKILL.md`'s hard-rules list each cover
  **all fifteen** parameters — the three new `backlog.*` keys plus the two (`codex.model`,
  `codex.reasoningEffort`) `commands/config.md` was already missing.
- `skills/ptp-github-projects-mcp/SKILL.md` exists and contains: the three-key resolver with its per-key
  independence, trimming, and never-throw rules; the completeness verdict including its
  `mcpServerInvalid` carve-out, and both prohibitions with the two teeth of "never a substituted
  server"; the
  namespace derivation rule with its observed-prefix evidence table and its no-fuzzy-matching absolute;
  the official-server constant recorded with its **concrete value** (`github`) rather than only
  described, since two consumer slices must derive the default namespace from it;
  the closed eight-tool two-tier table with all eight names spelled verbatim; the preflight with its
  three verdicts, its presence definition (loaded counts, deferred does not), its anti-truncation rule,
  its fail-closed direction, its cause precedence, and its once-per-invocation non-persisted
  memoization; the record with `present`/`missing` always arrays and `serverName`/`namespace` never null;
  `archiveReachable` with its three values, its schema-derived and fail-closed determination, and its
  no-inference-from-a-result-set prohibition;
  and the seven-label STOP message with a repair path defined for every stopping branch.
- The preflight record has **seven** fields, the verdict set is still exactly three, and the STOP
  message's label set is still exactly seven — `archiveReachable` adds a record field and nothing else.
- The verdict set is exactly `ready`, `read-only`, `unavailable` — `not-applicable` and `misconfigured`
  appear nowhere except the one note recording why they were deleted.
- Among the files this change creates or modifies, the literal `mcp__` appears in **exactly one**:
  `skills/ptp-github-projects-mcp/SKILL.md`. `README.md` contains none, and no other live repository
  file gains one. **Pre-existing and out-of-scope occurrences are excluded and are not edited:**
  `skills/ptp-prd/SKILL.md`'s `mcp__atlas-engine__engine_preflight` backend-detection probe (a
  different MCP server, nothing to do with GitHub Projects), and everything under `openspec/` — the
  archived `0019_01` folder, the superseded `0041_*` set, and the concurrently-planned sibling
  `0042_03`'s own `github-projects-mcp` delta. The invariant this change asserts is therefore *"no
  second **live** file spells a
  GitHub-Projects namespace literal"*, not *"the repository contains exactly one `mcp__` string"* —
  the latter is false today and is not this slice's to fix.
- `README.md` documents all three keys' types, defaults, the unset-means-official rule, the two-layer
  precedence, the forgiving reader, the completeness rule, the eight tools, the three verdicts, the
  never-proceed absolute, and their inertness — and its `/ptp:config` subsection says fifteen. The
  `## Skills` table has a `ptp-github-projects-mcp` row.
- Grepping the repository finds **no consumer**: outside the four touched files and this change folder,
  `backlog.mcpServer`, `backlog.projectOwner`, and `backlog.projectNumber` appear nowhere — in particular
  nowhere in `commands/backlog*.md`, `skills/ptp-backlog*/`, `agents/`, or `workflows/`.
- `git status --porcelain` shows the only modified command file is `commands/config.md`, and
  `skills/ptp-backlog/SKILL.md`, `agents/`, and `workflows/` are untouched.
- No `local-files`, no `backlog.system`, and no store-abstraction / backend-registry / capability-flag
  vocabulary appears anywhere in the change.
- `npx -y openspec validate 0042_02_github-projects-config-preflight --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0042_02_github-projects-config-preflight\brainstorm.md`
- Preserved prior work, carried forward and shrunk:
  `E:\git\AlmogMaayan\ptp\openspec\superseded\0041_01_backlog-system-config\design.md`,
  `E:\git\AlmogMaayan\ptp\openspec\superseded\0041_03_github-projects-mcp-dispatch\design.md`
- Pattern precedents:
  `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-07-29-0040_01_review-min-severity-config\proposal.md`,
  `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-07-27-0034_01_parallel-fanout-contract\proposal.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-config\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-codex-mode\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\openspec\specs\config\spec.md`
- Live environment evidence (this authoring session): connected MCP servers `github`,
  `mcp-github-almogmaayan`, `mcp-github-git37` expose only read-oriented GitHub tools — **none exposes a
  Projects v2 tool** — and ten observed `mcp__…__` tool prefixes ground the derivation rule.

Part of splitting the GitHub-Projects-backlog migration into slices 0042_01_drop-dependency-graph,
0042_02_github-projects-config-preflight, 0042_03_github-projects-read-path,
0042_04_github-projects-write-path-and-wiring. This slice has no dependencies.
