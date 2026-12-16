# Design — 0047_01_backlog-projects-tool-shape-mismatch

> `proposal.md > Design` is the summary. This is the substance: component interactions, the data flow
> through the seam, the non-obvious wiring, and the tradeoffs taken.

## 1. What is actually wrong, decomposed

The reported symptom is one line (`found: 0`), but it is produced by **four structurally distinct
defects** in `skills/ptp-github-projects-mcp/SKILL.md`. Fixing one without the others leaves the contract
incoherent, which is why this slice is one unit of work rather than four.

| # | Defect | Location | Why it is its own defect |
|---|---|---|---|
| D1 | The required set names **tools** that do not exist | L404–416 | a vocabulary problem — the names are right, the *kind* of thing they name is wrong |
| D2 | The probe count and the anti-truncation floor are eight | L445–448, L553–560 | a cardinality problem — independent of D1's naming |
| D3 | Nothing establishes a **method** | absent from the algorithm entirely | a *missing* mechanism, not a wrong one. Under the old shape there was no such concept |
| D4 | `archiveReachable` establishes off a tool that is now a method | L459–464, L652–686 | a **provenance** problem, with a fail-closed absolute attached whose failure mode is the worst in the contract |

D1 and D2 are mechanical. **D3 is the design work** — it is the difference between this fix and the
rejected carrier-only alternative. **D4 is the risk** — it is the only defect whose careless repair is
worse than leaving it alone.

## 2. Component interactions and the data flow

Nothing here is code; these are prose contracts consumed by reading. The seam is nonetheless real,
because `ptp-backlog`, the read path, and the write path all take their facts from one record.

```
 ~/.claude/ptp/config.json                    <repo>/.claude/ptp/config.json
            \                                            /
             \-- ptp-github-projects-mcp §Layered resolution --/
                                  |
                       configuration verdict
                       { mcpServer, projectOwner, projectNumber,
                         complete, missing, mcpServerInvalid,
                         statusOptionOverrides }
                                  |
              GATE 1  (consumer refuses if !complete or mcpServerInvalid)
                                  |                        <-- 0047_02 owns this gate
                                  v
                    §Capability preflight  PREFLIGHT()
                    step 1-2  serverName -> namespace              [unchanged]
                    step 3    carrier callability x3               [count 8 -> 3]   D1,D2
                    step 4    method presence off `method` enum     [NEW]           D3
                    step 5    archiveReachable off projects_list    [re-sourced]    D4
                    step 6    verdict branches                      [tool -> method]
                                  |
                          preflight record  (8 fields)
                    { serverName, namespace, verdict,
                      present[], missing[], carriers{}, cause,
                      archiveReachable }
                                  |
              GATE 2  (per-verdict stop scoping — unchanged)
                     /            |             \
              ptp-backlog    read path       write path
              (view)         (0047_03)       (0047_04)
```

**What this slice owns is the box between GATE 1 and GATE 2, and the record it emits.** GATE 1 is
`0047_02`. What the arrows *out of* GATE 2 carry is `0047_03` and `0047_04`. That is the whole
decomposition of epic 0047, and the boundaries fall on the two gates rather than mid-algorithm — which
is why all four slices can be planned concurrently without colliding.

**The one seam change** rippling outward is `present`/`missing` now naming methods, plus the new
`carriers` field. Consumers currently read `verdict`, `namespace`, `cause`, and `archiveReachable`; the
first three are unchanged, `archiveReachable`'s *domain* is unchanged (`true|false|"unknown"`) and only
its *derivation* moved, and `carriers` is additive. So the only consumer-visible break is a `present`
list whose entries are methods — and no consumer today iterates it for anything but the STOP message,
which this slice rewrites in the same breath.

## 3. The vocabulary is re-addressed, not replaced

This is the load-bearing observation of the whole change, and it deserves being stated as a mapping
rather than as a claim:

| # | Tier | Verb (unchanged, verbatim) | **Was** | **Becomes** |
|---|---|---|---|---|
| 1 | read | `list_projects` | a tool name | `projects_list` + `method: "list_projects"` |
| 2 | read | `get_project` | a tool name | `projects_get` + `method: "get_project"` |
| 3 | read | `list_project_fields` | a tool name | `projects_list` + `method: "list_project_fields"` |
| 4 | read | `list_project_items` | a tool name | `projects_list` + `method: "list_project_items"` |
| 5 | read | `get_project_item` | a tool name | `projects_get` + `method: "get_project_item"` |
| 6 | write | `add_project_item` | a tool name | `projects_write` + `method: "add_project_item"` |
| 7 | write | `update_project_item` | a tool name | `projects_write` + `method: "update_project_item"` |
| 8 | write | `delete_project_item` | a tool name | `projects_write` + `method: "delete_project_item"` |

