# Brainstorm — 0044_04_telemetry-start-leaf

**Topic:** split the `start` lifecycle action out of the `ptp-telemetry` monolith into a dedicated
command + skill pair, without duplicating or weakening the shared lifecycle state machine.

> **Historical record — superseded on two points.** This brainstorm predates
> `0044_01_telemetry-substrate-core`'s convergence. Its "cite by section **title** first, number
> second, because `0044_09` may renumber" decision is **stale**: `0044_01` froze section numbering
> permanently and requires cross-file citations to name an **anchor id**
> (`` `ptp-telemetry` [anchor-id] ``, its LR-3). It also predates the finding that §14.1 carries the
> lockfile path and field enumeration and must therefore be retained as a **substrate** stub. See
> `proposal.md` § Context and `design.md` §2.2 — those are authoritative; this file is not.

Run autonomously from `/ptp:plan` (per-slice member of `/ptp:plan-multiple`). No clarifying questions
were asked; every ambiguity is resolved below under **Assumptions**.

---

## 1. Context explored

- `skills/ptp-telemetry/SKILL.md` — 3,459 lines, 23 numbered sections plus a 40-bullet *Hard rules*
  block. The whole telemetry contract (config, store layout, ledger, receiver, spans, report,
  retention, Codex, analyze, and the lifecycle) lives in this one file.
- The lifecycle region is **§14 The sink lifecycle** (lines ~1312–1488), eight subsections:

  | § | Title | Who consumes it |
  |---|---|---|
  | §14 head | the ASCII state diagram | start, stop, status |
  | §14.1 | `start` | `start` only |
  | §14.2 | Idempotence is by *identity*, not occupancy | `start`; the invariant is cited by §14.7 and the spec |
  | §14.3 | Two lockfile states, never conflated + the port-migration check | `start`, `stop`, `status`, §15.1 preamble |
  | §14.4 | The receiver repairs its own lockfile | the receiver; the reload rule binds **every** lifecycle caller |
  | §14.5 | `stop` | `stop` only (slice 0044_05) |
  | §14.6 | `status` — read-only | `status` (slice 0044_02) |
  | §14.7 | The hard lifecycle rules | all three, plus `export` |
  | §14.8 | Running them | start/stop/status invocation lines + the per-action JSON vocabulary |

- **§15 The telemetry auto-start preamble** (lines ~1491–1638) is a second consumer of the same
  material: step 2 *is* the port-migration check, step 4 *is* the identity probe, step 5 *is* "perform
  the §14 idempotent start with `started_by=auto`". §15 is invoked from
  `skills/ptp-run-at-model/SKILL.md`.
- **§9.2** pins the identity/health wire contract (`GET /ptp-sink/identity`, ten fields) and **§9.3**
  pins the write path and the store's managed-`.gitignore` policy — both already claimed by slice
  0044_01 as substrate, because the receiver executable, the preamble, `export`, and `status` all
  read them.
- `commands/telemetry.md` — 114 lines, a thin seven-arm router. Its steps say *"Invoke the
  `ptp-telemetry` skill, naming the subcommand"*; `start` gets one table row (line 15) and is named in
  four *Hard rules* bullets. Its closing rule is **"Never restate the skill's contract here."**
- `scripts/ptp-otel-sink.js` carries the one executable implementation of `start` / `stop` / `status`
  / `preamble`, each printing one JSON object. `start` actions: `started` | `already-listening` |
  `refused` | `start-failed`.
- `openspec/specs/telemetry/spec.md` — the `telemetry` capability, 42 requirements. The relevant one
  is **"The sink lifecycle is idempotent and manually controllable"** (line 1668), which specifies
  start, the migration check, identity-idempotence, the two lockfile states, the self-heal, the
  reload rule, and stop — all in one requirement. No requirement today says *where* the start prose
  lives.
- `npx -y openspec list` (snapshot supplied by the orchestrator, part f): **"No active changes
  found."** `npx -y openspec list --specs` includes a `telemetry` capability (42 requirements). No id
  collision with `0044_04_telemetry-start-leaf`.

## 2. The problem, stated precisely

The monolith is a single file that eight `/ptp:telemetry` subcommands, the auto-start preamble, the
receiver executable, and `ptp-run-at-model` all load in full. A reader who wants to know what
`start` does pays for the report methodology, the Codex join, and the analyze engine. The epic's
answer is one skill + one command per subcommand over a shared substrate.

