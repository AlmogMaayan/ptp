# Brainstorm — 0041_02_backlog-store-abstraction

*Superpowers brainstorm, run in **autonomous mode** (no clarifying questions asked; every
interpretation taken is recorded under **Assumptions** below). Output relocated from the skill's
default `docs/plans/` to this change folder per ptp convention.*

## The problem

`skills/ptp-backlog/SKILL.md` is 1168 lines and is the single source of truth for **everything** about
ptp's epic backlog: what an entry is, what a defect is called, how ids are allocated, what "ready"
means, how dependencies are detected, which status transitions are legal, how a crashed run is
reconciled — **and also** where the file lives, what JSON it holds, how it serializes, and how it is
read and written.

The first eight of those are **semantics**. The last four are **storage**. Today they are interleaved
in one document with no seam between them, and five commands (`/ptp:backlog`, `-add`, `-edit`, `-run`,
`-continue`) plus two sibling skills (`ptp-backlog-run`, `ptp-backlog-continue`) cite the single
document as the owner of all twelve concerns at once.

The parent request is to add a **GitHub Projects** backlog backend. Without a seam, that lands as
`if system == github-projects` branches sprayed through a prose contract whose whole design principle
is *stated exactly once* — the enumeration drift the repository's config contract already forbids. Ten
places would each grow a second case, and the ninth would be forgotten.

So: **this slice ships no second backend.** It only creates the seam a second backend can be inserted
behind, and it must do so with **zero behavior change** — with default config, every `/ptp:backlog*`
command must resolve to byte-identically the same rules it resolves to today.

## Context gathered

- The repository *is* the ptp plugin source: `commands/*.md`, `skills/*/SKILL.md`, two `scripts/*.js`,
  two `workflows/*.js`. **There is no test framework and no test directory** — every existing rule is
  agent-executed prose, and verification in this repo is greps, reading, and `openspec validate`.
- `openspec/specs/backlog/spec.md` is 1468 lines across 34 requirements accumulated by `0036_01`
  (contract + read-only view), `0036_02` (add + detection), `0036_03` (edit + recovery),
  `0036_04` (runner) and `0038_01` (continue).
- Four requirements in that spec are the storage-specific ones: *The backlog file has a versioned v1
  schema* (partly), *Reading is tolerant and writing is canonical*, *The schema version gate refuses in
  both directions*, *Whole-file read-modify-write IO with on-demand creation and no repair-by-rewrite*.
- `openspec/` is **gitignored** in this repository, so the change folder itself is untracked. The
  skill and command files under `skills/` and `commands/` are tracked and are the real deliverable.
- The closest precedents for what this slice builds:
  - `ptp-agent-roles` — a **pure resolver**: config in, derived pair out, never crashes on a typo,
    default when unset. This is the shape the backend-resolution seam should copy.
  - `ptp-codex-mode` — a **gate** whose non-silent-skip rule and mode resolution are cited, never
    restated, by ~10 orchestrators.
  - `ptp-parallel-fanout` — a **pure prose contract** shipped one slice ahead of any consumer, exactly
    as this slice ships an interface ahead of its second implementation.
- `openspec/backlog.json` **does not currently exist** in this repository (nothing has run a backlog
  writer here), so there is no live file whose bytes could serve as a regression baseline. A fixture
  has to be constructed for the round-trip check.

## Assumptions (autonomous mode — no questions were asked)

1. **`0041_01` exists and owns config resolution.** It defines `backlog.system`, its enum, its default
   `local-files`, its layered global→project resolution, its `/ptp:config` registry entry, and its
   never-crash-on-a-typo reader posture. This slice **cites** that and restates none of it. If
   `0041_01`'s enum already admits `github-projects`, this slice still ships no backend for it — see
   assumption 5.
2. **"Behavior-preserving" is judged on the resolved contract, not on file layout.** Moving a rule to
   another file, or rewording a sentence for its new context, is in scope; changing what an agent would
   *do* under default config is not. Command and sibling-skill prose may be edited to re-point
   citations — that is required, not a behavior change.
3. **The existing skill name `ptp-backlog` is retained for the backend-agnostic core.** Every command
   and both sibling skills already invoke it by name; renaming it would churn seven files for no gain
   and would risk a command citing an owner that no longer exists.
