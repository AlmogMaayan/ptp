# Tasks — 0044_02_telemetry-status-leaf

**Goal:** extract the `/ptp:telemetry status` leaf — a new leaf skill and a new leaf command — leaving a
redirect stub at §8 in the monolith and rewiring only the `status` dispatch arm.

**Depends on `0044_01_telemetry-substrate-core`, which has converged.** These tasks assume its anchor
sentinels, its §0 substrate map, and its §0.5 registry are already present in
`skills/ptp-telemetry/SKILL.md`. Read `0044_01`'s `design.md` §3.1 registry before starting.

**Global constraints (apply to every task):**

- **Behavior-preserving.** Nothing about what `status` reports may change — not a step, not a verdict,
  not a table row, not a posture clause. Relocated prose moves **in substance verbatim**; the only
  permitted edits are cross-references the move forces.
- **Only §8 moves.** §8 is the sole region `0044_01` marks `class=leaf owner=status`. **§14.6
  (`lifecycle-status-read`) and §22.6 (`codex-status-preflight`) are `class=substrate` and MUST be left
  byte-unchanged** — heading, sentinel, and body. The leaf cites them; it does not contain them.
- **Never renumber.** No `## N.` or `### N.M` heading in `skills/ptp-telemetry/SKILL.md` changes its
  number. §8 keeps its heading, its number, and its anchor sentinel, and gains a redirect body.
- **Cite by anchor, never by number, never restate.** Per `0044_01` LR-3, every citation the leaf makes
  into `skills/ptp-telemetry/SKILL.md` names a registered **anchor id** in the form
  `` `ptp-telemetry` [anchor-id] ``. The `§N` form is retained only inside the monolith itself and
  inside the two exempt bundled executables; it MUST NOT appear as a cross-file citation in the leaf.
  Per LR-1 the leaf restates no substrate normative statement.
- **Nothing outside the `status` arm.** `setup`, `start`, `stop`, `export`, `report`, and `analyze`
  prose and dispatch are untouched, as is the `§16` → `[report-methodology]` citation `0044_01` places
  in `commands/telemetry.md`.
- Reference paths are repo-relative to `E:\git\AlmogMaayan\ptp`. There is no test framework for prompt
  contracts; verification is the mechanical inspection named in each task.

---

## 1. Create the leaf skill

- [x] 1.1 Create `skills/ptp-telemetry-status/SKILL.md` with frontmatter `name: ptp-telemetry-status`
      and a `description` that states: the read-only `/ptp:telemetry status` report (the resolved
      `telemetry.mode` and `telemetry.root`, and the per-epic total/closed/unclosed counts with
      `_unattributed/` as its own bucket), that it is reached from both `/ptp:telemetry status` and
      `/ptp:telemetry-status`, and that it **cites the `ptp-telemetry` skill's substrate by anchor**
      rather than restating it. The description MUST NOT claim this skill holds the
      environment / receiver / lockfile reporting or the Codex preflight — both stay substrate, and the
      description is a routing surface, so an overclaim here routes a substrate question to the wrong
      file. It MUST NOT claim the report includes the resolved `telemetry.port` either: §8 reports the
      resolved **mode** and **root** only, and the port surfaces through the env-agreement verdict,
      which is `` `ptp-telemetry` [lifecycle-status-read] ``'s.
