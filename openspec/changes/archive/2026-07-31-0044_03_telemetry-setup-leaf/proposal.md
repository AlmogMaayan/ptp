# 0044_03_telemetry-setup-leaf

## Why

`skills/ptp-telemetry/SKILL.md` is a 3459-line monolith holding every `/ptp:telemetry` subcommand's
contract at once, so any reader or editor of one subcommand must load all seven. `setup` is the
cleanest first cut: it is a contiguous block (§13), it is the one confirm-first writer with a
self-contained write set, and no other subcommand calls it.

## What Changes

- **Add** `skills/ptp-telemetry-setup/SKILL.md` holding §13's **leaf** subsections — §13.1 (the
  target file and the already-tracked refusal), §13.3 (merge semantics), §13.4 (the confirm-first
  ordering across the credential and both `.gitignore` files), and §13.5 (the `setup-plan` /
  `setup-apply` invocations). It opens with the *Substrate dependencies* anchor list `0044_01`'s
  **LR-4** requires. **§13.2 is not moved**: `0044_01` classifies it `class=substrate` (anchor
  `telemetry-env-keys`), so the eight-key `env` table stays in the monolith and the leaf cites it.
- **Add** `commands/telemetry-setup.md`, a thin command (`/ptp:telemetry-setup`) that invokes that
  skill, takes no argument, and restates no methodology.
- **Modify** `skills/ptp-telemetry/SKILL.md`: §13 becomes the **retained substrate stub** `0044_01`'s
  **LR-5** prescribes — the `## 13.` heading and its number kept, its anchor sentinel flipped to
  `class=substrate`, **§13.2 kept beneath it** — verbatim but for the one citation conversion below —
  plus one added line pointing at
  `ptp-telemetry-setup`. Only §13.1/§13.3/§13.4/§13.5 leave. The extraction turns **five** formerly
  in-file pointers cross-file, in two directions. **Four stay in the monolith and point into the
  leaf** — lines 190, 637, 3447, and **1256, which sits inside the retained §13.2 itself** — all
  target §13.4 and all convert to `` `ptp-telemetry-setup` [setup-consent-scope] `` per LR-5. **One
  travels into the leaf and points back** — line 1304, inside the moving §13.5, which cites the
  staying §13.2 and becomes `` `ptp-telemetry` [telemetry-env-keys] ``. The two targeting §13.2
  (lines 806, 1534) and the one targeting `§13` from inside §22.3 (line 2455) stay on the `§N`
  form, because the retained stub keeps their targets live in this file.
- **Modify** `commands/telemetry.md`: the `setup` dispatch arm now routes into `ptp-telemetry-setup`
  instead of `ptp-telemetry`; the two `setup` hard-rule bullets collapse to one delegation bullet
  that keeps the confirm-first and never-automatic invariants; the branch-guard bullet's
  `setup`-specific clause moves to the leaf.
- **Modify** `skills/ptp-config/SKILL.md`: the citation `0044_01` leaves at
  `` `ptp-telemetry` [setup-merge-semantics] `` has its **skill name** repointed to
  `ptp-telemetry-setup`; the anchor id is unchanged.
- **Modify** `skills/ptp-run-at-model/SKILL.md`: **one** citation is repointed — the
  `` [setup-methodology] `` one, which gains the skill name `ptp-telemetry-setup`. The
  `` [telemetry-env-keys] `` citation is **left naming `ptp-telemetry`**, because §13.2 stays
  substrate, and both `` [auto-start-preamble] `` citations are untouched.
- **Verify, not modify** `scripts/ptp-otel-sink.js`: every `/ptp:telemetry setup` remediation string
  stays accurate because the router arm stays valid, so none is changed.
- Not breaking. `/ptp:telemetry setup` keeps working, unchanged, and the sink script's behavior,
  verbs, arguments, and JSON results are untouched.

## Context

`commands/telemetry.md` is a 114-line router that dispatches seven subcommands — `status`, `report`,
`analyze`, `setup`, `start`, `stop`, `export` — into the single `ptp-telemetry` skill, restating none
of its methodology. That skill has since grown to 3459 lines across 23 numbered sections plus a
96-line `## Hard rules` block: the run ledger (§§1–8), the span layer (§§9–15), the report layer
(§§16–21), Codex telemetry (§22), and the analysis engine (§23). Epic **0044** splits it into one
skill + one command per subcommand across nine slices; this slice takes `setup`.

