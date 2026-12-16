# Design — 0036_01_backlog-schema-skill-view

Slice 1 of 4 of the epic-backlog-management epic. Ships the backlog file's **format and its owner**,
plus a read-only view. Ships **no writer**.

Everything here derives from `brainstorm.md` (a verbatim copy of
`openspec/brainstorms/0035_01_epic-backlog-management-brainstorm.md`). Section references of the form
`§4.1` point into that document. Where this design **refines** the brainstorm rather than
transcribing it, § 10 says so explicitly.

---

## 1. Scope boundary — what this slice owns

| Concern | Owner | Slice |
|---|---|---|
| File location, schema, `version` gate | `ptp-backlog` | **this** |
| Whole-file read-modify-write IO, on-demand creation | `ptp-backlog` | **this** |
| `BK-NNNN` id allocation | `ptp-backlog` | **this** |
| Validation + problem-code vocabulary | `ptp-backlog` | **this** |
| Ready-set definition + deterministic order | `ptp-backlog` | **this** (see § 10.1) |
| Read-only view (`/ptp:backlog`) | `commands/backlog.md` | **this** |
| Dependency detection, entry **add**, merge semantics, reverse edges | `ptp-backlog` (§ 4.2 contract) | `0036_02` |
| Entry **edit**, status transitions, recovery, disposition gate | `ptp-backlog-edit` surface | `0036_03` |
| `rounds:` token, run loop, halt gate, write-back, terminal report | `ptp-backlog-run` | `0036_04` |

The schema is defined **in full** here, including every field only a later slice writes. The
alternative — each slice widening the schema as it needs a field — would mean this slice's validator
rejects files its own siblings produce.

---

## 2. The file

**Location:** `openspec/backlog.json` (§ 9 assumption 2). Project-scoped, alongside the existing
ptp-only siblings `openspec/brainstorms/` and `openspec/analysis/`.

**On "committed".** The brainstorm's assumption 2 calls the file "project-scoped and committed". That
is the *intent* — it is durable project data, not scratch — but ptp cannot guarantee it, and this
design does not claim to: whether the path is tracked is decided by the **host repository's**
`.gitignore`. ptp's own repository, for instance, ignores `/openspec/` wholesale, so a backlog file
created here would be untracked. **ptp SHALL NOT add, modify, or reconcile any ignore rule for the
backlog file**, in either direction — silently un-ignoring a path the user chose to ignore is a
worse failure than an untracked backlog. The consequence is stated once and inherited by every later
slice: **git is not a guaranteed recovery mechanism for a lost backlog write.** § 5's no-locking
rationale is written accordingly.

It is a **plain data file, not an OpenSpec artifact**. The OpenSpec CLI does not read it, does not
validate it, and `openspec list` / `openspec list --specs` never mention it. Nothing about the
backlog participates in `openspec archive`.

**Line endings.** `.gitattributes` already carries `* text=auto eol=lf`, which covers this path. No
new rule is needed — this is verified as a no-op, not skipped.

**Not created by this change.** The repository ships without the file. It appears the first time a
writer (slice 2 onward) runs. `/ptp:backlog` never creates it.

---

## 3. The v1 schema

### 3.1 Top level

```jsonc
{
  "version": 1,
  "epics": [ /* entry objects, sorted by ascending numeric id */ ]
}
```

| Key | Type | Required | Notes |
|---|---|---|---|
| `version` | integer | **yes** | Exactly `1` in v1. Governs the gate in § 4.2. |
| `epics` | array of entry objects | **yes** | May be empty. Canonically sorted by ascending numeric id. |

### 3.2 Entry object

Canonical key order — writers emit exactly this order, which is also the order the table reads:

