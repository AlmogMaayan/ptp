# run-at-model — spec delta (0031_01)

## ADDED Requirements

### Requirement: ptp-run-at-model accepts an optional caller-side fast: switch

The `ptp-run-at-model` skill SHALL document, in exactly one place, an optional per-invocation `fast:on` /
`fast:off` switch that a user may embed anywhere in a ptp command's free-text or selector argument text to
declare that the opus agents spawned by that invocation should run in Claude Code **fast mode**. Recognition
SHALL be a **two-stage detect-then-validate**: (1) a *candidate* SHALL be detected as a whitespace-delimited
token that **begins with the exact lowercase literal prefix `fast:`**, bounded by start-of-string or
whitespace on the left and whitespace or end-of-string on the right — so a `fast:` substring inside a larger
word (e.g. `breakfast:on`, `x=fast:on`) SHALL NOT be a candidate; (2) each detected candidate's value SHALL
be validated case-sensitively against exactly the set `{on, off}`. A candidate that begins with the lowercase
`fast:` prefix but whose value is not exactly `on` or `off` — including `fast:`, `fast:true`, `fast:ON`, and
`fast:on.high` — SHALL be treated as **recognized-but-invalid** and SHALL refuse; it SHALL NOT fall through
as "absent". Only a non-lowercase prefix (e.g. `Fast:on`) SHALL fall through as absent, mirroring the single
documented case-exception of the `model:` override token. At most one candidate SHALL be recognized per
invocation; two or more `fast:` candidates in the same argument text SHALL be treated as invalid (never a
"last one wins" resolution), and the refusal SHALL report **all** detected candidates rather than a single
offending token.

Resolution outcomes SHALL be: **absent** → **no fast-mode request** (fast off as far as ptp is concerned):
no preflight, no announcement, and no prompt note, the command behaving exactly as it did before this
requirement; **`fast:off`** → **no fast-mode request** stated explicitly, the token stripped, with behavior
identical to the absent case; **`fast:on`** → fast mode requested for that invocation only, with nothing
persisted and no ptp config file read or written; **invalid** → the calling command SHALL refuse and stop in
its outer session, reporting the
offending candidate(s) and the two valid values (`on`, `off`), **before** evaluating any branch guard,
spawning any subagent, or starting any Codex shell-out, and SHALL NOT silently fall back to OFF.

The parse-and-strip step SHALL run in the calling command's outer session **before** that command's own
argument grammar (e.g. change-id derivation, selector/free-text classification) and **before** that
command's own branch-name derivation or branch guard, so the token never contaminates a derived description,
a selector classification, or a derived branch name, and so an invalid token aborts before any branch is
cut. Throughout this capability, "fast off" SHALL mean *no fast-mode request was made for this invocation* —
never a claim about the live session's actual mode, which ptp cannot observe or control (see the never-enables
hard rule below). The `fast:` switch and the `model:<model>.<effort>` override token SHALL be documented as
independent:
both MAY appear in the same argument text, both SHALL be stripped, and an invalid candidate of either kind
SHALL refuse.

#### Scenario: Absent switch keeps fast mode off

