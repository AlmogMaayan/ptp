# 0040_04_standalone-review-verdict-threshold

## Why

The read-only, one-shot ptp reviewers and the archive gates all hardcode a **Critical/High** cutoff
when deciding whether to block. Once `review.minSeverity` exists, that hardcoded cutoff makes the
gates disagree with the iterative loops: a loop could converge having deliberately left a High
unfixed, and the archive gate would still refuse to archive over that same High.

## What Changes

- Thread the layered config key `review.minSeverity` (`low` | `medium` | `high` | `critical`,
  default `low`) into every **standalone, one-shot** reviewer's verdict computation.
- Define the **actionable set** — findings whose severity is `>=` the resolved threshold on the
  order `low < medium < high < critical` — and qualify each existing verdict test with it:
  `FAIL` = any actionable Critical; `WARN` = any actionable High; `NEEDS FIXES` /
  `FIX BEFORE COMMIT` = any actionable Critical or High.
- Keep **reporting** below-threshold findings under their own severity, explicitly labelled as
  reported-but-non-blocking — the threshold changes what *blocks*, never what is *seen*.
- Make each reviewer state the **resolved threshold** in its report, so a softened verdict is never
  silent.
- Make the Critical/High archive gates in `commands/archive.md` and
  `skills/ptp-archive-and-deploy/SKILL.md` consult the resolved threshold instead of the hardcoded
  cutoff, so the archive gate agrees with what the loops actually fix.
- Update the **one summary mirror** of that gate — the umbrella `skills/ptp/SKILL.md`, whose *Hard
  rules* restate "Never archive a change with unchecked tasks or unresolved Critical/High review
  findings" verbatim and whose flow table restates the `/ptp:review-plan` and `/ptp:review`
  Critical/High verdict semantics. This is a one-line reference edit per site, **not** the full
  threshold paragraph, so the umbrella skill cannot contradict the gate it summarizes.
- Non-breaking: at the default `review.minSeverity = low`, `>= low` admits every severity, so every
  qualified test is identical to today's and all ten verdict/gate surfaces behave byte-identically.

## Context

Part of splitting "add a lowest-severity-to-fix config setting for plan and code reviews" into
slices `0040_01_review-min-severity-config`, `0040_02_review-loop-severity-threshold`,
`0040_03_full-apply-review-agent-severity`, `0040_04_standalone-review-verdict-threshold`. This
slice depends on `0040_01_review-min-severity-config`.

