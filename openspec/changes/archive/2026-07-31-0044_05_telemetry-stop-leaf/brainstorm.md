# Brainstorm — 0044_05_telemetry-stop-leaf

*Produced by `superpowers:brainstorming` in autonomous mode (invoked from `/ptp:plan`). No
clarifying questions were asked; every ambiguity is resolved below and recorded under
**Assumptions**.*

## Context

`skills/ptp-telemetry/SKILL.md` is a 3,459-line monolith that owns eight distinct `/ptp:telemetry`
subcommands plus the substrate they share (config resolution, store layout, the ledger record, the
OTLP wire contract, the span schema, the receiver lockfile). `commands/telemetry.md` is a 114-line
router whose step 1 hands *every* subcommand to that one skill by name.

The epic this slice belongs to splits the monolith into **one skill + one command per subcommand**,
over a shared substrate. This slice takes the **`stop` action** — today §14.5 of the monolith, plus
the `stop` fragments of §14.8 (*Running them*).

The stop contract is small but load-bearing, and it is the one lifecycle action that **signals another
process**. Its rules exist because getting it wrong kills a stranger's process:

- **Verify before signalling** — recorded pid live, listener on the recorded port answering the
  identity probe, launch token matching — and terminate **only** on a full match.
- **An absent lockfile is "unknown", never "nothing is running"** — probe first, because the probe is
  what triggers the receiver's own lockfile self-heal, and only then run the ordinary verification.
  **Never kill on a port answer alone.**
- **Remove nothing automatically on a mismatch** — a stale or mismatched lockfile is reported, not
  deleted.

## Assumptions

Recorded rather than asked, per the autonomous contract.

- **A1 — the substrate exists.** `0044_01_telemetry-substrate-core` has landed a substrate contract
  that owns the **receiver lockfile**: its path and fields, the *stale* vs *live-but-non-matching*
  distinction, the receiver's self-heal, and the mandatory **re-read-the-lockfile-after-any-probe**
  rule. This slice **cites** that contract and restates none of it. If the substrate turns out to own
  a smaller set, the leaf's citation targets shift; its own prose does not.
- **A2 — the boundary 0044_04 draws.** `0044_04_telemetry-start-leaf` is being planned concurrently
  and edits the same §14 region. This slice assumes the boundary falls as:
  - **shared / substrate** — the §14 state diagram, the lockfile record and its two states, the
    self-heal and reload-after-probe rule, §14.7's hard lifecycle rules (which constrain *other*
    commands, not stop's own behavior), and §14.8's "each prints one JSON object carrying `action`
    and, on anything other than plain success, a `message` to relay" envelope convention;
  - **per-action** — §14.1 + §14.2 (start → 0044_04), §14.5 + stop's action vocabulary and its
    outcome paragraphs (stop → **this slice**), §14.6 (status → 0044_02).
  This slice touches **only** the stop half. If 0044_04 draws the line differently, the reconciliation
  is confined to which section stubs remain — see **D3** and **R1**.
- **A3 — no behavior changes.** This is a prose relocation. `scripts/ptp-otel-sink.js` is not modified
  except for **comment text** that would otherwise cite section numbers that no longer exist.
- **A4 — docs are 0044_09's.** `README.md` describes `/ptp:telemetry stop`; the epic's final slice owns
  documentation. This slice leaves README untouched.

## Approaches considered

### Option 1 — move the prose, cite the substrate by name, leave numbered stubs *(recommended)*

Create the leaf skill and command. **Delete** §14.5 and the stop fragments of §14.8 from the monolith,
leaving a one-line pointer **at the same section numbers**. The leaf cites the substrate and the shared
lifecycle rules **by contract name**, never by section number.

- **Risk:** low. No behavior changes; the surviving pointer keeps every inbound `§14.x` reference
  resolvable.
- **Effort:** two new prose files, one surgical monolith edit, one router arm, comment re-pointing.
- **Reversibility:** total — the prose is recoverable from git.
- **Blast radius:** the stop path only. Start, status, export, report, analyze, setup untouched.
- **Concurrency:** *not renumbering* is what makes this safe to land beside 0044_04, which is editing
  §14.1–§14.2 in the same region. Renumbering would collide textually and dangle references.

### Option 2 — copy into the leaf, leave §14.5 in place as a "summary"

- **Risk:** high, and of the worst kind: two normative statements of a process-killing rule that drift
  apart silently. The epic's entire point is one statement per rule.
- **Rejected.**

### Option 3 — fold stop into the substrate skill instead of a leaf

The lockfile contract already lives there; stop is mostly lockfile verification.

- **Risk:** medium. It defeats the epic's goal (one skill per subcommand), and it puts a *command
  action* in a contract that is supposed to be action-agnostic — status and start verify the same
  lockfile without being substrate.
- **Rejected**, but it does confirm the boundary: the substrate owns the **file and its states**; the
  leaf owns **what stop does with them**.

**Chosen: Option 1.**

## Design

### D1 — two files, one contract

- `skills/ptp-telemetry-stop/SKILL.md` — the stop contract. Verify-before-signal ordering, the
  absent-lockfile probe path, the outcome vocabulary, the posture statement.
