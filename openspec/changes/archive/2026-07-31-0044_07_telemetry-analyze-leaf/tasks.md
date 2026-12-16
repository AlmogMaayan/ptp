# Tasks — 0044_07_telemetry-analyze-leaf

> Produced by `superpowers:writing-plans`. Every task names the file, the concrete edit, and how to
> verify it. There is **no test suite** for prose contracts in this repo — verification is exact-text
> and `grep`-based, plus `openspec validate --strict`.

**Goal:** relocate the `analyze` methodology out of the `ptp-telemetry` monolith into its own skill
and its own command, changing no engine behaviour and no rendered figure.

**Global constraints — these bind every task below:**

- **`scripts/ptp-telemetry-analyze.js` gains no logic change.** Only its header comment block is
  edited. Nothing below `'use strict';` is touched.
- **The relocated prose moves verbatim**, except for the four changes enumerated in
  `design.md` § *The verbatim rule and its four exceptions*. Any other textual difference between the
  old §23 and the new skill's §23 is a defect.
- **Repository line endings are LF** (`.gitattributes`: `* text=auto eol=lf`). Do not introduce CRLF.
- **Never `git commit` or `git push`.** Applying this change stops at a dirty working tree.
- **Siblings are editing the same files concurrently.** Line numbers recorded in these tasks were
  taken at planning time; **re-read the current file and locate the edit by its anchor text**, never
  by line number alone.
- **Do not edit** `README.md`, `.claude-plugin/*`, `skills/ptp-change-selector/SKILL.md`, or
  `openspec/specs/analyze/spec.md`. Docs are `0044_09`'s; the selector skill and the `analyze`
  capability are required by spec to stay untouched.

---

## Task 0 — Prerequisite gate: **CLEARED**, no action required

This slice originally opened with a hard gate: two declared conflicts with the converged foundation
slice `0044_01_telemetry-substrate-core` that were not this slice's to resolve, blocking Tasks 1 and
5 until `0044_01` recorded a decision either way.

**`0044_01` recorded both decisions in a single post-convergence amendment, and both went this
slice's way.** The gate is discharged; there is nothing for an implementer to check before starting.
Provenance, so the trail is auditable rather than asserted:

| Prerequisite | Resolved by | Where recorded |
|---|---|---|
| LR-3 anchor-citation form was unsatisfiable for 14 of the 29 cited sections | Six anchors minted for the **substrate** subset; registry **60 → 66**; the other eight declared sibling-leaf-owned and covered by a new **closed** LR-3 case 3 | `0044_01/proposal.md` § *Amendment — post-convergence…* item 1; `0044_01/design.md` §3.1 (rows #17, #20, #23, #24, #26, #30), §3.2, §6 (LR-3); `0044_01/reviews/plan.json > amendments > XS-1` |
| Goal 3's "zero edits to either script" forbade Task 5's header repoint | Goal 3 narrowed to the citation-resolvability guarantee, with an explicit bounded permission naming **this slice's** repoint of `scripts/ptp-telemetry-analyze.js` | `0044_01/proposal.md` § *Amendment…* item 2 + Goals §3; `0044_01/design.md` §5; `0044_01/specs/telemetry/spec.md` (scenario *A relocation falsifies a script header's file-identity pointer*); `0044_01/reviews/plan.json > amendments > XS-2` |

**Consequences for the tasks below** — all already applied to them, listed here only so a reviewer
can confirm nothing was missed:

- Tasks 1–7 proceed exactly as written; no branch, no STOP, no re-plan.
- Task 1.2's *Substrate dependencies* list names the six new anchors
  (`[receiver-artifacts-and-store]`, `[raw-entry-envelope]`, `[span-value-encodings]`,
  `[span-kind-set]`, `[raw-record-superset]`, `[ledger-join-window-rules]`) alongside the ones it
  already carried, and describes the remaining eight cited sections (§12.4, §17.4, §18.2, §19.4,
  §20.1–§20.3, §21.2) as **LR-3 case-3** citations — correct as `§N`, not a registry gap.
- Task 5 runs. It is the one repoint `0044_01`'s narrowed Goal 3 explicitly permits.

- [x] 0.1 LR-3 citation-form decision — **recorded and resolved** (see table above). No re-plan.
- [x] 0.2 Script-edit decision — **Goal 3 narrowed** (see table above). Task 5 proceeds.
- [x] 0.3 Branch taken: the plan's intended path. Nothing conditional remains.

---

## Task 1 — Create `skills/ptp-telemetry-analyze/SKILL.md` with the relocated §23

**Task 0's gate is cleared** (see above); start directly.

**Files:** create `skills/ptp-telemetry-analyze/SKILL.md`.