ptp today has two distinct review shapes. The **iterative** shape (`skills/ptp-review-loop/SKILL.md`
and the four `-loop` commands) fixes findings until convergence — that is `0040_02`'s territory. The
**one-shot, read-only** shape reviews once, classifies findings Critical/High/Medium/Low, and emits
a severity-derived verdict that gates the next step. That second shape is this slice's surface area:
`commands/review.md` (step 6's "Critical or High → do not archive"), `commands/review-plan.md`
(step 5's `PASS`/`WARN`/`FAIL`), `skills/ptp-review-brainstorm/SKILL.md` and
`skills/ptp-review-prd/SKILL.md` (their *Verdict* sections), and the four Codex one-shots
`commands/codex-review.md` (`READY TO ARCHIVE` / `NEEDS FIXES`), `commands/codex-review-plan.md` and
`commands/codex-review-prd.md` (`VERDICT: PASS|WARN|FAIL`), and
`commands/codex-review-uncommitted.md` (`SAFE TO COMMIT` / `FIX BEFORE COMMIT`).

Downstream of those verdicts sit two **gates** that restate the same hardcoded cutoff as a refusal:
`commands/archive.md` step 4's review-clean confirmation plus its "Never archive a change with …
unresolved Critical/High review findings" hard rule, and the same confirmation and hard rule mirrored
in `skills/ptp-archive-and-deploy/SKILL.md` (Phase A step 1 and *Hard rules*). The gap: all ten
surfaces name Critical/High literally, so a configured threshold would be honored by the loops and
ignored here — the inconsistency this slice closes.

One further file carries no gate of its own but **mirrors** these in summary form: the umbrella
`skills/ptp/SKILL.md` restates the archive hard rule verbatim in its *Hard rules* and restates the
`/ptp:review-plan` and `/ptp:review` Critical/High verdict semantics in its per-command flow table.
Leaving it alone would ship an umbrella skill whose hard rule contradicts the gate it describes, so
it is in scope as an **eleventh file** receiving one-line reference edits only. Throughout this
change "the ten surfaces" means the ten verdict/gate surfaces above; the mirror is counted
separately.

This slice assumes `review.minSeverity` resolves via the same layered-config pattern `0040_01`
defines for it, mirroring the `review.maxIterations` reader in `skills/ptp-review-loop/SKILL.md`
(*Resolution*): default `low`, global `~/.claude/ptp/config.json`, then project
`<repo>/.claude/ptp/config.json` overriding, with a never-crash / never-STOP posture on a missing
file, missing key, unparseable JSON, or unrecognized value. This slice **references** that
resolution: each edited surface carries a one-sentence summary pointer (key, default, layer order,
falls-back-never-STOPs) so it reads standalone, but none of them reproduces `0040_01`'s reader
algorithm or pseudocode. `0040_01` stays the sole authority, and where a pointer and `0040_01` ever
disagree, `0040_01` governs — see `design.md` §3.

## Goals

- A user who sets `review.minSeverity = critical` gets `PASS` (not `WARN`) from
  `/ptp:review-plan`, `/ptp:review-brainstorm`, `/ptp:review-prd`, `/ptp:codex-review-plan`, and
  `/ptp:codex-review-prd` on a change whose worst finding is a High.
- The same user is told the change is ready to archive by `/ptp:review` (whose outcome is prose, not
  a verdict token), gets `READY TO ARCHIVE` from `/ptp:codex-review`, `SAFE TO COMMIT` from
  `/ptp:codex-review-uncommitted`, and an archive gate from `/ptp:archive` and
  `/ptp:archive-and-deploy` that does not refuse over that same unresolved High.
- Below-threshold findings are still listed under their own severity in every report, marked as
  reported-but-non-blocking.
- Every one of the ten surfaces states the resolved threshold where the user sees its outcome — in
  the report for the eight reviewers, in the interactive confirmation prompt for the two archive
  gates — so a softened verdict is attributable rather than mysterious.
- With no `review.minSeverity` configured, all ten surfaces produce exactly today's verdicts.
- A malformed or unrecognized `review.minSeverity` value never crashes or STOPs a reviewer; it
  falls back per the resolution contract and the reviewer proceeds.

## Non-goals

- Does **not** touch `skills/ptp-review-loop/SKILL.md`, `commands/review-loop.md`,
  `commands/codex-review-loop.md`, `commands/review-plan-loop.md`,
  `commands/codex-review-plan-loop.md`, `commands/codex-review-prd-loop.md`, or any `-full`
  orchestrator wording — that is `0040_02`.
- Does **not** touch `agents/ptp-review.md` or `workflows/ptp-full-apply.js` — that is `0040_03`.
- Does **not** add `review.minSeverity` to `commands/config.md`'s parameter registry or to
  `skills/ptp-config/SKILL.md` — that is `0040_01`.
- Does **not** define the layered-config reader for `review.minSeverity`, nor its validation rules —
  consumed from `0040_01`, not redefined.
- Does **not** change the Critical/High/Medium/Low **classification rubrics** themselves. What each
  finding *is* stays the same; only what *blocks* becomes configurable.
- Does **not** add a per-invocation CLI flag or argument override for the threshold.
- Does **not** make the advisory reviewers enforcing, nor the enforcing gates advisory.

## Alternatives considered

1. **Threshold raises the blocking bar only (chosen).** Findings below the threshold are still
   classified and reported but cannot change the verdict; findings at or above it keep their
   existing verdict tier. *Risk:* low. *Effort:* low-moderate (ten similarly-shaped prose edits
   plus one reference-level mirror).
   *Reversibility:* trivial. *Blast radius:* instruction prose only. **Why it won:** it is a strict
   no-op at the default `low`, so no existing user's verdicts move, while `critical` still has a
   real effect. Its honest cost — that `low`, `medium`, and `high` are indistinguishable for these
   particular gates, since they never counted Medium/Low toward a verdict anyway — is documented
   explicitly rather than papered over.

2. **The threshold *is* the blocking bar in both directions** — any finding at or above the
   threshold produces `WARN`/`FAIL`, so `medium` would make a Medium finding warn. *Risk:* high —
   at the default `low` every Low nit would produce a `WARN`, so **every** review would warn.
   *Effort:* the same. *Reversibility:* trivial, but only after the damage of a changed default.
   **Why it lost:** it breaks backwards compatibility on an opt-in knob, which contradicts the
   epic's premise that the default preserves today's behavior.

3. **A new shared verdict-computation skill** that all ten surfaces delegate to, in the
   single-source-of-truth style of `ptp-codex-mode`. *Risk:* moderate — the four sibling slices are
   planned concurrently, so minting a shared skill here could collide with `0040_01`'s ownership of
   the threshold contract. *Effort:* higher. *Reversibility:* poor once other slices reference it.
   **Why it lost:** the verdict *vocabularies* differ per surface (`PASS/WARN/FAIL` vs
   `READY TO ARCHIVE` vs `SAFE TO COMMIT`), so the skill would still need a per-surface mapping
   table — moving the duplication rather than removing it — and the repo's own precedent for
   `review.maxIterations` is one owner plus one-line references at consumers
   (`commands/codex-review-loop.md:54`, `agents/ptp-review.md:109`). Re-openable if drift appears.

## Design

**Severity order.** `low < medium < high < critical`, over the existing Critical/High/Medium/Low
classification vocabulary shared by all these reviewers.

**Actionable set.** Given a resolved threshold `T`, a finding is **actionable** iff its severity is
`>= T`. Below-threshold findings remain in the report under their own severity heading, tagged as
below the configured threshold and therefore non-blocking.

**Generalized verdict rule**, applied per surface by qualifying its existing severity tests:

| Surface | Today | After |
|---|---|---|
| `review-plan`, `review-brainstorm`, `review-prd`, `codex-review-plan`, `codex-review-prd` | FAIL = any Critical; WARN = any High; PASS otherwise | FAIL = any **actionable** Critical; WARN = any **actionable** High; PASS otherwise |
| `review` (code, prose outcome) | Critical or High → "address them, do not archive" | any **actionable** Critical or High → same; otherwise "ready to archive" |
| `codex-review` | `NEEDS FIXES` = any Critical/High | `NEEDS FIXES` = any **actionable** Critical/High |
| `codex-review-uncommitted` | `FIX BEFORE COMMIT` = any Critical/High | `FIX BEFORE COMMIT` = any **actionable** Critical/High |
| `archive` / `archive-and-deploy` gate | refuse on unresolved Critical/High | refuse on unresolved **actionable** Critical/High |

At `T = low`, `T = medium`, and `T = high` the qualifier admits both Critical and High, so the rule
reduces **exactly** to today's. Only `T = critical` changes anything: High becomes reported-only.
That collapse is stated in the prose at each site so nobody later "fixes" it by making `medium`
count Mediums toward a verdict.

**Resolution point.** Each surface resolves the threshold **once**, at the start of its single pass,
per `0040_01`'s layered reader, and holds it for that pass — mirroring `ptp-review-loop`'s
"resolve `MAX_ITERATIONS` once at loop start, no mid-loop re-read" posture.

**Where resolution runs relative to the `ptp-run-at-model` spawn.** Every one of these reviewers
already runs its work inside a foreground subagent spawned by `ptp-run-at-model`. Threshold
resolution is a plain config read, is **never** an abort-guaranteeing precondition (an unreadable or
invalid value falls back rather than STOPping), and so belongs **inside** the spawned work alongside
the rest of the review — it is not promoted to the outer session. That covers the **eight** reviewer
surfaces. The exceptions are the **two** archive gates, whose review-clean confirmation is already an
outer-session interactive step: `commands/archive.md` step 4 and `skills/ptp-archive-and-deploy/SKILL.md`
Phase A step 1 (which runs in the outer session by construction and adds no nesting level). At both,
the threshold is resolved in the outer session because it must be shown to the user in the
confirmation prompt.

**Codex one-shots resolve caller-side.** `commands/codex-review*.md` run Codex closed-book
(`codex exec -s read-only`, prompt over stdin, no `npx`/network). The Claude-side caller therefore
resolves the threshold and **inlines it as a literal** into the prompt — "Severity threshold: `high`.
Findings below this severity MUST still be listed but MUST NOT affect the verdict line." — exactly
as those commands already inline the diff and the validate result. Codex is never asked to read
`config.json`.

**Non-silent softening.** Each report gains a line naming the resolved threshold and the layer it
came from (default / global / project). When the threshold actually demoted at least one finding
out of the blocking set, the report says so explicitly next to the verdict. This mirrors
`ptp-codex-mode`'s non-silent-skip rule: a gate that softened must say it softened.

**Files touched** (all instruction prose; no executable code) — ten verdict/gate surfaces:
`commands/review.md`, `commands/review-plan.md`, `skills/ptp-review-brainstorm/SKILL.md`,
`skills/ptp-review-prd/SKILL.md`, `commands/codex-review.md`, `commands/codex-review-plan.md`,
`commands/codex-review-prd.md`, `commands/codex-review-uncommitted.md`, `commands/archive.md`,
`skills/ptp-archive-and-deploy/SKILL.md` — plus one summary mirror receiving one-line reference
edits only: `skills/ptp/SKILL.md`. Eleven files total.

## Risks & edge cases

- **Slice-ordering risk (highest).** `0040_01` is planned concurrently and may not be applied first.
  Mitigation: this slice only *references* the resolution contract by key name and documented
  default; if `0040_01` has not landed, no config file carries the key, every read falls back to
  `low`, and every surface behaves exactly as today. The dependency is therefore soft at runtime and
  documented in `## Context`.
- **Contract drift.** If `0040_01` names the key or its values differently, this slice's references
  become dangling prose. Mitigation: the assumed key name, value set, default, and resolution
  ordering are all stated explicitly here and in `design.md` so a mismatch is a one-line correction
  at apply time rather than a redesign.
- **Silently weakened archive gate (unhappy path).** A user setting `critical` and forgetting could
  archive a change carrying an unresolved High. Mitigation: the archive gate's confirmation prompt
  names the resolved threshold and, when it is not the default, says which severities it is no
  longer blocking on — the user confirms with that in view.
- **Invalid config value.** A typo such as `"Medium"`, `"med"`, `7`, or `true`. Handled by
  `0040_01`'s reader posture (ignore the layer, keep the prior valid value, never throw, never
  STOP); this slice adds a scenario asserting the reviewer still produces a verdict.
- **Empty finding set / boundary.** Zero findings → `PASS` at every threshold, unchanged. All
  findings below threshold → `PASS` with every finding still listed; the report must not read as
  "no findings".
- **Concurrent multi-change and empty-argument runs.** `review-plan`, `review-brainstorm`, and
  `review-prd` review many changes in one pass. The threshold is resolved **once** for the pass and
  applied uniformly, so the summary table cannot mix thresholds across rows.
- **Codex ignoring the inlined threshold.** Codex is an external model and may emit a verdict line
  inconsistent with the stated threshold. Mitigation: the Claude-side caller already relays *and
  re-summarizes* Codex's output; the caller's own summary applies the threshold rule and flags a
  disagreement rather than silently trusting the Codex verdict line.
- **Nothing to say for `-full` orchestrators.** Those compose loops and are `0040_02`'s; a reader of
  this change should not expect their wording to move.
- **Knowingly-stale README line (accepted).** `README.md:559` describes `/ptp:archive` as enforcing
  "no unresolved Critical/High findings". That sentence becomes approximate at a non-default
  threshold. It is deliberately **not** edited here: `0040_01` is concurrently editing `README.md`
  for the config-parameter registry, and a second concurrent edit to the same file is the higher
  risk. The line is named explicitly so the staleness is recorded rather than missed; correcting it
  belongs with `0040_01`'s README pass or a follow-up. This is the one accepted documentation gap —
  `skills/ptp/SKILL.md`, which is *not* contended by any sibling slice, is fixed here instead.

## Impact

- **Affected spec capabilities:**
  - **New** `openspec/specs/review-severity/` — the standalone-reviewer threshold contract **and**
    the `/ptp:archive` review-clean gate requirement. There is no `archive` capability in
    `openspec/specs/`, so the `commands/archive.md` gate has no existing owner; it is placed here
    with the threshold contract it consumes rather than in `archive-and-deploy`, which owns only
    `/ptp:archive-and-deploy`
    (`openspec/changes/0040_04_standalone-review-verdict-threshold/specs/review-severity/spec.md`).
  - **Extended** `openspec/specs/archive-and-deploy/` — one added requirement, scoped to
    `skills/ptp-archive-and-deploy/SKILL.md` Phase A's review-clean confirmation only
    (`openspec/changes/0040_04_standalone-review-verdict-threshold/specs/archive-and-deploy/spec.md`).
  - Untouched but adjacent: `openspec/specs/review-brainstorm/`, `openspec/specs/review-prd/`,
    `openspec/specs/review-loop/`, `openspec/specs/config/`.
- **Backwards compatibility:** fully backwards compatible. Absent config, every surface behaves as
  today; no existing verdict changes.
- **Docs:** no README change here — the config parameter's documentation belongs to `0040_01`'s
  registry work. This slice's documentation lives in the command/skill prose it edits.
- **Telemetry / migration:** none. No ledger fields, no stored state, no migration.

## Success criteria

- With no ptp config present, each of the ten surfaces' verdict prose, read end to end, yields
  today's verdict for the same finding set (Critical→FAIL, High→WARN, Medium/Low→PASS, and the
  corresponding Codex/archive equivalents).