- **WHEN** a command's argument text carries no `fast:` candidate
- **THEN** no fast-mode request is made and the command behaves exactly as it did before this requirement —
  no preflight is run, no announcement is emitted, and no fast-mode note is added to the subagent prompt (the
  live session's own mode is neither inspected nor asserted)

#### Scenario: Explicit fast:off is accepted and stripped

- **WHEN** a command's argument text carries `fast:off`
- **THEN** the token is stripped before the command's own argument grammar runs, no fast-mode request is
  made, and the command's behavior is identical to the absent case

#### Scenario: fast:on records the request for that invocation only

- **WHEN** a command's argument text carries exactly one `fast:on` candidate
- **THEN** fast mode is requested for that invocation only, the token is stripped, no ptp config file is read
  or written, and no Claude Code settings file is written — the preflight's settings access is read-only and
  serves the preflight alone, persisting nothing beyond the invocation

#### Scenario: A malformed lowercase fast: candidate refuses instead of being ignored

- **WHEN** a command's argument text carries a candidate beginning with the lowercase `fast:` prefix whose
  value is not exactly `on` or `off` (e.g. `fast:`, `fast:true`, `fast:ON`, `fast:on.high`)
- **THEN** the command refuses and stops in its outer session, reporting the offending candidate and the two
  valid values, without cutting a branch, spawning a subagent, or starting a Codex shell-out — and it does
  NOT silently fall through as absent

#### Scenario: Two or more fast: candidates are invalid and all are reported

- **WHEN** a command's argument text carries more than one `fast:` candidate (e.g. `fast:on … fast:off`)
- **THEN** the command refuses in its outer session and the refusal reports every detected candidate, rather
  than resolving to the last one

#### Scenario: A non-lowercase prefix falls through as absent

- **WHEN** a command's argument text carries `Fast:on` or any non-lowercase `fast:`-looking prefix
- **THEN** it is not a candidate at all, fast mode is off, and the command proceeds without a refusal

#### Scenario: The switch is stripped before the command's own argument grammar

- **WHEN** a command's argument text carries exactly one valid `fast:` candidate in a leading, middle, or
  trailing token position
- **THEN** the candidate is removed from the text before that command's change-id derivation,
  selector/free-text classification, branch-name derivation, and branch guard run

#### Scenario: A fast: and a model: token coexist in one argument text

- **WHEN** a command's argument text carries both a valid `model:<model>.<effort>` token and a valid `fast:`
  switch
- **THEN** both are parsed and stripped in the outer session before the command's own argument grammar, the
  resolved target comes from the `model:` token, and the fast-mode request comes from the `fast:` switch

### Requirement: fast:on runs a read-only fast-mode preflight and announces the outcome

`ptp-run-at-model` SHALL NOT attempt to enable fast mode for a spawned agent, and when fast mode is
requested the outer session SHALL run a cheap **read-only fast-mode preflight** and SHALL announce its
outcome once before the main run starts. This follows from the platform: Claude Code fast mode is a
**session-level** setting — enabled by the interactive `/fast` toggle, by `"fastMode": true` in a settings
file, or by `claude -p --settings '{"fastMode": true}'` — and is **not** a parameter of the Agent tool, of
the workflow `agent()` API, or of subagent frontmatter, so no per-spawn enablement exists.

The preflight SHALL consider the `CLAUDE_CODE_DISABLE_FAST_MODE` environment variable and the `fastMode` and
`fastModePerSessionOptIn` keys of the layered Claude Code settings files. It SHALL be read-only and
best-effort: it SHALL NOT write any settings file, and a missing, unreadable, or malformed settings layer SHALL
be **ignored** — never fatal, and never by itself decisive. The advisory outcome applies only when the
**combined** layered resolution does not verify fast mode; a degenerate layer alongside a layer that does
supply a winning `fastMode: true` still yields verified-on.

Both keys SHALL be resolved by the **same layered read** ptp already uses for its own config — each layer
evaluated independently and in order, a later layer's explicitly present value **overriding** an earlier
layer's, and a layer that is missing, unreadable, unparseable, or carries a non-boolean value **ignored**
(leaving the prior layer's value in force):

1. `~/.claude/settings.json`
2. `~/.claude/settings.local.json`
3. `<repo>/.claude/settings.json`
4. `<repo>/.claude/settings.local.json`

So an explicit `"fastMode": false` in layer 3 or 4 SHALL override a `"fastMode": true` in layer 1 or 2, and a
key absent from every layer SHALL resolve as **not set** (equivalent to `false` for this preflight). The
verified-on announcement SHALL name the **highest-precedence layer that supplied the winning value**.

The environment variable's predicate SHALL be defined **once** and reused verbatim wherever the variable is
mentioned: take the variable's raw value, **trim leading and trailing whitespace**, and compare
**case-insensitively** — the variable SHALL be treated as disabling fast mode when the trimmed value is
non-empty and is neither `0` nor `false`. So `1`, `true`, and `TRUE` disable, while unset, empty,
all-whitespace, `0`, `false`, `False`, and ` FALSE ` do not. This predicate SHALL take precedence over every
settings layer. The reader SHALL never STOP or fail the command over a settings typo: a degenerate layer SHALL
be ignored, and — after the higher-precedence no-op checks — the advisory outcome SHALL apply only when the
**combined surviving** settings resolution does not verify fast mode.

The preflight SHALL resolve to **exactly one** announced outcome. Because the four outcomes overlap — a
non-opus target may also have `fastMode` set, and a `main=codex` invocation may also be unverifiable — they
SHALL be evaluated in this fixed **precedence order**, and the **first** match SHALL be the single announced
outcome:

1. **No-op — `main=codex`** — `ptp-agent-roles` resolves `main=codex`: the session SHALL emit a one-line note
   that the Codex main run has no fast mode and that its model/effort continue to come from `codex.model` /
   `codex.reasoningEffort`, and SHALL proceed. This SHALL be documented rather than silently ignored.
2. **No-op — non-opus target** — the resolved target model is not `opus` (e.g. a `sonnet.medium` command or a
   `model:sonnet.high` override): the session SHALL emit a one-line note that fast mode exists only on Opus
   and SHALL proceed. This SHALL NOT be an error.
3. **Verified-on** — the layered read resolves `fastMode` to true, resolves `fastModePerSessionOptIn` to
   anything other than true, and fast mode is not disabled by environment: the session SHALL announce that
   fast mode is enabled in configuration (naming the winning layer's file) and that the spawned opus subagent inherits the session's fast mode, then proceed.
   The announcement SHALL be phrased as what configuration reports, NOT as a guarantee about the live session.
4. **Advisory (non-blocking)** — fast mode is off, not verifiable, disabled by environment, or gated by
   `fastModePerSessionOptIn`: the session SHALL emit a non-blocking advisory and SHALL **proceed** with the
   request recorded. It SHALL NOT refuse, because an interactive `/fast` toggle leaves no file trace and a
   refusal would block an already-correct session. The remediation named SHALL be **specific to the reason the
   preflight did not verify**, because the three enablement mechanisms are not interchangeable. Since a single
   configuration can match more than one sub-reason (e.g. `fastMode` false **and**
   `fastModePerSessionOptIn` true), the sub-reasons SHALL themselves be evaluated **first-match in this
   order**, so exactly one sub-reason row SHALL be selected and only that row's remediation text SHALL be
   emitted (sub-reason 3 legitimately names three interchangeable enablement options; the "exactly one"
   constraint is on the row, not on the number of options within it). Whichever row fires, the advisory SHALL also
   carry one clause stating that fast mode is billed at a higher rate from usage credits, so it never steers
   a user into enabling fast mode without that cost stated:
   1. *Disabled by environment* → unset `CLAUDE_CODE_DISABLE_FAST_MODE` (or set it to `0`) and start a new
      session; the advisory SHALL NOT offer `/fast` or a settings-file edit as a remedy here, since the
      environment variable overrides every settings layer and neither would take effect.
   2. *Gated by `fastModePerSessionOptIn`* → `/fast` in this interactive session (which is exactly the
      per-session opt-in the gate expects); the advisory SHALL note that a settings-file `"fastMode": true`
      alone does **not** take effect while the gate is set, so a file-only fix must also clear or set
      `"fastModePerSessionOptIn": false`.
   3. *Not configured / resolved false* → `/fast` in this interactive session, `"fastMode": true` in the user
      settings file, or `claude -p --settings '{"fastMode": true}'` for a headless run.

Because outcomes 1 and 2 short-circuit, a no-op invocation SHALL NOT emit the advisory's remediation text
(which could never make that particular run fast) and MAY skip the settings read entirely. Outcomes 3 and 4
therefore apply only when the resolved target model is `opus` and `main=claude`.

When fast mode is requested and the resolved target model is `opus` with `main=claude`, the subagent prompt
SHALL additionally carry a one-line fast-mode note alongside the existing effort directive, recording that
fast mode was requested and that it is a session-level setting the run does not control. This note SHALL be
informational only and SHALL NOT alter the resolved model or the effort directive.

`ptp-run-at-model` SHALL state as a hard rule that ptp never enables fast mode, never writes `fastMode` (or
any other Claude Code setting) into any settings file, and never reports a *requested* fast mode as an
*enabled* one.

#### Scenario: Verified-on announces the configured source and proceeds

- **WHEN** `fast:on` is requested, the resolved target is `opus.<effort>`, `main=claude`, and a layered
  settings file sets `"fastMode": true` with no `fastModePerSessionOptIn` and no disabling environment
  variable
- **THEN** the outer session announces once that fast mode is enabled in configuration (naming that file)
  and that the spawned opus subagent inherits it, then spawns the subagent as usual

#### Scenario: Unverifiable fast mode advises and still proceeds

- **WHEN** `fast:on` is requested with a resolved `opus.<effort>` target and `main=claude`, but the layered
  read resolves `fastMode` to not-set or false (including an explicit `false` in a higher-precedence layer
  overriding an earlier `true`), or resolves `fastModePerSessionOptIn` to true, or
  `CLAUDE_CODE_DISABLE_FAST_MODE` satisfies the disabling predicate defined above (trimmed, case-insensitive,
  non-empty and neither `0` nor `false`)
- **THEN** the outer session emits a non-blocking advisory whose remediation matches the reason it did not
  verify — the `/fast` / settings-file / `--settings` trio for a plain not-configured case, the `/fast`-or-also-
  clear-the-gate wording for `fastModePerSessionOptIn`, and unset-the-variable for the environment case (not
  `/fast` or a settings edit, which the variable would override) — the advisory additionally noting that fast
  mode is billed at a higher rate from usage credits, and the command proceeds with the request
  recorded rather than refusing

#### Scenario: Malformed settings file degrades to the advisory rather than failing

- **WHEN** `fast:on` is requested and a settings layer exists but cannot be read or parsed
- **THEN** that layer is ignored and the remaining layers still resolve normally; if no layer then supplies a
  winning `fastMode: true`, the preflight treats fast mode as not verified, emits the advisory, and the
  command proceeds — the malformed file never fails the command

#### Scenario: fast:on with a non-opus target is a documented no-op

- **WHEN** `fast:on` is requested for a command whose resolved target model is not `opus` (e.g.
  `sonnet.medium`, or an explicit `model:sonnet.high` override)
- **THEN** the session emits a one-line note that fast mode exists only on Opus and proceeds normally,
  treating the combination as legal rather than as an error

#### Scenario: fast:on under main=codex is a documented no-op

- **WHEN** `fast:on` is requested and `ptp-agent-roles` resolves `main=codex`
- **THEN** the session emits a one-line note that the `codex exec` main run has no fast mode and that its
  model/effort come from `codex.model` / `codex.reasoningEffort`, and the shell-out proceeds unchanged

#### Scenario: An overlapping no-op outcome wins over the verified/advisory pair

- **WHEN** `fast:on` is requested for an invocation that matches more than one outcome — e.g. a resolved
  `sonnet.medium` target in a session whose settings file sets `"fastMode": true`, or a `main=codex`
  invocation in which no settings file sets `fastMode`
- **THEN** exactly one outcome is announced and it is the higher-precedence no-op (`main=codex` first, then
  non-opus target), so no verified-on claim and no `/fast` remediation advisory is emitted for a run that
  fast mode could not apply to

#### Scenario: The spawn prompt records the requested mode without changing model or effort

- **WHEN** `fast:on` is requested, the resolved target is `opus.<effort>`, and `main=claude`
- **THEN** the subagent prompt carries a one-line informational fast-mode note next to the effort directive,
  while the `model` parameter and the effort directive themselves are exactly what they would have been
  without the switch

#### Scenario: ptp never enables or claims to enable fast mode

- **WHEN** any ptp command processes a `fast:on` switch
- **THEN** no settings file is written, no attempt is made to toggle the session's fast mode, and no output
  states that ptp enabled fast mode — only that it was requested, and whether configuration reports it
  enabled

### Requirement: Every ptp-run-at-model caller recognizes the fast: switch generically

The `fast:` switch SHALL be a **generic** contract rather than a per-command opt-in: `ptp-run-at-model` SHALL
state once that **every** command that references the skill and accepts free-text or selector arguments
recognizes the `fast:on` / `fast:off` switch on that argument text and MUST parse-and-strip it in the outer
session per the switch's single-source section. No command file SHALL restate the switch's grammar,
validation, or refusal contract, and the contract SHALL NOT depend on an enumerated list of supporting
commands that must be extended as commands are added.

This generic obligation SHALL NOT modify the narrower, explicitly enumerated supporting-caller list of the
existing `model:<model>.<effort>` override token, which continues to apply only to the commands it names.

#### Scenario: A command inherits the switch without restating its grammar

- **WHEN** any command that references `ptp-run-at-model` receives an argument text containing a valid
  `fast:` switch
- **THEN** that command parses and strips the switch in its outer session per the `ptp-run-at-model`
  section, without its own file restating the grammar or being individually enumerated as a supporting caller

#### Scenario: The model: token's supporting-caller list is unchanged

- **WHEN** the `fast:` switch's generic caller obligation is documented
- **THEN** the `model:` override token's own enumerated supporting-caller list is left as-is, and the two
  mechanisms' scopes remain independently documented
