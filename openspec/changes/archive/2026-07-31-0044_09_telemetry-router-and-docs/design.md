# Design — 0044_09_telemetry-router-and-docs

`proposal.md > Design` is the summary. This is the substance: the exact target shape of the two
rewritten files, the resolution rule for every section number, the five-class disposition model the
sweep runs, and the ordering constraints that make the pass safe.

---

## 1. Component map after this slice

```
commands/telemetry.md                  ROUTER      pointer table + dispatch (thin)
commands/telemetry-<name>.md      ×7   LEAF DOOR   one per subcommand      [0044_02..08]
skills/ptp-telemetry-<name>/      ×7   LEAF SKILL  subcommand methodology  [0044_02..08]
skills/ptp-telemetry/SKILL.md          SUBSTRATE   §0 map + registry, config, store, ledger,
                                                   spans, join, receiver, preamble, Codex layer,
                                                   plus the leaf slices' numbered stubs  [0044_01]
```

Dependency direction is strictly one way: **router → leaf skill → substrate**. No leaf references
another leaf. The substrate's references to leaves are all **non-normative navigation** and never
contract dependencies: the retired-section map, the per-stub pointer lines, and the six registered
substrate→leaf back-references `0044_01` audited and licensed under LR-5. Where a substrate rule
genuinely *depended* on a leaf statement, `0044_01` promoted the target to substrate instead — which
is why §12.1 and §13.2 are substrate today, and why nothing in this slice may repoint a citation to
either of them at a leaf.

### 1.1 The two-doors-one-skill invariant

```
/ptp:telemetry status  ──┐
                         ├──► Skill: ptp-telemetry-status ──► Skill: ptp-telemetry
/ptp:telemetry-status  ──┘
```

A slash command cannot invoke another slash command, so the router cannot "forward". It invokes the
leaf **skill** — the same object the leaf command invokes. Therefore the two doors cannot diverge:
there is one implementation, and neither door holds behavior of its own. This sentence belongs *in*
`commands/telemetry.md`, because it is the reason the router is allowed to be as thin as it is.

---

## 2. Target shape of `commands/telemetry.md`

Roughly 40–50 lines, in this order:

1. **Frontmatter.** `description:` becomes router language — "Thin router onto the seven
   `/ptp:telemetry-*` leaf commands; each subcommand's methodology lives in its own leaf skill, and
   the shared store/ledger/span contract lives in `ptp-telemetry`." `argument-hint:` keeps the seven
   subcommand names and drops the per-subcommand parenthetical (`analyze takes no selector; export
   takes no flag`) — those are leaf facts. **This is a spec change, not just an edit:** the live
   requirement *A seventh /ptp:telemetry subcommand named analyze exposes the analysis engine*
   currently requires the `export` parenthetical to be "preserved **verbatim**", so the delta carries
   a `## MODIFIED Requirements` entry amending it (see `specs/telemetry/spec.md`). The same entry
   replaces that requirement's "**Step-1 enumeration**" pin with the pointer table, which is what
   step 1 reads after item 4 below.
2. **One paragraph** stating what the command is: a dispatcher with no behavior of its own, and the
   two-doors-one-skill invariant.
3. **The pointer table** — the file's centre of gravity. Four columns:

   | Subcommand | Leaf command | Leaf skill | One line of what it does |

   Seven rows, plus a final row (or a following sentence) naming `ptp-telemetry` as the substrate
   every leaf delegates the store, ledger, span, receiver, preamble, and Codex contract to.

   **The fourth column is a signpost, not a carry-over.** Today's table (rows 9–17) is not
   methodology-free — its cells assert `report` "deletes only aged raw files", `analyze` "**Takes no
   selector**", `export` is "**Global**: no flag, no argument, no selector", `setup` is
   "**confirm-first**", `status` runs "four read-only checks". Lifting those cells verbatim would
   reinstate at the door exactly the per-subcommand methodology item 5 deletes, and would make
   `tasks.md` 2.8's zero-hit grep fail by construction. So each of the seven cells is rewritten to
   **one short phrase naming what the subcommand is for and nothing about how it behaves** — e.g.
   `status` → "reports the resolved config and the store's state"; `report` → "renders the timing
   analysis for a scope"; `analyze` → "renders the LLM-vs-tools work breakdown"; `setup` → "the
   one-time Claude Code telemetry opt-in"; `start` / `stop` → "brings the OTLP receiver up / takes it
   down"; `export` → "re-derives every `spans.csv` from the raw store". No posture word (read-only,
   confirm-first, global, no selector, creates/deletes anything) appears in the column; every one of
   those is a leaf fact. The **move** in this slice is of the *rules*, to the leaves — the table is a
   deliberate rewrite.
4. **`## Steps`** — three steps, down from four:
   - Step 1: **select**, do not invoke. Read the subcommand from `$ARGUMENTS`; omitted ⇒ `status`;
     look it up in the pointer table to get its leaf skill; any other token ⇒ report unsupported,
     **write nothing**, and stop before step 2.
   - Step 2: **invoke** the selected leaf skill via the Skill tool, passing the remainder of
     `$ARGUMENTS` through **verbatim** — unparsed, unreordered, unexpanded. Selection and invocation
     are split across the two steps deliberately: a Skill invocation is a single call, not a
     resumable handshake, so a step 1 that already invoked would have to call the leaf before the
     argument remainder was in hand — which is exactly the verbatim-pass-through guarantee the
     proposal, the spec delta, and `tasks.md` 2.6 all assert. (Together these replace today's steps 2
     and 3, which encode `report`'s `write`-strip and `analyze`'s not-a-selector rule; both are leaf
     facts now.)
   - Step 3: **STOP** on the leaf's reported result, relaying it unaltered.
