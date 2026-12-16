sonnet.high

Every edit in this change is prose, and `plan.md` supplies the exact final text for all of them —
the frontmatter clause, the `argument-hint`, the table row, the Step-1 enumeration, the new Step 3,
the three command hard rules, the whole appended skill subsection, the two hard-rules bullets, and
all four README edits. No code is written or modified, no contract is negotiated, no file is
restructured, and no architectural choice is left open: the "subcommand versus `report` mode"
decision is settled in the proposal and design against three named invariants, so the implementer is
transcribing a decision rather than making one. That is squarely `sonnet` work.

`high` rather than `medium` because two of the failure modes are silent, and neither is caught by a
compiler, a linter, or a test — this repo has no test framework at all, so every check is a read or
a grep the implementer must actually perform. The first: making every documentation edit (table row,
README bullet, frontmatter, prose count) while missing the **Step-1 enumeration**. The change then
looks finished, reviews cleanly on a skim, and `/ptp:telemetry analyze` is still refused by the
existing unsupported-subcommand path — the one functional edit hidden among seven cosmetic ones. The
second: copying `report`'s posture clause ("deletes only aged raw files") onto `analyze`, or
shortening `analyze`'s posture to "read-only" in prose that also discusses `report`. Both produce
text that reads plausibly and is wrong in the exact way `skills/ptp-telemetry/SKILL.md` §20.1 spends
a paragraph warning against, and in this repo the prose *is* the behavior — a model reading the
wrong sentence performs the wrong action.

`high` is also what the skill edit needs. It appends into a 2,759-line file, at a position defined by
a section another slice (`0039_01`) writes, which must be located by **title** because its number is
not predictable from here (the Codex layer is already §22). The edit must be strictly additive with
no renumbering, must not touch the frontmatter `description` (that string is `0039_01`'s), and must
**cite** §17.0 / §17.1 / §17.2 / §19 without reproducing any of their formulas, tables, or item
lists — a discipline that is easy to violate by being helpful. An implementer working at `medium`
tends to paraphrase an invariant "for clarity", which is precisely the drift the by-reference rule
exists to prevent.

Not `opus`: there is no state machine, no concurrency, no data-integrity path, and no cross-component
contract being designed. The blast radius is bounded — five files, all additive, nothing deleted,
fully reversible — and the one genuinely debatable judgment call (keeping the name `analyze` despite
the collision with `/ptp:analyze`) is already made and recorded with its mitigation, so overturning
it would be a planning-stage reversal rather than an implementation-stage one.

Not `sonnet.medium`: the constraints interact across three files that must agree word for word, and
the verification is entirely manual. `high` is what makes the implementer run Task 6's greps instead
of reasoning that the edits were obviously applied.
