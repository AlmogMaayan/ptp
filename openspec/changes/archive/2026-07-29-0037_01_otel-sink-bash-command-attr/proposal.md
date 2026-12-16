# 0037_01 — Capture the Bash command text in the OTLP sink

## Why

Every `bash_command.text` in the ptp telemetry raw store is empty. Measured over the reported store
(`E:\git\git37\Four75.Smw-UpsendSandbox\openspec\telemetry\_unattributed\raw\*.ndjson`): 58 Bash
rows in one day's file, **zero** with a non-empty command; 1,196 `tool_decision` and 1,194
`tool_result` events across two days, none carrying command text.

The consequence is not cosmetic. `deriveToolClass` classifies Bash rows by segment heads of the
retained command, so with no command text **every** Bash row lands in `other`, and the `git` /
`build_test` / `search` sub-buckets that the `tool_class` capability exists to produce are
permanently empty. The `/ptp:telemetry report` breakdown by `tool_class` — the thing that answers
"how much of this epic went into builds versus searching the repo" — silently reports nothing for
the single most-used tool. The top-N sinks view, which keys on `tool_name` plus the command prefix,
degrades to its documented fallback for the same reason.

## What Changes

Two defects, both required. Fixing either alone leaves the field empty.

1. **Extraction** — `scripts/ptp-otel-sink.js:615` reads the flat attributes `command`,
   `tool.command`, `tool_input.command`, `bash.command`. **None of these exists.** Claude Code
   carries the command JSON-stringified inside the flat attribute `tool_parameters`, field
   `full_command`. Replaced with an ordered four-source resolution through a new defensive
   `jsonAttrField()` helper.
2. **Emission** — Claude Code emits **no** tool-parameter attribute at all unless
   `OTEL_LOG_TOOL_DETAILS` is truthy, and ptp's `setup` block never set it. Added as the eighth key.

Plus the documentation surface the spec's single-source rule makes mandatory: SKILL.md §10.4 (the
mapping table) and §13.2 (the key block), and the README `setup` walkthrough.

**Line 613 (`tool_name`) is verified correct and is not changed.** The task asked whether it shares
the same shape mismatch. It does not: `tool_name` is a genuine flat attribute, it populates in the
live capture, and all 58 Bash rows in the reported store carry it. That asymmetry — `tool_name`
populated, `bash_command` empty, in the same record — is what localized the bug to line 615.

## Context

`projectSource()` builds a **flat** `attrs` map from the OTLP attributes array via `attrsToMap()`,
then reads it with `firstDefined()`, a literal flat property lookup (`map[k] !== undefined && map[k]
!== ''` — plain property access, not an own-key test). Nothing in that path parses nested or
encoded values, so a JSON-encoded payload is unreachable by construction — no addition to line 615's
key list could ever have worked.

The root cause was established empirically, not inferred from documentation, by two independent
methods.

**Static.** Claude Code 2.1.220 ships as a compiled binary with its JS bundle embedded as readable
strings. The emitter:

```js
function Wqr(e, t, r, n) {
  let o = {};
  if (!yg()) { /* mcp fields only */ return o; }
  let i = e === ri && … typeof t.command === "string";
  if (i) {
    let c = t, u = c.command.trim().split(/\s+/);
    if (o.bash_command = u[0] || "", o.full_command = c.command, …)
  }
}
function yg() { return Z.OTEL_LOG_TOOL_DETAILS }
```

emitted as `…Object.keys(z).length > 0 && { tool_parameters: Ie(z) }` — i.e. `JSON.stringify`d into
one flat attribute.

**Live.** A throwaway OTLP dump server plus two headless runs differing in exactly one variable.

With `OTEL_LOG_TOOL_DETAILS=1`, `claude_code.tool_result` for `git status --porcelain`:

```json
"tool_name": "Bash",
"tool_parameters": "{\"bash_command\":\"git\",\"full_command\":\"git status --porcelain\",\"description\":\"…\"}",
"tool_input": "{\"command\":\"git status --porcelain\",\"description\":\"…\"}"
```

Without it, same command, same everything else: `tool_parameters` **undefined**, `tool_input`
**undefined**.

