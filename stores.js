// @ts-check
"use strict";
/* The session store over several folders (0.8.5): the common one in the extension's global storage, and a folder of its
   own for the projects the setting sessionlens.storageFolders names. Seen from outside it is one store with the same
   calls as createStore()'s; each folder is a store of store.js. No require("vscode").

   - A new session goes to the folder of its project: the one its agent worked in, else the one it came in with. A
     session there is stays where it is until it is moved (move()), so a change of the setting moves nothing by itself.
   - In the folder the person chose, the sessions are in a folder of ours (SUBFOLDER): opening a store clears old *.tmp
     files and sets unreadable *.json aside, which must never happen to the person's own files.
   - A folder that is not there (a disk not mounted) is not made and nothing is written elsewhere instead: put() of a
     session that belongs there fails and says why. */
const nodeFs = require("fs");
const path = require("path");
const { createStore, fileNameFor } = require("./store.js");

const SUBFOLDER = "sessionlens-sessions";
const storeDir = (/** @type {string} */ folder) => path.join(folder, SUBFOLDER);

/**
 * @param {{ dir: string, places: () => Array<{ root: string, folder: string }>, isIn: (p: string, root: string) => boolean,
 *   projectOf: (session: any) => { project?: string, folder?: string }, log?: (message: string) => void, fs?: typeof import("fs") }} opts
 *   dir: the common store. places(): the setting, a project's folder → the folder its sessions are kept in. isIn(p, root):
 *   a session's path is of that project. projectOf: the paths of a session not saved yet, as its summary will have them.
 */