- [x] 1.1 Extract the source range to a scratch file, so the move is mechanical rather than retyped.
      `$TMPDIR` is **unset** in this repo's Git-Bash-on-Windows shell, so bind a scratch dir first
      rather than relying on it (an unset `$TMPDIR` would redirect to `/analyze-body.md`):

  Extract by **anchor**, not by the planning-time line numbers — siblings may have shifted them:

  ```bash
  SCRATCH="${TMPDIR:-/tmp}"
  sed -n '/^# The analyze layer (`0039_01_telemetry-analyze-engine`)$/,/^door, not an input, not an output, not a capability\.$/p' \
      skills/ptp-telemetry/SKILL.md > "$SCRATCH/analyze-body.md"
  ```

  Both anchors are unique in the file; confirm that before trusting the extract, and confirm the
  extract's own boundaries:

  ```bash
  grep -c '^# The analyze layer' skills/ptp-telemetry/SKILL.md                     # expect 1
  grep -c '^door, not an input, not an output, not a capability\.$' skills/ptp-telemetry/SKILL.md  # expect 1
  head -1 "$SCRATCH/analyze-body.md"; tail -1 "$SCRATCH/analyze-body.md"
  grep -c '^### 23\.' "$SCRATCH/analyze-body.md"                                   # expect 10
  ```

  At planning time this range was lines 2730–3360 (631 lines); a materially different extract size
  means a sibling changed the region — stop and re-read before proceeding. The `---` rules **above**
  the banner and **below** §23.10 stay in the monolith and are not part of the range.

  **The anchor sentinel is inside this range — strip it.** If `0044_01` has landed, the line
  immediately above the `## 23.` heading is
  `<!-- ptp-telemetry:anchor id=analyze-methodology class=leaf owner=analyze -->`, so the extract
  above captures it along with the banner. It belongs to the substrate's classification partition,
  **not** to the relocated body, and Task 2.2 re-emits it above the stub. Strip it from the scratch
  body before anything else uses it:

  ```bash
  grep -c 'ptp-telemetry:anchor' "$SCRATCH/analyze-body.md"     # expect 1 if 0044_01 landed, else 0
  sed -i '/ptp-telemetry:anchor/d' "$SCRATCH/analyze-body.md"
  ```

