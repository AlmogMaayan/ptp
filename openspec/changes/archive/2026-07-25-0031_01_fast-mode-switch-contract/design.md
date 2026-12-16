# Design — 0031_01_fast-mode-switch-contract

## 1. The one thing the platform will not let us do

`skills/ptp-run-at-model/SKILL.md` step 5 runs **one foreground main run**; in its default `main=claude`
branch — the only branch fast mode could ever apply to — that is **one Agent-tool subagent** with `model` =
the resolved model. (Its `main=codex` branch is a `codex exec` shell-out, which is why `main=codex` is one of
the two documented no-ops in §6.) The Agent tool accepts `description`, `prompt`, `subagent_type`, `model`, `isolation`, and
`run_in_background` — there is **no** fast-mode parameter. The workflow `agent()` API (used by slice
`0031_02`) accepts `agentType`, `model`, `phase`, `label`, `schema` — also none. Subagent frontmatter
supports `name`, `description`, `tools`, `model` — also none.

Fast mode is a **session** property: `/fast` (interactive Tab-toggle), `"fastMode": true` in a settings
file, or `claude -p --settings '{"fastMode": true}'`. It cannot be toggled from a tool call: the toggle is
interactive-only, and a settings write is read at session start.

So the design question is *not* "where do we pass the flag" — there is no flag. It is **"what is the most
useful honest behavior for a switch whose enforcement lives outside ptp's reach?"** The answer this slice
adopts, in three parts:

1. **Parse it rigorously** — so the user's intent is recognized, and a typo is never silently swallowed.
2. **Verify what is machine-readable, advise on the rest** — so the user learns, at the moment it matters,
   whether the run will actually be fast and exactly how to make it so.
3. **Record it in the spawn prompt** — so the agent's own report can state the requested mode, and so slice
   `0031_02` has an established shape to mirror in the workflow prompts.

It deliberately does **not** attempt part 4 ("make it true"), because every mechanism for that either
mutates user-global configuration with billing consequences or has no effect on the running session.

## 2. Component interactions

```
user argument text
        │
        ▼
[ calling command — OUTER SESSION ]
   1. parse-and-strip  model:<model>.<effort>   (existing, unchanged)
   2. parse-and-strip  fast:on|fast:off         (NEW — this slice)
        │  invalid either token ──► REFUSE + STOP (no branch cut, no spawn)
        ▼
   3. command's own argument grammar (change-id / selector / free-text)
   4. ptp-branch-guard (write-capable commands only)
        ▼
[ ptp-run-at-model ]
   3'. resolve target  ──►  4'. ptp-agent-roles { main, reviewer }
        ▼
   NEW: fast-mode preflight + announcement  (only when fast == on)
        first match wins, in this precedence order:
        ├─ 1. main == codex          → no-op note (Codex has no fast mode)      [short-circuits]
        ├─ 2. resolved model ≠ opus  → no-op note (Opus-only feature)           [short-circuits]
        ├─ 3. verified-on            → "enabled at <path>; the spawned opus agent inherits it"
        └─ 4. not verifiable/off/…   → non-blocking advisory + exact remediation
        ▼
   5'. spawn ONE foreground subagent
        prompt = effort directive + work description + branch-guard note
                 + NEW one-line fast-mode note (only when fast == on)
        ▼
   6'. relay terminal result (unchanged three states)
```

Nothing in steps 1–6 of the existing contract is reordered. The preflight is inserted **after** target
resolution and role resolution (it needs both to decide the two no-op cases) and **before** the spawn (its
announcement must reach the user before the run starts, when acting on it is still cheap).

## 3. Why the parse lives in the caller's outer session

Identical to the `model:` token's rationale, and worth restating in the skill because it is the part
implementers get wrong: the token is embedded in *free text that the command then interprets*. If it were
stripped after the command's own grammar, a leftover `fast:on` could

- be folded into a derived change description (`0031_01_add-thing-fast-on`),
- be misread as a selector fragment, or
- leak into a derived branch name.

And an **invalid** token must abort before the branch guard, because the guard can *cut a branch* — an
irreversible-ish side effect that must not happen for an invocation that is about to refuse.

`fast:` and `model:` are independent parses over the same text. Order between the two does not matter
functionally (each detects its own prefix), but both must complete before the command's own grammar, and an
invalid candidate of *either* kind refuses. That is stated explicitly so an implementer does not "optimize"
by short-circuiting after the first token is found.

