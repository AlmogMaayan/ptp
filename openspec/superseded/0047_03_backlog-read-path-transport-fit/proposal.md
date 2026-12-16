# Proposal — `0047_03_backlog-read-path-transport-fit`

## Why

Slice `0047_01` re-addresses the backlog's required-tool table onto the three consolidated Projects
carriers, which establishes that the transport is **callable** — and establishes nothing about whether
the data `ptp-backlog`'s contract depends on actually comes back. A carrier-by-carrier audit against
the live fetched schemas shows **five of the ten entry slots are unreachable**, a sixth (`status`) is
returned only if the read explicitly asks for it and today's protocol never does, and the archived
tier is unreachable — so without this slice `/ptp:backlog` would render every card as having no change
links, no notes and no run baseline, and would report every entry healthy, which is a false negative
indistinguishable from a correct answer.

## What Changes

- **BREAKING** The READ protocol's board steps are rewritten onto the consolidated carriers: the
  `Status` field list is fetched **first** and **paged to exhaustion**, its **field id** is passed to
  the item fetch via `fields`, and the item fetch pages by cursor — without which no item returns any
  field value at all and every entry reads as having no `status`.
- **BREAKING** The item **body** is bound as **unreachable**: `description`, `changeEpics`,
  `attributionWarnings`, `runBaseline`, and `notes` are covered by the unavailable mask on every entry,
  under a new second cause that raises **no problem code** and is never merged with the malformed-block
  cause.
- **BREAKING** `archiveReachable` is bound **`false`** for this transport — a general-purpose `query`
  filter is not an include-archived affordance — so the read runs under degraded scope on every
  invocation, the **ready set is withheld on every invocation**, and `/ptp:backlog-run` refuses on its
  first recomputation and never takes an epic.
- The handle table's cells acquire concrete bindings: `nodeId` from the payload's node id, **`itemId`
  from the payload's numeric item id** — the address every item-scoped method takes — `contentType`,
  and `isArchived` from the archived stamp.
- An item payload carrying **no node id, or no numeric item id**, is `unparseable-file` (fatal); the
  numeric handle is **never** substituted for the entry's identity.
- The project **URL** renders `unavailable` on every path including a successful read, and is never
  composed; the version marker's **readme** limb is inert, and the assumed-v1 rendering says so.
- `/ptp:backlog`'s stale flag reports staleness as **undeterminable** and its recommendation as
  **not computed** where the inputs are masked, instead of rendering "not stale" / "nothing to
  continue".

## Context

`skills/ptp-backlog/SKILL.md` maps ten entry-model slots onto five board carriers: the `Status`
SINGLE_SELECT, the item's title, the item's **body** (whose prose is `description` and whose
sentinel-fenced block carries four more slots), and the two board stamps. Its READ protocol fetches the
project, then "every item page to cursor exhaustion", then maps the carriers. That protocol was
written against a designed transport, never a live one — the same provenance as the eight-tool table
slice `0047_01` is replacing, and `openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/analysis.md`
records the caveat materializing.

Against the live consolidated schemas the gap is concrete and one-directional. `list_project_items`
and `get_project_item` state that without `fields` or `field_names` **"only titles returned"** — and
the read passes neither, so `Status` never arrives and every entry would raise `malformed-entry` on
`status`. The item payload carries no body on any content type, so five slots have no carrier at all.
The project payload carries `short_description` but no `url` and no `readme`, so one header value and
the version marker's fallback limb have no source. The only item-listing input that could widen the
result set to archived items is a free-text `query` filter whose grammar the schema does not
enumerate, which `ptp-github-projects-mcp`'s own fail-closed rule does not admit as an
include-archived affordance. What *does* come back cleanly: the node id, the numeric item id, the
content type, the archived stamp, the title, and both board stamps.

This slice binds each of those findings into the contract's existing honest-failure machinery — the
unavailable mask, the degraded-scope rule, `unparseable-file`, and the `unreachable-store` outcome —
rather than inventing a new vocabulary or an optimistic default, and it changes `skills/ptp-backlog/SKILL.md`,
`commands/backlog.md`, and `skills/ptp-backlog-run/SKILL.md` only.

