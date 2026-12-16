# Prompt

## Understanding

### Original request (verbatim)

> at the moment when i do ptp:archive it ask me to confirm , sometimes once, sometimes on 2 things. i always confirm, hence change ptp:archive to assume all confirmed and arcive without asking me confirmation questions. if no epic:xxxx token is set assume epic:all

### Decisions the user gave in later corrections

- `archive-and-deploy`, `archive-and-merge-to-master` and `backlog-continue` stop asking too: yes.
- An empty `archive-and-deploy` / `archive-and-merge-to-master` also becomes `epic:all`: yes.
- `/ptp:archive-force` also stops asking on an empty argument: yes.
- Version: 0.28.0.

### What it will do

Remove every confirmation question from the whole archive family.

The family is `/ptp:archive`, `/ptp:archive-force`, `/ptp:archive-and-deploy`, `/ptp:archive-and-merge-to-master`, and the bare flow of `/ptp:backlog-continue`.

An empty selector on the first four resolves exactly as `epic:all`.

The version goes 0.27.3 → 0.28.0.

After this, the archive family has no interactive confirmation at all.

### Questions removed from `/ptp:archive`, the two combined commands and `backlog-continue`

| Question | Where it lives today | After |
|---|---|---|
| Review-clean confirmation | `commands/archive.md:48-78` (ask at `:70`); restated at `skills/ptp-archive-and-deploy/SKILL.md:100-123`, `skills/ptp-archive-and-merge-to-master/SKILL.md:101-124`; "performed, never self-answered" at `skills/ptp-backlog-continue/SKILL.md:372-385` | Assumed yes. The resolved `review.minSeverity` and its layer are still printed as information. |
| Confirm the action | `commands/archive.md:80`; `skills/ptp-archive-and-deploy/SKILL.md:124-125`; `skills/ptp-archive-and-merge-to-master/SKILL.md:125-126`; `skills/ptp-backlog-continue/SKILL.md:386-391` | A non-blocking summary line per change (what moves, `--skip-specs`, planned container moves), printed before that change's archive runs. |
| Which change to archive (empty argument) | `commands/archive.md:19-20`, `:36`; `skills/ptp-archive-and-deploy/SKILL.md:39-41`, `:53-54`; `skills/ptp-archive-and-merge-to-master/SKILL.md:40-42`, `:54-55` | Empty resolves as `epic:all` (`skills/ptp-change-selector/SKILL.md:76`, `:124-127`). |

The step-5 wording at `commands/archive.md:80` is soft: "the user invoking this command counts as intent, but show the summary first".  That is the likely reason the user sees one question on some runs and two on others.  No transcript proves it.

The argument-hint at `commands/archive.md:3` already says "empty = all active changes".  That contradicts the body.

Both prompts repeat per change for a multi-change selector (`commands/archive.md:130-131`).  That repeat goes away with them.

### Consequences in the combined commands

- Convergence failure mode (b), "an outer confirmation is not given", becomes unreachable and is deleted (`skills/ptp-archive-and-deploy/SKILL.md:126-128`, `:147-148`, `:185-188`, `:217-219`; `skills/ptp-archive-and-merge-to-master/SKILL.md:127-129`, `:148-149`, `:188-191`, `:220-222`).
- Modes (a) outer gate failure and (c) subagent `refused` remain.
- The "Interactive confirmations stay outer" hard rule is removed (`skills/ptp-archive-and-deploy/SKILL.md:214-216`; `skills/ptp-archive-and-merge-to-master/SKILL.md:217-219`).
- "Archive gates reused unweakened" is reworded because review-clean is no longer a gate (`:202-207` / `:205-210`).

### Consequences in `/ptp:backlog-continue`

The "withheld or declined → that prefix stops" branch disappears (`skills/ptp-backlog-continue/SKILL.md:382-384`).

The evidence text is printed as information.

### `/ptp:archive-force`

Today it asks one question, and only on an empty argument.  It prints the resolved id list plus lone-container epics and makes a conversational STOP asking the user to confirm (`skills/ptp-archive-force/SKILL.md:38-42`).  The run then proceeds on the same list (`:43`, hard rule `:118`).

An explicit selector, including `epic:all`, carries no prompt (`:21`, `:45`).

It never asks review-clean (`:31`) and has no confirm-the-action step.

After the change an empty argument resolves exactly as `epic:all` and runs.

A non-blocking scope line is printed before the first archive.  It lists the resolved ids and the lone-container closing candidates.

The `from_all` input is removed.

### Risk, named plainly

A bare `/ptp:archive-force` will force-archive every active change with no question.  That includes unfinished, unreviewed or failing changes.

Unchecked tasks and failing validation are reported but never block (`skills/ptp-archive-force/SKILL.md:30-34`, `:55-56`).

Remaining protections:

- Delta specs still sync, and `--skip-specs` is used only when a change has no delta (`:60-62`, `:115`).
- In the manual fallback every delta is dry-run before any write, and a bad one fails that change leaving folder and main specs untouched (`:67-70`, `:116`).
- Archive is a move, and an existing target fails rather than merges (`:71`, `:114`).
- Bypassed gates are reported per change, and one failure does not abort the rest (`:49`, `:98-104`, `:117`, `:120`).
- Nothing to archive is still a STOP "no active changes" (`skills/ptp-change-selector/SKILL.md:125`).
- The branch guard still applies (`skills/ptp-branch-guard/SKILL.md:16`).

Recovery:

- Where `openspec/` is tracked, the moves and spec sync are an uncommitted diff that can be reverted.
- In this repo `openspec/` is ignored (`.gitignore:24`), so folder moves can be undone by hand but merged `openspec/specs/` edits cannot be reverted by git.
- No undo command was found.

### Kept, because they are not archive confirmations

- Hard gates on the non-force commands: unchecked tasks and failing `openspec validate --strict` still refuse, in the outer session and again in the subagent (`commands/archive.md:44-45`, `:87`).
- Combined-command preconditions: refuse on `master`/`main`, and `gh auth status` (`skills/ptp-archive-and-deploy/SKILL.md:48-52`; `skills/ptp-archive-and-merge-to-master/SKILL.md:49-53`).
- The archive-convergence gate, no partial deploy or merge (`skills/ptp-archive-and-deploy/SKILL.md:138-155`; `skills/ptp-archive-and-merge-to-master/SKILL.md:139-156`).
- Deploy and merge outcomes `refused` and `needs-human-action` for a required PR approval, never self-approved, never `--admin` (`skills/ptp-archive-and-deploy/SKILL.md:170-176`; `skills/ptp-archive-and-merge-to-master/SKILL.md:172-179`; `skills/ptp-deploy/SKILL.md:136`, `:199-205`).
- `/ptp:backlog-continue` non-archive stops:
  - target-selection refusals, including several `blocked` candidates (`skills/ptp-backlog-continue/SKILL.md:167-189`);
  - re-verification failure (`:345-354`);
  - store-drift refusal before the write (`:405-409`);
  - the issue-text flow's "which prefix does this concern" question (`:479-498`);
  - the `phase:apply` flow, which never archives.
- `/ptp:backlog-run` never archives (`skills/ptp-backlog-run/SKILL.md:631-634`, `:871`) and is untouched.

### Files and surfaces that would change — tracked

