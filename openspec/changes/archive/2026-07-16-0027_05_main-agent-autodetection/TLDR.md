# TLDR — 0027_05_main-agent-autodetection

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Honestly implement the "detect autonomously" ask within its hard limit — since
Claude Code is always the harness and true CLI-driver detection is impossible, add only a
best-effort opt-in default (`PTP_MAIN_AGENT`) that fills an unset `roles.main`, with explicit config
always winning and `claude` as the ultimate fallback.

## What changes
- Extend `ptp-agent-roles` with a detection tier that runs only when `roles.main` is unset in both
  config layers: precedence project > global > `PTP_MAIN_AGENT` (opt-in) > `claude`.
- Document plainly why true detection is impossible and that `/ptp:config` gives determinism.
- No fake signals: no codex-on-PATH-as-main, no process-ancestry guessing; absent signal ⇒ claude.

## Surface area
- **Files:**
  - `skills/ptp-agent-roles/SKILL.md` — modified — detection tier + precedence + honest caveats.
  - `README.md` — modified — document `PTP_MAIN_AGENT`, precedence, best-effort caveat.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** Reads `PTP_MAIN_AGENT` env var (opt-in, not stored); defaults an unset
  `roles.main`; no new stored config key.
