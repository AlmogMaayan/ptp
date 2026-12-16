# Design — 0040_04_standalone-review-verdict-threshold

`proposal.md > Design` is the summary. This is the drill-down: the exact edit shape per file, the
wording contract that keeps ten copies from drifting, and the ordering constraints.

---

## 1. The contract this slice consumes (from 0040_01)

| Item | Assumed value | Source |
|---|---|---|
| Key | `review.minSeverity` | `0040_01_review-min-severity-config` |
| Values | `low` \| `medium` \| `high` \| `critical` | idem |
| Default | `low` | idem |
| Layers | default → `~/.claude/ptp/config.json` (global) → `<repo>/.claude/ptp/config.json` (project, overrides) | mirrors `skills/ptp-review-loop/SKILL.md` *Resolution* |
| Reader posture | missing file / missing key / unparseable JSON / unrecognized value ⇒ ignore that layer, keep the prior valid value, never throw, never STOP | idem |

This slice **references** the above. It does not restate the reader pseudocode, does not add
validation rules, and does not touch `commands/config.md` or `skills/ptp-config/SKILL.md`.

If `0040_01` lands with a different key name or value set, the correction here is textual and
localized: in each edited file the key name is **explained** in exactly one place — the shared
threshold paragraph (§3) — and any further mentions (the archive confirmation and hard-rule
rewordings in §4.9/§4.10, and the reference-level rows in §4.11) are short pointers back to it, not
independent definitions. A key rename is therefore a mechanical find-and-replace, with no second
place where the contract is restated.

---

## 2. Severity algebra

```
order:      low  <  medium  <  high  <  critical
threshold:  T ∈ order,                       default low
actionable(f) :=  severity(f) >= T
```

Derived verdict predicates, stated once here and instantiated per surface in §4:

```
blocking_critical := ∃ f. severity(f) = Critical ∧ actionable(f)
blocking_high     := ∃ f. severity(f) = High     ∧ actionable(f)

FAIL              := blocking_critical
WARN              := blocking_high ∧ ¬blocking_critical
PASS              := ¬blocking_critical ∧ ¬blocking_high
needs_fixes       := blocking_critical ∨ blocking_high
```

**Reduction table** — what each threshold actually does at these surfaces:

| `T` | Critical actionable? | High actionable? | Net effect vs today |
|---|---|---|---|
| `low` (default) | yes | yes | **identical to today** |
| `medium` | yes | yes | identical to today |
| `high` | yes | yes | identical to today |
| `critical` | yes | **no** | High demoted: `WARN` → `PASS`, `NEEDS FIXES` → `READY TO ARCHIVE`, gate stops refusing |

Medium and Low never entered these verdict computations, so raising `T` past them changes nothing —
this is a property of the *pre-existing* verdict rule, not of the threshold. Every edited file must
say this in one sentence so a future maintainer does not "repair" the apparent no-op by making
Mediums count toward a `WARN` (that is Option B, rejected in `brainstorm.md` because it breaks the
default).

The wider `low`/`medium` range is not wasted: it is meaningful in `0040_02`'s iterative loops, where
"which findings do we bother fixing" genuinely spans all four severities. `review.minSeverity` is one
key with one meaning — *the lowest severity worth acting on* — projected onto each consumer's own
notion of "acting": **fixing** in a loop, **blocking** in a one-shot verdict or gate.

---

## 3. The shared threshold paragraph (the anti-drift device)

Each of the **ten verdict/gate files** receives the same short block, adapted only in its verdict
vocabulary. Keeping the wording near-identical is what makes drift visible in a diff.
(`skills/ptp/SKILL.md` is the one edited file that does **not** receive it — see §4.11: it computes
no verdict and gets reference-level wording only.)

> **Severity threshold.** Resolve `review.minSeverity` from layered ptp config **once**, at the start
> of this pass, and hold it for the pass — global `~/.claude/ptp/config.json`, then project
> `<repo>/.claude/ptp/config.json` overriding, default `low`; a missing file, missing key,
> unparseable JSON, or unrecognized value falls back rather than erroring, and **never** STOPs the
> review. Severity order is `low < medium < high < critical`. A finding is **actionable** when its
> severity is **at or above** the resolved threshold. Findings **below** the threshold are still
> classified and still listed under their own severity, marked *(below the configured
> `review.minSeverity` — reported, non-blocking)*; they SHALL NOT by themselves produce a
> `<non-passing verdict token>`. Because this <verdict|gate> never counted Medium or Low toward its
> outcome, `low`, `medium`, and `high` behave identically here; only `critical` changes an outcome,
> by demoting High to reported-only. State the resolved threshold **and the layer it came from**
> (default / global / project) in the report, and when it demoted at least one finding out of the
> blocking set, say so beside the verdict.

