# Brainstorm — 0040_01_review-min-severity-config

*Autonomous brainstorm (run inline from `/ptp:plan` as a `/ptp:plan-multiple` fan-out member). No
clarifying questions were asked; every ambiguity is resolved below and recorded under
**Assumptions**.*

## Context

ptp's review loops (`ptp-review-loop`, the `ptp-review` agent, the `/ptp:review-*` command family)
classify every finding as **Critical / High / Medium / Low** and then treat *all* of them as
fix-worthy: convergence is defined today as "zero open findings **at all severities**" — the phrase
appears verbatim in `commands/review-loop.md`, `commands/codex-review-loop.md`,
`commands/review-plan-loop.md`, and `commands/codex-review-prd-loop.md`. There is no way to tell ptp
"stop burning review iterations on Low findings."

The epic (`0040`) adds a configurable **lowest severity worth fixing**. This slice is the
foundation: it defines the config parameter, its layered resolution, and its documentation —
and deliberately wires it to nothing.

## Goal of this slice

Define `review.minSeverity` (`low` | `medium` | `high` | `critical`, default `low`) as a **threshold**
— "handle this severity and above" — resolved the same layered way `review.maxIterations` already is,
exposed to the interactive editor and documented, with **zero** behavior change to any review loop.

## Prior art in this repo (the pattern to mirror)

`review.maxIterations` (shipped by `0010_01_configurable-review-iteration-cap`) is the exact
template, and it is a **two-surface** parameter:

| Surface | File | Posture |
|---|---|---|
| **Writer** (interactive editor) | `skills/ptp-config/SKILL.md` registry + flow, `commands/config.md` | **STRICT** — rejects and re-prompts; never writes an invalid value |
| **Reader** (resolver) | `skills/ptp-review-loop/SKILL.md` `## Resolution` | **FORGIVING** — ignores an invalid layer, never throws, never STOPs |
| **Docs** | `README.md` Configuration section | — |

Both surfaces share **one validity rule**, and the skill files say so explicitly (see
`ptp-config` SKILL.md "Relationship to the slice-01 resolver"). That complementary-strict/forgiving
framing is a deliberate, load-bearing convention here, not an accident — I keep it verbatim.

Two later parameters (`telemetry.*` in `0032_*`, `parallel.*` in `0034_01`) added themselves to the
same registry without touching control flow, and `0034_01` in particular shipped **deliberately
inert** — "no command reads either key … the sole user-visible difference is two extra parameters in
`/ptp:config`'s menu." That is precisely this slice's shape, and it is a proven-in-this-repo shape.

## Options considered

### Option A — enum threshold `low|medium|high|critical`, default `low` *(chosen)*

One enum-kind registry entry at `["review","minSeverity"]`. Rank the four values `low`=1 <
`medium`=2 < `high`=3 < `critical`=4; a finding is in scope when
`rank(finding) >= rank(minSeverity)`. Default `low` ⇒ rank 1 ⇒ every finding in scope ⇒ today's
behavior byte-for-byte.

- **Pros:** identical shape to the existing enum parameters (`codex.mode`, `roles.main`,
  `telemetry.mode`, `parallel.mode`) — registry entry + menu, no new `kind`; the value vocabulary is
  the *same four words* the reviewers already emit, so there is nothing to translate; default is a
  provable no-op.
- **Cons:** the *name* `minSeverity` invites a "minimum" reading; needs an explicit ranking table so
  nobody implements `==` instead of `>=`.

### Option B — a numeric threshold (`review.minSeverityRank: 1..4`)

- **Pros:** ordering is self-evident; reuses the integer `kind`.
- **Cons:** the stored value no longer matches the reviewers' vocabulary, so every consumer needs a
  rank↔name table anyway; a config file reading `3` is unreadable to a human; and the four downstream
  slices were already specified against the names. **Rejected.**

### Option C — a per-severity allow-list (`review.severities: ["high","critical"]`)

- **Pros:** maximally expressive — permits non-contiguous sets like "critical and low only".
- **Cons:** no real demand for a non-contiguous set; it is an array-kind value the editor has no
  precedent for (every existing parameter is enum/integer/string); the merge-write and forgiving
  reader both get materially harder (partial validity of elements); and it makes the four downstream
  consumer slices strictly more complex. **Rejected** — a threshold is the requested semantic.

### Option D — define the key but put the resolver in a brand-new skill

