# 0031_01_fast-mode-switch-contract

> **Slice 1 of 2 in epic `0031`.** This slice defines the `fast:` switch contract and wires it through the
> shared `skills/ptp-run-at-model/SKILL.md` spawn surface. Slice **`0031_02`** depends on this slice's
> contract and threads the same switch through the workflow-backed `full` family
> (`workflows/ptp-full-apply.js`, `/ptp:full`, `/ptp:full-apply`, `/ptp:full-plan`, `skills/ptp-full`,
> `skills/ptp-full-apply`, `agents/ptp-apply.md`, `agents/ptp-review.md`) — which deliberately does **not**
> route through `ptp-run-at-model`.

## Why

Claude Code's fast mode makes Opus responses up to 2.5× faster at the same quality, but it is a
session-level setting a user must remember to turn on — ptp commands offer no way to express "I want this
run fast," and no way to tell the user their `opus.high` subagent is about to run at standard speed.

## What Changes

- `skills/ptp-run-at-model/SKILL.md` gains a new documented section defining an optional, per-invocation
  **`fast:on` / `fast:off`** switch — grammar, two-stage detect-then-validate, refusal contract,
  strip-before-use ordering, and honoring semantics — as the single source of truth.
- `fast:on` triggers a cheap **read-only fast-mode preflight** in the calling command's outer session
  (layered Claude Code settings files + `CLAUDE_CODE_DISABLE_FAST_MODE`) that either confirms fast mode is
  enabled or emits a **non-blocking advisory** with the exact remediation, then proceeds.
- When fast is ON **and** the resolved model is `opus` **and** `main=claude`, the subagent prompt carries a
  one-line **fast-mode note** alongside the existing effort directive (a paper trail, not an enablement
  mechanism).
- Documented **no-ops**: a non-opus resolved target, and `main=codex` — surfaced as a one-line note, never
  silently ignored, never fatal.
- **Generic caller obligation** stated once: every command referencing `ptp-run-at-model` recognizes the
  switch on its free-text/selector argument text and parses-and-strips it in the outer session. No command
  file restates the grammar; no per-command enumeration is introduced.
- `README.md` documents the switch and gains one version-history row; `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` bump `0.2.2` → `0.2.3`.
- Not breaking: absent token = today's behavior, byte-identical.

## Context

Every opus-spawning ptp command that runs a single linear step routes its real work through
`skills/ptp-run-at-model/SKILL.md`, which runs exactly one foreground **main run** per invocation — at the
default `main=claude` that is one Agent-tool subagent at a caller-named `<model>.<effort>` target with effort
injected as a **prompt directive** (the Agent tool has no effort parameter); at `main=codex` it is a
write-capable `codex exec` shell-out whose model/effort come from `codex.model` / `codex.reasoningEffort`.
That skill already owns a structurally identical per-invocation opt-in mechanism:
the "Optional caller-side `model:` override token" section, whose grammar, validation, refusal contract,
and strip-before-use ordering are documented once there and merely *referenced* by supporting commands
(`commands/brainstorm.md`, `commands/prd.md`, `commands/brainstorm-full.md`, `commands/prd-full.md`) and
mirrored in `openspec/specs/run-at-model/spec.md`.

Nothing in ptp expresses a *speed* posture. Claude Code fast mode — documented at
`https://code.claude.com/docs/en/fast-mode` — is enabled by the interactive `/fast` Tab-toggle, by
`"fastMode": true` in a settings file, or by `claude -p --settings '{"fastMode": true}'`; it is available
only on Opus 5 / Opus 4.8, is orthogonal to effort, and is **not** a parameter of the Agent tool, of the
workflow `agent()` API, or of subagent frontmatter. It also cannot be toggled programmatically mid-session:
`/fast` is interactive-only and a settings write is read at session start. Because subagents run inside the
session, a session already in fast mode is exactly what makes ptp's spawned opus agents fast.

The gap is therefore not "flip a flag on the spawn" — that flag does not exist. It is that a user has no
way to *declare* the intent on the command line, and ptp has no way to tell them whether the session
actually satisfies it. This slice closes that gap on the `ptp-run-at-model` surface; the workflow-backed
`full` family (`workflows/ptp-full-apply.js`, whose `agent()` calls hardcode `model: 'opus'`) is slice
`0031_02`.

## Goals

- A user can append `fast:on` (or `fast:off`) anywhere in the argument text of a ptp command that routes
  through `ptp-run-at-model`, and the token is stripped before that command's own argument grammar runs.
- Absent token resolves to fast **off** — the pre-change behavior, unchanged.
- A malformed lowercase-`fast:`-prefixed candidate (`fast:`, `fast:true`, `fast:ON`, `fast:on.high`), or
  two or more candidates, makes the command **refuse and stop in the outer session** — before any branch
  guard, any subagent spawn, and any Codex shell-out — reporting the offending candidate(s) and the two
  valid values.
