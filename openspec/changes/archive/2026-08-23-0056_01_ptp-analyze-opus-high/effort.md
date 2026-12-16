sonnet.medium

Three markdown files, no runtime code, no state, no concurrency, no security or data-integrity
surface. The work is instruction-text surgery: replace one `## Steps` section in `commands/analyze.md`,
append one sentence to `skills/ptp-analyze/SKILL.md`, and add one word to each of two table rows in
`skills/ptp-run-at-model/SKILL.md`.

MODEL — sonnet. No opus trigger fires. The blast radius is a single command; nothing cross-cutting is
touched (both `ptp-run-at-model` edits are documentation-only: one lands in a table that file explicitly
labels *representative documentation* rather than its resolution mechanism, and the other in the
*Spawn-site audit*, a recorded audit outcome whose shared verdict `/ptp:analyze` joins without altering
it — neither carries behavioral coupling). No task leaves real
design judgment open during implementation — the two genuinely subtle decisions (guard stays outer,
allocation moves inside) were settled in `design.md` §2 with the deciding reasons written out. Haiku is
too low: the edits demand section-boundary precision in files where an over-broad replacement would
silently drop the investigation methodology, and tasks 1.9, 2.4, and 3.4 exist precisely to catch that.

EFFORT — medium, after a one-step round-down. The anchor row is `sonnet · high`: the scope is clear but
the text surgery is fiddly, spanning three files with a consistency constraint between two of them
(exactly one owner of the branch-guard rule) and a hard requirement that neighboring sections stay
byte-identical. The round-down trigger then fires — `tasks.md` names the file to touch, the concrete
edit, and how to verify it for every step, and `design.md` §4/§5/§6 carry the replacement text
**verbatim**, so the implementer transcribes decisions rather than making them. That is one step down
(`high`→`medium`), not two, and `sonnet · high` is not one of the two rows (`sonnet | low`,
`opus | medium`) that already have the round-down built in, so applying it here is not double-counting.
The trigger's "executional rather than design" carve-out does not block it either: there is no
concurrency, invariant, auth, or migration risk here — the residual risk is editing the wrong byte
range, which the per-task baseline-`diff` assertions catch mechanically rather than by deeper deliberation.

Verification is entirely automatable — `npx -y openspec validate 0056_01_ptp-analyze-opus-high --strict`
plus grep and baseline-`diff` assertions over the edited markdown — so no task needs reasoning about an
unobservable outcome.
