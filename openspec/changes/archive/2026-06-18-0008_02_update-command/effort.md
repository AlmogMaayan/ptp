sonnet.low

The implementation is a single thin markdown command (`commands/update.md`) that delegates
resolution to slice 01's `ptp-version` skill and adds one `claude plugin update ptp@ptp` call plus
an always-print restart caveat, a README entry, and two one-line JSON version bumps — no new skill,
no code logic, no tests. The coarse, fully-specced tasks.md and an existing house pattern to copy
(`commands/config.md`, slice 01's `commands/version.md`) keep complexity low; sonnet at low effort
is sufficient, with the always-print-caveat invariant being the only detail to get right.
