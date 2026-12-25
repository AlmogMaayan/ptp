"use strict";

/**
 * ptp-code-fingerprint.js
 *
 * DERIVED SURFACE. The rules are owned by the `review-loop` requirement "The code review-convergence
 * marker carries a content fingerprint". Where it disagrees with this file, it wins.
 *
 * Computes the version 2 `fingerprint` of a `kind = code` review marker. It has no command line:
 * `ptp-stage-record.js` calls it, and its cases run through that script's `--self-test`.
 *
 * Plain Node, zero dependencies, no network.
 */

const fs = require("fs");
const path = require("path");
const cp = require("child_process");
const crypto = require("crypto");

const DOMAIN = "ptp-code-fingerprint/2";
const FIXED_CONTRACT = ["design.md", "proposal.md", "tasks.md"];
// The path arguments of the git calls. They drop every `openspec/changes/<id>/stages/` folder: `**/`
// also matches at the repository root, and `*` matches one folder name, so archived records stay in.
const PATHS = ["--", ".", ":(exclude,glob)**/openspec/changes/*/stages/**"];
// With one of these set, git reads the exclusion another way, or ignores it without an error.
const PATHSPEC_VARIABLES = [
  "GIT_LITERAL_PATHSPECS",
  "GIT_GLOB_PATHSPECS",
  "GIT_NOGLOB_PATHSPECS",
  "GIT_ICASE_PATHSPECS",
];

const sha256 = (data) => crypto.createHash("sha256").update(data).digest("hex");

function footprintDigest(footprint) {
  const groups = [
    ["T", footprint.codeTracked],
    ["U", footprint.codeUntracked],
    ["C", footprint.contract],
  ];
  return sha256(groups.flatMap(([tag, list]) => list.map((p) => tag + "\0" + p)).join("\n"));
}

function compositeValue(inputs) {
  return sha256(
    [
      DOMAIN,
      inputs.baseBranch,
      inputs.mergeBase,
      inputs.footprintDigest,
      inputs.trackedDigest,
      inputs.untrackedDigest,
      inputs.contractDigest,
    ].join("\n")
  );
}

// --- git ------------------------------------------------------------------------------------------

// Every other git setting stays as it is, because fixing one would change the version 2 bytes.
function gitEnvironment() {
  const env = Object.assign({}, process.env);
  for (const name of Object.keys(env)) {
    if (PATHSPEC_VARIABLES.includes(name.toUpperCase())) delete env[name];
  }
  return env;
}

// Git output has no size limit. Node's own limit is 1 MB.
const runGit = (cwd, args) => cp.spawnSync("git", args, { cwd, env: gitEnvironment(), maxBuffer: Infinity });

// Git's own words for a failed command: the first `fatal:` or `error:` line, which skips warnings.
function complaint(result) {
  const lines = String(result.stderr).trim().split(/\r?\n/);
  return lines.find((line) => /^(fatal|error):/.test(line)) || lines[0] || "exit " + result.status;
}

// Only stdout is returned, so a warning on stderr is never hashed.
function git(cwd, args) {
  const result = runGit(cwd, args);
  if (result.error) throw new Error("git cannot be started: " + result.error.message);
  if (result.status !== 0) throw new Error("git " + args[0] + " failed: " + complaint(result));
  return result.stdout;
}

const gitLine = (cwd, args) => git(cwd, args).toString("utf8").replace(/\r?\n$/, "");

function baseBranchOf(root) {
  for (const name of ["master", "main"]) {
    if (runGit(root, ["rev-parse", "--verify", "--quiet", "refs/heads/" + name]).status === 0) return name;
  }
  throw new Error("no local master or main branch");
}

// `git merge-base` says nothing when the two share no commit, so the reason names it.
function mergeBaseOf(root, baseBranch) {
  try {
    return gitLine(root, ["merge-base", "HEAD", baseBranch]);
  } catch (e) {
    throw new Error("no merge base of HEAD and " + baseBranch + ": " + e.message);
  }
}

// --- paths ----------------------------------------------------------------------------------------

// The text of a path. The marker's JSON and its LF-joined lines cannot hold every byte string git
// allows, and such a path stops the computation.
function textOf(bytes) {
  const text = bytes.toString("utf8");
  if (bytes.includes(10)) throw new Error("path holds an LF byte: " + JSON.stringify(text));
  if (!Buffer.from(text, "utf8").equals(bytes)) throw new Error("path is not valid UTF-8: " + JSON.stringify(text));
  return text;
}