| # | Field | Type | Required on read | Empty value | Written by |
|---|---|---|---|---|---|
| 1 | `id` | string, `BK-NNNN` | **yes** | — | add (`0036_02`) |
| 2 | `title` | string, non-empty | **yes** | — | add / edit |
| 3 | `description` | string | no | `""` | add / edit |
| 4 | `status` | enum | **yes** | — | add sets `pending`; transitions in `0036_03` / `0036_04` |
| 5 | `dependsOn` | array of `BK-NNNN` | no | `[]` | detection + user edit (`0036_02`/`0036_03`) |
| 6 | `dependencyEvidence` | object, `BK-NNNN` → one-line string (no CR or LF) | no | `{}` | detection (`0036_02`) |
| 7 | `dependencyRejected` | array of `BK-NNNN` | no | `[]` | user edit (`0036_03`) |
| 8 | `changeEpics` | array of `{ id, attribution }` | no | `[]` | runner (`0036_04`), reconciliation (`0036_03`) |
| 9 | `attributionWarnings` | array of 4-digit change prefixes | no | `[]` | runner (`0036_04`) |
| 10 | `runBaseline` | `null` or array of 4-digit change prefixes | no | `null` | runner (`0036_04`), cleared by `0036_03`/`0036_04` |
| 11 | `createdAt` | ISO-8601 UTC instant string | no | `null` | add |
| 12 | `updatedAt` | ISO-8601 UTC instant string | no | `null` | every writer that changes the entry |
| 13 | `notes` | string | no | `""` | user edit |

**`status`** is one of `pending`, `in-progress`, `done`, `blocked`, `cancelled` (§ 5). This slice
treats status as **data**: it reads it, renders it, and uses it in the ready-set rule. It performs no
transition and defines no transition table — that is `0036_03`/`0036_04`.

**`changeEpics` element**:

```jsonc
{ "id": "0041", "attribution": "terminal-report" }
```

