opus.xhigh

Judged from `tasks.md`, on implementation complexity rather than on planning complexity.

**Model — `opus`.** Seven tasks edit a single 1442-line prose contract that is the sole source of truth
for how a backlog write reaches a store with **no backup, no history and no compensating writes** — and
this change extends that store's reach to **live repository Issues and Pull Requests**, where a bad write
is externally visible and notifies real people. The work is not additive: task 4 **removes a ground** (the
title/body route's draft-only prefix check) and must therefore remove or re-derive every rule standing on
it, including four enumerated consequences that reach into the runner's terminal-state machinery. Task 3
splits an invariant whose two halves have different justifications while keeping the skip rule, the
backwards halt-propagation rule and the forwards fail-stop rule mutually **disjoint and exhaustive**.
Getting that wrong leaves a planned row with no outcome or two, which is invisible until a partial write
happens against a repository object.

**Effort — `xhigh`.** The constraints interact rather than compose. The compose read has to keep serving
three purposes at once while purpose 3's **consequence** changes from a refusal to a route selection,
without disturbing the placement argument that purpose rests on or the *not a third check* claim the
surrounding text argues at length. Four identifiers — `PVTI_`, `DI_`, `PVT_` and the new content node id —
must stay apart in a file that already argues at length about identity; conflating the item node id with
the content node id would route a mutation at the wrong object entirely. Retiring the per-carrier refusal
requires proving, in prose, that removing a **cause** removes no **bucket, terminal state or verdict** —
the exact kind of claim a careless deletion falsifies. **Data integrity counts toward `xhigh` by the
rubric**, and this slice is data integrity with an added irreversible external side effect.

**The round-down trigger does not fire.** `tasks.md` deliberately leaves design judgment open rather than
naming every concrete edit: tasks 1, 3, 4 and 5 say *rewrite so that …* and *state that …*, leaving the
implementer to find placements that do not contradict the adjacent derivations in a long argumentative
document — in particular where the reversal record goes so that a later reader cannot mistake it for an
oversight. The residual risk is **design-shaped, not executional**, which is the case the trigger
excludes.

**Calibration against siblings.** `0047_07_backlog-gh-write-path` — which first grounded this same
contract on the `gh` transport, authored the joint dispatch, and reversed four reachability derivations —
is `opus.xhigh`, and it also rewired four command files and a README. This slice is narrower in surface
(one skill, no commands, no README) but **wider in blast radius**: `0047_07` kept every write inside the
board, while this one deliberately lets a write out of it. Where the judgement straddles `high` and
`xhigh`, the rubric directs rounding **up**, and the externally-visible write is what decides it.
