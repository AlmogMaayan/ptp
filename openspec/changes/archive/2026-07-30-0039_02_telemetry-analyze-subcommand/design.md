# Design — 0039_02_telemetry-analyze-subcommand

`proposal.md > Design` is the summary. This is the substance: component interactions, the exact
placement of every edit, the non-obvious wiring, and the tradeoffs that produced each rule.

---

## 1. The component picture

```
user types  /ptp:telemetry analyze
   │
   ▼
commands/telemetry.md            ← thin front door. Step 1 enumerates the accepted
   │  (dispatch only)               subcommands; Step 3 states analyze's argument is
   │                                NOT a selector; hard rules state posture + collision.
   ▼
skills/ptp-telemetry/SKILL.md    ← normative. The analyze section (0039_01) owns the
   │  (methodology + posture)       methodology; THIS slice appends "Dispatch and selector
   │                                posture" + two `## Hard rules` bullets.
   ▼
scripts/ptp-telemetry-analyze.js ← 0039_01. Not touched here.
   node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root>
   │
   ▼
<telemetry.root>/**/raw/*.ndjson  (read)      →  rendered breakdown printed to the session
<telemetry.root>/**/spans.csv     (fallback)     no file created, none modified, none deleted
```

Two things this diagram deliberately does **not** show, because they do not exist:

- **no arrow into `skills/ptp-change-selector/SKILL.md`** — `analyze` resolves nothing there;
- **no arrow out to the filesystem** — no `analyze.md`, no pruning, no lockfile, no store creation.

---

## 2. Why a subcommand and not a `report` mode — the three divergences, in the skill's own terms

This is the load-bearing decision, so it is recorded against the text it derives from rather than
asserted.

### 2.1 Inputs — `raw/` versus the derived files

`skills/ptp-telemetry/SKILL.md` §10.5 defines the raw entry's `record` as the 26 projected fields
**plus exactly three** raw-only fields, of which one is `bash_command` (`{ text, truncated }`, the
`Bash` command normalized and truncated to 512 characters). The section calls those extra fields
*"the derivation inputs the CSV has no column for"* and states that *"the CSV stays exactly the 26
documented columns"* — so `bash_command` **has no `spans.csv` column at all**.

`analyze`'s bash-by-command table is therefore only computable from `raw/`.

§17.4 states the opposite constraint for `report`, and states it as a rule with a reason:

> The report reads **`spans.csv` and `runs.ndjson`, and never `raw/`.** … pruning (§21) bounds
> `raw/` immediately, while `spans.csv` only catches up at the next `export` … A report that mixed
> them would report a **different past depending on when it ran**.

A mode of `report` that read `raw/` would not be a mode; it would be a repeal of §17.4. And §17.4 is
not incidental — §21.3 leans on it to guarantee that "a prune **cannot change the numbers the same
command just printed**". Relaxing §17.4 would silently invalidate that guarantee too.

### 2.2 Blast radius — deletes-nothing versus prunes-by-default

§20.1 and §21 make a **default** `report` delete aged files under the reported epic's `raw/`,
irreversibly, which is why §20.1 forbids ever describing `report` as read-only — *"not qualified:
'read-only (except pruning)' is worse than useless, because readers keep the adjective and drop the
parenthesis."*

`analyze` deletes nothing at all. Folding it into `report` would mean one command carrying two
postures, and the safe one would inherit the dangerous one's warning label — the exact failure mode
§20.1 was written to prevent, arrived at from the other direction.

Note the asymmetry that makes this more than a wording preference: §21's pruning is **`report`-only**
by rule (*"Nothing at all outside `report`"*). A seventh subcommand does not become a second deletion
site; a seventh **mode** of `report` would sit inside the one command that is a deletion site, and
every future reader would have to re-derive which invocations prune.

### 2.3 Scope — store-wide-including-`_unattributed` versus per-epic-excluding-it

`report`'s store path is `<telemetry.root>/<epic>/`, keyed on the resolved epic (§16.1), and §17.4
bars `_unattributed` records from every body figure:

> No record from it may enter aggregate work time, elapsed wall time, `concurrency_factor`, a
> breakdown, or a top-N list.

`analyze` is store-wide over the raw store and **includes** `_unattributed`.

This is measured rather than hypothesised. The repo's store, **as measured at planning time**, is
(the row count grows with every ptp run and is therefore a snapshot; the *shape* — one unattributed
directory and no epic directory — is what the argument rests on):

| Path | State |
|---|---|
| `openspec/telemetry/_unattributed/spans.csv` | 1,899 lines — 1 header + **1,898 rows** |
| `openspec/telemetry/_unattributed/raw/20260729.ndjson` | present |
| `openspec/telemetry/<epic>/` | **does not exist — no epic directory at all** |

Every row carries empty `epic`, `change_id`, `command`, `phase`, `agent_role`, `agent_label`, `cli`,
and `run_id`, and `unattributed:no-containing-window` in `notes`. An epic-scoped analysis of that
store returns nothing — six empty tables over 1,898 rows of real work.

**Why including `_unattributed` here does not contradict §17.4.** §17.4's exclusion exists because
folding unattributed records into *an epic's* report would "both invent an attribution and count the
same rows into **every** epic's report at once". `analyze` produces **one store-wide answer**, so
there is no epic to invent an attribution for and no second report to double-count into. The
exclusion's premise simply does not obtain. The design states this explicitly in the same sentence
that says §17.4 is unchanged, so a reader cannot take the inclusion as licence to relax `report`.

### 2.4 The fourth, softer objection — argument parsing

§16.2 makes `write` a reserved token **at the `report` level**, stripped before the selector, and
justifies the reservation by the property it protects: *"the selector never receives a token it does
not define"*. A mode token would be a second reservation on the same argument string, and §16.2
already documents the cost of the first (a legacy change folder literally named `write` cannot be
selected by its bare id). Adding a second reservation to avoid adding a subcommand trades a cheap,
visible surface for a subtle parsing rule — the wrong direction for a command whose parsing rules are
already the most intricate part of the front door.

---

## 3. Sharing without a shared core

The natural instinct is "extract the common logic". It is not available, and the reason is worth
recording because it will be re-proposed:

**`report` has no executable implementation.** §§16–21 are *model-executed prose* — the model reads
the methodology and performs it. The only executable artifact in this layer is
`scripts/ptp-otel-sink.js`, which the skill's own hard rules describe as carrying "the **one**
executable implementation" of the record shape and mapping tables; it implements the receiver,
`export`, `setup`, and the lifecycle. It implements **no reporting**. There is no `report()` for
`analyze` to call, and inventing one would mean re-implementing §§16–21 as code — an enormous,
out-of-scope change that this slice would be a strange trigger for.

So the sharing is at the **invariant** level, and the mechanism is **citation**:

| Inherited invariant | Where it is defined | How `analyze` gets it |
|---|---|---|
| Never conflate work time with elapsed time | §17.1, §17.2 | cited |
| `wall − Σllm − Σtool` is **BANNED** | §17.0 | cited |
| Data-quality footer is mandatory, never suppressed | §19 | cited |

**Restating any of the three is forbidden**, for the same reason the skill forbids restating the
record shape: two copies drift, and the drifted copy is discovered by producing a wrong number. A
correction to §17.0 must correct `analyze` with no second edit.

**Where the "restate none" line falls, precisely** — because the obvious reading would fail its own
text. Naming the banned expression `wall − Σllm − Σtool` is **permitted**: it is the invariant's
*identifier*, and §17.0 puts that identifier in its own heading — *"BANNED INVARIANT — no field is
ever `wall − llm − tool`"*, the same expression in its un-sigma'd spelling; the sigma form appears in
the section's opening sentence — so a citation that omits the expression would not identify what it
cites. What is forbidden is
reproducing the **content**: §17.1's and §17.2's computation formulas and their span-kind
groupings, §17.0's three-bullet non-disjointness argument, §19's footer item list, and any table
from §§17–19. The test is: does removing §17.0/§17.1/§17.2/§19 leave the analyze section still
telling a reader *how* to compute or *what* to print? If yes, it restated; if it leaves only a
dangling pointer, it cited.

The engine (`0039_01`) is what *implements* the footer and the arithmetic rules; this slice's
contribution is stating that the invariants are **inherited by reference** and that the inheritance
is the sharing mechanism — so nobody later "helpfully" copies §19's item list into the analyze
section.

---

## 4. Selector posture — the rule and the property it protects

**The rule, in four parts:**

1. **No selector grammar of any kind** — no `epic:`, no `story:`, no bare change id, no new prefix,
   no new reserved token. `analyze` adds nothing to any grammar and reserves nothing.
2. **Store-wide over the raw store, `_unattributed` included.**
3. **Optionally narrowed by day or session through explicit non-selector flags** — the engine's own
   flags. This slice **defines no flag**; whether they exist and how they are spelled is `0039_01`'s.
   What this slice fixes is their **kind**: they narrow by *when the work happened*, never by *which
   change it belonged to*.
4. **Explicitly NOT delegated to `ptp-change-selector`.** Nothing from an `analyze` invocation
   reaches that skill.

**The property:** `report` remains the one and only `/ptp:telemetry` subcommand that resolves a
change selector. That sentence already exists twice in the repo — in `commands/telemetry.md`'s hard
rules (*"The **one** subcommand that resolves a change selector is `report`"*) and in
`skills/ptp-change-selector/SKILL.md` §Role B (*"The other `/ptp:telemetry` subcommands take no
selector — `export` is global by definition."*).

**Consequences for the two files, which differ:**

- `skills/ptp-change-selector/SKILL.md` §Role B stays **true and unedited**. Its sentence is
  quantified over "the other subcommands", so a seventh non-selector subcommand is already covered.
  Not editing it is the *outcome* of the design, and the design says so explicitly — otherwise a
  reviewer reads the untouched file as an oversight.
- `commands/telemetry.md`'s hard rule **enumerates** the no-selector subcommands (`status`, `setup`,
  `start`, `stop`, `export`) and therefore **must** be corrected to include `analyze`. This is not a
  new exemption; it is keeping an existing rule true. Missing it would leave the command file
  asserting a false enumeration — the kind of quiet inconsistency that a later reader resolves by
  guessing.

**Why day/session narrowing is not selector grammar.** A change selector answers *which change*. Day
and session answer *when*. The store is keyed on epic; a day is not. Routing a `--day` value through
`ptp-change-selector` would ask it to resolve a value it has no rule for, and the shared skill would
either fail or — worse — resolve `20260729` as something. Keeping the two vocabularies apart is what
makes "adds no grammar" literally true rather than approximately true, the same standard §16.2 sets
for `write`.

**Undefined arguments.** An argument that is not one of the engine's explicit non-selector flags is
reported as **unsupported, without writing anything** — reusing the fall-through Step 1 already
defines for an unknown subcommand. Two rejected alternatives: silently ignoring it (a user who typed
`analyze epic:0032` would read a store-wide answer as an epic answer — a wrong number delivered
confidently, which is the failure this whole layer exists to close), and resolving it as a selector
(which would create the grammar the posture forbids).

---

## 5. Write posture — the exact wording, and why it is exact

| Subcommand | Posture, verbatim | Read-only? |
|---|---|---|
| `status` | **read-only** — deletes nothing (§8) | yes |
| `report` | **creates no file, modifies no existing file, and deletes only aged raw files** (§20.1) | **never**, not even qualified |
| `analyze` | **creates no file, modifies no existing file, and deletes nothing** | yes |

`analyze` reuses `report`'s first two clauses **verbatim** and diverges on exactly the third. That is
deliberate: a reader comparing the two sentences sees the difference in the one clause that carries
it, with no other variation to distract. §20.1 already establishes this pattern — it notes that
`status` and `report` "are deliberately worded differently because they genuinely differ" — so
`analyze` extends an existing convention rather than inventing one.

Three failure modes the exact wording prevents:

- shortening `analyze`'s posture to "read-only" **only** in prose that also discusses `report` — a
  reader may carry the adjective across; naming all three postures in one table blocks that;
- copying `report`'s third clause onto `analyze`, implying `analyze` prunes;
- writing `analyze` as "read-only (like `report`)", which is doubly wrong.

`analyze` triggers **no retention pass**. §21's *"Nothing at all outside `report`"* is unchanged, and
the appended hard-rules bullet restates the scope rather than the mechanism.

---

## 6. The `write` / `analyze.md` deferral

`report write` writes `<telemetry.root>/<epic>/report.md` — **keyed on the resolved epic** (§20.2).
§20.2 already handles the case where no epic resolves: a legacy id *"leaves no path to construct"*,
so `report write <legacy-id>` writes nothing and says so, and *"no directory is invented for it:
creating some fallback path would put a report where no store exists and where nothing would ever
look for it."*

`analyze` resolves **no** epic, ever. So §20.2's no-epic case is `analyze`'s *only* case, and its
stated reasoning applies in full: every candidate path (`<telemetry.root>/analyze.md`, a file under
`_unattributed/`, a per-day file) is an invention, and §20.2 has already recorded why inventing one
is wrong.

Therefore: **no `write` keyword, no `analyze.md`, deferred with the reason stated.** When someone
does want a written breakdown, the open question is *where* — and that decision has a place to be
made rather than being pre-empted by whichever path an implementer picked first.

---

## 7. Where each edit goes, and why there

| Edit | File | Why there |
|---|---|---|
| `analyze` clause in `description`; `analyze` in `argument-hint` | `commands/telemetry.md` frontmatter | Discovery surface — what a user sees before reading the body |
| "exactly six" → "exactly seven"; new table row | `commands/telemetry.md` body | The command file's own count of its subcommands |
| `analyze` in the Step-1 enumeration | `commands/telemetry.md` Step 1 | **The one functional edit.** Without it the subcommand is refused |
| New Step 3 (argument is not a selector) | `commands/telemetry.md` Steps | Sits beside the existing Step 2, which does the analogous job for `report` |
| `analyze` added to the STOP step's terminal-state list | `commands/telemetry.md` Steps | The step enumerates each subcommand's terminal state |
| Correction: `analyze` added to the no-selector enumeration | `commands/telemetry.md` hard rules | Keeps an existing rule true |
| Three new hard rules (posture, selector posture, collision) | `commands/telemetry.md` hard rules | The command file's imperative summary of skill-owned rules |
| *Dispatch and selector posture* subsection | `skills/ptp-telemetry/SKILL.md`, appended to the analyze section | The skill is normative; the command must not restate methodology |
| Two `## Hard rules` bullets | `skills/ptp-telemetry/SKILL.md` end | Where every other cross-cutting telemetry rule lives |
| Catalog line, bullet, `#### /ptp:telemetry analyze` subsection, version history | `README.md` | The docs surface `plugin-docs` governs |
| Version lockstep | `.claude-plugin/*.json` | Established per-slice convention |

