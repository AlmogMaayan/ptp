opus.high

Two halves with different risk shapes: a ~600-line dependency-free Node tool (`corpus`, `tokens`,
`capture`, `verify`, `--selftest`) built against fixtures it creates itself, and a set of normative
edits to `skills/ptp-telemetry/SKILL.md` — a substrate file with frozen section numbering (§0.3), an
anchor registry (§0.5), a leaf-reference contract (§0.4), and roughly 400 internal `§N` citations —
plus `skills/ptp-run-at-model/SKILL.md`. 26 checkboxes across eight groups.

MODEL — opus. The tool half alone would not justify it, but the skill half is a cross-cutting edit to a
contract other files and two shipped scripts cite by number and by anchor: the new write point has to
land as §6.5 inside §6 without renumbering or reusing anything, register an anchor, and reconcile
§3.3's `*(reserved)*` `main`/`claude` row with the MODIFIED ledger requirement this change ships —
miss that last one and the skill contradicts its own capability spec while every automated check still
passes. The measurement's correctness also rests on an invariant that is easy to break silently and
that no test in this repo can catch: the bracket's close must be appended **after** the spawned run's
own close so its window strictly encloses the inner run's, which is the sole reason the existing
innermost-window attribution rule keeps spans from being double-counted. Sonnet is a poor fit for
judgement calls of that kind on a frozen normative surface; haiku is out on volume.

EFFORT — high, with the round-down deliberately not applied. `design.md` does carry the record schema
(§3.5), counting rule v1 (§3.2), the frozen six-change set (§3.3), and the invariants (§3.6) verbatim,
which is the usual round-down trigger. It does not fire here for two reasons. First, executional risk
is real and non-local: the two skill edits change how a shipped normative contract reads, and the
containment ordering is an invariant whose violation propagates into every later slice's reduction
claim rather than failing a check. Second, several tasks are exploratory against the live repository
rather than against fixtures — task 7.1 has to find the store's earliest and latest timestamps before
it can name a window, task 5.1's insertion has to be verified as touching no pre-existing heading line,
and task 2.3 asserts a specific `counted`/`missing` shape over six archived changes as they actually
sit on disk. Those need the implementer to read the real files and reason, not transcribe.
