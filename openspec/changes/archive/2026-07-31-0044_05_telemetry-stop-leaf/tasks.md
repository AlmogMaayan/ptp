# Tasks — 0044_05_telemetry-stop-leaf

**Goal:** move the `stop` action out of `skills/ptp-telemetry/SKILL.md` into a dedicated leaf skill and
command, rewire the router arm, and leave exactly one normative statement of every `stop` rule.

**Order matters.** Task 1 captures the source prose before Task 3 deletes it. Task 5's sweep runs after
every edit. **No `.js` file is touched at all** — Task 6 is the sweep that confirms it.

**Dependencies already landed — read them before Task 2.** This slice depends on two converged
siblings and inherits binding rules from both:

- `0044_01_telemetry-substrate-core` — the anchor sentinels and registry, frozen numbering + the
  redirect stub, the leaf reference contract (LR-1…LR-5), and the closed `§N` exemption for the two
  bundled executables.
- `0044_04_telemetry-start-leaf` — §14.3's promotion from two named lockfile states to **three**
  (`stale`, `live-non-matching`, `migration-conflict`), and the rule that the state table's
  *Definition (substrate)* column is substrate text while the *What `stop` does* column is **this
  slice's**.

**Global constraints — every task inherits these:**

- **Cite the substrate by anchor.** Cross-file citations use the `` `ptp-telemetry` [anchor-id] ``
  form per `0044_01`'s leaf reference contract, and the leaf opens with a *Substrate dependencies*
  list naming those anchors. Neither new file may contain a `§N.M` reference — anchor ids contain
  none. The anchors this slice needs are in `design.md` §4.
- **Define no substrate state.** The three lockfile states are substrate; the leaf names them and
  supplies only `stop`'s verb for each.
- **Exactly one normative statement per rule.** Moved prose is **moved**, never copied.
- **No behavior changes.** `/ptp:telemetry stop` keeps its spelling, its outcomes, and its exit paths.
- **Do not renumber** `skills/ptp-telemetry/SKILL.md`'s sections, and do not remove or alter any
  anchor sentinel. Frozen numbering is a `## Hard rules` bullet in that file.
- **Do not edit `scripts/ptp-otel-sink.js`** — not one line, comment or executable. Its `§14.5` /
  `§14.8` citations are a named exemption and keep resolving through the redirect stub.
- **Do not touch** `README.md` (that is `0044_09`) or any other subcommand's prose.

---

## 1. Capture the source prose and the shipped behavior

- [x] Read `skills/ptp-telemetry/SKILL.md` §14.5 (`stop`) in full — the four rules: verify-first
      (pid live + listener answers the identity probe on the **recorded** port + token matches),
      terminate only on a match then remove the lockfile, report-and-remove-nothing on any mismatch,
      and "an absent lockfile is *unknown*, never *nothing is running*".
- [x] Read §14.8 (*Running them*) and note precisely which fragments are `stop`'s: the
      `node <plugin>/scripts/ptp-otel-sink.js stop --repo <repo root>` line, the `stop` action
      vocabulary (`stopped | already-stopped | stale-lockfile | mismatched-lockfile | not-stopped |
      refused`), and the `not-stopped` paragraph. The one-JSON-object-with-`action`-and-`message`
      envelope sentence is **shared** and stays.
