# Brainstorm — 0044_06_telemetry-export-leaf

Extract the `export` subcommand's contract out of the `ptp-telemetry` monolith into its own
command + skill pair, leaving a pointer behind.

Part of splitting "split the ptp-telemetry monolith into one skill + one command per subcommand" into
slices `0044_01_telemetry-substrate-core`, `0044_02_telemetry-status-leaf`,
`0044_03_telemetry-setup-leaf`, `0044_04_telemetry-start-leaf`, `0044_05_telemetry-stop-leaf`,
`0044_06_telemetry-export-leaf`, `0044_07_telemetry-analyze-leaf`, `0044_08_telemetry-report-leaf`,
`0044_09_telemetry-router-and-docs`. This slice depends on `0044_01_telemetry-substrate-core`.

---

## Context explored

| Surface | What is there today |
|---|---|
| `skills/ptp-telemetry/SKILL.md` | 3459 lines, 23 numbered sections. `## 12. export` spans lines 1023–1185 with six subsections: 12.1 raw-store mutability, 12.2 one command/no flag/no selector, 12.3 determinism, 12.4 torn lines, 12.5 refuses while the receiver is live, 12.6 running it. |
| `commands/telemetry.md` | 114 lines. A seven-arm router: step 1 invokes the `ptp-telemetry` skill "naming the subcommand"; steps 2–3 are `report`- and `analyze`-specific pass-through rules; `## Hard rules` carries two `export` rules. |
| `scripts/ptp-otel-sink.js` | 3049 lines. Owns `export` end to end (`node scripts/ptp-otel-sink.js export --repo <root>`), emitting one JSON object with `action` ∈ `exported`/`refused`/`aborted`/`noop`/`failed`. **Out of scope for this slice.** |
| `openspec/specs/telemetry/spec.md` | The `telemetry` capability, 42 requirements. `export`'s behavior is specced by *export re-derives every span CSV deterministically from the raw store* (line 1343) and *The raw store is append-only, immutable, and written only by the receiver* (line 1284). |

`export` is the cleanest leaf in the epic: **one caller** (`/ptp:telemetry export`), **one refusal**
(a live receiver → name `/ptp:telemetry stop`), **no flag, no argument, no selector**, and no
behavioral overlap with `report` or `analyze`. Nothing else in the pipeline invokes it — it is
user-initiated only, and no auto-start preamble reaches it.

The gap is purely one of *location*: the contract a reader needs in order to reason about `export`
is buried at §12 of a 3459-line document that also holds config resolution, the ledger, the receiver,
the report engine, and the analysis engine. Reading `export` today means loading all of it.

## Assumptions (autonomous mode — recorded rather than asked)

1. **§12.1 belongs to the substrate, not to this leaf.** The raw store's append-only/immutable/
   single-writer contract binds the *receiver* first and `export` second, so `0044_01` lands it. This
   slice therefore extracts **§12.2–§12.6** and *cites* the substrate for §12.1's content. A
   deterministic fallback (below) covers the case where `0044_01` left §12.1 physically in place.
2. **`/ptp:telemetry export` keeps working.** The brief says "rewire the router arm", not "remove
   it". Both entry points reach the same skill and behave identically.
3. **README and the two `scripts/*.js` files are not touched.** README's telemetry chapter is
   `0044_09_telemetry-router-and-docs`'s; the executable is explicitly out of scope.
4. **No behavior changes at all.** Every clause of §12.2–§12.6 survives with its meaning intact. This
   is a relocation, not a rewrite.

---

## The problem that decides the design: dangling `§12.x` citations

`§12.x` is cited from **eleven** places outside §12 itself, and every one of them is a problem:

| Citing file | Citations | Whose territory |
|---|---|---|
| `scripts/ptp-otel-sink.js` | §12.1, §12.4 (×2), §12.5 (×2), §12.6, §12.2, §12 | **Out of scope** — must keep resolving forever |
| `scripts/ptp-telemetry-analyze.js` | §12.4 (×3) | **Out of scope** — same |
| `skills/ptp-telemetry/SKILL.md` §10 | §12.1 (line 683) | `0044_01` |
| `skills/ptp-telemetry/SKILL.md` §14 | §12.5 (line 1452) | `0044_04`/`0044_05` |
| `skills/ptp-telemetry/SKILL.md` §16, §21 | §12.1, §12.2 (lines 1703, 2335, 2347) | `0044_08` |
| `skills/ptp-telemetry/SKILL.md` §23 | §12.4 (lines 2799, 2805, 3235) | `0044_07` |
| `skills/ptp-telemetry/SKILL.md` Hard rules | §12.1, §12.5 (lines 3382, 3393) | `0044_09` |

Two hard constraints fall straight out of that table:

- **The scripts must keep resolving.** They ship, they are out of scope, and a comment that points at
  a section which no longer exists anywhere is a permanent papercut for the next reader of the sink.
