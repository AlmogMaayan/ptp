# Tasks — 0066_01_backlog-skill-latency-trim

`CID = 0066_01_backlog-skill-latency-trim`. Paths are repo-relative. `openspec/` is gitignored. Each
move is a **byte-identical** trigger-scoped relocation of one operation-scoped section per the ADDED
`prompt-compaction` requirement — extract verbatim, never retype. Nothing is committed, so
`git show HEAD:<path>` holds each file's pre-move bytes. Rationale lives in `design.md`.

## 1. ptp-github-projects-gh — trigger-scope the content-body mutation route

- [x] 1.1 Move section `## The content-body mutation route` out of
  `skills/ptp-github-projects-gh/SKILL.md` verbatim into new trigger-scoped
  `skills/ptp-github-projects-gh/references/content-body-mutation-route.md` (prefixed with its
  `> Loaded …` loader line); add the `## Section index` bullet.
  verify: the heading greps `0` in SKILL.md, `1` in the reference; body diffs clean vs `git show HEAD:`.
  [prose-exempt: content-body mutation writers]
- [x] 1.2 Re-point the three anchor citations into the moved section — two in
  `skills/ptp-github-projects-gh/SKILL.md`, one in
  `skills/ptp-github-projects-gh/references/the-shell-invocation-contract.md` — from
  `#the-content-body-mutation-route` to name `references/content-body-mutation-route.md`.
  verify: `grep -rc "#the-content-body-mutation-route" skills/ptp-github-projects-gh/SKILL.md` prints
  `0`. [prose-exempt: readers of the surface/contentScope cross-references]

## 2. ptp-backlog — trigger-scope the historical 0036_01 scope note

- [x] 2.1 Move section ``## What `0036_01` did not ship`` out of `skills/ptp-backlog/SKILL.md`
  verbatim into new trigger-scoped `skills/ptp-backlog/references/slice-0036_01-scope-note.md`
  (prefixed with its
  `> Loaded …` loader line); add the `## Section index` bullet.
  verify: `did not ship` greps `0` in SKILL.md, `1` in the reference; body diffs clean vs
  `git show HEAD:`. [prose-exempt: slice 0036_01 auditors]

## 3. README + version bump (lockstep)

- [x] 3.1 Insert one `| **0.7.2** |` row atop `README.md`'s `## Changelog` table (above `**0.7.1**`)
  describing epic 0066's trigger-scoped backlog references; modify no existing row.
  verify: `grep -c "^| \*\*0\.7\.2\*\* |" README.md` prints `1` and the row names epic 0066. [prose-exempt: README readers]
- [x] 3.2 In `.claude-plugin/plugin.json`, change `"version"` `"0.7.1"`→`"0.7.2"`, other keys untouched.
  verify: `node -e "if(require('./.claude-plugin/plugin.json').version!=='0.7.2')process.exit(1)"` exits 0.
- [x] 3.3 In `.claude-plugin/marketplace.json`, set `plugins[0].version` to `"0.7.2"`.
  verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='0.7.2')process.exit(1)"` exits 0.

## 4. Validation

- [x] 4.1 Run `npx -y openspec validate 0066_01_backlog-skill-latency-trim --strict`.
  verify: exits 0, no errors.
- [x] 4.2 Gate: confirm the `prompt-compaction` trigger-scoping of both operation-scoped sections holds
  — each moved heading resolves in exactly one file, no dangling anchor survives, budgets pass.
  verify: the 1.1/1.2/2.1 greps match and `node scripts/check-prompt-budgets.js; echo $?` prints `0`.
