# Design — 0041_03_github-projects-mcp-dispatch

## 1. Shape of the change

One **new pure-prose skill**, `skills/ptp-github-projects-mcp/SKILL.md`, in the exact mold of
`ptp-codex-mode`: it resolves, it decides, it performs nothing. It reads no file on its own, writes no
file, runs no git command, and edits nothing. Consumers **reference** it; they never restate any part
of it.

It owns exactly three things:

1. the **tool-namespace derivation rule** (§2),
2. the **required Projects tool set** (§3),
3. the **capability preflight**, its verdicts, and its STOP-message shape (§4–§6).

Everything else — which board, which field, pagination, node ids, any actual read or write — belongs to
`0041_04` / `0041_05`.

---

## 2. Tool-namespace derivation

### 2.1 The rule

```
sanitize(name)  = name with every character outside [A-Za-z0-9_-] replaced by "_"
                  (hyphens preserved, case preserved, nothing else altered)
namespace(name) = "mcp__" + sanitize(name) + "__"
fullName(bare)  = namespace(serverName) + bare
```

### 2.2 Why this rule and not another

Derived from live evidence in the authoring session, not from documentation:

| Configured server name | Observed tool prefix |
|---|---|
| `mcp-github-git37` | `mcp__mcp-github-git37__` |
| `gtm-mcp-server` | `mcp__gtm-mcp-server__` |
| `npm-registry` | `mcp__npm-registry__` |
| `plugin:playwright:playwright` | `mcp__plugin_playwright_playwright__` |
| `plugin:prd:go` | `mcp__plugin_prd_go__` |
| `claude.ai Facebook Ads` | `mcp__claude_ai_Facebook_Ads__` |

Hyphens and case survive; `:`, `.`, and space each become `_`. The rule is stated as **a rule ptp
applies**, never as a documented Claude Code guarantee — which is why §4 makes tool presence, not
derivation, the authority.

### 2.3 Which server name

| `backlog.system` | Server name | Source |
|---|---|---|
| `local-files` | — | the preflight never runs |
| `global-github-projects` | the fixed constant `github` | this slice; **one constant**, isolated so a rename is a one-line correction |
| `custom-github-projects` | `backlog.mcpServer` | `0041_01`'s config, resolved by `0041_01`'s reader |

**No fuzzy matching, ever.** `global-github-projects` probes `mcp__github__` and nothing else. It
SHALL NOT scan for `*project*` tools, SHALL NOT consider `mcp-github-*` servers, and SHALL NOT adopt a
server the user did not name. In the authoring session three plausible GitHub servers are live at once
(`github`, `mcp-github-almogmaayan`, `mcp-github-git37`); the cost of guessing wrong is a write to the
wrong organization's board, so guessing is prohibited exactly where it is most tempting.

`backlog.mcpServer` is read **only** when the resolved system is `custom-github-projects`. A value
present under any other system is neither read nor reported here — `0041_01` owns that key's validity.

**This slice narrows `0041_01`'s `global-github-projects` to the single server named `github`.** An
earlier draft of this design surfaced this as a NORMATIVE conflict with `0041_01`'s spec delta,
because `0041_01` at the time required discovery among usable GitHub MCP servers with the discovery
mechanism delegated to this slice, while this slice adopts none. **That conflict has since been
resolved**: `0041_01`'s spec delta, design, proposal, and tasks were narrowed (option 1 below) so
`global-github-projects` names exactly the fixed, statically-known official-plugin server, with no
discovery and no ambiguity handling at the config layer — which is precisely what this slice already
implements. The table below is kept as a **historical record** of what the conflict was and how it was
resolved, not as an open blocker.

`0041_01` originally required, verbatim in substance:

| `0041_01` originally required | `0041_03` does | Resolution |
|---|---|---|
| the success case for `global-github-projects` is: when **exactly one** usable GitHub MCP server is available, **that one server** | resolves the **fixed constant `github`**, whatever servers exist | **resolved** — `0041_01` narrowed its success case to name this fixed server directly, no discovery |
| **three unactionable states SHALL NOT be conflated** — (i) no usable server, (ii) more than one usable server, (iii) a named custom server that is absent | states (i) and (ii) don't arise under a fixed constant; only "fixed server absent/unusable" and "named custom server absent" remain | **resolved** — `0041_01` dropped states (i)/(ii) as a discovery-only distinction and now specifies just the two states that apply without discovery |
| in the removed ambiguity state, a consumer **SHALL** report ambiguity and name `custom-github-projects` as the remedy | never reaches an ambiguity state: with no discovery, several live GitHub servers are indistinguishable from none | **moot** — the ambiguity state no longer exists in `0041_01`'s narrowed contract |
| "which servers count as usable, and how they are **discovered**, are deliberately NOT specified here and **belong to the dispatch slice**" | this slice adopts no discovery mechanism (Alternative D) | **moot** — `0041_01` no longer delegates a discovery obligation; whether the fixed server is present/usable is this slice's ordinary preflight, not a discovery question |

The one thing the two slices fully agreed on even before the resolution is the load-bearing
prohibition: `0041_01` says the (now two) unactionable states may not "resolve into a silent local
write", and §6.1 makes exactly that an absolute. The never-fall-back guarantee was never at risk from
this conflict, before or after resolution.

**The two ways out that were considered, for the record:**

1. **`0041_01` narrows.** *(Chosen.)* Its `global-github-projects` requirement became "the GitHub MCP
   server named `github`", and its exactly-one / ambiguity scenarios were dropped. This slice needed no
   change, and the epic keeps one closed five-verdict set and no discovery.
2. **`0041_03` implements discovery.** *(Not chosen.)* This slice would have enumerated usable GitHub
   MCP servers, resolved the exactly-one case to that server, and added a **sixth** verdict
   (`ambiguous`). That would have been a real design reversal: it would re-open Alternative D, break
   the closed five-verdict set the spec delta, the record, the STOP shape, and all four writer
   preambles are built on, and re-admit the wrong-organization write risk Alternative D exists to
   exclude.

What remains true of the narrowing now that option 1 has landed:

1. **A mismatch fails loudly, not wrongly.** A user whose only GitHub server is named something else
   selects `global-github-projects`, the probe finds nothing under the one candidate prefix, and the
   verdict is `unavailable` with the derived namespace printed — so the message shows *which* server was
   looked for.
