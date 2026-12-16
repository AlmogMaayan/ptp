opus.xhigh

Judged from `tasks.md`, on implementation complexity rather than on planning complexity.

**Model — `opus`.** Sixteen tasks edit a 1101-line prose contract that is the single source of truth for
how a backlog write reaches a store with **no backup, no history and no compensating writes**, plus four
command files, a README section and four spec deltas. The work is cross-cutting (one skill, four
commands, one README, four capabilities), the blast radius is data integrity on that store, and several
tasks require **weaving a new rule into an existing derivation without breaking its neighbours** — task 3
must add a joint title/body dispatch while keeping the carrier partition, the skip rules, the backwards
halt-propagation rule and the forwards fail-stop rule mutually **disjoint and exhaustive**; task 10 must
flip four reachability derivations while proving the journal still enumerates exactly six outcomes and six
terminal verdicts. Getting one of those subtly wrong leaves the journal non-exhaustive, which is invisible
until a partial write happens. That is high subtlety plus real design judgment, not mechanical editing.

**Effort — `xhigh`.** The constraints interact rather than compose. The compose read has to serve three
purposes at once (carrier contents, the `DI_` dispatch coordinate, the content type the refusal keys on)
while remaining explicitly **not a third check**, which is a claim the surrounding text argues at length
and which a careless sentence would falsify. The three identifiers — `PVTI_`, `DI_`, `PVT_` — must stay
apart in a file that already argues at length about identity, and conflating two of them would route a
write to the wrong object. The body-emission obligations govern the one carrier holding four merge-written
fields, where a single mangled line silently destroys `changeEpics`, `attributionWarnings`, `runBaseline`
and `notes`. **Data integrity counts toward `xhigh` by the rubric**, and this slice is data integrity
throughout. Where the judgement straddled `high` and `xhigh` — the four command rewirings are genuinely
ordinary — the rubric directs rounding **up**, and the skill work dominates the task list.

**The round-down trigger does not fire.** `tasks.md` leaves real design judgment open rather than naming
every concrete edit: task 1 step 3 requires resolving a concurrently-planned sibling skill's actual name
from its proposal; tasks 3, 4, 9 and 10 say *state that …* and leave the implementer to find the placement
that does not contradict the adjacent derivations in a long argumentative document. The residual risk is
therefore **design-shaped, not executional**, which is exactly the case the trigger excludes.

**Calibration against siblings.** `0042_04_github-projects-write-path-and-wiring` — the change that first
authored this write contract and wired the same four commands — is `opus.xhigh`. This slice re-grounds
that same contract on a concrete transport, reverses four of its reachability derivations, and adds an
identifier the contract has never carried, so it is not cheaper than its parent. `0047_02` and the
superseded `0047_04` sit at `opus.high`, and both are narrower: `0047_02` relocates an existing gate and
adds no store-write rule, and `0047_04` **removed** capability, so its failure mode was over-refusal
rather than a corrupted body.