## 4. Why boolean, not tri-state or effort-shaped

`model:` needs `<model>.<effort>` because it selects among 16 combinations. Fast mode is a single session
boolean, so the token is `fast:on` / `fast:off` — no dotted body, no enum table. `fast:off` is accepted even
though it equals the default, because (a) it lets a user be explicit in a saved/pasted command line, and
(b) an accepted-and-stripped `fast:off` is strictly better than a refusal for a token whose meaning is
unambiguous.

Rejected spellings and why: `--fast` (ptp tokens are `key:value`, matching `model:`, `epic:`, `story:`);
`fast` bare (indistinguishable from the English word inside a free-text request); `fast:true` (the value
enum is `on|off` to read naturally next to "switch"; `fast:true` therefore refuses as
recognized-but-invalid rather than being silently accepted as a synonym).

## 5. The preflight, precisely

Read-only, best-effort, cheap. Signals, in the order Claude Code itself resolves them:

| Signal | Source | Effect on the verdict |
|--------|--------|-----------------------|
| `CLAUDE_CODE_DISABLE_FAST_MODE` | environment | trimmed + case-insensitive value that is non-empty and neither `0` nor `false` → fast mode unavailable → advisory; overrides every settings layer |
| `fastMode` | the four layered settings files below | resolves `true` → candidate for verified-on (name the winning layer) |
| `fastModePerSessionOptIn` | the same layered read | resolves `true` ⇒ a fresh session starts with fast mode **off** regardless of `fastMode` → not verified → advisory |

**Layering is specified, not left to the implementer.** Both keys are resolved by the same forgiving layered
read ptp already uses for its own config (`ptp-review-loop`'s `review.maxIterations` reader is the in-repo
model): evaluate the layers **in order**, a later layer's explicitly present value overriding an earlier one,
and ignore any layer that is missing, unreadable, unparseable, or carries a non-boolean value:

1. `~/.claude/settings.json`
2. `~/.claude/settings.local.json`
3. `<repo>/.claude/settings.json`
4. `<repo>/.claude/settings.local.json`

Consequences worth stating because two implementers would otherwise disagree: an explicit
`"fastMode": false` in layer 3 or 4 **beats** a `true` in layer 1 or 2; a key absent everywhere resolves as
not-set (advisory); a malformed layer is skipped rather than fatal, with the surviving layers still resolving;
and the verified-on announcement names the **highest-precedence layer that supplied the winning value**, not
merely "a file".

Three properties are load-bearing:

- **Read-only.** The preflight never writes any settings file. Writing `fastMode` would persist a
  per-invocation request, change user-global behavior, and cost credits — see proposal alternative 3.
- **Best-effort.** Missing files, unreadable files, and malformed JSON are **ignored layers**, never fatal and
  never decisive on their own — the advisory path is taken only when the *combined* resolution fails to verify
  fast mode. (Stating it as "a missing file → advisory" would be wrong: most sessions have no project settings
  file at all, so that reading would make verified-on unreachable.) This matches ptp's existing "never fail to
  start over a config typo" posture for its own config.
- **Non-authoritative wording.** A verified-on announcement reports *what configuration says*, not a
  guarantee about the live session — because an interactive toggle, a model switch, or a fast-mode rate-limit
  cooldown can all diverge from the files.

**The advisory's remediation is outcome-specific, not a fixed trio.** The point of the advisory is that the
user does not have to look the remedy up — which fails if it prints a remedy that cannot work. The three
enablement mechanisms are not interchangeable against the three blocking conditions. And because one
configuration can trip several conditions at once (`fastMode: false` *and* `fastModePerSessionOptIn: true` is
ordinary), the sub-reasons are **first-match in this order** — the same "exactly one outcome, stated
precedence" discipline §6 applies to the four top-level outcomes:

| # | Why it did not verify | Remediation the advisory names |
|---|-----------------------|--------------------------------|
| 1 | Disabled by `CLAUDE_CODE_DISABLE_FAST_MODE` | Unset the variable (or set it to `0`) and start a new session — **not** `/fast` and **not** a settings edit, both of which the variable overrides |
| 2 | Gated by `fastModePerSessionOptIn` | `/fast` in this session (that gate is exactly a per-session opt-in) — and a note that a settings-file `fastMode: true` alone will not take effect until the gate is cleared or set to `false` |
| 3 | Not configured / resolved `false` | `/fast` in this session, `"fastMode": true` in the user settings file, or `claude -p --settings '{"fastMode": true}'` for a headless run |