2. **The repair *pointer* is unconditionally available now — the *rendering* is still conditional.**
   §6's `repair:` line may name `custom-github-projects` + `backlog.mcpServer` whenever the fixed server
   is absent or unusable — `0041_01` no longer prohibits this pointer for any state, since the
   discovery-dependent ambiguity/no-server distinction it used to require no longer exists. What that
   removed is a prohibition, not the branching: §6's conditional-repair table still renders per system
   and per what corroboration established, and is simpler than before only in that it no longer has to
   hedge about an undiscoverable ambiguity.
3. **It is one constant.** Recorded as assumption A1 (`brainstorm.md` §6) and isolated to a single
   value in a single file, so a rename is a one-line correction.

`0041_01`'s files were edited by the outer session to carry out this resolution — not by this slice's
own review (§9 still holds: this slice's own artifacts never edit a sibling's files). The obligation
recorded below is now **discharged**, kept for provenance:

> **Cross-slice obligation → `0041_01` (discharged).** `0041_01` narrowed its `global-github-projects`
> **requirement and scenarios** — not merely its `/ptp:config` description string — to the GitHub MCP
> server named `github`, matching what `0041_03` resolves. The two spec deltas now agree.

### 2.4 The literal-namespace containment rule

No consumer composes a `mcp__…` literal of its own. Callers obtain `namespace` from the preflight
record (§5) and compose `namespace + bare`. The literal string `mcp__github__` therefore appears in
exactly one skill file in the repository, which is a grep-checkable invariant (tasks.md § verification).

**The invariant binds documentation too.** `README.md` describes the derivation and names the server
(`github` for `global-github-projects`, `backlog.mcpServer` for `custom-github-projects`) but SHALL NOT
spell an `mcp__…__` literal — otherwise the README becomes a second place the prefix is written and the
grep check that enforces the rule fails on the very change that introduces it.

---

## 3. The required tool set — eight tools, two tiers

| Tier | Bare name | Why a backlog needs it |
|---|---|---|
| read | `list_projects` | resolve the configured board among the owner's projects |
| read | `get_project` | confirm the board and read its metadata |
| read | `list_project_fields` | map the backlog's `status` onto the board's single-select field options |
| read | `list_project_items` | enumerate entries — the backlog's rows |
| read | `get_project_item` | re-read one entry, which `ptp-backlog`'s **never-a-blind-write** rule requires |
| write | `add_project_item` | create an entry (`/ptp:backlog-add`) |
| write | `update_project_item` | field and status writes (`/ptp:backlog-edit`, the runner) |
| write | `delete_project_item` | remove an entry |

