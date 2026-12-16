# Design — 0044_03_telemetry-setup-leaf

The deeper drill-down behind `proposal.md > Design`. This slice is a prose relocation with one
dispatch rewire; the substance is in *where the seams fall* and *which references survive them*.

---

## 1. The component map after the change

```
commands/telemetry.md                    commands/telemetry-setup.md
  (router, 7 subcommands)                  (/ptp:telemetry-setup, no argument)
        │                                          │
        │ setup arm ───────────────────────────────┤
        │                                          ▼
        │                        skills/ptp-telemetry-setup/SKILL.md
        │                          Substrate dependencies (LR-4 anchor list)
        │                          §13.1  target file + tracked-file refusal
        │                          §13.3  merge semantics
        │                          §13.4  confirm-first ordering
        │                          §13.5  setup-plan / setup-apply
        │                          (no §13.2 — substrate; no §13.6 — never created)
        │                                          │
        │ six other arms          cites by anchor  │  drives
        ▼                                          ▼      ▼
skills/ptp-telemetry/SKILL.md  ◀───────────────────┘   scripts/ptp-otel-sink.js
  [store-layout]/[receiver-write-path]                   setup-plan / setup-apply
  [otel-attribute-mapping]/[tool-class-mapping]          codex-setup-plan / -apply
  §13  RETAINED SUBSTRATE STUB (LR-5):                   (BEHAVIORALLY UNCHANGED)
       heading + number kept, sentinel
       flipped to class=substrate,
       §13.2 [telemetry-env-keys] kept
       beneath it (table byte-identical;
       its one §13.4 citation converted),
       plus one line naming the leaf
  [sink-lifecycle]/[lifecycle-status-read]
  [auto-start-preamble]
  §22  [codex-telemetry] — substrate in
       full, INCLUDING §22.3
       [codex-consent-record].
       NOT EDITED BY THIS SLICE.
```

Two properties of this graph are load-bearing:

- **It is acyclic in the right direction.** The leaf reads the substrate; the substrate never invokes
  the leaf. `setup` has no ptp callers at all — the §15 auto-start preamble is explicitly forbidden
  from reaching it — so extracting it cannot orphan any caller.
- **The executable is a leaf, not a peer.** `scripts/ptp-otel-sink.js` is driven by the skill and
  knows nothing about which skill drives it. That is why its behavior is untouched by a
  documentation-boundary change.

---

## 2. The reference census, recounted for the §13.2-stays split

Numbering is not this slice's to choose: `0044_01`'s frozen-numbering rule and its spec requirement
pin that no section is renumbered and that an extracted leaf preserves its subsection numbering. What
*is* this slice's to work out is which citations the split turns cross-file, because that — not the
numbering — is what LR-3 and LR-5 make it responsible for.

**The census.** A `grep -n "§13"` over the four live files that carry such citations returns **23**
occurrences *as the tree stood before `0044_01`*. (Everything under `openspec/changes/**` is planning
material, not a live reference, and `openspec/tasks/tasks.md`'s `setup → §13` line is the epic's own
scratch mapping — both excluded by construction.)

**23 is a count of citation identities, not of literal tokens at apply time.** Because this slice is
gated on `0044_01` having landed, and `0044_01` repoints the three external citations — `ptp-config`
628 and `ptp-run-at-model` 670/672 — to anchors, the literal `§13` count in the state this slice
actually starts from is **20**: the 12 script comments plus the 8 monolith hits. Both numbers matter
and neither substitutes for the other: 23 is the set whose disposition must be accounted for, 20 is
what a `grep -c` returns the moment before the first edit.

| File | Lines | Count |
|---|---|---|
| `scripts/ptp-otel-sink.js` | 651, 1956, 2299, 2307, 2370, 2384, 2454, 2476, 2483, 2514, 2542, 2586 | 12 |
| `skills/ptp-telemetry/SKILL.md` | 190, 637, 806, 1256, 1304, 1534, 2455, 3447 | 8 |
| `skills/ptp-config/SKILL.md` | 628 | 1 |
| `skills/ptp-run-at-model/SKILL.md` | 670, 672 | 2 |

Two of the eight monolith hits — 1256 and 1304 — sit **inside §13 itself**, and they are the two the
earlier draft of this design overlooked by treating §13 as an indivisible block. Splitting §13 across
two files turns *both* of them cross-file, in opposite directions:

