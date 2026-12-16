# Brainstorm — 0040_04_standalone-review-verdict-threshold

*Autonomous brainstorm (run inline from `/ptp:plan` as a `/ptp:plan-multiple` slice member — no
clarifying questions were asked; every ambiguity is resolved below under **Assumptions**.)*

## Problem

ptp has a family of **read-only, one-shot reviewers** that each compute a severity-based verdict and
then let that verdict gate what happens next:

| Surface | File | Verdict vocabulary | Blocking rule today |
|---|---|---|---|
| `/ptp:review` (code) | `commands/review.md` step 6 | prose outcome | Critical **or** High → "do not archive" |
| `/ptp:review-plan` (artifacts) | `commands/review-plan.md` step 5 | `PASS`/`WARN`/`FAIL` | FAIL = any Critical; WARN = any High |
| `/ptp:review-brainstorm` | `skills/ptp-review-brainstorm/SKILL.md` *Verdict* | `PASS`/`WARN`/`FAIL` | same |
| `/ptp:review-prd` | `skills/ptp-review-prd/SKILL.md` *Verdict* | `PASS`/`WARN`/`FAIL` | same |
| `/ptp:codex-review` | `commands/codex-review.md` step 5/7 | `READY TO ARCHIVE` / `NEEDS FIXES` | NEEDS FIXES = any Critical/High |
| `/ptp:codex-review-plan` | `commands/codex-review-plan.md` step 4/7 | `VERDICT: PASS\|WARN\|FAIL` | same as review-plan |
| `/ptp:codex-review-prd` | `commands/codex-review-prd.md` | `VERDICT: PASS\|WARN\|FAIL` | same |
| `/ptp:codex-review-uncommitted` | `commands/codex-review-uncommitted.md` | `SAFE TO COMMIT` / `FIX BEFORE COMMIT` | FIX BEFORE COMMIT = any Critical/High |
| archive gate | `commands/archive.md` step 4 + hard rule | confirmation | refuse if unresolved Critical/High |
| archive-and-deploy gate | `skills/ptp-archive-and-deploy/SKILL.md` Phase A + hard rules | confirmation | refuse if unresolved Critical/High |

Every one of these hardcodes the **Critical/High** cutoff. The epic introduces a
`review.minSeverity` config key so a user can say "only Critical is worth blocking on" (or, for the
iterative loops, "stop fixing Low nits"). If the standalone reviewers and the archive gate keep the
hardcoded cutoff while `ptp-review-loop` honors the threshold, the two disagree: the loop would
converge with an unfixed High while the archive gate still refuses to archive over that same High.

## Options considered

### Option A — threshold *raises* the blocking bar only; below-threshold findings are reported but never block *(recommended)*

Define, once, an **actionable set** = findings whose severity is `>= review.minSeverity` on the
order `low < medium < high < critical`. Then generalize each existing verdict rule by qualifying its
severity tests with "actionable":

- `FAIL` — any **actionable Critical**.
- `WARN` — any **actionable High**, no actionable Critical.
- `PASS` — otherwise.
- `NEEDS FIXES` / `FIX BEFORE COMMIT` — any actionable Critical **or** actionable High.
- archive gate refuses on any unresolved **actionable** Critical/High.

Below-threshold findings are **still classified, still listed, still reported** under their own
severity — they merely lose their power to change the verdict, and are labelled as such.

- **What it changes:** ten prose files, each getting a short "resolve the threshold, qualify the
  verdict test with *actionable*, report the resolved threshold" edit. No new mechanism.
- **Risk / blast radius:** low. At the default `review.minSeverity = low`, `>= low` admits every
  severity, so every "actionable X" test is identical to today's "X" test — the change is a **no-op
  at default** for all ten surfaces. Blast radius is confined to prose the reviewers read.
- **Effort:** low-to-moderate; ten mechanical, similarly-shaped edits plus one spec delta.
- **Reversibility:** trivially reversible — delete the qualifier and the threshold paragraph.
- **Interaction with existing specs:** additive against `review-brainstorm`, `review-prd`, and
  `archive-and-deploy`; the four command surfaces with no capability of their own get a new
  `review-severity` capability.
- **Honest consequence:** because these reviewers already ignore Medium/Low when computing a
  verdict, thresholds `low`, `medium`, and `high` are **all equivalent** here — only `critical`
  changes an outcome (it demotes High from WARN/blocking to reported-only). That is not a defect of
  the design; it is the truthful projection of a four-valued knob onto a gate that only ever had two
  blocking tiers, and it must be documented rather than hidden.

