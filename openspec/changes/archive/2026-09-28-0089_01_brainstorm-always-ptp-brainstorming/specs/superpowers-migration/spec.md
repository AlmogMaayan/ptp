## MODIFIED Requirements

### Requirement: No active runtime surface invokes a Superpowers skill

Every PTP capability previously borrowed from Superpowers SHALL be invoked as its PTP-owned `ptp-<x>`
replacement (the seven skills `skill-contract` scopes) when `tdd-plugin` is `ptp` (default) or unset.
Under `tdd-plugin=superpowers` the restored `superpowers:<x>` arm runs instead; its output/commit/gate
override is owned by *Restored Superpowers writing arms redirect output to ptp targets and run
autonomously*.

Brainstorming is outside `tdd-plugin`'s scope: every brainstorm-producing step SHALL invoke `ptp-brainstorming` under both values, and no call site SHALL carry a `superpowers:brainstorming` arm.

No file under `commands/`, `agents/`, `skills/`, `workflows/`, `scripts/`, `README.md`, or
`.claude-plugin/` SHALL contain the token `superpowers:` except two admitted classes: (1) the migration
note's `superpowers:using-superpowers` citation (a fact about another plugin's `SessionStart` hook,
required present by `0057_07`); and (2) a **restored directive-gated branch line** — a `superpowers:<x>`
token sharing its line with the literal marker `tdd-plugin=superpowers`, the `superpowers` arm of a branch
that otherwise invokes the `ptp-<x>` replacement, never reached by the default environment.
A skill-set directive line that forbids `superpowers:brainstorming` is admitted by the same marker.

The gate proving the rule SHALL be an executable, token-level, exit-status-safe check —
`scripts/ptp-superpowers-invocation-gate.js`, zero-dependency Node — whose pass condition is that every
`superpowers:` occurrence in an active file is either the `superpowers:using-superpowers` citation or on a
line also bearing `tdd-plugin=superpowers`. Four properties SHALL be normative: (1) it matches the token
`superpowers:`, never the bare word `Superpowers`; (2) it classifies one `file:line:token` per occurrence
and SHALL NOT use a line-level `grep -v`; (3) it exits `0` on pass and names each unadmitted token on
failure; (4) it is paired with an assertion that the `superpowers:using-superpowers` citation occurs
**exactly once**. It SHALL NOT scan `openspec/changes/archive/` or the README changelog, which SHALL NOT
be rewritten. The per-skill guard `scripts/ptp-skill-behavior-tests.js` is unchanged, and a call site SHALL NOT name a
`ptp-*` skill with no `SKILL.md`.

#### Scenario: The invocation gate passes, names offenders, and leaves history intact

- **WHEN** `scripts/ptp-superpowers-invocation-gate.js` runs against the repository
- **THEN** it exits `0` when every `superpowers:` occurrence in an active file is the citation (present
  exactly once) or on a `tdd-plugin=superpowers`-marked line, else exits non-zero naming each unadmitted
  `file:line:token`; it scans neither `openspec/changes/archive/` nor the README changelog

### Requirement: Restored Superpowers writing arms redirect output to ptp targets and run autonomously

When `tdd-plugin` resolves to `superpowers`, each restored `superpowers:<x>` writing arm SHALL carry an override instruction that redirects the skill's output to the ptp workspace-relative target and suppresses Superpowers' auto-commit step and its human approval gate.

The writing arms are the plan `writing-plans` arm and the
`systematic-debugging` arm under `/ptp:analyze`. The redirect target is anchored to the workspace root
carried **verbatim** via `ptp-run-at-model` part (g), instead of Superpowers' `docs/superpowers/...` (or a
repo-relative `docs/plans/`) default; the suppression applies because ptp never auto-commits and reviews
afterward. The plan target SHALL be
consumption into `<workspace root>/openspec/changes/<change-id>/tasks.md` (plan writing-plans); the
`systematic-debugging` arm SHALL keep the `ptp-analyze`-governed change-folder analysis doc and name no
`docs/superpowers/...` output. The review-family arms carry no such override — their
no-commit/no-approval-gate posture is discharged by the skill-set directive every main-run prompt already
carries. This is a mechanism requirement; the holistic selected-environment policy that states it is
owned by `superpowers-migration`'s two-environment rewrite.

No brainstorm-producing command or skill SHALL carry a brainstorm `superpowers-output-override` paragraph, because `ptp-brainstorming` writes to its own ptp target under both values.

#### Scenario: A restored brainstorm arm writes to the ptp change folder without committing

- **WHEN** `tdd-plugin=superpowers` and `/ptp:brainstorm`, `/ptp:brainstorm-only`, `/ptp:brainstorm-full`, `/ptp:plan` or `/ptp:plan-multiple` brainstorms
- **THEN** no restored brainstorm arm exists: `ptp-brainstorming` writes the capsule to the command's own ptp path, not `docs/superpowers/specs/...`, with no `git commit`, no approval-gate stop, and no brainstorm override paragraph

