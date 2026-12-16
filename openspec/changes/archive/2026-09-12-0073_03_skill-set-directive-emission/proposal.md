# skill-set directive emission

## Why

Superpowers' own rule is that direct user instruction outranks its skills, and its nudge reaches every
spawned agent two independent ways (SessionStart hook, imperative skill-listing). So the resolved
`tdd-plugin` value must be re-stated as an explicit directive **per spawn prompt**, not only in the
outer session — otherwise a spawned agent obeys Superpowers by default. This slice emits that directive
at all four main-run prompt surfaces so the `0073_04` call-site branches have a line to key on.

## What Changes

- Add part **(h)** to `skills/ptp-run-at-model/SKILL.md` step 5's `main=claude` prompt list (after part
  (g)) carrying the directive for the resolved `tdd-plugin` value, and a matching `main=codex`
  `$WORK_PROMPT` bullet.
- In `workflows/ptp-full-apply.js`, add a `tddPluginDirective(tddPlugin)` helper and a module-level
  `tddPlugin` const parsed by **strict identity** (only the literal `superpowers` selects it; else
  `ptp`) beside `fast`/`telemetry`/`workspaceRoot`; emit the directive **unconditionally** in
  `applyPrompt` and `reviewPromptLines()` (reaching the first review spawn and the escalated re-spawn).
  Both launchers — `skills/ptp-full-apply/SKILL.md` and `skills/ptp-full/SKILL.md` — resolve
  `tdd-plugin` (layered, forgiving, default `ptp`) and pass `tddPlugin`.
- `agents/ptp-apply.md` / `agents/ptp-review.md` are **not** edited — their restored branches
  (`0073_04`) key on the directive text these prompts now carry.
- Add two narrow ADDED **mechanism** requirements — to `run-at-model` and to
  `full-apply-review-target` — that the prompt sites carry the directive. The selected-environment
  **policy** stays owned by `superpowers-migration`, rewritten in `0073_07`, which references these.

## Context

Part of splitting the TDD-plugin-superpowers-switch request into epic 0073's slices
`0073_01_tdd-plugin-config-key`, `0073_02_superpowers-presence-hard-stop`,
`0073_03_skill-set-directive-emission`, `0073_04_restore-superpowers-call-sites`,
`0073_05_superpowers-output-redirection-autonomy`, `0073_06_codex-main-superpowers-support`,
`0073_07_spec-policy-rewrite-and-version`. This slice depends on `0073_01_tdd-plugin-config-key`.

## Build state

RED — the directive is emitted but nothing reads or branches on it until 0073_04

## Success criteria

- All four main-run prompt surfaces carry the skill-set directive for the resolved `tdd-plugin` value,
  in both the `ptp` and `superpowers` variants (i–iii directly; iv transitively).
- `workflows/ptp-full-apply.js` parses `tddPlugin` by strict identity (only `superpowers` selects it),
  and both launchers pass it; the directive rides the apply prompt, the first review prompt, and the
  escalated re-spawn.
- The directive is emitted unconditionally in both modes — the accepted one-line break of the
  byte-identical-default-prompt property — and no consumer of it is added here (that is 0073_04).
- `npx -y openspec validate 0073_03_skill-set-directive-emission --strict` exits 0.