4. **The local-files backend becomes its own skill**, not a section of the core. Rationale under
   *Approaches*. Its name is `ptp-backlog-store-local-files`, chosen so the future sibling reads
   `ptp-backlog-store-github-projects` and the family is self-evident.
5. **A resolved `backlog.system` value with no registered backend refuses non-silently** — naming the
   resolved value and the registered backends, and performing no read and no write. This is the
   forward-compatible rule that lets `0041_03`–`0041_05` be purely *additive* (register a row) and that
   keeps this slice honest about shipping one backend.
6. **The nine problem codes stay in the core, but the *conditions* that raise the three fatal ones are
   backend-supplied.** `unparseable-file`, `unsupported-version`, and `malformed-file` are named once,
   in the core vocabulary every backend reports through; *what counts as* unparseable or as a version
   defect is a serialization question each backend answers. See *The awkward seam* below.
7. **Verification is prose-level plus one manual fixture round-trip.** With no test framework, the
   defensible check is a rule-inventory mapping (every normative sentence of today's skill maps to
   exactly one new home) plus a scratch-repo round-trip whose written bytes are compared against the
   pre-change output. Both are stated as tasks rather than automated.
8. **No `version: 2` and no schema change.** The entry model, the field count, the canonical key order,
   the empty values, and the version integer are untouched. A backend abstraction that also changed the
   schema would make the byte-identity claim unverifiable.
9. **Detection, transitions, and recovery are core, in full.** They read and write only fields of the
   entry model and never touch a path or a wire format, so they move to the core layer intact and are
   inherited by every future backend without restatement.

## Approaches considered

### A. Two skills — core interface + backend skill *(recommended, and taken)*

`ptp-backlog` keeps the twelve-section contract minus the four storage sections, and gains two new
sections: **Store operations** (the named interface) and **Backend resolution** (the seam). The four
storage sections move, near-verbatim, into a new `ptp-backlog-store-local-files` skill.

- **For:** the core stops growing when a backend is added — `0041_03`–`0041_05` add a sibling file and
  one row to the resolution table, touching the core's semantics not at all. The seam is *structural*,
  so a later slice physically cannot smear GitHub Projects prose across the entry model. Each file
  ends up in the size range this repository's other skills occupy (~800 / ~380 lines) rather than one
  1168-line file heading for 2500.
- **Against:** the citation edits are real — five command files and two sibling skills say "the IO
  protocol lives in `ptp-backlog`" and must instead say "in the backend the seam resolves." Two files
  to load instead of one at runtime.
- **Verdict:** taken. The against-column is one-time prose churn; the for-column is the whole point of
  the slice.

### B. One skill, internally split into Part A / Part B

Same conceptual split, same store-operations section, same seam — but both layers stay in
`skills/ptp-backlog/SKILL.md` under two clearly-labelled parts.

- **For:** zero citation churn (every existing "lives in `ptp-backlog`" sentence stays true), smallest
  possible diff, and the byte-identity claim is nearly self-evident because nothing moved between
  files.
- **Against:** the seam is a **heading**, and a heading does not hold. `0041_03` would add its backend
  as Part C of the same file and the file would pass 2000 lines by `0041_05`; worse, nothing structural
  stops a GitHub-specific sentence from being written into Part A, which is exactly the drift the slice
  exists to prevent. It also leaves the load cost of every backend on every invocation.
- **Verdict:** rejected — it buys diff size at the cost of the property being purchased.

### C. An executable store module (`scripts/ptp-backlog-store.js`)

Make the interface real code — a JS module with `load`, `allocateId`, `readySet`, `commit` — and have
commands shell out to it.

- **For:** genuinely enforced, genuinely testable, and a real regression baseline (round-trip a fixture
  and diff bytes, automatically).
- **Against:** it is not how this plugin works. Every backlog rule today is prose an agent executes;
  `scripts/` holds exactly two utilities (an OTLP sink and a telemetry analyzer) that are *tools*, not
  contract. Porting a thirteen-field tolerant reader, a nine-code validator, a five-phase LLM-judgment
  detector, and an eight-row transition table into JS is a rewrite of the whole epic, and the detection
  phases are **not mechanizable at all** — they are LLM judgment by construction. This would also stop
  being behavior-preserving on day one.
- **Verdict:** rejected as out of scope. Worth naming as a possible far-future direction for the
  mechanical parts only (serialization and validation), which is where its value would actually be.