- **1256** is inside §13.2 (which **stays**) and cites §13.4 (which **leaves**) → an outbound citation
  from the substrate stub into the leaf.
- **1304** is inside §13.5 (which **leaves**) and cites §13.2 (which **stays**) → it travels into the
  leaf and becomes an inbound citation back to the substrate.

**Disposition of all 23.** Under LR-3 the `§N` form is retained *inside* `SKILL.md` and inside the two
bundled executables; a citation that crosses a file boundary takes the anchor form.

| Class | Count | Lines | Action |
|---|---|---|---|
| Sink-script comments — `0044_01`'s closed executable exemption | 12 | all | **Unedited.** Each resolves: a `§13.2` citer lands in the retained stub and finds the table itself; a `§13.1`/`§13.3`/`§13.4` citer lands in the retained stub and is named onward to the leaf. |
| Monolith → §13.2, still same-file | 2 | 806, 1534 | **Unedited**, `§N` form retained per LR-3. Their target never left. |
| Monolith → §13, satisfied by the retained stub | 1 | 2455 | **Unedited.** It sits in §22.3, which this slice must not touch — and it needs no touching: `§13` still names a live, numbered section of the same file, so LR-3's in-file `§N` form still resolves. |
| Monolith → a moved subsection, now cross-file | 4 | 190, 637, 1256, 3447 | **Converted to the anchor form naming `ptp-telemetry-setup`**, per LR-5's "the leaf slice that extracts a target converts the pointer when — and only when — extraction makes it cross-file". All four target §13.4 (`setup-consent-scope`). |
| Travels into the leaf, now points back at the substrate | 1 | 1304 | Moves with §13.5 and becomes `` `ptp-telemetry` [telemetry-env-keys] ``. |
| External anchor citations whose target this slice moves | 2 | `ptp-config` 628, `ptp-run-at-model` 672 | **Skill name repointed** to `ptp-telemetry-setup`; the anchor ids (`setup-merge-semantics`, `setup-methodology`) are unchanged. |
| External anchor citation whose target stays | 1 | `ptp-run-at-model` 670 | **Unedited** — `` `ptp-telemetry` [telemetry-env-keys] ``. Redirecting this one at the leaf would be an active defect, since §13.2 is exactly what does *not* move. |

12 + 2 + 1 + 4 + 1 + 2 + 1 = **23**, with no occurrence unaccounted for and none added or lost.
Seven citations are edited; sixteen are deliberately left alone.

**Why 190/637/3447 must be converted rather than left bare.** These are the three
substrate→leaf pointers `0044_01` registered as non-normative (its §4 edge table names 190 and 637
explicitly). LR-5 permits them precisely because their target carries a registered anchor — and the
obligation that comes with that permission falls on the slice that performs the extraction. Leaving
them as bare `§13.4` after §13.4 has left the file would make them say "same file" about content that
is no longer in it.

**The `setup-methodology` anchor.** `0044_01` registers `## 13` as `setup-methodology`,
`class=leaf`, `owner=setup`, and requires two things that meet here: the extracting leaf carries the
anchor id into the new file unchanged, and the retained stub keeps the heading with its sentinel
flipped to `class=substrate`. Followed literally, the id therefore appears on the leaf's `## 13` and on
the monolith's retained stub. That is consistent rather than contradictory — uniqueness is specified
*within* `SKILL.md`, and both headings denote the same logical section, which is exactly what makes
`ptp-run-at-model`'s `[setup-methodology]` citation survive a skill-name repoint with its id
untouched. This slice follows the rule as written and introduces no variant of it.

**Cost, stated plainly:** the leaf's numbered sections run `13.1, 13.3, 13.4, 13.5` — a fragment with
a hole in it. Both oddities are deliberate and both are explained on the leaf's first screen, by the
`## Purpose` note on retained numbering and by the *Substrate dependencies* list, whose
`telemetry-env-keys` entry is precisely where §13.2 went.

---

## 3. The Codex step (§22.3) — why this slice does not touch it

An earlier draft of this design proposed splitting §22.3 along a procedure/contract seam: its
procedural paragraphs would move into a new leaf `### 13.6`, while the record's location, its seven
managed keys, managed-key replacement, and the fingerprint rationale stayed behind for `status`'s
§22.6 preflight and §22.7's ladder to read. The reasoning was sound on its own terms — but it was
reasoning about a question that was still open, and it no longer is.