- `id` — a 4-digit ptp epic prefix, as a string (leading zeros are significant).
- `attribution` — exactly one of `terminal-report` (authoritative, from `/ptp:full`'s own report),
  `folder-diff-unconfirmed` (provisional, inferred from a folder diff), or
  `user-confirmed-reconciliation` (a human vouched for the link). The three values and their meanings
  are fixed here (§ 4.1, assumption 25) because `/ptp:backlog` — shipped in *this* slice — must
  distinguish all three. Ids are unique within the array.

**`runBaseline`** is the durable pre-run snapshot of the 4-digit prefixes present under
`openspec/changes/` (§ 4.1). `null` means "no run in flight and nothing to reconcile". This slice
never sets it and never clears it; it only reads it for the flag in § 7.4.

### 3.3 Why every field is defined now

`dependencyEvidence`, `dependencyRejected`, `changeEpics`, `attributionWarnings`, and `runBaseline`
are written by no command in this slice. They are defined anyway because the validator must accept
them (a schema that rejects its siblings' output is worse than useless), because `/ptp:backlog` reads
three of them for its attention section, and because their shape is already settled by the brainstorm
— deferring them would buy nothing and cost a `version: 2` migration.

---

## 4. Serialization and the version gate

### 4.1 Tolerant read, canonical write

**Read** is tolerant so the file stays hand-editable, which is a stated goal of the design ("the file
is human-auditable and hand-editable — which is exactly what 'specify in the file' in the request
asks for", § 4.2):

- Any field marked *not required* in § 3.2 may be absent; the reader supplies its empty value **in
  memory only**.
- Exactly three fields are load-bearing enough to require presence — `id`, `title`, `status`. Their
  absence is a `malformed-entry` problem, never a default. Inventing a `status` would silently place
  an entry in the ready set.
- A present field of the wrong type, an out-of-enum `status`, a malformed `id`, or a malformed
  `attribution` is a reported `malformed-entry` problem — **never coerced**.

**Write** is canonical, so the same logical state always serializes to the same bytes and a diff
shows only real change:

1. Every field in § 3.2 emitted, in the § 3.2 order, including empty ones.
2. `epics` sorted by ascending **numeric** id.
3. `dependsOn`, `dependencyRejected`, `attributionWarnings`, `runBaseline` (when non-null), and
   `changeEpics` sorted ascending
   (numerically for `BK-` ids and change prefixes); `dependencyEvidence` keys in `dependsOn` order,
   with any remaining key — one naming a known entry that is not a `dependsOn` target, which the
   schema permits — following them in ascending numeric id order, so the ordering is total.
4. **Malformed identifiers still sort deterministically.** Because a writer may proceed past a
   `malformed-entry` on a non-`id` field (§ 6.2), an identifier with no numeric part (`"bk-1"`, `""`)
   can legally reach serialization in **any** identifier-bearing collection: the id arrays
   (`dependsOn`, `dependencyRejected`, `attributionWarnings`, `runBaseline`), the
   `dependencyEvidence` **keys**, and the `changeEpics` elements' `id`. In every one of them, numeric
   ordering applies to the **well-formed**
   values only; every malformed value is preserved as-is and emitted **after** them, ordered
   ascending by Unicode code point. The rule is total, so the write stays byte-stable and the
   offending value survives for the user to fix rather than being dropped or coerced.
5. Two-space indent, one trailing newline, LF endings, UTF-8, no BOM.
6. `updatedAt` is bumped **only** on entries the operation actually changed. A whole-file write must
   not restamp untouched entries — otherwise every write looks like it touched everything.

**Unknown keys are preserved.** A key the schema does not recognize — at top level or inside an entry
— survives a read-modify-write with **its name and its full value intact**, emitted after the known
keys, with multiple unknown keys ordered ascending lexicographically by key name so the result stays
byte-stable. **Inside** an unknown value the structure is emitted exactly as read — nested object keys
keep their original order and are never re-sorted, since reordering data whose semantics this version
does not know is itself a mutation. The byte-identity guarantee therefore ranges over the recognized
schema plus the unknown keys' *placement*; an unknown value's internal ordering is inherited from the
file rather than imposed. Preservation is of the *data*, not of the file's lexical form: the document is
reserialized canonically, so original whitespace, indentation, and key placement are not retained —
only that every unrecognized key and the complete value it carried (nested structure included) are
still there. This is the single most important rule in the section: whole-file rewriting by an LLM is
exactly where fields go missing, and silently dropping a key written by a newer ptp (or by a user) is
unrecoverable. Unknown keys are **not** a validation problem; they are data this version does not
interpret.

### 4.2 The `version` gate

| `version` value | Read | Write |
|---|---|---|
| `1` | proceed | proceed |
| integer > 1 | **refuse** — `unsupported-version` | **refuse** |
| absent, non-integer, or < 1 | **refuse** — `malformed-file` | **refuse** |

A greater version means the file was written by a newer ptp whose fields this version cannot
interpret. Refusing in **both** directions is deliberate: a tolerant read followed by a canonical
write would drop every field the newer version added, which is precisely the data loss the
unknown-key rule exists to prevent — and unknown-key preservation cannot be relied on to cover a
shape change (a renamed or restructured field, not merely an added one).

---

## 5. IO protocol

Whole-file read-modify-write, no locking, no partial writes (§ 9 assumption 3).

```
READ:
  1. Does openspec/backlog.json exist?
       no  → the in-memory empty backlog { version: 1, epics: [] }
             — NOTHING is created on disk. Readers report "no backlog yet".
       yes → continue
  2. Read the WHOLE file.
  3. Parse as JSON.
       fails → STOP with `unparseable-file`. NEVER overwrite, never "repair",
               never truncate. The user's data is the authority; a rewriter that
               fixes a syntax error by discarding the content is the worst
               possible outcome.
  4. Apply the version gate (§ 4.2).
  5. Normalize in memory (§ 4.1 tolerant read), preserving unknown keys.
  6. Validate (§ 6). Readers report problems. Writers refuse past any fatal
     problem, and additionally past the two structural problems that make the
     ID SPACE untrustworthy — a `malformed-entry` on an entry's `id`, and
     `duplicate-id` — because canonical numeric ordering and `BK-NNNN`
     allocation are both undefined over an unparseable or ambiguous id space
     (§ 6.2, writer eligibility).

WRITE (no command in THIS slice reaches this path):
  7.  Modify the in-memory document.
  8.  Serialize the COMPLETE document canonically (§ 4.1).
  9.  Write it in ONE operation. A write is never partial: the full byte
      sequence is assembled in memory before anything is written.
  10. On-demand creation: if the file was absent at step 1, this same write
      creates it, containing { version: 1, epics: [ <the new content> ] }.
      An empty file is never created as a separate step.
```

**No locking.** Backlog edits are user-driven and sequential; concurrent writers are out of scope and
the runner is forbidden from fanning out (§ 4.5, assumption 3). The mitigation for a lost update is
the **never-a-blind-write rule below**, not a lockfile and not git — per § 2, whether the file is
tracked at all is the host repository's decision, so git recovery cannot be assumed.

**Never a blind write.** Every writer re-reads the file immediately before modifying it. A writer
must not carry an in-memory document across an operation that could have been interleaved with
another edit.

---

## 6. Validation

A **pure function**: document in, ordered problem list out. It repairs nothing, writes nothing, and
never mutates the document it inspects.

### 6.1 Problem codes

| Code | Class | Condition | Reported detail |
|---|---|---|---|
| `unparseable-file` | fatal | the file is not valid JSON | the parser's message and, when available, the line |
| `unsupported-version` | fatal | `version` is an integer > 1 | the found version and the supported one |
| `malformed-file` | fatal | parses, but is not an object, or `version` is absent / non-integer / < 1, or `epics` is absent / not an array | which top-level expectation failed |
| `duplicate-id` | structural | the same `id` appears on more than one entry | the id and how many entries carry it |
| `malformed-entry` | structural | a required field is absent, a field has the wrong type, `title` is present but empty, `status` is out of enum, an `id` / `attribution` / change prefix is malformed, a `dependencyEvidence` value contains a line break, a non-null `createdAt` / `updatedAt` is not an ISO-8601 UTC instant, or a `changeEpics` `id` is duplicated within the entry | the entry id (or its index when the id itself is unusable) and the offending field |
| `unknown-id` | structural | an id in `dependsOn`, `dependencyRejected`, or a `dependencyEvidence` key names no entry in the file | the referring entry and the dangling id |
| `self-edge` | structural | an entry's `dependsOn` contains its own id | the entry id |
| `cycle` | structural | `dependsOn` contains a cycle | the cycle as an ordered id path, e.g. `BK-0002 → BK-0004 → BK-0002` |
| `depends-and-rejected` | structural | an id appears in **both** `dependsOn` and `dependencyRejected` on the same entry | the entry id and the id in both fields |

`depends-and-rejected` enforces the § 4.2 invariant. § 4.2 delegates its enforcement here explicitly
("listed here because §4.2 delegates its enforcement to this validator", § 5), so the detector in
`0036_02` does not restate it.

These codes are the **shared vocabulary** for the whole epic. `0036_02`, `0036_03`, and `0036_04`
reuse the spellings verbatim rather than inventing per-command names.

### 6.2 Fatal vs. structural

- **Fatal** — nothing further can be computed. The document is not usable at all: no entries render,
  no ready set, no id allocation. A reader reports the problem alone; a writer refuses. Concretely for
  `/ptp:backlog` this means the § 9.2 six-section output is **conditional on the absence of a fatal
  problem**: on a fatal problem the view renders section 1 (header), section 5 (validation, naming the
  problem), and section 6 (recommendation) only — sections 2, 3, and 4 have no computable content.
- **Structural** — the document parses and its entries are individually renderable, but the
  dependency graph or the id space is not trustworthy. Entries **still render**; the ready set is
  **withheld** (§ 7.3).

The split matters because a read-only view that shows nothing because one edge dangles is useless
exactly when the user most needs to see the file.

**Writer eligibility (a third, narrower rule).** "Structural" governs what a *reader* renders; it does
not by itself decide whether a *writer* may proceed. A writer refuses past **any fatal problem**, and
past exactly two structural ones — a `malformed-entry` on an entry's **`id`**, and `duplicate-id` —
because both leave the **id space** untrustworthy, and canonical write (§ 4.1: `epics` sorted by
ascending *numeric* id) and allocation (§ 7: `max(numeric part) + 1`) are each undefined over an id
that will not parse or that names two entries.

The remaining structural problems — `unknown-id`, `self-edge`, `cycle`, `depends-and-rejected`, and a
`malformed-entry` on any non-`id` field — do **not** block a write. They describe the dependency
*graph*, which a write neither reorders nor resolves, and blocking on them would make a defective
backlog unrepairable through ptp: the user could not use `/ptp:backlog-edit` (`0036_03`) to remove the
very edge causing the cycle. Refusing to write there would be a lockout, not a safeguard. This rule is
defined here and first consumed by `0036_02`.

### 6.3 Detection of cycles

Cycles are found over the `dependsOn` edge set of the whole file at once. Every distinct cycle found
is reported, each as an ordered id path beginning and ending at the same id. Edges pointing at
unknown ids are excluded from the cycle search (they are already reported as `unknown-id`), so one
dangling edge does not mask a real cycle elsewhere.

---

## 7. `BK-NNNN` id allocation

**Format.** `BK-` followed by a zero-padded decimal integer, minimum width 4, no upper bound:
`BK-0001`, `BK-0042`, `BK-9999`, `BK-10000`. The prefix is fixed and uppercase; ids are
case-sensitive, so `bk-0001` is `malformed-entry`.

**Allocation.** `next = max(numeric part of every id in the file) + 1`, formatted to at least four
digits. Every entry counts regardless of status — `done` and `cancelled` entries included. An absent
or empty backlog allocates `BK-0001`.

This mirrors `ptp-change-selector` § 4's filesystem-derived epic allocation: derived from current
state, no persisted counter, no manifest. It touches `ptp-change-selector` in no way, and `BK-NNNN`
ids are deliberately **not** added to the `epic:` / `story:` selector grammar (§ 4.1) — `epic:BK-0001`
would mean something different from `epic:0041`, which is exactly the ambiguity to avoid.

**Ordering is numeric, never lexicographic.** `BK-10000` sorts *after* `BK-0002`. This applies
everywhere ordering appears: the canonical `epics` sort, the ready-set tie-break, and every id array.

**Stated limitation: ids can be reused after a hand-deletion.** Because allocation derives from the
file, deleting the highest-numbered entry by hand makes the next allocation reuse its number. v1
accepts this rather than persisting a counter, which would reintroduce exactly the persisted state
§ 4.1 avoided. v1 ships no delete operation, so the only path to it is a manual edit.

**Nothing in this slice allocates an id** — there is no writer. The rule is defined here and first
consumed by `0036_02`.

---

## 8. Ready set and ordering

### 8.1 Definition

An entry is **ready** when:

1. its `status` is `pending`, **and**
2. every id in its `dependsOn` names an entry whose status is `done` **or** `cancelled`.

`cancelled` **satisfies** an edge: it is a decision that the work will not happen, not an obstacle,
and treating it as unsatisfied would strand every dependent permanently (§ 4.3, assumption 14).
`blocked` and `in-progress` do **not** satisfy: `blocked` is a real failure a human must resolve, and
`in-progress` is simply unfinished.

### 8.2 Order

Topological over `dependsOn`, tie-broken by **ascending numeric id** — mirroring ptp's existing
`(epic, story)` ascending rule. No `priority` field exists (§ 9 assumption 12, YAGNI); the ids supply
the stable order.

The order is a **pure function of the saved file**. This is the determinism guarantee the design
actually offers (§ 4.2): detection is LLM judgment and is not reproducible, but ready-set computation
and ordering read only materialized fields, so they are fully deterministic for a given file.

### 8.3 Single computation here

`/ptp:backlog` computes the ready set **once**, over the file as it stands. The
recompute-after-every-epic rule (§ 4.3) is a property of the runner's loop and belongs to `0036_04`;
a view has no loop to recompute in.

---

## 9. The `/ptp:backlog` view

### 9.1 Contract

Read-only in the strongest sense: **creates no file (including the backlog file), modifies no file,
deletes nothing, runs no git command, runs no `openspec validate`, and runs no branch guard** — the
same exemption `/ptp:status`, `/ptp:version`, and `/ptp:telemetry status` already hold.

**Takes no argument.** Backlog ids are outside the change-selector grammar (§ 4.1) and the view is
whole-file by design (§ 5, "Accepts no selector"). Any argument is reported as unsupported in a single
diagnostic line above the header, and the view below it is byte-for-byte the no-argument rendering —
the argument never filters, reorders, or otherwise alters it. (The diagnostic line is the only
difference; "renders nothing different" refers to the backlog view itself.) The same posture as
`/ptp:telemetry export`'s no-argument rule.
This keeps the selector grammar untouched.

It is **not** wrapped in `ptp-run-at-model`: like `/ptp:status`, it does no work that needs a
deterministic model, and wrapping it would start a main run (and a telemetry window) for a file read.

### 9.2 Output sections

| # | Section | Contents |
|---|---|---|
| 1 | Header | the resolved path, `version`, entry count — or, when the file is absent, a plain "no backlog yet" statement naming `/ptp:backlog-add` as the way entries are added. Under a **fatal** problem `version` and/or the entry count may be uncomputable (an unparseable file has neither); each such value is rendered as `unavailable` rather than guessed, and the path is always shown |
| 2 | Entries | one row per entry: id, title, status, `dependsOn`, the **unsatisfied** subset of `dependsOn` with each blocker's status, `changeEpics` count by attribution, and a flags cell |
| 3 | Ready set | the ready entries in run order (§ 8.2) — or the withholding reason (§ 9.3) |
| 4 | Attention | stale `in-progress` (§ 9.4), entries holding `folder-diff-unconfirmed` change-epic ids, entries with undispositioned `attributionWarnings` |
| 5 | Validation | one row per problem: code, affected entries, message — or an explicit "no problems found" |
| 6 | Recommendation | the next ptp command, in `/ptp:status`'s style |

Entries render in canonical order (ascending numeric id), not in ready order, so section 2 is a
stable picture of the file and section 3 is the derived answer.

The attention section is a **requirement, not a nicety**: § 4.1 obliges `/ptp:backlog` to surface
every entry holding a `folder-diff-unconfirmed` id "so provisional links are visible rather than
silently permanent", to surface `attributionWarnings` "until a user dispositions it", and to
distinguish all three `attribution` values.

### 9.3 The ready-set suppression rule

**The view shows a ready set only when the file is clean enough that the runner would act on it. If
the runner would STOP, the view withholds the ready set and names the defect instead.**

Concretely: **any** fatal or structural problem withholds it — all nine codes of § 6.1, the three
fatal (`unparseable-file`, `unsupported-version`, `malformed-file`) and the six structural
(`duplicate-id`, `malformed-entry`, `unknown-id`, `self-edge`, `cycle`, `depends-and-rejected`). That
set is a superset of the defects the § 7 runner flow STOPs on, so the view never shows a ready set the
runner would refuse. Showing a "ready set" the runner would refuse to
consume would make the view actively misleading, which is worse than showing less.

Two cases on an otherwise valid file are **not** defects and are reported as such rather than as
problems:

- **No entries at all** — the backlog is empty. A no-op, not a defect (§ 7, step 3).
- **Zero ready entries while `pending` entries exist** — **blocked-predecessor** starvation. The view
  names the unmet dependencies and their blocking entries: every remaining `pending` entry
  transitively depends on a `blocked` or `in-progress` target. This is the expected consequence of a
  previous halt, not a file defect, and it points the user at unblocking those entries.

The brainstorm's § 4.3 also names **structural** starvation (a residual cycle, or edges that cannot
resolve under any status assignment). That case is deliberately **not** routed through this path: every
structural cause is already a structural validation problem (`cycle`, `unknown-id`, `self-edge`,
`depends-and-rejected`), so the suppression rule above has already withheld the ready set and named the
defect before starvation would ever be computed. On a file free of fatal and structural problems, all
starvation is therefore blocked-predecessor starvation — which is what keeps the "not a defect" claim
here from contradicting the suppression rule above. Recorded as a refinement in § 10.5.

### 9.4 The stale-`in-progress` flag, worded honestly

An entry is flagged when `status == "in-progress"` **and** `runBaseline` is non-null.

Per § 4.1 a lingering `runBaseline` means an un-reconciled crashed run — but that invariant holds
*after* a run resolves. During a **live** run the entry looks identical: the runner sets
`in-progress` and `runBaseline` in one write *before* invoking `/ptp:full`. A file read cannot
distinguish the two, and this command has no process introspection.

So the flag is stated conditionally and never asserts a crash: *"in-progress with a pending run
baseline — un-reconciled from a crashed run **if no backlog run is currently live**."* This follows
the honest-reporting posture ptp already uses for `/ptp:telemetry status`'s Codex preflight
("configured; delivery not verified") rather than overclaiming.

**Flag only — no affordance.** § 10 Q4 leaves open whether the view should merely flag a stale entry
or offer a one-step path into reconciliation. **Decision: flag only.** An affordance would either
make a read-only command write, or make it invoke a write command — both of which break the § 9.1
contract that is this slice's main safety property. The view *names* `/ptp:backlog-edit` in its
recommendation line, exactly as `/ptp:status` recommends a next command without running it. This
closes Q4's open part.

---

## 10. Divergences from the source brainstorm, and decisions it left open

### 10.1 Ready-set ownership moves to `ptp-backlog` (divergence)

§ 5 assigns "the ready-set + topological ordering rule" to the future `ptp-backlog-run` skill. That
allocation predates the recognition that the **view** — listed in the same section as showing "the
computed ready set" — needs the identical rule, and the view lands three slices earlier.

Two owners of one rule is precisely the enumeration drift this repo forbids (the `config` spec
requires every enumeration to agree). So: **`ptp-backlog` owns the ready-set definition and the
deterministic order**; `ptp-backlog-run` (`0036_04`) owns only what is genuinely its own — the
`rounds:` token, the recompute-after-each-epic loop, the per-epic `/ptp:full` invocation, the halt
gate, the status write-back, and the terminal report — and **references** `ptp-backlog` for the
definition. Nothing about the rule's content changes; only where it is written down.

### 10.2 Q4's open part is closed: flag, do not offer (decision)

See § 9.4. The read-only contract wins.

### 10.3 Q1's slice boundary is confirmed (confirmation)

The brainstorm proposes three slices; the epic is planned as four, with the brainstorm's slice 2
(add/edit + detection) split into `0036_02` (add + detection) and `0036_03` (edit + recovery). That
split does not change this slice's contents: the boundary between "the file and its owner" and
"anything that writes it" is where the brainstorm drew it. This slice depends on nothing.

### 10.4 Q2, Q3, Q5, Q6, Q7, Q8 are out of this slice's scope (no decision needed)

Detection depth (Q2) belongs to `0036_02`; the deferred `backlog.rounds` config key (Q3), the report
format (Q6), the v2 inter-epic hook (Q7), and cancelled/blocked re-entry (Q8) belong to `0036_04` or
are explicitly v2. Bulk selectors for the editor (Q5) belong to `0036_03`. This slice adds no config
key, so the `config` spec's every-enumeration-agrees obligation is untouched (§ 8).

### 10.5 Structural starvation is subsumed by the suppression rule (refinement)

§ 4.3 classifies starvation as blocked-predecessor **or** structural. In the view, that second branch
is unreachable: every structural cause is already a structural validation problem, and § 9.3's
suppression rule withholds the ready set on any structural problem — so the view names the defect
before it would ever compute starvation. Keeping both branches in the view would have meant a case
listed as "not a defect" whose own description called it "a genuine defect". The classification is
therefore collapsed to blocked-predecessor for the view; the runner (`0036_04`), which halts on the
same structural set, inherits the same simplification.

---

## 11. Assumptions made in this slice

Each is a real choice made autonomously, beyond the brainstorm's own assumption list.

1. **Exactly three fields are required on read** — `id`, `title`, `status`. Everything else defaults
   to its empty value. Rationale in § 4.1: defaulting a `status` would silently invent ready work.
2. **Unknown keys are preserved, not rejected and not dropped.** They are data this version does not
   interpret, not a validation problem.
3. **The `version` gate refuses in both directions** for a greater version, rather than reading
   tolerantly and writing a downgraded file.
4. **A `malformed-entry` problem code exists** beyond the six defects the brainstorm names, covering
   type / enum / format violations. Without it the validator would have to either coerce bad values
   or crash, and the brainstorm's list was of *graph* defects, not of every possible defect.
5. **A `malformed-file` code covers bad top-level shape** separately from `unparseable-file`, since
   "valid JSON, wrong shape" and "not JSON" need different messages.
6. **Id width is a minimum, not a maximum**, and all id ordering is numeric — so `BK-10000` is legal
   and sorts correctly.
7. **The view takes no argument at all**, rather than accepting a single-entry filter.
8. **The view is not wrapped in `ptp-run-at-model`**, matching `/ptp:status`.
9. **Structural problems withhold the ready set but still render entries.**
10. **Ready-set ownership sits in `ptp-backlog`** (§ 10.1).
11. **The stale flag is conditional and never asserts a crash** (§ 9.4).
12. **`createdAt` / `updatedAt` are ISO-8601 UTC instants** (e.g. `2026-07-28T09:00:00Z`), matching
    the brainstorm's § 7 sketch; absent reads as `null` rather than being invented.

---

## 12. What this slice explicitly does not do

- Writes nothing: no backlog file is created, modified, or deleted by any command it ships.
- Commits nothing, archives nothing, deploys nothing.
- Does not modify `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`,
  `ptp-parallel-fanout`, or `ptp-config` — it references them.
- Adds no config parameter and no per-invocation token.
- Adds no selector grammar.
- Runs no `openspec validate` from the command it ships (the change itself is validated at plan time).
