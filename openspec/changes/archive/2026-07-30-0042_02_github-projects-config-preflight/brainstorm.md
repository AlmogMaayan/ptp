# Brainstorm — 0042_02_github-projects-config-preflight

Superpowers brainstorm, run in **AUTONOMOUS MODE**: no clarifying questions were asked and no approval
gates were taken. Every question that would have been asked is recorded as a decision with its
reasoning, and every unverifiable premise is recorded in §7 Assumptions.

---

## 1. What this slice is

The **foundation** of epic `0042`, which migrates ptp's epic backlog from the local
`openspec/backlog.json` file to a **GitHub Projects board as the only store**. This slice adds two
things and consumes neither:

1. the **`backlog.*` configuration** — which MCP server reaches Projects, and which board — with its
   strict `/ptp:config` editor surface and its forgiving layered resolver; and
2. the **MCP transport contract** ptp does not have today — the tool-namespace derivation rule, the
   closed required Projects-v2 tool set, and the once-per-invocation capability preflight with its
   verdicts, its record, and its fixed non-silent STOP message.

Deliberately **inert**: no store read, no store write, no rendering change, no command behavior change.
Nothing consumes the resolver or the preflight until `0042_03` (read path) and `0042_04` (write path
and wiring).

**Precedent for shipping an inert contract slice:** `0034_01_parallel-fanout-contract` ("deliberately
inert; the sole user-visible difference is extra parameters in `/ptp:config`'s menu") and
`0040_01_review-min-severity-config` (registry entry + resolver + docs, consumed by nothing until
`0040_02`).

### 1.1 Preserved prior work

A previous six-slice **dual-backend** attempt (`openspec/superseded/0041_*`) was fully planned and
reviewed, then superseded when the epic was re-scoped to *GitHub Projects only*. Two of its slices
merge into this one, and their design work is carried forward:

| Source | What is carried forward | What must change |
|---|---|---|
| `0041_01_backlog-system-config/design.md` | Key shape; board identity as owner-login + project-number rather than a URL; the strict-editor / forgiving-reader asymmetry; the layered per-key resolver; the once-on-the-resolved-combination completeness verdict; the no-silent-downgrade prohibition | Its `backlog.system` enum had **three** values including `local-files`. There is no `local-files` any more — see §2, where the key itself is dropped |
| `0041_03_github-projects-mcp-dispatch/design.md` | The namespace derivation rule; the eight-tool required set in read/write tiers; the preflight algorithm; the verdict record; the STOP-message shape; the literal-namespace containment rule; tool-presence-is-the-authority | Its **five**-verdict set included `not-applicable` for `local-files`. Recount — see §3. Its "never silently falls back to `local-files`" absolute becomes "never silently proceeds" |

Everything in `openspec/superseded/` about a **store abstraction, a backend registry, capability flags
(`dependencyTracking` / `atomic`), resolution seams, or dual-backend scoping is dead** and is not
carried forward in any form.

---

## 2. Decision 1 — the server-choice shape

**The question.** Is "which GitHub MCP server reaches Projects" expressed as (A) an enum key
`backlog.system` over `global-github-projects` | `custom-github-projects` **plus** a
`backlog.mcpServer` name key, or (B) a **single optional** `backlog.mcpServer` key where **unset means
the fixed official GitHub-plugin MCP server**?

This is the one question the re-scope actually re-opens. Under the old three-value enum the key earned
its keep: it chose between a *local file* and *a remote board*, a genuine kind-of-store decision. With
`local-files` deleted the enum's only remaining job is to say **whether a sibling key is meaningful** —
and that is a much weaker justification.

### Option A — enum + name key (four keys)

```jsonc
{ "backlog": { "system": "global-github-projects", "projectOwner": "acme", "projectNumber": 7 } }
{ "backlog": { "system": "custom-github-projects", "mcpServer": "mcp-github-almogmaayan",
               "projectOwner": "acme", "projectNumber": 7 } }
```

*For:* explicit; carries `0041_01` forward almost verbatim; the editor can switch **back** to the
official server in one step (`system = global-github-projects`); preserves a `misconfigured` verdict
for "custom selected, no server named".

*Against:* it makes **two incoherent states representable**, and then needs machinery to describe each
of them —

| Incoherent state | Machinery it forces |
|---|---|
| `custom-github-projects` + `mcpServer` unset | a whole `misconfigured` verdict, a short-circuit branch in the preflight, a `null` `serverName`, a `null` `namespace`, and a "value not produced" rendering rule for four labels of the STOP message |
| `global-github-projects` + `mcpServer` set | the "set but ignored" reporting rule, plus a stale server name left in the file |

It also costs the user an extra key for both real configurations, and the value names still read
`…-github-projects` when *everything* is now GitHub Projects — redundant vocabulary that will look
like a leftover to the next reader, because it is one.

### Option B — one optional name key, unset = the official server (three keys) — **CHOSEN**

```jsonc
{ "backlog": { "projectOwner": "acme", "projectNumber": 7 } }                    // official server
{ "backlog": { "mcpServer": "mcp-github-almogmaayan",
               "projectOwner": "acme", "projectNumber": 7 } }                    // custom server
```

*For:* **both incoherent states become unrepresentable.** There is no "custom with no name" and no
"named but ignored". That deletes, rather than specifies, the `misconfigured` verdict, the preflight's
short-circuit branch, the nullable `serverName` / `namespace` fields, and the four-label "not produced"
rendering rule. The resolver loses an enum entirely — no case-sensitivity policy to choose, no
value-set to keep in sync across three files. The completeness rule collapses from a three-row table to
one invariant sentence. `/ptp:config`'s menu grows by three entries instead of four, and each real
configuration takes one fewer step.

*Against:* one genuine cost — **the editor cannot un-set a key**, so a user who names a custom server
cannot return to the official one through `/ptp:config`; they must delete the key by hand. See the
mitigation below.

### Option C — one required name key defaulting to the official server's literal name

`backlog.mcpServer`, string, default `"github"`. *Rejected.* It reads well until you notice it puts a
Claude-Code tool-naming detail into user-facing configuration and into the resolver — a **second and
third place** the official server's concrete name is written, against the containment rule that keeps
it in exactly one place so a rename is a one-line correction. It also creates a failure mode B does not
have: a user who typed `github` explicitly breaks on an upstream rename, whereas a user who left the
key unset does not.

### Decision

**Option B.** The deciding argument is *make illegal states unrepresentable*: Option A's only
advantages are a one-step revert and a `misconfigured` verdict, and the second of those is not an
advantage at all — it is the cost of the state Option A admits and Option B forbids.

**On the revert cost.** It is real but **pre-existing and uniform**: `/ptp:config` writes values and
never removes keys, so `codex.model` and `codex.reasoningEffort` — both optional, both defaulting to
unset — already cannot be cleared through the editor. This slice therefore introduces no new class of
limitation; it inherits one. The mitigation is honesty at the point of use: the `backlog.mcpServer`
value-selection subsection states plainly that leaving the key unset means the official server and that
**returning to it means deleting the key by hand**, because the editor writes values and never removes
them. That is one sentence against a design that would otherwise carry a verdict, a branch, two
nullable fields, and a rendering rule forever.

**On the implicitness objection** — `0041_01`'s own Alternative 2 rejected "unset `mcpServer` means the
global server" on the grounds that it "makes the *presence* of one key silently change the meaning of
another". That objection was sound **in a three-value world**, where a set `mcpServer` under
`local-files` was a third, genuinely meaningless combination. With two possibilities and a 1:1 mapping
onto them there is no third state for presence to be ambiguous about, and the objection loses its
subject. Recording the reversal explicitly, rather than quietly contradicting a reviewed document, is
the point of this paragraph.

**Consequence — `backlog.system` does not exist.** Not as a two-value enum, not as a one-value one. The
backlog is on GitHub Projects; there is no system to select. Anything that reads like a system selector
is a leftover from the superseded design.

### 2.1 The resulting key set

| Key | `jsonPath` | Kind | Default | Meaning |
|---|---|---|---|---|
| `backlog.mcpServer` | `["backlog","mcpServer"]` | `string` | **unset** = the fixed official GitHub-plugin MCP server | The MCP server that reaches Projects |
| `backlog.projectOwner` | `["backlog","projectOwner"]` | `string` | unset | GitHub org or user **login** owning the board |
| `backlog.projectNumber` | `["backlog","projectNumber"]` | `integer` `>= 1` | unset | The board's project number |

Registry **twelve → fifteen**. One new two-level `backlog` parent, matching every existing parameter's
depth — no key nests three levels, because the registry's `jsonPath` model, the one-shape-rule-per-parent
convention, and the one-parent-creation-clause-per-parent convention are all two-level.

**Board identity stays owner-login + project-number, not a URL** — carried forward from `0041_01`
unchanged, and its reasoning is undamaged by the re-scope: those are the two values the Projects v2 API
and `gh project` actually take (`--owner`, `<number>`); a single `projectUrl` would force a URL grammar
into the strict editor **and again** into the forgiving reader (scheme, host, `/orgs|users/<login>/projects/<n>`,
and the trailing `/views/N` GitHub appends when you copy the address), and would leave every consumer
slice re-deriving owner and number from the string. A bare `--owner` login resolves for organizations
and user accounts alike, so no `ownerType` key is needed.

**Strict per-key editor rules** (carried forward verbatim from `0041_01` §3.2):

| Key | Accept | Reject and re-prompt |
|---|---|---|
| `backlog.mcpServer` | non-empty after trimming; written trimmed as a JSON string | empty / whitespace-only *(the `codex.model` rule verbatim)* |
| `backlog.projectOwner` | non-empty after trimming, containing no `/`, no internal whitespace, no `://`; written trimmed | empty / whitespace-only, or containing `/`, internal whitespace, or `://` |
| `backlog.projectNumber` | positive integer `>= 1`, written as a JSON **number** | non-numeric, non-integer (`7.5`), string-typed (`"7"`), zero, negative *(the `review.maxIterations` rule verbatim)* |

`projectOwner`'s three extra bans catch **one realistic mistake** — pasting the board URL into the owner
field — and nothing more. No GitHub-login charset gate is imposed, because a charset guess could reject
a legitimate login. `projectNumber` gets **no upper bound**: project numbers are unbounded per owner, so
a `telemetry.port`-style range would be invented rather than derived.

---

## 3. Decision 2 — the verdict set

**The question.** `0041_03` closed on five verdicts: `not-applicable`, `misconfigured`, `unavailable`,
`read-only`, `ready`. What is the set now?

| Verdict | Fate | Why |
|---|---|---|
| `not-applicable` | **deleted** | It existed for `local-files`, the system that no longer exists. There is no configuration under which the preflight does not apply |
| `misconfigured` | **deleted** | Its **one** reachable condition was `custom-github-projects` with `backlog.mcpServer` unset (`0041_03` §4.0 established that it had exactly one reachable condition, the forgiving per-key reader making every other candidate unreachable). Decision 1 makes unset a *valid, meaningful* configuration, so the condition is unrepresentable |
| `unavailable` | kept | at least one **read-tier** tool not callable |
| `read-only` | kept | all read-tier callable, at least one **write-tier** tool not callable |
| `ready` | kept | all eight callable |

### Decision — a closed **three**-verdict set: `ready`, `read-only`, `unavailable`

This is a larger simplification than the arithmetic suggests, because both deleted verdicts were the
**non-probing** ones. With three verdicts the preflight has **no short-circuit branches at all**: it
always resolves a server name, always derives a namespace, always probes, and always computes its
verdict from what it found. Four consequences follow, and each deletes prose rather than adding it:

1. **`serverName` and `namespace` are never null.** The record's field-by-verdict table loses its two
   null rows.
2. **The "value not produced" rendering rule is unreachable and is dropped.** `0041_03` §6 needed it so
   `misconfigured` could render `server:` / `namespace:` / `found:` / `missing:` as *not produced*
   rather than omit them. Both stopping verdicts now always have a resolved server, a derived
   namespace, and a real probe result. Carrying the rule forward would ship dead prose — worse than
   ballast, because a later reader would hunt for the branch that reaches it.
3. **`missing` is always a real probe result**, never "all eight, not probed".
4. **Every verdict is a function of the probe alone**, which is exactly the property `0041_03` §4.1
   argued for on evidence and could only *almost* achieve while two verdicts bypassed probing.

**Not folding board identity into the verdict set.** A tempting fifth (now fourth) verdict would report
"`projectOwner` / `projectNumber` missing". It is **rejected**, keeping `0041_03` §4.3's call for its
original reason: the preflight would then own keys it never reads, and `ready` would start implying
"the backlog configuration is complete" instead of "the eight tools are callable". The two questions
stay two verdicts from two owners:

| Verdict | Owner | Question it answers | Shape |
|---|---|---|---|
| **completeness verdict** | the resolver (§4) | is the *configuration* actionable? | `{ mcpServer, projectOwner, projectNumber, complete, missing[] }` |
| **capability verdict** | the preflight (§5) | is the *transport* callable? | `{ serverName, namespace, verdict, present[], missing[], cause }` |

`ready` therefore means *"the eight tools are callable"* and **nothing more** — never *"the backlog
configuration is complete"* — and the verdict wording must not read as the latter. The board-identity
gate is recorded as a **cross-slice obligation to `0042_03`**, the slice that resolves the board (§6).

---

## 4. The resolver

**Layered, forgiving, per-key** — the identical two files and precedence every other ptp parameter uses:

```
mcpServer     = unset            # unset means the fixed official GitHub-plugin MCP server
projectOwner  = unset
projectNumber = unset

for path in [ ~/.claude/ptp/config.json,            # global first
              <repo>/.claude/ptp/config.json ]:     # then project (overrides, key by key)
    if file missing, unreadable, or not parseable JSON: continue      # ignore the layer
    obj = parsed root; if obj is not an object: continue
    b = obj.backlog; if b is not an object: continue

    if b.mcpServer is a string and, trimmed, is non-empty:
        mcpServer = trimmed value
    if b.projectOwner is a string and, trimmed, is non-empty
       and contains no "/", no whitespace, and no "://":
        projectOwner = trimmed value
    if b.projectNumber is a JSON number that is an integer >= 1:
        projectNumber = that value

# every missing file / missing key / parse error / wrong type / invalid value
#   -> leave the prior value in force (ultimately the default)
# never throw, never STOP
```

Each key is evaluated **independently**: an invalid `projectNumber` in the project layer does not
discard that layer's valid `projectOwner`, and does not reset an earlier layer's valid `projectNumber`.
A default applies only when **no** layer supplied a valid value. Strings resolve **trimmed** — a valid
value resolves to its trimmed form, so `" acme "` reaches a consumer as `acme`; validating after
trimming while resolving untrimmed is explicitly non-conformant.

With the enum gone there is **no case-sensitivity question to settle** — the divergence `0041_01` §4.2
had to argue at length against `review.minSeverity` simply does not arise. Server names and logins are
opaque strings compared by nobody.

### 4.1 The completeness verdict

Evaluated **once, on the resolved combination**, never per layer:

> The configuration is **complete** when `projectOwner` and `projectNumber` both resolved. `mcpServer`
> is **never required** (unset is a meaningful value) and **never ignored** (there is no configuration
> under which it does not apply).

**Why per-combination and not per-layer.** Key-by-key precedence legitimately allows a global config to
name the team's board while a project config overrides the number, or a global config to name the
account's MCP server while the project config supplies the board. Requiring a single layer to carry a
complete set would break that.

Its output is a **verdict, not an action**: the three resolved values, `complete: true|false`, and — when
false — the names of the missing required keys.

**Two prohibitions bind it, carried forward from `0041_01` §4.3 with the second one re-pointed:**

1. **It must not throw or STOP.** A backlog setting must never fail an unrelated command that happens to
   resolve config. Forgivingness is unconditional at the resolver.
2. **It must never silently proceed.** `0041_01` phrased this as "never silently downgrades to
   `local-files`"; there is nothing to fall back **to** any more, which simplifies the rule to: an
   incomplete or unactionable configuration must produce a **non-silent refusal** — never a
   warn-and-continue, never a partial operation, never a substituted server, and never a write to the
   local `openspec/backlog.json` file in place of the configured board.

   **The local-file clause is still load-bearing, not vacuous, and this is worth saying.** `0042_04`
   removes the local store; until it lands, `openspec/backlog.json` still exists on disk and is still
   the store every current `/ptp:backlog*` command reads. A fallback is therefore *available* during
   the epic's own window, which is exactly when a well-meaning implementer would reach for it. The
   prohibition is stated in the concrete form (**must not read, create, or write
   `openspec/backlog.json` in place of the configured board**) as well as the general one.

Because a resolver that never STOPs cannot itself refuse, the **refusal is a consumer's obligation** —
made normative here precisely so no consumer slice invents the fallback later. This slice has no
consumers, so it binds `0042_03` and `0042_04`.

### 4.2 Cross-layer half-configuration — accepted, documented, not enforced

A project layer that sets only `projectNumber` inherits the global layer's `projectOwner` and may
resolve `complete: true` while pointing at the **wrong** board. Documented as a consequence of
key-by-key precedence and deliberately **not** enforced: introducing whole-block precedence for one key
group would diverge from how every other ptp parameter resolves, and the divergence would be invisible
at the point of use.

### 4.3 Where the resolver lives — the new transport skill, not `ptp-backlog`

`0041_01` put its resolver in `skills/ptp-backlog/SKILL.md`. **Not carried forward.** Three reasons:

1. **Contention.** `0042_03` and `0042_04` rewrite `skills/ptp-backlog/SKILL.md`'s file contract
   wholesale — they are replacing the store it describes. Putting this slice's foundation inside a file
   two siblings are gutting invites conflict, and `0041_03` §9 declined to touch that same file for the
   same reason.
2. **Inertness is easier to *prove* when nothing existing is touched.** This slice's success criteria
   are grep- and diff-checkable; a file surface of *one new skill plus config/docs* makes "no behavior
   moved" a trivially verifiable claim.
3. **A skill owning its own config resolution is ptp's dominant pattern**, not an exception:
   `ptp-review-loop` owns the `review.*` resolvers and the loop that consumes them; `ptp-codex-mode`
   owns `codex.*` resolution and the gate; `ptp-telemetry` owns `telemetry.*` resolution and the store;
   `ptp-parallel-fanout` owns `parallel.*`. `ptp-config` is the **writer**; the consuming skill is the
   **reader**. The resolver's output feeds directly into the preflight's input, so one skill owning
   *"which board, through which server, and can I reach it"* is coherent rather than a grab-bag.

**Skill name: `ptp-github-projects-mcp`; capability name: `github-projects-mcp`** — kept from `0041_03`
deliberately, even though the skill now owns configuration too, because `0042_03` and `0042_04` are
being planned **concurrently** against the same superseded documents and will reference that name. Name
stability across a three-way concurrent plan is worth more than a marginally more accurate noun.

---

## 5. The transport contract (carried forward, re-counted)

### 5.1 Namespace derivation

```
sanitize(name)  = name with every character outside [A-Za-z0-9_-] replaced by "_"
                  (hyphens preserved, case preserved, nothing else altered)
namespace(name) = "mcp__" + sanitize(name) + "__"
fullName(bare)  = namespace(serverName) + bare
```

**Empirically grounded, not documented.** `0041_03`'s evidence table is confirmed and extended by this
authoring session's own live tool inventory:

| Configured server name | Observed tool prefix |
|---|---|
| `github` | `mcp__github__` |
| `mcp-github-almogmaayan` | `mcp__mcp-github-almogmaayan__` |
| `mcp-github-git37` | `mcp__mcp-github-git37__` |
| `gtm-mcp-server` | `mcp__gtm-mcp-server__` |
| `npm-registry` | `mcp__npm-registry__` |
| `plugin:playwright:playwright` | `mcp__plugin_playwright_playwright__` |
| `plugin:prd:go` | `mcp__plugin_prd_go__` |
| `plugin:atlassian:atlassian` | `mcp__plugin_atlassian_atlassian__` |
| `claude.ai Facebook Ads` | `mcp__claude_ai_Facebook_Ads__` |
| `claude.ai Google Calendar` | `mcp__claude_ai_Google_Calendar__` |

Hyphens and case survive; `:`, `.`, and space each become `_`. The rule is stated as **a rule ptp
applies**, never as a documented Claude Code guarantee — which is why **tool presence, not derivation,
is the authority** (§5.3).

**Server name resolution** — one table row per possibility, and there are only two:

| Resolved `backlog.mcpServer` | Server name | Source |
|---|---|---|
| unset | the fixed official GitHub-plugin MCP server | a **constant of this contract**, held in exactly one place |
| set | the configured value | `backlog.mcpServer` |

**No fuzzy matching, ever.** The derived namespace is probed and nothing else. The contract must not
scan for `*project*` tools, must not consider similarly-named servers, and must not adopt a server the
user did not name. This session has **three** plausible GitHub servers live at once (`github`,
`mcp-github-almogmaayan`, `mcp-github-git37`); the cost of guessing wrong is a write to the wrong
organization's board, so guessing is prohibited exactly where it is most tempting.

**Literal-namespace containment.** No consumer composes an `mcp__…` literal of its own; callers take
`namespace` from the preflight record and compose `namespace + bare`. The official server's literal
prefix therefore appears in **exactly one file** in the repository — a grep-checkable invariant that
binds documentation too: `README.md` may describe the derivation and name the server without spelling
an `mcp__…__` literal.

### 5.2 The required tool set — eight tools, two tiers

| Tier | Bare name | Why a backlog needs it |
|---|---|---|
| read | `list_projects` | resolve the configured board among the owner's projects |
| read | `get_project` | confirm the board and read its metadata |
| read | `list_project_fields` | map an entry's status onto the board's single-select field options |
| read | `list_project_items` | enumerate entries — the backlog's rows |
| read | `get_project_item` | re-read one entry, which the never-a-blind-write rule requires |
| write | `add_project_item` | create an entry |
| write | `update_project_item` | field and status writes |
| write | `delete_project_item` | remove an entry |

**Closed set. Verbatim spellings. No alias table, no fuzzy suffix matching, no "or equivalent."** This
is the discipline `ptp-backlog` already applies to its nine problem codes: a vocabulary every consumer
copies is a vocabulary that drifts, and a preflight that accepts near-matches passes a server it cannot
drive. If upstream tool names differ, **this table is the single place corrected**.

**Two tiers, because the two tiers are the two dependent slices.** The read tier gates `0042_03`; the
read tier **plus** the write tier gates `0042_04`. "Can read but cannot write" is the single most
actionable thing a user can be told, and collapsing it into "broken" throws away a free repair hint.

### 5.3 The preflight

```
PREFLIGHT(resolved config):
  1. serverName = resolved backlog.mcpServer, or the official-server constant when unset
  2. namespace  = "mcp__" + sanitize(serverName) + "__"        # a CANDIDATE, not an authority
  3. probe the eight fullName(bare) values in ONE call, requesting AT LEAST as many
     results as names probed (>= 8)                            # anti-truncation
     present = the bare names established as CALLABLE in this session
     missing = the eight minus present
  4. if present is empty:
         cause = LOOKUP_CAUSE      if the lookup never resolved (errored / uninterpretable
                                   after one retry, loaded-inventory route established nothing)
               = corroborated      otherwise
         return unavailable
     if any READ-tier name is missing:  return unavailable  (PARTIAL_CAUSE)
     if any WRITE-tier name is missing: return read-only    (WRITE_CAUSE)
     return ready
```

Everything load-bearing here is carried forward from `0041_03` §4 and is **unchanged by the re-scope**,
because none of it depended on `local-files`:

- **Tool presence is the authority; connectivity is not.** Both halves were measured. A connectivity
  listing **under-reports** (it can omit a server whose tools are plainly advertised in the same
  session), and **"connected" does not mean "usable"** — this session's `mcp-github-almogmaayan` and
  `mcp-github-git37` are both connected and expose **zero** Projects tools. A connectivity-first
  preflight would both refuse working configurations and pass unusable ones.
- **"Present" means callable, and the probe is a mechanism rather than the definition.** A required tool
  is present when established callable **either** by the lookup returning its schema **or** by its
  appearance in the session's visible inventory **as a loaded, directly callable tool**. A **deferred
  name-only** listing satisfies neither — a name proves a server advertises a tool, never that it can be
  invoked — and counting one would manufacture a false `ready`.
- **A result-count limit is not absence.** Every lookup — the initial probe *and every re-request* —
  selects by exact full name and requests at least as many results as names in **that** call. A
  shortfall is resolved first by re-requesting the outstanding names under the same floor, then by the
  loaded inventory, before any name is counted missing.
- **The fail-safe closes toward `unavailable`, never toward `ready`.** A false `unavailable` costs one
  fix and is self-diagnosing (the STOP prints the derived namespace and the exact missing names); a
  false `ready` sends `0042_03` / `0042_04` at a transport that is not there.
- **Cause precedence.** When `present` is empty, *why* it is empty decides the cause: a lookup that
  **never resolved** reports the fixed `LOOKUP_CAUSE` and **no corroboration runs** (a server-shaped
  cause would be false — nothing was ever successfully asked); only a lookup that **did** resolve and
  returned none of the eight gets a corroborated, server-shaped cause. Corroboration is **message-only,
  best-effort, never verdict-changing**, and is **skipped** where the caller cannot establish the lookup
  as non-mutating, degrading the cause line rather than the verdict.
- **Partial-presence causes are fixed strings, not probe results,** so neither can fail:
  `PARTIAL_CAUSE` (some Projects tools but not the required read set) and `WRITE_CAUSE` (read tools but
  no write tools — token likely lacks project scope, or the server is read-only). Corroboration does
  **not** apply to either, because "is the server there at all?" is already answered yes.
- **Once per invocation, in memory, never persisted.** Memoized on the resolved server name. Never
  written to a cache file and never into any store: a stored `ready` outlives the MCP configuration that
  justified it. It is **not a liveness monitor** (a server dying mid-run surfaces through the failing
  call's own error path) and **not an authorization guarantee** (a visible `add_project_item` says
  nothing about the token's `project` scope).

**Live evidence for the preflight's necessity, not a defect to fix here:** the three GitHub MCP servers
connected in this authoring session — `github`, `mcp-github-almogmaayan`, `mcp-github-git37` — expose
only read-oriented repository/issue/PR tools. **None currently exposes a Projects v2 tool.** Every one
of them would return `unavailable` today. That is precisely why the transport is gated rather than
assumed.

### 5.4 The record

```jsonc
{
  "serverName": "mcp-github-almogmaayan",       // never null
  "namespace":  "mcp__mcp-github-almogmaayan__",// never null
  "verdict":    "ready" | "read-only" | "unavailable",
  "present":    ["list_projects", "…"],         // bare names, always an array
  "missing":    ["add_project_item", "…"],      // bare names in §5.2 order, always an array
  "cause":      "…"                             // null only when verdict is "ready"
}
```

Every field has a defined value under every verdict. `present` and `missing` are **always arrays, never
null**, so a consumer iterates them without a nullity check.

| Verdict | `present` | `missing` | `cause` |
|---|---|---|---|
| `ready` | all eight | `[]` | `null` |
| `read-only` | all five read + any writes found | the missing write tools | non-null (fixed `WRITE_CAUSE`) |
| `unavailable` | the resolved subset (possibly empty) | the rest, §5.2 order | non-null (`LOOKUP_CAUSE`, corroborated, or `PARTIAL_CAUSE`) |

### 5.5 The STOP message

A failed preflight is a **non-silent STOP** — never a warning-and-continue, never a fallback. Its shape
is fixed so it can be reviewed and grepped; the label column is verbatim and **invariant**: `server:`,
`namespace:`, `required:`, `found:`, `missing:`, `likely cause:`, `repair:`, followed by an unlabeled
trailing prohibition line.

```
GitHub Projects backlog preflight FAILED — no backlog operation ran.
  server:        mcp-github-almogmaayan   (backlog.mcpServer)
  namespace:     mcp__mcp-github-almogmaayan__
  required:      8 Projects tools (5 read, 3 write)
  found:         0
  missing:       list_projects, get_project, list_project_fields, list_project_items,
                 get_project_item, add_project_item, update_project_item, delete_project_item
  likely cause:  server is connected but exposes no Projects tools (its projects toolset is
                 likely disabled, or the token lacks project scope)
  repair:        /ptp:config → backlog.mcpServer, or enable the server's projects toolset.
ptp does NOT silently proceed. No backlog operation ran and no local backlog file was
read, created, or written.
```

**Seven labels instead of eight**, because `system:` is gone with the key. `missing:` always carries the
**bare names**, never a count. `server:` carries its source — the key that supplied it, or, when the
key is unset, that the name is this contract's fixed constant (a configuration key must not be named as
the source where none supplied the value).

**The conditional-repair table survives the re-scope**, keyed on what the preflight established:

| Situation | `repair:` renders |
|---|---|
| the **lookup itself never resolved** (`LOOKUP_CAUSE`) — **overrides every row below** | re-run; if it still does not resolve, the fault is the lookup mechanism rather than your configuration. Names **no** configuration key and asserts nothing about the server |
| `backlog.mcpServer` **set**, anything else | `/ptp:config → backlog.mcpServer`, or enable the server's projects toolset — the user named the server, so pointing at the key is always correct |
| **unset** (official server), the constant **is** resolvable, exposes **no** Projects tools | enable the server's projects toolset (likely disabled, or the token lacks project scope). No configuration change reaches this failure, so `/ptp:config` is deliberately absent |
| **unset**, the constant is resolvable, exposes **part** of the set | enable the missing part of the toolset, or grant the token project scope for writes. `/ptp:config` deliberately absent, same reason |
| **unset**, the constant is **not** resolvable | the official server is not resolvable; `/ptp:config → backlog.mcpServer` names any other GitHub server you have. Phrased as a route the user **may** take, never asserting that another server exists — this contract performs no discovery |

**Scope of the STOP.** `unavailable` stops **every** operation reaching the store, read or write.
`read-only` stops **writers only** — the tier gating reads fully resolved, which is the entire point of
reporting it distinctly. A verdict never stops an operation whose required tier fully resolved.

**Why never-proceed is an absolute.** A silent fallback writes a local backlog while the user believes
their board is the record. They then plan against a board missing everything ptp recorded — data loss by
divergence, discovered late, with two half-backlogs and no merge story. A hard STOP costs one config
fix. The asymmetry is not close, so the rule takes no exceptions and no `--force`.

---

## 6. Scope, non-goals, and cross-slice obligations

**In scope:** the three `backlog.*` keys; their `/ptp:config` editor surface across **every**
enumeration site; the layered forgiving resolver and its completeness verdict; the new
`ptp-github-projects-mcp` skill carrying the namespace rule, the eight-tool set, the preflight, the
record, and the STOP shape; the `config` MODIFIED spec delta plus a new `github-projects-mcp` capability;
README documentation.

**Out of scope (deliberately inert):** no store read, no store write, no rendering change, no command
behavior change. **No `commands/backlog*.md` file is touched** — `0041_03` added refusal preambles to
five of them; this slice does not, because that is command behavior and it belongs to the slices that
wire the paths.

**Cross-slice obligations recorded for the consumers:**

| → | Obligation |
|---|---|
| `0042_03` (read path) | Owns the **board-identity gate**: refusing when the completeness verdict is `complete: false`. It must **not** be folded into the preflight's verdict set (§3), which would make the transport contract own keys it never reads |
| `0042_03`, `0042_04` | Bound by the **never-silently-proceed** absolute (§4.1) and by the **literal-namespace containment** rule (§5.1) — take `namespace` from the record, never compose an `mcp__…` literal |
| `0042_04` (write path and wiring) | Removes the local store. Until it lands, `openspec/backlog.json` still exists, which is why the prohibition names it concretely |

**Independent of `0042_01`** (drop dependency graph): disjoint file surfaces, no shared requirement.

---

## 7. Assumptions

Recorded because AUTONOMOUS MODE asked no questions. Each is stated with what would falsify it.

- **A1 — The official GitHub-plugin MCP server has one statically-known name, held as a constant of
  this contract.** Carried forward from `0041_03` A1. Falsified if the plugin ships several servers or
  renames per install; the correction is one value in one file, which is why it is isolated there.
- **A2 — Unset `backlog.mcpServer` is a better spelling of "the official server" than an enum value**
  (§2). Falsified if users frequently switch back and forth between the official and a custom server, in
  which case the inability to un-set through the editor becomes a recurring irritation rather than a
  one-line caveat. The epic's stated user runs several per-account Docker MCP servers and is squarely in
  the "set it once" case.
- **A3 — The eight bare tool names are the correct spellings for GitHub's Projects v2 MCP tools.**
  Deliberately **unverified**: no server in this session exposes any Projects tool, so the set could not
  be confirmed empirically. This is exactly why the set is a single closed table — if the real spellings
  differ, the correction is one edit in one file, reviewed once, rather than a hunt through consumers.
- **A4 — Five read tools and three write tools are sufficient for the operations `0042_03` / `0042_04`
  need.** Falsified if a consumer needs, say, single-select option mutation as a distinct tool; the
  remedy is the same one table.
- **A5 — `/ptp:config` will not gain an un-set/remove-key affordance in this slice.** Adding one would
  change the editor's kind model for every parameter and is out of scope; the caveat sentence in the
  `backlog.mcpServer` subsection is the mitigation.
- **A6 — Keeping the skill/capability name `ptp-github-projects-mcp` maximizes agreement with the two
  siblings being planned concurrently**, which read the same superseded documents. Falsified only if a
  sibling picks a different name anyway, in which case one of the three is renamed at review time — a
  cheap, mechanical fix.
- **A7 — ptp has no test framework**, so every task is verified by `grep`, `diff`, and
  `openspec validate --strict`. Confirmed by inspection: the repository is prose plus a few workflow
  scripts.

---

## 8. Verification strategy

Every artifact is a Markdown contract, so each task's check is a `grep` or `diff` assertion. The
load-bearing checks are the **negative** ones:

- **No consumer exists.** Outside the edited files and this change folder, `backlog.mcpServer`,
  `backlog.projectOwner`, and `backlog.projectNumber` appear nowhere — in particular nowhere in
  `commands/backlog*.md`, `skills/ptp-backlog*/`, `agents/`, or `workflows/`.
- **No `mcp__` literal outside the new skill** (README included).
- **No `local-files`, no `backlog.system`, no store-abstraction, backend-registry, or capability-flag
  vocabulary anywhere in the change** — the superseded design's dead concepts must not leak back in.
- **No GitHub read or write path implemented**, and no `commands/backlog*.md` file modified.
- **Every `/ptp:config` enumeration says fifteen and lists the same set** — a spec violation if not.
- `npx -y openspec validate 0042_02_github-projects-config-preflight --strict` passes.
