# 0044_04_telemetry-start-leaf

## Why

`skills/ptp-telemetry/SKILL.md` is a 3,459-line monolith that every telemetry subcommand, the
auto-start preamble, and `ptp-run-at-model` load in full, so a reader who only needs to know how the
OTLP receiver is brought up also pays for the report methodology, the Codex join, and the analyze
engine. This slice extracts the `start` lifecycle action — the hardest of the three lifecycle actions
to extract cleanly, because its prose is interleaved with lockfile-state text that `stop`, `status`,
and the preamble all need.

## What Changes

- Add `skills/ptp-telemetry-start/SKILL.md` — the `start` action and nothing else: the receiver
  launch, the managed-`.gitignore` reconciliation ordering, the post-launch lockfile write, identity-based
  idempotence (no-op when already listening), stale-lockfile replacement, the port-migration refusal,
  the `telemetry.mode ≠ on` refusal, the bind-failure report, and the four terminal outcomes.
- Add `commands/telemetry-start.md` — a thin front door that invokes the new skill and restates none
  of its contract.
- Modify `commands/telemetry.md` — the `start` router arm delegates to `ptp-telemetry-start` instead
  of to `ptp-telemetry`. `/ptp:telemetry start` behavior is unchanged.
- Modify `skills/ptp-telemetry/SKILL.md` — remove the start-**action** prose from the sink-lifecycle
  section, leaving a pointer; promote the port-migration paragraph's *rule* into the lockfile-state
  list so it becomes a **third named state** (`migration-conflict`) that the preamble, `stop`,
  `status`, and the new leaf can each cite without citing one another.
- Retain **§14.1's heading and its number** as a stub, per `0044_01_telemetry-substrate-core`'s
  frozen-numbering + redirect-stub rule — and, because §14.1's opening sentence also carries the
  lockfile **path** and **field enumeration** (substrate contract text `0044_01` did not carve out of
  the `start-methodology` leaf region), retain it as a **substrate stub**: sentinel flipped to
  `class=substrate`, the contract text kept verbatim, plus one pointer line to the new skill. This is
  `0044_01`'s retained-stub treatment applied to inline substrate prose rather than to a substrate
  `###`, and it is recorded here for `0044_09` exactly as `0044_01` recorded the §12.1 / §13.2
  promotions.
- No executable change: `scripts/ptp-otel-sink.js` is untouched.
- Not breaking. Both `/ptp:telemetry start` and the new `/ptp:telemetry-start` work and behave
  identically.

## Context

The lifecycle lives in the monolith's **§14 The sink lifecycle** (lines ~1312–1488): §14.1 `start`,
§14.2 identity-based idempotence, §14.3 the two lockfile states plus the port-migration check, §14.4
the receiver's lockfile self-heal and the reload-after-probe rule, §14.5 `stop`, §14.6 `status`, §14.7
the hard lifecycle rules, §14.8 the invocation lines and per-action JSON vocabulary. A second
consumer, **§15 The telemetry auto-start preamble**, re-runs the same migration check (step 2), the
same identity probe (step 4), and the same idempotent start with `started_by=auto` (step 5), and is
invoked from `skills/ptp-run-at-model/SKILL.md`. The identity/health wire contract (§9.2) and the
store's managed-`.gitignore` policy (§9.3) were placed in substrate by slice
`0044_01_telemetry-substrate-core` precisely because the receiver executable, `export`, `status`, and
the preamble all read them.

