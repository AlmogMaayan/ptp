# Design — 0042_01_drop-dependency-graph

This design does one thing: it deletes `dependsOn` and then answers, **for every rule reachable from
it**, whether that rule has a non-dependency reason to exist. §2 is the complete disposition table and
is the authoritative input to `tasks.md`. §3–§7 argue the calls that are not obvious.

Scope reminder: the backlog is and remains a local JSON file at `openspec/backlog.json`. Nothing about
GitHub, storage location, or store abstraction is in this slice.

---

## 1. The root deletion

Three entry fields are removed from the schema:

| # | Field | What it held | Sole consumer |
|---|---|---|---|
| 5 | `dependsOn` | array of `BK-NNNN` ids | the ready set, the cycle check, guard 3, the view's two cells, the starvation states |
| 6 | `dependencyEvidence` | `BK-NNNN` → one-line rationale | audit only; `unknown-id`'s third input |
| 7 | `dependencyRejected` | array of `BK-NNNN` ids | detection's write-target filter row 4; the edge-removal settle |

The entry object goes from **thirteen** recognized fields to **ten**, in this canonical key order:

```
id, title, description, status, changeEpics, attributionWarnings, runBaseline,
createdAt, updatedAt, notes
```

`version` stays `1` — see §7.

Everything else in this design is a consequence.

---

## 2. Disposition table — every rule reachable from `dependsOn`

`DELETE` = the rule goes entirely. `EDIT` = the rule stays, its dependency-shaped part removed.
`KEEP` = untouched.

### 2.1 `skills/ptp-backlog/SKILL.md`

