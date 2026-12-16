# 0044_05_telemetry-stop-leaf — split the `stop` action into its own skill and command

## Why

`skills/ptp-telemetry/SKILL.md` is a 3,459-line monolith that owns all seven subcommands at once, so the
one lifecycle action that **signals another process** — `stop` — is documented in the middle of a file
nobody reads end to end. Extracting it gives the process-killing rules their own reviewable surface
and is a prerequisite for the rest of the epic's per-subcommand split.

## What Changes

- Add `skills/ptp-telemetry-stop/SKILL.md` — the complete `stop` contract: verify-before-signal, the
  absent-lockfile probe path, the outcome vocabulary, and the "nothing else is touched" posture.
- Add `commands/telemetry-stop.md` — a thin `/ptp:telemetry-stop` front door that holds no methodology.
- Remove the `stop` prose from `skills/ptp-telemetry/SKILL.md` (§14.5 and §14.8's `stop` fragments),
  leaving **redirect stubs at the same section numbers and heading depths**, per `0044_01`'s
  frozen-numbering rule.
- Rewire `commands/telemetry.md`'s `stop` dispatch arm to invoke `ptp-telemetry-stop`.
- Leave `scripts/ptp-otel-sink.js` **entirely unedited**, comments included. Its `§14.5` / `§14.8`
  citations keep resolving through the redirect stubs, and `0044_01` makes the two bundled
  executables a closed, explicitly named `§N` exemption.
- Enumerate all three unhappy shipped `stop` outcomes in the leaf: `not-stopped` (documented in the
  monolith today and moved as-is) plus the two it under-specifies — `stopped` with the lockfile not
  removed, and `refused`'s single trigger.
- Not breaking. `/ptp:telemetry stop` keeps its spelling and its behavior exactly.

## Context

The telemetry contract lives in one file, `skills/ptp-telemetry/SKILL.md`, with `commands/telemetry.md`
as a 114-line router whose step 1 hands *every* subcommand to that one skill by name. The `stop`
action occupies §14.5 plus fragments of §14.8 (*Running them*) — its CLI invocation line, its
six-name action vocabulary, and the `not-stopped` paragraph.

`stop` is small but it is the only lifecycle action that terminates a process, and its rules exist
because getting them wrong kills a stranger's process: verify the recorded pid is live, the listener on
the recorded port answers the identity probe, and the launch token matches — then terminate, and only
then remove the lockfile. An **absent** lockfile means "unknown", never "nothing is running", because
the probe is what triggers the receiver's own lockfile self-heal. On any mismatch, report and remove
nothing. None of that is discoverable today without reading a 3,459-line file.

The gap is structural rather than behavioral: the shipped implementation in
`scripts/ptp-otel-sink.js` (`stopReceiver()`) is correct, but the prose that governs it is buried and
under-specifies two of its unhappy shipped outcomes. Note the precise claim: §14.8 already **names**
all six `stop` action values and already documents `not-stopped` in full, so nothing is missing from
the vocabulary. What is missing is the condition and aftermath of two outcomes — `stopped` with the
lockfile not removed, and `refused`'s trigger. The script's own `§14.5` / `§14.8` comment citations are
**not** part of the gap — `0044_01` names both bundled executables as a closed `§N` exemption and
guarantees their citations survive extraction through the redirect stub, so this slice does not touch
them.

*Part of splitting "split the ptp-telemetry monolith into one skill + one command per subcommand" into
slices 0044_01_telemetry-substrate-core, 0044_02_telemetry-status-leaf, 0044_03_telemetry-setup-leaf,
0044_04_telemetry-start-leaf, 0044_05_telemetry-stop-leaf, 0044_06_telemetry-export-leaf,
0044_07_telemetry-analyze-leaf, 0044_08_telemetry-report-leaf, 0044_09_telemetry-router-and-docs. This
slice depends on 0044_01_telemetry-substrate-core and 0044_04_telemetry-start-leaf.*

**What the two dependencies fix in place.** `0044_01` supplies the anchor `stop-methodology` on
§14.5, the frozen-numbering + redirect-stub rule, the leaf reference contract (cite by anchor, open
with a *Substrate dependencies* list), and the closed `§N` exemption for the two bundled scripts.
`0044_04` supplies the three-state lockfile vocabulary and the rule that the §14.3 state table's
*Definition* column is substrate while its *What `stop` does* column is this slice's.

## Goals

- A reader can find the complete `stop` contract in one focused file, `skills/ptp-telemetry-stop/SKILL.md`.
- Exactly **one** file of skill/command prose states each `stop` rule normatively. (The OpenSpec
  capability spec under `openspec/specs/` states requirements *about* that prose and is not a second
  copy of it — the invariant is about the contract's implementation documentation, not about spec
  artifacts.)
- Both `/ptp:telemetry stop` and `/ptp:telemetry-stop` resolve to that one contract and behave identically.
- The leaf **cites** the substrate lockfile contract by **anchor**, per `0044_01`'s leaf reference
  contract, rather than restating any part of it.
- No `§14.5` / `§14.8` citation anywhere in the repo resolves to removed prose, and no citer is edited
  to achieve it. The two resolve differently: `§14.5` citations land on its **redirect stub**, while
  `§14.8` citations of the moved `stop` fragments land on the **inline pointer** inside a §14.8 that
  is not stubbed and keeps its shared prose.
- The three unhappy shipped outcomes — including the two the monolith under-documents — are
  enumerated in the leaf, as shipped.

## Non-goals

- The `start` path (`0044_04`), `status` (`0044_02`), `setup` (`0044_03`), `export` (`0044_06`),
  `analyze` (`0044_07`), `report` (`0044_08`).
- The OTLP identity/health **wire contract**, the lockfile record itself, and the lockfile **state
  vocabulary** — all substrate. `0044_01` classifies them; `0044_04` promotes the state list from two
  named states to three (`stale`, `live-non-matching`, `migration-conflict`).
- Any **auto-stop** by another ptp command. The hard rule that no ptp command stops the receiver
  automatically is unchanged and stays with the shared lifecycle rules.
- Any change to `scripts/ptp-otel-sink.js` at all — executable lines **and** comments. It is read as
  the source of truth for the outcome vocabulary and left alone.
- `README.md` and any other user-facing documentation — `0044_09`.
- `commands/telemetry.md`'s YAML `description` frontmatter, whose *"Delegates all methodology to the
  shared ptp-telemetry skill"* sentence goes stale as the leaves land (and is already stale for
  `start` after `0044_04`). `0044_09` rewrites it in the one pass that reduces the router to a thin
  front door; this slice edits the `stop` dispatch arm and nothing else in that file.