- [x] Read §14.7 (hard lifecycle rules) and confirm none of its bullets is a `stop`-behavior rule —
      they constrain *other* commands ("no ptp command stops the receiver automatically", "`export`
      requires it stopped"). They stay in the monolith.
- [x] Read `stopReceiver()` in `scripts/ptp-otel-sink.js` (≈ lines 1815–1895) and write down each
      returned `action` with its condition. Expect **six distinct `action` names presented as the
      seven outcome rows** of `design.md` §3.3 — `stopped` deliberately occupies two rows, the plain
      one and the `lockfile_removed: false` variant — including `refused`'s single `no-lockfile`
      trigger.
- [x] Confirm `stopReceiver()` contains **no** `telemetry.mode` check, unlike `startReceiver()`
      (which returns `refused` / `mode-off`). This asymmetry is documented in the leaf, not changed.
- [x] **Verify:** the captured outcome list matches `design.md` §3.3 row for row. If it does not, the
      code is authoritative — correct `design.md` §3.3 and say so, and do not change the code.

## 2. Create `skills/ptp-telemetry-stop/SKILL.md`

- [x] Create the directory `skills/ptp-telemetry-stop/`.
- [x] Write `SKILL.md` with YAML frontmatter carrying `name: ptp-telemetry-stop` and a `description`
      that states: it owns the `stop` action of the ptp telemetry receiver lifecycle — the
      verify-before-signal ordering, the absent-lockfile probe path, the outcome vocabulary, and the
      posture that nothing but the receiver process and its lockfile is touched — and that it
      delegates the lockfile record, its **three** states, the receiver's self-heal, and the
      reload-after-probe rule to the substrate contract, and the hard lifecycle rules to the shared
      lifecycle section. Match the length and tone of the `description` fields in
      `skills/ptp-backlog-run/SKILL.md` and `skills/ptp-telemetry/SKILL.md`.
- [x] Carry §14.5's anchor into the new file as the **full sentinel**, not just the id — the literal
      line `<!-- ptp-telemetry:anchor id=stop-methodology class=leaf owner=stop -->` above the leaf's
      top-level heading. `0044_01`'s handle is the sentinel with its `class` / `owner` metadata, so a
      bare mention of the id would satisfy a naive grep while providing no anchor at all.
- [x] Do **not** reproduce the monolith's heading numbers in the leaf. `0044_01` also requires an
      extracted skill to preserve the leaf's **subsection** numbering — but §14.5 has no subsections,
      so that obligation is satisfied vacuously here, and a `### 14.5` heading inside a standalone
      skill would be noise. The `§14.5` citation is kept resolvable by the redirect stub (Task 3),
      not by renumbering the leaf.
- [x] Write a `## Purpose` section naming, in its first paragraph, the contracts a reader must have:
      the substrate lockfile contract and the shared lifecycle rules (`design.md` §3, R6).
- [x] Immediately after `## Purpose`, and **before any rule, step, or outcome**, write the
      **`## Substrate dependencies`** list required by `0044_01`'s leaf reference contract, naming the
      anchor ids of `design.md` §4's table — `lifecycle-identity-idempotence`, `lockfile-self-heal`,
      `receiver-identity-wire-contract`, `lifecycle-status-read`, `auto-start-preamble` — each with
      one line saying what the leaf relies on it for. Take those ids from `design.md` §4 exactly and
      do **not** substitute `sink-lifecycle`: §14.3, §14.7, and §14.8 carry no sentinel of their own,
      so `0044_01`'s innermost-enclosing-sentinel rule puts them under
      `lifecycle-identity-idempotence` and `lifecycle-status-read` respectively — the mapping
      converged sibling `0044_04` states and applies to the same three subsections. `sink-lifecycle`
      governs only §14's head matter, which this leaf does not rely on, so it does **not** appear.
      Keep `## Purpose` short (a paragraph plus the non-ownership note) so the
      list is genuinely part of the leaf's opening material: `0044_01` requires the leaf to "open
      with" this list, and converged sibling `0044_04` places its equivalent citation table in exactly
      this position, after a brief `## Purpose`. Matching the sibling is deliberate — the two leaves
      should be readable as the same document shape.
- [x] **Never re-enumerate a lockfile field, never cite the enumeration, and never cite the
      lockfile's path.** The leaf names the fields it reads only as roles (recorded pid, recorded
      port, launch token, store identity), and cites `lifecycle-identity-idempotence` for the named
      states — which is also what carries the record's existence, a vocabulary of lockfile states
      presupposing the lockfile. See `design.md` §4: the path and the enumeration both sit inside
      §14.1 under a leaf-owned anchor; that is `0044_09`'s to re-home, is **not** this slice's to
      touch, and nothing here depends on it.
- [x] Write the **verify-before-signal ordering** as the numbered six-step sequence of `design.md`
      §3.1, including the two steps that are easy to drop: **reload the lockfile after the probe**
      before verifying, and **remove the lockfile only after the receiver is confirmed to have stopped
      answering on the recorded port** within the bounded wait. Word step 6 with that predicate and
      **not** as "termination is confirmed": what `stop` checks before unlinking is that the recorded
      port went unserved, not that the process exited (`design.md` §3.1), and the stronger phrasing
      would also contradict how `not-stopped` is stated. State for each
      what breaks **for `stop`** if it is dropped — the consequence, not the rule's rationale.