### D. Defer the abstraction; let the GitHub slices branch inline

- **For:** zero cost now.
- **Against:** it pushes ten independent `if system ==` branches into a document whose organizing
  principle is *stated exactly once*, and the resulting drift is unrecoverable by review.
- **Verdict:** rejected — this is the failure mode the parent request already decomposed away from.

## The design

### Two layers, one front door

```
        /ptp:backlog   /ptp:backlog-add   /ptp:backlog-edit   /ptp:backlog-run   /ptp:backlog-continue
              |               |                  |                   |                     |
              +---------------+------------------+-------------------+---------------------+
                                                 |
                                    ptp-backlog  (unchanged front door)
                                    ------------------------------------
                                    CORE (storage-independent)
                                      · entry model: 13 fields, required set, empty values
                                      · problem vocabulary: 9 codes, fatal/structural, writer eligibility
                                      · BK-NNNN format, allocation, numeric ordering
                                      · ready set + its deterministic order
                                      · dependency detection, phases 1-5
                                      · status transition table + guards 1-4
                                      · recovery / reconciliation machinery
                                      · STORE OPERATIONS  <- new: the named interface
                                      · BACKEND RESOLUTION <- new: the only seam
                                                 |
                                    resolved from backlog.system (0041_01)
                                                 |
                          +----------------------+--------------------------+
                          |                                                 |
        ptp-backlog-store-local-files  (this slice)          (0041_03-05: github-projects)
        -----------------------------------------            ------------------------------
          · path openspec/backlog.json                          not shipped here
          · version gate
          · tolerant read / canonical write, unknown-key preservation
          · whole-file read-modify-write, on-demand creation
```

Commands keep invoking `ptp-backlog` and nothing else. They never name a backend — naming one is the
seam's exclusive job. That single fact is what makes the design hold: there is precisely one sentence
in the repository that maps a config value to an implementation.

### The store-operations interface

Two levels. The **core operations** are what commands invoke; the **backend primitives** are what a
backend must supply. Core operations are defined once, in the core, over the primitives — so a new
backend implements two primitives, not nine operations.

**Backend primitives (each backend supplies exactly these):**

| Primitive | Contract |
|---|---|
| `read-document` | return the stored document in the core's in-memory shape, with unknown data captured for preservation — or the fact that no backlog exists yet, or a fatal problem from the core vocabulary. Creates nothing. |
| `write-document` | persist a complete in-memory document as **one** durable operation, creating the store on demand if it did not exist, never partially. |

**Core operations (defined once; every command routes through these):**

| Operation | Kind | Contract |
|---|---|---|
| `load` | read | `read-document`, then the core validator → `{ document, problems }`. Every command's first store act. |
| `allocate-id` | read | `max(numeric part over every id, any status) + 1`, ≥4 digits — a pure function of the loaded document, no persisted counter, in every backend. |
| `ready-set` | read | the two-condition ready predicate, topologically ordered, ties broken by ascending numeric id — over materialized fields only. |
| `commit` | write | re-`load` immediately before modifying (never a blind write), apply the in-memory modification, then exactly one `write-document`. |

**The six write points**, each exactly one `commit` and no more:

| # | Write point | Performer | What it records |
|---|---|---|---|
| W1 | `add-entry` | `/ptp:backlog-add` | the new entry **and** every accepted detection edge with its evidence, in one commit |
| W2 | `edit-entry` | `/ptp:backlog-edit` | the user's field/edge/status edit, any re-detected edges, any settlement + `runBaseline` clear, in one commit |
| W3 | `take-epic` | `/ptp:backlog-run` (WRITE 0) | `status: in-progress` **and** `runBaseline`, together, before the epic's work |
| W4 | `record-links` | `/ptp:backlog-run` (WRITE 1) | `changeEpics` + `attributionWarnings`, merged never replaced, status still `in-progress` |
| W5 | `settle-run` | `/ptp:backlog-run` (WRITE 2) | terminal `done`/`blocked` (+ `notes` on halt) and the runner's only `runBaseline` clear |
| W6 | `resume-done` | `/ptp:backlog-continue` | guard 4's `blocked` → `done`, `changeEpics` retained, `runBaseline` cleared |

The enumeration is closed: **no other durable backlog write exists**, and a backend that needs a
seventh has changed the contract, not implemented it. Writing this table down is itself half the value
of the slice — today the six writes are described in four different files.