*Part of splitting the epic-0047 GitHub Projects backlog transport fix into slices
`0047_01_backlog-projects-tool-shape-mismatch`, `0047_02_backlog-config-gate-enforcement`,
`0047_03_backlog-read-path-transport-fit`, `0047_04_backlog-write-path-transport-fit`. This slice
depends on `0047_01_backlog-projects-tool-shape-mismatch`; slice
`0047_04_backlog-write-path-transport-fit` depends on it.*

## Goals

1. The READ protocol names the exact methods, inputs, and pagination the resolved transport requires,
   and the `Status` field value is actually returned.
2. Every unreachable carrier is routed through the unavailable mask or through an existing fatal
   outcome — never through an invented empty value, and never through a problem code that blames the
   board for a transport limit.
3. The three open questions are **bound**, not deferred: `archiveReachable` = `false`; the body is
   unreachable; the transport carries both identifiers and the handle table splits their roles.
4. No consumer renders a false negative: staleness, the `changeEpics` cell, and the recommendation all
   report unavailability rather than emptiness.
5. `/ptp:backlog-run`'s refusal states that the ready set is withheld for the whole invocation and what
   would lift it, and is never reported as clean exhaustion.
6. The four-code problem vocabulary is unchanged; no fifth code and no new verdict is introduced.

## Non-goals

- **The required-tool table and the capability preflight** — slice `0047_01`. This slice consumes the
  preflight record and changes neither the table nor the algorithm, and it does **not** edit
  `skills/ptp-github-projects-mcp/SKILL.md` at all: the `archiveReachable` determination rule already
  yields `false` on the live schema, so this slice *applies* the rule rather than amending it, and
  leaving the file alone avoids colliding with slice 01's concurrent rewrite of it.
- **The configuration-completeness gate and board-identity provenance** — slice `0047_02`. READ step 0
  is untouched.
- **Every write** — slice `0047_04`. No write sequence, journal, re-read, transition, guard, or
  writer refusal is designed here; the write-path consequences of the body being unreachable and of
  the numeric-address binding are *stated* under **Impact** and designed there.
- **Redefining the ready set to exclude archived entries.** It would restore `/ptp:backlog-run`, and it
  is deliberately not taken here — see **Alternatives considered**.
- **Any change to the entry model, the status enum, the transition table, the recovery machinery, the
  four problem codes, or the identity rule.** This slice reconciles the read with its transport; it
  does not re-open the model.
- **Board setup documentation** (`README.md`) and any migration: nothing a user has done to their board
  becomes wrong.

## Alternatives considered

**A. Read the `query` filter as an include-archived affordance and set `archiveReachable: true`.**
*Risk:* highest available — a wrong `true` costs the backlog runner **executing the wrong epic**,
discovered late, because an archived `ready` entry belonging at the head of the canonical order would
be silently missing. *Effort:* lowest — one line. *Reversibility:* poor; the damage is a wrong run, not
a wrong render. *Blast radius:* the runner. **Rejected.** A filter narrows where an include-archived
input widens; the schema does not enumerate the filter's qualifiers, so it documents nothing; and the
only way to confirm it is to call and count, which is exactly the "never inferred from a result set"
prohibition — a board with no archived cards is byte-identical to an archive-limited fetch. The chosen
`false` costs a withheld ready set, which is loud, honest, and repaired by a transport property rather
than a contract edit.

**B. Fetch item bodies out of band via `issue_read` / `pull_request_read` on the same server.**
*Risk:* moderate but structural. *Effort:* high — an N+1 call per item on a read that already pages.
*Reversibility:* good. *Blast radius:* slice 01's required-tool table, plus the entry model.
**Rejected** on three grounds: it widens a table this slice does not own; it **cannot cover
`DraftIssue`** items, whose bodies are reachable only through GraphQL, and draft issues are the
ordinary card type on a ptp board; and it would therefore split entries into **two reachability
classes by content type** — an issue-backed entry with a full ten-field model beside a draft-issue
entry with five masked slots — which is exactly the distinction *"every board item is an entry"* and
*"there is no unmanaged-item concept"* exist to prevent. Recorded as a named future seam.

