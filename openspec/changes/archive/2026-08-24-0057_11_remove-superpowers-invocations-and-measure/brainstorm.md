# Brainstorm — 0057_11 remove Superpowers invocations and measure B2

Autonomous mode (no clarifying questions; assumptions recorded here). Decision capsule only —
current state, no history.

## Question

How does PTP stop invoking Superpowers without breaking readers of already-written records, and how
is epic B2 measured honestly when B1 is compacting the same files?

## Decisions

**D1 — Mechanical rewiring, one skill per capability.** Each of the 37 `superpowers:<x>` sites in
18 files becomes `ptp-<x>`, using the seven replacements from 0057_08/09/10. No behavior is
redesigned here; the replacement skills already carry the behavior.

**D2 — Reviewer identity becomes `ptp`, readers stay tolerant.** New stage records and review
results write `"ptp"` where they wrote `"superpowers"`. Every reader — `/ptp:status`, the code-marker
skip predicate, the `-full` orchestrators — accepts the legacy literal as the same main-agent
identity. Legacy tolerance is defined once, in the `superpowers-migration` capability, and referenced
rather than restated.

**D3 — Result fields become role-named in pairs.** `superpowersFixes`/`codexFixes` become
`mainFixes`/`reviewerFixes`, and the result additionally carries `mainAgent`/`reviewerAgent` so the
agent identity that the old agent-named fields carried is not lost. Renaming only one half would
leave a role/agent mixture that is worse than either convention. Old workflow results are read by
mapping `superpowersFixes → mainFixes` and `codexFixes → reviewerFixes`, which is exact at the
default `roles.main=claude` and is the only pairing an old result could have had.

**D4 — Spec deltas: one vocabulary owner plus four targeted modifications.** Eight capabilities name
Superpowers; five of them are already being modified by concurrently planned B1 slices. So the
rename is owned once by `superpowers-migration` (0057_07's capability, which no other slice touches),
and only the four requirements that *write or compare a literal* are modified: `review-loop`'s marker
requirement and its six-condition skip predicate, `review-severity`'s workflow-result requirement,
and `status`'s tolerant-read requirement. None of those four is modified by any sibling. Prose that
merely narrates "the Superpowers phase" is covered by the vocabulary requirement and is corrected in
the affected files, not re-litigated per capability.

**D5 — Measurement uses 0057_01's tool, extended, not a new script.** A `compare` subcommand is added
to `scripts/ptp-token-baseline.js`, so the counting rule keeps exactly one owner. B2 reports three
labelled figures: (i) this slice's own pre/post rewiring delta, (ii) a scope-list attribution against
the frozen 0057_01 record in which any file B1 also changed is classified `shared` and excluded from
the headline, and (iii) the Superpowers skill bodies PTP no longer loads, counted from the installed
plugin cache or recorded `unavailable` — never zero. B1's artifact savings are structurally
unavailable to B2's headline.

**D6 — No third test harness.** 0057_09 and 0057_10 each already ship one skill-checking script. The
independence gate here is a single `grep` command, owned by the `superpowers-migration` capability and
run from `tasks.md`; it adds no script and can be folded into whichever harness survives the 09/10
dedupe.

**D7 — History is not rewritten.** Archived changes, `CHANGELOG.md`, and the README changelog rows keep
their historical Superpowers wording. Only active runtime surfaces are rewired.

**D8 — The composed-with wording stays true.** `README.md` and `.claude-plugin/plugin.json` say PTP
composes OpenSpec and Codex; Superpowers is named only in the migration note that says conflict-free
operation requires it absent or disabled.

## Assumptions

- 0057_01, 0057_07, 0057_08, 0057_09 and 0057_10 are applied before this slice; a preflight task
  aborts if any of the seven replacement skills or the baseline script is missing.
- The B1 slices may or may not have landed when this slice runs; the measurement is correct either
  way because shared files are excluded from the headline rather than split by guess.
- Uninstalling Superpowers from the operator's machine is not a task an agent can perform or observe,
  so the install-free confirmation is recorded as a non-checkbox success criterion; the automatable
  parts (static invocation gate, an end-to-end PTP run using only PTP-owned skills) stay checkboxes.
