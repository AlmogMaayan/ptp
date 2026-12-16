## Invariants

**Only the resolved main agent writes; the reviewer never edits.** Under `roles.main = claude` the
main agent is Claude, so inline "fix in the running context" already satisfies this. Under
`roles.main = codex` the reviewer holding the loop's Claude context must edit **nothing** — code or
artifact — so the fix must be performed by the Codex main. This is the same rule
`agents/ptp-review.md` already states for reviews ("code only … never fix an unconfirmed finding");
this slice extends it to *who* performs a confirmed fix.

## Decisions

### A Bash `codex exec` shell-out, not a spawn

Every inline caller already runs its whole orchestration inside one `ptp-run-at-model` main run, so
its one Agent-nesting level is spent — a second `Agent`/`Workflow` spawn throws. The write-capable
Codex fix therefore uses the **Bash `codex exec` shell-out** `ptp-run-at-model` owns for its
`main = codex` direction: a shell-out is not a Claude Agent-tool nesting level (constraint 3), so it
never throws and consumes no nesting budget. The inline mode's non-throwing guarantee is preserved in
**both** directions — the reason `inline` is the fail-safe default is unchanged.

This slice introduces **no new call site of its own** and no new config key: it *reuses*
`ptp-run-at-model`'s existing write-capable `codex exec` (`-s workspace-write`) invocation, sourcing
model from `codex.model` and reasoning effort from `codex.reasoningEffort` (resolved by
`ptp-codex-mode`). `ptp-codex-mode`'s read-only reviewer rule is untouched — the read-only reviewer
and the write-capable main are distinct, and the fix pass is the Codex **main** writing, not the
reviewer.

## Two contexts, one rule

The rule is stated once as "the Codex main performs the fix; the Claude reviewer edits nothing," and
it holds regardless of which context drives the loop:

- **`agents/ptp-review.md`** (a Claude workflow agent inlining both phase loops): the driving context
  is Claude, so it delegates each confirmed fix — in **either** phase — to the Codex main via the
  write-capable `codex exec` shell-out, and edits nothing itself.
- **A standalone `-loop`/`-full` command** wrapped by `ptp-run-at-model`: under `main = codex` the
  wrapping main run is itself the write-capable Codex shell-out, so the Codex main performs the fix in
  that write-capable context. Either way, no Claude party edits.

Both phases route identically: `agents/ptp-review.md`'s Phase 2 (the Claude reviewer phase) still
delegates its fix to the Codex main — the reviewer never becomes the implementer just because it is
the phase that found the defect.

## Reporting: advisory, mirroring `dispatched` + codex

`fixTarget` is evaluated per fix pass unchanged (step (g1)). Under `inline` + `main = codex` the
shell-out takes `codex.model` / `codex.reasoningEffort`, so `fixTarget` is **advisory** — optionally
a soft prompt hint, and recorded **not fully honored**. The step (h) divergence line names the
evaluated model beside the configured `codex.model` (or `unknown` when `codex.model` is unset), which
is exactly the wording the existing `dispatched` + `main = codex` clause already prescribes. The two
fully-honored cases the step (h) reporting rule names (a matching-model `inline` fix at `main = claude`;
`dispatched` at `main = claude`) are unchanged; the `inline` + `main = codex` case joins `dispatched` + `main = codex`
as the advisory-not-fully-honored case. This keeps one reporting rule with two honored cases and one advisory case per direction,
rather than a third disposition.

## What does not change

- `roles.main = claude` behavior is **byte-identical**: inline = fix in-session, effort directive
  restated verbatim, model half unhonorable and surfaced by the same divergence line.
- The `dispatched` mode, `fixTarget` evaluation (g1), verification (step h), convergence (step f),
  terminal states, the review-convergence marker, `reviewTally`, and `MIN_SEVERITY` are untouched.
- The self-contained fix-prompt bytes handed to Codex (Codex has no Skill tool) are `0067_04`'s
  concern; this slice references `ptp-run-at-model`'s self-contained-`$WORK_PROMPT` requirement rather
  than specifying prompt content — it states *who* performs the fix and *by which mechanism*, not the
  prompt text.