- [x] 1.2 Create `skills/ptp-telemetry-analyze/SKILL.md` beginning with this frontmatter and header,
      then the extracted body **with the banner line dropped** (the file is the analyze layer; a
      banner naming it inside itself is redundant) and the `## 23.` heading retained verbatim:

  ```markdown
  ---
  name: ptp-telemetry-analyze
  description: Single source of truth for `/ptp:telemetry analyze` — the predefined analysis engine over the ptp raw span store. Owns the engine's flag surface and exit codes, the raw-preferred source selection and its `spans.csv` degradation (under which the bash-by-command output is omitted rather than approximated), the wrapper-exclusion invariant keyed on `tool_name` / `raw_span_name` and never on `tool_class`, the per-leaf nesting-method resolution and the footer that always names the method used, the two permitted arithmetic forms and the still-banned wall-minus-components subtraction, the six outputs, the mandatory data-quality footer, the takes-no-selector and creates-nothing/deletes-nothing posture, and the `/ptp:telemetry analyze` vs `/ptp:analyze` disambiguation. Its one executable copy is `scripts/ptp-telemetry-analyze.js`; changing this skill and changing that script is one change, never two. The store layout, the span record, the OTel-attribute and `tool_class` mapping tables, the ledger join, retention, and the `report` methodology are NOT owned here — they are reached through `skills/ptp-telemetry/SKILL.md`, which owns the shared substrate outright and retains the numbering (and a forwarding stub) for the per-subcommand methodologies that have moved to sibling skills. This skill cites that file and restates none of it.
  ---

  # ptp-telemetry-analyze — the `analyze` contract

  ## Purpose

  This skill is the **single source of truth** for `/ptp:telemetry analyze`. It held the section
  number **§23** while it lived in `skills/ptp-telemetry/SKILL.md`, and it **keeps that number here
  deliberately**: `scripts/ptp-telemetry-analyze.js` cites `§23.x` on 34 comment lines,
  `skills/ptp-telemetry/SKILL.md` cites it in eleven more, and renumbering would invalidate every one
  of them while changing nothing a reader needs. Its anchor id in that file's registry,
  **`analyze-methodology`**, is carried here unchanged, so a citer that used the anchor rather than
  the number resolves here too.

  ## Citation convention — read this before any `§` reference below

  Section references in this file resolve in exactly two ways, and there is no third:

  - **`§23.x` is this file.** Every subsection below is `§23.x`.
  - **Every other `§N` (N ≤ 22) is `skills/ptp-telemetry/SKILL.md`** — the numbered telemetry file
    that both **owns** the shared substrate (config resolution, the store layout, the ledger and
    span records, the OTel-attribute and `tool_class` mapping tables, the ledger join, the receiver
    lifecycle, the cross-subcommand analysis invariants, and the data-quality footer obligation)
    **and retains the numbering** of the per-subcommand methodologies that have moved to sibling
    skills — `export`, the `report` methodology, retention, and the lifecycle procedures among them.
    Where such a section has itself been relocated, that file keeps a **numbered forwarding stub** at
    its section number, so the citation still resolves in one hop from there. Bare `§N` is therefore
    always a citation into that file, never into a sibling leaf skill, whichever kind of section it
    names.

  Nothing in this file is a restatement of a substrate section. Where this file depends on a substrate
  rule — notably §17.0's **banned** `wall − Σllm − Σtool` subtraction, §17.1/§17.2's never-conflated
  figures, and §19's **mandatory, never-suppressed** data-quality footer — it **cites** that rule and
  reproduces none of its content, so a later correction there corrects `analyze` with no second edit.

  The bare-`§N` form is used inline throughout the body below rather than `ptp-telemetry`'s LR-3
  anchor form, because rewriting all 90 of those citations would be churn through the exact text
  whose byte-fidelity this relocation protects. The **anchors are named instead in the *Substrate
  dependencies* list immediately below**, once each, so a later substrate edit can still find this
  dependent by grepping for an anchor id. Every anchored section this file cites appears there; the
  eight it cites that carry **no** registry anchor are `report`- and `export`-owned subsections of
  sibling leaves, and keep `§N` under LR-3's third case, which `ptp-telemetry` states explicitly and
  closes.

  ## Substrate dependencies

  Required by `ptp-telemetry`'s LR-4. This skill depends on these anchored contracts in
  `skills/ptp-telemetry/SKILL.md` and restates none of them:

  - `[config-resolution]` (§1) — the layered config resolution the engine's home-directory and
    `telemetry.root` handling depends on.
  - `[receiver-artifacts-and-store]` (§9.1) — what the receiver ships and what the store gains.
  - `[raw-entry-envelope]` (§9.6) — the raw entry envelope this engine reads.
  - `[receiver-two-appends]` (§9.7) — the raw store's append protocol.
  - `[span-value-encodings]` (§10.2) — the value encodings the raw records carry.
  - `[span-kind-set]` (§10.3) — the closed `span_kind` set.
  - `[otel-attribute-mapping]` (§10.4) and `[tool-class-mapping]` (§10.6) — the two mapping tables
    this engine consumes as given and re-derives neither of.
  - `[raw-record-superset]` (§10.5) — the raw record's three-field superset over `spans.csv`, which
    is what makes the raw-preferred source selection meaningful.
  - `[single-source-mapping-rule]` (§10.7) — the one-executable-copy rule those tables sit under.
  - `[ledger-join-window-rules]` (§11.2) — the ledger-join window rules.
  - `[banned-subtraction]` (§17.0) — the banned `wall − Σllm − Σtool` form.
  - `[aggregate-work-time]` (§17.1) and `[elapsed-wall-time]` (§17.2) — the two never-conflated
    figures.
  - `[data-quality-footer-obligation]` (§19) — the mandatory, never-suppressed footer obligation.

  It also cites these **leaf** sections, which carry anchors and are reached through the substrate's
  numbering (or its forwarding stub) rather than by naming any sibling skill: `[status-methodology]`
  (§8), `[report-methodology]` (§16), `[report-headline-numbers]` (§17),
  `[report-nested-chain-diagnostic]` (§17.5), `[report-footer-items]` (§19.1), `[retention]` (§21).

  Sections this skill cites that carry **no** registry anchor — §12.4, §17.4, §18.2, §19.4,
  §20.1–§20.3, §21.2 — are private subsections of the `export` and `report` leaves. They are cited by
  number under the convention above, which is LR-3's third case, and resolve through frozen numbering
  plus the owning leaf's redirect stub. Their absence from the registry is deliberate, not a gap; see
  `design.md` § *Interaction with `0044_01`'s anchor contract*.
  ```

  **Anchor carry (`ptp-telemetry` LR-5).** The `analyze-methodology` id named in the `## Purpose`
  text above is the id `0044_01` put on §23's sentinel
  (`<!-- ptp-telemetry:anchor id=analyze-methodology class=leaf owner=analyze -->`). Reproduce it
  exactly — do **not** mint a new id, and do not drop the sentence if `0044_01` has not landed yet
  on this branch: the id is fixed by that slice's registry either way.

- [x] 1.3 Append the extracted body. Confirm it opens with ``## 23. `analyze` — the predefined
      analysis engine`` and closes with `door, not an input, not an output, not a capability.`