**Closed set. Verbatim spellings. No alias table, no fuzzy suffix matching, no "or equivalent".** This
is the discipline `ptp-backlog` already applies to its nine problem codes ("reuse the spellings
verbatim rather than inventing per-command names"): a vocabulary that every consumer copies is a
vocabulary that drifts, and a preflight that accepts near-matches is a preflight that passes a server
it cannot actually drive. If upstream tool names differ from this table, **this table is the single
place corrected** — the change is one edit, in one file, reviewed once.

**Two tiers, because the two tiers are the two dependent slices.** The read tier gates `0041_04`; the
read tier **plus** the write tier gates `0041_05`. A server that can read but not write is the single
most actionable distinction a user can be told, and collapsing it into "broken" would throw away the
repair hint ("your token cannot write the board") that costs nothing to emit.

---

## 4. The preflight algorithm

**Every `return` in the block below is SHORTHAND for the full seven-field record of §5.** No branch
returns a partial record: each one carries `system`, `serverName`, `namespace`, `verdict`, `present`,
`missing`, and `cause`, populated per §5's field-by-verdict table — so `not-applicable` and
`misconfigured` return `present: []` and their defined `missing` value (`[]` and all eight respectively),
not an absent field. The shorthand names only the fields that *distinguish* each branch, because §5 is
the normative shape and duplicating all seven values five times here would create a second place for
them to drift. A consumer reading this block SHALL take the record's shape from §5.

```
PREFLIGHT(config):                    # every `return` is shorthand for §5's full seven-field record
  1. system = 0041_01's resolved backlog.system
     if system == "local-files":
         return { verdict: "not-applicable" }          # NO CAPABILITY PROBE runs: no server name is
                                                       # resolved, no namespace derived, nothing probed.
                                                       # (The record is still constructed — "the
                                                       # preflight does not run" means no probing, not
                                                       # that the caller gets no answer.)
                                                       # full record: serverName/namespace/cause null,
                                                       # present [], missing [] (§5)
  2. serverName = "github"                if system == "global-github-projects"
                = config.backlog.mcpServer if system == "custom-github-projects"
     if system == "custom-github-projects" and serverName is UNSET:          # §4.0 — the ONE condition
         return { verdict: "misconfigured", cause: "backlog.mcpServer is not set" }
                                                       # full record: serverName/namespace null,
                                                       # present [], missing = ALL EIGHT (§5)
  3. namespace = "mcp__" + sanitize(serverName) + "__"          # §2.1 — a CANDIDATE, not an authority
  4. probe: ToolSearch "select:" + the eight fullName(bare) values, in ONE call,
     requesting AT LEAST as many results as names probed (>= 8).             # §4.2b — anti-truncation
     present = the bare names established as CALLABLE in this session       # §4.2b defines this:
                                                                            # the probe's returned
                                                                            # schemas, OR the session's
                                                                            # visible tool inventory
     missing = the eight minus present
     # a probe that errors or returns nothing interpretable → retry once, then fall back to the
     # visible inventory; it is NEVER resolved as "ready" (§4.2b)
  5. if present is empty:
         # PRECEDENCE (§4.2c): why `present` is empty decides which cause is reported.
         if the lookup never resolved (errored / uninterpretable after its one retry, and
            route (b) established nothing):
             cause = LOOKUP_CAUSE                               # §4.2c — corroborate() is NOT called
         else:                                                  # the lookup DID resolve, and found nothing
             cause = corroborate(serverName)                    # §4.2 — best-effort, message only
         return { verdict: "unavailable", present, missing, cause }
  6. # partial presence: the server DOES expose Projects tools, just not the required set — so
     # corroborate() is NOT called (it answers "is the server there at all?", already answered yes)
     if any READ-tier name is missing:
         return { verdict: "unavailable", present, missing,
                  cause: PARTIAL_CAUSE }                        # §4.2a
     if any WRITE-tier name is missing:
         return { verdict: "read-only",   present, missing,
                  cause: WRITE_CAUSE }                          # §4.2a
     return { verdict: "ready", present, missing: [], cause: null }
```

### 4.0 Step 2 has exactly one reachable condition — `0041_01` owns the rest

Step 2 tests **only** whether `backlog.mcpServer` is **unset**, and deliberately restates none of
`0041_01`'s validity rules. §2.3 already says `0041_01` owns that key's validity; duplicating the test
here would both breach that ownership and encode a check that cannot fire, because `0041_01`'s reader is
**forgiving per key**:

- a layer carrying an **invalid** `backlog.mcpServer` (not a string, empty or whitespace-only) is
  **ignored for that key**, leaving **the value the prior valid layer established** in force; the key
  resolves to its default — **unset** — only when **no** layer supplies a valid value. So an invalid
  value never arrives here *as an invalid value*: it arrives either as the earlier layer's **valid**
  value (and step 2 does not fire, correctly, because a usable server name was configured) or as an
  **absent** one (and step 2 fires, and `not set` truthfully names it). Note what this rules out:
  step 2 SHALL NOT be read as "an invalid value means misconfigured" — a project layer's typo does not
  discard a global layer's working server name.
- a **valid** value resolves **trimmed** (`" github "` → `github`), so no trimming is owed here either.
- "empty after `sanitize()`" is unreachable **by construction**: `sanitize` maps each character to
  itself or `_` and so preserves length — a non-empty string is never emptied by it.

Consequently there is one reachable `misconfigured` cause string, and §6's fixed
`— (not resolved: backlog.mcpServer is not set)` rendering is accurate for every case that reaches it
rather than being one branch of several. A future editor SHALL NOT re-add type, trim, or sanitize
branches here: if `0041_01`'s reader posture ever changes, the correction belongs in `0041_01` and this
step follows it by reference.

### 4.1 Tool presence is the authority; connectivity is not

The obvious design — ask `claude mcp list` whether the server is connected — is **wrong**, and both
halves of the reason were measured:

- **`claude mcp list` under-reports.** Its live output lists twelve servers and **`github` is not among
  them**, yet `mcp__github__*` tools are **advertised in that same session's tool inventory** — the
  server is plainly serving tools while the connectivity listing omits it. Stated at exactly that
  strength on purpose: the observation needed here is only that the listing is not authoritative, and
  claiming those tools were *callable* would overstate it, since §4.2b's own definition holds that an
  advertised name establishes callability only once its schema is fetched. A connectivity-first preflight
  would refuse a configuration whose server is demonstrably present.
- **"Connected" does not mean "usable".** `mcp-github-git37` and `mcp-github-almogmaayan` both report
  `✔ Connected` while exposing **zero** Projects tools and **zero** write tools — only
  `list_*`/`search_*`/`get_*`/`issue_read`/`pull_request_read`. A connectivity-first preflight would
  pass a server that cannot serve a backlog.

Hence: **the verdict is a function of the required tools' callability — as §4.2b defines it — and of
nothing else.** "Callability", not "what the probe returned": the probe is the mechanism §4.2b may fall
back from, so phrasing this rule in terms of one mechanism's output would reintroduce, one layer down,
the same refuse-a-working-configuration mistake this section rejects connectivity for.

### 4.2 The corroboration probe — message only, best-effort

`corroborate(serverName)` runs **only** when `present` is empty **and the lookup actually resolved**
(§4.2c takes precedence when it did not), and **only** to choose between two "likely cause" strings:

| Observation | `likely cause` line |
|---|---|
| the name appears in `claude mcp list` as connected | `server is connected but exposes no Projects tools (its projects toolset is likely disabled, or the token lacks project scope)` |
| the name does not appear, or appears unhealthy | `server "<name>" is not resolvable in this session` |
| the probe is unavailable, times out, errors, or the caller's read-only posture forbids it | `server "<name>" is unreachable or exposes no Projects tools` |

It **never** changes the verdict, and its own failure is never an error. This is the honest posture
`/ptp:telemetry status` already takes for its Codex preflight ("configured; delivery not verified")
rather than overclaiming.

**The non-mutating property is an assumption, and the read-only caller may decline on it.** The claim
that the corroboration command creates nothing, modifies nothing, and runs no git command is what lets a
strictly read-only command (`/ptp:backlog` creates *no* file, not even the backlog) shell out at all —
and it is grounded in the command being a listing subcommand, not in a documented side-effect guarantee.
So it is stated as an assumption with a fail-safe rather than as a fact:

- The corroboration mechanism SHALL be a **lookup that the caller has established as non-mutating**.
- Where that cannot be established — or where the caller's own read-only posture forbids shelling out at
  all — the corroboration step SHALL be **skipped**, and the cause line degrades to §4.2's third row
  (`server "<name>" is unreachable or exposes no Projects tools`). That row already exists precisely for
  this case.
- Skipping SHALL NOT change the verdict, which is a function of tool callability alone (§4.1).

Because the probe never runs on the success path and its omission is always survivable, "skip it when in
doubt" costs nothing but a less specific cause line — which is the right trade against weakening a
read-only guarantee on an unverified assumption.

### 4.2c The cause when the LOOKUP itself never resolved — it outranks corroboration

`corroborate()` answers *"is the server there at all?"*, and its three causes are all statements about
the **server**. But `present` can be empty for a reason that has nothing to do with the server: the
lookup mechanism never resolved (it errored or returned nothing interpretable, its one retry failed, and
route (b) established nothing — including the deferred-only case of §4.2b, where the names are advertised
but no schema was ever fetched). Reporting a server-shaped cause there is **false**: a perfectly connected
server would be described as exposing no Projects tools when in fact nothing was ever successfully asked.

**So the two causes have a precedence, not a merge:**

| Why `present` is empty | Cause reported | `corroborate()` called? |
|---|---|---|
| the lookup **never resolved** — error / uninterpretable after one retry, route (b) established nothing (incl. deferred-only) | `LOOKUP_CAUSE`: `the tool lookup did not resolve, so no required tool could be confirmed callable — the server may be fine; re-run, and if this persists the lookup mechanism is the fault, not the configuration` | **NO** |
| the lookup **resolved** and returned none of the eight | §4.2's corroborated string | **YES** |

`LOOKUP_CAUSE` is a **fixed string**, so like §4.2a's it cannot fail. It is deliberately the only cause
in this contract that tells the user the fault may not be theirs — because in that one case it may not be,
and the verdict is still `unavailable` (the §4.2b fail-safe closes toward `unavailable`, never `ready`),
so the message is all that distinguishes "your board is misconfigured" from "ask again".

### 4.2a The cause for a partial-presence verdict — corroboration does not apply

`corroborate()` answers *"is the server there at all?"*, so it is defined only for the zero-tools case.
For the two **partial-presence** verdicts that question is already answered — some required tools did
resolve — and calling it would produce a misleading "not resolvable" line about a server that plainly
is. But §6 mandates a `likely cause:` line **every time**, so these two verdicts need their own fixed
strings, and they are stated here rather than left to the implementer:

| Verdict | Condition | `likely cause` line |
|---|---|---|
| `unavailable` | at least one tool present, at least one **read-tier** tool missing (`PARTIAL_CAUSE`) | `server exposes some Projects tools but not the required read set (its projects toolset is likely only partially enabled, or this server's Projects support is a different version)` |
| `read-only` | all read-tier present, at least one **write-tier** missing (`WRITE_CAUSE`) | `server exposes the Projects read tools but no write tools (the token likely lacks project scope for writes, or the server is configured read-only)` |

Both are **fixed strings, not probe results** — no command runs and nothing is consulted to produce
them, so neither can fail. `read-only` is the case §3 called "the single most actionable distinction a
user can be told"; naming a vague cause there, or none, would discard exactly the repair hint the tier
split exists to emit.

### 4.2b What counts as "present" — the probe is a mechanism, not the definition

§4.1 makes tool presence the authority. That is only meaningful if "present" is defined independently of
the one mechanism used to look, because the mechanism has failure modes of its own:

- **`ToolSearch select:` surfaces *deferred* tools.** A session that lists its MCP tools up front rather
  than deferring them can have all eight tools loaded and callable while a `select:` probe returns
  nothing new.
- **Partial and erroring results are unspecified.** Whether an unknown name in a `select:` list yields
  an omission or fails the whole call is not a documented guarantee.
- **The result count is capped, and the cap is smaller than the required set.** A tool-schema lookup
  takes a maximum-results argument whose default is **5** — three short of the eight names probed. A
  single call that does not raise it can return a **truncated** set, and reading that truncation as
  absence would manufacture a `read-only` or `unavailable` verdict against a fully capable server. This
  is the most likely of the three failure modes, precisely because the naive single call hits it every
  time.

**Anti-truncation rule (§4 step 4).** The single probe SHALL request **at least as many results as
names it probes** (≥ 8). And because a cap is a property of the mechanism rather than of the server, a
returned set **smaller than the number of names requested** SHALL NOT by itself establish absence. The
shortfall is resolved, in this order, before any name is counted missing:

1. **re-request the names not yet returned** by an explicit `select:` of exactly those names — the
   mechanism selects by name, so asking again for the remainder is both available and the most direct
   evidence; then
2. **route (b) in its loaded form** for whatever is still unresolved.

**The result-count floor binds EVERY lookup, not just the first.** The query form is
`select:<comma-separated exact full names>`, and **each** call — the initial eight-name probe *and* every
re-request — SHALL request at least as many results as the number of names in **that** call. Stating it
only for the initial probe would leave the exact hole the rule exists to close: a re-request for the six
or seven outstanding names, issued at the mechanism's default cap of five, truncates a second time and
would mark callable tools missing on the retry that was supposed to rescue them.

A deferred name-only listing resolves nothing here either (see the deferred case above). Only after both
steps is a name absent.

This does **not** dissolve the partial-presence verdicts: a server genuinely exposing five of eight
still yields `read-only` or a partial `unavailable`, because the inventory route confirms the other
three are not callable either. What the rule forbids is inferring absence from the *mechanism's* limit
instead of from the *session's* capability.

**A name is not a capability — the inventory has two kinds of entry, and only one of them proves
callability.** A session's visible tool inventory mixes:

| Entry kind | What is known | Counts as present? |
|---|---|---|
| **loaded** — the tool's schema is available, so the tool can be invoked right now | name **and** schema | **YES** — this is callability, directly observed |
| **deferred** — the tool is listed by name only, and the listing itself says that until its schema is fetched *only the name is known* and a direct call fails | name only | **NO, not on its own** — the name proves a server advertises the tool, never that it is callable yet |

**Definition.** A required tool is **present** when it is *callable in this session*, established by
**either** (a) its schema being returned by the `select:` probe, **or** (b) its appearance in the visible
tool inventory **as a loaded, directly callable tool**. A **deferred name-only** listing satisfies
neither: it is evidence the tool exists and an invitation to fetch its schema, not evidence of
callability. The probe is the cheap first look, not the definition — but the inventory route is
route (b) **only** in its loaded form.

**Probe-failure rule.** If the single `select:` call itself errors or returns nothing interpretable:
retry it **once**, then fall back to route (b). If neither establishes any required name, `present` is
empty and the algorithm proceeds to step 5 as `unavailable` — and because the **lookup itself never
resolved**, the cause is §4.2c's fixed `LOOKUP_CAUSE` and `corroborate()` is **NOT** called (§4.2c takes
precedence over §4.2 in exactly this branch; an earlier draft of this paragraph named the §4.2
corroboration cause here, which §4.2c corrects). A probe failure is **never** resolved as `ready`
**where neither route established the required set** — where route (b) *does* establish it, `ready`
stands, which is the whole point of defining presence independently of the mechanism.

