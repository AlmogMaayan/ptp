## Decision

Emit one **skill-set directive line** — stating the resolved `tdd-plugin` value (the operator's
explicit choice) and forbidding the other skill set — into all **four** main-run prompt surfaces, so
the directive text the later call-site branches (`0073_04`) key on is actually carried into every
spawn. The directive has two variants (`tdd-plugin=ptp` names the seven `ptp-*` skills and forbids
`superpowers:*`; `tdd-plugin=superpowers` names Superpowers, forbids the seven `ptp-*`, and pins
output-to-ptp-target / no-commit / no-approval-gate). Wording is the brainstorm §6 draft, adopted
verbatim (see `design.md`).

**Verified insertion points (current line numbers):**

- **(i) `main=claude`** — new part **(h)** in `skills/ptp-run-at-model/SKILL.md` step 5's prompt-part
  list, inserted after part (g) (ends `:234`) and before "The spawn is foreground" (`:236`).
- **(ii) `main=codex`** — new `$WORK_PROMPT` bullet in `skills/ptp-run-at-model/SKILL.md` after the
  workspace-root bullet (`:595-596`), carrying the same directive verbatim.
- **(iii) `workflows/ptp-full-apply.js`** — one line in the `applyPrompt` array after the effort line
  (`:269`), and one in `reviewPromptLines()` after its effort line (`:106`, before the escalated
  conditional `:107`), so both the first review spawn (`:303-307`) and the escalated re-spawn (`:342-346`)
  carry it. Fed by a new module-level `tddPlugin` const parsed beside `fast`/`telemetry`/`workspaceRoot`
  (`:213-236`) and a `tddPluginDirective(tddPlugin)` helper beside `effortDirective`/`fastNote`
  (`:12-28`). The two launchers resolve `tdd-plugin` (layered, forgiving, default `ptp`) once and pass
  `tddPlugin`: `skills/ptp-full-apply/SKILL.md` (launch `:36-37`) and `skills/ptp-full/SKILL.md`
  (Phase-B launch `:186`).
- **(iv)** `agents/ptp-apply.md` / `agents/ptp-review.md` are **not edited** here — they cannot read
  config; their restored `0073_04` branches key on the directive text (i)/(ii)/(iii) place into the
  spawn prompts they receive. Covered transitively.

**`tddPlugin` arg — strict-identity parse.** `const tddPlugin = (parsedArgs && parsedArgs.tddPlugin)
=== 'superpowers' ? 'superpowers' : 'ptp'`. Only the literal string `superpowers` selects that branch;
absent, `null`, non-string, or any other value → `ptp`. This mirrors the existing strict-boolean
identity `fast`/`telemetry` already use (`ptp-full-apply.js:213,218`).

**Why this slice is RED.** The directive text is emitted, but nothing yet reads or branches on it —
that is `0073_04` (restore the 36 `superpowers:*` call sites, keyed on this line). Emitting a
directive no site consumes builds/completes nothing observable on its own, so per the compact contract
`proposal.md` declares `Build state: RED — inert until 0073_04`. This is a deliberate small-slice cut,
not a defect.

**Accepted, intentional deviation: the byte-identical-default-prompt property breaks by one line.**
`fast`/`telemetry` are appended conditionally precisely to keep the default (`tdd-plugin=ptp`, no fast,
no telemetry) prompts byte-identical to their pre-change form. The directive is emitted
**unconditionally in both modes** — the default `ptp` prompt gains one line. The original request
explicitly acknowledges and accepts this (brainstorm §6 emission-on-every-run; assumption `:98`
"intentionally breaking the byte-identical-default-prompt property … for this one line only"). So the
directive is a plain array element, never a `...(cond ? [line] : [])` guard.

## Alternatives

- Emit the directive **only** under `tdd-plugin=superpowers` (preserving byte-identical default
  prompts) — rejected: the `ptp` directive is what tells a spawned agent to ignore Superpowers'
  SessionStart-hook / skill-listing nudges even on a default run where Superpowers is installed
  (brainstorm §6). The coexistence guarantee is symmetric; a one-sided directive leaves the default
  path exposed.
- Resolve `tdd-plugin` inside the workflow script — rejected: `workflows/ptp-full-apply.js` has no
  config/file access (`:114-123`), so the launcher resolves it and passes `tddPlugin`, exactly as it
  already owns the `telemetry` gate.

## Assumptions

- **The directive-carrying obligation is owned by `superpowers-migration` (policy), rewritten in
  `0073_07`.** This slice owns the **emission mechanism** only. Following `0073_02`'s precedent
  (mechanism → `run-at-model` spec; policy → `superpowers-migration`), this slice adds two narrow
  ADDED mechanism requirements — one to `run-at-model` (sites i, ii) and one to
  `full-apply-review-target` (site iii + the `tddPlugin` arg) — which `0073_07`'s policy rewrite
  references rather than redefines. No delta to `superpowers-migration` here.
- `tdd-plugin` was registered and made resolvable by `0073_01` (`config` spec; `ptp-run-at-model`
  step 4). This slice consumes that value in the prompt surfaces.
- The reviewer phase identity and the read-only Codex reviewer prompt are untouched (brainstorm `:100`).
- **Bystander, out of scope:** the `/ptp:full`/`/ptp:full-apply` path does not run `0073_02`'s
  presence hard-stop (that lives in `ptp-run-at-model` step 4, which this path bypasses); flagged, not
  fixed here.