**`0044_01` has settled it, and settled it the other way.** Its classification lists §22 as substrate
in full. Its design §2 then names the case exactly, distinguishing two things that could otherwise be
confused: a substrate `##` region may contain "leaf-facing subsections that **stay** substrate (§22 ⊃
§22.3/§22.6, §14 ⊃ §14.6)" **and** "subsections that are genuine leaves (§14 ⊃ §14.1 `start`, §14.5
`stop`)". §22.3 is placed in the first group by name. Its anchor-registry row says the same thing in
four words: *`setup`-facing but stays substrate*.

That is a decision about §22.3 as a whole, not about its record table alone, and `class` in that
model means precisely "who owns the region and **which slice may move it**". No leaf slice may move a
substrate region. So:

- the leaf creates **no `§13.6`** and holds **no** relocated §22.3 prose;
- `skills/ptp-telemetry/SKILL.md` §22 is **not edited at all** — not a removed paragraph, not an added
  pointer sentence, not the bare `§13` at line 2455;
- the leaf cites `` `ptp-telemetry` [codex-consent-record] `` for the second step and
  `` `ptp-telemetry` [codex-canonical-rendering] `` for the `-c otel.*` form, and restates neither, per
  LR-1.

**The cost, and why it is the right cost.** A reader performing `setup` end to end now leaves the leaf
twice: once for the eight-key block, once for the Codex step. That is a genuine loss against the
"self-contained subcommand" framing in the epic brief, and it is worth naming rather than glossing.
Three things make it the right trade anyway. It is the trade LR-1 already makes everywhere else in the
epic, so this slice is not being singled out. It makes the seven-managed-keys single-prose-source
invariant hold **by inaction** — there is no move, so there is no opportunity to duplicate. And the
alternative is worse in kind, not merely in degree: re-classifying §22.3 to make this one extraction
tidier would mean a leaf slice overruling a converged sibling's partition, which is the failure mode
the anchor/class model exists to prevent.

If the epic later decides `setup`'s reader really should not have to make that hop, the fix is a
change to the **substrate's** partition — an amendment to `0044_01`'s classification, or a follow-up
that carves §22.3 into a leaf subsection with `0044_01`'s rules applied — and not a unilateral move
here. That is recorded as a handoff, not smuggled in as a side effect of extracting `setup`.

---

## 4. The router rewire, arm-scoped

`commands/telemetry.md` changes in four places and no more:

1. **Step 1** — currently "Invoke the `ptp-telemetry` skill …, naming the subcommand from
   `$ARGUMENTS` — one of `status`, `report`, `analyze`, `setup`, `start`, `stop`, `export`." The
   seven-name enumeration stays (an existing spec requirement pins it, and pins the framing prose to
   read "seven"), and a clause is added: `setup` is dispatched to **`ptp-telemetry-setup`**; the other
   six go to `ptp-telemetry`.
2. **Step 4 (STOP)** — the `setup` outcome clause, including "the 'nothing was written' case when the
   user declines", survives verbatim. It is the router's honest statement of what a terminal `setup`
   report contains and it does not change.
