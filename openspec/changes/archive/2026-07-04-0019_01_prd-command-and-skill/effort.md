sonnet.high

Two new Markdown protocol files (`commands/prd.md` + `skills/ptp-prd/SKILL.md`) plus five README
edits, a plugin.json version bump, and a new `prd-authoring` spec capability — no code, no state
machines, no concurrency, no data-integrity concerns. This is pattern-following authoring that Sonnet
handles well, so the model dial sits at sonnet. Effort is high (not medium) because the wiring carries
several interacting constraints that are easy to get subtly wrong: the prd-taskmaster integration
contract must invoke `prd:generate` and explicitly avoid the interactive `prd:go`/`prd:atlas`/
`prd:discover` entry points, encode Phase-0 backend resolution (MCP vs `script.py`) plus the
output-relocation and inline auto-degrade fallback, and the additive selector→epic projection layer
must mirror `ptp-change-selector` without modifying it. The author must read and faithfully mirror
several existing files (`ptp-run-at-model`, `ptp-branch-guard`, `ptp-change-selector`, the
`brainstorm`/`analyze` command shape, the `openspec/brainstorms/` shared-folder precedent) to keep the
non-interactive, branch-guard-first, run-at-model contract exact.
