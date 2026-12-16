# run-at-model — spec delta (0028_01)

## MODIFIED Requirements

### Requirement: Adopt run-at-model in the opus.high brainstorm commands

`/ptp:brainstorm` and `/ptp:brainstorm-only` SHALL run their brainstorm work via `ptp-run-at-model` at
`opus.high` — the **default** target (for `/ptp:brainstorm`, overridable per the `model:` override
paragraph below; `/ptp:brainstorm-only` is always `opus.high`) — instead of running it at the
in-session model. Their existing behavior, persisted outputs
(`openspec/changes/<id>/brainstorm.md` for `brainstorm`; `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`
for `brainstorm-only`), and STOP semantics SHALL be preserved — only the executing model changes, plus
the interactive→autonomous rewrite below.

Because the `ptp-run-at-model` subagent is non-interactive, each command's interactive
clarifying-question step (`brainstorm` step 4 / `brainstorm-only` step 3, "Ask only the clarifying
questions you truly need… Use AskUserQuestion…") SHALL be rewritten to **autonomous-assumption mode**:
the subagent SHALL NOT use AskUserQuestion and SHALL NOT pause to ask the user clarifying questions;
where a real choice exists it SHALL make a reasonable assumption, proceed, and document that assumption
inline in the brainstorm — mirroring `/ptp:plan`'s autonomous, no-clarifying-questions contract.

For both commands the `ptp-branch-guard` preamble ("Branch safety (first step)") SHALL run in the outer
session before the subagent is spawned (both are write-capable). For `/ptp:brainstorm` the step-1
change-id allocation SHALL also run in the outer session (it is cheap and the branch guard reads the
allocated id to name the branch). `/ptp:brainstorm-only` is epic-less and allocates no change id, so its
ONLY outer-session precondition SHALL be the branch guard. Neither command's brainstorm work spawns an
Agent or launches a Workflow — it invokes `superpowers:brainstorming` as an inline Skill call — so the
subagent's own branch-guard check SHALL be a no-op that does not launch `ptp-branch-prep`.

**`/ptp:brainstorm` SHALL additionally accept an optional `model:<model>.<effort>` override token**,
recognized anywhere in its raw argument text, per the "ptp-run-at-model accepts an optional caller-side
`model:` override token" requirement below. When present and valid, the resolved target for this
invocation SHALL be the override instead of the literal `opus.high`; when absent, the target SHALL be
`opus.high` exactly as before this requirement's addition. The token SHALL be parsed and stripped from
the argument text **before** step 1's change-id derivation, so it never contaminates the derived
`<desc>`. `/ptp:brainstorm-only` is out of scope for this override (unchanged — always `opus.high`).

#### Scenario: brainstorm runs at opus.high without asking to switch

- **WHEN** the user runs `/ptp:brainstorm` (with no `model:` override token) while the session is on a
  different model/effort
- **THEN** the brainstorm work (load context, Superpowers brainstorming, options + recommendation,
  persisting `openspec/changes/<id>/brainstorm.md`) runs in an `opus.high` subagent and the user is not
  prompted to switch the session model

#### Scenario: the brainstorm subagent runs autonomously instead of asking clarifying questions

- **WHEN** the `/ptp:brainstorm` or `/ptp:brainstorm-only` subagent reaches a point where it would
  previously have asked the user a clarifying question (via AskUserQuestion or in prose)
- **THEN** it does NOT prompt the user; instead it makes a reasonable assumption, proceeds, and documents
  that assumption inline in the persisted brainstorm — matching `/ptp:plan`'s autonomous contract

#### Scenario: brainstorm outer branch guard and id allocation run before the spawn

- **WHEN** the user runs `/ptp:brainstorm` while HEAD is on `master`
- **THEN** the outer session settles the step-1 change-id allocation and cuts the feature branch via
  `ptp-branch-guard` first (launching the `ptp-branch-prep` workflow in the outer session), and only then
  spawns the resolved-target subagent (`opus.high` by default, or the valid `model:` override), whose own
  branch-guard check is a no-op that does not launch `ptp-branch-prep`

#### Scenario: brainstorm-only is epic-less with only the branch guard outer

- **WHEN** the user runs `/ptp:brainstorm-only`
- **THEN** the outer session runs only the `ptp-branch-guard` preamble (no change-id allocation, because
  the command is epic-less), and the brainstorm work — including persisting
  `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md` — runs in the `opus.high` subagent

#### Scenario: brainstorm honors a valid model: override

- **WHEN** the user runs `/ptp:brainstorm model:fable.high <request>`
- **THEN** the outer session parses and strips the `model:fable.high` token before deriving the
  change id, and the brainstorm work runs in a `fable` subagent with the `high` effort directive
  instead of `opus.high`

#### Scenario: brainstorm refuses an invalid model: token

- **WHEN** the user runs `/ptp:brainstorm model:gpt5.high <request>` (an unrecognized model name)
- **THEN** the command STOPs in the outer session reporting the offending token and the valid model/
  effort enums, without cutting a branch, allocating a change id, or spawning a subagent

## ADDED Requirements

### Requirement: ptp-run-at-model accepts an optional caller-side model: override token

The `ptp-run-at-model` skill SHALL document, as an opt-in mechanism available to any caller that
chooses to support it, an optional `model:<model>.<effort>` token that a user may embed anywhere in a
command's free-text argument to override that command's stated default target for a single invocation.
Recognition SHALL be a **two-stage detect-then-validate**: (1) a *candidate* SHALL be detected as a
whitespace-delimited token that **begins with the lowercase literal `model:`** (bounded by
start-of-string or whitespace on the left and whitespace or end-of-string on the right, so a `model:`
substring inside a larger word such as `premodel:opus.high` is NOT a candidate) — detection SHALL key
on the `model:` prefix, NOT on a dot-bearing pattern; (2) each detected candidate SHALL be validated
against the exact grammar `model:<one of sonnet, opus, haiku, fable>.<one of low, medium, high, xhigh>`.
`<model>` SHALL be validated against exactly the set `{sonnet, opus, haiku, fable}` (the Agent tool's
own model enum) and `<effort>` SHALL be validated against exactly the set `{low, medium, high, xhigh}`
(this skill's existing effort-directive table keys), matched case-sensitively against these lowercase
values. Because detection keys on the `model:` prefix (not on a dot), a candidate that begins with the
lowercase `model:` prefix but does not match the exact grammar — a missing or empty effort
(`model:opus`, `model:opus.`), an empty model (`model:.high`), an unknown name, or extra dots — SHALL
be treated as a **recognized-but-invalid** token that refuses; it SHALL NOT fall through as "absent".
Only a non-lowercase prefix (e.g. `Model:...`) — never a lowercase-`model:` candidate with a wrong body
— falls through as absent. At most one candidate SHALL be recognized per invocation; two or more
`model:` candidates found in the same argument text SHALL be treated as invalid (not a "last one wins"
resolution), and the refusal SHALL report all detected candidates rather than a single "offending
token". The parse-and-strip
step SHALL run in the calling command's outer session, before that command's own argument grammar
(e.g. change-id derivation, selector/free-text classification) **and before that command's own outer
branch-name derivation or branch guard** is applied, so the token never contaminates that grammar or a
derived branch name. When no candidate is present, the command's target SHALL be its own stated
default, unchanged. When exactly one valid candidate is present, the resolved literal SHALL replace that
default as the target passed to this skill for that invocation only — no config file is read or
written. When a candidate is present but does not parse as one of the 4 valid models joined by `.` to
one of the 4 valid efforts (including the multiple-candidate case), the calling command SHALL refuse and
stop in the outer session — reporting the offending candidate(s) and the two valid enums — before evaluating
any branch guard or spawning any subagent or Codex shell-out; it SHALL NOT silently fall back to the
command's default target.

#### Scenario: Absent token preserves the command's default target

- **WHEN** a supporting command's argument text carries no `model:` token
- **THEN** the resolved target is that command's own stated default, exactly as if this requirement
  did not exist

#### Scenario: Valid token overrides the default for one invocation

- **WHEN** a supporting command's argument text carries a token matching one of the 4 valid models
  joined by `.` to one of the 4 valid efforts
- **THEN** the resolved target for that invocation is the token's literal value, and no config file is
  read or written to persist it

#### Scenario: Invalid token refuses before any spawn

- **WHEN** a supporting command's argument text carries a `model:` token that does not parse as
  `<one of sonnet|opus|haiku|fable>.<one of low|medium|high|xhigh>`, or carries more than one such
  token
- **THEN** the command refuses and stops in the outer session, reporting the offending token(s) and the
  two valid enums, without cutting a branch, allocating any id, or spawning a subagent or Codex
  shell-out

#### Scenario: A lowercase model: candidate with a wrong body refuses instead of being ignored

- **WHEN** a supporting command's argument text carries a candidate beginning with the lowercase
  `model:` prefix that omits the effort or is otherwise malformed (e.g. `model:opus`, `model:opus.`,
  or `model:.high`)
- **THEN** the command treats it as a recognized-but-invalid token and refuses in the outer session
  (reporting the offending candidate and the valid enums) — it does NOT silently fall through as
  "absent" and run at the default target

#### Scenario: Token is stripped before the command's own argument grammar runs

- **WHEN** a supporting command's argument text carries exactly one valid `model:` candidate (a
  whitespace-delimited token beginning with the lowercase `model:` prefix) in a leading, middle, or
  trailing token position
- **THEN** the candidate is removed from the text before that command's own change-id derivation or
  selector/free-text classification runs, so the token never appears in a derived description or is
  misread as part of a selector (an invalid or a second `model:` candidate instead refuses per the
  scenarios above, before the command's own argument grammar runs)