- [x] 1.2 Write `## Purpose`: what the skill owns (§8's methodology), the two front doors, and the
      citation posture — the methodology is stated here once; every substrate contract it reads stays in
      `skills/ptp-telemetry/SKILL.md` and is cited by anchor, never restated.
- [x] 1.3 Write `## Substrate dependencies` **immediately after `## Purpose`** — LR-4 requires the leaf
      to *open* with it. Reproduce `design.md` §6's list as anchor ids only: `config-resolution`,
      `store-layout`, `append-protocol`, `gate-ordering`, `receiver-identity-wire-contract`,
      `lifecycle-identity-idempotence`, `lockfile-self-heal`, `lifecycle-status-read`,
      `preamble-env-gate`, `codex-canonical-rendering`, `codex-consent-record`,
      `codex-status-preflight` — each with one line saying what the leaf needs from it. **Do not
      reproduce `design.md` §6's `§` column**: it is a reading aid for the design doc, and copying it
      here would reintroduce the number-keyed cross-file citation LR-3 forbids.
- [x] 1.4 Write `## 8. `status` methodology (read-only)` — the heading keeps §8's number, per
      `0044_01` §0.3's "the extracted skill preserves the subsection numbering" — and place
      `<!-- ptp-telemetry:anchor id=status-methodology class=leaf owner=status -->` **verbatim on the
      line immediately above it**, no blank line between. `0044_01` design §1/§2 oblige the extracting
      slice to "carry the anchor id **into the new file** unchanged"; retaining the sentinel on the
      monolith's stub (task 3.1) is a separate obligation and does not discharge this one. Do not
      rename the id and do not change its `class`/`owner`. Under the heading write
      `### 8.1 The report` by moving `skills/ptp-telemetry/SKILL.md` §8's five numbered steps and its
      **"Strictly read-only"** paragraph in substance verbatim. Replace the intra-file references `§1`,
      `§2`, `§4`, `§5` with the anchor citations `` `ptp-telemetry` [config-resolution] ``,
      `` `ptp-telemetry` [store-layout] ``, `` `ptp-telemetry` [append-protocol] ``, and
      `` `ptp-telemetry` [gate-ordering] `` respectively. **Each citation carries the
      `` `ptp-telemetry` `` skill name in full** — LR-3's form is `` `ptp-telemetry` [anchor-id] ``, and
      `0044_01` requires the citing sentence to name the skill so name-based resolution is unaffected.
      A bare `[anchor-id]` is not a valid citation.
- [x] 1.5 Write `### 8.2 The three states` by moving §8's three-row table (mode `off`; mode `on` with no
      store; mode `on` with one unclosed run) unchanged, including the `0032 — total: 4, closed: 3,
      unclosed: 1` example.
- [x] 1.6 Write `## What the substrate reports through this command` — a short **pure-citation**
      section, and the one place a reader learns where the rest of the report is specified. Exactly two
      entries, each a **single short clause naming the subject plus its anchor**, and nothing more:
      (a) what `status` reports about the environment, the receiver, and the lockfile is specified in
      `` `ptp-telemetry` [lifecycle-status-read] ``;
      (b) the `status` Codex preflight is specified in `` `ptp-telemetry` [codex-status-preflight] ``.
      **LR-1 check — this is the tightest constraint in the whole slice.** Neither entry may enumerate
      the individual items, checks, verdicts, states, thresholds, or qualifications those two substrate
      regions define. Naming the subject and pointing is the entire permitted content. Concretely, do
      **not** write into this file: the per-key env-agreement verdict list, the non-gating drift keys,
      the receiver's listening / auto-start / health items, the lockfile-staleness item, the
      receiver-owned self-heal qualification, the four-check table, the two credential states, the
      absent-CLI rule, or the `configured; delivery not verified` scoping sentence. Every one of those
      is substrate text that stays in `skills/ptp-telemetry/SKILL.md`; duplicating it here is exactly
      the drift this rework exists to prevent.
- [x] 1.7 Write `## Not to be confused with /ptp:status` — one short paragraph: this skill is about the
      **telemetry store**; `/ptp:status` is the unrelated OpenSpec lifecycle command; they collide by
      word and nothing else. Follow the precedent `skills/ptp-telemetry/SKILL.md` §23.10 sets for
      `/ptp:telemetry analyze` versus `/ptp:analyze`.
- [x] 1.8 Write `## Hard rules`, drawn **only from §8's own posture** plus this skill's own citation and
      invocation obligations. §8's posture, verbatim in substance: **strictly read-only — creates no
      directory and no file, and runs no git command, no `ptp-branch-guard`, and no `openspec
      validate`**; plus §8 step 3's rule that it **never creates the store and never infers the mode
      from it — an absent store never means `telemetry.mode=off`**. Then this skill's own rules: it
      takes no selector and resolves none; it does not use `ptp-run-at-model`; **the substrate is cited
      by anchor and never restated, and this file carries no cross-file `§N` citation** (LR-1, LR-3).

      **Do NOT add hard rules owned by the retained substrate — check each candidate against §8's text
      before writing it.** These four are §14.6's or §22.6's, *not* §8's, and MUST NOT appear here:
      *starts nothing / stops nothing*, *changes no lifecycle state*, *runs no auto-start preamble*,
      and the credential- and fingerprint-**redaction** rule; so is the **receiver-owned lockfile
      self-heal qualification**. Every one of them is stated in
      `` `ptp-telemetry` [lifecycle-status-read] `` or `` `ptp-telemetry` [codex-status-preflight] ``.
      Restating any would violate LR-1 and create a second copy that can drift. Where the read-only
      posture needs the lifecycle assertions or the self-heal caveat, write **one sentence citing
      `` `ptp-telemetry` [lifecycle-status-read] ``** for the whole set rather than restating them.
