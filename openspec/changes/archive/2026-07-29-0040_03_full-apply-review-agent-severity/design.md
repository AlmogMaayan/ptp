# Design — 0040_03_full-apply-review-agent-severity

The authoritative drill-down. `proposal.md > Design` is the summary.

## 1. Why the workflow reviewer needs its own edit at all

`skills/ptp-review-loop/SKILL.md` is the shared loop protocol behind the six `-loop` commands and the
`-full` orchestrators. `agents/ptp-review.md` is **not** one of its consumers. It names the shared skill
exactly twice — once in Preconditions to borrow the `MAX_ITERATIONS` *Resolution* section, once in Hard
rules to repeat that borrowing — and otherwise restates the loop in its own prose:

| Shared-skill concept | Where `agents/ptp-review.md` restates it |
|---|---|
| per-iteration review pass | Phase 1 bullet **Review** |
| step (c1) manual-check / tests-required drop | Phase 1 bullet **Filter** |
| step (d) rejection carry-over | Phase 1 bullet **Carry-over** |
| step (e) confirm | Phase 1 bullet **Confirm** |
| step (g) fix pass | Phase 1 bullet **Fix** |
| step (h) verify | Phase 1 bullet **Verify** |
| step (f) exit check + cap | Phase 1 bullet **Terminate** |
| the whole loop again, for the reviewer agent | Phase 2 bullet list |

0040_02 edited the shared skill's step (c). None of the rows above changed as a result. Hence the
divergence: today, a repo with `review.minSeverity = critical` gets threshold-scoped convergence from
`/ptp:review-full` and unscoped convergence from `/ptp:full-apply`, on the same change.

## 2. Consumed contract (frozen inputs from 0040_01 / 0040_02)

This slice is a **consumer only** and copies, rather than re-decides, all of:

- **Key and domain** (0040_01): `review.minSeverity`, JSON shape `{ "review": { "minSeverity": "<enum>" } }`,
  domain `low | medium | high | critical`, default `low`, strict writer / forgiving layered reader.
- **Resolution algorithm** (0040_02 §3): global `~/.claude/ptp/config.json` then project
  `<repo>/.claude/ptp/config.json`, project overriding key-by-key; case-insensitive read canonicalized to
  lowercase; a layer that is missing / unparseable / key-less / non-string / out-of-domain is ignored and
  the prior valid value stays in force; never throw, never STOP; resolved once and held.
- **Lattice and fail-safe** (0040_02 §2): `Low(1) < Medium(2) < High(3) < Critical(4)`; in scope iff
  `rank(finding) >= floor`; absent or unrecognized severity → **in scope**.
- **Ordering** (0040_02 §4): the manual-check / tests-required drop runs **before** the severity
  partition.
- **Bucket semantics** (0040_02 §5): never confirmed, never fixed, never appended to the rejection
  carry-over, never counted toward convergence, re-derived per iteration, never persisted.
- **Non-silence** (0040_02 §6): the effective threshold is always named, and below-threshold findings are
  always listed with their severity and an explicit unconfirmed marker, rendering `None` when empty.
  **Surface mapping.** 0040_02 §6 names three surfaces; this agent has different ones, so the *guarantee*
  is copied while the *carriers* are remapped: §6(i)'s loop-start threshold line becomes the always-emitted
  `minSeverity` return field (§3.5), §6(iii)'s terminal listing becomes the `notes` listing (§3.5), and
  §6(ii)'s per-iteration below-threshold **count has no analog** — the agent keeps no `per_iteration_summary`
  and renders no per-iteration table, returning a single JSON object per run. Nothing is dropped: the same
  findings are still named, once per phase, from each phase's last completed review pass.

If 0040_01/0040_02 land a different key name or domain, only the resolution bullet added here follows it.

## 3. Edit map for `agents/ptp-review.md`

### 3.1 Preconditions — one new bullet

Placed **immediately after** the existing `MAX_ITERATIONS` bullet and before the `{ main, reviewer }`
bullet, so the two config-derived constants are resolved side by side and a reader who knows one finds
the other:

> **Resolve `MIN_SEVERITY` per the `ptp-review-loop` skill's *Resolution* section** (layered
> `review.minSeverity`: global then project; the four values `low` / `medium` / `high` / `critical`
> matched case-insensitively and canonicalized to lowercase; any missing file / missing key / parse
> error / invalid value → keep the prior value, ultimately the default `low`; never crash, never STOP
> over a config typo). Resolve it **once** at the start of the run and hold it fixed. **Both phases use
> the same value** — unlike `MAX_ITERATIONS`, which gives each phase its own independent cap, the
> threshold is a single run-wide floor. `low` (the default) admits every severity, which is this agent's
> pre-existing behavior. This is the same threshold the interactive `/ptp:review-full` path uses, so the
> workflow path and the interactive path agree.

**Why one shared value rather than a per-phase re-read.** `MAX_ITERATIONS` is per-phase because each
phase genuinely gets its own budget. A threshold is not a budget: two phases converging against
different floors would make the returned single `minSeverity` field a lie, and the agent's own report
could not name one honest threshold. One resolution, one value.