- [x] Keep the reload step on the right side of LR-1: it **cites** `` `ptp-telemetry`
      [lockfile-self-heal] `` for the obligation and its reason, and adds only (a) where in `stop`'s
      sequence the reload fires and (b) what `stop` gets wrong without it — it would verify a healed
      listener against the pre-probe token and refuse a receiver whose lockfile that very probe just
      repaired. Do **not** re-explain *why* the receiver heals its own lockfile; that is substrate.
- [x] Write the **absent-lockfile path** per `design.md` §3.2: absent means *unknown*; probe the
      configured port for a listener reporting this store's telemetry root; nothing answers — or
      something answers that does **not** report this store → genuinely stopped; one answers **and
      reports this store** → its self-heal rewrote the lockfile, so reload and run the ordinary
      verification. End with the rule in bold: **never kill on a port answer alone.**
- [x] Write the **outcome vocabulary** as the seven-row table of `design.md` §3.3 with its three
      columns (meaning, receiver after, lockfile after), plus the two asymmetries: `stop` has **no**
      `telemetry.mode` gate, and `stop` never removes a lockfile it did not verify (contrast: `start`
      replaces a stale one — cite it in anchor form as `` `ptp-telemetry-start` [start-methodology] ``,
      the anchor `0044_04` carries into the start leaf, and define nothing of `start`'s).
- [x] In that table, do **not** write the two lockfile-failure rows as a one-to-one mapping onto the
      substrate's states — see `design.md` §3.3. `stale-lockfile` **is** the `stale` state: name it
      through the `lifecycle-identity-idempotence` anchor and give only `stop`'s verb.
      `mismatched-lockfile` is the
      **residual** branch — every failed verification that is not `stale` — so state it that way and
      name `live-non-matching` as its usual cause, **not** as its definition; a live recorded pid
      with an unserved recorded port also lands there and is neither state. Do **not** re-derive any
      state's condition (LR-1 and `0044_04`'s column cut). Add one line noting that
      `migration-conflict` produces no `stop` outcome of its own, because `stop` probes the
      **recorded** port and so stops a port-migrated receiver by the ordinary path. That line is
      **required, not optional**, and it does not overstep `0044_04`: its *What `stop` does* cell for
      that state reads "(out of scope for **this** slice)" — meaning `0044_04` left the cell unfilled,
      the column being headed *(0044_05)* and assigned to this slice in `0044_04`'s own prose. See
      `design.md` §2. The line records a **stated absence** plus its reason; it assigns no verb,
      defines no state, and restates no condition.
- [x] Write the **posture** paragraph per `design.md` §3.4 — signals **at most** one process and
      removes **at most** one file, plus the explicit list of what it does not touch. State it as a
      ceiling, never as a guarantee that something is always killed, and keep the two ordered rather
      than paired so the posture does not contradict the `lockfile_removed: false` row. Use
      `design.md` §3.1's **confirmed down** shorthand here and in the outcome table, and carry that
      shorthand's one-line definition into the leaf, so no sentence claims a confirmation of process
      exit — which is not what the shipped code checks.
- [x] Write a **Running it** section carrying the `stop` CLI line moved from §14.8:
      `node <plugin>/scripts/ptp-otel-sink.js stop --repo <repo root>`, and cite the shared
      one-JSON-object envelope convention — `` `ptp-telemetry` [lifecycle-status-read] ``, the anchor
      governing §14.8 — rather than restating it.
- [x] Add the one downstream consequence per `design.md` §3.5: stopping is a documented
      cache-invalidation trigger for the auto-start preamble's optional cached-listener entry; the rule
      belongs to the preamble and the leaf states no cache rule of its own.
- [x] Close with a `## Hard rules` section: never terminate without a full verified match; never remove
      an unverified lockfile; **never infer that the receiver is stopped from an absent lockfile
      alone — probe first**; never gate on `telemetry.mode`; never write, prune, or export anything;
      never start a receiver; restate no substrate rule. Word the absent-lockfile rule exactly that
      way: a flat "never treat an absent lockfile as stopped" would contradict the `already-stopped`
      outcome, which is reached precisely by an absent lockfile **plus** a probe that finds nothing
      answering for this store. Absence alone is inconclusive; absence plus the probe is conclusive.
