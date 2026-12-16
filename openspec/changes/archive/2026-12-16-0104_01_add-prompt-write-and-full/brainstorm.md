## Decision

Add a thin composer: `commands/prompt-write-and-full.md` plus `skills/ptp-prompt-write-and-full/SKILL.md`, shaped like `skills/ptp-backlog-continue-and-deploy/SKILL.md:21`.

It runs the `ptp-prompt-write` flow unchanged, then the `ptp-full` flow on the id that flow resolved or allocated, with no confirmation stop between them.

It owns only its outer preconditions, one handoff gate and the combined report.

It runs unwrapped in the outer session, because prompt-write needs this conversation's held understanding (`skills/ptp-prompt-write/SKILL.md:102`) and both halves spawn their own level-1 runs.

It refuses up front, before any write, when the resolved target or its epic container already holds `brainstorm.md` or `proposal.md`.

That is exactly the presence check that makes `ptp-full` skip Phase 0 and leave `prompt.md` unread (`skills/ptp-full/SKILL.md:64`, `:101`), so continuing would silently ignore what was just written.

## Alternatives

- Write `prompt.md`, then stop before full with a warning — rejected: it leaves a half-done run and still needs a second command.
- Make `ptp-full` prefer a newer `prompt.md` — rejected: it changes `/ptp:full` for every caller and breaks the composer rule of citing flows unchanged.
- Redirect to a fresh epic when the target is planned — rejected: the user named that target, and a silent redirect hides it.
- Delete the existing `brainstorm.md` or `proposal.md` — rejected: it destroys reviewed work.
- Add a "may chain" exception to `/ptp:prompt-write` — rejected: its never-auto-invoke rule (`skills/ptp-prompt-write/SKILL.md:131`) must stay intact for that command.

## Assumptions

- Tokens split by owner: `parallel:`, `fast:` and `scout:` go to the full half only, parsed and stripped up front by `commands/full.md:8`'s rules; `model:` stays in the text for prompt-write's own parse (`skills/ptp-prompt-write/SKILL.md:88`) — `ptp-full` reads no `model:` token (`skills/ptp-full/SKILL.md:71`).
- `fast:` never reaches the prompt-write half, which is one short write run — `skills/ptp-run-at-model/SKILL.md:425` lets the composer strip it first.
- `--workspace` resolves once and both halves reuse that root — `skills/ptp-workspace/SKILL.md:138`.
- `codex.mode = required` with no `codex` refuses before prompt-write runs, so `ptp-full`'s no-work STOP (`skills/ptp-full/SKILL.md:42`) never fires after a write.
- The full half starts only when prompt-write's main run returned `completed` and `prompt.md` exists at the id its outer step 3 produced (`skills/ptp-prompt-write/SKILL.md:94`).
- The composer joins no family or token list in `ptp-run-at-model` or `ptp-config`; its halves already belong through their own commands (`skills/ptp-run-at-model/references/family-default-target.md:15`).
- `openspec/specs/` is empty in this worktree, so the capability `prompt-write-and-full` is new.
