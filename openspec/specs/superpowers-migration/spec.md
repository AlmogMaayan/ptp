# superpowers-migration Specification

## Purpose
TBD - created by archiving change 0057_07_superpowers-migration-and-ptp-skill-contract. Update Purpose after archive.

## Requirements

### Requirement: PTP does not claim to neutralize another plugin's SessionStart hook

The policy SHALL record that an independently installed Superpowers plugin registers its own
`SessionStart` hook, that the hook can inject `superpowers:using-superpowers` and direct an agent toward
applicable Superpowers skills, and that PTP cannot neutralize another plugin's hook by rewiring its own
calls.

PTP material SHALL NOT state or imply that removing every active `superpowers:*` invocation guarantees
that no agent will ever invoke a Superpowers skill.

#### Scenario: The hook mechanism is recorded

- **WHEN** the migration policy is read
- **THEN** it names the Superpowers `SessionStart` hook, the `superpowers:using-superpowers` injection,
  and PTP's inability to neutralize another plugin's hook

#### Scenario: No guarantee is claimed from PTP's own rewiring

- **WHEN** PTP material describing the removal of `superpowers:*` invocations is read
- **THEN** no sentence claims that the removal guarantees an agent will never invoke a Superpowers skill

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

### Requirement: The main-phase identity is `ptp` and readers accept the legacy literal

A `reviewers` member SHALL name a review **phase**, identified by the skill set that governs it, and SHALL
NOT name the agent that filled the role: `roles.main` decides which agent runs the main phase, so a value
naming the agent would differ between the two `roles.main` directions while the phases do not. The agent
that filled each role is carried separately, in the workflow result's `mainAgent` and `reviewerAgent`
fields.

The identity written for the main review phase SHALL therefore be the literal `ptp` — in the `reviewer`
argument passed to `ptp-review-loop`, in the `reviewers` members of every stage record, and in the
terminal and skip labels that name the main phase — in either `roles.main` direction.

Every reader SHALL accept the legacy literal `superpowers` as naming the same identity as `ptp`. A
record carrying the legacy value SHALL be read, rendered, and evaluated exactly as its `ptp` equivalent,
and SHALL NOT be treated as unknown, out-of-domain, or semantically odd.

The migration SHALL be one-way: a writer SHALL emit `ptp` only, and no reader, status command, or archive
step SHALL rewrite, normalize in place, or delete a stored legacy value.

This capability is the single owner of the alias. Another capability MAY restate it only where a reader
implementing that capability alone would otherwise fail silently; such a restatement SHALL be identical
in meaning and SHALL cite this capability.

#### Scenario: A new record names the new identity

- **WHEN** a review loop writes a stage record after the migration
- **THEN** its `reviewers` array carries `"ptp"` for the main phase and never `"superpowers"`

#### Scenario: The phase identity does not move with `roles.main`

- **WHEN** a two-phase run completes with `roles.main = codex`, so the main phase was run by the Codex agent
- **THEN** the record's `reviewers` still carries `"ptp"` for the main phase, that value naming the phase rather than the agent, and the agent that filled the role is reported through `mainAgent` instead

#### Scenario: An old record keeps its meaning

- **WHEN** any reader encounters a stage record whose `reviewers` array contains `"superpowers"`
- **THEN** it is read as `"ptp"`, the record retains whatever authority it had before the migration, and the stored file is left unmodified

### Requirement: Review result fields are role-named and legacy results stay readable

The workflow review agent's structured result SHALL name its fix counts by role — `mainFixes` and
`reviewerFixes` — rather than by agent, and SHALL carry the agent that filled each role in the separate
`mainAgent` and `reviewerAgent` fields, so renaming loses no information.

The four fields being independently optional, precedence SHALL be per role and not per pair: for each role
the reader SHALL prefer the role-named field when it is present and fall back to that role's legacy field
otherwise, so a mixed result (one role role-named, the other legacy) is read correctly rather than being
undefined. A result carrying only the legacy `superpowersFixes`/`codexFixes` pair SHALL be read by mapping
`superpowersFixes` onto `mainFixes` and `codexFixes` onto `reviewerFixes`, with `mainAgent` read as
`claude` and `reviewerAgent` as `codex` — the pairing `roles.main`'s default implies. Those agent values
SHALL be marked **inferred** rather than recorded, the agent-named fields not predating `roles.main`; the
mapped counts are exact either way. Unknown SHALL be decided per role, not per pair: for a role whose
role-named field and corresponding legacy field are both absent, that role's count SHALL be reported as
unknown independently of whether the other role resolved, and `0` SHALL NOT stand in for an absent value.

#### Scenario: A mixed result resolves each role on its own field

- **WHEN** a stored workflow review result carries one role's role-named field and the other role's legacy field
- **THEN** each role is resolved on its own field — role-named preferred, legacy as that role's fallback — and neither role is reported as unknown merely because the other role used the other naming

#### Scenario: A legacy result is read, not rejected

- **WHEN** a stored workflow review result carries `superpowersFixes` and `codexFixes` only
- **THEN** its counts are reported under the role-named fields with the agents named, and no count renders as `0` because of the rename

### Requirement: The documented dependency surface names no Superpowers requirement

`README.md` SHALL NOT list Superpowers as an **unconditional** prerequisite nor state a fallback to inline
work when it is absent; `.claude-plugin/plugin.json` SHALL NOT carry `superpowers` in `keywords`, and its
`description` SHALL name the composed components OpenSpec and Codex. Command/agent/workflow prose and the
`codex.mode` text SHALL name the always-running phase the main phase and its degraded mode main-only, not a
Superpowers phase.

Under `tdd-plugin=superpowers` Superpowers is a **conditional** dependency, so current-state documentation
MAY name it in exactly: the two-environment migration note (with the `SessionStart`-hook caveat); a
prerequisites row "Superpowers (optional — required only when `tdd-plugin=superpowers`)"; the `tdd-plugin`
Configuration row (added by the `config` capability's requirement, admitted here); and command/agent
branch prose naming a `superpowers:*` skill under that value. Historical changelog rows SHALL NOT be
rewritten, and gating PTP's invocations SHALL NOT be documented as a guarantee no agent ever invokes a
Superpowers skill.

#### Scenario: The prerequisites describe a conditional plugin

- **WHEN** the README prerequisite table and the plugin manifest are read after this change
- **THEN** neither requires Superpowers unconditionally, the manifest names OpenSpec and Codex, and
  Superpowers appears only as the "required only when `tdd-plugin=superpowers`" row plus the
  two-environment note with its `SessionStart` caveat

### Requirement: PTP's independence from Superpowers is demonstrated, not assumed

PTP's demonstrated-independence claim SHALL be scoped to the **`tdd-plugin=ptp`** environment (the
default) only: a claim that PTP runs where Superpowers is not installed SHALL rest on both the static
invocation gate (*No active runtime surface invokes a Superpowers skill*) passing and an executed
end-to-end PTP run — one planning path, one review path — using only PTP-owned skills and loading no
Superpowers file. This claim SHALL assert nothing about the `tdd-plugin=superpowers` environment, which
loads Superpowers by design. Confirmation requiring a change to an operator's installed plugins —
which no agent performs — SHALL be a stated success criterion, not a checkbox.

#### Scenario: The independence claim is backed by evidence, scoped to tdd-plugin=ptp

- **WHEN** the `tdd-plugin=ptp` independence is claimed
- **THEN** the static gate has passed and an end-to-end planning and review run completed using only
  PTP-owned skills, loading no Superpowers file, asserting nothing about `tdd-plugin=superpowers`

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