- [x] 1.4 Apply exception **(2)** of the verbatim rule (`design.md` § *The verbatim rule and its four
      exceptions*), in `§23.10`'s first paragraph only. Replace:

  > `analyze` is the **seventh** `/ptp:telemetry` subcommand (`commands/telemetry.md`), dispatched by
  > name exactly as `status`, `report`, `setup`, `start`, `stop`, and `export` are.

  with:

  > `analyze` is the **seventh** `/ptp:telemetry` subcommand (`commands/telemetry.md`), dispatched by
  > name exactly as `status`, `report`, `setup`, `start`, `stop`, and `export` are, and it has a
  > direct front door of its own in `commands/telemetry-analyze.md` (`/ptp:telemetry-analyze`). **The
  > two front doors are one subcommand**: a direct command file is not an eighth subcommand, and the
  > router's count stays **seven**.

  Change nothing else in §23.10.

- [x] 1.5 Append a `## Hard rules` section holding the **seven** `analyze` bullets moved out of
      `skills/ptp-telemetry/SKILL.md`'s *Hard rules* — copied verbatim, in their existing order:
      the wrapper-exclusion invariant; the footer-names-the-nesting-method rule; the two permitted
      arithmetic forms and the one still banned; the raw-superset preference and honest degradation;
      creates-no-file/modifies-nothing/deletes-nothing; dispatched-by-name-not-a-report-mode; and
      takes-no-selector. Then append one bullet of this file's own:

  ```markdown
  - **The methodology lives here, and its one executable copy is
    `scripts/ptp-telemetry-analyze.js`** — changing one is changing the other, in the same change.
    `skills/ptp-telemetry/SKILL.md` keeps a numbered §23 forwarding stub and restates **nothing** of
    this contract; `commands/telemetry.md` and `commands/telemetry-analyze.md` are dispatch entries
    that restate nothing either. Four files name `analyze`; exactly **two** define it.
  ```

- [x] 1.6 Verify the section inventory survived the move — all ten subsections, both block quotes,
      and the three tables:

  ```bash
  grep -c '^### 23\.' skills/ptp-telemetry-analyze/SKILL.md            # expect 10
  grep -c '^> \*\*' skills/ptp-telemetry-analyze/SKILL.md              # expect 4
  grep -c 'claude_code.subagent_completed' skills/ptp-telemetry-analyze/SKILL.md   # expect >= 4
  grep -n 'wall − Σllm − Σtool' skills/ptp-telemetry-analyze/SKILL.md  # expect the banned-form lines
  ```

  Counts measured against the source range at planning time: there are **three** block quotes but
  **four** lines matching `^> \*\*` (one quote opens a second bolded line), and the moved body holds
  **three** `claude_code.subagent_completed` literals, to which the moved wrapper-exclusion hard rule
  (step 1.5) adds a fourth.

- [x] 1.7 Verify the move was verbatim. Diff the extracted scratch body against the corresponding
      region of the new file; the only differences must be the dropped banner line (exception 1) and
      exception (2)'s `§23.10` hunk:

  ```bash
  diff "$SCRATCH/analyze-body.md" \
       <(sed -n '/^## 23\. /,/not a capability\.$/p' skills/ptp-telemetry-analyze/SKILL.md) \
       > "$SCRATCH/analyze-move.diff"; echo "exit=$?"
  ```

  **`diff` is expected to exit `1`, not `0`** — two permitted differences exist by construction, so a
  `0` here means the exception-(2) edit was never applied. Read
  `$SCRATCH/analyze-move.diff` in full and assert it contains **exactly two** hunks: the dropped
  banner line, and the `§23.10` first-paragraph replacement from step 1.4. **Any third hunk, of any
  size, is a defect** — restore the dropped text rather than accepting it. The anchor sentinel is
  **not** a third hunk: step 1.1 already stripped it from the scratch body, and it is re-emitted in
  the substrate by step 2.2 — if it shows up here, step 1.1's `sed -i` did not run.

---

## Task 2 — Replace §23 in `skills/ptp-telemetry/SKILL.md` with a forwarding stub

**Files:** modify `skills/ptp-telemetry/SKILL.md`.

- [x] 2.1 Delete the banner line ``# The analyze layer (`0039_01_telemetry-analyze-engine`)`` through
      the last line of §23.10 (`door, not an input, not an output, not a capability.`) — the range
      extracted in step 1.1. Keep the `---` rule above it and the `---` rule below it.

      **The anchor sentinel falls inside this deleted range, and 2.2 re-emits it verbatim.** If
      `0044_01` has landed, `<!-- ptp-telemetry:anchor id=analyze-methodology class=leaf
      owner=analyze -->` sits immediately above the `## 23.` heading and is removed with the rest of
      the range; the stub block in 2.2 carries it back, byte-identical. It must come back: the id is
      stable for the life of the plugin, and this sentinel is what opens the file's **last numbered
      region** under `0044_01`'s begin-only region rule — dropping it would leave `## 23` governed
      by §22's substrate region and silently reclassify the section. §23 holds no substrate
      subsection, so this is the **plain redirect stub** form, not the retained-substrate-stub form
      §12, §13 and §17 take; the sentinel keeps `class=leaf owner=analyze`. If `0044_01` has not
      landed on this branch yet, omit the sentinel line from 2.2's block — that slice adds it.