### Option B — the threshold *is* the blocking bar in both directions

`WARN`/`FAIL` triggered by any finding at or above the threshold, whatever its severity — so
`review.minSeverity = medium` would make a Medium finding produce a `WARN`.

- **Tradeoff:** makes `low`/`medium`/`high` meaningful for these gates — but at the default `low`
  every Low nit would produce a `WARN`, so **every review would warn**. It breaks the default and
  breaks backwards compatibility on a knob that is supposed to be opt-in. Rejected.

### Option C — a new shared "verdict computation" skill that all ten surfaces delegate to

Extract the verdict rule into a new single-source-of-truth skill (à la `ptp-codex-mode`).

- **Tradeoff:** architecturally the cleanest against drift, and genuinely tempting given ptp's
  house style. But (1) the four sibling slices are being planned concurrently, so minting a new
  shared skill here risks colliding with whatever `0040_01` defines as the config/threshold owner;
  (2) the verdict *vocabularies* differ per surface (`PASS/WARN/FAIL` vs `READY TO ARCHIVE` vs
  `SAFE TO COMMIT`), so a shared skill would still need a per-surface mapping table, moving the
  duplication rather than removing it; and (3) the repo's own precedent for `review.maxIterations`
  is exactly the opposite — one owner states the reader, consumers restate a one-line reference
  (`commands/codex-review-loop.md:54`, `agents/ptp-review.md:109`). Rejected as over-engineering for
  this slice, and re-openable later if drift actually appears.

## Recommendation

**Option A**, because it is the only option that is a strict no-op at the default while still giving
`review.minSeverity = critical` a real effect, and because it keeps the archive gate and the
iterative loops (`0040_02`) agreeing about what "worth fixing" means — the stated motivation for
including the archive gate in this slice at all.

## Assumptions

1. **`review.minSeverity` resolution is `0040_01`'s contract, not this slice's.** This slice assumes
   the key resolves through the same layered-config pattern that resolves `review.maxIterations`
   today (`skills/ptp-review-loop/SKILL.md` *Resolution*): default `low`, then global
   `~/.claude/ptp/config.json`, then project `<repo>/.claude/ptp/config.json` overriding, with a
   never-crash reader posture where a missing file / missing key / unparseable JSON / unrecognized
   value leaves the prior layer's value in force. This slice **references** that resolution and does
   **not** define, restate, or duplicate the reader block.
2. **Severity order is `low < medium < high < critical`,** matching the existing
   Critical/High/Medium/Low classification vocabulary shared across the reviewers.
3. **Backwards compatibility is mandatory.** Absent config, every surface behaves byte-identically
   to today. This is treated as a hard success criterion, not a nice-to-have.
4. **Codex-side resolution is caller-side.** The Codex one-shots run closed-book (`-s read-only`,
   no `npx`, prompt over stdin), so the *caller* resolves the threshold and inlines it as a literal
   into the prompt rather than asking Codex to read `config.json`. This matches how those commands
   already inline the diff and the validate result.
5. **Non-silent softening.** A softened threshold must be stated in the report. A `PASS` that only
   passes because a High was demoted is misleading otherwise. This mirrors `ptp-codex-mode`'s
   non-silent-skip rule.
6. **Slice boundaries are respected verbatim.** `ptp-review-loop`, the four `-loop` commands,
   `codex-review-prd-loop`, the `-full` orchestrators, `agents/ptp-review.md`,
   `workflows/ptp-full-apply.js`, and `commands/config.md`'s registry are **out of scope** — they
   belong to `0040_01` / `0040_02` / `0040_03`.

## Scope / blast radius

Ten prose files, all instruction text read by agents; no executable code, no schema, no data
migration. The widest-reach edit is the archive gate, which is a **refusal** condition — a bug there
could let a change with an unresolved High be archived. That risk is bounded by the fact that the
gate only softens when the user has explicitly set `review.minSeverity = critical`.

## Handoff to `/ptp:plan`

Implement Option A: one threshold-resolution reference paragraph plus one "actionable" qualifier per
verdict site across the ten files, a resolved-threshold line in each report, and a spec delta adding
the standalone-reviewer threshold requirements (new `review-severity` capability) plus one added
requirement under `archive-and-deploy`.
