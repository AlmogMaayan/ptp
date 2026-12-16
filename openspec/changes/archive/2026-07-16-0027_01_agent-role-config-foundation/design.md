# Design — 0027_01_agent-role-config-foundation

## Component interactions

```
config.json (global) ─┐
                      ├─► ptp-agent-roles (NEW skill) ──► { main, reviewer }
config.json (project)─┘        │
                               ├─ consumed later by 0027_02 (reviewer gate direction)
                               ├─ consumed later by 0027_04 (main implementer path)
                               └─ referenced by README + ptp-config (this slice)
```

`ptp-agent-roles` is a pure resolver: config-in, role-pair-out. It performs no git, no spawn,
no CLI probe, edits nothing. It is the role-naming analog of `ptp-codex-mode` (reviewer gate)
and `ptp-change-selector` (id grammar).

## Resolution algorithm (mirrors ptp-codex-mode `codex.mode`)

```
main = "claude"                              # default
for path in [ ~/.claude/ptp/config.json,     # global first
              <repo>/.claude/ptp/config.json ]:   # then project (overrides)
    if file exists and parses as JSON and obj.roles?.main ∈ {claude, codex}:
        main = obj.roles.main
# any missing file / missing key / parse error / out-of-enum value → leave prior value
# (ultimately "claude") — never throw, never STOP
reviewer = (main == "claude") ? "codex" : "claude"
```

Reader posture is identical to `codex.mode`: tolerate every malformed input, resolve to the
default, never crash and never STOP over a config typo. (Contrast the *writer*, `ptp-config`,
which protects a malformed file from being clobbered.)

## Data / contract shape

- **Stored:** `roles.main` (string enum `claude|codex`) only.
- **Derived (not stored):** `reviewer`. Two agents ⇒ `reviewer = ¬main`. This makes an
  inconsistent `main == reviewer` state unrepresentable.
- **Independence from `codex.*`:** `roles.main` and `codex.mode`/`codex.model`/
  `codex.reasoningEffort` resolve independently. `codex.mode` answers "does the reviewer Codex
  phase run?"; `roles.main` answers "which agent is main?" — orthogonal axes. This slice keeps
  them separate; slice 02 defines how they compose when the reviewer *is* Codex.

## Files

| File | Action | Purpose |
|------|--------|---------|
| `skills/ptp-agent-roles/SKILL.md` | add | New single-source role-resolution contract |
| `README.md` (`## Configuration`) | modify | Document `roles.main` (schema/default/enum/example/caveat) |
| `skills/ptp-config/SKILL.md` | modify | Add `roles.main` selectable parameter + enum values |
| `commands/config.md` | modify | List `roles.main` in the interactive parameter menu |

Plus the OpenSpec spec deltas in this change folder.

## Non-obvious wiring / ordering

- **`ptp-config` merge-write must not clobber `codex.*`.** `roles` is a *new* top-level key
  sibling to `codex`; the existing safe merge-write already preserves unrelated keys, so adding
  `roles.main` follows the same path used for `codex.mode` — no new write logic, only a new
  selectable parameter and its enum.
- **README example block** should show `roles` next to `codex` in the same JSON object, e.g.
  `{ "codex": { "mode": "auto" }, "roles": { "main": "claude" } }`, so readers see the shape.
- **No consumer edits.** `ptp-codex-mode`, `ptp-run-at-model`, the reviewers, and apply/effort
  are deliberately untouched. The new skill's description must state it is *defined here,
  consumed in 0027_02/03/04*, so a reviewer does not expect wiring in this slice.

## Testing / verification approach

This is a prompt/skill + docs change (no runtime code), so verification is by inspection
against the spec scenarios:
- Confirm the resolution algorithm text in `ptp-agent-roles` matches `ptp-codex-mode`'s
  forgiving posture and defaults to `claude`.
- Confirm reviewer is documented as derived.
- Confirm README documents the key and `/ptp:config` lists it.
- Confirm (grep/diff) that no orchestrator/reviewer/implementer/apply/effort prompt file is
  modified in this change.
- `npx -y openspec validate 0027_01_agent-role-config-foundation --strict` passes.

## Tradeoffs

Adding a whole skill for a two-value key is intentional: the naming contract is referenced by
two later slices (reviewer gate, implementer path), and ptp's convention is "one skill owns one
contract." The alternative (inlining role naming into `ptp-codex-mode`) would couple the
implementer path to the reviewer-gate skill and was rejected in the brainstorm.