`<non-passing verdict token>` per surface: `WARN`/`FAIL`, `NEEDS FIXES`, `FIX BEFORE COMMIT`, or
*archive refusal*.

**Summary pointer, not a second reader definition.** The block's first sentence names the layer
paths, the default, and the never-STOP posture. That is a deliberate one-sentence **summary** so each
surface is readable on its own — it is **not** a normative reader definition and does not compete
with `0040_01`'s. `0040_01` remains the single authority: it owns the layer precedence, the
valid-value set, and the validation rules, and where the two ever disagree **`0040_01` wins**. What
this slice forbids (§1, and the `SHALL NOT be restated as a second reader definition` clause in the
spec) is reproducing `0040_01`'s reader **pseudocode / algorithm** at eleven sites, which is what
would actually drift. A one-line pointer that names the key, the default, and "falls back, never
STOPs" is the same weight of reference `commands/codex-review-loop.md` already carries for
`review.maxIterations`.

**The one structural adaptation, at the two archive gates (§4.9, §4.10).** Those gates classify and
list no findings of their own — they consult findings a prior `/ptp:review` produced. So at those two
sites the block's "still classified and still listed … marked *(below the configured
`review.minSeverity` — reported, non-blocking)*" sentence is replaced by "a Critical or High finding
below the resolved threshold does not block the archive", and "State the resolved threshold in the
report" becomes "state
the resolved threshold **in the confirmation prompt**, naming which severities it is no longer
blocking on when it is not the default". Every other sentence — the resolution rule, the order, the
*actionable* definition, and the `low`/`medium`/`high` collapse note — is carried verbatim.

**Critical wording constraint at the gates.** The gate's refusal condition is
"unresolved **actionable Critical or High** findings" — the *pre-existing* Critical/High test,
qualified by *actionable* — and **never** the bare "unresolved findings at or above the resolved
`review.minSeverity`". The bare phrasing is a different and wrong rule: at the default `low`,
"at or above `low`" admits **every** severity, so the archive gate would begin refusing over an
unresolved **Low** nit. That is precisely Option B (rejected in `brainstorm.md`, §2 above) leaking in
at the gates, and it would break the default-equivalence guarantee this whole slice rests on. Same
constraint, same reason, as the eight reviewer surfaces: *actionable* only ever **subtracts** from an
existing Critical/High test, never widens it.

---

## 4. Per-file edit plan

### 4.1 `commands/review.md` — one-shot Superpowers code review

- Step 5 (*Classify each finding*): unchanged rubric; append that classification is
  threshold-independent — every finding is classified as today, and the threshold applies only at
  step 6.
- Step 6 (*Decide outcome*): insert the threshold paragraph, then rewrite the two branches as
  "**actionable** Critical or High present → list them, route to `/ptp:review-fix`, do not archive"
  and "otherwise → ready to archive via `/ptp:archive <change-id>`", with below-threshold findings
  still listed.
- Hard rules: the existing "NEVER fixes anything … not even for Critical/High findings" rule is
  about *fixing*, not blocking — leave its meaning intact; if reworded at all, it must stay a
  blanket never-fix rule that is **not** narrowed by the threshold.
- Resolution runs inside the `ptp-run-at-model` `opus.high` subagent (it is not abort-guaranteeing).

### 4.2 `commands/review-plan.md` — one-shot artifact audit

- Step 4 (*Classify each finding*): note classification is threshold-independent.
- Step 5 (*Assign a verdict*): threshold paragraph + `PASS`/`WARN`/`FAIL` qualified with
  *actionable*.
- Step 6 (*Report*): the single-change report and the all-changes summary table both state the
  resolved threshold **once for the pass** (one threshold governs every row — see §5).
- The existing "this gate is advisory, not enforced" rule is unchanged: the threshold changes the
  verdict, not the gate's advisory nature.

### 4.3 `skills/ptp-review-brainstorm/SKILL.md`

- *Classification* section: threshold-independent note.
- *Verdict* section: threshold paragraph + qualified `PASS`/`WARN`/`FAIL`.
- Edge case worth calling out in the prose: the Critical "no brainstorm to review" finding is
  **Critical**, hence actionable at every threshold — a missing brainstorm can never be threshold-ed
  away. The `FAIL due to a missing brainstorm` branch of *Report + next step* therefore stands
  unchanged.
- *Hard rules* (read-only, no git, no branch guard, no `openspec validate`) are untouched; reading a
  config file is a read, so read-only is preserved.

### 4.4 `skills/ptp-review-prd/SKILL.md`

Identical treatment to §4.3, with the Critical "no PRD to review" finding as the
never-threshold-able case, and the same untouched *Hard rules*.

### 4.5–4.8 The four Codex one-shots

Common shape for `commands/codex-review.md`, `commands/codex-review-plan.md`,
`commands/codex-review-prd.md`, `commands/codex-review-uncommitted.md`:

