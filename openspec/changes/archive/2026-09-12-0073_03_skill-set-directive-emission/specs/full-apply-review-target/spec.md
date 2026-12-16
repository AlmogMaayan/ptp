## ADDED Requirements

### Requirement: The ptp-full-apply apply and review prompts carry the skill-set directive

`workflows/ptp-full-apply.js` SHALL emit exactly one **skill-set directive line** — the same directive
`ptp-run-at-model`'s main-run prompts carry, in its two `tdd-plugin=ptp` / `tdd-plugin=superpowers`
variants — into the `applyPrompt` array (after the effort line) and into `reviewPromptLines()` (after
its effort line), so it reaches the apply spawn, the first review spawn, **and** the escalated review
re-spawn that reuses `reviewPromptLines()`. The directive SHALL be emitted **unconditionally** — a
plain array element, not a conditional `fast`/`telemetry`-style guarded line — so it appears whatever
the resolved value, deliberately adding one line to the previously byte-identical default prompts.

The script SHALL read a new top-level `tddPlugin` arg by **strict identity**: the value SHALL select
the `superpowers` directive variant **iff** it is exactly the string `superpowers`; an absent, `null`,
non-string, or any other value SHALL resolve to `ptp` — the same strict convention the existing `fast`
and `telemetry` args use, so a resume or a hand-built launch that omits the field renders the `ptp`
variant rather than crashing or leaking an out-of-enum value. The directive text SHALL be produced by
a single helper (alongside `effortDirective`/`fastNote`) so the apply and review prompts carry
identical wording.

Both launchers — `skills/ptp-full-apply/SKILL.md` and `skills/ptp-full/SKILL.md` (Phase B) — SHALL
resolve `tdd-plugin` through the layered, forgiving configuration reader (`ptp-workspace` contract:
missing/malformed/out-of-enum layer ignored, default `ptp`, never STOP) once before the launch and
pass it as the top-level `tddPlugin` workflow arg beside `stories`/`workspaceRoot`/`fast`. Resolution
happens in the launcher because the workflow sandbox has no config or file access.

`APPLY_SCHEMA`, `REVIEW_SCHEMA`, the workflow's `{ results, halted, total }` return shape, the halt
and escalation rules, and the telemetry gating SHALL be unchanged. This requirement owns the
**emission mechanism** only; the coexistence policy the directive rests on is owned by
`superpowers-migration`.

#### Scenario: The apply and review prompts carry the directive

- **WHEN** the workflow is launched with `tddPlugin: 'superpowers'`
- **THEN** the story's `applyPrompt`, its first `reviewPromptLines()` prompt, and any escalated
  re-spawn prompt each carry the `superpowers` variant of the skill-set directive

#### Scenario: An omitted or invalid tddPlugin renders the ptp variant

- **WHEN** the workflow is launched with no `tddPlugin` arg, or with a non-string / unrecognized value
- **THEN** the strict-identity parse resolves `ptp`, and the prompts carry the `ptp` variant of the
  directive — the run is not halted and no out-of-enum value reaches the prompt

#### Scenario: Both launchers resolve and pass the value

- **WHEN** `skills/ptp-full-apply/SKILL.md` or `skills/ptp-full/SKILL.md` launches the workflow
- **THEN** it has resolved `tdd-plugin` through the forgiving layered reader (default `ptp`) and passes
  it as the top-level `tddPlugin` arg, so the workflow never resolves config itself