- [x] 1.9 **Verify the leaf's frontmatter and citations.** The file exists and its frontmatter `name`
      is exactly `ptp-telemetry-status`. Then, for **every** anchor id it cites, confirm the sentinel
      exists in the monolith and the id is registered:

      ```bash
      # each must print exactly 1
      for id in config-resolution store-layout append-protocol gate-ordering \
                receiver-identity-wire-contract lifecycle-identity-idempotence \
                lockfile-self-heal lifecycle-status-read preamble-env-gate \
                codex-canonical-rendering codex-consent-record codex-status-preflight; do
        printf '%s ' "$id"
        grep -c "^<!-- ptp-telemetry:anchor id=$id " skills/ptp-telemetry/SKILL.md
      done
      ```

      Also confirm each id appears as a row in `skills/ptp-telemetry/SKILL.md`'s §0.5 anchor registry.
- [x] 1.10 **Verify the anchor was carried into the leaf** (`0044_01` design §1/§2):
      `grep -n -A1 "^<!-- ptp-telemetry:anchor id=status-methodology class=leaf owner=status -->" skills/ptp-telemetry-status/SKILL.md`
      → exactly one hit, with `## 8. \`status\` methodology (read-only)` on the immediately following
      line. Confirm separately that the same sentinel is still present in `skills/ptp-telemetry/SKILL.md`
      above the stub (task 3.3) — both copies are required, and finding only one means an obligation was
      missed.
- [x] 1.11 **Verify the leaf makes no cross-file `§N` citation** (LR-3):
      `grep -n "§[0-9]" skills/ptp-telemetry-status/SKILL.md`. The only permitted hits are the leaf's
      references to **its own** `## 8.` / `### 8.1` / `### 8.2` headings. Any hit that names
      `ptp-telemetry` or `skills/ptp-telemetry/SKILL.md` is a missed anchor conversion.

## 2. Create the leaf command

- [x] 2.1 Create `commands/telemetry-status.md` with frontmatter `description` (one sentence naming the
      read-only report and its delegate) and `argument-hint: "(no arguments)"`.
- [x] 2.2 Write the framing paragraph: `/ptp:telemetry-status` is the direct front door onto the
      read-only telemetry status report; `/ptp:telemetry status` reaches the same skill through the
      router and prints the same report; this file is a thin wrapper and holds no methodology.
- [x] 2.3 Write `## Steps`: step 1 invokes the `ptp-telemetry-status` skill via the Skill tool; step 2
      **STOPs** at the skill's terminal state — the rendered status report.
- [x] 2.4 Write `## Hard rules`, scoped to **this command file's own behavior** — a wrapper's rules
      about what the wrapper does, never a second statement of what `status` does. Include: this command
      writes nothing of its own; it takes **no** argument and resolves **no** change selector, and any
      argument is reported as unsupported **without writing anything**; it runs no branch guard, no
      `openspec validate`, and no git write; it runs no auto-start preamble and does not use
      `ptp-run-at-model`; it never restates the skill's contract; and the `/ptp:status` disambiguation
      line. For the `status` **subcommand's** read-only posture and lifecycle guarantees, defer: one
      sentence saying they are defined by the `ptp-telemetry-status` skill and, for the lifecycle
      assertions, by `` `ptp-telemetry` [lifecycle-status-read] ``. Do **not** assert *starts nothing /
      stops nothing / changes no lifecycle state* here — that is substrate text (LR-1).
- [x] 2.5 **Verify:** the file's shape matches the established ptp command shape used by
      `commands/telemetry.md` (frontmatter → framing paragraph → `## Steps` → `## Hard rules`), and it
      contains no status methodology of its own.

## 3. Stub §8 in the monolith — and touch nothing else there

