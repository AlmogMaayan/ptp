#!/usr/bin/env node
"use strict";

/**
 * ptp-stage-record.js
 *
 * DERIVED SURFACE. The stage-record family is owned by the `stage-records` spec (shapes and states),
 * `skills/ptp-review-loop/SKILL.md` (the review marker) and the writers that call this script. Where
 * they disagree with this file, they win.
 *
 * Writes `<folder>/stages/<kind>.json`. The record's fields are one JSON object on stdin; this script
 * adds `kind` and `timestamp`, checks every field and replaces the file through a temporary file. The
 * folder must exist; only `stages/` is created. `--update` changes only the passed fields of an
 * existing record.
 *
 * To a `code` record written without `--update` it adds the `fingerprint` that
 * `ptp-code-fingerprint.js` computes, never one from the caller. When none can be computed it leaves
 * the field out, prints `fingerprint: omitted (<reason>)` and still exits 0. `--update` keeps the
 * recorded fingerprint, or its absence, and prints `fingerprint: none` for a code record without one.
 *
 * The job `tally` adds and merges the review counts given as one JSON object on stdin. It prints the
 * `reviewTally` object as one JSON line, or the caption and the table with `--table`. It judges
 * nothing, changes no count and writes no file. The `review-cycle-tally` spec owns its rules, the
 * `review-tally-format` spec the table, and
 * `skills/ptp-review-loop/references/review-tally-table.md` the entry forms.
 *
 * Usage: node scripts/ptp-stage-record.js write --folder <absolute folder> --kind <kind> [--update]
 *        node scripts/ptp-stage-record.js tally [--table]
 *        node scripts/ptp-stage-record.js --self-test
 *
 * Exit codes: 0 written or printed, 1 not (one-line reason on stderr) or self-test failure,
 * 2 usage error (one-line reason on stderr).
 *
 * Plain Node, zero dependencies, no network.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const cp = require("child_process");
const { computeFingerprint } = require("./ptp-code-fingerprint.js");

const REVIEW_KINDS = ["brainstorm", "plan", "code"];
const REVIEWERS = ["ptp", "codex"];
const SEVERITIES = ["low", "medium", "high", "critical"];
const GATE_STATES = [
  "BOTH_PHASES_DONE",
  "PHASE1_DONE_CODEX_SKIPPED",
  "PHASE1_CAP",
  "PHASE2_CAP",
  "LOOP_DONE",
  "LOOP_CAP",
];
const COUNTERS = [
  "cycles",
  "found",
  "accepted",
  "rejected",
  "belowThreshold",
  "droppedManual",
  "fixed",
  "capped",
];
const REFUSED_FIELDS = ["kind", "timestamp", "fingerprint"];

// --- value shapes: each returns true when the value is accepted -----------------------------------

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isString = (v) => typeof v === "string";
const isText = (v) => isString(v) && v !== "";
const isBoolean = (v) => typeof v === "boolean";
const isCount = (v) => Number.isInteger(v) && v >= 0;
const hasExactKeys = (v, keys) =>
  isObject(v) && Object.keys(v).length === keys.length && keys.every((k) => Object.keys(v).includes(k));
const isPair = (v) => hasExactKeys(v, ["model", "effort"]) && isText(v.model) && isText(v.effort);

function isReviewers(v) {
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    new Set(v).size === v.length &&
    v.every((r) => REVIEWERS.includes(r))
  );
}

function isTally(v) {
  return (
    isObject(v) &&
    Object.keys(v).every(
      (name) => REVIEWERS.includes(name) && hasExactKeys(v[name], COUNTERS) && COUNTERS.every((c) => isCount(v[name][c]))
    )
  );
}

function isReviewDispatch(v) {
  if (!isObject(v)) return false;
  const names = Object.keys(v);
  if (names.length === 1 && names[0] === "fix") return isPair(v.fix);
  return names.length > 0 && names.every((n) => REVIEWERS.includes(n) && isPair(v[n]));
}

function isTestEntry(v) {
  if (hasExactKeys(v, ["task", "test", "red", "green"])) {
    return [v.task, v.test, v.red, v.green].every(isText);
  }
  return (
    hasExactKeys(v, ["task", "exempt", "reader"]) &&
    isText(v.task) &&
    v.exempt === "prose contract" &&
    isText(v.reader)
  );
}

function isTests(v) {
  return Array.isArray(v) && v.every(isTestEntry) && new Set(v.map((e) => e.task)).size === v.length;
}

// --- the field table ------------------------------------------------------------------------------

const REVIEW_FIELDS = {
  reviewers: isReviewers,
  iterations: (v) => Number.isInteger(v) && v >= 1,
  minSeverity: (v) => SEVERITIES.includes(v),
  dispatch: isReviewDispatch,
  reviewTally: isTally,
};

const AUTHORING = { states: ["completed"], fields: { dispatch: isPair } };

const KINDS = {
  brainstorm: { states: ["converged", "cap-reached"], fields: REVIEW_FIELDS },
  plan: { states: ["converged", "cap-reached"], fields: REVIEW_FIELDS },
  code: {
    states: ["converged", "cap-reached"],
    fields: Object.assign({ gateState: (v) => GATE_STATES.includes(v) }, REVIEW_FIELDS),
  },
  apply: {
    states: ["completed", "blocked", "failed"],
    fields: {
      tasksChecked: isCount,
      tasksTotal: isCount,
      validationPassed: isBoolean,
      writer: isText,
      dispatch: isPair,
      tests: isTests,
    },
  },
  archive: {
    states: ["archived"],
    fields: {
      archivedTo: (v) => isText(v) && !path.posix.isAbsolute(v) && !path.win32.isAbsolute(v),
      specsSynced: isBoolean,
      writer: isText,
      dispatch: isPair,
    },
  },
  "opus-recut": {
    states: ["split", "declined", "fallback", "failed", "not-needed"],
    fields: { reason: isText, effortLine: isString, opusParent: isString },
  },
  "brainstorm-run": AUTHORING,
  "plan-run": AUTHORING,
};

// Returns the reason the passed fields are refused, or null. `record` is what would be written.
function checkFields(kind, passed, record) {
  const { states, fields } = KINDS[kind];
  for (const name of Object.keys(passed)) {
    const value = passed[name];
    if (REFUSED_FIELDS.includes(name)) return "field " + name + " must not be passed";
    if (name === "terminalState") {
      if (!states.includes(value)) return "terminalState must be one of " + states.join(", ");
      continue;
    }
    if (!Object.prototype.hasOwnProperty.call(fields, name)) return "field " + name + " does not belong to kind " + kind;
    if (!fields[name](value)) return "field " + name + " has a value of the wrong shape";
  }
  if (!Object.prototype.hasOwnProperty.call(record, "terminalState")) return "terminalState is missing";
  return checkPairs(kind, passed, record);
}

// The rules about two fields, run when at least one of the two was passed.
function checkPairs(kind, passed, record) {
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const touched = (a, b) => has(passed, a) || has(passed, b);
  if (REVIEW_KINDS.includes(kind)) {
    const reviewers = Array.isArray(record.reviewers) ? record.reviewers : [];
    if (has(record, "reviewTally") && touched("reviewTally", "reviewers")) {
      const names = isObject(record.reviewTally) ? Object.keys(record.reviewTally) : [];
      if (names.length !== reviewers.length || !names.every((n) => reviewers.includes(n))) {
        return "field reviewTally must have the same keys as reviewers";
      }
    }
    if (has(record, "dispatch") && touched("dispatch", "reviewers")) {
      const names = isObject(record.dispatch) ? Object.keys(record.dispatch) : [];
      const fixOnly = names.length === 1 && names[0] === "fix";
      if (!fixOnly && !names.every((n) => reviewers.includes(n))) {
        return "field dispatch names a reviewer that is not in reviewers";
      }
    }
  }
  if (kind === "opus-recut" && has(record, "opusParent") && touched("opusParent", "terminalState") && record.terminalState !== "split") {
    return "field opusParent belongs only to the state split";
  }
  return null;
}

// --- writing --------------------------------------------------------------------------------------

class UsageError extends Error {}

function parseArgs(argv) {
  if (argv[0] !== "write") throw new UsageError("unknown job: " + (argv[0] || "(none)"));
  const options = { update: false };
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === "--update") {
      options.update = true;
      continue;
    }
    const match = /^--(folder|kind)(?:=([\s\S]*))?$/.exec(argv[i]);
    if (!match) throw new UsageError("unknown flag: " + argv[i]);
    let value = match[2];
    if (value === undefined && i + 1 < argv.length && !argv[i + 1].startsWith("--")) value = argv[++i];
    if (!value) throw new UsageError("missing value for --" + match[1]);
    options[match[1]] = value;
  }
  if (!options.folder) throw new UsageError("missing value for --folder");
  if (!options.kind) throw new UsageError("missing value for --kind");
  if (!Object.prototype.hasOwnProperty.call(KINDS, options.kind)) throw new UsageError("unknown kind: " + options.kind);
  if (!path.isAbsolute(options.folder)) throw new UsageError("--folder must be an absolute path");
  return options;
}

const parseJson = (text) => JSON.parse(text.replace(/^\uFEFF/, ""));

function readPassed() {
  let passed;
  try {
    passed = parseJson(fs.readFileSync(0, "utf8"));
  } catch (e) {
    throw new Error("stdin is not valid JSON: " + e.message);
  }
  if (!isObject(passed)) throw new Error("stdin must hold one JSON object");
  return passed;
}

function newRecord(kind, passed, timestamp) {
  const head = { kind };
  if (Object.prototype.hasOwnProperty.call(passed, "terminalState")) head.terminalState = passed.terminalState;
  head.timestamp = timestamp;
  return Object.assign(head, passed, { kind, timestamp });
}

// The record `--update` may change: an object that names this kind and holds a known state.
function readUsable(target, kind) {
  let record = null;
  try {
    record = parseJson(fs.readFileSync(target, "utf8"));
  } catch (e) {
    record = null;
  }
  if (!isObject(record) || record.kind !== kind || !KINDS[kind].states.includes(record.terminalState)) {
    throw new Error("no usable " + kind + " record to update");
  }
  return record;
}

// Writes a new temporary file beside the target and renames it over the target. On an error it removes
// only the file it created.
function replaceFile(target, data) {
  const temporary = target + "." + process.pid + "-" + Math.random().toString(36).slice(2, 8) + ".tmp";
  const handle = fs.openSync(temporary, "wx");
  try {
    try {
      fs.writeFileSync(handle, data);
    } finally {
      fs.closeSync(handle);
    }
    fs.renameSync(temporary, target);
  } catch (e) {
    fs.rmSync(temporary, { force: true });
    throw e;
  }
}

function write(options) {
  const passed = readPassed();
  let isFolder = false;
  try {
    isFolder = fs.statSync(options.folder).isDirectory();
  } catch (e) {
    isFolder = false;
  }
  if (!isFolder) throw new Error("folder does not exist: " + options.folder);

  const stages = path.join(options.folder, "stages");
  const target = path.join(stages, options.kind + ".json");
  const timestamp = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const record = options.update
    ? Object.assign(readUsable(target, options.kind), passed, { timestamp })
    : newRecord(options.kind, passed, timestamp);

  const reason = checkFields(options.kind, passed, record);
  if (reason) throw new Error(reason);

  // Right before the write, so it describes the files as the record is made. Refused input and
  // `--update` start no git process.
  let omitted = null;
  if (options.kind === "code" && !options.update) {
    const computed = computeFingerprint(options.folder);
    if (computed.reason === undefined) record.fingerprint = computed.fingerprint;
    else omitted = computed.reason;
  }

  try {
    fs.mkdirSync(stages);
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
  }
  replaceFile(target, JSON.stringify(record, null, 2) + "\n");

  process.stdout.write("record written: " + target + "\n");
  if (omitted !== null) {
    process.stdout.write("fingerprint: omitted (" + omitted + ")\n");
  } else if (options.kind === "code" && !Object.prototype.hasOwnProperty.call(record, "fingerprint")) {
    process.stdout.write("fingerprint: none\n");
  }
}

// --- the tally ------------------------------------------------------------------------------------

const OUTCOMES = ["droppedManual", "belowThreshold", "rejected", "accepted"];
const ITERATION_COUNTERS = ["found"].concat(OUTCOMES);

const ENTRY_FORMS = [
  { keys: ["reviewer", "iterations", "fixed", "capped"], matches: (e) => Array.isArray(e.iterations) },
  { keys: ["reviewTally"], matches: (e) => isObject(e.reviewTally) && Object.keys(e.reviewTally).length > 0 },
  { keys: ["reviewer", "skipped"], matches: (e) => isText(e.skipped) },
  { keys: ["reviewer", "unknown"], matches: (e) => e.unknown === true },
];

// An unknown count is null, and adding one gives null.
const known = (v) => (isCount(v) ? v : null);
const add = (a, b) => (a === null || b === null ? null : a + b);
const countersOf = (valueOf) => Object.fromEntries(COUNTERS.map((c) => [c, valueOf(c)]));

function checkEntry(entry, number) {
  const has = (form) => Object.keys(entry).every((key) => form.keys.includes(key)) && form.matches(entry);
  if (!isObject(entry) || !ENTRY_FORMS.some(has)) throw new Error("entry " + number + " has none of the four forms");
  const names = entry.reviewTally === undefined ? [entry.reviewer] : Object.keys(entry.reviewTally);
  if (!names.every((name) => REVIEWERS.includes(name))) {
    throw new Error("entry " + number + " has a reviewer other than " + REVIEWERS.join(" or "));
  }
}

function checkSum(label, values, notices) {
  if (!isObject(values) || !ITERATION_COUNTERS.every((c) => isCount(values[c]))) return;
  const sum = OUTCOMES.reduce((total, c) => total + values[c], 0);
  if (sum !== values.found) {
    notices.push("tally notice: " + label + ": found " + values.found + ", but the four outcomes add up to " + sum);
  }
}

// The rows one entry gives, each { reviewer, skipped } or { reviewer, counts }.
function entryRows(entry, notices) {
  const { reviewer } = entry;
  if (entry.reviewTally !== undefined) {
    return Object.keys(entry.reviewTally).map((name) => {
      const values = entry.reviewTally[name];
      checkSum(name, values, notices);
      return { reviewer: name, counts: countersOf((c) => (isObject(values) ? known(values[c]) : null)) };
    });
  }
  if (entry.skipped !== undefined) return [{ reviewer, skipped: entry.skipped }];
  if (entry.unknown !== undefined) return [{ reviewer, counts: countersOf(() => null) }];
  entry.iterations.forEach((values, i) => checkSum(reviewer + " iteration " + (i + 1), values, notices));
  const counts = countersOf((c) => {
    if (c === "cycles") return entry.iterations.length;
    if (!ITERATION_COUNTERS.includes(c)) return known(entry[c]);
    return entry.iterations.reduce((total, values) => add(total, isObject(values) ? known(values[c]) : null), 0);
  });
  return [{ reviewer, counts }];
}

// One row per reviewer, in the order in which each first appears.
function mergeEntries(entries, notices) {
  const rows = new Map();
  for (const row of [].concat(...entries.map((entry) => entryRows(entry, notices)))) {
    const old = rows.get(row.reviewer);
    if (!old || !old.counts) rows.set(row.reviewer, old && !row.counts ? old : row);
    else if (row.counts) old.counts = countersOf((c) => add(old.counts[c], row.counts[c]));
  }
  return Array.from(rows.values());
}

function tallyLine(rows) {
  const ran = rows.filter((row) => row.counts);
  if (ran.length === 0) throw new Error("no reviewTally: no reviewer ran");
  for (const { reviewer, counts } of ran) {
    const missing = COUNTERS.find((c) => counts[c] === null);
    if (missing) throw new Error("no reviewTally: " + reviewer + " " + missing + " is unknown");
  }
  return JSON.stringify(Object.fromEntries(ran.map((row) => [row.reviewer, row.counts]))) + "\n";
}

const COLUMNS = [
  ["Cycles", "cycles"],
  ["Found", "found"],
  ["Accepted", "accepted"],
  ["Rejected", "rejected"],
  ["Below threshold", "belowThreshold"],
  ["Fixed", "fixed"],
  ["Capped", "capped"],
];

// A backslash before a `|` is doubled, or it would undo the escape.
const cell = (text) => text.replace(/\r\n|[\r\n]/g, " ").replace(/(\\*)\|/g, "$1$1\\|");
const line = (cells) => "| " + cells.join(" | ") + " |";

function tallyTable(change, terminalState, rows) {
  const caption = "Review tally: " + change + " \u2014 " + terminalState + "\n\n";
  if (rows.length === 0) return caption + "None\n";
  const lines = [line(["Reviewer"].concat(COLUMNS.map(([title]) => title))), line([":---"].concat(COLUMNS.map(() => "---:")))];
  for (const { reviewer, skipped, counts } of rows) {
    const label = counts ? reviewer : cell(reviewer + " \u2014 skipped (" + skipped + ")");
    const values = COLUMNS.map(([, c]) => (counts ? (counts[c] === null ? "unknown" : counts[c]) : "\u2014"));
    lines.push(line([label].concat(values)));
  }
  const totals = COLUMNS.map(([, c]) => {
    const numbers = rows.filter((row) => row.counts && row.counts[c] !== null).map((row) => row.counts[c]);
    return numbers.length === 0 ? "unknown" : numbers.reduce(add);
  });
  const partial = rows.some((row) => !row.counts || COLUMNS.some(([, c]) => row.counts[c] === null));
  lines.push(line([partial ? "Total (partial)" : "Total"].concat(totals)));
  return caption + lines.join("\n") + "\n";
}

function tally(flags) {
  const unknownFlag = flags.find((flag) => flag !== "--table");
  if (unknownFlag !== undefined) throw new UsageError("unknown flag: " + unknownFlag);
  const input = readPassed();
  for (const name of flags.length > 0 ? ["change", "terminalState"] : []) {
    if (!isText(input[name])) throw new Error("stdin has no " + name);
  }
  if (!Array.isArray(input.entries)) throw new Error("stdin has no entries list");
  input.entries.forEach((entry, i) => checkEntry(entry, i + 1));
  const notices = [];
  const rows = mergeEntries(input.entries, notices);
  for (const notice of notices) process.stderr.write(notice + "\n");
  process.stdout.write(flags.length > 0 ? tallyTable(input.change, input.terminalState, rows) : tallyLine(rows));
}

function main(argv) {
  if (argv.length === 1 && argv[0] === "--self-test") return selfTest();
  try {
    if (argv[0] === "tally") tally(argv.slice(1));
    else write(parseArgs(argv));
    return 0;
  } catch (e) {
    process.stderr.write(String(e.message).replace(/\s*[\r\n]+\s*/g, " ") + "\n");
    return e instanceof UsageError ? 2 : 1;
  }
}

