# TLDR — 0047_05_backlog-gh-cli-transport

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** ptp stops reaching its GitHub Projects backlog through an MCP server that cannot
carry the data and starts reaching it through the `gh` CLI, replacing the transport contract, its
preflight, its record, and its failure message, and retiring the `backlog.mcpServer` config key.

## What changes

- **A new transport skill replaces the old one.** `skills/ptp-github-projects-gh/SKILL.md` is created and
  `skills/ptp-github-projects-mcp/SKILL.md` is deleted. The `github-projects-mcp` spec capability retires
  whole (ten requirements) in favour of a new `github-projects-gh` capability.
- **Why the switch.** The MCP contract demanded eight per-verb tools no live server exposes; the shape
  that does exist cannot read five of the entry model's ten fields and cannot write nine of the ten. `gh`
  creates draft items with a title **and** a body, and edits both back.
- **The preflight becomes a four-stage ladder** — is `gh` installed, is an account authenticated, does
  the token carry a Projects scope, is the board reachable — and each stage names its own failure and its
  own repair. Two of the repairs are the exact commands `gh` prints itself
  (`gh auth refresh -s read:project`, `gh auth refresh -s project`). ptp never runs them; it names them.
- **The three verdicts are unchanged** — `ready`, `read-only`, `unavailable` — with unchanged meanings,
  so nothing downstream has to relearn them. `project` scope → `ready`; `read:project` alone →
  `read-only`; **neither** scope, or any earlier stage failing → `unavailable`. One case deliberately
  does *not* go to `unavailable`: if the board was read successfully but the token's scopes could not be
  established at all, the verdict is `read-only` — reads are proven to work, writes are not.
- **The failure message drops from seven labels to six**: `stage:`, `gh:`, `account:`, `board:`,
  `likely cause:`, `repair:`.
- **`backlog.mcpServer` is retired with no replacement.** The GitHub account comes from `gh`'s own active
  login — ptp never picks it, switches it, or overrides it, and always shows which one it used.
  `backlog.projectOwner`, `backlog.projectNumber`, and `backlog.statusOptions` are unchanged, and a
  leftover `mcpServer` in your config file is simply ignored. No migration needed.
- **The configuration refusal drops from three grounds to two**, the third having named the retired key.
- **A new shell-invocation contract** fixes, once, how every `gh` call is built and read: one process per
  call, every value its own argument, multi-line bodies passed without shell expansion and without
  carriage returns, only exit `0` is success, and a call that returns unparseable output is a failure —
  never "the board is empty".
- **Nothing is applied here.** This is a planning change: prose contracts and spec deltas only, no code,
  no commit, no `gh` command that writes.

## Surface area

**Files**

- `skills/ptp-github-projects-gh/SKILL.md` — added — the whole `gh` transport contract.
- `skills/ptp-github-projects-mcp/SKILL.md` — removed — the MCP transport it replaces.
- `skills/ptp-config/SKILL.md` — modified — drops the `backlog.mcpServer` parameter.
- `skills/ptp-backlog/SKILL.md` — modified — re-points its transport citations; step 0 goes to two grounds.
- `skills/ptp-backlog-run/SKILL.md` — modified — re-points its transport citations (frontmatter included).
- `skills/ptp-backlog-continue/SKILL.md` — modified — same.
- `skills/ptp-backlog-write/SKILL.md` — modified — same; its `archiveReachable` rule is untouched.
- `commands/backlog.md` — modified — cites the new skill; header shows account/host; two grounds.
- `commands/backlog-add.md` — modified — two configuration grounds in its one refusal contract.
- `commands/backlog-edit.md` — modified — same.
- `commands/backlog-run.md` — modified — same.
- `commands/backlog-continue.md` — modified — same.
- `commands/config.md` — modified — fifteen parameters instead of sixteen.
- `README.md` — modified — config table, transport section, skill table, example JSON.
- `openspec/changes/0047_05_backlog-gh-cli-transport/specs/github-projects-mcp/spec.md` — added — retires ten requirements.
- `openspec/changes/0047_05_backlog-gh-cli-transport/specs/github-projects-gh/spec.md` — added — the new capability.
- `openspec/changes/0047_05_backlog-gh-cli-transport/specs/backlog-github-projects/spec.md` — added — two grounds, retargeted provenance.
- `openspec/changes/0047_05_backlog-gh-cli-transport/specs/config/spec.md` — added — the key retirement.

**Classes / components**

None — ptp ships prose contracts, not code.

**Methods / functions**

None — no executable is added, changed, or removed.

**Models / data**

- **Backlog configuration** — modified — `backlog.mcpServer` removed; `backlog.projectOwner`,
  `backlog.projectNumber`, `backlog.statusOptions` unchanged.
- **Completeness verdict** — modified — `mcpServerInvalid` removed; `{ projectOwner, projectNumber,
  complete, missing, statusOptionOverrides }` remain.
- **Preflight record** — modified — drops `serverName`, `namespace`, `present`, `missing`; adds
  `ghVersion`, `account`, `host`, `tokenSource`, `scopes`, `writeScope`, `stage`, `projectId`; keeps
  `verdict`, `cause`, `archiveReachable`.
- **`archiveReachable`** — unchanged in name and in its three values (`true` / `false` / `"unknown"`);
  only how it is established moves.
