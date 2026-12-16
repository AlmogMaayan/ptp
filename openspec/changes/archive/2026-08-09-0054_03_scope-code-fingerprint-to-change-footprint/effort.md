opus.high

The work is prose-only — one skill section, two spec capabilities, two consumer skills — but it
rewrites the algorithm behind a **safety gate**: the fingerprint that decides whether a mandatory code
review may be skipped before an archive. The MODEL dial is opus on two independent triggers: the change
is data-integrity-sensitive (an under-scoped digest silently authorizes skipping a review over content
nobody reviewed, and the failure is invisible), and it is cross-cutting, touching two spec capabilities
plus three prose sources that must all state the *identical* algorithm or writer and reader stop
agreeing on a hash.

The EFFORT dial stays high rather than rounding down. `tasks.md` and `design.md` between them leave no
design judgment open — the six inputs, the canonical serializations, the `--no-renames` / `:(literal)`
rules and the read-time steps are fully specified — so the round-down trigger's *first* clause is
satisfied. But the rubric's explicit carve-out applies: the trigger "does not fire when the risk is
executional rather than design." Every remaining risk here is executional — an invariant transcribed
subtly wrong (a digest defined over the recorded list in one file and re-enumerated in another, a
sorting or joining rule that differs by one character between the skill and the capability, a
marker-directory exclusion dropped from the capture step) produces a fingerprint that either never
matches or, far worse, matches when it should not. That is exactly the "correctly-decided edit gotten
subtly wrong" case the carve-out names, so effort is not lowered.

Not `xhigh`: there is no code, no concurrency, and no migration; the algorithm is written out in full
in `design.md`, and every task carries a `git grep` assertion plus a final `openspec validate --strict`
gate, so a wrong transcription is mechanically detectable rather than needing deliberation to catch.
