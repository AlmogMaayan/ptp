# Design — 0040_01_review-min-severity-config

`proposal.md > Design` is the summary. This file is the substance: exact edit sites, the derivation
order between them, and the reasoning behind the two non-obvious choices (spec-capability placement
and case-strictness).

## 1. Surface map

Four files change. Nothing else in the repository is touched.

| # | File | What changes | Why it is the right file |
|---|---|---|---|
| 1 | `skills/ptp-config/SKILL.md` | Registry entry + 7 enumeration sites | Single source of truth for the parameter set |
| 2 | `commands/config.md` | Frontmatter description, prose enumeration, one hard rule | The thin command must not contradict the skill |
| 3 | `skills/ptp-review-loop/SKILL.md` | New `## Resolution` sub-block | Where `review.maxIterations` already resolves |
| 4 | `README.md` | New `review.*` subsection, JSON example, `/ptp:config` counts | The user-facing Configuration reference |

Deliberately **not** touched, and each one is a place a careless implementation would drift into:

- `skills/ptp-review-loop/SKILL.md`'s convergence rule, terminal states, `## In-conversation state`
  table, and `## Hard rules` — the resolver is additive; `MAX_ITERATIONS` gains no sibling loop
  variable in this slice, because there is no loop step to hold one.
- `commands/review-loop.md`, `commands/codex-review-loop.md`, `commands/review-plan-loop.md`,
  `commands/codex-review-prd-loop.md` — the four files carrying "zero open findings at all
  severities". Changing that phrase is `0040_02`'s job and only `0040_02`'s.
- `agents/ptp-review.md` (`0040_03`), the standalone `/ptp:review*` commands and
  `skills/ptp-archive-*` (`0040_04`).
- `openspec/specs/review-loop/spec.md` — see §4.
- `plugin.json`, `marketplace.json`, `README.md`'s version-history table.

## 2. Value model and the rank table

The four values are the exact severity labels the ptp reviewers already emit (Critical / High /
Medium / Low), lowercased. They are **ordered**:

| Value | Rank | In-scope severities |
|---|---|---|
| `low` *(default)* | 1 | Low, Medium, High, Critical |
| `medium` | 2 | Medium, High, Critical |
| `high` | 3 | High, Critical |
| `critical` | 4 | Critical |

**The predicate is `rank(finding.severity) >= rank(minSeverity)`.** This is the single most
important sentence in the slice, because three separate downstream slices (`0040_02`, `0040_03`,
`0040_04`) will implement against it
and the parameter's name (`min…`) is the kind of name that invites an equality reading. It is
therefore stated three times, on purpose, in three registers: normatively in the spec delta (with its
own scenario), operationally in the resolver block, and in plain language in the README table.

`low` is the default precisely because rank 1 admits every severity, making the unset case provably
identical to today's "all severities" behavior — the same argument `review.maxIterations = 5` and
`parallel.mode = off` were chosen on.

## 3. Writer surface (edit sites 1 and 2)

### 3.1 Registry entry

Inserted into the `parameters = [...]` array **immediately after `review.maxIterations`**, so the two
`review.*` keys read as a pair:

```
{
  key:      "review.minSeverity",
  label:    "Lowest severity to handle",
  jsonPath: ["review", "minSeverity"],
  kind:     "enum",
  values: [
    { value: "low",      desc: "Handle low and above — every severity (default; today's behavior)" },
    { value: "medium",   desc: "Handle medium and above; low findings are out of scope" },
    { value: "high",     desc: "Handle high and above" },
    { value: "critical", desc: "Handle critical findings only" }
  ],
  default: "low"
}
```

Array position is cosmetic to the flow (which is data-driven) but load-bearing to the menu ordering,
which the spec's menu enumeration must match.

### 3.2 The seven enumeration sites inside `skills/ptp-config/SKILL.md`

