# Design — 0049_01_fix-effort-evaluation

## 1. Where the contract lives

The `effort-rubric` capability already fixes the home: the rubric is stated authoritatively in
`commands/effort.md` and mirrored in `commands/plan.md`, and `commands/effort.md` wins on
disagreement. This slice reuses that rule unchanged. There is no `skills/ptp-effort/SKILL.md` in
this repo, so no skill is created; `commands/plan.md` gains only a short pointer, not a copy of
the fix tables.

`commands/effort.md` grows one new top-level section, `## Fix mode (mode:fix)`, placed after the
existing `## Hard rules`. Everything above it is the **apply** rubric and is not edited.

## 2. Mode selection

| Invocation | Mode | Behavior |
|---|---|---|
| `/ptp:effort <selector>` | `apply` (default) | The entire existing document, unchanged. Writes `effort.md`. |
| `/ptp:effort <selector> mode:fix` | `fix` | The new section. Writes nothing. |
| `/ptp:effort <selector> mode:apply` | `apply` | Explicit spelling of the default. |

An unrecognized `mode:` value is reported and treated as `apply` — the forgiving-reader posture
`ptp-codex-mode` and `ptp-agent-roles` already use for an out-of-enum config value. Fix mode is
also invocable programmatically by a caller that hands over a frozen finding set without a
selector; the selector, when present, only locates the change artifacts.

**Token parsing precedes selector resolution.** The `mode:` token is a per-invocation token, not
part of the change selector: it is recognized and **removed from `$ARGUMENTS` before** the
remainder is handed to `ptp-change-selector`, exactly as `rounds:{count}` and `fast:on` are
consumed by their own commands. A residue like `0049_01 mode:fix` must therefore never reach the
selector as a two-token selector. After the token is stripped the remainder may legally be
**empty** — that is the selector-less programmatic invocation above, which resolves no change
folder and scores the frozen set alone.

**Fix mode runs no branch guard and writes nothing.** Because fix mode creates and modifies no
file, the `## Branch safety` preamble — which exists solely to protect the `effort.md` write — does
**not** run in fix mode, and fix mode never cuts, switches, or stashes onto a branch. Step 6's
`effort.md` write and the `## Hard rules` line "this command writes exactly one file" are
statements of the **apply** rubric; the mode paragraph added under `## Inputs` scopes them
explicitly so neither reads as a claim about fix mode.

## 3. Inputs

1. **A frozen set of confirmed review findings** — supplied by the caller, each carrying (where
   the source review provided it) a severity, a `file:line` location, a description, and any
   suggested remedy. Fix mode never runs a review, never confirms a finding, and never invents
   one; confirmation is the caller's precondition.
2. **The change artifacts** under `openspec/changes/<id>/` when a selector resolves — read only to
   judge what surfaces the fixes land on. `effort.md`'s existing content is **not** an input: it
   neither floors nor caps the result (§6).

If the frozen set is absent or empty, fix mode produces **no recommendation**, says so in one
line, and stops. That is a valid outcome, not an error — it is what lets this slice ship inert
while every consumer keeps its current `opus.high` default.

## 4. The four signals

Each finding is classified once; the signals are then read off the set. These four are the whole
scoring input. The executional-risk test (concurrency, invariants, security, auth, data migration)
is deliberately **not** among them: it is a one-directional **safety override** on the effort dial,
defined in §5.3.4 and applied after scoring, never a fifth signal that scores.

### 4.1 Finding count

| Confirmed findings | Points toward |
|---|---|
| 1–2 | Low effort |
| 3–8 | Medium effort |
| >8 | High effort |

Counted **after** confirmation, so rejected findings never inflate the score.

### 4.2 Severity mix

| Condition | Points toward |
|---|---|
| Ceiling severity is `low` (or unlabeled-but-cosmetic) | haiku / sonnet, effort down |
| Ceiling severity is `medium` | sonnet |
| Any `high` finding | opus |
| Any `critical` finding | opus, effort up |
| Three or more findings at the ceiling severity | +1 effort tier |

The *ceiling* is the highest severity present, not the modal one — one `critical` among nine
`low`s is an opus signal.

### 4.3 File count and spread

| Condition | Points toward |
|---|---|
| All fixes in one file | Low effort |
| 2–4 files, one surface | Medium effort |
| >4 files, or any cross-surface spread | High effort, +sonnet |
| Fixes spanning command **and** skill **and** spec surfaces | opus |
| A fix that edits a spec delta (re-validation coupling, §7) | +1 file of spread |

*Surface* means the kind of artifact touched — `commands/`, `skills/`, `openspec/specs/` deltas,
`workflows/`, source. Spread matters more than raw count: four edits inside one skill are a
smaller job than two edits that must stay consistent across a command and its spec.