- Renumbering `skills/ptp-telemetry/SKILL.md`'s sections.
- Adding a `telemetry.mode` gate to `stop`.

## Alternatives considered

1. **Copy the prose into the leaf and leave §14.5 in place as a "summary".** Lower merge risk against
   the sibling `0044_04`, and no inbound reference can dangle. Rejected: it creates two
   normative statements of a **process-killing** rule that will drift silently, which is precisely what
   the epic exists to eliminate. Reversibility is good but the failure mode is invisible.
2. **Fold `stop` into the substrate skill (`ptp-telemetry` itself) instead of a leaf.** The lockfile contract already lives
   there and `stop` is mostly lockfile verification, so the coupling argument is real. Rejected: it
   defeats the epic's one-skill-per-subcommand goal and puts a *command action* inside a contract that
   must stay action-agnostic — `start` and `status` verify the same lockfile without being substrate.
   The exercise did fix the boundary usefully: the substrate owns **the file and its states**, the leaf
   owns **what `stop` does with them**.
3. **`MODIFY` the existing shared lifecycle requirement to relocate `stop`'s clauses.** The
   spec-purist option. Rejected: the requirement is ~120 lines, `0044_04` already targets the `start`
   half of the same requirement, and **no observable behavior changes** — so an `ADDED`-only
   delta is both accurate and collision-free. Recorded because it is the choice a reviewer will ask about.
4. **Have `/ptp:telemetry-stop` delegate to `/ptp:telemetry stop`.** Rejected: no repo precedent for a
   command invoking another command; every ptp command front-doors a **skill**.
