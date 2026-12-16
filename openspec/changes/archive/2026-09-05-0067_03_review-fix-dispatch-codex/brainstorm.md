## Decision

Make the review-loop **fix** pass role-aware under `roles.main = codex`. Today `fixDispatch = inline`
(the default every `-loop`/`-full` caller passes) means "fix in the running context"
(`skills/ptp-review-loop/SKILL.md` § Fix dispatch, step (g2), the step (h) divergence rule, Hard
rules). Under `roles.main = codex` the reviewer holding the loop context is Claude, and a Claude
reviewer must never edit code or artifacts — so the confirmed-finding fix SHALL be performed by the
**Codex main** via a **write-capable `codex exec` shell-out** (a Bash shell-out — not a second
Agent-nesting level, so it never throws, per `ptp-run-at-model` § *The `main=codex` direction*
constraint 3 and the *Nesting caveat*). Its model/effort come from `codex.model` /
`codex.reasoningEffort`; `fixTarget` is **advisory** there (evaluated, optionally a prompt hint, and
reported **not fully honored**), exactly consistent with the existing `dispatched` + `roles.main =
codex` clause the same section already carries. `agents/ptp-review.md` (the workflow review agent that
inlines its two phase loops) routes **both** phases' fix passes the same way. The `roles.main =
claude` direction stays **byte-identical** (inline = fix in-session).

## Alternatives

- Let the Claude reviewer perform the fix in-session under `main = codex` — rejected: it breaks the
  role invariant (`agents/ptp-review.md:39-42` — the reviewer edits nothing; only the main
  implementer writes) and would have Claude, not the resolved main agent, author code.
- Dispatch the fix via `ptp-run-at-model` (`fixDispatch = dispatched`) under `main = codex` —
  rejected: an inline caller has already spent its one Agent-nesting level, so a second
  `ptp-run-at-model` spawn throws; the Bash `codex exec` shell-out sidesteps the nesting budget
  entirely (`ptp-run-at-model` constraint 3), which is why it is the mechanism the inline mode reuses.
- Add a new write-capable `codex exec` call site owned by this slice — rejected: the write-capable
  `codex exec` mechanism is already owned by `ptp-run-at-model`'s `main = codex` direction; this slice
  **reuses** it by reference (no new config key, no new owner), keeping `ptp-codex-mode`'s read-only
  reviewer rule untouched.

## Assumptions

- The `dispatched` + `roles.main = codex` advisory clause already in `skills/ptp-review-loop/SKILL.md`
  (§ Fix dispatch, step (h)) is the precedent for `inline` + codex reporting — same advisory posture,
  same divergence line naming the evaluated model beside `codex.model` (or `unknown`). Basis:
  `skills/ptp-review-loop/SKILL.md:201-209,665-679`.
- `0067_02` (dispatch keyed on `(kind, reviewer)`; `reviewer` names the dispatch, not the phase) is
  already the current contract; this slice builds on it and re-edits neither its § Inputs row nor its
  step (b) header. Basis: task inputs; `0067_02_review-loop-phase-naming/specs/review-loop/spec.md`.
- The self-contained fix-prompt delivery to Codex (Codex has no Skill tool) is `0067_04`'s concern;
  this slice references `ptp-run-at-model`'s self-contained-`$WORK_PROMPT` rule rather than specifying
  prompt bytes. Basis: task inputs; `ptp-run-at-model` § *The `main=codex` direction*.
