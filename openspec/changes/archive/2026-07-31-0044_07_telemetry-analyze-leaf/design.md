# Design — 0044_07_telemetry-analyze-leaf

## Scope of this document

`proposal.md > Design` is the summary. This is the drill-down: the exact surface being moved, the
verbatim rule and its four exceptions, the citation resolution model, the dispatch topology, the
single-source accounting, and the spec-delta rationale.

---

## 1. The surface being moved

Measured at planning time against `skills/ptp-telemetry/SKILL.md` (3,459 lines). **Locate every edit
by anchor text at apply time** — siblings are editing this file concurrently.

| Fragment | Anchor | Planning-time lines | Destination |
|---|---|---|---|
| Layer banner | `# The analyze layer (`0039_01_telemetry-analyze-engine`)` | 2730 | dropped (redundant inside the analyze skill); the stub reuses the text |
| §23 heading + §23.1–§23.10 | ``## 23. `analyze` — the predefined analysis engine`` … `not an input, not an output, not a capability.` | 2732–3360 | new skill, verbatim |
| Hard rule — wrapper exclusion | ``- **`analyze`'s wrapper-exclusion invariant**`` | 3416 | new skill's *Hard rules* |
| Hard rule — footer names the method | ``- **`analyze`'s footer names the nesting method actually used**`` | 3422 | idem |
| Hard rule — arithmetic | ``- **`analyze`'s two permitted arithmetic forms, and the one still banned**`` | 3425 | idem |
| Hard rule — raw superset | ``- **`analyze` prefers the `raw/` superset and degrades honestly**`` | 3431 | idem |
| Hard rule — posture | ``- **`analyze` creates no file, modifies no existing file, and deletes nothing**`` | 3434 | idem |
| Hard rule — dispatch | ``- **`analyze` is dispatched by name as the seventh `/ptp:telemetry` subcommand`` | 3450 | idem |
| Hard rule — no selector | ``- **`analyze` takes no selector and resolves none.**`` | 3455 | idem |

**Deliberately left behind**, because it is a statement about `report`, not about `analyze`: the
parenthetical inside `report`'s footer hard rule — *"(`analyze` has its own mandatory footer, §23.7,
which neither replaces nor satisfies this one.)"* (planning-time line 3406). Its `§23.7` citation now
forwards through the stub.

**Not part of this slice at all:** §§1–22, every other hard rule, and the file's frontmatter
`description` — which never mentions `analyze` and therefore needs no edit. Verify that
(`sed -n '1,4p' … | grep -c analyze` → `0`) rather than assuming it.

## 2. The verbatim rule and its four exceptions

The relocation is **byte-for-byte** except for exactly these:

1. **The banner line is dropped.** A file that *is* the analyze layer does not need a banner
   announcing the analyze layer. The stub in the substrate keeps the banner text so the substrate's
   own structure (layer banners above section groups) is unbroken.
2. **§23.10's front-door sentence gains the new command**, and states that two front doors are still
   one subcommand and the router's count stays **seven**. This is the only sentence in the moved text
   that would become *incomplete* (not false) after the move, because it enumerates front doors.
3. **A new header is prepended** — frontmatter, `## Purpose`, `## Citation convention`. New text, not
   a rewrite of anything.
4. **A new `## Hard rules` section is appended** — the seven moved bullets verbatim, plus one new
   bullet naming the two-file single-source arrangement.

**Why this rule is written down rather than left to judgment.** The failure mode of a 630-line prose
move is a silently dropped caveat, and §23 is almost entirely caveats — "stated rather than assumed",
"the reason is stated accurately", "never `0`, with its reason". A reviewer cannot detect a missing
paragraph by reading; they can detect one with `diff` **only if** the expected differences are
enumerated in advance. That is what makes the rule a design decision rather than a style note.

**Checkable form** (`tasks.md` 1.7):

```bash
diff "$SCRATCH/analyze-body.md" \
     <(sed -n '/^## 23\. /,/not a capability\.$/p' skills/ptp-telemetry-analyze/SKILL.md)
```

Expected output: the banner line, and exception (2)'s hunk. Nothing else.