**The converged classification this slice cuts along.** `0044_01` has since converged, and its
anchor registry is more specific about §14 than the epic brief was: **§14 as a whole is substrate**
(`sink-lifecycle`), and inside it exactly **two** subsections are leaves — `### 14.1`
(`start-methodology`, `class=leaf owner=start`, extracted here) and `### 14.5` (`stop-methodology`,
`0044_05`). Everything else in §14 stays substrate and keeps its class: `### 14.2`
(`lifecycle-identity-idempotence`, anchored substrate precisely because the by-identity rule is
shared by all three lifecycle subcommands), §14.3 and §14.7 (unanchored, governed by §14.2's
substrate sentinel), `### 14.4` (`lockfile-self-heal`), `### 14.6` (`lifecycle-status-read`), and
§14.8 (unanchored, governed by §14.6's substrate sentinel). Consequences this slice is bound by:

- **No region changes class**, with the single recorded exception of §14.1's stub (above). This slice
  adds, removes, and renames **no** anchor sentinel and **no** anchor-registry row, so `0044_01`'s
  bijection and total-coverage invariants continue to hold unedited.
- Where this slice removes a **start verb** from a substrate region (§14.2's decision procedure,
  §14.3's ordering sentences, §14.8's start invocation line and action values), the region's
  **definitions stay and its class is unchanged** — only the verb moves. A verb sentence is not a
  substrate contract; the noun it is evaluated against is, and that noun stays.
- Because `0044_01`'s **LR-1** forbids a leaf restating a substrate normative statement, the leaf
  **cites** the retained substrate rules rather than re-wording them: `[lifecycle-identity-idempotence]`
  for what a probe answer means, the three-state vocabulary for `stale` / `live-non-matching` /
  `migration-conflict`, `[lockfile-self-heal]` for the reload-after-probe obligation,
  `[receiver-identity-wire-contract]` for what verification compares, and `[receiver-write-path]` for
  the managed-`.gitignore` policy.
- Cross-file citations use `0044_01`'s **LR-3** anchor form — `` `ptp-telemetry` [anchor-id] `` — not
  a section title and not a `§N`. `§N` survives only inside `SKILL.md` itself and inside the two
  named-exempt bundled executables.
- The leaf opens with a **LR-4 *Substrate dependencies*** list naming those anchors.
- Section numbering is **frozen for the life of the plugin** (`0044_01` states it as a `## Hard
  rules` bullet and as a spec SHALL), so `§14.1` never comes to mean anything else and no later
  slice — `0044_09` included — renumbers.

`commands/telemetry.md` is already the shape this slice needs: a 114-line seven-arm router whose
closing rule is *"Never restate the skill's contract here."* Its `start` arm is one table row plus
four `start`-naming hard rules, and its steps say only "invoke the `ptp-telemetry` skill, naming the
subcommand" — there is no per-subcommand step to retarget. The rewire is therefore one conditional
branch added to that single generic step (`start` → `ptp-telemetry-start`, everything else unchanged),
not a rewritten router.

The gap is that `start`'s prose cannot be cut at a section boundary. `start` **writes** the lockfile
whose fields `stop`, `status`, the preamble's cache validation, and the self-heal all **read**; it
**replaces** a stale lockfile and **refuses** on a live-non-matching one, and both of those states are
what `stop` reports and `status` displays; and the port-migration check is described as belonging to
`start` while the substrate-resident preamble also runs it. A section-level cut would therefore either
strand slice `0044_05_telemetry-stop-leaf` or force the substrate to cite a leaf.

## Goals

1. `skills/ptp-telemetry-start/SKILL.md` carries every behavior a user or agent needs to run `start`
   correctly, and carries no wire contract, no auto-start preamble, no `stop`, and no `status`.
2. `skills/ptp-telemetry/SKILL.md` carries no start-**action** prose **in the §14 region**, and still
   carries the wire contract, the lockfile field contract, the lockfile states, the self-heal, the
   reload-after-probe rule, the preamble (with step 5's phrase repaired), and the hard lifecycle
   rules — with `§14.1`'s heading and number surviving as a **substrate stub** carrying the lockfile
   path and field enumeration plus one pointer line, so every pre-existing `§14.1` citation (both
   bundled scripts cite it) still resolves. Two start-touching sentences
   deliberately stay in substrate because a second substrate consumer needs them: §9.1's
   receiver-script location rule (*"`start` resolves the script from the installed plugin
   directory … when it cannot be located, report a clear non-fatal error and start nothing"*), which
   the §15 preamble launches the same script from, and §14.8's CRLF self-heal sentence (see the Design
   section). Both are cited by the leaf, never copied into it.
3. The substrate contains **no definitional dependency** on the new leaf: every substrate sentence
   that needs a lifecycle definition finds it in the substrate.
4. Every behavior of the **manual `start` action** the `telemetry` capability specifies today is
   stated **exactly once** across the two files — no duplication, no loss. Exclusivity is over the
   action's rules and outcomes, not over bare strings: §15.8 documents the **`preamble`** action's own
   vocabulary (`skipped` | `already-listening` | `started` | `start-failed`) and keeps it, because both
   vocabularies are documented from the one executable and §15 is untouched here.
5. `/ptp:telemetry start` and `/ptp:telemetry-start` produce identical behavior, and the four terminal
   outcomes (`started`, `already-listening`, `refused`, `start-failed`) are documented in exactly one
   place.
6. `npx -y openspec validate 0044_04_telemetry-start-leaf --strict` passes.

## Non-goals

- The auto-start preamble (§15) — stays in substrate; `ptp-run-at-model` and other consumers must not
  have to load a start leaf. The one exception is a **citation repair this slice's own removal
  creates**: §15.1 step 5's phrase *"perform the §14 idempotent start"* is reworded to name the
  executable's `preamble` action, with no behavior change and no leaf citation.
- The identity/health wire contract (§9.2) and the write-path/`.gitignore` policy (§9.3) — substrate,
  landed by `0044_01_telemetry-substrate-core`.
- The `stop` path (§14.5) — slice `0044_05_telemetry-stop-leaf`.
- `status` (§14.6) — slice `0044_02_telemetry-status-leaf`.
- The receiver executable `scripts/ptp-otel-sink.js` — not touched, not renamed, not re-specified.
- Deprecating or removing the `/ptp:telemetry start` router arm — the router-and-docs pass is slice
  `0044_09_telemetry-router-and-docs`.
- Renumbering the substrate's sections. `0044_01_telemetry-substrate-core` froze section numbering
  **permanently** — a `## Hard rules` bullet and a spec SHALL — and a vacated number is never reused,
  so no slice renumbers, `0044_09` included. This slice therefore cites substrate by **anchor id**
  per LR-3, and retains `§14.1`'s number rather than reclaiming it.
- Re-classifying any other region, or adding, deleting, or renaming any anchor. This slice adds and
  deletes **no** sentinel and **no** registry row and renames **no** id; it edits exactly one
  sentinel — §14.1's `class=leaf owner=start` → `class=substrate` (with `owner` dropped, since
  `0044_01` requires `owner` iff `class=leaf`) — and updates that one registry row's class/owner
  cells to match, so the registry↔sentinel bijection and the total-coverage partition both still
  hold.

## Alternatives considered

**A. Verb/noun split, with the lockfile states promoted to a named shared vocabulary — chosen.** The
leaf owns the *verb* (what `start` does, in what order, with what outcomes); the substrate keeps the
*nouns* the verb is evaluated against (identity contract, lockfile field set, lockfile states,
single-listener/single-writer invariant, `.gitignore` policy, preamble, hard lifecycle rules). The
port-migration paragraph is split: its **rule** becomes a third named substrate state, and its
**ordering obligation** ("inside `start` itself, before the port probe, never delegated to the
preamble") goes to the leaf. Risk low (no executable change, no behavior change); effort moderate (a
paragraph-level rather than section-level cut, each removal leaving a citation); reversibility high
(the leaf is additive, the router arm is one line); blast radius four files.

**B. One `ptp-telemetry-lifecycle` skill holding start + stop + status.** A far simpler cut — §14.1
through §14.6 move as a block. Rejected: it contradicts the epic's one-skill-per-subcommand
decomposition and collides head-on with two sibling slices already in flight (0044_02 has `status`,
0044_05 will have `stop`), and it still leaves substrate §15 citing a leaf for the migration check. It
buys a cheaper cut by recreating a smaller monolith.

**C. Self-contained leaves — copy the shared state machine into each action's skill.** Each leaf reads
standalone with no cross-file lookup. Rejected on drift risk, and the risk is not abstract: the
duplicated text is exactly the contract that stops ptp from terminating an unrelated process after a
pid reuse and from starting a second writer into one store, and a divergence between two copies is
silent until it is a killed stranger's process. The monolith already states the opposing discipline
twice — the §10.7 single-source rule and the *Hard rules* bullet *"The record shape is defined here
and nowhere else"* — so C would spend the file's own stated invariant on reader convenience that an
anchor citation buys for one lookup. `0044_01`'s LR-1 also forecloses it outright: a leaf never
restates a substrate normative statement.

## Design

**The governing constraint.** Substrate must never depend on a leaf for a **definition**. 0044_01
landed the substrate first and `ptp-run-at-model`, the receiver, `export`, and every sibling leaf
consume it; a substrate sentence reading "see `ptp-telemetry-start` for what a stale lockfile is"
would make every substrate consumer transitively load a leaf and the split would have bought nothing.
A weaker edge is permitted: substrate may **name** a leaf as the performer of a user-facing action (an
*invocation* edge — exactly what a router arm is), but must never **rely** on one for a contract (a
*contract* edge).

**The cut rule, stated so slice 0044_05 can cite it verbatim.** A paragraph moves to an action leaf
**iff** (1) it is only reachable by performing that action, and (2) nothing substrate-resident and no
other action needs to cite it. Otherwise it stays. The lockfile *states* are substrate nouns; what
each action *does* on encountering a state is that action's verb.

**Moves to the leaf:** §14.1's action prose (background launch; the `.gitignore` reconciliation
ordering, citing §9.3 for the policy content; the lockfile write *per the substrate field contract*,
never re-enumerating fields; the non-fatal `telemetry.mode ≠ on` refusal; the bind-failure report
naming `telemetry.port`); §14.2's decision procedure (probe, verify identity against the **reloaded**
lockfile, no-op reporting the existing pid on a match, non-fatal conflict naming `telemetry.port` when
a **served** port answers as anything else, never a second listener on a served port — an **unserved**
port is not a conflict and proceeds to the launch); §14.3's migration paragraph **as start's
ordering obligation**; §14.8's start invocation line and start's four-value action vocabulary.

