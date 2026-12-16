## ADDED Requirements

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
description says otherwise; under **`tdd-plugin=superpowers`** it SHALL name Superpowers as governing
wherever the prompt or ptp's command/agent/skill text names a `superpowers:*` skill and forbid invoking
the seven `ptp-*` replacement skills. The directive SHALL be emitted in **both** variants on every run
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
- **THEN** `$WORK_PROMPT` includes the same skill-set directive verbatim (Superpowers governing, the
  seven `ptp-*` skills forbidden), as a bullet after the workspace-root bullet

#### Scenario: The default value still emits the directive

- **WHEN** `tdd-plugin` is unset or resolves to `ptp`
- **THEN** the prompt still carries the `ptp` variant of the directive — emission is unconditional, so
  the default run's prompt is not byte-identical to its pre-directive form by exactly this one line
