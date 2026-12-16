# Proposal — 0040_02_review-loop-severity-threshold

## Why

The shared review loop converges only when every confirmed finding at every severity is fixed, so a
mature change spends its last iterations auto-editing cosmetic Low/Medium findings — burning
iterations, tokens, and file churn on work nobody asked for. Epic 0040 adds a `review.minSeverity`
floor; this slice makes the shared loop actually honor it.

## What Changes

- The `ptp-review-loop` skill resolves `review.minSeverity` (`low` | `medium` | `high` | `critical`,
  default `low`) from layered ptp config once at loop start, at the same call site and with the same
  forgiving-reader posture it already uses for `review.maxIterations`.
- Per-iteration step (c) becomes a two-part out-of-convergence-scope filter: the existing manual-check
  / tests-required drop (c1), then a new severity partition (c2) that moves below-threshold findings
  into a reported-but-non-blocking bucket.
- Below-threshold findings are **never silently dropped**: they are surfaced as a count in every
  per-iteration summary, and listed individually in both terminal reports — sourced from the **last
  completed review pass**, the same snapshot the existing `Open findings` section uses — explicitly
  labeled `below threshold — not blocking convergence` and `unconfirmed`. The bucket is re-derived
  from each fresh review rather than accumulated, so a below-threshold finding the reviewer stops
  emitting is represented by its earlier iteration's count, not by a stale individual entry.
- Below-threshold findings are **not** confirmed, **not** auto-fixed, and **not** counted toward the
  `DONE` convergence check.
- The per-kind review-convergence marker gains a `minSeverity` field recording the effective resolved
  threshold, for `kind ∈ {brainstorm, artifact, prd}` (`kind = code` still writes no marker). A
  `-full` orchestrator's single combined write records the last phase's threshold, matching how
  `iterations` is already recorded. An absent field on an older marker reads as `low`.
- Because the marker schema is shared, the three files that own a **combined** marker write
  (`commands/review-plan-full.md`, `skills/ptp-review-brainstorm-full/SKILL.md`,
  `skills/ptp-review-prd-full/SKILL.md`) extend their deferred-payload tuple and combined-write field
  list to carry `minSeverity`, and `commands/review-fix.md` — the one non-loop marker writer — gains a
  `minSeverity` = `low` bullet in its marker-field mapping. These are field-list edits to writers of
  the same schema, not changes to their review behavior.
- Prose that promises "zero open findings at all severities" is corrected in `review-loop.md`,
  `codex-review-loop.md`, `review-plan-loop.md`, `codex-review-plan-loop.md`,
  `codex-review-prd-loop.md`, the `ptp-review-loop` skill description, `skills/ptp/SKILL.md`, and
  `README.md`; the `-full` orchestrators' convergence prose is clarified to "at or above the
  configured threshold".
- **Non-breaking.** The default `low` means "handle everything", so in an unconfigured repo the loop
  confirms, fixes, and converges on exactly the findings it does today. The reporting surfaces do gain
  additive output at every threshold — the loop-start line, the (always `0`) below-threshold count,
  the terminal section rendering `None`, and the marker's `minSeverity` field — which is intentional,
  not a behavior change.

## Context

Part of splitting "add a lowest-severity-to-fix config setting for plan and code reviews" into slices
0040_01_review-min-severity-config, 0040_02_review-loop-severity-threshold,
0040_03_full-apply-review-agent-severity, 0040_04_standalone-review-verdict-threshold. This slice
depends on 0040_01_review-min-severity-config.

The loop protocol lives in exactly one place — `skills/ptp-review-loop/SKILL.md` — and is driven by
`/ptp:review-loop`, `/ptp:codex-review-loop`, `/ptp:review-plan-loop`,
`/ptp:codex-review-plan-loop`, `/ptp:codex-review-prd-loop`, and (as Phase 1 / Phase 2) by the
`-full` orchestrators `ptp-review-brainstorm-full` and `ptp-review-prd-full`. Because every one of
those callers delegates rather than restating the protocol, a single edit to the skill changes
convergence semantics for all of them at once. That skill already contains the exact machinery this
slice extends: a `## Resolution` section that reads `review.maxIterations` from
`~/.claude/ptp/config.json` then `<repo>/.claude/ptp/config.json`, and a per-iteration step (c) that
already means "surfaced to the user but not counted toward convergence" for manual-check /
tests-required suggestions.

The gap is that convergence is defined as *zero* confirmed findings with no severity floor, and the
durable marker under `openspec/changes/<id>/reviews/` records no threshold — so a reader of an
archived change cannot tell whether "converged" meant "clean at all severities" or "clean at
critical-only". Five `-loop` command files plus `README.md` and `skills/ptp/SKILL.md` additionally
state "at all severities" as a promise, which this change makes false if left uncorrected.

## Goals

- The loop iterates only on findings at or above the resolved threshold; setting
  `review.minSeverity = high` means a Medium-only review pass converges immediately.
