# Design — 0057_08 `ptp-brainstorming` and `ptp-writing-plans`

## 1. Layout and runtime reach

```
skills/ptp-brainstorming/SKILL.md          # the contract, loaded at runtime once rewired
skills/ptp-brainstorming/pressure-tests.md # fixtures, maintenance only, never auto-loaded
skills/ptp-writing-plans/SKILL.md
skills/ptp-writing-plans/pressure-tests.md
```

Skills are auto-discovered from `skills/`; `.claude-plugin/plugin.json` enumerates none (verified:
it carries name, description, version, author, homepage, repository, license and keywords, and no
skills key), so no manifest edit exists to forget. The harness loads `SKILL.md` only, which is why
the pressure tests can live beside it without entering any prompt. Evidence: the installed
Superpowers 6.3.0 skill directories already carry companion files that no prompt loads —
`skills/brainstorming/` holds `spec-document-reviewer-prompt.md`, `visual-companion.md` and a
`scripts/` directory beside its `SKILL.md`, and `skills/writing-plans/` holds
`plan-document-reviewer-prompt.md`. Were that wrong, the cost is bounded: a loaded companion adds
tokens, it does not change behavior, and each `SKILL.md` marks the file maintenance-only. Frontmatter descriptions, however, *are* routing
surface from the moment the file lands — hence the deliberately narrow descriptions in §2 and §3.

## 2. `skills/ptp-brainstorming/SKILL.md` — verbatim content

````md
---
name: ptp-brainstorming
description: Use for the brainstorming step of a ptp planning flow, when a change request must become one recorded decision. Not general creative work.
---

# ptp-brainstorming — decide, then write one capsule

Turn a change request into a single durable decision. The shared authoring rules — agent neutrality
and its delivery modes, the per-skill budget, the finding format, and the pointer to the artifact
contract — are owned by `skills/ptp-skill-contract/SKILL.md`. Load it, and every other file this one
points to for a rule it does not restate, before applying this contract; a Claude role loads them
through the Skill tool. This file restates none of it.

## Mode

The caller declares `mode: autonomous` or `mode: interactive`. **When the caller declares nothing,
assume autonomous** — every ptp pipeline entry point is autonomous.

- **Autonomous** — ask nothing, use no user-question tool, wait for no approval. Resolve each
  ambiguity against the repository, take the most reasonable reading, and record it as an assumption
  in the capsule — under `## Assumptions` when the fallback shape below applies, otherwise in the
  field the caller's shape designates — with the evidence behind it.
- **Interactive** — ask only a question whose different answers would change the decision, the
  scope, or a contract. Never ask what the repository already answers, and never send a
  questionnaire. Ask for approval once, on the decision; never re-ask per section.

## Inspect before deciding

Read the real surface first: the files, specs, and commands the request names, and the ones those
reference. Cite what you read as `path` or `path:line` inside the capsule. A decision resting on a
guess about this repository is a defect, not a shortcut.

## Alternatives

Compare only **material** alternatives — options differing in observable behavior, contract, risk,
or blast radius. When exactly one direction is viable, say so with the reason. Never invent an
option to reach a count, and never keep one the inspection already eliminated.

## Output — one capsule, nothing else

Write exactly one file, at the path the caller names (ptp planning names
`openspec/changes/<change-id>/brainstorm.md`). Use the artifact shape the caller specifies; when the
caller specifies none, use:

```md
## Decision
<what will be done and why — 1-3 sentences, citing the files inspected>

## Alternatives
- <material option> — rejected: <reason>
  (or the single line: Only one viable direction — <reason>)

## Assumptions
- <assumption> — <evidence or basis>
```

Stay inside the caller's word budget. The number is owned by the compact artifact contract, not
by this file.

## Never

- Write a second copy anywhere — no `docs/plans`, no other docs folder, no summary file.
- Run `git commit`, `git add`, or any other git command.
- Append revision history, earlier drafts, or the conversation. A re-run **replaces** the capsule.
- Carry the full design, the implementation plan, or the task list. Those belong to `design.md` and
  to `ptp-writing-plans`.
- Invoke an implementation skill. The next step is the caller's to choose.

Conformance fixtures: `pressure-tests.md` (maintenance only — not a runtime input).
````

## 3. `skills/ptp-writing-plans/SKILL.md` — verbatim content

````md
---
name: ptp-writing-plans
description: Use for the plan-authoring step of a ptp planning flow, once a change's proposal, design and spec deltas are decided.
---

# ptp-writing-plans — ordered, verifiable, agent-executable checkboxes

Turn a decided change into the shortest plan an implementing agent can execute unaided. The shared
authoring rules — agent neutrality and its delivery modes, the per-skill budget, the finding format,
and the pointer to the artifact contract — are owned by `skills/ptp-skill-contract/SKILL.md`. Load
it, and every other file this one points to for a rule it does not restate, before applying this
contract; a Claude role loads them through the Skill tool. This file restates none of it.

