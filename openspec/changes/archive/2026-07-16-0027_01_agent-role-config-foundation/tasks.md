# Tasks — 0027_01_agent-role-config-foundation

## 1. Create the `ptp-agent-roles` resolution skill
- [x] 1.1 Add `skills/ptp-agent-roles/SKILL.md` with frontmatter (`name: ptp-agent-roles`, a
      description naming it the single source of truth for main/reviewer role resolution,
      defined here and consumed by 0027_02/03/04).
- [x] 1.2 Document the layered resolution for `roles.main`: global then project, project
      overrides key-by-key; valid values `claude|codex`; each missing/malformed/out-of-enum
      layer leaves the prior valid value (a valid global value is NOT overridden by a malformed
      project layer), with default `claude` only when no layer supplies a valid value; never
      throw, never STOP (mirror `ptp-codex-mode` `codex.mode`).
- [x] 1.3 Document the derived pair `{ main, reviewer }` with `reviewer = the agent that is not
      main`, and that only `roles.main` is stored (reviewer never stored).
- [x] 1.4 Document the harness framing: the Claude Code session is always the outer harness, so
      `roles.main=codex` designates which agent runs the heavy work (via `codex exec` vs. the
      Claude session), not which CLI the user launched.
- [x] 1.5 State the default-preservation invariant: `roles.main=claude` ⇒ every existing flow
      byte-identical; and that this skill only *defines* the contract (no consumer wiring here).

## 2. Document `roles.main` in the README `## Configuration` section
- [x] 2.1 Add a `roles.main` schema entry beside the `codex.*` keys: type string, enum
      `claude|codex`, default `claude`, one-line purpose.
- [x] 2.2 Update the example config JSON block to show the `roles` object next to `codex`
      (e.g. `"roles": { "main": "claude" }`).
- [x] 2.3 Add a short per-key caveat that `roles.main` selects the main planning/implementation
      agent and that the reviewer is the other agent (derived).

## 3. Add `roles.main` to the `/ptp:config` interactive editor
- [x] 3.1 In `skills/ptp-config/SKILL.md`, add `roles.main` as a selectable parameter with enum
      values `claude|codex` and default `claude`, written via the existing safe merge-write
      (must preserve `codex.*` and any other keys).
- [x] 3.2 In `commands/config.md`, list `roles.main` in the parameter menu alongside the
      existing `codex.mode` / `review.maxIterations` entries.

## 4. Guard the default-preservation invariant
- [x] 4.1 Verify (grep/diff) that this change modifies NO orchestrator/reviewer/implementer
      file: `ptp-codex-mode`, `ptp-run-at-model`, `review-full`, `review-plan-full`,
      `review-brainstorm-full`, `review-prd-full`, the `full*` family, `apply`, `effort` are
      untouched.

## 5. Validate
- [x] 5.1 Run `npx -y openspec validate 0027_01_agent-role-config-foundation --strict` and fix
      any errors without changing direction.

## 6. Verification (maps to Success criteria)
- [x] 6.1 Confirm `roles.main` resolution text matches the forgiving layered rule and defaults
      to `claude`; confirm reviewer is documented as derived; confirm README documents the key
      and `/ptp:config` lists it; confirm no consumer file changed. (Maps to
      proposal.md `## Success criteria`.)
