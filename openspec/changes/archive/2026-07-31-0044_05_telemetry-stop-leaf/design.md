# Design — 0044_05_telemetry-stop-leaf

`proposal.md > Design` is the summary. This is the substance: where the boundary falls, what the leaf
may and may not say, and how the excision reconciles with the two converged siblings it depends on —
`0044_01_telemetry-substrate-core` and `0044_04_telemetry-start-leaf`.

## 1. The three-layer picture

```
  commands/telemetry.md            commands/telemetry-stop.md
  (router, 7 subcommands)          (dedicated front door)
          │  stop arm                        │
          └──────────────┬───────────────────┘
                         ▼
          skills/ptp-telemetry-stop/SKILL.md      ← this slice owns this
                         │  cites, never restates
                         ▼
    the substrate lockfile contract (0044_01)  +  the shared lifecycle rules
                         │
                         ▼
          scripts/ptp-otel-sink.js  `stopReceiver()`   ← not edited at all (§6)
```

Both front doors converge **above** the contract, so there is exactly one place a `stop` rule can be
stated and exactly one place it can be wrong.

## 2. Where the boundary falls

The monolith's §14 mixes three kinds of prose. The split is by kind, not by proximity.

| Prose | Kind | Owner after this slice |
|---|---|---|
| The §14 state diagram | shared state machine | stays in the monolith |
| Lockfile path and fields | textually inside leaf-owned §14.1 (`start-methodology`) | retained in the monolith by `0044_04`; this leaf **neither restates nor cites it** (§4) |
| The §14.3 lockfile **states** — `stale`, `live-non-matching`, `migration-conflict` | substrate (*Definition* column only) | `0044_04` promotes the list to three — **cited by anchor** (`lifecycle-identity-idempotence`, §4) |
| What `stop` does on encountering each of those states | per-action (the *What `stop` does* column) | **this slice**, by `0044_04`'s explicit column cut |
| The receiver's lockfile self-heal (§14.4, anchor `lockfile-self-heal`) | substrate | `0044_01` — **cited by anchor** |
| Reload-the-lockfile-after-any-probe (§14.4) | substrate | `0044_01` — **cited by anchor** |
| §14.7 hard lifecycle rules | shared (constrains *other* commands) | stays in the monolith |
| §14.8's "one JSON object carrying `action` … and a `message`" envelope | shared convention | stays in the monolith |
| §14.1, and §14.2's **decision procedure** (`start`) | per-action | `0044_04` |
| §14.2's single-listener / single-writer **invariant** | substrate — deliberately retained by `0044_04` | stays in the monolith |
| §14.6 (`status`) | per-action | `0044_02` |
| **§14.5 + `stop`'s CLI line, action vocabulary, `not-stopped` paragraph** | **per-action** | **this slice** |

The discriminator, stated once so a reviewer can apply it: **does the rule describe what one
subcommand does, or does it describe the file/state every subcommand shares?** The reload-after-probe
rule reads like a `stop` rule ("`stop` would reject a receiver whose lockfile it just repaired") but it
binds *every lifecycle caller* — so it is substrate, and the leaf cites it as an obligation it
inherits rather than one it imposes.

**Reconciled with `0044_04` (no longer an open assumption).** `0044_04` has converged, so the two
questions this section previously left open are answered:

1. **Where the substrate lives.** There is no separate "substrate skill". `0044_01` classifies
   regions **in place** and keeps `skills/ptp-telemetry/SKILL.md` at its path under the unchanged name
   `ptp-telemetry`; the monolith's shared region *is* the substrate. Every "stays in the monolith" row
   above and every "substrate" row therefore name the same file.
2. **How §14.3 reads after `0044_04`.** Its state list is a closed vocabulary of **three** named
   states, and `0044_04` states the cut in terms of the table's columns: *"Only the Definition
   (substrate) column becomes substrate text: a state is defined by its condition, never by what an
   action does about it… the What `stop` does column is 0044_05's."* This slice adopts that literally
   — it owns `stop`'s per-state verbs and defines no state.

`migration-conflict` needs no `stop` verb of its own. `stop` probes the **recorded** port, not the
configured one (§3.1 step 2), so a receiver that a `telemetry.port` change stranded on its old port is
verified and stopped by the ordinary path; `migration-conflict` is a condition `start` refuses on, not
an outcome `stop` reports.

