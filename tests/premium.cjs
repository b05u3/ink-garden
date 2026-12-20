const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const original = Module._load;
Module._load = function(key, ...args) {
  if (key === "obsidian") return { Modal: class {}, Notice: class {}, MarkdownView: class {} };
  return original.call(this, key, ...args);
};
const { replayFrames, postcard } = require("../src/replay");
const { folderTarget, setFolderTarget, plants } = require("../src/garden");
const { scan } = require("../src/sync");
const { summarizeHealth } = require("../src/health");
const { blob } = require("../src/api");
const { parse } = require("../src/core");

test("replay includes quiet days and nested paths but shares anonymous imagery only", () => {
  const r = replayFrames({
    "2026-03-24": { files: { "Private Project/Do not share.md": 50 } },
    "2026-03-26": { files: { "Private Project/Do not share.md": 70, "Private Project/Drafts/Very sensitive.md": 80 } },
    "2026-03-30": { files: { "Future.md": 700 } },
  }, parse("2026-03-29"));
  assert.deepEqual(r.folders, ["Private Project", "Private Project/Drafts"]);
  assert.deepEqual(r.frames.map(f=>f.daily), [0,50,0,150,0,0,0]);
  assert.deepEqual(r.frames.at(-1).counts, [120,80]);
  const svg = postcard(r.frames.at(-1));
  assert.match(svg, /200 words added/);
  assert.doesNotMatch(svg, /Private|sensitive|share\.md|2026|<script|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i);
  assert.notEqual(postcard(r.frames[1]), svg);
});
test("folder goals persist by folder and are safely editable or clearable", () => {
  const d = { activity: { "2026-03-29": {files: {"Work/a.md": 400, "Work/b.md": 150}}} };
  setFolderTarget(d,"Work","500");
  setFolderTarget(d,"__proto__","100");
  assert.equal({}.polluted, undefined);
  assert.equal(folderTarget(d, "__proto__"), 100);
  const a = plants(d, [{path:"Work/a.md",parent:{path:"Work"}},{path:"Work/b.md",parent:{path:"Work"}}]);
  assert.equal(a[0].count, 550);
  assert.equal(a[0].target, 500);
  assert.throws(()=>setFolderTarget(d,"Work","-1"));
  setFolderTarget(d,"Work","");
  assert.equal(folderTarget(d,"Work"), 0);
});
test("backup health checks mock GitHub tree without uploads or local baseline writes", async () => {
  const a = blob(Buffer.from("same")), b = blob(Buffer.from("different"));
  let wrote = false;
  const calls = [];
  const d = {user:"fixture",repo:"fixture/test",branch:"main",bases:{}};
  const p = {
    data: d, changes: 42, dirty: new Set(["draft.md"]), stopped: false, save() { wrote = true; }, refresh() { wrote = true; },
    app: {vault:{configDir:".obsidian", getFiles: () => [{path:"same.md",stat:{size:4}},{path:"new.md",stat:{size:4}},{path:".obsidian/protected.md",stat:{size:4}}], readBinary: async (f) => {
      assert(!f.path.startsWith(".obsidian/"));
      return Buffer.from("same");
    }}},
    api: () => async (path,...extra) => {
      assert.deepEqual(extra, []);
      calls.push(path);
      if (path === "user") return {login:"fixture"};
      if (path === "repos/fixture/test") return {id: 10, visibility: "private", permissions:{push:true}, full_name:"fixture/test"};
      if (path.includes("/ref/")) return {object:{sha:"abcdef"}};
      if (path.includes("/trees/")) return {tree:[{path:"same.md",sha:a,mode:"100644"},{path:"remote.md",sha:b,mode:"100644"}]};
      throw Error(path);
    },
  };
  const state = await scan(p,{record:false});
  assert.equal(calls.length, 4);
  assert.equal(wrote, false);
  assert.equal(p.changes,42);
  assert(p.dirty.has("draft.md"));
  assert.deepEqual(d.bases,{});
  const h = summarizeHealth(state,{repo:"fixture/test",branch:"elsewhere",time:50});
  assert.equal(h.last,null);
  assert.equal(h.count.matched,1);
  assert.equal(h.count.new,1);
  assert.equal(h.count.remote,1);
  assert.equal(h.head,"abcdef");
});