### 4.4 Transcription vs open design judgment

Per finding:

- **Transcription** — the review states a concrete remedy at a concrete location, and applying it
  is mechanical. The fixer *transcribes* a decision.
- **Open judgment** — the review names a problem (a contradiction, a gap, a wrong contract) whose
  remedy must still be designed. The fixer *makes* the decision.

| Condition | Points toward |
|---|---|
| Every confirmed finding is transcription | Round the EFFORT dial down one step (§5.3) |
| Any finding leaves design open | No round-down |
| Most findings leave design open | +1 model tier |

This is the fix-side analogue of the existing `tasks.md`-detail round-down, and it deliberately
uses the same *is any decision left open?* test rather than a keyword test.

## 5. Producing the recommendation

### 5.1 Two independent dials

Model and effort are two dials, as in apply mode. Each signal has a **primary** dial: the model
dial is driven primarily by §4.2 and §4.3 (severity ceiling, spread, open judgment); the effort
dial primarily by §4.1 and §4.4 (count, transcription), then the §5.3 round-down. Vocabulary is
unchanged: models `haiku` / `sonnet` / `opus`, efforts `low` / `medium` / `high` / `xhigh`.

*Primary*, not exclusive. Two cross-contributions are written into the tables above and are part
of the contract, not stray rows to be pruned into a clean split: three or more findings at the
ceiling severity (§4.2) adds **one effort tier**, and file count and spread (§4.3) point at an
effort level as well as at a model. The dials stay independent in the sense that neither is
computed *from* the other — not in the sense that each reads a disjoint half of the signals.

### 5.2 Calibration anchors

Non-exhaustive, exactly as the apply table is; when two rows match, the narrower condition wins.

**Order of operations (deterministic, three steps).** The anchor row and the cross-contributions of
§5.1 are not two competing answers — they are applied in a fixed order, so a set never scores two
ways:

1. **Select the anchor row** from the table below (most specific matching row wins). Its `{model}`
   and `{effort}` are the starting pair.
2. **Apply the cumulative tier adjustments.** There is **exactly one** such adjustment: `≥3`
   findings at the ceiling severity (§4.2) adds **one effort tier**. It is applied **once**, never
   compounded with itself, and never moves the model dial. §4.3's spread signal is **not** a
   cumulative adjustment — it is an *anchor-selection* input consumed at step 1 (the anchor rows
   already carry `bounded spread` / `cross-surface spread` in their conditions), and its one
   arithmetic rule, `a spec-delta edit counts as +1 file of spread`, feeds the file count that step
   1 reads. So no spread result is ever applied twice.
3. **Apply the §5.3 round-down last**, subject to all four of its bounds and to the executional-risk
   carve-out that outranks it.

The executional-risk test (concurrency, invariants, security, auth, data migration) is **not** a
fifth scoring signal and does not participate in steps 1–2 as a dial input. It is a **safety
override** applied at step 3: it blocks the round-down and holds the effort at `high`/`xhigh`. It
can only *keep* a recommendation where it is or raise it, never lower it.

Worked example for the ambiguity this order resolves: three confirmed `high` findings, each with a
concretely stated remedy, bounded spread. Step 1 picks the `opus | medium` row (`any high finding
whose remedy is stated concretely`). Step 2 fires the `≥3 at the ceiling` adjustment, raising the
effort one tier to `opus | high`. Step 3's round-down does **not** fire on top of it: the anchor
row already encodes the transcription condition (§5.3 bound 3), so the result is `opus.high`, not
`opus.medium`.

| Fix shape | Model | Effort |
|---|---|---|
| 1–2 `low` findings, one file, all transcription | haiku | low |
| A handful of `low`/`medium` findings, one surface, all transcription | sonnet | low |
| 3–8 findings, ceiling `medium`, ≤4 files, some judgment open | sonnet | medium |
| >8 findings, or cross-surface spread with ceiling `medium` | sonnet | high |
| Any `high` finding whose remedy is stated concretely, bounded spread | opus | medium |
| Any `high`/`critical` finding leaving design open, or wide cross-surface spread | opus | high |
| A finding in concurrency, invariants, security, auth, or data migration | opus | high |
| A finding whose fix is easy to get subtly wrong in one of those categories | opus | xhigh |

### 5.3 Round-down trigger (EFFORT dial only)

When **every** confirmed finding in the frozen set is a transcription (§4.4), round the effort
dial down exactly one step (`xhigh`→`high`, `high`→`medium`, `medium`→`low`) and say so in the
justification. Bounded identically to the apply-side trigger:

1. **EFFORT dial only** — never lowers the model dial.
2. **One step, never two** — `low` is the floor.
3. **Not applied twice** — the `haiku | low`, `sonnet | low`, and `opus | medium` rows already
   carry the transcription condition; when one of those is the anchor row, take its effort as
   written.
4. **Executional-risk carve-out** — does not fire when the risk is executional rather than
   design. A concurrency, invariants, security, auth, or data-migration fix keeps `high`/`xhigh`
   however precisely the remedy is stated. This carve-out **outranks** the round-down.

### 5.4 Fallback

If the signals cannot be read (findings with no severity and no locations, or a set whose shape
is indeterminate), fall back to `opus.high` and name the fallback in the justification. That is
the same default `ptp-run-at-model` and `ptp-full-apply` already apply to a missing or unparseable
`effort.md`, so a degraded fix run behaves exactly like today's hardcoded constant.

## 6. Why fix scoring diverges from apply scoring

Stated in the contract itself, with its counter-examples, so a later editor cannot re-import the
apply signals as an apparent simplification.

- **Task count and spec-delta-file count do not transfer.** They are properties of the change
  being *built*, and have **no defined value** over a finding set. A 40-task `opus.high` apply can
  yield three trivial `low` fixes; the apply score's biggest input is silent about them.
- **The fix target is neither floored nor capped by the apply target.** Capping ("a fix can't be
  harder than the build") fails on a `sonnet.medium` change that attracts one architectural
  `high`-severity finding. Flooring fails on the 40-task/three-typos case. Both re-import the
  error this rubric removes, so the two scores are computed independently and may legally differ
  in either direction.
- **What *does* transfer is structure, not numbers**: two independent dials, the same token
  vocabulary, the non-exhaustive-anchors reading of the table, a one-step round-down on a
  no-design-judgment-left condition, and the executional-risk carve-out.

## 7. Review-kind coverage

The four signals are kind-agnostic. One note per kind, not a separate rubric:

- **Code findings** — files are source files; tests/lint/type-checks are the verification.
- **Artifact findings** — an edit to a spec delta must keep `proposal.md`, `tasks.md`, and the
  delta mutually consistent and still pass `npx -y openspec validate <id> --strict`. That coupling
  counts as spread (§4.3), because a one-line delta edit can force two more edits.
- **Brainstorm findings** — `brainstorm.md` only, no validate step; typically the lowest-spread
  kind.

## 8. Output contract

Fix mode emits the same two-part block apply mode emits:

```
opus.medium

Six confirmed findings, ceiling severity high, across two files in one skill — bounded spread, so
the severity ceiling sets the model dial to opus. Every confirmed finding states its remedy at a
concrete location, which makes the `opus | medium` anchor row the match; that row already carries
the transcription condition, so its effort is taken as written rather than rounded down again.
```

Line 1 exactly `{model}.{effort}` — lowercase, dot-joined, no prefix, suffix, label, or backticks
— line 2 empty, lines 3+ a 1–4 sentence justification naming the signals that decided each dial.
Preserving the shape means a consumer hands line 1 straight to `ptp-run-at-model` as a target with
no new parsing and no new token.

**Fix mode writes no file.** It does not create `effort-fix.md` and it never writes, overwrites,
or truncates `openspec/changes/<id>/effort.md` — that file remains the apply recommendation that
`/ptp:apply` and `ptp-full-apply` read. The recommendation is ephemeral because its input is: a
fix score is valid only for the finding set that produced it, and `ptp-review-loop` can produce up
to five different sets for one change in one run.

## 9. The `roles.main=codex` branch

Inherited from the existing preamble in `commands/effort.md`, restated for fix mode without new
force:

- The Claude model vocabulary does not select the runtime model — that comes from `codex.model`.
- The fix evaluation MAY inform an **optional natural-language prompt hint** only.
- The runtime `-c model_reasoning_effort` value is sourced **solely** from
  `codex.reasoningEffort`, resolved by `ptp-codex-mode`. It is **never** derived or defaulted from
  a fix recommendation — whose dial includes `xhigh`, which is not on the Codex reasoning-effort
  scale (`minimal`/`low`/`medium`/`high`).
- The `{model}.{effort}` line is still emitted in the Claude vocabulary so the block stays
  parseable; no second machine format is invented.

## 10. What this slice does not do

No consumer is wired. `commands/review-fix.md` keeps its `opus.high` dispatch target,
`commands/review-loop.md` and `commands/review-full.md` keep theirs, and
`skills/ptp-full-apply/SKILL.md` plus `workflows/ptp-full-apply.js` keep the hardcoded
`model: 'opus'` review agent. `0049_02` re-points the first; `0049_03` re-points the last. This is
the `ptp-agent-roles` 0027_01 shape: define the contract, wire nothing, ship inert.