### The resolution seam

One section in the core, one table, one resolution per invocation:

- Resolve `backlog.system` **once per invocation**, **before** the first store operation, per
  `0041_01` — whose layering, default, and reader posture are cited and not restated.
- Map it through the **backend registry table**: `local-files` → `ptp-backlog-store-local-files`. One
  row today.
- Every store operation in that invocation uses that one backend. No mid-invocation re-resolution, so
  a command can never read through one backend and write through another.
- A resolved value with **no registered backend** → **refuse non-silently**, naming the value and the
  registered backends, and perform **no read and no write** (assumption 5). Modelled on
  `ptp-codex-mode`'s non-silent-skip rule.
- Resolution is read-only: it touches no store, creates no file, and runs no git.

### The awkward seam, named rather than hidden

Three of the nine problem codes are *about serialization*: `unparseable-file`, `unsupported-version`,
`malformed-file`. A pure reading of "vocabulary is core, serialization is backend" puts them on both
sides of the line, and pretending otherwise would produce a contract that either forbids a backend from
reporting a transport failure or duplicates the vocabulary per backend.

The resolution: **the nine names, their fatal/structural class, their emission order, and the
writer-eligibility rule are core.** The **conditions** that raise the three fatal codes are
**backend-supplied** — the backend maps its own transport and format failures onto those three names,
and the core consumes the result without knowing what a parse error is. Under `local-files` the
conditions are exactly today's: invalid JSON, `version` > 1, and a non-object document / bad `version`
/ absent `epics`. The classes and consequences (fatal → nothing further computed; a writer refuses) are
unchanged in either direction.

Two more boundary calls, stated for the same reason:

- **Never a blind write** stays **core**, not local-files: it is a lost-update obligation any backend
  owes. Local-files satisfies it by re-reading the whole file; a future backend satisfies it its own
  way. Moving it to the backend would silently release the next backend from it.
- **The change-prefix set** (the `openspec/changes/` scan behind `runBaseline` and reconciliation) stays
  **core**: it describes the *repository*, not the backlog store. A GitHub-Projects backlog still runs
  against local change folders.

### How byte-identity is preserved, concretely

1. `local-files` is `backlog.system`'s **default**, so an unconfigured repository resolves to the same
   backend as today.
2. The four storage sections move **verbatim** wherever the text does not name its own location; only
   framing sentences change. Every relocated rule keeps its wording, its tables, and its worked
   examples — including the byte-stability rules that are the most easily broken by paraphrase (the
   malformed-identifier ordering, the unknown-key placement, the two-space/LF/no-BOM output shape).
3. A **rule-inventory mapping** is produced as an artifact of the work: every normative sentence of
   today's 1168 lines maps to exactly one home in the new layout. Anything unmapped is a dropped rule;
   anything mapped twice is the duplication the slice exists to prevent.
4. A **fixture round-trip** is run in a scratch repository: a `backlog.json` exercising the hard cases
   (unknown keys at three scopes, a malformed identifier, a non-null `runBaseline`, all three
   attribution values) is read and rewritten before and after the change, and the bytes are compared.
5. `npx -y openspec validate --strict` passes, and greps confirm no orphaned citation of a moved rule.

### Risks

- **A dropped rule during the move** — the top risk, and the reason step 3 above is a task and not a
  hope. 1168 lines of interlocking prose is exactly where a `SHALL` goes missing silently.
- **A double-owned rule** — a rule left in the core *and* copied into the backend reads as harmless and
  is the precise drift this slice is spending its whole budget to prevent.
- **Over-abstracting on one backend** — designing the primitives around JSON-file assumptions produces
  an interface `0041_05` cannot implement. Mitigation: the two primitives are deliberately coarse
  (*read the whole document*, *write the whole document*), and the write points are named by *intent*
  (`take-epic`) rather than by mechanism.
- **Citation rot** — a command still pointing at `ptp-backlog` for the IO protocol. Mitigated by the
  grep task.

### Explicit non-goals

No second backend. No MCP, no network, no auth. No schema change and no `version: 2`. No new config key
(that is `0041_01`). No executable store module. No new command, no change to any command's arguments,
output sections, or branch-guard posture. No test framework introduced. No locking — concurrency is
still out of scope, exactly as today.