Two things follow that a documentation-only investigation would have missed. First, the payload's
own `bash_command` field is the command's **first token** (`"git"`), not the command — and it shares
a name with ptp's raw record field, which is an active trap. Second, the sink cannot extract what
was never sent, so the emission half is not optional.

There is direct precedent. SKILL.md §13.2 already carries a section titled *"Why seven and not the
five the change was planned around"*, recording that the two exporter-selection keys were added on
measured evidence after a five-key block was found to emit nothing. This is the same discovery one
layer down and is written the same way.

## Goals

- `bash_command.text` carries the **full** Bash command line for every new Bash row **emitted by a
  Claude Code session with `OTEL_LOG_TOOL_DETAILS` set** — i.e. wherever source 1 or 2 is present,
  which after `setup` + restart is the normal case. The goal is deliberately not "every Bash row
  unconditionally": a session whose block predates the eighth key still records an empty command
  (that is the non-gating tradeoff), and a foreign emitter supplying only the head-token field still
  yields just that token. Both are documented degradations, not failures of this goal.
- Bash `tool_class` resolves to `git` / `build_test` / `search` where the ordered rules say it should.
- No new code path can throw. Telemetry stays fire-and-forget.
- Nothing that reads today regresses — the four legacy flat keys stay in the chain.
- The empty-column symptom becomes **diagnosable**: the artifacts name the missing key and the
  re-run-`setup`-then-restart remedy.

## Non-goals

- **No backfill.** Explicitly out of scope, and impossible on the merits: the raw store never
  captured the text, so there is nothing to re-derive from, and the store is normatively append-only.
  Existing rows keep an empty command and `other` forever.
- **No `status` preflight line for the eighth key.** The spec's status requirement says its reported
  set "SHALL be enumerated once … so no reader assembles a different list from a different
  requirement". Adding a line from a different requirement would violate that, and restating that
  ~200-line requirement is disproportionate to a one-line reporting nicety. Recorded as a candidate
  follow-up; the remedy (re-run `setup`) is documented where the key is.
- No new CSV column. The schema stays exactly 26 columns; `bash_command` remains raw-only.
- No change to `retainCommand`'s 512-char limit, to `deriveToolClass`'s rules, or to the ordering.
- No Codex-side command capture. Codex's command text sits in an `arguments` attribute and
  `tool_class` deriving `other` for Codex records remains advisory **A-4**, untouched.
- No new tests framework. This repo has none and one is not introduced.

## Alternatives considered

**A. Read `tool_parameters.bash_command` instead of `full_command`.** Tempting because the name
matches ptp's own raw field and `deriveToolClass` only inspects segment heads anyway.
*Rejected — wrong, and quietly so.* That field is the first token of the **whole** command line, so
`cd . && git status` yields `cd` and everything after the first `&&` is lost — exactly the input
`bashSegmentHeads()` splits on. `git` and `build_test` rows behind any prefix would misclassify as
`other`, which is the very bug being fixed, merely narrowed. It also discards the human-readable
text the top-N sinks view needs, permanently, because the raw store is append-only. *Tradeoff
surrendered:* marginally simpler code and never tripping truncation.

**B. Sink-only fix; leave `setup` at seven keys and tell users to set `OTEL_LOG_TOOL_DETAILS`
themselves.** Smaller diff, and it touches no Claude Code setting — so it sidesteps the confirm-first
machinery and is more conservative about what ptp writes.
*Rejected as a standalone.* The control run is dispositive: with the shipped seven-key block the
attribute is absent, so the new parser finds nothing and stores the same empty string. It would ship
a change that fixes the bug for nobody and whose own verification step cannot pass — recreating
precisely the failure §13.2 already warns about. Its privacy instinct is real and is answered
instead by scoping the key narrowly and rendering it in the confirm-first diff. *Tradeoff
surrendered:* a strictly smaller blast radius and no new setting written.

**C. Add the four real key names to line 615's existing `firstDefined` list.** The minimal-looking
fix, and the one the task's framing initially suggests.
*Rejected — impossible.* `firstDefined` does a literal flat property lookup on the flat map; the value is a
JSON string one level in. There is no key name that reaches it. Recorded because it is the fix a
reader will reach for first.