- [x] 2.2 In that gap, insert exactly this stub — it restates **no** normative content, by design:

  ```markdown
  # The analyze layer (`0039_01_telemetry-analyze-engine`)

  <!-- ptp-telemetry:anchor id=analyze-methodology class=leaf owner=analyze -->
  ## 23. `analyze` — moved to `skills/ptp-telemetry-analyze/SKILL.md`

  The `analyze` methodology moved to `skills/ptp-telemetry-analyze/SKILL.md`, which keeps this section's `§23.1`–`§23.10` numbering.
  ```

  **One line, and that is a requirement rather than terseness.** `0044_01`'s redirect-stub rule
  (its `design.md` §5, rule 2) specifies an extracted leaf's heading and number staying behind
  "with the body replaced by **a single line** naming the skill the methodology moved to". Write
  exactly that line. Do **not** expand it — an earlier draft of this task carried three paragraphs
  (a citation-resolution explanation, a "this stub restates nothing" self-description, and a
  sentence naming which of *this* file's other sections were untouched), and every one of them was
  either redundant with `0044_01`'s own `## 0` contract or, in the last case, durable prose that
  `0044_08` would silently falsify by extracting §17.4, §20.1 and §21.

  In particular, do **not** reinstate the §23.9 "separate reader, not an exception" formulation
  here: §16–§21 already carry it in their own text with a §23.9 citation, and repeating it in the
  stub would be the substrate asserting an `analyze` rule.

- [x] 2.3 In this file's `## Hard rules`, delete the **seven** `analyze` bullets moved in step 1.5.
      Locate them by their opening text: ``- **`analyze`'s wrapper-exclusion invariant**``,
      ``- **`analyze`'s footer names the nesting method actually used**``, ``- **`analyze`'s two
      permitted arithmetic forms, and the one still banned**``, ``- **`analyze` prefers the `raw/`
      superset and degrades honestly**``, ``- **`analyze` creates no file, modifies no existing file,
      and deletes nothing**``, ``- **`analyze` is dispatched by name as the seventh `/ptp:telemetry`
      subcommand, not as a `report` mode**``, and ``- **`analyze` takes no selector and resolves
      none.**``

- [x] 2.4 Insert, at the position the first deleted bullet occupied, exactly one replacement bullet:

  ```markdown
  - **Every `analyze` hard rule lives in `skills/ptp-telemetry-analyze/SKILL.md`** — the wrapper
    exclusion, the named nesting method, the two permitted arithmetic forms and the one still banned,
    the raw-superset preference, the creates-nothing/deletes-nothing posture, the dispatch-by-name
    rule, and the no-selector rule. None is restated here: a summary in this file would be a second
    source for a contract defined in exactly two places.
  ```

- [x] 2.5 Leave the `report` footer bullet's parenthetical *"(`analyze` has its own mandatory footer,
      §23.7, which neither replaces nor satisfies this one.)"* **exactly as it is**. It is a statement
      about `report`, and its citation now forwards through the stub.

- [x] 2.6 Verify nothing of the contract stayed behind, and that no citation dangles:

  ```bash
  grep -n 'Agent.*Workflow.*subagent_completed' skills/ptp-telemetry/SKILL.md   # expect no output
  grep -n 'union(llm)\|union-of-intervals\|parent-links' skills/ptp-telemetry/SKILL.md  # expect no output
  grep -n '^## 23\.' skills/ptp-telemetry/SKILL.md                              # expect exactly the stub heading
  grep -c '§23' skills/ptp-telemetry/SKILL.md                                   # expect >= 8, all forwarding
  ```

- [x] 2.7 Verify the `report` methodology is untouched — this is a spec scenario, not a nicety:

  ```bash
  git diff -U0 skills/ptp-telemetry/SKILL.md | grep '^[-+]' | grep -n 'concurrency_factor\|top-N\|per-iteration'
  ```

  Expect no output. If any line of §16–§21 appears in the diff, revert it.

---

## Task 3 — Create `commands/telemetry-analyze.md`

**Files:** create `commands/telemetry-analyze.md`.

