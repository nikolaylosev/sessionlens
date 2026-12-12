// @ts-check
/* The orchestrator's inbox and the verdicts' counts (exp/mcp, PR 2): what `sessionlens mcp` and the editor extension
   pass to each other through files in the person's home folder, as decided on 29.11. Node only, like
   claude-outputs.js: the CLI writes an item, the host takes it. Never the store itself: a page that is open has its
   own revisions of it.

   ~/.sessionlens/inbox/<id>.json: a session an orchestrator handed over (submit_session with toPanel), the log's text
   with its profile, specification and name. An editor takes it by renaming it to <id>.<editor>-<pid>.taken, which only
   one of two open editors can do, imports it, then removes it. One that cannot be read becomes <id>.bad. A .taken
   file whose process is gone is put back after a minute.

   ~/.sessionlens/verdicts/<editor>.json: the reviewers' verdicts of that editor's sessions, counted per check and
   source as calibration counts them (schema sessionlens/calibration@1). Numbers and check names, no finding's text.
   The server reads the folder as --verdicts reads one (cli/lib/verdicts.js).

   ~/.sessionlens/inbox/results/<id>.json (PR 3): what became of an item, for get_report. The editor that took it
   writes it when it imports the session, after each change to it and when it is deleted: its state (imported, open,
   reviewed, deleted), whether the person marked it reviewed, the specification it came with and, once analyzed, its
   report (media/report.js, schema sessionlens/finding@1), each finding with the person's verdict and note. */
const fs = require("fs");
const path = require("path");

const ITEM = "sessionlens/inbox@1";
const COUNTS = "sessionlens/calibration@1";
const RESULT = "sessionlens/inbox-result@1";
const STATES = ["imported", "open", "reviewed", "deleted"];
const MAX_ITEM = 20000000; // 20 MB: a long session with its subagents, not a file of anything else
const STALE_MS = 60000;
const ID_RX = /^[a-z0-9][a-z0-9-]{3,63}$/;

const inboxDir = (/** @type {string} */ home) => path.join(home, ".sessionlens", "inbox");
const verdictsDir = (/** @type {string} */ home) => path.join(home, ".sessionlens", "verdicts");
const resultsDir = (/** @type {string} */ home) => path.join(inboxDir(home), "results");
const validId = (/** @type {any} */ id) => typeof id === "string" && ID_RX.test(id);
const newId = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);