This slice takes **`start`** — and `start` is the hardest of the lifecycle three, because its prose is
the most entangled with text other actions need:

1. `start` **writes** the lockfile whose field set `stop`, `status`, the preamble's cache validation,
   and the receiver's self-heal all **read**.
2. `start` **replaces** a stale lockfile and **refuses** on a live-non-matching one — but those two
   states are also what `stop` reports and what `status` displays.
3. The **port-migration check** is described in §14.3 as belonging to `start`, yet §15.1 step 2 runs
   it too, from the substrate-resident preamble.
4. The **single-listener invariant** in §14.2 is quoted by §14.7's orphan-tradeoff bullet.

So a naive "cut §14.1–14.3 and paste into the leaf" both breaks slice 0044_05 (stop loses the lockfile
states it reports) and inverts the dependency direction (substrate §15 would have to cite a leaf).

## 3. The governing constraint I derived

**Substrate must never depend on a leaf for a *definition*.** 0044_01 landed the substrate first, and
`ptp-run-at-model`, the receiver, `export`, and every sibling leaf consume it. If
`skills/ptp-telemetry/SKILL.md` has to say "see `ptp-telemetry-start` for what a stale lockfile is",
then every consumer of the substrate transitively loads a leaf, and the split has bought nothing.

There is a second, weaker edge that *is* acceptable: substrate may **name** a leaf as the performer of
a user-facing action (an *invocation* edge, exactly what the router arm is). It must not **rely** on
one for a contract (a *contract* edge). That distinction is the load-bearing idea of this design and
it generalizes to every remaining slice of epic 0044.

## 4. Options considered

### Option A — Verb/noun split, with the lockfile states promoted to a named shared vocabulary *(recommended)*

The leaf owns the **verb** (`start`: what it does, in what order, and each terminal outcome). The
substrate keeps the **nouns** the verb is evaluated against (the identity wire contract, the
lockfile's field set, the lockfile *states*, the single-listener/single-writer invariant, the
`.gitignore` policy, the preamble, the hard lifecycle rules).

Concretely:

**Moves to `skills/ptp-telemetry-start/SKILL.md`:**
- §14.1's action prose — launch in the background, the `.gitignore` reconciliation *ordering*
  ("before the lockfile is written", citing §9.3 for the policy content), the write of the lockfile
  *per the substrate field contract* (never re-enumerating the fields), the non-fatal
  `telemetry.mode ≠ on` refusal, and the bind-failure report naming `telemetry.port`.
- §14.2's *decision procedure* — probe, verify identity against the **reloaded** lockfile, no-op with
  the existing pid on a match, non-fatal conflict naming `telemetry.port` on anything else, never a
  second listener on a served port.
- §14.3's *port-migration refusal as start's own obligation* — that the check runs **inside `start`
  itself, before the port probe**, and is never delegated to the preamble, with the rationale.
- §14.8's start line, the CRLF self-heal step before the session's first real launch, and start's
  four-value action vocabulary.

**Stays in `skills/ptp-telemetry/SKILL.md` (substrate):**
- The §14 head diagram; the lockfile-state definitions, promoted from two named states to **three**
  — `stale`, `live-non-matching`, and `migration-conflict` — so that the migration case has a
  substrate *name* the preamble (§15.1 step 2), `stop`, `status`, and this leaf can all cite without
  any of them citing each other; §14.4 in full; §14.7 in full; §15 in full; §9.2 and §9.3 in full;
  the lockfile field enumeration wherever 0044_01 left it.
- §14.5 (`stop`) and §14.6 (`status`) are untouched by this slice — 0044_05 and 0044_02 own them.

**Tradeoffs.** Risk: low — no executable changes, no behavior change, and the only edits to shared
text are (a) deleting start-action prose and (b) naming a third lockfile state that already existed
as an unnamed paragraph. Effort: moderate, because the cut is paragraph-level rather than
section-level and every removed paragraph must leave a citation behind. Reversibility: high — the
leaf is additive and the router arm is one line. Blast radius: `commands/telemetry.md` (one arm),
the monolith's §14 region, and one new command + one new skill.

### Option B — Move the whole §14 lifecycle into one `ptp-telemetry-lifecycle` skill

Cut §14.1–14.6 wholesale into a single lifecycle skill covering start, stop, and status.

**Rejected.** It contradicts the epic's decomposition (one skill per subcommand), and it collides
head-on with two sibling slices already in flight: 0044_02 has taken `status` and 0044_05 will take
`stop`. It also leaves substrate §15 citing a leaf for the migration check. The only thing it buys is
a simpler cut, and it buys that by re-creating a smaller monolith.