- [x] **Verify:** `grep -n "§" skills/ptp-telemetry-stop/SKILL.md` returns nothing;
      `grep -n "lifecycle-identity-idempotence\|lockfile-self-heal" skills/ptp-telemetry-stop/SKILL.md`
      returns hits (the file cites by anchor, not by number and not by bare prose name);
      `grep -n "sink-lifecycle" skills/ptp-telemetry-stop/SKILL.md` returns **nothing** — that anchor
      governs only §14's head matter and is not one of this leaf's dependencies; and
      `grep -n "ptp-telemetry:anchor id=stop-methodology class=leaf owner=stop" skills/ptp-telemetry-stop/SKILL.md`
      returns the carried sentinel — match the whole sentinel, never the bare id.

## 3. Excise the `stop` prose from the monolith

- [x] In `skills/ptp-telemetry/SKILL.md`, replace the body of **§14.5** with a single **redirect stub**
      line naming `skills/ptp-telemetry-stop/SKILL.md` as the owner of the `stop` contract, per
      `0044_01`'s frozen-numbering requirement. **Keep the `### 14.5 \`stop\`` heading, its section
      number, and the `<!-- ptp-telemetry:anchor id=stop-methodology class=leaf owner=stop -->`
      sentinel above it, all unchanged.**
- [x] In **§14.8**, remove the `stop` CLI line from the fenced block, remove the `stop` action
      vocabulary sentence, and remove the `not-stopped` paragraph — replacing them with one pointer
      line to the leaf. **Leave the `status` line, the shared envelope sentence, and the CRLF
      self-heal paragraph exactly as they are.**
- [x] **Do not touch the `start` fragments in either direction.** `0044_04` has landed, and it removes
      §14.8's `start` invocation line and `start` action-values sentence, leaving its own pointer. So
      do not preserve them, do not restore them, and do not re-edit `0044_04`'s pointer — whatever
      state `0044_04` left the `start` half in is correct and is not this slice's to change. Only
      `stop`'s fragments move here.
- [x] Be precise about the vocabulary paragraph: it is **one paragraph of four sentences** — the
      shared envelope sentence, then one sentence each for `start` actions, `stop` actions, and
      `status`. Remove **only** the `stop` actions sentence (`` `stop` actions: `stopped` | … |
      `refused`. ``). The envelope sentence and the `status` sentence stay; the `start` sentence is
      `0044_04`'s to remove, not this slice's. Deleting the paragraph wholesale would take the
      `status` contract and the shared envelope with it.
- [x] §14.8 is **not** vacated and gets **no** stub treatment: it keeps its heading, its number, and
      all its shared prose, and **no new heading or anchor is created** for the removed fragments.
      Only §14.5 becomes a redirect stub. Note that §14.8 carries **no anchor sentinel of its own** —
      `0044_01`'s registry has no §14.8 row, because the subsection meets none of the three conditions
      that require one — so there is no §14.8 sentinel to preserve, and this slice does not add one.
- [x] Leave §14.1, §14.2, §14.3, §14.4, §14.6, and §14.7 **untouched** — including §14.3's
      three-state list as `0044_04` left it. This slice defines no state and edits no state
      definition; its per-state `stop` verbs live in the leaf.
- [x] **Verify:** `grep -n "Verify first\|pids get reused\|not-stopped" skills/ptp-telemetry/SKILL.md`
      returns no hits.
- [x] **Verify:** `grep -c "^### 14\." skills/ptp-telemetry/SKILL.md` returns the same count as before
      the edit (8) — no heading was deleted or renumbered.
- [x] **Verify:** `grep -c "ptp-telemetry:anchor" skills/ptp-telemetry/SKILL.md` returns the same
      count as before the edit — no anchor sentinel was removed by the excision.

## 4. Create `commands/telemetry-stop.md`

- [x] Create the file with frontmatter: a `description` stating it is the dedicated front door onto
      the `stop` action of the ptp telemetry receiver lifecycle — it takes this store's OTLP receiver
      down — and that it delegates all methodology to the `ptp-telemetry-stop` skill; and
      `argument-hint: "(takes no argument)"`. The description names **what the command is for**; it
      SHALL NOT state what `stop` verifies, what it removes, or what it leaves behind. In particular
      do **not** carry over the earlier drafts' "after verifying it is the one this store recorded"
      and "removes nothing it did not verify" clauses — both are lockfile/verification rules the leaf
      owns, and the spec delta forbids the command to restate them.
