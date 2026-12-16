# Brainstorm — 0040_02_review-loop-severity-threshold

Autonomous brainstorm (run inside `/ptp:plan-multiple` fan-out — no clarifying questions were asked;
every ambiguity is resolved below and recorded under **Assumptions**).

## Problem

The shared loop protocol in `skills/ptp-review-loop/SKILL.md` converges only when **every** confirmed
finding — Critical, High, Medium **and** Low — has been fixed. On a mature artifact set the tail of
the loop is spent auto-editing cosmetic Low/Medium findings, which burns iterations, burns tokens, and
churns files nobody asked to change. Users want a floor: "fix High and above; tell me about the rest."

Epic 0040 adds a `review.minSeverity` config parameter. Slice 0040_01 defines and exposes it. **This
slice makes the shared loop consume it.**

## Current behavior (read from source)

`skills/ptp-review-loop/SKILL.md` per-iteration steps:

```
(a) increment + cap check
(b) review pass            → findings with severity ∈ {Critical, High, Medium, Low}
(c) filter manual-check / tests-required suggestions   ← already an "out of convergence scope" filter
(d) carry-over rejection check (stable key vs rejected_findings)
(e) confirm remaining findings (superpowers:receiving-code-review rigor)
(f) exit check: zero CONFIRMED → DONE
(g) fix pass (inline edits)
(h) verify
(i) loop
```

`MAX_ITERATIONS` is resolved once at loop start from layered config (`review.maxIterations`, default
5, global-then-project, forgiving reader) in the skill's `## Resolution` section. That section is the
call-site pattern this slice mirrors.

At terminal states the loop writes a durable per-kind marker under
`openspec/changes/<id>/reviews/` for `kind ∈ {brainstorm, artifact, prd}` (`kind = code` writes none),
carrying `kind` / `terminalState` / `reviewers` / `iterations` / `timestamp`.

Prose in five `-loop` commands, `README.md`, and `skills/ptp/SKILL.md` currently promises "zero open
findings **at all severities**" — which this slice makes false.

## Option A — partition BEFORE confirmation (chosen)

Extend step (c) into a two-part "out-of-convergence-scope" filter: (c1) the existing manual-check /
tests-required drop, then (c2) a severity partition against the resolved `MIN_SEVERITY`. Findings below
the threshold go into a `below_threshold` bucket that is reported but never confirmed, never fixed,
never counted.

- **Risk:** low. Reuses the one step that already means "surfaced but not blocking".
- **Effort:** low. No renumbering of steps (d)–(i), so no dangling `step (e)` cross-references
  anywhere in the skill or its callers.
- **Reversibility:** high. Setting `review.minSeverity = low` (the default) makes the partition a
  no-op and restores byte-identical behavior.
- **Blast radius:** one skill file, six prose files, one marker field.
- **Cost:** below-threshold findings are reported **unconfirmed** — they may include reviewer false
  positives. Mitigated by labeling them explicitly as unconfirmed and non-blocking.

## Option B — partition AFTER confirmation (step e/f)

Confirm every finding as today, then exclude below-threshold ones from the step (f) convergence count
and the step (g) fix pass.

- **Upside:** everything reported has passed `superpowers:receiving-code-review` rigor, so no false
  positives reach the user.
- **Downside:** the loop still pays the full confirmation cost (re-reading every cited location) for
  findings it has already decided not to act on. That is most of the per-iteration expense, so the
  feature would deliver reporting hygiene without the savings that motivated it. It also re-pays that
  cost on **every** iteration, since below-threshold findings recur in each fresh review.
- **Rejected:** it defeats the stated purpose (spend less on findings you do not intend to fix).

## Option C — pass the threshold into the reviewer prompt

Tell the reviewer (Superpowers skill / Codex prompt) to only emit findings at-or-above the threshold.

- **Upside:** cheapest of all — the reviewer never generates the noise.
- **Downside, fatal:** the scope requires below-threshold findings to be **surfaced, never silently
  dropped**. A reviewer instructed not to emit them makes them unrecoverable. It also makes the
  threshold un-auditable (you cannot tell "nothing below threshold existed" from "the reviewer was
  told not to look"), and it varies the reviewer contract per config value, which weakens the
  cross-run comparability the `-full` orchestrators depend on.
- **Rejected.** (A future optimization could combine A with a *soft* prompt hint, but not here.)

## Recommendation

**Option A.** It satisfies the never-drop requirement, delivers the actual saving (no confirmation and
no fix work below threshold), and is a strictly additive edit to an existing filter step — the
smallest change that fully meets the scope.

## Assumptions

1. **Dependency contract.** `0040_01_review-min-severity-config` defines `review.minSeverity` in the
   parameter registry and exposes it through the **same layered global-then-project resolution, same
   forgiving-reader posture** already documented for `review.maxIterations`. This slice mirrors that
   resolution at the same call site (the skill's `## Resolution` section) rather than inventing a new
   mechanism. Value domain `low | medium | high | critical`, default `low`.
2. **Severity ordering** is `Low < Medium < High < Critical` — the four labels the loop already uses
   in its stable-key schema.
3. **Unknown or absent severity on a finding** is treated as at-or-above threshold (fail-safe: never
   silently exclude something the reviewer failed to label).
4. **Default preserves today's behavior exactly.** `low` means "handle everything", so an unconfigured
   repo sees no change at all.
5. **`kind = code` still writes no marker**, so the threshold is recorded only for
   `kind ∈ {brainstorm, artifact, prd}` — unchanged from the existing marker contract.
6. **Markers written before this change** lack `minSeverity`; readers treat an absent field as `low`.
7. **`/ptp:review-fix` is out of scope.** It performs a single pass over a user-frozen finding set and
   its "fix every CONFIRMED finding — all severities" line is a deliberate statement about that frozen
   set, not about loop convergence.

## Open questions (resolved autonomously, no user input sought)

- *Should below-threshold findings participate in carry-over dedup?* **No.** They are never confirmed
  and never rejected, so they never enter `rejected_findings`. They are re-derived from each fresh
  review and reported as a count per iteration plus a full list in the terminal report — which keeps
  the per-iteration output quiet without losing anything.
- *Whose threshold does a `-full` orchestrator's single combined marker record?* **The last phase that
  ran** — identical to how `iterations` is already recorded.