- [x] 3.1 Write the file. It is a **dispatch entry**: it names the subcommand, its posture, its
      selector posture, and the disambiguation, and restates none of the engine's methodology.

  ```markdown
  ---
  description: Render the de-nested LLM-vs-tools work breakdown over the ptp raw span store — leaf work, the inside-subagent vs main-agent split, token burn by model, tool work by tool_name, bash-by-command, and a mandatory data-quality footer. Store-wide including `_unattributed`. Takes no selector and no argument. Creates no file, modifies no existing file, and deletes nothing — it may be called read-only. The direct front door onto the same subcommand `/ptp:telemetry analyze` dispatches; all methodology lives in the shared ptp-telemetry-analyze skill.
  argument-hint: "(takes no selector and no argument)"
  ---

  You are running **`/ptp:telemetry-analyze`** — the direct front door onto ptp's predefined analysis
  engine over the **raw** span store.

  It is the same subcommand `/ptp:telemetry analyze` dispatches, reached without the router. **It is
  not an eighth `/ptp:telemetry` subcommand**; the router's count stays **seven**.

  It is a thin wrapper. The engine's flag surface, source selection and degradation, wrapper
  exclusion, nesting-method resolution, arithmetic, six outputs, and mandatory data-quality footer all
  live in the `ptp-telemetry-analyze` skill — and the store layout, span record, mapping tables, and
  ledger join live in `ptp-telemetry`. Do not restate any of it here.

  ## Steps

  1. **Invoke the `ptp-telemetry-analyze` skill** via the Skill tool. The skill holds the complete
     methodology; do not restate its steps here.
  2. Pass the rest of the argument through **as the user typed it** — but it is **not a selector**.
     The skill owns analyze's flag handling; nothing from this invocation is ever handed to
     `ptp-change-selector`, and `write` carries no meaning here. An argument that is not one of the
     analysis engine's explicit non-selector flags is reported as unsupported **without writing
     anything**.
  3. **STOP** when the skill reports the rendered breakdown — which names no written path, because
     `analyze` writes none.

  ## Hard rules

  - **Creates no file, modifies no existing file, and deletes nothing.** The third clause is worded
    deliberately against `report`'s: `report` "deletes only aged raw files" because a default
    invocation prunes irreversibly, while this command performs **no deletion of any kind**, triggers
    no retention pass, and writes no `analyze.md`. It **may** be called read-only — exactly as
    `/ptp:telemetry status` may and `/ptp:telemetry report` may not.
  - **Takes no selector and adds no grammar.** Store-wide over the raw store, `_unattributed`
    included; **never** delegated to `ptp-change-selector`. `report` remains the one
    `/ptp:telemetry` subcommand that resolves a change selector.
  - **This is not `/ptp:analyze`.** The names collide and nothing else does: `/ptp:analyze` is the
    read-only investigation command that writes an analysis doc into a change folder, specced by the
    **`analyze`** capability; this command renders a telemetry work breakdown and is specced by the
    **`telemetry`** capability. Never route one to the other, and never file a change against the
    wrong capability because of the shared word.
  - **No branch guard, no `openspec validate`, no git write**, and **no auto-start preamble** — it
    does not use `ptp-run-at-model`, which is what keeps it from starting a process. It never creates
    the store and never infers the mode from it.
  - **Never restate the skills' contract here** — the methodology is defined once, in
    `ptp-telemetry-analyze`, over a substrate defined once in `ptp-telemetry`.
  ```

- [x] 3.2 Verify auto-discovery needs no manifest edit (a verify-only no-op required by the
      `plugin-docs` capability):

  ```bash
  grep -n 'commands' .claude-plugin/plugin.json .claude-plugin/marketplace.json
  ```

  Expect no command list in either file. Make **no** manifest edit.

---

## Task 4 — Rewire the `analyze` arm of `commands/telemetry.md`

**Files:** modify `commands/telemetry.md`. Touch **only** `analyze` material; the other six
subcommands' rows, steps, and hard rules belong to sibling slices.

- [x] 4.1 In the `analyze` row of the subcommand table, append one sentence naming the delegation
      target and the direct front door, leaving the row's existing text unchanged:

  > Methodology lives in the `ptp-telemetry-analyze` skill; also reachable directly as
  > `/ptp:telemetry-analyze`.

- [x] 4.2 In **Step 1**, keep `analyze` in the enumeration of accepted subcommands (removing it would
      route `/ptp:telemetry analyze` to the unsupported path and break a spec scenario), and add the
      routing exception:

  > `analyze` is the one subcommand whose methodology is **not** in the `ptp-telemetry` skill: invoke
  > the **`ptp-telemetry-analyze`** skill for it instead.

- [x] 4.3 In **Step 3** (the `analyze` pass-through paragraph), replace "The skill owns analyze's flag
      handling" with "The `ptp-telemetry-analyze` skill owns analyze's flag handling". Change nothing
      else in that paragraph — the no-selector rule, the `write`-carries-no-meaning rule, and the
      unsupported-argument rule stay exactly as written.

- [x] 4.4 Leave the frontmatter `description`, the `argument-hint`, the "exactly seven subcommands"
      framing, Step 4's terminal state, and the three `analyze` hard rules (posture, no-selector,
      not-`/ptp:analyze`) **unchanged**. They describe the router's own behaviour, which this change
      does not alter, and the spec requires the seven-subcommand consistency they carry.

      This includes the frontmatter `description`'s closing sentence *"Delegates all methodology to
      the shared ptp-telemetry skill."*, which this slice makes true of six arms rather than seven.
      **Leave it.** It is a whole-router statement every sibling leaf falsifies by the same word;
      rewriting it belongs to `0044_09_telemetry-router-and-docs`, once the last arm has moved. See
      `design.md` § *Dispatch topology*.

