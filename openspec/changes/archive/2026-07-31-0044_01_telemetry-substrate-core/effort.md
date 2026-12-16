opus.medium

MODEL — opus. The work is cross-cutting rather than deep: seven files change (the 3,459-line
`skills/ptp-telemetry/SKILL.md` plus five sibling skills and `commands/telemetry.md`), and the change
is load-bearing for eight dependent slices. The subtlety that forces opus over sonnet is the nesting
rule — a `class=leaf` section containing a `class=substrate` subsection, with the *next* subsection
at the same depth having to close the nested region (§12.1/§12.2, §13.2/§13.3, §17.0–17.2/§17.3,
§19/§19.1). Getting one of those four closers wrong silently mis-classifies a whole region, and the
consequence lands in a later slice rather than here. The two promotions (§12.1, §13.2) also extend
the epic's brief, so the implementer must recognize the promotion rows as deliberate rather than
"fixing" them back.

EFFORT — medium, rounded down from high. The anchor scheme, the region rule, the 60-row registry
(heading → id → class → owner), the audited substrate→leaf edge dispositions, the exact `## 0` prose,
the exact four `## Hard rules` bullets, and all 18 citation repoints with their target anchors are
fully decided in `design.md` and transcribed into `tasks.md` — each task names the file, the exact
heading to sit above, the exact sentinel text, and the exact verification command. Task 10 is a
complete verification pass (bijection, total coverage, `owner` well-formedness, additivity, scripts
untouched, identity preserved, unchanged §-citation count) that maps item-by-item back to
`proposal.md > Success criteria`. Nothing is left for the implementer to decide, so the round-down
trigger applies: high → medium.

There is no concurrency, no state machine, and no data-integrity path here — the change is
behavior-preserving by construction, additive-only, and fully reversible by deleting the comment
lines. That keeps effort from returning to high despite the file count.
