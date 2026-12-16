# 0040_01_review-min-severity-config

## Why

ptp's review loops converge only at "zero open findings **at all severities**", so a run cannot stop
spending iterations on Low findings even when the user does not want them fixed. This slice adds the
configuration parameter that expresses "the lowest severity worth handling" — the foundation the three
consumer slices of epic `0040` (`0040_02`, `0040_03`, `0040_04`) all read.

## What Changes

- Add a new layered config parameter **`review.minSeverity`** — enum `low` | `medium` | `high` |
  `critical`, default **`low`** — at JSON path `["review","minSeverity"]`, alongside the existing
  `review.maxIterations` under the same `review` parent.
- Define it as a **threshold**: a finding is in scope when its severity ranks at or above the
  configured value (`low`=1 < `medium`=2 < `high`=3 < `critical`=4). Default `low` means "handle low
  and above" — every severity — which is exactly today's behavior.
- Add `review.minSeverity` to the `/ptp:config` parameter registry (`skills/ptp-config/SKILL.md`) and
  to every enumeration that repeats the registry — the count sentence, the selection menu, the
  value-selection subsections, the parent-shape rules, the error table, the hard rules, and
  `commands/config.md` (registry count eleven → **twelve**).
- Add the **layered resolution** contract to `skills/ptp-review-loop/SKILL.md` `## Resolution`,
  immediately after `review.maxIterations`, with the identical global-then-project precedence and the
  identical forgiving-reader posture.
- Document the parameter in `README.md`'s Configuration section (a new `review.*` subsection, the
  `review` block added to the JSON example, and the eleven → twelve edits).
- **No review-behavior change.** No review loop, review agent, verdict, or archive gate reads the key
  in this slice. With the key unset — and with it set to anything — every review loop's findings,
  convergence decision, iteration count, verdict, and gate outcome are byte-identical to today. The
  sole user-visible difference is one extra parameter in `/ptp:config`'s menu (and the docs that
  describe it), exactly as `0034_01` framed its own inert `parallel.*` keys. Not breaking.

## Context

ptp reads an optional JSON config from two layers, project overriding global key-by-key
(`~/.claude/ptp/config.json`, then `<repo>/.claude/ptp/config.json`). Two surfaces exist per
parameter: the **writer**, the interactive editor specified in `skills/ptp-config/SKILL.md` and
`commands/config.md`, which is STRICT (invalid input is rejected and re-prompted, never written); and
the **reader**, the resolver that a consuming skill owns, which is FORGIVING (an invalid layer is
ignored, resolution never throws and never STOPs). `review.maxIterations` — the parameter this slice
mirrors — has its writer in `skills/ptp-config/SKILL.md` and its reader in
`skills/ptp-review-loop/SKILL.md` `## Resolution`, and both files explicitly document the
strict/forgiving complementarity as deliberate.

The gap is that severity is not configurable at all. Every review loop treats all four severities as
fix-worthy: `commands/review-loop.md`, `commands/codex-review-loop.md`,
`commands/review-plan-loop.md`, and `commands/codex-review-prd-loop.md` each define convergence as
"zero open findings at all severities", and `skills/ptp-review-loop/SKILL.md` resolves only
`MAX_ITERATIONS` from config. A user who considers Low findings noise has no lever except reading
every finding and rejecting it by hand, once per iteration.

This slice closes only the *definition* half of that gap. It follows the precedent set by
`0034_01`, which added `parallel.mode` / `parallel.maxConcurrency` as a **deliberately inert**
contract — registry, resolver, and docs, with no consumer — so that the consumer slices could land
against a frozen, already-reviewed key name and semantics.

Part of splitting "add a lowest-severity-to-fix config setting for plan and code reviews" into slices
0040_01_review-min-severity-config, 0040_02_review-loop-severity-threshold,
0040_03_full-apply-review-agent-severity, 0040_04_standalone-review-verdict-threshold. This is the
foundation slice (no dependencies).

## Goals

- A user can run `/ptp:config`, select **"Lowest severity to handle"**, and write one of exactly four
  values — `low`, `medium`, `high`, `critical` — into `["review","minSeverity"]` in either the global
  or the project config, with every other key in that file preserved.
- The editor never writes a value outside that set, and never creates a second `review` parent when
  `review.maxIterations` is already present.
- The resolution contract is specified such that: project overrides global; an invalid or missing
  layer is ignored rather than resetting the value; and `low` applies only when no layer supplies a
  valid value.
- The threshold semantics are specified as `rank(finding) >= rank(minSeverity)` with a normative rank
  table, so no consumer slice can implement it as equality.
- `README.md` documents the key, its four values, its default, its layered resolution, and — plainly
  — that no command reads it yet.
- Every enumeration of the parameter registry lists the same twelve parameters.

## Non-goals