- [x] 4.5 Verify:

  ```bash
  grep -n 'ptp-telemetry-analyze' commands/telemetry.md   # expect the three references above
  grep -c 'seven' commands/telemetry.md                   # unchanged from before the edit
  grep -n 'six' commands/telemetry.md                     # expect no output
  ```

---

## Task 5 — Repoint the script's normative-contract header

**Files:** modify `scripts/ptp-telemetry-analyze.js` (header comment only, lines 1–26).

**Task 0.2's gate is cleared** — `0044_01`'s narrowed Goal 3 **explicitly permits this single
file-identity comment repoint**, naming this slice and this file as the sanctioned instance
(`0044_01/design.md` §5). Run this task. Nothing below `'use strict';` is touched, and no `§N`
citation token in the file is rewritten — which is the whole of what the narrowed guarantee protects.

- [x] 5.1 Replace the two-line normative-contract paragraph:

  ```
   * Normative contract: `skills/ptp-telemetry/SKILL.md` §23. That section owns the methodology; this
   * file is its one executable copy. Changing §23 and changing this file is one change, never two.
  ```

  with:

  ```
   * Normative contract: `skills/ptp-telemetry-analyze/SKILL.md`. That skill owns the methodology;
   * this file is its one executable copy. Changing it and changing this file is one change, never
   * two.
   *
   * Section-citation convention, unchanged by that relocation: `§23.x` is
   * `skills/ptp-telemetry-analyze/SKILL.md`; every other `§N` (N <= 22) is
   * `skills/ptp-telemetry/SKILL.md`, the telemetry substrate, which keeps a numbered forwarding stub
   * at §23. Every `§` reference in the comments below resolves under this convention, and none of
   * them was edited.
  ```

- [x] 5.2 Change **nothing** else in the file. The 34 `§23.x` comments below stay byte-identical, as
      do all `§9`–`§21` citations.

- [x] 5.3 Verify the file still parses and still refuses a stray flag (a behaviour smoke test, not a
      logic change):

  ```bash
  node --check scripts/ptp-telemetry-analyze.js
  node scripts/ptp-telemetry-analyze.js --repo . --bogus; echo "exit=$?"   # expect exit=2
  node scripts/ptp-telemetry-analyze.js --repo . >/dev/null; echo "exit=$?" # expect exit=0
  ```

- [x] 5.4 Verify no CRLF was introduced:

  ```bash
  file scripts/ptp-telemetry-analyze.js   # must not report CRLF
  ```

---

## Task 6 — Write the spec deltas

**Files:** create `openspec/changes/0044_07_telemetry-analyze-leaf/specs/telemetry/spec.md`.

- [x] 6.1 Author the delta file with one `## ADDED Requirements` section and one
      `## MODIFIED Requirements` section, exactly as described in `design.md` § *Spec deltas*:

  - **ADDED:** *The analyze methodology lives in its own skill and its own command*.
  - **MODIFIED** (each reproduced in full, header text unchanged so OpenSpec matches it to the
    existing requirement): *A seventh /ptp:telemetry subcommand named analyze exposes the analysis
    engine*; *analyze is a subcommand rather than a report mode, for three recorded structural
    reasons*; *analyze creates no file, modifies no existing file, and deletes nothing*;
    */ptp:telemetry analyze is distinguished from the unrelated /ptp:analyze command*.

- [x] 6.2 Confirm the `analyze` capability is untouched. **`openspec/` is gitignored** (`.gitignore`
      line `/openspec/`), so `git status` proves nothing here — verify on the filesystem instead:

  ```bash
  ls openspec/changes/0044_07_telemetry-analyze-leaf/specs/   # expect exactly: telemetry
  ```

  and confirm no edit was made under `openspec/specs/` at all: deltas live under
  `openspec/changes/<id>/specs/`, and `openspec/specs/**` is written only by `/ptp:archive`.

- [x] 6.3 Run `npx -y openspec validate 0044_07_telemetry-analyze-leaf --strict` and fix any error
      without changing direction.

---

## Task 7 — Final verification against the success criteria

- [x] 7.1 **Single-source holds.** The wrapper set is defined in exactly two files:

  ```bash
  grep -rln "claude_code.subagent_completed" --include='*.md' --include='*.js' skills commands scripts
  ```

  Expect exactly `skills/ptp-telemetry-analyze/SKILL.md` and `scripts/ptp-telemetry-analyze.js`.
  (`openspec/specs/telemetry/spec.md` states the requirement and is not an implementation copy.)

- [x] 7.2 **The navigation-no-op set holds the same rule.**

  ```bash
  grep -rln "pushd" --include='*.md' --include='*.js' skills commands scripts
  ```

  Expect the same two files.

