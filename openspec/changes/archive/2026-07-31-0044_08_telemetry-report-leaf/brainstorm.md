# Brainstorm — 0044_08_telemetry-report-leaf

**Autonomous run.** Invoked from `/ptp:plan` as a per-slice member of `/ptp:plan-multiple` on epic
`0044`. No clarifying questions were asked; every ambiguity is resolved to the most reasonable
reading given the surfaces read below, and each such resolution is recorded under **Assumptions**.

## The request

Split the **report layer** out of the `ptp-telemetry` monolith into its own skill + command pair:

- **New** `skills/ptp-telemetry-report/SKILL.md` — holds the current `skills/ptp-telemetry/SKILL.md`
  **§§16–21** (723 lines, lines 1644–2366): the selector delegation and the literal `write`-keyword
  strip, the two never-conflated headline numbers and `concurrency_factor`, the breakdowns and top-N
  sinks and the per-iteration review view, the mandatory data-quality footer, the write posture and
  the two empty cases, and retention pruning.
- **New** `commands/telemetry-report.md` — a standalone `/ptp:telemetry-report` front door.
- **Modified** `commands/telemetry.md` — the `report` router arm rewired to the new skill.
- **Modified** `skills/ptp-telemetry/SKILL.md` — §§16–21 removed, pointers left behind.

Depends on `0044_01_telemetry-substrate-core`, which lands the shared substrate — including the
data-quality-footer **obligation** this slice instantiates. `telemetry.retentionDays` stays a
substrate config key; only the **pruning behaviour** moves.

## Surfaces read

| Path | What was read | Why it mattered |
|---|---|---|
| `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` | §§16–21 in full (1644–2366); the frontmatter `description`; `## Hard rules` (3364–3459); the section index | The material being moved, and the report-owned hard-rules bullets that must move with it |
| `E:\git\AlmogMaayan\ptp\commands\telemetry.md` | all 114 lines | The router: the seven-row table, Steps 1–4, and the report-owned hard rules |
| `E:\git\AlmogMaayan\ptp\skills\ptp-change-selector\SKILL.md` | §Role B (lines 134–136) | Names `telemetry report` as a set-capable consumer — decides whether this slice must edit it |
| `E:\git\AlmogMaayan\ptp\openspec\specs\telemetry\spec.md` | the requirement index; the four report requirements (2097, 2251, 2327, 2428, 2450, 2513) | Which existing requirements the split would falsify |
| `E:\git\AlmogMaayan\ptp\.claude-plugin\plugin.json`, `marketplace.json` | in full | Confirmed neither enumerates commands or skills — a new command needs no manifest entry |
| `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-07-30-0039_02_telemetry-analyze-subcommand\` | `proposal.md`, `effort.md` | The house pattern for a telemetry command/skill wiring slice, and the precedent for *reference a section by title when its number is not predictable* |

**Active-change listing** (supplied inline by the `/ptp:plan-multiple` parent, part f — not re-run,
because this run has created nothing under `openspec/changes/` at the time of reading):
`npx -y openspec list` → *"No active changes found."* `npx -y openspec list --specs` includes a
`telemetry` capability (42 requirements). Nothing collides with `0044_08_telemetry-report-leaf`.

## Current state, and the gap

`skills/ptp-telemetry/SKILL.md` is a **3,459-line** single source of truth spanning five distinct
concerns: the run ledger (§§1–8), the OTLP span layer (§§9–15), the report layer (§§16–21), the
Codex layer (§22), and the analysis engine (§23). Every consumer references it; nothing restates it.
That posture is right and is not in question — the file is simply too large for any one reader (human
or model) to load in order to answer a single-subcommand question, and every one of the epic's nine
slices is contending for edits to the same file.

The report layer is the **largest** of the leaves at 723 lines, and it is also the most
invariant-dense: it carries the one **banned** arithmetic form in the whole contract
(`wall − Σllm − Σtool`), the one **irreversible deletion** in the whole contract (retention pruning),
and the one **forbidden adjective** in the whole contract (`report` is never called "read-only", not
even qualified). Those three are exactly the properties a careless move would round off.

The gap is purely structural. **No behaviour changes.** A user who runs `/ptp:telemetry report` after
this slice sees byte-identical output to before it.

## The hazards, named before the options

Naming these first, because they are what actually decide between the options.

1. **Cross-reference breakage — inbound.** §23 (analyze) references `§16.2`, `§17.0`, `§17.1`,
   `§17.2`, `§17.4`, `§19`, `§19.1`, `§20.1`, `§20.2`, `§21` by number. So do four `## Hard rules`
   bullets. So does `openspec/specs/telemetry/spec.md`. Deleting §§16–21 outright breaks every one
   of them.