3. **`## Hard rules`** — the two `setup` bullets ("writes only on explicit confirmation", "`setup`'s
   Codex step is consented separately") collapse to **one** delegation bullet that names
   `/ptp:telemetry-setup` and keeps exactly two invariants: **writes only on explicit confirmation**,
   and **never reached automatically**. Everything else moves.
4. **The branch-guard bullet** — its `setup`-specific clause ("`setup` reads git only to refuse when
   `.claude/settings.local.json` is already tracked") moves to the leaf. The exemption statement
   itself, which quantifies over all seven subcommands, stays.

Frontmatter `description` and `argument-hint` are untouched: `setup` is still an accepted subcommand
of the router, so every word about it there is still true.

**Why the router keeps a safety line at all.** ptp's house rule is "never restate the skill's contract
here", and a purist reading would leave the router silent about `setup`'s posture. But a reader of the
router alone must not come away thinking `setup` might write something unprompted. Duplicating a
one-line *invariant* is cheap and safe; duplicating a *procedure* is not. So exactly two invariants
are duplicated, and both sites say so, which is what stops a future editor from fixing one and leaving
the other.

---

## 5. Two entry points, one behavior

`/ptp:telemetry setup` and `/ptp:telemetry-setup` differ only in how the user typed it. Both invoke
`ptp-telemetry-setup`; the prompts, the rendered diff, the writes, the ordering, and the refusals are
the same because there is one methodology document.

This is what makes the 20 `/ptp:telemetry setup` remediation strings in `scripts/ptp-otel-sink.js`
(plus the ones in `README.md`, `commands/config.md`, `skills/ptp-config/SKILL.md`, and
`skills/ptp-run-at-model/SKILL.md`) stay correct with **no edit** — a *command-name* string is
unaffected by the move, unlike a *`§13.x` section address*, which is why the last two files are
touched for their section references and not for their command strings. The brief scopes script edits to
"only where the new command name is needed"; the answer, after checking every occurrence, is
**nowhere**. Recording that as *verified, not modified* — with the check itself as a task — is the
honest outcome, and it keeps a 3049-line LF-pinned executable out of this slice's diff entirely.

`/ptp:telemetry-setup` takes **no argument**. `setup` resolves no selector and has no flags, so any
argument is reported unsupported without writing anything. The router never had to say this (a bare
subcommand word was the only way in); a dedicated command does, so it is stated and specified.

---

## 6. The never-automatic rule, and why it is restated

A second invocable command is a second thing an automatic path could call. The rule that `setup` is
never reached automatically — **explicitly including the §15 auto-start preamble**, which may start
the receiver but must never write a Claude Code setting — therefore travels with the new surface
rather than being left behind in the monolith's Hard rules.

The leaf's Hard rules accordingly assert, for both entry points: never reached automatically; runs no
`ptp-run-at-model` and no auto-start preamble; runs no branch guard, no `openspec validate`, and no
`ptp-change-selector`; reads git only for the `.claude/settings.local.json`-is-tracked refusal; and
writes only on explicit confirmation.

The monolith's own Hard-rules bullet ("`/ptp:telemetry setup` is the only ptp step that writes a
Claude Code setting …") stays **verbatim** — it names the command, which stays valid, and it is a
ptp-wide posture statement that `skills/ptp-run-at-model/SKILL.md` also asserts. Three sites now carry
that one-line invariant; the leaf notes the other two so the set stays discoverable.

---

## 7. Verification approach

There is no test harness for prose, so verification is structural and is written into `tasks.md` as
explicit checks rather than left to review:

- **Completeness** — the leaf's §13.1/§13.3/§13.4/§13.5 compared against a capture of the pre-change
  monolith taken from the **live working tree**, not from memory and not from `HEAD`.
- **The split itself** — §13.2's eight-row table present in `skills/ptp-telemetry/SKILL.md` and absent
  from the leaf; the leaf's numbered subsections exactly `13.1, 13.3, 13.4, 13.5`.
- **The ordering unit** — §13.4's four ordered steps plus the never-briefly-tracked sentence checked
  together.
- **Single-source** — a repository-wide search proving the eight-key table appears in exactly one
  prose file (the monolith) and the seven-key consent table in exactly one (also the monolith).
- **Reference survival** — the 23-occurrence census of §2, each hit landing in exactly one of that
  table's seven classes, with the edited count 7 and the unedited count 16.
- **§22 untouched** — a diff of `skills/ptp-telemetry/SKILL.md` restricted to the §22 region shows no
  hunk at all.
- **LR compliance** — the leaf opens with a *Substrate dependencies* list (LR-4); every cross-file
  citation in the leaf uses the anchor form (LR-3); the leaf restates no substrate statement (LR-1).
- **Dispatch** — `commands/telemetry.md` names `ptp-telemetry-setup` on the `setup` arm and
  `ptp-telemetry` on the other six, and still enumerates seven subcommands.
- **No behavioral diff** — `scripts/ptp-otel-sink.js` hashes identically to its pre-change
  working-tree baseline.
- **Spec** — `npx -y openspec validate 0044_03_telemetry-setup-leaf --strict`.

---

## 8. Rollback

Every change is additive or a text move within tracked files, with no on-disk artifact, config key, or
file-format implication. Rollback is `git revert` of the slice's commits: the monolith regains §13,
the router regains its `ptp-telemetry` dispatch for `setup`, and the two new files disappear. No user
data, no store, and no settings file is affected, because this slice writes none of them — it only
describes the code that does.