`setup`'s material is §13 (lines 1188–1310 of `skills/ptp-telemetry/SKILL.md`), five subsections
covering what it writes and where (§13.1), the exactly-eight-key `env` block (§13.2), the merge
semantics (§13.3), the confirm-first ordering across the credential and both `.gitignore` files
(§13.4), and the two `scripts/ptp-otel-sink.js` invocations that implement it (§13.5). **Four of the
five are this slice's to take.** `0044_01_telemetry-substrate-core` — whose plan review has
**converged**, so its decisions are settled input here rather than a concurrent unknown — classifies
§13.2 `class=substrate` (anchor `telemetry-env-keys`) because two substrate rules depend on it:
§10.4's Bash-command column is populated "only when `OTEL_LOG_TOOL_DETAILS` is set", and §15.2 *is*
the gate over those keys. A substrate rule may not depend on a leaf, so the key table stays.

The same sibling settles the Codex step. §22 in its entirety is `class=substrate`, and §22.3
(`codex-consent-record`) is named there as one of the "leaf-facing subsections that **stay**
substrate". So this slice does not carve §22.3 up: the Codex step's contract *and* its procedure stay
in the monolith, and the leaf reaches them by anchor.

The gap this slice must not open is referential. `0044_01` freezes every section number and converts
cross-file citations to registered anchors; **LR-3** requires the anchor form for cross-file
citations, **LR-4** requires each extracted leaf to open with a *Substrate dependencies* anchor list,
and **LR-5** requires that a leaf `##` holding a substrate `###` — §13 is one of exactly three — be
retained as a substrate stub rather than deleted. Prose references have no compiler, so each of those
rules is a real obligation on this slice and not a stylistic preference. `setup` is also the single
exception to ptp's never-write-a-Claude-Code-setting rule, so a relocation that drops or reorders one
clause of §13.4's write ordering would turn a real never-briefly-tracked guarantee into a false one
with nothing to catch it.

## Goals

- `skills/ptp-telemetry-setup/SKILL.md` contains **every step of `setup`'s procedure that `0044_01`
  classifies as leaf** — §13.1, §13.3, §13.4, §13.5 — so no leaf-owned step of performing `setup` is
  defined elsewhere. Per **LR-1** it restates no substrate statement and cites anchors instead, and
  per **LR-4** it opens with a *Substrate dependencies* list naming every anchor it relies on:
  `telemetry-env-keys` (the eight keys), `store-layout` / `receiver-write-path`,
  `otel-attribute-mapping` / `tool-class-mapping`, `sink-lifecycle` / `lifecycle-status-read`,
  `auto-start-preamble`, and `codex-telemetry` / `codex-canonical-rendering` /
  `codex-consent-record`. Two of those are depended on by the procedure rather than offered as
  context: `telemetry-env-keys`, which is *what* `setup` writes, and `codex-consent-record`, which is
  the whole of the second step.
- `/ptp:telemetry setup` and `/ptp:telemetry-setup` are two entry points onto one behavior: same
  prompts, same diff, same writes, same refusals.
- Every existing `§13.x` and anchor citation still resolves after the change — directly, because the
  leaf keeps the numbers `0044_01` froze and carries the anchor ids unchanged; through the retained
  §13 substrate stub, which still holds §13.2 and names the leaf; or by a skill-name repoint, for the
  two anchor citations whose target this slice moves.
