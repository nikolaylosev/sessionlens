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
   The server reads the folder as --verdicts reads one (cli/lib/verdicts.js). */
const fs = require("fs");
const path = require("path");

const ITEM = "sessionlens/inbox@1";
const COUNTS = "sessionlens/calibration@1";
const MAX_ITEM = 20000000; // 20 MB: a long session with its subagents, not a file of anything else
const STALE_MS = 60000;
const ID_RX = /^[a-z0-9][a-z0-9-]{3,63}$/;

const inboxDir = (/** @type {string} */ home) => path.join(home, ".sessionlens", "inbox");
const verdictsDir = (/** @type {string} */ home) => path.join(home, ".sessionlens", "verdicts");
const newId = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);

// written whole or not at all: a reader never sees half a file (a name that does not end in .json until it is done)
function writeAtomic(/** @type {string} */ file, /** @type {string} */ text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.tmp`);
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

/** @param {string} home @param {{ name?: string, task?: string, profile: string, spec?: string, text: string }} item */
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
   now: the clock, for a test. */
function claim(/** @type {string} */ home, /** @type {string} */ tag, now = Date.now()) {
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

module.exports = { inboxDir, verdictsDir, put, claim, done, bad, writeCounts, ITEM, COUNTS, STALE_MS };
