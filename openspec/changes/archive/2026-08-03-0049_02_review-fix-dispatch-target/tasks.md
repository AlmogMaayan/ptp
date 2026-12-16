# Tasks — `0049_02_review-fix-dispatch-target`

Sequential. Each task is independently verifiable. This repo ships **prose contracts**, not code, so the
verification cycle per task is a targeted `rg` assertion, plus `npx -y openspec validate --strict` at the end.

**Global constraints, binding on every task:**

- **Apply `0049_01_fix-effort-evaluation` first.** Task 0 is the gate; do not start task 1 until it passes.
- The authoritative decisions are `design.md` §§0–9. Where this file and `design.md` disagree, `design.md`
  wins; where `design.md` and the spec deltas under `specs/` disagree, the deltas win.
- **`design.md` §9 lists the forbidden moves.** Re-read it before every task. The two that will actually
  bite: never add an unconditional `ptp-run-at-model` invocation inside step (g), and never let `fixDispatch`
  default to `dispatched`.
- **Never restate `0049_01`'s evaluation rubric, inputs, or mode name.** Every file below **cites** it. The
  contract lives in `0049_01`'s files only.
- **Never restate the fix-target contract in a consumer.** It lives in `skills/ptp-review-loop/SKILL.md`
  only; the fifteen command files each get **one referencing sentence** (`design.md` §7). The call-site set
  is defined by behavior, not by the `review-*` filename prefix — the `codex-*` reviewers are in it.
- **Never renumber the per-iteration steps** `(a)`–`(i)` (`design.md` §8).
- **Never edit any `.js` file**, and never edit `openspec/specs/**` (the specs tree is written by
  `/ptp:archive` from this change's deltas, not by hand).
- **Do not commit.** No task ends in `git commit`.

---

## 0. Gate — confirm the dependency landed as contracted

- [x] Confirm `0049_01_fix-effort-evaluation` is applied and exposes a **fix-scoped `/ptp:effort` mode**
      that accepts a frozen finding set plus change artifacts and returns a `{model}.{effort}`.
      Read `commands/effort.md` and `openspec/changes/0049_01_fix-effort-evaluation/` (or its archived
      folder) to learn the mode's **exact invocation name and input names**, and record them — every later
      task cites them verbatim.
      **Recorded:** invocation = `/ptp:effort mode:fix` (the `mode:fix` per-invocation token, stripped
      before selector resolution; an empty remainder is the legal selector-less programmatic invocation).
      Inputs = (1) *a frozen set of confirmed review findings*, supplied by the caller, each carrying
      severity / `file:line` / description / suggested remedy where the source review provided it; and
      (2) *the change artifacts* under `openspec/changes/<id>/`, when a selector resolves. Output = the
      canonical two-part block whose **first line** is exactly `{model}.{effort}`.
- [x] **Verify:** `rg -n "fix" commands/effort.md` shows the fix-scoped mode.
- [x] **STOP and report** if the mode is absent or its shape differs materially from `proposal.md`
      *Assumptions* §1. Do not invent a substitute contract; do not proceed to task 1.

## 1. `skills/ptp-review-loop/SKILL.md` — add the two loop inputs

- [x] In the **## Inputs** table add two rows, in this order after `reviewer`:
      `fixDispatch` — values `dispatched` \| `inline` — "Supplied by the calling command. **Defaults to
      `inline`** when the caller supplies no value. Only a caller running this loop in the **outer session**
      with its Agent-nesting level unspent may pass `dispatched`."
      `runningTarget` — a `{model}.{effort}` literal — "The target the caller's own main run is executing at,
      passed so the fix pass can detect and report a model divergence under `fixDispatch = inline`. Absent or
      unparseable → record the running model as **unknown** and emit the divergence line naming the evaluated
      model and `unknown`; never throw, never stop, never report the target as fully honored. It influences
      reporting only — never which findings are fixed, how they are fixed, the step (f) exit check, or any
      terminal state."
- [x] **Verify:** `rg -n "fixDispatch|runningTarget" skills/ptp-review-loop/SKILL.md` shows both rows and
      the word `inline` as the stated default.

## 2. `skills/ptp-review-loop/SKILL.md` — rewrite step (g) as (g1) + (g2)

- [x] Replace the body of **### (g) Fix pass** with a two-sub-step body that **keeps the heading letter
      `(g)`**, following the existing `(c1)`/`(c2)` sub-numbering precedent:
      - **(g1) Evaluate the fix target** — invoke `0049_01`'s fix-scoped `/ptp:effort` mode (cite it by the
        name recorded in task 0) with this pass's **frozen CONFIRMED in-scope finding set**, the loop `kind`,
        and the change artifacts; the result is `fixTarget`, a `{model}.{effort}`. State: evaluated **once per
        fix pass**, never once per run, because the finding set differs per iteration. State the fallback:
        unavailable / errored / unparseable → the literal `opus.high`, **noted** — never throw, never STOP,
        never skip the fix. Add the pointer that the evaluation rubric lives in `0049_01` and is not restated.
      - **(g2) Carry out the fix at `fixTarget`** — the per-kind bullets that are in the file today
        (`code` / `artifact` / `brainstorm` / `prd`) move here **verbatim**, unchanged in wording, under a
        one-line preamble saying the fix runs at `fixTarget` per the resolved `fixDispatch` mode.
