opus.medium

Nine tasks over one file that matters (`README.md`), two manifests, one spec delta, and a conditional
two-string front-matter sweep. **No behavior surface at all** — no skill body, no command body, no
contract.

**Opus, not sonnet**, on accuracy risk rather than blast radius. Two things in this slice are easy to get
subtly and expensively wrong. First, the **migration note**: its whole value is a claim about what still
works, and the honest claim is narrow — *only insofar as the option names still match*. The tempting
wording ("your board keeps working", "just rename the column") is false in a way the reader will not
discover until their ready set is silently withheld, and the `Backlog`-is-not-`Ready` paragraph
(`design.md` §1) is the specific correction most likely to be dropped as redundant by an implementer
optimizing for brevity. Second, the slice is written against **three** sibling contracts it must not
restate — every README echo of the default option table, the transition rows in the `/ptp:backlog-edit`
narrative, and the `/ptp:backlog-continue` "only command that can reach `done`" sentence has to be
checked against applied text rather than against this plan, and the failure mode is a README that reads
plausibly and contradicts a skill. The README's own prose is unusually dense and precise, so a
lower-capability edit tends to flatten bounds rather than preserve them.

**Medium, not high, because the round-down trigger fires.** `tasks.md` names, per task, the file, the
section anchor to search for, the concrete edit, and an `rg` verification; `design.md` §§0–5 fixes the
four decisions an implementer could otherwise re-litigate (where the note lives, how `Blocked`/
`Cancelled` are presented against five ordered columns, who owns the version bump and how a sibling's
bump is absorbed, and how the front-matter sweep defers to its owners). Nothing is left open to design
judgment — the work is transcription plus verification against applied text. The residual risk is
executional, which the per-task greps and the §*Success criteria* walk in task 9 are built to catch.

`high` is not warranted: nothing here is concurrent, nothing is a security surface, no data is migrated
by ptp, and the change is inert at runtime — a wrong sentence is a documentation bug caught by review,
not a broken board. `sonnet.medium` was the initial read and was rejected on the two accuracy risks
above, both of which are judgment about what a claim does and does not license rather than mechanical
substitution.