- **Changing any review loop's filtering, convergence, or iteration behavior.** `ptp-review-loop`'s
  convergence rule ("zero open findings at all severities") is untouched in this slice; that is
  `0040_02`.
- Changing the `ptp-review` agent or the `/ptp:full-apply` review path — that is `0040_03`.
- Changing standalone reviewer verdicts (`/ptp:review`, `/ptp:review-plan`, `/ptp:review-brainstorm`,
  `/ptp:review-prd`) or the `/ptp:archive` gates — that is `0040_04`.
- Renaming, re-scoping, or adding to the value set. The key is `review.minSeverity`; the values are
  `low|medium|high|critical`. Downstream slices depend on both being frozen.
- Any per-invocation switch (a `severity:` token analogous to `fast:` / `parallel:`). Config only.
- Any environment-variable fallback.
- Changing `review.maxIterations` in any way.

## Alternatives considered

1. **A numeric rank (`review.minSeverityRank: 1..4`), integer kind.** *Tradeoff:* reuses the existing
   integer validation path and makes ordering self-evident. *Rejected:* the stored value stops
   matching the vocabulary the reviewers actually emit (Critical/High/Medium/Low), so every one of the
   three consumer slices would need a rank↔name translation table anyway; a config file reading `3`
   is opaque to the human editing it; and the downstream slices are already specified against the
   names. Risk of divergent translation tables across four slices outweighs the small validation
   saving.
2. **A per-severity allow-list (`review.severities: ["high","critical"]`).** *Tradeoff:* strictly more
   expressive — permits non-contiguous sets. *Rejected:* there is no demand for a non-contiguous set;
   it introduces an array-kind value with no precedent in the registry (every existing parameter is
   enum, integer, or string), which materially complicates both the strict merge-write and the
   forgiving reader (what does a partially-valid array resolve to?); and it makes all three consumer
   slices harder. A threshold is the semantic that was actually asked for.
3. **Define the key but house the resolver in a new skill.** *Tradeoff:* leaves `ptp-review-loop`
   untouched until something consumes the value. *Rejected:* it breaks the one-place-per-resolution
   convention — `review.maxIterations` resolves inside `ptp-review-loop` — and would force `0040_02`
   to *move* the resolver, converting a purely additive slice into a refactor with a larger blast
   radius.
4. **Skip the foundation slice; let `0040_02` define and consume the key together.** *Tradeoff:* one
   fewer slice. *Rejected:* the epic has three independent consumers (`0040_02`, `0040_03`,
   `0040_04`); defining the key inside the first consumer would make the other two depend on a slice
   whose scope is mostly unrelated to them, and would deny the key name/semantics a review pass of
   their own before three slices are written against them.

## Design

**Value model.** `review.minSeverity` is an enum over the four severity labels the ptp reviewers
already emit, compared by rank:

| Value | Rank | Meaning |
|---|---|---|
| `low` *(default)* | 1 | Handle low and above — every severity. Today's behavior. |
| `medium` | 2 | Handle medium, high, critical. Low is out of scope. |
| `high` | 3 | Handle high and critical. |
| `critical` | 4 | Handle critical only. |

A finding is in scope when `rank(finding.severity) >= rank(minSeverity)` — a **floor**, never an
equality test.

**Writer surface** (`skills/ptp-config/SKILL.md`, `commands/config.md`). One new registry entry:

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

It shares the **existing `review` parent** with `review.maxIterations`, so it reuses that parent's
shape-validation rule (`review` present but not an object → STOP without overwriting) and its
parent-creation clause (`review` absent → created as `{}`) rather than introducing a second copy —
exactly as `telemetry.retentionDays` joined the `telemetry` parent in `0032_04`. The count sentence,
the step-2 menu, the enum value-selection subsections, the step-3 parent-shape list, the step-5
parent-creation clause, the error-handling table, and the hard rules each gain the entry, along with
`commands/config.md`'s frontmatter description, prose enumeration, and hard rules — the config spec
already requires those enumerations to stay in lockstep.

**Reader surface** (`skills/ptp-review-loop/SKILL.md` `## Resolution`). A sibling block to the
existing `maxIterations` pseudocode, same two layers, same precedence, same forgiving posture:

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

The block is explicitly labelled **resolved but not consumed**, naming `0040_02` as the first
consumer, so a reader of the skill cannot mistake the resolver for a live filter.

**Case handling.** Values are trimmed but compared **case-sensitively** against the lowercase set —
`"High"` is an invalid layer and is ignored. This matches every other ptp enum, whose editor writes
"exactly the selected string (verbatim, lowercase)", and it fails in the safe direction: an ignored
layer leaves the earlier layer's value or ultimately the default `low`, i.e. it degrades toward
handling *more* findings, never toward silently dropping them.

