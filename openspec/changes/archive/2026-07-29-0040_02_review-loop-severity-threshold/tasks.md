# Tasks — 0040_02_review-loop-severity-threshold

All edits are to prose contract files (skills, commands, README). There is no executable code in this
slice, so "verification" means re-reading the amended text and running `openspec validate`.

## 1. Resolve the threshold

- [x] 1.1 In `skills/ptp-review-loop/SKILL.md` `## Resolution`, add a `minSeverity` resolution block
      immediately after the existing `maxIterations` block: same two config files
      (`~/.claude/ptp/config.json` then `<repo>/.claude/ptp/config.json`), project overrides global,
      default `low`, valid domain `low | medium | high | critical` matched case-insensitively and
      canonicalized to lowercase.
- [x] 1.2 Extend the reader-posture paragraph in the same section to cover `minSeverity`: a layer that
      is missing / unparseable / lacks the key / carries a non-string or out-of-domain value is
      ignored, leaving the prior valid layer (ultimately `low`) in force; never throw, never STOP.
- [x] 1.3 Add a sentence noting `review.minSeverity` is defined by the `/ptp:config` parameter
      registry (0040_01) and consumed here; this skill does not own the parameter.
- [x] 1.4 Add `MIN_SEVERITY` to the `## In-conversation state` table — resolved from
      `review.minSeverity` at loop start, default `low`, held fixed for the run.
- [x] 1.5 Add a `## Severity threshold` subsection stating the `Low < Medium < High < Critical`
      ordering, the four-row threshold→in-scope mapping, and the fail-safe rule that an absent or
      unrecognized severity is treated as in scope.

## 2. Apply the threshold in the loop

- [x] 2.1 Retitle per-iteration step (c) to cover both sub-filters and split its body into
      **(c1) manual-check / tests-required drop** (existing text, unchanged) and
      **(c2) severity-threshold partition** (new). State explicitly that c1 runs first so a filtered
      test suggestion is not also reported as below threshold.
- [x] 2.2 In (c2), define the `below_threshold` bucket: findings ranked under `MIN_SEVERITY` are moved
      out of the in-scope stream; they are not confirmed, not fixed, not counted, not appended to
      `rejected_findings`, and get no stable key.
- [x] 2.3 Confirm steps (d)–(i) keep their existing letters and that the in-skill cross-references to
      `step (b)` / `step (e)` / `step (f)` / `step (g)` still name the intended steps.
- [x] 2.4 Reword step (f) `Exit check` as "zero CONFIRMED **in-scope** findings this iteration".
- [x] 2.5 Add a hard rule: below-threshold findings are reported but never auto-fixed, and are never
      silently dropped.

## 3. Report the threshold and the below-threshold findings

- [x] 3.1 Add the loop-start line naming the effective `MIN_SEVERITY`, emitted once before iteration 1
      and documented at the end of the `## Resolution` section (beside where `MIN_SEVERITY` is
      resolved), rendered on every run including runs at the default `low`.
- [x] 3.2 Add a `below-threshold` count to the `per_iteration_summary` entry described at the end of
      step (h), and to the terminal per-iteration summary table in both terminal states.
- [x] 3.3 Add a `Below threshold — not blocking convergence (minSeverity = <value>)` section to the
      `DONE` report, sourced from the last completed review pass, each entry carrying its severity
      label and the literal `(unconfirmed)` marker, rendering `None` when empty, placed **before** the
      next-command recommendation.
- [x] 3.4 Add the same section to the `ITERATION CAP REACHED` report, alongside the existing
      `Open findings` section and sourced from the same snapshot.

## 4. Record the threshold in the marker

- [x] 4.1 Add `"minSeverity"` to the marker JSON example and to the marker field table in
      `## Review-convergence marker`, documenting the lowercase-canonical value and the
      absent-means-`low` back-compat rule.
- [x] 4.2 Extend the `deferMarker = true` contract so the returned terminal outcome carries
      `minSeverity` alongside `terminalState` / `reviewer` / `iterations`, and state that the
      orchestrator's single combined write records the last phase's threshold (matching `iterations`).
- [x] 4.3 Add `minSeverity` to the `DONE` and `ITERATION CAP REACHED` marker-write paragraphs.
- [x] 4.4 Confirm `kind = code` still writes no marker and that the atomic write-temp-then-rename
      protocol is unchanged.
- [x] 4.5 In `commands/review-fix.md` Step 7, add a `minSeverity` bullet to the marker-field mapping:
      always the constant `"low"`, because `/ptp:review-fix` fixes every CONFIRMED finding in its
      frozen set without applying a severity floor. Field mapping only — do **not** touch its line 48
      "all severities" sentence or any other part of its behavior.

## 5. Correct the loop prose