2. **Cross-reference breakage — outbound.** §§16–21 reference §1, §2, §3, §3.2, §4, §5, §6.2, §8,
   §9.7, §10.1, §10.2, §10.4, §10.5, §10.6, §11, §11.4, §12.1, §12.2, §22, §23 — sections that
   **eight sibling slices are concurrently moving** to skills whose section numbers cannot be known
   from here.
3. **Concurrent edits to two shared files.** All nine slices edit `skills/ptp-telemetry/SKILL.md`
   and `commands/telemetry.md`. Renumbering anything, or rewriting a shared string like the
   frontmatter `description`, is a nine-way collision.
4. **Two front doors, one behaviour.** `/ptp:telemetry report` and `/ptp:telemetry-report` must not
   drift — most dangerously on the `write` strip, where a mis-parse in one direction loses the report
   and in the other writes a file the user did not ask for.
5. **Silent posture homogenisation.** The move is a bulk copy; the single easiest mistake in the
   whole slice is letting "creates no file, modifies no existing file, and deletes only aged raw
   files" become "read-only" in a new file's frontmatter, where it reads perfectly naturally.

## Options considered

### Option A — new skill + new command, router arm delegates, monolith keeps §§16–21 as pointer stubs *(recommended, chosen)*

The six section headings **stay** in the monolith with their numbers, each body replaced by a short
pointer naming the new skill and publishing an explicit **number mapping** (`§16 → §1 … §21 → §6`,
subsection suffix preserved: `§17.4 → §2.4`). The new skill additionally annotates each of its six
headings with its pre-split number, so the mapping is discoverable from either end.

- **Hazard 1 (inbound refs):** solved without editing a single referring site. Every pre-split
  `§17.4` resolves in one hop, including references carried into sibling skills by slices running
  concurrently right now.
- **Hazard 2 (outbound refs):** solved by a stated rule — **every reference leaving this skill is by
  owning-skill name + section *title*, never by number.** This is the same discipline
  `0039_02_telemetry-analyze-subcommand` adopted when it had to cite a section a sibling slice was
  writing.
- **Hazard 3 (concurrency):** nothing is renumbered; §22 and §23 keep their numbers; the frontmatter
  `description` is not touched (left to `0044_09`, which reconciles it once instead of nine times).
- **Hazard 4 (two front doors):** structural, not promised — both front doors are thin wrappers that
  pass `$ARGUMENTS` through verbatim to **one** skill, and **neither parses `write`**. The strip
  happens inside the skill, before `ptp-change-selector` sees anything.
- **Hazard 5 (posture):** mitigated by pinning the exact posture sentence as a task deliverable, by
  a hard rule in both new files, by a spec scenario, and by a verification grep over `read-only`.

Risk: low. Effort: high in volume, low in judgment. Reversibility: total (nothing executable
changes, nothing is deleted from the store). Blast radius: four files, zero behaviour.

### Option B — delete §§16–21 outright and rewrite every referring site

Rejected. It is the "clean" option only if you ignore who else is editing. It would require touching
§23 (which `0044_07` is concurrently **moving**), four hard-rules bullets that neighbour analyze
bullets, and the spec — turning a self-contained slice into a nine-way merge problem. It also buys
nothing a pointer stub does not: the stub costs six headings and about a dozen lines in a file the
epic is shrinking by 723.