- [x] 7.3 **Both front doors exist and dispatch.** `commands/telemetry-analyze.md` names the
      `ptp-telemetry-analyze` skill; `commands/telemetry.md`'s Step 1 routes `analyze` to that same
      skill.

- [x] 7.4 **No citation dangles.** Every `§23` in `skills/ptp-telemetry/SKILL.md` and
      `scripts/ptp-telemetry-analyze.js` resolves through the stub or the convention block; every
      `§N` (N ≤ 22) in `skills/ptp-telemetry-analyze/SKILL.md` names a **section or subsection** that
      still exists in the substrate, or has a forwarding stub there at that exact number.

  Capture the **subsection** digits — a bare `§[0-9]\+` pattern truncates `§10.6` to `§10` and
  silently verifies nothing about any subsection citation — and exclude this file's own `§23.x`
  self-references, which resolve here and have no substrate heading by design:

  ```bash
  grep -o '§[0-9][0-9.]*' skills/ptp-telemetry-analyze/SKILL.md \
    | sed 's/\.$//' | grep -v '^§23' | sort -u -V
  ```

  At planning time that yields **29** distinct targets (§1, §8, §9.1, §9.6, §9.7, §10.2–§10.7,
  §11.2, §12.4, §16, §17, §17.0, §17.1, §17.2, §17.4, §17.5, §18.2, §19, §19.1, §19.4, §20.1–§20.3,
  §21, §21.2) over ~90 occurrences. For each `§N` printed, confirm a heading exists at that exact
  number — `##` for a bare section, `###` for a subsection:

  **A subsection resolves through its parent when the parent was extracted.** `0044_01`'s
  retained-stub and redirect-stub rules keep the `##` **section** heading and number in the
  substrate, and the extracted leaf skill preserves the subsection numbering beneath it — so after
  `0044_06` or `0044_08` land, a cited `§12.4` / `§17.4` / `§20.1` / `§21.2` correctly has **no**
  `### ` heading in the substrate any more, and demanding one would report a false dangle. The check
  therefore accepts either an exact subsection heading **or** the enclosing `##` section heading:

  ```bash
  while read -r ref; do
    n=${ref#§}; sec=${n%%.*}
    grep -qE "^### ${n//./\\.}[. ]" skills/ptp-telemetry/SKILL.md && continue   # exact subsection
    grep -qE "^## ${sec}\." skills/ptp-telemetry/SKILL.md && continue           # parent section/stub
    echo "DANGLING: $ref"
  done < <(grep -o '§[0-9][0-9.]*' skills/ptp-telemetry-analyze/SKILL.md \
             | sed 's/\.$//' | grep -v '^§23' | sort -u)
  ```

  Expect no `DANGLING:` output. A miss means either a sibling renumbered (which `0044_01`'s
  frozen-numbering rule forbids) or extracted a section without leaving its numbered stub — report
  it rather than editing the citation, since the citation is the correct party. For any target that
  matched only via its parent, spot-check that the parent's stub names the skill the subsection
  moved to, so the citation really does resolve in one hop.

  **And the leaf reference contract is discharged** (spec scenario *The leaf reference contract is
  discharged rather than assumed*):

  ```bash
  grep -c '^## Substrate dependencies' skills/ptp-telemetry-analyze/SKILL.md   # expect 1
  grep -c 'analyze-methodology' skills/ptp-telemetry-analyze/SKILL.md          # expect >= 1
  grep -c 'ptp-telemetry:anchor' skills/ptp-telemetry-analyze/SKILL.md         # expect 0
  grep -B1 '^## 23\. ' skills/ptp-telemetry/SKILL.md                           # expect the sentinel
  grep -c 'diverges from' skills/ptp-telemetry-analyze/SKILL.md                # expect >= 1
  awk '/^## 23\. /{f=1;next} f&&/^#/{exit} f&&NF{n++} END{print n}' \
      skills/ptp-telemetry/SKILL.md                                            # expect 1
  ```

  The sentinel line printed by the fourth command must be byte-identical to `0044_01`'s
  `<!-- ptp-telemetry:anchor id=analyze-methodology class=leaf owner=analyze -->` (or absent, if
  `0044_01` has not landed on this branch — in which case the first three checks still apply).

- [x] 7.5 **Engine behaviour is unchanged.** `git diff scripts/ptp-telemetry-analyze.js` shows only
      the header comment hunk.

- [x] 7.6 **Out-of-scope files are clean.**

  ```bash
  git status --porcelain README.md .claude-plugin/ skills/ptp-change-selector/
  ```

  Expect no output. `openspec/` is gitignored, so check it by inspection instead: nothing under
  `openspec/specs/` was edited, and the only new `openspec/` content is this change's own folder.

- [x] 7.7 `npx -y openspec validate 0044_07_telemetry-analyze-leaf --strict` passes.

- [x] 7.8 Report the terminal state. **Do not commit.**