**Strict/forgiving complementarity.** As with `review.maxIterations` and `telemetry.root`, the
editor's writable set is a subset of what the resolver accepts (the four canonical lowercase strings;
the resolver additionally tolerates hand-edited surrounding whitespace), and the two surfaces diverge
in posture: the editor rejects and re-prompts so an
invalid value is never written; the resolver ignores an invalid layer and continues. Neither is
aligned to the other — softening the editor would write useless values; hardening the resolver would
break its never-STOP contract.

**Docs** (`README.md`). A new `### review.maxIterations and review.minSeverity` subsection under
Configuration (the `review` block has no subsection today), a `review` block added to the top-level
JSON example, and the `/ptp:config` subsection's eleven → twelve count plus the new enum entry in its
value-kind list.

## Risks & edge cases

- **A doc reader assumes it works today.** Highest-likelihood risk of an inert slice. *Handled:* the
  README subsection, the registry entry's surrounding note, and the resolver block each state that no
  command reads the key until `0040_02`, reusing `0034_01`'s "deliberately inert" phrasing.
- **A consumer slice implements `==` instead of `>=`.** *Handled:* the rank table is normative in the
  spec delta with a dedicated scenario, not merely prose in a skill.
- **Enumeration drift** — five sites repeat the parameter count/list, and the config spec already
  makes drift a spec violation. *Handled:* a dedicated task enumerating every site, and a scenario
  asserting all enumerations list the same twelve.
- **A pre-existing non-object `review` value** (e.g. `{"review": "x"}`). *Handled:* unchanged — the
  existing parent-shape rule already STOPs without overwriting, and `review.minSeverity` reuses it.
- **`review.maxIterations` already set.** *Handled:* the merge-write sets only the targeted key;
  `maxIterations` survives as a sibling. Covered by a scenario.
- **A hand-edited value outside the set, or wrong case, or wrong type** (`"none"`, `"High"`, `3`,
  `true`, `null`). *Handled:* the layer is ignored; the prior valid layer or `low` stands; nothing
  throws.
- **Setting the value has no effect and the user reports a bug.** Accepted and mitigated by docs
  only; this is the deliberate cost of a contract-first slice.
- **Empty/whitespace-only config file, missing file, missing directory.** *Handled:* unchanged
  existing behavior (treat as `{}`, create on write).

## Impact

- **Spec capability affected:** `openspec/specs/config` — one MODIFIED requirement (*Interactive
  config editor command*, whose text hard-codes "eleven parameters" and enumerates them) and two
  ADDED requirements (editor value selection; layered resolution). Requirement count 9 → 11.
- **`openspec/specs/review-loop` is deliberately NOT touched.** The resolution contract is specified
  under `config` because in this slice it is a config-schema-and-resolution contract with zero
  consumers; the `review-loop` capability is left clean for `0040_02` to MODIFY when it wires
  consumption into the convergence rule. This is a deliberate divergence from where
  `review.maxIterations`'s resolution requirement lives, taken to avoid two slices of the same epic
  contending over the same requirement.
- **Files modified:** `skills/ptp-config/SKILL.md`, `commands/config.md`,
  `skills/ptp-review-loop/SKILL.md`, `README.md`.
- **Backwards compatibility:** fully compatible. The key is optional, its default reproduces current
  behavior exactly, and no command reads it. Existing config files are unaffected.
- **Telemetry:** none — no new run, span, or ledger field.
- **Migration:** none.
- **Docs:** README Configuration section only. No version-history row is added by this slice (the
  epic's row lands with its final slice), and `plugin.json` / `marketplace.json` are untouched.

## Success criteria

- `skills/ptp-config/SKILL.md` contains a `review.minSeverity` registry entry with exactly the four
  values and `default: "low"`, and **every** enumeration in that file plus `commands/config.md` says
  twelve and lists it.
- `skills/ptp-review-loop/SKILL.md` `## Resolution` contains a `review.minSeverity` block with
  global-then-project precedence, the forgiving-reader paragraph, the rank table, and an explicit
  not-yet-consumed note naming `0040_02`.
- `README.md` documents the key's type, default, four values, precedence, forgiving reader, and
  inertness, and its `/ptp:config` subsection says twelve.
- Grepping the repository finds **no** consumer: outside the four edited files
  (`skills/ptp-config/SKILL.md`, `commands/config.md`, `skills/ptp-review-loop/SKILL.md`, `README.md`)
  and this change folder, `minSeverity` appears nowhere — in particular nowhere in the convergence,
  verdict, or archive-gate prose.
- `ptp-review-loop`'s convergence rule and the four `*-loop` commands' "zero open findings at all
  severities" wording are unchanged (verifiable by diff).
- `npx -y openspec validate 0040_01_review-min-severity-config --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0040_01_review-min-severity-config\brainstorm.md`
- Pattern precedents: `E:\git\AlmogMaayan\ptp\skills\ptp-config\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` (`## Resolution`),
  `E:\git\AlmogMaayan\ptp\openspec\specs\config\spec.md`,
  `E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md`