- [x] **Verify:** `rg -n "^### \(g\)" skills/ptp-review-loop/SKILL.md` returns exactly one hit, and
      `rg -n "^### \(f\)|^### \(h\)" skills/ptp-review-loop/SKILL.md` still returns one hit each — the
      lettering is intact.
- [x] **Verify:** the four per-kind never-rules are still present — match the **actual** Markdown, which
      emphasizes the word: `rg -n '\*\*Never\*\* (invoke|regenerate|commit)' skills/ptp-review-loop/SKILL.md`.
      A plain `Never invoke` / `Never regenerate` pattern does **not** match the file and must not be used.
- [x] **Verify (moved-not-rewritten):** a presence grep cannot prove the bullets are unchanged, so prove it
      by diff — `git diff -U0 skills/ptp-review-loop/SKILL.md` must show the four per-kind bullets only as
      relocated lines whose text is identical on both sides of the move, with no edit to their wording.

## 3. `skills/ptp-review-loop/SKILL.md` — add the `## Fix dispatch` section

- [x] Add a new `## Fix dispatch` section immediately after `## Severity threshold`, containing:
      - The **mode table** from `design.md` §2 (two rows: `dispatched`, `inline` (**default**)) with the
        who-may-pass-it, behavior, and fidelity columns.
      - **`dispatched`:** step (g2) invokes `ptp-run-at-model` **once per fix pass** at `fixTarget` over the
        frozen CONFIRMED in-scope set, and relays its terminal result (`completed` / `refused` /
        `needs-human-action`) into the iteration record — a refusal never downgraded to success.
      - **`inline`:** step (g2) **never** invokes `ptp-run-at-model`, **never** spawns an Agent, **never**
        launches a Workflow. It fixes in the running context and **restates `fixTarget`'s effort directive
        verbatim** — the exact string from `ptp-run-at-model`'s effort-directive table for that effort token —
        at the head of the fix pass. Cross-reference that table; do not copy the four directive strings here.
      - **Why the default is `inline`:** it is the mode that cannot throw (`design.md` §2).
      - **Prohibitions survive dispatch:** a dispatched run's prompt carries them explicitly — never
        `/ptp:apply`, never regenerate via `/ptp:plan` / `/ptp:brainstorm` / `/ptp:prd`, never archive, never
        commit (`design.md` §6).
      - **Verification stays with the loop:** step (h) runs in the loop's context after (g) returns in both
        modes; the dispatched run never decides convergence, never reaches a terminal state, and never writes
        the review-convergence marker.
- [x] **Verify:** `rg -n "## Fix dispatch" skills/ptp-review-loop/SKILL.md` returns one hit and the section
      contains both mode names.
- [x] **Verify (the load-bearing one):** `rg -n "ptp-run-at-model" skills/ptp-review-loop/SKILL.md` — every
      hit must be inside a sentence gated on `dispatched`, or a cross-reference to the effort-directive table.
      **No unconditional invocation anywhere.**
      **Result:** seven hits, none an unconditional invocation — (1) the Nesting-caveat reference the
      mode resolves, (2) the mode table's **`dispatched`** row, (3) the `dispatched` prose bullet,
      (4) the `inline` bullet's *never invokes* prohibition, (5) the cross-reference to the
      *Effort as a prompt directive* table, (6) a descriptive statement that the nine callers already
      run inside one main run, and (7) step (g1)'s citation of the documented `effort.md` fallback
      wording.

## 4. `skills/ptp-review-loop/SKILL.md` — reporting

- [x] In step **(h)**, extend the `per_iteration_summary` append list with: the evaluated `fixTarget`,
      whether it was **defaulted** to `opus.high`, the resolved `fixDispatch` mode, and — under `inline` —
      whether the target was fully honored. An iteration that never reached (g) records **no** fix target
      rather than a fabricated one.
