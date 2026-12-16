opus.high

Ten tasks and roughly sixty checkbox steps, but the size is not the driver: this authors ptp's **first
MCP contract** from scratch (a novel pattern for this repository — the only prior art is one
single-tool ToolSearch probe in `ptp-prd`), and its value lives entirely in absolutes that are easy to
soften while writing prose — never fall back to `local-files`, never fuzzy-match a server or a tool
name, never persist the verdict, never let connectivity decide it, never compose an `mcp__` literal
outside one file. A writer who "helpfully" adds an alias table, a warn-and-continue path, or a
`claude mcp list`-first check produces a document that reads fine and defeats the slice, so the model
must hold the reasons (`design.md` §4.1, §6.1) alongside the rules rather than transcribing them.

Opus rather than sonnet on the novel-pattern and data-integrity signals: the failure this contract
prevents is a silent divergence between a local backlog and the user's board, and the contract must
also stay clean of two concurrently-authored sibling slices' surfaces (`0041_01`'s config keys,
`0041_02`'s edits to `skills/ptp-backlog/SKILL.md`) while wiring six consumer files. High rather than
xhigh because every design decision — namespace rule, tool table, verdict tiers, message shape,
ordering against `0041_02` — is already settled in `design.md` with its justification attached, and
task 10's grep-based negative checks make an under-complete implementation detectable rather than
subtle.