**C. Default the five body-carried slots to their empty values.** *Risk:* highest of all — silent.
*Effort:* zero. *Reversibility:* irrelevant; the damage is to what users believe. *Blast radius:* every
consumer. **Rejected outright** by `ptp-backlog` §*`unavailable` is not empty*: defaulting makes an
entry **assert** that it holds no undispositioned warning and links to no change epic — claims a card
whose body was never fetched supports even less than one whose block failed to parse.

**D. Raise `malformed-entry` on `description` for every entry instead of masking.** *Risk:* moderate.
*Effort:* low. *Reversibility:* good. *Blast radius:* every board's problem table. **Rejected.** An
unreachable body is a **transport capability limit, not a document defect** — the identical doctrine
*Degraded scope* already applies to archived items. It would withhold the ready set for a false
reason, mark every board defective, and put a repair instruction in front of a user with nothing to
repair.

**E. Redefine the ready set to exclude archived entries, dissolving the withholding condition.**
*Risk:* moderate and **semantic** — archiving a card would silently stop it being run. *Effort:* low.
*Reversibility:* high — one predicate. *Blast radius:* the ready-set definition and every citation of
it. **Sound, and deliberately not taken here.** It is the only route that restores `/ptp:backlog-run`
without weakening a safety property, but it changes `ptp-backlog`'s ready-set predicate — stated as *"a
single equality on `status`"* gaining *"no second disjunct"* — and changes *"an archived item is an
ordinary entry"*. That is a change to the backlog **model**, not a reconciliation of the contract with
its **transport**, and bundling it here would hide a behavior change inside a bug fix. The full
argument is written out in `design.md` §2.4 so a later change can take it deliberately.

**F. Refuse the read outright — declare the transport unable to drive the backlog contract.** *Risk:*
low. *Effort:* low. *Reversibility:* high. *Blast radius:* the whole feature. **Rejected** by the
contract's own doctrine: *"a view that refuses over a limit it can describe is useless."* Node id,
title, status, both stamps, the board identity and the option advisory are all genuinely reachable, and
a board mirror over them is useful. Writers are a different matter, and their refusal is slice 04's.

**The chosen approach** — bind every finding into the existing mask / degraded-scope / `unparseable-file`
/ `unreachable-store` machinery — wins because it adds **no** new problem code, **no** new verdict and
**no** new vocabulary; every degradation it introduces is loud, attributed to the right cause, and
lifts automatically when a better transport reports a better schema.

## Design

Summary; `design.md` carries the evidence, the quoted schemas, and the exact replacement text.

**The read dispatch** (`design.md` §6). Three board calls, in this execution order:
`projects_get { method: "get_project" }` for the title and `short_description`; then
`projects_list { method: "list_project_fields", per_page: 50 }` **paged to exhaustion**, over which the
contract's own case-insensitive whitespace-trimmed normalization establishes `Status`'s presence, its
SINGLE_SELECT type, any normalized-name collision, its **field id**, and its option names; then
`projects_list { method: "list_project_items", fields: [<that field id>], per_page: 50 }` **paged by
`after` = the previous page's `pageInfo.nextCursor`**. The field read must page because a board with
more than fifty custom fields would otherwise truncate and produce a **false fatal `malformed-file`**
against a good board — the analogue of `ptp-github-projects-mcp`'s own anti-truncation rule.

**`fields`, never `field_names`** (`design.md` §6.3). Two reasons; the second is the non-obvious one.
`field_names` resolves server-side under unspecified matching semantics, and this contract owns a
specific normalization it may not delegate. And *"names that fail to resolve return a structured
error"* — so a board with **no `Status` field**, which must be a fatal `malformed-file` naming the
carrier, would instead arrive as a tool error, and a post-preflight tool error is the
**`unreachable-store` outcome**. One condition, two renderings, decided by nothing but which input was
passed. Resolving the id from the field list keeps that decision board-side and never reaches the item
call.

**The unavailable mask gains a second cause** (`design.md` §3). `body-unreachable` covers five slots on
every entry, raises no problem code, and is reported **once** in the scope note rather than per entry.
It is never merged with the malformed-block cause: that one names an entry and points at repairing a
card; this one names the transport and offers the user nothing to repair. Three consumers are rewired
so none emits a false negative — staleness becomes **undeterminable**, the `changeEpics` cell renders
`unavailable`, and the recommendation is **not computed** with its missing input named.