- [x] Write the opening paragraph: this is a thin front door; the contract lives in
      `ptp-telemetry-stop`; `/ptp:telemetry stop` is the equivalent second front door onto the same
      skill and neither is deprecated.
- [x] Write a `## Steps` block: (1) invoke the `ptp-telemetry-stop` skill via the Skill tool;
      (2) report any argument as unsupported **without stopping anything**; (3) **STOP** when the skill
      reports its outcome, relaying the outcome's `message` verbatim when one is present.
- [x] Write a `## Hard rules` block that **cites** rather than restates: takes no argument and no
      selector; starts nothing and never runs the auto-start preamble; writes no telemetry file and
      prunes nothing; no branch guard, no `openspec validate`, no git write (matching
      `commands/telemetry.md`'s exemption); never restates the skill's contract. These constrain
      **this command**, not the `stop` action, so they are not the methodology the previous bullet
      forbids — the same shape `0044_04` gives `commands/telemetry-start.md`. Any rule about what
      `stop` verifies, terminates, or removes belongs to the skill and may not appear here.
- [x] **Verify:** `grep -n "§" commands/telemetry-stop.md` returns nothing, and the file contains no
      verification rule, outcome name, or lockfile rule copied from the skill.

## 5. Rewire the router arm in `commands/telemetry.md`

- [x] In step 1, change the dispatch so `stop` invokes **`ptp-telemetry-stop`**. Change **only the
      `stop` arm**: `0044_04` lands before this slice and its Task 5 already rewired the `start` arm to
      **`ptp-telemetry-start`**, so after this slice `start` → `ptp-telemetry-start`,
      `stop` → `ptp-telemetry-stop`, and the **remaining five** (`status`, `report`, `analyze`,
      `setup`, `export`) → `ptp-telemetry`. Do **not** write the rule as "the other six still invoke
      `ptp-telemetry`" — that phrasing would revert `0044_04`'s rewiring and strand
      `/ptp:telemetry start` on a different contract path from its own leaf. Keep the "treat an omitted
      argument as `status`" rule and the "report any other subcommand as unsupported without writing
      anything" rule unchanged.
- [x] **Verify** before editing that the `start` arm already names `ptp-telemetry-start`
      (`grep -n "ptp-telemetry-start" commands/telemetry.md`). If it does not, `0044_04` has not landed
      yet — stop and resolve the ordering rather than editing around it.
- [x] Add one sentence noting that `/ptp:telemetry stop` and `/ptp:telemetry-stop` reach the same
      contract and behave identically.
- [x] Leave the seven-row subcommand table, the `stop` row's wording, and every existing hard rule
      unchanged — including the `export` refusal rule that names `/ptp:telemetry stop`.
- [x] **Leave the router's YAML `description` frontmatter alone**, including its closing sentence
      *"Delegates all methodology to the shared ptp-telemetry skill."* That sentence does go stale as
      the leaves land — it is already stale for `start` after `0044_04` — but it is **`0044_09`'s to
      rewrite**, not this slice's: `0044_09` reduces `commands/telemetry.md` to a thin router and
      rewrites the descriptions in one pass. Correcting it here would collide with that slice and
      break this slice's own "the router's non-`stop` surfaces are untouched" claim. Note it and move
      on — the same disposition this slice gives `README.md` and the bundled script.
- [x] **Verify:** the `stop` row still reads "Takes the receiver down, after verifying it is the one
      this store recorded", and `grep -c "ptp-telemetry-stop" commands/telemetry.md` returns ≥ 1.

## 6. Confirm `scripts/ptp-otel-sink.js` stays unedited

This task exists to be **checked, not performed**. `0044_01`'s leaf reference contract makes the two
bundled executables a closed, explicitly named `§N` exemption, and its frozen-numbering requirement
carries the scenario *"the bundled scripts cite leaf subsections heavily, and this is what lets them
stay unedited."* The redirect stub written in Task 3 is what keeps their citations resolving.

- [x] Run `grep -n "§14" scripts/ptp-otel-sink.js` to list every citation (expect ≈ lines 1219, 1820,
      1868, 1880, 1882, 1883, 1994) and confirm each still resolves. They do **not** all resolve the
      same way, and the check is per-citation:
      - `§14.3` (≈ 1688, 1847, 1987) and `§14.4` (≈ 1201, 1387, 1402, 1472, 1552, 1637, 1673, 1794,
        1833, 1835, 2041) — untouched sections; resolve exactly as before. Note the file's `§14`
        citations are far more numerous than the `§14.5` / `§14.8` subset this slice cares about;
        `grep -n "§14\.[0-9]"` shows roughly thirty, and all but the seven below are out of scope.
      - `§14.5` (≈ 1219, 1820, 1868, 1880) — resolve to the **redirect stub**, which names the leaf.
      - `§14.8` at ≈ 1882 (*"§14.8 enumerates no other outcome for a receiver that really did stop"*)
        — cites the **stop action vocabulary**, which this slice moves; it resolves through §14.8's
        new pointer line to the leaf.
      - `§14.8` at ≈ 1883 (*"anything other than plain success carries a `message`"*) and ≈ 1994 (the
        one-JSON-object envelope) — cite the **shared envelope sentence**, which stays in §14.8 and
        resolves there unchanged.
- [x] Change **nothing** in the file. A comment that now reads as pointing at a stub is correct — the
      stub names the leaf. If re-pointing feels tempting, that is the exemption doing its job.
- [x] **Verify:** `git diff --name-only` does not list `scripts/ptp-otel-sink.js`.

## 7. Write the spec deltas

- [x] Confirm `openspec/changes/0044_05_telemetry-stop-leaf/specs/telemetry/spec.md` exists and holds
      three `ADDED` requirements, each with at least one `#### Scenario:` block.
- [x] Confirm the delta contains **no** `## MODIFIED Requirements` section — the existing *"The sink
      lifecycle is idempotent and manually controllable"* requirement stays true verbatim
      (`design.md` §7).
- [x] Run `npx -y openspec validate 0044_05_telemetry-stop-leaf --strict` and fix any structural error
      without changing the agreed direction.

## 8. Verification — maps to `proposal.md > Success criteria`

- [x] **SC1:** `skills/ptp-telemetry-stop/SKILL.md` and `commands/telemetry-stop.md` exist; the skill
      contains the six-step verify-before-signal ordering, the absent-lockfile path, the seven-row
      outcome table, the posture paragraph, a `## Substrate dependencies` list naming anchor ids, and
      the `stop-methodology` anchor id.
- [x] **SC2 (monolith half — the load-bearing one):**
      `grep -n "Verify first\|pids get reused\|not-stopped" skills/ptp-telemetry/SKILL.md` returns no
      hits. Do **not** add `already-stopped` to this grep: the monolith uses that word in §14.4's
      self-heal prose ("reads it as already-stopped"), which is shared prose this change must not
      touch, so including it would fail SC2 for a non-`stop` hit.
- [x] **SC2 (leaf half):** check the leaf by **content, not by literal phrase** — Task 2 mandates the
      concepts, not this exact wording, so a conforming leaf may word them differently. Confirm
      `skills/ptp-telemetry-stop/SKILL.md` contains: the verify-before-signal ordering, the
      pid-reuse rationale for never removing an unverified lockfile, and the `not-stopped` row of the
      outcome table (`grep -in "not-stopped\|reused" skills/ptp-telemetry-stop/SKILL.md` is a
      sufficient smoke test — case-insensitive, because the sentence begins "Pids get reused").
- [x] **SC3:** `commands/telemetry.md`'s `stop` arm names `ptp-telemetry-stop`, and
      `commands/telemetry-stop.md` invokes the same skill.
- [x] **SC4:** `grep -rn "§14\.5\|§14\.8" skills/ commands/ scripts/ README.md` — every surviving hit
      points at prose that still exists (the shared envelope sentence in §14.8, or the §14.5 redirect
      stub), and **no citer needed editing** to make that true.
- [x] **SC5:** `git diff --name-only` does not list `scripts/ptp-otel-sink.js` — the file is absent
      from the diff entirely, comments included.
- [x] **SC6:** `npx -y openspec validate 0044_05_telemetry-stop-leaf --strict` passes.
- [x] Re-read `skills/ptp-telemetry-stop/SKILL.md` once end to end as a reader who has never seen the
      monolith: the dependencies are named up front, and no rule assumes prose that is not cited.
