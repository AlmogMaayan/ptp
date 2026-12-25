---
name: ptp-review-loop
description: Own the shared review loop, its severity threshold, its terminal states, and its stage markers
---

**Owned commands.** This skill is the owning skill of the following commands, whose directories
are not `skills/ptp-<name>/`, so ownership is declared here on the owner's side:

Owns command: /ptp:codex-review-loop
Owns command: /ptp:codex-review-plan-loop
Owns command: /ptp:review-plan-loop

# ptp-review-loop — shared loop protocol

## Purpose

**Model dispatch target.** Via `ptp-run-at-model`, which owns spawn-and-relay and requires a caller-supplied target, `/ptp:review-loop` and `/ptp:review-plan-loop` run this skill's work at their family target (`skills/ptp-run-at-model/references/family-default-target.md`); `/ptp:codex-review-loop` and `/ptp:codex-review-plan-loop` at `opus.high`. This names targets only.

This skill encodes the iteration semantics shared by the `/ptp:*-loop` commands **and** the `-full` review orchestrators that drive it (Phase 1/Phase 2 of `/ptp:review-brainstorm-full`, etc.). Each caller supplies `kind` + `reviewer`; this skill drives the loop. The `/ptp:*-loop` callers are enumerated below; the `-full` orchestrators additionally drive it, per the note under the table.

```
/ptp:review-loop            → kind=code,       reviewer=ptp
/ptp:codex-review-loop      → kind=code,       reviewer=codex
/ptp:review-plan-loop       → kind=artifact,   reviewer=ptp
/ptp:codex-review-plan-loop → kind=artifact,   reviewer=codex
```

The `/ptp:review-brainstorm-full` skill (`ptp-review-brainstorm-full`) also drives this loop with
`kind=brainstorm` in two phases — **Phase 1 with the main agent, Phase 2 with the reviewer agent**,
resolved from `roles.main` via `ptp-agent-roles` (default `roles.main=claude`: Phase 1
`reviewer=ptp`, Phase 2 `reviewer=codex`) — so the
`-full` suffix means a dual-reviewer inline-fix loop at every pipeline stage (brainstorm, artifact,
code).

## Section index

**Load exactly one kind file**, `skills/ptp-review-loop/references/<kind>-kind.md` for this run's `kind`,
before step (a), and follow it where it differs from this file. The four are `references/code-kind.md`,
`references/artifact-kind.md`, `references/brainstorm-kind.md` and `references/prompt-kind.md`. Below, "the
kind file" is the loaded one. It holds the kind's precondition or inputs, review pass (step (b)), fix rules
(step (g2)), verification (step (h)), finding key and end-of-run rules.

Every other reference is loaded on its own trigger:

- `skills/ptp-review-loop/references/code-marker-skip-eligibility.md` — loaded when deciding whether an existing code marker permits skipping a review.
- `skills/ptp-review-loop/references/review-tally-table.md` — loaded when producing or printing a tally: the `tally` call.
- `skills/ptp-review-loop/references/review-cycle-tally.md` — loaded when recording counts, or finalizing or returning `reviewTally`.
- `skills/ptp-review-loop/references/bounded-review.md` — loaded when dispatching a review pass, rejecting a finding, carrying out a fix, applying step (h)'s size-budget check, or returning `openFindings`.
- `skills/ptp-review-loop/references/final-pass-fix-check.md` — loaded at step (g2) and step (i) of the last allowed pass and of the extra review.
- `skills/ptp-review-loop/references/size-repair.md` — loaded when step (h) finds a size breach, and throughout the size repair and extra review.

## Inputs

| Input | Values | Source |
|-------|--------|--------|
| `kind` | `code` \| `artifact` \| `brainstorm` \| `prompt` | Supplied by the calling command. It names the one kind file to load. |
| `reviewer` | `ptp` \| `codex` | Supplied by the caller: names the review dispatch (`ptp`=in-session, `codex`=`codex exec`), not phase, derived from `{main,reviewer}` per `ptp-agent-roles`. |
| `fixDispatch` | `dispatched` \| `inline` | Supplied by the calling command. **Defaults to `inline`** when the caller supplies no value. Only a caller running this loop in the **outer session** with its Agent-nesting level unspent may pass `dispatched`. Its full contract — the two modes, the fail-safe default, and what each mode may and may not do — is under **## Fix dispatch** below. |
| `runningTarget` | a `{model}.{effort}` literal | Supplied by the calling command: the target the caller's own main run is executing at, passed so the fix pass can detect and report a model divergence under `fixDispatch = inline`. Absent or unparseable → record the running model as **unknown** and emit the divergence line naming the evaluated model and `unknown`; never throw, never stop, never report the target as fully honored. It influences reporting only — never which findings are fixed, how they are fixed, the step (f) exit check, or any terminal state. |
| `trimmedDocuments` | list of document names | Optional: `references/size-repair.md`. |
| `change-id` | string | A single resolved change id passed through from the calling command. The caller resolves any selector (e.g. `epic:XXXX`) via `ptp-change-selector` and iterates this skill once per resolved change — this skill receives and processes exactly one change per invocation. |

The calling command checks preconditions before invoking this skill: the kind file's, and at
`reviewer=codex` that `codex --version` is on PATH; refuse if missing.

## Resolution

Resolve `MAX_ITERATIONS` from layered ptp config **once, at the start of a loop run**, then hold it
fixed for the duration. No mid-loop re-read. The layers, their order, and the per-key merge are owned
by **`ptp-workspace`** (`skills/ptp-workspace/SKILL.md`); this skill restates none of them and states
only the key's own rule.

```
maxIterations = 1                                   # default, applied LAST
maxIterations = the resolved value of `review.maxIterations`,
                valid ⇔ a positive integer (>= 1)
# any missing file / missing key / parse error / invalid value → leave the prior value
# (ultimately 1 if nothing valid is found) — never throw, never STOP
```