## 3. Citation resolution

### 3.1 Inbound — who cites `§23.x`

| Citer | Count | After the move |
|---|---|---|
| `scripts/ptp-telemetry-analyze.js` comments | 34 comment lines (38 `§23` tokens) | unchanged; the header's convention block tells the reader `§23.x` now means the analyze skill |
| `skills/ptp-telemetry/SKILL.md` §16–§21, by subsection | 6 (`§23.8` ×2, `§23.9` ×4) | unchanged; resolve through the numbered stub |
| `skills/ptp-telemetry/SKILL.md` §16–§21, bare `§23` | 4 | unchanged; resolve to the stub heading itself |
| `skills/ptp-telemetry/SKILL.md` *Hard rules* | the `report` footer parenthetical (`§23.7`) | unchanged |
| `openspec/specs/telemetry/spec.md` | none — the spec cites file paths and rule names, never `§` numbers for analyze | n/a |

This is precisely why the section number is treated as an **interface**. Renumbering costs 40+ edits
and buys a cosmetic improvement.

### 3.2 Outbound — what the moved text cites

Distinct sections of `skills/ptp-telemetry/SKILL.md` cited by §23 — **29** of them, in **90**
occurrences across the 631-line body: **§1, §8, §9.1, §9.6, §9.7, §10.2, §10.3, §10.4, §10.5, §10.6,
§10.7, §11.2, §12.4, §16, §17, §17.0, §17.1, §17.2, §17.4, §17.5, §18.2, §19, §19.1, §19.4, §20.1,
§20.2, §20.3, §21, §21.2**. (Measured, not estimated — `tasks.md` 7.4 re-measures at apply time,
since a sibling may land an edit inside the range first.)

Under `0044_01`'s converged classification these split two ways, and the split is what the
resolution model below has to carry:

- **Cited targets classified substrate, which stay put** — §1, §9.1, §9.6, §9.7, §10.2–§10.7,
  §11.2, §17.0, §17.1, §17.2, §19 (its preamble). These resolve **in place**, with no hop.
  (15 of the 29.) **Every one of them now carries a registered anchor** — six of them (§9.1, §9.6,
  §10.2, §10.3, §10.5, §11.2) only because `0044_01`'s post-recheck amendment minted them (§3.3) —
  so each is named in anchor form in the new skill's LR-4 *Substrate dependencies* list.
- **The bare `§17` heading — a third case, neither of the above.** `0044_01` classifies `## 17`
  itself `class=leaf owner=report`, so it is not substrate; but because it *contains* the substrate
  §17.0–§17.2, LR-5's **retained-stub** rule keeps its heading and number in
  `skills/ptp-telemetry/SKILL.md` when `0044_08` extracts §17.3–§17.7, with its sentinel flipped to
  `class=substrate`. A bare `§17` citation therefore resolves in place too — by a different
  mechanism from the group above, and one that only takes effect after `0044_08` lands. (1 of the
  29.)
- **Cited targets a sibling leaf extracts** — §8 (`status`), §12.4 (`export`), §16, §17.4, §17.5,
  §18.2, §19.1, §19.4, §20.1, §20.2, §20.3, §21, §21.2 (all `report`). These are the citations the
  forwarding stub exists for. (13 of the 29.)

**Resolution model, stated once in the new skill and mirrored in the script header:**

> `§23.x` = this file. Every other `§N` (N ≤ 22) = `skills/ptp-telemetry/SKILL.md`, the substrate.
> Where a substrate section has itself been relocated to a sibling skill, the substrate keeps a
> **numbered forwarding stub** at that number, so the citation resolves in one hop from the substrate.

**The three invariants this slice was told to cite from the substrate are substrate, and stay put.**
`0044_01` (converged) classifies §17.0 (`banned-subtraction`), §17.1 (`aggregate-work-time`), §17.2
(`elapsed-wall-time`) and `## 19` (`data-quality-footer-obligation`) as **substrate**, not as
`report` leaf material: §17's `##` becomes a *retained substrate stub* under `0044_01`'s LR-5,
because it holds substrate subsections, so §17.0–§17.2 stay in `skills/ptp-telemetry/SKILL.md`
verbatim while only §17.3–§17.7 leave with `0044_08`; and §19's preamble stays whole, with only
§19.1–§19.5 leaving. So this file's most load-bearing citations — the banned
`wall − Σllm − Σtool` subtraction, the never-conflated work-vs-elapsed figures, and the mandatory
never-suppressed footer obligation — resolve **directly in the substrate with no hop at all**. They
are not forwarding cases and must not be described as any.