The config spec already makes drift here a **spec violation** ("no entry present in one enumeration
and absent from another"), so these are not optional:

1. The `parameters = [...]` array (§3.1).
2. The parameter-menu count sentence — "The registry currently holds eleven entries" → **twelve**.
3. The Step-2 numbered menu — a new item `**Lowest severity to handle** (review.minSeverity)`,
   positioned to match the array order (i.e. directly after *Max review-loop iterations*), which
   renumbers the seven entries below it.
4. The Step-3 parent-shape rule — the `review` bullet becomes "For `review.maxIterations` or
   `review.minSeverity` (they share the same `review` parent): …", mirroring the existing wording for
   the shared `codex`, `telemetry`, and `parallel` parents.
5. A Step-4 `kind = enum` subsection for `review.minSeverity`, in the same shape as the existing five
   enum subsections, listing the four values with their descriptions, stating that free-form values
   are rejected and re-prompted, **and** carrying the not-yet-consumed note (§6).
6. The Step-5 parent-creation clause — `review` creation now covers both `review.*` keys.
7. The error-handling table — a row for an out-of-enum `review.minSeverity` selection (*Not offered —
   the enum menu only presents the four valid values*), and the existing `review` non-object /
   `review` absent rows extended to name both keys.

Plus the **hard rules** list: "Never write an out-of-enum value for `review.minSeverity`." That is
eight touch points in one file; the acceptance check is a `grep -c` for `minSeverity` in the file
reconciled against this list, not a visual scan.

### 3.3 `commands/config.md`

Three touch points: the frontmatter `description:` parameter list, the body's parenthetical
enumeration plus its "eleven in all" count, and a new hard rule mirroring the skill's. The command
file must never enumerate a different set from the skill.

## 4. Reader surface (edit site 3), and where its spec requirement lives

### 4.1 Placement in the file

A sibling block inside `## Resolution`, after the `maxIterations` pseudocode and its
forgiving-reader paragraph. Co-location is deliberate: `0040_02` will consume the value inside this
same skill, and a resolver that already sits where the consumer will be added keeps that slice purely
additive. Housing the resolver anywhere else would force `0040_02` to *move* it.

### 4.2 Resolution algorithm

```
minSeverity = "low"                                  # default
for path in [ ~/.claude/ptp/config.json,             # global first
              <repo>/.claude/ptp/config.json ]:      # then project (overrides)
    if file exists and parses as JSON
       and obj.review?.minSeverity, trimmed, is exactly one of
           "low" | "medium" | "high" | "critical":
        minSeverity = that value
# any missing file / missing key / parse error / invalid value → leave the prior value
# (ultimately "low" if nothing valid is found) — never throw, never STOP
```

Structurally identical to the `maxIterations` block: two layers, project last, per-layer independent
evaluation, ultimate default only when no layer was valid. The one substantive difference is the
validity predicate — set membership rather than `is a positive integer (>= 1)`.

### 4.3 Why the spec requirement goes under `config`, not `review-loop`

`review.maxIterations` has its resolution requirement in `openspec/specs/review-loop/spec.md`
("Review-loop iteration cap resolved from layered config"), so the naive mirror would put this one
there too. It goes under `config` instead, for one reason: **`0040_02` needs the `review-loop`
capability uncontended.**

`0040_02` will MODIFY the review-loop convergence contract to consume the threshold. If this slice
also wrote into `review-loop`, two slices of the same epic would carry deltas against the same
capability — and, likely, against the same requirement — creating a merge-order dependency between
otherwise independent artifacts and a real chance of one slice's archive silently reverting the
other's text. Under `config`, this slice's delta is strictly additive to a capability `0040_02`–`04`
have no reason to touch.

The placement is also honest on its own terms: in *this* slice the resolver has no consumer, so what
is being specified is a config key's schema and how it resolves — a `config` concern. When `0040_02`
attaches it to convergence, that behavioral coupling becomes a `review-loop` requirement, authored
there.

The **prose** still lives in `skills/ptp-review-loop/SKILL.md` (§4.1). Spec capability and file
location are independent axes here, and this is not the first place they diverge — the `config`
capability already specifies reader behavior for `telemetry.port`, whose prose lives in
`skills/ptp-telemetry/SKILL.md`.

### 4.4 Case-strict, whitespace-tolerant

Trim, then compare case-**sensitively** against the four lowercase strings. `"High"`, `"HIGH"`,
`"Critical"` are invalid layers and are ignored.

- **Consistency:** every ptp enum editor writes "exactly the selected string (verbatim, lowercase)",
  so a non-lowercase value can only arrive by hand edit. No existing ptp enum resolver promises
  case-folding.
- **Fail-safe direction:** an ignored layer falls back to an earlier layer or ultimately to `low` —
  toward handling *more* findings. A case-folding reader that got the fold subtly wrong could fail
  the other way, silently suppressing findings the user never asked to suppress. Given the three
  consumers, "wrong in the direction of doing more review" is unambiguously the right failure mode.
- **Whitespace is different:** `" high "` is a formatting artifact with no alternative meaning, and
  `codex.model` already trims. Trimming costs nothing and hides no intent.

## 5. Derivation order

The edits are near-independent, but one ordering minimises rework:

1. **Registry entry** (`skills/ptp-config/SKILL.md` §3.1) — fixes the exact key, label, values, and
   descriptions.
2. **The seven enumeration sites** in the same file — mechanical once (1) is fixed; doing them first
   means copying a not-yet-final label seven times.
3. **`commands/config.md`** — must quote (1)'s vocabulary.
4. **Resolver** (`skills/ptp-review-loop/SKILL.md`) — independent of 1–3 but must agree on the value
   set; written after so there is one source to copy from.
5. **README** — written last; it summarises 1–4 and is the easiest place to describe something that
   was later changed.
6. **Spec delta** — may be written at any point, but reconciled against the final text of 1–5.

## 6. The inertness guarantee, and how it is stated

`0034_01` is the precedent: it shipped `parallel.*` with "no command reads either key … the sole
user-visible difference is two extra parameters in `/ptp:config`'s menu", and that framing is why
nobody mistook it for a live feature. The same sentence pattern appears here in **three** places, and
its absence anywhere is a review finding:

- the Step-4 enum subsection in `skills/ptp-config/SKILL.md` (the writer's point of use);
- the `## Resolution` block in `skills/ptp-review-loop/SKILL.md` (the reader's point of definition);
- the README subsection (the user's point of discovery).

Each names `0040_02` as the first consumer so the note has an expiry condition rather than becoming
permanent stale text.

## 7. Verification strategy

The repository has **no test framework** — no `package.json`, no `tests/` — and every artifact here is
prose. Verification is therefore by targeted grep and by diff, and the tasks are written to be
checkable that way:

- **Positive:** `minSeverity` appears in exactly the four intended files (plus this change folder),
  with the expected per-file occurrence counts.
- **Negative (the load-bearing check):** `minSeverity` appears in **no** convergence, verdict, or
  archive-gate prose — nothing in `commands/review*.md`, `commands/codex-review*.md`,
  `agents/ptp-review.md`, or the archive skills.
- **Diff:** the four "zero open findings at all severities" sentences are byte-identical to `HEAD`.
- **Enumeration parity:** every count sentence reads twelve; every list contains `review.minSeverity`.
- **Validation:** `npx -y openspec validate 0040_01_review-min-severity-config --strict`.

## 8. Rollback

Four additive prose edits with no consumer and no data on disk. Rollback is `git revert` of the
commit; nothing has read the key, nothing has written a file whose shape depends on it, and a config
file that already carries `review.minSeverity` is simply an unknown key that every ptp reader already
ignores by construction. There is no migration in either direction.
