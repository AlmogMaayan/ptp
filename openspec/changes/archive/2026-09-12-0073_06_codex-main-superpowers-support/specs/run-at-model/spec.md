## ADDED Requirements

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
Superpowers skills the running command's work invokes (brainstorm → `brainstorming`; plan →
`brainstorming` + `writing-plans`; analyze → `systematic-debugging`; apply →
`test-driven-development` + `verification-before-completion`; the review family →
`requesting-code-review` + `receiving-code-review`), plus that set's transitive closure.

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