Eight rows in, eight rows out, same spellings, same order, same tiers. **Every downstream rule that
quantified over "the eight" survives by re-reading *tool* as *method*** — the canonical order, the
`missing:`-carries-names rule, the `present`/`missing` array discipline, the two-tier gate, the
`read-only` verdict's "all five read plus any writes found" description. That is not a happy accident; it
is the reason this option was chosen over the two alternatives, both of which would have had to
renegotiate those rules.

## 4. The dispatch rule, and why it belongs beside the namespace rule

`SKILL.md` already carries a **literal-namespace containment** rule (L390–398): no consumer composes an
`mcp__…` literal; callers take `namespace` from the record and compose `namespace + bare`. The new
dispatch rule is the same rule at the next level down — *and the same failure mode*:

| Containment rule | Prevents | Grep-checkable invariant |
|---|---|---|
| literal-namespace (existing) | a second place the prefix is written, drifting on rename | exactly one file contains an `mcp__…__` literal |
| **dispatch (new)** | a consumer composing `namespace + "list_project_items"`, which names nothing | no file presents a bare verb as a tool name |

Both bind **documentation as well as code**, and for the identical reason: the existing rule says
outright that `README.md` must describe the derivation *without spelling a literal*, "otherwise the README
becomes a second place the prefix is written and the invariant fails on the very change that introduces
it." Exactly the same sentence applies to the verbs, which is what makes the `README.md` and
`skills/ptp-backlog/SKILL.md:364` edits **part of this change** rather than optional tidying. Shipping the
dispatch rule while leaving `README.md` listing eight "required Projects tools" would break the invariant
on the change that introduces it.

Placing the two subsections adjacently is deliberate: a later editor changing one is looking at the other.

## 5. Method presence — the mechanism (D3)

### 5.1 The establishment matrix

The old contract had one question ("is this tool callable?") with two routes. The new contract has **two
questions** with a shared route set. The existing loaded/deferred table (`SKILL.md:535-550`) already
supplies everything needed, because it defines a **loaded** entry as carrying *name **and** schema* and a
**deferred** entry as carrying *name only*:

| Route | Carrier callable? | Methods established? | Note |
|---|---|---|---|
| the lookup returned the carrier's schema | **yes** | **yes** — read the `method` enum | route (a), unchanged in kind |
| a **loaded** inventory entry (name **and** schema) | **yes** | **yes** — read the `method` enum | route (b); the schema is available *by the contract's own definition* |
| a **deferred** inventory entry (name only) | **no** | **no** | unchanged: a name proves advertisement, never callability |
| a schema in hand carrying **no** `method` enum | yes | **no** | **new row.** Fails closed |

**This is why route (b) does not have to be sacrificed.** The obvious naive reading of "verify the method
off the fetched schema" is that only route (a) can establish a method, which would turn every
lookup-failed-but-tools-loaded session into a permanent `unavailable` and silently repeal the existing
scenario *"the tool-schema lookup fails but the tools are loaded and callable → `ready`."* The contract's
own definition of a loaded entry rescues it. The rule is therefore phrased over **"a schema in hand"**,
not over "a fetched schema" — deliberately mechanism-independent, exactly as *"tool presence is the
authority; connectivity is not"* already is.

### 5.2 The absolute

> Method presence is **never inferred from the carrier's existence.**

That single sentence is the difference between this design and rejected alternative B. Its cost is one
extra establishment step; its benefit is that the *class* of failure this epic is about — an assumed
transport shape — cannot recur inside the carriers. And its failure direction is safe: an unestablished
method counts missing, which drives `unavailable` or `read-only`, never a false `ready`.

### 5.3 Subset, not equality

Live `projects_write` enumerates **six** methods; three are required. Live `projects_list` enumerates
four; three are required. Live `projects_get` enumerates four; two are required.

The required-set discipline is *"Closed set. Verbatim spellings. No alias table…"*, and a reader carrying
that instinct into the enum check would read a six-method enum as a mismatch and **fail a working
server**. So the contract must say explicitly that the check is **containment**: every required method
appears in the enum; extra methods are neither required, nor prohibited, nor used. The closed-set
discipline governs *what ptp requires*, never *what the server may additionally offer* — which is exactly
what it always meant, but under the old shape the distinction never had to be drawn.

## 6. The tier / carrier algebra (and its one fragility)