**Stays in substrate although it names `start`:** §14.8's **CRLF self-heal sentence**. It fails the cut
rule's second condition — the substrate-resident §15 preamble launches the *same* script
(`ptp-otel-sink.js preamble`) and is the only other place a `\r`-broken receiver is launched from, so
removing the sentence would either drop that protection from the auto-start path or force §15 to cite
the leaf. The leaf references `skills/ptp-workflow-cache-heal/SKILL.md` **directly** for its own first
launch; because the heal is *defined* in neither file, two references to a third skill are two
invocation edges, not a duplicated rule.

**Stays in substrate (untouched):** the §14 head diagram; the lockfile-state definitions, promoted from two to
three named states (`stale`, `live-non-matching`, `migration-conflict`); §14.4 in full; §14.5, §14.6,
§14.7 in full; §15 in full; §9.2 and §9.3 in full; §14.2's identity-not-occupancy claim and its
single-listener / single-writer invariant; and the lockfile **path and field enumeration**, which
`0044_01` classified in place and never moved, so it stays where it is — inside §14.1, which is
therefore retained as a substrate stub rather than vacated.

**Ordering inside the leaf** (load-bearing, transcribed faithfully from §14.1–14.3): mode gate →
port-migration check (itself deciding against the reloaded lockfile) → identity probe against the
reloaded lockfile → stale-lockfile replacement →
`.gitignore` reconciliation → launch → lockfile write. The migration check precedes the probe because
a port change is exactly when the configured port probes free; the `.gitignore` reconciliation
precedes the lockfile's **creation** because whoever creates the file protects it; and the lockfile
write is **last, after the launch**, because the record carries the receiver's `pid` and the
OS-reported process start time, neither of which exists before the process does.