### 3.2 Phase 1 — the `Filter` bullet becomes two ordered parts

Current:

> - **Filter:** drop findings whose only remedy is "verify by hand" / "add a test" (these do NOT count
>   against convergence). A finding that names a real defect AND mentions a missing test stays.

Becomes a two-part filter under one bullet, preserving the existing sentence verbatim as part 1 (so the
manual-check rule is not accidentally reworded) and adding part 2:

1. **Manual-check drop** — the existing sentence, unchanged.
2. **Severity partition** — rank each surviving finding on `Low < Medium < High < Critical`. Findings at
   or above `MIN_SEVERITY` are **in scope** and continue to Carry-over / Confirm / Fix / Terminate.
   Findings below it go to a **below-threshold bucket**: reported, never confirmed, never fixed, never
   added to the carry-over rejection list, never counted toward convergence. A finding whose severity is
   absent or unrecognized is **in scope** (fail-safe). The bucket is re-derived from each iteration's
   fresh review and never persisted.

Part 1 must precede part 2 so a pure "add a test" suggestion is dropped once, not additionally reported
as below threshold.

**Why extend the existing bullet rather than insert a new one.** The agent's bullets are named, not
lettered, so a new bullet would not shift cross-references the way 0040_02 §4 had to worry about. The
reason here is different and simpler: the bullet already exists to express "surfaced but removed from the
convergence count and the fix pass", which is precisely what a below-threshold finding needs. Two bullets
expressing the same idea would invite them to drift apart.

### 3.3 Phase 1 — three qualified bullets

| Bullet | Qualification |
|---|---|
| **Confirm** | "for each **in-scope** candidate finding…" |
| **Fix** | "edit source files inline for confirmed **in-scope** findings only" |
| **Terminate** | "zero confirmed **in-scope** findings → Phase 1 DONE" |

The cap half of **Terminate** (`MAX_ITERATIONS + 1`th iteration → `PHASE1_CAP`, do not start Phase 2) is
untouched. **Carry-over** and **Verify** need no qualification: below-threshold findings never reach
either.

### 3.4 Phase 2 — same partition, fresh bucket

Phase 2's bullet list gets two added sentences. The first: the same two-part filter and the same in-scope
qualification apply, with a fresh below-threshold bucket (Phase 1's bucket does not carry over, matching
the existing "Phase 1 rejections do NOT carry over" rule). The second states the reviewer-side rule below —
that a Codex reviewer is still asked for findings at every severity and the agent partitions what comes
back — so that rule is normative agent text, not merely rationale living in this design.

