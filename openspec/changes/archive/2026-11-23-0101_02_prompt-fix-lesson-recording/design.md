## Interfaces

### Lesson format (the contract 0101_03 and 0101_04 read)

A learnings file is a sequence of lessons and nothing else.  The script appends; it never rewrites or deletes a lesson.

```md
## Lesson 20261123T141502Z-a3f9c1

- date: 2026-11-23
- source: prompt-fix
- origin: ptp/tools-api
- scope: general

### Reference

> The command will write prompt.md into the
> existing change.
>
> Key assumptions: none.

### Response

> no, allocate a new change

### Insight

> Prefers a fresh change over reusing an existing one.
```

The example is a user copy.  The `ptp-learn` delta's *Lessons use one append-only Markdown format* is normative; this adds what it leaves to the script.

- **Heading pattern.** `scripts/ptp-learn.js` exports `LESSON_HEADING_RE = /^## Lesson [0-9]{8}T[0-9]{6}Z-[0-9a-f]{6}$/` beside 0101_01's exports.  It has no flags, because a `g` flag makes `.test` stateful.  0101_03's count and 0101_04's parser import it and declare no pattern of their own.
- **Id and date.** The script makes the id once per append, so both copies share it.  `date` is the UTC date of the id.
- **Quoting.** The `> ` prefix keeps every column-0 `#` line script-written, so a pasted `## Lesson` line is never counted.  A parser strips `> ` or `>` to get the text back.
- **Separators.** An append to a non-empty file writes one blank line first.  The file always ends with a line break.

### Project copy and user copy

- **Project copy.** The Insight is the specific insight.  It may name project files and terms.
- **User copy.** The Insight is the general insight.  `scope` is `general`, or `project-specific` when nothing generalizes and the narrowest transferable preference was written instead.
- **Origin tag.** The repo folder name, then `/<slug>` when the workspace slug is not empty.  The repo folder is the git root found from the workspace root, or the project copy's base folder outside git.  The slug comes from `deriveSlug` (scripts/ptp-resolve-workspace.js:119), so a git-root workspace or a fallback path gets none.

### Append

`node scripts/ptp-learn.js [--workspace <root>] --append <input.json>`

- **Order.** Input checks, then the mode check, then writes, each as the spec delta states.
- **Writes.** It creates missing `.claude/ptp/` folders, then appends the project copy, then the user copy.
- **Output.** One JSON line: `written`, `lessonId`, `writes` (each `{copy, path}`, `copy` being `project`, `user` or `shared`) and `git`.

`--append` stops being an unknown argument, so 0101_01's `usage-reserved-operation` self-test case keeps only `--size` and `--list-insights`.  If `findGitRoot` is not yet exported from scripts/ptp-resolve-workspace.js, this slice exports it.

### Git report

The script runs `git check-ignore` from the project file's folder.  The outer session reports the sentence for its value:

| Exit | `git` value | Report sentence |
|---|---|---|
| 0 | `ignored` | the project copy stays local |
| 1 | `not-ignored` | the next `/ptp:deploy` stages the project copy |
| other | `no-git` | the project copy is not in a git repository |

### Self-test cases

Added to 0101_01's list, in temp trees with `PTP_HOME_DIR` set: `append-format`, `append-shared-id`, `append-pasted-heading`, `append-crlf-verbatim`, `append-same-file`, `append-off-no-write`, `append-invalid-input`, `append-unreadable-input`, `append-creates-folders`, `append-write-failure`, `heading-re-export`, and, in temp repos, `git-ignored`, `git-not-ignored`, `git-no-git`.

## Data flow

1. **Mode.** On a correcting turn only, the outer session runs the 0101_01 resolve call before the main run.  `off` or the first-request fallback keep today's flow; a failed resolve call does too, plus one report line.
   - **`--workspace`.** The outer session runs `node scripts/ptp-resolve-workspace.js`.  When it resolves a root, both the resolve call and the `--append` call pass `--workspace <root>`.  When it exits non-zero, both calls omit `--workspace`, never passing an empty value or the working directory, so 0101_01's walk picks `<repo>/.claude/ptp/learnings.md` (fallback `repo`), else `<cwd>/.claude/ptp/learnings.md` (fallback `cwd`).  The report names that fallback.
2. **Main run.** The prompt also asks for a `## Lesson insights` section after the restatement, with `Specific insight:`, `General insight:` and `Scope:` lines.  The main run still writes no file.
3. **Inputs.** Reference is the restatement the outer session relayed on the previous turn.  Response is the token-stripped correction.  The outer session holds both word for word, so the main run never echoes them.
4. **Relay, then record.** The outer session relays the restatement without the insights section.  It writes the input JSON outside the repository tree, runs `--append`, and reports one line: the lesson id, the paths, any named fallback, and the git sentence.
5. **Ask.** The confirm-or-correct ask comes last, as today.

## Failure

- A failed write keeps any copy already written, because the file is append-only.  The script exits 1 with `written:false`, the `writes` that succeeded, and an `error` naming the failing path.
- A missing or malformed insights section, or a failed append, records nothing more and adds one report line.  It never hides the restatement.