- With `review.minSeverity = "critical"` set in the project config, a change whose worst finding is
  a High yields `PASS` from the five `PASS/WARN/FAIL` surfaces, a "ready to archive" outcome from
  `/ptp:review` (its prose surface — the eighth reviewer), `READY TO ARCHIVE` from
  `/ptp:codex-review`, `SAFE TO COMMIT` from `/ptp:codex-review-uncommitted`, and a
  non-refusing archive gate — while the High still appears in the findings list.
- Every one of the ten verdict/gate files names `review.minSeverity` and states the
  `low < medium < high < critical` order. The **eight reviewer** surfaces additionally state that
  below-threshold findings are still classified, still listed, and marked non-blocking, and require
  the resolved threshold **and its source layer** (default / global / project) **in the report**.
  The **two archive gates** classify and list nothing of
  their own — they consult findings a prior review produced — so for them the corresponding
  requirement is that the resolved threshold appears **in the interactive confirmation prompt**,
  naming the severities it is no longer blocking on when it is not the default.
- `skills/ptp/SKILL.md` no longer states a hardcoded Critical/High archive cutoff or verdict rule
  that contradicts the ten edited surfaces.
- The four Codex commands instruct the **caller** to resolve and inline the threshold, and nowhere
  instruct Codex to read `config.json` or run a config-reading command.
- No **plugin file** outside the eleven listed in `## Design` is modified. This change's own folder
  `openspec/changes/0040_04_standalone-review-verdict-threshold/` (its artifacts and spec deltas,
  per tasks 7.1–7.2) is of course written and is not counted against this criterion — matching the
  diff-scoped check in task 6.1. In particular the following stay untouched:
  `skills/ptp-review-loop/SKILL.md`, the `-loop` commands, the `-full` orchestrators,
  `agents/ptp-review.md`, `workflows/ptp-full-apply.js`, and `commands/config.md` are untouched.
- `npx -y openspec validate 0040_04_standalone-review-verdict-threshold --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0040_04_standalone-review-verdict-threshold\brainstorm.md`
- Resolution pattern referenced: `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` (*Resolution*, the `review.maxIterations` layered reader)
- Non-silent-gate precedent: `E:\git\AlmogMaayan\ptp\skills\ptp-codex-mode\SKILL.md`