1. **Caller-side resolution.** In the step where the caller assembles the closed-book prompt, add
   "resolve `review.minSeverity` (layered config, default `low`) and **inline it as a literal**".
   Explicitly: Codex must **not** be asked to read `config.json` or run any config-reading command —
   the sandbox is `-s read-only` with no network and the prompt is closed-book by design.
2. **Prompt instruction.** The inlined review instructions gain: "Severity threshold: `<T>`. Classify
   every finding Critical/High/Medium/Low as usual and list them all. Findings below `<T>` MUST be
   marked non-blocking and MUST NOT affect the verdict line."
3. **Verdict line.** Qualify with *actionable*:
   - `codex-review.md`: `READY TO ARCHIVE` (no actionable Critical/High) | `NEEDS FIXES` (any).
   - `codex-review-plan.md` / `codex-review-prd.md`: `VERDICT: PASS|WARN|FAIL` per the §2 predicates.
   - `codex-review-uncommitted.md`: `SAFE TO COMMIT` | `FIX BEFORE COMMIT`.
   The single-verdict-line-at-the-end format is preserved verbatim — those commands poll the output
   file for that line, so its shape must not change.
4. **Caller's own summary.** The existing "add your own one-paragraph/one-line summary" step gains:
   state the resolved threshold; **apply the threshold rule yourself**; and if Codex's emitted
   verdict line disagrees with the threshold-correct verdict, **say so** and report the
   threshold-correct verdict rather than silently trusting Codex. This is the mitigation for an
   external model ignoring an inlined instruction.
5. `codex-review.md` step 7 and `codex-review-plan.md`/`codex-review-prd.md`'s "guidance, not a hard
   block" step are re-expressed in terms of the qualified verdict; their non-blocking nature is
   unchanged.
6. **Never-fix rules stay blanket** — the same protection §4.1 gives `commands/review.md`'s hard
   rule. `commands/codex-review.md`'s "**This command only reviews and displays findings. It NEVER
   fixes anything** … not even if Critical/High findings are obvious" is about *fixing*, not
   blocking, and the equivalent rules in `codex-review-plan.md`, `codex-review-prd.md`, and
   `codex-review-uncommitted.md` are too. If any of them is reworded at all, it must stay an
   unqualified never-fix rule; adding *actionable* there would silently license editing
   below-threshold findings, which no requirement in this slice asks for.

### 4.9 `commands/archive.md` — the archive gate

- Step 4 (*Review-clean confirmation*, outer session, interactive): resolve the threshold **in the
  outer session** (it must be shown to the user) and reword the confirmation from "no unresolved
  Critical or High findings" to "no unresolved **actionable** Critical or High findings — Critical or
  High findings whose severity is at or above the resolved `review.minSeverity`". When the threshold
  is not the default, the prompt states which severities it is no longer blocking on, so the user
  confirms with that in view.
- Hard rules: "Never archive a change with unchecked tasks or unresolved Critical/High review
  findings" → "… or unresolved **actionable** Critical/High review findings (Critical/High at or
  above the resolved `review.minSeverity`; default `low` ⇒ Critical/High, exactly as today)".
- **Explicitly unchanged:** the tasks-complete gate and the `openspec validate --strict` gate. They
  are not severity-based and the threshold has no bearing on them — a fact the prose states, so the
  edit cannot be read as loosening all three gates.
- The `sonnet.medium` archive subagent re-enforces only tasks-complete and validation as hard
  refusals; review-clean was always an outer human confirmation and stays one. No new refusal enters
  the subagent.

### 4.10 `skills/ptp-archive-and-deploy/SKILL.md`

- Phase A step 1's review-clean confirmation bullet: same rewording as §4.9, since it explicitly
  mirrors `/ptp:archive` step 4.
- *Hard rules* → "Archive gates reused unweakened": clarify that consulting `review.minSeverity` for
  the review-clean confirmation is **not** a weakening — the gate is unchanged in structure, only its
  severity cutoff is now configured rather than hardcoded — while tasks-complete and
  validation-passes remain absolute and unconditional.
- The archive-convergence gate (no partial deploy) and the never-self-approve rule are untouched.

### 4.11 `skills/ptp/SKILL.md` — the summary mirror (one-line edits only)

The umbrella ptp skill owns no gate and no verdict computation; it *summarizes* them, and three of
its lines restate the hardcoded cutoff verbatim. Left alone they would contradict §4.2, §4.1, and
§4.9 the moment those land. This file therefore receives **reference edits only** — never the §3
threshold paragraph, which belongs at the surfaces that actually compute a verdict:

