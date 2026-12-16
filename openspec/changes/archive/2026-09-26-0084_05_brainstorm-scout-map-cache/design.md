The spec deltas own the rules. "The pre-step" is the *Brainstorm scout pre-step* in `skills/ptp-run-at-model/references/scout-prestep.md` (0084_03). "The gate" is its § *The scout gate* (0084_04_01).

## Decisions

- **Location.** The cache lives at `openspec/scout-cache/` under the resolved workspace root.
  - It sits beside `openspec/changes/`, so `/ptp:archive` never moves it (`skills/ptp-telemetry/references/2-store-layout.md:21-27`).
  - Every `store` reconciles `openspec/scout-cache/.gitignore` to hold the managed line `*`, idempotently and preserving other lines (`2-store-layout.md:33-45`).
- **Entry.** `<epic>` is the four-digit epic segment (`ptp-change-selector` §1). Each entry has two files:
  - `<epic>.md` holds the persisted map lines.
  - `<epic>.json` holds `{"version":1,"files":{"<path>":"<sha256hex>"|null}}`, with paths in first-citation order.
- **Citations.** Each match of 0084_03's `[\w./\\:-]+:\d+`, minus its trailing `:<digits>`, is a cited path. Relative paths resolve against `--workspace`. Keys are deduplicated, use forward slashes, and are workspace-relative, or absolute when outside the workspace.
- **Change-folder drop.** Before persisting, `store` drops every line that cites a key starting with `openspec/changes/`. The diff and the manifest see only the persisted lines.
- **Hash.** sha256 over the UTF-8 content after CRLF→LF normalization. A missing or unreadable file hashes as `null`.
- **Writes.** Per file, a temp file in the same directory, then `fs.renameSync`; the pair is not atomic, which an index tolerates. The last writer wins. Nothing is deleted.
- **Pre-step pointer.** Immediately before the pre-step's scout-spawn step, insert one line, the only edit to `scout-prestep.md`: `With a change id, consult the scout map cache per \`references/scout-map-cache.md\` around this spawn.`
- **`references/scout-map-cache.md`.** The file opens with `> Loaded from references/scout-prestep.md when: the brainstorm scout pre-step runs with a change id.` It owns this order:
  1. The epic is the first four digits of the change id the invoking command resolved. A missing change id, or one with no `^\d{4}_` prefix, means no cache call at all.
  2. Run `lookup` before the spawn. The script is named relative to the ptp checkout, like the check.
  3. On `hit`, append a `Prior map — INDEX, re-verify every line` section, holding the cached map verbatim, to the **scout's** spawn prompt only, never to part (i) or any main-run prompt. On `miss` or `invalidated`, spawn the scout cold.
  4. The scout always runs. Run `store --map <the checked temp file>` only after the check exits 0.
  5. Print `scout map cache: <state>; +<added>/-<removed>`. On a non-zero cache exit, print `scout map cache skipped: <code>` and spawn cold or skip the store; never STOP or retry.
- **Agent.** `agents/ptp-brainstorm-scout.md` `## Inputs` gains one optional prior-map bullet (index only; re-verify, drop or correct each line).

## Interfaces

`node scripts/ptp-scout-map-cache.js lookup --workspace <root> --epic <NNNN>` exits 0 and prints `{"ok":true,"state":"hit"|"miss"|"invalidated","map":"openspec/scout-cache/<NNNN>.md"|null,"changed":[<key>…]}`.
- Either entry file missing gives `miss`, with `map: null`.
- Unparsable JSON gives `invalidated`, with `changed: []`.
- Any hash mismatch gives `invalidated`, and `changed` lists the mismatched keys in manifest order.

`node scripts/ptp-scout-map-cache.js store --workspace <root> --epic <NNNN> --map <file>` exits 0 and prints `{"ok":true,"previous":<bool>,"added":[…],"removed":[…],"dropped":<n>,"files":<n>,"gitignore":"created"|"updated"|"unchanged"}`.
- `added` and `removed` are order-preserving set differences of the trimmed, non-blank persisted lines against the prior `<epic>.md`.

Usage errors exit 2, with empty stdout and stderr `{"code":…}`:
- `bad-args`: an unknown subcommand, a missing flag, or an `--epic` that does not match `^\d{4}$`.
- `map-unreadable`: the `--map` file cannot be read.

**`tests/cli/scout-map-cache.json`** runs `"script": "scripts/ptp-scout-map-cache.js"` with `cwd` `.` and `--workspace .`. `H(x)` is the sha256 hex of `x`, computed with `node -e` when the fixture is authored.

| Case | Tree | Expect |
|---|---|---|
| `lookup-miss` | `openspec/` only | `state:"miss"`, `map:null` |
| `lookup-hit` | `src/a.js`=`a\n`, entry `{src/a.js:H("a\n")}` | `state:"hit"`, `changed:[]` |
| `lookup-hit-crlf` | `src/a.js`=`a\r\n`, same entry | `state:"hit"` |
| `lookup-invalidated-hash` | `src/a.js`=`b\n`, same entry | `state:"invalidated"`, `changed:["src/a.js"]` |
| `lookup-invalidated-missing` | entry `{src/gone.js:H("a\n")}` | `state:"invalidated"`, `changed:["src/gone.js"]` |
| `store-first` | `src/a.js`, map `- entry: x — src/a.js:1` | `previous:false`, `files:1`, `gitignore:"created"` |
| `store-rerun-diff` | prior entry plus a map with one line swapped | `previous:true`, one `added`, one `removed` |
| `store-drops-change-folder` | map citing `src/a.js:1` and `openspec/changes/0084_05_x/brainstorm.md:3` | `dropped:1`, `files:1` |
| `bad-epic` | `--epic 84` | exit 2, `stderrCode:"bad-args"` |
| `store-missing-map` | no map file | exit 2, `stderrCode:"map-unreadable"` |

**`skills/ptp-run-at-model/behavior-tests.md`** (0084_03's file) gains:
- With `"file": "references/scout-prestep.md"`: an `ordered` assertion `## Brainstorm scout pre-step`, then `references/scout-map-cache\.md`, then `## Spawn-site audit verdict`.
- With `"file": "references/scout-map-cache.md"`, `requires` for `Prior map — INDEX, re-verify every line`, `never to part \(i\)`, `scout always runs`, `only after the check exits 0`, `scout map cache skipped`, `no cache call` and `ptp-scout-map-cache\.js`.
- Two four-label pressure sections:
  - a hit tempts skipping the scout;
  - a hit tempts handing the cached map to the main run.

**Release.** If `.claude-plugin/plugin.json` reads `0.19.0`, set both manifests to `0.20.0` and insert a `| **0.20.0** |` README changelog row above the 0.19.0 row. Otherwise keep the current version and add a "(0084_05)" sentence to its row.
