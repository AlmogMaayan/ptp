# Analysis — `ptp-run-at-model` spawn fails with "Agent type 'ptp:ptp-run-at-model' not found"

> Date: 2026-09-27 — read-only diagnostic, not a change.

## Subject

Verbatim from the user:

> in projects using ptp i get this error:
>  ptp:ptp-run-at-model(Archive change 0387_01)
> Initializing…
> Error: Agent type 'ptp:ptp-run-at-model' not found. Available agents: claude, claude-code-guide, Explore, general-purpose, Plan, ptp:ptp-apply, ptp:ptp-brainstorm-scout, ptp:ptp-review, statusline-setup

Classification: **Bug / failure** (routed through `ptp-systematic-debugging`).

## Summary / TL;DR

`ptp-run-at-model` step 5 (`main == claude`) tells the caller to "Spawn ONE foreground subagent via the Agent tool with `model` = the resolved model". It never says which `subagent_type` to pass. The capability spec has the same gap. With the value left open, the calling model filled it with the skill's own namespaced name, `ptp:ptp-run-at-model`. That name looks exactly like a real ptp agent type (`ptp:ptp-apply`), but it is a skill, not an agent, so the harness rejects the spawn before any work starts. Every other ptp spawn site names its agent type explicitly; this one does not. Confidence: **High**. The failure was reproduced byte-for-byte.

## What was observed

- The Agent-tool UI header `ptp:ptp-run-at-model(Archive change 0387_01)` has the harness's `<subagent_type>(<description>)` shape. So the caller issued an Agent-tool call with `subagent_type = "ptp:ptp-run-at-model"` and `description = "Archive change 0387_01"`.
- The harness answered `Agent type 'ptp:ptp-run-at-model' not found` and listed the nine types that exist. Three of them are ptp's own: `ptp:ptp-apply`, `ptp:ptp-brainstorm-scout`, `ptp:ptp-review`.
- The trigger was `/ptp:archive` step 6 (or its twin in `ptp-archive-and-deploy` / `ptp-archive-and-merge-to-master` Phase A), which calls `ptp-run-at-model` at `sonnet.medium`.
- **Reproduction (deterministic).** In the analysis session, an Agent-tool call with `subagent_type: "ptp:ptp-run-at-model"` and `description: "Archive change 0387_01"` returned exactly `Agent type 'ptp:ptp-run-at-model' not found. Available agents: claude, claude-code-guide, Explore, general-purpose, Plan, ptp:ptp-apply, ptp:ptp-brainstorm-scout, ptp:ptp-review, statusline-setup`. That matches the report character for character, including the agent list.

## Investigation

**Failing boundary: the step-5 spawn instruction → the Agent-tool call.** The upstream archive steps (id resolution, branch guard, gate inspection, confirmations) never reached the archive work. The spawn itself was rejected at `Initializing…`, before any archive command ran. Nothing inside the subagent's work is involved.

1. **The spawn instruction names a model but no agent type.**
   - `skills/ptp-run-at-model/SKILL.md:187-188`: "**Spawn ONE foreground subagent** via the Agent tool with `model` = the resolved model." Sub-bullets (a)-(i) at `:189-255` list only prompt contents: effort directive, work instruction, branch-guard note, relay, batching, openspec snapshot, workspace root, skill-set directive, scout map. None names a `subagent_type`.
   - Grepping `subagent_type` across `commands/`, `skills/`, `agents/`, `workflows/` (outside `openspec/`) finds only two hits. Neither is in step 5: `skills/ptp-run-at-model/references/scout-prestep.md:22` and `skills/openspec-archive-change/SKILL.md:66`.
   - The installed consumer copy has the same text: `~/.claude/plugins/cache/ptp/ptp/0.22.0/skills/ptp-run-at-model/SKILL.md:187` also contains "Spawn ONE foreground", and `subagent_type` again appears only in its `scout-prestep.md:22`. So the gap ships in 0.22.0.
   - The capability spec has the same gap. `openspec/specs/run-at-model/spec.md:31-35` ("Run work in a single foreground subagent via the Agent tool") requires `model` to be set and says nothing about the agent type.
   - It has been underspecified since the spawn was introduced. `git log -S "Spawn ONE foreground"` shows only `94aa4e3` ("add ptp-run-at-model subagent wrapper … bump to 0.1.13 (#8)").

