opus.xhigh

52 tasks across eight groups plus two spec delta files, and the signals that pick the model are the
expensive ones: concurrency and lost-update handling against a store with no transaction, a cross-service
write path, and a decision matrix — four write points × their dispatch positions × the resulting entry
states — where every wrong answer is silent rather than loud. The slice is not additive-only in the easy
sense: it *reclassifies* an existing terminal-state ladder, contradicts one sentence in the load-bearing
store contract (`in-progress` with a null `runBaseline` is no longer hand-edit-only), and its central rule
is a refusal to act — halt before WRITE 2 and deliberately leave a stale entry — which an implementer's
instinct will reverse into "finish the settle so the run ends cleanly", producing an entry that reaches
`done` with a known-incomplete link record and a cleared baseline that makes the loss permanent. Three
more traps have the same shape: putting `store-write halt` below `halted` yields a report whose bucket
asserts `blocked` on an entry that is `in-progress`; folding the WRITE-0 partial into a new stale shape
widens a definition four other contracts key on, for a state that is provably inert; and re-dispatching a
failed WRITE 2 looks idempotent but duplicates the `notes` line. The correctness argument also runs
*through* five sibling contracts that must be consumed without being restated — Rule W and Rule R and the
journal from `0041_05`, the closed write-point table and the storage-independent change-prefix set from
`0041_02`, the preflight verdicts from `0041_03`, the read path from `0041_04` — while touching the eight-row
transition table, guards 1–4, the availability table, the dispositions, and never-yields-`done` by
reference only, and while keeping the `local-files` path byte-identical. Opus for the volume of interacting
invariants and the cross-slice reasoning; `xhigh` because the extra deliberation is what catches the
clauses whose omission produces a contract that reads correct, validates, and is false.

One more reason the effort stays where it is: the backend declares **two** capabilities negatively
(`atomic: false`, `dependencyTracking: false`), and the second one silently voids the referent of a whole
family of inherited rules — the topological ready set, the detection contract, edge reconciliation, the
`blocked`-predecessor satisfaction rule, and **both** starvation terminal states. Every citation therefore
has to be classified generic or dependency-scoped one at a time, and the failure mode is quiet: citing
"blocked-predecessor starvation will surface it" on a backlog with no edges promises a report that can
never be emitted, and the artifact still validates.