### Option C — Self-contained leaves: copy the shared state machine into each action's skill

Give `ptp-telemetry-start` and `ptp-telemetry-stop` each their own full copy of the lockfile states,
the identity test, and the reload rule, so each leaf reads standalone.

**Rejected, and worth recording *why* rather than just YAGNI-ing it.** The duplicated text is
precisely the contract that stops ptp from killing a stranger's process after a pid reuse (§14.5) and
from starting a second writer into one store (§14.2/§9.3). Two copies drift, and the drift is silent
until it is a terminated unrelated process. The monolith already states the opposing rule twice — the
§10.7 single-source rule for the mapping tables, and the *Hard rules* bullet *"The record shape is
defined here and nowhere else"* — so Option C would be a local convenience bought against the file's
own stated discipline. Reader convenience is instead served by the leaf citing the substrate section
by **title**, which costs one lookup and cannot drift.

**Chosen: Option A.**

## 5. Design

### 5.1 New files

**`skills/ptp-telemetry-start/SKILL.md`** — the start action, and nothing else. Structure:

1. *Purpose* — one paragraph: bring this store's OTLP receiver up, idempotently, or refuse and say
   why. Explicit non-ownership list: not the wire contract, not the auto-start preamble, not the
   receiver executable, not `stop`, not `status`.
2. *What this skill does not define* — a short citation table pointing at the substrate sections
   (identity/health wire contract; lockfile field contract; the three lockfile states; the self-heal
   and the reload-after-probe rule; the managed `.gitignore` policy; the auto-start preamble; the
   hard lifecycle rules). Cited by **title first, number second**, so a later renumbering (0044_09)
   cannot orphan a reference.
3. *The start sequence, in fixed order* — (1) resolve `telemetry.mode`, refuse non-fatally naming
   `telemetry.mode` when it is not `on`; (2) the port-migration check, **before** the port probe;
   (3) the identity probe against the reloaded lockfile; (4) stale-lockfile replacement; (5) the
   `.gitignore` reconciliation; (6) the lockfile write; (7) the launch, and the bind-failure report.
4. *Terminal outcomes* — the four actions (`started`, `already-listening`, `refused`, `start-failed`),
   each with what to relay.
5. *Running it* — the CRLF self-heal reference plus the one `node … ptp-otel-sink.js start` line.
6. *Hard rules* — start-scoped only: never a second listener on a served port; never overwrite a
   lockfile that verifies a live identity-matching receiver; never retry a bind failure silently;
   never write a Claude Code setting; never invoke `setup`; never stop anything.

**`commands/telemetry-start.md`** — a thin front door in the shape of `commands/telemetry.md`:
frontmatter `description` + `argument-hint` (takes no argument), a two-line body, one step
("invoke the `ptp-telemetry-start` skill"), and the same closing rule — *never restate the skill's
contract here*. Exempt from the branch guard, runs no `openspec validate`, resolves no selector, and
runs **no auto-start preamble** (§15.7's reason applies unchanged: `/ptp:telemetry*` stays outside the
`ptp-run-at-model` funnel).

### 5.2 Edits to existing files

- `commands/telemetry.md`: the `start` router arm delegates to `ptp-telemetry-start` instead of to
  `ptp-telemetry`. The table row and the `start`-naming hard rules stay accurate. `/ptp:telemetry
  start` keeps working byte-for-byte from the user's side — this slice **adds** an entry point, it
  does not move one.
- `skills/ptp-telemetry/SKILL.md`: delete the start-action prose from §14.1/§14.2/§14.3/§14.8; leave
  a one-line pointer where §14.1 was; promote the migration paragraph's *rule* into §14.3's state
  list as the third named state. Everything else in §14 is untouched.

### 5.3 The boundary, stated so slice 0044_05 can cite it

Both this slice and 0044_05 edit §14. The rule that keeps them from fighting:

> A paragraph moves to an action leaf **iff** (1) it is only reachable by performing that action, and
> (2) nothing substrate-resident and no other action needs to cite it. Otherwise it stays in
> substrate. The lockfile *states* are substrate nouns; what each action *does* on encountering a
> state is that action's verb.

Applied to the two slices, the file regions are disjoint: this slice edits §14.1, §14.2, the migration
paragraph of §14.3, and §14.8's start line. Slice 0044_05 edits §14.5 and §14.8's stop line, and
**reads** §14.3's now-three-state list without editing it. Only §14.3 and §14.8 are shared, and in
both the two slices touch different paragraphs/lines. If 0044_05 lands first, §14.3 already carries
the three named states and this slice's edit there becomes a no-op deletion.