// written whole or not at all: a reader never sees half a file (a name that does not end in .json until it is done)
function writeAtomic(/** @type {string} */ file, /** @type {string} */ text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.tmp`);
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

/* file (0.1.147): the log's absolute path, when the orchestrator gave one; the session keeps it (source_file), so that
   Import again reads the log again, with what was added to it since, without a dialog.
   folder (0.8.5): the folder the orchestrator's server runs in, the project's: a window that has it open takes the item
   first */
/** @param {string} home @param {{ name?: string, task?: string, profile: string, spec?: string, text: string, file?: string, folder?: string }} item */
function put(home, item) {
  const id = newId();
  const file = path.join(inboxDir(home), id + ".json");
  const body = {
    schema: ITEM,
    id,
    created: new Date().toISOString(),
    name: String(item.name || ""),
    task: String(item.task || ""),
    profile: String(item.profile),
    spec: String(item.spec || ""),
    ...(typeof item.file === "string" && path.isAbsolute(item.file) ? { file: item.file } : {}),
    ...(typeof item.folder === "string" && path.isAbsolute(item.folder) ? { folder: item.folder } : {}),
    text: String(item.text),
  };
  writeAtomic(file, JSON.stringify(body));
  return { id, file };
}

const alive = (/** @type {number} */ pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return /** @type {any} */ (e).code === "EPERM"; // there, and not ours to signal
  }
};

/* Every item waiting, taken for this editor: → [{ id, item, file }], file being the .taken one. tag: "<editor>-<pid>".
   now: the clock, for a test. wants(item, age in ms): whether this window takes it now; one it leaves stays in the
   inbox, under its name (0.8.5). */
/** @param {string} home @param {string} tag @param {number} [now] @param {((item: any, age: number) => boolean) | null} [wants] */
function claim(home, tag, now = Date.now(), wants = null) {
  const dir = inboxDir(home);
  let names;
  try {
    names = fs.readdirSync(dir);
  } catch {
    return [];
  }
  // a .taken whose editor stopped before it was done: back in the inbox
  for (const n of names) {
    const m = /^([a-z0-9-]+)\.[a-z]+-(\d+)\.taken$/.exec(n);
    if (!m || alive(Number(m[2]))) continue;
    try {
      const p = path.join(dir, n);
      if (now - fs.statSync(p).mtimeMs > STALE_MS) fs.renameSync(p, path.join(dir, m[1] + ".json"));
    } catch {
      /* another editor did it first */
    }
  }
  const out = [];
  for (const n of fs.readdirSync(dir).sort()) {
    const m = /^([a-z0-9-]+)\.json$/.exec(n);
    if (!m || !ID_RX.test(m[1])) continue;
    if (wants) {
      let leave = false;
      try {
        const p = path.join(dir, n);
        const st = fs.statSync(p);
        leave = st.size <= MAX_ITEM && !wants(JSON.parse(fs.readFileSync(p, "utf8")), now - st.mtimeMs);
      } catch {
        // gone, or not an item: what follows says which
      }
      if (leave) continue;
    }
    const taken = path.join(dir, `${m[1]}.${tag}.taken`);
    try {
      fs.renameSync(path.join(dir, n), taken);
    } catch {
      continue; // taken by another editor between the listing and now
    }
    let item = null;
    try {
      if (fs.statSync(taken).size <= MAX_ITEM) item = JSON.parse(fs.readFileSync(taken, "utf8"));
    } catch {
      item = null;
    }
    if (!item || item.schema !== ITEM || typeof item.text !== "string" || typeof item.profile !== "string") {
      bad(taken, m[1]);
      continue;
    }
    out.push({ id: m[1], item, file: taken });
  }
  return out;
}

// imported: the item is gone
function done(/** @type {string} */ file) {
  try {
    fs.unlinkSync(file);
  } catch {
    /* already gone */
  }
}
// could not be imported: kept apart, not taken again at every start
function bad(/** @type {string} */ file, /** @type {string} */ id) {
  try {
    fs.renameSync(file, path.join(path.dirname(file), id + ".bad"));
  } catch {
    /* gone */
  }
}

/* The counts of one editor's verdicts: stats { check: { source: { total, ok, fp } } }, verdicts: how many. */
function writeCounts(/** @type {string} */ home, /** @type {string} */ editor, /** @type {object} */ stats, /** @type {number} */ verdicts) {
  const file = path.join(verdictsDir(home), `${editor}.json`);
  writeAtomic(file, JSON.stringify({ schema: COUNTS, editor, updated: new Date().toISOString(), verdicts, stats }, null, 1) + "\n");
  return file;
}

/* What became of item id, as the editor saw it last: body { state, editor, name, task, profile, spec, reviewed,
   report }, report null until the session is analyzed. */
function writeResult(/** @type {string} */ home, /** @type {string} */ id, /** @type {any} */ body) {
  if (!validId(id)) throw new Error(`not an inbox id: ${id}`);
  if (!STATES.includes(body.state)) throw new Error(`not a state: ${body.state}`);
  const file = path.join(resultsDir(home), id + ".json");
  writeAtomic(file, JSON.stringify({ schema: RESULT, id, updated: new Date().toISOString(), ...body }));
  return file;
}

/* Where item id is: { state: "waiting" } while no editor has taken it, { state: "bad" } when it could not be imported,
   { state, result } once an editor wrote what became of it, null for an id the inbox never had (or one an editor took
   and has not written yet: a moment). */
function stateOf(/** @type {string} */ home, /** @type {string} */ id) {
  if (!validId(id)) return null;
  const file = path.join(resultsDir(home), id + ".json");
  if (fs.existsSync(file)) {
    let result = null;
    try {
      result = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      result = null;
    }
    if (result && result.schema === RESULT && STATES.includes(result.state)) return { state: result.state, result };
  }
  let names;
  try {
    names = fs.readdirSync(inboxDir(home));
  } catch {
    return null;
  }
  if (names.includes(id + ".bad")) return { state: "bad" };
  if (names.includes(id + ".json") || names.some((n) => n.startsWith(id + ".") && n.endsWith(".taken"))) return { state: "waiting" };
  return null;
}

/* ~/.sessionlens/inbox/suggest/<id>.json (0.1.148, path B): the verdicts an orchestrator suggests for the findings of
   an item it handed over (suggest_verdicts), { schema, id, at, findings: [{ key, confidence?, variants }] }. A later
   call replaces it. The editor that has the session takes it into the session's suggestions and removes it. */
const SUGGEST = "sessionlens/inbox-suggest@1";
const suggestDir = (/** @type {string} */ home) => path.join(inboxDir(home), "suggest");
function putSuggestions(/** @type {string} */ home, /** @type {string} */ id, /** @type {any[]} */ findings) {
  if (!validId(id)) throw new Error("no such inbox id");
  const file = path.join(suggestDir(home), id + ".json");
  writeAtomic(file, JSON.stringify({ schema: SUGGEST, id, at: new Date().toISOString(), findings }));
  return file;
}
// what is waiting: [{ id, body, file }]; a file that cannot be read is removed
function pendingSuggestions(/** @type {string} */ home) {
  const out = [];
  let names = [];
  try {
    names = fs.readdirSync(suggestDir(home));
  } catch {
    return out;
  }
  for (const n of names.sort()) {
    const m = /^([a-z0-9-]+)\.json$/.exec(n);
    if (!m || !validId(m[1])) continue;
    const file = path.join(suggestDir(home), n);
    let body = null;
    try {
      body = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      body = null;
    }
    if (!body || body.schema !== SUGGEST || body.id !== m[1] || !Array.isArray(body.findings)) {
      try {
        fs.rmSync(file, { force: true });
      } catch {
        /* gone */
      }
      continue;
    }
    out.push({ id: m[1], body, file });
  }
  return out;
}

module.exports = {
  putSuggestions,
  pendingSuggestions,
  suggestDir,
  SUGGEST,
  inboxDir,
  verdictsDir,
  resultsDir,
  put,
  claim,
  done,
  bad,
  writeCounts,
  writeResult,
  stateOf,
  ITEM,
  COUNTS,
  RESULT,
  STATES,
  STALE_MS,
};