5. **`## Hard rules`** — five bullets at most, all front-door properties:
   - No branch guard, no `openspec validate`, no git write. (`/ptp:telemetry` is exempt exactly as
     `/ptp:status` and `/ptp:version` are.)
   - No `ptp-run-at-model`, therefore **no auto-start preamble** — the reason a status check cannot
     start a process.
   - The router owns no behavior and restates no methodology; every subcommand rule lives in its leaf
     and every store/record rule lives in `ptp-telemetry`.
   - An unsupported subcommand is reported and writes nothing.
   - One signpost: `/ptp:telemetry analyze` is **not** `/ptp:analyze`; the full statement lives in
     `ptp-telemetry-analyze`. (Kept at the door because mis-routing happens at the door.)

Everything else in today's `## Hard rules` block leaves.

### 2.1 The homelessness check — the rule that makes the deletion safe

For each rule being removed, the implementer performs a **locate-then-delete**, never a
delete-then-hope:

| Rule (today's `commands/telemetry.md`) | Expected home |
|---|---|
| `export` takes no flag/argument; global; rejects `--rebuild`/`<selector>` | `skills/ptp-telemetry-export/SKILL.md` |
| `export` refuses while a receiver is live, naming `/ptp:telemetry stop` | `skills/ptp-telemetry-export/SKILL.md` |
| `report` creates no file / modifies none / deletes only aged raw files; never "read-only" | `skills/ptp-telemetry-report/SKILL.md` |
| `report`'s `write` keyword and its strip-before-selector rule | `skills/ptp-telemetry-report/SKILL.md` |
| `report` adds no selector grammar; prunes nothing outside the reported epic's `raw/` | `skills/ptp-telemetry-report/SKILL.md` |
| `report` never conflates work with elapsed time; footer mandatory | `skills/ptp-telemetry-report/SKILL.md` |
| `analyze` creates nothing / modifies nothing / deletes nothing | `skills/ptp-telemetry-analyze/SKILL.md` |
| `analyze` takes no selector; store-wide over `raw/`; never delegated to `ptp-change-selector` | `skills/ptp-telemetry-analyze/SKILL.md` |
| The `/ptp:telemetry analyze` vs `/ptp:analyze` collision, in full | `skills/ptp-telemetry-analyze/SKILL.md` |
| `status` and `export` never start or stop the receiver | `ptp-telemetry-status` + `ptp-telemetry-export` |
| `setup` writes only on explicit confirmation; renders the diff first | `skills/ptp-telemetry-setup/SKILL.md` |
| `setup`'s no-user-global-config and no-metrics-exporter rules | `skills/ptp-telemetry-setup/SKILL.md` |
| `setup`'s separately-consented Codex step | `skills/ptp-telemetry/SKILL.md` §22.3 — **not** the setup leaf. `0044_03` reversed direction here: §22 is `class=substrate` in full and §22.3 is *not* carved up, "procedure included"; the setup leaf reaches it by the `[codex-consent-record]` anchor and holds no copy. So a 2.1 miss in the setup leaf is the **expected** result, and task 2.2 must **not** copy the rule there — it is discharged by confirming §22.3 still states it |
| `status`'s four read-only Codex preflight checks; "configured; delivery not verified" | `skills/ptp-telemetry-status/SKILL.md` |
| Codex telemetry adds no ptp gate (`codex.mode` is the only authority) | `skills/ptp-telemetry/SKILL.md` §22 (and `ptp-codex-mode`) |
| `status` never creates the store and never infers the mode from it | `skills/ptp-telemetry-status/SKILL.md` |
| `setup` reads git only to refuse when `.claude/settings.local.json` is already tracked (a clause inside the *kept* no-branch-guard bullet, which the rewritten bullet drops) | `skills/ptp-telemetry-setup/SKILL.md` |
| `report` is the one selector-resolving subcommand; `status`/`analyze`/`setup`/`start`/`stop`/`export` take no selector at all (same bullet, same drop) | `skills/ptp-telemetry-report/SKILL.md` (the positive half) + `skills/ptp-telemetry-analyze/SKILL.md` (the negative half) |

Eighteen rows: the two selector/git clauses near the end are buried inside a bullet the router
**keeps**, so they are the ones most easily lost, and the `setup` Codex step is split out from the
other `setup` rules because its home is the substrate rather than a leaf. The `argument-hint`
parentheticals dropped by task 2.3 (`analyze` takes no selector; `export` takes no flag) are the same
rules as the `analyze`-no-selector and `export`-no-flag rows and need no extra row — but they are
dropped only once those rows have hit.

A rule found missing is **added to the named leaf**, verbatim from the router. That is the single
permitted edit to a leaf skill in this slice; anything larger is a defect in the leaf's own slice and
is reported rather than fixed here. **Two rows are exempt from the add-on-miss action** because their
named home is the substrate, not a leaf: the `setup` Codex step (§22.3) and "Codex telemetry adds no
ptp gate" (§22 + `ptp-codex-mode`). For those, a miss is discharged by confirming the substrate still
states the rule — never by copying it into a leaf, which would manufacture exactly the duplication
`0044_03` refused.

---

## 3. Target shape of `skills/ptp-telemetry/SKILL.md`

### 3.0 What `0044_01` already put in this file, and what it handed to this slice

`0044_01` is the substrate slice, and everything below is downstream of it. Three of its outputs
constrain this section and must not be undone here:

- **`## 0. The substrate map and the leaf reference contract`**, inserted between `## Purpose` and
  §1, holding the classification rule, the anchor syntax, the 60-row **anchor registry**, the
  frozen-numbering rule, and the five-rule leaf reference contract (LR-1…LR-5). It survives this
  slice with exactly two kinds of change: a registry row's *owner column* refreshed to reflect a
  landed extraction, and **two rows added** — for `## Purpose` and `## Hard rules`, which this slice
  anchors as part of the hand-off below. The registry's target size is therefore **62 rows**, and
  `0044_01`'s bijection invariant (every sentinel id appears exactly once in the registry and vice
  versa) must still hold over all 62. No row is ever removed: a stub keeps its heading, so it keeps
  its anchor.
  The retired-section map added by §3.2 lives **after `## 0`**, not before it, and is navigation over
  section *numbers*; the registry remains the authority over anchor *ids*. Two indexes, two keys, no
  rivalry.
