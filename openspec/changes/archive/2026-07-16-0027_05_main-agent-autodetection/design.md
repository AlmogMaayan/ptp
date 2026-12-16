# Design — 0027_05_main-agent-autodetection

## Component interactions

```
ptp-agent-roles resolution (extended by this slice):

  roles.main (project config)   ── set? ──► use it                    (tier 1, highest)
        │ unset
  roles.main (global config)    ── set? ──► use it                    (tier 2)
        │ unset
  PTP_MAIN_AGENT env var        ── ∈{claude,codex}? ──► use it        (tier 3, opt-in detection)
        │ absent / invalid
  fallback                      ──────────► claude                    (tier 4, ultimate)

  reviewer = the other agent (derived, per 0027_01)
```

Detection is purely a **default for an unset key**. It stores nothing and never overrides an
explicit config value.

## Why true detection is impossible (documented, load-bearing)

Every `/ptp:*` command is a Claude Code slash command; Codex cannot invoke one. So at command time
the driving CLI is always Claude Code, and there is no runtime signal distinguishing "Claude is
driving" from "Codex is driving" — the latter never happens. The Claude Code session is always the
harness; a Codex-main workflow (0027_04) is the harness shelling out to `codex exec`. Hence the only
honest "detection" is a user-supplied opt-in default.

## No-fake-signal rule (design constraint)

- **Do NOT** treat `codex` being on PATH as a main-agent signal — it is the *reviewer-present*
  signal (codex is the default reviewer), so flipping the main agent on its presence would silently
  change behavior for every user who installed codex for reviews. Forbidden.
- **Do NOT** inspect process ancestry / parent process names to guess a "driver." Unreliable and
  conceptually wrong. Forbidden.
- The only detection input is the explicit opt-in env var `PTP_MAIN_AGENT` (plus a documented
  extensibility hook for a real session signal if one ever exists).

## Files

| File | Action | What changes |
|------|--------|--------------|
| `skills/ptp-agent-roles/SKILL.md` | modify | Add the detection tier + full precedence; document the impossibility of true detection, the opt-in nature, and the `/ptp:config` determinism pointer; state the no-fake-signal rule |
| `README.md` (`## Configuration`) | modify | Document `PTP_MAIN_AGENT`, the precedence order, and the honest best-effort caveat |

Plus the `agent-roles` spec delta in this change folder.

## Data flow / no stored state

`PTP_MAIN_AGENT` is read from the environment only when both config layers leave `roles.main`
unset. It is never written to config. The forgiving reader posture from 0027_01 is preserved:
invalid/absent env value → fall through to `claude`; nothing throws or STOPs.

## Non-obvious wiring / ordering

- **Detection is strictly tier 3**, below both config layers. An explicit `roles.main` (project or
  global) always wins, so a user can always pin deterministic behavior — the escape hatch for a
  stray env var.
- **Case/whitespace handling:** only exact `claude` / `codex` count; anything else (empty,
  whitespace, wrong case, other words) is treated as absent → `claude`. Keep it strict to avoid
  ambiguous partial matches.
- **Default-preservation:** with no config and no env var the resolver returns `claude` — identical
  to 0027_01's default and to today. A named requirement asserts this.
- **README placement:** put `PTP_MAIN_AGENT` near the `roles.main` entry added in 0027_01, framed
  as the opt-in default for that key, with the honest caveat adjacent.

## Testing / verification approach

Prompt/skill + docs change, verified by inspection against the spec scenarios:
- The precedence (project > global > `PTP_MAIN_AGENT` > `claude`) is stated and detection runs only
  when both config layers are unset.
- No config + no env var ⇒ `claude`.
- An explicit `roles.main` overrides `PTP_MAIN_AGENT`.
- The skill/README document the impossibility of true detection, the opt-in caveat, and the
  `/ptp:config` pointer; the no-fake-signal rule is present.
- `npx -y openspec validate 0027_05_main-agent-autodetection --strict` passes.

## Tradeoffs

An opt-in env var is not "true auto-detection" — but true auto-detection is impossible here, and
the design is explicit and honest about that rather than shipping a misleading heuristic. Choosing
the env var over a PATH probe deliberately protects the default-preservation invariant (every user
with codex installed for reviews keeps Claude-main behavior unless they opt in).
