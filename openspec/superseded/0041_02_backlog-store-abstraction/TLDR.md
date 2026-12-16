# TLDR — 0041_02_backlog-store-abstraction

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Split ptp's 1167-line `ptp-backlog` skill into a backend-agnostic core — which
gains a named store-operations interface and one backend-resolution seam — plus a `local-files` backend
holding the path, serialization, and IO, so a GitHub Projects backend can be added later as one new
sibling skill file carrying two capability declarations (`dependencyTracking`, `atomic`) plus one registry
row per registered `backlog.system` value (two, for the enum's two GitHub variants), with **zero**
behavior change today.

## What changes

- `skills/ptp-backlog/SKILL.md` keeps every storage-independent rule (entry model, nine problem codes,
  `BK-NNNN` allocation, ready set, dependency detection, transition table and guards, recovery and
  reconciliation) and loses the four storage-specific ones.
- It gains **`## Store operations`**: two backend primitives (`read-document`, `write-document`), **two
  backend capability declarations** (`dependencyTracking`, `atomic`), four core operations (`load`,
  `allocate-id`, `ready-set`, `commit`), and a **closed** six-row write-point table (`add-entry`,
  `edit-entry`, `take-epic`, `record-links`, `settle-run`, `resume-done`) that names every durable backlog
  write for the first time in one place.
- **Two capability declarations a backend makes about itself**, so no core rule is ever false under a
  registered backend. `local-files` declares **`true` for both** and is unaffected; a backend that declares
  neither is held to both in full. Neither is user configuration — no config key, no override, no
  per-invocation token, and **no change to `0041_01`'s `backlog.*` keys**.
  - **`dependencyTracking: false`** (which both GitHub Projects systems will declare) takes a backend out
    of the dependency graph: `dependsOn` / `dependencyEvidence` / `dependencyRejected` are neither read nor
    written (absent or ignored — *not* defaulted-to-empty-and-enforced), the five-phase detection process is
    **never invoked**, and the **ready set is redefined** as *the `pending` entries in ascending `BK-NNNN`
    order* — the next one in line, no graph to filter. `/ptp:backlog-add`'s detection step is a no-op and
    `/ptp:backlog-edit` has no edge/evidence/rejection write points. **Unaffected:** the runner's
    `take-epic` / `record-links` / `settle-run` and `resume-done` write points, the transition table, the
    nine problem codes (four merely become unreachable), and `blocked`'s generic reachability — though
    nothing sets `blocked` by dependency rejection there, a nuance `0041_06` wires. The **thirteen-field
    schema does not fork**: the backend declares which fields it tracks.
  - **`atomic: false`** is a **declared exception** to `write-document`'s *one durable operation, never
    partially*: exempt from atomicity, the backend owes instead an ordered write sequence with the `status`
    write **last**, an explicit partial-failure report, a re-read-before-write rule (pre-dispatch snapshot
    plus pre-write check), and **fail-stop only** with no compensating writes.
    `0041_05_github-projects-write-path` is its **first and currently only** consumer; this slice **accepts**
    that already-written design rather than authoring one. The exemption covers atomicity and **nothing
    else**.
- The **read path is additive, not fatal-only** — four parts sibling slices `0041_03`–`0041_05` gate on:
  `read-document` may return **backend-discovered problems** (the same nine codes) **alongside** the
  document, which the core merges and orders — while a fatal finding that *precludes* a document stays
  returnable with **no** document; a backend reporting a serialized-body `malformed-entry` may carry an **`unavailable` mask** naming the
  entries and fields it could not read — only ever as a consequence of that reported problem — rendered as
  unavailable and **never** defaulted to an empty value; the reserved
  store-unreachable outcome is **document-less**, fabricating nothing in a document's place, withholding
  every computation over document *content*, and suppressing nothing that does not depend on content; and
  **`load` propagates** both document-less results instead of inventing a placeholder document. "Exactly two
  primitives" is scoped so a backend registering only its **read** half is a legitimate **intermediate**
  state, with the reserved outcome attaching **per primitive supplied** and `commit` refusing non-silently
  until `write-document` lands.
- **Two published one-write requirements are backend-scoped** to `atomic: true` — `/ptp:backlog-edit`'s
  *exactly one write* and `/ptp:backlog-add`'s *single whole-file write*. Under `local-files` both still
  oblige exactly one whole-file write — one published sentence kept **verbatim** under the
  scope, the remaining one-write clauses reworded without weakening, byte-identity deliberately not claimed
  for those; under an `atomic: false` backend the same obligation is met by the declared substitute contract.
  Either way it is still **exactly one `commit`** on **exactly one** entry, and a refusal still writes
  nothing. **Only those two requirements are scoped.** The wider *"in the same write"* clause class inside
  **other** requirements — the transition table's `runBaseline`-on-take clause, guard 2's mandatory clear,
  and the *every settling edit clears `runBaseline` in the same write* rule — is **deliberately left
  unscoped** here and is **not** discharged by this slice: the substitute contract preserves those
  mutations' **ordering** but not their co-location in a single write, so `0041_05`'s task 1.2b STOP stands
  until a later amendment addresses the class (`proposal.md` § *What Changes*, `design.md` § 10).
- A **third capability *note*** (not a third boolean): a backend may declare `updatedAt` — or another
  timestamp — **store-maintained** where the store owns the stamp and takes no application value, in which
  case the store's own timestamping discharges the core's bump obligation and a writer sending no value has
  not written partially. `local-files` sets `updatedAt` explicitly and is unaffected.
- It gains **`## Backend resolution`** — the only seam: `backlog.system` (from `0041_01`, cited never
  restated) resolved **once per invocation**, mapped through a one-row registry, bound to that one
  backend for the whole invocation, and **refused non-silently** — naming the value and the registered
  backends, reading and writing nothing — if the resolved value has no backend.
- New skill `ptp-backlog-store-local-files` receives, near-verbatim, the `openspec/backlog.json` path,
  the version gate, the tolerant-read/canonical-write serialization with unknown-key preservation, and
  the whole-file read-modify-write IO protocol with on-demand creation, plus a *Fatal-condition mapping*
  supplying the conditions behind the vocabulary's three fatal codes.
- Six rules deliberately **stay in the core** despite sitting in relocating sections, because every
  backend owes them: `updatedAt`-only-on-changed-entries, *Never a blind write*, the no-locking
  posture, never-rely-on-version-control, the not-an-OpenSpec-artifact obligation (the spec delta
  states it "under any backend"), and ignore-rule non-mutation (ptp edits no `.gitignore` /
  `.gitattributes` rule covering the store — the premise the never-rely-on-version-control consequence
  follows from, so the two stay together). The change-prefix set stays in the core too — it describes
  the repository, not the store. Four *further* rules sit on **both** sides of the seam as registered
  interface/mechanism pairs (obligation in the core, realization in the backend) — see proposal.md.
- Five backlog command files and the two sibling skills have their **storage citations re-pointed**;
  every semantic citation is untouched. README's skills table gains a row and rewrites one.
- This slice is `backlog.system`'s **first consumer** (`0041_01` shipped it resolve-only), so it also
  retires `0041_01`'s not-yet-consumed note in `ptp-backlog` and in README's Configuration subsection,
  and records the supersession of **two** `config`-capability requirements — the *resolve-only* one and
  the layered-resolution one's `local-files`-means-`openspec/backlog.json` clause.
- **Zero behavior change.** `local-files` is `backlog.system`'s default, so every `/ptp:backlog*`
  command resolves to the same union of rules and writes byte-identical output. Verified by a rule
  inventory (every rule has exactly one home), an adversarial fixture round-trip compared byte for byte,
  and a per-command before/after citation comparison — this repository has no test framework.
- Ships **no** second backend: no GitHub, MCP, GraphQL, network, or auth prose anywhere.

## Surface area

**Files**
- `skills/ptp-backlog/SKILL.md` — modified — four storage bodies removed, `## Store operations` (with its
  `### Backend capability declarations` and `### The declared non-atomic exception` subsections) and
  `## Backend resolution` added, `## Ready set` / `## Dependency detection` / `## Validation` each gaining
  one capability-scoping addition, the six retained rules re-homed within the file (rule 7, *Never a blind
  write*, and no-locking into `## Store operations`; the never-rely-on-version-control durability posture,
  its ignore-rule-non-mutation premise, and the not-an-OpenSpec-artifact obligation kept as core
  paragraphs), frontmatter rewritten,
  `0041_01`'s not-yet-consumed note retired.
- `skills/ptp-backlog-store-local-files/SKILL.md` — added — the `local-files` backend: path, envelope
  and version gate, serialization with unknown-key preservation, IO protocol, fatal-condition mapping, and
  its two capability declarations (`dependencyTracking: true`, `atomic: true`).
- `commands/backlog.md`, `commands/backlog-add.md`, `commands/backlog-edit.md`,
  `commands/backlog-run.md`, `commands/backlog-continue.md` — modified — citation re-points only.
- `skills/ptp-backlog-run/SKILL.md` — modified — load gate, write-protocol preamble (WRITE 0/1/2 named
  as `take-epic` / `record-links` / `settle-run`), no-locking note, never-restate list.
- `skills/ptp-backlog-continue/SKILL.md` — modified — the load step and the row-8 write named
  `resume-done`.
- `README.md` — modified — skills table: `ptp-backlog` row rewritten, `ptp-backlog-store-local-files`
  row added; `## Configuration` subsection: the `backlog.*` not-yet-consumed note retired; `### Backlog`
  command-reference entries: the three storage phrasings reframed as the resolved store. **No**
  version-history entry and **no** version bump (see proposal.md § Impact).
- `openspec/changes/0041_02_backlog-store-abstraction/specs/backlog/spec.md` — added — 4 ADDED and 9
  MODIFIED requirements on the `backlog` capability (the two extra MODIFIED being the writer commands'
  one-write requirements, backend-scoped to `atomic: true`).
- `openspec/changes/0041_01_backlog-system-config/specs/config/spec.md` — modified — **only under task
  7.8's instrument (a)**, which is the applicable one while `0041_01` is still an active change (it is
  today): **two** requirements are amended — its *resolve-only* requirement is narrowed to `0041_01`
  itself (since this slice makes an unregistered `backlog.system` value refuse), **and** its
  layered-resolution requirement's `local-files`-means-`openspec/backlog.json` clause is replaced by a
  deferral to `ptp-backlog`'s registry (that clause would otherwise be a second value→implementation
  mapping). Under instrument (b) (`0041_01` already archived) this file
  does not exist and a `config` MODIFIED delta carrying **both** requirements is carried here instead,
  which also changes the counts on the line above — see proposal.md § Impact → *First consumer*.
