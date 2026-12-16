# Brainstorm — 0010_01_configurable-review-iteration-cap

> Autonomous brainstorm (no clarifying questions asked). Assumptions are documented inline and
> marked **ASSUMPTION**. This is the first artifact written into the change folder and feeds
> `writing-plans` → the OpenSpec proposal/design/tasks/spec-delta.

## Problem

The ptp review/codex loop protocol (`skills/ptp-review-loop/SKILL.md`) hardcodes its iteration cap
at **5**:

- the in-conversation state table: `| MAX_ITERATIONS | 5 | constant (not configurable in v1) |`
- a hard rule: *"Iteration cap is fixed at 5. There is no `--max-iterations` flag in v1. If the cap
  is hit, report and stop — do not silently increment past it."*

The same "5" is restated verbatim across the four loop **command** files as "the iteration cap (5)"
and "Iteration cap is **5** and is not configurable":

- `commands/review-loop.md`
- `commands/codex-review-loop.md`
- `commands/review-plan-loop.md`
- `commands/codex-review-plan-loop.md`

A user who wants more (or fewer) review/fix iterations before the loop gives up has no knob. The
request: make this cap configurable the **same way `codex.mode` is** — a layered JSON config, user
(global) config overridden by project config when defined — with a default of **5**.

## Goal of this slice (01 of 2)

This is slice **01** of a 2-slice split. Scope is intentionally narrow:

1. Introduce a new layered-config key `review.maxIterations` (default 5).
2. Have `ptp-review-loop` **resolve** `MAX_ITERATIONS` from that layered config at the start of a
   loop run, replacing the hardcoded constant.
3. Update the 4 loop command files' verbiage so they no longer claim the cap is "5 and not
   configurable" — instead "the configured iteration cap (default 5)".
4. Add a behaviour-bearing spec capability for the configurable cap.

**Out of scope (slice 02):** the interactive `/ptp:config` editor and `skills/ptp-config`'s
parameter registry. Slice 02 will add `review.maxIterations` to the editor so a user can set it
interactively; slice 01 only makes the **reader** honor the key and the writer-by-hand path work.
A user in slice 01 sets the value by hand-editing the JSON, exactly as they could for `codex.mode`
before it gained an editor entry. Slice 02 depends on slice 01.

## Nature of the repository

**ASSUMPTION (verified from the repo):** this is a Claude Code *plugin* made of markdown skills and
commands — there is **no compiled code**. "Implementation" means editing markdown: the resolver
prose in `ptp-review-loop/SKILL.md`, its state table + hard rule, and the 4 command files. There is
no executable test suite; verification is contract review of the markdown plus
`npx -y openspec validate --strict`. The plan's tasks reflect markdown edits + a spec delta, not a
code build.

## Approaches considered

### A. Mirror `codex.mode` exactly — namespaced object `review.maxIterations` (CHOSEN)

Add a new top-level config namespace `review` with key `maxIterations`, JSON shape
`{ "review": { "maxIterations": <int> } }`. Resolve it with the **identical** layered-read posture
the `ptp-codex-mode` skill documents for `codex.mode`: read global `~/.claude/ptp/config.json`
first, then project `<repo>/.claude/ptp/config.json` overriding key-by-key; any missing file /
missing key / unparseable JSON / invalid value falls back to the default **5**; a forgiving reader
that **never throws and never STOPs over a config typo**.

- **Pros:** zero new mechanism — reuses the exact two-file precedence and forgiving-reader posture
  the codebase already documents and that users already understand from `codex.mode`. Namespacing
  under `review` mirrors `{ "codex": { "mode": … } }` and leaves room for future `review.*` keys.
  Purely additive: default 5 reproduces today's behaviour byte-for-byte, no backward-compat break.
- **Cons:** introduces a second config namespace, but that is the natural shape and matches the
  request ("same way use codex is configured").
- **Verdict:** chosen. It is exactly what the request asks for and reuses the canonical pattern.

### B. Flat top-level key `maxIterations` (REJECTED)

Shape `{ "maxIterations": 5 }`, no namespace.

- **Pros:** one less level of nesting.
- **Cons:** diverges from the `{ "codex": { "mode": … } }` precedent, pollutes the config root, and
  gives no home for future review-related keys. The request explicitly says "same way" as
  `codex.mode`, which is namespaced. Rejected.