- [x] Add the **divergence rule**: under `fixDispatch = inline`, when `fixTarget`'s model ≠ `runningTarget`'s
      model, emit a mandatory line naming **both**, in that iteration's summary entry and in **both** terminal
      reports. The target is fully honored — no line — in exactly two cases: `inline` with matching models,
      and `dispatched` at `roles.main=claude`. Under `dispatched` at `roles.main=codex` record `fixTarget` as
      **advisory** (the shell-out takes `codex.model`/`codex.reasoningEffort`) and emit the line naming the
      evaluated model alongside `codex.model`, or `unknown` when that key is unset.
- [x] Add the same columns to the **per-iteration summary table** described in both terminal states (`DONE`
      and `ITERATION CAP REACHED`).
- [x] Add to `## Hard rules`: "**Never silently absorb a partially-honored fix target.** Under `fixDispatch =
      inline` the model half of `fixTarget` cannot be honored; the divergence is reported in the iteration
      summary and in both terminal reports. Emitting it is mandatory — omitting it is a violation of this
      rule, not an optimization." Also add: "**Never spawn from inside the loop under `fixDispatch = inline`**
      — a second Agent-nesting level throws."
- [x] **Verify:** `rg -n "fixTarget" skills/ptp-review-loop/SKILL.md` shows hits in step (g), the Fix
      dispatch section, step (h), both terminal states, and Hard rules. **Not** the Inputs table —
      `fixTarget` is evaluated per pass, not supplied by the caller; the only two new input rows are
      `fixDispatch` and `runningTarget` (task 1).

## 5. `commands/review-fix.md` — the proving ground

- [x] In **## Steps** step 1, after the freeze paragraph, add the outer-session evaluation: once the finding
      set is frozen, evaluate `fixTarget` per `0049_01`'s fix-scoped `/ptp:effort` mode over that frozen set
      plus the resolved change's artifacts; unavailable / errored / unparseable → `opus.high`, **noted**.
      State plainly that this is the frozen **pre-confirmation** set — confirmation is step 3, inside the
      dispatched run — so the evaluation may score findings that are later REJECTED, and that this does
      **not** license fixing an unconfirmed finding.
- [x] Rewrite step 2's heading and body: the target is the **evaluated `fixTarget`**, not the literal
      `opus.high`; `fixDispatch = dispatched`. Keep every **obligation** of step 2 intact — the frozen
      findings and resolved change id still go into the prompt, the subagent still never invents findings, and
      the terminal result is still relayed per `ptp-run-at-model`'s *Result relay* — but **do** reword the
      one model-specific sentence that names the old target: "That spawns one foreground `opus` subagent
      (high effort directive)" becomes target-neutral, e.g. "That spawns one foreground main run at
      `fixTarget`, carrying that target's effort directive." Preserving it verbatim would leave the command
      describing a run at a model it no longer necessarily uses.
- [x] Add one sentence stating that the dispatched run carries the hard rules explicitly (never `/ptp:apply`,
      never regenerate via `/ptp:plan` / `/ptp:brainstorm`, never archive, never commit).
- [x] In step **6** (Report), add the fix-target reporting this command owes: record the evaluated
      `fixTarget`, whether it was defaulted to `opus.high`, and whether it was fully honored — and under
      `roles.main = codex`, record it as **advisory** and emit the divergence line naming the evaluated model
      alongside the configured `codex.model` (or `unknown`). This command has no `per_iteration_summary`, so
      its per-finding report is the surface; the obligation itself lives in `ptp-review-loop` and is
      referenced, not restated.
- [x] **Verify:** `rg -n "advisory|fully honored" commands/review-fix.md` shows the reporting sentence in
      step 6, and `rg -n "per_iteration_summary" commands/review-fix.md` returns **no** hit (this command
      runs no loop).
- [x] **Do not touch** step 1's STOP-when-no-review precondition, steps 3–5, step 6's per-finding table and
      next-step recommendations (the fix-target reporting above is an **addition** to step 6, not a rewrite
      of it), step 7's marker stamping, or `## Hard rules`.
- [x] **Verify:** `rg -n "opus.high" commands/review-fix.md` shows it **only** as the documented fallback,
      never as the run's target.
- [x] **Verify:** `rg -n "iterations.*1|minSeverity.*low" commands/review-fix.md` shows step 7 unchanged.

## 6. The nine fixing loop callers — one referencing sentence each

