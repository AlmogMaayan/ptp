# Prompt

## Understanding

### Original request

The user's original request, word for word:

> i want ptp to learn me, how i answer questions or issues raised. this should be both per project AND in general, so questions and answers and the insights should be written twice, project wise and user wise. usually i'll write what the model said, and my answer and comment. ptp should write what is the reference, my resposne, and insight. there are 2 ways to learn:
> 1) in ptp:prompt-fix
> 2) in ptp:learn (new command and skill)

### What it will do

1. ptp learns how the user answers the questions and issues a model raises.  It does this only after the user turns learning on.  Each lesson has three parts:
   - **Reference:** what the model said.
   - **Response:** the user's answer and comment.
   - **Insight:** what ptp concludes about how the user decides.

   Each lesson is written twice, once for the project and once for the user.  Out of the box ptp records nothing.
2. The two copies differ only in the Insight.
   - **Project copy:** a specific insight.  It may name project files, terms, and conventions.
   - **User copy:** a general insight.  Project names are removed, and the pattern is stated so it fits any repo.

   Reference and Response are word for word the same in both copies.
3. There are two ways to learn.  Both work only when `learning-mode` is not `off`.
   - **`/ptp:prompt-fix`:** the previous restatement is the Reference, and the user's correction is the Response.
   - **`/ptp:learn`:** a new command, owned by a new skill `ptp-learn`.  The user pastes what the model said plus their answer.  ptp splits the paste into Reference and Response.

   In both ways, ptp writes both insights and saves the lesson to both files.  On the default config, `/ptp:prompt-fix` behaves exactly as it does today.  On the default config, `/ptp:learn` writes nothing and tells the user how to turn learning on.
4. A new config key `learning-mode` has four values:
   - **`off`:** THE DEFAULT.  Records nothing and reads nothing back.
   - **`learn-only`:** records lessons but never reads them back.  This is the lowest opt-in level.
   - **`learn-and-suggest`:** records lessons.  When a run reaches a choice that a stored insight covers, the run shows that insight as a suggestion next to its own default.  The insight is not applied.
   - **`learn-and-use`:** records lessons.  The run adopts the matching insight as its default assumption.  It names the insight so the user can override it.

   Every value except `off` records.  Switching back to `off` deletes nothing.  Existing files stay on disk, untouched and unread.
5. When learning is on, the last line of a ptp command's report shows the size of both learnings files.  For example: `learnings — project: 12 issues, 340 lines · user: 30 issues, 810 lines`.  There is no cap on lessons.  This line is how the user watches the files grow.  Under the default `off`, no command prints it.
6. The project copy sits where the nested workspace's ptp config lives, not at the git repo root.  It is committed only if its folder is tracked by git.  The user copy is never committed, for now.

### Key assumptions

1. **Config key shape.** `learning-mode` is a top-level enum key, like `tdd-plugin` (skills/ptp-config/SKILL.md:200-210) and `epic-id-generator`.
   - Menu order is `off` (default), `learn-only`, `learn-and-suggest`, `learn-and-use`.  The registry entry carries `default: "off"`.
   - Other edits in ptp-config: the registry entry (key count goes from 33 to 34), the step-2 menu line, the step-4 enum subsection, an error-table row, and the rule that an out-of-range value is never written.
   - The key resolves through the layered config merge (skills/ptp-workspace/SKILL.md:344-353) and its forgiving rules (:386-400).
   - A typo or out-of-range value in one layer skips that layer for this key only.  A valid value from an earlier layer still wins (:399-400).
   - The default `off` applies only when no layer has a valid value (:392).
   - A typo never fails a command.  With no valid setting anywhere, a typo leaves learning off.
2. **Owner skill.** The new `ptp-learn` skill owns the key's rules.  The owner list at skills/ptp-workspace/SKILL.md:410-415 gets a new row: `learning-mode` → `ptp-learn`.
3. **File locations.**
   - The project copy is `<workspace>/.claude/ptp/learnings.md`, next to the workspace `config.json` (SKILL.md:353).  The workspace root comes from ptp-workspace, not from `git rev-parse`.
   - With no workspace root, the project copy falls back to `<repo>/.claude/ptp/`.  Outside git, it falls back to `<cwd>/.claude/ptp/`.  The report names the fallback.
   - The user copy is `~/.claude/ptp/learnings.md`.  `PTP_HOME_DIR` overrides the home folder.
   - If both paths resolve to the same file, the lesson is written once, in the general (user) form.