**Reader posture: never crash, never STOP over a config typo.** That posture is `ptp-workspace`'s: a
missing file, a missing key, unparseable JSON, or an invalid value all resolve to `1` (or to whatever
an earlier layer validly set). Each layer is evaluated independently: a layer whose file is missing,
is unparseable, lacks the key, or carries an invalid value (a non-integer such as `5.5`, a JSON
string such as `"5"`, `0`, a negative number, a boolean such as `true`, or any wrong type) is
ignored, leaving the prior valid layer in force. The resolved cap falls back to the default `1` only
when no layer supplies a valid value. A valid value is a positive integer (`>= 1`); no upper bound is
enforced.

The resolved `maxIterations` becomes `MAX_ITERATIONS` — the constant it is today for that run.

**`review.minSeverity` — the convergence severity floor.** A sibling parameter, resolved over the
**same layers**, naming the **lowest finding severity that is in scope for handling**:

```
minSeverity = "low"                                  # default, applied LAST
minSeverity = the resolved value of `review.minSeverity`,
              valid ⇔ a string whose lowercased value is exactly one of
              "low" | "medium" | "high" | "critical"; it resolves AS that lowercased value
# any missing file / missing key / parse error / out-of-domain value → leave the prior value
# (ultimately "low" if nothing valid is found) — never throw, never STOP
```

The resolved `minSeverity` becomes `MIN_SEVERITY`, resolved **once at the start of a loop run** and
held fixed for the duration — no mid-loop re-read, exactly like `MAX_ITERATIONS`. Its meaning as a
rank floor is defined under **## Severity threshold** below.

**Case rule: matched case-insensitively, canonicalized to lowercase.** The value is lowercased
before comparison, so `"High"` and `"HIGH"` both resolve to `high`. Case is the **only** leniency:
the lowercased value must equal one of the four literals exactly, so a padded value such as
`" high "` is out of domain and its layer is ignored like any other invalid value — never silently
promoted to a higher (finding-suppressing) threshold. The lowercase canonical form is what the loop
reports and what the marker records — never the raw config text.

**Reader posture, matching `maxIterations`:** each layer is evaluated independently and a layer
whose file is missing, is unparseable, lacks the key, or carries an invalid value (a non-string such
as `2`, `true`, `null`, an array or an object; or an out-of-domain string such as `"none"`, `"all"`,
`"blocker"`, or `""`) is ignored, leaving the prior valid layer (ultimately the `low` default) in
force. Resolution falls back to the default `low` only when no layer supplies a valid value. Never
throw, never STOP over a config typo.

**Parameter ownership.** `review.minSeverity` is **defined** by the `/ptp:config` parameter registry
(`0040_01` — `commands/config.md`, `skills/ptp-config/`), which owns its domain, its default, and
the editor behavior that writes it. This skill is a **consumer**: it resolves and applies the value;
it does not own the parameter.

**Strict/forgiving complementarity:** as with `maxIterations`, the `/ptp:config` editor's writable
set (the four canonical lowercase strings) is a subset of what this resolver accepts — the editor is
**STRICT** (rejects an invalid value and re-prompts, so an invalid value is never written), while
this resolver is **FORGIVING** (ignores an invalid layer and continues rather than stopping).

**Loop-start line (emitted once, before iteration 1).** Immediately after resolution and before the
first iteration, the loop states the effective threshold:

```
Convergence threshold: minSeverity = high (findings below High are reported but do not block convergence).
```

This line is rendered on **every** run, **including** runs at the default `low` — where it names
`low` and notes that every severity is in scope — so a reader always knows which mode the run is in.

## Severity threshold

### Review severity behavior

Severity is ordered:

```
Low  <  Medium  <  High  <  Critical
rank:  1        2         3          4
```

`MIN_SEVERITY` is a **floor**, never an equality test: a finding is **in scope** when
`rank(finding.severity) >= rank(MIN_SEVERITY)`, and **below threshold** otherwise.

| `MIN_SEVERITY` | floor rank | in-scope severities |
|---|---|---|
| `low` (default) | 1 | Low, Medium, High, Critical — everything (the loop's pre-existing behavior) |
| `medium` | 2 | Medium, High, Critical |
| `high` | 3 | High, Critical |
| `critical` | 4 | Critical only |

**Fail-safe: an absent or unrecognized severity is treated as IN SCOPE.** A reviewer that emits no
severity label, or one outside the four (`Blocker`, `Info`, …), yields a finding the loop cannot
rank. Such a finding is handled exactly as it is today — confirmed, fixed if CONFIRMED, and counted
toward convergence — rather than being classified below threshold. The opposite choice would let a
mislabeled Critical vanish, violating the never-silently-drop rule.

## The acceptance bar

Every review pass carries an **acceptance criterion**, never an open-ended adversarial instruction:
*does the artifact or diff contain a defect that would produce wrong behaviour, wrong data, or a
failed apply?* Style, thoroughness, and completeness-of-rationale are **not** findings. Step (b)
carries that sentence into the reviewer's instructions verbatim; step (e) rejects a finding only by
stating what it checked. Detail: `references/bounded-review.md`.

## Fix dispatch

`fixDispatch` decides **how** step (g2) carries out the fix at the `fixTarget` step (g1) evaluated —
this loop's resolution of `ptp-run-at-model`'s **Nesting caveat**: evaluation happens where the frozen
finding set lives, dispatch only where an Agent-nesting level is unspent, and the two need not be the
same party.

| `fixDispatch` | Who may pass it | Step (g2) behavior | Fidelity |
|---|---|---|---|
| `dispatched` | Only a caller running this loop (or an equivalent freeze-then-fix pass) **in the outer session** with its Agent-nesting level unspent | Invoke `ptp-run-at-model` **once per fix pass** (a size trim is separate: `references/size-repair.md`) at `fixTarget`, over the frozen CONFIRMED in-scope set, and relay its terminal result into the iteration record | **Full** at `roles.main = claude`. **Advisory** at `roles.main = codex` (see below) |
| `inline` (**default**) | Any caller | **Role-aware** (`roles.main`, see below): fix in the running Claude session at `claude`; at `codex` the Claude reviewer edits nothing and the Codex main fixes via the write-capable `codex exec` shell-out. **Never spawn an Agent/Workflow.** | **Partial** at `claude`; **Advisory** at `codex` |

**`dispatched`.** The relayed terminal result (`completed` / `refused` / `needs-human-action`) is
recorded verbatim — a refusal is **never** downgraded to success. Both halves of the target are honored
at `roles.main = claude` only; under `roles.main = codex` the run's model and reasoning effort come
**solely** from `codex.model` / `codex.reasoningEffort`, so `fixTarget` is **advisory** — recorded
**not fully honored** by step (h), optionally a prompt hint. This never licenses a `codex exec`
invocation to re-target a fix pass in any other direction.

**`inline`.** Step (g2) **never** invokes `ptp-run-at-model`, spawns a Claude Agent, or launches a
Workflow — a second Agent-nesting level throws. How it fixes is **role-aware** (`roles.main` per
`ptp-agent-roles`), non-throwing in **both** directions:

- At `roles.main = claude` (the default) it fixes **in the running Claude session**, restating
  `fixTarget`'s effort directive verbatim (the string `ptp-run-at-model`'s *Effort as a prompt
  directive* table maps that token to — not copied here) at the fix-pass head, so the effort half is
  honored; the **model** half cannot be, surfaced by the step (h) divergence rule. This direction is
  **byte-identical** to the behavior before this change.