- Change-folder working artifacts created by the tasks, not shipped code: `rule-inventory.md` (task 1.1)
  and `verification.md` (tasks 7.2–7.3).

**Classes / components**
- `ptp-backlog` — modified — now the backend-agnostic core, the store-operations interface, and the
  resolution seam; still the only skill backlog commands invoke.
- `ptp-backlog-store-local-files` — added — the sole registered backend; owns storage, owns no
  semantics.

**Methods / functions**
- `read-document` — added — backend primitive: return the stored document (optionally with
  backend-discovered problems and an `unavailable` mask beside it), or "no backlog yet", or a problem with
  **no** document; creates nothing. A backend may be registered supplying this primitive alone.
- `write-document` — added — backend primitive: persist a complete document as one durable operation,
  creating the store on demand — unless the backend declares `atomic: false`.
- `dependencyTracking` — added — backend capability declaration (`true`/`false`): whether the backend
  stores the three dependency fields, whether detection is ever invoked against it, and which `ready-set`
  definition applies. `local-files` declares `true`.
- `atomic` — added — backend capability declaration (`true`/`false`): whether `write-document`'s
  one-durable-operation guarantee holds as written, or the four-part substitute contract applies.
  `local-files` declares `true`; `0041_05` is the exception's first and only consumer.
