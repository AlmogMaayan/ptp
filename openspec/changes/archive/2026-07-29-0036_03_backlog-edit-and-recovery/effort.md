opus.xhigh

This slice writes no code, but it is the densest correctness surface in the backlog family, and its
failure modes are silent rather than loud. Three interlocking guards, a four-row disposition
availability table, three id dispositions with per-attribution outcomes, two per-prefix warning
dispositions, and six combination rules all have to be written so that they agree with each other and
with a runner that does not exist yet — and a single omitted clause changes behaviour without
producing any visible error. The clearest example is the `runBaseline` clear on the *ungated* reset
path (task 3.8): it is the one settling case §4.1 never spells out, and missing it breaks the
invariant the whole recovery design rests on — a later `/ptp:backlog-run` would write a fresh baseline
over the stale one, which is not noise but silently destroyed evidence, and nothing in the file would
ever indicate it happened. The gate key is the same shape of trap: writing it as "unconfirmed ids
exist" instead of "ids exist" reads correct and waves through exactly the crash window (between the
runner's `changeEpics` write and its status write) that the gate exists to catch, silently re-running
work that already landed.

The slice also has to make decisions the source brainstorm deliberately left open — the combination
rules for an id disposition plus warning dispositions, the status outcome when a cancellation and a
disposition disagree, and the detection re-run trigger — each of which is a genuine design judgment
with a wrong answer that looks plausible. On top of that it edits `skills/ptp-backlog/SKILL.md`
additively while two sibling slices also write to it, so the implementer must hold the whole
cross-slice contract in view and must not restate what `0036_01` and `0036_02` own. Opus for the
volume of interacting invariants and the cross-slice reasoning; xhigh because the extra deliberation
is what catches the clauses whose omission produces a confident-looking, wrong file rather than an
error.
