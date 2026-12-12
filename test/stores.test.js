"use strict";
/* The session store over several folders (0.8.5, stores.js): a project's sessions in a folder of their own. On a real
   file system. What matters most is that no session is lost: moving copies, compares and only then deletes; a folder
   that is not there is not made, and nothing is written elsewhere in its place. Made-up sessions. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
require("./helpers");
const { createStore } = require("../store.js");
const { createStores, storeDir, SUBFOLDER } = require("../stores.js");
const V = require("../validate.js");

const tmp = () => fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "sl-stores-")));
const SHOP = path.join(os.tmpdir(), "p", "shop"),
  API = path.join(os.tmpdir(), "p", "api");
const sess = (id, project, extra = {}) => ({
  id,
  name: id,
  task: "",
  profile: "qa-ts",
  created: "2026-06-01T00:00:00.000Z",
  agent: "claude-code",
  project,
  events: [{ seq: 1, kind: "user", text: "hi" }],
  findings: [],
  verdicts: {},
  ...extra,
});
async function open(dir, places, fsx) {
  const logs = [];
  const state = { places };
  const st = createStores({
    dir,
    places: () => state.places,
    isIn: (p, root) => V.isInside(root, path.join(p, "x")),
    projectOf: (s) => ({ project: s.project, folder: s.folder }),
    log: (m) => logs.push(m),
    ...(fsx ? { fs: fsx } : {}),
  });
  await st.open();
  return { st, logs, state };
}
const ids = (dir) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(".json") && !f.endsWith(".meta.json"))
        .map((f) => f.slice(0, -5))
        .sort()
    : null;
const at = (root, folder) => ({ root, folder });

test("with no folder named it is the common store", async () => {
  const dir = tmp();
  const { st } = await open(dir, []);
  assert.equal((await st.put(sess("a", SHOP))).ok, true);
  assert.deepEqual([ids(dir), st.folderOf("a"), st.misplaced(), st.unavailable()], [["a"], "", [], []]);
});

test("a new session goes to its project's folder, in a folder of ours; the list has them all", async () => {
  const [dir, keep] = [tmp(), tmp()];
  fs.writeFileSync(path.join(keep, "notes.json"), "{mine");
  fs.writeFileSync(path.join(keep, "draft.tmp"), "mine");
  const old = Date.now() / 1000 - 600;
  fs.utimesSync(path.join(keep, "draft.tmp"), old, old);
  const { st } = await open(dir, [at(SHOP, keep)]);
  await st.put(sess("shop", SHOP, { created: "2026-06-03T00:00:00.000Z" }));
  await st.put(sess("wt", path.join(SHOP, ".claude", "wt"), { created: "2026-06-02T00:00:00.000Z" }));
  await st.put(sess("handed", "/private/tmp/wt", { folder: SHOP, created: "2026-06-04T00:00:00.000Z" }));
  await st.put(sess("api", API, { created: "2026-06-05T00:00:00.000Z" }));
  // ran in the project, imported in the window of another one: the project it ran in decides
  await st.put(sess("seen", SHOP, { folder: API }));
  await st.put(sess("text", ""));
  assert.equal(storeDir(keep), path.join(keep, SUBFOLDER));
  assert.deepEqual(ids(storeDir(keep)), ["handed", "seen", "shop", "wt"]);
  assert.deepEqual(ids(dir), ["api", "text"]);
  assert.deepEqual(
    st.list().map((m) => m.id),
    ["api", "handed", "shop", "wt", "text", "seen"],
    "newest first, over both",
  );
  assert.equal(st.folderOf("shop"), keep);
  assert.equal((await st.get("shop")).session.name, "shop");
  // the person's own files in that folder are not touched
  assert.deepEqual(fs.readdirSync(keep).sort(), ["draft.tmp", "notes.json", SUBFOLDER]);
});

test("the closest folder: a package with its own inside a project with another", async () => {
  const [dir, a, b] = [tmp(), tmp(), tmp()];
  const { st } = await open(dir, [at(SHOP, a), at(path.join(SHOP, "e2e"), b)]);
  await st.put(sess("e2e", path.join(SHOP, "e2e")));
  await st.put(sess("root", SHOP));
  assert.deepEqual([ids(storeDir(a)), ids(storeDir(b))], [["root"], ["e2e"]]);
  // two projects with folders: where it ran goes before what it came in with
  const two = await open(tmp(), [at(SHOP, a), at(API, b)]);
  await two.st.put(sess("seen", API, { folder: SHOP }));
  assert.equal(two.st.folderOf("seen"), b);
});

test("a later change moves nothing by itself; move() does, with the rev, the order and the analysis", async () => {
  const [dir, keep] = [tmp(), tmp()];
  const { st, state } = await open(dir, []);
  await st.put(sess("other", API));
  await st.put(sess("a", SHOP), { analyzedGen: "0123abcd" });
  await st.put(sess("a", SHOP, { task: "T-2" }), { baseRev: 1 });
  const before = await st.get("a");
  state.places = [at(SHOP, keep)];
  assert.equal(await st.sync(), true);
  assert.equal(await st.sync(), false, "nothing new");
  await st.put({ ...before.session, task: "T-3" }, { baseRev: 2 });
  assert.deepEqual(ids(dir), ["a", "other"], "saved where it is");
  assert.deepEqual(
    st.misplaced().map((m) => m.id),
    ["a"],
  );
  assert.deepEqual(await st.move(["a"]), { moved: 1, failed: [] });
  assert.deepEqual([ids(dir), ids(storeDir(keep)), st.misplaced()], [["other"], ["a"], []]);
  const got = await st.get("a");
  assert.deepEqual([got.rev, got.session.task, got.meta.order, got.meta.analyzedGen], [3, "T-3", before.meta.order, "0123abcd"]);
  // a page that read it before saves it: still the same session
  assert.equal((await st.put({ ...got.session, task: "T-4" }, { baseRev: 3 })).rev, 4);
  // and back to the common store
  assert.deepEqual(await st.move(["a"], { toMain: true }), { moved: 1, failed: [] });
  assert.deepEqual([ids(dir), ids(storeDir(keep))], [["a", "other"], []]);
  assert.equal((await st.get("a")).rev, 4);
});

test("a folder that is not there: not made, nothing written elsewhere, and it is used again once it is back", async () => {
  const [dir, disk] = [tmp(), tmp()];
  const keep = path.join(disk, "vault");
  const { st } = await open(dir, [at(SHOP, keep)]);
  assert.deepEqual(st.unavailable(), [keep]);
  await assert.rejects(st.put(sess("a", SHOP)), /storage folder of this project is not available: .*vault/);
  assert.equal(fs.existsSync(keep), false);
  assert.deepEqual(ids(dir), []);
  await st.put(sess("api", API));
  // a session of the project from before stays readable in the common store, and is not called misplaced
  fs.mkdirSync(keep);
  assert.equal(await st.sync(), true);
  await st.put(sess("a", SHOP));
  assert.deepEqual([ids(storeDir(keep)), st.unavailable()], [["a"], []]);
  // the disk goes: its sessions are out of the list, the others stay
  fs.renameSync(keep, keep + "-away");
  assert.equal(await st.sync(), true);
  assert.deepEqual(
    st.list().map((m) => m.id),
    ["api"],
  );
  await assert.rejects(st.put(sess("b", SHOP)), /not available/);
  fs.renameSync(keep + "-away", keep);
  await st.sync();
  assert.deepEqual(
    st
      .list()
      .map((m) => m.id)
      .sort(),
    ["a", "api"],
  );
});

test("a move that fails leaves the session where it was", async () => {
  const [dir, keep] = [tmp(), tmp()];
  const { st, state, logs } = await open(dir, []);
  await st.put(sess("a", SHOP));
  await st.put(sess("b", SHOP));
  state.places = [at(SHOP, keep)];
  await st.sync();
  // the session file of "a" cannot be written there: a folder has its name
  fs.mkdirSync(path.join(storeDir(keep), "a.json"));
  assert.deepEqual(await st.move(["a", "b", "gone"]), { moved: 1, failed: ["a", "gone"] });
  assert.deepEqual(ids(dir), ["a"]);
  assert.equal((await st.get("a")).session.name, "a");
  assert.ok(logs.some((l) => /^a was not moved: /.test(l)));
});

test("a copy that is not the same is taken back; a session saved meanwhile is not deleted", async () => {
  const [dir, keep] = [tmp(), tmp()];
  const { state, st } = await open(dir, []);
  await st.put(sess("a", SHOP));
  state.places = [at(SHOP, keep)];
  // a disk that cuts what is written there
  const cut = { ...fs, promises: { ...fs.promises } };
  cut.promises.readFile = async (p, ...rest) => {
    const text = await fs.promises.readFile(p, ...rest);
    return String(p) === path.join(storeDir(keep), "a.json") ? text.replace('"hi"', '"h"') : text;
  };
  const bad = await open(dir, [at(SHOP, keep)], cut);
  assert.deepEqual(await bad.st.move(["a"]), { moved: 0, failed: ["a"] });
  assert.deepEqual([ids(dir), ids(storeDir(keep))], [["a"], []]);

  // another window saves the session while this one copies it
  const other = createStore({ dir });
  await other.open();
  const slow = { ...fs, promises: { ...fs.promises } };
  let once = true;
  slow.promises.readFile = async (p, ...rest) => {
    if (once && String(p) === path.join(storeDir(keep), "a.json")) {
      once = false;
      await other.put(sess("a", SHOP, { task: "newer" }), { baseRev: 1 });
    }
    return fs.promises.readFile(p, ...rest);
  };
  const racing = await open(dir, [at(SHOP, keep)], slow);
  assert.deepEqual(await racing.st.move(["a"]), { moved: 0, failed: ["a"] });
  assert.deepEqual([ids(dir), ids(storeDir(keep))], [["a"], []]);
  assert.equal((await racing.st.get("a")).session.task, "newer");
});

test("two windows: one moved the session, the other saves it: it does not come back where it was", async () => {
  const [dir, keep] = [tmp(), tmp()];
  const places = [at(SHOP, keep)];
  const first = await open(dir, []);
  await first.st.put(sess("a", SHOP));
  const one = await open(dir, places),
    two = await open(dir, places);
  await one.st.move(["a"]);
  assert.equal(two.st.folderOf("a"), "", "its list is from before");
  const r = await two.st.put(sess("a", SHOP, { task: "T-9" }), { baseRev: 1 });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual([ids(dir), ids(storeDir(keep))], [[], ["a"]]);
  assert.equal((await two.st.get("a")).session.task, "T-9");
});

test("a session in two folders is listed once, the later version; deleting takes both", async () => {
  const [dir, keep] = [tmp(), tmp()];
  for (const [d, task, rev] of [
    [dir, "old", 3],
    [storeDir(keep), "new", 5],
  ]) {
    const s = createStore({ dir: d });
    await s.open();
    await s.put(sess("a", SHOP, { task }), { rev });
  }
  const { st } = await open(dir, [at(SHOP, keep)]);
  assert.deepEqual(
    st.list().map((m) => [m.id, m.task, m.rev]),
    [["a", "new", 5]],
  );
  // the later one may be in the common store as well
  const main = createStore({ dir });
  await main.open();
  await main.put(sess("a", SHOP, { task: "newest" }), { rev: 9 });
  await st.refreshIfChanged();
  assert.deepEqual([(await st.get("a")).session.task, st.folderOf("a")], ["newest", ""]);
  await st.delete("a");
  assert.deepEqual([ids(dir), ids(storeDir(keep)), st.has("a")], [[], [], false]);
});
