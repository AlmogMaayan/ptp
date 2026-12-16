# Brainstorm — 0044_09_telemetry-router-and-docs

**Mode:** autonomous (invoked from `/ptp:plan`; no clarifying questions were asked — every ambiguity
is resolved below under *Assumptions* or *Decisions*).

**Slice role:** the ninth and final slice of epic `0044` — the single documentation-and-router
convergence pass that closes the `ptp-telemetry` monolith split. It is meaningless before the seven
leaves exist and is independently reviewable as **the proof that the refactor is behavior-preserving**.

---

## Context — the state this slice inherits

Today the telemetry surface is two files plus a long tail of referrers:

- `commands/telemetry.md` — 114 lines. A seven-row subcommand table, four dispatch steps, and a
  **`## Hard rules` block of roughly seventy lines** that restates per-subcommand behavior
  (`export` takes no flag; `report` deletes only aged raw files; `analyze` creates nothing and takes
  no selector; the `/ptp:telemetry analyze` vs `/ptp:analyze` collision; `setup`'s confirm-first
  posture and its separately-consented Codex step; `status`'s four-check Codex preflight; the
  no-auto-start / no-branch-guard rules). Most of that block is *subcommand* methodology living in a
  *dispatcher*.
- `skills/ptp-telemetry/SKILL.md` — ~3460 lines, §§1–23 plus a 30-bullet `## Hard rules` block,
  carrying four stacked layers (ledger, span, report, Codex, analyze) in one file.
- **21 files in the repo mention `ptp-telemetry` or `/ptp:telemetry`** (181 occurrences).

By the time this slice runs, slices `0044_01`–`0044_08` have already:

- reduced `skills/ptp-telemetry/SKILL.md` to **substrate** — config resolution, store layout, the
  ledger record, the append protocol, gate ordering, the write points, the CSV dual-write, the OTLP
  receiver, the span record and its two mapping tables, the ledger join, the auto-start preamble, and
  the Codex ingestion layer — with each subcommand's former section replaced by a **pointer stub**;
- created seven leaf pairs: `commands/telemetry-<name>.md` + `skills/ptp-telemetry-<name>/SKILL.md`
  for `status`, `setup`, `start`, `stop`, `export`, `analyze`, `report`.

Nothing has yet reduced the router, removed the stubs, or updated the README — and **nothing has yet
proven that all 21 referrers still resolve**. That is this slice.

---

## The question that decides everything: does `/ptp:telemetry` survive?

### Option A — delete `/ptp:telemetry`, leave only the seven leaf commands

Cleanest end-state on paper: one command per behavior, no dispatcher, no argument parsing.