- **60 anchor sentinels** of the form
  `<!-- ptp-telemetry:anchor id=<kebab-id> class=substrate|leaf [owner=<subcommand>] -->`, and the
  **begin-only, innermost-governs region rule**: a sentinel's region runs to the next sentinel at the
  same or shallower heading depth, so a `class=leaf` `##` can contain a `class=substrate` `###` and
  the `###` governs. Every sentinel this slice touches is a class or owner flip, never a deletion.
- **Two explicit hand-offs to this slice.** `0044_01` §2 and §3.1 state that `## Purpose` and
  `## Hard rules` sit outside the anchor partition and are "re-partitioned by `0044_09`", with §2's
  named `## Hard rules` terminator existing only to keep the last *leaf* region from swallowing the
  file's normative tail. This slice discharges both: it anchors and classifies the two bracketing
  sections as substrate, and retires the terminator clause once no leaf region precedes the tail.

### 3.1 The section-fate table — the resolution rule, stated once

**Fate vocabulary.** Three values, not two. **stays** = full substrate content, no stub.
**redirect stub** = the leaf's body left; its heading, number, and sentinel stay, with one pointer
line naming the new skill (`0044_01` §5). **retained-substrate stub** = the leaf's body left, but the
section still holds live substrate subsections verbatim beneath the retained heading, its sentinel
flipped to `class=substrate`, plus one pointer line (`0044_01` LR-5). Confusing the last two is the
single most damaging error available in this slice, so each row names its shape.

| Section | Fate | Reason |
|---|---|---|
| §0 substrate map + anchor registry + leaf reference contract | **stays** | `0044_01`'s output; the file's own contract. Owner columns are refreshed, nothing is removed |
| §1 config resolution, §2 store layout, §3 ledger record, §4 append protocol, §5 gate ordering, §6 write points, §7 CSV dual-write | **stays** | The attribution spine; consumed by every write point, owned by no subcommand |
| §8 `status` methodology | **redirect stub** → `ptp-telemetry-status` | Subcommand methodology (`0044_02`) |
| §9 receiver, §10 span record + mapping tables, §11 ledger join | **stays** | The store's own machinery |
| §12 `export` | **retained-substrate stub** → `ptp-telemetry-export`, **holding §12.1 (`raw-store-immutability`)** | `0044_01` promoted §12.1 to substrate because §9.6 depends on it normatively; `0044_06` retains §12's heading around it plus a §12.2–§12.6 provenance map. §12.1's text is present here unless `0044_06`'s per-clause fallback proved all four clauses already stated elsewhere in the substrate — read the shipped file, do not assume |
| §13 `setup` | **retained-substrate stub** → `ptp-telemetry-setup`, **holding §13.2 (`telemetry-env-keys`)** | `0044_01` promoted §13.2 to substrate (§10.4 and §15.2 gate on those keys); `0044_03` confirms only §13.1/§13.3/§13.4/§13.5 leave |
| §14 sink lifecycle | **stays**, with a **redirect stub at §14.1 and §14.5** and **mixed subsections at §14.2 and §14.8** | The lockfile/identity/state contract is substrate (`0044_01`); `0044_04`/`0044_05` move only the `start`/`stop` *action* prose. `0044_02` additionally leaves a stub at §14.6. See the mixed-subsection note below — §14.2 and §14.8 are neither shape |
| §15 auto-start preamble | **stays** | Invoked by `ptp-run-at-model` on every main run, never by a subcommand; `/ptp:telemetry` explicitly does not run it |
| §16, §18, §20, §21 | **redirect stub** → `ptp-telemetry-report` | Subcommand methodology (`0044_08`) |
| §17 headline numbers | **retained-substrate stub** → `ptp-telemetry-report`, **holding §17.0–§17.2** | `0044_01` classifies the banned `wall − Σllm − Σtool` subtraction and the two never-conflated figures as cross-subcommand substrate that `analyze` inherits; only §17.3–§17.7 leave |
| §19 footer obligation | **stays** (its preamble) with a **redirect stub at §19.1–§19.5** | `0044_01`: §19's footer obligation is cross-subcommand substrate; the item list is `report`'s |
| §22 Codex ingestion layer | **stays**, with a **redirect stub at §22.6** | Cited five times by `ptp-codex-mode` for the invocation rendering, consent-record shape, and degradation ladder — none a subcommand behavior. §22.3 is *referenced* by the setup leaf, never absorbed (`0044_03`, procedure included). `0044_02` stubs §22.6 (the `status` preflight) alone |
| §23 analyze engine | **redirect stub** → `ptp-telemetry-analyze` | Subcommand methodology (`0044_07`) |
| `## Purpose`, `## Hard rules` | **stay**, re-partitioned and anchored `class=substrate` per §3.0; `## Hard rules` pruned to substrate bullets, each subcommand bullet having left with its section | `0044_01`'s explicit hand-off |

