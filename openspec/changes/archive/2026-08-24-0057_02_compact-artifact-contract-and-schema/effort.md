sonnet.medium

Purely additive: three new surfaces (`skills/ptp-artifact-contract/SKILL.md`, `schemas/ptp-compact/`
with four templates, `scripts/ptp-compact-lint.js`) plus two new spec capabilities. No existing
command, skill, agent, workflow, or spec capability is edited, `openspec/config.yaml` is untouched, and
the linter is invoked by nothing — so every runtime surface stays dormant and a mistake cannot reach a
live code path. 23 checkboxes across five groups.

MODEL — sonnet. No opus trigger fires. Blast radius is additive-only: the three new files are reachable
only by later slices that this change does not write, so nothing cross-cutting is disturbed. There is
no runtime state machine, no concurrency, no security or data-integrity surface, and no migration — the
one migration-flavoured rule (legacy changes stay interpretable) is discharged by a version gate that
`design.md` §5 already specifies in full, not by transforming any existing file. The two genuinely
subtle decisions — that the normative owner cannot live under the gitignored `openspec/`, and that the
one-line `effort.md` rule is reconciled with the live `effort-rubric` contract by version gating rather
than by amending it — were settled during planning with the deciding reasons written out in
`design.md` §1 and §5. Haiku is too low: `scripts/ptp-compact-lint.js` is roughly 500 lines of new
parsing code with nine checks, a fixed emission order, and a two-value exit-code contract.

EFFORT — medium, after a one-step round-down. The anchor row is `sonnet · high`: the linter's logic is
fiddly rather than deep — fenced-code and HTML-comment stripping before word counting, a checkbox's
continuation lines folded into its word total, CRLF normalization so the anchored regexes behave
identically, and a stable ordering that task 3.7 proves by diffing two runs. The round-down trigger
then fires: every task names the file to create, the concrete content, and an automated assertion, and
`design.md` §2, §4, §6, and §7 carry the ownership table, the banned-history vocabulary, the template
shapes, the nine-code table with severities, the coverage tokenizer's stopword set, the
duplicate-ownership heading pairs, and the manual-phrase list **verbatim**, so the implementer
transcribes decisions rather than making them. That is one step (`high`→`medium`), and `sonnet · high`
is not one of the two rows with the round-down already built in, so this is not double-counting.

The trigger's executional-risk carve-out does not block the round-down. The residual risk here is a
wrong regex or a missed check in a reporting-only script that no command calls; there is no invariant
whose violation propagates, and tasks 3.3–3.8 catch each failure mode mechanically against fixtures
that the tasks themselves construct. Verification is fully automatable — `npx -y openspec schema
validate ptp-compact`, `npx -y openspec validate <id> --strict`, `diff -r`, `git status --porcelain`,
`git check-attr`, `rg`, and JSON assertions over the linter's own output — so no task depends on an
unobservable outcome.
