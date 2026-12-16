## Decision

Add a new command `/ptp:backlog-add-multiple` that takes one free-text request describing several
epics, segments it into N deliverable-epic descriptions, and persists each as its **own operation** of
the ordered write sequence — an `item-create` carrying the composed title and body, then `status:
backlog` as the single commit — exactly as `/ptp:backlog-add` persists its one entry
(`commands/backlog-add.md`, `openspec/specs/backlog/spec.md:95-161`).  The command reuses the existing
create path wholesale: it adds no transport surface, because `ptp-backlog-write` already runs N
sequential operations per invocation, its backstop forbidding only more than one `status` write **per
single operation** (`skills/ptp-backlog-write/SKILL.md:90-151`).  Ownership is declared on the
`ptp-backlog` skill beside `/ptp:backlog-add` and `/ptp:backlog-edit`
(`skills/ptp-backlog/SKILL.md:6-10`); no new skill directory is created.

## Alternatives

- One operation carrying N commit writes — rejected: `ptp-backlog-write`'s backstop refuses an
  operation that writes `status` on more than one entry, before W1, as an upstream contract violation
  (`skills/ptp-backlog-write/SKILL.md:143-151`).  N epics is N operations.
- A new transport/write skill for batch creation — rejected: the ordered-write-sequence,
  operations-per-invocation contract already supports N sequential creates, so a second write surface
  would restate a contract that exists (`skills/ptp-backlog-write/SKILL.md:90-100`).
- A delimiter grammar (blank lines / numbered list) to split the input — rejected: the command is
  autonomous and the request is prose; segmentation is a judgment the main run performs, and imposing
  a grammar would refuse ordinary free text the way a shaped target grammar would.

## Assumptions

- **Segmentation is autonomous inside the main run.** The `opus.high` main run reads the free text and
  splits it into distinct self-contained deliverable-epic descriptions; no delimiter is required and no
  clarifying question is asked, mirroring `/ptp:backlog-add`'s autonomy
  (`openspec/specs/backlog/spec.md:138-140`).  A request that yields exactly one epic runs as one
  operation, behaving as `/ptp:backlog-add`.
- **Fail-stop across operations.** Operations are independent creates, but a store defect or an
  unreachable board fails every one identically, so on the first operation that does not settle the
  command halts, reports that operation's verdict and the epics already created (by node id, title,
  `status: backlog`), and marks the remaining descriptions not-attempted.  No compensating write undoes
  an earlier create (`skills/ptp-backlog-write/SKILL.md:453-463`).
- **Outer-session flow mirrors `/ptp:backlog-add`.** Parse and strip an optional
  `model:<model>.<effort>` override; require a non-empty request or STOP before the guard; run the
  `ptp-branch-guard` preamble; start exactly one `ptp-run-at-model` main run, default `opus.high`,
  whose prompt states its own branch-guard check is a no-op and that it must not launch
  `ptp-branch-prep`; the main run starts no further main run
  (`openspec/specs/backlog/spec.md:100-107`).
- **Manifests stay command-free.** `/ptp:backlog-add-multiple` is auto-discovered from
  `commands/backlog-add-multiple.md`; `.claude-plugin/plugin.json` and `marketplace.json` gain no
  command entry (`openspec/specs/backlog/spec.md:173-175`).  "Register in plugin.json + marketplace.json"
  from the request is satisfied by the version bump alone.
- **Version bump `0.14.4` → `0.15.0`.** A new command is a feature, so the minor version rises, per this
  repo's CLAUDE.md rule to bump `plugin.json`, `marketplace.json`, and add a README changelog row on
  every change (`.claude-plugin/plugin.json:4`, `.claude-plugin/marketplace.json:11`).