### 5.4 What is deliberately not carried

The wire contract (§9.2) and the auto-start preamble (§15) both stay in substrate — 0044_01 put them
there because `ptp-run-at-model`, `export`, `status`, and the receiver consume them and none of those
should have to load a start leaf. The receiver executable (`scripts/ptp-otel-sink.js`) is not touched
at all: this slice relocates prose and rewires one router arm. The `stop` path is 0044_05's.

## 6. Assumptions (autonomous mode — recorded, not asked)

1. **0044_01 has landed the substrate** at the same path and skill name (`skills/ptp-telemetry/SKILL.md`,
   skill `ptp-telemetry`), holding §9.2, §9.3, the lockfile field/identity contract, §14.4, and §15.
   If it renamed or re-pathed the file, apply-time retargets citations only — no design change. This
   slice is planned against the monolith as it stands on `master` today.
2. **Citations are by section title first**, number second, because 0044_09 may renumber.
3. **The lockfile field enumeration is substrate**, wherever 0044_01 left it. This slice never moves
   it and never re-enumerates it — if it is still textually inside §14.1, the enumeration stays in the
   monolith and only the prose around it is removed. This is deliberately conflict-minimizing: the
   slice's deletions are scoped to action prose and can never damage contract text another slice owns.
4. **Both entry points coexist.** `/ptp:telemetry start` and `/ptp:telemetry-start` produce identical
   behavior; the router arm is not deprecated here (0044_09 owns the router-and-docs pass).
5. **No executable change.** `scripts/ptp-otel-sink.js` and its four `start` action values are
   unchanged; the leaf documents them rather than redefining them.
6. **Spec delta is ADDED, not MODIFIED.** Nothing in the existing requirement *"The sink lifecycle is
   idempotent and manually controllable"* becomes false — `/ptp:telemetry start` is still provided and
   every behavioral clause still holds. What is new is a *topology* obligation (the start action is
   defined in exactly one file, a dedicated skill; the substrate never cites it for a definition),
   which no requirement covers today.
7. **`ptp` is a prompt-only plugin**, so "prose location" *is* behavior and is spec-worthy; there is
   no unit-test harness, and verification is by inspection plus `openspec validate --strict`.

## 7. Risks and edge cases

| Risk | Handling |
|---|---|
| Substrate ends up citing the leaf (dependency inversion) | §5.3's rule plus the third named lockfile state; a verification task greps the monolith for `ptp-telemetry-start` and expects zero *definitional* hits |
| Start prose ends up in two files (drift on a safety contract) | A verification task greps for the distinctive start phrases (`already-listening`, `port-migration`, `started_by=auto`) and confirms each definition has exactly one home |
| Merge collision with 0044_05 in §14.3 / §14.8 | Regions are paragraph-disjoint (§5.3); both orders of landing are safe, and the second lander's state-promotion edit degrades to a no-op |
| A reader of the leaf misses a substrate rule (e.g. reload-after-probe) | The leaf's step 3 names the reload obligation inline as a *step* while citing the substrate for the *rule* — the step is start's verb, the rule is substrate's noun |
| `/ptp:telemetry start` silently changes behavior | The router arm change is delegation-target-only; the leaf's step order is a faithful transcription of §14.1–14.3, and a task diffs the two |
| A future edit "simplifies" the split back together | The leaf's *Purpose* states its non-ownership list explicitly, and the substrate's pointer states why the prose left |

## 8. Success criteria

1. `skills/ptp-telemetry-start/SKILL.md` and `commands/telemetry-start.md` exist and carry the start
   action only — no wire contract, no preamble, no stop, no status.
2. `skills/ptp-telemetry/SKILL.md` no longer carries start-action prose, and still carries the wire
   contract, the lockfile states (now three, named), the self-heal, the preamble, and the hard
   lifecycle rules.
3. `grep -n "ptp-telemetry-start" skills/ptp-telemetry/SKILL.md` yields no *definitional* dependency.
4. `commands/telemetry.md`'s `start` arm delegates to the leaf; `/ptp:telemetry start` behavior is
   unchanged.
5. Every start behavior specified by the existing telemetry requirement is still stated exactly once
   across the two files.
6. `npx -y openspec validate 0044_04_telemetry-start-leaf --strict` passes.