- **Every remaining in-monolith citation sits in a section a *concurrently planned sibling* owns.**
  Editing those lines is how this slice manufactures merge conflicts with seven other slices.

## Options considered

### Option A — Pointer stub carrying a provenance map (**recommended, chosen**)

`## 12. export` survives in the monolith as a short stub: one sentence saying the contract moved,
the destination command and skill named, and a **provenance map** table — `§12.1 → the substrate's
raw-store contract`, `§12.2 → ptp-telemetry-export §1`, … `§12.6 → ptp-telemetry-export §5`. The new
skill renumbers its own sections `§1`–`§5` and carries the *same* map so the lookup works from either
end. **No citation anywhere else is touched.**

- Every existing `§12.x` — in the two scripts, in the seven sibling-owned monolith sections —
  resolves in exactly one hop, forever.
- Zero edits inside sibling territory ⇒ zero manufactured merge conflicts.
- Retargeting the citation sites to their final wording stays available to `0044_09`, which owns the
  monolith's end state; nothing this slice does blocks it.
- Cost: one hop of indirection, and a stub that `0044_09` may later shrink further. Cheap, honest,
  and reversible.

### Option B — Retarget every citation now

Rewrite all eleven citations to name the new skill and its new section numbers.

- Rejected on two independent grounds, either of which is sufficient: it edits `scripts/*.js`, which
  the slice brief puts **out of scope**; and it edits seven sibling-owned monolith sections while
  those siblings are being planned and applied.

### Option C — Keep the `§12.x` numbering inside the new skill

The new skill's headings are literally `§12.2 … §12.6`, so every citation resolves without a map.

- Rejected: a standalone five-section document whose first section is numbered "12.2" is
  self-evidently a fragment, which is precisely the confusion the split exists to remove. It also
  still needs a stub for §12.1, so it does not even avoid the map — it just hides the seam.

### Option D — Delete §12 outright and let `0044_09` sweep

- Rejected: it leaves the tree in an interim state (after this slice, before `0044_09`) where shipped
  script comments point at nothing. Interim states are shipped states in this repo — each slice lands
  on its own PR.

### Option E (command surface) — Skill only, no new command

Add `skills/ptp-telemetry-export/SKILL.md` and leave `/ptp:telemetry export` as the only front door.

- Rejected: the epic's shape is *one skill + one command per subcommand*, and a leaf with no command
  file would leave `0044_09` to invent it later. Adding both now keeps the slice independently
  shippable and consistent with its siblings.

---

## The chosen design

### 1. `skills/ptp-telemetry-export/SKILL.md` — the new single source of truth

Frontmatter `name: ptp-telemetry-export` plus the repo's characteristic long, contract-enumerating
`description` (matching `ptp-backlog-continue`'s shape: what it owns, and what it explicitly
delegates). Sections, renumbered from §12.2–§12.6 with content preserved clause for clause:

| New | From | Content |
|---|---|---|
| `## 1. One command, no flag, no selector` | §12.2 | Global re-derivation; `export --rebuild` / `export <selector>` rejected, modifying nothing; the "why global" impossibility argument; inputs and outputs; the complete-partition rule judged by where a record *now* resolves; re-attribution as a CSV-level outcome only. |
| `## 2. Determinism` | §12.3 | The total ordering (`start_ts`, `span_id`, `trace_id`, serialized row; empty before non-empty, one comparison rule); "an unchanged store" needing no qualification; the staged temp-file + single replace-rename; directory order compared on the directory key alone; the store-policy write and its ordering after the gates. |
| `## 3. Torn lines` | §12.4 | Trailing skipped, interior skipped **and counted**, unrecognized kind skipped; the honest statement that a torn entry is unrecoverable telemetry loss bounded to one record, and the fresh-line rule that stops it spreading. |
| `## 4. It refuses while the receiver is live` | §12.5 | The pre-read identity probe; refuse non-fatally naming `/ptp:telemetry stop`, stopping nothing; the deliberately looser-than-`start` match rule and why; which ports are probed and the recorded residual limit; the check-at-an-instant framing, the stage-everything-then-probe-once-then-rename-all ordering and its abort; the honest residual window; the four things deliberately not built (no CSV-writer lock, no control request, no snapshot ordering rule, no monotonic-visibility invariant); the recovery sequence with its precondition. |
| `## 5. Running it` | §12.6 | The `node <plugin>/scripts/ptp-otel-sink.js export --repo <repo root>` invocation, the five `action` values, relay-the-message-and-stop, and the `failed` staging-vs-publish distinction. |

Plus two short framing sections that are *new prose about old facts*, not new contract:

- **`## Purpose`** — what `export` is (a rare, user-initiated repair-and-reconcile operation), and the
  explicit statement that it **cites** rather than restates: the raw store's append-only/immutable/
  single-writer contract, the span record and its 26 columns, the two mapping tables, and the ledger
  join all live in the substrate; the derivation itself lives in `scripts/ptp-otel-sink.js`.
- **`## Section provenance`** — the `§12.x → §N` map, so a `§12.4` citation in the sink lands
  correctly.