// Paths stay bytes until here, because JavaScript's own string order differs from the byte order.
function sortedPaths(list) {
  list.sort(Buffer.compare);
  return [...new Set(list.map(textOf))];
}

// The sorted paths of one NUL-delimited git listing, under the path rule.
function listed(root, args) {
  const out = git(root, args.concat(PATHS));
  const paths = [];
  let start = 0;
  for (let end = out.indexOf(0); end !== -1; end = out.indexOf(0, start)) {
    paths.push(out.subarray(start, end));
    start = end + 1;
  }
  return sortedPaths(paths);
}

// Whether the error says that the path does not exist. Any other read error stops the computation.
const isMissing = (e) => e.code === "ENOENT" || e.code === "ENOTDIR";

// The change folder's review contract set: the three fixed names, present or not, and every
// `specs/**/spec.md`. Links to folders are not followed.
function contractOf(folder) {
  const found = FIXED_CONTRACT.map((name) => Buffer.from(name));
  const prefix = Buffer.from(folder + "/");
  const walk = (relative) => {
    let entries;
    try {
      entries = fs.readdirSync(Buffer.concat([prefix, relative]), { withFileTypes: true, encoding: "buffer" });
    } catch (e) {
      if (e.code === "ENOENT") return;
      throw new Error("cannot list " + JSON.stringify(String(relative)) + ": " + e.code);
    }
    for (const entry of entries) {
      const child = Buffer.concat([relative, Buffer.from("/"), entry.name]);
      if (entry.isDirectory()) walk(child);
      else if (String(entry.name) === "spec.md") found.push(child);
    }
  };
  walk(Buffer.from("specs"));
  return sortedPaths(found);
}

// --- the digests ----------------------------------------------------------------------------------

// The untracked listing names a folder only for a nested repository, which has no bytes to hash.
function rejectFolders(paths) {
  const nested = paths.find((p) => p.endsWith("/"));
  if (nested) throw new Error("untracked folder, likely a nested repository: " + JSON.stringify(nested));
}

// `<name>\0<digest of the bytes of the file>`, or `<name>\0<absent>` for a file that does not exist.
function fileLine(name, file) {
  let digest;
  try {
    digest = sha256(fs.readFileSync(file));
  } catch (e) {
    if (!isMissing(e)) throw new Error("cannot read " + JSON.stringify(name) + ": " + e.code);
    digest = "<absent>";
  }
  return name + "\0" + digest;
}

const fileDigest = (base, names) => sha256(names.map((name) => fileLine(name, path.join(base, name))).join("\n"));

function capture(folder) {
  const root = gitLine(folder, ["rev-parse", "--show-toplevel"]);
  const baseBranch = baseBranchOf(root);
  const mergeBase = mergeBaseOf(root, baseBranch);
  const trackedListing = ["diff", "--no-renames", "--name-only", "-z", mergeBase];
  const codeTracked = listed(root, trackedListing);
  const codeUntracked = listed(root, ["ls-files", "--others", "--exclude-standard", "-z", "--full-name"]);
  rejectFolders(codeUntracked);
  const footprint = { codeTracked, codeUntracked, contract: contractOf(folder) };

  // One call of fixed length, so any number of paths fits and git keeps its own file order. It takes
  // the path rule of the listing, so it covers exactly the listed paths.
  const diffArgs = ["diff", "--no-renames", "--no-ext-diff", "--no-textconv", "--no-color", mergeBase].concat(PATHS);
  let diff = "";
  if (codeTracked.length) {
    diff = git(root, diffArgs);
    // The diff takes the path rule, not the list, so another process may have changed what it covers.
    if (JSON.stringify(listed(root, trackedListing)) !== JSON.stringify(codeTracked)) {
      throw new Error("the changed tracked paths changed during the run");
    }
  }

  const inputs = {
    baseBranch,
    mergeBase,
    footprintDigest: footprintDigest(footprint),
    trackedDigest: sha256(diff),
    untrackedDigest: fileDigest(root, codeUntracked),
    contractDigest: fileDigest(folder, footprint.contract),
  };
  return { version: 2, algorithm: "sha256", value: compositeValue(inputs), footprint, inputs };
}

// Returns `{ fingerprint }`, or `{ reason }` with one line that says why none can be computed for the
// change folder. It never throws, and there is no partial fingerprint.
function computeFingerprint(folder) {
  try {
    return { fingerprint: capture(folder) };
  } catch (e) {
    return { reason: String(e.message).replace(/\s*[\r\n]+\s*/g, " ") };
  }
}

module.exports = { computeFingerprint, footprintDigest, compositeValue };