**The deferred case, stated explicitly because it is the trap.** A lookup that fails while all eight
names sit in the inventory as **deferred** does **NOT** yield `ready`. Counting a deferred name as
present would manufacture precisely the false `ready` this section forbids two paragraphs below: the
schemas were never fetched, so nothing was established as callable, and `0041_04`/`0041_05` would be
sent at tools they cannot invoke. Such a session resolves to `unavailable` with a cause naming the
unresolved lookup — which is self-diagnosing and repairable by re-running, rather than a silent failure
one layer down. Symmetrically, a **successful** fetch of a formerly deferred name **is** route (a) and
does count: deferred is a starting state, not a disqualification.

**Direction of the fail-safe, stated deliberately.** The failure is closed toward `unavailable`, never
toward `ready`: a false `unavailable` costs one config fix and is self-diagnosing, because the STOP
prints the derived namespace and the exact missing names, whereas a false `ready` would send
`0041_04`/`0041_05` at a transport that is not there. Rule (b) — the visible inventory's **loaded**
entries also counting — is what keeps that fail-safe from becoming the very "refuse a working
configuration" mistake §4.1 rejects connectivity-first checks for: a working setup is confirmed by two
independent routes before it is called broken. And restricting (b) to loaded entries is what keeps the
same rule from breaching the fail-safe in the other direction, since a deferred name-only listing would
otherwise let a failed lookup resolve as `ready`.