**D. Backfill the existing ~3,900 raw records.** *Rejected* — instructed out of scope, forbidden by
the append-only rule, and impossible anyway since the source text was never captured.

## Design

See `design.md`. In brief:

A new `jsonAttrField(map, attrKey, fields)` beside `firstDefined` parses a JSON-encoded attribute
defensively — try/catch, `isPlainObject` guard (closing the `typeof [] === 'object'` trap the file
already guards elsewhere), non-empty-string field guard — and returns `undefined` on every failure so
the caller falls through. It never throws.

Line 615 becomes an ordered chain, written as explicit `if` statements because the file uses zero
`??` and zero `?.` in 2,974 lines:

1. `tool_parameters.full_command` — full text, on both events
2. `tool_input.command` — full text, `tool_result` only
3. `tool_parameters.bash_command` — head token, degraded
4. the four legacy flat keys — non-regression

`setupPlan()`'s `desired` gains `OTEL_LOG_TOOL_DETAILS: '1'`. No writer change is needed: the diff
renderer iterates `Object.keys(desired)` and `setupApply` assigns only `plan.env_diff`'s keys, so the
key flows through the existing confirm-first path unmodified.

## Risks & edge cases

| Risk | Handling |
|---|---|
| **Privacy** — the eighth key makes Claude Code emit full Bash command lines, which can embed secrets in arguments. | Bounded and stated rather than glossed. Store is loopback-only, per-repository, gitignored; `setup` is confirm-first and renders the key in its diff before writing. The spec delta requires the privacy scope to be stated **wherever the block is enumerated**, not slipped in as an eighth row. It does not enable `OTEL_LOG_USER_PROMPTS`, `OTEL_LOG_TOOL_CONTENT`, or `OTEL_LOG_RAW_API_BODIES`. |
| `JSON.parse` throwing inside the projection path. | `jsonAttrField` is total: try/catch plus type guards on the input string and the parsed result. Unit-tested against malformed, array, `null`, scalar, missing-field, empty-field, and wrong-typed payloads. Spec delta makes non-throwing normative. |
| **Name collision** — the payload field `bash_command` is not ptp's raw field `bash_command`. | A live trap for the next reader. Called out in a code comment at the resolution site, in SKILL §10.4, and in the spec delta. Preferring `full_command` makes it harmless. |
| Truncation at 512 changing a classification. | Unchanged. `retainCommand` already truncates and flags; `deriveToolClass` already examines only retained text, as the spec requires. No new exposure. |
| Users see no change until they re-run `setup` **and restart**. | Inherent to `env` blocks and already `setup`'s documented behavior. Stated in SKILL §13.2 and the spec delta; the key is non-gating so nothing breaks in the meantime. |
| An older CLI not emitting `tool_parameters`. | Verified present in 2.1.220 (installed). Legacy flat keys remain last in the chain; an absent attribute yields the same empty string stored today — no regression, no throw. |
| The **cached** plugin copy is what executes, not the repo file. | Verified byte-identical today (modulo CRLF). Live verification runs against the cached copy; the cache is CRLF-sensitive and `ptp-workflow-cache-heal` exists for it. |
| `setup-plan` may return `refused` in this repo (tracked `settings.local.json`, or git unable to answer). | The verification task records the refusal reason and asserts on the `desired` object directly instead. Repo git state is never altered to make a test pass. |

## Impact

**Spec deltas are required** — this is *not* a purely internal bugfix that can skip them. Two
normatively-specified behaviors change:

- `openspec/changes/0037_01_otel-sink-bash-command-attr/specs/telemetry/spec.md` — **MODIFIED**
  `tool_class makes search distinguishable from builds and tests` (names the normative command-text
  source and order, the non-throwing rule, the env dependency, and the no-backfill rule for old rows)
  and **MODIFIED** `A confirm-first setup command is the single exception to the never-write-a-setting
  rule` (seven keys → eight, non-gating status, privacy scope, remedy).

Code and docs:

- `scripts/ptp-otel-sink.js` — 3 behavioral sites: new `jsonAttrField` + export; the line-615 chain;
  the eighth `setup` key. Plus one comment correction — `setupPlan`'s `other_env_keys_preserved`
  comment says "the seven managed keys" and becomes eight.