**Why the forwarding stub is nevertheless load-bearing rather than polite.** The *other* group above
is real: §8, §12.4, §16, §17.4, §17.5, §18.2, §19.1, §19.4, §20.1–§20.3, §21 and §21.2 are all leaf
sections a sibling extracts, and §19.1/§19.4 in particular sit directly beneath the substrate §19
this file also cites. Under the forwarding convention a bare `§20.1` is still a **substrate**
citation — resolving it is the substrate's business — so this file neither names nor depends on
`skills/ptp-telemetry-report/SKILL.md` or `skills/ptp-telemetry-status/SKILL.md`. The convention
removes a cross-slice dependency instead of hiding one, for the citations that actually have one.

**Assumption, and its blast radius if wrong.** The substrate keeps the path
`skills/ptp-telemetry/SKILL.md` and the numbering §1–§22 — which `0044_01`'s frozen-numbering rule
now guarantees outright rather than merely making likely. If it landed otherwise, the repair
is **one paragraph** in the new skill plus **one paragraph** in the script header — which is the
entire reason option A (convention block) beat option B (rewrite every citation) in the brainstorm.
`tasks.md` 7.4 makes the assumption a verified fact rather than a hope, by walking every distinct
`§N` in the new skill — subsections included — and confirming either a heading at that exact number
in the substrate **or**, for a subsection whose parent section a sibling has already extracted, the
enclosing `##` heading's retained stub, which is where `0044_01`'s rules put the one hop.

### 3.3 Interaction with `0044_01`'s anchor contract

`0044_01` adds anchor sentinels of the form
`<!-- ptp-telemetry:anchor id=<kebab-id> class=substrate|leaf [owner=<subcommand>] -->` above every
citable heading in `skills/ptp-telemetry/SKILL.md`, and binds every leaf slice — this one included —
with a five-rule *leaf reference contract*. Three of those rules bear on this slice, and each is
discharged explicitly rather than by assumption:

- **The anchor-carry obligation, and LR-5's stub form.** §23's sentinel is
  `id=analyze-methodology class=leaf owner=analyze`. §23 holds **no** substrate subsection, so it
  takes the *plain redirect stub* form, not the retained-substrate-stub form LR-5 imposes on §12,
  §13 and §17. The sentinel is **preserved** above the stub heading byte-identically — mechanically
  it is deleted with the extracted range and re-emitted by `tasks.md` 2.2, because it sits inside
  the range the extraction `sed` captures; that is a step the plan has to state, since losing it
  would leave `## 23` governed by §22's substrate region and silently reclassify the section under
  `0044_01`'s begin-only region rule. The same id, `analyze-methodology`, is additionally carried
  into the new skill's own header, as `0044_01` obliges an extracting slice to do, so an
  anchor-form citer resolves after the move.
- **LR-4 / declared dependencies.** The new skill opens with a *Substrate dependencies* list naming
  the anchored substrate contracts it relies on, so a later substrate edit can find this dependent
  by grep. `tasks.md` 1.2 carries the list.