Deeper drill-down, including the per-file section layout and the §14 region map, is in `design.md`.

## Risks & edge cases

- **Dependency inversion** — the substrate ends up citing the leaf. Handled by the third named
  lockfile state (so §15.1 step 2 and §14.5 cite substrate, not the leaf) and by an explicit
  verification task that greps the substrate for `ptp-telemetry-start`.
- **Silent duplication** — a start rule ends up stated in both files and the copies drift on a safety
  contract. Handled by a verification task grepping the distinctive phrases (`already-listening`,
  port-migration, `started_by=auto`, bind failure) and confirming one home each.
- **Merge collision with 0044_05** — both slices edit the §14 region. The touched paragraphs are
  disjoint (this slice: §14.1, §14.2, §14.3's migration paragraph, §14.8's start line; 0044_05:
  §14.5 and §14.8's stop line). Either landing order is safe; if 0044_05 lands first the three-state
  list may already exist, and this slice's promotion edit degrades to a no-op.
- **A leaf reader misses a substrate rule** (e.g. reload-after-probe, so `start` compares a healed
  listener's response against a stale token and launches a second receiver). Handled by naming the
  reload obligation inline as a *step* in the leaf while citing substrate for the *rule*.
- **Behavior drift on `/ptp:telemetry start`** — handled by making the router change
  delegation-target-only and by a task that diffs the leaf's step order against §14.1–14.3.
- **A citation is orphaned by the extraction.** Renumbering is not the vector — `0044_01` froze
  numbering permanently, so no slice renumbers. The real vectors are *deletion* and *notation*, and
  both are handled: `§14.1` is retained as a stub rather than vacated (so the bundled scripts' `§14.1`
  citations, and every internal one, still resolve), and every cross-file citation the leaf makes uses
  `0044_01`'s anchor id, which survives any later move of its target.
- **This slice silently re-classifies a substrate region.** The removals in §14.2, §14.3, and §14.8
  take a start **verb** out of a region whose class, sentinel, and definitions all stay — and Task 6
  proves it by diffing the sentinel set against a pre-change baseline and requiring exactly one
  changed row (§14.1's flip). A hollowed substrate section would be the same failure mode
  `0044_03` hit by assuming §13.2 and §22.3 were leaf-owned.
- **A future "simplification" re-merges the split.** Handled by the leaf's explicit non-ownership list
  and by the substrate pointer stating why the prose left.

## Impact

- **Spec capability:** `telemetry` (`openspec/specs/telemetry/spec.md`). One **ADDED** requirement
  covering the topology obligation. Nothing in the existing requirement *"The sink lifecycle is
  idempotent and manually controllable"* becomes false — `/ptp:telemetry start` is still provided and
  every behavioral clause still holds — so no MODIFIED delta is needed.
- **Backwards compatibility:** non-breaking. `/ptp:telemetry start` is unchanged from the user's side;
  `/ptp:telemetry-start` is additive.
- **Docs:** `commands/telemetry-start.md` is a new user-facing command. The plugin-wide command
  inventory refresh belongs to `0044_09_telemetry-router-and-docs`.
- **Telemetry:** none of ptp's own telemetry behavior changes; the receiver, the ledger, the span
  store, and the preamble are untouched.
- **Migration:** none. No state, no config key, no file format changes.

## Success criteria

1. `skills/ptp-telemetry-start/SKILL.md` and `commands/telemetry-start.md` exist; the skill carries
   the start action only and its *Purpose* names what it does not own.
2. `skills/ptp-telemetry/SKILL.md` carries no start-action prose and still carries the wire contract,
   the three named lockfile states, the self-heal, the reload rule, the preamble, and the hard
   lifecycle rules.
3. `grep -n "ptp-telemetry-start" skills/ptp-telemetry/SKILL.md` returns no line that a definition
   depends on (an invocation-edge mention is permitted; a contract-edge citation is not).
4. `commands/telemetry.md`'s `start` arm names `ptp-telemetry-start`, and its `start`-related hard
   rules remain accurate.
5. Each of the four `start`-action outcomes and each of the seven start steps is stated in exactly one
   file (§15.8's `preamble`-action vocabulary is a separate action's and is not a duplicate — Goal 4).
6. **`0044_01` contract compliance.** The leaf opens with a *Substrate dependencies* list (LR-4);
   every one of its cross-file citations of the shared skill uses the `` `ptp-telemetry` [anchor-id] ``
   form (LR-3) and none uses a bare section title or `§N`; the leaf restates no retained substrate
   rule (LR-1); and each substrate→leaf pointer left behind is an invocation edge carrying no
   normative load (LR-5).
7. **Numbering and sentinels are untouched.** `§14.1` still exists as a stub at its original `###`
   depth and no section is renumbered; the count and ids of `<!-- ptp-telemetry:anchor … -->`
   sentinels in `skills/ptp-telemetry/SKILL.md` are unchanged, and the only sentinel edit in the whole
   slice is §14.1's `class=leaf owner=start` → `class=substrate` flip, with the id
   `start-methodology` retained and carried unchanged into the new skill.
8. `npx -y openspec validate 0044_04_telemetry-start-leaf --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0044_04_telemetry-start-leaf\brainstorm.md`
- Monolith under split: `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` (§9.2, §9.3, §14, §15)
- Router: `E:\git\AlmogMaayan\ptp\commands\telemetry.md`
- Existing spec: `E:\git\AlmogMaayan\ptp\openspec\specs\telemetry\spec.md`
  (*The sink lifecycle is idempotent and manually controllable*)

Part of splitting "split the ptp-telemetry monolith into one skill + one command per subcommand" into
slices 0044_01_telemetry-substrate-core, 0044_02_telemetry-status-leaf, 0044_03_telemetry-setup-leaf,
0044_04_telemetry-start-leaf, 0044_05_telemetry-stop-leaf, 0044_06_telemetry-export-leaf,
0044_07_telemetry-analyze-leaf, 0044_08_telemetry-report-leaf, 0044_09_telemetry-router-and-docs. This
slice depends on 0044_01_telemetry-substrate-core.