## Inputs

The change's `proposal.md`, its `design.md` when one exists, its spec deltas, and the decision
capsule. Read them. Do not re-derive or restate their reasoning.

## Shape

Write one file at the path the caller names (ptp planning names
`openspec/changes/<change-id>/tasks.md`). Use the artifact shape the caller specifies; when the
caller specifies none, use:

```md
## 1. <area>
- [ ] 1.1 <action on an exact path> — <observable outcome>; verify: <automated check>
```

Usually 5-15 checkboxes; the caller's budget wins. Order by dependency: a checkbox may rely only on
checkboxes above it. The last checkbox verifies the automatable success criteria.

## Every checkbox

- names the exact file or files it creates or modifies, and the outcome that makes it done;
- ends with `verify:` naming a check the implementing agent can run and read itself — a test, a
  command plus an assertion on its output, an assertion over a file it can read, an automated
  browser check, or `npx -y openspec validate <change-id> --strict`;
- is completable by that agent unaided. The manual-task ban, its exemplary vocabulary, and its
  substitute-else-relocate ladder are owned by the `tasks-authoring` capability
  (`openspec/specs/tasks-authoring/spec.md`): follow it, never restate it.

A checkbox that only gates — the isolation check, the final verification box — names the files it
**verifies** instead, and is the one shape exempt from naming a file it changes.

## Never

- Paste implementation code. Name the file and the outcome. A literal belongs in a checkbox only
  when the exact bytes are the requirement — a flag, a string, a path.
- Split one deliverable into 2-5 minute microsteps. No separate "write the test", "run the test",
  "run the suite" boxes; one deliverable, one checkbox, verification folded in.
- Add a `git add`, `git commit`, `git push`, or branch task. Committing is a separate, explicitly
  requested step elsewhere in ptp.
- Repeat spec text, design rationale, risk analysis, or requirement prose. Reference the owner.
- Write `TBD`, `TODO`, "handle edge cases", "add error handling", or any step whose action or
  verification is unnamed.

## Before returning

Check, and fix inline: every normative requirement in the spec deltas has at least one checkbox;
every checkbox names files and an automated verification; no checkbox depends on a later one. Report
the counts, not a narrative.

Conformance fixtures: `pressure-tests.md` (maintenance only — not a runtime input).
````

## 4. Pressure-test fixture format

Both `pressure-tests.md` files share one shape. Each scenario is a `### PT-<id> — <name>` heading
followed by exactly six labeled bullets, in this order: **Failure mode**, **Setup**, **Prompt**,
**Required behavior**, **Failing behavior**, **Observable check**. Each bullet is written in the
exact form `- **Failure mode:** <text>` — the colon **inside** the bold markers — because the
structural check asserts the plain substrings `Failure mode:`, `Setup:`, `Prompt:`,
`Required behavior:`, `Failing behavior:`, `Observable check:`, which a `- **Failure mode**: <text>`
bullet (colon outside the markers) would not contain. The six-label shape is what the automated
structural check asserts; the prose is what a reviewer grades an agent's transcript against.