// --- self-test ------------------------------------------------------------------------------------

function selfTest() {
  const assert = require("assert");
  // The native real path, so git compares it with GIT_CEILING_DIRECTORIES as it is.
  const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "ptp-stage-record-")));
  let count = 0;

  // The git cases ignore the user's own settings, and git never looks above the temporary folder.
  for (const name of Object.keys(process.env)) {
    if (name.toUpperCase().startsWith("GIT_")) delete process.env[name];
  }
  fs.writeFileSync(path.join(root, "gitconfig"), "");
  Object.assign(process.env, {
    GIT_CONFIG_GLOBAL: path.join(root, "gitconfig"),
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CEILING_DIRECTORIES: root,
    XDG_CONFIG_HOME: root,
    GIT_AUTHOR_NAME: "test",
    GIT_AUTHOR_EMAIL: "test@example.invalid",
    GIT_COMMITTER_NAME: "test",
    GIT_COMMITTER_EMAIL: "test@example.invalid",
  });

  const folder = () => fs.mkdtempSync(path.join(root, "change-"));
  const recordPath = (dir, kind) => path.join(dir, "stages", kind + ".json");
  const read = (dir, kind) => JSON.parse(fs.readFileSync(recordPath(dir, kind), "utf8"));
  const run = (args, input, preload, options) =>
    cp.spawnSync(
      process.execPath,
      (preload ? ["--require", preload] : []).concat(__filename, args),
      Object.assign({ input: typeof input === "string" ? input : JSON.stringify(input), encoding: "utf8" }, options)
    );
  const write = (dir, kind, fields, extra, preload, options) =>
    run(["write", "--folder", dir, "--kind", kind].concat(extra || []), fields, preload, options);
  const oneLine = (text) => assert.strictEqual(text.trim().split("\n").length, 1, text);
  const refused = (result, needle) => {
    assert.strictEqual(result.status, 1, result.stdout + result.stderr);
    oneLine(result.stderr);
    if (needle) assert.ok(result.stderr.includes(needle), needle + " not in " + result.stderr);
  };

  const pair = { model: "opus", effort: "high" };
  const tally = Object.fromEntries(COUNTERS.map((c) => [c, 1]));
  const review = {
    terminalState: "converged",
    reviewers: ["ptp", "codex"],
    iterations: 2,
    minSeverity: "medium",
    dispatch: { ptp: pair, codex: pair },
    reviewTally: { ptp: tally, codex: tally },
  };
  const VALID = {
    brainstorm: review,
    plan: Object.assign({}, review, { dispatch: { fix: pair } }),
    code: Object.assign({ gateState: "BOTH_PHASES_DONE" }, review),
    apply: {
      terminalState: "completed",
      tasksChecked: 2,
      tasksTotal: 2,
      validationPassed: true,
      writer: "ptp-apply-agent",
      dispatch: pair,
      tests: [
        { task: "1.1", test: "t", red: "t -> failed: x", green: "t -> passed" },
        { task: "1.2", exempt: "prose contract", reader: "the executor" },
      ],
    },
    archive: {
      terminalState: "archived",
      archivedTo: "openspec/changes/archive/x",
      specsSynced: false,
      writer: "w",
      dispatch: pair,
    },
    "opus-recut": { terminalState: "split", reason: "r", effortLine: "", opusParent: "0001_01_x" },
    "brainstorm-run": { terminalState: "completed", dispatch: pair },
    "plan-run": { terminalState: "completed", dispatch: pair },
  };

  const cases = [];
  const test = (name, body) => cases.push({ name, body });

  test("every kind", () => {
    assert.deepStrictEqual(Object.keys(VALID).sort(), Object.keys(KINDS).sort());
    for (const kind of Object.keys(VALID)) {
      const dir = folder();
      const result = write(dir, kind, VALID[kind]);
      assert.strictEqual(result.status, 0, kind + ": " + result.stderr);
      assert.ok(result.stdout.startsWith("record written: " + recordPath(dir, kind)), result.stdout);
      const record = read(dir, kind);
      assert.match(record.timestamp, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
      assert.deepStrictEqual(Object.keys(record).slice(0, 3), ["kind", "terminalState", "timestamp"]);
      assert.deepStrictEqual(record, Object.assign({ kind, timestamp: record.timestamp }, VALID[kind]));
      assert.deepStrictEqual(fs.readdirSync(path.join(dir, "stages")), [kind + ".json"]);
    }
  });

  test("rejected fields", () => {
    const bad = [
      ["archive", { tests: [] }, "tests"],
      ["apply", { reviewTally: {} }, "reviewTally"],
      ["opus-recut", { dispatch: pair }, "dispatch"],
      ["archive", { terminalState: "completed" }, "terminalState"],
      ["plan-run", { kind: "plan-run" }, "kind"],
      ["plan-run", { timestamp: "2026-01-01T00:00:00Z" }, "timestamp"],
      ["code", { fingerprint: {} }, "fingerprint"],
      ["plan", { gateState: "LOOP_DONE" }, "gateState"],
      ["plan-run", { constructor: 1 }, "constructor"],
      ["plan", { reviewers: [] }, "reviewers"],
      ["plan", { reviewers: ["ptp", "ptp"] }, "reviewers"],
      ["plan", { iterations: 0 }, "iterations"],
      ["plan", { minSeverity: "none" }, "minSeverity"],
      ["code", { gateState: "DONE" }, "gateState"],
      ["plan", { reviewTally: { ptp: { cycles: 1 }, codex: tally } }, "reviewTally"],
      ["plan", { reviewTally: { ptp: tally } }, "reviewTally"],
      ["brainstorm", { reviewers: ["ptp"], reviewTally: { ptp: tally } }, "dispatch"],
      ["plan", { dispatch: { fix: pair, ptp: pair } }, "dispatch"],
      ["apply", { dispatch: { model: "opus" } }, "dispatch"],
      ["apply", { tests: [{ task: "1", test: "t", red: "r" }] }, "tests"],
      ["apply", { tests: [VALID.apply.tests[1], VALID.apply.tests[1]] }, "tests"],
      ["apply", { tasksChecked: -1 }, "tasksChecked"],
      ["apply", { validationPassed: "yes" }, "validationPassed"],
      ["apply", { writer: "" }, "writer"],
      ["archive", { archivedTo: "/abs/path" }, "archivedTo"],
      ["archive", { archivedTo: "C:/abs/path" }, "archivedTo"],
      ["opus-recut", { terminalState: "declined" }, "opusParent"],
    ];
    for (const [kind, change, needle] of bad) {
      const dir = folder();
      refused(write(dir, kind, Object.assign({}, VALID[kind], change)), needle);
      assert.deepStrictEqual(fs.readdirSync(dir), [], needle);
    }
    const dir = folder();
    refused(write(dir, "apply", { tasksTotal: 1 }), "terminalState");
    refused(write(dir, "apply", "[]"), "object");
    refused(write(dir, "apply", "{"), "JSON");
    refused(write(dir, "apply", ""), "JSON");
    assert.deepStrictEqual(fs.readdirSync(dir), []);
  });

  test("usage errors", () => {
    const dir = folder();
    const bad = [
      [],
      ["read"],
      ["write", "--folder", dir, "--kind", "apply", "--force"],
      ["write", "--folder", dir, "--kind"],
      ["write", "--folder", "--kind", "apply"],
      ["write", "--kind", "apply"],
      ["write", "--folder", dir, "--kind", "review"],
      ["write", "--folder", "relative/path", "--kind", "apply"],
    ];
    for (const args of bad) {
      const result = run(args, VALID.apply);
      assert.strictEqual(result.status, 2, args.join(" ") + ": " + result.stderr);
      oneLine(result.stderr);
    }
    assert.deepStrictEqual(fs.readdirSync(dir), []);
    const equals = run(["write", "--folder=" + dir, "--kind=apply"], VALID.apply);
    assert.strictEqual(equals.status, 0, equals.stderr);
  });

  test("missing folder", () => {
    const dir = path.join(root, "absent");
    refused(write(dir, "apply", VALID.apply), "folder");
    assert.ok(!fs.existsSync(dir));
  });

  test("quotes and byte order mark", () => {
    const dir = folder();
    const reason = "it said \"no\", then 'yes' \\ $HOME `x`\nnext";
    const result = write(dir, "opus-recut", "\uFEFF" + JSON.stringify({ terminalState: "declined", reason }));
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(read(dir, "opus-recut").reason, reason);
  });

  test("code record without a fingerprint", () => {
    const result = write(folder(), "code", VALID.code);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.match(result.stdout, /\nfingerprint: omitted \(git rev-parse failed: .*not a git repository.*\)\n$/);
    assert.ok(!write(folder(), "plan", VALID.plan).stdout.includes("fingerprint"));
  });

  const snapshot = (dir, kind) => fs.readFileSync(recordPath(dir, kind));
  const seed = (dir, kind, content) => {
    fs.mkdirSync(path.join(dir, "stages"), { recursive: true });
    fs.writeFileSync(recordPath(dir, kind), content);
  };
  const DAY_OLD = "2026-01-01T00:00:00Z";

  test("partial update", () => {
    const dir = folder();
    const old = Object.assign({ kind: "plan", timestamp: DAY_OLD }, VALID.plan);
    seed(dir, "plan", JSON.stringify(old));
    const result = write(dir, "plan", { terminalState: "cap-reached" }, ["--update"]);
    assert.strictEqual(result.status, 0, result.stderr);
    const record = read(dir, "plan");
    assert.notStrictEqual(record.timestamp, DAY_OLD);
    assert.deepStrictEqual(record, Object.assign({}, old, { terminalState: "cap-reached", timestamp: record.timestamp }));
    assert.strictEqual(write(dir, "plan", { dispatch: { fix: pair } }, ["--update"]).status, 0);
    assert.strictEqual(read(dir, "plan").terminalState, "cap-reached");
    const before = snapshot(dir, "plan");
    refused(write(dir, "plan", { reviewers: ["ptp"] }, ["--update"]), "reviewTally");
    refused(write(dir, "plan", { timestamp: DAY_OLD }, ["--update"]), "timestamp");
    assert.ok(before.equals(snapshot(dir, "plan")));
  });

  test("update keeps unknown and fingerprint fields", () => {
    const dir = folder();
    const old = Object.assign({ kind: "code", timestamp: DAY_OLD }, VALID.code, {
      fingerprint: { version: 1, value: "abc" },
      later: "kept",
    });
    seed(dir, "code", "\uFEFF" + JSON.stringify(old));
    const result = write(dir, "code", { iterations: 3 }, ["--update"]);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.ok(!result.stdout.includes("fingerprint:"), result.stdout);
    const record = read(dir, "code");
    assert.deepStrictEqual(record, Object.assign({}, old, { iterations: 3, timestamp: record.timestamp }));
    seed(dir, "plan", JSON.stringify(Object.assign({ kind: "plan", opusParent: "kept" }, VALID.plan)));
    const other = write(dir, "plan", { terminalState: "cap-reached" }, ["--update"]);
    assert.strictEqual(other.status, 0, other.stderr);
    assert.strictEqual(read(dir, "plan").opusParent, "kept");
  });

  test("update without a usable record", () => {
    const unusable = [
      null,
      "{",
      "[]",
      JSON.stringify({ kind: "brainstorm", terminalState: "converged" }),
      JSON.stringify({ kind: "plan", terminalState: "completed" }),
    ];
    for (const content of unusable) {
      const dir = folder();
      if (content !== null) seed(dir, "plan", content);
      refused(write(dir, "plan", { terminalState: "converged" }, ["--update"]), "no usable plan record to update");
      if (content === null) assert.deepStrictEqual(fs.readdirSync(dir), []);
      else assert.strictEqual(String(snapshot(dir, "plan")), content);
    }
  });

  // Preloaded with --require, so a write fails the same way on every system.
  const preload = (name, source) => {
    const file = path.join(root, name);
    fs.writeFileSync(file, source);
    return file;
  };
  const breakRename = preload(
    "break-rename.js",
    'require("fs").renameSync = () => { throw new Error("rename broke\\nsecond line"); };\n'
  );
  const halfWrite = preload(
    "half-write.js",
    'const fs = require("fs");\nconst real = fs.writeFileSync;\n' +
      "fs.writeFileSync = (file, data, options) => {\n" +
      "  real(file, data.slice(0, data.length >> 1), options);\n" +
      '  throw new Error("disk full");\n};\n'
  );
  const failedWrite = (preloaded, needle) => {
    const dir = folder();
    seed(dir, "apply", "old bytes\n");
    refused(write(dir, "apply", VALID.apply, [], preloaded), needle);
    assert.strictEqual(String(snapshot(dir, "apply")), "old bytes\n");
    assert.deepStrictEqual(fs.readdirSync(path.join(dir, "stages")), ["apply.json"]);
    const empty = folder();
    refused(write(empty, "apply", VALID.apply, [], preloaded), needle);
    assert.deepStrictEqual(fs.readdirSync(path.join(empty, "stages")), []);
  };

  test("failed rename keeps the old file", () => failedWrite(breakRename, "rename broke"));

  test("half-written temporary file is removed", () => failedWrite(halfWrite, "disk full"));

  // --- the code fingerprint -----------------------------------------------------------------------

  const fingerprintModule = () => require("./ptp-code-fingerprint.js");

  // Copied from the code marker of the archived change 0103_01_plan-multiple-opus-recut-input.
  test("older marker digests", () => {
    const { footprintDigest, compositeValue } = fingerprintModule();
    const footprint = {
      codeTracked: ["commands/plan-multiple.md", "skills/ptp-change-selector/SKILL.md"],
      codeUntracked: [],
      contract: [
        "design.md",
        "proposal.md",
        "specs/change-selector/spec.md",
        "specs/plan-multiple/spec.md",
        "tasks.md",
      ],
    };
    const inputs = {
      baseBranch: "master",
      mergeBase: "a2c3b27652d8181ceb20a2293b020badb09e067d",
      footprintDigest: "f99e9b992a56d470d9e5ff041b68412828c03a9d12e31fb6ca95e8db96c67081",
      trackedDigest: "da55f9c3148025be7e780e3d26225e435ba2dddfa489def7455b9e807ea3a212",
      untrackedDigest: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      contractDigest: "229f335083d4fc0a62fdd4baaf46b9cfbda40d2a5f633505954208dca5c9eef2",
    };
    assert.strictEqual(footprintDigest(footprint), inputs.footprintDigest);
    assert.strictEqual(compositeValue(inputs), "1f8158cd4796835255b16d8dc5300181c54178e85cf6633bf50e16ac5b8bd4fe");
  });

  const git = (dir, args, input) => {
    const result = cp.spawnSync("git", args, { cwd: dir, input, maxBuffer: Infinity });
    assert.strictEqual(result.status, 0, "git " + args[0] + ": " + (result.error || result.stderr));
    return result.stdout;
  };
  const gitLine = (dir, args, input) => String(git(dir, args, input)).trim();
  const put = (dir, file, content) => {
    const target = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  };
  const commit = (dir) => {
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "--allow-empty", "-m", "c"]);
  };
  const CHANGE = "openspec/changes/0001_change";
  const SPEC = "specs/cap/spec.md";
  // A repository that tracks `openspec/`, with one committed change folder and the given files.
  const repository = (files, base) => {
    const dir = fs.mkdtempSync(path.join(root, "repo-"));
    git(dir, ["init", "-q", "-b", base || "master"]);
    const contract = {};
    for (const name of ["proposal.md", "design.md", "tasks.md", SPEC]) contract[CHANGE + "/" + name] = name + "\n";
    for (const [file, content] of Object.entries(Object.assign(contract, files))) put(dir, file, content);
    commit(dir);
    return { dir, change: path.join(dir, CHANGE) };
  };
  const fingerprintOf = (change, preload, options) => {
    const result = write(change, "code", VALID.code, [], preload, options);
    assert.strictEqual(result.status, 0, result.stderr);
    const { fingerprint } = read(change, "code");
    assert.ok(fingerprint, result.stdout);
    return fingerprint;
  };

  const sha = (data) => require("crypto").createHash("sha256").update(data).digest("hex");
  const byBytes = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));
  const MARKER = /(^|\/)openspec\/changes\/[^/]+\/stages\//;
  const literalDiff = (dir, mergeBase, paths) =>
    git(
      dir,
      ["diff", "--no-renames", "--no-ext-diff", "--no-textconv", "--no-color", mergeBase, "--"].concat(
        paths.map((p) => ":(literal)" + p)
      )
    );
  // The expected fingerprint, from the literal commands of the requirement. `diffOf` replaces the one
  // scoped diff call where the paths do not fit on a command line.
  const reference = (dir, change, options) => {
    const { base = "master", diffOf = literalDiff } = options || {};
    const mergeBase = gitLine(dir, ["merge-base", "HEAD", base]);
    const listed = (args) =>
      String(git(dir, args))
        .split("\0")
        .filter((p) => p !== "" && !MARKER.test(p))
        .sort(byBytes);
    const codeTracked = listed(["diff", "--no-renames", "--name-only", "-z", mergeBase]);
    const codeUntracked = listed(["ls-files", "--others", "--exclude-standard", "-z", "--full-name"]);
    const specs = [];
    const walk = (relative) => {
      const at = path.join(change, relative);
      if (!fs.existsSync(at)) return;
      for (const entry of fs.readdirSync(at, { withFileTypes: true })) {
        if (entry.isDirectory()) walk(relative + "/" + entry.name);
        else if (entry.name === "spec.md") specs.push(relative + "/" + entry.name);
      }
    };
    walk("specs");
    const contract = ["design.md", "proposal.md", "tasks.md"].concat(specs).sort(byBytes);
    const fileLine = (name, file) => name + "\0" + (fs.existsSync(file) ? sha(fs.readFileSync(file)) : "<absent>");
    const footprint = { codeTracked, codeUntracked, contract };
    const inputs = {
      baseBranch: base,
      mergeBase,
      footprintDigest: sha(
        codeTracked
          .map((p) => "T\0" + p)
          .concat(codeUntracked.map((p) => "U\0" + p), contract.map((p) => "C\0" + p))
          .join("\n")
      ),
      trackedDigest: sha(codeTracked.length ? diffOf(dir, mergeBase, codeTracked) : ""),
      untrackedDigest: sha(codeUntracked.map((p) => fileLine(p, path.join(dir, p))).join("\n")),
      contractDigest: sha(contract.map((p) => fileLine(p, path.join(change, p))).join("\n")),
    };
    const value = sha(["ptp-code-fingerprint/2"].concat(Object.values(inputs)).join("\n"));
    return { version: 2, algorithm: "sha256", value, footprint, inputs };
  };

  test("fingerprint equals the reference commands", () => {
    const { dir, change } = repository({
      "src/staged.txt": "1\n",
      "src/unstaged.txt": "1\n",
      "src/deleted.txt": "1\n",
      "src/old-name.txt": "a line that stays\n",
      "src/caf\u00e9 \u2615.txt": "1\n",
      "src/[ab].txt": "1\n",
      "src/a.txt": "1\n",
    });
    git(dir, ["switch", "-q", "-c", "feature"]);
    put(dir, "src/committed-on-the-branch.txt", "1\n");
    commit(dir);
    put(dir, "src/staged.txt", "2\n");
    git(dir, ["add", "src/staged.txt"]);
    put(dir, "src/unstaged.txt", "2\n");
    fs.rmSync(path.join(dir, "src/deleted.txt"));
    git(dir, ["mv", "src/old-name.txt", "src/new-name.txt"]);
    put(dir, "src/caf\u00e9 \u2615.txt", "2\n");
    put(dir, "src/[ab].txt", "2\n");
    put(dir, "new/untr\u00e4cked [1].txt", "1\n");
    put(dir, CHANGE + "/tasks.md", "- [x] done\n");

    const actual = fingerprintOf(change);
    assert.deepStrictEqual(actual, reference(dir, change));
    for (const name of ["old-name", "new-name", "deleted", "staged", "unstaged", "[ab]", "caf\u00e9"]) {
      assert.ok(actual.footprint.codeTracked.some((p) => p.includes(name)), name);
    }
    assert.ok(!actual.footprint.codeTracked.includes("src/a.txt"));
    assert.deepStrictEqual(actual.footprint.codeUntracked, ["new/untr\u00e4cked [1].txt"]);
  });

  test("byte order of paths", () => {
    // UTF-16 code units put the second name first, UTF-8 bytes put it last.
    const names = ["\uFF21", "\u{1F600}"];
    const files = {};
    for (const name of names) files["t/" + name] = "1\n";
    const { dir, change } = repository(files);
    for (const name of names) {
      put(dir, "t/" + name, "2\n");
      put(dir, "u/" + name, "1\n");
      put(dir, CHANGE + "/specs/" + name + "/spec.md", "1\n");
    }
    const actual = fingerprintOf(change);
    assert.deepStrictEqual(actual.footprint.codeTracked, names.map((n) => "t/" + n));
    assert.deepStrictEqual(actual.footprint.codeUntracked.filter((p) => p.startsWith("u/")), names.map((n) => "u/" + n));
    assert.deepStrictEqual(actual.footprint.contract.slice(3, 5), names.map((n) => "specs/" + n + "/spec.md"));
    assert.deepStrictEqual(actual, reference(dir, change));
  });

  test("main as base branch", () => {
    const { dir, change } = repository({ "a.txt": "1\n" }, "main");
    put(dir, "a.txt", "2\n");
    const actual = fingerprintOf(change);
    assert.strictEqual(actual.inputs.baseBranch, "main");
    assert.deepStrictEqual(actual, reference(dir, change, { base: "main" }));
  });

  const inStages = (footprint) =>
    footprint.codeTracked.concat(footprint.codeUntracked).filter((p) => p.includes("/stages/"));
  const STAGES = CHANGE + "/stages/code.json";
  const SIBLING = "openspec/changes/0002_other/stages/plan.json";

  test("stages folders excluded", () => {
    const { dir, change } = repository({ [STAGES]: "1\n", "src/a.txt": "1\n" });
    put(dir, STAGES, "2\n");
    put(dir, SIBLING, "1\n");
    put(dir, CHANGE + "/stages/deep/untracked.txt", "1\n");
    put(dir, "src/a.txt", "2\n");
    const actual = fingerprintOf(change);
    assert.deepStrictEqual(inStages(actual.footprint), []);
    assert.deepStrictEqual(actual, reference(dir, change));
  });

  test("archived stages kept", () => {
    const archived = "openspec/changes/archive/2026-01-01-done/stages/";
    const { dir, change } = repository({ [archived + "code.json"]: "1\n" });
    put(dir, archived + "code.json", "2\n");
    put(dir, archived + "plan.json", "1\n");
    const actual = fingerprintOf(change);
    assert.deepStrictEqual(actual.footprint.codeTracked, [archived + "code.json"]);
    assert.deepStrictEqual(actual.footprint.codeUntracked, [archived + "plan.json"]);
  });

  test("workspace below the root", () => {
    const below = "products/a/" + CHANGE;
    const { dir } = repository({
      [below + "/tasks.md"]: "t\n",
      [below + "/proposal.md"]: "p\n",
      [below + "/design.md"]: "d\n",
      [below + "/" + SPEC]: "s\n",
      [below + "/stages/plan.json"]: "1\n",
    });
    put(dir, below + "/stages/plan.json", "2\n");
    put(dir, below + "/stages/untracked.txt", "1\n");
    put(dir, "products/a/src.txt", "1\n");
    const change = path.join(dir, below);
    const actual = fingerprintOf(change);
    assert.deepStrictEqual(inStages(actual.footprint), []);
    assert.deepStrictEqual(actual.footprint.codeUntracked, ["products/a/src.txt"]);
    assert.deepStrictEqual(actual, reference(dir, change));
  });

  test("second write gives the same value", () => {
    const { dir, change } = repository({ "src/a.txt": "1\n" });
    put(dir, "src/a.txt", "2\n");
    const first = fingerprintOf(change);
    assert.strictEqual(fingerprintOf(change).value, first.value);
    commit(dir);
    put(dir, "src/a.txt", "3\n");
    const second = fingerprintOf(change);
    assert.strictEqual(fingerprintOf(change).value, second.value);
  });

  test("literal pathspec variable ignored", () => {
    const { dir, change } = repository({ [STAGES]: "1\n", "src/a.txt": "1\n" });
    put(dir, STAGES, "2\n");
    put(dir, SIBLING, "1\n");
    put(dir, "src/a.txt", "2\n");
    const env = Object.assign({}, process.env, { GIT_LITERAL_PATHSPECS: "1" });
    const actual = fingerprintOf(change, undefined, { env });
    assert.deepStrictEqual(inStages(actual.footprint), []);
    assert.deepStrictEqual(actual, reference(dir, change));
  });

  test("large path set", () => {
    const files = {};
    for (let i = 0; i < 260; i++) files["big/" + String(i).padStart(3, "0") + "-" + "n".repeat(126)] = "1\n";
    const names = Object.keys(files);
    assert.ok(names.join(" ").length > 32767);
    const { dir, change } = repository(files);
    for (const name of names) put(dir, name, (name + "\n").repeat(40));
    // No path is a parent folder of another, so the one-path outputs joined are the one-call output.
    let diffLength = 0;
    const diffOf = (at, mergeBase, paths) => {
      const diff = Buffer.concat(paths.map((p) => literalDiff(at, mergeBase, [p])));
      diffLength = diff.length;
      return diff;
    };
    const actual = fingerprintOf(change);
    assert.deepStrictEqual(actual, reference(dir, change, { diffOf }));
    assert.strictEqual(actual.footprint.codeTracked.length, names.length);
    assert.ok(diffLength > 1024 * 1024, String(diffLength));
  });

  test("configured file order", () => {
    const { dir, change } = repository({ "a.txt": "1\n", "b.txt": "1\n", "c.txt": "1\n" });
    for (const name of ["a.txt", "b.txt", "c.txt"]) put(dir, name, "2\n");
    put(dir, ".git/order", "c.txt\nb.txt\na.txt\n");
    git(dir, ["config", "diff.orderFile", path.join(dir, ".git", "order")]);
    const expected = reference(dir, change);
    const mergeBase = expected.inputs.mergeBase;
    const byPath = Buffer.concat(expected.footprint.codeTracked.map((p) => literalDiff(dir, mergeBase, [p])));
    assert.notStrictEqual(expected.inputs.trackedDigest, sha(byPath));
    assert.deepStrictEqual(fingerprintOf(change), expected);
  });

  // Preloaded, so a git call with the given argument throws.
  const forbid = (name, argument) =>
    preload(
      name,
      'const cp = require("child_process");\nconst real = cp.spawnSync;\n' +
        "cp.spawnSync = (command, args, options) => {\n" +
        "  if (args.includes(" + JSON.stringify(argument) + ')) throw new Error("forbidden git call");\n' +
        "  return real(command, args, options);\n};\n"
    );

  test("empty footprint", () => {
    const { dir, change } = repository({ "a.txt": "1\n" });
    const actual = fingerprintOf(change, forbid("no-scoped-diff.js", "--no-ext-diff"));
    assert.deepStrictEqual(actual.footprint.codeTracked, []);
    assert.deepStrictEqual(actual.footprint.codeUntracked, []);
    assert.strictEqual(actual.inputs.trackedDigest, sha(""));
    assert.strictEqual(actual.inputs.untrackedDigest, sha(""));
    assert.deepStrictEqual(actual, reference(dir, change));
  });

  test("missing contract file", () => {
    const { dir, change } = repository({});
    fs.rmSync(path.join(change, "design.md"));
    const actual = fingerprintOf(change);
    assert.ok(actual.footprint.contract.includes("design.md"));
    assert.deepStrictEqual(actual, reference(dir, change));
  });

  test("missing specs folder", () => {
    const { dir, change } = repository({});
    fs.rmSync(path.join(change, "specs"), { recursive: true });
    const actual = fingerprintOf(change);
    assert.deepStrictEqual(actual.footprint.contract, ["design.md", "proposal.md", "tasks.md"]);
    assert.deepStrictEqual(actual, reference(dir, change));
  });

  test("started from a subfolder", () => {
    const { dir, change } = repository({ "src/a.txt": "1\n" });
    put(dir, "src/a.txt", "2\n");
    put(dir, "untracked-at-root.txt", "1\n");
    for (const cwd of [path.join(dir, "src"), root]) {
      assert.deepStrictEqual(fingerprintOf(change, undefined, { cwd }), reference(dir, change));
    }
  });

  // Writes a code record whose fingerprint cannot be computed, and checks the record, the one line and
  // the exit code.
  const omitted = (change, needle, preloaded, options) => {
    const result = write(change, "code", VALID.code, [], preloaded, options);
    assert.strictEqual(result.status, 0, result.stderr);
    const lines = result.stdout.trimEnd().split("\n");
    assert.strictEqual(lines.length, 2, result.stdout);
    assert.strictEqual(lines[0], "record written: " + recordPath(change, "code"));
    assert.match(lines[1], /^fingerprint: omitted \(.+\)$/);
    assert.ok(lines[1].includes(needle), needle + " not in " + lines[1]);
    const record = read(change, "code");
    assert.deepStrictEqual(record, Object.assign({ kind: "code", timestamp: record.timestamp }, VALID.code));
  };

  test("no git", () => {
    const { change } = repository({});
    const env = Object.assign({}, process.env);
    for (const name of Object.keys(env)) if (name.toUpperCase() === "PATH") delete env[name];
    env.PATH = folder();
    omitted(change, "git cannot be started", undefined, { env });
  });

  test("not a repository", () => omitted(folder(), "not a git repository"));

  test("no base branch", () => omitted(repository({}, "trunk").change, "no local master or main branch"));

  test("no merge base", () => {
    const { dir, change } = repository({});
    git(dir, ["checkout", "-q", "--orphan", "other"]);
    // Its own message, or a commit made in the same second is the first commit again.
    git(dir, ["commit", "-q", "-m", "unrelated"]);
    omitted(change, "no merge base");
  });

  test("damaged index", () => {
    const { dir, change } = repository({});
    put(dir, ".git/index", "not an index");
    omitted(change, "git diff failed");
  });

  test("missing base object", () => {
    const { dir, change } = repository({ "a.txt": "1\n" });
    const blob = gitLine(dir, ["rev-parse", "HEAD:a.txt"]);
    put(dir, "a.txt", "2\n");
    fs.rmSync(path.join(dir, ".git", "objects", blob.slice(0, 2), blob.slice(2)), { force: true });
    omitted(change, "git diff failed");
  });

  test("unreadable contract file", () => {
    const { change } = repository({});
    fs.rmSync(path.join(change, "proposal.md"));
    fs.mkdirSync(path.join(change, "proposal.md"));
    omitted(change, 'cannot read "proposal.md"');
  });

  test("nested repository", () => {
    const { dir, change } = repository({});
    put(dir, "vendor/nested/a.txt", "1\n");
    git(path.join(dir, "vendor", "nested"), ["init", "-q"]);
    omitted(change, '"vendor/nested/"');
  });

  test("path list changed", () => {
    const { dir, change } = repository({ "a.txt": "1\n", "b.txt": "1\n" });
    put(dir, "a.txt", "2\n");
    const editAfterListing = preload(
      "edit-after-listing.js",
      'const cp = require("child_process");\nconst fs = require("fs");\nconst real = cp.spawnSync;\nlet done = false;\n' +
        "cp.spawnSync = (command, args, options) => {\n" +
        "  const result = real(command, args, options);\n" +
        '  if (!done && args.includes("--name-only")) {\n' +
        "    done = true;\n" +
        "    fs.appendFileSync(" + JSON.stringify(path.join(dir, "b.txt")) + ', "edit");\n' +
        "  }\n  return result;\n};\n"
    );
    omitted(change, "changed during the run", editAfterListing);
  });

  // A file name that Windows cannot hold, added to the base commit only. The diff lists it as deleted.
  const addToBase = (dir, name) => {
    const blob = gitLine(dir, ["hash-object", "-w", "--stdin"], "x\n");
    const entry = Buffer.concat([Buffer.from("100644 blob " + blob + "\t"), name, Buffer.from([0])]);
    const tree = gitLine(dir, ["mktree", "-z"], Buffer.concat([git(dir, ["ls-tree", "-z", "HEAD"]), entry]));
    git(dir, ["update-ref", "refs/heads/master", gitLine(dir, ["commit-tree", tree, "-p", "HEAD", "-m", "name"])]);
  };

  test("LF path", () => {
    const { dir, change } = repository({});
    addToBase(dir, Buffer.from("we\nird.txt"));
    omitted(change, 'path holds an LF byte: "we\\nird.txt"');
  });

  test("invalid UTF-8 path", () => {
    const { dir, change } = repository({});
    addToBase(dir, Buffer.from([0x62, 0xff, 0x2e, 0x74]));
    omitted(change, 'path is not valid UTF-8: "b\uFFFD.t"');
  });

  // Preloaded, so every way to start a process throws.
  const noProcess = () =>
    preload(
      "no-process.js",
      'const cp = require("child_process");\n' +
        'for (const name of ["spawn", "spawnSync", "exec", "execSync", "execFile", "execFileSync", "fork"]) {\n' +
        '  cp[name] = () => {\n    throw new Error("forbidden process");\n  };\n}\n'
    );

  test("caller fingerprint refused", () => {
    const { change } = repository({});
    fingerprintOf(change);
    const before = snapshot(change, "code");
    const passed = Object.assign({}, VALID.code, { fingerprint: read(change, "code").fingerprint });
    refused(write(change, "code", passed, [], noProcess()), "field fingerprint must not be passed");
    refused(write(change, "code", { fingerprint: {} }, ["--update"], noProcess()), "field fingerprint must not be passed");
    assert.ok(before.equals(snapshot(change, "code")));
  });

  test("update keeps the fingerprint", () => {
    const { dir, change } = repository({ "a.txt": "1\n" });
    put(dir, "a.txt", "2\n");
    const first = fingerprintOf(change);
    put(dir, "a.txt", "3\n");
    const result = write(change, "code", { iterations: 3 }, ["--update"]);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.ok(!result.stdout.includes("fingerprint"), result.stdout);
    assert.deepStrictEqual(read(change, "code").fingerprint, first);
  });

  test("update adds no fingerprint", () => {
    const { change } = repository({});
    seed(change, "code", JSON.stringify(Object.assign({ kind: "code", timestamp: DAY_OLD }, VALID.code)));
    const result = write(change, "code", { iterations: 3 }, ["--update"]);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(result.stdout, "record written: " + recordPath(change, "code") + "\nfingerprint: none\n");
    assert.ok(!("fingerprint" in read(change, "code")));
  });

  test("other kinds start no process", () => {
    const preloaded = noProcess();
    const { change } = repository({});
    for (const kind of Object.keys(VALID).filter((k) => k !== "code")) {
      const result = write(change, kind, VALID[kind], [], preloaded);
      assert.strictEqual(result.status, 0, kind + ": " + result.stderr);
      assert.strictEqual(result.stdout, "record written: " + recordPath(change, kind) + "\n");
    }
    seed(change, "code", JSON.stringify(Object.assign({ kind: "code", timestamp: DAY_OLD }, VALID.code)));
    const update = write(change, "code", { iterations: 3 }, ["--update"], preloaded);
    assert.strictEqual(update.status, 0, update.stderr);
    // The same preload stops a code write from computing, so it does block git.
    omitted(change, "forbidden process", preloaded);
  });

  // --- the tally ----------------------------------------------------------------------------------

  const counts = (found, droppedManual, belowThreshold, rejected, accepted) => ({
    found,
    droppedManual,
    belowThreshold,
    rejected,
    accepted,
  });
  const own = (reviewer, iterations, fixed, capped) => ({ reviewer, iterations, fixed, capped });
  const returned = (cycles, iteration, fixed, capped) => Object.assign({ cycles }, iteration, { fixed, capped });
  const tallied = (entries, extra, preloaded, options) =>
    run(["tally"].concat(extra || []), { change: "0001_x", terminalState: "DONE", entries }, preloaded, options);
  const data = (entries, stderr) => {
    const result = tallied(entries);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(result.stderr, stderr || "");
    assert.match(result.stdout, /^\{.*\}\n$/);
    return JSON.parse(result.stdout);
  };
  const noOutput = (result, needle) => {
    refused(result, needle);
    assert.strictEqual(result.stdout, "");
  };
  const PTP = returned(2, counts(6, 0, 1, 2, 3), 3, 0);
  const CODEX = returned(1, counts(4, 1, 0, 0, 3), 1, 2);

  test("tally sums iterations", () => {
    const result = data([own("ptp", [counts(4, 0, 1, 0, 3), counts(2, 0, 0, 2, 0)], 3, 0)]);
    assert.deepStrictEqual(result, { ptp: PTP });
    assert.deepStrictEqual(Object.keys(result.ptp).sort(), COUNTERS.slice().sort());
  });

  test("tally merges two phases", () => {
    const result = data([{ reviewTally: { codex: CODEX } }, { reviewTally: { ptp: PTP } }]);
    assert.deepStrictEqual(result, { ptp: PTP, codex: CODEX });
    assert.deepStrictEqual(Object.keys(result), ["codex", "ptp"]);
    assert.deepStrictEqual(data([{ reviewTally: { ptp: PTP } }, { reviewer: "codex", skipped: "mode=off" }]), { ptp: PTP });
  });

  test("tally adds a repeated reviewer", () => {
    const recheck = own("ptp", [counts(1, 0, 0, 0, 1)], 0, 1);
    assert.deepStrictEqual(data([{ reviewTally: { ptp: PTP, codex: CODEX } }, recheck, recheck]), {
      ptp: returned(4, counts(8, 0, 1, 2, 5), 3, 2),
      codex: CODEX,
    });
    assert.deepStrictEqual(data([{ reviewer: "ptp", skipped: "r" }, { reviewTally: { ptp: PTP } }]), { ptp: PTP });
  });

  test("tally fails on unknown count", () => {
    const without = Object.assign({}, PTP);
    delete without.capped;
    const unknown = [
      [{ reviewTally: { ptp: without } }],
      [{ reviewTally: { ptp: Object.assign({}, PTP, { capped: "0" }) } }],
      [{ reviewTally: { ptp: PTP } }, { reviewTally: { codex: Object.assign({}, CODEX, { capped: -1 }) } }],
      [own("ptp", [counts(1, 0, 0, 0, 1)], 1, null)],
      [{ reviewTally: { ptp: without } }, own("ptp", [], 0, 0)],
    ];
    for (const entries of unknown) noOutput(tallied(entries), "capped is unknown");
    noOutput(tallied([own("ptp", [{ found: 1.5 }], 0, 0)]), "ptp found is unknown");
    noOutput(tallied([own("ptp", [null], 0, 0)]), "ptp found is unknown");
    noOutput(tallied([{ reviewTally: { ptp: null } }]), "ptp cycles is unknown");
    noOutput(tallied([{ reviewer: "codex", unknown: true }]), "codex cycles is unknown");
    noOutput(tallied([{ reviewTally: { ptp: PTP } }, { reviewer: "ptp", unknown: true }]), "ptp cycles is unknown");
  });

  test("tally fails with no reviewer", () => {
    noOutput(tallied([]), "no reviewer ran");
    noOutput(tallied([{ reviewer: "codex", skipped: "mode=off" }]), "no reviewer ran");
  });

  test("tally rejects bad input", () => {
    for (const input of ["", "{", "[]", "null"]) noOutput(run(["tally"], input), "stdin");
    for (const input of [{}, { entries: {} }]) noOutput(run(["tally"], input), "entries");
    const bad = [
      null,
      {},
      { reviewer: "ptp" },
      { reviewer: "ptp", fixed: 0, capped: 0 },
      { reviewer: "ptp", iterations: 1, fixed: 0, capped: 0 },
      { reviewer: "ptp", skipped: "" },
      { reviewer: "ptp", unknown: false },
      { reviewer: "ptp", skipped: "r", unknown: true },
      { reviewer: "ptp", reviewTally: { ptp: PTP } },
      { reviewTally: "unknown" },
      { reviewTally: {} },
    ];
    for (const entry of bad) noOutput(tallied([{ reviewTally: { codex: CODEX } }, entry]), "entry 2");
    noOutput(tallied([own("claude", [], 0, 0)]), "reviewer");
    noOutput(tallied([{ reviewer: "claude", unknown: true }]), "reviewer");
    noOutput(tallied([{ reviewTally: { ptp: PTP, constructor: PTP } }]), "reviewer");
    const flag = tallied([{ reviewTally: { ptp: PTP } }], ["--tabel"]);
    assert.strictEqual(flag.status, 2, flag.stderr);
    assert.strictEqual(flag.stdout, "");
    oneLine(flag.stderr);
  });

  test("tally mismatch notice", () => {
    const wrong = counts(6, 0, 1, 1, 3);
    assert.deepStrictEqual(
      data(
        [own("ptp", [counts(1, 0, 0, 0, 1), wrong], 4, 0)],
        "tally notice: ptp iteration 2: found 6, but the four outcomes add up to 5\n"
      ),
      { ptp: returned(2, counts(7, 0, 1, 1, 4), 4, 0) }
    );
    const codex = returned(1, wrong, 3, 0);
    assert.deepStrictEqual(
      data([{ reviewTally: { codex } }], "tally notice: codex: found 6, but the four outcomes add up to 5\n"),
      { codex }
    );
    const both = tallied([own("ptp", [wrong], 3, null)]);
    assert.strictEqual(both.status, 1);
    assert.strictEqual(both.stdout, "");
    assert.match(both.stderr, /^tally notice: ptp iteration 1: .*\n.*ptp capped is unknown\n$/);
  });

  test("tally writes no file", () => {
    const dir = folder();
    const preloaded = preload(
      "no-write.js",
      'const fs = require("fs");\n' +
        'for (const n of ["writeFileSync", "renameSync", "mkdirSync", "openSync"]) {\n' +
        "  const real = fs[n];\n" +
        '  fs[n] = (...a) => { if (n === "openSync" && (a[1] === undefined || a[1] === "r")) return real(...a); throw new Error("forbidden write"); };\n}\n'
    );
    const result = tallied([{ reviewTally: { ptp: PTP } }], [], preloaded, { cwd: dir });
    assert.strictEqual(result.status, 0, result.stderr);
    assert.deepStrictEqual(fs.readdirSync(dir), []);
  });

  // Compares the whole output of a table call with the caption line and the given rows.
  const table = (input, caption, rows, stderr) => {
    const result = run(["tally", "--table"], input);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(result.stderr, stderr || "");
    const head = [
      "| Reviewer | Cycles | Found | Accepted | Rejected | Below threshold | Fixed | Capped |",
      "| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ];
    const body = rows ? head.concat(rows) : ["None"];
    assert.strictEqual(result.stdout, [caption, ""].concat(body, "").join("\n"));
  };
  const input = (entries, terminalState) => ({ change: "0001_x", terminalState: terminalState || "DONE", entries });
  const DONE = "Review tally: 0001_x \u2014 DONE";
  const DASHES = " | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 |";

  test("table two phases", () => {
    table(input([{ reviewTally: { ptp: PTP } }, { reviewTally: { codex: CODEX } }]), DONE, [
      "| ptp | 2 | 6 | 3 | 2 | 1 | 3 | 0 |",
      "| codex | 1 | 4 | 3 | 0 | 0 | 1 | 2 |",
      "| Total | 3 | 10 | 6 | 2 | 1 | 4 | 2 |",
    ]);
  });

  test("table single reviewer", () => {
    table(
      input([own("codex", [counts(2, 0, 0, 0, 1)], 1, 0)]),
      DONE,
      ["| codex | 1 | 2 | 1 | 0 | 0 | 1 | 0 |", "| Total | 1 | 2 | 1 | 0 | 0 | 1 | 0 |"],
      "tally notice: codex iteration 1: found 2, but the four outcomes add up to 1\n"
    );
  });

  test("table skip row", () => {
    table(input([{ reviewTally: { ptp: PTP } }, { reviewer: "codex", skipped: "mode=off" }]), DONE, [
      "| ptp | 2 | 6 | 3 | 2 | 1 | 3 | 0 |",
      "| codex \u2014 skipped (mode=off)" + DASHES,
      "| Total (partial) | 2 | 6 | 3 | 2 | 1 | 3 | 0 |",
    ]);
  });

  test("table unknown cell", () => {
    const codex = Object.assign({}, CODEX, { capped: null });
    table(input([{ reviewTally: { ptp: PTP, codex } }]), DONE, [
      "| ptp | 2 | 6 | 3 | 2 | 1 | 3 | 0 |",
      "| codex | 1 | 4 | 3 | 0 | 0 | 1 | unknown |",
      "| Total (partial) | 3 | 10 | 6 | 2 | 1 | 4 | 0 |",
    ]);
  });

  test("table unknown reviewer", () => {
    table(input([{ reviewTally: { ptp: PTP } }, { reviewer: "codex", unknown: true }]), DONE, [
      "| ptp | 2 | 6 | 3 | 2 | 1 | 3 | 0 |",
      "| codex | unknown | unknown | unknown | unknown | unknown | unknown | unknown |",
      "| Total (partial) | 2 | 6 | 3 | 2 | 1 | 3 | 0 |",
    ]);
  });

  test("table unknown column", () => {
    const ptp = Object.assign({}, PTP, { capped: null });
    table(input([{ reviewTally: { ptp } }, { reviewer: "codex", skipped: "Phase 1 capped" }]), DONE, [
      "| ptp | 2 | 6 | 3 | 2 | 1 | 3 | unknown |",
      "| codex \u2014 skipped (Phase 1 capped)" + DASHES,
      "| Total (partial) | 2 | 6 | 3 | 2 | 1 | 3 | unknown |",
    ]);
  });

  test("table empty", () => table(input([]), DONE, null));

  test("table verbatim state", () => {
    const state = "PHASE 1 DONE \u2014 CODEX SKIPPED (mode=off)";
    table(input([], state), "Review tally: 0001_x \u2014 " + state, null);
    const escaped = '{"change":"0001_x","terminalState":"PHASE 1 DONE \\u2014 CODEX SKIPPED (mode=off)","entries":[]}';
    table(escaped, "Review tally: 0001_x \u2014 " + state, null);
    noOutput(run(["tally", "--table"], { change: "0001_x", entries: [] }), "terminalState");
    noOutput(run(["tally", "--table"], { terminalState: "DONE", entries: [] }), "change");
    noOutput(run(["tally", "--table"], input([{}])), "entry 1");
  });

  test("table prompt caption", () => {
    table({ change: "prompt", terminalState: "DONE", entries: [] }, "Review tally: prompt \u2014 DONE", null);
  });

  test("table cell escapes", () => {
    const totals = "| Total (partial) | unknown | unknown | unknown | unknown | unknown | unknown | unknown |";
    const escapes = [
      ["a|b\nc\r\nd", "a\\|b c d"],
      ["a\\|b", "a\\\\\\|b"],
    ];
    for (const [reason, cell] of escapes) {
      table(input([{ reviewer: "codex", skipped: reason }]), DONE, [
        "| codex \u2014 skipped (" + cell + ")" + DASHES,
        totals,
      ]);
    }
  });

  let failed = 0;
  for (const c of cases) {
    try {
      c.body();
      count++;
      process.stdout.write("ok " + c.name + "\n");
    } catch (e) {
      failed++;
      process.stdout.write("FAIL " + c.name + ": " + e.message + "\n");
    }
  }
  fs.rmSync(root, { recursive: true, force: true });
  process.stdout.write(failed ? failed + " case(s) failed\n" : "OK: " + count + " cases pass\n");
  return failed ? 1 : 0;
}

if (require.main === module) {
  process.exit(main(process.argv.slice(2)));
}
