## Lesson 20261126T090739Z-ae11f0

- date: 2026-11-26
- source: prompt-fix

### Reference

> **Restatement: `/ptp:prompt-new`**
>
> ## What it will do
>
> - Add a command `/ptp:prompt-new "<free text>" [model:<model>.<effort>]` and a new owning skill, `ptp-prompt-new`.
> - It drops what was understood from earlier `/ptp:prompt` and `/ptp:prompt-fix` turns, then restates the new text as a first request in the usual three sections. The model run receives nothing from the earlier request.
> - If nothing is held yet, it behaves like `/ptp:prompt` and doesn't refuse.
>
> **How "forget" works.** The understanding lives only in the conversation, never on disk (`skills/ptp-prompt-draft/SKILL.md:33-34`, `:149-151`). There's nothing to delete, so the rule is that only turns from the latest `/ptp:prompt-new` onward count. Each consumer needs that rule:
> - `/ptp:prompt-fix` merges only into the new understanding, and doesn't treat the turn after a reset as "no prior turn" (same file, `:62-66`, `:76-82`).
> - The lesson reference is the previous turn's restatement (`:102-103`), so after a reset it's never an older one.
> - `/ptp:prompt-write` and `/ptp:prompt-write-to-backlog` save only the new understanding and accept `/ptp:prompt-new` as a source (`skills/ptp-prompt-write/SKILL.md:28-29`, `:74`, `:101-103`; `skills/ptp-prompt-write-to-backlog/SKILL.md:18`, `:26`).
>
> **Why not just run `/ptp:prompt` again?** It reads only the new text (`skills/ptp-prompt-draft/SKILL.md:45`), but no text was found saying this voids the earlier understanding for those consumers. The new command makes the reset explicit.
>
> **Places to register it**
> - Router rows: `skills/ptp/SKILL.md:53-56`
> - `prompt` family lists: `skills/ptp-config/SKILL.md:720`, `skills/ptp-run-at-model/references/family-default-target.md:15`
> - `model:` and `codex-model:` caller lists: `skills/ptp-run-at-model/SKILL.md:277-283`, `:361-362`, and `references/codex-model-token.md:12-13`
> - Learned-insight read-back and size-line rules: `skills/ptp-learn/SKILL.md:76`, `:87`
> - `README.md`: Prompt table (`:218-222`), token rows (`:146-147`), read-back paragraph (`:204`), quick-reference card (`:345`), changelog row
> - Version `0.38.0` → `0.39.0` in `.claude-plugin/plugin.json` and `marketplace.json`
>
> **Checks the command file must pass**
> - Exactly the `## Arguments`, `## Owner` and `## Report` sections, at most 300 words, one `Invoke the … skill` line, and a report naming change id, state, failures and next command (`scripts/check-prompt-budgets.js:29`, `:40`, `:496`, `:512-515`).
> - The size-line sentence inside `## Report` (`scripts/check-learnings-size-line.js:29-30`).
> - Description word budgets have room: skills 697/830, commands 759/900, router body 419/600.
> - No script or test names the prompt commands individually. `LESSON_SOURCES` stays `["prompt-fix","learn"]` (`scripts/ptp-learn.js:135`).
>
> ## Key assumptions
>
> - "The latest prompt" means the whole held understanding (original request plus every fix), not just the last fix.
> - The new skill is thin: it owns the reset rule and relies on `ptp-prompt-draft` for restating, model dispatch and read-back.
> - It writes no file, records no lesson (a new request isn't a correction) and runs no branch guard. No guard-list edit is needed (`skills/ptp-branch-guard/SKILL.md:22`).
> - Nothing on disk is undone: saved `prompt.md` files, backlog entries and lessons all stay.
> - Learned insights are still read back, since they're your preferences rather than part of the forgotten prompt.
> - `check-prompt-budgets.js` reportedly already fails on master, with 8 violations for `backlog-add-multiple` and `backlog-draft-to-ready`. This change leaves them alone.
>
> ## Open questions (with the default I'd take)
>
> 1. **Empty argument:** forget only, start no model run, report that nothing is held and suggest `/ptp:prompt`. The alternative is to refuse.
> 2. **When the forget takes effect:** an invalid `model:` token refuses first and forgets nothing. Once the arguments parse, the forget holds even if the model run fails, so `/ptp:prompt-write` stops instead of saving the old understanding.
> 3. **A plain second `/ptp:prompt`:** left unspecified, as today. Only `/ptp:prompt-new` guarantees the reset.
> 4. **Existing gap:** `/ptp:prompt-write-to-backlog` parses `model:` (`commands/prompt-write-to-backlog.md:8`) but isn't in the caller list. I'd add only `/ptp:prompt-new` and leave that.

### Response

> instead of prompt-new call it prompt-clear

### Insight

> In ptp the command that resets the held `/ptp:prompt` understanding is named for what it does to that state, in the verb style of `prompt-fix` and `prompt-write`, not for the request that may follow it; the user changed only the name and left behaviour and the open questions untouched.

## Lesson 20261126T092609Z-59a05f

- date: 2026-11-26
- source: prompt-fix

### Reference

> **Updated restatement: `/ptp:prompt-clear`**
>
> Only the name changed, so the command's behaviour is as before. The new name moves the router row and sharpens open question 1.
>
> ## What it will do
>
> - Add a command `/ptp:prompt-clear ["<free text>"] [model:<model>.<effort>]` (`commands/prompt-clear.md`) and a new owning skill, `ptp-prompt-clear` (`skills/ptp-prompt-clear/SKILL.md`).
> - It drops what was understood from earlier `/ptp:prompt` and `/ptp:prompt-fix` turns.
>   - With text, it then restates that text as a first request. The model run receives nothing from the earlier request.
>   - If nothing is held yet, it behaves like `/ptp:prompt` and doesn't refuse.
> - The name is free: nothing in the repo, including `openspec/`, mentions `prompt-clear` or `prompt-new`. The skill path also matches what the checker expects (`scripts/check-prompt-budgets.js:439`).
>
> **How "clear" works.** The understanding lives only in the conversation, never on disk (`skills/ptp-prompt-draft/SKILL.md:33-34`, `:149-151`). There's nothing to delete, so only turns from the latest `/ptp:prompt-clear` onward count:
> - After a clear with text, `/ptp:prompt-fix` merges into that new understanding (same file, `:62-66`).
> - After a bare clear, the next `/ptp:prompt-fix` treats its text as a first request and records no lesson (`:76-82`). The line "the fallback never fires again for that conversation" (`:80-81`) needs this exception.
> - The lesson reference is the previous turn's restatement (`:102-103`), so after a clear it's never an older one.
> - `/ptp:prompt-write` and `/ptp:prompt-write-to-backlog` save only the new understanding (`skills/ptp-prompt-write/SKILL.md:28-29`, `:74`, `:101-103`; `skills/ptp-prompt-write-to-backlog/SKILL.md:18`, `:26`). After a bare clear they stop, as they do today when nothing is held.
>
> **Why not just run `/ptp:prompt` again?** It reads only the new text (`skills/ptp-prompt-draft/SKILL.md:45`), but no text was found saying this voids the earlier understanding for those consumers.
>
> **Places to register it**
> - Router row in `skills/ptp/SKILL.md`, above `prompt-fix` to keep filename order (`:53`)
> - `prompt` family lists: `skills/ptp-config/SKILL.md:720`, `skills/ptp-run-at-model/references/family-default-target.md:15`
> - `model:` and `codex-model:` caller lists: `skills/ptp-run-at-model/SKILL.md:277-283`, `:361-362`, and `references/codex-model-token.md:12-13`
> - Learned-insight read-back and size-line rules: `skills/ptp-learn/SKILL.md:76`, `:87`
> - `README.md`: Prompt table, after `/ptp:prompt-fix` since it's in workflow order (`:218-222`); token rows (`:146-147`); read-back paragraph (`:204`); quick-reference card (`:345`); new changelog row (`:391`)
> - Version `0.38.0` → `0.39.0` in `.claude-plugin/plugin.json:4` and `.claude-plugin/marketplace.json:11`
>
> **Checks the command file must pass**
> - Exactly the `## Arguments`, `## Owner` and `## Report` sections, at most 300 words, one `Invoke the … skill` line, and a report naming change id, state, failures and next command (`scripts/check-prompt-budgets.js:29`, `:40`, `:496`, `:512-515`).
> - The size-line sentence inside `## Report` (`scripts/check-learnings-size-line.js:29-30`).
> - Each description is 10 to 25 words (`scripts/check-prompt-budgets.js:25-26`).
> - Budgets have room: skill descriptions 697/830, command descriptions 759/900, router body 419/600.
> - No script names the prompt commands individually. `LESSON_SOURCES` stays `["prompt-fix","learn"]` (`scripts/ptp-learn.js:135`).
>
> ## Key assumptions
>
> - "The latest prompt" means the whole held understanding (original request plus every fix).
> - The new skill is thin: it owns the clear rule and relies on `ptp-prompt-draft` for restating, model dispatch and read-back.
> - It writes no file, records no lesson and runs no branch guard. No guard-list edit is needed (`skills/ptp-branch-guard/SKILL.md:22`).
> - Nothing on disk is undone: saved `prompt.md` files, backlog entries and lessons all stay.
> - Learned insights are read back only when there's a model run, so a bare clear reads none.
> - It's separate from Claude Code's built-in `/clear`, since plugin commands are namespaced. This couldn't be verified from the repo.
> - `check-prompt-budgets.js` already fails on master with 8 violations, all for `backlog-add-multiple` and `backlog-draft-to-ready`. This change leaves them alone.
>
> ## Open questions (with the default I'd take)
>
> 1. **Does a command called "clear" still take new text?** Default: yes, optionally. A bare clear starts no model run, reports that nothing is held and suggests `/ptp:prompt`.
>    - **Alternative A, clear only:** the `model:` token, family and caller-list rows and read-back registration all drop out, and starting over takes two commands.
>    - **Alternative B, refuse a bare clear:** this no longer fits the name.
> 2. **When the clear takes effect:** an invalid `model:` token refuses first and clears nothing. Once the arguments parse, the clear holds even if the model run fails.
> 3. **A plain second `/ptp:prompt`:** left unspecified, as today. Only `/ptp:prompt-clear` guarantees the reset.
> 4. **Existing gap:** `/ptp:prompt-write-to-backlog` parses `model:` (`commands/prompt-write-to-backlog.md:8`) but isn't in the caller list. I'd add only `/ptp:prompt-clear` and leave that.

### Response

> my mistake - call it "prompt-new" and not "prompt-clear"

### Insight

> In ptp the command that forgets the held `/ptp:prompt` understanding and starts a fresh one is `/ptp:prompt-new`, owned by `ptp-prompt-new`; the `prompt-clear` name was a slip the user withdrew, so the naming rule in lesson 20261126T090739Z-ae11f0 (name the command for what it does to the held state, in the verb style of `prompt-fix` and `prompt-write`) is void. The only part of that lesson that still holds is that a naming correction changes the name alone and leaves behaviour and open questions as they were.