2. **Every other ptp spawn site does name its agent type, so this site is the outlier.**
   - `workflows/ptp-full-apply.js:287` uses `agentType: 'ptp:ptp-apply'`; `:309` and `:341` use `agentType: 'ptp:ptp-review'`.
   - `workflows/ptp-branch-prep.js:91` uses `agentType: 'general-purpose'`.
   - `skills/ptp-run-at-model/references/scout-prestep.md:22` says "Run a foreground spawn of `subagent_type: ptp:ptp-brainstorm-scout`".

3. **`ptp:ptp-run-at-model` is a skill name that looks exactly like a ptp agent name.**
   - Real agents are declared in `agents/ptp-apply.md:2` (`name: ptp-apply`), `agents/ptp-review.md:2` (`name: ptp-review`), and `agents/ptp-brainstorm-scout.md:2` (`name: ptp-brainstorm-scout`). The harness exposes them as `ptp:ptp-apply` and so on. There is no `agents/ptp-run-at-model.md`; `agents/` holds exactly those three files.
   - The skill is declared in `skills/ptp-run-at-model/SKILL.md:2` (`name: ptp-run-at-model`), and the harness exposes it as `ptp:ptp-run-at-model`. That is the same `ptp:ptp-<name>` shape as the agents.
   - So a model that has just loaded the `ptp:ptp-run-at-model` skill and is told to "spawn a subagent" with no type given has one obvious candidate, the name it is holding. That name is invalid.

4. **ptp prose reinforces the reading "the `ptp-run-at-model` subagent".** Several files use the skill name as if it named a kind of agent: `skills/ptp-deploy/SKILL.md:139, 176, 183, 206, 301` ("a `ptp-run-at-model` subagent") and `skills/ptp-backlog-continue/SKILL.md:41` ("inside one `ptp-run-at-model` subagent"). The archive call sites point the same way. `commands/archive.md:82-84` reads "Invoke the **`ptp-run-at-model`** skill … it spawns one foreground `sonnet` subagent". `skills/ptp-archive-and-deploy/SKILL.md:125-126` reads "**Archive subagent:** invoke `ptp-run-at-model` at `sonnet.medium` … one foreground `sonnet` subagent". Neither names an agent type, which is correct for them: they defer to `ptp-run-at-model`, which is the file with the gap.

5. **Omitting the type would have worked; the model filled it in wrongly.** The Agent tool uses `general-purpose` when `subagent_type` is omitted, and that type exists in the consumer's list. The failure therefore needs the model to actively supply a value, and nothing in ptp tells it which one. This is a guidance gap that shows up as model-dependent, intermittent behavior. It is not a deterministic code bug in ptp.

6. **Not specific to archive.** The step-5 text is shared by every caller of `ptp-run-at-model` (`skills/ptp-run-at-model/SKILL.md:33-38`, and the spawn-site audit at `:129-133`): `plan`, `analyze`, `brainstorm*`, `review*`, `master`, `deploy*`, `apply`, `prompt*`. Any of them can hit the same error. Archive is simply where it surfaced, probably because archive runs often and the `sonnet.medium` caller follows short directions closely.

**Out of scope / not examined:** the consumer project's session transcript (not available here); which model or harness version the consumer was running; the `main=codex` branch (`skills/ptp-run-at-model/SKILL.md:259-265`), which uses no Agent tool and cannot hit this error; `workflows/ptp-full-apply.js`, which names its types and does not use this skill (`:56`).

## Findings / Root cause