**Cost, measured rather than guessed.** `scripts/ptp-otel-sink.js` alone hardcodes **~28 occurrences**
of `/ptp:telemetry <sub>` inside user-facing remediation strings (lines 1685–3010: "run
`/ptp:telemetry stop`", "run `/ptp:telemetry export`", …). `README.md` carries **39** telemetry
mentions, most of them `/ptp:telemetry <sub>` invocations in walkthroughs and the quick-reference
card. `skills/ptp-change-selector/SKILL.md` names `telemetry report` in its Role-B consumer list;
`skills/ptp-config/SKILL.md` and `commands/config.md` point users at `/ptp:telemetry setup` /
`report` from six places; `commands/backlog.md` cites `/ptp:telemetry status`'s honesty posture as a
precedent. Deleting the front door invalidates **every one of those strings at once**, turns a
documentation slice into a ~70-edit rewrite of a shipped script's user-visible output, and breaks
muscle memory for a command family users have been running since 0.2.x.

**Rejected.**

### Option B — keep `/ptp:telemetry` as a thin router (**CHOSEN**)

`/ptp:telemetry <sub>` keeps working, byte-for-byte, for every existing caller. The router's job
shrinks to exactly two things: **name the seven leaves** and **hand the argument remainder to the
right one**. Referrers migrate to the leaf commands *incrementally, or never* — both are correct.
And a surviving front door preserves **discoverability**: a seven-member command family with no index
is a family users cannot find, since Claude Code's command list is flat and alphabetical
(`/ptp:telemetry-analyze` … `/ptp:telemetry-status` would at least sort together, but nothing would
tell a reader they are a family or which one to reach for).

The substrate skill separately **keeps its `ptp-telemetry` name**, so *no substrate referrer moves at
all* — `agents/ptp-apply.md`, `agents/ptp-review.md`, `workflows/ptp-full-apply.js`,
`skills/ptp-run-at-model`, `skills/ptp-codex-mode`, `skills/ptp-full`, `skills/ptp-full-apply`,
`skills/ptp-parallel-fanout`, `skills/ptp-backlog-continue`, `skills/ptp-workflow-cache-heal`, and
both scripts keep citing the same skill name they cite today.

### Option C — keep the router *and* keep the hard-rules block as a "quick reference"

Superficially safe (nothing is lost), actually the worst option: it re-creates the exact duplication
the epic exists to remove. Two copies of `export` takes no flag will drift, and the router's copy —
being the one users read first — will win arguments it should lose. **Rejected.** The epic's whole
premise is *one owner per rule*.

> **DECISION (recorded here and cross-referenced from `proposal.md`): `/ptp:telemetry` is KEPT, not
> deleted.** Roughly forty hardcoded remediation strings in `scripts/ptp-otel-sink.js`, plus README
> and `skills/ptp-change-selector`'s Role-B name `/ptp:telemetry report`, stay valid unchanged; the
> substrate skill keeps the name `ptp-telemetry` so no substrate referrer moves; and the family stays
> discoverable behind one front door. Deleting the front door is an explicit **non-goal**.

---

## How the router dispatches — the mechanism that makes this behavior-preserving

A Claude Code slash command cannot invoke another slash command. So the router does **not** forward to
`/ptp:telemetry-status`; it invokes the **leaf skill** `ptp-telemetry-status` via the Skill tool —
which is precisely what the leaf *command* `/ptp:telemetry-status` does too.

```
/ptp:telemetry status  ──┐
                         ├──► Skill: ptp-telemetry-status ──► Skill: ptp-telemetry (substrate)
/ptp:telemetry-status  ──┘
```

**Both front doors converge on one skill.** That is the whole behavior-preservation argument, and it
is worth stating in the router explicitly: two doors, one implementation, therefore no drift is
*possible* rather than merely unlikely.

Consequence for the router's remaining steps: it stops owning argument semantics. Today step 2 knows
that `report` strips a `write` keyword before the selector, and step 3 knows that `analyze`'s
argument is not a selector. After the split both facts belong to their leaf skills. The router's rule
becomes uniform and one line long: **pass the remainder of `$ARGUMENTS` through verbatim — unparsed,
unreordered, unexpanded — to the named leaf.** One rule instead of two special cases is not merely
shorter, it is the rule that stays correct when an eighth subcommand appears.

---

## What the thin router keeps

| Keeps | Why it is a *router* concern |
|---|---|
| The pointer table: subcommand → leaf command → leaf skill, seven rows + the substrate row | This is the router's entire reason to exist |
| Dispatch: name the subcommand, invoke that leaf skill, STOP on its result | The dispatch itself |
| Default: omitted argument ⇒ `status` | A dispatcher-level default; no leaf can own it |
| Unsupported subcommand ⇒ report it, **write nothing** | A dispatch failure, not a leaf failure |
| Verbatim argument pass-through | Replaces the two per-subcommand parsing steps |
| **No branch guard, no `openspec validate`, no git write, no `ptp-run-at-model` auto-start preamble** | Properties of the *front door*: the reason a `status` check cannot start a process |
| One line: methodology lives in the leaves and the substrate; never restate it here | The anti-drift rule |

## What the thin router drops — and where each rule must be provable

Every rule removed from the router's `## Hard rules` block must be **demonstrably present** in a leaf.
This is the slice's core verification obligation, not a nicety: a dropped rule with no home is a
silent behavior regression, and it is exactly what a reviewer of this slice should be able to check
in one pass.

| Dropped from `commands/telemetry.md` | Must be present in |
|---|---|
| `export` takes no flag / no argument; global re-derivation; refuses while receiver live | `ptp-telemetry-export` |
| `report` creates no file / modifies none / deletes only aged raw files; never "read-only"; `write` keyword; no added selector grammar; never conflates work with elapsed time; mandatory footer | `ptp-telemetry-report` |
| `analyze` creates nothing / deletes nothing / takes no selector / is store-wide over `raw/`; the `/ptp:analyze` name-collision note | `ptp-telemetry-analyze` |
| `setup` writes only on confirmation; the separately-consented Codex step; no user-global Codex config; no metrics exporter | `ptp-telemetry-setup` |
| `status` is read-only; the four-check Codex preflight; never creates the store; never infers mode from it | `ptp-telemetry-status` |
| `status`/`export` never start or stop the receiver | `ptp-telemetry-status` + `ptp-telemetry-export` |
| Codex telemetry adds no ptp gate (`codex.mode` remains the only authority) | `ptp-telemetry` substrate §22 (and `ptp-codex-mode`, which already states it) |

The router keeps **one** cross-cutting pointer for the family: a single line noting that
`/ptp:telemetry analyze` is not `/ptp:analyze`, pointing at the analyze leaf. Rationale: that
collision is a *routing* hazard — someone typing at the front door is exactly who mis-routes — so a
one-line signpost at the door is a dispatch concern, while the full statement stays in the leaf.

---

## The stub-stripping problem, and the section-number trap

Scope says: *strip the now-empty pointer stubs from `skills/ptp-telemetry/SKILL.md` so it contains
substrate only.* Doing that naively breaks cross-references, because **external files cite
`ptp-telemetry` by section number**. Measured, not assumed:

| Citation | Cited from | Section's fate |
|---|---|---|
| `§1` (config) | `skills/ptp-codex-mode/SKILL.md:130` | **stays** — substrate |
| `§13`, `§13.2` | `skills/ptp-run-at-model/SKILL.md:670,672` | **moves** → setup leaf |
| `§13.3` | `skills/ptp-config/SKILL.md:628` | **moves** → setup leaf |
| `§15`, `§15.4` | `skills/ptp-run-at-model/SKILL.md:135,679` | **stays** — the auto-start preamble is substrate, invoked by `ptp-run-at-model`, not by a subcommand |
| `§21` (retention) ×2 | `skills/ptp-config/SKILL.md:469,635` | **moves** → report leaf |
| `§22.2`, `§22.3`, `§22.7` ×5 | `skills/ptp-codex-mode/SKILL.md:131,135,139,184,349` | **stays** — see the §22 decision below |
| `§23` | `scripts/ptp-telemetry-analyze.js:5` | **moves** → analyze leaf |
| `§16` | `commands/telemetry.md:31` | **deleted with the step that cites it** |

Three ways to handle the holes:

- **C1 — renumber the surviving sections into a gapless §1…§N.** Rejected outright. It invalidates
  *every* surviving citation, including the ones that would otherwise need no edit, and it does so
  invisibly: `§15` would still resolve, to the *wrong* section. Silent wrongness is worse than a
  broken link.
- **C2 — leave the seven stubs in place.** Rejected: it is the thing the slice exists to remove, and
  a stub is a second, thinner copy of the router's pointer table.
- **C3 — delete the stub bodies, freeze the surviving section numbers, and add ONE consolidated
  *retired-section map* near the top of the substrate skill.** **Chosen.** Seven in-place stubs
  collapse into a single seven-row table (`§13 → ptp-telemetry-setup`, `§16–§21 → ptp-telemetry-report`,
  `§23 → ptp-telemetry-analyze`, …). The body is substrate-only, as scope requires; numbering is
  stable, so `§1`, `§15`, and `§22` citations keep resolving untouched; and any reader or agent
  arriving on a moved number lands on a map rather than a hole.

> **DECISION: surviving section numbers are frozen. `ptp-telemetry` is never renumbered.** Gaps in
> the numbering are the *intended* signal that a section moved, and the retired-section map says
> where. Renumbering would be a repo-wide breaking change disguised as tidying.

> **DECISION: §22 (the Codex ingestion layer) stays in substrate, whole.** It is cited five times by
> `ptp-codex-mode` for the invocation rendering, the consent-record shape, and the degradation ladder
> — none of which is a subcommand behavior. `§22.3` describes `setup`'s second consented step, so the
> setup leaf **references** `ptp-telemetry` §22.3 rather than absorbing it. Splitting §22 across a
> leaf and the substrate would give the consent record two homes, which is the failure mode this epic
> is removing.

---

## README — three surfaces, not one

1. **`### Telemetry` (README:722–763).** The heading line becomes two: the surviving router
   `/ptp:telemetry <sub>` **and** the seven leaf commands, presented as a mapping table so a reader
   sees both spellings of the same behavior. The seven per-subcommand bullets below it stay — they are
   the user-facing description of *behavior*, which did not change — but each names its leaf command.
2. **`## Skills` table (README:1133).** The one `ptp-telemetry` row currently describes all four
   layers in a single ~250-word cell. It is rewritten to describe **substrate only**, and **seven new
   rows** are added, one per leaf skill.
3. **Quick-reference card (README:1202–1207).** Currently lists five of the seven subcommands —
   **`analyze` is missing entirely** (a pre-existing gap from 0.2.19, which added `analyze` to the
   prose but not the card). The card is rewritten to list the router plus all seven, so the count in
   the card and the count in the family finally agree.

> **ASSUMPTION:** fixing the card's missing `analyze` line is in scope. It is a documentation defect in
> a block this slice is rewriting anyway, and leaving a known-wrong line untouched while rewriting the
> lines around it would be indefensible. It changes no behavior.

Also in this slice, because it is the epic's single convergence pass and doing it eight times would
conflict: the **substrate skill's YAML `description`** (which today advertises the report, setup, and
analyze layers it no longer owns) is rewritten exactly once, here; and the **`commands/telemetry.md`
frontmatter `description` + `argument-hint`** shrink to router language.