- `skills/ptp-telemetry/SKILL.md` — 3 sites: §10.4 mapping row; §13.2 title, table row, and a "why
  eight and not seven" paragraph mirroring the existing "why seven and not five"; and **§13.3 merge
  semantics**, whose "Touch **only those seven keys**" is the skill's statement of the very count the
  spec delta changes to eight. §22.3's "exactly seven" is the **Codex consent record** and stays.
- `README.md` — the `setup` walkthrough, which does not enumerate the keys individually: it says "the
  exact **seven-key** `env` block" plus a "(Seven, not five: …)" parenthetical. Both become eight,
  with a one-clause note on the new key.

Behavior:

- **New** Bash rows carry the full command and a real `tool_class`. **Existing** rows are untouched.
- `/ptp:telemetry report`'s `tool_class` breakdown and top-N sinks become meaningful for Bash going
  forward; reports spanning the boundary will show a mix, which the mandatory data-quality footer is
  the right place to notice.
- One extra `env` key written by `setup`, under existing confirmation.

**Incidental correction:** the `Other settings survive the write` scenario currently says "the five
managed telemetry keys" — already stale at seven before this change. Since the requirement is
restated in full, it is corrected to eight rather than left wrong.

## Success criteria

1. `jsonAttrField` returns the expected value for the two captured live payloads and `undefined` —
   never a throw — for absent, non-string, unparseable, array, `null`, scalar, missing-field,
   empty-field, and wrong-typed inputs.
2. Driving a captured OTLP log body through the exported `flattenLogs`, a Bash event carrying
   `tool_parameters` with `full_command` = `cd . && git status --porcelain` produces
   `bash_command.text === "cd . && git status --porcelain"` and `tool_class === "git"` — proving the
   ordered rules ran over the full line and not the head token `cd`.
3. Precedence holds: `full_command` beats `tool_input.command` beats the head token beats the legacy
   flat keys; and a record carrying only a legacy flat key still resolves (no regression).
4. Non-Bash rows still store `bash_command: null`; CR/LF still normalize; >512 chars still truncate
   with `truncated: true`.
5. `setup-plan` reports **eight** `env_diff` entries including `OTEL_LOG_TOOL_DETAILS` = `"1"`, with
   the credential still redacted.
6. **Live**: with the eight-key block in force and after a restart, a fresh `cd . && git status
   --porcelain` Bash call appends a raw record with that exact `bash_command.text` and
   `tool_class === "git"`.
7. Raw lines written before the change still read back with an empty command and `other`. **Every
   raw file other than the one the receiver is currently appending to is byte-identical**, and the
   active day's file only ever **grew** — no existing line in it was rewritten. Stated this way
   because criterion 6 appends to that active file by construction, so a flat "no pre-existing
   `*.ndjson` changed size" would contradict criterion 6 whenever today's file already exists.
8. No stale "seven" remains **for the telemetry `env` block**: README.md's `setup` walkthrough,
   SKILL.md §13.2 *and* §13.3, and `setupPlan`'s comment in `scripts/ptp-otel-sink.js` all say eight.
   Swept with
   `grep -rn "seven-key\|seven keys\|seven managed\|exactly seven\|Seven, not five" README.md skills/ scripts/`
   — a wider pattern than "seven keys" alone, because the three real stale sites are phrased
   `seven-key` (README), `seven managed keys` (the sink comment), and `Seven, not five` (README's
   parenthetical), none of which that narrower pattern matches. The sweep's **only permitted**
   remaining match is `skills/ptp-telemetry/SKILL.md` §22.3, "**The managed keys — exactly seven**",
   which counts the **Codex consent record's** seven keys — an unrelated, correct seven that this
   change does not touch. "Returns no matches" would therefore be unsatisfiable.
9. `npx -y openspec validate 0037_01_otel-sink-bash-command-attr --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0037_01_otel-sink-bash-command-attr\brainstorm.md`
- `E:\git\AlmogMaayan\ptp\openspec\changes\0037_01_otel-sink-bash-command-attr\plan.md`