Every edit in this section MUST name the key `review.minSeverity` and its `low` default (= every
severity) — these are the surfaces a user consults to learn the knob exists, and the spec scenario
"Loop-command prose describes a configurable threshold" is stated against exactly this file set. (The
`-full` orchestrator files in section 6 deliberately do NOT name the key — see the note there.)

- [x] 5.1 Update the `ptp-review-loop` skill frontmatter `description` to say convergence is zero open
      findings **at or above** the configured `review.minSeverity` (default `low` = all severities).
- [x] 5.2 `commands/review-loop.md` — frontmatter `description` and the body's "every finding at all
      severities (Critical, High, Medium, Low)" sentence.
- [x] 5.3 `commands/codex-review-loop.md` — same two places.
- [x] 5.4 `commands/review-plan-loop.md` — same two places.
- [x] 5.5 `commands/codex-review-plan-loop.md` — same two places.
- [x] 5.6 `commands/codex-review-prd-loop.md` — same two places (`description` line and the body's
      "every finding at all severities in the epic PRD" sentence).
- [x] 5.7 `skills/ptp/SKILL.md` "Loop alternatives" paragraph — add the `review.minSeverity` floor
      beside the existing `review.maxIterations` mention and note that below-threshold findings are
      reported but not fixed.
- [x] 5.8 `README.md` `/ptp:review-loop` bullet — replace "at all severities" with the configurable
      threshold wording. Touch only that bullet (0040_01 may edit the config section).

## 6. Correct the `-full` orchestrator prose

The clause added here is deliberately weaker than section 5's: it says a phase converges on findings
**at or above the configured threshold, with below-threshold findings reported**, and does NOT name
the key, the domain, or the default — the orchestrators delegate the loop protocol to
`ptp-review-loop` and must not duplicate its parameter contract. The spec scenario "Orchestrator prose
defers the threshold rule to the loop" is stated against exactly this weaker promise.

- [x] 6.1 `commands/review-full.md` and `commands/review-plan-full.md` — add one clarifying clause that
      a phase converges on findings at or above the configured threshold, with below-threshold
      findings reported.
- [x] 6.2 `commands/review-brainstorm-full.md` and `commands/review-prd-full.md` — same clause.
- [x] 6.3 `skills/ptp-review-brainstorm-full/SKILL.md` and `skills/ptp-review-prd-full/SKILL.md` —
      same clause where each describes its phase convergence gate. Do not restate the partition rule;
      point at `ptp-review-loop`.
- [x] 6.4 In the three files that own a **combined** marker write —
      `commands/review-plan-full.md` `### Review-convergence marker (single combined write)`,
      `skills/ptp-review-brainstorm-full/SKILL.md` and `skills/ptp-review-prd-full/SKILL.md`
      `## Review-convergence marker (single combined write)` — extend the deferred-payload tuple
      `(terminalState, reviewer, iterations)` to `(terminalState, reviewer, iterations, minSeverity)`
      and add a `minSeverity` = the **last phase that ran**'s threshold bullet beside the existing
      `iterations` bullet. Without this the spec's combined-marker `minSeverity` rule is specified but
      never written.
- [x] 6.5 Confirm `commands/review-full.md`, `commands/review-brainstorm-full.md`, and
      `commands/review-prd-full.md` need **no** combined-write edit — `review-full.md` drives
      `kind = code` (no marker) and the other two delegate their marker write to the two skills in 6.4.

## 7. Verification

- [x] 7.1 `npx -y openspec validate 0040_02_review-loop-severity-threshold --strict` passes.
- [x] 7.2 `grep -rn -i "all severities" --include=*.md . | grep -v "^\./openspec/"` returns exactly
      one hit: `commands/review-fix.md:48` — the deliberate out-of-scope case. The `openspec/`
      exclusion is required; the unfiltered command also matches the 0040 slices' own artifacts.
- [x] 7.3 Confirm the untouched-by-slice-boundary files are unmodified: `commands/config.md`,
      `skills/ptp-config/`, `agents/ptp-review.md`, `commands/review.md`, `commands/review-plan.md`,
      `skills/ptp-review-brainstorm/`, `skills/ptp-review-prd/`, the non-loop `codex-review*`
      commands, and the archive gates. `commands/review-fix.md` is **not** on this list — it carries
      exactly one edit (task 4.5's `minSeverity` marker-field bullet); confirm its line 48 and all its
      severity-filtering prose are byte-identical.
- [x] 7.4 Confirm every writer of the marker records `minSeverity`:
      `grep -n minSeverity commands/review-plan-full.md skills/ptp-review-brainstorm-full/SKILL.md
      skills/ptp-review-prd-full/SKILL.md commands/review-fix.md` returns at least one hit per file.
- [x] 7.5 Read back the amended step (c) and both terminal-state reports and confirm every
      `Success criteria` bullet in `proposal.md` is satisfied.
