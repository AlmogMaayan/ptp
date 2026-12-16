## Decision

An empty selector on the four archive-family commands resolves exactly as `epic:all` and asks nothing.

The rule gets one owner: `skills/ptp-change-selector/SKILL.md` §3's empty branch (`:145-147`) and §5 *Archive-family resolution* (`:321-334`).

The four commands and their skills (`commands/archive.md:3`, `:19-20`, `:36`; `commands/archive-force.md:3`, `:9`; `skills/ptp-archive-force/SKILL.md:21-24`, `:36-45`, `:118`; `skills/ptp-archive-and-deploy/SKILL.md:34-41`, `:53-54`; `skills/ptp-archive-and-merge-to-master/SKILL.md:35-42`, `:54-55`) cite that rule instead of restating an empty default.

`/ptp:archive-force` loses its `from_all` input and its scope STOP.  It prints one non-blocking scope line for every selector, so it never needs to know whether the selector was empty.

## Alternatives

- Keep a per-command empty default and write "empty = `epic:all`" in each command — rejected: that is four copies of one rule, and `ptp-change-selector` §5 already owns archive-family resolution.

- Keep `from_all` and print the scope line only for an empty selector — rejected: the flag then only gates an informational line, which is a parallel mechanism with no behavior behind it.

- Leave the bare `/ptp:archive` disambiguation and change only the other three — rejected: the user asked for `epic:all` on all four, and `commands/archive.md:3` already promises "all active changes".

## Assumptions

- The branch guard's leaf for an empty `/ptp:archive` is the first resolved id — `commands/archive.md:130-131` already says the guard is a no-op after the first cut.

- An empty selector over containers only resolves like `epic:all` today: no story, step 8 still runs — `commands/archive.md:136-139`, `skills/ptp-change-selector/SKILL.md:330-332`.

- Nothing active at all still STOPs with "no active changes" — `skills/ptp-change-selector/SKILL.md:125`.

- The review-clean and confirm-action questions stay in this slice; slice `0096_02` removes them — the slice brief.  So `commands/archive.md` steps 4-5 and `skills/ptp-backlog-continue/SKILL.md` are untouched.

- `ptp-change-selector` §2's empty row (`:81`, `:88`) stays "defer to the command's default", because other commands keep one — `commands/review-plan.md:46`.

- `archive-and-merge-to-master` joins the Role B list at `skills/ptp-change-selector/SKILL.md:309`; `openspec/specs/archive-and-merge-to-master/spec.md:12` already requires it.

- The README rows and the 0.27.4 bump follow the project `CLAUDE.md` rule; 0.28.0 is the sibling's.