```
read tier   = { list_projects, get_project, list_project_fields, list_project_items, get_project_item }
            carried by { projects_list, projects_get }

write tier  = { add_project_item, update_project_item, delete_project_item }
            carried by { projects_write }

{ projects_list, projects_get } ∩ { projects_write } = ∅        # no carrier straddles the tiers
```

Two consequences, both worth stating in the contract:

1. **`read-only` stays genuinely reachable.** Reached when `projects_write` is absent entirely, *or* when
   it is present with one or more of its three required methods absent from its enum. Had a carrier
   straddled the tiers, `read-only` would have required partial-carrier reasoning to remain meaningful.
2. **The gate is defined over methods, not carriers.** The carrier is only the address a method is
   reached through. This matters because the disjointness above is an **observation about the current
   upstream server, not an invariant of the design.** If a future `github-mcp-server` moved, say,
   `update_project_item` into `projects_list`, the tier gate keeps working unchanged and only the "no
   carrier straddles" sentence would have to be deleted.

Stating the dependency is the point. An unstated clean split is the kind of thing a later editor
optimizes against — e.g. by collapsing the tier gate to a carrier check, which is alternative B arriving
through the back door.

## 7. `archiveReachable` (D4) — the highest-severity part of this change

### 7.1 Why it is the highest severity

The field's failure mode is not a bad message. It is, in the contract's own words, *"the backlog runner
**executing the wrong epic**, discovered late."* The ready set is the `ready` entries in board order and
a runner consumes its **head**; a listing surface that silently omits archived items can hide an entry
that belongs at that head. Hence absolute #2: **never `true` without positive schema evidence.**

### 7.2 The trap the re-sourcing creates

The current `true` condition (L660) reads:

> an explicit affordance for including archived items (an include-archived parameter, **filter**, or
> equivalent documented input)

Under the old shape, `list_project_items` was its own tool and its schema was narrow. Under the new
shape, the schema is `projects_list`'s — shared by four methods — and it carries:

> **`query`** — *"Filter/query string. For list_projects: filter by title text and state (e.g. "roadmap
> is:open"). For list_project_items: advanced filtering using GitHub's project filtering syntax."*

A reader looking for the word "filter" finds one, attached to `list_project_items`, backed by a filter
syntax that in principle can express archived-ness. **A careless re-sourcing therefore flips
`archiveReachable` from `false` to `true` as a side effect of this change** — silently widening the ready
set, on the one field whose fail-closed absolute is most expensive to breach.

### 7.3 The two tightenings

1. **Explicitly about archived items.** A generic free-text filter or query parameter is **not** positive
   schema evidence, however capable the underlying syntax may be. *Capability the schema does not document
   is not schema evidence.* This is the same doctrine the field already applies to result sets — "never
   inferred from a result set" — extended to inference from an under-documented parameter. Both are
   inference dressed as observation.
2. **Attributable to the item-listing method.** The carrier schema is now **coarser than the method**: one
   schema, four methods, per-parameter prose saying which methods each applies to. An affordance documented
   for a *different* method of the same carrier establishes nothing about `list_project_items`. Without
   this, a hypothetical `include_archived` documented for `list_project_status_updates` would establish
   `true` for item listing.

Under both, live `projects_list` establishes **`false`** — which is exactly what the contract already
predicts for a GraphQL `ProjectV2.items` transport (L664–669), so the tightenings restore the intended
answer rather than inventing a new one.

### 7.4 The determination table, restated

| Established | Value |
|---|---|
| `projects_list`'s schema exposes an affordance **explicitly for including archived items**, documented as applying to the `list_project_items` **method** | `true` — the only route |
| `projects_list` resolved **with a schema in hand** exposing no such affordance | `false` — the expected case |
| nothing established: `projects_list` not present, the lookup never resolved, or **no schema was actually inspected** | `"unknown"` — fail-safe, never `true` |

The `unknown` row's old wording — *"presence came only from the loaded-inventory route with no schema
inspected"* — becomes near-vacuous once §5.1 establishes that a loaded entry carries a schema, so it is
re-phrased to the honest general condition: **no schema was actually inspected.**

Unchanged: three values, never null, never verdict-changing, never inferred from a result set,
`false`-and-`unknown` treated identically by consumers.

## 8. The record

```jsonc
{
  "serverName": "mcp-github-git37",              // never null                      [unchanged]
  "namespace":  "mcp__mcp-github-git37__",       // never null                      [unchanged]
  "verdict":    "ready" | "read-only" | "unavailable",                           // [unchanged]
  "present":    ["list_projects", "…"],          // required METHOD names, always an array
  "missing":    ["add_project_item", "…"],       // required METHOD names, table order, always an array
  "carriers":   { "projects_list": true,         // NEW — exactly three keys, booleans,
                  "projects_get":  true,         //       always an object, never null, never partial
                  "projects_write": false },
  "cause":      "…",                             // null ONLY when verdict is "ready"  [unchanged]
  "archiveReachable": true | false | "unknown"   // never null                      [domain unchanged]
}
```