Whichever row fires, the advisory also carries one clause that fast mode is **billed at a higher rate from
usage credits** — a remediation that tells a user how to turn on a paid speed-up must say it is paid.

## 6. The two documented no-ops (and why they take precedence)

The four announced outcomes are **not** mutually exclusive: a `sonnet.medium` command can sit in a session
whose settings file says `"fastMode": true` (no-op **and** verified-on), and a `main=codex` invocation can be
unverifiable (no-op **and** advisory). Since exactly one outcome must be announced, the no-ops are checked
**first** — `main=codex`, then non-opus target — and short-circuit the settings read. Getting this backwards
is the failure mode worth naming: it would print a `/fast` remediation, or a "your opus agent inherits fast
mode" claim, for a run that fast mode can never apply to. The two no-ops are therefore ordered ahead of the
verified/advisory pair everywhere the outcomes are listed (`§2`, the skill section, and the spec delta).

- **Non-opus resolved target.** Fast mode exists only on Opus 5 / Opus 4.8. A `sonnet.medium` command (the
  archive/master/deploy family) or an explicit `model:sonnet.high` override with `fast:on` gets a one-line
  note that the switch does not apply to the resolved model. Not an error: the combination is legal and the
  user's intent is harmless.
- **`main=codex`.** When `ptp-agent-roles` resolves `main=codex`, the main run is a `codex exec` shell-out
  whose model and reasoning effort come from `codex.model` / `codex.reasoningEffort`; Codex has no fast mode.
  One-line note, no error. This mirrors exactly how the `model:` section documents its own `main=codex`
  no-op — "documented, not silently ignored."

## 7. Prompt paper trail

When fast is ON, the resolved model is `opus`, **and** `main=claude`, the Claude subagent prompt gains one line
next to the effort directive, e.g. *"Fast mode was requested for this run (`fast:on`); it is a session-level Claude Code
setting, not something this run controls — state the requested mode in your report if relevant."*

This is a **soft, informational** line — the same honest framing the skill already uses for the effort
directive ("a soft hint … not a hard setting"). Its practical value is threefold: the agent's report can
mention the requested posture; a transcript reader can see why a run was expected to be fast; and slice
`0031_02` has a shape to mirror when it adds the equivalent line to the workflow's apply/review prompts.

## 8. Generic caller obligation vs. per-command opt-in

The `model:` token was rolled out as a **narrow opt-in** — four commands, each of which documents its own
parse step, added over three separate changes. Repeating that pattern for `fast:` would mean editing ~40
command files to reach the "any ptp command" behavior the request asks for.

Instead the skill states the obligation once: *every command that references `ptp-run-at-model` recognizes
the `fast:` switch on its free-text/selector argument text and MUST parse-and-strip it in the outer session
per this section.* Since every such command already references the skill, the contract propagates without
touching a single command file, and there is no enumeration to keep in sync as commands are added. The
existing `model:` section's narrower list is left exactly as-is — this slice does not retroactively
generalize that token.

The trade-off, recorded honestly: a *generic* obligation is weaker documentation-wise than a per-command
step (a reader of one command file will not see the switch mentioned there). It is the right trade for a
boolean with a single uniform meaning, and per-command mentions can be added later without changing this
contract.

## 9. Verification strategy

This repository is Markdown + JSON with no test suite (mirroring `0028_01` / `0030_01` / `0030_02`), so
verification is:

1. `npx -y openspec validate 0031_01_fast-mode-switch-contract --strict`.
2. A consistency read-through against the proposal's Success criteria: exactly one place defines the
   grammar; no other file restates it; the hard rules include the never-enables/never-writes rule; both
   manifests read `0.2.3`; the README row is tagged `(0031_01)`; no `full`-family file was touched
   (`git status` / `git diff --name-only` confirms the file set).

## 10. Rollback

Delete the new section, hard rule, and prompt line from `skills/ptp-run-at-model/SKILL.md`, revert the
README section/row, and revert both version manifests. No state, no config key, and no user data is created
by this slice, so rollback is a pure revert with no migration.