**Root cause (High confidence):** `skills/ptp-run-at-model/SKILL.md:187-188` defines the `main=claude` spawn only as "via the Agent tool with `model` = the resolved model" and never fixes the Agent tool's `subagent_type`. Its spec, `openspec/specs/run-at-model/spec.md:31-35`, has the same gap. The skill's own harness name `ptp:ptp-run-at-model` has the same `ptp:ptp-<name>` shape as ptp's real agent types (`agents/*.md:2`). ptp prose also calls the spawn "a `ptp-run-at-model` subagent" (`skills/ptp-deploy/SKILL.md:139` and elsewhere). Together these lead the calling model to pass `subagent_type: "ptp:ptp-run-at-model"`. That type does not exist, so the harness rejects the spawn before any work begins.

**Contributing factors:**
- The skill name and agent names share one namespace shape (`ptp:ptp-*`).
- ptp prose phrases the spawn as "the `ptp-run-at-model` subagent".
- Step 5 is the only ptp spawn site without an explicit type (`scout-prestep.md:22`, `ptp-full-apply.js:287/309/341`, and `ptp-branch-prep.js:91` all have one).

## Confidence & open questions

**Confidence: High** for the mechanism. The error was reproduced byte-for-byte, the missing instruction is checked in both the repo and the installed 0.22.0 cache, and every contrasting spawn site was read. **Medium** for why this particular model picked this particular value: that is an inference about model behavior, supported by the name collision and the prose, and not confirmed from the consumer's transcript.

Open questions:
- How often does this happen, and does it depend on the model? The trigger ran at `sonnet.medium`. Whether `opus` callers hit it too is unknown.
- Should the pinned type be `general-purpose`? It is present in the consumer's list, has all tools including `Skill`, and ptp already relies on it (`workflows/ptp-branch-prep.js:91`). The alternatives are a dedicated ptp agent or `claude`. `claude` is a catch-all listed here, but ptp does not rely on it anywhere and it may not exist in every harness.
- Could the host harness be missing `general-purpose`? It is present in the reported list, so this is not a concern for this user.

## Implications / options

Every `ptp-run-at-model` caller can intermittently fail at spawn with no work done. The failure is clean (no partial writes, and archive gates had not run inside the subagent yet), but it blocks the command. Possible fixes, not implemented here:

1. **Name the agent type at the spawn site (smallest fix at the boundary).** Amend `skills/ptp-run-at-model/SKILL.md` step 5 (and its spec requirement at `openspec/specs/run-at-model/spec.md:31`) to say: spawn with `subagent_type: general-purpose` and `model` = the resolved model. Add an explicit prohibition: never pass `ptp:ptp-run-at-model` or any other skill name as `subagent_type`, because `ptp-run-at-model` is a skill, not an agent. This matches the convention in `scout-prestep.md:22` and `ptp-branch-prep.js:91`.
2. **Clean up the misleading prose.** Reword "a `ptp-run-at-model` subagent" at `skills/ptp-deploy/SKILL.md:139, 176, 183, 206, 301` and `skills/ptp-backlog-continue/SKILL.md:41` to "the `ptp-run-at-model` main run" or "the subagent `ptp-run-at-model` spawns", so no text names the skill as an agent kind. This only lowers the risk; option 1 is still needed.
3. **Add a regression check.** A script check (next to `scripts/check-prompt-budgets.js`) asserting that step 5's `main=claude` spawn names a `subagent_type`, and that every `subagent_type` / `agentType` value in `skills/`, `commands/`, `workflows/` is either a built-in harness type or `ptp:<name>` for an existing `agents/<name>.md`. This would have caught the gap, and it fits `ptp-systematic-debugging` step 6.
4. **(Not recommended) Add `agents/ptp-run-at-model.md`** so the guessed name resolves. That would turn a guess into a contract. It would also couple a skill name to an agent name, put an agent-level system prompt and tool set on every wrapped command, and contradict the design where the skill owns dispatch and the caller supplies all work.

Recommended combination: 1 + 3, with 2 as low-cost cleanup. Per the repo `CLAUDE.md`, any fix also bumps the plugin and marketplace versions and adds a README changelog row.

## Recommended next step

`/ptp:plan 0087_00_run-at-model-agent-type-not-found`