- No finding is ever silently dropped: every below-threshold finding is counted in the iteration that
  produced it, and every below-threshold finding of the **last completed review pass** is listed
  individually in the terminal report, labeled non-blocking and unconfirmed.
- The effective threshold is recoverable after the fact from the durable marker for
  `kind ∈ {brainstorm, artifact, prd}`.
- Default (`low`, or nothing configured) leaves convergence and fix-pass behavior indistinguishable
  from today; only the additive reporting surfaces and the new marker field differ.
- No `-loop` / `-full` / README prose still claims the loop handles "all severities".

## Non-goals

- **Not** defining `review.minSeverity` in the parameter registry, the `/ptp:config` editor, or the
  config capability spec — that is 0040_01's job; `commands/config.md` and `skills/ptp-config/` are
  untouched here.
- **Not** touching `agents/ptp-review.md`, the workflow-embedded reviewer used by `/ptp:full-apply`,
  which restates the loop inline instead of delegating — that is 0040_03's job.
- **Not** touching the standalone one-shot reviewers (`review.md`, `review-plan.md`,
  `ptp-review-brainstorm`, `ptp-review-prd`, `codex-review*` non-loop commands) or the archive
  gates — that is 0040_04's job.
- **Not** changing `/ptp:review-fix`'s severity behavior. Its "fix every CONFIRMED finding — all
  severities" line is a statement about a user-frozen finding set in a single pass, not about loop
  convergence; it remains correct and is left verbatim. The only edit to `commands/review-fix.md` is
  the additive `minSeverity` = `low` bullet in its marker-field mapping (Step 7), required because it
  writes the same marker schema this slice extends.
- **Not** changing the reviewer prompts to suppress low-severity findings at the source (see
  `brainstorm.md`, Option C) — the never-drop requirement forbids it.
- **Not** changing the iteration cap, the rejection carry-over mechanism, the stable-key schema, or
  the manual-check filter.

## Alternatives considered

- **Partition after confirmation (step e/f) instead of before.** Everything reported would carry full
  `superpowers:receiving-code-review` rigor, eliminating false positives in the below-threshold list.
  Rejected: the loop would still pay the dominant per-iteration cost — re-reading every cited
  location — for findings it has already decided not to act on, and would re-pay it every iteration,
  delivering reporting hygiene with none of the savings that motivated the feature. *Risk: low;
  effort: low; reversibility: high; blast radius: same. Lost on value, not on risk.*
- **Instruct the reviewer to emit only at-or-above-threshold findings.** Cheapest option — the noise
  is never generated. Rejected as fatally incompatible with the never-silently-drop requirement: a
  reviewer told not to look makes below-threshold findings unrecoverable, makes the threshold
  un-auditable ("none existed" is indistinguishable from "nobody looked"), and varies the reviewer
  contract per config value, weakening the cross-run comparability the `-full` orchestrators rely on.
  *Risk: high; effort: low; reversibility: high; blast radius: every reviewer prompt.*
- **Renumber the per-iteration steps to insert a new step (d).** Rejected in favor of extending step
  (c): the skill and its callers cross-reference steps by letter (`step (b)`, `step (e)`, `step (f)`,
  `step (g)`), so renumbering would silently invalidate those references for no semantic gain.

## Design

Full drill-down in `design.md`. Summary:

**Resolution.** A `MIN_SEVERITY` constant is resolved alongside `MAX_ITERATIONS` in the skill's
`## Resolution` section — same two files, same global-then-project precedence, same
never-throw/never-STOP posture, resolved once at loop start and held fixed for the run. The valid
domain is the four values `low` / `medium` / `high` / `critical`, **matched case-insensitively on read
and canonicalized to lowercase** (so `"High"` resolves to `high`, and lowercase is what the loop
reports and records); any layer that is missing, unparseable, lacks the key, or carries an
out-of-domain value is ignored, leaving the prior valid layer (ultimately the `low` default) in force. Authority for the parameter itself is 0040_01's
registry entry; this skill is a consumer.

**Severity order and partition.** `Low < Medium < High < Critical`. A finding is *in scope* when its
severity is at or above `MIN_SEVERITY`; `low` therefore admits everything, preserving today's
behavior. A finding whose severity is missing or unrecognized is treated as **in scope** (fail-safe).

**Step (c) becomes two-part.** (c1) the existing manual-check / tests-required drop runs first, so a
filtered suggestion is not also double-reported as below-threshold; (c2) partitions the remainder into
the in-scope stream (which continues to steps (d)–(h) unchanged) and a `below_threshold` bucket. The
bucket is re-derived from each fresh review, never persisted, and never enters `rejected_findings` —
below-threshold findings are neither confirmed nor rejected.