- **Pros:** keeps `ptp-review-loop` untouched until 0040_02 consumes it.
- **Cons:** breaks the one-place-per-resolution convention (`maxIterations` resolves in
  `ptp-review-loop`); 0040_02 would then have to *move* the resolver, turning an additive slice into
  a refactor. **Rejected** — co-locate with `maxIterations`.

## Chosen design (sketch)

1. **Registry entry** in `skills/ptp-config/SKILL.md` — enum kind, `jsonPath ["review","minSeverity"]`,
   four values with one-line descriptions, `default: "low"`. Registry count eleven → **twelve**, and
   every enumeration that repeats the count/list updates in lockstep (the config spec already
   *requires* that lockstep — "no entry present in one enumeration and absent from another").
   `review.minSeverity` shares the **existing `review` parent**, so it reuses the existing parent
   shape-validation and parent-creation clauses rather than adding a second one (exactly as
   `telemetry.retentionDays` joined the `telemetry` parent).
2. **Resolver** in `skills/ptp-review-loop/SKILL.md` `## Resolution`, immediately after the
   `maxIterations` block, with the same pseudocode shape and the same forgiving-reader paragraph, an
   explicit **rank table**, and a loud **"resolved but not yet consumed"** note naming 0040_02.
3. **Docs** — new `### review.maxIterations and review.minSeverity` README subsection (the `review`
   block currently has *no* section of its own — only a passing mention in the `/ptp:config` list),
   plus the `review` block added to the top-level JSON example and the eleven→twelve edits.
4. **Spec delta** — `openspec/specs/config`: one MODIFIED (the editor requirement, whose text
   hard-codes "eleven") + two ADDED (editor value-selection; layered resolution).

## Assumptions (recorded, not asked)

1. **`>=`, not `==`.** `minSeverity` is a floor. `medium` ⇒ medium **and** high **and** critical are
   in scope; Low is out. This is stated as an explicit rank table so no consumer can read it as
   equality.
2. **Case-strict reader.** Only the exact lowercase strings `low`/`medium`/`high`/`critical` are
   valid to the resolver. A hand-edited `"High"` or `"HIGH"` is an **invalid layer** and is ignored —
   consistent with every other ptp enum, whose editor writes "exactly the selected string (verbatim,
   lowercase)". This fails in the **safe** direction: an ignored layer degrades toward the default
   `low`, i.e. toward handling *more* findings, never toward silently skipping them.
3. **Trimming.** As with `codex.model`, a value is trimmed before comparison, so `" high "` is
   honored. Trimming is a whitespace tolerance, not a case tolerance.
4. **No env-var escape hatch.** `roles.main` has `PTP_MAIN_AGENT` because CLI-driver detection is
   otherwise impossible; no such argument applies here. Config only.
5. **Nothing consumes it.** This slice is inert by construction. Any observable change to a review
   loop's convergence, verdict, or archive gate in this slice is a **defect**, not a bonus.
6. **Spec capability = `config` only.** The resolution contract is specified under `config` (it is a
   config-schema-and-resolution contract with zero consumers), leaving the `review-loop` capability
   untouched for 0040_02 to MODIFY when it wires consumption in. See `design.md` for why this
   diverges from where `maxIterations`'s resolution requirement lives.
7. **The four downstream slices own all consumption.** 0040_02 (review-loop convergence), 0040_03
   (`ptp-review` agent / full-apply parity), 0040_04 (standalone reviewer verdicts + archive gates).
   The key name and its four values are frozen here and must not be renamed.

## Risks

- **Docs claiming behavior that does not exist yet.** A reader of the new README section could
  reasonably assume setting `high` skips Low findings *today*. Mitigation: every doc and skill site
  states, in the same breath, that no command reads the key until 0040_02 — the same "deliberately
  inert" wording `0034_01` shipped.
- **Enumeration drift.** Five sites repeat the parameter count/list. Mitigation: an explicit task
  enumerating all five, plus the existing spec requirement that already forbids drift.
- **Rank misreading by a downstream slice.** Mitigation: the rank table is normative in the spec
  delta, not merely in prose.

## Success criteria

- `/ptp:config` offers `review.minSeverity` with exactly four values and default `low`.
- The resolver is specified and documented with `>=` semantics and a forgiving reader.
- No review loop, agent, verdict, or archive gate changes behavior in any way.
- `npx -y openspec validate 0040_01_review-min-severity-config --strict` passes.
