# Tasks — 0041_02_backlog-store-abstraction

> **For agentic workers:** implement task-by-task in order. This is a **behavior-preserving
> restructure of prose contracts**. There is no test framework in this repository, so every task
> carries an explicit **Verify:** step performed by reading or grepping the files it touched.

**Goal:** split `skills/ptp-backlog/SKILL.md` into a backend-agnostic core (which additionally gains a
named store-operations interface and a single backend-resolution seam) plus a
`ptp-backlog-store-local-files` backend skill, with **zero** behavior change under default config.

**Architecture:** `ptp-backlog` stays the front door every `/ptp:backlog*` command invokes. It keeps
all storage-independent semantics, gains *Store operations* and *Backend resolution*, and delegates the
four storage-specific blocks to the backend its registry table resolves. `local-files` is the only
registered backend and `backlog.system`'s default, so the resolved union of rules is unchanged.

## Global constraints

- **No second backend.** No GitHub Projects prose, no MCP, no network, no auth in this change.
- **No schema change.** Thirteen fields, the same canonical key order, the same empty values,
  `version: 1`. No `version: 2`. **A capability declaration is not a schema variant:**
  `dependencyTracking: false` says which of the thirteen fields a *backend* tracks; writing a second field
  list, a shortened entry table, or a "GitHub entry model" anywhere is a task failure.
- **No config key for either capability.** `dependencyTracking` and `atomic` are declared by a **backend**
  in its own skill. Adding a `backlog.*` key, an enum value, a `/ptp:config` entry, or a per-invocation
  token for either — or editing `0041_01` on their account — is a task failure. The only `0041_01`
  amendments in this change are task 7.8's two.
- **`local-files` is weakened nowhere.** It declares `dependencyTracking: true` and `atomic: true`; every
  rule it owes today it still owes verbatim. Any edit that softens a `local-files` rule "because a backend
  might not manage it" is a task failure — the capability scope exists precisely so that no such softening
  is needed.
- **No new config key.** `backlog.system` is `0041_01`'s; this slice **cites** its resolution,
  default, and reader posture and restates none of them.
- **No new command**, no change to any command's arguments, output sections, model target, or
  branch-guard posture.
- **Every relocated rule moves verbatim** except for sentences that name their own location or owner.
  Paraphrasing a byte-stability rule is a task failure.