Row-level details — the exact §14 subsection boundary, whether §12.1's text survives `0044_06`'s
per-clause fallback, and which of §16–§21 landed as which — are the leaf slices' calls. This slice's
obligation is not to re-litigate them but to make whatever landed **navigable**: task 1.4 reads the
shipped file and, where it differs from this table, **the shipped file wins**.

**Four substrate subsection numbers must still exist after this slice, unconditionally**: §13.2,
§17.0, §17.1, §17.2 (plus §19's preamble prose) — task 3.4a. **§12.1 is verified present-or-mapped**
rather than present: `0044_06` ships a per-clause fallback that may legitimately drop §12.1's text
once all four of its clauses are stated elsewhere in the substrate, with §12's provenance map
pointing there — task 3.4a-bis. Together these are the checks that catch a retained-substrate stub
trimmed as if it were a redirect stub, without also failing a correct `0044_06` result.

**A third shape exists at §14: the mixed subsection, and it is exempt from the one-owner rule.**
§14.2 and §14.8 are neither a redirect stub nor a retained-substrate stub. `0044_04` moves §14.2's
`start` decision procedure while its single-listener/single-writer invariant **stays**, and moves
§14.8's `start` invocation line and four action values. `0044_04` describes the CRLF-heal sentence,
the `stop`/`status` invocation lines, and the `not-stopped` paragraph as staying — but that is
`0044_04` speaking about **its own** edit, before `0044_05` ran. `0044_05` then removes §14.8's
`stop` fragments (its invocation line and the `not-stopped` paragraph), leaving pointer text at the
same number. **Composing the two, only the CRLF-heal sentence and the `status` invocation line are
certain to remain substrate at §14.8**; whatever else survives is read from the shipped file, never
inferred from `0044_04` alone. So §14.8 ends up holding live substrate prose alongside pointers to
**two** different leaves, and §14.2 holds live substrate prose alongside one.

Consequences, both of which override the general rules above for these two subsections only:

- **Normalization does not reduce them to a pointer line.** Whatever substrate prose the shipped file
  still holds at §14.2 and §14.8 is kept **verbatim**, exactly as a retained-substrate stub's
  subsections are. Trimming §14.8 to "moved to `ptp-telemetry-start` / `ptp-telemetry-stop`" would
  silently delete the CRLF-heal sentence that `0044_04` deliberately left in the substrate because
  §15's preamble launches the same script. Equally, this slice **adds nothing back**: if `0044_05`
  took the `stop` invocation line and the `not-stopped` paragraph, they stay taken — reinstating them
  would re-import extracted `stop` methodology into the substrate. Preserve what is there; restore
  nothing.
- **They are exempt from the retired-section map's one-owner rule**, because they are not *retired*
  numbers at all — they survive as substrate. A retired number is one whose heading exists only to
  redirect; §14.2 and §14.8 are not such numbers and therefore get **no map row**. The map's rows for
  §14 name only the genuinely retired subsections (§14.1 → `start`, §14.5 → `stop`, §14.6 →
  `status`, as the shipped file confirms). The per-leaf pointers for §14.2's and §14.8's moved
  fragments live **at those subsections**, where a `§14.8` citer lands, not in the top-of-file map.

### 3.2 The retired-section map

A single table placed immediately after `## 0` and before §1 (see §3.0 — it does not displace `## 0`):

```markdown
## Retired sections — where each subcommand's methodology went

Section numbers below are **retired, not reused**. Surviving sections keep the numbers they have
always had, and each retired number still carries a stub at its own heading, so every external
`ptp-telemetry §N` citation — including the ~254 in `scripts/ptp-otel-sink.js` and
`scripts/ptp-telemetry-analyze.js`, which are never edited — resolves in at most one hop.

| Retired | Now owned by |
|---|---|
| §8  | `ptp-telemetry-status` |
| §12.2–§12.6 | `ptp-telemetry-export` |
| §13.1, §13.3, §13.4, §13.5 | `ptp-telemetry-setup` |
| §14.1 | `ptp-telemetry-start` |
| §14.5 | `ptp-telemetry-stop` |
| §14.6 | `ptp-telemetry-status` |
| §16 | `ptp-telemetry-report` |
| §17.3–§17.7 | `ptp-telemetry-report` |
| §18 | `ptp-telemetry-report` |
| §19.1–§19.5 | `ptp-telemetry-report` |
| §20 | `ptp-telemetry-report` |
| §21 | `ptp-telemetry-report` |
| §22.6 | `ptp-telemetry-status` |
| §23 | `ptp-telemetry-analyze` |
```

This template is **exhaustive over what the sibling slices state**, not illustrative: §8 (`0044_02`),
§12.2–§12.6 (`0044_06`), §13.1/§13.3/§13.4/§13.5 (`0044_03`), §14.1 (`0044_04`), §14.5 (`0044_05`),
§14.6 and §22.6 (`0044_02`), §16/§18/§20/§21 and the leaf halves of §17 and §19 (`0044_08`), §23
(`0044_07`). It is still reconciled against task 1.4's inventory of the shipped file, and where they
differ the shipped file wins — but an implementer who follows the template no longer ships a map that
silently omits eight retired numbers. Note what is **absent** by design: §12.1, §13.2, §17.0–§17.2,
§19's preamble (substrate, not retired) and §14.2 / §14.8 (mixed subsections, not retired).

**Row granularity:** one row per retired section — with the single relaxation that a **contiguous
range** may share one row *only* when every number in it has the same sole owner. `§16–§21` is
**not** such a range: §17.0–§17.2 and §19's preamble stay substrate, so §17 and §19 are partially
retired and get subsection-level rows. A row naming more than one owner is never permitted, at any
granularity, and a row must never name a number that stayed substrate.

The §12/§13/§14/§17/§19 boundaries are ultimately the leaf slices' calls, so every row above is
re-read from the shipped file by task 1.4 and each becomes **its own row naming exactly one owning
leaf**. A combined row (`§14.1, §14.5 → start / stop`), a hedge (`and any sibling the leaves took`),
or an unresolved placeholder left in the shipped map all fail
the requirement that the map name, for each retired number, *the* leaf that owns it — and a map that
does not resolve is worse than no map. If a subsection genuinely moved to no leaf, it is that slice's
defect: report it, do not invent an owner.

**The map indexes the stubs; it does not replace them.** An earlier draft of this slice proposed
deleting the stubs on the reasoning that a stub is a second copy of the router's pointer table. That
reasoning does not survive `0044_01`: frozen numbering there is explicitly two-part — numbers never
move **and** every extracted leaf leaves a numbered stub — precisely so that a `§23.4` citation in an
unedited `scripts/ptp-telemetry-analyze.js` resolves to the §23 stub, which names its new home. Delete
the stubs and that guarantee dies with them, along with LR-5's substrate subsections and `0044_02`'s
live requirement *A relocated section keeps its number and leaves a pointer stub*. What the earlier
draft's objection does justify, and what this slice therefore does, is **normalizing** the stubs:
one shape per kind, one owner each, no methodology restated, and the per-stub provenance detail
(`0044_06`'s §12 map, `0044_08`'s §16→§1…§21→§6 mapping) kept at the stub where a `§N` reader lands
rather than duplicated into the top-of-file map.

Why not renumber: `§15` cited from `ptp-run-at-model` would still *resolve* after renumbering — to a
different section. A citation that resolves to the wrong place is strictly worse than one that
resolves to a documented hole, because nothing detects it.

### 3.3 Frontmatter

The current `description` advertises the report layer, the retention pruning, the setup writer, the
`start`/`stop` lifecycle, and the analyze engine — five things it no longer owns. It is rewritten once,
here, to: config resolution; the per-epic store layout; the ledger record, CSV dual-write, `run_id`
rule, append protocol and gate ordering; the write points; the OTLP receiver and its wire contract;
the 26-column span record and its two mapping tables; the ledger join; the auto-start preamble; and
the Codex ingestion layer — ending with the sentence that every subcommand's methodology lives in its
own `ptp-telemetry-<name>` skill.

Ownership rationale: eight slices editing one YAML string is a guaranteed conflict, and the correct
value is only knowable once all eight have landed. So the convergence slice owns it.

---

## 4. README — the three surfaces

| Surface | Lines today | Change |
|---|---|---|
| `### Telemetry` | 722–763 | Heading paragraph gains a router↔leaf mapping table; the seven behavior bullets stay (wording unchanged — behavior did not change) with each naming its leaf command |
| `## Skills` table | 1133 | The single ~250-word `ptp-telemetry` cell is rewritten to substrate only; **seven rows added**, one per leaf skill, each one sentence |
| Quick-reference card | 1202–1207 | Rewritten to the router + all seven, **including `analyze`**, which the card has been missing since 0.2.19 |
| `## Version history` | 1245 | One new `0.2.24` row for the whole epic |

The deep-dive subsections (`#### /ptp:telemetry report`, `#### /ptp:telemetry analyze`, `#### Retention`,
`#### Span telemetry: the one-time opt-in`, `#### Codex telemetry`, `#### /ptp:telemetry status — the
Codex preflight`, `#### spans.csv — 26 columns`) describe **behavior**, which is unchanged. They are
left as-is; their `/ptp:telemetry <sub>` invocations stay valid because the router survives. Touching
them would be a methodology edit by accident.

---

## 5. The consistency sweep — four classes, every hit dispositioned

The sweep is the slice's deliverable, so it is defined precisely rather than left to judgment.

**Input:** two greps, re-run at close (not from memory):

```
rg -n --glob '!openspec/**' 'ptp-telemetry|/ptp:telemetry' .   # the sweep set, whatever it returns
rg -n 'ptp-telemetry.{0,160}(§|\[[a-z0-9-]+\])' skills commands scripts agents workflows README.md
```

The second grep matches **both** citation notations, because after `0044_01` the repo carries two:
the anchor form `` `ptp-telemetry` [anchor-id] `` for every cross-file citer, and the `§N` form
retained inside `SKILL.md` and inside the two bundled executables under LR-3's closed exemption. A
`§`-only candidate-finder would miss every cross-file citation this slice actually has to repair.

**Disposition classes.** A/B/C/E are **mutually exclusive reference classes** applied per *hit*;
**D is not a reference class** but an **edit-scope overlay** over files. Precedence, applied in
this order so every hit lands in exactly one class:

1. **D first, by file.** If the hit is in a file this slice rewrites wholesale
   (`commands/telemetry.md`, `skills/ptp-telemetry/SKILL.md`, `README.md`, both `.claude-plugin/*.json`),
   it is **D** and no A/B/C/E reasoning applies to it — those files are rewritten by tasks 2, 3, 4 and 6
   and are verified by those tasks' own checks, not by a byte-identity assertion.
2. **C next, by hit shape — and C outranks E.** Otherwise, if the hit is a **region citation** — an
   anchor citation `` `<skill>` [anchor-id] `` or a `§N` citation — it is **C**, *regardless of which
   skill it names*. This ordering is load-bearing: a repaired citation reads
   `` `ptp-telemetry-report` [retention] ``, which is *also* a hyphenated leaf reference, so an
   E-before-C precedence would sweep every citation this slice repairs into the class that expects no
   edits and applies only an existence check — losing the anchor-sentinel resolution check that is
   the whole point of Class C.
3. **E next, by hit shape.** Otherwise, if the hit is a **non-citation hyphenated leaf reference** — a
   bare leaf skill name `ptp-telemetry-<name>` or a leaf command `/ptp:telemetry-<name>` — it is
   **E**. This class exists because the sweep pattern `ptp-telemetry|/ptp:telemetry` matches these by
   prefix, but no A/B/C rule describes them: they did not exist before the epic. Without **E** the
   closure condition ("every hit falls in exactly one class") is unsatisfiable the moment a sibling
   writes a leaf name outside a Class-D file — which `0044_05` does, re-pointing two
   `ptp-otel-sink.js` code comments "to the leaf by name".
4. **B next.** Otherwise, if the hit is a `/ptp:telemetry <sub>` user-facing invocation string, it is **B**.
5. **A otherwise.** A bare `ptp-telemetry` skill-name reference is **A**.

Because **E** is prefix-matched *before* A and B, a bare `ptp-telemetry-report` hit is never
miscounted as a reference to the substrate skill — the ordering, not a lookahead in the pattern, is
what keeps Class A meaning "the substrate skill".

Two files carry non-D hits in more than one class and are edited by task 5 — `skills/ptp-run-at-model/SKILL.md`
(A, B and C) and `skills/ptp-config/SKILL.md` (B and C). For those, "expected edits: none" is a claim
about the class's **hits**, not the whole file: the file *is* modified, by task 5's Class-C repair
only, and its A/B hits must stay byte-identical. A whole-file `git diff --name-only` check cannot
prove that, so those two files get a **hunk-level** check instead (`tasks.md` 8.3a): every hunk in
their diff touches a citation token and nothing else.

**Byte-identity is scoped to this slice's own hunks, not to the working tree.** Task 1.5 expects the
tree to already carry the eight sibling slices' edits, and several of them touch files this slice
lists as untouched — `0044_01` repoints anchors in `skills/ptp-codex-mode/SKILL.md`, `0044_05`
re-points two `§14.x` code comments in `scripts/ptp-otel-sink.js`. A bare `git diff --name-only`
against `HEAD` therefore cannot express "this slice changed nothing here" and would fail by
construction. Every Class-A/Class-B assertion below is a claim about the hunks **this slice**
introduces, checked against a pre-slice snapshot of the tree (task 1.5a) rather than against `HEAD`.

- **A — substrate skill-name referrers.** Expected edits: **none** (to these hits), because the
  substrate keeps the name `ptp-telemetry`. Files: `agents/ptp-apply.md`, `agents/ptp-review.md`,
  `workflows/ptp-full-apply.js`, `skills/ptp-run-at-model/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`,
  `skills/ptp-full/SKILL.md`, `skills/ptp-full-apply/SKILL.md`, `skills/ptp-parallel-fanout/SKILL.md`,
  `skills/ptp-backlog-continue/SKILL.md`, `skills/ptp-workflow-cache-heal/SKILL.md`,
  `scripts/ptp-otel-sink.js`, `scripts/ptp-telemetry-analyze.js`.
- **B — `/ptp:telemetry <sub>` user-facing strings.** Expected edits: **none** (to these hits),
  because the router survives. Files: `scripts/ptp-otel-sink.js` (~28 occurrences), `README.md`, `commands/config.md`,
  `commands/backlog.md`, `skills/ptp-config/SKILL.md`, `skills/ptp-change-selector/SKILL.md`,
  `skills/ptp-run-at-model/SKILL.md`, `commands/full-plan.md`, `commands/plan-multiple.md`.
- **C — region citations into `ptp-telemetry`.** The **only** class expected to need edits, and the
  class most changed by `0044_01`, which converted all 15 pre-existing cross-file `§N` citations to
  anchors (across four files) and added six more (across three), giving **21 anchor sites over six
  cited-file locations** — `ptp-run-at-model`, `ptp-codex-mode`, `ptp-config`, `commands/telemetry.md`,
  `ptp-full-apply`, and `ptp-change-selector`. The repair rule follows from LR-3 and
  from `0044_01`'s obligation that an extracting leaf **carries the anchor id unchanged** into its new
  file:

  > For a cross-file anchor citation whose target moved into a leaf, change the **skill name** and
  > keep the **anchor id**. Do not convert it to `§N`; do not invent a new id.

  Expected repair set (anchor ids from `0044_01`'s registry; each leaf slice may also have repaired
  its own citations, in which case the row is already discharged and is recorded as such):

  | File | Anchor | Action |
  |---|---|---|
  | `skills/ptp-config/SKILL.md` | `[retention]` ×2 (was §21) | → name `ptp-telemetry-report`, id unchanged |
  | `skills/ptp-config/SKILL.md` | `[setup-merge-semantics]` (was §13.3) | → name `ptp-telemetry-setup`, id unchanged |
  | `skills/ptp-run-at-model/SKILL.md` | `[setup-methodology]` (was §13) | → name `ptp-telemetry-setup`, id unchanged |
  | `skills/ptp-change-selector/SKILL.md` | `[report-selector-delegation]` (added by `0044_01`) | → name `ptp-telemetry-report`, id unchanged |
  | `commands/telemetry.md` | `[report-methodology]` (was §16) | subsumed by the router rewrite (task 2), Class D |

  **Deliberately NOT repaired — the targets stay substrate**, and repointing any of them at a leaf
  would point at a skill that does not contain the section:

  | Citation | Why it stays |
  |---|---|
  | `ptp-run-at-model` `[telemetry-env-keys]` (§13.2) | `0044_01` reclassified §13.2 **substrate**; `0044_03` states the citation is "left naming `ptp-telemetry`" |
  | `ptp-run-at-model` `[auto-start-preamble]` (§15), `[preamble-readiness-bound]` (§15.4) | §15 stays whole |
  | `ptp-codex-mode` `[config-resolution]`, `[codex-consent-record]` ×2, `[codex-canonical-rendering]` ×2, `[codex-degradation-ladder]` | §1 and §22 stay whole |
  | `ptp-full-apply` `[ledger-record]`, `[config-resolution]`, `[append-protocol]`, `[ledger-join]` | §§1/3/4/11 stay |
  | `ptp-config` `[telemetry-root-validation]` | §1.1 stays |
  | Every `§N` in `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js` | LR-3's **closed exemption**: those two files keep `§N` and are **not edited by this slice at all**. Their citations — including the analyze script's `Normative contract: … §23` header — resolve through the retained stubs, which is exactly why `0044_01` made the stub half of the frozen-numbering rule |

  The target's **existence** is verified by grepping the named leaf for the anchor sentinel id, not by
  guessing a section number.
- **E — non-citation hyphenated leaf references.** Expected edits: **none by this slice** outside
  Class-D files. A hyphenated leaf name inside a region citation is **C**, not E, per precedence
  rule 2.
  Every such hit was created by the sibling slice that introduced the leaf (each leaf command and
  leaf skill names itself; `0044_05` names two leaves in `scripts/ptp-otel-sink.js` comments), so it
  is correct as written and outside this slice's remit. The one verification E carries is
  **resolvability**: every `ptp-telemetry-<name>` named outside a Class-D file corresponds to a skill
  directory that task 1.2 found, and every `/ptp:telemetry-<name>` to a command file task 1.1 found.
  A leaf reference naming a leaf that does not exist is a dangling pointer and is reported, not
  silently dispositioned.
- **D — the edit-scope overlay: files this slice rewrites.** `commands/telemetry.md`,
  `skills/ptp-telemetry/SKILL.md`, `README.md`, both `.claude-plugin/*.json`. Every hit inside these
  files is D by precedence rule 1 — including README's many `/ptp:telemetry <sub>` strings, which
  would otherwise read as Class B. They are correct-as-written for the same reason Class B is (the
  router survives), but they are verified by task 4's checks rather than by byte-identity. README's
  seven `/ptp:telemetry-<name>` strings are likewise D rather than E, by the same precedence rule.

`--glob '!openspec/**'` is **part of the definition, not a convenience**: the shipped surface is the
shipped files outside `openspec/`, and the epic's own change folders (this slice's `proposal.md`,
`design.md`, `tasks.md`, `TLDR.md`, delta spec, and eight sibling folders) are full of matching
strings that no class describes and that the A/B byte-identity rules would immediately contradict.
The same exclusion applies to the second grep's directory list, which names shipped directories only.