- [x] 3.1 In `skills/ptp-telemetry/SKILL.md`, replace **only the body** of
      `## 8. \`status\` methodology (read-only)` — everything between that heading and the
      `# The span layer …` / `## 9. The OTLP receiver` block that follows — with the redirect stub from
      `design.md` §3. Keep the heading and its number exactly as-is, and keep the
      `<!-- ptp-telemetry:anchor id=status-methodology class=leaf owner=status -->` sentinel on the line
      immediately above it, **unmodified**. Do not change its `class`, do not remove it: §8 contains no
      substrate subsection, so `0044_01` LR-5's substrate-stub form does not apply, and the begin-only
      region rule means a missing sentinel would fold §8 into §7's substrate region.
- [x] 3.2 **Verify §14.6 and §22.6 are byte-unchanged.** They are `class=substrate` under `0044_01`
      (anchors `lifecycle-status-read` and `codex-status-preflight`) and this slice may not move,
      restate, or stub either. Assert mechanically that the diff touches neither:

      ```bash
      git diff -U0 skills/ptp-telemetry/SKILL.md | grep '^'
      ```

      Exactly one hunk, and its line range lies wholly between `## 8.` and `## 9.`. Additionally confirm
      both sentinels and both bodies survive:
      `grep -n -A1 "id=lifecycle-status-read\|id=codex-status-preflight" skills/ptp-telemetry/SKILL.md`
      → each sentinel still sits immediately above its original heading.
- [x] 3.3 **Verify the sentinel survived the stub edit:**
      `grep -n -B1 "^## 8\. " skills/ptp-telemetry/SKILL.md` shows the
      `id=status-methodology class=leaf owner=status` sentinel on the immediately preceding line, and
      `grep -c "^<!-- ptp-telemetry:anchor id=" skills/ptp-telemetry/SKILL.md` still returns **60**, the
      count `0044_01` establishes.
- [x] 3.4 **Verify no renumbering:** `grep -n "^## [0-9]" skills/ptp-telemetry/SKILL.md` lists the same
      **24** numbered top-level sections (`0`–`23` — `## 0` is the substrate map `0044_01` adds), in the
      same order and with the same numbers, as before the edit.
- [x] 3.5 **Verify every inbound reference still resolves.** Because only §8's body changed, every
      `§`-citation in the monolith still points at a live heading. Confirm the §8 citers land on the
      retained stub — §20.1's *"the same exemption `status` holds (§8)"*, §23.8's `(§8)`, and §23.10's
      write-posture table row `(§8)` — and that the §14.6 / §22.6 citers are untouched: §13's *"without
      printing it (§14.6)"*, §22.6 check 4's mention of §14.6, §14.6's preflight bullet citing §22.6,
      §22.2's and §22.3's mentions of §22.6, and the `## Hard rules` `status` bullet's `(§14.6)`.
      Mechanically: `grep -n "§8\b\|§14\.6\|§22\.6" skills/ptp-telemetry/SKILL.md` and confirm the hit
      set is **identical to the pre-edit hit set** (line numbers aside). It must be: §8's own body cited
      only `§1`, `§2`, `§4`, and `§5`, none of which match this pattern, so replacing that body removes
      no hit. Those four *are* the only `§` citations this slice removes from the file, and they leave
      because they travel into the leaf as anchor citations (task 1.4) — no citation is dropped.

## 4. Leave the monolith's two ownership statements alone — and assert it

Both edits the pre-`0044_01` draft planned here are **dropped**. This section is retained as an explicit
*do not touch* so a later reader does not reinstate them (see `design.md` §4).

- [x] 4.1 **Do NOT edit `skills/ptp-telemetry/SKILL.md`'s frontmatter `description`.** `0044_01` assigns
      that string to `0044_09`, "which will know what actually left". Its residual `status` clause is
      recorded as deliberate staleness in `proposal.md` → Impact. **Verify:** the frontmatter block is
      absent from `git diff skills/ptp-telemetry/SKILL.md`.
- [x] 4.2 **Do NOT edit the `## Hard rules` `status` bullet.** Its `(§14.6)` parenthetical still resolves
      — §14.6 stays substrate and stays put — so the bullet is correct as written, and §20.1 and §23.8
      still have the invariant they contrast against. **Verify:** the bullet, including `(§14.6)`, is
      byte-identical, and `## Hard rules` is absent from `git diff skills/ptp-telemetry/SKILL.md`.
- [x] 4.3 **Verify jointly:** `git diff -U0 skills/ptp-telemetry/SKILL.md | grep -c '^'` → `1`. The
      single hunk is §8's body (task 3.1). Any second hunk means an out-of-scope edit.