| Rule | Disposition | Reason |
|---|---|---|
| Entry-object table rows 5–7 | **DELETE** | the three fields |
| "Thirteen recognized fields" | **EDIT** → ten | count |
| `dependencyEvidence` one-line rule | **DELETE** | field gone |
| *Why every field is defined now* — names `dependencyEvidence`, `dependencyRejected` | **EDIT** | drop those two names; `changeEpics` / `attributionWarnings` / `runBaseline` still make the argument |
| Canonical write items 3 & 4 (sorting `dependsOn`, `dependencyRejected`, `dependencyEvidence` keys) | **EDIT** | keep sorting for `attributionWarnings`, non-null `runBaseline`, and `changeEpics`; delete the `dependencyEvidence` key-ordering clause entirely |
| Canonical write item 5 (malformed identifiers) | **EDIT** | its identifier-bearing-collection list drops `dependsOn`, `dependencyRejected`, and the `dependencyEvidence` **keys**; keeps `attributionWarnings`, `runBaseline`, `changeEpics` ids, and the malformed-container clause |
| Unrecognized-key preservation | **KEEP** | unchanged — and it is what carries legacy data (§6) |
| Version gate, IO protocol, no-locking, never-a-blind-write | **KEEP** | never read an edge |
| Id allocation | **KEEP** | pure function of the id set |
| Problem-code table rows `unknown-id`, `self-edge`, `cycle`, `depends-and-rejected` | **DELETE** | inputs gone |
| "These nine codes" | **EDIT** → five | count |
| Problem **ordering** key — its table order lists all nine; its tie-break part 3 names "the dangling or duplicated identifier, the `dependencyEvidence` key, … or for `cycle` the full canonical cycle path" | **EDIT** | table order becomes the five; part 3 keeps the duplicated identifier and the `changeEpics` element's `id`, drops the rest. The key stays total. |
| `malformed-entry` condition string — includes "a `dependencyEvidence` value contains a line break" | **EDIT** | drop that clause; keep the other seven |
| *Fatal vs. structural* | **EDIT** | structural's definition drops "the dependency graph or"; see §4 |
| *Writer eligibility* | **EDIT** | rule shape KEEPS; the permissive list ("does not refuse over `unknown-id`, `self-edge`, `cycle`, `depends-and-rejected`, or a `malformed-entry` on a non-`id` field") reduces to the last member alone; see §4 |
| *Writer eligibility* → the **lockout justification** — *"Those describe the dependency **graph**, which a write neither reorders nor resolves … the user could not use the editor to remove the very edge causing the cycle"* | **EDIT** | the lockout *argument* KEEPS and is what makes the rule non-vestigial, but its two clauses are both graph-shaped and must be **re-grounded, not preserved verbatim**: the surviving example is an **out-of-enum `status`**, which `/ptp:backlog-edit` must stay able to repair. See §4.3 |
| *Cycle detection* subsection | **DELETE** | whole subsection |
| *The `depends-and-rejected` invariant* subsection | **DELETE** | whole subsection |
| *Ready set* — the two-condition definition and the five-row satisfaction table | **EDIT** | see §5 |
| *Ready set → Order* — "topological over `dependsOn`, tie-broken by ascending numeric id" | **EDIT** | see §5 |
| *Ready set → Determinism* and *Ownership note* | **KEEP** | both still true and still load-bearing |
| The entire ***Dependency detection*** section — preamble, Phases 1–5, *Additive only*, *Evidence as provenance*, *The report obligation* | **DELETE** | ~250 lines, the feature itself |
| Transition table, rows 1–8 | **KEEP** as rows | see §3. Row 7's *trigger* cell cites guard 3 and row 8's cites guard 4, so both cells are **EDIT**ed by the guard renumber (§3.4) |
| *Refusals* list | **EDIT** | no row is graph-shaped, but the `blocked` → `done` bullet names "**guard 4**" and is renumbered with it (§3.4) |
| The ***`done` → `cancelled` is permitted*** paragraph — *"it unblocks nothing (`done` already satisfied dependents' edges) and discards no link"* | **EDIT** | the permission and the `changeEpics`-survives clause KEEP; the parenthetical is a dependency justification for a rule that has a sufficient non-dependency one (row 6 is written "any → `cancelled`" and `done` is not one of its two gated sources). No deleted **token** appears in it, so the task-8.2 sweep cannot find it — it is deleted by name here |
| *Repairing an out-of-enum `status`* | **EDIT** | one sentence calls the defect "one of the five writer-eligible structural defects" → singular; one bullet says the defect "still suppresses detection" → delete that clause. Everything else KEEPS. |
| **Guard 1** (`blocked` → `pending`) | **EDIT** | drop "and `done` unblocks dependents" from its hazard; the unreviewed-code hazard and all five numbered obligations KEEP |
| **Guard 2** (any → `cancelled`) | **EDIT** | drop the opening "`cancelled` **satisfies** dependents' edges while `blocked` does not, so cancelling a failed epic unblocks every dependent in one step"; replace with the unreviewed-code hazard it inherits from guard 1. Per-source rules, the stale-`in-progress` machinery, the ungated-first-row clause, and both pinned rules KEEP. |
| **Guard 3** (`cancelled` → `pending` inversion refusal) | **DELETE** | §3.2 |
| **Guard 4** (`blocked` → `done`, row 8) | **EDIT** | its *predicate* reads `changeEpics` and never an edge, so the guard itself survives — but two things about it change. Its **body** justifies the same-invocation-proof requirement partly with *"and `done` unblocks dependents"*, which is deleted like guards 1 and 2's dependency halves; the surviving ground (nothing in the file proves a human's manual verification) is already stated beside it and is sufficient. And it is **renumbered to Guard 3** — see §3.4 |
| Guard-3's trailing paragraph *"Explicit user edits may target an entry in any status…"* | **EDIT** | its justification ("guard 3's bypass 1 necessarily edits a `done`/`in-progress` dependent") and its subject (detection's write-target restriction) are both gone. The **permission itself** is still worth stating — a user may edit a `done` entry's `notes` — so it survives as a one-line statement under the transition section, with the detection cross-reference deleted. |
| *Recovery and reconciliation* — the stale definition, the change-prefix set, reconciliation, the gate, the availability table, dispositions, combining, every-settling-edit-clears-`runBaseline` | **KEEP** | none reads an edge |
| *Recovery and reconciliation* — the gate-trigger parenthetical *"(An edit that touches only fields **or edges** of an `in-progress` entry changes no status and is therefore not gated at all.)"* | **EDIT** | drop "or edges": the edge-edit mutation class is deleted, so the parenthetical would name a mutation that cannot be requested — and the `backlog` delta's `/ptp:backlog-edit` requirement already states the surviving form ("an edit touching only fields"), so leaving the skill's copy would put the owner and its published capability in direct disagreement. The trigger rule itself KEEPS |
| *Recovery never yields `done`* | **EDIT** | see task 4.7 — it argues the harm as *"would satisfy its dependents' edges"* |
| *What `0036_01` did not ship* | **EDIT** | its bullet "No dependency detection in `0036_01` — the detector, its input bound, its additive-only merge semantics, its bidirectional analysis, and its reverse-edge rules are `0036_02`…" describes a section that no longer exists. Rewrite the historical note to record that detection landed in `0036_02` and was **removed in `0042_01`**, so the history stays honest without pointing at a deleted section. |
| Frontmatter `description` | **EDIT** | it names the nine-code vocabulary, the whole detection contract, and guard 3's inversion refusal |

### 2.2 `commands/backlog.md`

| Rule | Disposition |
|---|---|
| Entries-table row 2 — the `dependsOn` cell and the unsatisfied-subset-with-blocker-status cell | **EDIT** → both cells deleted; id / title / status / `changeEpics`-by-attribution / flags remain |
| Ready-set suppression — blocked-predecessor starvation bullet | **DELETE** |
| The paragraph deriving that structural starvation is already a validation problem (naming `cycle`, `unknown-id`, `self-edge`, `depends-and-rejected`) | **DELETE** |
| Empty-backlog no-op bullet, fatal-collapse rendering, attention section, stale flag, no-argument rule, read-only rule | **KEEP** |

### 2.3 `commands/backlog-add.md`

| Rule | Disposition |
|---|---|
| Frontmatter `description` — "runs dependency detection in both directions, reporting every entry it modified and every candidate edge it refused" | **EDIT** |
| Intro naming the detection contract as delegated | **EDIT** |
| Step 4 "Run dependency detection" | **DELETE** — the numbered steps renumber |
| Composition step's empty-value list — `dependsOn`, `dependencyEvidence`, `dependencyRejected` | **EDIT** → drop the three |
| "Do not remove any existing edge from any entry's `dependsOn`" and the sibling prohibition list | **EDIT** → drop edge clauses; the entry-scope prohibition (only the new entry is written) KEEPS and becomes stronger: **the add now writes exactly one entry, always** |
| The writer-eligible-structural-defect STOP/proceed rule | **EDIT** → the set is one member; detection-suppression language deleted |
| Report obligations tied to detection ("no other entries existed to compare against", refusal grounds) | **DELETE** |

