# 0041_02_backlog-store-abstraction

## Why

`skills/ptp-backlog/SKILL.md` is 1167 lines and is the single source of truth for **everything** about
ptp's epic backlog. Twelve concerns live in it side by side with no seam between them. Eight are
**semantics** — the thirteen-field entry model, the nine-code problem vocabulary, `BK-NNNN` allocation,
the ready set, dependency detection, the status transition table, its guards, and the
recovery/reconciliation machinery. Four are **storage** — the `openspec/backlog.json` path, the version
gate, the tolerant-read/canonical-write serialization, and the whole-file read-modify-write IO protocol.

The parent request is a **GitHub Projects** backlog backend. Adding one against today's structure means
`if system == github-projects` branches sprayed through a document whose organizing principle is
*stated exactly once* — the enumeration drift ptp's config contract already forbids. Ten independent
places would each grow a second case and the ninth would be forgotten, in prose no compiler checks.

So the seam has to exist **before** any second backend does, and it has to be installed with **zero**
behavior change so that its correctness is checkable on its own terms rather than tangled with a new
integration's.

## What Changes

- `skills/ptp-backlog/SKILL.md` becomes the **backend-agnostic core**: it keeps all eight semantic
  bodies unchanged and loses the four storage bodies.
- It **gains two sections**: `## Store operations` (two backend primitives, **two backend capability
  declarations**, four core operations, and the closed six-row write-point table) and `## Backend
  resolution` (the one-row backend registry, the once-per-invocation resolution citing `0041_01`'s
  `backlog.system`, and a non-silent refusal for an unregistered value).
- The interface carries **two capability declarations a backend makes about itself** —
  `dependencyTracking: true|false` and `atomic: true|false` — and the core's capability-dependent rules
  are scoped to them **once** rather than restated per backend. `local-files` declares **`true` for
  both**, so nothing about it changes; a backend that declares neither is held to both in full.
  - **`dependencyTracking: false`** takes a backend out of the dependency graph entirely: the three
    dependency fields (`dependsOn`, `dependencyEvidence`, `dependencyRejected`) are neither read nor
    written (absent or ignored — *not* defaulted to empty and then enforced empty), the five-phase
    dependency-detection process is **never invoked** against it, and the **ready set is redefined** as
    *the `pending` entries in ascending `BK-NNNN` order* — the next one in line — because there is no
    graph to filter against. Both GitHub Projects systems (`global-github-projects`,
    `custom-github-projects`) will declare it. The **thirteen-field schema does not fork**: the backend
    declares which fields it tracks.
  - **`atomic: false`** is a **declared exception** to `write-document`'s *one durable operation, never
    partially* guarantee: the backend is exempt from atomicity and owes a four-part substitute instead —
    an ordered write sequence with the `status` write dispatched **last**, an explicit partial-failure
    report, a re-read-before-write rule (pre-dispatch snapshot plus pre-write check), and **fail-stop
    only** with no compensating writes. `0041_05_github-projects-write-path` is its **first and currently
    only** consumer; this slice **accepts** that already-written design as a legitimate realization rather
    than authoring one.
  - Both are **capabilities of the backend, not user configuration**. `0041_01`'s config keys are
    **unaffected** and need no change.
