# Design — `0079_02_backlog-run-phase-token`

## Decisions

**The convergence gate is re-pointed per phase, not duplicated.** The runner's convergence decision
stays mechanical and all-or-nothing; only *which gate* it reads changes with the phase. Under
`phase:full` the epic runs `/ptp:full` and converged = every slice in `ptp-full-apply`'s `processed`
bucket. Under `phase:plan` the epic runs the **`/ptp:full-plan` flow (Phase A only)** inline and
converged = every slice reached `/ptp:full-plan`'s plan-and-dual-review convergence gate
(`skills/ptp-full/SKILL.md:17-22`). The slice-to-epic collapse and the halt-the-whole-run rule are
untouched — a `phase:plan` run halts on the first non-converged plan exactly as `phase:full` halts on
the first non-converged apply.

**WRITE 2's converged branch is the only new write.** It commits `in-progress → in-review` under
`phase:full` and `in-progress → planned` under `phase:plan` — the row slice `0079_01` added and named
`/ptp:backlog-run` performer of. The non-converged branch is byte-identical in both phases: `blocked`,
the terminal-state `notes` line, the `runBaseline` clear, halt. WRITE 0 and WRITE 1 are unchanged — a
plan-only run still mints change folders and records their ids.

**The report-shape flip is the subtle part.** The nested shape "stopped at plan convergence — the
apply phase was never entered" is today reachable *only* as a halt (under `phase:full`, a `/ptp:full`
that stopped at plan is a failure — `skills/ptp-backlog-run/SKILL.md:668-670`). Under `phase:plan` it
is the *intended* outcome. The report therefore keys the label on **phase + outcome**, not on the
report shape alone: a plan-converged epic is `processed` / `planned` / "deliberate stop"; a
non-converged one is `halted` / `blocked` / "failed to converge". The report also states the phase in
effect so a reader never mistakes one for the other.

**Combinability, not mutual exclusion.** `count:`×`ticket:` conflict because a round cap is
meaningless for one selected epic; `phase:` is orthogonal — it names *which flow* runs, not *how many*
or *which* epics — so `count:3 phase:plan` and `ticket:<id> phase:plan` are both coherent, and `phase:`
joins the residual-argument allowlist as a third freely-combinable token. Absent `phase:` = `phase:full`.

## Invariants

- **`planned`, like `in-review`, is WRITE 2's commit stage**, so a partial write can no more produce it
  than it could produce `in-review`; the runner still writes `done` nowhere.
- **`NEEDS SPLIT` is non-convergence, not a new terminal state.** `/ptp:full-plan`'s `NEEDS SPLIT`
  means plan-convergence was not reached, so it takes the existing non-convergence branch (→ `blocked`,
  halt) — no sixth loop-terminal state, no fifth bucket — with the re-cut payload preserved verbatim in
  the nested report.
- **The nesting budget is unchanged, in fact smaller.** The runner stays unwrapped at level 0;
  `/ptp:full-plan`'s per-slice subagents are the single permitted level, as the inline `/ptp:full`
  invocation's are today. Phase A launches no `ptp-full-apply` Workflow, so `phase:plan` consumes
  strictly fewer spawns than the default — the "never wrapped" contract is untouched.

## Alternatives

The material alternatives — a boolean flag vs an enum; making `phase:` mutually exclusive with
`ticket:`; reusing `in-review` for plan-only; treating `NEEDS SPLIT` as its own outcome — were weighed
and rejected in `brainstorm.md`; they are not re-argued here.
