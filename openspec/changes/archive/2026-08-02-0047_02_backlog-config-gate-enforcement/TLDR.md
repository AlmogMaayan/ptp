# TLDR — 0047_02_backlog-config-gate-enforcement

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** `/ptp:backlog` invented a board (`Board: git37 / project #5`) and probed a server
no configuration named, because the refusal that should have stopped it lives only inside a skill's
pseudocode and in no command's list of steps — so this slice makes that gate a step of each command's
own, taken before it reaches the store, the transport or the worktree, and makes an unsourced board
identity unprintable.

## What changes

- **`/ptp:backlog` gains a configuration gate as its first numbered Step**, taken before the
  `ptp-backlog` skill is consulted and before any Projects tool is touched. The existing steps renumber
  behind it.
- **All four writers** (`backlog-add`, `backlog-edit`, `backlog-run`, `backlog-continue`) gain an
  aborting configuration precondition **before the branch guard**, and name the three step-0 grounds
  inside their **existing single** refusal contract. `backlog-add` and `backlog-edit` currently stash,
  pull, and cut a branch before reading any configuration — they stop doing so.
- **Board identities and server names render with provenance** — which config layer supplied each value,
  or that the server name is the fixed `github` constant because the key is unset. A value nothing
  supplied has **no legal rendering**, which is what makes an invented header impossible rather than
  merely visible.
- **A never-adopt-an-observed-server absolute** replaces the current clause, which is self-undermining
  in the unset case (the user names no server, yet the contract mandates the constant).
- **The transport contract's two rendering exemplars stop naming live servers.** The evidence table
  keeps its observed rows — that is what makes it evidence — and is marked explicitly non-adoptable.
- Nothing changes in the resolver, the `backlog.*` schema, the required-tool table, or the preflight
  algorithm.

## Surface area

**Files**

- `commands/backlog.md` — modified — configuration gate becomes Step 1; header renders provenance.
- `commands/backlog-add.md` — modified — step 1b gate before the branch guard; three grounds added to
  the one refusal contract.
- `commands/backlog-edit.md` — modified — same, plus a strengthened atomicity note.
- `commands/backlog-run.md` — modified — collapsed precondition 3 split into ordered 3a/3b.
- `commands/backlog-continue.md` — modified — collapsed precondition 2 split into ordered 2a/2b.
- `skills/ptp-github-projects-mcp/SKILL.md` — modified — two-source absolute, provenance rule, exemplars
  neutralized, evidence table marked non-adoptable.
- `skills/ptp-backlog/SKILL.md` — modified — records that step 0 is discharged by the command's own
  step, taken before it reaches the store, the transport or the worktree.
- `README.md` — modified — documents the gate, the provenance, and the two-source server-name rule.
- `openspec/changes/0047_02_backlog-config-gate-enforcement/specs/backlog/spec.md` — added — the gate's
  command-surface obligation.
- `openspec/changes/0047_02_backlog-config-gate-enforcement/specs/backlog-github-projects/spec.md` —
  added — read-gate ordering, writer refusal grounds, board-identity provenance.
- `openspec/changes/0047_02_backlog-config-gate-enforcement/specs/github-projects-mcp/spec.md` — added —
  the two-source rule and the examples-are-not-a-menu rule.

**Classes / components**

None.

**Methods / functions**

None.

**Models / data**

None. No new configuration key, no `backlog.*` schema change, and no resolver edit — provenance recovers
a fact the layered resolver already computes as it walks the layers.