**That cell is this slice's to fill, and "no distinct outcome" is what fills it.** `0044_04` leaves its
*What `stop` does* cell for `migration-conflict` marked *"(out of scope for this slice)"* — "this
slice" there being `0044_04`. Read it against the two rows above it: those carry `stop` verbs only
because the verbs already exist in the monolith's §14.5 today and `0044_04` is quoting them, whereas
`migration-conflict` is the state `0044_04` is **introducing**, so it has no existing `stop` prose to
quote and declines to invent one. It is not a bar on this slice — the column is headed *(0044_05)* and
`0044_04` states outright that "the *What `stop` does* column is 0044_05's". So the marking means
`0044_04` left the cell unfilled, not that it must stay empty. This slice fills it, and the entry is a
**stated absence**: one line recording that the state yields no `stop` outcome of its own, with the
reason (`stop` probes the recorded port). That is `stop`-specific, is stated nowhere else, defines no
state, and restates no condition — squarely inside the column cut. Leaving it out would make the leaf
silent about one of the three states the substrate names, in a file claiming to be the complete `stop`
contract.

## 3. What the leaf must contain

The complete `stop` contract, and nothing that belongs to another layer.

### 3.1 The verify-before-signal ordering

The load-bearing invariant. In order:

1. Read the lockfile.
2. Probe the listener on the **recorded** port (not the configured one — they can differ).
3. **Reload** the lockfile and verify against the **reloaded** contents, per
   `` `ptp-telemetry` [lockfile-self-heal] `` — which is where the reload obligation and its reason
   are defined. The leaf cites it and fixes only *where in `stop`'s sequence it fires*.
4. Verify all of: recorded pid live, probe answered, launch token matches, **the pid the listener
   reports equals the recorded pid**, store identity matches. All five conjuncts, not the three the
   monolith names today — pid liveness and pid identity are different checks, and `stopReceiver()`
   requires both.
5. **Only then** signal.
6. Remove the lockfile **only after** the receiver is confirmed to have **stopped answering on the
   recorded port** within the bounded wait.

Step 6's predicate is worth stating exactly, because the obvious phrasing overstates it. What `stop`
confirms before unlinking is that the **recorded port is no longer served**, not that the process has
exited — it re-probes on an interval until the port goes unserved or the bounded wait elapses, and a
signalled process that stops listening slightly before it exits satisfies it. That is the same
predicate, read the other way, that the `not-stopped` outcome reports on failing: *still answering when
the bounded wait elapsed*. Stating step 6 as "termination is confirmed" would claim a stronger check
than the one shipped and would contradict how this document already states `not-stopped`.

**Shorthand, defined once and used throughout.** Below, "**confirmed down**" means exactly that
predicate — *signalled, and the recorded port then observed unserved within the bounded wait* — and
never an observation of process exit. It is given a name because the alternative is repeating the
clause in every outcome row and posture sentence, which is how the imprecise "terminated" phrasing got
in. The leaf carries the same shorthand and the same one-line definition, so no sentence in it asserts
a confirmation stronger than the one `stopReceiver()` performs. Where "signal" or "signalled" appears
it means the attempt, which `stop` genuinely makes; where an outcome is *named* `stopped`, that is the
shipped `action` value and is not a claim of its own.

Steps 3 and 6 are the two that are easy to drop and expensive to get wrong. Step 3 dropped means the
heal is defeated exactly when it succeeds. Step 6 dropped means a knowingly-live receiver with no
record of itself.

