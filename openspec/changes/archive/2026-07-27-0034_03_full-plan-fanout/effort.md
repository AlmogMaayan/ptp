opus.xhigh

The hardest task here is not the fan-out — it is editing the gate that decides whether ptp applies
code at all without weakening it. `skills/ptp-full/SKILL.md`'s plan-convergence gate is what stands
between a non-converged plan and Phase B, and tasks 4.4 and 6.3 rewrite exactly that logic while
preserving a four-state terminal vocabulary, the mode-skip-is-success treatment, and a decision rule
that must read identically on two paths whose join points differ. A subtly permissive rewrite would
let code be applied from a plan that never converged — the single failure this gate exists to
prevent, and one that would not surface until real code had been written. Task 2.3's token threading
is the second trap: it deliberately diverges from the `fast:` precedent this very file justifies at
length, so the divergence has to be reasoned about and written out rather than pattern-matched, or a
single `parallel:on` silently parallelizes one stage and not the other. Add the two-path gate
bookkeeping, the deliberate report divergence that must be documented rather than hidden, and a
strict prohibition on touching the apply phase in a file whose two phases sit side by side, and this
warrants opus for the blast radius and xhigh because extra deliberation directly reduces the chance
of a permissive gate.