- **"Verbatim" never means "keep a reference that no longer resolves."** A relocated block's internal
  `above` / `below` / `see *X*` references are relative to the file they were written in. Wherever a moved
  block references a heading that **stays in the core** (or a retained core block references one that
  **moves**), the reference becomes an **explicit cross-layer citation** naming the other skill and the
  heading — and that edit is **exempt** from the verbatim/word-level-diff checks, because a dangling
  reference is a worse defect than a re-pointed one. The instances found while planning are enumerated in
  their tasks (3.6's rules 1 and 5, 3.8's opening line and pseudocode steps 4–6, 4.4's *The file*
  reference, 4.7's *Phase 5* citation); task 7.1 (i) is the backstop that catches any that were missed, and
  **the same rule applies to them without needing a task amendment**. A rule's *content* still never
  changes — only which file a pointer names.
- **Every rule has exactly one home.** A rule left in the core *and* copied into the backend is the
  drift this change exists to prevent.
- **`0041_01` must be applied first — gate on it before task 1.1.** This slice's `## Backend resolution`
  cites `backlog.system`, and tasks 4.10 / 6.3 retire a note `0041_01` installs. Confirm
  `grep -rn "backlog.system" skills/ptp-backlog/SKILL.md README.md` hits before starting; if it does not,
  `0041_01` is unapplied — **STOP** and report that, rather than inventing the key's resolution here
  (which the no-new-config-key constraint above forbids) or silently skipping tasks 4.10 / 6.3 / 7.8.
- **Do not commit.** Leave the working tree for the user to review.

---

## 1. Build the rule inventory before moving anything

- [ ] 1.1 Read `skills/ptp-backlog/SKILL.md` in full (1167 lines) and write the **rule inventory** into
      `openspec/changes/0041_02_backlog-store-abstraction/rule-inventory.md`: one row per section and
      subsection heading of the current file, with columns `heading` | `destination`
      (`core` / `backend` / `split`) | `note`. For every `split` row, name **which sentences** go
      which way. **Verify:** every `##` and `###` heading in the current file appears exactly once in
      the table, and no row is left without a destination.
- [ ] 1.2 Confirm the split boundary matches `design.md` § *The split, heading by heading*. The
      backend destinations are exactly: *The file* (the path and its project-scoped one-per-repository
      framing, the `.gitattributes` line-endings note, the `/openspec/` worked example and its
      `.gitignore`-specific reasoning, and the **path-specific** half of the plain-data-file paragraph —
      **excluding** the three obligations task 1.3 (d)–(f) retains in the core: never-rely-on-version-control,
      the **general** not-an-OpenSpec-artifact obligation, and **ignore-rule non-mutation**),
      *Schema (v1) → Top level*, *Tolerant read* (the JSON-parsing mechanics and unknown-key
      capture), *Canonical write* (all of it **except** rule 7's `updatedAt` scoping), *Unrecognized
      keys are preserved*, *Version gate*, and *IO protocol* (**except** *Never a blind write* and the
      no-locking posture). **Verify:** `rule-inventory.md` and `design.md` § *The split, heading by
      heading* disagree nowhere; any disagreement is resolved in favour of `design.md`.
- [ ] 1.3 Record in `rule-inventory.md` the six rules that are **deliberately kept in the core even
      though they appear inside a relocating section**, each with its one-line reason: (a) canonical
      write rule 7 — `updatedAt` is bumped only on entries the operation changed — because it is a
      writer obligation every backend owes and both sibling skills cite it as `ptp-backlog`'s;
      (b) *Never a blind write*, a lost-update obligation any backend owes; (c) the no-locking /
      concurrency-out-of-scope posture; (d) the never-rely-on-version-control durability consequence;
      (e) the **not-an-OpenSpec-artifact** obligation — the OpenSpec CLI reads, validates, lists, and
      archives none of the backlog, and no ptp command treats it as a change artifact — which the spec
      delta states **"under any backend"**, so filing it under `local-files` would silently release the
      next backend from it, the same reasoning `design.md` § 6.2 applies to *Never a blind write*;
      (f) the **ignore-rule non-mutation** obligation — whether the backlog store is tracked by version
      control stays the **host repository's** decision, and ptp adds, modifies, and removes **no**
      `.gitignore` or `.gitattributes` rule covering it, in either direction — because it is the **premise**
      that (d)'s never-rely-on-version-control consequence follows from, and the spec delta states it for
      the resolved backend's store rather than for a file. Keeping premise and consequence together is what
      removes the dangling *"As stated under The file"* reference (task 4.4 (b)); filing the premise under
      `local-files` would leave the core asserting a consequence whose reason lives in another layer, and
      would release a future backend to start editing the host repository's ignore rules.
      **Verify:** all six appear with reasons, and none of the six is also written into the backend
      skill in task 3.
      **Then record, separately and under its own heading, the four *interface/mechanism pairs*** — rules
      that legitimately appear on **both** sides of the seam because the core states the **obligation** at
      the interface while the backend states its **mechanism**. These are **not** drift and **not**
      retentions, and task 7.1 must not flag them: (i) *Never a blind write* — core obligation of `commit`
      (task 4.4); `local-files` satisfies it by re-reading the whole file (task 3.8); (ii) **`read-document`
      creates nothing** — core primitive contract (task 2.1); `local-files` realizes it as "an absent file
      is read as the empty backlog without being created on disk, and no read ever creates it" (task 3.8);
      (iii) **`write-document` creates the store on demand** — core primitive contract (task 2.1);
      `local-files` realizes it as pseudocode step 10's on-demand file creation (task 3.8); (iv)
      **`write-document` is never partial** — core primitive contract (task 2.1); `local-files` realizes it
      as "the full byte sequence is assembled in memory before anything is written" (task 3.8). For each
      pair, record the **core sentence** and the **backend sentence** side by side so the distinction is
      checkable rather than asserted. Pair (i) is already stated in the spec delta as a core obligation with
      a `local-files` realization; pairs (ii)–(iv) follow the identical shape, which is why they are
      registered here rather than being discovered as apparent double-ownership at task 7.1. **Verify:** all
      four pairs appear with both sentences quoted, and no pair's **core** sentence names a file, a path, or
      JSON.

## 2. Add the two new core sections (purely additive — nothing moves yet)

- [ ] 2.1 In `skills/ptp-backlog/SKILL.md`, add a `## Store operations` section after `## Purpose`.
      Define the **two backend primitives** — `read-document` (return the stored document in the
      core's in-memory shape with unknown data captured, or the fact that no backlog exists yet, or a
      fatal problem from the core vocabulary; **creates nothing**) and `write-document` (persist a
      complete in-memory document as **one** durable operation, creating the store on demand, never
      partially) — as a table with a `Primitive` and a `Contract` column. State that a backend supplies
      exactly these two and that **no core rule may name a third**. Also state the **reserved
      store-unreachable outcome**, for **both** primitives as the spec delta requires: `read-document`'s
      three results are the outcomes the **core defines**, and a backend for which failing to reach its
      store at all is a **routine** mode reports that failure as a further, distinct
      outcome of **`read-document` *and* `write-document`** — distinct from "no backlog yet" and from every
      validation problem — with its conditions, reporting, and recovery left to that backend. Task 2.8 (c)
      then makes that outcome **document-less** and attaches the obligation **per primitive the backend
      supplies**; write this row so 2.8's scoping refines it rather than contradicting it, and do not state
      the obligation as owed by both primitives regardless of which shipped. Reserve it;
      do **not** define it, and do **not** claim `local-files` cannot fail to reach its store: filesystem
      **access** failures (permission denied, IO error, unavailable volume) are left exactly as unspecified
      as the pre-change contract leaves them, because specifying them would change `local-files` behavior
      (`design.md` § 3.1). This is
      what the spec delta requires and what keeps the "no validation code outside the vocabulary" rule
      honest (see `design.md` § 6.1 and § 10). **Verify:** the section names
      exactly two primitives and no path, no file format, and no wire protocol; the reserved fourth
      outcome is stated as reserved-not-defined **for both primitives** and names no transport, no error
      shape, and no retry policy. **Also amend `write-document`'s `Contract` cell** so its *one durable
      operation, never partially* guarantee reads "unless the backend declares `atomic: false`", pointing at
      task 2.7's subsection — never leaving the core asserting a guarantee a registered backend cannot meet
      (`design.md` § 3.5's stated reason).
- [ ] 2.2 In the same section, define the **four core operations** as a table (`Operation` | `Kind` |
      `Contract`): `load` (`read-document` then the core validator → `{ document, problems }`; every
      command's first store act), `allocate-id` (the *Id allocation* rule below, a pure function of the
      loaded document, no persisted counter, in **every** backend), `ready-set` (the *Ready set* rule
      and its order, over materialized fields only), and `commit` (re-`load` immediately before
      modifying per *Never a blind write*, apply the in-memory modification, then **exactly one**
      `write-document`). State that the core operations are defined **once, here, over the primitives**,
      so a new backend implements two primitives rather than four operations. **Also amend `ready-set`'s
      `Contract` cell** so it carries **both** capability-scoped definitions rather than reading as
      unconditional: under **`dependencyTracking: true`** the *Ready set* two-condition predicate in its
      topological order over materialized fields only; under **`dependencyTracking: false`** the `pending`
      entries in ascending numeric `BK-NNNN` order, with no dependency predicate and no topological pass —
      pointing at task 4.11 (a)'s `## Ready set` addition rather than restating its wording, and never
      leaving the core asserting one definition a registered backend does not follow (`design.md` § 3.2 and
      the spec delta's `ready-set` row both carry both definitions; task 7.9 (a) audits this cell). **Verify:**
      each of the four rows cites the core section that defines its semantics rather than restating it, and the
      `ready-set` and `write-document` cells are the two that name a capability (the two amended cells task
      7.9 (a) expects).
- [ ] 2.3 In the same section, add the **write-point table** (`#` | `Write point` | `Performer` |
      `What it records`) with exactly six rows: `add-entry` (`/ptp:backlog-add` — the new entry **and**
      every accepted detection edge with its evidence), `edit-entry` (`/ptp:backlog-edit` — the user's
      field/edge/status edit, any re-detected edges, any settlement and its `runBaseline` clear),
      `take-epic` (`/ptp:backlog-run` WRITE 0 — `status: in-progress` **and** `runBaseline` together,
      before the epic's work), `record-links` (`/ptp:backlog-run` WRITE 1 — `changeEpics` +
      `attributionWarnings`, merged never replaced, status still `in-progress`), `settle-run`
      (`/ptp:backlog-run` WRITE 2 — the terminal `done`/`blocked`, the `notes` line on halt, and the
      runner's only `runBaseline` clear), and `resume-done` (`/ptp:backlog-continue` — guard 4's
      `blocked` → `done`, `changeEpics` retained, `runBaseline` cleared). State that each write point is
      **exactly one `commit`**, that the enumeration is **closed**, and that a seventh durable backlog
      write would be a change to this contract rather than an implementation of it. State that the table
      **records** where each write already lives (`ptp-backlog-run`'s *write protocol*,
      `ptp-backlog-continue`'s guard-4 write shape, and the two writer commands) and **changes none of
      their field-level rules**. **Verify:** the six rows match `skills/ptp-backlog-run/SKILL.md`
      § *The write protocol* (WRITE 0/1/2) and `ptp-backlog-continue`'s row-8 write shape field for
      field, with nothing added and nothing dropped.
- [ ] 2.4 Add a `## Backend resolution` section immediately after `## Store operations`. It SHALL:
      resolve `backlog.system` **once per invocation, before the first store operation**, per
      `0041_01`'s config contract — **cited, not restated** (no layering algorithm, no default value
      restated, no reader-posture restated here); map the resolved value through a **backend registry
      table** (`Resolved backlog.system` | `Backend skill`) whose single row is `local-files` →
      `ptp-backlog-store-local-files`; bind **every** store operation of that invocation to that one
      backend, forbidding mid-invocation re-resolution so a command can never read through one backend
      and write through another; and **refuse non-silently** — naming the resolved value and every
      registered backend, performing **no read and no write** — when the resolved value has no
      registered backend. State that resolution is read-only: it touches no store, creates no file, and
      runs no git. **Verify:** the registry table has exactly one row; the section names no path and no
      wire format; the words "GitHub" and "MCP" do not appear.
- [ ] 2.5 State in `## Backend resolution` that this table is the **only** place in the repository that
      maps a `backlog.system` value to an implementation, and that **no command file** names a backend and
      **no skill** names a backend except this registry table and a backend skill identifying **itself**
      (the delta's wording — a backend contract that could not name itself would be unusable; one skill
      naming another is what is forbidden). **Verify:** `grep -rl "ptp-backlog-store-local-files" commands/ skills/` returns
      **only** `skills/ptp-backlog/SKILL.md` and (after task 3) the backend skill itself.
- [ ] 2.6 In `## Store operations`, add a **`### Backend capability declarations`** subsection: the interface
      defines exactly two capabilities and no third, which a backend may declare explicitly or omit (an
      **omitted declaration means `true`**, so only a backend that differs from the default must declare —
      and silence is never a claim of exemption). Present them as a table (`Capability` | `Values` |
      `Governs`) whose `Governs` column names only the **areas** each declaration governs and states no
      consequence of either value, with rows
      `dependencyTracking` (`true`/`false` — whether the backend stores `dependsOn` /
      `dependencyEvidence` / `dependencyRejected`, whether dependency detection is ever invoked against it,
      and which `ready-set` definition applies) and `atomic` (`true`/`false` — whether `write-document`'s
      one-durable-operation guarantee holds as written or task 2.7's substitute applies). State: both are
      **capabilities of the backend, never user configuration** (no config key, no override, no
      per-invocation token; `0041_01`'s keys are unaffected and need no change); a backend that declares
      neither is held to **`true` for both**, so every guarantee holds as written for a backend that does
      not declare otherwise; and `local-files` declares **`true` for both explicitly** rather than relying
      on the omission default (so its regime is readable without inference), so nothing about it changes.
      Then state the six consequences of `dependencyTracking: false` **once**, per `design.md` § 3.4.1:
      (a) the three dependency fields are **absent or ignored**, never defaulted-to-empty-and-enforced;
      (b) the five-phase dependency-detection process is **never invoked** — a capability-gated **core
      process**, explicitly **not** a fifth core operation, so task 2.2's four-operation enumeration stays
      closed; (c) `ready-set` is **redefined** as *the `pending` entries in ascending numeric `BK-NNNN`
      order*, with no dependency predicate and no topological pass; (d) `/ptp:backlog-add`'s detection step
      is a **no-op** and `/ptp:backlog-edit`'s edge / evidence / rejection write points **do not exist**,
      the wiring being `0041_04`/`0041_05`'s concern while the **gate** is stated here; (e) the runner's
      dependency-edge reconciliation and additive-reconciliation machinery are `dependencyTracking:
      true`-only, while **`take-epic` / `record-links` / `settle-run` / `resume-done` are unaffected** —
      those are not dependency concepts; (f) `blocked` stays **generically reachable** while **no
      dependency-rejection mechanism sets it**, a nuance `0041_06` wires. Close with the statement that the
      nine-code vocabulary is unchanged and the four graph codes (`unknown-id`, `self-edge`, `cycle`,
      `depends-and-rejected`) are **unreachable rather than removed** under `dependencyTracking: false`,
      writer eligibility being unaffected. **Verify:** the entry model is stated as thirteen fields with no
      variant; the words "config", "configure", and `backlog.` appear in this subsection only in the
      not-user-configuration statement; "GitHub" and "MCP" do not appear; and the six consequences and the
      named-unaffected set are each stated exactly once.
- [ ] 2.7 In `## Store operations`, add a **`### The declared non-atomic exception`** subsection: a backend
      declaring `atomic: false` is **exempt from `write-document`'s atomicity guarantee** and instead owes
      all four of — (1) an explicit **ordered write sequence**, create/identity first, then every remaining
      payload field, with the **`status` write dispatched LAST** and no `status` write dispatched until
      every other payload write has landed; (2) an explicit **partial-failure report** naming exactly which
      fields and items landed and which did not, never a silent partial success and never a report implying
      an atomicity that did not happen — stated as a **non-omission** rule, not a promise of omniscience, so
      a genuinely indeterminate fate is named **unknown** rather than classified either way or omitted
      (`0041_05`'s `unresolved` family is that reading and is accepted, not a departure); (3) a
      **re-read-before-write** rule (pre-dispatch snapshot plus
      pre-write check on merge-written fields) substituting for `local-files`'s whole-file
      read-modify-write, the core never-a-blind-write **obligation** being unchanged; and (4) **fail-stop
      only** — no compensating write, no rollback, no cleanup write. State that the exemption covers
      **atomicity and nothing else** (never-a-blind-write, the no-locking posture, and every core semantic
      rule are still owed under either declaration); that this contract states the substitute's **shape**
      and authors none of it; that `0041_05_github-projects-write-path` is its **first and currently only**
      consumer, whose already-designed sequence / report / snapshot / fail-stop posture is **accepted** as a
      legitimate realization; and that `local-files` declares `atomic: true` and is unaffected.
      **Verify:** all four substitute obligations are present with `status`-last stated as an absolute; the
      subsection names no transport, no mutation, no stage list, no retry policy, and no error shape; the
      words "GitHub", "GraphQL", and "MCP" do not appear (task 7.5 greps for them); and no sentence weakens
      `local-files`'s never-partially guarantee.

- [ ] 2.8 In `## Store operations`, state the **additive read path** — four parts, all of which the spec
      delta already carries and which sibling slices `0041_03`–`0041_05` gate on, so none of them is
      optional:
      (a) **`read-document`'s result is additive, not fatal-only.** Enumerate the **three shapes this
      contract defines**, keeping them aligned with task 2.1's "three results the core defines" and with the
      reserved outcome as the **fourth**: (1) a document
      **optionally with** an ordered list of **backend-discovered problems** drawn from the nine codes (which
      the core **merges** into its own list and orders by the core's sort key, the backend reporting only)
      and optionally an `unavailable` mask; (2) **no backlog exists yet** — the pre-existing result, neither
      absorbed into (1) nor conflated with (3); and (3) a
      problem with **no document**, for a fatal finding that *precludes* one. Do **not** put the reserved
      outcome in this list of three — it is the **fourth**, reserved-not-defined shape, and listing it as
      one of the three while the very next paragraph calls it "further/fourth" is the contradiction this
      wording exists to avoid, as is dropping "no backlog exists yet" from the enumeration when the
      primitive table and `load` both still treat it as its own result. `0041_04`'s design cites exactly
      this four-result algebra. State the additive rule explicitly — admitting problems only *alongside* a
      document would leave an obtained-but-uninterpretable store unrepresentable, which is a worse hole
      than the one being closed.
      (b) **The `unavailable` mask.** A backend reporting a `malformed-entry` it discovered on an entry's own
      serialized body MAY carry, out of `read-document` and **alongside** the document, a mask **naming the
      affected entries and fields**. State that it is **not** a substituted field value (the document stays
      shape-identical over the slots the backend materializes, so the core validator runs unchanged), that a
      masked field is **rendered** as unavailable in the entries table and the attention section, and that it
      SHALL NOT be defaulted to its schema empty value. State **no** core-side derivation-exclusion rule —
      the mask governs rendering.
      (c) **The reserved outcome is document-less, and its masking rule is exact.** Amend task 2.1's reserved
      outcome so it says the outcome carries **no document**, then state the rule in three parts: nothing is
      **fabricated** in a document's place (no empty backlog, no guessed version — an unreachable store never
      renders as an empty backlog); every computation defined over document **content** is **withheld** (no
      entries, no ready set, no allocated id); and nothing that does **not** depend on content is suppressed
      on that account (the resolved store's identity, the outcome's own detail, and the recommendation are
      still reported). Do **not** write the unqualified "nothing computed reads an unavailable field" — it is
      an assertion, not the rule.
      (d) **`load` propagates every document-less result.** State it as the general rule over **both** such
      results — the document-less fatal problem of (a) and the reserved outcome of (c) — with `load`
      performing **no** validation and **no** computation, inventing no placeholder document, and exposing
      each as a result distinct from "document + problem list", from "no backlog yet", **and from each
      other**. A rule covering only one leaves the other defined and undeliverable, every command reaching
      the store only through `load`.
      Also **scope the two sentences** task 2.1 wrote and no others: "a backend supplies exactly two
      primitives" bounds **which** primitives a backend may supply and does **not** require both to have
      shipped — a backend registering only its `read-document` half is a legitimate **intermediate** state,
      with `commit` **refusing non-silently** (naming the backend and the unshipped primitive, never falling
      back to another store) — and the reserved outcome's reporting obligation attaches **per primitive the
      backend supplies**, imposing nothing through a primitive it does not supply. **Verify:** all four parts
      are present; the document-less shape is stated as **surviving** rather than absorbed; the mask names
      entries and fields and no substituted value appears; the masking rule's three parts are all present and
      none is stated as blanket suppression; `load`'s propagation names **both** document-less results; and
      exactly the two sentences above carry the read-only scoping, restated in no **third normative
      sentence**. A `#### Scenario:` in the spec delta **asserting** the read-only intermediate state is
      **not** a third restatement and is not counted here — a scenario exercises a rule rather than
      establishing it, and the delta's *A backend registering only its read half is a legitimate
      intermediate state* scenario is required, not surplus.
- [ ] 2.9 In `### Backend capability declarations`, add the **store-maintained timestamp** capability
      **note** — deliberately **not** a third capability, so the *exactly two capabilities and no third*
      sentence of task 2.6 stands and no row is added to its table. A backend MAY declare, in its own skill,
      that `updatedAt` (or another timestamp field) is **maintained by the store itself**, the store
      accepting no application-supplied value for it. Where declared: the core's bump-on-changed-entries
      obligation (task 4.3) is **discharged by the store's own timestamping**; a writer that sends no value
      for that field has **not** written **partially**, the field being persisted by the store rather than by
      the writer, and no validation problem is reported on that account; the discharge covers **every point
      at which a writer would otherwise supply a value** for that field — the **initial** stamp on a newly
      composed entry (`/ptp:backlog-add`'s `createdAt`/`updatedAt` composition rule) as well as the later
      bump, since a discharge worded for the bump alone would leave a declaring backend unable to create an
      entry at all; and the discharge covers **setting**
      that field and nothing else — reading it, validating its shape, and every other core rule stay owed.
      State that `local-files` declares no field store-maintained (its write path sets `updatedAt`
      explicitly) and is unaffected. Point task 4.3's `commit` obligation and task 2.2's `commit` cell at
      this note rather than restating it. **Verify:** the capability table still has exactly two rows; the
      note adds no config key, no override, and no rule scoped to its **absence**; and `local-files`'s
      explicit-setter statement is present.

## 3. Create the `local-files` backend skill

- [ ] 3.1 Create `skills/ptp-backlog-store-local-files/SKILL.md` with YAML frontmatter (`name`,
      `description`) in the house style of `skills/ptp-agent-roles/SKILL.md`. The description SHALL say
      it is the `local-files` backlog store backend — owning the `openspec/backlog.json` path, the
      version gate, the tolerant-read / canonical-write serialization with unknown-key preservation, and
      the whole-file read-modify-write IO protocol with on-demand creation — that it implements
      `ptp-backlog`'s two store primitives and is **named by that skill's backend registry**, and that
      it owns **no** semantics (entry model, problem vocabulary, allocation, ready set, detection,
      transitions, recovery all stay in `ptp-backlog`). **Verify:** frontmatter parses and the file is
      discovered alongside the other `skills/*/SKILL.md`.
- [ ] 3.2 Write its `## Purpose`: it is one of `ptp-backlog`'s registered backends, invoked only through
      that skill's store operations, and it is a **pure prose contract** that reads nothing on its own
      and writes nothing by itself — the same posture the core has. State the two primitives it
      implements by name (`read-document`, `write-document`) and that it implements **no** core
      operation. **Also state its two capability declarations** in one line —
      **`dependencyTracking: true`** and **`atomic: true`** — citing `ptp-backlog`'s
      `### Backend capability declarations` (task 2.6) for what each governs and **restating none of the
      consequences**: declaring `true` for both is exactly today's behavior, so this backend inherits the
      two-condition ready predicate, the five-phase detection process, and the never-partially write
      guarantee unchanged. **Verify:** the section cites `ptp-backlog` as the owner of the interface and
      claims no semantics of its own; the two declarations appear exactly once each; and no consequence of
      either capability is restated here (a declaration is not a rule).
- [ ] 3.3 Move `## The file` — the `openspec/backlog.json` location, the "one backlog per repository"
      scoping, the `.gitattributes` line-endings note, ptp's own-repo `/openspec/` worked example, and the
      **path-specific** half of the plain-data-file paragraph
      (that `openspec list` / `openspec list --specs` never mention *this path*) — **verbatim**, adjusting
      only the sentences that referred to "this change" (`0036_01`'s historical framing) so they read as
      this backend's standing rules. **Three obligations inside this section stay in the core** and are
      cited here in one line each, never restated: (a) the **never-rely-on-version-control** consequence
      (task 4.6 (a)); (b) the **not-an-OpenSpec-artifact** obligation in its general form — the OpenSpec CLI
      reads, validates, lists, and archives none of the backlog and no ptp command treats it as a change
      artifact — which the spec delta states **"under any backend"** (tasks 1.3 (e), 4.6 (b)); and (c) the
      **ignore-rule non-mutation** obligation — tracked-or-not is the host repository's decision and ptp
      adds, modifies, and removes no ignore or attribute rule covering the store, in either direction —
      which is (a)'s **premise** and must travel with it (tasks 1.3 (f), 4.6 (c)). Leaving any of the three
      here would release the next backend from it. **Verify:** the `.gitattributes` note and the "one
      backlog per repository" scoping are present and unchanged in wording; the "ptp SHALL NOT
      add, modify, or remove any ignore or attribute rule" sentence is in `ptp-backlog` and **not** here
      (this file cites it, and keeps the `.gitignore`-specific *reasoning* — ptp's own repository ignoring
      `/openspec/` wholesale — as the worked example of that core rule); and neither the general
      not-an-OpenSpec-artifact obligation nor the never-rely-on-version-control consequence is restated
      here.
- [ ] 3.4 Move `### Top level` (the `version` / `epics` two-key envelope with its table) and
      `### Version gate` (the three-row table plus the whole *Why the write direction refuses too*
      argument) **verbatim**. **Verify:** the version-gate table still has exactly three rows and the
      unknown-key-preservation-cannot-be-relied-on argument survives word for word.
- [ ] 3.5 Move the **serialization half** of `### Tolerant read`: how JSON types are checked, and the
      capture of unrecognized keys for preservation. Leave in the core the entry-model half — exactly
      three required fields, the reader supplying empty values **in memory only**, an absent required
      field being a `malformed-entry` never defaulted, and a wrong type / out-of-enum `status` /
      malformed `id`, `attribution`, or prefix being **reported and never coerced**. Here, state those
      four as **inherited from `ptp-backlog`'s entry model** with a pointer, and add only what is
      JSON-specific. **Verify:** the four entry-model rules appear in `ptp-backlog` and are **not**
      restated as rules here (a pointer is not a restatement).
- [ ] 3.6 Move `### Canonical write` rules 1–6 **verbatim** — every recognized field in canonical key
      order including empty ones, `epics` sorted ascending numeric, the id-array and `changeEpics`
      sorting, the `dependencyEvidence` key ordering with its total-order tail, the whole
      **malformed-identifier ordering** paragraph (including the not-an-object / no-`id` element
      fallback and the malformed-container verbatim-unsorted rule), and the two-space / single trailing
      newline / LF / UTF-8-without-BOM output shape. Do **not** move rule 7 — it goes to the core
      (task 4.3) — and cite it here instead.
      **Two in-file references inside rules 1–6 point at headings that stay in the core, and both must
      become explicit cross-layer citations** (the general rule in *Global constraints*): rule 1's "in the
      canonical key order **above**" → the canonical key order in `ptp-backlog`'s `### Entry object`; and
      rule 5's parenthetical "(see *Writer eligibility*)" → `ptp-backlog`'s `### Writer eligibility`.
      Left as-is they dangle in the backend file and fail task 7.1 (i). **Verify:** a word-level diff of
      rules 1–6 against the pre-change file shows no change other than section framing **and those two
      re-pointed references**; rule 7's text appears in `ptp-backlog` and not here; and no reference in
      this section resolves to a heading absent from this file.
- [ ] 3.7 Move `### Unrecognized keys are preserved` **verbatim** — the top-level and in-entry scope,
      the after-the-recognized-keys placement, the ascending-lexicographic ordering, the
      `changeEpics`-element scope paragraph with its worked example, the never-re-sort-inside-an-unknown-
      value rule, the data-not-lexical-form paragraph, and the rationale. **Verify:** the worked
      `{ "id": "0041", "attribution": "terminal-report", "future": true }` example and the
      "byte-identity guarantee therefore ranges over" sentence are both present unchanged.
- [ ] 3.8 Move `## IO protocol` **verbatim** — but **not** its opening line as written. That line reads
      "Whole-file read-modify-write. **No locking**, no partial writes", and *no locking* is core retention
      1.3 (c), moved to the core by task 4.4; carrying it here too would duplicate a retained core rule and
      fail tasks 1.3, 4.4, and 7.1. Drop the "No locking" clause from the backend's opening line — keeping
      only the whole-file / no-partial-write **mechanism** — and cite the core for the posture. Then move
      the rest: the READ/WRITE pseudocode block, on-demand creation, and
      the two absolutes (never overwrite an unparseable file; no read ever creates the file and an empty
      backlog file is never created as a separate initialization step). Update **only** the WRITE
      block's parenthetical historical note about `0036_01` so it does not read as current scope.
      Leave `### No locking, no blind writes` **in the core** (task 4.4) and cite it here, stating that
      this backend satisfies *Never a blind write* by re-reading the whole file.
      **"Verbatim" does not mean the block may restate a core rule.** Three of its ten steps reach across
      the seam and must read as **citations**, not as rules this backend owns: step 4 (*apply the version
      gate*) cites this backend's own `### Version gate` (task 3.4) — fine as-is; step 5 (*normalize in
      memory / tolerant read*) is a **split** concern, so it cites `ptp-backlog`'s entry model for the
      required/empty/never-coerce half and keeps only the JSON-mechanics half (task 3.5); and step 6
      (*validate; writers refuse past any FATAL problem and past the two structural problems …, per the
      writer-eligibility rule below*) is **wholly core** — rewrite it as a one-line "run `ptp-backlog`'s
      validator and apply its writer-eligibility rule" pointer, deleting the restated fatal/structural
      and writer-eligibility text and the now-dangling "below". Leaving step 6 verbatim would put a core
      rule in two files, which the *every rule has exactly one home* global constraint forbids and
      task 7.1 would fail. **Verify:** the pseudocode still has ten numbered steps in the same order and
      the two absolutes are stated as absolutes; steps 4–6 name no validation problem code, no
      fatal/structural class, and no writer-eligibility condition of their own; and none of step 6's
      deleted text appears anywhere in this file; and the phrase "no locking" appears in `ptp-backlog` and
      **not** in this file.
- [ ] 3.9 Add a `## Fatal-condition mapping` section: this backend supplies the **conditions** that
      raise the core's three fatal codes — `unparseable-file` (the file is not valid JSON, reporting the
      parser's message and, when available, the line), `unsupported-version` (`version` is an integer
      greater than 1, reporting the found version and the supported one), and `malformed-file` (the
      document parses but is not an object, or `version` is absent / non-integer / less than 1, or
      `epics` is absent or not an array, reporting which top-level expectation failed). State that the
      **names, the fatal class, the emission order, and the consequences are the core's** and are cited
      here, not redefined. **Verify:** the three conditions match the pre-change *Problem codes* table's
      `Condition` and `Reported detail` cells word for word, and no fourth code is introduced.
- [ ] 3.10 Add a closing `## What this backend does not own` section listing, with pointers: the entry
      model, the nine-code vocabulary and its fatal/structural split, writer eligibility, id allocation
      and numeric ordering, the ready set, dependency detection, the status transition table and its
      guards, the recovery/reconciliation machinery, and the change-prefix set. **Verify:** every item
      resolves to a real heading in `skills/ptp-backlog/SKILL.md`.

## 4. Reduce `ptp-backlog` to the core, keeping the retained residue

- [ ] 4.1 Delete from `skills/ptp-backlog/SKILL.md` exactly the blocks task 3 moved, replacing each
      with **one** short pointer sentence naming the concern and directing the reader to *Backend
      resolution* → the resolved backend (never naming `local-files` as *the* store). **Verify:** no
      deleted rule's text remains anywhere in the file, and no pointer names a path.
- [ ] 4.2 Retitle the document and rewrite `## Purpose` for the two-layer shape: the core owns the
      storage-independent semantics, the store-operations interface, and the resolution seam; a
      registered backend owns location, serialization, and IO. Keep the single-source-of-truth framing
      and the pattern citations (`ptp-branch-guard`, `ptp-codex-mode`, `ptp-agent-roles`,
      `ptp-parallel-fanout`) and keep the "pure prose contract — reads nothing, writes nothing, edits
      nothing" paragraph. **Verify:** the purpose states the layer split in its first three sentences
      and still claims no side effects.
- [ ] 4.3 Move canonical write rule 7 into the core, under `## Store operations` as an obligation of
      `commit`: `updatedAt` is bumped **only** on entries the operation actually changed; a whole-store
      write must not restamp untouched entries; the bump is not an exception to never-coerce, which
      scopes to the read; and on an entry the operation did not change a malformed `updatedAt` is left
      exactly as found and stays reported. **Verify:** the paragraph's wording is unchanged apart from
      "whole-file write" → wording that covers any backend, and
      `grep -n "restamp" skills/ptp-backlog/SKILL.md` hits.
- [ ] 4.4 Move `### No locking, no blind writes` into the core, under `## Store operations`: no locking
      (concurrent writers out of scope, the runner forbidden from fanning out, `ptp-parallel-fanout`
      cited), the mitigation being the never-a-blind-write rule rather than a lockfile or git, and
      **Never a blind write** — every writer re-reads immediately before modifying and must not carry an
      in-memory document across an operation that could have been interleaved. Three sentences of this
      section need adjusting as it becomes a core rule, and adjusting them is part of this task:
      (a) "every writer **re-reads the file** immediately before modifying it" → wording that names the
      **store**, since a core rule asserting a *file* is false under a non-file backend (`design.md`
      § 6.1's stated failure mode) — the spec delta's MODIFIED *Whole-file read-modify-write IO* requirement
      already words it as "re-reading immediately before modifying", with "by re-reading the whole file"
      left to `local-files`; (b) the cross-reference "**As stated under *The file***, whether the path is
      tracked at all is the host repository's decision" → a citation of the core durability posture task 4.6
      retains, because `## The file` relocates to the backend and this reference would otherwise dangle,
      and because task 4.6's Verify forbids the core naming an ignore file or a path; (c) the sentence
      asserting that version-control recovery is never assumed is **task 4.6's** retained paragraph — state
      it once, there, and cite it from here rather than keeping both copies (a rule in two core places is
      still the drift this change exists to prevent). **Verify:** the never-a-blind-write sentence appears
      in `ptp-backlog` and **not** in the backend skill; `commit`'s row in task 2.2's table cites it; the
      section names no path and no ignore file; no reference to a relocated heading dangles; and the
      never-rely-on-version-control sentence appears exactly once in the core.
- [ ] 4.5 In `## Id allocation`, change "a pure function of the **file's** current contents" to "of the
      **store's** current contents" and keep every other sentence — the `BK-` format and its minimum
      width, case sensitivity, `max + 1` over **every** entry regardless of status, the empty-store
      `BK-0001`, no persisted counter, the numeric-never-lexicographic rule, the no-interaction-with-
      the-selector paragraph, and the ids-can-be-reused-after-a-hand-deletion limitation. **Verify:**
      only the file→store wording differs from the pre-change section.
- [ ] 4.6 Keep **three** postures from `## The file` in the core, as one short paragraph applying to
      **every** backend: (a) the **never-rely-on-version-control** durability consequence; (b) the
      **not-an-OpenSpec-artifact**
      obligation in its general form — the OpenSpec CLI reads, validates, lists, and archives none of the
      backlog, and no ptp command treats it as a change artifact — matching the spec delta's *"under any
      backend"* wording, with the path-specific phrasing left in the backend; and (c) the **ignore-rule
      non-mutation** obligation, which is (a)'s premise and therefore states (c) **before** (a) in the same
      paragraph: whether the backlog store is tracked stays the host repository's decision, ptp SHALL NOT
      add, modify, or remove any ignore or attribute rule covering it in either direction, and
      *consequently* version control is not a guaranteed recovery mechanism. Word (c) for **any** store —
      the delta says "covering the resolved backend's store" — and leave the `.gitignore`-specific worked
      example (ptp's own repository ignoring `/openspec/`) in the backend (task 3.3). **Verify:** the core
      sentence "version control is not a guaranteed recovery mechanism" (or its exact retained wording) is
      present and is stated as a *consequence of* (c) rather than free-standing; the general
      not-an-OpenSpec-artifact obligation is present and names no path; the ignore-rule non-mutation
      sentence is present, names the rule **kinds** `.gitignore` / `.gitattributes` exactly as the delta
      does, and names **no path to the store** (task 7.1 (ii) permits this hit for exactly that reason);
      and no dangling reference to the relocated `## The file` remains (task 4.4 (b)).
- [ ] 4.7 Leave `## Validation`, `## Ready set`, `## Dependency detection`, `## Status transitions and
      their guards`, and `## Recovery and reconciliation` **byte-unchanged**, except for these three
      edits: (a) in the *Problem codes* table, replace the three fatal rows' `Condition` cells with a
      pointer to the resolved backend's *Fatal-condition mapping* while keeping their `Code`, `Class`, and
      `Reported detail` cells; (b) in *Validation*'s preamble state that the nine names, the emission
      order, the fatal/structural split, and writer eligibility are the core's in every backend; and
      (c) **de-file-ify the core sentences that say "file" where they mean the store** — the `unknown-id`
      row's "names no entry in the **file**" → "in the **backlog**", *Cycle detection*'s "over the whole
      **file's** `dependsOn` edge set" → "the whole **backlog's**", and any sibling sentence in these five
      sections whose subject is the store rather than a serialization fact — **including**, named so it is
      not lost to the "byte-unchanged" framing, *Dependency detection* → *Phase 5 — apply and persist*
      (~line 641): "Then persist through this skill's ***IO protocol*** — the whole-file
      read-modify-write above" is a **core** section citing a **relocated** heading by a storage mechanic's
      name, and becomes a citation of the `commit` store operation (task 2.2). That line is the one place
      this task and task 5.6's sweep would otherwise give conflicting instructions: **4.7 owns the
      rewording**; 5.6 only confirms no remaining hit states a storage rule as its own. Edit (c) is
      **required**, not
      optional: the spec delta's MODIFIED *Validation reports a fixed problem vocabulary and never
      repairs* requirement already carries exactly these rewordings, and a core sentence asserting a
      *file* is false under a non-file backend — `design.md` § 6.1's stated failure mode. It is the same
      one-word substitution task 4.5 makes in `## Id allocation` (`file's` → `store's`), and it changes no
      rule's content. **Task 4.11's capability-scoping additions to three of these five sections, and task
      4.12's backend-reported-problem additions to `## Validation`, are the
      further permitted changes** — those tasks own them, this task's byte-unchanged framing is otherwise
      unaffected, and no one of the three removes or reworks a rule another touches. **Verify:** `git diff` over
      those five sections shows changes **only** in the three
      fatal rows, the added preamble sentence, edit (c)'s file→backlog/store substitutions, and tasks
      4.11's and 4.12's additions; and every
      surviving occurrence of the word "file" in those five sections names a serialization or backend fact
      rather than the store. Apply the same substitution to the core half of `### Tolerant read`'s opening
      sentence ("so the **file** stays hand-editable" → wording that holds for any store), which the
      delta's MODIFIED *Reading is tolerant and writing is canonical* requirement also carries.
- [ ] 4.8 Append to `## What 0036_01 did not ship` a short note that `0041_02` moved the four storage
      blocks to a registered backend and added the store-operations interface and the resolution seam,
      changing no rule's content — so a reader following an old citation knows where the text went.
      Refer to the destination as "**the registered backend**, reached through `## Backend resolution`" —
      do **not** name `ptp-backlog-store-local-files` here. Task 7.4 and *Success criteria* 4 restrict the
      backend name inside this file to the **registry table** alone; naming it in a historical note would
      make 7.4's grep fail, and the pointer to `## Backend resolution` is what a reader following an old
      citation actually needs. **Verify:** the note names both new sections and directs the reader to
      `## Backend resolution`, and contains no backend skill name.
- [ ] 4.9 Rewrite the `ptp-backlog` frontmatter `description` to match the new ownership: drop the
      location / version-gate / serialization / IO-protocol clauses, add the store-operations interface
      and the backend-resolution seam, and state that `local-files` is the **only registered backend**, so
      behavior is unchanged wherever `backlog.system` resolves to it. Do **not** restate the default —
      that `local-files` *is* the default is `0041_01`'s fact, cited via *Backend resolution*, per the
      no-new-config-key constraint above. **Verify:** the description no longer claims to own
      `openspec/backlog.json`'s path or its serialization, states no default value, and parses as YAML.
- [ ] 4.10 **Retire the not-yet-consumed note.** `0041_01` installs, in this file's `backlog.*` resolver
      section, a note stating the keys are **not yet consumed** and naming `0041_02`…`0041_06` as the
      first consumers. This slice **is** the first consumer, so rewrite that note: `backlog.system` is
      consumed here, by `## Backend resolution`, which binds the invocation to the registered backend and
      **refuses non-silently** on an unregistered value; the other three keys (`backlog.mcpServer`,
      `backlog.projectOwner`, `backlog.projectNumber`) stay unconsumed and name `0041_03`–`0041_06`.
      Do **not** restate `0041_01`'s resolution algorithm or default while editing the note.
      **Verify:** `grep -n "not yet consumed\|nothing then consumes" skills/ptp-backlog/SKILL.md` returns
      nothing about `backlog.system`, and the file nowhere both consumes the key and calls it unconsumed.
- [ ] 4.11 **Scope the three capability-dependent core sections, adding nothing else.** Task 2.6 states the
      `dependencyTracking` consequences once, in `## Store operations`; this task makes the three sections
      that *carry* those rules point at that scope rather than reading as unconditional. Exactly three
      additions, and no rule is rewritten, softened, or removed:
      (a) **`## Ready set`** — keep the two-condition predicate, its status-by-status table, the
      topological order, the determinism paragraph, and the ownership note **verbatim**, and add that they
      define the ready set under a backend declaring **`dependencyTracking: true`**, while under
      **`dependencyTracking: false`** the ready set is **the `pending` entries in ascending numeric
      `BK-NNNN` order** — the next one in line — with no dependency predicate evaluated and no topological
      pass performed, and determinism preserved (it reads one field). State it as a **redefinition**, not as
      the same predicate with an always-true second clause: there is no graph, so there is nothing to
      filter. This addition is **required**, not optional, and its wording is fixed by the delta: the spec
      delta carries a MODIFIED *The ready set and its deterministic order are defined once* requirement
      making exactly this scoping — including its restatement that "once" means once **in the core** (the
      core defines both cases; no backend or runner supplies a ready-set rule of its own) and its
      `saved file` → `saved state of the resolved store` substitution, which is task 4.7 edit (c)'s same
      substitution applied here. Keep the skill's text and the delta's in agreement.
      (b) **`## Dependency detection`** — add one sentence at the top scoping the whole five-phase process
      to `dependencyTracking: true` backends, never invoked otherwise, and note it stays a **core process**
      rather than becoming a fifth store operation. Every phase's text stays byte-unchanged.
      (c) **`## Validation`** — add one sentence that the vocabulary stays nine codes and that the four
      graph codes (`unknown-id`, `self-edge`, `cycle`, `depends-and-rejected`) are **unreachable rather than
      removed** under `dependencyTracking: false`, with writer eligibility unaffected. Do **not** touch the
      `Class` cells, the emission order, the cycle-detection rule, or the `depends-and-rejected` invariant.
      Do **not** add a capability clause to `## Status transitions and their guards` or
      `## Recovery and reconciliation`: the transition table and the runner/resume write points are
      **not** dependency concepts and stay unconditional for every backend. `blocked`'s nuance — still
      generically reachable, nothing setting it by dependency rejection on a non-tracking backend — is
      stated once in task 2.6 (f) and left to `0041_06` to wire; do not restate it in these sections.
      **Verify:** exactly three sections gained exactly one capability-scoping addition each; no
      pre-existing sentence in any of them changed beyond task 4.7's edits; the transition table and the
      recovery section carry **no** capability clause; and no consequence stated in task 2.6 is restated
      here beyond the pointer each addition needs.

- [ ] 4.12 **Admit backend-reported problems in `## Validation`, and nowhere else.** Two additions, both
      carried by the spec delta's MODIFIED *Validation reports a fixed problem vocabulary and never repairs*
      requirement, so neither is optional:
      (a) one paragraph after the ownership preamble stating that a backend MAY report problems it
      **discovered itself**, through `read-document`, drawn from these nine codes and from no other
      vocabulary, and **not restricted to the three fatal ones** — the ground being that a serialization fact
      with no core analog (an entry body that will not parse) is discoverable only at parse time, so the core
      validator cannot derive it from the produced document — with the core **merging** any such problem into
      its own list and ordering the merged list by the core's sort key, and the backend reporting only: it
      SHALL NOT reclassify a code, reorder the list, or alter writer eligibility;
      (b) in the *Problem codes* table, the **`malformed-entry`** row's `Condition` cell gains
      *"plus any condition the resolved backend reports"* under that code, its `Code`, `Class`, and
      `Reported detail` cells and every listed core condition staying **verbatim**.
      Do **not** touch the other eight rows' `Condition` cells beyond task 4.7 (a)'s three fatal ones, and do
      **not** state this admission anywhere except `## Validation` and task 2.8 (a)'s interface sentence.
      **Verify:** the vocabulary is still nine codes; the `malformed-entry` row still lists every published
      core condition; no other row gained a backend clause; and the `unavailable` mask is described in
      `## Store operations` (task 2.8 (b)) and **not** duplicated here — a masked field is a rendering
      consequence of a reported `malformed-entry`, not a tenth code and not a second validation rule.

## 5. Re-point every citation

- [ ] 5.1 `commands/backlog.md` — its step 1 and its hard rules cite `ptp-backlog` for "the IO
      protocol". Re-point to the `load` store operation and add, to the hard rules, that the view
      resolves the backend through *Backend resolution* like every other backlog command and still
      creates nothing — **including the store itself**. The existing user-facing `openspec/backlog.json`
      mentions **stay**, but reframe them as what the *resolved* store currently renders rather than as a
      location this command owns or reads through — the distinction the spec delta's *A command reads the
      backlog* scenario draws between **reaching** the store and **displaying** its identity. Note in the
      same place that a backend whose store is not a file renders its own identity there, which is
      `0041_04`'s concern, not this slice's. **Verify:** every retained path mention is a display of the
      resolved store's identity, the command reads through `load` only, and it names no backend skill.
- [ ] 5.2 `commands/backlog-add.md` — re-point its "the file location, the schema, the IO protocol …
      all live in the `ptp-backlog` skill" sentence to the store-operations framing (`load`,
      `allocate-id`, the `add-entry` write point) and keep every other word. **Verify:** the
      never-restate-the-contract rule is intact and the single-write guarantee still cites **one
      `add-entry` `commit`** — whose *whole-file* shape is the `atomic: true` case the spec delta now scopes
      it to (`design.md` § 3.5.1), the command text neither restating the substitute contract nor wiring a
      non-atomic persistence step, both of which are `0041_05`'s.
- [ ] 5.3 `commands/backlog-edit.md` — same re-point for its load/validate step and its
      one-whole-file-write guarantee, which becomes one `edit-entry` `commit`. Keep the
      byte-unchanged-on-refusal guarantee, rewording "leaves `openspec/backlog.json` byte-unchanged" to
      hold for the resolved store while remaining literally true under `local-files`. Step 7's *whole-file*
      shape is the `atomic: true` case the spec delta now scopes it to (`design.md` § 3.5.1); the command
      states the step as **one `edit-entry` `commit`** and restates neither the substitute contract nor a
      non-atomic persistence step, both of which are `0041_05`'s. **Verify:** the
      eight-step order and every refusal are unchanged in substance, and the refusal guarantee still says a
      refusal writes nothing — which holds under **either** declaration, a refusal preceding dispatch.
- [ ] 5.4 `commands/backlog-run.md` and `skills/ptp-backlog-run/SKILL.md` — re-point the load-and-
      validate gate (`SKILL.md` ~lines 205–213), the write-protocol preamble (~lines 405–411), the
      no-locking reading note (~line 281), and the closing never-restate list (~line 752) so that the
      **schema, validator vocabulary, change-prefix set, transition table, ready set, and the
      `updatedAt` obligation** still cite `ptp-backlog`, while "the IO protocol" becomes "`ptp-backlog`'s
      store operations". Map WRITE 0/1/2 onto `take-epic` / `record-links` / `settle-run` **by name**,
      changing no field rule and no ordering. **Verify:** the two-write write-back, the crash-window
      argument, and the WRITE-2-is-the-only-runner-side-clear rule are all unchanged; the runner names
      no backend skill.
- [ ] 5.5 `commands/backlog-continue.md` and `skills/ptp-backlog-continue/SKILL.md` — re-point the
      "read `openspec/backlog.json` through `ptp-backlog`'s IO protocol and tolerant read" step
      (`SKILL.md` ~line 83) to `load`, and name the row-8 write as the `resume-done` write point. Guard
      4's four-step write shape is unchanged. **Verify:** the retain-`changeEpics` / clear-`runBaseline`
      / bump-`updatedAt` steps and the every-prefix-settles precondition are untouched.
- [ ] 5.6 Grep for stragglers: `grep -rn "IO protocol\|whole-file read-modify-write\|whole-file write\|tolerant read\|canonical write\|version gate\|file contract\|backlog file\|backlog file location\|file location, the schema" commands/ skills/ README.md`.
      The `whole-file write` and bare `backlog file` alternatives are what catch README's `### Backlog`
      command-reference entries (task 6.4) — the earlier pattern set matched neither phrasing.
      The last three alternatives matter: `commands/backlog-continue.md` (~line 10) and
      `skills/ptp-backlog-continue/SKILL.md` (~line 26) cite "the backlog **file contract**", and both
      sibling skills' frontmatter `description` cites "the backlog **file location**" — none of which the
      first five patterns catch, and each of which names a concern the core no longer owns. Every hit must
      fall in one of **four** categories: inside `skills/ptp-backlog-store-local-files/SKILL.md`; a
      citation that now resolves through `## Store operations` / *Backend resolution*; a historical
      `README.md` version-history row (~lines 1148, 1150), which records what a past release shipped and
      SHALL be left byte-unchanged; **or** a heading or rule `skills/ptp-backlog/SKILL.md` legitimately
      **retains** per `design.md` § *The split, heading by heading* and task 1.3 — notably the core half of
      `### Tolerant read`, whose heading survives in the core and which this sweep is not the right check
      for. Hits in that fourth category are checked by **task 7.1**, not here; this sweep exists to catch
      stragglers in the *other* seven files. **Verify:** no file outside the backend skill states a storage
      rule as its own; every `skills/ptp-backlog/SKILL.md` hit is a retained-by-design heading or a
      store-operations citation; and no version-history row was edited.

## 6. Documentation

- [ ] 6.1 `README.md` — rewrite the `ptp-backlog` skills-table row (line ~1041) to the new ownership
      and add a `ptp-backlog-store-local-files` row directly after it, in the same voice. **Verify:**
      the table has one row per `skills/*/SKILL.md` directory, checked by comparing
      `ls skills/` against the rows.
- [ ] 6.2 Deliberately add **no** version-history entry and **no** version bump in
      `.claude-plugin/plugin.json` / `.claude-plugin/marketplace.json`: this slice changes no
      user-visible behavior, and the `0041` epic's single version-history entry lands with
      `0041_06_github-projects-runner-wiring`. **Verify:** `git diff --stat` shows neither
      `.claude-plugin/` file modified, and `proposal.md` § *Impact* states this choice explicitly so it
      reads as a decision rather than an omission.
- [ ] 6.3 `README.md` § `## Configuration` — retire the `backlog.*` **not-yet-consumed note** the same way
      task 4.10 does in the skill: `backlog.system` is consumed as of this slice (resolved once per
      invocation, refusing non-silently on an unregistered value, so the two GitHub values refuse until
      `0041_03`–`0041_05` register them); the other three keys stay unconsumed and name
      `0041_03`–`0041_06`. **Verify:** the subsection no longer says `backlog.system` is unread, and the
      parameter table's default and enum are unchanged (they are `0041_01`'s).
- [ ] 6.4 `README.md` § `### Backlog` (the command-reference entries, ~lines 616–628) — give the three
      storage phrasings the **same** treatment tasks 5.1 and 5.3 give their command-file twins, and no
      other: `/ptp:backlog`'s "(`openspec/backlog.json`)" and "**never creates the backlog file** — the
      file appears only when a writer such as `/ptp:backlog-add` first runs" (~line 618), and
      `/ptp:backlog-edit`'s "one whole-file write; a refusal leaves the backlog file byte-unchanged"
      (~line 622). Keep the user-facing path visible as the **resolved store's identity** under
      `local-files` — README is the user's reference and deleting the path would make the docs less useful
      — while rewording the *behavioral* claims so they hold for the resolved store ("creates no store",
      "one durable write", "leaves the store byte-unchanged"). Name no backend skill and add no second
      backend's prose. **Verify:** every path mention in `### Backlog` reads as what the `local-files`
      store currently is rather than as a location a command owns; the never-create and byte-unchanged
      guarantees are unweakened; and the substance of every command entry is otherwise unchanged.

## 7. Verification — maps 1:1 to `proposal.md` § *Success criteria*

- [ ] 7.1 **Every rule has exactly one home.** Walk `rule-inventory.md` end to end against the two
      skill files. **Verify:** every row's rule text is found in its destination file; **no** row's text
      is found in both; and the six deliberate core-retentions from task 1.3 are in the core only.
      A rule found nowhere is a **dropped rule** — restore it before continuing. **The four
      interface/mechanism pairs registered in task 1.3 are the sole exemption from the no-row-in-both
      rule**: for each, confirm the core carries the obligation with no path/file/JSON in it and the
      backend carries only its realization — a pair whose core sentence has drifted into naming a file, or
      whose backend sentence restates the obligation instead of realizing it, **is** drift and fails here.
      No pair outside those four is exempt. Also sweep both files for
      the two failure modes the split creates mechanically: **(i) dangling cross-references** — every
      "as stated under *X*" / "see *X*" in either file resolves to a heading that still exists **in that
      file**, or is rewritten to cite the other layer explicitly (tasks 3.3, 3.5, 3.8, 4.1, and 4.4 each
      create one); and **(ii) a core sentence that names a file** — grep the core for `file` **as a
      standalone word** (`grep -nE '\bfile\b'`, so the hyphenated problem-code names are not matched),
      plus `openspec/backlog.json`, `JSON`, and `.gitignore`, and confirm every surviving hit falls in one
      of these **six** permitted categories, and nowhere else: (0) one of the fixed problem-code **names**
      `unparseable-file` / `malformed-file`, which stay spelled exactly as they are — renaming a code would
      be the vocabulary change this slice forbids, so the core deliberately keeps two file-shaped code
      *names* while their *conditions* are backend-supplied (`design.md` § 6.1); a standalone-word search
      already excludes them, and they are listed here so a reader who greps loosely does not read them as
      defects; (1) a citation of the resolved backend;
      (2) a historical `0036_*` / `0041_02` note; (3) a `README`-style example; (4) `## Backend
      resolution`'s read-only guarantee, whose required wording is "touches no store, **creates no
      file**, runs no git" (task 2.4); (5) the **ignore-rule non-mutation** obligation, which necessarily
      names the rule kinds `.gitignore` and `.gitattributes` because the spec delta does (task 4.6 (c)) —
      permitted precisely because it is a rule about **the host repository's files**, not about the store's
      shape. A hit outside those five that asserts a store shape is `design.md` § 6.1's failure mode in
      miniature — a core rule false under a non-file backend — and must be reworded.
- [ ] 7.2 **Local-files behavior is byte-identical — fixture round-trip.** In a scratch directory
      outside this repository, create a `backlog.json` fixture exercising the hard cases: an unknown key
      at the top level, an unknown key inside an entry, an unknown key inside a `changeEpics` element,
      one malformed identifier in `dependsOn`, a non-null `runBaseline`, a `dependencyEvidence` key that
      is not a `dependsOn` target, and all three `attribution` values across two entries. Serialize it
      by hand under the **pre-change** *Canonical write* rules (recoverable from
      `git show HEAD:skills/ptp-backlog/SKILL.md`) and again under the **post-change** backend skill's
      rules. **Verify:** the two byte sequences are identical, including field order, sort order, the
      malformed identifier's placement, unknown-key placement, indentation, and the single trailing LF.
      Record the fixture and both outputs in
      `openspec/changes/0041_02_backlog-store-abstraction/verification.md`.
- [ ] 7.3 **The resolved contract is unchanged.** For each of the five `/ptp:backlog*` commands, list
      the rules an agent would resolve by following its citations, before and after. **Verify:** the two
      lists are set-equal for every command; record the five comparisons in `verification.md`.
- [ ] 7.4 **The seam is the only backend-naming site.**
      `grep -rn "ptp-backlog-store" commands/ skills/ README.md`. **Verify:** hits appear only in
      `skills/ptp-backlog/SKILL.md`'s registry table, the backend skill itself, and README's skills
      table — nowhere else. **Extend the same check to this change's own spec delta**
      (`specs/backlog/spec.md`), which the grep above does not cover: the ADDED *backend is resolved once
      per invocation* requirement's registry table SHALL be the only place there that **establishes** the
      `local-files` → `ptp-backlog-store-local-files` mapping; every other mention, including the MODIFIED
      *single canonical skill* requirement, SHALL refer to "the backend the registry selects for
      `local-files`" rather than re-establishing the pairing. A spec that states the mapping twice violates
      the stated-exactly-once property this change exists to buy, inside the very artifact that asserts it.
      Inside `skills/ptp-backlog/SKILL.md` the **registry table is the only
      permitted hit**: every other reference in that file — `## Store operations`, `## Backend
      resolution`'s prose, the pointer sentences from task 4.1, and task 4.8's historical note — says
      "the resolved backend" or cites `## Backend resolution`, never the backend's name.
- [ ] 7.5 **No second backend leaked in.** `grep -rin "github project\|graphql\|mcp__github\|project v2" skills/ptp-backlog skills/ptp-backlog-store-local-files commands/backlog*.md`.
      **Verify:** no hits.
- [ ] 7.6 **Spec delta validates.** Run
      `npx -y openspec validate 0041_02_backlog-store-abstraction --strict`. **Verify:** it passes; every
      `## MODIFIED Requirements` header matches a header in `openspec/specs/backlog/spec.md` exactly;
      **every normative sentence of each MODIFIED requirement's published body survives in the delta's
      replacement body** — a `## MODIFIED Requirements` block replaces the *whole* requirement, so a
      paragraph merely omitted is a silently deleted `SHALL` that `openspec validate` cannot catch; walk
      the **nine** published bodies sentence by sentence, the same discipline task 7.1 applies to the skill
      files — including *The ready set and its deterministic order are defined once*, whose three published
      scenarios must all survive alongside the capability scoping, and the **two writer-command one-write
      requirements** (*`/ptp:backlog-edit` edits exactly one backlog entry in exactly one write* and
      *`/ptp:backlog-add` creates one backlog entry from a free-text request*), whose long published bodies and
      **every** published scenario must survive with only the `atomic`-scoping edits task 7.12 enumerates; and the `backlog` requirements this delta
      deliberately leaves unmodified are still exactly the
      **three** `proposal.md` § *Impact* names (*The backlog file has a versioned v1 schema*, the `/ptp:backlog`
      view requirement, and *This change ships the backlog
      contract without a writer* — `0036_01`'s scope record, whose writer-free scenario's attribution of the
      IO protocol to `ptp-backlog` the split makes stale, and which is left unmodified on the grounds
      `proposal.md` states) — no fourth requirement was left behind unlisted, and no listed one silently
      acquired a delta. Check by listing every published `backlog` requirement whose body or scenarios name
      `openspec/backlog.json` or the `version`/`epics` envelope and subtracting the ones this delta MODIFIES;
      the remainder must be exactly those three. (*The ready set …* is the one MODIFIED requirement that is
      **not** in that file-naming set — it is MODIFIED for capability scoping, not de-file-ification — so it
      contributes nothing to the subtraction and does not change the remainder; the two one-write
      requirements **are** in it, and are MODIFIED, so they leave the remainder as well.)
- [ ] 7.7 **Frontmatter and discovery.** Confirm both skill files' YAML frontmatter parses and each
      `name` matches its directory. **Verify:** `name: ptp-backlog` in `skills/ptp-backlog/SKILL.md`
      and `name: ptp-backlog-store-local-files` in the new directory.
- [ ] 7.8 **The `config`-capability supersessions are recorded — there are TWO requirements to fix, not
      one.**
      **(A)** `0041_01` ADDs *"backlog.\* cross-key completeness is a verdict, and the keys are
      resolve-only"*, whose body states
      that the epic backlog remains the local `openspec/backlog.json` for **every** configured
      `backlog.system` value and that every `/ptp:backlog*` command behaves identically. This slice makes
      an unregistered value **refuse** instead, so that requirement must not archive unqualified.
      **(B)** `0041_01` also ADDs *"backlog.\* resolves from layered config with a forgiving per-key
      reader"*, whose body states: *"The default value of `backlog.system` SHALL be `local-files`, which
      SHALL mean the epic backlog is the local `openspec/backlog.json` file as defined by
      `skills/ptp-backlog/SKILL.md`."* After this slice that sentence is **two** separate problems: it is a
      **second `backlog.system`-value → storage-implementation mapping** outside the registry table, which
      contradicts this delta's *"That table SHALL be the only place in the repository that maps a
      `backlog.system` value to an implementation"* and defeats Goal 4 / *Success criteria* 4 at the
      published-spec level; and it attributes `openspec/backlog.json` to `skills/ptp-backlog/SKILL.md`,
      which after this slice does not own the path. Narrow it under the **same instrument** chosen below:
      keep `local-files` as the **configuration default** verbatim — that is `0041_01`'s fact and this
      slice restates and changes nothing about it — and replace the value→implementation clause with a
      deferral: which store `local-files` denotes is determined by `ptp-backlog`'s backend registry, not by
      the config contract. Do **not** name the backend skill in `config`'s spec (*Success criteria* 4).
      Choose the instrument by `0041_01`'s state, checked with `npx -y openspec list` and
      `ls openspec/changes/archive/`:
      **(a)** `0041_01` still active → amend **both** requirements in place: in (A), scope the resolve-only
      sentence and the every-value sentence to `0041_01` itself, naming `0041_02`'s *Backend resolution* as
      what supersedes them; in (B), replace the value→implementation clause with the registry deferral
      above. Add no `config` delta here.
      **(b)** `0041_01` already archived → add a
      `## MODIFIED Requirements` block for the `config` capability to this change's spec delta carrying
      **both** requirement headers **verbatim** from `openspec/specs/config/spec.md` with their sentences
      narrowed as above, and update `proposal.md` § *Impact* → *Affected capabilities* to `backlog`, `config`.
      Under instrument **(b)** also update `TLDR.md` § *Surface area* (the spec-delta Files line, which
      today says `4` ADDED and `6` MODIFIED on the `backlog` capability alone) and `effort.md`'s
      justification (which cites "one spec delta carrying four ADDED and nine MODIFIED requirements"), so no
      artifact still describes the delta as backlog-only. **Verify:** exactly one instrument is applied, and applied to
      **both** (A) and (B); no published
      requirement asserts both that the backlog stays local for every value and that an unregistered value
      refuses; `grep -rn "backlog.system" openspec/specs/ openspec/changes/0041_01*/specs/` shows **no**
      surviving `backlog.system`-value → storage-implementation mapping outside this change's registry
      table, and no surviving sentence attributing `openspec/backlog.json` to `skills/ptp-backlog/SKILL.md`;
      `npx -y openspec validate 0041_02_backlog-store-abstraction --strict` still passes; and
      under instrument (a) `npx -y openspec validate 0041_01_backlog-system-config --strict` **also**
      passes after the amendment, since amending an active change's delta can invalidate it. Do **not**
      apply the rest of this change while the contradiction is unrecorded.
- [ ] 7.9 **The two capability declarations are scoped once and leak nowhere.**
      (a) `grep -rn "dependencyTracking\|atomic: false\|atomic: true" skills/ commands/ README.md` — every
      hit falls in one of exactly three places: `ptp-backlog`'s `### Backend capability declarations` /
      `### The declared non-atomic exception` (task 2.6/2.7), the three capability-scoping additions of
      task 4.11 plus the two amended cells of tasks 2.1 and 2.2, or the `local-files` backend skill's own
      one-line declaration (task 3.2). **No command file** declares or interprets a capability, and no
      backend restates a consequence.
      (b) **No schema variant exists:** `grep -rn "thirteen\|13 field" skills/ptp-backlog/SKILL.md
      skills/ptp-backlog-store-local-files/SKILL.md` shows one entry model, and neither file carries a
      second field list, a shortened entry table, or a per-backend field enumeration.
      (c) **No config key was added:** `git diff` touches no `backlog.*` parameter table, no
      `/ptp:config` value list, and no `0041_01` artifact beyond task 7.8's two amendments.
      (d) **`local-files` is unweakened:** the never-partially guarantee, the whole-file
      read-modify-write, the two-condition ready predicate, the five-phase detection process, and the
      never-a-blind-write obligation all still apply to it verbatim — checked against
      `git show HEAD:skills/ptp-backlog/SKILL.md` for each.
      (e) **The unaffected set is stated, not implied:** the core says in one place that `take-epic`,
      `record-links`, `settle-run`, `resume-done`, the status transition table, the nine-code vocabulary,
      never-a-blind-write, the no-locking posture, and `blocked`'s generic reachability hold under **every**
      capability declaration. **Verify:** all five checks pass, and no core sentence is left asserting a
      guarantee a declaring backend is exempt from (`design.md` § 3.5's stated reason for declaring the
      exception rather than letting a later slice override the rule).
- [ ] 7.11 **The read path is additive, propagated, and registrable read-only** — the checks sibling
      slices' own STOP-gates re-run against the landed contract, so each is checked here rather than
      discovered there.
      (a) `read-document`'s contract admits **backend-discovered problems** drawn from the nine codes, is
      **not** fatal-only, and the `malformed-entry` `Condition` cell admits a backend-reported condition
      (tasks 2.8 (a), 4.12).
      (b) The **document-less** problem shape **survives**: grep the core and the delta for a sentence
      admitting a problem with no document, and confirm no sentence says problems come only *with* a
      document.
      (c) The **`unavailable`** state is named **outside the entry model** as a mask **naming affected
      entries and fields**, carried out of `read-document` alongside the document, never a substituted field
      value, **rendered** as unavailable (attention section included) and **never defaulted** to a schema
      empty value. Confirm the entry model is still thirteen fields with no fourteenth state added.
      (d) **`load`** propagates **both** document-less results, performing no validation and no computation,
      inventing no placeholder document, and exposing each as distinct from the other two shapes **and from
      each other**.
      (e) A **read-only registered backend** is permitted, the reserved outcome attaches **per primitive
      supplied**, and `commit` **refuses non-silently** naming the backend and the unshipped primitive. Both
      scoped sentences are the two task 2.8 names — `grep -n "exactly two primitives" skills/ptp-backlog/SKILL.md
      openspec/changes/0041_02_backlog-store-abstraction/specs/backlog/spec.md` and the reserved-outcome
      sentence — and **no third normative sentence** restates the scoping. The delta's *A backend registering
      only its read half is a legitimate intermediate state* **scenario** is **exempt** from that count: a
      scenario asserts a rule rather than establishing it, so it is the required demonstration of the two
      scoped sentences and not a third statement of them. Count normative rule prose only.
      (f) The reserved outcome's **masking rule** carries all three parts (nothing fabricated; every
      content-dependent computation withheld; nothing content-independent suppressed) and nowhere asserts the
      unqualified "nothing computed reads an unavailable field".
      **Verify:** all six hold in **both** `skills/ptp-backlog/SKILL.md` and the spec delta, with the skill
      and the delta in agreement; and no part of (a)–(f) names a transport, an error shape, a retry policy,
      or a second backend (task 7.5's grep still returns nothing).
- [ ] 7.12 **The two one-write requirements are scoped without weakening `local-files`, and the timestamp
      note is a note.**
      (a) Both MODIFIED bodies carry an explicit **`atomic: true`** scope on the one-write language — for
      `/ptp:backlog-edit`, step 7's whole-file read-modify-write and the reverse-edge write-targets clause;
      for `/ptp:backlog-add`, the on-demand creation clause and the persist-in-one-whole-file-write
      sentence — and an **`atomic: false`** path deferring to the substitute contract **by citation**, not by
      restatement. What counts as a citation, stated so this check is applicable rather than arguable: a
      **naming appositive** listing the substitute's four obligations by name and immediately attributing
      them (*"…as `A backend declaring itself non-atomic substitutes an ordered write sequence` states
      once"*) **is** a citation — it signposts without owning, which is the same shape every other
      cross-requirement pointer in this delta uses. What is **forbidden** is an **unattributed** statement of
      any of the four, or one that adds, narrows, or re-words an obligation rather than naming it. A
      `#### Scenario:` exercising the non-atomic path is likewise not a restatement — a scenario asserts a
      rule rather than establishing it.
      (b) **Nothing beyond the write's shape is scoped:** each requirement still says **exactly one**
      `commit`, `/ptp:backlog-edit` still targets **exactly one** entry, the closed six-write-point
      enumeration is untouched, and "if any step refuses, nothing is written" still holds under **both**
      declarations.
      (c) **`local-files`'s one-write guarantee is unweakened — two checks, because only one of them is a
      verbatim check.** Diff each MODIFIED body against `openspec/specs/backlog/spec.md`'s published body.
      **(c1) One whole published sentence preserved verbatim under an added `atomic: true` scope and nothing
      else:** `/ptp:backlog-add`'s *the new entry and every edge detection accepts SHALL be persisted in one
      whole-file write, so no intermediate state exists in which the entry is present without its detected
      edges*. A word-level diff SHALL show **only** the prefixed scope **and the sentence-case adjustment
      that prefix forces** (the published sentence's leading *The* becoming *the* mid-sentence). Both are
      the scope edit; nothing else may differ. **(c2) Restructured but not
      weakened — no published wording dropped, but split across sentences rather than kept as one:**
      `/ptp:backlog-add`'s on-demand-creation clause (whose *single whole-file write* phrase survives
      verbatim as the `atomic: true` branch); `/ptp:backlog-edit`'s reverse-edge *same single write* clause;
      and `/ptp:backlog-edit`'s **step 7**, whose published sentence is split — *carrying every mutation of
      the invocation, including every `runBaseline` clear* surviving verbatim in the inline step (now naming
      the `edit-entry` `commit`) and *one whole-file read-modify-write carrying every mutation of the
      invocation* surviving verbatim in the `atomic: true` scoping paragraph. **Step 7 is a (c2) case, not a
      (c1) case** — checking it as a single verbatim sentence would fail, and claiming it as one would be the
      false regression claim (c) exists to prevent. For each (c2) item, confirm the post-change text still
      obliges **exactly one whole-file write** under `local-files`, adds no weaker alternative for it, and
      drops no published clause — a substance check plus a no-clause-lost check, not a byte check, because
      these clauses are restructured by design. **(c3) The store-vs-file reframing inside these two bodies is
      bounded, and stays bounded:** it applies to the clauses the scoping touches (the load step, the creation
      clause, the refusal guarantee, and the scenarios the scoping edits) and **not** to the rest —
      `/ptp:backlog-add`'s *creates exactly one new entry in the backlog file*, its writes-nothing-to-the-backlog-**file**
      STOPs, and both bodies' remaining "backlog file"-conditioned scenarios SHALL be left **as published**.
      Confirm none of them was swept: a wider de-file-ification here would be describing a non-file backend,
      which the *No second backend* global constraint forbids, and re-pointing them is `0041_04`/`0041_05`'s
      work. **(c4) Stale *ownership attributions* are re-pointed, being a different thing from (c3)'s
      location naming:** `/ptp:backlog-add`'s never-restate clause attributes the **file IO protocol** to
      `ptp-backlog`, which after the split does not own it. That attribution SHALL be re-pointed (the
      semantics and store operations to `ptp-backlog`, the IO protocol to the resolved backend) while the
      no-restatement obligation itself is kept intact — the same edit task 5.2 makes in the command file.
      Confirm no other **positive attribution of a relocated concern to `ptp-backlog`** survives in either
      body. **Both groups:** every other published sentence survives, and
      the **only** remaining differences are the `atomic` scoping, the bounded (c3) rewordings, (c4)'s
      attribution re-point, and the added scenarios. A published `SHALL` weakened or dropped in either
      group is the same silent defect task 7.6 guards, in inherited writer text. Do **not** report (c2) as a
      verbatim match — the artifacts claim substance-preservation there, not byte-identity, and asserting
      byte-identity would be the false regression claim this check exists to prevent.
      (d) Each requirement carries a scenario for **both** cases — the `atomic: true` case and the
      `atomic: false` case — so the `local-files` behavior is asserted positively rather than inferred. The
      two get there differently and the check differs accordingly: `/ptp:backlog-add` has no published
      one-write scenario, so **both** of its cases are **new** scenarios; `/ptp:backlog-edit` publishes
      *Every mutation of one invocation lands in a single write*, so its `atomic: true` case is that
      **published scenario amended in place** to name `atomic: true` (`local-files` included) and only its
      `atomic: false` case is new. Do **not** add a duplicate atomic-case scenario to `/ptp:backlog-edit` to
      make the two symmetric — a second scenario asserting what the published one already asserts is a
      restatement, not a check.
      (e) The **store-maintained timestamp** clause is a **capability note**, not a third capability: the
      capability table still has exactly two rows, the *exactly two capabilities and no third* sentence
      stands, no config key or override was added, no rule is scoped to the note's **absence**, and
      `local-files` declares no field store-maintained (task 2.9).
      **Verify:** (a)–(e) all hold, and the wider *"in the same write"* clause class this amendment
      deliberately does **not** scope (`design.md` § 10) is still unscoped and recorded as such — no
      transition-table, guard-2, or settling-edit clause was quietly edited on this task's account.
- [ ] 7.13 **Leave the tree uncommitted** and report: the two skill sizes before and after, the citation
      files touched, the fixture round-trip result, and the validate result. **Verify:** `git status`
      shows the changes staged nowhere and committed nowhere.