- The consent record's seven managed keys are stated in exactly one **prose** file in the repository
  (`scripts/ptp-otel-sink.js`'s own key constants are the implementation, not a second prose source).
- `setup`'s observable behavior is byte-identical: the same eight keys, the same values, the same
  confirmation prompt semantics, the same ordering, the same redaction, the same refusal paths.

## Non-goals

- Changing **what** `setup` writes — the eight `env` keys, their values, the credential mint, either
  `.gitignore` reconciliation, or the target file.
- Changing the confirmation prompt semantics, or adding a non-interactive / `--yes` / `--force` mode.
- Changing the never-write-a-user-global-Codex-config rule, the canonical `-c otel.*` rendering
  (§22.2), or the consent record's shape. **§22 is not edited at all by this slice** — not its
  classification, not its numbering, and not one paragraph of §22.3.
- Any behavioral change to `scripts/ptp-otel-sink.js` — its `setup-plan`, `setup-apply`,
  `codex-setup-plan`, and `codex-setup-apply` verbs, arguments, and JSON results are untouched.
- `README.md` (its skill table and command list are `0044_09_telemetry-router-and-docs`'s work), the
  other six subcommands, and the substrate carve-out itself (`0044_01`).
- Renumbering `skills/ptp-telemetry/SKILL.md`'s remaining sections.

## Alternatives considered

**A — Renumber the leaf as a fresh §1–§4.** Reads more naturally as a standalone document, and is what
a greenfield skill would do. Rejected, and now rejected *twice over*: it would break the twelve bare
`§13.x` comments in a 3049-line LF-pinned executable this slice deliberately does not touch, and it is
**forbidden outright** by `0044_01`'s frozen-numbering hard rule and its spec requirement, which pin
that a leaf's number is never reassigned and that an extracted leaf preserves its subsection
numbering. Choosing A would put this slice in direct violation of its own dependency.

**C — Leave the prose in the monolith and make the two new files pure pointers.** Lowest risk of
dropping a clause. Rejected: it does not shrink the monolith at all, which is the epic's entire
purpose — it adds two files and buys nothing.

**B (chosen) — Preserve `§13` numbering in the leaf; retain the monolith's §13 as the *substrate
stub* LR-5 prescribes.** This is not so much chosen as *inherited*: `0044_01`'s LR-5 names §13 as one
of exactly three leaf `##` sections holding a substrate `###`, and requires precisely this shape — the
heading and number retained, the sentinel flipped to `class=substrate`, §13.2 kept verbatim beneath
it, plus one line naming the extracted skill. What is left to decide is only how faithfully to follow
it, and the answer is exactly.

The shape has three consequences worth stating plainly. First, the monolith's §13 is **not** a
one-paragraph pointer: it still carries real content (§13.2), so a reader who lands there from a bare
`§13.2` finds the key table rather than a redirect. Second, the leaf's numbered sections are
`13.1, 13.3, 13.4, 13.5` — a visible gap where §13.2 is not, which the leaf's *Substrate dependencies*
list explains rather than leaves mysterious. Third, no bare `§13.x` reference anywhere needs editing:
§13.2's citers still resolve in the monolith, and §13.1/§13.3/§13.4/§13.5's citers resolve through the
retained stub. The twelve in `scripts/ptp-otel-sink.js` are therefore left alone under `0044_01`'s
standing, closed executable exemption — not as this slice's local judgement call.

## Design

**Files.** `commands/telemetry-setup.md` (new, thin) → `skills/ptp-telemetry-setup/SKILL.md` (new,
holds §13.1, §13.3, §13.4, §13.5) → `scripts/ptp-otel-sink.js` (unchanged). The leaf cites
`skills/ptp-telemetry/SKILL.md` by anchor for the eight-key block (`telemetry-env-keys`), the store
policy (`store-layout`, `receiver-write-path`), the span mapping tables (`otel-attribute-mapping`,
`tool-class-mapping`), the sink lifecycle (`sink-lifecycle`, `lifecycle-status-read`), the auto-start
preamble (`auto-start-preamble`), and the whole Codex contract (`codex-telemetry`,
`codex-canonical-rendering`, `codex-consent-record`). The substrate never calls the leaf; `setup`
remains a sink with no ptp callers.

**Command surface.** `/ptp:telemetry-setup` takes **no argument**; any argument is reported
unsupported **without writing anything**, mirroring the router's posture for `export` and for an
unsupported subcommand. `commands/telemetry.md` still enumerates all seven subcommands in its Step 1
(an existing spec requirement) and still routes six of them into `ptp-telemetry`; only the `setup` arm
changes target.

**The Codex seam — there is no seam.** An earlier draft of this slice split §22.3, moving its
procedural half into a new leaf `### 13.6` and leaving the record contract behind. `0044_01` forecloses
that: §22 is `class=substrate` in full, and §22.3 is named there as one of the "leaf-facing subsections
that **stay** substrate", contrasted explicitly against the subsections that are genuine leaves. So
§22.3 is not carved up, not stubbed, and not edited — procedure included — and the leaf creates no
`§13.6`. The leaf instead cites `codex-consent-record` for the second step in full, and
`codex-canonical-rendering` for the `-c otel.*` form, per LR-1's no-restatement rule.

The cost is real and is accepted rather than hidden: a reader performing `setup` end to end must open
the substrate once, for the Codex step. That is the same hop LR-1 already imposes for the eight-key
block, it keeps the seven managed keys in exactly one prose file without this slice doing anything to
achieve it, and it avoids this slice unilaterally re-classifying a section a converged sibling has
already classified.

**Ordering that must survive verbatim** (§13.4): both `.gitignore` reconciliations, then the
credential, then `settings.local.json` — each protection written before the secret it protects, so
neither secret is ever briefly tracked. This is checked as a unit rather than clause by clause.

**Non-obvious wiring.** Two invariants are deliberately stated in two places — "writes only on
explicit confirmation" and "never reached automatically" appear in both the router's delegation bullet
and the leaf's Hard rules. The duplication is *named as such at both sites* so a future editor of one
sees the other. Only invariants are duplicated; no procedure is.

## Risks & edge cases

- **A clause of §13 is silently dropped in the move.** Handled by a move-then-compare task: the leaf's
  §13.1/§13.3/§13.4/§13.5 must be comparable to the pre-change monolith text, captured from the live
  working tree, not from memory.
- **The §13.4 ordering is reordered or softened.** Verified as a single unit — all four ordered steps
  plus the never-briefly-tracked sentence — rather than as four independent lines.
- **§13.2 is carried away with the rest of §13.** The failure this slice is most likely to commit,
  because §13.2 sits *inside* the block being moved and reads as part of it. Handled by making the
  substrate stub's content — not merely its heading — an explicit verification: §13.2's eight-row
  table must be present in `skills/ptp-telemetry/SKILL.md` after the change and absent from the leaf.
- **`0044_01` has not landed when this slice applies.** Its plan review has converged, but converged
  is not applied, so the anchor sentinels and the repointed citations may not physically exist yet.
  Handled as a **hard prerequisite, not an adaptation**: a preflight task checks for the sentinels and
  **STOPs** if they are absent. A `§N`-form interim is deliberately not offered — this slice's spec
  delta requires the leaf's cross-file citations to name anchors unconditionally, so applying before
  the anchors exist could only produce something that violates it. Waiting is the correct outcome.
- **A sibling leaf renumbers while this one preserves numbers.** Style divergence only; number
  preservation can never break a reference, so correctness is unaffected. Recorded for `0044_09`.
- **The new command becomes an automation target.** A second invocable entry point is a second thing
  an automatic path could call, so the never-automatic rule (explicitly including the §15 auto-start
  preamble) is restated in the leaf's Hard rules and specified, not merely documented.
- **A remediation string becomes inaccurate.** Every `/ptp:telemetry setup` occurrence in
  `scripts/ptp-otel-sink.js`, `README.md`, `commands/config.md`, `skills/ptp-config/SKILL.md`, and
  `skills/ptp-run-at-model/SKILL.md` is checked; all stay accurate because the router arm stays valid,
  so the outcome is *verified, not modified*.
- **Empty / boundary case — a user runs `/ptp:telemetry-setup` with an argument.** Reported
  unsupported, nothing written. **Unhappy path — the leaf is missing when the router dispatches.** The
  router names the skill by exact name; a missing skill surfaces as a skill-resolution failure, and
  the router writes nothing on that path (it has no writer of its own).

## Impact

- **Spec capability:** `telemetry` (`openspec/specs/telemetry/spec.md`). Deltas are **ADDED only** —
  four new requirements layered on top of the existing setup requirements, which stay true verbatim
  (`ptp SHALL provide /ptp:telemetry setup` is unchanged, and the router still counts seven
  subcommands). Nothing is MODIFIED or REMOVED, which also minimizes collision with the concurrently
  planned sibling slices editing the same spec file.
- **Backwards compatibility:** fully compatible. `/ptp:telemetry setup` is unchanged for users; the
  new `/ptp:telemetry-setup` is additive.
- **Telemetry:** none of `setup`'s own emissions change; `setup` runs no `ptp-run-at-model` and no
  auto-start preamble before and after.
- **Docs:** `README.md`'s skill table and command list will name the new skill/command — deferred to
  `0044_09_telemetry-router-and-docs` by design, and recorded here as a handoff rather than an
  omission.
- **Migration:** none. No file format, config key, or on-disk artifact changes.

## Success criteria

1. `skills/ptp-telemetry-setup/SKILL.md` exists, carries **§13.1, §13.3, §13.4, §13.5 and no §13.2**,
   and defines every leaf-owned step of `setup`'s procedure itself. It opens with a *Substrate
   dependencies* list (LR-4) naming every anchor it relies on, and each of its cross-file citations
   uses the anchor form and names `ptp-telemetry` (LR-3). It restates no substrate statement (LR-1)
   and creates no `§13.6`.
2. `commands/telemetry-setup.md` exists, invokes only that skill, takes no argument, and restates no
   methodology.
3. `skills/ptp-telemetry/SKILL.md` §13 is the LR-5 **substrate stub**: the `## 13.` heading retained,
   its sentinel `class=substrate`, §13.2 present beneath it with its eight-row table byte-identical
   and its prose differing only in the one `§13.4` citation LR-3 forces to the anchor form, and one
   added line naming `ptp-telemetry-setup`. §12 and §14 keep their numbers and no section is
   renumbered.
4. `commands/telemetry.md` routes `setup` into `ptp-telemetry-setup` and every other subcommand into
   `ptp-telemetry`, still enumerating seven subcommands in Step 1.
5. `/ptp:telemetry setup` and `/ptp:telemetry-setup` are documented as producing identical behavior.
6. The eight `env` keys, their values, the credential mint, both `.gitignore` reconciliations, the
   §13.4 ordering, the credential redaction, and every refusal path are unchanged in content — the
   eight-key table byte-unchanged **in the monolith**, the rest unchanged **in the leaf** except for
   the three authorized differences: the citation conversions LR-3 requires, the three anchor
   sentinels the leaf carries over, and the one Codex pointer paragraph.
7. The consent record's seven managed keys appear in exactly one **prose** file in the repository —
   `skills/ptp-telemetry/SKILL.md` §22.3, where they already are and where this slice leaves them;
   `scripts/ptp-otel-sink.js`'s own key constants are the implementation and are not counted as a
   second prose source. This slice satisfies the invariant by **not acting**, so a diff touching §22
   at all is a defect.
8. No `/ptp:telemetry setup` string anywhere in the repository has become inaccurate, and
   `scripts/ptp-otel-sink.js` hashes identically before and after this change — an attribution check
   against its pre-change working-tree state, not a branch diff, since the branch carries concurrent
   sibling work.
9. `npx -y openspec validate 0044_03_telemetry-setup-leaf --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0044_03_telemetry-setup-leaf\brainstorm.md`
- Relocated material: `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` §13.1, §13.3, §13.4,
  §13.5 (within lines 1188–1310; §13.2 at lines 1205–1264 stays)
- Binding sibling decisions: `openspec/changes/0044_01_telemetry-substrate-core/design.md` §§1–2
  (anchor/class model), §4 (substrate→leaf edges), §5 (frozen numbering + the retained-stub rule),
  §6 (LR-1…LR-5), §7 (citation repoints) — plan review **converged**
- Router: `E:\git\AlmogMaayan\ptp\commands\telemetry.md`
- Implementation the skill drives: `E:\git\AlmogMaayan\ptp\scripts\ptp-otel-sink.js`

Part of splitting "split the ptp-telemetry monolith into one skill + one command per subcommand" into
slices 0044_01_telemetry-substrate-core, 0044_02_telemetry-status-leaf, 0044_03_telemetry-setup-leaf,
0044_04_telemetry-start-leaf, 0044_05_telemetry-stop-leaf, 0044_06_telemetry-export-leaf,
0044_07_telemetry-analyze-leaf, 0044_08_telemetry-report-leaf, 0044_09_telemetry-router-and-docs. This
slice depends on 0044_01_telemetry-substrate-core.