Only the **first** grep defines the set that must be dispositioned. The second is a narrower
**candidate-finder** for Class C — every one of its hits is by construction a `ptp-telemetry` region
citation and therefore already inside the first grep's set. Deliberately *not* used: a bare `§\s*[0-9]` sweep,
which would match every numbered-section citation in the repo, including the many that have nothing to
do with telemetry; such hits belong to no class and would either break the closure condition or push
the implementer into misfiling an unrelated citation as Class C.

**Closing rule:** the sweep is complete only when every hit from the first grep falls in exactly one class
and every Class-C target resolves — an anchor citation to a sentinel carrying that id, a `§N`
citation to a heading with that number (in the substrate, possibly a stub, or in the leaf the stub
names). Line numbers above are pre-slice and will
have drifted; they are locators, not addresses — match on the cited text.

---

## 6. Ordering constraints

1. **Precondition before anything is written:** all seven `commands/telemetry-<name>.md` and seven
   `skills/ptp-telemetry-<name>/SKILL.md` exist. Otherwise the pointer table would name missing files.
   Stop and report rather than write dangling pointers.
2. **Homelessness check before router deletion** — locate each rule in its leaf first (§2.1).
3. **Router rewrite before README**, because README's mapping table quotes the router's pointer table;
   writing README first would mean writing it twice.