- [x] In each of `commands/review-loop.md`, `commands/review-full.md`, `commands/review-plan-loop.md`,
      `commands/review-plan-full.md`, `commands/review-brainstorm-full.md`, `commands/review-prd-full.md`,
      `commands/codex-review-loop.md`, `commands/codex-review-plan-loop.md`,
      `commands/codex-review-prd-loop.md`:
      add **both** `fixDispatch = inline` and `runningTarget` to the list of values passed into
      `ptp-review-loop` (for the `-full` files, to **both** phases' lists). `runningTarget` is the target the
      command's own `ptp-run-at-model` main run is **actually** executing at, and is **direction-dependent —
      do not hardcode `opus.high`**: at `roles.main=claude` it is the command's own wrapped target (the
      literal `opus.high` for all nine today, or the resolved `model:<model>.<effort>` override should a
      command ever gain one), and at `roles.main=codex` it is derived from
      `codex.model`/`codex.reasoningEffort` — `unknown` when `codex.model` is unset. Write the row as
      `runningTarget = <this command's resolved main-run target per ptp-agent-roles>` rather than a literal.
      Passing it is what lets the divergence line name the real running model rather than `unknown`. Then add
      **one** sentence of the form: "The fix pass runs at a freshly evaluated
      fix target rather than at this command's review target; because this whole orchestration already runs
      inside one `ptp-run-at-model` main run, it passes `fixDispatch = inline` and never spawns a second run.
      The evaluation rule, the dispatch modes, the fallback, and the reporting obligation live in
      `ptp-review-loop` — this command does not restate them."
- [x] Add one line to each file's `## Hard rules`: "Do **not** spawn a second `ptp-run-at-model` run for the
      fix pass — this command's orchestration already occupies the one Agent-nesting level."
- [x] **Verify:** `rg -c "fixDispatch = inline" commands/review-loop.md commands/review-full.md
      commands/review-plan-loop.md commands/review-plan-full.md commands/review-brainstorm-full.md
      commands/review-prd-full.md commands/codex-review-loop.md commands/codex-review-plan-loop.md
      commands/codex-review-prd-loop.md` — the four `-full` files show **3** (one per phase's values list,
      plus the one referencing sentence), and the five `-loop` files show **2** (one values list plus the
      sentence). The referencing sentence itself contains the literal token, so the count is one **more**
      than the number of values lists in each file.