**The handle table** (`design.md` §4). `nodeId → { itemId, contentType, isArchived }` keeps its shape
and gains bindings: the node id is the **identity** (the entry's `id`, the copy-paste column,
`/ptp:backlog-edit`'s target); the numeric item id is the **address** every item-scoped method takes,
so `itemId` becomes required rather than decorative and the table becomes a required input to every
write. Neither is ever substituted for the other, and a payload carrying neither is `unparseable-file`
— fatal, board-level, naming the item by whichever identifier it does carry. `isArchived` is the
archived stamp's presence.

**Archive** (`design.md` §2). `archiveReachable` = `false`, applied from `ptp-github-projects-mcp`'s
existing rule without amending it. Degraded scope therefore holds permanently, the ready set is
withheld on every invocation, and `skills/ptp-backlog-run/SKILL.md`'s existing withheld-ready-set
refusal — which already exists and already forbids reporting exhaustion — is amended only to say that
it fires on the first recomputation, is the run's terminal state, and names what would lift it.

**Project metadata** (`design.md` §5). The URL renders `unavailable` on every path and is never
composed from owner/type/number. The version gate's `readme` limb is inert; every **refusing**
direction of the gate survives via `short_description`, so only the fallback is lost, and the assumed
case renders `1 (assumed — no version marker in the board's short description; the project README is
not reachable through the resolved transport)`.

**Non-obvious wiring**, collected: the field read runs **before** the item read because the field id is
an input to it, while the step labels `2` / `2b` / `3` are deliberately **not** renumbered because
other prose cites them; every `malformed-file` decision happens at the field step, before any item call,
so a board defect can never be laundered into a transport error; and `isArchived` will be uniformly
`false` under `archiveReachable: false`, which is *consistent* rather than a claim that no archived
items exist — the empty board-archived list must never render as "no archived entries".

## Risks & edge cases

| Case | Handling |
|---|---|
| **Empty board** | unchanged — the required field present with no items is still the only route to "no entries yet"; the degraded-scope and unreachable-body notes still render |
| **Boundary: >50 custom fields** | the field read pages to exhaustion; without it a truncated page missing `Status` is a **false fatal** against a good board |
| **Boundary: >50 items** | the item read pages via `after` / `nextCursor`; an incomplete loop is `unreachable-store`, never a short board |
| **Pagination failure mid-loop** | `unreachable-store`, carrying the method and the transport error — never a partial document |
| **`Status` field absent** | `malformed-file`, fatal, decided from the field list before any item call; never a `field_names` structured error and never `unreachable-store` |
| **`Status` present, wrong type** | `malformed-file`, fatal |
| **Two fields normalizing to `Status`** | `malformed-file`, fatal, naming both — unchanged |
| **Item with no `Status` value** | `malformed-entry` on `status` — the genuine unset state, now unambiguous because the read always asks for the field |
| **Item payload with no node id** | `unparseable-file`, fatal; the numeric handle is never substituted |
| **Body unreachable** | five slots masked board-wide, no problem code, reported once; three consumers rewired so none reports emptiness |
| **Archived items unreachable** | ready set withheld every invocation; the runner refuses on its first recomputation and never reports exhaustion |
| **Version marker above the supported version** | still `unsupported-version`, fatal — found in `short_description`, so the refusing directions survive the readme's loss |
| **A future transport returning bodies or archives** | both facts are schema-derived at preflight; the mask lifts and the ready set returns with **no contract edit** |
| **Over-reading the corroborating source** | every rule is written against the fetched schema; the server source is cited as Tier-2 corroboration only, and where the two disagree the schema wins |

## Impact

**Affected spec capabilities.**

- `openspec/specs/backlog/spec.md` (35 reqs) — the read protocol, the tolerant read's mask, the
  identity requirement's construction claim, and the handle table.
- `openspec/specs/backlog-github-projects/spec.md` (16 reqs) — the carrier mapping, the handle-table
  requirement, `/ptp:backlog`'s rendering, and the degraded-scope requirement.
- `openspec/specs/backlog-run/spec.md` (25 reqs) — the withheld-ready-set refusal's permanence and its
  distinctness from exhaustion.
- `openspec/specs/github-projects-mcp/spec.md` — **not** touched; the `archiveReachable` determination
  rule is applied, not amended.

**Backwards compatibility.** Behaviorally breaking for anyone whose board this transport reaches:
`/ptp:backlog` renders five entry slots as `unavailable` where it previously implied values, and
`/ptp:backlog-run` refuses instead of starting. Nothing about a user's **board** becomes wrong, no
setup step changes, no migration is required, and no stored data is affected — the change is entirely
in what ptp claims it knows. Every degradation is reversed by a transport improvement rather than by a
user action.

**What slice `0047_04` inherits from the handle-table decision** — stated unambiguously, because it is
this slice's output and that slice's input:

1. **Every write addresses an item by the numeric `itemId` from the handle table, never by the node
   id.** The item-addressing inputs are typed `number`; an opaque node-id string is a type error, not a
   near-miss.
2. **The handle table is a required input to every write**, not an optional convenience — it is the
   only route from an entry's `id` to a callable address.
3. **The node id remains the entry's identity** and the reported/rendered identifier; the two are never
   substituted for each other in either direction.
4. **A creating write must capture `node_id` from the creation response** under the same fail-closed
   rule (`unparseable-file` when absent), and must confront that the item-adding method takes a
   repository issue or pull request rather than creating a draft issue. Flagged, not decided.
5. **The body-preservation obligation cannot be met** under a transport that does not return bodies:
   a composing write would delete every card's prose and metadata block. Slice 04 owns the writer's
   refusal; this slice establishes only that a writer which must preserve the body cannot proceed, and
   that the mask does **not** make the store writer-ineligible.

## Success criteria

Provable during review, without calling any Projects tool:

1. `skills/ptp-backlog/SKILL.md`'s READ block names `get_project`, `list_project_fields`, and
   `list_project_items`; passes `fields` (not `field_names`) to the item fetch; states `per_page` and
   the `after` / `nextCursor` loop for **both** paged reads; and states that the field read precedes
   the item read while the step labels are not renumbered.
2. The same file carries a body-unreachability subsection that masks **five** named slots, raises no
   problem code, distinguishes its cause from the malformed-block cause in a table, and states that a
   writer needing to preserve the body cannot proceed while the store is **not** writer-ineligible.
3. The same file's handle-table paragraph binds `nodeId` to the payload node id, `itemId` to the
   payload **numeric** item id, and states that `itemId` is required and the table a required input to
   every write; and the entry-object section replaces the "satisfied by construction" claim with the
   `unparseable-file` fail-closed rule.
4. The same file's degraded-scope section states that a filter input is not an include-archived
   affordance, that the affordance may not be established by trial, that the withholding is therefore
   permanent under this transport, and that the repair is a transport property rather than a contract
   edit.
5. `commands/backlog.md` renders the project URL `unavailable` on every path and forbids composing it;
   renders the readme-unreachable assumed-version wording; reports staleness as **undeterminable** and
   the recommendation as **not computed** under the mask; and carries the two new scope-note items.
6. `skills/ptp-backlog-run/SKILL.md`'s withheld-ready-set paragraph states the refusal fires on the
   first recomputation, is the run's terminal state, names what would lift it, and is still not clean
   exhaustion.
7. `npx -y openspec validate 0047_03_backlog-read-path-transport-fit --strict` passes.
8. `rg -n "mcp__" skills/ptp-backlog/SKILL.md commands/backlog.md skills/ptp-backlog-run/SKILL.md`
   returns nothing, and the four problem codes are the same four.
9. `git diff --name-only` lists only the three implementation files plus this change folder — no
   `skills/ptp-github-projects-mcp/SKILL.md`, no write-path file, no `README.md`, no
   `openspec/specs/**`.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0047_03_backlog-read-path-transport-fit\brainstorm.md`
- `E:\git\AlmogMaayan\ptp\openspec\changes\0047_03_backlog-read-path-transport-fit\design.md`
- `E:\git\AlmogMaayan\ptp\openspec\changes\0047_01_backlog-projects-tool-shape-mismatch\analysis.md`
  (the prior diagnostic; read, not modified)