### Option C — skill only, no standalone command (`/ptp:telemetry report` stays the sole front door)

Rejected, but it is the closest call. It is genuinely less surface: one file instead of two, no
two-front-door drift risk at all. It is rejected because the epic's stated shape is **one skill *and*
one command per subcommand**, and because a skill with no command of its own is reachable only
through a router the epic is trying to thin out. Adopting C here would also make this leaf the only
odd one of the eight, which is a worse outcome than the drift risk — and the drift risk is closed
structurally by both front doors delegating to the same skill without parsing anything.

### Option D — move the report material into the *command* file and keep no skill

Rejected outright. `commands/*.md` in this repo are thin wrappers by contract (`commands/telemetry.md`
says so in its own text); 723 lines of normative methodology in a command file inverts the pattern
every other ptp surface follows, and leaves the router arm with nothing to delegate to.

### Option E — split §§16–21 further (e.g. a separate `ptp-telemetry-report-retention` skill)

Rejected as over-decomposition. Retention is 73 lines that exist **only** as an effect of `report`;
separating them would put the epic's one irreversible deletion behind an extra hop from the only
command that triggers it, and would need a second pointer stub for no reader benefit. YAGNI.

## Chosen design

**One skill, two front doors, six pointer stubs, zero behaviour change.**

```
  /ptp:telemetry-report  ──┐
  (commands/telemetry-report.md)
                           ├──► skills/ptp-telemetry-report/SKILL.md  (§§1–6, ex §§16–21)
  /ptp:telemetry report  ──┘         │
  (commands/telemetry.md, Step 2)    │  reads by title, never by number
                                     ▼
                          skills/ptp-telemetry/SKILL.md  (substrate: config incl.
                          telemetry.retentionDays, store layout, ledger, spans.csv,
                          the data-quality-footer obligation, the Codex contract)
```

**The five permitted classes of edit to the moved prose.** Everything else is preserved word for
word. Naming them exhaustively is the mechanism that makes "verbatim" checkable:

1. **Section renumbering** — `§16→§1, §17→§2, §18→§3, §19→§4, §20→§5, §21→§6` (`n − 15`), with the
   subsection suffix preserved (`§17.4 → §2.4`).
2. **Internal cross-reference renumbering** — the same mapping applied to references between the six
   moved sections.
3. **Outbound cross-reference retargeting** — a reference to material staying in the substrate (or
   moving to a sibling skill) is rewritten as owning-skill name + section **title**, with the number
   dropped.
4. **Footer citation** — §19's opening rationale, to the extent `0044_01` hoisted it into a shared
   footer obligation, is **cited by title** rather than restated; §19's five report-specific items
   are preserved in full.
