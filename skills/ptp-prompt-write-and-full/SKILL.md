---
name: ptp-prompt-write-and-full
description: Own the combined write-then-full flow, running the full orchestration on the prompt just written, without stopping between them
---

# ptp-prompt-write-and-full — write the prompt, then run the full flow

## Purpose

This skill is the orchestration contract behind the single `/ptp:prompt-write-and-full` command. It chains two phases with a gate between them. **Phase A** runs the `ptp-prompt-write` flow **unchanged**. A **handoff gate** admits the second phase only when `prompt.md` was written. **Phase B** then runs the `ptp-full` flow on the change id Phase A resolved or allocated, with **no confirmation stop** in between.

It does **not** restate either underlying flow. Phase A **is** `skills/ptp-prompt-write/SKILL.md`. Phase B **is** `skills/ptp-full/SKILL.md`. This skill owns only the outer preconditions, the handoff gate, and the combined terminal report.

**Read `skills/ptp-prompt-write/SKILL.md` and `skills/ptp-full/SKILL.md` in full before running** — this skill's prose alone does not carry their steps.

## Inputs

| Input | Values | Goes to |
|-------|--------|---------|
| change id or selector | optional; as `commands/prompt-write.md` accepts it | Phase A |
| `model:<model>.<effort>`, `codex-model:<model>--<effort>` | optional | Phase A only; left in the text, never parsed here |
| `parallel:`, `fast:`, `scout:` | optional | Phase B only |
| `--workspace <path>` | optional | both phases |

## Outer preconditions (once, up front)

Run these in the **outer session, before any write and before any spawn**, in this order. Every refusal here writes nothing, cuts no branch, and spawns nothing.

1. **Workspace.** Strip `--workspace <path>` and resolve the workspace root **once** (`ptp-workspace`). Both phases reuse that root.
2. **Planning tokens.** Parse and strip `parallel:`, `fast:` and `scout:` exactly as `commands/full.md` does, running the `fast:on` preflight once. An invalid or repeated token **refuses**.
3. **Codex.** Resolve `codex.mode` per `ptp-codex-mode`. Under `required`, a failing `codex --version` **refuses** with the install-or-change-mode message.
4. **Planned-target check.** Resolve the remaining text through `ptp-change-selector`, with any `model:` or `codex-model:` token left out. This is read-only and never allocates. **Refuse** only when the text resolves to **exactly one** existing change and the predicate of `ptp-full`'s Phase 0 **Skip check** holds for it: Phase B would then skip brainstorming the new `prompt.md`. Name the file that was found (`brainstorm.md` or `proposal.md`), and suggest running the command with no argument for a fresh epic. No match, or several matches, passes: Phase A then allocates a fresh epic or STOPs on the ambiguous selector itself.

## Execution contract — outer session, unwrapped

This skill runs in the **outer session**, unwrapped: **no `ptp-run-at-model` main run of its own** wraps it. Phase B spawns its own level-1 runs and launches a workflow, which a wrapper could not do. This skill adds no nesting level.

## Phase A — the prompt-write flow, unchanged

Run `skills/ptp-prompt-write/SKILL.md` exactly as `/ptp:prompt-write` runs it, on the text left after preconditions 1 and 2. Its own STOPs (a bad `model:` token, nothing held, an ambiguous selector) still fire before its write, and its branch guard is the one that may cut a branch.

Keep the **change id its outer session resolved or allocated**. Never read the id back out of the main run's report text.

## Handoff gate

Phase B runs **only when** Phase A's main run returned `completed` **and** `openspec/changes/<id>/prompt.md` exists. In every other case — a Phase A STOP, a `refused` or `needs-human-action` result, an error, or a missing file — the full flow is **not reached**.

## Phase B — the full flow, immediately

Ask the user nothing. Run `skills/ptp-full/SKILL.md`, this skill's outer session playing the role `commands/full.md` plays for it. Pass:

- `big-change-id-or-request` = the Phase A change id;
- the resolved `fast`, `parallel` and `scout`;
- a given `scout:` token verbatim, for `ptp-full`'s Phase A re-append.

`ptp-full` keeps all of its own preconditions, gates and branch guard (a no-op after Phase A).

## Terminal report

Three parts, in this order:

1. **Phase A's relay** — the change id and resulting state, any failure, **minus** its suggested next command.
2. **Phase B** — `ptp-full`'s terminal report, **verbatim**. When it was not reached, say so and why.
3. The `ptp-learn` size line, **once**.

When `ptp-full` stops, the only next steps given are those its relayed report recommends, in its order: a plain `/ptp:full <id>` after a brainstorm stop would plan from an unconverged brainstorm.

## Hard rules

- **Refuse before the first write.** A bad planning token, a required but missing Codex, or an already planned or brainstormed target writes nothing.
- **Both flows run unchanged.** Never weaken, reorder, or skip one of their gates, and never edit `skills/ptp-prompt-write/SKILL.md` or `skills/ptp-full/SKILL.md` for this command. `/ptp:prompt-write` still never starts a downstream command.
- **Outer session, unwrapped.**
- **No confirmation stop between the phases.**
- **Phase B only on a written `prompt.md`.**
- **Never commit, push, archive, or deploy.**
