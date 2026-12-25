## Decisions

**The algorithm lives in its own module, `scripts/ptp-code-fingerprint.js`.**  It exports one function that takes the change folder and returns either a fingerprint or a reason.  It has no command line.  Its cases run through the `--self-test` of `scripts/ptp-stage-record.js`, which the test suite already calls.

The rules come from the `review-loop` requirement "The code review-convergence marker carries a content fingerprint" and its reference, `skills/ptp-review-loop/references/code-marker-fingerprint.md`.  This file names only what they leave open.  Code comments cite the requirement, because the reference is deleted in `0118_03_script-review-stage-records`.

**Three git calls share one fixed path rule.**  The two listing commands and the scoped diff all end with these arguments:

```
-- . :(exclude,glob)**/openspec/changes/*/stages/**
```

- The diff therefore covers exactly the listed paths.  Another process can still edit a file between the two calls, so the tracked listing runs once more after the diff.  A different list is a failure.
- It stays one call, so git keeps its own file order.  Joined batches differ from one call when `diff.orderFile` is set.
- `**/` also matches at the repository root.  `*` matches one folder name, so `openspec/changes/archive/<id>/stages/` stays in the footprint.
- An empty tracked list still runs no scoped diff.

**The repository is found from the passed folder**, with `git rev-parse --show-toplevel`.  Every later command runs in that root, so the caller's own directory does not matter.

**The base branch is a local branch.**  The script checks `refs/heads/master`, then `refs/heads/main`.  `git merge-base` and `baseBranch` get the short name, as the requirement says.

**The contract list always holds `tasks.md`, `proposal.md` and `design.md`**, present or not, plus each `specs/**/spec.md` found.  Links to folders are not followed.

**Paths stay bytes until they are checked.**  Listing output and folder names are read as buffers and sorted with a byte comparison.  JavaScript's own string sort gives another order for some characters.  A path with an LF byte, or one that does not survive decoding and encoding again, stops the computation.  Contract names get the same check.

**Only the four `GIT_*_PATHSPECS` variables are removed from git's environment.**  With `GIT_LITERAL_PATHSPECS` set, git ignores the exclusion without an error.  Every other git setting stays as it is, because fixing one would change the version 2 bytes.

**Git output has no size limit, and stderr is never hashed.**  Node stops at 1 MB of output by default.  Git writes line-ending warnings to stderr on Windows.

## Interface with the record writer

- The computation runs after the fields are checked and before the temp file is created.  Refused input starts no git process.
- Other kinds and `--update` start no git process.
- `--update` prints `fingerprint: none` when the code record holds none.
- On failure the script prints this line on stdout.  It replaces the `fingerprint: none, …` line of `0118_01_script-lifecycle-stage-records`, which goes away:

```
fingerprint: omitted (<reason>)
```

The reason is one line.  A path in it is written as a JSON string.

## Failure

Any error during the computation becomes a reason.  None stops the record write.

A missing contract file or a missing untracked file is hashed as `<absent>`.  Any other read error is a failure.  An untracked nested git repository is one of these: git lists it as a folder.

## Tests

Each case builds a temporary git repository.  The cases ignore the user's own git settings and stop git from looking above the temporary folder.

- The expected digests come from the test's own code.  It runs the reference's literal commands, with one `:(literal)` argument per path.
- For the large set that call is impossible on Windows.  There no path is a parent folder of another, and the test joins the output of one literal call per path.
- `git mktree` and `git commit-tree` create the LF and invalid UTF-8 names.  Windows cannot hold such files, but the diff still lists them as deleted.
- A preloaded file edits another tracked file right after the first listing, for the case "path list changed".
- The fields recorded by a real older marker must give its recorded `footprintDigest` and `value`.