- `fast:on` on an `opus` target with `main=claude` produces exactly one of two announced outcomes before the
  spawn: **verified** (fast mode found enabled, with the source path, and a note that the spawned opus agent
  inherits it) or **advisory** (fast mode not verifiable from files, with the remediation that actually applies
  to *why* it did not verify — the `/fast` / settings-file / `--settings` trio when it is simply not
  configured, but unset-the-variable when `CLAUDE_CODE_DISABLE_FAST_MODE` is what is blocking it) — and the
  command proceeds in both cases.
- A non-opus resolved target or `main=codex` yields a one-line documented no-op note, never an error — and,
  because the four outcomes overlap, the two no-ops take **precedence** over the verified/advisory pair so
  exactly one outcome is ever announced.
- The grammar and semantics are **defined once** for implementers, in `skills/ptp-run-at-model/SKILL.md` — the
  source of truth every caller references rather than restates; the `run-at-model` capability spec is its
  normative mirror (authored as this change's delta, synced into `openspec/specs/run-at-model/spec.md` at
  archive); README summarizes the switch and points at the skill; the plugin version is bumped in both
  manifests.

## Non-goals

- **Does not** enable, toggle, or persist fast mode. ptp never writes `fastMode` into any settings file and
  never claims to have turned fast mode on.
- **Does not** add a ptp config key (no `fast.*` in `~/.claude/ptp/config.json`) — the switch is
  per-invocation only, exactly like `model:`.
- **Does not** re-define fast mode as a deliberation/effort change. Effort and fast mode stay independent
  dials; `fast:on` never alters the effort directive or the resolved model.
- **Does not** touch the workflow-backed `full` family — `workflows/ptp-full-apply.js`, `/ptp:full`,
  `/ptp:full-apply`, `/ptp:full-plan`, `skills/ptp-full`, `skills/ptp-full-apply`, `agents/ptp-apply.md`,
  `agents/ptp-review.md` are slice `0031_02`.
- **Does not** rewrite the existing `model:` section's narrower supporting-caller list, and does not edit
  individual command files to restate the new grammar.
- **Does not** add a hard gate that blocks a command when fast mode cannot be verified.

## Alternatives considered

1. **Fast mode as a ptp-invented "speed bias" prompt directive** (inject a "prefer speed" directive and/or
   silently lower effort). Effort: lowest. Blast radius: small but *semantically* wrong — Claude Code
   documents fast mode as same-quality/lower-latency and effort as the quality-for-speed trade, so a switch
   named `fast` that degraded deliberation would implement a different feature than the one requested and
   collide with `effort` / `model:`. Reversibility: easy. **Rejected for dishonesty**, not for cost.
2. **Hard gate — `fast:on` refuses unless fast mode is provably enabled** (a `needs-human-action` STOP).
   Effort: same as chosen. Risk: **guaranteed false negatives** — an interactive `/fast` toggle leaves no
   file trace, so a correctly-configured session would be blocked from every `fast:on` invocation.
   **Rejected.**
3. **ptp writes `"fastMode": true` into the user settings file** to force the state. Rejected: mutates
   user-global Claude Code configuration as a side effect, persists beyond the invocation (contradicting the
   per-invocation contract), carries real billing consequences (fast mode draws on usage credits), and
   *still* would not affect the already-running session.
4. **Chosen — declared switch + read-only preflight + non-blocking advisory + prompt paper trail.** Mirrors
   the proven `model:`-token precedent; absent token is byte-identical to today; nothing persists; the one
   option that neither over-promises nor silently swallows the request.

## Design

**Where it lives.** One new section in `skills/ptp-run-at-model/SKILL.md`, sibling to *Optional caller-side
`model:` override token* (its *Propagation into the spawn prompt* subsection carrying the prompt paper
trail), plus one new *Hard rules* bullet and one appended frontmatter `description` clause — the complete set
of edits to that skill. Matching normative
requirements are authored in **this change's spec delta**
(`openspec/changes/0031_01_fast-mode-switch-contract/specs/run-at-model/spec.md`, capability `run-at-model`)
and are synced into `openspec/specs/run-at-model/spec.md` by `openspec archive` — the canonical spec is never
hand-edited by this slice.

**Grammar (two-stage detect-then-validate, mirroring `model:`).**
1. *Detect a candidate*: a whitespace-delimited token beginning with the exact lowercase literal prefix
   `fast:`, bounded by start-of-string/whitespace on the left and whitespace/end-of-string on the right. A
   `fast:` substring inside a larger word (`breakfast:on`, `x=fast:on`) is not a candidate.