---

## 8. Ordering, concurrency, and reference hygiene

- **This slice applies after `0039_01`.** Both edit `skills/ptp-telemetry/SKILL.md`; sequential
  application means no concurrent edit. Task 1 is a hard gate: if
  `scripts/ptp-telemetry-analyze.js` is absent, stop — every reference written here would dangle.
- **All skill edits are additive and append-only**: one subsection appended inside an existing
  section, two bullets appended to an existing list. **No existing section is renumbered**, so no
  cross-reference anywhere in the repo breaks.
- **The appended subsection carries a number, because every `###` in that file does.** All ~60 `###`
  subsections in `skills/ptp-telemetry/SKILL.md` are numbered `### <N>.<k> <title>` without a single
  exception, so a bare `### Dispatch and selector posture` would be the file's only unnumbered
  subsection. The heading therefore follows the numbering convention of the analyze section's own
  subsections, taking the next free `<N>.<k>` under that section, where `<N>` is **read at apply
  time** from the section Task 1 located. This is not a violation of the reference-by-title rule
  below: that rule forbids *this slice's planning text* from hardcoding `0039_01`'s number and
  forbids prose cross-references from naming it — a heading's own local numbering is resolved by the
  implementer against the file in front of them, not predicted here. Every cross-reference to the
  section, including the ones inside this subsection, still names it by title.
