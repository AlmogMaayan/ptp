# Design — 0040_02_review-loop-severity-threshold

The authoritative drill-down. `proposal.md > Design` is the summary.

## 1. Dependency contract with 0040_01

This slice is a **consumer only**. It assumes `0040_01_review-min-severity-config` has:

- registered `review.minSeverity` in the `/ptp:config` parameter registry
  (`commands/config.md`, `skills/ptp-config/SKILL.md`) as an enum-kind parameter with domain
  `low | medium | high | critical` and default `low`;
- exposed it through the **same layered resolution** already documented for `review.maxIterations`:
  read `~/.claude/ptp/config.json`, then `<repo>/.claude/ptp/config.json`, project overriding global
  key-by-key, with a forgiving reader that never throws and never STOPs.

Nothing in this slice edits `commands/config.md` or `skills/ptp-config/`.

**Blast radius if 0040_01 lands a different key name or domain.** Not confined to the `## Resolution`
block: the literal string `review.minSeverity` also appears in the spec delta, in the marker field
semantics, and in the replacement prose for every file in §8's table (each of which names the key
when describing the configurable floor). A rename after this slice lands is therefore a mechanical
find-and-replace across the `## Resolution` block plus every §8 prose site and the spec delta — cheap,
but not a one-line change. A **domain** change (a fifth severity, or dropping one) is more invasive: it
also invalidates §2's rank table and four spec scenarios. The mitigation is ordering — 0040_01 is
planned to land first, so this slice consumes a settled key. The assumption is recorded here rather
than treated as a defect because the two slices were planned concurrently by design.

## 2. Severity lattice

The loop already names exactly four severities in its stable-key schema:

```
Low  <  Medium  <  High  <  Critical
rank:  1        2         3          4
```

`MIN_SEVERITY` maps to a rank floor:

| `review.minSeverity` | floor rank | in-scope severities |
|---|---|---|
| `low` (default) | 1 | Low, Medium, High, Critical — everything (today's behavior) |
| `medium` | 2 | Medium, High, Critical |
| `high` | 3 | High, Critical |
| `critical` | 4 | Critical only |

A finding is **in scope** iff `rank(finding.severity) >= floor`.

**Unrecognized or absent severity → in scope.** A reviewer that emits `severity: Blocker`, `Info`, or
nothing at all yields a finding the loop cannot rank. The fail-safe direction is to treat it as
in scope: an unrankable finding then behaves exactly as it does today (confirmed, fixed, counted).
The opposite choice would let a mislabeled Critical vanish, which violates the never-drop goal.

## 3. Resolution (mirrors `MAX_ITERATIONS`)

Added to the skill's existing `## Resolution` section, immediately after the `maxIterations` block, so
both constants are resolved from the same two files in one place:

```
minSeverity = "low"                                 # default
for path in [ ~/.claude/ptp/config.json,            # global first
              <repo>/.claude/ptp/config.json ]:      # then project (overrides)
    if file exists and parses as JSON
       and obj.review?.minSeverity is a string whose lowercased value is one of
           "low" | "medium" | "high" | "critical":
        minSeverity = lowercased value
# any missing file / missing key / parse error / out-of-domain value → leave the prior value
# (ultimately "low" if nothing valid is found) — never throw, never STOP
```

Resolved **once at loop start**, held fixed for the run, exposed as the constant `MIN_SEVERITY`. No
mid-loop re-read — identical to `MAX_ITERATIONS`.

**Case-insensitive read, lowercase canonical.** `"High"` and `"HIGH"` resolve to `high`. This is a
read-side leniency only; the value stored in the marker is always the lowercase canonical form. The
`/ptp:config` editor (0040_01) remains free to be strict about what it *writes* — the same
complementary strict-writer / forgiving-reader split the capability already documents for
`review.maxIterations`.

**Rejected values.** A non-string (`2`, `true`, `null`, an object), an out-of-domain string
(`"none"`, `"all"`, `"blocker"`, `""`), or a missing key causes that layer to be ignored. The prior
valid layer stays in force; if no layer is valid, `low`.

## 4. Where the partition goes, and why step (c) is extended rather than a new step added

The skill and its narrative cross-reference per-iteration steps **by letter** — `step (b)`,
`step (e)`, `step (f)`, `step (g)` all appear in prose within the skill. Inserting a new lettered step
between (c) and (d) would shift four letters and silently invalidate every one of those references.

Step (c) is also the semantically correct home: it already exists to express *"surfaced to the user
but removed from the convergence count and the fix pass"* — exactly what a below-threshold finding
needs. So step (c) is retitled and split into two sub-filters:

```
(c) Filter out-of-convergence-scope findings
    (c1) manual-check / tests-required drop      [existing, unchanged]
    (c2) severity-threshold partition            [new]
```

**Ordering matters: c1 before c2.** A pure "add a regression test" suggestion is dropped by c1 and so
never reaches c2 — otherwise a Low-severity test suggestion would be reported twice, once as filtered
and once as below-threshold.

Resulting per-iteration flow (letters (a),(b),(d)–(i) unchanged):

```
(a) increment + cap check
(b) review pass
(c) c1 manual-check drop → c2 severity partition
        ├─ in-scope stream ──────────────► (d)(e)(f)(g)(h)
        └─ below_threshold bucket ───────► reported only
(d) carry-over rejection check          [in-scope only]
(e) confirm                             [in-scope only]
(f) exit check: zero CONFIRMED in-scope → DONE
(g) fix pass                            [in-scope CONFIRMED only]
(h) verify
(i) loop
```

## 5. `below_threshold` bucket semantics

| Property | Decision |
|---|---|
| Lifetime | Re-derived from each iteration's fresh review; **not** carried across iterations |
| Persistence | None — same in-conversation-only rule as all loop control state |
| Confirmation | Never confirmed (step (e) is not run on them) |
| Rejection | Never appended to `rejected_findings` — they are not rejected, merely deprioritized |
| Carry-over dedup | Not applicable (no stable key is computed for them) |
| Convergence | Never counted toward the step (f) exit check |
| Fix pass | Never edited by step (g) |
| Verification | Irrelevant — nothing was changed on their account |

Not entering `rejected_findings` is deliberate: `rejected_findings` means "a human-rigor pass judged
this not-a-defect", and asserting that about a finding nobody examined would be a fabrication. It also
keeps the two mechanisms independent — lowering the threshold on a later run re-surfaces
below-threshold findings for real confirmation, while genuinely rejected findings stay rejected.

## 6. Reporting contract (the never-silently-drop guarantee)

Three surfaces, all mandatory:

**(i) Loop-start line.** The loop states the effective threshold once at the start of the run:
`Convergence threshold: minSeverity = high (findings below High are reported but do not block
convergence).` When `MIN_SEVERITY = low` the line still renders, naming `low` — so a reader always
knows which mode they are in.

**(ii) Per-iteration summary.** `per_iteration_summary` entries gain a `below-threshold` count
alongside the existing confirmed / rejected / carry-over / fixes / verification fields, and the
terminal per-iteration table gains the matching column. A count only — the full list would make the
table unreadable across five iterations of largely identical findings.

**(iii) Terminal reports.** Both `DONE` and `ITERATION CAP REACHED` gain a section:

```
Below threshold — not blocking convergence (minSeverity = high)
  - [Medium] design.md § Data flow — "cache invalidation order is implied, not stated"  (unconfirmed)
  - [Low]    tasks.md § 3 — "task 3 wording is ambiguous"                               (unconfirmed)
```

Rules for that section:

- Sourced from the **last completed review pass** — the same source the `ITERATION CAP REACHED`
  "Open findings" section already uses, so the two sections describe the same snapshot.
- Every entry carries its severity label and the literal marker `(unconfirmed)`. These findings never
  passed `superpowers:receiving-code-review`, so presenting them as verified defects would misrepresent
  them.
- The section renders the literal word `None` when the bucket is empty (including every run at the
  default `low`), so a reader can distinguish "nothing below threshold" from an author omission —
  the same convention `TLDR.md > Surface area` already uses.
- On a `DONE` whose bucket is non-empty, the section is rendered **before** the "Next command"
  recommendation, so convergence is never read as "the reviewer found nothing".

## 7. Marker change

The marker object gains one field:

```json
{
  "kind": "brainstorm | plan | prd",
  "terminalState": "converged | cap-reached",
  "reviewers": ["superpowers", "codex"],
  "iterations": 2,
  "minSeverity": "high",
  "timestamp": "2026-07-29T12:34:56Z"
}
```

| Field | Type | Value |
|---|---|---|
| `minSeverity` | string | The **effective resolved** threshold for the run that produced this marker: `"low"`, `"medium"`, `"high"`, or `"critical"` (lowercase canonical, never the raw config text). |

- Written for `kind ∈ {brainstorm, artifact, prd}` only. **`kind = code` still writes no marker** —
  unchanged.
- Written through the unchanged atomic write-temp-then-rename protocol; no new failure mode.
- **Absent means `low`.** Markers written before this change have no `minSeverity`; any reader that
  consumes the field treats absence as `low`. This keeps the field purely additive — no migration, no
  version bump on the marker.
- **No reader-side work is in this slice, and none is needed.** The only marker reader today is
  `/ptp:status`, which keys on `kind` / `terminalState` / `reviewers` / `iterations` and never looks
  at `minSeverity`; its documented optional-field tolerance (`commands/status.md`) already ignores
  fields it does not key on, so old and new markers both render exactly as they do today. The
  absent-means-`low` rule is therefore a **schema convention binding the first future consumer**, not
  an unimplemented change to a current one — which is why no task touches `commands/status.md` and
  why that file is not in `Impact > Files`.
- **Why record it at all:** without it, an archived change's `converged` marker is ambiguous between
  "clean at all severities" and "clean at critical-only" — two very different quality claims that a
  reviewer of the archive cannot otherwise distinguish.

**`deferMarker = true` path.** The loop's returned terminal outcome grows from
`(terminalState, reviewer, iterations)` to `(terminalState, reviewer, iterations, minSeverity)`. The
`-full` orchestrator's single combined write records the **last phase that ran**'s `minSeverity` —
the same rule already applied to `iterations`.

That tuple is written down in **three** places outside the loop skill, and all three must be extended
or the field is specified but never actually written:

| File | Section | Edit |
|---|---|---|
| `commands/review-plan-full.md` | `### Review-convergence marker (single combined write)` | payload tuple `(terminalState, reviewer, iterations)` → `(…, minSeverity)`; add a `minSeverity` = last phase's threshold bullet beside the `iterations` bullet |
| `skills/ptp-review-brainstorm-full/SKILL.md` | `## Review-convergence marker (single combined write)` | same two edits |
| `skills/ptp-review-prd-full/SKILL.md` | `## Review-convergence marker (single combined write)` | same two edits |

`commands/review-full.md` is **not** in this list: it drives `kind = code`, which writes no marker, so
it needs only the §8 convergence clause. `commands/review-brainstorm-full.md` and
`commands/review-prd-full.md` likewise own no combined-write section — they delegate to the two skills
above.

**The one non-loop marker writer.** `/ptp:review-fix` also stamps this marker (`commands/review-fix.md`
Step 7), and its field mapping enumerates `kind` / `reviewers` / `terminalState` / `iterations`. It
gains one bullet: `minSeverity` = `"low"`, constant, because `/ptp:review-fix` fixes every CONFIRMED
finding in its frozen set without applying a severity floor. This is the field list only — its
severity-filtering behavior and its line 48 prose are untouched (see §8). In the normal case both phases resolve the same value
(same config, same run) and the rule is a no-op; it only bites if config is edited between phases, and
then "what the last phase actually used" is the honest answer. Each phase's own report still names the
threshold it used, per §6(i).

## 8. Prose corrections

| File | Current | Becomes |
|---|---|---|
| `skills/ptp-review-loop/SKILL.md` (frontmatter `description`) | "until zero open findings or the configured iteration cap" | "until zero open findings at or above the configured `review.minSeverity` (default `low` = all severities) or the configured iteration cap" |
| `commands/review-loop.md` (description + body) | "at all severities" / "every finding at all severities (Critical, High, Medium, Low)" | "at or above the configured `review.minSeverity` floor (default `low` — Critical, High, Medium, Low)" |
| `commands/codex-review-loop.md` (description + body) | same pattern | same pattern |
| `commands/review-plan-loop.md` (description + body) | same pattern | same pattern |
| `commands/codex-review-plan-loop.md` (description + body) | same pattern | same pattern |
| `commands/codex-review-prd-loop.md` (description + body) | same pattern | same pattern |
| `skills/ptp/SKILL.md` §"Loop alternatives" | "until zero open findings at all severities or the configured iteration cap (default 5, via `review.maxIterations`)" | adds the `review.minSeverity` floor alongside the existing `review.maxIterations` mention, plus a clause that below-threshold findings are reported but not fixed |
| `README.md` `/ptp:review-loop` bullet | "until zero open findings at all severities or the iteration cap (5)" | "until zero open findings at or above `review.minSeverity` (default `low` = all severities) or the iteration cap (5)" |
| `commands/review-full.md`, `commands/review-plan-full.md`, `commands/review-brainstorm-full.md`, `commands/review-prd-full.md`, `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md` | describe phase convergence without a severity claim | one clarifying clause that a phase converges on findings **at or above** the configured threshold, with below-threshold findings reported; no structural change |

**Two deliberately different documentation promises.** The rows above split into two groups, and the
spec delta carries one scenario for each so an implementation that satisfies the tasks also satisfies
the spec:

- **The five `-loop` commands, the loop skill description, `skills/ptp/SKILL.md`, and `README.md`**
  name the key `review.minSeverity` and its `low` default explicitly — they are where a user goes to
  learn the knob exists.
- **The six `-full` orchestrator files** only say "at or above the configured threshold, with
  below-threshold findings reported". They deliberately do **not** restate the key name, the domain,
  or the default: they delegate the whole loop protocol to `ptp-review-loop`, and duplicating the
  parameter contract in six more files is exactly the drift this repo's single-source-of-truth
  pattern exists to prevent.

**Deliberately not touched:** `commands/review-fix.md:48` ("Fix every CONFIRMED finding — all
severities. Do not filter by severity"). `/ptp:review-fix` runs a single pass over a finding set the
user has already frozen and asked to be fixed; the line correctly describes that pass and is not a
statement about loop convergence. It is left verbatim so the success-criteria grep has exactly one
expected hit. The file is nonetheless edited **once**, elsewhere — the additive `minSeverity` = `"low"`
bullet in its Step 7 marker-field mapping (§7) — because it writes the marker schema this slice
extends. Adding a field-mapping bullet does not touch line 48 and so does not change the grep result.

**Out of scope by slice boundary:** `commands/config.md` and `skills/ptp-config/` (0040_01),
`agents/ptp-review.md` (0040_03), the standalone one-shot reviewers and archive gates (0040_04).

## 9. Verification

- `npx -y openspec validate 0040_02_review-loop-severity-threshold --strict`.
- `grep -rn -i "all severities" --include=*.md . | grep -v "^\./openspec/"` returns exactly one hit:
  `commands/review-fix.md:48`. The `openspec/` exclusion is part of the check, not an aside — the
  0040 slices' own artifacts quote the phrase to describe what they remove, so the unfiltered command
  can never return a single hit.
- `grep -n minSeverity commands/review-plan-full.md skills/ptp-review-brainstorm-full/SKILL.md
  skills/ptp-review-prd-full/SKILL.md commands/review-fix.md` returns at least one hit per file.
- Read-through of the amended step (c) confirming letters (d)–(i) are unshifted and that every
  in-skill `step (x)` cross-reference still points at the step it named before.