2. *Validate the value* case-sensitively against exactly `on` or `off`. A lowercase-`fast:`-prefixed
   candidate that is not exactly `fast:on` or `fast:off` is **recognized-but-invalid** and refuses; it must
   not fall through as absent. A non-lowercase prefix (`Fast:on`) is never a candidate and falls through as
   absent — the one documented case-exception, exactly as for `model:`. Two or more candidates → invalid,
   and the refusal reports **all** detected candidates.

**Resolution outcomes.** Absent → OFF (unchanged behavior). `fast:off` → OFF explicitly (valid, stripped,
no behavior change). `fast:on` → fast requested for this invocation only; nothing persisted; no ptp config
read or written. Invalid → the calling command refuses and STOPs in its outer session before the branch
guard, before any subagent spawn, and before any Codex shell-out, reporting the offending candidate(s) and
the two valid values.

**Ordering.** The parse-and-strip runs in the caller's outer session before that command's own argument
grammar (change-id derivation, selector/free-text classification) and before any branch-name derivation or
branch guard — the same rule the `model:` token already carries, for the same reasons (a leftover token
could contaminate a derived description, be misread as a selector, or leak into a branch name; an invalid
token must abort before a branch is cut). `fast:` and `model:` are **independent**: both may appear in the
same argument text, both are stripped, and an invalid token of either kind refuses.

**Honoring semantics (the crux).** ptp cannot set fast mode on a spawn, so `fast:on` runs a cheap read-only
**fast-mode preflight** in the outer session: read `fastMode` / `fastModePerSessionOptIn` from the layered
Claude Code settings files (`~/.claude/settings.json`, `~/.claude/settings.local.json`,
`<repo>/.claude/settings.json`, `<repo>/.claude/settings.local.json` — later layers overriding earlier ones,
degenerate layers ignored, exactly like ptp's own forgiving layered config reader) and check
`CLAUDE_CODE_DISABLE_FAST_MODE` (disabling when its whitespace-trimmed, case-insensitively compared value is
non-empty and neither `0` nor `false`, and overriding every settings layer). The four outcomes overlap, so they are evaluated in a fixed **precedence
order** and the first match is the single announced outcome:

1. **`main=codex`** (per `ptp-agent-roles`) → one-line documented no-op note: Codex has no fast mode; its
   model/effort keep coming from `codex.model` / `codex.reasoningEffort`.
2. **Non-opus resolved target** (a `sonnet.medium` command, or a `model:sonnet.high` override) → one-line
   documented no-op note: fast mode exists only on Opus.
3. **Verified-on** → announce once that fast mode is enabled (naming the source path) and that the spawned
   opus agent inherits it; proceed.
4. **Not verifiable / off / per-session-opt-in / disabled-by-env** → emit a **non-blocking advisory** naming
   the remediation **specific to why it did not verify**, because the three enablement mechanisms are not
   interchangeable. A configuration can match several sub-reasons at once, so they too are **first-match** in a
   fixed order: (i) *disabled by env* → unset `CLAUDE_CODE_DISABLE_FAST_MODE` (or set it to `0`) and start a
   new session, since the variable overrides `/fast` and every settings layer; (ii) *gated by
   `fastModePerSessionOptIn`* → `/fast` in this session, noting that a settings-file `fastMode: true` alone
   will not take effect until the gate is cleared; (iii) *not configured / resolved false* → `/fast` Tab-toggle
   in this session, `"fastMode": true` in the user settings file, or
   `claude -p --settings '{"fastMode": true}'`. Proceed with the request recorded.

The two no-ops short-circuit: a no-op invocation never emits the advisory's remediation text (which could
not make that run fast) and may skip the settings read entirely.

**Propagation.** When fast is ON, the resolved model is `opus`, and `main=claude`, the subagent prompt carries
a one-line fast-mode note next to the existing effort directive, so the spawned agent's report can state the
requested mode. Hard rule: ptp never claims to have enabled fast mode and never writes `fastMode` anywhere.

**Caller obligation (generic).** Stated once in `ptp-run-at-model`: every command that references this skill
recognizes the `fast:` switch on its free-text/selector argument text and MUST parse-and-strip it in the
outer session per that section. No per-command file restates the grammar and no per-command enumeration is
added — deliberately broader than the `model:` section's narrower opt-in list, which is left untouched.

## Risks & edge cases

- **False-positive verification.** A settings file may say `fastMode: true` while the running session has it
  toggled off (or the fast-mode rate limit has fallen back to standard speed). The announcement is therefore
  phrased as what was *found in configuration*, not as a guarantee about the live session.
- **False-negative verification.** An interactive `/fast` toggle leaves no file trace — handled by making
  the advisory **non-blocking** rather than a refusal.
- **`fastModePerSessionOptIn: true`** makes `fastMode: true` non-authoritative for a fresh session; the
  preflight treats that combination as *not verified* and takes the advisory path.