---

## The version bump — an epic-level obligation that lands here

Repo convention, confirmed from the last three commits (`be255ab`, `c8981ee`, `ad86010`): every
shipped epic bumps `.claude-plugin/plugin.json` **and** `.claude-plugin/marketplace.json` (both at
`0.2.23` today) and adds **one** row to README's `## Version history` table. Nine slices must produce
**one** bump, and the only slice that can safely own it is the last one.

> **DECISION: this slice performs the single `0.2.24` bump and writes the epic's one version-history
> row**, covering the whole split rather than this slice alone. Slices `0044_01`–`0044_08` bump
> nothing. (If a prior slice has already bumped when this slice runs, the task is to *reconcile to one
> row at one version*, not to bump again — see the tasks' idempotence note.)

---

## The consistency sweep — the deliverable, not the chore

The sweep is what makes this slice "independently reviewable as the proof the refactor is
behavior-preserving". It is a **named-file checklist**, not a vibe. The 21 files, in four classes:

**Class A — substrate skill-name referrers (must resolve unchanged; expected edits: none).**
`agents/ptp-apply.md`, `agents/ptp-review.md`, `workflows/ptp-full-apply.js`,
`skills/ptp-run-at-model/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, `skills/ptp-full/SKILL.md`,
`skills/ptp-full-apply/SKILL.md`, `skills/ptp-parallel-fanout/SKILL.md`,
`skills/ptp-backlog-continue/SKILL.md`, `skills/ptp-workflow-cache-heal/SKILL.md`,
`scripts/ptp-otel-sink.js`, `scripts/ptp-telemetry-analyze.js`.

**Class B — `/ptp:telemetry <sub>` user-facing strings (must stay valid because the router survives;
expected edits: none).** `scripts/ptp-otel-sink.js` (~28), `README.md`, `commands/config.md` (3),
`commands/backlog.md` (1), `skills/ptp-config/SKILL.md` (4), `skills/ptp-change-selector/SKILL.md`
(the Role-B entry `telemetry report`), `skills/ptp-run-at-model/SKILL.md`, `commands/full-plan.md`,
`commands/plan-multiple.md`.

> **DECISION: Class B is left byte-identical. The ~40 hardcoded remediation strings in
> `scripts/ptp-otel-sink.js` are NOT rewritten to leaf-command spellings.** They are correct as
> written, they are covered by the script's own expectations, and rewriting a shipped script's
> user-visible output is a behavior change smuggled into a docs slice. Migration to leaf spellings is
> permitted later, per referrer, on its own merits.

**Class C — section-number citations (the only class expected to need edits).** Six sites in three
files: `scripts/ptp-telemetry-analyze.js:5` (§23), `skills/ptp-config/SKILL.md:469,628,635`
(§21, §13.3, §21), `skills/ptp-run-at-model/SKILL.md:670,672` (§13.2, §13). Each is repointed at the
owning leaf skill, keeping the citation *shape* (`skill` §N) so the repo's one citation convention
survives.

**Class D — the two files this slice rewrites.** `commands/telemetry.md`,
`skills/ptp-telemetry/SKILL.md`.

The sweep's mechanical backstop is a re-run of the two greps this brainstorm was built from
(`ptp-telemetry|/ptp:telemetry` repo-wide, and the §-citation pattern), with **every** hit dispositioned
into one of the four classes — so "21 files" is verified at close, not asserted from memory.

---

## Assumptions

1. **Leaf naming.** Commands are `commands/telemetry-<name>.md` (invoked `/ptp:telemetry-<name>`) and
   skills are `skills/ptp-telemetry-<name>/SKILL.md`, per the epic's decomposition. If a leaf slice
   lands a different spelling, this slice's job is to *match what shipped* — the pointer table must
   name real files, and a table that names a file that does not exist is worse than no table.
2. **Commands are file-discovered.** `.claude-plugin/plugin.json` carries no command registry
   (verified), so the seven leaf commands need no manifest entry; only docs must learn about them.
3. **`§15` (auto-start preamble) is substrate,** not `start`'s. It is invoked by `ptp-run-at-model` on
   every main run, never by a subcommand, and `/ptp:telemetry` explicitly does not run it.
4. **The `telemetry` capability is the only affected spec capability** (`openspec/specs/telemetry/spec.md`,
   42 requirements). No requirement is removed — the router's survival and the leaf split are
   *additive* statements about where behavior is documented.
5. **`npx -y openspec list` reports no active changes** and `--specs` includes `telemetry` (inlined
   snapshot from the epic's outer session; not re-run, since this slice created nothing under
   `openspec/changes/` before reading it).

## Risks

| Risk | Handling |
|---|---|
| A dropped router hard rule has no home in any leaf | Explicit per-rule task: locate the rule in its leaf before deleting it from the router; if absent, **add it to the leaf** rather than keeping it in the router |
| Renumbering the substrate silently mis-resolves surviving citations | Frozen numbering + retired-section map (decision above); numbering-change is a stated non-goal |
| A leaf slice ships a different filename than assumed | Pointer table is built by *listing the files that exist*, not from this document |
| Sweep declared done from memory | Sweep closes by re-running both greps and dispositioning every hit |
| Two version-history rows / double bump | Bump task is written idempotently: reconcile to one row at one version |
| `openspec validate` fails on the `telemetry` capability | Validation is a task, run against the capability and the change, `--strict` |

## Success criteria

1. `/ptp:telemetry <sub>` works for all seven subcommands, dispatching to the same leaf skill the leaf
   command dispatches to.
2. `commands/telemetry.md` contains a pointer table + dispatch + router-scoped invariants, and **no**
   per-subcommand methodology.
3. `skills/ptp-telemetry/SKILL.md` contains substrate only, with frozen section numbers and one
   retired-section map; its frontmatter describes substrate only.
4. README names the router **and** all seven leaf commands in all three surfaces, and the
   quick-reference card lists seven subcommands including `analyze`.
5. Every one of the ~21 reference points is dispositioned; Class C citations repoint; Classes A and B
   are byte-identical.
6. One `0.2.24` bump in both manifests, one version-history row.
7. `npx -y openspec validate 0044_09_telemetry-router-and-docs --strict` passes.