- The **read path is additive rather than fatal-only**, in four parts sibling slices gate on:
  - `read-document` may return **backend-discovered problems** drawn from the same nine codes **alongside**
    the document (today's local-files behavior for a malformed-but-readable store), which the core merges
    into its own list and orders by the core's sort key — **and additively**: a fatal finding that
    *precludes* a document stays returnable with **no** document beside it. The `malformed-entry` condition
    cell admits "plus any condition the resolved backend reports".
  - A backend **reporting a `malformed-entry` it discovered on an entry's own serialized body** MAY
    additionally carry an **`unavailable` mask** out of `read-document` — an enumeration
    naming the affected entries and fields, never a substituted field **value** — and a masked field is
    **rendered** as unavailable rather than defaulted to its schema empty value. The mask is deliberately
    tied to that reported problem rather than offered for any unreadable field: `0041_04` § 5.1 states the
    same bound (*an entry field is marked unavailable **only** as a consequence of a `malformed-entry` the
    backend reported*), and a free-floating mask would be a second, unreported field state.
  - The reserved store-unreachable outcome is stated as **document-less**, with the exact masking rule:
    nothing is fabricated in a document's place, every computation defined over document *content* is
    withheld, and nothing that does not depend on content (the store's identity, the outcome's own detail,
    the recommendation) is suppressed on that account.
  - **`load` propagates every document-less result** — both the document-less fatal problem and the
    unreachable-store outcome — performing no validation and no computation and inventing no placeholder
    document, exposing each as a result distinct from "document + problems", from "no backlog yet", and
    from each other.
  - The **exactly-two-primitives** rule and the **reserved-outcome** sentence are scoped so a backend
    registering **only its `read-document` half** is a legitimate **intermediate** state: the two-primitive
    rule bounds *which* primitives a backend may supply, the reserved outcome's reporting obligation
    attaches **per primitive supplied**, and `commit` **refuses non-silently** — naming the backend and the
    unshipped primitive — while `write-document` is absent.
- **Two pre-existing "one-write" command requirements are backend-scoped to `atomic: true`.** The
  published *`/ptp:backlog-edit` edits exactly one backlog entry in exactly one write* and
  *`/ptp:backlog-add` creates one backlog entry from a free-text request* (its *single whole-file write*
  clause) are each MODIFIED so their absolute one-write language holds for an `atomic: true` backend —
  `local-files` unweakened, one published sentence preserved **verbatim** under the scope and
  the remaining one-write clauses reworded without weakening (*Success criteria* 12) — while an
  `atomic: false` backend satisfies it through the declared
  substitute contract. Both stay **exactly one** `commit` on **exactly one** entry either way; only whether
  that `commit`'s `write-document` is one durable operation or the ordered sequence differs.
  - **The wider *"in the same write"* clause class is deliberately NOT scoped here**, and the boundary is
    stated rather than left to be discovered. This slice scopes only the **two** requirements whose *subject
    is* the one-write rule. It does **not** touch the *in the same write* clauses living inside **other**
    requirements — the status transition table's `runBaseline`-on-take clause, guard 2's mandatory
    `runBaseline` clear, and the *every settling edit clears `runBaseline` in the same write* rule (the
    out-of-enum `status` repair included). Those clauses are about **co-location of two mutations in one
    write**, and the `atomic: false` substitute contract preserves their **ordering** (every payload write,
    a `runBaseline` clear included, is dispatched before the `status` write) but **not** their co-location
    in a single write — an ordered sequence is by construction more than one write, and `0041_05`'s § 1.6
    maps exactly these clauses onto **two** dispatched writes. So the gap is real rather than notational:
    their **wording is still unconditional, this slice has not amended it**, nothing here discharges them,
    and whether they need their own scoping is left open rather than pre-empted. It is therefore a
    **separate, still-open item**: the one
    `0041_05_github-projects-write-path`'s task 1.2b gates on, which that slice explicitly warns must not be
    treated as discharged by the two requirements scoped here. The two scoped requirements are **not** to be
    read as having covered the class (`design.md` § 10; `tasks.md` 7.12's closing *Verify*).
- A **third capability note** (not a third boolean) lets a backend declare `updatedAt` — or another
  timestamp field — **store-maintained** where the store owns the stamp and accepts no
  application-supplied value: the core's bump-on-changed-entries obligation is then discharged by the
  store's own timestamping, and a writer sending no value for that field has **not** written partially.
  `local-files` sets `updatedAt` explicitly, declares nothing here, and is unaffected.
- **New skill** `skills/ptp-backlog-store-local-files/SKILL.md` receives the four storage bodies
  near-verbatim, plus a *Fatal-condition mapping* section supplying the conditions behind the core's
  three fatal problem codes.
- Six rules stay in the core although they sit inside relocating sections — canonical-write rule 7
  (`updatedAt` only on changed entries), *Never a blind write*, the no-locking posture, the
  never-rely-on-version-control durability consequence, the **not-an-OpenSpec-artifact** obligation, and
  the **ignore-rule non-mutation** obligation (ptp never adds, modifies, or removes a `.gitignore` or
  `.gitattributes` rule covering the backlog store, and whether the store is tracked stays the host
  repository's decision) — because each is an obligation **every** backend owes. (The first three concern
  *writing* and are the trio the spec delta names as such; the fourth is a durability posture, the fifth
  an OpenSpec-integration posture, and the sixth the durability posture's own **premise**, each stated
  separately there. The fifth and sixth cannot be filed under `local-files` even though their text sits in
  the relocating `## The file`: the fifth because the delta states it *"under any backend"*, and the sixth
  because it is what the never-rely-on-version-control consequence follows *from* — splitting premise from
  consequence across the seam is what left a dangling cross-reference in the first place, and it would
  release a future backend to start editing the host repository's ignore rules. `tasks.md` 1.3 registers
  all six.)
- Separately from those six, **four rules legitimately appear on both sides of the seam** as
  *interface/mechanism pairs*: the core states the obligation at the interface, the backend states its
  realization. They are *Never a blind write*, `read-document` creating nothing, `write-document`
  creating the store on demand, and `write-document` never being partial. This is **not** the
  double-ownership drift the change guards against — the core sentence names no file and the backend
  sentence restates no obligation — but from a grep it looks identical to it, so `tasks.md` 1.3 registers
  all four with both sentences quoted and task 7.1 exempts exactly those four and no others.
- Five command files and two sibling skills have their **citations re-pointed** for the four storage
  concerns; every semantic citation is untouched.
- `README.md`'s skills table gains a row and rewrites one; its `### Backlog` command-reference entries'
  three storage phrasings get the same reframing the command files get; and its `## Configuration`
  subsection's `backlog.*` not-yet-consumed note is retired — this slice is `backlog.system`'s **first
  consumer** (see *Impact* § *First consumer*).
- **Nothing else.** No second backend, no schema change, no config key, no new command, no behavior
  change under default config.

## Context

ptp is a Claude Code plugin whose contracts are prose skills an agent executes; there is **no test
framework** in this repository and `scripts/` holds two utilities, not contract. The backlog epic was
built as `0036_01` (contract + read-only view), `0036_02` (add + detection), `0036_03` (edit +
recovery), `0036_04` (runner) and `0038_01` (continue), which is how one skill came to hold twelve
concerns: each slice correctly added its body to the single owner rather than duplicating a rule.

The precedents this slice copies are already in the repository. `ptp-agent-roles` is a resolver that is
*also* the thing consumers cite — the shape of the resolution seam. `ptp-codex-mode` owns a gate whose
non-silent-skip rule ~10 orchestrators reference and none restates — the shape of the unregistered-value
refusal. `ptp-parallel-fanout` shipped a complete contract one slice ahead of any consumer — the shape of
shipping an interface ahead of its second implementation.

`openspec/backlog.json` does not exist in this repository (no backlog writer has run here), so there is
no live file whose bytes could serve as a regression baseline; verification is a rule inventory, a
constructed fixture round-trip, and a per-command resolved-contract comparison.

Part of splitting the GitHub-Projects-backlog request into slices 0041_01_backlog-system-config, 0041_02_backlog-store-abstraction, 0041_03_github-projects-mcp-dispatch, 0041_04_github-projects-read-path, 0041_05_github-projects-write-path, 0041_06_github-projects-runner-wiring. This slice depends on 0041_01_backlog-system-config.

## Goals

1. Every storage-independent backlog rule is stated **once**, in a place no backend can contradict.
2. Every storage-specific rule is stated **once**, inside a named backend.
3. The set of store operations every `/ptp:backlog*` command routes through is **written down and
   closed** — four read/write operations over two backend primitives, plus six named write points.
   Every rule a backend might legitimately not satisfy is scoped to a **declared capability**
   (`dependencyTracking`, `atomic`) stated once in the core, so no core rule is ever false under a
   registered backend and no backend has to restate the consequences of differing.
4. Exactly **one** place in the repository maps a `backlog.system` value to an implementation.
5. Under default config, every backlog command resolves to **byte-identically** the rules it resolves to
   today — verifiable by rule inventory, fixture round-trip, and per-command citation comparison.
6. Adding a backend in `0041_03`–`0041_05` is **additive**: one sibling skill file carrying its two
   capability declarations, plus **one registry row per registered `backlog.system` value** — two rows,
   since `0041_01`'s enum carries two GitHub variants (`global-github-projects`,
   `custom-github-projects`) — touching no semantic section.

## Non-goals

- **No second backend.** No GitHub Projects, MCP, GraphQL, network, or auth prose lands here.
- **No schema change**, no field added or removed, no `version: 2`, and **no second field-schema
  variant** — `dependencyTracking: false` is a statement about a *backend*, not about the model.
- **No ordered-write-sequence design.** The `atomic: false` exception states the **shape** an acceptable
  substitute must have and accepts `0041_05`'s as satisfying it; it authors no stage list, no mutation, no
  retry policy, and no report format.
- **No config key for either capability** — no override, no per-invocation token; a backend declares them
  in its own skill.
- **No config key** — `backlog.system` is `0041_01`'s and is cited, never restated.
- **No new command**, and no change to any command's arguments, output sections, model target, branch
  guard, or `ptp-run-at-model` posture.
- **No executable store module** and **no test framework** introduced.
- **No locking.** Concurrency stays out of scope exactly as today.
- **No migration**, no conversion tool, no dual-write, no compatibility shim — there is one backend.

## Alternatives considered

### A. One skill, internally split into Part A / Part B *(rejected)*

Keep both layers in `skills/ptp-backlog/SKILL.md` under two labelled parts, with the same
store-operations section and the same seam.

- **For:** zero citation churn — every existing "lives in `ptp-backlog`" sentence stays literally true.
  Smallest possible diff, and the byte-identity claim is nearly self-evident because nothing crosses a
  file boundary.
- **Against:** the seam is a **heading**, and a heading does not hold. `0041_03` adds its backend as
  Part C of the same file, which passes 2000 lines by `0041_05`; nothing structural stops a
  GitHub-specific sentence from being written into Part A, which is precisely the drift being bought
  against. It also loads every backend's prose on every invocation.
- **Verdict:** rejected — it trades away the property being purchased in order to shrink the diff.

### B. An executable store module (`scripts/ptp-backlog-store.js`) *(rejected)*

Make the interface real code with `load` / `allocateId` / `readySet` / `commit`, and have commands shell
out to it.

- **For:** genuinely enforced and genuinely testable — a fixture round-trip would be an automated
  regression test rather than a manual task, which is the one real weakness of the chosen approach.
- **Against:** it is not how this plugin works — every backlog rule today is prose an agent executes.
  Porting a tolerant reader, a nine-code validator, an eight-row transition table and a five-phase
  detector into JS is a rewrite of the whole epic, and the detection phases are **not mechanizable at
  all**: they are LLM judgment by construction. It would stop being behavior-preserving on day one, and
  the slice's entire value is that it is not.
- **Verdict:** rejected as out of scope. Worth naming as a possible future direction for the mechanical
  parts (serialization, validation) only.

### C. Defer the abstraction; let the GitHub slices branch inline *(rejected)*

- **For:** zero cost now, and the seam could be extracted later once the second backend's real shape is
  known — a genuine argument, since abstractions designed against one implementation often mis-fit the
  second.
- **Against:** it pushes ten independent `if system ==` branches into a prose contract, where drift is
  unrecoverable by review and no tool can find the branch that was forgotten. The mitigation for the
  premature-abstraction risk is cheaper than the mitigation for drift: keep the primitives coarse
  (whole-document read/write) and name the write points by **intent** rather than mechanism, both of
  which this design does.
- **Verdict:** rejected — this is the failure mode the parent request already decomposed away from.

### D. A third skill owning only the resolution seam *(rejected)*

- **For:** a perfectly symmetric layering — resolver, interface, backends.
- **Against:** its entire content would be one table, and every consumer already invokes `ptp-backlog`
  first, so resolution has a natural home at the point of first contact. `ptp-agent-roles` is the
  precedent for a resolver that is also the cited owner.
- **Verdict:** rejected as ceremony.

## Design

Full drill-down in `design.md`. The load-bearing decisions:

**Two layers, one front door.** `ptp-backlog` keeps its name and stays the only skill commands invoke.
Semantic citations therefore need no edit at all; only the four storage concerns re-point, and they
re-point to `## Store operations` in the same skill — a command reaches the backlog through `load` and
its named write point, while `## Backend resolution` selects which backend those operations run against.

**Two-level interface.** A backend supplies exactly two primitives — `read-document` (return the stored
document in the core's in-memory shape with unknown data captured, optionally with backend-discovered
problems and an `unavailable` mask beside it, or "no backlog yet", or a problem with **no** document;
creates nothing) and `write-document` (persist a complete document as one durable operation,
creating the store on demand, never partially). "Exactly two" bounds **which** primitives a backend may
supply, not how many must have shipped: a backend registering only its **read** half is a legitimate
intermediate state, with `commit` refusing non-silently until `write-document` lands. The core defines four
operations over them, once: `load`, `allocate-id`, `ready-set`, `commit` — and `load` **propagates** a
document-less result rather than inventing a document for it. Six named write points (`add-entry`,
`edit-entry`, `take-epic`, `record-links`, `settle-run`, `resume-done`) are each exactly one `commit`, and
the enumeration is **closed** — the one-write *shape* of `add-entry` and `edit-entry` being scoped to the
backend's `atomic` declaration while the one-`commit` count is not.

**Two declared capabilities, so no core rule is ever false under a registered backend.** A backend
declares `dependencyTracking` and `atomic`; the core scopes its capability-dependent rules to those
declarations once. `dependencyTracking: false` means the three dependency fields are neither read nor
written, detection is never invoked, and `ready-set` is **redefined** as the `pending` entries in ascending
`BK-NNNN` order — while the runner's own write points, the transition table, and the nine-code vocabulary
stay untouched. `atomic: false` exempts a backend from `write-document`'s atomicity in exchange for an
ordered sequence with `status` last, a full partial-failure report, re-read-before-write, and fail-stop.
`local-files` declares `true` for both. This is the same discipline as the fatal-condition mapping: a rule
a backend cannot satisfy is scoped, never quietly left false.

**The primitives are coarse on purpose.** Every existing write point is specified as one durable write
spanning multiple entries, so a per-entry interface would reintroduce the partial-state windows the
contract forbids — and a coarse primitive is implementable by a per-item store (the backend composes)
while a fine one assumes atomicity `0041_05` may not have.

**One seam.** `backlog.system` is resolved once per invocation, before the first store operation, via
`0041_01`; a one-row registry maps `local-files` → `ptp-backlog-store-local-files`; every operation in
that invocation is bound to that backend, with no mid-invocation re-resolution; and a resolved value
with no registered backend is **refused non-silently**, naming the value and the registered backends,
with no read and no write performed.

**Three boundary calls, made explicitly** rather than left to the implementer:

- The nine problem-code **names**, their fatal/structural class, emission order, total sort key, and the
  writer-eligibility rule are the **core's**; the **conditions** raising the three fatal codes are
  **backend-supplied**, because "the file is not valid JSON" is false for a store with no file.
- *Never a blind write* and the no-locking posture stay in the **core** — a lost-update obligation every
  backend owes; filing it under the backend would silently release the next one from it.
- The **change-prefix set** stays in the core: it describes the repository, not the store.

## Risks & edge cases

| Risk | Mitigation |
|---|---|
| **A rule is dropped during the move** — the top risk; 1167 lines of interlocking prose is exactly where a `SHALL` goes missing silently | The rule inventory (task 1.1) maps every heading to exactly one destination and task 7.1 walks it against both files; anything unmapped is restored before continuing |
| **A rule ends up double-owned** — left in the core *and* copied into the backend; reads harmless, is the exact drift being bought against | Task 7.1 fails a row found in both files; task 1.3 pre-registers the six deliberate core-retentions so they are not mistaken for leftovers |
| **A byte-stability rule is paraphrased**, silently changing output bytes | Rules move verbatim (task 3.6/3.7); the fixture round-trip (task 7.2) carries an unknown key at three scopes, a malformed identifier, and a non-`dependsOn` evidence key — the precise cases a paraphrase breaks |
| **Over-abstraction on one implementation** — primitives shaped around JSON that `0041_05` cannot satisfy | Two coarse whole-document primitives; write points named by intent, not mechanism; no core rule may name a third primitive; and the two **declared capabilities** give a backend that genuinely cannot satisfy a rule a stated way to say so instead of a rule that is quietly false |
| **A capability declaration is read as a schema variant** — `dependencyTracking: false` mistaken for a twelve- or ten-field entry model, forking the model the whole slice refuses to change | Both `design.md` § 3.4.1 and the delta state it as the *first* sentence: thirteen fields, one canonical order, one set of empty values; the **backend** declares which of them it tracks. A second schema would be a schema change, which *Non-goals* forbids |
| **The declared `atomic: false` exception is read as a general softening** of `write-document`, so a future backend skips the guarantee without carrying the substitute | The exemption is **declared**: a backend that says nothing is held to the full guarantee, and the exemption covers atomicity **and nothing else** — never-a-blind-write, the no-locking posture, and every semantic rule are still owed. The substitute is four checkable obligations, not a waiver |
| **The additive read path is written as a replacement rather than an addition** — admitting problems only *alongside* a document, which silently removes the document-less fatal shape and leaves an obtained-but-uninterpretable store with no representable result | The delta enumerates the **three** result shapes and states the additive rule explicitly, with a scenario for a fatal finding that precludes a document; `load`'s propagation rule covers **both** document-less results by name rather than only the unreachable one |
| **The `unavailable` mask degrades into a substituted field value**, breaking mapped-slot identity so "the core validator runs unchanged" stops being true | The delta states the mask as an enumeration **naming affected entries and fields**, carried out of `read-document` alongside the document, with an explicit prohibition on defaulting a masked field to its schema empty value and an explicit statement that the mask governs **rendering** |
| **Backend-scoping the two one-write requirements weakens them for `local-files`** — the exact failure the capability scope exists to avoid, and the most expensive one here because the scoping edits sit inside inherited writer text | Each scoped clause names `atomic: true`, and `local-files`'s one-write guarantee is checked in the two ways that are actually true rather than the one that is not: **one published sentence** is preserved **verbatim** under the scope, and the remaining one-write clauses are **restructured without weakening and without dropping a published clause** — each still obliging exactly one whole-file write for `local-files`, with byte-identity deliberately **not** claimed for them (*Success criteria* 12, task 7.12 (c1)/(c2)); the one-`commit` count and the one-targeted-entry rule stay unconditional; each requirement ends up with a scenario for the atomic case as well as the non-atomic one; and success criterion 12 checks every published sentence and scenario survives |
| **The dependency-capability gate leaks into rules that are not dependency concepts** — WRITE 0/1/2, the transition table, or `blocked` quietly becoming capability-scoped | Both `design.md` § 3.4.1 and the delta name the unaffected set explicitly: `take-epic`, `record-links`, `settle-run`, `resume-done`, the transition table, the nine codes, and `blocked`'s generic reachability. `blocked`'s nuance (still reachable, but nothing sets it by dependency rejection) is handed to `0041_06` by name |
| **`dependencyTracking: false` mistaken for something the user configures**, inviting a fifth `backlog.*` key | Stated as a **capability of the backend** in both artifacts, with an explicit "no config key, no override, no per-invocation token" and an explicit statement that `0041_01`'s keys need no change |
| **Citation rot** — a command still pointing at `ptp-backlog` for a moved rule | Task 5.6's grep over `commands/`, `skills/`, `README.md` for every storage phrase |
| **A backend name leaks out of the seam** | Task 7.4: `ptp-backlog-store` may appear only in the registry table, the backend skill, and README's skills table |
| **`0041_01`'s resolve-only statements outlive it** — this slice makes `backlog.system` consumed, so the not-yet-consumed note, the `config`-capability *resolve-only* requirement, and the layered-resolution requirement's `local-files`-means-`openspec/backlog.json` clause all become false; a stale note inside the very file that now consumes the key is the most confusing possible artifact, and the resolution clause is a **second** value-to-implementation mapping that quietly defeats Goal 4 | Tasks 4.10 and 6.3 retire the two notes this slice owns; task 7.8 fixes the spec instrument for **both** affected `config` requirements (amend `0041_01` in place while it is active, or carry a `config` MODIFIED delta if it has archived) and blocks apply if any of the three is left unrecorded — see *Impact* § *First consumer* |
| **`0041_01` lands with a different key name or default than assumed** | The seam cites `0041_01` and restates nothing, so the only coupling is the key name; a rename is a one-line edit in one section |
| **`backlog.system` set to a not-yet-shipped backend** in the window between `0041_01` and `0041_05` | The non-silent refusal: named value, named registered backends, no read, no write — never a silent fallback that writes the right data to the wrong store |
| **Edge case: an unregistered value on a read-only command.** `/ptp:backlog` is a pure view | It still refuses rather than rendering the default backend's file — rendering a store the user did not select would be a wrong answer presented confidently |
| **Edge case: the store does not exist yet.** Today "no backlog yet" is a file-absence fact | `read-document` returns it as a first-class result, so the view's empty state is a core rule and every backend must express it |
| **Edge case: the store cannot be *accessed*** — permission denied, IO error, unavailable volume. The pre-change contract is silent on all three (its READ path branches only on exists / parses / version / validates), and naming the seam invites the question | The interface **reserves** a store-unreachable outcome for a backend where that is routine, and **deliberately leaves `local-files` unspecified**, because giving it a new outcome would be a behavior change and forfeit success criterion 3. `design.md` § 3.1 records this as a pre-existing gap not closed here rather than letting the artifacts imply it is closed |

## Impact

**Affected files**

- `skills/ptp-backlog/SKILL.md` — modified: four storage bodies removed, two sections added (`## Store
  operations` carrying the two **capability declarations** and the declared non-atomic exception, and
  `## Backend resolution`), `## Ready set` gaining its `dependencyTracking: false` definition,
  `## Dependency detection` and `## Validation` each gaining one capability-scoping sentence, the **six**
  retained rules re-homed within the file (rule 7, *Never a blind write*, and the no-locking posture into
  `## Store operations`; the never-rely-on-version-control durability posture and the
  not-an-OpenSpec-artifact obligation kept as core paragraphs), frontmatter rewritten, and `0041_01`'s
  not-yet-consumed note retired.
- `skills/ptp-backlog-store-local-files/SKILL.md` — **added**: the `local-files` backend.
- `commands/backlog.md`, `commands/backlog-add.md`, `commands/backlog-edit.md`,
  `commands/backlog-run.md`, `commands/backlog-continue.md` — modified: citation re-points only.
- `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md` — modified: citation
  re-points only.
- `README.md` — modified: skills table (task 6.1); the `## Configuration` subsection's `backlog.*`
  not-yet-consumed note (task 6.3, see *First consumer* below); and the `### Backlog` command-reference
  entries' three storage phrasings (task 6.4), which get the same reframing tasks 5.1/5.3 give their
  command-file twins. Version-history rows are left byte-unchanged (task 5.6).
- `openspec/changes/0041_02_backlog-store-abstraction/specs/backlog/spec.md` — added: the spec delta.
- `openspec/changes/0041_01_backlog-system-config/specs/config/spec.md` — modified **only under task
  7.8's instrument (a)**, i.e. only while `0041_01` is still an active change: **two** of its
  requirements are amended — the *resolve-only* requirement is narrowed to `0041_01` itself, **and**
  the layered-resolution requirement's `local-files`-means-`openspec/backlog.json` clause is replaced
  by a deferral to `ptp-backlog`'s registry (see *First consumer* items 2 and 3, and task 7.8 (A)
  and (B); one instrument, applied to both). Under instrument (b) (`0041_01` already archived) this
  file does not exist and a `config` MODIFIED delta carrying **both** requirements is added to this
  change instead.

