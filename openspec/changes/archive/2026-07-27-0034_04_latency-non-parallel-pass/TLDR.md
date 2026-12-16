# TLDR — 0034_04_latency-non-parallel-pass

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Three cheap, non-parallel latency fixes — tell every spawned agent to batch
independent tool calls, stop re-running `openspec list` inside subagents that were already handed the
answer, and write down the rule for picking the cheapest model a mechanical step needs.

## What changes

- Every `main=claude` spawn prompt gains an instruction to issue independent tool calls in one
  message — one edit in `ptp-run-at-model` that reaches every ptp command.
- With `main=claude`, `/ptp:plan-multiple` — the one command that already ran `openspec list` /
  `--specs` in its outer session — inlines that capture into the spawns it makes instead of having each one re-run it, with
  an explicit two-rule staleness contract for when the subagent must re-derive anyway, plus a
  supplier-side rule: on the split path it re-captures once after its decompose run deletes the
  monolithic change folder, so no per-slice planning run is ever handed a pre-deletion listing (the
  single-plan fallback deletes nothing and needs no re-capture).
- `/ptp:plan` and `/ptp:brainstorm` are wired on the consuming side (they run the listings inside
  their subagent, not outer): snapshot-first when one is supplied, run-the-listings otherwise, with
  `/ptp:plan`'s discretionary "MAY load context" left discretionary — so a standalone invocation of
  either is unchanged apart from the universal batching sentence. Only `/ptp:plan` has a supplier
  today; `/ptp:brainstorm`'s wiring is groundwork.
- Pass-down is opt-in: `ptp-run-at-model` never queries the repository itself, so commands that don't
  need the listing pay nothing. It is also `main=claude`-only — the `main=codex` shell-out is
  untouched by both prompt parts.
- A "choosing a target" rule is written down — cheapest model that suffices for the work — with a
  hard prohibition on downgrading any step that carries judgment.
- The existing spawn sites are audited against that rule; changing nothing is an acceptable result.
- No config key, no gate change, no change to what any command decides.

## Surface area

**Files**
- `skills/ptp-run-at-model/SKILL.md` — modified — prompt parts (e) and (f) plus the target-selection rule.
- `commands/plan-multiple.md` — modified — hands its already-captured listings down to its spawns.
- `commands/plan.md` — modified — subagent uses an inlined snapshot when supplied, runs the listings otherwise.
- `commands/brainstorm.md` — modified — same snapshot-first, run-as-fallback ordering.
- `openspec/changes/0034_04_latency-non-parallel-pass/specs/run-at-model/spec.md` — added — four requirements covering batching, pass-down with its staleness rule, the per-caller wiring of that pass-down, and target selection.
- `README.md` — modified — version-history entry only; the configuration section is untouched.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — patch version bump.

**Classes / components**
- None.

**Methods / functions**
- None.

**Models / data**
- Inlined context snapshot — added — optional caller-supplied `openspec list` / `--specs` output
  carried in the spawn prompt, distinguishable as supplied-but-empty versus absent.
