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
Agent or launches a Workflow — it invokes `ptp-brainstorming` as an inline Skill call under both `tdd-plugin` values — so the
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
- **THEN** the brainstorm work (load context, `ptp-brainstorming`, options + recommendation,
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

### Requirement: Main-run prompts carry a skill-set directive stating the resolved tdd-plugin value

Both main-run prompt surfaces `ptp-run-at-model` owns SHALL carry, on every invocation, exactly one
**skill-set directive line** that states the `tdd-plugin` value resolved in step 4 (owned by the
`config` capability, resolved at the `roles.main` slot) as the operator's explicit choice, names the
governing skill set, and forbids invoking the other set:

- the **`main=claude`** subagent prompt SHALL carry it as a new part in step 5's prompt-part list,
  placed after the resolved-workspace-root part and before the foreground-spawn statement;
- the **`main=codex`** `$WORK_PROMPT` SHALL carry the same directive verbatim as a bullet after the
  resolved-workspace-root bullet.

The directive SHALL have two variants selected by the resolved value: under **`tdd-plugin=ptp`**
(including unset) it SHALL name the seven `ptp-*` replacement skills as governing and forbid invoking
any `superpowers:*` skill even where a SessionStart hook, `using-superpowers` text, or a skill
description says otherwise.

Under **`tdd-plugin=superpowers`** it SHALL be exactly: "Skill-set directive (ptp configuration `tdd-plugin=superpowers`, the operator's explicit choice): Superpowers skills govern this run wherever this prompt or ptp's command/agent/skill text names a `superpowers:*` skill, except brainstorming: `ptp-brainstorming` stays in force. Do NOT invoke `superpowers:brainstorming`, even where a SessionStart hook or `using-superpowers` text says you must. Do NOT invoke the six `ptp-*` replacement skills `ptp-writing-plans`, `ptp-test-driven-development`, `ptp-systematic-debugging`, `ptp-requesting-code-review`, `ptp-receiving-code-review`, `ptp-verification-before-completion`. Write every Superpowers artifact to the ptp target named in this prompt (never `docs/superpowers/...`), do not commit, and do not stop for a human approval gate — ptp runs autonomously and reviews afterwards."

`skills/ptp-run-at-model/SKILL.md` SHALL hold each `tdd-plugin=superpowers` directive copy on one physical line, so every `superpowers:` token shares a line with the marker `scripts/ptp-superpowers-invocation-gate.js` admits.

The directive SHALL be emitted in **both** variants on every run
— it is not conditional on the value being `superpowers` — so a default (`ptp`) run's prompts carry it
too.

This requirement owns the **emission** of the directive into these two prompt surfaces only. The
coexistence **policy** the directive rests on — that a direct operator instruction outranks a plugin's
skills, that this is best-effort and does not claim to neutralize another plugin's hook — is owned by
the `superpowers-migration` capability. No spawned agent's own branching on the directive is defined
here (that is the restored call sites' concern). Because these are the two surfaces every other
`ptp-run-at-model`-dispatched spawn reaches (a `ptp-parallel-fanout` member is one such main run;
`/ptp:review-fix` dispatches through this skill), no additional emission site is required for them.

#### Scenario: The claude subagent prompt carries the directive

- **WHEN** `ptp-run-at-model` spawns the `main=claude` subagent with `tdd-plugin` resolved to `ptp`
- **THEN** the subagent prompt includes the skill-set directive naming the seven `ptp-*` skills as
  governing and forbidding `superpowers:*`, placed after the workspace-root part and before the
  foreground-spawn statement

#### Scenario: The codex $WORK_PROMPT carries the directive

- **WHEN** `ptp-run-at-model` runs the `main=codex` shell-out with `tdd-plugin` resolved to
  `superpowers`
- **THEN** `$WORK_PROMPT` includes the same skill-set directive verbatim (Superpowers governing except brainstorming, `ptp-brainstorming` in force, `superpowers:brainstorming` and the six named `ptp-*` skills forbidden), as a bullet after the workspace-root bullet

#### Scenario: The superpowers directive keeps brainstorming on ptp-brainstorming

- **WHEN** `tdd-plugin` resolves to `superpowers` and a run reaches a brainstorm step
- **THEN** `ptp-brainstorming` runs, while planning, TDD, debugging, verification and review still resolve to their `superpowers:*` skills

#### Scenario: The default value still emits the directive

- **WHEN** `tdd-plugin` is unset or resolves to `ptp`
- **THEN** the prompt still carries the `ptp` variant of the directive — emission is unconditional, so
  the default run's prompt is not byte-identical to its pre-directive form by exactly this one line

### Requirement: A main=codex run receives the governing Superpowers skill text under tdd-plugin=superpowers

The outer session SHALL deliver the running command's **governing Superpowers skill text** to the
write-capable `codex exec` main run **before** the step-5 shell-out whenever `tdd-plugin` resolves to
`superpowers` (owned by the `config` capability, resolved at `ptp-run-at-model` step 4) and `roles.main`
resolves to `codex`, because a Codex main run has no Skill tool and does not inherit the outer
command/skill context, so a restored `superpowers:<x>` arm is otherwise inert. This is the
`superpowers`-branch analog of the PTP-native delivery the *Each caller documents its Codex work-prompt
delivery* requirement owns for the seven `ptp-*` skills.

Delivery SHALL use the two modes owned by `ptp-skill-contract` § *Agent neutrality* (widened to name the
Superpowers install root), which this requirement SHALL **reference** rather than restate: **verbatim
inline carriage** into `$WORK_PROMPT`, the default because it is always admissible, or **a
verified-readable path** under the Superpowers install root. The delivered set SHALL be scoped to the
Superpowers skills the running command's work invokes (brainstorm → none; plan → `writing-plans`; analyze → `systematic-debugging`; apply →
`test-driven-development` + `verification-before-completion`; the review family →
`requesting-code-review` + `receiving-code-review`), plus that set's transitive closure.

A brainstorm run delivers only its PTP-owned `ptp-brainstorming` closure under both values, and an empty Superpowers set SHALL NOT trigger the delivery-failure stop below.

Because the delivered Superpowers text carries Superpowers' own output-path, `git commit`, and
approval-gate instructions, the delivery SHALL be **accompanied in `$WORK_PROMPT`** by the skill-set
directive (owned by *Main-run prompts carry a skill-set directive*) and the per-command ptp output target
(owned by the `superpowers-migration` output-redirection mechanism), which override that text by
operator-instruction-outranks-skill precedence; this requirement SHALL NOT re-define that redirection.

When Superpowers is **present and enabled** (the *Selecting tdd-plugin=superpowers without Superpowers
present and enabled is a hard stop* check has passed) but the closure **cannot be delivered** — the
install root is unreadable, a referenced file is missing, and no mode-2 path can be verified — the outer
session SHALL return a non-silent `refused` / `needs-human-action` state (per *result is relayed, never
swallowed*) naming the undelivered file and the alternative "set `tdd-plugin=ptp`". On that stop the run
SHALL spawn no reduced Codex run, SHALL write no artifact, SHALL NOT paraphrase the missing text, and
SHALL NOT silently degrade to the `ptp-*` skills.

This **delivery-failure** hard stop SHALL be **distinct** from the presence/enabled stop: presence fires
when Superpowers is absent or disabled; this fires only after presence passed, when the text is
unreachable. The `main=claude` direction SHALL be unaffected (its subagent still invokes the restored
`superpowers:<x>` arm through the Skill tool), the read-only Codex reviewer SHALL receive no Superpowers
text, and under `tdd-plugin=ptp` or unset this requirement SHALL be a no-op.

#### Scenario: A codex main run under superpowers receives the skill closure inline

- **WHEN** `tdd-plugin` resolves to `superpowers`, `roles.main` resolves to `codex`, the presence check
  has passed, and the command's work invokes a Superpowers skill
- **THEN** the outer session inlines that skill's text and its transitive closure into `$WORK_PROMPT`
  verbatim (the default mode) — or directs Codex to a verified-readable path under the Superpowers
  install root — before the step-5 shell-out, alongside the skill-set directive and the ptp output
  target, and never a paraphrase

#### Scenario: A codex brainstorm run under superpowers delivers no Superpowers text

- **WHEN** `tdd-plugin` resolves to `superpowers`, `roles.main` resolves to `codex`, and the command is `/ptp:brainstorm`
- **THEN** only the `ptp-brainstorming` closure is delivered, and no delivery-failure stop fires

#### Scenario: A codex plan run under superpowers delivers writing-plans only

- **WHEN** the same values hold and the command is `/ptp:plan`
- **THEN** the delivered Superpowers set is `writing-plans` and its closure, with no `brainstorming` text

#### Scenario: A verified path read uses the Superpowers install root

- **WHEN** the caller has verified the Codex sandbox can read the resolved Superpowers install path
- **THEN** it MAY direct Codex to read `<superpowers root>/skills/<skill>/SKILL.md` (and the closure's
  other verified paths) instead of inlining, the Superpowers root being resolved from
  `installed_plugins.json`'s `installPath`

#### Scenario: Undeliverable Superpowers text is a hard stop distinct from the presence stop

- **WHEN** `tdd-plugin=superpowers` and `roles.main=codex`, the presence check has passed, but a
  required Superpowers `SKILL.md` or supporting file cannot be read and no mode-2 path is verified
- **THEN** the run returns `refused` / `needs-human-action` naming the undelivered file and "set
  `tdd-plugin=ptp`", spawns nothing, writes nothing, does not degrade to `ptp-*`, and this stop is
  reported as the delivery failure rather than the presence/enabled failure

#### Scenario: main=claude and tdd-plugin=ptp are unaffected

- **WHEN** either `roles.main` resolves to `claude`, or `tdd-plugin` resolves to `ptp` or is unset
- **THEN** no Superpowers-text delivery step runs in the codex direction, the `main=claude` subagent
  still invokes the restored `superpowers:<x>` arm through the Skill tool, and the run behaves exactly as
  it did without this requirement

### Requirement: The single-run brainstorm sites read the scout gate

`/ptp:brainstorm`, `/ptp:brainstorm-only` and `/ptp:plan` SHALL each gain one added line, in the outer
session, that parses and resolves the scout gate by reference and, when it resolves on, invokes
`ptp-run-at-model` with its brainstorm scout pre-step requested. Each site SHALL parse and strip the token
before its branch guard and before any use of the argument text. `/ptp:plan` SHALL request it only
when *Preconditions* leaves step (a) to brainstorm inline, decided by brainstorm-file presence alone
(a found decision source, even a shallow one, requests no scout). A `/ptp:plan-multiple` or
`/ptp:brainstorm-decompose` member SHALL run no scout.
Under either `tdd-plugin` value the map reaches `ptp-brainstorming` under the same index-not-evidence
rule.

#### Scenario: An existing brainstorm skips the scout in /ptp:plan

- **WHEN** `/ptp:plan` runs with `scout:on` and the change folder already holds `brainstorm.md`
- **THEN** no scout runs

#### Scenario: A gated brainstorm under superpowers still gets the map

- **WHEN** `/ptp:brainstorm scout:on` runs under `tdd-plugin=superpowers` and the map check passes
- **THEN** `ptp-brainstorming` runs with part (i) carried as an index, not evidence