- At `roles.main = codex` the Claude reviewer holding the loop context edits **nothing** — neither code
  nor artifacts — and the fix is performed by the **Codex main** via the write-capable `codex exec`
  (`-s workspace-write`) shell-out `ptp-run-at-model` owns for `main = codex` — a Bash shell-out, no
  Agent-nesting level, so it never throws; model/effort from `codex.model` / `codex.reasoningEffort`
  (`ptp-codex-mode`), no new config key, read-only reviewer rule untouched. There `fixTarget` is
  **advisory**, recorded **not fully honored** by step (h).

**Why the default is `inline`:** it **cannot throw** — a caller that omits its budget gets the
fail-safe direction rather than a runtime failure when the loop has findings to fix.

**Who passes what today.** All nine loop-driving callers (`/ptp:review-loop`, `/ptp:review-full`,
`/ptp:review-plan-loop`, `/ptp:review-plan-full`, `/ptp:review-brainstorm-full`,
`/ptp:codex-review-loop`, `/ptp:codex-review-plan-loop`, and the review run of `/ptp:prompt-full` and
`/ptp:prompt-fix-full`) pass `inline`, each already driving the loop inside one
`ptp-run-at-model` main run. A `codex-*-loop` caller's Codex **review** shell-out does not change this —
it costs no Agent-nesting level.

**How a caller derives `runningTarget`** — direction-dependent, **never** hardcoded. At
`roles.main = claude` the main run is a subagent spawned at the supplied target, so `runningTarget`
**is** that target. At `roles.main = codex` the main run is a `codex exec` shell-out taking
`codex.model` / `codex.reasoningEffort`, so `runningTarget` derives from those keys and is `unknown`
when `codex.model` is unset — passing `opus.high` there is a **fabrication** that would claim a
fully-honored target for a model that is not running. A caller that *can* determine its running target
passes it; the `unknown` fallback is for those that genuinely cannot.

**`/ptp:review-fix` adopts the `dispatched` semantics directly**, passing no loop input — it drives no
`ptp-review-loop` invocation. Its outer session freezes the finding set and dispatches one standalone
confirm-and-fix run; only that run's target changes. It is also the one **evaluation** exception: it
confirms findings *inside* the run whose target is chosen, so it evaluates over the frozen
**pre-confirmation** set — not a licence to move confirmation outward or to fix an unconfirmed finding;
the target may simply be scored over a larger set than is fixed, an over-estimate bounded by the same
`opus.high` fallback.

**Prohibitions survive dispatch.** A dispatched fix run — and a `roles.main = codex` inline fix by the
Codex main — is bound by every prohibition an in-session inline fix pass is, and the fixing run's
prompt carries them **explicitly**: never invoke `/ptp:apply`, never regenerate artifacts via
`/ptp:plan` / `/ptp:brainstorm`, never archive, never commit. Re-targeting or re-routing
changes *which party edits*, never *what an edit may be*.

**Verification stays with the loop.** Step (h) runs in the loop's own context after step (g) returns,
in **both** modes and directions. A dispatched run, or a Codex-main inline fix, performs edits and
reports; it does **not** decide convergence, evaluate the step (f) exit check, reach a terminal state,
or write the marker.

## In-conversation state

All state lives in the current conversation context. **This state is NEVER persisted to disk.** No files are written to track iteration count, rejected findings, or summaries.