- `commands/archive.md`: argument-hint `:3`, Inputs `:19-20`, framing `:28-32`, steps 1, 3 ("confirmation payload" wording `:42-46`), 4, 5, 6 title `:82`, `:125`, hard rules `:187`, `:191`.
- `commands/archive-force.md`: `:3` (hint becomes "…, `epic:all`, or empty (= `epic:all`)"), `:9` ("empty resolves exactly as `epic:all`").
- `commands/archive-and-deploy.md:3` and `commands/archive-and-merge-to-master.md:3`: selector becomes optional, "empty = `epic:all`".
- `skills/ptp-archive-force/SKILL.md`: `:36-45` (scope confirmation section → non-blocking scope announcement), `:118` (hard rule → "never ask a scope question; print the resolved scope, then proceed"), `:21`, `:23-24` (`from_all` dropped; "empty/all default" → "empty resolves as `epic:all`").
- `skills/ptp-archive-and-deploy/SKILL.md`: `:20`, `:39-41`, `:53-54`, `:92-128`, `:144-153`, `:185-191`, `:202-220`.
- `skills/ptp-archive-and-merge-to-master/SKILL.md`: mirrored lines `:21`, `:40-42`, `:54-55`, `:93-129`, `:145-154`, `:188-194`, `:205-223`.
- `skills/ptp-backlog-continue/SKILL.md`: `:65-67`, `:368-391`, delegated-methodology row `:735`, and `:493` (cites archive's confirmations as precedent).
- `skills/ptp-run-at-model/SKILL.md:87-91`: the "Known before the work starts" bullet loses both examples and its closing sentence "This is the path for the archive-family commands."
  - Keep the rule, stated generically: "a confirmation whose need is known before the work starts is performed by the outer session before the spawn or shell-out; no archive-family command has one".
  - Do not delete the bullet: `:83-86`, `:92-94` and `:96-97` rely on the split.
- `skills/ptp-change-selector/SKILL.md:330-334` (and `:146-147`, `:153-154` if worded per command): one rule — an empty archive-family selector resolves as `epic:all` — with no per-command carve-out.
- `README.md`: rows `:252`, `:253`, `:257`, `:258`, `:299`; a new 0.28.0 changelog row above `:375` naming all the affected commands.
- `.claude-plugin/plugin.json:4` and `.claude-plugin/marketplace.json:11`: 0.27.3 → 0.28.0.  The project CLAUDE.md requires a version bump and README update on every change.

### Files and surfaces that would change — local and gitignored spec deltas under `openspec/specs/`

- `review-severity/spec.md:426-462`.
- `run-at-model/spec.md:192-193`: the scenario's two examples are both gone, so make the WHEN generic or drop the parenthetical.
- `archive-and-deploy/spec.md:38-41`, `:53-58`, `:63-66`, `:81-85`, `:133-142`, `:157-189`, `:242`, `:260-262`, `:274`, `:291`, `:318` ("one-time empty/all confirmation" → "scope announcement; SHALL ask no question").
- `archive-and-merge-to-master/spec.md:14-16`, `:25-29`, `:34-41`.
- `backlog-continue/spec.md:386-389`, `:468-485`.
- `change-selector/spec.md:297`, `:416`, `:420`.

There is no `archive-force` capability spec.  `archive-and-deploy` already holds the archive-force requirements (`:229-230`, `:305`, `:318`).

### Checked and unchanged

- `skills/ptp-branch-guard/SKILL.md:143` ("no-arg scope confirmation") stays true for `/ptp:full-apply` (`skills/ptp-full-apply/SKILL.md:53-55`).
- `skills/ptp-backlog-run/SKILL.md:650` cites full-apply, not archive-force.
- No test or script encodes the old prompts.
  - Only `scripts/check-prompt-budgets.js:91` names `commands/archive.md`, and that is a size budget.
  - `tests/` and `scripts/` have no mention of `archive-force`, `from_all`, scope-confirm or the confirmation wording.

## Assumptions

### Key assumptions

- Blocked change under `epic:all`, plain `/ptp:archive`: a gate failure stops the story loop, step 8 still runs once, and the blocker is reported (`commands/archive.md:132-134`).
- Blocked change under an empty combined command: unchanged all-or-nothing.  The first blocked change ends the loop, step 8 runs, and deploy or merge does not run (`skills/ptp-archive-and-deploy/SKILL.md:84-88`, `:152-155`).
  - A bare `/ptp:archive-and-deploy` with one unfinished, unrelated active change archives the earlier ones and ships nothing.
  - The way around it is an explicit `epic:XXXX`.
- Several epics under an empty combined command: all are archived in `(epic, story)` order, legacy ids last, onto the one current feature branch.  One deploy or merge and one PR covers them all (`skills/ptp-archive-and-deploy/SKILL.md:159-162`).  No branch is cut or renamed (`:56-60`).
- Nothing active:
  - plain `/ptp:archive` stops with "no active changes" only when there is neither a story nor a container (`skills/ptp-change-selector/SKILL.md:330-332`);
  - with containers only it still runs step 8, cutting its branch with a container id as the leaf (`commands/archive.md:137-139`);
  - a combined command with zero stories and only containers passes convergence vacuously and proceeds to Phase B, same as an explicit `epic:all` today.
- Review-clean becomes assumed yes with no automated replacement.  A `stages/code.json` marker is not substituted for it (`openspec/specs/archive-and-deploy/spec.md:260-262` forbids that substitution today).
- `/ptp:backlog-continue` stays unwrapped in the outer session.  The nesting reason (`skills/ptp-backlog-continue/SKILL.md:39-53`) stands, and only the secondary "interactive steps reachable" reason is dropped.
- Explicit selectors and the branch guard on plain `/ptp:archive` are unchanged.  The branch-name leaf for an empty selector is the first resolved change id.
- `from_all` is removed as an input rather than kept as a dead flag.  The printed scope line is information only and never waits.

### Open questions, with the assumption taken absent an answer

1. Should a bare `/ptp:archive-force` keep any guard, such as refusing empty and requiring an explicit `epic:all`?  Assumed no: the user said to stop asking, so empty runs as `epic:all` with only the printed scope line.
2. Should an empty combined command skip a blocked change and still ship the rest?  Assumed no: the no-partial-deploy gate is kept.
3. Should a combined command with only containers and no stories still deploy or merge?  Assumed yes, unchanged.
4. Is `backlog-continue`'s "which prefix does the issue text concern" question in scope?  Assumed no: it is kept.
5. Config key and summary line: confirmations are removed outright with no new config key.  The per-change summary and scope lines are still printed.
6. Where does the new archive-force requirement live in the specs?  Assumed in `archive-and-deploy`, beside the existing archive-force requirements, not a new capability.
7. Pre-existing and out of scope: `openspec/specs/archive-and-deploy/spec.md:309` still names `openspec/epics_00/` while `commands/archive.md:151` uses `openspec/changes/archive/archive_00/`.

## Source

Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on 2026-11-11.