- **LR-3 / citation form — a conflict this slice declared and `0044_01` has since resolved.** LR-3
  puts cross-file citations of an **anchored** section on the `` `ptp-telemetry` [anchor-id] ``
  form. This slice's 90 outbound citations become cross-file on extraction, and at the time this
  design was written only **15** of the 29 cited sections carried an anchor in `0044_01`'s
  then-60-anchor registry — so for the other **14** conversion was not merely expensive but
  *impossible*. That was recorded here as a blocking prerequisite on `0044_01`, naming two
  admissible amendments (widen the exemption, or mint the missing anchors).

  **`0044_01` actioned it in its post-convergence amendment (`0044_01/proposal.md` §*Amendment —
  post-convergence, in response to `0044_07`'s cross-slice recheck*, item 1; `0044_01/reviews/plan.json
  > amendments > XS-1`).** It took the minting path for the substrate subset and made the exemption
  explicit — and closed — for the rest:

  1. **Six anchors minted; the registry is now 66, not 60.** §9.1 `[receiver-artifacts-and-store]`,
     §9.6 `[raw-entry-envelope]`, §10.2 `[span-value-encodings]`, §10.3 `[span-kind-set]`,
     §10.5 `[raw-record-superset]`, §11.2 `[ledger-join-window-rules]`. These are exactly the
     substrate-classified members of the 14, and `0044_01/design.md` §3.2 now derives them from an
     **exhaustive** leaf→substrate audit of criterion (c) driven by this very section. All **21**
     anchored targets this file cites are therefore nameable in anchor form, and the new skill's
     LR-4 *Substrate dependencies* list names every one of them (`tasks.md` 1.2).
  2. **The remaining eight stay unanchored, and that is now stated to be correct rather than a
     gap.** §12.4 (`export`), §17.4, §18.2, §19.4, §20.1, §20.2, §20.3, §21.2 (all `report`) are
     private subsections of *sibling leaves*; anchoring one would publish a handle for another
     subcommand's private methodology to serve a single citer. LR-3 now carries an explicit,
     **closed third case** — a citation whose target carries no registered anchor keeps `§N` and
     resolves through frozen numbering plus the sibling's redirect stub — and because criterion (c)
     is exhaustive on the substrate side, that case can never swallow a substrate citation.

  **Net effect on this slice: nothing to re-plan.** The bare-`§N` form the relocated body keeps for
  those eight is LR-3 case 3, cited as designed; the 21 anchored targets are named in anchor form
  once, in the *Substrate dependencies* list, rather than 90 times inline — which is what preserves
  the verbatim relocation Alternative 2 exists to protect while still giving a later substrate edit
  a greppable dependent. The convention block stands as written; only `tasks.md` 1.2's dependency
  list and its accompanying note change, to name the six new anchors and to describe the eight as
  LR-3 case 3 rather than as an open conflict.

- **LR-1 and LR-2 are honoured unchanged**: this slice restates no substrate statement anywhere and
  creates no new licensed duplication — it moves the hard-rules bullets precisely so that no second
  copy of the wrapper set survives.

## 4. Dispatch topology

```
/ptp:telemetry analyze  ──►  commands/telemetry.md (router, still 7 subcommands)
                                   │  Step 1: analyze is the one arm that does NOT
                                   │          invoke ptp-telemetry
                                   ▼
/ptp:telemetry-analyze  ──►  commands/telemetry-analyze.md ──►  skills/ptp-telemetry-analyze
                                                                       │
                                                                       ▼
                                                     scripts/ptp-telemetry-analyze.js
                                                          (one executable copy)
```

**Three properties this topology is chosen to hold:**

1. **No behaviour divergence between the doors.** Both reach the same skill, which owns argument
   handling. `/ptp:telemetry-analyze epic:0032` must refuse exactly as `/ptp:telemetry analyze
   epic:0032` does — unsupported, writing nothing, never handed to `ptp-change-selector`. The
   *rule* lives in the skill; both command files cite it and neither re-specifies it.
2. **The subcommand count is unchanged.** A direct command file is not an eighth subcommand. Stated
   in the new command, in §23.10, and by leaving the router's "exactly seven subcommands" wording
   alone. The existing spec scenario *The command file counts seven subcommands consistently* stays
   true unedited.
3. **The router keeps its `analyze` arm.** Removing it would route `/ptp:telemetry analyze` to the
   "report any other subcommand as unsupported" path — a live spec scenario. The arm changes only its
   delegation target.

**Router edits are three, and all `analyze`-local:** the table row gains a delegation sentence, Step 1
gains the routing exception, Step 3's "The skill" becomes "The `ptp-telemetry-analyze` skill". The
frontmatter, `argument-hint`, seven-subcommand framing, Step 4, and the three `analyze` hard rules are
untouched — they describe the router, which this change does not alter, and they are what several spec
scenarios assert about. Sibling slices own everything else in that file.

**One residual staleness, named rather than left to be found.** The frontmatter `description` ends
*"Delegates all methodology to the shared ptp-telemetry skill."* After this slice that is true of six
arms and no longer of `analyze`. It is **deliberately not edited here**: that sentence is a
whole-router statement that every sibling leaf falsifies by the same word, so repairing it once per
leaf would mean seven conflicting edits to one line. It is `0044_09_telemetry-router-and-docs`'s to
rewrite when the last arm has moved. Nothing in the `telemetry` spec asserts that clause — the
scenarios assert that `analyze` *appears* in the `description`, which it still does — so the deferral
falsifies no requirement.

## 5. Single-source accounting

§23 pins two sets to **exactly two places** each:

| Set | Before | After |
|---|---|---|
| Wrapper set (`Agent`, `Workflow`, `claude_code.subagent_completed`) | §23.3 + script — **plus** a same-file restatement in the monolith's *Hard rules* | new skill §23.3 + new skill *Hard rules* (same file) + script → **two files** |
| Navigation no-ops (`cd`, `pushd`, `popd`) | §23.6 + script | new skill §23.6 + script → **two files** |

**The hard-rules bullets must move for this to hold.** In the monolith they are a same-file summary,
which the "two places" rule tolerates because a single file cannot disagree with itself across a
review. Left behind, they become a *different file* asserting the wrapper set — a second source, and
the exact failure §10.7 and §23.3 exist to prevent. Moving them is therefore a correctness
requirement of the split, not tidiness.

The replacement bullet in the substrate names the rules and restates none of them, which keeps the
substrate's *Hard rules* honest (a reader still learns `analyze` has hard rules and where they are)
without creating the duplicate.

**Verification is a grep, not a reading** (`tasks.md` 7.1–7.2): the two literals must each appear in
exactly two files under `skills/`, `commands/`, `scripts/`. `openspec/specs/telemetry/spec.md` names
them too, but a spec is the requirement, not an implementation copy — the distinction the repo already
draws everywhere else.

## 6. The script header

Only lines 1–26 change. The new text does two things the old text did not: it points at the skill
rather than a section of the monolith, and it **declares the `§` convention**, so a maintainer reading
comment `§10.6` at line 900 knows which file to open. Without that declaration the 34 unedited `§23.x`
comments and the ~20 `§9`–`§21` comments would silently mean two different files with no marker.

**A second declared conflict with `0044_01`, on the same footing as the LR-3 one (§3.3) — and
resolved the same way.** As originally converged, `0044_01`'s Goal 3 promised the citations stay
resolvable "across all eight following slices with **zero edits to either script**". Task 5 edits one
of them, so this slice recorded a second prerequisite on `0044_01`: narrow Goal 3 to what its own
`design.md` §5 already meant. A leaf cannot narrow a converged sibling's stated guarantee by argument
in its own design.

**`0044_01` actioned it in the same post-convergence amendment** (`0044_01/proposal.md` §*Amendment*,
item 2; `reviews/plan.json > amendments > XS-2`). Goal 3, its matching non-goal, `design.md` §5/§8,
the spec delta and the `§0.3` prose are all narrowed to the **citation-resolvability** guarantee —
"no `§N` token, no logic, no behavior, no executable line changes" — with a bounded, explicitly
sanctioned permission to repoint a script header's **file-identity** pointer when a slice genuinely
moves the file that header names. `0044_01/design.md` §5 now says so by name:

> Concretely this permits `0044_07` to repoint `scripts/ptp-telemetry-analyze.js`'s
> `Normative contract:` header at `skills/ptp-telemetry-analyze/SKILL.md` when it moves §23 there,
> and permits nothing else in that file.

and `0044_01`'s spec delta carries a matching scenario (*A relocation falsifies a script header's
file-identity pointer*). **Task 5 is therefore no longer an exception argued for here; it is the
single repoint `0044_01`'s Goal 3 explicitly permits.** The substantive case is unchanged and now
uncontested: `§N` resolvability holds exactly (not one of this file's 95 `§N` tokens is edited, and
every one still resolves), while what frozen numbering cannot preserve is a file-identity fact —
leaving the header pointing at `skills/ptp-telemetry/SKILL.md §23` would make it assert something
false about a section that is now a stub. `0044_01` still edits **zero** script lines itself; that
stronger slice-local property is its own success criterion 7 and is unaffected by this slice.

Everything below `'use strict';` is untouched, which makes the diff trivially reviewable and makes
`node --check` plus the two exit-code probes (`--bogus` → `2`, clean run → `0`) sufficient evidence
that behaviour is unchanged.

## 7. Spec deltas

Filed against **`telemetry`** only.

**ADDED — *The analyze methodology lives in its own skill and its own command*.** Records the new
arrangement as a requirement rather than an accident: the two new paths, the substrate's numbered
forwarding stub restating nothing, the citation convention, the script header pointer, the two-file
single-source rule, and the "two front doors, one subcommand" property.

**MODIFIED ×4** — each names the monolith as the methodology's home and would otherwise become false:

1. *A seventh /ptp:telemetry subcommand named analyze exposes the analysis engine* — "all of which
   live in `skills/ptp-telemetry/SKILL.md`'s analyze section" → the new skill.
2. *analyze is a subcommand rather than a report mode, for three recorded structural reasons* — names
   the monolith three times, **and** its *report is unchanged* scenario asserts the change's diff is
   "additive — one appended subsection and appended hard-rules bullets, with no section renumbered".
   That scenario describes `0039_02`'s diff. This change removes a subsection and removes hard-rules
   bullets, so **without this delta the change is spec-violating on arrival**. The replacement
   scenario asserts what actually matters and remains checkable: `report`'s methodology sections have
   no removed or reworded line.
3. *analyze creates no file, modifies no existing file, and deletes nothing* — its posture-wording
   scenario enumerates where the posture must appear.
4. */ptp:telemetry analyze is distinguished from the unrelated /ptp:analyze command* — same, and it is
   the requirement most at risk of being satisfied in the wrong file after a split.

**Untouched on purpose, each for a stated reason:**

- *analyze takes no selector…* — names `commands/telemetry.md`, which still carries the corrected
  no-selector enumeration. Nothing in it becomes false. The new command's own no-selector rule is
  covered by the ADDED requirement.
- The engine, wrapper, nesting, source-selection, arithmetic, and footer requirements — they
  constrain `scripts/ptp-telemetry-analyze.js` and the rendered output, neither of which changes.
- `openspec/specs/analyze/spec.md` — the existing requirement says in terms that it must not be
  modified, and a rename-shaped change is exactly when someone would.
- `openspec/specs/plugin-docs/spec.md` — README is `0044_09`'s; commands are auto-discovered, so no
  manifest requirement is engaged.

## 8. Rollback

Every change is additive-or-move within five files, none of which has runtime state:

1. Delete `skills/ptp-telemetry-analyze/SKILL.md` and `commands/telemetry-analyze.md`.
2. Restore §23 and the seven hard-rules bullets into `skills/ptp-telemetry/SKILL.md`, removing the
   stub and the pointer bullet.
3. Revert the three `analyze`-local edits in `commands/telemetry.md` and the header hunk in
   `scripts/ptp-telemetry-analyze.js`.
4. Delete the change folder.

No data migration, no store change, no version bump to unwind.

**Not by whole-file checkout.** `skills/ptp-telemetry/SKILL.md` and `commands/telemetry.md` are
shared with the epic's sibling leaves, which edit them on the same branch and are not committed
between slices. `git checkout -- <path>` on either would silently discard whatever a sibling had
already landed there. Rollback is therefore a **targeted reverse of this slice's own anchored
hunks** — inspect `git diff <path>` first, revert only the §23 stub, the hard-rules bullet swap, and
the three `analyze`-local router edits, and leave every other hunk alone. Only the two **created**
files (steps 1 and 3) may be removed outright, and only `scripts/ptp-telemetry-analyze.js` — which
no sibling touches — may be restored with `git checkout --`.
