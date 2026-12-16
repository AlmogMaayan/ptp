# Tasks — 0027_05_main-agent-autodetection

## 1. Extend ptp-agent-roles resolution with the detection tier
- [x] 1.1 In `skills/ptp-agent-roles/SKILL.md`, add a detection step that runs ONLY when
      `roles.main` is unset in BOTH config layers.
- [x] 1.2 Specify the full precedence: project `roles.main` > global `roles.main` >
      `PTP_MAIN_AGENT` env var (∈ {`claude`, `codex`}) > ultimate fallback `claude`.
- [x] 1.3 Preserve the forgiving reader posture: an absent, empty, wrong-case, or otherwise invalid
      `PTP_MAIN_AGENT` value falls through to `claude`; nothing throws or STOPs.

## 2. Document the honest constraint
- [x] 2.1 In the skill, state plainly why true CLI-driver detection is impossible: every `/ptp:*`
      command is a Claude Code slash command, so the driving CLI is always Claude Code and there is
      no runtime signal that Codex is driving; the Claude Code session is always the outer harness.
- [x] 2.2 State that `PTP_MAIN_AGENT` is a best-effort, opt-in default (not driver detection) and
      that users wanting deterministic behavior should set `roles.main` via `/ptp:config`.

## 3. Enforce the no-fake-signal rule
- [x] 3.1 In the skill, state that the resolver SHALL NOT treat `codex` on PATH as a main-agent
      signal (it is the reviewer-present signal) and SHALL NOT inspect process ancestry to guess a
      driver; the only detection input is the opt-in env var (plus a documented hook for a real
      session signal if one ever exists).

## 4. Document in the README
- [x] 4.1 In README `## Configuration`, near the `roles.main` entry (added in 0027_01), document
      `PTP_MAIN_AGENT` (values `claude|codex`), the precedence order, and the honest best-effort
      caveat with the pointer to `/ptp:config` for deterministic behavior.

## 5. Guard the default-preservation invariant
- [x] 5.1 Verify that with no config and no env var, resolution yields `claude`; confirm an
      explicit `roles.main` (project or global) overrides `PTP_MAIN_AGENT`; confirm no orchestrator
      or implementer file is modified and no stored config key is added.

## 6. Validate
- [x] 6.1 Run `npx -y openspec validate 0027_05_main-agent-autodetection --strict` and fix any
      errors without changing direction.

## 7. Verification (maps to Success criteria)
- [x] 7.1 Confirm precedence project > global > `PTP_MAIN_AGENT` > `claude`; detection runs only
      when both config layers are unset; no-config+no-env ⇒ `claude`; skill + README document the
      impossibility of true detection, the opt-in caveat, and the `/ptp:config` pointer; no fake
      signal is used. (Maps to proposal.md `## Success criteria`.)