| Variable | Initial value | Type |
|----------|--------------|------|
| `iteration` | 0 | integer |
| `MAX_ITERATIONS` | resolved from `review.maxIterations` (layered config) at loop start; default 1; held fixed for the run | integer |
| `MIN_SEVERITY` | resolved from `review.minSeverity` (layered config) at loop start; default `low`; held fixed for the run | string (`low` \| `medium` \| `high` \| `critical`) |
| `rejected_findings` | `[]` | list of stable finding keys (the kind file's finding key) |
| `per_iteration_summary` | `[]` | list of per-iteration result objects |
| `iteration_counts` | `[]` | one item per completed iteration: its five counts (**## Review cycle tally**) |
| `fixed_candidates` | `[]` | list of stable finding keys (beside `rejected_findings`) |
| `artifact_sizes` | `[]` | one entry per completed iteration: `{ iteration, <artifact>: <words>, … }` (see step (h)) |
| `trimmedDocuments` | `[]` | returned list (`references/size-repair.md`) |

## Review cycle tally

Every run returns a `reviewTally`: an object keyed by reviewer (`"ptp"` or `"codex"`), holding `cycles`
plus seven counters. The loop counts, and the script adds:

- **Per iteration** — `found`, `droppedManual`, `belowThreshold`, `rejected` and `accepted`, recorded as
  one item of `iteration_counts` where the iteration ends: at step (h), or at the step (f) converging exit.
- **At every terminal state** — finalize `fixed` (from `fixed_candidates`) and `capped`, then run
  `node scripts/ptp-stage-record.js tally` with `iteration_counts` as `iterations`. It prints
  `reviewTally`. With `deferMarker = false`, `tally --table` on the same input prints the report's table.

The calls, their input and a failed call: `references/review-tally-table.md`. What each counter means,
the cycle, the `fixed` lifecycle and the return contract: `references/review-cycle-tally.md`.

The counts are **in-conversation state** (see the table above), covered by the never-persist rule; the
tally reaches disk only as the marker's optional `reviewTally` field. It is returned for every loop kind,
in both `deferMarker` modes. It **decides nothing** (see `## Hard rules`) and is the **primary source of
truth** for review-cycle counts.

## Review-convergence marker

At each terminal state the loop writes a small **durable** per-kind review-convergence marker, in the file
the kind file names — the only durable on-disk side effect beyond the artifact edits the loop already
makes. This is distinct from the in-conversation loop control state above, which is NEVER persisted.

**Stage-record family.** The three review kinds this skill writes (`brainstorm`, `plan`, `code`)
are the **review** members of an eight-kind **stage-record family**. The other five are the *lifecycle* kinds
`apply` (`stages/apply.json`, written by the apply executor), `archive` (`stages/archive.json`, written
by the archive flow after a successful archive), `opus-recut` (`stages/opus-recut.json`, the outcome of
`ptp-full`'s opus re-cut pass), and `brainstorm-run` and `plan-run` (`stages/brainstorm-run.json` and
`stages/plan-run.json`, written by authoring runs per `skills/ptp-run-at-model/references/authoring-run-records.md`). The family's full contract — the folder, the record
shape, the per-kind `terminalState` vocabularies, the tolerant read (an absent, unreadable, malformed, or
kind-mismatched record resolves to **unknown**, never an error and never a block), and the non-deciding
rule — lives in the `stage-records` capability, which remains deliberately silent about *this* skill's
review behavior: review convergence, review eligibility, the marker fields below, and the `deferMarker`
contract are all unchanged by that membership, and this skill stays authoritative for the review kinds.

Every lifecycle stage record is **non-deciding**: no lifecycle stage record is an input to the code-review
skip predicate — that decision is made over `stages/code.json` alone — and no kind other than `code`
carries a `fingerprint` or a `gateState` field. None of `stages/apply.json`, `stages/archive.json`, `stages/opus-recut.json`,
`stages/brainstorm-run.json` and `stages/plan-run.json` may
authorize, block, shorten, or otherwise steer any review step.

A marker is written whether or not any `/ptp:status` column reads it.

**The call.** Every review record is written by one run of the stage-record script, with the record's
fields as one JSON object on stdin:

```bash
node scripts/ptp-stage-record.js write --folder "<absolute change folder>" --kind plan <<'JSON'
{ "terminalState": "converged", "reviewers": ["ptp"], "iterations": 2, "minSeverity": "high", "dispatch": { "ptp": { "model": "opus", "effort": "high" } } }
JSON
```

The folder is the workspace root plus `openspec/changes/<change-id>`. `reviewTally` is added when it is
known. The script is named relative to the ptp checkout. A Codex main run may start outside that
checkout, so a Codex work prompt carries the script's absolute path.

- **Pass only the fields you decide.** Never pass `kind`, `timestamp` or `fingerprint`: the script adds
  what the record needs.
- **Keys.** Every `dispatch` and `reviewTally` key is a name from `reviewers`, except the `fix` key of
  `/ptp:review-fix`; otherwise the script refuses the record. So when Codex plays main and Phase 1 caps
  or halts, the entries returned under `codex` are written under `ptp`, with the same values.
- **A failed run** is reported with the script's reason. It changes no terminal state, and nothing else
  writes the file. An older record stays as it was.
- Never write your own script for a record.

The fields you pass; the kind file adds any that only its kind has:

| Field | Type | Value |
|-------|------|-------|
| `terminalState` | string | `"converged"` (loop reached `DONE`) or `"cap-reached"` (loop reached `ITERATION CAP REACHED`). The `-full` mode-skip green state (Phase 1 done, Codex skipped by `codex.mode`) is recorded as `"converged"`, never as a third value. |
| `reviewers` | string[] | The phase(s) that actually ran: `["ptp"]`, `["codex"]`, or `["ptp","codex"]` (both). A single `ptp-review-loop` invocation runs one reviewer, so a standalone `-loop` run writes a single-element array; the combined set is assembled by the `-full` orchestrator. |
| **Legacy identity** | — | Every reader accepts the legacy literal `"superpowers"` as naming the same identity as `"ptp"` (the `superpowers-migration` capability owns the alias). Writers emit `"ptp"` only; no stored record is ever rewritten. |
| `iterations` | integer | The iteration count of the last phase that ran (≥ 1). |
| `minSeverity` | string | The **effective resolved** severity threshold of the run that produced this marker: `"low"`, `"medium"`, `"high"`, or `"critical"` — always the lowercase canonical form, never the raw config text. Under a `-full` orchestrator's single combined write this is the threshold used by the **last phase that ran**, the same rule already applied to `iterations`. |
| `dispatch` | object | **Optional; all three kinds.** One `{model, effort}` entry per reviewer that ran, keyed as in `reviewers`. Shapes, sources and omit rule: `skills/ptp-run-at-model/references/dispatch-record.md`. Non-deciding. |
| `reviewTally` | object | **Optional; all three kinds**; no lifecycle record carries it. What the `tally` call printed, unchanged (`/ptp:review-fix` sets its one pass itself), with one key per phase that ran (key set = `reviewers`). Absent means **unknown**, never a zero; no stored record is rewritten or backfilled. |

**`minSeverity` is purely additive — absent means `low`.** Markers written before this field existed
carry no `minSeverity`; **any** reader that consumes the field reads an absent value as `"low"`. No
migration, no rewrite, no marker version bump.

**Location.** The marker lives under
`openspec/changes/<change-id>/stages/` — a subfolder **sibling to `specs/`**, created by the script
when absent. The marker is NOT
an OpenSpec artifact folder entry, so `openspec validate --strict` ignores it and `openspec archive`
carries it along with the change.

**Last-write-wins overwrite.** Each terminal state overwrites the same per-kind file with the full
current marker object. A re-review replaces the previous marker. There is no append, no history, no
separate expiry/removal mechanism.

**`deferMarker` (loop input only).** A loop run may be invoked with a `deferMarker` signal:

- `deferMarker = false` (the **default**, used by a standalone `-loop` run) → the loop writes its
  single-reviewer marker directly at its terminal state.
- `deferMarker = true` (passed by a `-full` orchestrator) → the loop does **all** its normal work and
  produces its normal terminal report but **does NOT write the marker itself**. It instead returns its
  terminal outcome (`terminalState`, `reviewer`, `iterations`, `minSeverity`, `reviewTally`, and
  `openFindings` and `trimmedDocuments` for `artifact` and `brainstorm` only) to the
  orchestrator, which performs
  **exactly one** combined marker write after the whole `-full` run resolves (see
  `ptp-review-brainstorm-full` / `review-plan-full`). The combined write records the **last phase
  that ran**'s `minSeverity`, the same rule already applied to `iterations`; in the normal case both
  phases resolve the same value and the rule is a no-op, and each phase's own report names the
  threshold it used. `reviewTally` is combined the **opposite** way — see
  the combined-aggregate subsection below. This guarantees a `-full` run produces exactly one
  authoritative marker write with **no** provisional per-phase marker that could survive a later failed
  write.

`deferMarker` is a **loop input only**. `/ptp:review-fix` does **not** invoke `ptp-review-loop` at all
(it runs a single confirm→fix→verify pass), so it neither receives nor honors `deferMarker`; it writes
its marker itself, with the same call. The
`ptp-review` workflow agent (`agents/ptp-review.md`) reaches the same end state — no per-phase marker,
exactly one combined write at its terminal point — **by construction rather than by signal**: it inlines
its two phase loops instead of invoking this skill, so it takes no `deferMarker` input and none is
required of it.

### Combined review tally

The **one** statement of how a dual-reviewer orchestrator — including the inlining
`agents/ptp-review.md` — turns its two phases into one reviewer-keyed aggregate. Those surfaces cite
this and restate none of it.

The aggregate comes from one input to the `tally` call (`references/review-tally-table.md`), with one
entry per configured phase:

| Phase | Entry |
|---|---|
| ran and returned a tally | that `reviewTally`, **verbatim**; re-derive, clamp and zero nothing |
| did not run | skipped, with the run's own reason |
| ran, but its tally is absent or unparseable | unknown, never `0` |

A phase that did not run adds no key to the aggregate and shows as a skip row in the table. No case
aborts the run or changes its terminal state.

**`reviewTally`: omit, never fabricate; non-deciding.** When the data call fails, the writer omits the
field **entirely** and never adds counts by hand. It notes `Review tally omitted from the stage marker
(could not be produced): <reason>` beside its marker-write-failure line — reported, not fatal, changes no
terminal state. The tally is not a `skip-eligibility` condition and steers no gate. Every other marker
writer references this rule rather than restating it. Full detail:
`skills/ptp-review-loop/references/review-cycle-tally.md`.

## Per-iteration steps

Execute the following steps for each iteration:

### (a) Increment and cap check

Increment `iteration`. The extra review skips the cap check (`references/size-repair.md`). Otherwise, if `iteration > MAX_ITERATIONS`, **abort** — go to the `ITERATION CAP REACHED` terminal state.

### (b) Review pass

Run the kind file's review pass, the bullet for this run's `reviewer`, which names the review dispatch
per **## Inputs**, not the phase. Each `codex exec -s read-only` is built per `ptp-codex-mode`'s
flag-append rule, always carrying `-m`/`-c` from its Codex lookup chain for this `kind`.

**Two rules bind every Codex payload.** `TLDR.md` and `effort.md` are never inlined, for any kind. And on
any iteration after the first, running in a **fresh Codex process**, re-inline the *current* text of the
kind file's required set (its **effective** set where one is defined), plus the compact open and rejected
finding state this loop already tracks. Never inline an earlier version of an artifact, never an unchanged
unrelated file, and never narrative iteration history. The extra review adds the trim record (`references/size-repair.md`).

Collect the full list of findings (severity, location, description, suggested fix) from the review output.

### (c) Filter out-of-convergence-scope findings

Two sub-filters, applied **in this order**. (c1) runs **first**, so a pure "check this by hand" /
"add a test" suggestion is dropped there and is never *additionally* reported as below threshold.

#### (c1) Manual-check / tests-required drop

Before the convergence check, drop any finding whose suggested fix consists **only** of:

- `manually verify`, `needs manual QA`, `manual check required`, `verify by hand`
- `should be covered by a test`, `add a regression test`, `test required`, `needs a test`

A finding that names a concrete code or artifact defect **AND** additionally mentions a missing test stays in scope — the defect half is fixable. Only pure "check this by hand" / "add a test" suggestions with no defect pointer are filtered.

A finding whose **subject** is a banned manual-task line in the change's own `tasks.md` is likewise
**NOT** dropped, when **both** hold: it cites a task line the `tasks-authoring` capability bans (the
offending text quoted as evidence), **and** its remedy is a concrete edit to that file — replace the
task with an automatable one or, absent an equivalent, relocate its intent as `tasks-authoring`
directs, never bare deletion. The manual-check words are then quoted evidence, not the suggested
fix. The banned shapes live in `tasks-authoring` and are not restated here. The general test is
subject-vs-remedy: **(c1) drops a finding for what it asks _you_ to do, never for which words appear
in it.** Surviving (c1) is not an exemption from (c2) — a carved-out finding is still ranked against
`MIN_SEVERITY`.

**The `tdd`-gated missing-test narrowing.** Under `tdd` resolving `mandatory`, the missing-test
half of the drop is **narrowed**: a finding citing a **specific spec requirement** — naming **both**
the requirement's spec file (a `…/spec.md` path) **and** its `Requirement: <name>` pointer (e.g.
`openspec/specs/foo/spec.md`'s `Requirement: Bar`) — with no covering test is **NOT** dropped, that
pointer being a concrete defect pointer, not a bare test request. A vague `needs more tests` /
`should be covered by a test` with **no** such pointer is **still dropped** as above. Under
`tdd` resolving `advisory` — an unset key or any unrecognized value degrading to `advisory` — (c1)
is **byte-identical** to its pre-`tdd` behavior, adding no carve-out and changing no drop. `tdd` is
read **once** at pass start alongside `MIN_SEVERITY` through the forgiving layered read
`ptp-workspace` owns, degrading to `advisory` on an absent or unreadable value without stopping the
review. The discriminator lives entirely in the finding text, so both reviewers — the main loop and
the closed-book Codex reviewer — reach the same drop decision closed-book.

Filtered findings do NOT count against convergence and do NOT trigger a fix pass.

#### (c2) Severity-threshold partition

Partition every finding that survived (c1) against `MIN_SEVERITY`, per **## Severity threshold**:

- **In scope** (`rank(severity) >= rank(MIN_SEVERITY)`, or severity absent/unrecognized — the
  fail-safe) → continues to steps (d)–(h) unchanged.
- **Below threshold** → moved out of the in-scope stream into the `below_threshold` bucket for this
  iteration.

A finding in the `below_threshold` bucket is **not** confirmed (step (e) never runs on it), **not**
fixed, **not** counted toward the step (f) exit check, **not** appended to `rejected_findings`
(nobody examined it — asserting "not a defect" would be a fabrication), and gets **no stable key**.

The bucket is **re-derived from each iteration's fresh review pass** — never carried across
iterations and never persisted. It is reported per **(h)** and in both terminal states; it is never
silently dropped.

### (d) Carry-over rejection check

For each remaining **in-scope** finding, compute its **stable key**, whose shape is the kind file's finding key, and check it against `rejected_findings`.

- If it matches an entry in `rejected_findings`, mark it `REJECTED (carry-over)`. Do NOT re-confirm it. It does NOT count against convergence.
- If it does not match, it is a **candidate finding** for confirmation in step (e).

### (e) Confirm remaining findings

Invoke `ptp-receiving-code-review` (or `superpowers:receiving-code-review` under `tdd-plugin=superpowers`) and apply its rigor: for every finding, read the code or artifact at the cited location and judge whether it is a real defect.

- `CONFIRMED` → this finding will be fixed in step (g).
- `REJECTED` → append its stable key, the same one, to `rejected_findings`. It does NOT count against convergence.

### (f) Exit check

If there are zero `CONFIRMED` **in-scope** findings this iteration → proceed to the **DONE** terminal
state. Below-threshold findings never enter this count, so a review pass that returns nothing at or
above `MIN_SEVERITY` converges immediately (having fixed nothing) — with the below-threshold list
rendered in the terminal report.

Before exiting to `DONE`, record this iteration's five counts in `iteration_counts` (`accepted` is `0`
here): this iteration never reaches step (h) (see **## Review cycle tally**).

### (g) Fix pass

The fix pass runs at a **fix target** of its own — a `{model}.{effort}` evaluated for the fix work
itself — rather than implicitly inheriting the target the review pass is running at. Two sub-steps,
following the `(c1)`/`(c2)` sub-numbering precedent so the step letter `(g)` is preserved and every
in-skill cross-reference to it still names the same step.

#### (g1) Evaluate the fix target

Evaluate `fixTarget` by invoking the **fix-scoped `/ptp:effort` mode** — `/ptp:effort mode:fix`,
defined in `commands/effort.md` § *Fix mode (`mode:fix`)* — passing:

- this pass's **frozen CONFIRMED in-scope finding set** (the findings step (e) confirmed, after the
  step (c) filters — never the below-threshold bucket, never a rejected or carried-over finding);
- the loop `kind`; and
- the change artifacts for the resolved change.

The result is `fixTarget`, the `{model}.{effort}` on the first line of that mode's output block.

**Evaluated once per fix pass, never once per run.** `fixTarget` is a function of the pass's finding
set, which differs by iteration; `MAX_ITERATIONS` / `MIN_SEVERITY` stay run-scoped. An iteration
with zero CONFIRMED in-scope findings never reaches step (g) — step (f) exits to `DONE` first — so
performs no evaluation. **The evaluation is performed by the party holding the frozen finding set it
scores** — here, the party that ran step (e) — regardless of who performs the fix under (g2).

**Fallback.** When the evaluation is unavailable, errors, or returns an unparseable
`{model}.{effort}`, use the literal `opus.high` and **note the defaulting** — the same fallback
wording `ptp-run-at-model` applies to a missing or unparseable `effort.md`. A failed evaluation
**never** throws, **never** STOPs the loop, and **never** skips the fix pass; `opus.high` is the
target the fix pass inherits today, so the fallback degrades to exactly the pre-existing behavior.

The evaluation rubric — its signals, thresholds, anchor table, and decision order — lives in
`commands/effort.md` § *Fix mode (`mode:fix`)* (introduced by `0049_01_fix-effort-evaluation`) and is
**not** restated here.

#### (g2) Carry out the fix at `fixTarget`

Fix every CONFIRMED finding at `fixTarget`, under the resolved `fixDispatch` mode (see **## Fix
dispatch**) — **role-aware** under `inline`: at `roles.main = codex` the **Codex main** performs these
edits via the write-capable `codex exec` shell-out (the Claude context edits nothing); at `claude` the
running session does. The kind file's fix rules bind whichever party fixes.

**Prefer removal, and pay for each addition by deleting** — `references/bounded-review.md`.

On the last allowed pass and the extra review, the party that fixes also records each edit's before and after text, per `references/final-pass-fix-check.md` § *The fix diff*. A size trim is its own call (`references/size-repair.md`).

For each CONFIRMED finding fixed in this step, record its stable key in `fixed_candidates` as a
*fixed candidate* (see **## Review cycle tally**). Whenever a step (b) review pass in a later
iteration raises a finding whose stable key matches an entry already in `fixed_candidates`, remove
that entry — the fix did not hold.

### (h) Verify

Run the kind file's verification. A failing verification is **reported in `per_iteration_summary`** but does NOT abort the loop — the next iteration picks up regressions; the iteration cap is the backstop.

Append a summary entry to `per_iteration_summary`: iteration number, findings-confirmed count, findings-rejected count, carry-over count, **below-threshold count** (the size of this iteration's `below_threshold` bucket from (c2) — `0` on every run at the default `low`), fixes applied, verification result, and — for an iteration that reached step (g) — the **evaluated `fixTarget`** (lowercase `{model}.{effort}`), whether it was **defaulted** to `opus.high` because the evaluation failed, the resolved **`fixDispatch`** mode, and whether the target was **fully honored**. An iteration that never reached step (g) records **no** fix target rather than a fabricated or carried-over one.

Alongside this append, and never in place of it, record this iteration's five counts in
`iteration_counts` (see **## Review cycle tally**).

**Size measurement and the budget check (mandatory; `kind` ∈ {`artifact`, `brainstorm`}).**
Read the sizes, append this iteration's `artifact_sizes` entry, and apply the two conditions, all per
`references/bounded-review.md`. A breach goes to `references/size-repair.md`, which starts
the extra review or ends the run in `ARTIFACT BUDGET EXCEEDED`.

**Divergence rule (mandatory, never silent).** Under `fixDispatch = inline` at `roles.main = claude`,
when `fixTarget`'s **model** differs from `runningTarget`'s model — or when `runningTarget` was absent
or unparseable, in which case the running model is recorded as `unknown` — emit a line naming **both**
the evaluated model and the running model, in that iteration's summary entry **and** in both terminal
reports:

```
Fix target partially honored: evaluated sonnet.medium, running on opus (effort directive applied; model cannot be changed in-run).
```

Under `fixDispatch = inline` at `roles.main = codex` — and equally under `dispatched` — `fixTarget` is
**advisory**: the Codex-main shell-out takes `codex.model` / `codex.reasoningEffort`, so it is recorded
**not fully honored** and the divergence line names the evaluated model beside the configured
`codex.model` (or `unknown` when unset).

The target is recorded as **fully honored**, with no divergence line, in exactly two cases:
`fixDispatch = inline` at `roles.main = claude` with `fixTarget`'s model equal to the running model, and
`fixDispatch = dispatched` at `roles.main = claude`.

### (i) Loop

If step (h) started the extra review, go to step (a). Otherwise, on the last allowed pass (`iteration == MAX_ITERATIONS`) and on the extra review, run the final-pass fix check in `references/final-pass-fix-check.md` and end at the terminal state it names. Otherwise go back to step (a).

## Terminal states

### DONE

Reached when step (f) finds zero CONFIRMED **in-scope** findings for the current iteration, or when the final-pass fix check leaves nothing open, on the extra review too.

Report:

1. **Tally table** (`deferMarker=false`), per `references/review-tally-table.md`.
2. **Per-iteration summary table** — one row per iteration: iteration number, confirmed, rejected, carry-over, **below-threshold**, fixes applied, verification result, **fix target** (the evaluated `fixTarget`, marked when it was defaulted to `opus.high`), **fix dispatch** (the resolved `fixDispatch` mode), and **fully honored** (yes / no). An iteration that never reached step (g) leaves the three fix columns empty rather than carrying a value over. Every iteration whose target was not fully honored also carries the mandatory **divergence line** from step (h).
3. **Total findings fixed** across all iterations.
4. **Rejected / carry-over set** — list every stable key that was rejected or carried over, with the rejection reason from step (e) or `(carry-over)`.
5. **Below threshold — not blocking convergence (minSeverity = `<value>`)** — the below-threshold
   findings of the **last completed review pass** (the same snapshot the `ITERATION CAP REACHED`
   "Open findings" section uses), each carrying its severity label and the literal `(unconfirmed)`
   marker:

   ```
   Below threshold — not blocking convergence (minSeverity = high)
     - [Medium] design.md § Data flow — "cache invalidation order is implied, not stated"  (unconfirmed)
     - [Low]    tasks.md § 3 — "task 3 wording is ambiguous"                               (unconfirmed)
   ```

   The `(unconfirmed)` marker is mandatory: these findings never passed
   `ptp-receiving-code-review` (or `superpowers:receiving-code-review` under `tdd-plugin=superpowers`), so presenting them as verified defects would misrepresent
   them. When the bucket is empty — which is every run at the default `low` — render the literal
   word `None`, so a reader can distinguish "nothing below threshold" from an author omission. This
   section is rendered **before** the next-command recommendation, so a `DONE` with a non-empty
   bucket is never misread as "the reviewer found nothing".
6. **Next command**, from the kind file.

**Marker write (after the report above).** Write the marker with the call in
**## Review-convergence marker**: `terminalState: "converged"`, `reviewers` = the one reviewer
this loop ran, `iterations` = the final `iteration` value, `minSeverity` = the effective `MIN_SEVERITY`, `dispatch`,
`reviewTally` = this run's tally (finalized as below), and the kind file's own fields. **Skip the write when
invoked with `deferMarker = true`** and return the outcome that section lists.

**`reviewTally` in the return.** The standalone `deferMarker = false` mode returns the same outcome,
beside its marker write. Before item 1's table, set `fixed` to the retained `fixed_candidates` count and
`capped` to `0`, and run the calls of **## Review cycle tally**.

**Final-round line.** A `DONE` on the extra review carries `Converged on the extra review after a size trim`. Any other `DONE` reached on the last allowed pass carries `Converged on the final round (N of N)` after a clean review pass, or `Fix check passed on the final round (N of N)` after the final-pass fix check. Each line is informational, never a defect or a reason to split the change.

### ARTIFACT BUDGET EXCEEDED

Reached when step (h)'s size repair halts the run or the extra review does not converge, for `kind` ∈ {`artifact`, `brainstorm`} only. A
**halt, not a round**: the remedy it recommends is a **split**, never a longer review. Its report,
its marker write, and the two breach conditions are in `references/bounded-review.md`.

### ITERATION CAP REACHED

Reached when the final-pass fix check leaves anything open, never on the extra review. Step (a)'s abort past `MAX_ITERATIONS` is only a backstop.

It means items stayed open at the cap, never that the change is too large: at a low cap it can follow a single pass.

Report:

1. **Tally table** (`deferMarker=false`), per `references/review-tally-table.md`.
2. **Open findings** — every finding from the last completed review still CONFIRMED and unfixed or, after the final-pass fix check, the items it left open.
3. **Rejected / carry-over set** — same as DONE.
4. **Below threshold — not blocking convergence (minSeverity = `<value>`)** — same section, same
   format, and the same `(unconfirmed)` marker and `None`-when-empty rule as DONE, sourced from the
   **same snapshot** as the "Open findings" section above (the last completed review pass).
5. **Per-iteration summary table** — including the **below-threshold** column and the **fix target**
   (`fixTarget`) / **fix dispatch** (`fixDispatch`) / **fully honored** columns, with the same empty-when-step-(g)-was-never-reached
   rule and the same mandatory **divergence line** for every iteration whose target was not fully
   honored, exactly as in `DONE`.
6. Explicit statement: "Do not archive. Do not run `/ptp:apply`. Inspect the open findings manually and decide next steps." Add, when open findings remain: "Fix them, or raise `review.maxIterations` for another full review pass."

**Marker write (after the report above).** Write it as at `DONE`, with
`terminalState: "cap-reached"` and `iterations` = the cap value. The `deferMarker = true` rule there binds here too.

**`reviewTally` in the return.** As with `DONE`, both modes return it. Before item 1's table, set `fixed`
to the retained `fixed_candidates` count and `capped` to the in-scope `CONFIRMED` findings still open
(item 2's snapshot), and run the calls of **## Review cycle tally**.

## Hard rules

- **Never archive** the change, no matter the outcome.
- **Never invoke `/ptp:apply`** — not in the fix pass, not in the terminal report.
- **Never auto-commit** any edits made during the loop.
- **Never fix an unconfirmed finding.** If step (e) marks a finding `REJECTED`, leave the code/artifact alone.
- **Never auto-fix a below-threshold finding, and never silently drop one.** A finding ranked under `MIN_SEVERITY` by step (c2) is reported — in the per-iteration below-threshold count and, for the last completed review pass, individually in both terminal reports, beside the final-pass fix check's below-threshold defects, which are listed but never counted — but is never confirmed, never edited, and never counted toward convergence. Reporting it is mandatory: omitting it is a violation of this rule, not an optimization.
- **Never silently absorb a partially-honored fix target.** Under `fixDispatch = inline` the model half of `fixTarget` cannot be honored; the divergence is reported in the iteration summary and in both terminal reports. Emitting it is mandatory — omitting it is a violation of this rule, not an optimization.
- **Never spawn a Claude Agent or Workflow from inside the loop under `fixDispatch = inline`** — a second Agent-nesting level throws; the write-capable `codex exec` Bash **shell-out** that fixes under `roles.main = codex` is permitted (no nesting level, so it never throws). Under `roles.main = codex` the loop's Claude reviewer edits neither code nor artifacts — only the resolved main agent writes.
- **Never persist loop control state to disk.** `iteration`, `rejected_findings`, and `per_iteration_summary` live only in conversation context. This rule does NOT forbid the durable terminal review-convergence marker below — that marker is a deliberate exception and is the loop's only on-disk side effect beyond the artifact edits it already makes.
- **Write the per-kind review-convergence marker on terminal states**, only with the script call of the **## Review-convergence marker** section. **Never** write a marker when invoked with `deferMarker = true` (the `-full` orchestrator performs the single combined write).
- **Iteration cap is resolved from `review.maxIterations` (layered config, default 1).** There is no `--max-iterations` CLI flag. The cap counts full review passes, and only the extra review runs past it; any other last allowed pass that reaches step (i) without starting it ends with the final-pass fix check, then reports and stops. Never silently increment past the cap.
- **Never dispatch a review pass without the acceptance bar**, and never reject a finding without stating the check behind it.
- **Never resolve a finding by adding text where removing or tightening it would do**, and never let a round grow an artifact without deleting equivalent text in the same round.
- **Never run another round past the budget check, except the one extra review after a size trim.** Measuring artifact sizes each round is mandatory for `kind` ∈ {`artifact`, `brainstorm`}; a breach otherwise ends the loop in `ARTIFACT BUDGET EXCEEDED` with a split recommendation. Omitting the measurement is a violation of this rule, not an optimization.
- **Codex variants** (`reviewer=codex`) must run `codex exec -s read-only` with the full prompt piped over stdin (`-`), assembled per the `ptp-codex-mode` flag-append rule (`-m`/`-c` always sent from the Codex lookup chain). Never pass `--full-auto`, `--sandbox workspace-write`, or `--dangerously-bypass-approvals-and-sandbox`.
- **The caller runs every check the kind file names, and all file reads, for Codex** — Codex executes no `npx`, no network, no install commands. The closed-book / inlined-diff protocol from `codex-review.md` / `codex-review-plan.md` applies.
- **The `reviewTally` decides nothing.** No counter it holds is an input to convergence, the severity
  threshold, the iteration cap, any terminal state, the fix target, or the code-marker skip predicate.