- *Hard rules*, "**Never** archive a change with unchecked tasks or unresolved Critical/High review
  findings" → "… or unresolved **actionable** Critical/High review findings (Critical/High at or
  above the resolved `review.minSeverity`; default `low` ⇒ Critical/High, exactly as today)" — the
  identical rewording §4.9 applies to `commands/archive.md`'s hard rule, so the two cannot drift.
- The flow table's `/ptp:review-plan` row ("verdict PASS/WARN/FAIL; Critical/High to fix by
  re-running `/ptp:plan`") and `/ptp:review` row ("review notes; Critical/High to fix") → say
  **actionable** Critical/High, keeping each row's existing brevity. Not "findings at or above the
  threshold" — see the Critical wording constraint in §3.

No other line of this file changes, and its own hard rules, flow ordering, and routing guidance are
untouched. Because the edits are one-line references, `skills/ptp/SKILL.md` is **exempt** from the
§6.1 presence grep that requires the full threshold vocabulary — it must contain `review.minSeverity`
and must **not** contain a surviving hardcoded Critical/High archive cutoff, and nothing more.

---

## 5. Ordering and scope constraints

- **Resolve once per pass, not per change.** For the multi-change / empty-argument modes of
  `review-plan`, `review-brainstorm`, and `review-prd`, one resolution governs the whole pass so a
  summary table cannot mix thresholds row to row. This mirrors `ptp-review-loop`'s
  resolve-once-hold-fixed posture for `MAX_ITERATIONS`.
- **Resolution is never an abort-precondition.** It cannot fail in a way that STOPs, so it stays
  inside the `ptp-run-at-model` subagent for the **eight reviewer** surfaces (§4.1–§4.8). The
  **two** outer-session resolutions are the archive gates, because their confirmation text is
  interactive and must display the threshold: `commands/archive.md` step 4 (§4.9) and
  `skills/ptp-archive-and-deploy/SKILL.md` Phase A step 1 (§4.10), which the skill already performs
  in the outer session and which adds no nesting level. `skills/ptp/SKILL.md` (§4.11) resolves
  nothing at all — it only describes the rule.
- **Read-only postures preserved.** Reading a config file is a read; `review`, `review-plan`,
  `ptp-review-brainstorm`, `ptp-review-prd`, and the Codex one-shots remain read-only, run no branch
  guard, and (for the brainstorm/PRD skills) still run no `openspec validate`.
- **Untouched by construction:** `skills/ptp-review-loop/SKILL.md`, `commands/review-loop.md`,
  `commands/codex-review-loop.md`, `commands/review-plan-loop.md`,
  `commands/codex-review-plan-loop.md`, `commands/codex-review-prd-loop.md`, every `-full`
  orchestrator command and skill, `agents/ptp-review.md`, `workflows/ptp-full-apply.js`,
  `commands/config.md`, `skills/ptp-config/SKILL.md`, `README.md`.
- **`README.md` stays untouched deliberately, at a known cost.** Its line 559 summary of the archive
  gate ("no unresolved Critical/High findings") becomes approximate at a non-default threshold.
  `0040_01` is editing `README.md` concurrently for the config registry, so a second concurrent edit
  to that file is the greater risk; the staleness is recorded in `proposal.md > Risks & edge cases`
  instead. `skills/ptp/SKILL.md` gets the opposite treatment (§4.11) precisely because no sibling
  slice touches it.

---

## 6. Verification approach

There is no executable code here; verification is textual and behavioral-by-reading:

1. **Grep-level:** each of the ten verdict/gate files contains `review.minSeverity`, the
   `low < medium < high < critical` order, and an "actionable" qualifier on its verdict test. The
   eight reviewer surfaces additionally contain the below-threshold-still-reported sentence and a
   report-the-threshold instruction; the two archive gates instead state the threshold in their
   interactive confirmation prompt (they list no findings of their own). `skills/ptp/SKILL.md` is
   checked only per §4.11: it contains `review.minSeverity` and no surviving hardcoded Critical/High
   archive cutoff.
2. **Negative grep (diff-scoped):** this change's own diff introduces no `minSeverity` occurrence in
   any out-of-scope file listed in §5, and `git diff --name-only` lists exactly the eleven in-scope
   files (plus the change folder). This is deliberately **not** a repo-wide absence assertion:
   `0040_01` legitimately introduces `review.minSeverity` into `commands/config.md`,
   `skills/ptp-config/SKILL.md`, and `README.md`, so a bare repo-wide grep would fail as soon as
   this slice's own declared dependency lands.
3. **Default-equivalence read-through:** substituting `T = low` into every edited verdict rule
   reproduces the pre-change sentence's outcome for each of the four severities.
4. **`critical` read-through:** substituting `T = critical` yields `PASS` / `READY TO ARCHIVE` /
   `SAFE TO COMMIT` / non-refusing gate for a High-worst finding set, with the High still listed.
5. `npx -y openspec validate 0040_04_standalone-review-verdict-threshold --strict`.