### 2.4 `commands/backlog-edit.md`

| Rule | Disposition |
|---|---|
| Frontmatter/intro mentions of edge edits | **EDIT** |
| Mutation classification — four classes (field / edge / status / recovery) | **EDIT** → **three**: field, status, recovery |
| Step order — eight steps | **EDIT** → **seven** (validate → resolve → classify → status legality + recovery gate → apply edits → one write → report) |
| Re-detection step, its trigger, its suppression rule, its "did detection run?" report line | **DELETE** |
| Already-present-edge precedence | **DELETE** |
| Edge-removal → `dependencyRejected` + evidence delete; re-add → rejection clear; the never-both invariant; user-edge unknown-id/self-edge/introduces-only-cycle refusals | **DELETE** |
| Guard 3 / revival refusal | **DELETE** |
| The guard citation *"**guards 1–3** — the guards this command is subject to … **guard 4** (`blocked` → `done`)"* | **EDIT** → "**guards 1–2**" and "**guard 3**", per the renumber in §3.4. The guards themselves survive; only the labels move |
| The transition table citation; recovery gate, availability table, dispositions, combining; single-write guarantee; autonomy | **KEEP** |
| Writer-eligible-structural-defect set | **EDIT** → singular |

### 2.5 `skills/ptp-backlog-run/SKILL.md` and `commands/backlog-run.md`

| Rule | Disposition |
|---|---|
| `commands/backlog-run.md` | **KEEP** — carries no dependency prose |
| Load-and-validate stricter posture — "it **consumes** the `dependsOn` graph to compute the ready set, so a defective graph corrupts its *input*" | **EDIT** → the posture **survives** on a narrower ground; see §5.3 |
| Ready-set-by-reference requirement | **KEEP** |
| The **pre-run blast-radius announcement**'s item 3 — the projected epic list is "explicitly labelled a **projection**, because recomputation may promote epics that are not yet ready" | **EDIT** → the **label KEEPS**, its stated ground does not: nothing promotes anything any more. The surviving ground is sufficient on its own — the list is computed **once, before the loop**, while the ready set is recomputed from a fresh read every iteration, so a mid-run hand edit (or a mid-run file defect ending the run early) can change what actually gets processed. Items 1, 2, 4, 5 and the announcement-not-a-gate rule KEEP |
| The **antichain reading note** | **DELETE** — vacuous once the order is a plain id sort |
| Recompute-after-every-epic loop | **KEEP** — still load-bearing; see §5.2 |
| Six loop-terminal states | **EDIT** → **four**; blocked-predecessor starvation and structural starvation both DELETE; see §5.2 |
| Under-supply's lingering-`in-progress` clause | **KEEP** |
| Remaining-ready count — two derivations | **EDIT** → one; see §5.4 |
| `never-started` bucket definition — "(rounds exhausted, halt, or an unmet dependency)" | **EDIT** → drop the third cause |
| Fan-out prohibition — justified partly by "backlog epics … carry dependency edges on each other" | **EDIT** → the prohibition **KEEPS** on its first, sufficient ground: backlog epics write shared source, so `ptp-parallel-fanout`'s disjoint-write-set condition fails |
| README obligation "runs backlog epics through `/ptp:full` in dependency order" | **EDIT** → "in ascending backlog-id order" |
| v2 inter-epic seam, two-write protocol, attribution rules, terminal report shape | **KEEP** |

### 2.6 `skills/ptp-backlog-continue/SKILL.md`

| Rule | Disposition |
|---|---|
| Target selection's reassurance *"no decision this command makes reads a `dependsOn` edge — the candidate predicate is per-entry…"* | **EDIT** → the reassurance is now trivially true and mentions a deleted field; delete the `dependsOn` clause, keep the per-entry-predicate statement and the writer-eligibility STOP rule (singular set) |
| *"Detection does not run"* note naming the four trigger fields | **DELETE** — there is no detection to not run |
| Its three **"guard 4"** citations (the durable-proof note, the write-shape header, the ownership table row) | **EDIT** → "**guard 3**", per the renumber in §3.4 — label only |
| Everything else — row 8, the review-full → archive sequence, the report shapes | **KEEP** |
| `openspec/specs/backlog-continue/spec.md` | **KEEP** — no published requirement mentions the graph **and none cites a guard by number** (it cites "the `backlog` capability's row 8", which the renumber does not move), so **no delta** |

### 2.6a `commands/backlog-continue.md` and the README's `/ptp:backlog-continue` entry