### C. CLI flag `--max-iterations` (REJECTED)

A per-invocation flag instead of (or in addition to) config.

- **Pros:** per-run override.
- **Cons:** the current hard rule explicitly says "There is no `--max-iterations` flag in v1"; the
  request is specifically about a **config file** "the same way use codex is configured". Adds a
  parsing surface the loop commands do not currently have. YAGNI for this slice. Rejected — config
  is the asked-for mechanism.

## Valid-value contract (decided)

**ASSUMPTION / DECISION (authoritative, per the change brief):** a valid value is a **positive
integer ≥ 1**. Anything that is not a positive integer — a non-integer (`5.5`), a string (`"5"`),
zero or negative (`0`, `-1`), a boolean (`true`), or any wrong type — is **invalid** and falls back
to the default **5** with the same forgiving posture as an out-of-enum `codex.mode`. **No upper
bound is enforced** (YAGNI) — a user who sets `1000` gets `1000`; the cap is the user's
responsibility, mirroring how `codex.mode` enforces only the enum and nothing more.

This is the single substantive difference from `codex.mode`'s validation: `codex.mode` validates
membership in an enum `{auto, required, off}`; `review.maxIterations` validates "positive integer".
Both share the identical *failure response*: silently fall back to the default.

## When resolution happens

`ptp-review-loop` resolves `MAX_ITERATIONS` **once, at the start of a loop run**, then treats it as
the constant it is today for the remainder of that run. (No mid-loop re-read — config is read once,
the value is fixed for the duration, exactly as a constant was.) When the resolved cap is hit, the
behaviour is **unchanged**: report and stop at the `ITERATION CAP REACHED` terminal state — do not
silently increment past it.

## Behaviour preservation

Default 5 = today's behaviour exactly. Every existing run with no config file, or no `review` key,
or a malformed config, hits the same cap of 5 it always did. Purely additive; nothing a current
user does breaks.

## Spec capability decision

**ASSUMPTION / DECISION:** create a **new** capability `review-loop` (folder
`specs/review-loop/spec.md` under the change). There is no existing `openspec/specs/review-loop`
capability (verified: the specs dir holds `codex-mode`, `config`, `deploy`, … but no `review-loop`),
so a new capability with `## ADDED Requirements` is the clean fit — the behaviour-bearing concept
(the loop's iteration cap and how it is resolved) does not belong inside `codex-mode` (that
capability is specifically about the Codex-phase gate) nor `config` (slice 02's editor territory).
The new requirement states: the cap is resolved from layered config with default 5 and the forgiving
posture, with scenarios mirroring `codex-mode`'s (project overrides global; missing/malformed/invalid
→ default 5; a valid positive integer is honored).

## Risks / edge cases

- **A user setting a huge value** (e.g. `100000`) → honored; no upper bound. Acceptable (their
  responsibility); documented as a non-goal to clamp.
- **Drift between the resolver prose and the 4 command files** → all five files must agree the cap is
  configurable with default 5. A verification task greps for any lingering "not configurable" /
  "fixed at 5" wording.
- **Slice boundary leak** → must NOT touch `skills/ptp-config` or `commands/config.md`. A
  verification task confirms neither is modified.
- **Forgiving-reader regressions** → an invalid value must fall back to 5, never STOP. Mirrors the
  `codex-mode` posture exactly; called out in a scenario.

## Decided design (one paragraph)

Add a `review.maxIterations` layered-config key (shape `{ "review": { "maxIterations": <int> } }`,
default 5), resolved by `ptp-review-loop` at the start of a loop run using the **identical** layered
read + forgiving-reader posture `ptp-codex-mode` documents for `codex.mode` (global then project
override key-by-key; missing file / missing key / unparseable JSON / invalid value → default 5;
never throw, never STOP). Valid value = positive integer ≥ 1, no upper bound. Replace the hardcoded
`MAX_ITERATIONS = 5` constant + the "fixed at 5 / not configurable" hard rule in
`ptp-review-loop/SKILL.md`, and update the four loop command files' verbiage to "the configured
iteration cap (default 5) … configurable via `review.maxIterations` in ptp config". Add a new
`review-loop` spec capability. Do not touch the `/ptp:config` editor or `skills/ptp-config` (slice
02).
