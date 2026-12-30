const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module"), original = Module._load;
Module._load = function(key, ...args) {
  if (key === "obsidian") return { Notice: class {} };
  return original.call(this, key, ...args);
};
const { recent, resume } = require("../src/today");
const { toggle, tick, remaining, formatTime } = require("../src/focus");
const { logEdit, day, parse } = require("../src/core");
const { progress } = require("../src/garden");

test("recent writing respects local date boundaries, deleted notes and duplicate paths", () => {
  const p = {
    lastWrittenPath: "active.md",
    app: { vault: { getFileByPath: (path) => path === "gone.md" ? null : {path} } },
    data: { activity: {
      "2026-01-02": { files: { "future.md": 90 } },
      "2026-01-01": { files: { "gone.md": 80, "main.md": 30, "active.md": 1, "x.pdf": 60 } },
      "2025-12-30": { files: { "main.md": 100 } },
      "2025-12-26": { files: { "third.md": 4, "fourth.md": 1 } },
      "2025-12-25": { files: { "old.md": 999 } },
    } },
  };
  const now = parse("2026-01-01");
  const rows = recent(p, now);
  assert.deepEqual(rows.map(r => [r.path, r.words]), [["active.md",1],["main.md",30],["third.md",4]]);
  assert.deepEqual(recent(p, parse("2026-01-09")), []);
});

test("continue writing reuses an open tab and refuses missing notes", async () => {
  const file = {path:"a.md"}, leaf = { view: { file } };
  let shown = null, opened = null;
  const p = { app: {
    vault: { getFileByPath: path => path === file.path ? file : null },
    workspace: { getLeavesOfType: () => [leaf], revealLeaf: l => { shown = l; },
      getLeaf: () => ({ openFile: f => { opened = f; } }) },
  }};
  await resume(p, file.path);
  assert.equal(shown, leaf);
  assert.equal(opened, null);
  p.app.workspace.getLeavesOfType = () => [];
  await resume(p, file.path);
  assert.equal(opened, file);
  await assert.rejects(resume(p, "gone.md"), /moved or deleted/);
});

test("a session counts only active writing across midnight, pause, reload and a delayed tick", () => {
  const start = +new Date(2026, 2, 1, 23, 58);
  const p = { data: { days:{}, activity:{} }, save(){}, refresh(){} };
  const type = (n, time) => logEdit(p.data, "a.md", n, time);
  toggle(p, start);
  type(6, start + 100);
  toggle(p, start + 60000);
  assert.equal(remaining(p.data.focus), 24 * 60000);
  type(7, start + 61000);
  p.data = JSON.parse(JSON.stringify(p.data));
  toggle(p, start + 180000);
  const f = p.data.focus;
  type(9, start + 180100);
  assert.equal(formatTime(remaining(f, f.end - 1)), "00:01");
  type(11, f.end);
  toggle(p, f.end + 1);
  assert.equal(f.words, 15);
  assert.equal(f.phase, 1);
  assert.deepEqual(Object.values(f.flowers), [1]);
  toggle(p, start + 2000000);
  type(5, start + 2001000);
  assert.equal(f.words, 15);
  tick(p, f.end);
  assert.equal(f.words, 0);
  assert.equal(f.phase, 0);
  assert.equal(Object.values(p.data.days).reduce((a,b)=>a+b),38);
});

test("weekly garden total includes morning edits before local noon", () => {
  const now = new Date(2026, 11, 30, 8, 15);
  const d = {days:{[day(now)]:80},activity:{},goal:100,weekGoal:500,weekStart:1};
  assert.equal(progress(d, now).week, 80);
});
