const test = require("node:test"),
  assert = require("node:assert/strict");
const Module = require("node:module"),
  original = Module._load;
Module._load = function (k, ...args) {
  if (k === "obsidian") return { Notice: class {}, MarkdownView: class {} };
  return original.call(this, k, ...args);
};
const { blob, safePath, inspect, push } = require("../src/api");
const {
  classify,
  key,
  identity,
  allowed,
  applyRemote,
  auto,
} = require("../src/sync");
test("paths and safety", () => {
  for (const bad of [
    ".obsidian/a.md",
    "private/.secret/a.md",
    "../a.md",
    "bad.exe",
    "x/y.png",
    "NUL.md",
  ])
    assert(!safePath(bad));
  assert(safePath("Notes/😀.md"));
  assert(safePath("cover.png", { attach: true }));
  assert(!safePath("Books/a.md", { exclude: "books" }));
  assert.equal(
    blob(Buffer.alloc(0)),
    "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391",
  );
  assert.equal(classify("a", "b", "c"), "conflict");
  assert.equal(classify("a", "b", "a"), "local");
  assert.equal(classify("a", "a", "c"), "remote");
  assert.equal(classify(undefined, "b", "c"), "conflict");
  assert.equal(classify("a", "b", undefined), "deleted");
});
test("remote head guard and automatic backup opt-in", async () => {
  let sha = "abc",
    sent;
  const api = async (path, body) => {
    if (path === "user") return { login: "user" };
    if (path === "repos/user/test")
      return {
        id: 123,
        visibility: "private",
        full_name: "user/test",
        permissions: { push: true },
        default_branch: "main",
      };
    if (path.includes("/ref/")) return { object: { sha } };
    if (path.includes("/trees/")) return { tree: [] };
    if (path === "graphql") {
      sent = body;
      return { data: { createCommitOnBranch: { commit: { url: "ok" } } } };
    }
    throw Error(path);
  };
  const target = await inspect(api, "user/test", "user"),
    rows = [{ path: "Hello.md", bytes: Buffer.from("héllo") }];
  assert.equal(await push(target, rows, "Update", "user"), "ok");
  assert.equal(sent.variables.input.expectedHeadOid, "abc");
  assert.equal(
    sent.variables.input.fileChanges.additions[0].contents,
    rows[0].bytes.toString("base64"),
  );
  sha = "def";
  await assert.rejects(push(target, rows, "Update", "user"), /changed/);
  const d = {
    repo: "user/test",
    user: "user",
    interval: 15,
    pin: key(target),
    bases: {},
  };
  d.scope = identity(d);
  assert(allowed(d, { target }));
  assert(!allowed(d, { target: { ...target, visibility: "public" } }));
  assert(!allowed({ ...d, attach: true }, { target }));
  const f = { path: "a.md", stat: { size: 2 } };
  const p = {
    data: d,
    api: () => api,
    app: {
      workspace: { getLeavesOfType: () => [] },
      vault: {
        configDir: ".obsidian",
        getFiles: () => [f],
        getFileByPath: () => f,
        readBinary: async () => Buffer.from("ab"),
      },
    },
    save: async () => {},
    refresh() {},
    dirty: new Set(),
  };
  sent = null;
  await auto(p);
  assert.equal(sent, null);
  d.autoNew = true;
  d.scope = identity(d);
  await auto(p);
  assert.equal(sent.variables.input.fileChanges.additions[0].path, "a.md");
  const s = { config: identity(d), bases: {} },
    bytes = Buffer.from("new");
  const r = {
    path: "a.md",
    sha: blob(Buffer.from("ab")),
    remote: { sha: blob(bytes) },
  };
  let written;
  p.app.vault.process = async (f, fn) => (written = fn("ab"));
  await applyRemote(p, s, r, bytes);
  assert.equal(written, "new");
  p.app.vault.process = async (f, fn) => (written = fn("changed"));
  await assert.rejects(applyRemote(p, s, r, bytes), /changed/);
});