**Reporting.** `per_iteration_summary` gains a `below-threshold` count column. Both terminal reports
gain a `Below threshold — not blocking convergence` section listing the below-threshold findings from
the **last completed review**, each labeled `unconfirmed`, plus a header line naming the effective
`MIN_SEVERITY`. When `MIN_SEVERITY = low` the bucket is always empty and the section renders as `None`.

**Marker.** The marker object gains `"minSeverity": "low" | "medium" | "high" | "critical"` for
`kind ∈ {brainstorm, artifact, prd}`, written through the unchanged atomic
write-temp-then-rename protocol. Under `deferMarker = true` the loop returns `minSeverity` alongside
`terminalState` / `reviewer` / `iterations` and the orchestrator records the last phase's value.

## Risks & edge cases

- **Threshold set high, a Critical finding is unfixable (e.g. missing `brainstorm.md`).** Unchanged:
  it is in scope at every threshold and the iteration cap remains the backstop.
- **Every finding is below threshold on iteration 1.** The loop converges to `DONE` on its first
  iteration having fixed nothing. Correct and intended — but the terminal report must make the
  non-empty below-threshold list prominent so `DONE` is not misread as "nothing was found".
- **Reviewer false positives in the below-threshold list.** These findings were never confirmed. The
  explicit `unconfirmed` label is the mitigation; the user can re-run with a lower threshold to get
  them confirmed and fixed.
- **Reviewer omits or invents a severity label.** Fail-safe: treated as in scope, so behavior degrades
  toward today's "fix everything" rather than toward silent omission.
- **Config typo (`"High"`, `"none"`, `2`, `true`).** Forgiving reader: the layer is ignored, the prior
  valid layer (ultimately `low`) stands, and the loop never STOPs. Case-insensitive matching is
  accepted on read so `"High"` resolves to `high` rather than being discarded.
- **Phase 1 and Phase 2 of a `-full` run resolve different thresholds** (config edited mid-run). The
  combined marker records the last phase's value, matching `iterations`; each phase's own report names
  the threshold it used.
- **Older markers lack `minSeverity`.** Readers treat absent as `low`, so no consumer breaks.
- **Concurrent slice edits.** 0040_01 may also touch `README.md` to document the new parameter; this
  slice edits only the `/ptp:review-loop` bullet in the command reference section, a different region.

## Impact

- **Specs:** `openspec/specs/review-loop/spec.md` — one ADDED requirement (threshold consumption) and
  one MODIFIED requirement (the marker gains `minSeverity`). No other capability's spec changes.
- **Files:** `skills/ptp-review-loop/SKILL.md` (behavior); `commands/review-plan-full.md`,
  `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md` (the
  convergence clause **plus** `minSeverity` in the deferred payload and combined-write field list);
  `commands/review-fix.md` (the additive `minSeverity` = `low` marker-field bullet only — its
  severity-filtering prose is untouched); `commands/review-loop.md`,
  `commands/codex-review-loop.md`, `commands/review-plan-loop.md`,
  `commands/codex-review-plan-loop.md`, `commands/codex-review-prd-loop.md`,
  `commands/review-full.md`, `commands/review-brainstorm-full.md`,
  `commands/review-prd-full.md`, `skills/ptp/SKILL.md`, `README.md` (prose only).
- **Backwards compatibility:** fully preserved. At the default `low` every finding stays in scope, so
  which findings get confirmed, fixed, and counted is identical to today; the added reporting surfaces
  and the marker's `minSeverity` field are additive, and absent-means-`low` keeps existing markers
  valid.
- **Docs:** `README.md` and `skills/ptp/SKILL.md` prose updated as part of this change.
- **Telemetry / migration:** none.

## Success criteria

- The `ptp-review-loop` skill's `## Resolution` section resolves `MIN_SEVERITY` from
  `review.minSeverity` with the documented default, domain, precedence, and forgiving-reader posture.
- Step (c) documents both sub-filters, and steps (d)–(i) retain their existing letters.
- The `DONE` exit check is stated in terms of confirmed **in-scope** findings only.
- Both terminal reports contain a below-threshold section and name the effective threshold.
- The marker schema table and both terminal-state marker paragraphs include `minSeverity`, and the
  `deferMarker` return payload carries it.
- Every writer of the marker records `minSeverity`: the three combined-write orchestrator files carry
  it in their deferred-payload tuple and combined-write field list, and `commands/review-fix.md`
  Step 7 documents its constant `low`.
- No file outside `openspec/` still asserts the loop resolves findings "at all severities" —
  verifiable with `grep -rn -i "all severities" --include=*.md . | grep -v "^\./openspec/"` returning
  only `commands/review-fix.md` (deliberately out of scope). The `openspec/` exclusion is required:
  this slice's own artifacts and the sibling 0040 slices quote the phrase when describing what is
  being removed.
- `npx -y openspec validate 0040_02_review-loop-severity-threshold --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0040_02_review-loop-severity-threshold\brainstorm.md`
- `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` (the protocol being changed)
- `E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md` (the capability being amended)
