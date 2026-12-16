opus.high

Judged from `tasks.md`, on implementation complexity rather than on planning complexity.

**Model — `opus`.** Six tasks add a **cross-cutting fail-closed safety obligation** to the sole source of
truth for how a backlog write reaches a store with **no backup, no history and no compensating writes** —
a store whose write path has, since `0048_03`, reached **live repository Issues and Pull Requests**, where
a bad write is externally visible, historied, notified and irreversible. The obligation is not free-standing:
it has to sit correctly among **four** existing pre-dispatch mechanisms with four different subjects (the
pre-dispatch snapshot, the pre-write field check with its two-categories-and-no-third claim, the compose
read that is emphatically *not a check*, and the two fail-closed route/address leaves) in a document that
argues at length about each of them and whose *Why there is no third check* section exists specifically to
foreclose a later reader adding what this change adds. Getting the placement wrong does not produce a
visible error — it produces a contract that contradicts itself about whether a guard reads board state,
which the next author resolves in whichever direction they read first. The change also spans **two**
contracts and **two** capability specs, and its correctness turns on a distinction (*argument* versus
*value*) that is invisible unless stated. This is security-and-data-integrity work with open cross-file
consistency judgment, which is the rubric's `opus` column.

**Effort — `high`.** The constraints interact rather than compose. Obligation 6 must bind **both** carriers
of a **joint** dispatch, land on **existing** verdicts and outcomes, propagate **backwards** across the
dispatch at dispatch granularity, stay **disjoint by trigger** from the compose read's failure path so the
same fact is never reported twice, avoid becoming a **third check** under a four-bucket completeness claim
that a careless sentence falsifies, and leave the `runBaseline` clear dispatchable — six interacting
constraints on one inserted passage. Task 4 is the sharp one: rule 3a's *"the whole `name=value` field
argument is the one argument those obligations govern"* is correct for obligations 1–4 and **wrong** for
obligation 6 in the one direction that matters, because `body=` is a present, non-empty **argument**
whose **value is empty** — omit that qualification and the change ships a guard that **passes the very
incident it was written for**, with every other task done perfectly. That is textbook *non-obvious wiring*.

**The round-down trigger does not fire, and the reason is the one the rubric names.** `tasks.md` and
`design.md` between them leave very little design judgment open — the obligation's wording, the supporting
subsection, and both citation edits are supplied **verbatim**, and the implementer largely transcribes.
Under the trigger's first limb that would round `high` down to `medium`. It does not, because the residual
risk here is **executional, not design-shaped**: the ways this change fails are landing a correctly-decided
edit on the wrong anchor, dropping the value-subject qualification, resurrecting a sentence the sibling
slice removed while restating a `MODIFIED` requirement, or discharging the seven-point non-contradiction
checklist by assertion rather than by reading. The rubric excludes exactly that case from the round-down.

**A cross-slice hazard adds to the executional load rather than to the design load.** The sibling
`0050_01_retire-temp-file-body-admission` edits **both** of the same files and, on archive, the **same**
transport requirement. The implementer must anchor on sentences rather than line numbers, keep obligation 6
free of every construction-form word so it survives whatever `0050_01` leaves standing, re-base the
`backlog` `MODIFIED` restatement if `0050_01` archived first, and finish with a cross-slice consistency
read that **reports** contradictions rather than resolving them unilaterally. None of that is hard to
decide; all of it is easy to skip.

**Calibration against siblings.** `0048_03_backlog-write-non-draft-body` — which let the write path out of
the board and onto live repository objects, removed a ground and re-derived four consequences standing on
it — is `opus.xhigh`, and its `tasks.md` deliberately left placements to the implementer. This slice is
strictly **additive**: it removes no ground, retires no rule, changes no enumeration, and arrives with its
prose already written. It is therefore **one step below** that slice, not level with it. It sits above
`medium` because the interaction-correctness risk is real and one of its failure modes is silent. `high` is
the honest reading.