- **`0039_01`'s section is referenced by title, never by number.** The Codex layer is already §22, so
  whatever number `0039_01` gives its analyze section is not knowable from here — and it does not
  matter here, because **no reference this slice writes depends on it**. Every number this slice
  writes (§8, §10.5, §16.2, §17.0–§17.4, §19, §20.1, §20.2, §21) points into §§8–21, and **this
  slice renumbers nothing**: its edits are one appended subsection and two appended bullets. If a
  renumbering of any existing section ever happened it would be `0039_01`'s act and `0039_01`'s
  problem to reconcile, not a licence for this slice — which is why the bullet above states the
  append-only rule as an absolute rather than a preference.
- **The skill's frontmatter `description` is not edited by this slice.** Announcing the analyze layer
  in that string belongs to `0039_01`, which owns the layer. Two slices editing one string collide
  for no gain.

---

## 9. Capability routing and the name collision

`openspec/specs/analyze/spec.md` exists and holds three requirements — *Analysis doc is written into
the appropriate change folder*, *Hard rules permit a doc-only change-folder write and §4 allocation*,
*Analyze is a sanctioned limited producer in `ptp-change-selector`*. All three spec `/ptp:analyze`,
the read-only investigation command. None of them has anything to do with telemetry.

So:

- every delta in this slice lands in **`telemetry`** (plus one in `plugin-docs` for the README
  surface that capability governs);