**The forward-reference rule.** The skill names `/ptp:telemetry stop` (a command, which exists both
before and after this epic) and never a sibling skill's *file path* (`skills/ptp-telemetry-stop/…`)
that may not exist when this slice lands. Substrate contracts are cited by **contract name plus the
substrate skill's name**, never by section number, because the substrate's numbering is `0044_01`'s to
choose and this slice must not guess it.

### 2. `commands/telemetry-export.md` — the direct front door

Modelled on `commands/version.md` and `commands/master.md` (the no-argument precedent):
`argument-hint: "(no arguments — export is global and re-derives every spans.csv)"`, a framing
paragraph, `## Steps` whose first step invokes the `ptp-telemetry-export` skill and whose last step
STOPs at the skill's terminal state, and `## Hard rules` carrying only the rules that are *about the
command surface* — takes no flag/argument/selector, refuses while a receiver is live and stops
nothing, never touches `raw/`, no branch guard, no `openspec validate`, no git write, no auto-start
preamble. It restates no methodology.

### 3. `commands/telemetry.md` — the arm rewire, and nothing else

Step 1 gains one `export`-specific sub-bullet: route `export` to the **`ptp-telemetry-export`** skill
rather than to `ptp-telemetry`. Deliberately arm-local — the table row, the two `export` hard rules,
and the frontmatter `description` all stay **true** after the move (the arm still exists and still
behaves identically), so none of them is touched. Seven siblings will edit this same file; a
one-bullet addition is the smallest conflict surface available.

### 4. `skills/ptp-telemetry/SKILL.md` — the stub, and one surgical frontmatter edit

`## 12. export` becomes the pointer stub + provenance map. The frontmatter `description` loses exactly
the clause `and the global export that re-derives from it` — **not** cosmetic: skill descriptions are
what routing reads, so a monolith still advertising ownership of `export` can pull export work back
into the document that no longer holds its contract. One clause, surgically removed; everything else
in that description is another slice's to trim.

### 5. The §12.1 fallback — deterministic, never lossy

> **SUPERSEDED — do not implement this section.** It assumes `0044_01` lands a *separate* substrate
> skill file. The converged `0044_01` does not: it classifies §12.1 `class=substrate` **in place**
> inside `skills/ptp-telemetry/SKILL.md`, so the monolith *is* the substrate and both branches below
> are wrong — one would delete the contract from its only home, the other would renumber it in breach
> of frozen numbering. The disposition is unconditional retention in place; see `design.md` §4.

At apply time, check whether the substrate skill already carries the raw-store
append-only/immutable/single-writer contract:

- **It does** (the expected case, `0044_01` having landed) → §12.1's text is dropped from the
  monolith and the stub's map points `§12.1` at the substrate.
- **It does not** → §12.1's text is **left in the monolith** as its own top-level section (retitled,
  not deleted, not copied into the export skill), and the stub's map points `§12.1` there.

Never into the export skill, because the contract binds the receiver as much as `export`; and never
deleted, because deletion is the only irreversible outcome. Both branches leave exactly one copy.

## Risks

| Risk | Handling |
|---|---|
| A clause of §12.2–§12.6 is silently dropped in the move | Verification greps for distinctive phrases from each subsection ("no flag and no argument", "empty values ordering before non-empty", "skipped and counted", "the token cannot match", "aborts", the five `action` values) in the new skill, and their absence from the monolith. |
| A clause is *duplicated* — left in the monolith and copied | Same greps, run in both directions: present in the new skill, absent from the monolith outside the stub's map. |
| `0044_01` has not landed when this applies | The dependency is declared. The §12.1 fallback makes the slice correct either way rather than dependent on the ordering holding. |
| Merge conflict with a concurrently applied sibling | Every edit outside the new files is minimal and arm-local: one bullet in the router, one clause in the monolith frontmatter, one section replaced in the monolith. No sibling-owned section is touched. |
| A reader follows `§12.4` from the sink and lands nowhere | The stub + the map in both documents. This is the constraint that chose Option A. |
| The new skill drifts from the sink's behavior | It delegates: the derivation, the ordering implementation, and the probe are the sink's. The skill states the contract the sink implements and cites the file by path. |

## Success criteria

1. `skills/ptp-telemetry-export/SKILL.md` and `commands/telemetry-export.md` exist and carry §12.2–§12.6's contract with no clause lost.
2. `skills/ptp-telemetry/SKILL.md` holds a `## 12. export` pointer stub with a provenance map and no copy of the moved contract.
3. `/ptp:telemetry export` and `/ptp:telemetry-export` both reach `ptp-telemetry-export` and behave identically.
4. Neither `scripts/ptp-otel-sink.js`, `scripts/ptp-telemetry-analyze.js`, nor `README.md` is modified.
5. Every `§12.x` citation in the repo still resolves, in at most one hop.
6. `npx -y openspec validate 0044_06_telemetry-export-leaf --strict` passes.