4. **Git.**
   - ptp never runs `git add` or `git commit` for learnings.  `/ptp:deploy` is the only committer (skills/ptp-deploy/SKILL.md:324-325).
   - "Tracked" means the project file is not git-ignored.  ptp checks this with a read-only `git check-ignore`.
   - If the file is not ignored, the next `/ptp:deploy` stages it through `git add -A` (:160).
   - If the file is ignored, it stays local.  In this repo `/.claude/` is ignored (.gitignore:21).
   - ptp never edits `.gitignore`.  The report says which case applies.
   - The user file gets no git work at all.
5. **File format.** Both files are append-only Markdown.  Each lesson has its own heading line, a date, a source (`prompt-fix` or `learn`), and a lesson id that both copies share.  The user copy also carries an origin tag: the workspace slug plus the repo name.
6. **Who writes what.**
   - One model run writes both insights in one pass.  It writes the specific insight first, then derives the general one from it.
   - The model run writes no file and asks nothing.  It returns the lesson.
   - The outer session appends the lesson to both files and computes the size line.
   - The prompt-fix "No file writes" rule becomes conditional; it is not removed.  The new wording is: "writes no file unless `learning-mode` resolves to a value other than `off`".
   - This conditional wording goes into skills/ptp-prompt-draft/SKILL.md:16-17, 29-31, 66, 107-108 and commands/prompt-fix.md:17.
   - Under `off`, the model run is not asked for a lesson and the outer session writes nothing.  Default-config `/ptp:prompt-fix` is unchanged from today.
7. **Read-back.**
   - Read-back happens only in `learn-and-suggest` and `learn-and-use`.
   - The outer session reads both files and passes all relevant insights into the model run's prompt, with no cap.
   - The model run keeps no memory between turns.
   - When a project insight and a user insight conflict, the project insight wins.
   - `off` and `learn-only` read nothing back, so the default config steers no run.
8. **Which runs use lessons.** Only runs that already state assumptions and open questions use lessons: `/ptp:prompt`, `/ptp:prompt-fix`, and the brainstorm family's autonomous assumption step.
9. **When `/ptp:prompt-fix` records.** It records a lesson on every correcting turn, but only when `learning-mode` is not `off`.  With no prior understanding (the first-request fallback), it records nothing, whatever the mode.
10. **When `/ptp:learn` writes nothing.**
    - It writes nothing if it cannot tell the Reference from the Response.
    - It writes nothing if the mode is `off`.  In that case it reports that learning is off, points to `/ptp:config learning-mode`, names the opt-in values, and recommends the global layer (see item 16).
11. **Model for `/ptp:learn`.** It runs through ptp-run-at-model in the `prompt` family.  That means `models.prompt`, else `opus.high`.  It accepts an optional `model:` override.
12. **Branch guard.**
    - Neither command runs the branch guard.  The precedent is skills/ptp-branch-guard/SKILL.md:22.
    - A learnings write on master leaves master dirty.  The change is autostashed onto the next `ptp/...` branch.  `/ptp:master` refuses until then.  This is accepted.
    - Under the default `off` nothing is written.  So this only affects opted-in users whose project file is not git-ignored.
13. **Size line counting.**
    - Issues are the lesson heading lines.  Lines are the total physical lines.
    - Both are counted after the command's own write.
    - The user file counts lessons from every project that recorded into it.
    - A missing file shows `0 issues, 0 lines (no file yet)`.
    - When both copies are the same file, the line shows one shared figure.
    - With no workspace root, the line uses the fallback path.
14. **Size line placement.**
    - The size line is the last line of the final report of the command the user invoked.  It appears on every outcome that reaches a report, but only when `learning-mode` is not `off`.
    - Nested commands and model runs never print it.
    - For `/ptp:prompt` and `/ptp:prompt-fix`, it comes after the confirm-or-correct question.
    - The outer session counts read-only.
    - The rule, including "not printed when off", is defined once in ptp-learn.  Each command's report refers to it.
    - There are 52 command files.  34 have a `## Report` section.  18 report from a body step (for example commands/plan.md:159-161).
    - A check script, in the style of check-agent-types.js, checks that every command refers to the rule.  Whether learning is off is a runtime matter, so the script does not check it.