- `openspec/specs/analyze/spec.md` is **not** edited;
- the collision is **stated** — in `commands/telemetry.md`, in the skill subsection, and in the
  README — so a future reader, and a future change author choosing a capability, is told the two are
  unrelated rather than inferring a link from the shared word.

The two are distinguishable on every axis that matters:

| | `/ptp:analyze` | `/ptp:telemetry analyze` |
|---|---|---|
| Front door | its own command | a `/ptp:telemetry` subcommand |
| Input | the codebase / a question | the telemetry raw store |
| Output | an analysis doc written into a change folder | a rendered breakdown printed to the session |
| Writes | yes, one doc | **nothing** |
| Capability | `analyze` | `telemetry` |

---

## 10. Tradeoffs accepted

- **Seven subcommands is more surface than six.** Accepted: the alternative concentrates two
  incompatible postures in one command, and the surface cost is one table row.
- **The name collides with `/ptp:analyze`.** Accepted with a stated mitigation rather than a rename:
  the user asked for this word, the argument position disambiguates, and a rename would trade a
  documentation note for a vocabulary the user did not ask for.
- **The rationale is verbose for a prose-only change.** Accepted: the divergences are precisely what
  a future reader will try to collapse, and a collapse would break §17.4 silently. Recording the
  three reasons is what makes the collapse an argument rather than a refactor.
- **Two `0039` slices touch one 2,759-line skill file.** Accepted, with sequential application,
  append-only edits, and title-based references as the mitigation.