**Affected capabilities:** `backlog` only.

**Behavior:** none, under default config. Every `/ptp:backlog*` command resolves to the same union of
rules, and `local-files` writes byte-identical output.

**The two capability declarations change nothing for `local-files` and require no `0041_01` edit.**
`local-files` declares `dependencyTracking: true` and `atomic: true`, which is exactly today's behavior
stated explicitly, so every zero-behavior-change and byte-identity claim above is unaffected: the
two-condition ready predicate and its topological order, the full five-phase detection process, the
whole-file read-modify-write, and the never-partially guarantee all stand for it word for word. And because
both declarations are properties **of the backend** rather than settings of the user, `backlog.system` and
the three other `backlog.*` keys are untouched: this decision adds **no** config key, no enum value, no
`/ptp:config` registry entry, and no amendment to `0041_01` beyond the two already recorded in *First
consumer* below. A future non-tracking, non-atomic backend is selected by the same `backlog.system` value it
would have been selected by anyway; the capabilities are then read off the backend the registry named.

**First consumer of `backlog.system` — three supersessions this slice must record.** `0041_01` ships
`backlog.system` as **resolve-only** and names `0041_02`…`0041_06` as its first consumers. This slice is
therefore the one that makes the key *consumed*, which retires three of `0041_01`'s statements:

