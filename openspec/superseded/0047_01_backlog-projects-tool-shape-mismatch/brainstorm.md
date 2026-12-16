# Brainstorm — 0047_01 backlog Projects tool-shape mismatch

> Autonomous brainstorm (no clarifying questions asked). Ambiguities are resolved to the most
> reasonable reading of the code and the live evidence, and every such choice is recorded in
> [Assumptions](#assumptions). Produced as the design input for `proposal.md` / `design.md` /
> `tasks.md`; it is not itself an OpenSpec artifact.

## 1. The idea in one line

`skills/ptp-github-projects-mcp/SKILL.md` requires eight discrete per-verb Projects v2 MCP tools that
no live GitHub MCP server exposes. Replace that closed table — and the preflight built on it — with the
shape `ghcr.io/github/github-mcp-server` actually serves: **three consolidated method-dispatch carrier
tools** (`projects_list`, `projects_get`, `projects_write`), each carrying a required `method`
vocabulary its own schema enumerates.

## 2. Project context

### 2.1 What was read

| File | Why |
|---|---|
| `openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/analysis.md` | the read-only diagnostic; the richest input |
| `skills/ptp-github-projects-mcp/SKILL.md` (859 lines) | the contract at fault |
| `openspec/specs/github-projects-mcp/spec.md` (8 requirements) | the shipped spec that codifies the fault |
| `openspec/superseded/0041_03_github-projects-mcp-dispatch/TLDR.md` | the superseded earlier design |
| `README.md` §`#### The transport contract` (L420–442) | the user-facing restatement |
| `skills/ptp-backlog/SKILL.md` L364 | the single bare-verb reference outside the transport skill |
| live schemas of `mcp__mcp-github-git37__projects_{list,get,write}` | **ground truth** for the `method` enums |

### 2.2 The superseded design is not the answer

`openspec/superseded/0041_03_github-projects-mcp-dispatch/` is **not** about method dispatch. Its
"dispatch" is the dispatch between two backlog *systems* — `local-files` and `global-github-projects` —
under the deleted `backlog.system` key. It **originated** the eight-name table this slice deletes
(`TLDR.md` L30–32: *"Required tool set, once: 5 read … + 3 write … Verbatim, closed, no alias table"*)
and the five-verdict preflight `0042_02` later cut to three. It was superseded because `0042` deleted
the local-files system entirely, not because anyone doubted the tool table.

**So the superseded folder contains none of the thinking this slice needs — it contains the origin of
the defect.** That matters for one reason: the eight spellings have never been evidence-backed at any
point in their lineage. The transport skill says so itself, at `SKILL.md:430-433`:

> **Honest caveat.** These spellings are carried from the superseded design and are **unverified
> against a live server**: no MCP server in the authoring environment exposed any Projects v2 tool.

This slice is that caveat coming true. The self-declared risk materialized exactly where it was
declared.

### 2.3 Live evidence (this session, 2026-08-02)

Server `mcp-github-git37` runs `ghcr.io/github/github-mcp-server` via
`docker run … stdio --toolsets=default,projects` (read from `~/.claude.json` in `analysis.md` step 5).
Its Projects surface, with schemas fetched (not merely listed by name):

| Carrier tool | `method` enum (verbatim, in schema order) | Required args |
|---|---|---|
| `projects_list` | `list_projects`, `list_project_fields`, `list_project_items`, `list_project_status_updates` | `method`, `owner` |
| `projects_get` | `get_project`, `get_project_field`, `get_project_item`, `get_project_status_update` | `method` |
| `projects_write` | `add_project_item`, `update_project_item`, `delete_project_item`, `create_project_status_update`, `create_project`, `create_iteration_field` | `method`, `owner` |

**Every one of the eight required verbs appears verbatim as a `method` value.** Not one of them appears
as a tool name. The vocabulary was never wrong — only its *address* was. That single observation is what
makes this fix a re-addressing rather than a redesign, and it is why the fix is cheap.

The sibling server `mcp-github-almogmaayan` runs the same image with **no** `--toolsets` flag and
exposes zero `projects_*` tools. Two servers, one image, two configurations, and neither yields the
eight-tool shape — because `--toolsets` controls *whether* Projects tools appear, never their *shape*.

## 3. The problem, precisely

Four distinct defects, and they are not the same defect four times:

1. **The required set names things that do not exist.** `SKILL.md:404-416` requires eight *tools*. The
   live transport has three. `found: 0` is the correct output of a correct algorithm over a wrong table.
2. **The preflight probes the wrong cardinality.** `SKILL.md:441-475` step 3a probes "all eight in ONE
   call … requesting AT LEAST as many results as names probed (>= 8)". Three names, not eight.
3. **The preflight cannot see a method at all.** Nothing in the algorithm inspects a `method` enum,
   because under the old shape there was no such thing. Probing only the three carriers would trade one
   unverified assumption for another.
4. **`archiveReachable` establishes off a tool that is now a method.** `SKILL.md:459-464` and the
   Archive-reachability table (`SKILL.md:652-686`) both say "the resolved `list_project_items` tool's
   **fetched schema**". There is no such tool and no such schema; there is a `projects_list` schema
   shared by four methods.

Everything downstream — the record's `present`/`missing` vocabulary, the STOP message's
`required:`/`found:`/`missing:` content, the conditional-repair table, `README.md`, and
`ptp-backlog`'s one bare-verb sentence — is a consequence of these four.

## 4. Approaches considered

### Option A — Adapter layer: keep the eight-name table, translate at the call site

Keep `SKILL.md`'s required-tool table verbatim. Add a mapping `bare verb → (carrier, method)` consulted
only when a call is composed. The preflight keeps requiring eight names, satisfied through the mapping.

- **Effort:** lowest. One new table, no preflight rewrite.
- **Reversibility:** high.
- **Blast radius:** small.
- **Why it loses:** it requires repealing the contract's own `No alias table` absolute
  (`SKILL.md:418`) — the mapping *is* an alias table, and the absolute exists because "a preflight that
  accepts near-matches passes a server it cannot actually drive." Worse, `missing:` would keep printing
  tool names that **cannot exist on any server**, which is precisely the misleading STOP that produced
  this epic's bug report. It preserves a contract that describes a transport nobody ships. Rejected.

### Option B — Carrier-only preflight: require the three tools, drop the method vocabulary

Require exactly `projects_list`, `projects_get`, `projects_write`. Map the read tier onto the first two,
the write tier onto the third. Never inspect a `method` enum; let a wrong method fail at call time.

- **Effort:** low. The tier mapping is clean (see §5.3), so the two-tier gate survives untouched.
- **Reversibility:** high.
- **Blast radius:** small — three names, one probe count.
- **Why it loses:** it repeats the mistake that caused this epic. The eight spellings were assumed
  correct and never verified; carrier-only verification assumes the *methods inside* the carriers are
  the ones the backlog needs and never verifies that either. A server whose `projects_write` lacks
  `delete_project_item` would pass preflight `ready` and fail mid-write — the false `ready` the contract
  calls out as strictly worse than a false `unavailable` (`SKILL.md:577-581`). It also throws away the
  `missing:`-carries-names rule, since the only nameable things left are three carriers. **The preflight
  exists to verify before calling; verifying a third of what will be called is not a preflight.**
  Rejected.

### Option C — Three carriers **plus** a required method vocabulary verified off each carrier's `method` enum ← **recommended**

Require the three carriers *and* the eight methods. Carrier presence is established exactly as tool
presence is established today (schema lookup, or a **loaded** inventory entry). Method presence is
established **only** by reading the carrier's `method` enum off a schema actually in hand — never
assumed, never inferred from the carrier's mere existence.

- **Effort:** medium. It is a rewrite of one skill section-by-section, plus a spec delta, plus two
  one-paragraph propagations.
- **Reversibility:** high — the whole contract is prose in one file, and the "one table, one edit"
  containment property is preserved and in fact strengthened.
- **Blast radius:** one skill, one spec, README, one sentence in `ptp-backlog`. No code, no MCP config.
- **Why it wins:** the eight verbs survive verbatim, so the vocabulary, its canonical order, its two
  tiers, the `missing:`-names rule, and the whole downstream record shape all carry over. The contract
  stops describing a transport nobody ships and starts describing the one that is running. And it fixes
  the *class* of defect, not just the instance: after this change, a future upstream reshuffle of methods
  between carriers surfaces as a named missing method rather than as a silent mid-run failure.

**Recommendation: Option C.**

## 5. The design

### 5.1 The required set becomes three carriers × eight methods

Replace `SKILL.md` §*Required Projects tools* with two tables that together carry what the one old table
carried.

**Carrier table** (canonical probe order):

| Carrier bare name | Serves tier | Required methods |
|---|---|---|
| `projects_list` | read | `list_projects`, `list_project_fields`, `list_project_items` |
| `projects_get` | read | `get_project`, `get_project_item` |
| `projects_write` | write | `add_project_item`, `update_project_item`, `delete_project_item` |

**Required-method table** — *the canonical order is unchanged from the eight-row table it replaces*, so
every `missing` list and every `missing:` line orders identically to before:

| # | Tier | Method | Carrier | Why a backlog needs it |
|---|---|---|---|---|
| 1 | read | `list_projects` | `projects_list` | resolve the configured board among the owner's projects |
| 2 | read | `get_project` | `projects_get` | confirm the board and read its metadata |
| 3 | read | `list_project_fields` | `projects_list` | map an entry's status onto the board's single-select field options |
| 4 | read | `list_project_items` | `projects_list` | enumerate entries — the backlog's rows |
| 5 | read | `get_project_item` | `projects_get` | re-read one entry, which the never-a-blind-write rule requires |
| 6 | write | `add_project_item` | `projects_write` | create an entry |
| 7 | write | `update_project_item` | `projects_write` | field and status writes |
| 8 | write | `delete_project_item` | `projects_write` | remove an entry |

**What survives verbatim from the old table:** the closed set, the verbatim spellings, no alias table, no
fuzzy or suffix near-match, no "or equivalent", and the "one table, one edit, reviewed once" containment.
Those absolutes now bind the **method** vocabulary and the **carrier** vocabulary alike.

**What is newly permitted, and must be said out loud:** a carrier's enum may carry **more** methods than
the required ones (`projects_write` live carries six; three are required). The requirement is therefore
**subset, not equality** — the required methods must all appear, and extra methods are neither required
nor prohibited nor used. Saying this explicitly is load-bearing: a reader who carries the old table's
closed-set instinct into the enum check would read a six-method enum as a mismatch and fail a working
server.

### 5.2 The dispatch rule

A new, short, prominent section — the rule that makes the vocabulary re-addressing real at the call site:

> **Every board call is a carrier tool plus a `method` argument.** A consumer composes
> `namespace + carrier` as the tool name and passes the required verb as the `method` argument. **No
> consumer names a bare verb as a tool.** `namespace + "list_project_items"` names nothing that exists;
> the call is `namespace + "projects_list"` with `method: "list_project_items"`.

This sits beside — and has exactly the same shape as — the existing literal-namespace containment rule
(`SKILL.md:390-398`), and like it, **it binds documentation too**. That is what forces the `README.md`
and `skills/ptp-backlog/SKILL.md:364` edits: both currently name a bare verb in a position where a
reader takes it for a tool.

### 5.3 The two-tier gate maps cleanly onto carriers — and that is a property, not luck

Read tier → `projects_list` + `projects_get`. Write tier → `projects_write`. **No carrier straddles the
tiers.** Two consequences worth stating in the contract:

- `read-only` stays a genuinely reachable verdict — reached when `projects_write` is absent, or present
  with one or more of its three required methods missing from its enum.
- The tier gate never needs partial-carrier reasoning: a tier resolves when every carrier it names is
  present **and** every required method it names is enumerated.

And the contract should name the fragility: **if a future server moved a write method into
`projects_list`, the clean split would break.** The design survives that — the gate is defined over
*methods*, and the carrier is only the address a method is reached through — but the sentence
"no carrier straddles the tiers" would have to go. Stating the dependency is what keeps a later editor
from treating the clean split as an invariant it can build on.

### 5.4 The preflight algorithm

```
PREFLIGHT(resolved config):
  1. serverName = resolved backlog.mcpServer, or the official-server constant when unset
  2. namespace  = "mcp__" + sanitize(serverName) + "__"        # a CANDIDATE, not an authority
  3. establish CARRIER CALLABILITY for the three fullName(carrier) values, in this order —
     no carrier is counted missing until all three steps have run:
       3a. probe all three in ONE call, by exact full name, requesting AT LEAST as many
           results as names probed (>= 3)                      # anti-truncation
           (on error / uninterpretable output: retry ONCE. If the retry RESOLVES,
            continue normally to 3b — a resolved-but-short result is a truncation,
            not a failure. Only if the retry ALSO fails skip 3b and go to 3c)
       3b. for any carrier NOT yet returned: re-request it by exact name, under the SAME
           result-count floor (>= the number of names in that re-request)
           (same failure rule as 3a: on error / uninterpretable output, retry ONCE;
            only if that retry ALSO fails does this carrier fall through to 3c)
       3c. for anything still unresolved: consult the visible inventory's LOADED entries
  4. establish METHOD PRESENCE, per carrier established callable in step 3:
       a required method is PRESENT only where the carrier's schema — the one the step-3
       lookup returned, or the one a LOADED inventory entry carries — enumerates that
       method verbatim in its `method` enum.
       No schema in hand, or no `method` enum on it  ->  that carrier's required methods
       are NOT established.  Presence is never inferred from the carrier's existence.
     present = the required methods established by step 4       # method-level
     missing = the eight minus present, in the required-method table's order
     carriers = each carrier -> whether step 3 established it callable
  5. archiveReachable = established from the resolved projects_list carrier's schema —
     true ONLY on an explicit affordance for including ARCHIVED items that the schema
     documents as applying to the list_project_items method; false where projects_list
     resolved with a schema in hand exposing none; unknown where nothing was established
     (carrier not present, lookup never resolved, or no schema was actually inspected)
     # an input to NO branch below; it never changes the verdict
  6. every return below carries the full record, carriers and archiveReachable included:
     if present is empty:
         cause = LOOKUP_CAUSE   if the lookup never resolved (errored / uninterpretable after
                                its one retry, and the loaded-inventory route established nothing)
               = corroborated   otherwise
         return unavailable
     if any READ-tier method is missing:  return unavailable  (PARTIAL_CAUSE)
     if any WRITE-tier method is missing: return read-only    (WRITE_CAUSE)
     return ready
```

Structurally identical to the old algorithm — same three-step establishment, same anti-truncation floor,
same retry-then-fall-back rule, same branch-free verdict tail, same "step before the returns so it is
defined on every path" placement for `archiveReachable`. **Exactly one step is new (4), and one count
changed (8 → 3).**

**Why the anti-truncation floor survives even though three fits under every default cap.** The floor is
a property of the **mechanism**, not of the count (`SKILL.md:552-556`). Today's lookup default happens to
be ≥ 3, so a naive call would not truncate — which is precisely the reasoning that would delete the rule
and leave the hole for the next time the default or the count moves. The floor is restated at three and
kept binding on every lookup.

### 5.5 What counts as present — one row becomes two levels

The existing loaded/deferred table (`SKILL.md:535-550`) already says a **loaded** entry carries *name
**and** schema*, while a **deferred** entry carries *name only*. That single existing distinction is what
makes step 4 work without breaking the loaded-inventory fallback:

| Route | Establishes carrier callable? | Establishes methods? |
|---|---|---|
| lookup returned the carrier's schema | **yes** | **yes** — read the `method` enum off it |
| **loaded** inventory entry (name **and** schema) | **yes** | **yes** — read the `method` enum off it |
| **deferred** inventory entry (name only) | **no** | **no** |
| schema in hand but carrying no `method` enum | yes | **no** — fails closed |

So the existing scenario *"the lookup fails but the tools are loaded and callable → `ready`"* still holds:
a loaded entry carries its schema, so its enum is readable and its methods are established. The fail-safe
direction is unchanged — nothing is ever established by assumption, and every unestablished thing counts
missing.

### 5.6 `archiveReachable` — re-derived, and one new trap closed

**Source moves** from "the resolved `list_project_items` tool's fetched schema" to "the resolved
`projects_list` carrier's schema". Three values, fail-closed, never verdict-changing — all unchanged.

But the move creates a real trap, and the existing wording walks straight into it. The current rule
(`SKILL.md:660`) reads `true` on *"an include-archived parameter, **filter**, or equivalent documented
input."* Live `projects_list` carries:

> `query` — *"Filter/query string. For list_projects: filter by title text and state … For
> list_project_items: advanced filtering using GitHub's project filtering syntax."*

A careless reading of "filter" marks that `true`, and the contract's one absolute — *never `true` without
positive schema evidence*, whose failure mode is **the backlog runner executing the wrong epic** — is
breached on the very change that re-derives the field. Two tightenings close it:

1. **The affordance must be explicitly about archived items.** A generic free-text filter or query
   parameter is **not** positive evidence, however capable the underlying syntax may be. Capability the
   schema does not document is not schema evidence.
2. **The affordance must be attributable to the item-listing method.** The carrier's schema is shared by
   four methods, so it is now *coarser than the method*. An affordance the schema documents for a
   different method establishes nothing about `list_project_items`.

Under both, live `projects_list` establishes **`false`** — the expected case the contract already
predicts for a GraphQL `ProjectV2.items` transport (`SKILL.md:664-669`).

The `unknown` row is also re-worded: no longer *"presence came only from the loaded-inventory route with
no schema inspected"* (which the loaded-entry definition makes near-vacuous) but *"no schema was actually
inspected"* — carrier absent, lookup never resolved, or a schema that was never read.

### 5.7 The record grows exactly one field

```jsonc
{
  "serverName": "mcp-github-git37",
  "namespace":  "mcp__mcp-github-git37__",
  "verdict":    "ready" | "read-only" | "unavailable",
  "present":    ["list_projects", "…"],   // required METHOD bare names, always an array
  "missing":    ["add_project_item", "…"],// required METHOD bare names in the required-method
                                          //   table's order, always an array
  "carriers":   { "projects_list": true, "projects_get": true, "projects_write": false },
  "cause":      "…",                      // null ONLY when verdict is "ready"
  "archiveReachable": true | false | "unknown"
}
```

**`present`/`missing` stay method-level.** They keep the same eight-name vocabulary, the same canonical
order, the same always-an-array discipline, and therefore the same `missing:`-carries-names STOP rule.
Nothing downstream has to learn a new vocabulary; the names simply mean *methods* now.

**`carriers` is the one new field**, and it earns its place: without it, "the carrier is absent" and "the
carrier is present but its enum lacks the method" are indistinguishable, since `projects_write`'s three
required methods are all in one carrier and both failure modes empty the same three slots. The
conditional-repair table needs to tell those apart — they have *different repairs*. It is always an
object with exactly the three carrier keys and boolean values, never null and never partial, so a
consumer reads it without a presence or nullity check, exactly as `carriers`' siblings already promise.

### 5.8 The STOP message

Label set stays **invariant at seven**, same order, same trailing unlabeled prohibition line. Only three
labels' *content* rules change.

```
GitHub Projects backlog preflight FAILED — no backlog operation ran.
  server:        mcp-github-git37   (backlog.mcpServer)
  namespace:     mcp__mcp-github-git37__
  required:      3 Projects carrier tools (projects_list, projects_get, projects_write)
                 providing 8 methods (5 read, 3 write)
  found:         0 of 8 methods, across 0 of 3 carrier tools
  missing:       list_projects, get_project, list_project_fields, list_project_items,
                 get_project_item, add_project_item, update_project_item, delete_project_item
  likely cause:  server is connected but exposes no Projects tools (its projects toolset is
                 likely disabled, or the token lacks project scope)
  repair:        /ptp:config → backlog.mcpServer, or enable the server's projects toolset.
ptp does NOT silently proceed. No backlog operation ran and no local backlog file was
read, created, or written.
```

Per-label content rules:

- **`required:`** — names the three carriers **and** the method counts per tier. Both cardinalities,
  because the reader needs to know the shape being probed, not just a number.
- **`found:`** — carries **two** counts: methods established, and carriers established. One label, two
  numbers, no new label. This is deliberate and it is the diagnostic this whole slice exists for:
  `0 of 8 methods, across 3 of 3 carrier tools` and `0 of 8 methods, across 0 of 3 carrier tools` are
  *completely different faults with different repairs*, and under a single count they render identically.
  Had the old message carried this, the original bug report would have been one line long.
- **`missing:`** — unchanged in rule: always the **bare method names** in the required-method table's
  order, never a count. A missing carrier renders **all** of its required methods missing, which is the
  honest consequence — no carrier, no method reachable through it.
- **`server:`** — unchanged.

`carriers` gets **no label**, exactly as `archiveReachable` gets none: it is a record field consumers
read, and adding a label would breach the invariant seven.

### 5.9 The conditional-repair table

Keyed on what the preflight established, as today. The existing rows survive with "tool" re-read as
"carrier or method"; **one row is added**, for the genuinely new failure mode:

| Situation | `repair:` renders |
|---|---|
| the **lookup itself never resolved** (`LOOKUP_CAUSE`) — overrides every row below | unchanged |
| **new:** every required **carrier** is present, but a carrier's `method` enum lacks one or more required methods | the server exposes the Projects carrier tools but its `<carrier>` does not offer `<method>`; this is a server-version mismatch rather than a configuration fault — update the GitHub MCP server image, and no configuration change reaches this failure. Names **no** configuration key: the user named a server that is plainly there and plainly serving Projects, so `/ptp:config` cannot help |
| `backlog.mcpServer` **set**, anything else | unchanged |
| **unset**, constant resolvable, exposes **no** Projects tools | unchanged |
| **unset**, constant resolvable, exposes **part** of the set | unchanged |
| **unset**, constant **not** resolvable | unchanged |
| **unset**, lookup resolved, nothing found, corroboration skipped/inconclusive — the default for unset | unchanged |

The new row sits **second**, below `LOOKUP_CAUSE` and above every configuration-keyed row, because it is
the one partial failure that a configuration change provably cannot fix — and pointing at `/ptp:config`
there would send the user editing a correct configuration.

### 5.10 The "Honest caveat" is deleted and replaced by evidence

`SKILL.md:430-433` is falsified and comes out. In its place, an evidence subsection recording: the date,
the image and its launch flags, the server name and derived namespace, the three carriers, and the three
`method` enums verbatim — plus the corroborating negative (the same image without `--toolsets` exposes
zero `projects_*`, so the flag controls *whether*, never *shape*).

**One caveat genuinely survives, in weakened form**, and must be stated rather than dropped: this is one
image at one version observed once. That is not a reason to distrust the table — it is the reason the
**enum is read per session off the schema in hand rather than trusted from this table**. The evidence
grounds the *required* set; the runtime check establishes the *present* set. Recording the observation
and still verifying at runtime is not belt-and-braces, it is the difference between this contract and the
one it replaces.

## 6. Propagation

| File | Edit |
|---|---|
| `skills/ptp-github-projects-mcp/SKILL.md` | the whole of §4–5 above, plus the frontmatter `description`, which literally says *"the closed two-tier eight-tool Projects v2 required set"* |
| `openspec/specs/github-projects-mcp/spec.md` | delta: the required-set requirement (rewritten), the preflight requirement, the record requirement, the archive requirement, the STOP requirement; the namespace requirement gains the dispatch clause |
| `README.md` L432–438 | the "Eight required Projects tools" bullet becomes a three-carriers/eight-methods bullet plus the dispatch sentence; the verdict bullet's "all eight callable" is corrected. **Still spells no `mcp__…__` literal** — that containment is untouched |
| `skills/ptp-backlog/SKILL.md` L364 | *"`list_project_fields` already returned the board's `Status` options"* names a bare verb where a reader takes it for a tool. Reworded to name the **method**, with the transport detail left where it belongs. One sentence; `ptp-backlog` must not grow transport contract |

`commands/backlog*.md` and `skills/ptp-backlog-write/SKILL.md` were grepped and name **no** bare verb —
they already take the namespace and the verdict from the record, which is the containment rule working.

## 7. Risks and edge cases

| Risk | Handling |
|---|---|
| An implementer deletes the anti-truncation section because 3 fits under the default cap | §5.4 states the floor is a property of the mechanism and restates it at three; a task asserts the section still exists |
| The generic `query` parameter is read as an include-archived affordance → `archiveReachable: true` → **runner executes the wrong epic** | §5.6's two tightenings, plus an explicit spec scenario naming the generic-filter case as **not** evidence |
| The enum's extra methods (six on `projects_write`) are read as a closed-set violation | §5.1 states subset-not-equality explicitly |
| Method presence is quietly assumed from carrier presence, re-creating the original defect one level down | step 4 states "never inferred from the carrier's existence"; a spec scenario covers carrier-present-method-absent → not `ready` |
| The loaded-inventory fallback is broken by the new method check, turning a working session into `unavailable` | §5.5 — a loaded entry carries a schema by the contract's own existing definition, so its enum is readable |
| A future server moves a write method into `projects_list` | §5.3 names the dependency; the gate is defined over methods, so it survives, and only the "no carrier straddles" sentence would need deleting |
| The eight-name vocabulary is "discarded" and consumers rewritten | it is **not** discarded — it is re-addressed. The eight spellings, their order, their tiers, and the record's vocabulary all survive verbatim |
| Sibling slices 02/03/04 collide with this edit | this slice touches the required set, the preflight, the record, the STOP message, and the two propagation lines — and nothing about the configuration gate, the read's returns, or the write's fit |

**Empty / boundary / concurrent:** `present: []` with `carriers` all-`true` is the new-row repair case;
`present: []` with `carriers` all-`false` is the classic zero-tools case; both are `unavailable`, and
`carriers` is what distinguishes them. `ready` requires all eight — a seven-of-eight write shortfall is
`read-only`, a read shortfall is `unavailable`. Memoization stays once-per-invocation on the resolved
server name, so no concurrency is introduced.

## 8. Success criteria

1. `skills/ptp-github-projects-mcp/SKILL.md` requires exactly three carriers and exactly eight methods,
   and the string "Honest caveat" no longer appears in it.
2. The preflight probes three `fullName(bare)` values with the floor restated at `>= 3`, and establishes
   method presence off a `method` enum rather than assuming it.
3. `archiveReachable` establishes off `projects_list`, and the contract states that a generic
   filter/query parameter is not positive evidence.
4. The STOP message's label set is still exactly seven, in order, and `found:` renders both counts.
5. No consumer, README included, names a bare verb as a tool; no new `mcp__…__` literal appears.
6. Run against the live `mcp-github-git37` shape, the contract yields **`ready`** — the eight required
   methods are all enumerated by the three carriers' schemas (§2.3). This is the observable inverse of
   the `found: 0` that opened the epic.
7. `npx -y openspec validate 0047_01_backlog-projects-tool-shape-mismatch --strict` passes.

## Assumptions

Recorded because this brainstorm asked no clarifying questions.

1. **The live `mcp-github-git37` schemas are representative of current `ghcr.io/github/github-mcp-server`.**
   Grounds the *required* table. Deliberately does **not** ground the *present* set, which is established
   per session from the enum — so a wrong assumption here costs a named missing method, not a false
   `ready`.
2. **A loaded inventory entry carries an inspectable schema.** Taken from the contract's own existing
   table (`SKILL.md:541`, *"loaded — schema available, invocable now … name **and** schema"*). If that
   were false, the loaded-inventory route would establish carriers but no methods, and §5.5's fourth row
   (schema in hand but no enum) would govern — fail closed, never a false `ready`. Assumed, and its
   failure mode is safe.
3. **`present`/`missing` stay method-level rather than becoming carrier-level.** Chosen because it
   preserves the canonical order, the two tiers, and the `missing:`-carries-names rule at zero cost.
   Carrier-level facts go in the new `carriers` field instead of displacing the method vocabulary.
4. **`found:` may carry two counts under one label.** The existing rule says only *"`found:` carries a
   count"*; refining it is within the per-label content rules this slice is scoped to update, and it adds
   **no** label, so the invariant seven holds.
5. **Adding `carriers` to the record is in scope.** The scope directs updating the record's
   `present`/`missing` vocabulary and the repair table; the repair table's new row is underivable without
   a carrier-level fact, so the field is a consequence of the scoped work rather than an extension of it.
6. **The read tier maps onto `projects_list` + `projects_get` and the write tier onto `projects_write`**,
   per the scope's explicit instruction, and the clean split is verified against the live enums rather
   than assumed.
7. **`projects_get` requiring only `method` (not `owner`)** is noted and left alone — argument shape is
   `0047_03`/`0047_04`'s question, not this slice's.
8. **The two open questions in `analysis.md`** — why the header rendered `git37`/`#5` with no `backlog.*`
   configured — are **out of scope here** and belong to `0047_02`'s configuration gate. This slice fixes
   the tool shape and touches no configuration behavior.