- store-maintained timestamp — added — a capability **note**, not a third capability: where the store owns
  `updatedAt` and accepts no application value, the store's own timestamping discharges the core's bump
  obligation. `local-files` declares no such field.
- `load` — added — core operation: `read-document` then validation → document + ordered problem list (plus
  any mask), **or** a document-less result propagated unchanged.
- `allocate-id` — added — core operation: `max(numeric part) + 1`, ≥ 4 digits, pure over the loaded
  document.
- `ready-set` — added — core operation: the ready predicate in its deterministic order under
  `dependencyTracking: true`; the `pending` entries in ascending `BK-NNNN` order under
  `dependencyTracking: false`.
- `commit` — added — core operation: re-load, modify, bump `updatedAt` only on changed entries, then one
  `write-document`.
- `add-entry`, `edit-entry`, `take-epic`, `record-links`, `settle-run`, `resume-done` — added — the six
  named write points, each exactly one `commit`; the enumeration is closed.

**Models / data**
- None. No schema change: the same thirteen fields, the same canonical key order, the same empty values,
  `version: 1`. **No second schema variant** — `dependencyTracking: false` says which of the thirteen fields
  a *backend* tracks, not that the model forks. No new config key — `backlog.system` belongs to `0041_01`,
  and neither capability declaration is configuration.