1. **The not-yet-consumed note.** `0041_01` requires that note in three places, two of which this slice
   touches: the resolver section in `skills/ptp-backlog/SKILL.md` (task 4.10) and `README.md`'s
   `## Configuration` subsection (task 6.3). Leaving either in place would ship one file that
   simultaneously states the key is not consumed and consumes it. The third place — `/ptp:config`'s
   value-selection subsection — is **not** touched: `/ptp:config` still only writes the key, and its
   note correctly points at `0041_03`–`0041_06` for the GitHub systems, which remain unconsumed here.
2. **The `config`-capability requirement.** `0041_01` ADDs *"backlog.\* cross-key completeness is a
   verdict, and the keys are resolve-only"*, whose body states that the epic backlog remains the local
   `openspec/backlog.json` for **every** configured value of `backlog.system` and that every
   `/ptp:backlog*` command behaves identically. Under this slice a resolved value with no registered
   backend **refuses** instead. That is a deliberate change to a requirement in a *different*
   capability, and the instrument depends on ordering: `0041_01` is not archived yet, so a `## MODIFIED
   Requirements` delta against `config` would not validate today. Task 7.8 therefore fixes the
   instrument at apply time — amend `0041_01`'s requirement in place while it is still an active
   change, or carry a `config` MODIFIED delta here if `0041_01` has already archived — and forbids
   applying this slice with the contradiction unrecorded. `Affected capabilities` below stays
   `backlog` because that is what **this** delta touches.