function createStores({ dir, places, isIn, projectOf, log = () => {}, fs = nodeFs }) {
  const main = createStore({ dir, log, fs });
  /** @type {Map<string, any>} the folder → its open store */
  const others = new Map();
  let now = []; // places() as of the last sync()

  const all = () => [...others.values(), main];
  // a session in two folders (a move that was cut short, or two windows at once): the later version is the session
  function owner(id) {
    let best = null,
      rev = -1;
    for (const s of all())
      if (s.has(id)) {
        const r = s.meta(id).rev;
        if (r > rev) [best, rev] = [s, r];
      }
    return best;
  }
  // the place of a session or of its summary: by the project it ran in, then the one it came in with; the closest folder
  function placeOf(m) {
    for (const p of [m.project, m.folder]) {
      if (typeof p !== "string" || !p) continue;
      const hit = now.filter((x) => isIn(p, x.root)).sort((a, b) => b.root.length - a.root.length)[0];
      if (hit) return hit;
    }
    return null;
  }
  const missing = (folder) => new Error(`the storage folder of this project is not available: ${folder}`);
  // the store a session belongs in; throws when its folder is not there
  function home(m) {
    const p = placeOf(m);
    if (!p) return main;
    const s = others.get(p.folder);
    if (!s) throw missing(p.folder);
    return s;
  }

  /* Reads the setting again: opens the folders that are there, forgets the ones no longer named. A folder is opened only
     when it exists; the store's own folder in it is made. → true when the folders are others than before. */
  async function sync() {
    now = places();
    const want = new Set(now.map((p) => p.folder));
    let changed = false;
    for (const f of [...others.keys()])
      if (!want.has(f) || !fs.existsSync(f)) {
        others.delete(f);
        changed = true;
      }
    for (const f of want) {
      if (others.has(f) || !fs.existsSync(f)) continue;
      const s = createStore({ dir: storeDir(f), log, fs });
      try {
        await s.open();
        others.set(f, s);
        changed = true;
      } catch (e) {
        log(`the storage folder ${f} could not be opened: ${e && e.message}`);
      }
    }
    return changed;
  }
  async function open() {
    const n = await main.open();
    await sync();
    return n;
  }

  function list() {
    if (!others.size) return main.list();
    return all()
      .flatMap((s) => s.list().filter((m) => owner(m.id) === s))
      .sort((a, b) => String(b.created || "").localeCompare(String(a.created || "")) || b.order - a.order);
  }
  const has = (id) => all().some((s) => s.has(id));
  const meta = (id) => {
    const s = owner(id);
    return s ? s.meta(id) : null;
  };
  async function get(id) {
    const s = owner(id);
    return s ? s.get(id) : null;
  }
  async function put(session, opts = {}) {
    const id = session && session.id;
    // another window may have moved the session: saved by a stale list, it would come back in the folder it left
    if (others.size && typeof id === "string") await refreshIfChanged();
    const at = owner(id);
    if (at) return at.put(session, opts);
    // the migration of old data (an exact rev): into the common store, whatever folder is there or not
    const to = Number.isInteger(opts.rev) ? main : home(typeof id === "string" ? projectOf(session) : {});
    // each folder counts its own order: a new session comes after those of all of them
    const order = others.size && !Number.isInteger(opts.order) ? Math.max(0, ...all().flatMap((s) => s.list().map((m) => m.order))) + 1 : opts.order;
    return to.put(session, Object.assign({}, opts, { order }));
  }
  async function del(id) {
    for (const s of all()) if (s.has(id)) await s.delete(id);
    return { ok: true };
  }
  async function clear() {
    for (const s of all()) await s.clear();
    return { ok: true };
  }
  async function refreshIfChanged() {
    const changed = new Set();
    for (const s of all())
      try {
        for (const id of await s.refreshIfChanged()) changed.add(id);
      } catch (e) {
        log(`a storage folder could not be read again: ${e && e.message}`);
      }
    return [...changed];
  }

  // the sessions that are not in the folder of their project, when that folder is there
  function misplaced() {
    return list().filter((m) => {
      const p = placeOf(m);
      return p ? others.has(p.folder) && owner(m.id) !== others.get(p.folder) : owner(m.id) !== main;
    });
  }
  /* Moves sessions to where they belong, or all to the common store (toMain). One by one: written to the new folder with
     the rev, order and analysis it has, read back and compared, and only then deleted from the old one. A session that
     could not be moved stays where it was. → { moved, failed: [ids] } */
  async function move(ids, { toMain = false } = {}) {
    await refreshIfChanged();
    let moved = 0;
    const failed = [];
    for (const id of ids) {
      try {
        const from = owner(id);
        const got = from && (await from.get(id));
        if (!got) throw new Error("it could not be read");
        const to = toMain ? main : home(got.meta);
        if (to === from) continue;
        const put = await to.put(got.session, { rev: got.rev, order: got.meta.order, analyzedGen: got.meta.analyzedGen });
        const back = put.ok ? await to.get(id) : null;
        if (!back || back.rev !== got.rev || JSON.stringify(back.session) !== JSON.stringify(got.session)) {
          if (put.ok) await to.delete(id);
          throw new Error("the copy is not the same");
        }
        // saved by a window while it was copied: the newer one stays, the copy goes
        const last = await from.get(id);
        if (last && last.rev !== got.rev) {
          await to.delete(id);
          throw new Error("it changed meanwhile");
        }
        await from.delete(id);
        moved++;
      } catch (e) {
        failed.push(id);
        log(`${String(id).slice(0, 60)} was not moved: ${e && e.message}`);
      }
    }
    return { moved, failed };
  }

  return {
    dir,
    fileNameFor,
    open,
    sync,
    list,
    has,
    meta,
    get,
    put,
    delete: del,
    clear,
    refreshIfChanged,
    misplaced,
    move,
    placeOf,
    /* opens a folder the setting does not name (any more), until the next sync(), so that its sessions can be moved out of
       it. → their ids */
    async adopt(/** @type {string} */ folder) {
      const s = createStore({ dir: storeDir(folder), log, fs });
      await s.open();
      others.set(folder, s);
      return s.list().map((/** @type {any} */ m) => m.id);
    },
    // the folder a session is in: "" for the common store
    folderOf: (id) => {
      const s = owner(id);
      return [...others].filter(([, x]) => x === s).map(([f]) => f)[0] || "";
    },
    // the folders the setting names that are not there
    unavailable: () => [...new Set(now.map((p) => p.folder))].filter((f) => !others.has(f)),
  };
}

module.exports = { createStores, storeDir, SUBFOLDER };