### 8.1 Why `present`/`missing` stay method-level

Three options existed: carrier-level names, qualified `carrier.method` names, or method-level names.

- **Carrier-level** loses the `missing:`-carries-names rule's whole value — three nameable things instead
  of eight — and cannot express a method-level shortfall at all.
- **Qualified `carrier.method`** is expressible but mints a *new vocabulary* every consumer and every
  message must learn, for information the new `carriers` field already carries separately.
- **Method-level** keeps the existing eight-name vocabulary, its canonical order, its array discipline,
  and every downstream rule quantified over it — at the cost of needing `carriers` alongside.

Method-level won because the cost is one additive field and the benefit is that **nothing downstream has
to change**. The names simply mean *methods* now.

### 8.2 Why `carriers` earns its place on a seam that resists new fields

The record's discipline is severe — *"every field has a defined value under every verdict"*, *"the record
is a seam, so 'unspecified' is not an available answer"* — so a new field needs a reason no existing
field can serve.

It has one. `projects_write`'s **three** required methods all sit in **one** carrier. So:

| State | `present` | `missing` | Repair |
|---|---|---|---|
| `projects_write` absent entirely | five read | the three write methods | server-side: enable/upgrade toolset, or check token scope |
| `projects_write` present, its enum lacking all three | five read | the three write methods | **server-version mismatch — update the image** |

**Identical `present` and `missing`. Different repair.** No arrangement of the existing fields
distinguishes them, and `cause` is a *fixed string* per verdict rather than a probe result, so it cannot
either. `carriers` is the minimum addition that lets §9's repair table key on the distinction — which is
the whole reason the STOP message exists.

Its shape mirrors `statusOptionOverrides` and `mcpServerInvalid`: **always present, always its declared
type, never null**, so a consumer reads it without a presence or nullity check.

## 9. The STOP message

### 9.1 Label set: unchanged at seven

Seven labels, same order, same trailing unlabeled prohibition line. `carriers` gets **no** label, for the
same stated reason `archiveReachable` gets none — a record field consumers read, not a line the message
renders. Adding a label would breach an invariant the contract deliberately made greppable.

### 9.2 `found:` carries two counts under one label

This is the one per-label rule that gains substance rather than just re-wording, and it is the direct
lesson of the bug report that opened this epic:

| Rendering | What actually happened | Repair |
|---|---|---|
| `found: 0 of 8 methods, across 0 of 3 carrier tools` | no Projects surface at all | toolset disabled / token scope / wrong server |
| `found: 0 of 8 methods, across 3 of 3 carrier tools` | carriers present, enums unreadable or empty | **server-version mismatch** |
| `found: 5 of 8 methods, across 3 of 3 carrier tools` | read tier complete, write methods absent | token scope for writes, or image update |

Under a single count all three render `found: 0` / `found: 5` and are indistinguishable. The original
`/ptp:backlog` STOP said `found: 0` and sent its reader hunting a configuration that was never at fault —
a whole diagnostic session that one extra number would have short-circuited. Two counts, one label, zero
change to the invariant set.

### 9.3 The new repair row and its position

| Position | Situation | Why there |
|---|---|---|
| 1 | `LOOKUP_CAUSE` — the lookup never resolved | **unchanged**; still overrides everything below, because nothing was established about server *or* configuration |
| **2** | **every required carrier present, a required method absent from its enum** | **new.** Must sit above every configuration-keyed row: this is the one partial failure a configuration change **provably cannot fix**, so a row below `backlog.mcpServer`-set would match first and send the user to edit a correct configuration |
| 3–7 | the existing five rows | unchanged |

Its rendering names a **server-version mismatch** and directs the user to update the GitHub MCP server
image. It names **no** configuration key — the user named a server that is plainly there and plainly
serving Projects, so `/ptp:config` is not merely unhelpful, it is misleading. That is the same principle
the existing table already encodes: *name `/ptp:config` only where a configuration change can actually
help.*

The "every stopping branch has exactly one matching row, so `repair:` always has a defined value" property
is preserved: the new row's condition (all carriers present ∧ some method missing) is disjoint from
`LOOKUP_CAUSE` (nothing established) and from every row below it, all of which are reached only when a
carrier or the server itself is in question.

## 10. What is deliberately NOT changed