15. **Supporting edits.**
    - The skills/ptp router.
    - `/ptp:learn` added to the ptp-config mapping for the `prompt` family.
    - README: the new command; the four `learning-mode` values, with `off` marked as the default and learning described as opt-in; the one-step opt-in `/ptp:config learning-mode`, recommended at the global layer; and the size line, shown only when learning is on.
    - A minor version bump of the plugin and marketplace, per the project CLAUDE.md.
16. **Opt-in scope across repos.**
    - Learning is opt-in and resolves per workspace through the layers.  So the user copy only collects lessons from repos where the mode resolves to a value other than `off`.
    - To learn in general across all repos, the user sets the key at the global layer (`~/.claude/ptp/config.json`).
    - Setting the key at the project or workspace layer turns learning on for that repo only.  That repo's lessons still go into the shared user file.
    - A repo can opt out by setting `off` at its own layer.
    - The README and the `/ptp:learn` off message both say this.

### Decisions settled by the user

- `off` exists and stops recording.  The default is `off`, not `learn-only`.  Learning is opt-in through `/ptp:config learning-mode`.
- `learning-mode` governs how learnings are used: `learn-only`, `learn-and-suggest`, or `learn-and-use`.
- Project learnings are committed only if their folder is tracked by git.  The user copy is not committed, for now.
- The project file lives in the nested workspace, where the ptp config lives.  That is the resolved workspace root's `.claude/ptp/`, even before `config.json` exists.
- The user file holds the more general insight.
- When learning is on, every ptp command ends with the size line (issues and lines).  Read-back has no cap.
- A tracked learnings file still skips the branch guard.
- If an insight has nothing general in it, the user copy is still written.  It records the narrowest transferable preference and is flagged as project-specific.

### Open questions (not blocking; default shown)

1. **Does `/ptp:learn` on the default config count as opting in for that one lesson?** Default: no.  It writes nothing, reports that learning is off, and points to `/ptp:config learning-mode` (global layer recommended).  This keeps "off records nothing" absolute.
2. **Size line when off.** Default: not printed.  No "learning is off" hint line is printed either.
3. **Which commands print the size line.** Default: every ptp command the user invokes, when `learning-mode` is not `off`.
4. **What the size line covers.** Default: both files, project first, then user.

## Assumptions

- `/ptp:learn` on the default config does not opt in for one lesson.  It writes nothing, reports that learning is off, and points to `/ptp:config learning-mode` with the global layer recommended.
- When learning is off, the size line is not printed, and no "learning is off" hint line is printed either.
- When learning is on, every ptp command the user invokes prints the size line.
- The size line covers both files, project first, then user.
- `learning-mode` is a top-level enum key shaped like `tdd-plugin` and `epic-id-generator`, with `default: "off"`, and it resolves through the forgiving layered config merge.
- The new `ptp-learn` skill owns the `learning-mode` rules and the size-line rule.
- The project copy is `<workspace>/.claude/ptp/learnings.md`, with fallbacks to `<repo>/.claude/ptp/` and then `<cwd>/.claude/ptp/`.  The user copy is `~/.claude/ptp/learnings.md`, with `PTP_HOME_DIR` overriding home.  If both resolve to the same file, the lesson is written once, in the general form.
- "Tracked" means not git-ignored, checked read-only with `git check-ignore`.  ptp never runs `git add` or `git commit` for learnings and never edits `.gitignore`.  `/ptp:deploy` stays the only committer.
- Both files are append-only Markdown.  Each lesson has a heading line, a date, a source, and a shared lesson id.  The user copy also has an origin tag (workspace slug plus repo name).
- One model run writes both insights and returns the lesson.  The outer session does all file writes and the size count.
- The prompt-fix "No file writes" rule becomes conditional on `learning-mode`, not removed.
- Read-back happens only in `learn-and-suggest` and `learn-and-use`, with no cap.  The project insight wins on conflict.
- Only `/ptp:prompt`, `/ptp:prompt-fix`, and the brainstorm family's autonomous assumption step use lessons.
- `/ptp:prompt-fix` records nothing on the first-request fallback, whatever the mode.
- `/ptp:learn` writes nothing if it cannot tell Reference from Response.
- `/ptp:learn` runs in the `prompt` model family (`models.prompt`, else `opus.high`) with an optional `model:` override.
- Neither command runs the branch guard.  A learnings write on master leaves master dirty until the next `ptp/...` branch, and this is accepted.
- A check script in the style of check-agent-types.js verifies that every command's report refers to the size-line rule.
- The release bumps the plugin and marketplace minor version and updates the README.

## Source

Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on 2026-11-23.
