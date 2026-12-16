opus.high

Judged from `tasks.md`, on implementation complexity rather than on planning complexity.

**Model — `opus`.** Five tasks edit `skills/ptp-backlog/SKILL.md`, a 1734-line single-source-of-truth
prose contract, in two of its most densely argued regions: the step 2b raw-query selection list, whose
"three selections, all load-bearing" argument must be widened without breaking the non-conformance
derivation or the alias's deliberate no-content rationale, and §*What a read returns*, which argues at
length about identity, addresses and what a handle may hold. The change is a **rename plus a meaning
change** on a cell two other skills reason about, and the meaning change is subtractive: two sentences
must be deleted and nothing weaker put in their place, in a document whose neighbouring paragraphs derive
consequences from them. Deleting one sentence too many silently removes the identity guard; deleting one
too few leaves the contract self-contradicting. That is judgment about an existing derivation, not
mechanical editing, and it is the case the rubric puts on `opus`.

**Effort — `high`.** The interactions are real but bounded. Three rules must survive an edit that could
plausibly be read as abolishing them — identity is the item node id, the coordinate is never an identity,
and the read-path cell is a hint while the compose read stays authoritative — and the roster amendment has
to be reconciled with the join's one-payload rule by naming the handle/entry-field distinction rather than
by weakening the rule. Against that, the surface is small: two sections of one skill, one sentence of a
second, no command file, no README, no new problem code, no new refusal, and **no write path at all** —
this slice cannot corrupt a board because it dispatches nothing. That absence of data-integrity blast
radius is what keeps it off `xhigh`, where its sibling write-path changes sit.

**The round-down trigger does not fire.** `tasks.md` names the sections and the claims to retire, but it
does not name the replacement prose: tasks 1, 2 and 3 say *restate*, *narrow rather than delete*, and
*write no weakened variant*, leaving the implementer to find placements that do not contradict adjacent
derivations in an argumentative document. The residual risk is design-shaped, not executional, which the
trigger excludes. Task 4 is genuinely mechanical, but it is one task of five and does not dominate.

**Calibration against siblings.** `0047_06_backlog-gh-read-path` — the change that authored this handle
table and this raw selection — and `0047_07_backlog-gh-write-path`, which authored the coordinate rule,
sit at the top of the ladder because they introduced a store write path with no backup and no compensating
writes. This slice edits the read half of the same contract, adds no dispatch, and touches four sections
in total, so it belongs one step below them rather than beside them.