**The Codex reviewer is not asked to filter.** The closed-book prompt piped to `codex exec -s read-only`
is unchanged: the reviewer reports at every severity, and the agent partitions what comes back. Two
reasons — a reviewer told to suppress low-severity findings could not have them reported at all
(violating §2's non-silence), and prompt-level suppression is unverifiable, whereas an agent-side
partition is deterministic.

### 3.5 Return value

```
{ terminalState, superpowersFixes, codexFixes, openFindings, minSeverity, notes }
```

| Field | Change |
|---|---|
| `terminalState` | unchanged, same three-value enum |
| `superpowersFixes` / `codexFixes` | unchanged — they count **confirmed in-scope** fixes, which is what they already counted; below-threshold findings are never fixed, so nothing is double-counted |
| `openFindings` | unchanged meaning: open **in-scope** findings. Explicitly stated so a future reader does not fold the below-threshold bucket into it and quietly change the gate's arithmetic |
| `minSeverity` | **new** — the effective resolved threshold, lowercase canonical (`"low"` / `"medium"` / `"high"` / `"critical"`), never the raw config text. Always emitted, including at the default |
| `notes` | **extended** — must carry a `Below threshold — not blocking convergence (minSeverity = …)` listing |

**The `notes` listing.** One line per below-threshold finding, from the **last completed review pass of
each phase that ran** (the same snapshot source 0040_02 §6(iii) uses), each carrying its severity label
and the literal marker `(unconfirmed)`; the literal word `None` when the bucket is empty — which is every
run at the default `low`. Example:

```
Below threshold — not blocking convergence (minSeverity = high)
  - [Medium] src/foo.ts:42 — "error path swallows the cause" (unconfirmed)
  - [Low]    src/bar.ts:7  — "variable name is misleading" (unconfirmed)
```

`notes` is the agent's only free-text channel and is already its established non-silent surface: the
Codex mode-skip is reported there (`Codex phase skipped (mode=…)`), and `skills/ptp-full-apply/SKILL.md`
already promises to surface that `notes` line per story "so the skip is never silent at the run level".
Reusing it costs no new schema field and inherits an existing surfacing guarantee.

**Composition rule — the two `notes` messages are additive, never mutually exclusive.** Because one string
now carries two independent non-silent messages, the agent MUST emit **both** whenever both apply: a
mode-skipped run at a raised threshold renders the `Codex phase skipped (mode=…)` line **and** the
`Below threshold — not blocking convergence (minSeverity = …)` listing, on separate lines, with the
mode-skip line first (it explains which phases ran, and so frames the listing that follows). Neither
message may replace, truncate, or suppress the other — the below-threshold listing is emitted on every
run, so without this rule the far more common mode-skip line could silently crowd it out and defeat the
guarantee this slice exists to extend to the workflow path.

### 3.6 Hard rules

One added rule: **never fix a below-threshold finding** — the mirror of the existing "never fix an
unconfirmed finding". The existing `MAX_ITERATIONS` hard rule gains a parallel sentence naming
`MIN_SEVERITY` as a single run-wide floor resolved once per the `ptp-review-loop` skill, matching the
interactive `/ptp:review-full` path.

## 4. `workflows/ptp-full-apply.js`

One change, in `REVIEW_SCHEMA` (currently lines 73-91):

```js
    openFindings: { type: 'integer' },
    minSeverity: { type: 'string' },   // NEW — effective review.minSeverity floor the review ran at.
    notes: { type: 'string' },
  },
  required: ['terminalState'],
```

- **Why the schema at all:** the returned object is structured output constrained by this schema. A field
  the schema does not declare is not guaranteed to survive the boundary, so the agent could return
  `minSeverity` and the report would never see it.
- **Optional, not required.** `required` stays `['terminalState']`. An agent that omits the field (an
  older cached agent, a resumed run journalled before this change) must not fail the story; absence reads
  as `"low"`, matching 0040_02's absent-means-`low` marker rule.
- **Plain `string`, not an `enum`.** The `terminalState` enum is load-bearing — the gate keys on it. This
  field is display-only. A stricter enum here would let a malformed value fail an otherwise converged
  story, trading a cosmetic defect for a halted run. The comment above the `terminalState` property
  already draws exactly this "machine enum values are load-bearing" line; this field sits on the other
  side of it.
- **Everything else untouched:** the `terminalState` enum values, the `!== 'BOTH_PHASES_DONE'` gate at
  line 185, the halt record shape, the telemetry timing entries, and `APPLY_SCHEMA`.

The script performs no rendering — it returns `{ results, halted, total }` with each story's full
`review` object, so the new field reaches the report as soon as the schema admits it.

## 5. `skills/ptp-full-apply/SKILL.md` — the terminal report

The three-bucket report and the per-story outcome table are prose in this skill (`## Terminal report`,
report item 2), not in the script. Two edits:

1. **Outcome table columns** gain the story's `minSeverity` beside `terminalState` — rendered as `low`
   when the field is absent, so a resumed or older run reads as the default rather than blank.
2. **The never-silent `notes` rule** (which today names only the mode-skip line) is extended: when a
   story's `notes` carries a `Below threshold — not blocking convergence` listing, surface it in that
   story's row too. Rationale: at a raised threshold a story can reach `BOTH_PHASES_DONE` with real
   unfixed High findings, and the run continues to the next story. The bucket count is the only signal
   distinguishing "clean" from "clean above the floor".

Bucket membership is **unchanged** — `processed` / `applied (review pending)` / `never-started` are still
derived purely from `terminalState` and `halted`. A raised threshold changes what converged *means*, never
which bucket a story lands in.

## 6. What this slice does not touch

| Territory | Owner |
|---|---|
| `skills/ptp-review-loop/SKILL.md`, `commands/review-loop.md`, `commands/codex-review-loop.md`, `commands/review-plan-loop.md`, `commands/codex-review-plan-loop.md`, `commands/codex-review-prd-loop.md` | 0040_02 |
| `commands/config.md`, `skills/ptp-config/` | 0040_01 |
| `commands/review.md`, `commands/review-plan.md`, `skills/ptp-review-brainstorm/`, `skills/ptp-review-prd/`, `codex-review*`, `commands/archive.md`, `skills/ptp-archive-and-deploy/` | 0040_04 |
| `commands/review-fix.md` | deliberately unchanged by 0040_02; unchanged here |

`agents/ptp-apply.md`, `commands/full-apply.md`, and `commands/full.md` are also untouched: the apply
agent has no review loop, and the two commands delegate their report rendering to
`skills/ptp-full-apply/SKILL.md`.

## 7. Verification

1. `npx -y openspec validate 0040_03_full-apply-review-agent-severity --strict`.
2. `git diff --name-only` lists exactly `agents/ptp-review.md`, `workflows/ptp-full-apply.js`,
   `skills/ptp-full-apply/SKILL.md` — and nothing else. This change folder does **not** appear: `/openspec/`
   is gitignored in this repo (`.gitignore:24`), so the OpenSpec artifacts are never part of the diff and
   the expected output is exactly three paths.
3. `node --check workflows/ptp-full-apply.js` — the file is an ES module executed in the workflow
   sandbox; a syntax error would break every `/ptp:full-apply` run.
4. `grep -n "required: \['terminalState'\]" workflows/ptp-full-apply.js` still matches, and the
   `terminalState` enum line is byte-identical in the diff.
5. Clause-by-clause read of the amended `agents/ptp-review.md` against
   `openspec/changes/0040_02_review-loop-severity-threshold/design.md` §§2, 3, 4 (ordering only), 5 —
   confirming identical resolution, identical lattice and fail-safe direction, identical filter ordering,
   and identical bucket semantics.
