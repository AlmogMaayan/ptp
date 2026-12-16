opus.high

Model — **opus**. The change is cross-cutting by construction: nine prose contract surfaces
(`skills/ptp-review-loop`, `commands/review-full.md`, `agents/ptp-review.md`, `commands/review-loop.md`,
`commands/codex-review-loop.md`, `commands/review-fix.md`, `skills/ptp-backlog-continue`,
`commands/backlog-continue.md`, `skills/ptp-full-apply`) and two spec capabilities (`review-loop`,
`backlog-continue`), where a standing rule ("`kind = code` writes NO marker") is reversed and must not
survive anywhere as a contradiction. It is also data-integrity sensitive: the artifact being introduced
is consumed as permission to skip the gate that guards an archive, so an under-scoped fingerprint would
let unreviewed code be archived. Every opus trigger — blast radius, contract subtlety, integrity
sensitivity — fires.

Effort — **high**. The work is not mechanical transcription even though `tasks.md` names each file and
edit: the implementer must keep an invariant true across independently-edited files (the fingerprint's
input set must cover exactly what a code review loads, and the skip check must sit after the checkbox
flip in `ptp-backlog-continue`'s bare flow, never before), and must preserve two existing boundaries
while editing right next to them (`ptp-backlog-continue` still does not resolve `codex.mode`;
`/ptp:archive`'s review-clean confirmation stays performed and never self-answered).

The EFFORT round-down trigger is **not** applied. `tasks.md` is detailed enough that little design
judgment is open, but the rubric's own carve-out governs here: the residual risk is *executional*
(getting a correctly-decided invariant subtly wrong — a fingerprint that misses `tasks.md` because
`openspec/` is gitignored, or an eligibility check evaluated one step too early) rather than
*decisional*. Detail in the tasks removes the risk of deciding wrongly; it does not remove this risk.
