# TLDR — 0036_04_backlog-run-and-rounds

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add `/ptp:backlog-run [rounds:{count}]` — the runner that walks the epic backlog
in dependency order and drives each ready epic through `/ptp:full`, five per invocation by default,
halting the moment one does not converge.

## What changes

- New `skills/ptp-backlog-run/SKILL.md` and `commands/backlog-run.md`, in ptp's thin-command /
  fat-skill shape.
- New `rounds:{count}` per-invocation token — default 5, body a positive integer ≥ 1, grammar reused
  **by reference** from `ptp-run-at-model`'s `fast:` switch rather than restated. Token-only: no
  config key in v1.
- The runner is **unwrapped** — it runs in the real outer session, consumes zero Agent nesting
  levels, and invokes the `ptp-full` skill **inline** per epic. Wrapping it the way every other ptp
  write command is wrapped would make the first epic's Workflow launch throw. Consequence: it accepts
  no `model:` token and no selector. It also takes no `fast:` or `parallel:` token — but that is a v1
  scope decision rather than a consequence of being unwrapped: `ptp-full` accepts both as ordinary
  inline inputs, and the config-derived `parallel.mode` still governs per-epic fan-out.
- The ready set and its order are **`ptp-backlog`'s definition** (`0036_01`), referenced rather than
  restated, so the read-only view and the runner can never disagree. What is new here: the ready set
  is **recomputed after every epic**, so one invocation walks a dependency chain instead of
  processing one epic.
- One branch guard for the whole run, plus a loud pre-run announcement: **up to** N epics may land on
  **one** branch, uncommitted and unarchived. The announced epic list is explicitly a **projection** —
  recomputation can promote epics that are not ready yet, and the run may also stop early on
  under-supply or a halt. The command never commits, pushes, merges, archives, or deploys.
- Status write-back is **two separate durable writes** after the `in-progress` write, so a crash
  never orphans the change folders an epic minted: WRITE 1 records `changeEpics` /
  `attributionWarnings` while still `in-progress`; WRITE 2 persists `done` or `blocked` and clears
  `runBaseline`.
- A `/ptp:full` that does not fully converge marks its epic `blocked` and **halts the whole run** — no
  epic ever starts on top of unreviewed code.
- Six distinct terminal states: halted (which takes control-flow priority over all the others), the
  file-defect halt (a mid-run re-read failing validation — it reports the defect plus every epic
  already processed),
  rounds exhausted, under-supply, blocked-predecessor starvation (expected, not a defect — and
  reachability through it is **transitive**), and structural starvation, which is the exact complement
  of blocked-predecessor starvation and is **defence-in-depth only**: cycles are caught earlier by the
  validation STOP, so on a validated file it is unreachable and reaching it means the validator and
  the runner disagree.
- Terminal report uses backlog-level buckets `processed` / `halted` / `never-started`, with each
  `processed` or `halted` epic's own `ptp-full-apply` three-bucket per-slice report nested underneath
  **verbatim when that output exists**. Four rows have no three-bucket output and say so instead of
  fabricating buckets, each labelled differently: a `never-started` epic (ran no `/ptp:full`), a halt
  on an **absent** report, a halt on an **empty** one (evidence that nothing was produced, not an
  absence of evidence), and a halt at **plan convergence** — which never entered the apply phase and
  so nests `/ptp:full`'s own plan-convergence STOP report instead.
- The v2 inter-epic hook seam is **named** in the spec as a documentation-only extension point
  (`/ptp:archive-and-deploy` the intended filler); branch-per-epic is recorded as rejected because
  `ptp-branch-prep` would stash the previous epic's uncommitted work.

## Surface area

**Files**
- `skills/ptp-backlog-run/SKILL.md` — added — the owner skill for the token, the execution contract,
  the recomputation loop, writes, classification, report, and the v2 seam (ordering is referenced
  from `ptp-backlog`, not owned here).
- `commands/backlog-run.md` — added — thin entry point: `codex.mode`, `rounds:` parse, one branch
  guard, delegate.
- `openspec/changes/0036_04_backlog-run-and-rounds/specs/backlog-run/spec.md` — added — a new
  `backlog-run` capability, deliberately separate from the `backlog` capability the sibling slices
  define.
- `README.md` — modified — command catalog, Quick-reference line, `rounds:{count}` bullet under
  Per-invocation switches, Skills-table row, version history.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — patch version bump
  only; manifests stay command-free.

**Classes / components**
- None. No workflow script, no agent definition, no code.

**Methods / functions**
- None.

**Models / data**
- No new schema. The runner **writes** `status`, `changeEpics`, `attributionWarnings`, `runBaseline`,
  and appends to `notes` — all fields defined by `0036_01` — in the exact shapes `0036_03`'s
  reconciliation gate reads.

## What it deliberately does not do

Commit, push, merge, archive, or deploy. Run epics in parallel. Retry a `blocked` epic. Reset or
recover a stale entry (that is `/ptp:backlog-edit`). Add a config key. Touch `ptp-change-selector`,
`ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`, `ptp-full`, `ptp-full-apply`, or
`ptp-parallel-fanout`.