5. **Scope-word rebinding** — "this skill", "§16–§21", "elsewhere in this skill" rebind to the new
   file (e.g. §21's title *"the one deletion in this skill"* becomes *"the one deletion in the
   telemetry contract"*, which is both true and unambiguous after the split).

**Reference retargeting is not a methodology change.** This is stated as a rule because it is the
line the slice's OUT-of-scope boundary actually runs along: §19.3's Codex line asks whether *"the
installed `skills/ptp-telemetry/SKILL.md` carries a Codex telemetry contract"* — after the split the
same question is asked of the substrate skill by name. The predicate, the table's seven rows, and
every verdict string are untouched; only the file the question points at is.

## Assumptions (recorded rather than asked)

1. **`0044_01` leaves the substrate skill at `skills/ptp-telemetry/SKILL.md` under the name
   `ptp-telemetry`.** Every outbound reference is written by skill name + title, so if the substrate
   is renamed the reconciliation is a name substitution in one file, not a re-derivation.
2. **`0044_01`'s footer obligation exists and is citable by title.** Task 1 gates on it and STOPs if
   it is absent, rather than silently duplicating the rationale — the same gate shape `0039_02` used
   for its engine dependency.
3. **The substrate keeps the receiver's calendar-date basis for raw filenames.** §21.1's cutoff
   reads it from there by reference and restates it nowhere, exactly as today.
4. **Leaf skills number their own sections from 1.** The pointer stub + heading annotation make this
   safe regardless of what the siblings choose; if a sibling picks identity numbering instead, the
   mapping block is the one place to reconcile.
5. **The frontmatter `description` of the monolith is `0044_09`'s to reconcile.** Nine slices editing
   one string is a nine-way collision for zero reader benefit while the pointer stubs keep every
   reader correctly routed in the interim.
6. **`skills/ptp-change-selector/SKILL.md` needs no edit.** Its §Role B entry names
   `telemetry report`, and `/ptp:telemetry report` continues to work unchanged, so the line stays
   literally true. The new `/ptp:telemetry-report` is the same consumer under a second name.
7. **No README, no version-history, no manifest edit.** Documentation surfaces are `0044_09`'s. The
   manifests carry only a version and enumerate no commands or skills (verified), so a new command
   file needs no registration.
8. **Spec deltas are ADDED, never MODIFIED.** No existing requirement becomes false — they are
   behavioural and behaviour is unchanged — and ADDED-only deltas cannot collide with eight
   concurrent siblings editing the same capability.

## Risks and how each is handled

| Risk | Handling |
|---|---|
| A moved invariant is paraphrased "for clarity" | The five permitted edit classes are exhaustive; anything else is a defect. Verification reads the banned-subtraction, union-wall-time, footer, posture, and pruning-candidate blocks against the pre-split text. |
| `report` gets called "read-only" in a fresh frontmatter | Hard rule in both new files, spec scenario, and a `grep -n "read-only"` verification whose every hit must be about `status` or `analyze`. |
| The two front doors drift | Neither parses `write`; both pass `$ARGUMENTS` through verbatim to one skill. Drift would require deliberately adding parsing to a wrapper. |
| A pre-split `§17.4` reference stops resolving | Pointer stubs retain the six headings and publish the mapping; the new skill annotates each heading with its pre-split number. Checked from both ends. |
| An outbound `§10.2`-style reference survives the move and later breaks | Verification grep: outside the six heading annotations and the one migration note, every `§N` in the new skill has `N ∈ 1..6`. |
| Sibling slice renumbers the monolith | Not possible from this slice, and this slice renumbers nothing. §22 and §23 keep their numbers — asserted in verification. |
| `0044_01` has not landed | Task-1 gate STOPs with a named reason. |
| Retention is moved but `telemetry.retentionDays` is duplicated into the new skill | The key's resolution stays in substrate and is cited; verification greps the new skill for a restated default. |

## Success criteria

1. `/ptp:telemetry report [write] [selector]` and `/ptp:telemetry-report [write] [selector]` produce
   identical behaviour, and neither command file parses `write`.
2. `skills/ptp-telemetry-report/SKILL.md` carries §§1–6 with every invariant preserved: the banned
   `wall − Σllm − Σtool`, the union-not-critical-path wall time, `concurrency_factor` never phrased
   as a count of agents, the phase/`agent_role`/`span_kind` and `tool_class` breakdowns with
   `(unclassified)` never merged into `other`, the three `N = 10` lists, the derived per-iteration
   review view, the five footer items, the two empty cases, and the exact pruning candidate rule.
3. The exact sentence *creates no file, modifies no existing file, and deletes only aged raw files*
   appears in both new files; the phrase "read-only" appears nowhere in reference to `report`.
4. `skills/ptp-telemetry/SKILL.md` retains `## 16.`–`## 21.` as pointer stubs with the number
   mapping; `## 22.` and `## 23.` keep their numbers; the file shrinks by ~700 lines.
5. Outside the heading annotations and the migration note, every `§N` in the new skill has
   `N ∈ 1..6`.
6. `git diff HEAD --name-only` lists exactly four tracked paths and does **not** list `README.md`,
   either manifest, or `skills/ptp-change-selector/SKILL.md`.
7. `npx -y openspec validate 0044_08_telemetry-report-leaf --strict` passes.
