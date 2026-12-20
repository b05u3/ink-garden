const test = require("node:test"),
  assert = require("node:assert/strict");
const Module = require("node:module"),
  load = Module._load;
Module._load = function (k, ...args) {
  if (k === "obsidian") return { Notice: class {} };
  return load.call(this, k, ...args);
};
const { blob } = require("../src/api");
const { auto, key, identity, eligible } = require("../src/sync");
const { entries, createCopy } = require("../src/timeline");
test("partial trees, path collisions, traversal and existing copies are rejected", async () => {
  const p = {
    app: {
      vault: { configDir: ".obsidian", getAbstractFileByPath: () => true },
    },
    data: {},
  };
  const item = (path) => ({ mode: "100644", path });
  assert.throws(() => entries(p, { truncated: true }));
  assert.throws(() => entries(p, { tree: [item("Note.md"), item("note.md")] }));
  assert.equal(
    entries(p, {
      tree: [
        item("../bad.md"),
        item("ok.md"),
        item(".obsidian/x.md"),
        { path: "bad.md", mode: "120000" },
      ],
    }).length,
    1,
  );
  assert(!eligible(p, "Ink Garden Restore 234/f.md"));
  await assert.rejects(
    createCopy(p, "Ink Garden Safety 100", "a.md", Buffer.from("x")),
  );
});
test("pull only with consent and unchanged closed note, after safety copy", async () => {
  let local = "before",
    open = true;
  const saved = [],
    remote = Buffer.from("after");
  const api = async (path) => {
    if (path === "user") return { login: "user" };
    if (path === "repos/user/test")
      return {
        id: 123,
        visibility: "private",
        full_name: "user/test",
        permissions: { push: true },
        default_branch: "main",
      };
    if (path.includes("/ref/")) return { object: { sha: "abc" } };
    if (path.includes("/trees/"))
      return {
        tree: [{ path: "a.md", mode: "100644", sha: blob(remote), size: 5 }],
      };
    if (path.includes("/blobs/")) return { content: remote.toString("base64") };
    throw Error("unexpected network write");
  };
  const pin = key({ id: 123, branch: "main" }),
    d = {
      user: "user",
      repo: "user/test",
      pin,
      interval: 15,
      bases: { [pin]: { "a.md": blob(Buffer.from(local)) } },
    };
  d.scope = d.receiveScope = identity(d);
  const f = { path: "a.md", stat: { size: 6 } };
  const vault = {
    getFiles: () => [f],
    getFileByPath: () => f,
    readBinary: async () => Buffer.from(local),
    configDir: ".obsidian",
    getAbstractFileByPath: () => null,
    createFolder: async () => {},
    adapter: { exists: async () => false },
    createBinary: async (path, b) => saved.push(Buffer.from(b).toString()),
    process: async (f, fn) => {
      assert.equal(saved[0], "before");
      local = fn(local);
    },
  };
  const p = {
    api: () => api,
    data: d,
    save: async () => true,
    refresh() {},
    dirty: new Set(),
    app: {
      vault,
      workspace: {
        getLeavesOfType: () => (open ? [{ view: { file: f } }] : []),
      },
    },
  };
  await auto(p);
  assert.equal(local, "before");
  d.receive = true;
  await auto(p);
  assert.equal(local, "before");
  open = false;
  local = "conflict";
  await auto(p);
  assert.equal(local, "conflict");
  local = "before";
  await auto(p);
  assert.equal(local, "after");
  assert.deepEqual(saved, ["before"]);
});