3. **The layered-resolution requirement's value→implementation clause.** `0041_01`'s ADDed *"backlog.\*
   resolves from layered config with a forgiving per-key reader"* states that `local-files` *"SHALL mean the
   epic backlog is the local `openspec/backlog.json` file as defined by `skills/ptp-backlog/SKILL.md`"*.
   After this slice that single sentence breaks **two** of this change's own guarantees: it is a **second**
   place mapping a `backlog.system` value to a storage implementation, which contradicts Goal 4 and
   *Success criteria* 4 and the delta's *"only place in the repository"* SHALL; and it attributes the path
   to a skill that no longer owns it. Task 7.8 narrows it under the same instrument as item 2 — keeping
   `local-files` as the **configuration default** untouched (that is `0041_01`'s fact) and deferring *which
   store the value denotes* to `ptp-backlog`'s registry. This is the supersession most easily missed,
   because the sentence reads as a harmless restatement of the default rather than as a competing registry.

**Three published `backlog` requirements are deliberately left unmodified.** The spec delta re-scopes
**nine** requirements away from file-specific or capability-unconditional language — including *"The ready set and
its deterministic order are defined once"*, which is MODIFIED to scope its two-condition predicate to
`dependencyTracking: true` and defer the `dependencyTracking: false` case to the ADDED capability-scope
requirement, mirroring the inline scoping the *Reading is tolerant* and *Validation* requirements receive
and the skill-side addition of task 4.11 (a), **and including the two one-write writer-command
requirements** — *`/ptp:backlog-edit` edits exactly one backlog entry in exactly one write* and
*`/ptp:backlog-add` creates one backlog entry from a free-text request* — whose absolute *in one write* /
*single whole-file write* language is scoped to `atomic: true` backends, `local-files` keeping it word for
word (see *What Changes*). Three others in `openspec/specs/backlog/spec.md` still
name `openspec/backlog.json` or the JSON envelope without qualification. They are left alone on purpose:

1. *"The backlog file has a versioned v1 schema"* — its two-key `version`/`epics` envelope paragraph is
   the storage half of a requirement whose other half (the thirteen-field entry model and its canonical
   key order) is core, and the skill text behind that envelope (`### Top level`) does relocate to the
   backend per `design.md` § *The split, heading by heading*.
2. *"`/ptp:backlog` renders a read-only view of the backlog"* — its "creates no file, including
   `openspec/backlog.json` itself" posture.
3. *"This change ships the backlog contract without a writer"* — `0036_01`'s **scope record**. Every
   sentence of it is of the form *"this change SHALL …"*, so it states what `0036_01` shipped rather
   than where the contract lives, and it contradicts nothing here (this slice introduces no writer
   either). It is nonetheless the one **arguable** member of this list, and the argument is named rather
   than hidden: its *provably writer-free* scenario asserts, in the present tense, that the only
   instructions writing `openspec/backlog.json` are *"the **`ptp-backlog`** skill's specification of the
   IO protocol and the on-demand creation rule for future writers"* — an attribution the split makes
   stale, since both now live in the resolved backend. It is still left unmodified, because the only two
   ways to touch it are worse: rewriting a past change's scope record is not what a MODIFIED delta is
   for, and naming the backend skill inside a `0036_01`-scoped requirement would spend a real spec
   amendment on a historical footnote. Recorded here so the staleness is a known, bounded one rather
   than a fourth requirement nobody counted.

The first two are each a statement about **`local-files` mechanics** — an envelope, and a file that is not
created — and each is **literally true** while `local-files` is the only
registered backend; the third is a historical scope record. So none of the three contradicts anything
this slice ships — which is the difference from the `config`-capability requirement
task 7.8 handles, where "the backlog stays the local file for **every** configured value" is false the
moment an unregistered value refuses. Narrowing the first two requires naming a store that is not a file,
which is `0041_04_github-projects-read-path` / `0041_05_github-projects-write-path`'s work, not this
slice's, and doing it here would be prose about a backend this slice is forbidden to describe. Stated so
the omission reads as a decision rather than an oversight; task 7.6 verifies it stays one.

**A different question, answered by a precondition rather than by more deltas.** The refusal on an
unregistered value *is* reachable today — `0041_01`'s enum lets a user set `global-github-projects` before
any backend registers it — and in that state the published `/ptp:backlog` view, `/ptp:backlog-add`,
`/ptp:backlog-edit`, runner, and resume requirements do not describe what happens, because the command
refuses and does nothing. Read unconditionally, those requirements would contradict the refusal. Rather
than carry a MODIFIED delta for each of the five to bolt a "provided the resolved backend is registered"
clause onto them — five deltas restating one clause, which is the enumeration drift this slice exists to
remove — the ADDED *backend is resolved once per invocation* requirement states **once** that it is a
**precondition qualifying every `/ptp:backlog*` behavior requirement in this capability**, and that each
defines behavior for an invocation resolving to a registered backend. This works precisely because the
conflict is **within one capability**, so the qualifier and the requirements it qualifies archive into the
same spec; the `config` conflict in *First consumer* above is cross-capability, which is why that one needs
a real amendment (task 7.8) and this one does not.

Relatedly, the retained header *"Backlog ids are backlog-native, **file**-derived, and outside the
selector grammar"* keeps the word *file* because a `## MODIFIED Requirements` header must match the
published one verbatim; its **body** is de-file-ified by task 4.5 (`file's` → `store's` current
contents).

**No version bump and no README version-history entry.** This slice changes no user-visible behavior, so
a version-history entry would describe a refactor to users who cannot observe it; the `0041` epic's
single entry lands with `0041_06_github-projects-runner-wiring`, when the epic first does something
visible. Stated here so the omission reads as a decision.

**Not affected:** `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`,
`ptp-parallel-fanout`, `ptp-config`, `ptp-telemetry`, `scripts/`, `workflows/`, and every non-backlog
command.

## Success criteria

1. **Every rule has exactly one home.** Every normative sentence of the pre-change 1167-line skill is
   found in exactly one of the two skill files — none missing, none in both. (task 7.1)
2. **`local-files` output is byte-identical.** The adversarial fixture serializes to the same bytes under
   the pre-change rules and the post-change backend — field order, sort order, malformed-identifier
   placement, unknown-key placement, indentation, and the single trailing LF all included. (task 7.2)
3. **Every command's resolved contract is unchanged.** For each of the five `/ptp:backlog*` commands, the
   set of rules reachable by following its citations is set-equal before and after. (task 7.3)
4. **The seam is the only backend-naming site.** No command file names a backend, and no skill names one
   except the registry table and the backend skill identifying itself; `ptp-backlog-store` appears only in
   the registry table, the backend skill, and README's skills table. (tasks 2.5, 7.4)
5. **The store-operations interface is complete and closed.** Two primitives, two capability
   declarations, four operations, six write points; the six match `ptp-backlog-run`'s WRITE 0/1/2 and
   `ptp-backlog-continue`'s guard-4 write field for field. (tasks 2.1–2.3, 2.6, 2.7)
6. **No second backend leaked in.** No GitHub/GraphQL/MCP/Project-V2 mention in either skill or any
   backlog command. (task 7.5)
7. **`npx -y openspec validate 0041_02_backlog-store-abstraction --strict` passes**, every MODIFIED
   requirement header matches `openspec/specs/backlog/spec.md` exactly, and the requirements deliberately
   left unmodified are still exactly the three named in *Impact* — no fourth left behind unlisted.
   (task 7.6)
8. **Both skills are discoverable** — frontmatter parses and each `name` matches its directory.
   (task 7.7)
9. **No statement survives claiming `backlog.system` is unconsumed.** Neither
   `skills/ptp-backlog/SKILL.md` nor `README.md`'s `## Configuration` subsection still says the
   `backlog.*` keys are not yet consumed; the `config`-capability *resolve-only* requirement **and** the
   layered-resolution requirement's `local-files`-means-`openspec/backlog.json` clause have both been
   reconciled by one of the two instruments named in *Impact* § *First consumer*; and no
   `backlog.system`-value-to-implementation mapping survives outside the registry table. (tasks 4.10, 6.3, 7.8)
10. **Every capability-dependent rule is scoped exactly once.** `dependencyTracking` and `atomic` are each
    declared once per backend and consumed only by scoping sentences in the core, never by a restatement in
    a backend; the entry model is still thirteen fields with **no** variant; the unaffected set is named
    explicitly (the four runner/resume write points, the transition table, the nine codes, `blocked`'s
    generic reachability, never-a-blind-write, the no-locking posture); no `local-files` rule is weakened;
    and neither capability introduces a config key or a `0041_01` edit. (tasks 2.6, 2.7, 4.11, 7.9)
11. **The read path is additive, propagated, and registrable read-only.** `read-document`'s result admits
    backend-discovered problems **alongside** a document while the **document-less** problem shape survives;
    the `unavailable` mask is a mask naming entries and fields, never a substituted value, and never
    defaulted to an empty value; the unreachable-store outcome is document-less and carries the exact
    masking rule (nothing fabricated, every content-dependent computation withheld, nothing
    content-independent suppressed); `load` propagates both document-less results as results distinct from
    each other and from the other two; and a read-only registered backend is a legitimate intermediate
    state with the reserved outcome attaching per primitive supplied and `commit` refusing non-silently.
    (tasks 2.8, 4.12, 7.11)
12. **The two one-write writer requirements are backend-scoped, and `local-files` is unweakened.** Both
    published one-write requirements carry an `atomic: true` scope and an `atomic: false` substitute path,
    each keeps *exactly one `commit`* and *exactly one targeted entry* under both declarations, each has a
    scenario per case, and **`local-files`'s one-write guarantee is unweakened**, split into the two checks
    that are actually true rather than one that is not. (i) **Verbatim under an `atomic: true` scope** — one
    whole published sentence keeps its wording exactly: `/ptp:backlog-add`'s
    *the new entry and every edge detection accepts SHALL be persisted in one whole-file write, so no
    intermediate state exists in which the entry is present without its detected edges*, prefixed by the
    scope and otherwise untouched. (ii) **Restructured but not weakened, no published clause dropped** —
    the remaining one-write clauses (`/ptp:backlog-add`'s on-demand-creation clause, whose *single whole-file
    write* phrase survives verbatim as the `atomic: true` branch; `/ptp:backlog-edit`'s
    reverse-edge *same single write* clause; and `/ptp:backlog-edit`'s **step 7**, whose published sentence is
    **split** — *carrying every mutation of the invocation, including every `runBaseline` clear* surviving
    verbatim in the inline step that now names the `edit-entry` `commit`, and *one whole-file
    read-modify-write carrying every mutation of the invocation* surviving verbatim in the scoping
    paragraph) are **reworded rather than kept as single sentences**, and
    each still asserts, for `local-files`, exactly one whole-file write and no weaker obligation. **No
    published `SHALL` and no published scenario is dropped in either group.** (iii) **The store-vs-file
    reframing inside these two bodies is bounded to the clauses the scoping touches** — the load step, the
    creation clause, the refusal guarantee, and the scenarios the scoping edits — and is deliberately **not**
    swept through the rest of them: `/ptp:backlog-add`'s *creates exactly one new entry in the backlog file*
    and its writes-nothing-to-the-backlog-**file** STOPs, and both bodies' remaining "backlog file"-conditioned
    scenarios, are **left as published**. That is the same bounded, recorded staleness as the third
    deliberately-unmodified requirement below: these sentences are literally true while `local-files` is the
    only registered backend, and re-pointing them belongs with the slices that wire the writer commands
    against a non-file backend (`0041_04` / `0041_05`), not with a slice forbidden to describe one. Stated so
    the omission reads as a decision; task 7.12 (c3) checks it stays one. Task 7.12 (c) checks (i) as
    a verbatim diff and (ii) as a substance-preserving one. The
    store-maintained timestamp note exists as a **capability note** rather than a third boolean, and
    `local-files` declares no field store-maintained. (tasks 2.9, 7.12)

## Source

- Parent request: add a GitHub Projects backend to ptp's epic backlog, decomposed by
  `/ptp:plan-multiple` into six slices.
- Part of splitting the GitHub-Projects-backlog request into slices 0041_01_backlog-system-config,
  0041_02_backlog-store-abstraction, 0041_03_github-projects-mcp-dispatch,
  0041_04_github-projects-read-path, 0041_05_github-projects-write-path,
  0041_06_github-projects-runner-wiring. This slice depends on 0041_01_backlog-system-config.
- Restructured artifact: `skills/ptp-backlog/SKILL.md` (1167 lines), owner of the current contract.
- Existing spec: `openspec/specs/backlog/spec.md` (34 requirements from `0036_01`–`0036_04`, `0038_01`).
- Consumers: `commands/backlog{,-add,-edit,-run,-continue}.md`, `skills/ptp-backlog-run/SKILL.md`,
  `skills/ptp-backlog-continue/SKILL.md`.
- Pattern precedents: `skills/ptp-agent-roles/SKILL.md` (resolver that is also the cited owner),
  `skills/ptp-codex-mode/SKILL.md` (non-silent-skip refusal), `skills/ptp-parallel-fanout/SKILL.md`
  (contract shipped ahead of its consumers).
- This change's own artifacts: `brainstorm.md` (options and assumptions), `design.md` (the split table
  and the three boundary calls), `tasks.md`.