4. **Class-C repair after the substrate normalization**, because each repaired citation's new home
   must be read from the shipped leaves, and the normalization pass is what establishes which numbers
   are stubs and which are live substrate.
5. **Version bump and version-history row last but one**, so the row can describe what actually landed.
6. **Sweep and `openspec validate --strict` last**, as the close.

## 7. Rollback

Every change in this slice is a text edit in git-tracked files with no runtime state, no migration, and
no persisted artifact. Rollback is a revert to the task-1.5a pre-slice snapshot for the eight files
this slice touches (`commands/telemetry.md`, `skills/ptp-telemetry/SKILL.md`, `README.md`,
`skills/ptp-config/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`,
`skills/ptp-change-selector/SKILL.md`, and both `.claude-plugin/*.json`), plus any leaf skill task
2.2 had to amend. Note it is a revert to that snapshot, **not** `git checkout -- <path>`: several of
these files carry uncommitted sibling-slice edits that a checkout would also destroy. Neither bundled
executable appears here, because this slice does not edit them. Partial
rollback is safe in either direction: reverting only the router leaves the leaves working (they are
independent commands); reverting only README leaves the code correct and the docs stale. No ordering
constraint applies to undoing.

## 8. Test plan

There is no test runner in this repository (no `package.json`, no `tests/`), so verification is
grep-based and specification-based:

- `rg -c 'export takes no flag|deletes only aged raw files|takes no selector' commands/telemetry.md`
  ⇒ count **0** (per-subcommand methodology gone from the router). Note `rg` exits **1** on zero
  matches, which is the *passing* outcome here — every zero-match assertion in these artifacts is a
  claim about the count, and must be written so that finding nothing exits 0 (`tasks.md` preamble).
- `rg -o 'ptp-telemetry-(status|setup|start|stop|export|analyze|report)' commands/telemetry.md | sort -u`
  ⇒ exactly the **seven** expected names, compared as a set (`diff` against the literal expected
  list), not merely counted. A bare `rg -n` would print matching lines and pass on a subset with one
  name repeated; a bare `wc -l` would pass on seven of the wrong names.
- For each of the 18 rows in §2.1's table: `rg` the rule's distinctive phrase in the named home
  (leaf skill, or the substrate for the two §22 rows) ⇒ **≥1 hit**.
- `rg '^#{2,4} [0-9]' skills/ptp-telemetry/SKILL.md` — no `-n`, since inserting the retired-section
  map shifts every later line number — ⇒ **identical** to the task-1.5a pre-slice snapshot of the same
  command. Whole heading lines, so heading level, number, **and heading text** are all compared; a
  number-prefix-only match would pass a renamed retained heading. Not a subset:
  this slice deletes no heading, because it deletes no stub. Subsections are in scope, not only `##`: the live citations
  include §15.4, §22.2, §22.3 and §22.7.
- `rg -n '^#{2,4} (12\.1|13\.2|17\.0|17\.1|17\.2)([.: ]|$)' skills/ptp-telemetry/SKILL.md` ⇒ **5
  hits** — the retained-substrate stubs still hold their substrate subsections.
- Each Class-C citation's new target: `rg -n 'ptp-telemetry:anchor id=<anchor-id>' <leaf skill>`
  ⇒ **≥1 hit**. The anchor id, not a section number, is the address `0044_01` made stable.
- `git diff` against the task-1.5a snapshot names **neither** `scripts/ptp-otel-sink.js` nor
  `scripts/ptp-telemetry-analyze.js` — LR-3's closed exemption.
- `rg -n '/ptp:telemetry-' README.md` ⇒ all seven leaf commands present; card block lists seven.
- `rg -n '0\.2\.24' .claude-plugin/*.json README.md` ⇒ exactly one hit per manifest, one README row.
- `npx -y openspec validate 0044_09_telemetry-router-and-docs --strict` ⇒ clean.
- `npx -y openspec validate --specs telemetry` (or the repo's equivalent capability validation)
  ⇒ clean.