- `commands/telemetry-stop.md` — a thin front door (frontmatter `description` + `argument-hint`,
  a steps block that invokes the skill, hard rules that cite rather than restate). This mirrors the
  established repo shape: `commands/backlog-add.md` → `skills/ptp-backlog*`.

Both are discovered by directory convention; `.claude-plugin/plugin.json` enumerates nothing and is
not touched.

### D2 — two front doors, one contract

`commands/telemetry.md`'s dispatch gains an explicit `stop` arm that invokes **`ptp-telemetry-stop`**
rather than `ptp-telemetry`. `/ptp:telemetry stop` keeps its spelling, its place in the seven-row
subcommand table, and its behavior exactly. `/ptp:telemetry-stop` is a second front door onto the same
skill. Neither is deprecated, and there is no third path.

### D3 — the monolith keeps numbered stubs

§14.5 becomes a single pointer line; §14.8's stop CLI line, stop action vocabulary, and the
`not-stopped` paragraph move out and are replaced by a pointer. The **numbers do not shift**. This is
a deliberate concurrency decision (A2), not tidiness.

### D4 — cite by name, never by number

The leaf refers to *the substrate lockfile contract*, *the receiver's lockfile self-heal*, *the
reload-after-probe rule*, and *the hard lifecycle rules* **by name**. Section numbers churn as eight
sibling slices carve up one file; names do not.

### D5 — the posture statement ("nothing else is touched")

Stop terminates **one** process and removes **one** file. It writes no CSV, appends no ledger row,
reads and prunes no `raw/`, never runs the auto-start preamble, never triggers `export`, and changes no
configuration. Stated as an explicit posture in the same style the monolith already uses for `status`
(read-only), `report` (deletes only aged raw files), and `analyze` (deletes nothing) — the repo's
existing convention is that each subcommand's posture is worded *differently* because they genuinely
differ.

### D6 — comment re-pointing in the shipped script

`scripts/ptp-otel-sink.js` carries `§14.5` / `§14.8` citations in **code comments** (lines ~1219, 1820,
1868, 1880–1883). Once the prose moves, those cite a stub. They are re-pointed to the leaf **by name**.
Comments only — no executable line changes, no behavior change.

### D7 — two outcomes the monolith under-documents

Reading the shipped `stopReceiver()` against §14.8 surfaced a genuine prose gap the move should close,
because the leaf is supposed to be the complete stop contract:

- **`not-stopped`** — the process verified and was signalled but was still answering when the bounded
  wait elapsed. The lockfile is **deliberately left intact**. §14.8 documents this.
- **`stopped` with the lockfile not removed** — the process really did terminate, but the lockfile
  could not be unlinked (anything other than `ENOENT`). The action stays `stopped` because it is true,
  and the outcome carries a `message` rather than being silent. §14.8 does **not** document this today.
- **`refused`** — §14.8 lists it in stop's vocabulary without naming a trigger. The shipped script has
  exactly one: a receiver answered on the configured port but **no lockfile could be read** even after
  the probe. Notably, stop has **no `telemetry.mode` gate** — unlike `start`, which refuses when the
  mode is not `on`. That asymmetry is correct and worth stating: a mode-gated stop would make a live
  receiver unstoppable through ptp the moment the mode was switched off.

The leaf documents all three **as shipped**. This adds no behavior; it removes an under-specification.

## Risks & edge cases

- **R1 — 0044_04 draws the boundary differently.** Mitigated by D3 (no renumbering) and D4 (no
  number-citations): the reconciliation reduces to which stub lines survive, and a merge conflict, if
  any, is confined to §14.8's shared preamble.
- **R2 — prose duplication.** The single hardest invariant: after this change, **exactly one** file
  states each stop rule. Verified by grepping the monolith for the moved phrases.
- **R3 — dangling references.** Inbound citations exist in `skills/ptp-telemetry/SKILL.md`,
  `commands/telemetry.md`, `README.md`, and `scripts/ptp-otel-sink.js`. Handled by a repo-wide sweep
  (D6, plus a task).
- **R4 — the two front doors drift.** Prevented structurally: the command holds no methodology, so
  there is nothing in it that *can* drift.
- **R5 — an over-eager edit changes behavior.** The script is comment-only. A task asserts the
  executable diff is empty.
- **R6 — a reader lands on the leaf without the substrate.** The leaf opens by naming its
  dependencies, so a reader who arrives via `/ptp:telemetry-stop` is pointed at the lockfile contract
  before the verification rules assume it.

## Success criteria

1. `skills/ptp-telemetry-stop/SKILL.md` and `commands/telemetry-stop.md` exist and hold the complete
   stop contract.
2. `skills/ptp-telemetry/SKILL.md` states **no** stop rule normatively; §14.5 and §14.8's stop
   fragments are pointers.
3. `/ptp:telemetry stop` and `/ptp:telemetry-stop` both reach `ptp-telemetry-stop` and behave
   identically.
4. No `§14.5` / `§14.8` citation anywhere resolves to removed prose.
5. `scripts/ptp-otel-sink.js`'s executable lines are byte-identical.
6. `npx -y openspec validate 0044_05_telemetry-stop-leaf --strict` passes.