### 4.3 Once per invocation, in memory, never persisted

The preflight runs at most once per ptp invocation, memoized on the key `(system, serverName)`. Later
backlog operations in the same invocation reuse the verdict.

- **Never persisted.** Not to a cache file, not into `openspec/backlog.json`. A stored `ready` verdict
  outlives the MCP configuration that justified it, and persisting anything would turn `/ptp:backlog` —
  read-only "in the strongest sense", which creates *no* file, not even the backlog — into a writer.
- **It is not a liveness monitor.** It catches *misconfiguration* at the invocation boundary. A server
  that dies mid-run surfaces as a failing tool call in the caller's own error path. Saying this
  explicitly is what makes once-per-invocation memoization sound rather than merely cheap.
- **A pass proves existence, not authorization.** `add_project_item` being visible says nothing about
  the token's `project` scope. A permission error is a runtime failure belonging to `0041_05`, and the
  verdict wording SHALL NOT read as an authorization guarantee.
- **A pass is not a completeness check on `backlog.*`.** `misconfigured` is scoped to the **transport
  inputs this slice consumes** — which today is exactly `backlog.mcpServer`, and only because the
  namespace cannot be derived without it. `0041_01` also defines a **cross-key requirement** that a
  GitHub system needs `backlog.projectOwner` and `backlog.projectNumber`, and this preflight **does not
  check either one**: they identify *which board*, which is a §Non-goal here and `0041_04`'s to resolve.
  So `ready` means *"the eight tools are callable"* and nothing more — never *"the backlog
  configuration is complete"* — and the verdict wording SHALL NOT read as the latter.

  This asymmetry is deliberate, not an oversight, but it does leave a gap worth naming with an owner:
  nothing enforces the cross-key requirement at runtime today (`0041_01` has its **editor** state the
  requirement at value selection; its **resolver** validates each key independently and enforces no
  cross-key rule). Recorded:

  > **Cross-slice obligation → `0041_04`.** The board-identity gate — refusing when a GitHub system
  > resolves without `backlog.projectOwner` / `backlog.projectNumber` — belongs to the slice that
  > resolves the board. It SHALL NOT be folded into this preflight's verdict set, because a sixth
  > verdict or a broadened `misconfigured` would make this contract own a key it never reads and would
  > breach the closed five-verdict set (§5). Until `0041_04` lands, a GitHub system missing those keys
  > reaches `ready` here and is refused one layer out by `0041_02`'s unregistered-backend refusal (§7.1)
  > — so no operation runs against an unidentified board in the meantime.

---

## 5. The preflight record (the seam `0041_04`/`0041_05` consume)

```jsonc
{
  "system":     "local-files" | "global-github-projects" | "custom-github-projects",
  "serverName": "github",              // null under local-files / misconfigured
  "namespace":  "mcp__github__",       // null when serverName is null
  "verdict":    "not-applicable" | "ready" | "read-only" | "unavailable" | "misconfigured",
  "present":    ["list_projects", "..."],   // bare names
  "missing":    ["add_project_item", "..."],// bare names, in the §3 table's order
  "cause":      "…"                    // null when verdict is "ready" or "not-applicable"
}
```

**Every field has a defined value under every verdict** — the record is the seam `0041_04`/`0041_05`
read, so "unspecified" is not an available answer. `present` and `missing` are **always arrays, never
null**, so a consumer can iterate them without a nullity check:

| Verdict | `serverName` | `namespace` | `present` | `missing` | `cause` |
|---|---|---|---|---|---|
| `not-applicable` | `null` | `null` | `[]` | `[]` — nothing is required, because nothing is probed | `null` |
| `misconfigured` | `null` | `null` | `[]` | **all eight**, §3 order — required but *not probed* | non-null (§4 step 2) |
| `unavailable` | resolved | derived | the resolved subset (possibly empty) | the rest, §3 order | non-null (§4.2 or §4.2a) |
| `read-only` | resolved | derived | all five read + any writes found | the missing write tools | non-null (§4.2a) |
| `ready` | resolved | derived | all eight | `[]` | `null` |

The one row that needs saying out loud is `misconfigured`: `missing` lists all eight because they are
all still *required*, while `present` is empty because nothing was *looked for* — which is why §6 renders
that verdict's `found:` / `missing:` labels as explicitly "not probed" rather than as a probe result of
zero.

Consumer obligations, per verdict:

| Verdict | Reader (`/ptp:backlog`) | Writers (`-add`, `-edit`, `-run`, `-continue`) |
|---|---|---|
| `not-applicable` | render exactly as today — **no added line** | behave exactly as today |
| `ready` | render the verdict line | proceed **once `0041_04`/`0041_05` exist**; until then refuse per §7 |
| `read-only` | render the verdict line naming the missing write tools | **STOP** (§6) |
| `unavailable` | render the verdict line naming the missing tools | **STOP** (§6) |
| `misconfigured` | render the verdict line naming `backlog.mcpServer`, with `server` / `namespace` rendered **not produced** per §6's invariant-label rule (both are `null` here) | **STOP** (§6) |

Under the default `local-files` system the entire change is **inert**: no line is added, no probe runs,
no message changes. That inertness is a success criterion, not a side effect.

---

## 6. The STOP message shape

A failed preflight is a **non-silent STOP**, never a warning-and-continue and never a fallback. Its
shape is fixed so it can be reviewed and grepped; the label column is **verbatim**:

```
GitHub Projects backlog preflight FAILED — no backlog operation ran.
  system:        custom-github-projects   (project config)
                 # the layer annotation appears ONLY if the resolver reports a layer;
                 # otherwise: "(layer not reported by the resolver)" — never guessed
  server:        mcp-github-git37         (backlog.mcpServer)
  namespace:     mcp__mcp-github-git37__
  required:      8 Projects tools (5 read, 3 write)
  found:         0
  missing:       list_projects, get_project, list_project_fields, list_project_items,
                 get_project_item, add_project_item, update_project_item, delete_project_item
  likely cause:  server is connected but exposes no Projects tools (its projects toolset is
                 likely disabled, or the token lacks project scope)
  repair:        /ptp:config → backlog.mcpServer, or enable the server's projects toolset.
                 (this example is custom-github-projects; the repair line is system-dependent —
                  see the conditional-repair table below)
ptp does NOT fall back to local-files. No backlog file was read, created, or written.
```

**Three counts, one shape — reconciled here so no editor "fixes" a row away.** The same block is
counted three ways in these artifacts, and all three are correct because they count different things:

| Count | What it counts |
|---|---|
| **8 labels** | the label column: `system:`, `server:`, `namespace:`, `required:`, `found:`, `missing:`, `likely cause:`, `repair:` — this is the set the invariant-label rule below fixes |
| **9 parts** | those eight labels **plus** the trailing fallback-prohibition line, which carries no label — the count `proposal.md > Design` uses for "a fixed nine-part shape" |
| **7 mandatory-content items** | the list immediately below, which groups `required:` / `found:` / `missing:` into its single item 4 |

No count is a superset error and none may be reconciled by deleting a row: the block always renders
eight labels and always ends with the unlabeled prohibition line.

**Whose obligation this shape is.** The full shape belongs to the operation that **stops**, and *which*
operations stop is scoped by verdict — the tier split of §3 would be pointless otherwise:

| Verdict | Stops | Does not stop |
|---|---|---|
| `misconfigured`, `unavailable` | every operation reaching the store, read **or** write | — |
| `read-only` | writers only | **reads** — the read tier fully resolved |

A verdict never stops an operation whose required tier fully resolved. `/ptp:backlog` reaches no store
today (§7.1), so its obligation is the **header verdict line**, not this nine-part block; §5's obligation
table is normative on that split ("render the verdict line" vs "**STOP** (§6)"). The fallback
prohibition, by contrast, binds every command unconditionally regardless of what it renders.

**The `system:` layer annotation is conditional, because nothing in this contract sources it.** The
example above shows `custom-github-projects   (project config)`, but the §5 record has **no provenance
field** and `0041_01`'s resolver — which owns the resolution — specifies no output naming which layer
won. So the layer SHALL be printed **only when the resolution actually reports it**, and where it does
not, the annotation renders as **not produced** under the same invariant-label rule below:
`system:  custom-github-projects   (layer not reported by the resolver)`. Inventing a layer would be the
precise fabrication this section forbids two paragraphs down, and it is the easiest of all these values to
invent convincingly, since "project config" is right most of the time.

> **Cross-slice note → `0041_01`.** If a layer annotation is wanted unconditionally, the resolver must
> expose which layer supplied each `backlog.*` value — a **`0041_01`** output, not something this slice
> may add, since it owns neither the key nor the reader (§9). This slice therefore requires only the
> conditional form, which is correct whether or not that output ever exists.

Mandatory content, every time:

1. the resolved **system**, and the config layer it came from **when the resolver reports one** (else the
   annotation renders as not produced, per the rule immediately above),
2. the resolved **server** name and which key supplied it,
3. the derived **namespace**,
4. **required / found / missing**, missing listed by bare name in the §3 table's order,
5. a **likely cause** — §4.2's corroborated string for the zero-tools case, §4.2a's fixed string for
   either partial-presence verdict, §4 step 2's string for `misconfigured`,
6. a **repair path** — rendered per the conditional-repair table below, which names `/ptp:config`
   **only where a configuration change can actually help**; where none can (the fixed-constant server
   *is* resolvable but exposes none or only part of the required set), the line names the server-side
   repair instead and `/ptp:config` is deliberately absent; and where the **lookup** never resolved, it
   names the lookup mechanism rather than any configuration. The table has a row for **every** stopping
   branch, so the `repair:` **label** — emitted every time, like every other label — always has a
   defined value,
7. the **fallback prohibition**, stated as an absolute.

**Every label is emitted every time; a value the failure path never produced is rendered explicitly as
"not produced", never omitted.** Under `misconfigured` the algorithm returns at step 2, so no server
name is resolved, no namespace is derived, and nothing is probed — yet dropping those rows would make
the message shape variable and un-greppable. The rule instead fixes their rendering:

| Verdict | `server:` | `namespace:` | `found:` | `missing:` |
|---|---|---|---|---|
| `unavailable`, `read-only` | the resolved name and its **source** (table below) | the derived namespace | the count of `present` | the bare names, §3 order |
| `misconfigured` | `— (not resolved: backlog.mcpServer is not set)` | `— (not derived: no server name)` | `— (not probed)` | `not probed; all 8 still required — list_projects, get_project, list_project_fields, list_project_items, get_project_item, add_project_item, update_project_item, delete_project_item` |

**The `server:` source annotation is system-dependent.** Item 2 says "which key supplied it" — but under
`global-github-projects` **no key supplies it**: §2.3 makes it a fixed constant of this slice, so naming a
key there would be a fabrication of exactly the sort this section forbids:

| System | `server:` renders |
|---|---|
| `custom-github-projects` | `<name>   (backlog.mcpServer)` — the key that supplied it |
| `global-github-projects` | `github   (fixed constant for backlog.system = global-github-projects)` — no key supplies it |

**The conditional-repair table — and exactly which part of it `0041_01`'s narrowing made
unconditional.** Two different things are being said here and they must not be collapsed:

- **The `custom-github-projects` + `backlog.mcpServer` pointer is now unconditionally *available*.**
  `0041_01`'s narrowing (§2.3) dropped its discovery-dependent prohibition on that pointer: it no
  longer distinguishes "no usable server at all" from "a differently-named server exists" as separate
  states requiring separate remedies for `global-github-projects`, so the fixed server being absent or
  unusable is simply `unavailable`, and offering that route is always a valid next step (it lets the
  user address a board through any server they do have, fixed-name or not). **No state prohibits the
  pointer any more** — that is the whole of what became unconditional.