- **`CLAUDE_CODE_DISABLE_FAST_MODE`** overrides every settings layer — reported as disabled-by-env with the
  same advisory path (and the env-specific remediation, which wins the advisory sub-reason order). The
  predicate is stated once — trim whitespace, compare case-insensitively, disabling iff the result is non-empty
  and neither `0` nor `false` — so the design, the skill section, and the spec scenarios cannot drift into
  "set at all" vs "set to `1`", nor disagree about `False` or ` false `.
- **Layer disagreement.** `fastMode: true` in the user settings file with an explicit `fastMode: false` in the
  project-local file resolves to **false** (later layer wins), so the preflight takes the advisory path — the
  precedence order is stated explicitly rather than left to the implementer.
- **Malformed / unreadable settings JSON** — the preflight is best-effort and read-only; a bad layer is
  **ignored** (the remaining layers still resolve, so a bad layer is never decisive on its own) and only a
  combined resolution that fails to verify takes the advisory path — never a failed command (mirroring ptp's
  "never fail over a config typo" rule).
- **Token collisions in free text.** A user request legitimately containing the word "fast" is unaffected
  because detection requires the whitespace-bounded `fast:` prefix; `breakfast:on` is not a candidate.
- **Both tokens present** (`model:sonnet.high fast:on`) — both stripped; the non-opus no-op note applies.
- **Cost surprise.** Fast mode is billed at a higher rate from usage credits; the README entry and the
  advisory both say so, and the default stays off.
- **Slice interaction.** Until `0031_02` lands, `fast:on` on `/ptp:full` / `/ptp:full-apply` is not honored
  by the workflow engine. The `ptp-run-at-model` section states its scope explicitly so the gap is
  documented rather than implied.

## Impact

- **Spec capabilities:** `openspec/specs/run-at-model/spec.md` (delta in
  `openspec/changes/0031_01_fast-mode-switch-contract/specs/run-at-model/spec.md`). No other capability
  changes; `plugin-docs`-style README/version content is carried in this slice's tasks, consistent with
  `0030_01` / `0030_02`.
- **Backwards compatibility:** fully backwards compatible — an argument text with no `fast:` candidate
  behaves exactly as before.
- **Docs:** README gains a per-invocation-switch section plus a Quick-reference mention and one
  version-history row (`0.2.3`, tagged `(0031_01)`).
- **Migration / telemetry:** none. No config keys, no persisted state, no CLI changes.

## Success criteria

1. `skills/ptp-run-at-model/SKILL.md` contains exactly one section defining the `fast:on` / `fast:off`
   grammar, its two-stage detect-then-validate rule, the refusal contract, the strip-before-use ordering,
   the preflight outcomes **and their precedence order**, the prompt paper trail, and the two documented
   no-ops — and it is the single **implementation-facing** source of truth for that grammar outside OpenSpec.
   The `run-at-model` capability spec (this change's delta, synced at archive) is its **normative mirror** and
   is expected to restate the rules in SHALL form — that is the OpenSpec contract, not a duplicate source.
   README (and its version-history row) may **summarize** the switch, but must point at the skill as the
   authority. No command file restates the grammar.
2. The skill states the generic caller obligation (every referencing command recognizes and strips the
   switch) without enumerating commands and without altering the `model:` section's supporting-caller list.
3. The skill's *Hard rules* include "never enables fast mode, never writes `fastMode` to any settings file,
   never reports a requested fast mode as an enabled one."
4. This change's spec delta (`specs/run-at-model/spec.md`, synced into `openspec/specs/run-at-model/spec.md`
   at archive — never hand-edited before then) carries requirements and scenarios for: absent → off;
   `fast:off` → off; valid `fast:on` → requested + preflight announcement; invalid/duplicate →
   outer-session refusal before spawn or branch cut; non-lowercase prefix → absent; strip-before-grammar;
   non-opus and `main=codex` no-ops; and the precedence order that keeps exactly one outcome announced.
5. `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` both read `0.2.3`, and README's
   Version history has a new top row tagged `(0031_01)`.
6. `npx -y openspec validate 0031_01_fast-mode-switch-contract --strict` passes.
7. No file under `workflows/`, `agents/`, `commands/full*.md`, `skills/ptp-full/`, or
   `skills/ptp-full-apply/` is modified by this slice.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0031_01_fast-mode-switch-contract\brainstorm.md`
- Design drill-down: `E:\git\AlmogMaayan\ptp\openspec\changes\0031_01_fast-mode-switch-contract\design.md`
- Precedent: `skills/ptp-run-at-model/SKILL.md` ("Optional caller-side `model:` override token"),
  `openspec/specs/run-at-model/spec.md`, archived changes `0028_01`, `0030_01`, `0030_02`
- Platform reference: `https://code.claude.com/docs/en/fast-mode`