Neither carries dependency prose, but both cite **"row 8, guard 4"** by number
(`commands/backlog-continue.md` twice, `README.md`'s catalog entry once), so the §3.4 renumber reaches
them. These are **label-only** edits and are the reason `commands/backlog-continue.md` is *not* on the
untouched list.

| Rule | Disposition |
|---|---|
| `commands/backlog-continue.md` — the two "guard 4" citations | **EDIT** → "guard 3" (label only; nothing else in the file changes) |
| `README.md` — the `/ptp:backlog-continue` catalog entry's "(`ptp-backlog` row 8, guard 4: …)" | **EDIT** → "guard 3" (label only) |
| `README.md` — the **0.2.17 version-history row**, which also says "guard 4" / "guard-4" | **KEEP verbatim** — history, like the 0.2.13–0.2.15 rows: it records the number that shipped then |

### 2.7 `README.md`

| Location | Disposition |
|---|---|
| `/ptp:backlog-add` catalog entry | **EDIT** — remove the detection sentence and the refusal-grounds parenthetical |
| `/ptp:backlog-edit` catalog entry | **EDIT** — remove "its dependency edges (a removal lands the id in `dependencyRejected`…)" and "reviving a `cancelled` entry is refused while a dependent has already run, with exactly two bypasses" |
| `/ptp:backlog-run` catalog entry | **EDIT** — "in dependency order" → "in ascending backlog-id order"; terminal-state count six → four |
| Quick-reference card lines | **EDIT** where they mention detection |
| Version-history rows for 0.2.13 / 0.2.14 / 0.2.15 | **KEEP verbatim** — history is a record of what shipped then, and rewriting it would be a lie. The **new** row states the removal. |
| New version-history row | **ADD** — states the deletion, the new ready rule, and the legacy-file behavior change (§6) |
| Skills table — the **`ptp-backlog` row** | **EDIT** — it is a near-verbatim copy of the skill's frontmatter `description`, so every count and clause task 4.9 rewrites is restated here: the *"fixed **nine-code** problem vocabulary"*, the whole *"Also owns the **dependency-detection contract** …"* sentence with its five-phase enumeration, and *"eight rows … with its **four guards**"* including the guard-3 inversion-refusal clause. Edit it to mirror the new `description` |
| Skills table — the **`ptp-backlog-run` row** | **EDIT** — states *"the **six** loop-terminal states"* → **four** |
| Skills table — the **`ptp-backlog-continue` row** | **EDIT** — cites *"the transition table's row 8 / **guard 4**"* → **guard 3** (label only, per §3.4) |

The skills table is the one place a stale count can hide from every sweep this plan runs: the count
tasks grep `skills/` and `commands/`, and the token sweep's six names do not appear in a row that says
"nine-code" or "four guards". §8's sweep is therefore extended to include `README.md`, and to match
the hyphenated variants these rows actually use.

### 2.8 Manifests

`.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — **patch version bump only**, no
command list change (the plugin is command-free by auto-discovery).

---

## 3. Why `blocked` survives, and why guard 3 does not

### 3.1 `blocked` is a run-failure status, not a dependency status

Every row of the transition table, with its graph dependence:

| Row | From → To | Performer | Reads an edge? |
|---|---|---|---|
| 1 | `pending` → `in-progress` | `/ptp:backlog-run` | no |
| 2 | `in-progress` → `done` | `/ptp:backlog-run` | no |
| 3 | `in-progress` → `blocked` | `/ptp:backlog-run` | **no** — `/ptp:full` did not converge |
| 4 | `in-progress` → `blocked` \| `pending` | `/ptp:backlog-edit` recovery | no |
| 5 | `blocked` → `pending` | `/ptp:backlog-edit` guard 1 | no |
| 6 | any → `cancelled` | `/ptp:backlog-edit` guard 2 | no |
| 7 | `cancelled` → `pending` | `/ptp:backlog-edit` guard 3 | **yes, entirely** |
| 8 | `blocked` → `done` | `/ptp:backlog-continue` guard 4 | no |

`blocked` is **produced** by rows 3 and 4 and **consumed** by rows 5, 6, and 8. None reads an edge. Its
meaning — *an attempt ran and did not converge; a human must resolve it* — is untouched, and
`/ptp:backlog-continue` exists solely to serve it.

The **only** intersection of `blocked` and the graph was the ready-set satisfaction table's row
*"`blocked` — does not satisfy an edge — a real failure a human must resolve"*. That row goes because
the **table** goes. Under the new rule `blocked` is simply not `pending`, hence not ready — the same
outcome by a shorter route.

**Verdict: `blocked` KEEPS, with every rule about it intact.**

### 3.2 Guard 3 is wholly dependency-shaped, so it goes

Guard 3's premise is *"Because `cancelled` satisfies dependents' edges, dependents may already have run
while this epic was cancelled. Reviving it would schedule a prerequisite **after** the work that
depended on it."* Its predicate is literally *"any entry listing this id in `dependsOn` is
`in-progress` or `done`"*. Both bypasses are edge operations: bypass 1 removes an edge from a
dependent; bypass 2 records in `notes` which dependents were built first.

With no edges, no entry can depend on a cancelled one, so there is no inversion to refuse. **Row 7
becomes unconditional**, joining rows 5 and 6 as an ordinary user transition, and the guard count goes
**4 → 3**.

One fragment of guard 3's section is worth rescuing: the closing paragraph establishing that *explicit
user edits may target an entry in any status, `done` and `in-progress` included*. Its stated
justification (bypass 1 must be able to edit a `done` dependent) dies with the guard, and its subject
(detection's automatic-write restriction) no longer exists — but the permission is still a real,
non-obvious fact about `/ptp:backlog-edit`, since the transition table alone would not tell a reader
whether a `done` entry's `notes` may be edited. It survives as a plain statement under the transition
section with both cross-references removed.

### 3.3 Why guards 1 and 2 survive an edited rationale

Guard 1's hazard is stated as: *"A bare reset would let a later attempt reach `done` while that
unreviewed code is still on the branch, and `done` unblocks dependents."* Two hazards are conjoined
there. The second dies. The first — **applied-but-unreviewed code sitting on the branch, recorded by
the retained `changeEpics` ids** — is entirely independent of dependencies, and is what all five of
guard 1's numbered obligations actually serve (retain the ids, require the acknowledgement, refuse
without it **listing the retained ids**, report-time-only, no baseline step).

Guard 2's opening — *"`cancelled` **satisfies** dependents' edges while `blocked` does not, so
cancelling a failed epic unblocks every dependent in one step — guard 1's hazard reached by a shorter
path"* — is pure dependency reasoning and is replaced by the hazard it actually inherits: cancelling a
`blocked` entry abandons the same unreviewed code, so it needs the same acknowledgement. Guard 2's
stale-`in-progress` source was always recovery-driven (reconcile, disposition, mandatory `runBaseline`
clear) and is untouched.

### 3.4 The surviving guards are renumbered 1–2–3, and the renumber is swept across files

Deleting guard 3 from the middle of a four-guard sequence leaves a choice, and it must be made once
rather than per-file.

**Decision: renumber.** The surviving guards read **Guard 1** (`blocked` → `pending`), **Guard 2**
(any → `cancelled`), **Guard 3** (`blocked` → `done`, the resume row). The alternative — keeping the
label "Guard 4" on the resume row so no citation moves — was rejected because it leaves the contract
stating "three guards" over a set labelled 1, 2, 4, and the first reader to count them will look for
the missing one. A gap in a numbered sequence is a durable invitation to re-derive a deleted rule,
which is precisely what this slice exists to prevent.

**The cost of that decision is a cross-file rename, and it is the renumber's whole risk.** "Guard 4"
contains **none** of the deleted tokens, so neither the task-8.2 sweep nor the task-8.3 `cycle`
inspection can find a stale citation. Every live citation is therefore enumerated here and swept by
name:

| File | Citations | Note |
|---|---|---|
| `skills/ptp-backlog/SKILL.md` | transition-table row 8's trigger cell; the `blocked` → `done` refusal bullet; the guard's own heading; the recovery cross-reference | in-file (§2.1) |
| `skills/ptp-backlog-continue/SKILL.md` | 3 | §2.6 |
| `commands/backlog-edit.md` | "guards 1–3" **and** "guard 4" in one sentence | §2.4 — **both halves move** |
| `commands/backlog-continue.md` | 2 | §2.6a — this is why it is not on the untouched list |
| `README.md` | the `/ptp:backlog-continue` catalog entry | §2.6a |

**Two places deliberately keep "guard 4".** `README.md`'s **0.2.17 version-history row** (history —
same rule as the 0.2.13–0.2.15 rows), and this change's own folder. Nothing else may.

`openspec/specs/backlog-continue/spec.md` needs **no** delta: it cites "the `backlog` capability's
row 8" and never a guard number. Row numbers do not move — only guard labels do.

---

## 4. The five-code vocabulary and the fatal/structural split

### 4.1 The four codes go because their inputs go

| Code | Inputs | Verdict |
|---|---|---|
| `unknown-id` | `dependsOn`, `dependencyRejected`, **and `dependencyEvidence` keys** | all three deleted → **unreachable** |
| `self-edge` | `dependsOn` | deleted → **unreachable** |
| `cycle` | the `dependsOn` edge set | deleted → **unreachable** |
| `depends-and-rejected` | `dependsOn` ∩ `dependencyRejected` | both deleted → **unreachable** |

Naming `dependencyEvidence` as an input to `unknown-id` matters: a reader who thinks only the two
edge-shaped fields feed it might keep the code alive for the evidence map. The map is deleted too, so
there is no residue.

Survivors: `unparseable-file`, `unsupported-version`, `malformed-file` (**fatal**); `duplicate-id`,
`malformed-entry` (**structural**).

### 4.2 The split is kept, and its structural half is redefined

Today: *"Structural — the document parses and its entries still render individually, but the dependency
graph **or the id space** is not trustworthy, so the ready set is withheld."*

New:

> **Structural** — the document parses and its entries still render individually, but the **id space**
> or an **individual entry's own data** is not trustworthy, so the **ready set is withheld**.

Both survivors genuinely earn withholding, and the reasons are *stronger* than before:

- `duplicate-id` makes *which entry sits at the head of the ascending-id order* undefined — and that
  order is now the entire ready-set order.
- `malformed-entry` on an out-of-enum `status` makes an entry's `pending`-ness unreadable — and
  `status` is now the entire readiness predicate. Where before the graph shared the load, `status`
  now carries all of it, so refusing to coerce it and withholding on it are doing more work than they
  used to, not less.

Two collapses were considered and rejected. **Fatal-only** would make one entry's out-of-enum `status`
blank the whole view *and* make it unrepairable, since a fatal problem stops `/ptp:backlog-edit` — the
repair tool. **No class at all** would force each surviving code to carry its own bespoke
renders/withholds/writer-eligible prose: three enumerations where one table stood, which is the
enumeration drift this repo forbids.

### 4.3 Writer eligibility keeps its shape; its permissive set collapses to one

The rule is unchanged:

> A writer refuses past **any fatal problem**, and past **exactly two** structural ones — a
> `malformed-entry` on an entry's **`id`**, and **`duplicate-id`**.

Both grounds are id-space grounds; neither is graph-shaped, and both justifications (canonical numeric
ordering and `max(numeric part) + 1` allocation are undefined over an id that will not parse or names
two entries) are untouched.

What collapses is the set on the permissive side. *"The five writer-eligible structural defects"*
(`unknown-id`, `self-edge`, `cycle`, `depends-and-rejected`, `malformed-entry` on a non-`id` field)
becomes **one member**: a `malformed-entry` on a non-`id` field.

**The named concept is kept, singular.** That phrase is cited by `ptp-backlog` (twice),
`commands/backlog-add.md`, `commands/backlog-edit.md`, `skills/ptp-backlog-continue/SKILL.md`, the
`backlog` capability (three requirements), and the `backlog-run` capability (one requirement). A
one-member set with a name that six files cite beats an unnamed special case. Every citation is
renamed from *"the five writer-eligible structural defects"* to *"the writer-eligible structural
defect"* — a rename, not a renumber, because "five" is factually wrong.

The rule's *purpose* is unchanged and is what keeps it non-vestigial: an out-of-enum `status` must stay
repairable through `/ptp:backlog-edit`, and refusing there would be a lockout.

**But the shipped justification prose is re-grounded, not preserved.** Today it reads *"Those describe
the dependency **graph**, which a write neither reorders nor resolves … the user could not use the
editor to remove the very edge causing the cycle."* Both clauses are graph-shaped: the first
characterises the permissive set by what it describes, and the second's worked example is an edge
removal — a mutation this slice deletes. Keeping the argument while keeping *that* sentence would
leave the contract's own reason for the rule pointing at a command path that no longer exists. The
surviving example is the one the rule now actually protects: a `malformed-entry` on a non-`id` field
is most often an **out-of-enum `status`**, and `/ptp:backlog-edit` is the only tool that can repair
it, so refusing a writer there would strand the file.

---

## 5. The ready set, and the four consequences downstream of it

### 5.1 The new definition

> An entry is **ready** when its `status` is **`pending`**. The ready set is the `pending` entries in
> **ascending numeric `BK-NNNN` order**.

No satisfaction table, no predicate over any other entry's status, **no topological pass**.

Two wrong readings, both inherited verbatim from
`openspec/superseded/0041_04_github-projects-read-path/design.md` §1.7:

1. It is **not** "the dependency filter was relaxed". The clause is *deleted*, not weakened.
2. It is **not** "a dependency conjunct still evaluated and vacuously true over an empty `dependsOn`".
   The field is not materialized at all. There is no graph to read, so the predicate has no input and
   the id order becomes the whole order.

**The observable order does not change.** The old order was *topological, tie-broken by ascending
numeric id*, and the runner's own antichain reading note already established that every member of a
ready set has all predecessors satisfied — so the topological pass never constrained order *within* a
ready set, and the tie-break was always the whole visible order. Deleting the pass therefore removes
machinery, not behavior. Because the note's entire content is now vacuous, it is deleted too.

**Ownership does not move.** The definition stays in `ptp-backlog`; `ptp-backlog-run` and
`/ptp:backlog` keep citing it. Simplifying a rule is not a reason to relocate its owner, and two owners
would be the drift the *Ownership note* was written to prevent. That note KEEPS.

### 5.2 Six loop-terminal states become four

Two of `/ptp:backlog-run`'s six states are defined over the graph:

- **blocked-predecessor starvation** — *"the ready set is empty, `pending` entries remain, and every
  remaining `pending` entry transitively reaches a `blocked` or `in-progress` entry through unmet
  `dependsOn` edges."*
- **structural starvation** — its exact complement, kept as defence-in-depth.

Under the new rule, **ready set empty ⟺ no `pending` entries remain**. Their shared premise — *the
ready set is empty **and** `pending` entries remain* — is a **contradiction**, so both are
unsatisfiable. Both are deleted.

Deleting only the first would leave the second defined as *the complement of something that no longer
exists* — the exact failure mode risk 3 in `proposal.md` names.

The remaining four, with `halted` keeping its control-flow priority:

| Terminal state | Condition | Defect? |
|---|---|---|
| **halted** | an epic's `/ptp:full` did not converge (exits at WRITE 2, outranks everything) | run halted |
| **rounds exhausted** | the round cap was consumed; ready epics may remain | no |
| **file-defect halt** | a **mid-run** re-read failed `ptp-backlog` validation | yes |
| **under-supply** | fewer than the cap processed and the recomputed ready set is empty | no — **unless** an `in-progress` entry lingers |

The step-4 classification collapses from a three-way branch to a single outcome: *"Otherwise the loop
exited on an empty recomputed ready set, and the terminal state is **under-supply**."* Under-supply's
condition simplifies from *"the ready set is empty and no `pending` entries remain"* to *"the ready set
is empty"* — the two are now equivalent — and its **lingering-`in-progress` clause KEEPS unchanged**,
because that clause never read an edge: it exists so a backlog whose only remaining work is a crashed
run's `in-progress` entry is not called clean exhaustion.

**The recompute-after-every-epic loop KEEPS.** Its original justification was dependency promotion
(`BK-0001` reaching `done` promotes `BK-0002`), which is gone — but the loop is still load-bearing for
two independent reasons the requirement already states: it is what makes a **mid-run hand edit**
detectable at all (the file-defect halt depends on it), and the runner is explicitly forbidden from
carrying an in-memory model across iterations. What changes is only the worked example, which must
stop using a dependency chain: on a backlog holding three `pending` entries, a `rounds:3` run processes
all three, and the re-read is what lets a hand edit or a defect arriving between epics be seen.

### 5.3 The runner's stricter validation posture survives on a narrower ground

Today the runner declines the writer eligibility it is granted, justified as: *"The runner is not a
repair tool. It **consumes** the `dependsOn` graph to compute the ready set, so a defective graph
corrupts its **input**, not merely its output."*

The graph half of that dies, but the posture is **more** justified than before, on the surviving
ground: the runner consumes **`status`** to compute the ready set, and the one writer-eligible defect
that remains — a `malformed-entry`, which explicitly includes an **out-of-enum `status`** — corrupts
exactly that input. A runner that guessed past an unreadable `status` could take an epic that is not
actually `pending`, or skip one that is. So the requirement's shape is preserved and only its cited
input changes from *the `dependsOn` graph* to *`status`*.

This also keeps the runner's posture aligned with `/ptp:backlog`'s suppression rule, which withholds
the ready set on any structural problem *"so that the view can never present a ready set that a backlog
runner would refuse to consume"*. Both sides move together.

### 5.4 The remaining-ready count collapses to one derivation

The terminal report's count needs two derivations today because `done` satisfies dependents' edges and
`blocked` does not:

- a **non-convergence halt** → last validated read's ready set, less the halted epic (no promotion,
  since `blocked` satisfies nothing);
- a **rounds-exhausted** exit → last validated read **plus the runner's own WRITE 2**, with the ready
  set recomputed over that snapshot, because that epic reached `done` and could have promoted a
  dependent.

With no edges, **processing an epic can never promote another**. Both cases reduce to the same rule:

> the last validated read's ready set, **less the epics processed since that read**.

**The subtrahend is *the epics processed since that read*, and which epics those are is decided by
where each terminal state exits.** Two readings must be ruled out.

It is **not** *the epics the whole invocation processed*: after a multi-round run that set is larger,
and its earlier members are already `done` in the last validated read and therefore already absent
from its ready set, so subtracting them again would double-count.

And it is **not** a bare *the epic just processed*, because that presupposes an epic was processed
after the read the count is taken from — true on three exits and false on the fourth:

| Terminal state | Exits… | Subtrahend |
|---|---|---|
| **halted** | at WRITE 2, after the epic ran | one epic |
| **rounds exhausted** | after the final epic's WRITE 2 | one epic |
| **file-defect halt** | at a **failed** re-read, so the last *validated* read is the previous iteration's | one epic |
| **under-supply** | at the **top** of an iteration, on the very read that found the ready set empty | **none** |

**Under-supply's subtrahend is empty on every under-supply exit**, not merely when the run-start ready
set was already empty. Under-supply *is* "a fresh validated read whose ready set is empty", so by
construction nothing has been processed since it — whether the loop iterated three times beforehand
or zero. A run that processes two epics under a cap of five and then finds nothing ready exits
under-supply with a subtrahend of **none**, and its count is that read's (empty) ready set unchanged.
Left as a bare "less the epic just processed" the rule would subtract an epic processed *before* the
read — double-counting against a read that already excludes it — and on the zero-iteration case would
be defined against something that does not exist, the same failure mode §5.2 deletes structural
starvation to avoid.

No recomputation over a synthesized snapshot. The **file-defect halt** case is unchanged (the count and
the `never-started` rows come from the last read that validated, explicitly marked stale), and the
stale-labelling obligation is unchanged everywhere — it never depended on edges.

The `never-started` bucket's definition drops its third cause: *"(rounds exhausted, halt, or an unmet
dependency)"* → *"(rounds exhausted or a halt)"*.

---

## 6. Legacy data: tolerated, ignored, preserved

`openspec/backlog.json` does not exist in this repository. But `/ptp:backlog-add` has shipped since
v0.2.14, so a published-plugin user may hold a file whose entries carry the three fields, populated.

**The mechanism is the existing unrecognized-key rule — no new machinery at all.** The three names
simply stop being recognized, and `ptp-backlog` already says exactly what happens to a key it does not
recognize: it *"survives a read-modify-write with its name and its complete value (nested structure
included) intact"*, is *"emitted after the recognized keys … ordered ascending lexicographically by key
name"*, and is *"never dropped"* and *"not a validation problem"*. That rule is unchanged by this
slice.

So a legacy file: keeps its dependency data — every key name and every complete value — through any
write; raises **no** problem; influences **nothing**.

**"Preserved" is the data, not the file's lexical form**, and this slice inherits that distinction
unchanged rather than overstating it. The same rule says so in as many words: because the document is
reserialized canonically, "original whitespace, indentation, and key placement are not retained", and
the byte-identity guarantee ranges over the recognized schema and the unknown keys' *placement*, not
over an unknown value's internal ordering. So the correct claim is **complete values intact**, never
"the file is byte-identical" — a file that has been written by a `0042_01`-era ptp will differ in
layout while carrying every dependency value it arrived with.

Two alternatives were rejected. **Reporting them** (as `malformed-entry`, or under a new deprecation
code) would invert the unknown-key rule for three names only, add a sixth code the slice exists to
avoid, and — worst — make an untouched pre-existing file report a defect, which under the runner's
strict posture would **STOP a run** on a file that is functionally fine. **Stripping them on the next
write** contradicts the rule's whole reason for existing (silently dropping a key is unrecoverable, and
this file is not assumed to be under version control) and destroys user data to tidy a schema.

**One thing must be said out loud, because silence would be a trap.** The fields are ignored
**including for readiness**. A user upgrading mid-plan whose backlog carries a real edge chain will
find every `pending` entry ready at once, in id order — so a `rounds:5` run could process five epics in
id order rather than dependency order. That is a **behavior change**, and the README version-history
row states it plainly rather than burying it.

## 7. Why `version` stays `1`

The version gate's contract is asymmetric by design: a file whose `version` is **greater** than
supported refuses in **both** directions, because *"a tolerant read followed by a canonical write would
discard every field the newer version added"*. It exists to stop an **old** ptp mangling a **new**
file.

Bumping to `2` here would fire that gate against every older ptp — bricking it against a file it could
still read perfectly well, since this change **narrows** the schema rather than widening it. Nothing a
`0042_01`-era writer emits is unintelligible to a `0036`-era reader; the tolerant read supplies empty
values for the three now-absent fields, and its ready set would simply see empty `dependsOn` arrays and
treat every `pending` entry as ready — which is exactly the new behavior anyway.

The unknown-key rule handles the other direction (new ptp, old file) without a version at all. So the
gate is the wrong instrument, and `version` stays `1`.

---

## 8. Counts to sweep

Every count this slice changes, and every place that states it. `tasks.md` has a dedicated sweep task.

| Count | Old → New | Stated in |
|---|---|---|
| entry fields | 13 → **10** | `ptp-backlog` schema table + prose; `backlog` spec |
| problem codes | 9 → **5** | `ptp-backlog` validation section + frontmatter; `backlog` spec; README 0.2.13 row (**history — not edited**) |
| writer-eligible structural defects | 5 → **1** | `ptp-backlog` ×2; `backlog-add.md`; `backlog-edit.md`; `ptp-backlog-continue`; `backlog` spec ×3; `backlog-run` spec ×1 |
| transition-table rows | 8 → **8** (unchanged) | — |
| guards | 4 → **3** | `ptp-backlog` frontmatter + section headings; `backlog` spec |
| guard **labels** — the resume row's number | `guard 4` → **`guard 3`** | `ptp-backlog` ×4; `ptp-backlog-continue` ×3; `backlog-edit.md` (with "guards 1–3" → "guards 1–2"); `backlog-continue.md` ×2; README catalog entry ×1; README 0.2.17 row (**history — not edited**). Carries no deleted token, so it needs its own sweep — see §3.4 |
| `/ptp:backlog-edit` steps | 8 → **7** | `backlog-edit.md`; `backlog` spec |
| `/ptp:backlog-edit` mutation classes | 4 → **3** | `backlog-edit.md`; `backlog` spec |
| loop-terminal states | 6 → **4** | `ptp-backlog-run` skill ×3; `backlog-run` spec ×3; README 0.2.15 row (**history — not edited**) |
| detection refusal grounds | 5 → **0** | deleted with the contract |

**Every count above also appears in `README.md`'s Skills table** — the `ptp-backlog` row restates the
frontmatter `description` almost verbatim (nine-code vocabulary, the detection contract, eight rows
with four guards), the `ptp-backlog-run` row says "the six loop-terminal states", and the
`ptp-backlog-continue` row says "guard 4". Those rows use **hyphenated** forms ("nine-code",
"six loop-terminal") that a sweep for "nine codes" would not match, which is why `tasks.md` 8.1's
grep is case-insensitive, hyphen-tolerant, and includes `README.md`.

README **version-history rows for 0.2.13–0.2.15 are not edited** (nor is the 0.2.17 row, which states
"guard 4"): they record what those versions shipped, and rewriting history to match the present would
be false. The new row records the removal.

---

## 9. Apply order

1. `skills/ptp-backlog/SKILL.md` — the owner. Everything else is reconciled against it.
2. `commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog.md`.
3. `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`.
4. `README.md` + manifests.
5. Count sweep, then the grep verification.

The owner goes first for one reason: six files cite it by name, and reconciling a citation against a
half-edited contract is how a stale cross-reference survives a whole slice.