## 5. Rewire only the `status` dispatch arm

- [x] 5.1 In `commands/telemetry.md`, replace step 1 with the two-branch dispatch from `design.md` §8:
      `status` (including the omitted-argument default) → the `ptp-telemetry-status` skill; `report`,
      `analyze`, `setup`, `start`, `stop`, `export` → the `ptp-telemetry` skill.
- [x] 5.2 In the frontmatter `description`, repoint the closing sentence *"Delegates all methodology to
      the shared ptp-telemetry skill."* so it names `ptp-telemetry-status` as the owner of `status`'s
      methodology. Change nothing else in the description — the seven-subcommand summary stays as-is.
- [x] 5.3 Append to the framing sentence *"…all live in the `ptp-telemetry` skill."* that the `status`
      methodology lives in the `ptp-telemetry-status` skill.
- [x] 5.4 In the last hard rule, change *"defined once, in `ptp-telemetry`"* to name `ptp-telemetry`
      and, for `status`, `ptp-telemetry-status`.
- [x] 5.5 **Verify nothing else moved:** `git diff commands/telemetry.md` shows changes confined to
      step 1, the frontmatter description's closing sentence, the framing sentence, and the last hard
      rule. The seven-row subcommand table, steps 2–4, and every other hard rule are byte-identical.
- [x] 5.6 **Verify the six other arms:** the `report`, `analyze`, `setup`, `start`, `stop`, and `export`
      branches all still name the `ptp-telemetry` skill.

## 6. Verification (maps to `proposal.md` → Success criteria)

- [x] 6.1 **SC1** — `/ptp:telemetry status`, `/ptp:telemetry` with no argument, and
      `/ptp:telemetry-status` all reach `skills/ptp-telemetry-status/SKILL.md`: confirm by reading
      `commands/telemetry.md` step 1 (both the named `status` branch and the omitted-argument default)
      and `commands/telemetry-status.md` step 1.
- [x] 6.2 **SC2** — the leaf skill states §8's methodology once: it contains the five report steps, the
      strictly-read-only posture, and the three-states table; it opens with `## Substrate dependencies`;
      and it restates no substrate contract (no copy of the config-resolution pseudocode, the
      store-layout tree, the wire-contract field list, the lockfile field list, the canonical Codex
      rendering, **§14.6's reporting list, or §22.6's four-check table**).
- [x] 6.3 **SC3** — the monolith holds no §8 methodology: grep it for the distinctive relocated phrases
      `Strictly read-only` and `total: 4, closed: 3, unclosed: 1` — each appears in the leaf skill and no
      longer in the monolith's §8 body. Heading `## 8.` is still present as a redirect stub with its
      sentinel.
- [x] 6.4 **SC4** — §14.6 and §22.6 are byte-unchanged (task 3.2), and the `## Hard rules` `status`
      bullet still carries `(§14.6)` (task 4.2). Confirm the phrases `configured; delivery not verified`
      and `four-key env agreement verdict` still appear in the **monolith** and do **not** appear in the
      leaf — the inverse of the pre-rework expectation, and the sharpest single check that the rework
      landed.
- [x] 6.5 **SC5** — every anchor id cited by the leaf exists as a sentinel and a registry row in
      `skills/ptp-telemetry/SKILL.md` (task 1.9), the leaf carries no cross-file `§N` citation
      (task 1.11), and the `status-methodology` sentinel was carried into the leaf as well as retained
      in the monolith (task 1.10).
- [x] 6.6 **SC6** — `commands/telemetry.md` still dispatches all seven subcommands, and the six
      non-`status` arms still name `ptp-telemetry`.
- [x] 6.7 **SC7** — run `npx -y openspec validate 0044_02_telemetry-status-leaf --strict` and confirm it
      passes.
- [x] 6.8 Confirm **this change** touched no file outside `skills/ptp-telemetry-status/SKILL.md`,
      `commands/telemetry-status.md`, `skills/ptp-telemetry/SKILL.md`, `commands/telemetry.md`, and this
      change folder. Compare against a **baseline recorded before task 1.1** — capture
      `git status --porcelain` (staged and unstaged) then, and diff the path set against
      `git status --porcelain` now; only the five paths above may be newly present. A bare
      `git status --short` is **not** sufficient: this slice is planned and applied alongside eight
      concurrent siblings, so a dirty worktree carrying their files is expected and is not a failure of
      this task.