**Step 3 is a citation-in-place, not a restatement.** LR-1 ("a leaf SHALL NOT restate a substrate
normative statement; it cites the substrate anchor instead") bars the leaf from *defining* a substrate
rule. It does not bar the leaf from *placing* an inherited obligation in its own ordering, and it
cannot — a sequence that omitted the reload would be an incorrect sequence.

The line that keeps step 3 on the right side of LR-1 is concrete: step 3 **carries the
`lockfile-self-heal` anchor citation** and states no reason of its own for the reload. It fixes only
**where in `stop`'s sequence the reload fires**, which is `stop`-specific and stated nowhere else, and
the "what breaks" note is the consequence *for `stop`* — not a re-derivation of the rule. The test to
apply: if the substrate's wording changed, would the leaf become wrong? For step 3 it would not,
because the leaf asserts an ordering, not a definition. The same reading, and the same
carry-the-anchor requirement, governs the leaf's references to the lockfile contract and the
self-heal.

### 3.2 The absent-lockfile path

An absent lockfile is **"unknown"**, never "nothing is running". With no lockfile: probe the configured
`telemetry.port` for a listener reporting **this store's** telemetry root.

- Nothing answers — or something answers that does **not** report this store — → genuinely stopped
  (`already-stopped`). A foreign listener on the port is not this store's receiver, so `stop` has
  nothing of its own to take down.
- One answers **reporting this store** → its self-heal has just rewritten the lockfile, so reload it
  and run §3.1's ordinary verification.

**Never kill on a port answer alone.** If a listener reporting this store answers but no lockfile can
be read even then, `stop` refuses, terminates nothing, and removes nothing.

"Could not be read" is deliberately broader than "absent", and the shipped code is why: `readLockfile`
returns `null` via `readJsonFile`, which wraps the read **and** the parse in one `try/catch`, and then
nulls again on a non-object or a missing `pid`. So the single `refused` / `no-lockfile` path covers
**four** cases — absent, unreadable, unparseable, and parseable-but-not-a-lockfile. `refused`
therefore asserts nothing whatever about the file's existence, which is exactly why the leaf must not
describe it as "no lockfile present".

### 3.3 The outcome vocabulary — six names, as shipped

Transcribed from `stopReceiver()` in `scripts/ptp-otel-sink.js`, not invented:

| `action` | Meaning | Receiver after | Lockfile after |
|---|---|---|---|
| `stopped` | verified, signalled, **confirmed down**, lockfile removed | down | removed |
| `stopped` (`lockfile_removed: false`) | **confirmed down**, but the lockfile could not be unlinked (not `ENOENT`) | down | **left** |
| `already-stopped` | no lockfile and nothing answers for this store | down | absent |
| `stale-lockfile` | the substrate's `stale` state — cited by name; the condition stays substrate-side | n/a | **left** |
| `mismatched-lockfile` | **any** failed verification that is not `stale` — the residual branch, broader than one substrate state | untouched | **left** |
| `not-stopped` | verified and signalled, the recorded port still served when the bounded wait elapsed | **up** (as the outcome reports it — see below) | **left** |
| `refused` | a listener **reporting this store** answered, but no lockfile could be read even then | untouched | not readable (may be absent), **unchanged** |

Two of these the monolith under-documents today (`stopped` with `lockfile_removed: false`, and
`refused`'s trigger). Enumerating them adds no behavior — it removes an under-specification, which is
exactly what a leaf claiming to be the complete contract must do.

**Both bounded-wait outcomes observe the port, not the process — including `not-stopped`'s "up".** The
wait loop re-probes only whether the recorded port is **served**; it does not re-verify the listener's
identity or the pid behind it. So "the receiver is still up" is the outcome's own report, on the
overwhelmingly likely reading of a still-served port, and not a re-verified fact — in principle the
signalled process could have exited with something else now holding the port. The leaf keeps the
shipped framing, because §14.8's `not-stopped` paragraph is **moved as-is** and its whole point is that
this is the one outcome leaving a receiver up; what the leaf adds is this one-line honesty note, so the
"up" is not read as a stronger check than the symmetric **confirmed down** (§3.1) it is the mirror of.
Both sides of the bounded wait are port observations, and the leaf says so once rather than claiming
process-level knowledge on either.

**The two lockfile-failure outcomes do not map one-to-one onto the substrate's states.** This is the
subtlety to get right, and getting it wrong would put a false equivalence in the shipped contract:

- `stale-lockfile` **is** the substrate's `stale` state. `stopReceiver()` returns it on exactly
  `!lockfileProcessStillLive(reloaded) && !probe.served`, which is that state's definition verbatim.
  (That equivalence is recorded **here**, for the reader of this design document and for the
  verification task. The **leaf** states only "the `stale` state" and `stop`'s verb — it does not
  carry the condition, per LR-1.)
- `mismatched-lockfile` is **not** simply the substrate's `live-non-matching` state. It is the
  **residual** branch: every failed verification that is not `stale`. `live-non-matching` (recorded
  port **served** by a listener that does not verify) is its most common cause but not its only one —
  a *live* recorded pid with **nothing** answering on the recorded port also lands here, and that is
  neither `stale` (the process is live) nor `live-non-matching` (the port is unserved).

So the leaf states `mismatched-lockfile` as "verification failed and the lockfile is not stale",
naming `live-non-matching` as the usual cause rather than as its definition. Where a row **does**
correspond to a substrate state, it names the state through the `lifecycle-identity-idempotence` anchor and supplies
only `stop`'s verb, per `0044_04`'s column cut (§2) and `0044_01`'s LR-1: the leaf defines no state and
restates no condition. The same applies to the `start` contrast in the asymmetries below — it points
at `ptp-telemetry-start` and defines nothing of `start`'s.

**Two asymmetries worth stating explicitly**, because a reader coming from `start` will assume otherwise:

- **`stop` has no `telemetry.mode` gate.** `start` refuses when the mode is not `on`; `stop` does not.
  This is correct and deliberate: a mode-gated `stop` would make a live receiver unstoppable through
  ptp the moment the mode was switched off.
- **`stop` never removes a lockfile it did not verify.** `start` *replaces* a stale lockfile; `stop`
  reports one and removes nothing. Pids get reused, and killing a stranger's process is a worse failure
  than leaving a stale file.

### 3.4 The posture — "nothing else is touched"

`stop` signals **at most one** process and removes **at most one** file; the ceiling is the point.
The two are ordered, not paired: removal happens only on a **confirmed down** (§3.1), a confirmed down
can still be followed by a failed removal (the `lockfile_removed: false` row of §3.3), and every
outcome that signals nothing removes nothing. It writes no `spans.csv` and no
`runs.csv`, appends no ledger row, reads and prunes no `raw/`, resolves no change selector, runs no
auto-start preamble, triggers no `export`, and changes no configuration. Worded in the same
per-subcommand style the repo already uses — `status` is *read-only*, `report` *deletes only aged raw
files*, `analyze` *deletes nothing* — which the monolith itself notes are worded differently "because
they genuinely differ".

### 3.5 The one downstream consequence it names but does not own

Stopping is a documented **cache-invalidation trigger** for the auto-start preamble's optional
cached-listener entry. The rule belongs to the preamble; the leaf names the consequence and states no
cache rule of its own.

## 4. Citation by anchor

`0044_01` already solved this problem, and its solution is binding rather than advisory — the leaf
reference contract is a `## Hard rules` bullet in the monolith and a spec requirement: *"A citation
from another file SHALL name the anchor rather than the section number"* and *"An extracted leaf SHALL
open with a Substrate dependencies list naming the anchors it relies on."*

So every cross-contract reference in the leaf and in the new command names a **registered anchor id**,
in the form `` `ptp-telemetry` [anchor-id] ``:

| What the leaf needs | Anchor | Monolith section |
|---|---|---|
| The three lockfile states — and, with them, that a lockfile record exists | `lifecycle-identity-idempotence` | §14.3 |
| The receiver's self-heal **and** the reload-after-probe rule | `lockfile-self-heal` | §14.4 |
| The identity/health wire contract the probe uses | `receiver-identity-wire-contract` | §9.2 |
| The hard lifecycle rules | `lifecycle-status-read` | §14.7 |
| The shared one-JSON-object `action` / `message` envelope convention | `lifecycle-status-read` | §14.8 |
| The auto-start preamble (cache-invalidation consequence, §3.5) | `auto-start-preamble` | §15 |

The leaf opens with exactly that list, under the heading *Substrate dependencies*, so a substrate
change can find its dependents by grepping for the anchor id.

**The anchor-to-section mapping is the innermost enclosing sentinel, not the nearest numbered
ancestor**, and applying it literally is what produces two of the rows above. `0044_01`'s registry
gives §14 `sink-lifecycle`, §14.2 `lifecycle-identity-idempotence`, §14.4 `lockfile-self-heal`, and
§14.6 `lifecycle-status-read`; §14.3, §14.7, and §14.8 carry **no sentinel of their own**, so each is
governed by the nearest preceding sentinel at the same or shallower depth — §14.3 by
`lifecycle-identity-idempotence`, and §14.7 / §14.8 by `lifecycle-status-read`. Converged sibling
`0044_04` states this rule and maps the same three subsections the same way, adding that the pairing
"reads oddly (a *status read* anchor governing the hard lifecycle rules) and is nonetheless what the
file's own rule yields; `0044_09` may re-anchor, this slice may not." This slice adopts that verbatim
rather than asserting the numerically-tidier `sink-lifecycle`, which the registry does **not** back for
any of the three. `sink-lifecycle` governs only §14's own head matter — the lifecycle state diagram —
which this leaf does not rely on, so it is **absent from the list above**, exactly as it is absent from
`0044_04`'s.

**Caveat on the lockfile field enumeration — inherited, not created here.** The lockfile's path and
its field list (`pid`, `port`, `started_at`, `started_by`, the launch token, the OS-reported process
start time, the executable path, `repo_root`, `telemetry_root`) sit **textually inside §14.1**, which
`0044_01` classifies `class=leaf owner=start` (`start-methodology`). `0044_04` retains them in the
monolith rather than carrying them into its leaf (its assumption 2: *"If it is still textually inside
§14.1, it stays in the monolith and only the prose around it is removed"*), which is the right call —
but it leaves the field contract governed by a **leaf** anchor while `stop`, `status`, and the
preamble all read those fields.

This slice does not fix that, and must not: hoisting the enumeration would edit §14.1, a paragraph
`0044_04` owns, in the same region and the same epic.

**So the leaf does not cite the field enumeration at all, and does not need to.** This is the
resolution, not a workaround. `stop` reads the lockfile by **role** — the recorded pid, the recorded
port, the launch token, the store identity — and the leaf names those roles inside its own
verification ordering, where they are `stop`'s subject matter. What the leaf depends on from the
substrate is the **named states** (`lifecycle-identity-idempotence`, §14.3) — and, presupposed by a
vocabulary of states *of a lockfile*, that the record exists at all. That is not the field
enumeration, and it is not the record's **path** either: the path sits in §14.1 beside the fields,
under the same leaf anchor, and the leaf needs it no more than it needs the fields, because `stop`
reads *the store's lockfile* rather than a literal path. The leaf therefore:

- cites `lifecycle-identity-idempotence` for the states — a claim the registry actually backs; and
- **never re-enumerates a field, never cites the enumeration, and never cites the path**, so nothing
  in the leaf depends on where that paragraph ends up.

**Why not cite the enumeration's real anchor.** `start-methodology` governs the text today, but it is
a **leaf** anchor — citing it would make this leaf's contract depend on another leaf, an edge no rule
in the epic sanctions and one that breaks as `0044_04`'s extraction moves prose around it. The role-based
approach above avoids needing that citation at all, which is why it is preferable to either citing a
leaf or asserting a substrate anchor the registry does not back.

**The residual, recorded so it is not lost.** A substrate-consumed contract — the lockfile's **path
and** its field enumeration — still sits under a leaf-owned anchor. That is a real defect in the epic's partition, it is **not
this slice's to fix**, and it blocks nothing here because no artifact of this slice cites it. It is a
**cross-slice item for `0044_09`**, which is the only slice positioned to move it without colliding.
That ownership is not invented here: `0044_01` already assigns the file's remaining re-partitioning to
that slice, leaving `## Purpose` and `## Hard rules` outside its own partition on the stated grounds
that "**Both are re-partitioned by `0044_09`**" and that the normative tail "is re-partitioned by
`0044_09`, not by any single leaf slice". The same reasoning covers a misplaced substrate paragraph:
`0044_09` should give the lockfile path and field enumeration a substrate-classified home with its own
registered anchor. Recorded here because two slices have now each correctly declined to own it, and
that is exactly how such an item goes missing.

**The correction this supersedes.** An earlier draft of this slice cited targets by informal prose
name ("*the substrate lockfile contract*") and justified it as insurance against later slices
renumbering the file. That premise is false: `0044_01`'s frozen-numbering rule forbids renumbering
outright, and the anchor exists precisely so a citation needs neither a churning number nor an
unresolvable phrase. Prose names are also strictly worse than anchors on the property the draft was
reaching for — a grep for `lockfile-self-heal` finds every dependent, a grep for "the receiver's
lockfile self-heal" finds only those who happened to spell it that way.

No `§N.M` form appears in either new file; anchor ids contain none. Where this design document names
a section number, it is a locator for the human reader and for the apply step, never the citation
form the shipped files use.

**The leaf carries §14.5's own anchor.** `0044_01` registers §14.5 as
`id=stop-methodology class=leaf owner=stop` (registry row 37) and obliges the extracting slice to
carry that id into the new file unchanged, so citers of the extracted section keep a stable handle.
The `###` sentinel on §14.6 (`lifecycle-status-read`, substrate) already closes §14.5's leaf region
and is not disturbed.

## 5. The excision, and why it leaves stubs

The stub is not this slice's invention and not a concurrency accommodation. `0044_01` landed it as a
`## Hard rules` bullet and a spec requirement:

> Section numbers … SHALL never change and a vacated number SHALL never be reused … the leaf's
> heading — at its original depth, whether a section or a subsection — and its number SHALL be
> retained as a **redirect stub** whose body is a single line naming the skill the methodology moved
> to, and the extracted skill SHALL preserve the leaf's subsection numbering.

Applied here: §14.5 survives as a **one-line redirect stub at `###` depth, at its own number**, naming
`skills/ptp-telemetry-stop/SKILL.md`; §14.8's stop fragments are replaced in place. The section
headings and their anchor sentinels stay; only the normative prose moves.

That is what keeps every inbound citation resolving without editing a single citer. Measured, not
estimated: the `§14.5` / `§14.8` citations live in **exactly one file** — `scripts/ptp-otel-sink.js`,
**seven** of them (four `§14.5`, three `§14.8`). The monolith, `commands/telemetry.md`, and
`README.md` carry none; the monolith's own §14 back-references are to `§14.6` / `§14.7` in its §22 and
*Hard rules* sections, neither of which this slice touches. `0044_09` owns
the router and docs; **it may not collapse the stubs either**, because frozen numbering is
unconditional and the stub is what the guarantee is made of.

## 6. The script is not touched at all

`scripts/ptp-otel-sink.js` carries **seven** such citations across six comment regions (≈ lines 1219,
1820, 1868, 1880, 1882–1883, and 1994): four cite `§14.5` and three cite `§14.8`. Five of the seven
cite material this slice moves; the other two (≈ 1883 and 1994) cite the shared JSON envelope, which
stays. Those comments explain *why* the code does what it does, and all seven stay exactly as they
are — citation target included.

This is `0044_01`'s decision, not a judgement call available to this slice. Its leaf reference
contract names the two bundled executables as a **closed and explicitly named** exemption whose
*"normative header citations stay on `§N` because frozen numbering keeps them valid and editing a
shipped executable carries behavior risk for no gain"*, and its frozen-numbering requirement is
justified by *"the roughly 250 [citations] inside `scripts/ptp-otel-sink.js` and
`scripts/ptp-telemetry-analyze.js`"* with the scenario *"the bundled scripts cite leaf subsections
heavily, and this is what lets them stay unedited."* `0044_04` honors the same exemption ("No
executable change: `scripts/ptp-otel-sink.js` is untouched"). Re-pointing the comments would make
this slice the only leaf of the seven to break it — and would buy nothing, because §5's redirect stub
already keeps `§14.5` resolving, to a stub that names this very leaf.

The verification is correspondingly simpler and stricter, and belongs in `tasks.md`: the file must not
appear in the diff at all. That replaces the earlier, weaker "no non-comment line changed" check —
an assertion that is both harder to run and permissive of exactly the edit that is now forbidden.
The line-1994 citation is a further reason on its own: it explains the **shared** JSON envelope, which
this slice does not move.

## 7. Why the spec delta is `ADDED`-only

No observable behavior changes, so the existing *"The sink lifecycle is idempotent and manually
controllable"* requirement remains true **verbatim** — it says what `stop` does, never where the prose
lives. Rewriting a ~120-line requirement to relocate paragraphs would produce a large, low-signal diff
that `0044_04` is simultaneously producing against the same requirement.

The three `ADDED` requirements are therefore about **ownership and routing**, which is what actually
changes:

1. The `stop` contract is owned by a dedicated leaf skill and command.
2. Both `stop` front doors resolve to that one contract.
3. The split changes no `stop` behavior and no executable line.

Requirement 3 is what makes this slice reviewable on its own: it is the assertion a reviewer checks
the diff against.

## 8. Risk ledger

| Risk | Mitigation | Residual |
|---|---|---|
| `0044_04` draws the boundary differently | resolved — it converged; its §14.3 column cut is adopted verbatim (§2) | a small conflict in §14.8's shared preamble |
| A rule ends up stated twice | grep the monolith for the moved phrases | none if the task is run |
| A `§14.x` citation dangles | the redirect stub keeps it resolving; a repo-wide sweep across `skills/`, `commands/`, `scripts/`, `README.md` confirms it | none |
| The script is edited | the file must not appear in the diff at all | none |
| The leaf is read without the substrate | the leaf opens by naming its dependencies | none |
| Enumerating the three outcomes drifts from the code | transcribe from `stopReceiver()`; change nothing there | the code remains the source of truth |