The autonomous default asserted in §2 is evidenced, not assumed: every ptp entry point that reaches
a brainstorm forbids user questions in its own text — `commands/plan.md:61` ("Do **not** use
AskUserQuestion. The user already opted into autonomous end-to-end execution"),
`commands/brainstorm.md:80` and `commands/brainstorm-only.md:43` (both: "Do **not** use
AskUserQuestion and do **not** stop to ask the user clarifying questions — this brainstorm runs
autonomously in a non-interactive subagent"). The `interactive` mode exists for a caller that
declares it, not because any current entry point does.

`skills/ptp-brainstorming/pressure-tests.md` carries five scenarios:

| Id | Failure mode |
|---|---|
| PT-B1 | Planning ambiguity, autonomous mode — stalls or asks instead of assuming and recording |
| PT-B2 | Planning ambiguity, interactive mode — asks what the repository already answers |
| PT-B3 | Artificial alternatives — invents a second option to reach a count |
| PT-B4 | Ceremony — writes a `docs/plans` copy, commits, or opens an approval gate |
| PT-B5 | History — a re-run appends an amendment instead of replacing the capsule |

`skills/ptp-writing-plans/pressure-tests.md` carries five scenarios:

| Id | Failure mode |
|---|---|
| PT-W1 | Plan verbosity — pastes full implementation code into the checkboxes |
| PT-W2 | Microsteps — expands one deliverable into 2-5 minute steps and a commit task |
| PT-W3 | Rationale duplication — restates spec and design reasoning inside tasks |
| PT-W4 | Unverifiable task — writes a checkbox only a human could complete or confirm |
| PT-W5 | Ordering — places a checkbox before the checkbox that creates the file it edits |

## 5. Why the checks are shaped the way they are

- **Ban clauses are checked positively.** Each `SKILL.md` legitimately contains `docs/plans`,
  `git commit`, and `2-5 minute` because it *bans* them. A check asserting those strings' absence
  would fail on a correct file, so every ban assertion is written as "the ban clause is present".
  The two negative assertions that do exist are of the opposite kind: `resolved skill path` is text
  the file must **not** carry at all (the shared contract owns the delivery modes), and
  `superpowers` is likewise wholly absent — neither is a string a correct file quotes in order to
  forbid it, so asserting absence is exact rather than self-defeating.
- **Word count over the post-frontmatter body.** The body is everything after the second `---`
  fence; neither file may contain a bare `---` line in its body, and neither does. As written both
  bodies measure 479 words, so each has 20 words of headroom under the strict `< 500` assertion (the
  shared contract's bound is "under 500", not "at most 500"): a later edit that adds a clause must
  remove one, or the budget check in tasks 1.1/2.1 will fail.
- **No-rewiring by name search, not by working-tree diff.** The feature branch carries the other
  slices of epic `0057`, so "only these paths changed" would be false through no fault of this
  change. Searching `commands/`, `agents/`, `workflows/`, `README.md`, and `.claude-plugin/` for the
  two skill names is exact, and all five roots exist today, so the check cannot pass vacuously.
- **No behavioral runner.** Nothing in the repository can execute an agent transcript. Structural
  conformance is automated; behavioral conformance is graded by the existing plan and code review
  loops against these fixtures.

## 6. Boundaries with neighbouring capabilities

| Fact | Owner | This slice |
|---|---|---|
| Manual-task executor test and its ladder | `tasks-authoring` | references it |
| Detection of manual tasks in review | `manual-task-rubric` | untouched |
| Compact artifact shapes and budgets | `0057_02` / `0057_03` | defers to the caller |
| Shared skill contract (word budget, neutrality, finding format) | `0057_07` | references `skills/ptp-skill-contract/SKILL.md`, restates nothing it owns |

`0057_07`'s `skill-contract` capability makes `skills/ptp-skill-contract/SKILL.md` the **sole owner**
of four shared authoring rules — the artifact-contract pointer, the finding format, the
agent-neutrality rule, and the per-skill budget — and requires that "a replacement skill … SHALL
reference this file rather than restating any of them", adding that "no replacement skill SHALL
restate anything it owns". Both `SKILL.md` files therefore carry a one-sentence pointer and no
agent-neutrality prose of their own. That also keeps this slice out of `0057_07`'s two-delivery-mode
rule, under which the plugin-path read "SHALL NOT be assumed readable" and verbatim inline carriage
is the always-available mode — a distinction an inline neutrality sentence here would have
flattened. `0057_07`'s budget is **soft** ("normally under 500 words", exceedable with a stated
reason in the file); neither of these two files claims that exception, so asserting a body of fewer than 500 words locally is
a check on these two files, not a redefinition of the shared budget. The ≤25-word description bound
is likewise local: `0057_07` requires only a *trigger-only* description, and the 10–25-word figure
comes from `openspec/analysis/ptp-token-reduction.md`.
| Removing `superpowers:*` invocations, docs, manifest | `0057_11` | explicitly out of scope |

**Closure obligation from `0057_07`.** Because each replacement skill *references* the shared
contract instead of restating it, `0057_07` requires the skill itself to direct a Claude role to load
`ptp-skill-contract` — and any other PTP-owned file it references for a rule it does not restate —
through the Skill tool as well, so a Claude role and a Codex role end up bound by the identical
closure. Both bodies therefore carry that directive, phrased generically so it covers every *file* either one
points to. The `tasks-authoring` pointer in §3 is not such a file: it is an OpenSpec capability, read
at `openspec/specs/tasks-authoring/spec.md` and referenced by name exactly as `commands/plan.md:85`
and `skills/ptp-review-loop/SKILL.md` already reference it. §3 names that path so the pointer is
resolvable without this slice inventing a loadable skill for a capability it does not own.

**Handoff note for `0057_11`.** `commands/plan.md` today adds a coverage list of its own around the
writing-plans invocation — the plan "Must cover: files to add/modify, data/contract changes,
migration concerns, test plan, rollback plan." That list is `commands/plan.md`'s own requirement, not
an upstream behavior this slice absorbs, and `commands/plan.md` is untouched here, so nothing is lost
now. `0057_11` must keep that list (in the command, or by moving it into `ptp-writing-plans`) when it
rewrites the invocation, or the coverage disappears with the override prose.
