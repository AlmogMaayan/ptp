# Design — 0042_02_github-projects-config-preflight

Architectural drill-down for the `backlog.*` config schema and the GitHub-Projects MCP transport
contract: the key set and its shape, the two validation surfaces and where each rule is placed, the
layered resolver and its completeness verdict, the namespace derivation rule, the required tool set, the
capability preflight and its record, the STOP message, and the spec-capability placement.

---

## 1. What this slice is

A **configuration schema plus a transport contract, with zero consumers.** It defines the vocabulary
`0042_03` and `0042_04` are written against and deliberately changes no behavior. The precedents are
`0040_01_review-min-severity-config` (registry entry + resolver + docs, consumed by nothing until
`0040_02`) and `0034_01_parallel-fanout-contract` ("deliberately inert; the sole user-visible difference
is extra parameters in `/ptp:config`'s menu").

Tech stack: **Markdown contract files only.** ptp's config schema is prose — a registry literal inside
`skills/ptp-config/SKILL.md` and a resolver written as pseudocode inside the consuming skill. There is no
config parser to modify, no code, and no test framework. Every task is verified by `grep`, `diff`, and
`openspec validate --strict`.

### 1.1 Relationship to the superseded six-slice attempt

`openspec/superseded/0041_*` planned and fully reviewed a **dual-backend** design in which the backlog
could live either in the local file or on a board. The epic was then re-scoped: GitHub Projects is the
**only** store, local-files support is removed entirely, and there is no abstraction layer, no backend
registry, and no capability flags. Two of the six slices merge into this one.

| Carried forward | Shrunk or dropped |
|---|---|
| Key shape and two-level `backlog` parent | The `backlog.system` key and its `local-files` value — **the key is gone entirely** (§2) |
| Board identity as owner-login + project-number rather than a URL | — |
| Strict-editor / forgiving-reader asymmetry | — |
| Layered per-key resolver, once-on-the-combination completeness verdict | The completeness table shrinks from three rows to one invariant (§4.3) |
| The no-silent-downgrade prohibition | Becomes **never silently proceeds** — there is nothing to fall back *to* (§4.4) |
| Namespace derivation rule; eight-tool two-tier set; preflight algorithm; record; STOP shape; literal-namespace containment; tool-presence-is-the-authority | The five-verdict set becomes **three** (§6.2); the "value not produced" rendering rule is dropped as unreachable (§7.2) |

**Dead and not carried forward in any form:** store abstraction, backend registry, capability flags
(`dependencyTracking`, `atomic`), resolution seams, dual-backend scoping, and every cross-slice
obligation that referenced them.

---

## 2. The server-choice shape — one optional key, not an enum

### 2.1 The decision

`backlog.system` **does not exist** in this design. The only choice the configuration exposes is *which
MCP server reaches Projects*, and it is expressed as a **single optional key**:

| `backlog.mcpServer` | Meaning |
|---|---|
| **unset** *(default)* | the fixed, statically-known official GitHub-plugin MCP server |
| set | the server the user named (they run several per-account servers in Docker under different GitHub tokens, e.g. `mcp-github-almogmaayan`, `mcp-github-git37`) |

### 2.2 Why not the enum

Under the superseded design the enum earned its keep: it chose between a *local file* and *a remote
board* — a genuine kind-of-store decision. With `local-files` deleted, a two-value enum's only remaining
job is to state **whether a sibling key is meaningful**, and it does so by making **two incoherent states
representable**:

| Incoherent state the enum admits | Machinery required to specify it |
|---|---|
| `custom-github-projects` + `mcpServer` unset | an entire `misconfigured` verdict; a short-circuit branch in the preflight; a nullable `serverName`; a nullable `namespace`; and a "value not produced" rendering rule covering four STOP-message labels |
| `global-github-projects` + `mcpServer` set | a set-but-ignored reporting rule, plus a stale server name left in the file |

Choosing the single key **deletes** that machinery rather than specifying it. That is the decisive
argument — *make illegal states unrepresentable* — and it is worth more than the enum's explicitness,
because the explicitness buys nothing a one-line prompt cannot say.

Two secondary points: the enum costs an extra key for **both** real configurations, and its value names
would still read `…-github-projects` when everything is now GitHub Projects — redundant vocabulary that
reads as a leftover, because it is one.

### 2.3 The one real cost, and why a caveat answers it

Under the enum, reverting from a custom server to the official one is `system = global-github-projects`,
one editor step. Under the single key it means **deleting the key by hand**, because `/ptp:config` writes
values and never removes them.

This is **pre-existing and uniform**, not introduced here: `codex.model` and `codex.reasoningEffort` are
both optional, both default to unset, and neither can be cleared through the editor today. The slice
therefore inherits a limitation rather than creating a class of one. The mitigation is honesty at the
point of use — the `backlog.mcpServer` value-selection subsection states that unset means the official
server and that returning to it means deleting the key by hand. One sentence, against a design that
would otherwise carry a verdict, a branch, two nullable fields, and a rendering rule forever.

### 2.4 Reversing a reviewed decision, on the record

`0041_01`'s Alternative 2 rejected "unset `mcpServer` means the global server" because it "makes the
*presence* of one key silently change the meaning of another". That objection was **sound in a
three-value world**, where a set `mcpServer` under `local-files` was a third, genuinely meaningless
combination the config could not report on coherently. With two possibilities and a 1:1 mapping onto
them, there is no third state for presence to be ambiguous about, and the objection loses its subject.
Recording the reversal explicitly — rather than quietly contradicting a reviewed document — is the point
of this subsection.

---

## 3. Config schema shape

### 3.1 JSON

```jsonc
{
  "backlog": {
    "mcpServer": "mcp-github-almogmaayan",   // optional; unset = the official GitHub-plugin server
    "projectOwner": "acme",
    "projectNumber": 7
  }
}
```

A **single new two-level parent**, `backlog`, matching every existing parameter's depth. No key nests
three levels: the registry's `jsonPath` model, the one-shape-validation-rule-per-parent convention, and
the one-parent-creation-clause-per-parent convention are all two-level, and a three-level path would be
a new shape for the editor to support for no gain.

### 3.2 The three keys

| # | Key | `jsonPath` | Kind | Default | Meaning |
|---|---|---|---|---|---|
| 13 | `backlog.mcpServer` | `["backlog","mcpServer"]` | `string` | **unset** = the fixed official GitHub-plugin MCP server | Which MCP server reaches Projects |
| 14 | `backlog.projectOwner` | `["backlog","projectOwner"]` | `string` | unset | GitHub org or user **login** owning the board |
| 15 | `backlog.projectNumber` | `["backlog","projectNumber"]` | `integer` | unset | The board's project number |

**Board identity is `projectOwner` + `projectNumber`, not a URL.** Carried forward from `0041_01`, and
its reasoning survives the re-scope untouched. These are the two values the GitHub Projects v2 API and
`gh project` actually take (`--owner`, `<number>`); they reuse two registry kinds that already exist with
their validation patterned; and they keep the config a *data* problem rather than a *parsing* problem. A
single `projectUrl` would force a URL grammar into the strict editor **and again** into the forgiving
reader (scheme, host, `/orgs|users/<login>/projects/<n>`, and the trailing `/views/N` GitHub appends when
you copy the address), and would leave both consumer slices re-deriving owner and number from the string.
A bare `--owner` login resolves for organizations and user accounts alike, so no `ownerType` key is
needed.

**Why board identity lands in this slice at all.** A Projects-backed backlog cannot address anything
without knowing *which* board — `openspec/backlog.json` is self-locating, a board is not — so the keys
must exist before the read path (`0042_03`) or the write path (`0042_04`). Adding them there would
re-touch all eight `ptp-config` enumeration sites and force a **second** MODIFIED delta on the same
`config` requirement. Pulling them forward keeps every config edit for epic `0042` inside this one slice,
which is the reason a foundation slice exists.

---

## 4. The reader — resolver, completeness, prohibitions

### 4.1 Where it lives, and why not `ptp-backlog`

The resolver lives in the **new** `skills/ptp-github-projects-mcp/SKILL.md`, not in
`skills/ptp-backlog/SKILL.md` where the superseded `0041_01` put it. Three reasons:

1. **Contention.** `0042_03` and `0042_04` rewrite `skills/ptp-backlog/SKILL.md`'s file contract
   wholesale — they replace the store it describes. Putting this slice's foundation inside a file two
   siblings are gutting invites conflict; `0041_03` declined to touch that same file for exactly this
   reason.
2. **Provable inertness.** This slice's success criteria are grep- and diff-checkable. A file surface of
   *one new skill plus config and docs* makes "no behavior moved" verifiable by `git status` alone.
3. **It is ptp's dominant pattern.** `ptp-review-loop` owns the `review.*` resolvers **and** the loop that
   consumes them; `ptp-codex-mode` owns `codex.*` resolution **and** the reviewer gate; `ptp-telemetry`
   owns `telemetry.*` resolution **and** the store; `ptp-parallel-fanout` owns `parallel.*`.
   `ptp-config` is the **writer**; the consuming skill is the **reader**. A skill owning *"which board,
   through which server, and can I reach it"* is coherent, and the resolver's output feeds directly into
   the preflight's input.

**Name.** Skill `ptp-github-projects-mcp`, capability `github-projects-mcp` — kept from `0041_03`
deliberately, even though the skill now owns configuration too, because `0042_03` and `0042_04` are being
planned **concurrently** against the same superseded documents and will reference that name. Name
stability across a three-way concurrent plan is worth more than a marginally more accurate noun; a
rename at review time is mechanical if a sibling disagrees.

### 4.2 Per-key layered resolution

Global first, then project overriding **key-by-key** — the identical two files and precedence used for
`codex.mode`, `review.*`, `telemetry.*`, `roles.main`, and `parallel.*`:

```
mcpServer     = unset            # unset means the fixed official GitHub-plugin MCP server
projectOwner  = unset
projectNumber = unset

for path in [ ~/.claude/ptp/config.json,            # global first
              <repo>/.claude/ptp/config.json ]:     # then project (overrides)
    if file missing, unreadable, or not parseable JSON: continue      # ignore the layer
    obj = parsed root; if obj is not an object: continue
    b = obj.backlog; if b is not an object: continue

    if b.mcpServer is a string:
        t = trim(b.mcpServer)
        if t is non-empty:
            mcpServer = t
    if b.projectOwner is a string:
        t = trim(b.projectOwner)                        # trim FIRST, then test t
        if t is non-empty
           and t contains no "/", no whitespace, and no "://":
            projectOwner = t
    if b.projectNumber is a JSON number that is an integer >= 1:
        projectNumber = that value

# every missing file / missing key / parse error / wrong type / invalid value
#   -> leave the prior value in force (ultimately the default)
# never throw, never STOP
```

Five properties, each separately load-bearing:

- **Per-key independence.** An invalid `projectNumber` in the project layer does not discard that layer's
  valid `projectOwner`, and does not reset an earlier layer's valid `projectNumber`.
- **Default applies last.** A key's default applies only when **no** layer supplied a valid value.
- **Trimming applies to the resolved value, not only to the validity test.** A valid string resolves to
  its **trimmed** form, so a hand-edited `" acme "` reaches a consumer as `acme`. Validating after
  trimming while resolving untrimmed is explicitly non-conformant.
- **Every `projectOwner` test runs on the trimmed value, which is why the pseudocode binds `t` before
  testing it.** The whitespace ban is therefore a ban on **internal** whitespace only — surrounding
  whitespace is stripped before the test and is never grounds to ignore the layer. Testing the raw
  string instead would reject `" acme "`, which the spec delta's trimming scenario requires to resolve
  to `acme`; that reading is explicitly non-conformant.
- **Never throws, never STOPs.** A configuration typo must not fail an unrelated command.

**One thing this design does *not* have to decide, because the enum is gone:** a case-sensitivity policy.
`0041_01` §4.2 had to argue at length why `backlog.system` should be case-**sensitive** while
`review.minSeverity` is case-insensitive, and why one trims and the other does not. With no enum key, all
three values are opaque strings or numbers, and the question does not arise. That is a real simplification
purchased by §2's decision, not a coincidence.

### 4.3 The completeness verdict

Evaluated **once, on the resolved combination** — never per layer:

> The configuration is **complete** when `projectOwner` and `projectNumber` both resolved. `mcpServer` is
> **never required** — unset is a meaningful, valid value — and **never ignored** — there is no
> configuration under which it does not apply.

`0041_01`'s three-row required/ignored table collapses to that one invariant, because the two axes it
varied over (`local-files` vs GitHub, global vs custom server) no longer vary.

Output is a **verdict, not an action**: the three resolved values, `complete: true|false`, and — when
`false` — the names of the missing required keys.

**One asymmetry the forgiving reader cannot swallow: a `mcpServer` that was *set but invalid*.** For
every other key, ignoring an invalid layer and falling back is harmless — a default severity or a
default concurrency is a safe value. For `mcpServer` it is not: falling back means resolving to **the
official server** when the user named a *different* one, which is precisely the **"never a substituted
server"** the §4.4 prohibition forbids, and the divergence lands on a *different GitHub account's
board*. `unset` and `set-but-invalid` must therefore not collapse into the same result. The resolver
stays forgiving — it still never throws and never STOPs — but it **records the distinction**:

- If no layer supplied a `mcpServer` key at all, the value is genuinely **unset** and the official-server
  constant applies. This is the ordinary, intended case.
- If some layer supplied a `mcpServer` key whose value was invalid (`""`, `3`, `true`, `null`, a
  whitespace-only string) **and no layer supplied a valid one**, the resolved value is still unset, but
  the verdict additionally carries `mcpServerInvalid: true`. The configuration is reported **not
  actionable** on that ground alone, even when `projectOwner` and `projectNumber` both resolved, and the
  never-silently-proceed prohibition binds the consumer to refuse and name the key — never to proceed
  against the official server.
- A valid value in **any** layer clears the flag: a later invalid layer is ignored for that key exactly
  as the per-key rule says, because a valid value was in fact supplied.

The verdict shape is therefore
`{ mcpServer, projectOwner, projectNumber, complete, missing[], mcpServerInvalid }`. This costs one
boolean and closes the one hole where the forgiving posture and the never-substitute absolute would
otherwise contradict each other. Only a hand edit can reach it — the STRICT editor cannot write any of
those values — which is exactly the class of input §4.2's tolerance exists to survive, not to silently
reinterpret.

**Why per-combination and not per-layer.** Key-by-key precedence legitimately allows the board identity
to come from one layer while another supplies the server, or a global config to name the board while a
project config overrides the number. Requiring a single layer to carry a complete set would break that.

### 4.4 The two prohibitions

1. **It must not throw or STOP.** A backlog setting must never fail an unrelated command that happens to
   resolve config. Resolution is forgiving, full stop.

2. **It must never silently proceed.** `0041_01` phrased this as *never silently downgrades to
   `local-files`*. There is nothing to fall back **to** any more, which simplifies the rule rather than
   weakening it: an incomplete or unactionable configuration must produce a **non-silent refusal** —
   never a warn-and-continue, never a partial operation, never a substituted server, and **never a read,
   creation, or write of `openspec/backlog.json` in place of the configured board**.

   **"Never a substituted server" has two distinct teeth, and both bind.** The obvious one is the
   preflight's: never adopt a similarly-named server the user did not name (§6.1). The second, easy to
   miss because it hides inside the forgiving reader, is resolution's: never let a *set but invalid*
   `mcpServer` fall through to the official-server default, which would substitute a server just as
   surely — and just as silently — as fuzzy matching would. §4.3's `mcpServerInvalid` flag is what makes
   that branch refusable instead of invisible.

   **The local-file clause is load-bearing, not vacuous, and must be stated concretely.** `0042_04`
   removes the local store; until it lands, `openspec/backlog.json` still exists on disk and is still
   what every current `/ptp:backlog*` command reads. A fallback is therefore *available* during exactly
   the window in which a well-meaning implementer would reach for it. Stating only the abstract
   "never silently proceeds" would leave the concrete temptation unaddressed.

   **Why the failure mode is worth an absolute.** A silent fallback records a backlog locally while the
   user believes their board is the record. They then plan against a board missing everything ptp
   recorded — data loss by divergence, discovered late, two half-backlogs and no merge story. A hard STOP
   costs one config fix. The asymmetry is not close, so the rule takes no exceptions and no `--force`.

Because a resolver that never STOPs cannot itself refuse, the **refusal is a consumer's obligation**, and
this slice makes it normative (spec delta, with its own scenario) precisely so no consumer slice invents
the fallback later. This slice has no consumers, so the obligation binds `0042_03` and `0042_04`.

### 4.5 Cross-layer half-configuration — accepted, documented, not enforced

A project layer that sets only `projectNumber` inherits the global layer's `projectOwner`, so it may
resolve `complete: true` while pointing at the **wrong** board. Documented as a consequence of key-by-key
precedence and deliberately **not** enforced: introducing whole-block precedence for one key group would
diverge from how every other ptp parameter resolves, and the divergence would be invisible at the point
of use.

---

## 5. The writer — validation-rule placement

Two surfaces, deliberately asymmetric — the convention every ptp parameter follows:

| | Writer | Reader |
|---|---|---|
| Where | `skills/ptp-config/SKILL.md` + `commands/config.md` | `skills/ptp-github-projects-mcp/SKILL.md` |
| Posture | **STRICT** — invalid input is rejected and re-prompted, never written | **FORGIVING** — an invalid *layer* is ignored; never throws, never STOPs |
| Interactive | yes (`AskUserQuestion`) | no |

The writable set is a **subset** of what the reader accepts (the reader additionally tolerates surrounding
whitespace, which only ever arrives from a hand edit), so the editor can never write a value the resolver
would reject. The two are complementary and must not be aligned: softening the editor would write useless
values; hardening the reader would break its never-STOP contract.

### 5.1 Registry entries

Appended to the `parameters = [...]` array **after** `parallel.maxConcurrency`, keeping the array's
existing grouping by parent:

```
  {
    key:      "backlog.mcpServer",
    label:    "Backlog MCP server",
    jsonPath: ["backlog", "mcpServer"],
    kind:     "string",
    default:  undefined  // unset = the fixed official GitHub-plugin MCP server
  },
  {
    key:      "backlog.projectOwner",
    label:    "Backlog project owner",
    jsonPath: ["backlog", "projectOwner"],
    kind:     "string",
    default:  undefined  // unset
  },
  {
    key:      "backlog.projectNumber",
    label:    "Backlog project number",
    jsonPath: ["backlog", "projectNumber"],
    kind:     "integer",
    default:  undefined  // unset
  }
```

### 5.2 Per-key strict rules

| Key | Accept | Reject and re-prompt |
|---|---|---|
| `backlog.mcpServer` | non-empty after trimming; written as a trimmed JSON string | empty / whitespace-only *(the `codex.model` rule verbatim)* |
| `backlog.projectOwner` | non-empty after trimming, containing no `/`, no internal whitespace, and no `://`; written as a trimmed JSON string | empty / whitespace-only, or any value containing `/`, internal whitespace, or `://` |
| `backlog.projectNumber` | a positive integer `>= 1`, written as a JSON **number** | non-numeric, non-integer (`7.5`), string-typed (`"7"`), zero, negative *(the `review.maxIterations` rule verbatim)* |

`projectOwner`'s three extra bans exist to catch the **one realistic mistake** — pasting the board URL
into the owner field — and nothing more. No GitHub-login charset gate is imposed, because a charset guess
could reject a legitimate login. `projectNumber` gets **no upper bound**: project numbers are unbounded
per owner, so a range like `telemetry.port`'s `1..65535` would be invented, not derived.

**What the `backlog.mcpServer` prompt must say**, because the key's default carries meaning:

1. leaving it **unset means the fixed official GitHub-plugin MCP server**;
2. setting it names your own server (e.g. a per-account Docker MCP server);
3. **returning to the official server means deleting the key by hand** — the editor writes values and
   never removes them, the same limitation `codex.model` and `codex.reasoningEffort` already carry.

### 5.3 The eight enumeration sites

`openspec/specs/config/spec.md`'s *Interactive config editor command* requirement makes it a **spec
violation** for these to disagree. All three keys must appear in every one:

| # | Site in `skills/ptp-config/SKILL.md` | Edit |
|---|---|---|
| 1 | `parameters = [...]` array | three entries appended (§5.1) |
| 2 | Parameter-menu count sentence | "twelve entries" → **"fifteen entries"** |
| 3 | Step 2 numbered selection menu | three labels appended as 13–15 |
| 4 | Step 3 parent-shape validation list | **one** new bullet covering all three keys |
| 5 | Step 4 per-kind value-selection subsections | one new `string` subsection covering `mcpServer` + `projectOwner`; `projectNumber` added to the existing `integer` subsection's heading and bounds prose |
| 6 | Step 5 safe-merge-write parent-creation clause | **one** new clause covering all three keys |
| 7 | Error-handling table | rows: wrong-shape `backlog` parent; absent `backlog` parent; empty `mcpServer`; invalid `projectOwner`; invalid `projectNumber` |
| 8 | Hard rules | one rule per key (three) |

Plus `commands/config.md`: frontmatter `description:` list, body parenthetical list + "twelve in all" →
**"fifteen in all"**, and hard rules.

**Exactly one** shape-validation rule and **exactly one** parent-creation clause are added for the whole
`backlog` parent — the pattern `codex` (3 keys), `review` (2), `telemetry` (4), and `parallel` (2) each
already follow. Three separate copies would be the enumeration drift the config spec forbids.

### 5.4 The one deliberate non-`backlog` edit

`commands/config.md`'s hard-rules list covers **ten** of the twelve current parameters — `codex.model` and
`codex.reasoningEffort` have no rule there, though `skills/ptp-config/SKILL.md` has both. That is a
**pre-existing** violation of the very every-enumeration-agrees requirement this change re-states at
fifteen. Two bullets close it, so the parity assertion this change makes is actually true rather than
nominally restated.

---

## 6. The transport contract

### 6.1 Namespace derivation

```
sanitize(name)  = name with every character outside [A-Za-z0-9_-] replaced by "_"
                  (hyphens preserved, case preserved, nothing else altered)
namespace(name) = "mcp__" + sanitize(name) + "__"
fullName(bare)  = namespace(serverName) + bare
```

**Derived from live evidence, not from documentation.** `0041_03`'s table is confirmed and extended by
this authoring session's own tool inventory:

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
applies**, never as a documented Claude Code guarantee — which is why §6.3 makes **tool presence, not
derivation, the authority**. A wrong derivation therefore surfaces as a loud `unavailable` naming the
exact namespace probed, not as a silent misroute.

**Server-name resolution** — two possibilities, and there is no third:

| `backlog.mcpServer` | Server name | Source |
|---|---|---|
| unset | the fixed official GitHub-plugin MCP server | a **constant of this contract**, held in exactly one place so a rename is a one-line correction |
| set | the configured value | `backlog.mcpServer` |

**The constant must be given a concrete value, and this is that one place.** "Held in exactly one place"
is only a containment property if the place actually holds something: `0042_03` and `0042_04` cannot
derive a namespace for the default case from a description. `skills/ptp-github-projects-mcp/SKILL.md`
therefore records the official GitHub-plugin server's configured name — **`github`**, evidenced by the
`mcp__github__…` tool prefix in row 1 of the table above — as a named constant, marked as *the* line to
correct on an upstream rename. This does **not** reintroduce Alternative 2 from the proposal: that
alternative put the literal into **user-facing configuration** (a `backlog.mcpServer` whose default was
the string `"github"`), so a user who had typed it would break on a rename. Here the name lives in the
contract only, no config file ever contains it, and a rename is one edit that fixes every unset user at
once.

**"Exactly one place" is about the *authoritative definition*, not about the string's every occurrence.**
The bare name `github` is deliberately allowed in exactly three kinds of location: the skill (the one
authoritative constant), the `github-projects-mcp` spec requirement (which must name it or the
requirement is untestable — "record a concrete value" is satisfied by any name), and `README.md`, which
this section already requires to *name the server* while spelling no `mcp__…__` literal. What no
consumer may do is **derive** or **hardcode** the default server for itself instead of taking it from the
contract, and what no file but the skill may contain is the `mcp__` literal. Those are the two
containment rules, and the bare name appearing in a requirement and a doc breaches neither.

**No fuzzy matching, ever.** Only the derived namespace is probed. The contract SHALL NOT scan visible
tools for names containing `project`, SHALL NOT substitute a similarly-named server, and SHALL NOT adopt
a server the user did not name. In this authoring session **three** plausible GitHub servers are live at
once (`github`, `mcp-github-almogmaayan`, `mcp-github-git37`); the cost of guessing wrong is a write to
the wrong organization's board, so guessing is prohibited exactly where it is most tempting.

**Literal-namespace containment.** No consumer composes an `mcp__…` literal of its own: callers obtain
`namespace` from the preflight record (§7) and compose `namespace + bare`. A GitHub-Projects namespace
literal therefore appears in **exactly one** repository file — a grep-checkable invariant, **once two
pre-existing, unrelated occurrences are excluded from the check**: `skills/ptp-prd/SKILL.md` already
contains `mcp__atlas-engine__engine_preflight` (the prd-taskmaster backend-detection probe — a different
MCP server, no relation to GitHub Projects), and the archived `0019_01` change folder that introduced it
does too, as does the concurrently-planned sibling `0042_03`'s own `github-projects-mcp` delta. None is
touched by this slice, so the invariant is scoped to *"this change introduces no second **live** file
spelling a Projects namespace"*, and §10's grep excludes `./openspec/` (every planning artifact) and
`./skills/ptp-prd/SKILL.md` while keeping `README.md` in scope. Asserting
the unscoped form would state something false about the repository and would fail its own verification
step. **It binds documentation too:**
`README.md` describes the derivation and names the server without spelling an `mcp__…__` literal, since
otherwise the README becomes a second place the prefix is written and the grep check fails on the very
change that introduces it.

### 6.2 The required tool set — eight tools, two tiers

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

**Closed set. Verbatim spellings. No alias table, no fuzzy suffix matching, no "or equivalent."** This is
the discipline `ptp-backlog` already applies to its nine problem codes ("reuse the spellings verbatim
rather than inventing per-command names"): a vocabulary every consumer copies is a vocabulary that
drifts, and a preflight that accepts near-matches is a preflight that passes a server it cannot actually
drive. If upstream tool names differ from this table, **this table is the single place corrected** — one
edit, one file, reviewed once.

**Two tiers, because the two tiers are the two dependent slices.** The read tier gates `0042_03`; the
read tier **plus** the write tier gates `0042_04`. "Can read but cannot write" is the single most
actionable distinction a user can be told, and collapsing it into "broken" would throw away the repair
hint ("your token cannot write the board") that costs nothing to emit.

**Honest caveat.** The spellings are carried from the superseded design and are **unverified against a
live server**: no MCP server in the authoring environment exposes any Projects v2 tool. That is precisely
why the set is one closed table with no alias mechanism — a wrong spelling costs one edit rather than a
hunt through consumers. Recorded as assumption A3 in `brainstorm.md` §7.

### 6.3 The preflight algorithm

```
PREFLIGHT(resolved config):
  1. serverName = resolved backlog.mcpServer, or the official-server constant when unset
  2. namespace  = "mcp__" + sanitize(serverName) + "__"        # a CANDIDATE, not an authority
  3. probe the eight fullName(bare) values in ONE call, requesting AT LEAST as many
     results as names probed (>= 8)                            # anti-truncation, §6.5
     present = the bare names established as CALLABLE in this session   # §6.4
     missing = the eight minus present
  4. archiveReachable = established from the resolved list_project_items tool's
     fetched schema — true ONLY on an explicit include-archived affordance;
     false where that tool resolved and its schema exposes none; unknown where
     nothing was established (tool not present, lookup never resolved, or
     presence taken from the loaded inventory with no schema inspected)  # §6.8
  5. every return below carries the full record (§7.1), archiveReachable included:
     if present is empty:
         cause = LOOKUP_CAUSE   if the lookup never resolved (errored / uninterpretable after
                                its one retry, and the loaded-inventory route established nothing)
               = corroborated   otherwise                       # §6.6
         return unavailable
     if any READ-tier name is missing:  return unavailable  (PARTIAL_CAUSE)
     if any WRITE-tier name is missing: return read-only    (WRITE_CAUSE)
     return ready
```

**Why step 4 sits before the verdict branches.** Every branch of step 5 returns, so an establishment
step placed after them would run on no path at all, leaving `archiveReachable` undefined under exactly
the stopping verdicts §7.1 requires it to carry a value under. Ordering it first makes it defined on
**every** path without a single branch having to repeat it. It is an input to **no** branch — it never
changes the verdict (§6.8) — so nothing in step 5 reads it; step 5 only carries it out on the record.

**Three verdicts, and there are no short-circuit branches.** The superseded five-verdict set loses two,
and both of the losses were the **non-probing** verdicts:

| Verdict | Fate | Why |
|---|---|---|
| `not-applicable` | **deleted** | it existed for `local-files`; there is no configuration under which the preflight does not apply |
| `misconfigured` | **deleted** | its **one** reachable condition was "custom system, no server name" (`0041_03` §4.0 established that the forgiving per-key reader made every other candidate unreachable). §2 makes unset a valid, meaningful value, so the condition is unrepresentable |
| `unavailable` | kept | at least one **read-tier** tool not callable, including the zero-tools case |
| `read-only` | kept | all read-tier callable, at least one **write-tier** tool not callable |
| `ready` | kept | all eight callable |

Four consequences follow, and each **deletes** prose rather than adding it: `serverName` and `namespace`
are never null; the "value not produced" rendering rule becomes unreachable and is dropped (§7.2);
`missing` is always a real probe result rather than "all eight, not probed"; and every verdict is a
function of the probe alone — which is exactly the property `0041_03` §4.1 argued for on evidence and
could only *almost* achieve while two verdicts bypassed probing.

**Not folding board identity into the verdict set.** A tempting fourth verdict would report missing
`projectOwner` / `projectNumber`. **Rejected**, keeping `0041_03` §4.3's call for its original reason: the
preflight would then own keys it never reads, and `ready` would start implying *"the backlog configuration
is complete"* instead of *"the eight tools are callable"*. The two questions stay two verdicts from two
owners:

| Verdict | Owner | Question | Shape |
|---|---|---|---|
| **completeness** | the resolver (§4.3) | is the *configuration* actionable? | `{ mcpServer, projectOwner, projectNumber, complete, missing[], mcpServerInvalid }` |
| **capability** | the preflight (§6.3) | is the *transport* callable? | `{ serverName, namespace, verdict, present[], missing[], cause, archiveReachable }` |

> **Cross-slice obligation → `0042_03`.** The board-identity gate — refusing when the completeness verdict
> is `complete: false` — belongs to the slice that resolves the board. It SHALL NOT be folded into this
> preflight's verdict set, which would breach the closed three-verdict set and make the transport
> contract own keys it never reads.

### 6.4 Tool presence is the authority; connectivity is not

The obvious design — ask a connectivity listing whether the server is connected — is **wrong**, and both
halves of the reason were measured:

- **A connectivity listing under-reports.** It can omit a server whose `mcp__…__*` tools are advertised in
  that same session's tool inventory. A connectivity-first preflight would refuse a configuration whose
  server is demonstrably present.
- **"Connected" does not mean "usable".** `mcp-github-almogmaayan` and `mcp-github-git37` are both
  connected in this session while exposing **zero** Projects tools — only `list_*` / `search_*` / `get_*`
  / `issue_read` / `pull_request_read`. A connectivity-first preflight would pass a server that cannot
  serve a backlog.

Hence the verdict is a function of the required tools' **callability** and of nothing else.
"Callability", not "what the probe returned": the probe is a mechanism §6.5 may fall back from, so
phrasing the rule in terms of one mechanism's output would reintroduce, one layer down, the same
refuse-a-working-configuration mistake this section rejects connectivity for.

**Definition.** A required tool is **present** when it is *callable in this session*, established by
**either** (a) its schema being returned by the lookup, **or** (b) its appearance in the visible tool
inventory **as a loaded, directly callable tool**.

| Inventory entry kind | What is known | Counts as present? |
|---|---|---|
| **loaded** — schema available, invocable now | name **and** schema | **YES** — callability, directly observed |
| **deferred** — listed by name only; the listing itself says a direct call fails until the schema is fetched | name only | **NO, not on its own** — a name proves a server advertises a tool, never that it is callable |

**The deferred case is the trap, and is stated explicitly.** A lookup that fails while all eight names sit
in the inventory as **deferred** does **NOT** yield `ready`: nothing was established as callable, and
`0042_03` / `0042_04` would be sent at tools they cannot invoke. Such a session resolves to `unavailable`
with a cause naming the unresolved lookup — self-diagnosing and repairable by re-running. Symmetrically, a
**successful** fetch of a formerly deferred name **is** route (a) and does count: deferred is a starting
state, not a disqualification.

### 6.5 Anti-truncation, probe failure, and the fail-safe direction

- **A result-count limit is a property of the mechanism, not of the server.** A tool-schema lookup takes a
  maximum-results argument whose default is smaller than eight, so a single naive call **truncates every
  time**, and reading that truncation as absence would manufacture a `read-only` or `unavailable` verdict
  against a fully capable server.
- **The floor binds every lookup.** The initial probe **and every re-request** select by exact full name
  and request **at least as many results as names in that same call**. Stating it only for the initial
  probe would leave exactly the hole the rule exists to close: a re-request for the outstanding names,
  issued at the default cap, truncates a second time and marks callable tools missing on the retry meant
  to rescue them.
- **Shortfall resolution order.** A returned set smaller than the number of names requested does not by
  itself establish absence. Resolve, in order: (1) re-request, by exact name and under the same floor,
  only the names not yet returned; (2) the visible inventory's **loaded** entries for whatever remains.
  Only after both is a name absent. This does not dissolve the partial-presence verdicts: a server
  genuinely exposing five of eight still yields `read-only` or a partial `unavailable`, because the
  inventory route confirms the other three are not callable either.
- **Probe failure.** A lookup that errors or returns nothing interpretable is retried **once**, then falls
  back to route (b).
- **Fail-safe direction, stated deliberately.** Where neither route establishes the required set, the
  verdict closes toward **`unavailable`, never `ready`**: a false `unavailable` costs one config fix and
  is self-diagnosing, because the STOP prints the derived namespace and the exact missing names, whereas a
  false `ready` would send `0042_03` / `0042_04` at a transport that is not there. Rule (b) is what keeps
  that fail-safe from becoming the very "refuse a working configuration" mistake §6.4 rejects
  connectivity-first checks for — a working setup is confirmed by two independent routes before it is
  called broken. Restricting (b) to **loaded** entries is what keeps the same rule from breaching the
  fail-safe in the other direction. Where route (b) **does** establish the full set, `ready` stands
  despite the lookup having failed, which is the whole point of defining presence independently of the
  mechanism.

### 6.6 Cause precedence and the fixed cause strings

`corroborate(serverName)` answers *"is the server there at all?"*, and its causes are statements about the
**server**. But `present` can be empty for a reason that has nothing to do with the server: the lookup
never resolved. Reporting a server-shaped cause there is **false** — a perfectly connected server would be
described as exposing no Projects tools when nothing was ever successfully asked. So the two causes have a
**precedence, not a merge**:

| Why `present` is empty | Cause | `corroborate()` called? |
|---|---|---|
| the lookup **never resolved** — error / uninterpretable after one retry, route (b) established nothing (including the deferred-only case) | `LOOKUP_CAUSE`, a fixed string: the tool lookup did not resolve, so no required tool could be confirmed callable — the server may be fine; re-run, and if this persists the lookup mechanism is the fault, not the configuration | **NO** |
| the lookup **resolved** and returned none of the eight | a corroborated, server-shaped string | **YES** |

`LOOKUP_CAUSE` is deliberately the only cause in this contract that tells the user the fault may not be
theirs — because in that one case it may not be, and the verdict is still `unavailable`, so the message is
all that distinguishes "your board is misconfigured" from "ask again".

**Corroboration is message-only and best-effort.** It chooses between "connected but exposes no Projects
tools (its projects toolset is likely disabled, or the token lacks project scope)" and "server is not
resolvable in this session". It **never** changes the verdict, and its own failure is never an error —
the honest posture `/ptp:telemetry status` already takes for its Codex preflight ("configured; delivery
not verified") rather than overclaiming. **Its non-mutating property is an assumption with a fail-safe:**
the mechanism must be a lookup the caller has established as non-mutating; where that cannot be
established, or the caller's own read-only posture forbids shelling out, the step is **skipped** and the
cause degrades to "unreachable or exposes no Projects tools". Skipping never changes the verdict, so "skip
it when in doubt" costs nothing but a less specific line.

**The two partial-presence causes are fixed strings, not probe results,** so neither can fail:

| Verdict | Condition | Cause |
|---|---|---|
| `unavailable` | at least one tool present, at least one **read-tier** tool missing (`PARTIAL_CAUSE`) | server exposes some Projects tools but not the required read set — its projects toolset is likely only partially enabled, or this server's Projects support is a different version |
| `read-only` | all read-tier present, at least one **write-tier** missing (`WRITE_CAUSE`) | server exposes the Projects read tools but is missing one or more required write tools — the token likely lacks project scope for writes, or the server is configured read-only |

Corroboration does **not** apply to either: "is the server there at all?" is already answered yes, and
calling it would produce a misleading "not resolvable" line about a server that plainly is.

### 6.7 Once per invocation, in memory, never persisted

The preflight runs at most once per ptp invocation, memoized on the resolved server name. Later backlog
operations in the same invocation reuse the verdict.

- **Never persisted.** Not to a cache file, not into any store. A stored `ready` outlives the MCP
  configuration that justified it, and persisting anything would turn a read-only command into a writer.
- **It is not a liveness monitor.** It catches *misconfiguration* at the invocation boundary. A server
  that dies mid-run surfaces as a failing tool call in the caller's own error path. Saying this explicitly
  is what makes once-per-invocation memoization sound rather than merely cheap.
- **A pass proves existence, not authorization.** `add_project_item` being callable says nothing about the
  token's `project` scope. A permission error is a runtime failure belonging to `0042_04`, and the verdict
  wording SHALL NOT read as an authorization guarantee.
- **A pass is not a completeness check.** `ready` means *"the eight tools are callable"* and nothing more —
  never *"the backlog configuration is complete"* (§6.3).

### 6.8 Archive reachability — a capability fact the record must publish

**The gap this closes.** `0042_03` allocates `BK-NNNN` ids as `max(numeric part of every entry's id) + 1`
over the board's items, with **no persisted counter**. If the item-listing tool silently omits
**archived** items, `max+1` is computed over a *partial id space* and a fresh allocation can collide with
an id an archived card already holds. `0042_03` therefore refuses to allocate unless archive coverage is
**affirmatively established**, and — critically — it forbids establishing it from the result set, because
a complete fetch of a board with no archived cards is byte-identical to an archive-limited fetch. Its
only admissible source is *this* preflight's record. Until §7.1 publishes the fact, `0042_03`'s degraded
scope is the **standing** state on every read and `/ptp:backlog-add` refuses on every invocation. This
subsection supplies the fact.

**It is a property of the resolved transport and its tool set, established once during the preflight** —
exactly like `verdict`, `present`, and `missing` — never a per-call check and never re-derived by a
consumer.

**The determination rule, and its direction.** The field is `archiveReachable`, and it is never `true`
without positive evidence:

| Established | Value | When |
|---|---|---|
| the resolved `list_project_items` tool's **fetched schema** exposes an explicit affordance for including archived items (an include-archived parameter, filter, or equivalent documented input) | **`true`** | the only route to `true` — a documented input, read off the schema the lookup returned |
| `list_project_items` resolved and its fetched schema exposes **no** such affordance | **`false`** | the expected case for a GitHub Projects v2 transport (see the grounding below) |
| nothing was established — `list_project_items` is not present, the lookup never resolved, or presence came only from the loaded-inventory route with no schema inspected | **`unknown`** | the fail-safe value; never `true` |

**Why `false` is the expected case, and how that is grounded.** Every GitHub Projects v2 item-listing
surface is built over the GraphQL `ProjectV2.items` connection, which returns **only non-archived items**
and offers **no include-archived filter** on the connection itself; `isArchived` exists as a field to
*read* on an item that came back, not as a way to make archived items come back. The behavior is
community-established rather than crisply documented, which is the second reason the value is
schema-derived per resolved tool rather than hardcoded: a server that layers its own affordance on top
can legitimately report `true`.

**Recorded as an assumption, with the direction of error chosen deliberately.** The eight tool spellings
are already unverified against a live server (§6.2), so the `list_project_items` schema this rule reads
is unverified too. Being wrong toward `false` / `unknown` costs a user a withheld id allocation and a
withheld ready set, repaired by one edit here the moment the affordance is confirmed. Being wrong toward
`true` costs a **reused live id** and a corrupted id space, discovered late. The asymmetry is not close,
so the rule closes toward not-reachable in exactly the way §6.5's verdict fail-safe closes toward
`unavailable`. A later slice may correct the value **upward** on evidence; nothing may infer it upward
from a result set.

**Not inferable from a result set — stated as a prohibition, not a preference.** Zero archived items
coming back establishes nothing at all. This is the one mistake the field exists to prevent, and it is
the mistake a consumer would otherwise make cheaply.

**It does not touch the verdict, the verdict set, or the message.** `archiveReachable` is orthogonal to
`ready` / `read-only` / `unavailable`: a transport that cannot see archived items is still `ready` when
all eight tools are callable, because the eight tools *are* callable. The closed three-verdict set is
unchanged, no fourth verdict is introduced, and the STOP message's **seven-label set stays exactly seven**
— the field is a record field consumers read, not a line the failure message renders.

---

## 7. The preflight record and the STOP message

### 7.1 The record — the seam `0042_03` / `0042_04` consume

```jsonc
{
  "serverName": "mcp-github-almogmaayan",        // never null
  "namespace":  "mcp__mcp-github-almogmaayan__", // never null
  "verdict":    "ready" | "read-only" | "unavailable",
  "present":    ["list_projects", "…"],          // bare names, always an array
  "missing":    ["add_project_item", "…"],       // bare names in §6.2 order, always an array
  "cause":      "…",                             // null only when verdict is "ready"
  "archiveReachable": true | false | "unknown"   // §6.8; never null, never "not produced"
}
```

| Verdict | `present` | `missing` | `cause` | `archiveReachable` |
|---|---|---|---|---|
| `ready` | all eight | `[]` | `null` | `true` \| `false` \| `unknown`, per §6.8 |
| `read-only` | all five read + any writes found | the missing write tools | non-null (`WRITE_CAUSE`) | `true` \| `false` \| `unknown`, per §6.8 |
| `unavailable` | the resolved subset (possibly empty) | the rest, §6.2 order | non-null (`LOOKUP_CAUSE`, corroborated, or `PARTIAL_CAUSE`) | `unknown` whenever `list_project_items` is not among `present`; otherwise per §6.8 |

Every field has a defined value under every verdict — the record is a seam, so "unspecified" is not an
available answer. `present` and `missing` are **always arrays, never null**, so a consumer iterates them
without a nullity check. `archiveReachable` is **always one of the three values and never null**, which
is what lets `0042_03` read it under every verdict without a nullity check and without a "value not
produced" state the record does not define.

**How consumers read `archiveReachable`.** Only `true` establishes that archived items are reachable;
**`false` and `unknown` are treated identically** — as *not established* — and a consumer that must see
the whole id space degrades under either. The two are distinguished so the *reason* can be reported
honestly ("the transport excludes archived items" versus "nothing was established"), never so that a
consumer can act differently on them. A consumer SHALL NOT infer reachability from how many archived
items a call returned (§6.8).

**Consumer obligations, per verdict** (binding `0042_03` and `0042_04`, not this slice):

| Verdict | Reader | Writers |
|---|---|---|
| `ready` | proceed | proceed |
| `read-only` | **proceed** — the tier gating reads fully resolved | **STOP** (§7.2) |
| `unavailable` | **STOP** | **STOP** |

A verdict never stops an operation whose required tier fully resolved. That is the entire purpose of
reporting `read-only` distinctly rather than as an undifferentiated failure.

### 7.2 The STOP message shape

A failed preflight is a **non-silent STOP**, never a warning-and-continue and never a fallback. Its shape
is fixed so it can be reviewed and grepped; the label column is **verbatim** and **invariant**:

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

**Seven labels, not eight** — `system:` is gone with the key it named. The set is exactly `server:`,
`namespace:`, `required:`, `found:`, `missing:`, `likely cause:`, `repair:`, followed by the **unlabeled**
trailing prohibition line. Enumerating them is the point: the shape exists to be reviewable and greppable,
so a conforming implementation SHALL NOT substitute its own label names or reorder them.

**The "value not produced" rendering rule is DROPPED as unreachable.** `0041_03` §6 needed it so
`misconfigured` could render `server:` / `namespace:` / `found:` / `missing:` as *not produced* rather
than omit them. With three verdicts, both stopping verdicts always have a resolved server, a derived
namespace, and a real probe result, so the rule has no reachable case. Carrying it forward would ship dead
prose — worse than ballast, because a later reader would hunt for the branch that reaches it.

**Per-label content rules.** `missing:` always carries the **bare names** in §6.2's order, never a count —
a count would tell the user less than the record already holds. `found:` carries a count. `server:` carries
its **source**: the configuration key that supplied it, or, when `backlog.mcpServer` is unset, that the
name is this contract's fixed constant. A configuration key SHALL NOT be named as the source where none
supplied the value.

**The conditional-repair table**, keyed on what the preflight established — not on corroboration alone,
since corroboration is deliberately not called for either partial-presence verdict or for the
lookup-never-resolved case, so a table keyed on its output would leave those branches without a value
while the label is still mandatory. For the same reason the table must also cover the branch where
corroboration **was** called and produced **no determinate answer** — §6.6 makes it best-effort and
explicitly skippable, so "is the fixed constant resolvable?" can legitimately go unanswered, and the two
rows below that split on it would otherwise both fail to match while `repair:` is still mandatory. Every
reachable stopping branch has a row:

| Situation | `repair:` renders |
|---|---|
| the **lookup itself never resolved** (`LOOKUP_CAUSE`) — this row **overrides** every row below | re-run the command; if the tool lookup still does not resolve, the fault is the lookup mechanism rather than your configuration. Names **no** configuration key and asserts nothing about the server, because nothing was established about either — pointing at `backlog.mcpServer` here would contradict the one cause that tells the user the fault may not be theirs |
| `backlog.mcpServer` **set**, anything else | `/ptp:config → backlog.mcpServer`, or enable the server's projects toolset — the named server is the user's own choice, so pointing at the key is always correct |
| **unset** (official server), the constant **is** resolvable and exposes **no** Projects tools | enable the server's projects toolset (likely disabled, or the token lacks project scope). A server exists; renaming nothing helps, so `/ptp:config` is deliberately absent |
| **unset**, the constant is resolvable and exposes **part** of the set — a partial `unavailable` or `read-only` | enable the missing part of the server's projects toolset, or grant the token project scope for writes. The server is plainly there and serving Projects tools, so no configuration change reaches this failure |
| **unset**, the constant is **not** resolvable | the official server is not resolvable; `/ptp:config → backlog.mcpServer` names any other GitHub server you have. Phrased as a route the user **may** take, and asserting only that — never that another server exists, since this contract performs no discovery |
| **unset**, no required tool resolved, the lookup **did** resolve, and corroboration was **skipped or inconclusive** (§6.6) — so whether the constant is resolvable is unknown | the official server exposed no Projects tools and its reachability could not be established; enable the server's projects toolset if it is running, or name another GitHub server through `/ptp:config → backlog.mcpServer`. Both routes are offered because the branch cannot distinguish the two rows above it, and the line asserts **neither** that the server is present nor that it is absent — the honest rendering when nothing was established either way. This is the **default** row for the unset case: the two rows above it apply only when corroboration returned a determinate answer |

**STOP scoping.** `unavailable` stops every operation that would reach the store, read or write.
`read-only` stops **writers only**. A verdict never stops an operation whose required tier fully resolved.

---

## 8. Spec placement

Two deltas.

### 8.1 `config` — MODIFIED plus ADDED

The registry requirement's text hard-codes "twelve parameters" and enumerates them, so it must be
**MODIFIED** (a MODIFIED requirement replaces the whole requirement, so its untouched paragraphs are
copied verbatim). Three **ADDED** requirements carry the editor rules, the resolver, and the completeness verdict
& its resolve-only inertness. Capability
requirement count **11 → 14**.

This is the identical call, for the identical reason, that `0040_01` made when it specified a review-loop
resolver under `config`: in this slice the change *is* a config-schema-and-resolution contract with zero
consumers.

### 8.2 `github-projects-mcp` — a new capability, justified

The transport delta lands in a **new capability**, not as a modification of `backlog`:

1. **Subject matter.** The contract is a transport and capability gate. `backlog` is the *file* contract
   (`openspec/backlog.json`'s schema, IO, ids, validation, ready set) and this slice changes none of it.
2. **Precedent.** ptp already gives each single-source-of-truth skill its own capability: `codex-mode`,
   `agent-roles`, `parallel-fanout`, `run-at-model`, `review-severity`. This skill is the same species of
   artifact.
3. **Concurrency with sibling slices.** `0042_03` and `0042_04` are the natural owners of the `backlog`
   capability's surface and are being authored in parallel. Emitting `MODIFIED` requirements against
   `backlog` headers here would create avoidable cross-slice conflicts on the same headers, so
   `openspec/specs/backlog` is deliberately left clean for them.

The delta is **ADDED requirements only**, including one stating the contract is **defined but unconsumed**
in this change.

---

## 9. Inertness

Nothing reads any `backlog.*` key and nothing runs the preflight in this slice. `/ptp:backlog`,
`/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run`, `/ptp:backlog-continue`, and their skills are
**untouched**, and the epic backlog continues to be `openspec/backlog.json`.

Note the deliberate divergence from `0041_03`, which edited five `commands/backlog*.md` files to add
refusal preambles. **This slice edits none of them.** That is command behavior, and it belongs to the
slices that wire the paths. The consumer-obligation table (§7.1) states the obligations as contract, which
binds `0042_03` and `0042_04` without touching a command file today.

The **not-yet-consumed note** appears in exactly three places — the same three `0040_01` used:

1. the `/ptp:config` value-selection subsection for the `backlog.*` keys (the writer's point of use);
2. `skills/ptp-github-projects-mcp/SKILL.md` (the reader's point of definition);
3. the `README.md` Configuration subsection (the user's point of discovery).

Bare mentions that merely list a parameter (registry array, selection menu, parent-shape rule, error
table, hard rules) do not repeat it.

---

## 10. Verification strategy

The repository ships **no test framework** — every artifact is a Markdown contract — so each task's test
cycle is a `grep` or `diff` assertion, and the plan's final task runs the whole set. The load-bearing
checks are the **negative** ones:

- `backlog.mcpServer` / `projectOwner` / `projectNumber` appear in exactly four repository files plus this
  change folder, and **nowhere** in `commands/backlog*.md`, `skills/ptp-backlog*/`, `agents/`, or
  `workflows/`.
- The literal `mcp__` appears in exactly **one** live repository file, with `README.md` deliberately
  **in** scope and two paths excluded: `./openspec/` (planning artifacts — this change folder, the
  superseded `0041_*` set, the archived `0019_01` folder, and the concurrently-planned sibling
  `0042_03`, whose own `github-projects-mcp` delta spells the literal too) and
  `./skills/ptp-prd/SKILL.md` (a pre-existing, unrelated `mcp__atlas-engine__` probe).
- No `local-files`, no `backlog.system`, and no store-abstraction / backend-registry / capability-flag
  vocabulary anywhere in the change; `not-applicable` and `misconfigured` appear only in the one note
  recording why they were deleted.
- `git status --porcelain` shows `commands/config.md` as the only modified command file.
- Exactly one `backlog` parent shape-validation rule and one parent-creation clause.
- `npx -y openspec validate 0042_02_github-projects-config-preflight --strict` passes.

---

## 11. Files

| File | Action | Responsibility |
|---|---|---|
| `skills/ptp-github-projects-mcp/SKILL.md` | **create** | §4 resolver + completeness, §6 derivation / tool set / preflight, §7 record + STOP shape, consumer obligations, hard rules |
| `skills/ptp-config/SKILL.md` | modify | Writer surface: registry + the seven other enumeration sites (§5.3) |
| `commands/config.md` | modify | Thin entry point: frontmatter description, prose list + count, hard rules, plus the two pre-existing missing rules (§5.4) |
| `README.md` | modify | `### backlog.*` Configuration subsection, `backlog` block in the JSON example, `/ptp:config` count, transport-contract paragraph (no `mcp__` literal), one `## Skills` table row |
| `openspec/changes/0042_02_.../specs/config/spec.md` | add | 1 MODIFIED + 3 ADDED |
| `openspec/changes/0042_02_.../specs/github-projects-mcp/spec.md` | add | ADDED only |

**Deliberately untouched:** `commands/backlog*.md`, `skills/ptp-backlog/SKILL.md`,
`skills/ptp-backlog-run/`, `skills/ptp-backlog-continue/`, `openspec/specs/backlog/spec.md`,
`skills/ptp-branch-guard/`, `ptp-run-at-model`, `ptp-codex-mode`, `ptp-agent-roles`,
`ptp-parallel-fanout`, `agents/`, every `workflows/*.js`, `plugin.json`, `marketplace.json`, and the
README version-history table.