Enumerated because a rewrite of this size invites incidental drift, and each of these has an argument
attached that this change does not revisit:

| Untouched | Why |
|---|---|
| the whole `## Backlog configuration` section, all four keys, the layered reader, the completeness verdict, the `mcpServerInvalid` carve-out | `0047_02`'s territory |
| tool-namespace derivation, the evidence table, `sanitize`/`namespace`/`fullName` | correct and independently evidenced |
| the official-server constant `github` | correct; a rename is still a one-line correction |
| **No fuzzy matching, ever** | strengthened by this change, not weakened — the closed set now covers two vocabularies |
| literal-namespace containment | the dispatch rule is its sibling, not its replacement |
| the three verdicts and their names | the tier gate is preserved, so the verdict set is |
| `LOOKUP_CAUSE`'s fixed string and its precedence | it concerns the lookup, not the shape |
| corroboration's best-effort / skippable posture | unchanged |
| once-per-invocation memoization, never persisted | unchanged |
| STOP scoping, never-proceed absolute, the legacy-`openspec/backlog.json` prohibition | unchanged |
| `openspec/specs/github-projects-mcp/spec.md` itself | never hand-edited; `/ptp:archive` syncs the delta |
| everything under `~/.claude/plugins/cache/ptp/` | a mirror, overwritten on plugin update |

## 11. Non-obvious wiring worth knowing before implementing

1. **The skill's YAML `description` contains the defect.** L3 says *"the closed two-tier eight-tool
   Projects v2 required set"*. It is a single long line and is what the skill index surfaces, so leaving
   it stale ships a contract whose own description contradicts it.
2. **`commands/backlog*.md` and `skills/ptp-backlog-write/SKILL.md` need no edit.** Grepped: they name no
   bare verb, because they already take the namespace and the verdict from the record. That is the
   existing containment rule working, and it is why the propagation surface is two files rather than
   eight.
3. **The only bare-verb reference outside the transport skill is one sentence** —
   `skills/ptp-backlog/SKILL.md:364`, *"`list_project_fields` already returned the board's `Status`
   options."* It must be reworded to name a **method**, and must **not** grow transport detail: the
   ownership split forbids `ptp-backlog` restating the transport contract.
4. **`openspec/specs/` has exactly one file naming any Projects tool** — `github-projects-mcp/spec.md`.
   The `backlog` and `backlog-github-projects` capabilities name none, so the spec delta touches one
   capability.
5. **`>= 3` fits under every current lookup default**, so an implementer may reason that the
   anti-truncation section is now dead and delete it. It is not: the floor is a property of the
   **mechanism**, and the count may move again. The section stays, restated at three, with that sentence
   attached.
6. **`projects_get` requires only `method`** while `projects_list` and `projects_write` also require
   `owner`. Recorded here because it is visible in the same schemas this slice reads, and deliberately
   **not acted on** — argument shape is `0047_03`/`0047_04`'s question.

## 12. Verification strategy

The repository has **no test framework** and this change adds no code, so verification is:

- **Grep assertions** — each written to fail before its edit and pass after (`tasks.md`, one per task).
  They cover the presence of new invariants (`>= 3`, `` `method` enum ``, `carriers`, the generic-filter
  exclusion) and the **absence** of falsified ones (`>= 8`, `Honest caveat`, *"resolved `list_project_items`
  tool"*, *"Eight required Projects tools"*).
- **A hand-walk of the algorithm against §Live evidence** — three carriers established, all eight required
  methods enumerated, no read-tier or write-tier method missing → **`ready`**. This is the observable
  inverse of the `found: 0` in `analysis.md`, and it is the single most convincing review artifact this
  change can produce.
- **`npx -y openspec validate 0047_01_backlog-projects-tool-shape-mismatch --strict`.**
- **`git status --short`** confirming the blast radius is three source files plus this change folder, and
  that nothing is committed.

## 13. Rollback

`git checkout -- skills/ptp-github-projects-mcp/SKILL.md skills/ptp-backlog/SKILL.md README.md` restores
the previous contract byte-for-byte. Nothing outside the working tree is touched: no MCP server is
reconfigured, no `.claude.json` edited, no plugin cache written, no board data read or written, and the
shipped spec is not modified until `/ptp:archive` syncs the delta — so reverting before archive leaves the
shipped spec correct by non-modification.

The one non-reverting consequence is that rollback **restores the bug**: a preflight that returns
`found: 0` against every live GitHub MCP server. Tasks 1–9 are one contract and must land or revert
together; Tasks 10–11 (documentation propagation) are independently revertible, at the cost of temporarily
breaking the dispatch rule's documentation-binding clause.