- **The `repair:` line's *rendering* remains conditional**, on the resolved system and on what
  corroboration established. That is why every cross-reference in these artifacts calls this "the
  conditional-repair table" (§6 item 6, §7.1, `proposal.md`, `TLDR.md`, `tasks.md` task 6): the line
  names `/ptp:config` only where a configuration change can actually help, and the server-side repair
  where none can. The narrowing removed a *prohibition*, not the *branching*.

The rendering rule. **It branches on what the preflight established, not on corroboration alone** —
because `corroborate()` is deliberately *not* called for either partial-presence verdict (§4.2a) or for
the lookup-never-resolved case (§4.2c), so a table keyed only on corroboration's output would leave
those branches without a `repair:` value while §6 still mandates the label. Every reachable stopping
branch therefore has a row:

| System | What the preflight established | `repair:` renders |
|---|---|---|
| **either** GitHub system | the **lookup itself never resolved** — §4.2c's `LOOKUP_CAUSE`, `corroborate()` not called | `re-run the command; if the tool lookup still does not resolve, the fault is the lookup mechanism rather than your configuration.` — names **no** configuration change and asserts nothing about the server or about any other server, because nothing was established about either. This row **overrides** the per-system rows below: pointing at `backlog.mcpServer` here would contradict §4.2c, the one cause in this contract that tells the user the fault may not be theirs |
| `custom-github-projects` | anything else | `/ptp:config → backlog.mcpServer, or enable the server's projects toolset.` — the named server is the user's own choice, so pointing at the key is always correct |
| `global-github-projects` | the name `github` **is** resolvable and exposes **no** Projects tools | `enable the server's projects toolset (its projects toolset is likely disabled, or the token lacks project scope).` — a server exists; renaming nothing helps |
| `global-github-projects` | `github` is resolvable and exposes **part** of the required set — a partial `unavailable` (a read-tier tool missing) or `read-only` (a write-tier tool missing), §4.2a's fixed causes | `enable the missing part of the server's projects toolset, or grant the token project scope for writes.` — the server is plainly there and serving Projects tools, so no configuration change reaches this failure; `/ptp:config` is deliberately absent for the same reason as the row above |
| `global-github-projects` | the name `github` is **not** resolvable | `no server named github is resolvable. /ptp:config → backlog.system = custom-github-projects plus backlog.mcpServer names any other GitHub server you have.` — offered without precondition; no discovery needed to justify it, and it asserts only what the user may try, never that another server exists |

**`missing:` always carries the bare names.** Item 4's "listed by bare name in the §3 table's order"
holds for **every** stopping verdict, `misconfigured` included: the eight are still *required*, they were
merely never *looked for* — which is what `not probed; all 8 still required` states before listing them.
Rendering a count alone there would breach item 4 and would tell the user less than the record (§5)
already holds.

So the eight labels are invariant across every STOP, and the `misconfigured` message truthfully reports
that the probe never ran rather than implying an empty probe result. This is the same honest-posture
rule §4.2 applies to the corroboration probe: say what was not established, do not fabricate a value
for it.

**The rule binds the reader's header line too.** `/ptp:backlog` owes the verdict line rather than this
block, but it names the same values — so under `misconfigured` it renders `server` and `namespace` as
not produced and names `backlog.mcpServer` as the key at fault, rather than omitting them or printing a
namespace that was never derived.

### 6.1 Why the never-fall-back rule is an absolute

A silent fallback to `local-files` writes `openspec/backlog.json` while the user believes their board is
the record. They then plan against a board missing everything ptp recorded — data loss by divergence,
discovered late, with two half-backlogs and no merge story. A hard STOP costs one config fix. The
asymmetry is not close, so the rule takes no exceptions and no `--force`.

---

## 7. Ordering against `0041_02`'s "not implemented yet" refusal

Under a GitHub system today there are two true things to say: the transport may be unusable
(this slice), and the GitHub read/write paths do not exist yet (`0041_02`'s seam, filled by
`0041_04`/`0041_05`).

**Decision: run the preflight first, and report both lines.**

- Preflight first, because the misconfiguration is the **actionable** half.
- Both lines, because either alone is misleading. "Not implemented yet" alone hides a broken server the
  user will hit the moment `0041_05` lands. A preflight failure alone implies that fixing it would let
  the command proceed, which is false today.

Ownership stays clean: `0041_02` owns *"this backend has no implementation"*; this slice owns *"this
backend's transport is unusable"* plus the **ordering rule** and the **both-lines rule**. Neither
message may swallow the other.

### 7.1 The reader is governed by the same refusal — the verdict line rides on it

`0041_02`'s refusal is **not writer-only**. Its registry lists exactly one backend (`local-files`), so
under either GitHub system `backlog.system` resolves to a value with **no registered backend**, and its
spec requires a non-silent refusal that performs **no read and no write** — with `/ptp:backlog`
explicitly named as still refusing rather than rendering the default backend's file. So there is no
entries table, ready set, attention section, or validation section to attach anything to under a GitHub
system today.

**Decision: the verdict line rides on whatever `/ptp:backlog` renders, and this slice does not require
a store read.** Concretely, under a GitHub system `/ptp:backlog` emits `0041_02`'s
unregistered-backend refusal, and **its header additionally carries this slice's preflight verdict
line** — the resolved system, the resolved server, the derived namespace, and (when the verdict is not
`ready`) the missing tools and the **repair path** — the latter rendered per §6's conditional-repair
table, so `/ptp:config` appears there only where a configuration change can actually help and the
server-side repair appears where it cannot. Sections 2–6 of the `local-files` view are **absent**,
because no store was read; their absence is `0041_02`'s doing, not this slice's.

This slice therefore requires exactly one thing of the reader: **the verdict line is present in the
header**. It does **not** require — and SHALL NOT be read as requiring — that the entries view be
rendered under a GitHub system. Whether a store read happens at all is `0041_02`'s call, and when
`0041_04` registers the GitHub backend the verdict line's position (the header) is unchanged while the
sections below it fill in. (**§8.1** carries the other half of that attribution: the archived view
requirement still *asks* for those sections, `0041_02` owes the `MODIFIED` carve-out that reconciles
them, and this slice's delta observes the absence rather than legislating it.)

The both-lines rule of §7 applies to the reader unchanged: the refusal names the missing backend
implementation **and** the header names the transport verdict.

---

## 8. Spec placement — a new capability, justified

The delta lands in a **new capability, `github-projects-mcp`**, not as a modification of `backlog`.

1. **Subject matter.** The contract is a transport and capability gate. `backlog` is the *file* contract
   (`openspec/backlog.json`'s schema, IO, ids, validation, ready set) and this slice changes none of it.
2. **Precedent.** ptp already gives each single-source-of-truth skill its own capability:
   `codex-mode`, `agent-roles`, `parallel-fanout`, `run-at-model`, `review-severity`. This skill is the
   same species of artifact.
3. **Concurrency with sibling slices.** `0041_02`, `0041_04`, and `0041_05` are the natural owners of the
   `backlog` capability's surface and are being authored in parallel. Emitting `MODIFIED` requirements
   against `backlog` headers here would create avoidable cross-slice conflicts on the same headers.
4. **The added header line creates no contradiction.** The existing requirement *"`/ptp:backlog`
   renders a read-only view"* says its output *"SHALL contain these sections"* — an **inclusive** list,
   not an exhaustive one — so an added header line does not contradict it. The added requirement
   restates the read-only guarantees it must preserve (creates no file, modifies nothing) rather than
   relaxing them.

### 8.1 The *omission* of sections 2–6 is a separate question, and it is not this slice's to settle

Item 4 above covers only what this slice **adds**. It does not cover what `0041_02`'s refusal **removes**, and
that half must not be waved through on the inclusive-list argument — an inclusive list licenses extra
sections, never absent ones. Stated plainly:

The archived requirement contemplates the document-less case explicitly (its header bullet already
covers *"when the file is absent, a statement that no backlog exists yet"*) and **still** requires the
entries, ready-set, attention, and validation sections in that case. It carves out exactly one
exception — a **fatal validation problem** — and an unregistered backend is not that. So under a GitHub
system, that requirement's literal text and `0041_02`'s read-nothing refusal are in tension, and
`0041_02`'s delta emits **no `MODIFIED`** against the view requirement to resolve it.

**Ownership, and what this slice does about it.** The tension is created by the refusal (`0041_02`),
not by the header line (this slice), so the fix belongs in `0041_02` — and, exactly as with `0041_01`
in §2.3, `0041_02` is itself still unapplied, so this is an **input to `0041_02`**, not a post-hoc
cleanup:

> **Cross-slice obligation → `0041_02`.** `0041_02` SHOULD emit a `MODIFIED` requirement against
> *"`/ptp:backlog` renders a read-only view"* adding an unregistered-backend carve-out beside the
> existing fatal-validation carve-out: when the resolved `backlog.system` has no registered backend,
> the view renders the non-silent refusal instead of the six sections, and reads nothing. Without that
> `MODIFIED`, the archived requirement and `0041_02`'s refusal disagree once both are archived — and
> the disagreement is `0041_02`'s, because it owns the refusal.

**What this slice therefore says, and does not say — and why it says even less than an earlier draft did.**
Its spec delta requires **exactly one** thing of the reader: the verdict line's **position** (the
header). It states nothing normative about which sections appear below that header — not even
descriptively in a scenario's `THEN`, because a scenario's `THEN` is an acceptance criterion and reads as
normative whatever the surrounding prose calls it. An earlier draft asserted the sections "are absent",
framed as an observation; that framing was withdrawn, because the delta was then asserting an outcome the
archived requirement forbids outside the fatal-validation case — while `proposal.md > Non-goals` says
this slice changes no part of the backlog view contract. The obligation holds identically whether the
sections below the header are absent (today) or populated (once `0041_04` registers the backend), so the
delta never needed the assertion, and dropping it costs nothing.

The reconciliation stays exactly where it belongs: an **external blocker owned by `0041_02`**, recorded
in the obligation above, not a position this slice takes.

---

## 9. File surface

| File | Action | Content |
|---|---|---|
| `skills/ptp-github-projects-mcp/SKILL.md` | **create** | §2–§7: derivation rule, tool table, algorithm, record, verdict table, STOP shape, hard rules |
| `commands/backlog.md` | modify | one header-verdict paragraph + one hard rule referencing the skill; **omitted entirely under `local-files`** |
| `commands/backlog-add.md` | modify | the up-front refusal preamble (§5, §7) |
| `commands/backlog-edit.md` | modify | same preamble |
| `commands/backlog-run.md` | modify | same preamble |
| `commands/backlog-continue.md` | modify | same preamble |
| `README.md` | modify | **(a)** one row in the existing `## Skills` table for `ptp-github-projects-mcp` — every other ptp skill has one, so omitting it would leave the new skill absent from the plugin's skill index; **(b)** one subsection, placed beside the existing `### Backlog` material rather than in `## Configuration` (that surface is `0041_01`'s): how the two GitHub systems resolve their server name (described, with **no `mcp__…__` literal** — §2.4's containment invariant covers the README too), the eight tools, the five verdicts, the never-fall-back rule |
| `openspec/changes/0041_03_.../specs/github-projects-mcp/spec.md` | create | ADDED requirements |

**Deliberately untouched:** `skills/ptp-backlog/SKILL.md` (its file contract is unchanged, and
`0041_02` is editing it concurrently), `skills/ptp-config/SKILL.md` and `commands/config.md`
(`0041_01` owns every config key and every menu entry), `skills/ptp-branch-guard`,
`ptp-run-at-model`, `ptp-codex-mode`, `ptp-agent-roles`, `ptp-parallel-fanout`, and every workflow
`.js`. No config key is added by this slice.

---

## 10. Testing posture

The repository has no test framework — ptp is prose plus a few workflow scripts — so verification is
`grep`/`diff`-based plus `openspec validate --strict`, exactly as `0040_01` and the rest of the
backlog epic did. The load-bearing checks are **negative**: no `mcp__` literal outside the new skill,
no `local-files` fallback wording anywhere, no GitHub read or write path implemented, and a
byte-identical rendering under the default system.