- [x] **Verify:** `rg -c "runningTarget" ` over the same nine files — the four `-full` files show **2**
      (one per phase's values list), the five `-loop` files show **1**. The referencing sentence does not
      mention `runningTarget`, so this count equals the number of values lists exactly.
- [x] **Verify (no fabricated running model):** `rg -n "runningTarget = opus.high" commands/` returns
      **no hit** — the value is resolved per direction, never written as a literal.
- [x] **Verify:** none of the nine restates the evaluation rule — run
      `rg -n "unparseable|per fix pass|effort directive"` over **exactly these nine files**
      (`commands/review-loop.md commands/review-full.md commands/review-plan-loop.md
      commands/review-plan-full.md commands/review-brainstorm-full.md commands/review-prd-full.md
      commands/codex-review-loop.md commands/codex-review-plan-loop.md commands/codex-review-prd-loop.md`)
      and expect no hit. Do **not** widen this to a `commands/review-*.md` glob: that glob also matches
      `commands/review-fix.md`, which task 5 deliberately requires to carry the word `unparseable`.
      **Result:** the literal `rg` over whole files cannot pass as written — all nine already
      contained `effort directive` **before** this change, in each file's pre-existing sentence
      describing its own `opus` review spawn (e.g. "one foreground `opus` subagent (high effort
      directive)"), which task 9 requires to stay untouched. The check was therefore run over this
      change's **added** lines only (`git diff -U0 <the nine> | rg '^\+' | rg
      'unparseable|per fix pass|effort directive'`), and returns no hit — nothing added restates the
      evaluation rule.

## 7. The five read-only reviewers — record the no-op

- [x] In `commands/review.md`, `commands/review-plan.md`, `commands/codex-review.md`,
      `commands/codex-review-plan.md`, and `commands/codex-review-uncommitted.md`, add **one** sentence in
      the section describing
      what the command does: "This command never fixes, so the fix-target contract in `ptp-review-loop` is a
      **no-op** here: no fix pass is dispatched and this command's `opus.high` review target is unchanged."
- [x] Change nothing else in any of the five files.
- [x] **Verify:** `rg -n "no-op" commands/review.md commands/review-plan.md commands/codex-review.md
      commands/codex-review-plan.md commands/codex-review-uncommitted.md` returns one hit each, and
      `git diff --stat` over the same five shows a small addition only.

## 8. `skills/ptp-run-at-model/SKILL.md` — the Nesting caveat resolution

- [x] In `## Nesting caveat`, after the existing deploy-trio paragraph, add the review-fix instance: name the
      review family's re-targeted fix pass as a worked instance; state that **evaluation happens where the
      frozen finding set lives, dispatch happens only where an Agent-nesting level is unspent**, and that
      those need not be the same party; note that the resolution takes **both** escapes the caveat already
      offers; and state that the choice is an explicit caller-supplied input **defaulting to the inline,
      non-spawning direction**, so an omission can never cause a throwing second spawn.
- [x] Add the reference line: the input's name, domain, evaluation rule, fallback, and reporting obligation
      live in `ptp-review-loop` — do not restate them here.
- [x] State that the one-level Agent-nesting rule is **not** relaxed: the resolution places the dispatch, it
      does not exceed the budget.
- [x] In the section documenting the review family's `opus.high` target, add the **fix-work carve-out**: the
      `opus.high` literal governs the **review** work; `/ptp:review-fix`'s confirm-and-fix run takes the
      evaluated fix target instead.
- [x] **Verify:** `rg -n -A 20 "## Nesting caveat" skills/ptp-run-at-model/SKILL.md` shows the new paragraph
      and the reference line, and `rg -n "nesting is one level only" skills/ptp-run-at-model/SKILL.md` still
      returns its original hit — the rule is intact.

## 9. Consistency sweep

- [x] `rg -n "fixTarget|fixDispatch" skills/ commands/` — confirm the contract text appears **only** in
      `skills/ptp-review-loop/SKILL.md`, and that every other file carries a reference or a bare value, never
      a restatement.
- [x] Confirm no file outside this change's surface was edited: `git status --short` lists only
      `skills/ptp-review-loop/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`, and the fifteen command files
      (the nine `commands/review*.md` plus `commands/codex-review.md`, `commands/codex-review-loop.md`,
      `commands/codex-review-plan.md`, `commands/codex-review-plan-loop.md`,
      `commands/codex-review-prd-loop.md`, `commands/codex-review-uncommitted.md`), plus this change folder.
      **Result:** `git status --short` lists `skills/ptp-review-loop/SKILL.md`,
      `skills/ptp-run-at-model/SKILL.md` and the fifteen command files, plus `commands/effort.md` and
      `commands/plan.md` — the latter two being `0049_01_fix-effort-evaluation`'s own still-uncommitted
      work, untouched by this change. The change folder itself is not listed because `openspec/` is
      gitignored in this repo.
- [x] Confirm **no `.js` file** was touched: `git status --short -- '*.js'` is empty.
- [x] Confirm the review pass target is untouched: `rg -n "target \`opus.high\`|with target .opus.high"
      commands/review-loop.md commands/review-full.md commands/review-plan-loop.md
      commands/review-plan-full.md commands/codex-review-loop.md commands/codex-review-plan-loop.md
      commands/codex-review-prd-loop.md` still shows each command wrapping its review work at `opus.high`.

## 10. Final verification

- [x] `npx -y openspec validate 0049_02_review-fix-dispatch-target --strict` passes.
- [x] Re-read `design.md` §8 (*What must not change*) and confirm each item: the review pass target, the
      `(a)`–`(i)` lettering, convergence semantics, the marker schema/location/protocol/`deferMarker`
      contract, the machine `terminalState` enum, and every `.js` file.
- [x] Re-read `design.md` §9 (*Forbidden moves*) and confirm none was made — in particular that no
      unconditional `ptp-run-at-model` invocation exists inside step (g), and that `fixDispatch`'s stated
      default is `inline`.
- [x] Report the diff summary. **Do not commit.**

## Verification

Every task above carries its own `rg` assertion; this section names the cross-cutting checks that must hold
at the end, mapped back to `proposal.md > Success criteria`:

1. **Criterion 1** — task 5's two verifications: `opus.high` appears in `commands/review-fix.md` only as the
   documented fallback.
2. **Criterion 2** — task 3's load-bearing verification (no unconditional `ptp-run-at-model` in the loop),
   task 1 (`inline` is the stated default), task 6 (all nine loop callers declare `inline`).
3. **Criterion 3** — task 4: the divergence rule appears in step (h), both terminal reports, and Hard rules.
4. **Criterion 4** — task 9's last check: every command still wraps its review work at `opus.high`.
5. **Criterion 5** — task 7: each of the five read-only reviewers carries the no-op sentence and nothing
   else changed.
6. **Criterion 6** — task 10's `openspec validate --strict`.
