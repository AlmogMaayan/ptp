sonnet.medium

Four new markdown files, no runtime code, no state, no concurrency, no security or data-integrity
surface, and no existing file edited. The change is additive and unwired: no caller invokes either
skill until `0057_11`, so a mistake cannot regress a running command. The one residual exposure is
the descriptions' auto-trigger surface, named under `proposal.md` Risks.

MODEL — sonnet. No opus trigger fires: the blast radius is two new skill directories, there is no
cross-cutting edit, and the two hardest decisions (mode defaults to autonomous; the artifact shape is
taken from the caller rather than defined here) are already settled in `design.md` §2/§3, whose text
the implementer transcribes verbatim. Haiku is too low: `pressure-tests.md` still has to be composed
against this repository — ten realistic scenarios with a required and a failing behavior each — which
is authoring judgment a mechanical model would fill with generic filler.

EFFORT — medium. The anchor row is `sonnet · medium`: a standard, well-scoped authoring change whose
per-task reasoning is ordinary. The round-down trigger is deliberately **not** claimed. It applies
only when nothing is left for the implementer to decide, and tasks 1.2 and 2.2 leave the content of
ten pressure-test scenarios open — `design.md` §4 fixes their format and their failure modes but not
their prose. Raising to `high` is not warranted either: the two `SKILL.md` files are transcription,
the word budgets and clause coverage are checked mechanically by the commands written into each
checkbox, and no task interacts with another beyond simple file-creation order.

Verification is fully automatable — a node word/description budget check, fixed-string clause greps,
a node structural check over the pressure-test headings, one recursive name search proving no caller
was rewired, and `npx -y openspec validate 0057_08_ptp-brainstorming-and-writing-plans-skills
--strict` — so no task depends on an unobservable outcome.
