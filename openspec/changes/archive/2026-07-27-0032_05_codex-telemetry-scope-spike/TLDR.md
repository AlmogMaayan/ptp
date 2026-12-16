# TLDR — 0032_05_codex-telemetry-scope-spike

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Find out, by experiment, whether a ptp-launched `codex exec` can be pointed at a
*repository-scoped* telemetry configuration and be told apart from anyone else's Codex — and record one
binding decision that either unblocks or explicitly kills fine-grained Codex telemetry.

## What changes

- Nothing ships at runtime. The deliverable is a decision record in this change folder.
- Seven questions are answered from observation, not documentation: the installed Codex CLI's real
  configuration precedence and whether a per-invocation repository-scoped config exists; whether the
  ledger's existing `run_id` can be carried on that invocation's telemetry; the **record-level** origin
  discriminator — an attribute Codex emits, or one the selected mechanism can set — proven against a real
  Claude record (captured at the spike's own listener, or — only where the candidate survives
  persistence — read from a shipped slice-2 store) and checked
  for whether it survives into the raw record slice 2
  already persists; whether a configured
  custom OTLP header actually reaches the receiver; whether the emitted encoding is the one slice 2
  parses; whether LLM records carry tokens and cost; and which span names are LLM versus tool.
- Exactly one outcome is selected: a repository-scoped mechanism (with any relaxation of the "no
  telemetry flag, environment variable, or argument is added to any `codex exec` invocation" invariant
  decided in the open — an environment variable relaxes it even though the command line is
  unchanged), or coarse ledger-wall-time
  attribution with no Codex OTel config write at all. Shipping a user-global config is not on the table.
- The repository-scoped outcome needs **both**: proof that a foreign Codex session is excluded
  (invocation-level), *and* a record-level discriminator the shared receiver can use to tell a Codex
  record from a Claude record. If no such discriminator exists or can be set, the coarse outcome is
  selected — slice 6 is never handed the problem of inventing one.
- If the Codex CLI is unavailable, the record says so and selects **nothing** — a missing tool is not
  evidence about the tool.
- The experiments run against a scratch config and a throwaway loopback capture listener;
  `~/.codex/config.toml` is never written.

## Surface area

**Files**
- `openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md` — added — the decision record; the
  slice's entire deliverable and the authoritative input to `0032_06_codex-telemetry`.
- `openspec/changes/0032_05_codex-telemetry-scope-spike/specs/telemetry/spec.md` — added — the
  decision-gate requirement.
- No source, skill, command, README, or manifest file is touched. In particular
  `skills/ptp-codex-mode/SKILL.md` and `skills/ptp-run-at-model/SKILL.md` stay textually unchanged.

**Classes / components**
- Throwaway loopback capture listener — temporary, scratch-directory only, never committed.

**Methods / functions**
- None.

**Models / data**
- None. No schema, no raw-record field, and no ledger field is added or changed. The consequence of
  needing one depends on which value needs it: a **Q2 correlation** value that cannot be re-resolved
  without a new ledger or raw-record field makes that mechanism a no-go; a **Q3 discriminator** that is
  established and separable but not persisted stays outcome 1 with a blocking prerequisite on it.
