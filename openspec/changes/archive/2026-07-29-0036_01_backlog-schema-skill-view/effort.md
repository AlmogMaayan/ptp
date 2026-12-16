opus.high

The work is entirely prose — one new skill, one new thin command, one new capability spec, and README
updates — and nothing executes, so there is no test suite to converge against and no runtime behavior
to regress. What raises it above a mechanical transcription is that this slice writes the **contract
three sibling slices inherit**. The thirteen-field schema, the nine validation problem codes, the
three-valued `attribution` enum, and the ready-set satisfaction rule are all consumed verbatim by
`0036_02`, `0036_03`, and `0036_04`; a field defined a shade too loosely here becomes a validator that
rejects its own siblings' output, and a code renamed later means editing four files instead of one.

Three specific places need judgment rather than copying. The **tolerant-read boundary** (task 3.2) has
to hold exactly three fields mandatory — one too many makes the file hostile to hand-editing, one too
few silently invents a `status` and puts imaginary work in the ready set. The **version gate** (task
3.5) refuses in the *write* direction as well as the read direction, which is counterintuitive enough
that the justification has to be written rather than assumed, or a later maintainer will "fix" it into
data loss. And the **ready-set suppression rule** (task 6.5) is the invariant that keeps a read-only
view from ever disagreeing with the future runner about what is ready; getting its scope wrong makes
the view either useless (withholding on any nit) or actively misleading (showing a set the runner
would refuse).

Opus for that inherited-contract blast radius and for the honesty-of-wording work in the
stale-`in-progress` flag, which must describe an ambiguity rather than resolve one it cannot.
`high` rather than `xhigh` because the source brainstorm has already settled every substantive
decision, `design.md` records the two divergences explicitly, and the remaining tasks — README
entries, the version bump, the untouched-files and vocabulary-consistency greps — are checklist work.
Rounded up from `sonnet.high` on the same reasoning `0034_01` used: this file's wording is inherited
by every later slice of the epic.
