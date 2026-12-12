"use strict";
/* Whose sessions a window shows is a setting (0.8.5, the owner's idea of 13 Dec 2026): the open project's, its group of
   projects', or every one's, as before. The groups: matching, what is written by hand, Projects shown… that makes,
   changes and deletes them; the button in the list's title, which turns from the setting in one workspace; what the
   panel counts and what a deletion says. The host with the fake vscode module, and the real panel. Made-up sessions. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { bootHost, openPage } = require("./host-panel");
const Inbox = require("../media/inbox.js");

const base = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "sl-groups-")));
const [SHOP, MAP, API, LIB] = ["shop", "shop-callmap", "api", "lib"].map((d) => path.join(base, d));
const HOME_APP = path.join(os.homedir(), "work", "app");
const session = (id, project, extra = {}) =>
  Object.assign(
    { id, name: id, task: "", profile: "qa-ts", created: "2026-10-07T09:00:00.000Z", events: [], findings: [], verdicts: {}, agent: "claude-code", project },
    extra,
  );
const ALL = () => [
  session("shop", SHOP),
  session("map", MAP),
  session("api", API),
  session("wt", path.join(API, ".claude", "wt")),
  session("text", "", { agent: "text" }),
];

async function open(dirs, config = {}, opts = {}) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "sl-groups-home-"));
  const sessions = opts.sessions || ALL();
  const h = bootHost({
    workspaceState: opts.workspaceState,
    globalState: {
      settings: { profile: "qa-ts", rulesTarget: "claude", provider: "local", model: "m", modelPool: [], defaultModelId: null, lint: false },
      sessions: Object.fromEntries(sessions.map((s) => [s.id, s])),
    },
    vscode: {
      workspaceFolders: dirs.map((d) => ({ name: path.basename(d), uri: { scheme: "file", fsPath: d } })),
      config: {
        global: {
          "sessionlens.sessionsGroupBy": "profile",
          ...Object.fromEntries(Object.entries(config).map(([k, v]) => ["sessionlens." + k, v])),
        },
      },
      ...opts.vscode,
    },
    beforeActivate: (ext) => ext._test.setInboxHome(() => home),
  });
  await h.ext._test.takeInbox();
  const tree = h.registered.trees.sessionlensSessionsTree;
  await tree.getChildren();
  return Object.assign(h, {
    home,
    tree,
    run: (cmd) => h.registered.commands["sessionlens." + cmd](),
    scope: () =>
      h.calls.commands
        .filter((c) => c[0] === "setContext" && c[1] === "sessionlens.projectScope")
        .map((c) => c[2])
        .pop(),
    set: () => h.config.global["sessionlens.sessionsScope"],
    groups: () => h.config.global["sessionlens.projectGroups"],
  });
}
// [the row of the hidden ones or "", the sessions shown]
async function shown(h) {
  const rows = await h.tree.getChildren();
  const row = rows.find((r) => r.contextValue === "sessionlensProject");
  return [row ? `${row.label} | ${row.description}` : "", rows.flatMap((r) => (r.sessions || []).map((s) => s.id)).sort()];
}
const GROUP = { Shop: [SHOP, MAP] };

test("the setting: this project, its group, all", async () => {
  assert.deepEqual(await shown(await open([SHOP])), ["shop | 3 in other projects — Show all", ["shop", "text"]], "the default");
  const g = await open([SHOP], { sessionsScope: "group", projectGroups: GROUP });
  assert.deepEqual(await shown(g), ["Shop | 2 in other projects — Show all", ["map", "shop", "text"]]);
  assert.equal(g.scope(), "group");
  const row = (await g.tree.getChildren())[0];
  assert.ok(row.tooltip.includes("project group Shop") && row.tooltip.includes(MAP), row.tooltip);
  const all = await open([SHOP], { sessionsScope: "all", projectGroups: GROUP });
  assert.deepEqual(await shown(all), ["", ["api", "map", "shop", "text", "wt"]]);
  assert.equal(all.scope(), "all");
  // groups there, the setting says this project: they do not count
  assert.deepEqual((await shown(await open([SHOP], { projectGroups: GROUP })))[1], ["shop", "text"]);
  // an unknown value is the default
  assert.deepEqual((await shown(await open([SHOP], { sessionsScope: "everything" })))[1], ["shop", "text"]);
});

test("a project in no group shows its own; a part of a project is in the project's group; a folder stands for what is in it", async () => {
  const c = { sessionsScope: "group", projectGroups: GROUP };
  const alone = await open([API], c);
  assert.deepEqual([await shown(alone), alone.scope()], [["api | 2 in other projects — Show all", ["api", "text", "wt"]], "this"]);
  assert.deepEqual((await shown(await open([path.join(SHOP, "e2e")], c)))[1], ["map", "shop", "text"]);
  assert.deepEqual((await shown(await open([API], { sessionsScope: "group", projectGroups: { Everything: [base] } })))[1], [
    "api",
    "map",
    "shop",
    "text",
    "wt",
  ]);
  // from the home folder, as Projects shown… writes it
  const own = await open(
    [HOME_APP],
    { sessionsScope: "group", projectGroups: { App: ["~/work/app", API] } },
    { sessions: [...ALL(), session("app", HOME_APP)] },
  );
  assert.deepEqual((await shown(own))[1], ["api", "app", "text", "wt"]);
});

test("groups written by hand: what is not a list of paths is left out", async () => {
  for (const projectGroups of [null, [], "x", { Shop: "x" }, { Shop: [1, "relative/shop", ""] }, { " ": [SHOP, MAP] }])
    assert.deepEqual((await shown(await open([SHOP], { sessionsScope: "group", projectGroups })))[1], ["shop", "text"], JSON.stringify(projectGroups));
  // a relative path is not read from wherever the editor was started
  const h = await open([process.cwd()], { sessionsScope: "group", projectGroups: { Here: [".", MAP] } });
  assert.deepEqual((await shown(h))[1], ["text"]);
});

test("the button turns from the setting in this workspace and back; a change of the setting drops that", async () => {
  const h = await open([SHOP], { sessionsScope: "group", projectGroups: GROUP });
  await h.run("showAllProjects");
  assert.equal((await shown(h))[1].length, 5);
  assert.equal(h.context.workspaceState.get("sessionlens.scopeChoice"), "all");
  await h.run("showThisProject");
  assert.deepEqual([(await shown(h))[1], h.context.workspaceState.get("sessionlens.scopeChoice")], [["map", "shop", "text"], undefined]);
  await h.run("showAllProjects");
  h.setConfig("sessionlens.sessionsScope", "project");
  assert.deepEqual((await shown(h))[1], ["shop", "text"]);

  // where the setting is all, the button narrows to the project
  const all = await open([SHOP], { sessionsScope: "all", projectGroups: GROUP });
  await all.run("showThisProject");
  assert.deepEqual([(await shown(all))[1], all.scope(), all.context.workspaceState.get("sessionlens.scopeChoice")], [["shop", "text"], "this", "narrow"]);
  await all.run("showAllProjects");
  assert.deepEqual([(await shown(all))[1].length, all.context.workspaceState.get("sessionlens.scopeChoice")], [5, undefined]);
  const later = await open([SHOP], { sessionsScope: "all" }, { workspaceState: { "sessionlens.scopeChoice": "narrow" } });
  assert.deepEqual((await shown(later))[1], ["shop", "text"], "kept for the workspace");

  // a group changed in the settings is seen at once
  const g = await open([SHOP], { sessionsScope: "group", projectGroups: GROUP });
  let drawn = 0;
  g.tree.onDidChangeTreeData(() => drawn++);
  g.setConfig("sessionlens.projectGroups", { Shop: [SHOP, API] });
  assert.ok(drawn > 0, "the list is drawn again");
  assert.deepEqual((await shown(g))[1], ["api", "shop", "text", "wt"]);
});

test("Projects shown…: the three choices, for every window", async () => {
  let pick = "all",
    offered = [];
  const h = await open([SHOP], { projectGroups: GROUP }, { vscode: { quickPickAnswer: (items) => ((offered = items), items.find((i) => i.action === pick)) } });
  await h.run("chooseProjects");
  assert.deepEqual(
    offered.map((i) => i.label),
    ["$(check) This project", "Project group", "All projects", '$(edit) Change the group "Shop"…', '$(trash) Delete the group "Shop"'],
  );
  assert.equal(offered[1].description, '"Shop": shop, shop-callmap');
  assert.equal(h.set(), "all");
  assert.equal((await shown(h))[1].length, 5);
  pick = "group";
  await h.run("chooseProjects");
  assert.deepEqual([h.set(), (await shown(h))[1]], ["group", ["map", "shop", "text"]]);
  // chosen again after the button turned from it: what was chosen
  await h.run("showAllProjects");
  await h.run("chooseProjects");
  assert.deepEqual((await shown(h))[1], ["map", "shop", "text"]);
  // a value the setting does not have: the default is ticked
  h.setConfig("sessionlens.sessionsScope", "everything");
  pick = "";
  await h.run("chooseProjects");
  assert.equal(offered[0].label, "$(check) This project");
  h.setConfig("sessionlens.sessionsScope", "group");
  pick = "delete";
  await h.run("chooseProjects");
  assert.deepEqual([h.groups(), (await shown(h))[1]], [{}, ["shop", "text"]]);
  pick = "";
  await h.run("chooseProjects"); // Escape
  assert.equal(h.set(), "group");
});

test("a new group: its name, the projects the sessions are from, the open one always; a project leaves its other group", async () => {
  const asked = [];
  let name = "Shop",
    ticks = [MAP];
  const answer = (items, o) => {
    asked.push({ items, o });
    return o.canPickMany ? items.filter((i) => ticks.includes(i.folder)) : items.find((i) => i.action === "group" || i.action === "edit");
  };
  const h = await open([SHOP], { projectGroups: { Maps: [MAP, LIB] } }, { vscode: { quickPickAnswer: answer, inputBoxAnswer: () => name } });
  await h.run("chooseProjects");
  const list = asked.find((a) => a.o.canPickMany);
  assert.deepEqual(
    list.items.map((i) => [i.folder ? path.basename(i.folder) : i.label, i.picked]).sort(),
    [
      ["$(folder-opened) Another folder…", undefined],
      ["api", false],
      ["lib", false],
      ["shop-callmap", false],
    ],
    "not the open one, nor a worktree inside a project",
  );
  assert.ok(list.items.find((i) => i.folder === MAP).description.endsWith('in "Maps"'));
  assert.deepEqual([h.set(), h.groups()], ["group", { Maps: [LIB], Shop: [SHOP, MAP] }]);
  assert.deepEqual((await shown(h))[1], ["map", "shop", "text"]);

  // Change: a new name, other projects; what it had comes ticked
  asked.length = 0;
  name = "Store";
  ticks = [API];
  h.vscode.window.showQuickPick = async (items, o) => {
    asked.push({ items, o });
    return o.canPickMany ? items.filter((i) => ticks.includes(i.folder)) : items.find((i) => i.action === "edit");
  };
  await h.run("chooseProjects");
  assert.equal(asked[1].items.find((i) => i.folder === MAP).picked, true);
  assert.deepEqual(h.groups(), { Maps: [LIB], Store: [SHOP, API] });
  assert.equal(h.calls.inputBox.pop().value, "Shop");
  // a name there is, or none
  const { validateInput } = await (async () => {
    await h.run("chooseProjects");
    return h.calls.inputBox.pop();
  })();
  assert.match(validateInput("Maps"), /There is a group "Maps" already/);
  assert.equal(validateInput("Store"), null, "its own");
  const before = JSON.stringify(h.groups());
  name = undefined;
  await h.run("chooseProjects"); // Escape
  assert.equal(JSON.stringify(h.groups()), before);
});

test("Another folder…, and a group kept from the home folder", async () => {
  const h = await open(
    [HOME_APP],
    {},
    {
      vscode: {
        quickPickAnswer: (items, o) => (o.canPickMany ? items.filter((i) => !i.folder) : items.find((i) => i.action === "group")),
        inputBoxAnswer: "App",
        openDialogAnswer: [{ fsPath: LIB }],
      },
    },
  );
  await h.run("chooseProjects");
  assert.equal(h.calls.openDialog[0].canSelectFolders, true);
  assert.deepEqual(h.groups(), { App: [path.join("~", "work", "app"), LIB] });
});

test("the choice cannot be written: said, and nothing changes", async () => {
  const h = await open([SHOP], {}, { vscode: { configFails: true, quickPickAnswer: (items) => items.find((i) => i.action === "all") } });
  await h.run("chooseProjects");
  assert.match(h.calls.error.join("\n"), /could not be saved/);
  assert.deepEqual((await shown(h))[1], ["shop", "text"]);
});

test("a session from the orchestrator comes to its project's window, not to another one of the group", async () => {
  const h = await open([MAP], { sessionsScope: "group", projectGroups: GROUP });
  Inbox.put(h.home, { name: "x", profile: "qa-ts", text: JSON.stringify({ type: "user", message: { role: "user", content: "Go" } }) + "\n", folder: SHOP });
  assert.equal((await h.ext._test.takeInbox()).length, 0);
  const [made] = await h.ext._test.takeInbox("test", Date.now() + 31000);
  assert.ok((await shown(h))[1].includes(made.id), "the group's sessions are shown all the same");
});

test("the panel counts the group's sessions, and Delete everything names the group and its projects", async () => {
  const h = await open([SHOP], { sessionsScope: "group", projectGroups: GROUP });
  const sb = await openPage(h);
  await sb.ready();
  const items = (await sb.window.__slSessionList()).items;
  assert.deepEqual(
    items
      .filter((m) => m.elsewhere)
      .map((m) => m.id)
      .sort(),
    ["api", "wt"],
  );
  sb.document.querySelector('.tab[data-view="calib"]').click();
  await sb.idle();
  assert.match(sb.document.querySelector("#rules").previousElementSibling.textContent, /^From the sessions of Shop; those of other projects \(2\)/);
  sb.document.querySelector("#s-reset-all").click();
  const box = () => sb.document.querySelector(".sl-modal-box");
  for (const t = Date.now(); !box(); await new Promise((r) => setTimeout(r, 10))) assert.ok(Date.now() - t < 3000, "no question");
  const text = box().querySelector(".sl-modal-msg").textContent;
  assert.ok(text.startsWith(`Delete the sessions of the project group Shop (3 in ${SHOP}, ${MAP})?`), text);
  box().querySelector("button.btn:not(.ghost)").click();
  for (const t = Date.now(); h.ext._test.store().list().length > 2; await new Promise((r) => setTimeout(r, 10)))
    assert.ok(Date.now() - t < 3000, "not deleted");
  assert.deepEqual(
    h.ext._test
      .store()
      .list()
      .map((m) => m.id)
      .sort(),
    ["api", "wt"],
  );
  await sb.idle();
  sb.close();
});