#### Scenario: The plan writing-plans arm feeds tasks.md, not docs/plans

- **WHEN** `tdd-plugin=superpowers` and the restored `superpowers:writing-plans` arm runs under `/ptp:plan`
- **THEN** its step-by-step output is consumed into `<workspace root>/openspec/changes/<change-id>/tasks.md` and no `docs/superpowers/plans/...` file is written

#### Scenario: The default environment is unaffected

- **WHEN** `tdd-plugin` is unset or `ptp`
- **THEN** the `ptp-<x>` replacement arm runs unchanged and no output-redirection override text applies

### Requirement: The supported operating environment is selected by tdd-plugin

PTP SHALL declare exactly one supported, conflict-free operating environment for its PTP-owned
replacement skills at a time, selected by the `tdd-plugin` key (enum, default `ptp`, and single
outer-session resolution owned by the `config` capability's *The top-level tdd-plugin configuration key*
requirement, not restated here). The declaration SHALL live in the *Supported environment and
coexistence* section of `skills/ptp-skill-contract/SKILL.md` (the durable copy that ships). The two
environments SHALL be:

- **`tdd-plugin=ptp`** (default, incl. unset): **Superpowers absent or disabled**. The declaration SHALL
  state the reason: a live Superpowers install supplies its own instruction set through a mechanism PTP
  does not control.
- **`tdd-plugin=superpowers`**: **Superpowers present and enabled**, with Superpowers'
  output/auto-commit/approval-gate defaults overridden to ptp's workspace-relative targets and
  autonomous mode.
  The declaration SHALL state that brainstorming stays with `ptp-brainstorming` in this environment.

This requirement states policy only, referencing without restating the mechanisms that realize the
`superpowers` environment: call-site restoration (*No active runtime surface invokes a Superpowers
skill*), the override (*Restored Superpowers writing arms redirect output to ptp targets and run
autonomously*), and Codex text delivery (`run-at-model` *A main=codex run receives the governing
Superpowers skill text under tdd-plugin=superpowers*, via `skill-contract` *PTP-owned skills are
agent-neutral with two admissible delivery modes*). Selecting `superpowers` without the plugin present
and enabled SHALL be a hard stop, never a silent `ptp-*` fallback, per `run-at-model` *Selecting
tdd-plugin=superpowers without Superpowers present and enabled is a hard stop*.

That hard stop SHALL cover every `ptp-run-at-model`-wrapped command, `brainstorm*` and `review-brainstorm*` included, because the value declares the environment rather than one command's skills.

#### Scenario: Each environment behaves per its policy

- **WHEN** `tdd-plugin` resolves to `ptp` (or is unset), or to `superpowers`
- **THEN** under `ptp` all `ptp-*` skills run and no `superpowers:*` invocation is live; under
  `superpowers` the restored `superpowers:*` invocations run per the referenced mechanisms, and if
  Superpowers is absent or disabled the step returns `refused` / `needs-human-action` with no silent
  `ptp-*` fallback

#### Scenario: A pure brainstorm command still requires Superpowers under superpowers

- **WHEN** `tdd-plugin` resolves to `superpowers`, Superpowers is absent or disabled, and `/ptp:brainstorm-only` runs
- **THEN** the presence hard stop fires before any spawn, although the command invokes only `ptp-brainstorming`

### Requirement: Coexistence is documented best-effort, governed by tdd-plugin, with precedence tests still deferred

The policy SHALL treat the resolved `tdd-plugin` value as the operator's explicit instruction about which
skill set governs, and every ptp-authored main-run prompt SHALL carry one skill-set directive stating that
value, naming the governing set and forbidding the other (`superpowers:*` under `ptp`; under `superpowers`, `superpowers:brainstorming` and the six `ptp-*` skills other than `ptp-brainstorming`, which stays in force). Its **emission** is owned by `run-at-model` *Main-run prompts carry a
skill-set directive stating the resolved tdd-plugin value* and `full-apply-review-target` *The
ptp-full-apply apply and review prompts carry the skill-set directive*, not restated here.

The directive rests on Superpowers' own rule that a direct operator instruction outranks its skills. PTP
SHALL describe this as **best-effort** and SHALL NOT claim it neutralizes another plugin's `SessionStart`
hook or skill listing (consistent with *PTP does not claim to neutralize another plugin's SessionStart
hook*). Platform-specific precedence tests — a Claude Code session and a `codex exec` run being distinct
platforms — SHALL remain the deferred discharge obligation, not permanent; this change ships no precedence
test.

#### Scenario: Best-effort coexistence with precedence still deferred

- **WHEN** the coexistence material is read
- **THEN** every main-run prompt carries the directive naming the governing set and forbidding the other,
  presented as best-effort, with platform-specific precedence tests named the still-open obligation and no
  `SessionStart`-hook neutralization claimed