5. **Renumber §14 after the excision.** Rejected — and not actually available: `0044_01`'s
   frozen-numbering rule is a `## Hard rules` bullet and a spec requirement ("Section numbers … SHALL
   never change … the file SHALL NOT be renumbered"), because renumbering would dangle every inbound
   `§14.x` reference including the ~250 in the two shipped scripts. Recorded because it is the option
   a reviewer will ask about; the redirect stub is what replaces it.

## Design

**Two files, one contract.** `skills/ptp-telemetry-stop/SKILL.md` holds the methodology;
`commands/telemetry-stop.md` is a thin front door with `description` / `argument-hint` frontmatter, a
steps block that invokes the skill, and hard rules that cite rather than restate. This mirrors the
established repo shape (`commands/backlog-add.md` → `skills/ptp-backlog*`). Both are discovered by
directory convention — `.claude-plugin/plugin.json` enumerates nothing and is not touched.

**Two front doors, one contract.** `commands/telemetry.md`'s dispatch gains an explicit `stop` arm
invoking `ptp-telemetry-stop`. The seven-row subcommand table, the `/ptp:telemetry stop` spelling, and
its behavior are unchanged. Neither front door is deprecated and there is no third path. The command
holds no methodology, so there is nothing in it that *can* drift from the skill.

**Numbered stubs, not renumbering.** §14.5 becomes a one-line redirect stub **at its own `###`
heading depth and number**; §14.8's `stop` CLI line, action vocabulary, and `not-stopped` paragraph
move out behind a pointer. Section numbers do not shift. This is not a concurrency accommodation for
`0044_04` — it is `0044_01`'s frozen-numbering rule, which additionally obliges **this slice's leaf to
preserve the extracted subsection's numbering**, so a pre-existing `§14.5` citation resolves to the
stub, which names the new skill, where the same number still identifies the same content.

**Cite the substrate by anchor.** `0044_01` gave every citable section a stable, number-independent
anchor id precisely so leaves would not have to choose between fragile numbers and unresolvable prose
names. Its leaf reference contract is binding here: cross-file citations name the anchor
(`` `ptp-telemetry` [lockfile-self-heal] ``), and the leaf opens with a *Substrate dependencies* list
naming the anchors it relies on. The leaf also carries §14.5's own anchor id, `stop-methodology`,
into the new file unchanged. No `§N.M` form appears in either new file — anchors contain none.

**Posture.** `stop` signals at most one process and removes at most one file, and the two are
ordered rather than paired — it removes the file only after the receiver is confirmed to have stopped
answering on the recorded port (never on an observation of process exit, which is not what the shipped
code checks), and may reach that confirmation and still fail to remove. It writes no CSV, appends no ledger
row, reads and prunes no `raw/`, never runs the auto-start preamble, never triggers `export`, and
changes no configuration — stated in the same per-subcommand style the repo already uses for `status`,
`report`, and `analyze`, whose postures are worded differently because they genuinely differ.

**The script is not touched.** `scripts/ptp-otel-sink.js` cites `§14.5` / `§14.8` in comments at
roughly lines 1219, 1820, 1868, 1880–1883, and 1994. Those citations stay exactly as they are:
`0044_01` makes the two bundled executables a **closed, explicitly named** `§N` exemption, on the
reasoning that frozen numbering plus the redirect stub keeps them correct while editing a shipped
executable to reword a citation carries behavior risk for no gain. Re-pointing them would also make
this slice the only one of the seven leaves to break an exemption `0044_04` and the rest honor.

## Risks & edge cases

- **`0044_04` draws the boundary differently.** Reconciled, not merely mitigated: `0044_04` has since
  converged, and it declares the §14.3 state table's **columns** to be the cut — only the
  *Definition (substrate)* column becomes substrate text, while the *What `stop` does* column is this
  slice's leaf text. That is the boundary this slice adopts. Non-collision still holds structurally:
  no renumbering, disjoint touched paragraphs (`0044_04`: §14.1, §14.2's decision procedure, §14.3's
  migration paragraph, §14.8's start line; here: §14.5 and §14.8's stop fragments), so any merge
  conflict is confined to §14.8's shared preamble.
- **Prose duplication.** The hardest invariant to hold. After the change, exactly one file may state
  each `stop` rule; verified by grepping the monolith for the moved phrases (`Verify first`,
  `not-stopped`, `pids get reused`).
- **Dangling `§` references.** Verified rather than assumed: `§14.5` / `§14.8` citations exist in
  **exactly one file** — `scripts/ptp-otel-sink.js`, 7 of them. `skills/ptp-telemetry/SKILL.md`,
  `commands/telemetry.md`, and `README.md` carry **none** (the monolith's own §14 back-references are
  to `§14.6` / `§14.7`, which this slice does not touch). The sweep task still covers all four paths,
  now as a regression check with a known-zero expectation for three of them rather than as a hunt.
- **An over-eager script edit.** The temptation is real — five of that file's seven `§14.x` citations
  point at prose this slice moves. A task asserts `scripts/ptp-otel-sink.js` does not appear in the
  diff **at all**, which is a stricter and far cheaper check than an executable-lines-only diff.
- **A reader lands on the leaf without the substrate.** The leaf opens by naming its dependencies, so a
  reader arriving via `/ptp:telemetry-stop` meets the lockfile contract before the verification rules
  assume it.
- **Documenting the three shipped outcomes reads as new behavior.** It is not: each is transcribed from
  `stopReceiver()` in `scripts/ptp-otel-sink.js`. A task requires reading that function first and
  changing nothing about it.
- **Unhappy paths are the subject matter, not an afterthought.** The still-answering (`not-stopped`),
  lockfile-unremovable (`stopped`, `lockfile_removed: false`), stale, mismatched, and
  answered-but-unreadable-lockfile (`refused`) cases are each carried into the leaf explicitly.

## Impact

- **Spec capability:** `telemetry` (`openspec/specs/telemetry/spec.md`). Three `ADDED` requirements;
  **no** `MODIFIED` requirement — the existing *"The sink lifecycle is idempotent and manually
  controllable"* requirement is behavioral and stays true verbatim.
- **Backwards compatibility:** N/A — pre-production; and no observable behavior changes regardless.
  `/ptp:telemetry stop` is unchanged.
- **Telemetry:** no new telemetry. The `stop` action writes no ledger or span row before or after.
- **Docs:** `README.md` is deliberately untouched; documentation is `0044_09`'s.
- **Migration:** none. No state, no file format, no config key changes.

## Success criteria

1. `skills/ptp-telemetry-stop/SKILL.md` holds the complete `stop` contract — verify-before-signal, the
   absent-lockfile probe path, the six-name action vocabulary, and the posture statement — and
   `commands/telemetry-stop.md` exists as its thin front door, holding no methodology. The skill opens
   with a *Substrate dependencies* list naming anchors and carries the `stop-methodology` anchor
   sentinel.
2. `skills/ptp-telemetry/SKILL.md` states no `stop` rule normatively — §14.5 and §14.8's `stop`
   fragments are pointers, and grepping for the moved phrases returns only the leaf.
3. `commands/telemetry.md`'s `stop` arm invokes `ptp-telemetry-stop`; `/ptp:telemetry stop` and
   `/ptp:telemetry-stop` reach the same contract.
4. No `§14.5` / `§14.8` citation in `skills/`, `commands/`, `scripts/`, or `README.md` resolves to
   removed prose, and none of them needed editing to stay resolvable.
5. `scripts/ptp-otel-sink.js` is **absent from the diff** — not one line, comment or executable.
6. `npx -y openspec validate 0044_05_telemetry-stop-leaf --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0044_05_telemetry-stop-leaf\brainstorm.md` — the brainstorm
  this proposal transcribes.
- `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` — §14.5, §14.7, §14.8 (the prose being moved).
- `E:\git\AlmogMaayan\ptp\commands\telemetry.md` — the router and its `stop` arm.
- `E:\git\AlmogMaayan\ptp\scripts\ptp-otel-sink.js` — `stopReceiver()`, the shipped behavior.
- `E:\git\AlmogMaayan\ptp\openspec\specs\telemetry\spec.md` — *"The sink lifecycle is idempotent and
  manually controllable"*.
