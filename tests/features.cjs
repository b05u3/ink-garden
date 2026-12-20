const test = require("node:test"),
  assert = require("node:assert/strict");
const Module = require("node:module"),
  load = Module._load;
Module._load = function (k, ...args) {
  if (k === "obsidian") return { Notice: class {} };
  return load.call(this, k, ...args);
};
const { day, parse, logEdit, summarize } = require("../src/core");
const { previousMonth, aggregate } = require("../src/insights");
const { progress, plants } = require("../src/garden");
const { terms, similarity, orphans, daily } = require("../src/explore");
test("private statistics need opt-in and never overwrite unmanaged files", () => {
  const { reportBatch } = require("../src/report");
  const d = { days: {}, statsScope: "scope" };
  const s = {
    config: "scope",
    target: { head: "test", visibility: "private", files: new Map() },
    bases: {},
  };
  assert.equal(reportBatch(d, s).length, 0);
  d.statsExport = true;
  const pair = reportBatch(d, s);
  assert.equal(pair.length, 2);
  s.target.visibility = "public";
  assert.equal(reportBatch(d, s).length, 0);
  s.target.visibility = "private";
  s.target.files.set(pair[0].path, { sha: "unexpected", mode: "100644" });
  assert.equal(reportBatch(d, s).length, 0);
});
test("report exposes only aggregated counts", () => {
  const { report } = require("../src/report");
  const { md, badge } = report(
    { "2024-01-02": 42, "2026-03-01": 12345 },
    parse("2024-01-03"),
  );
  assert(md.includes("42"));
  assert(badge.includes("42 words"));
  assert(!md.includes("12345"));
  assert(!md.includes("2024-01-02"));
});
test("leap years, local hours, ranked notes and anonymous history", () => {
  const now = parse("2024-03-31"),
    d = { days: { "2024-03-30": 5 }, activity: {}, goal: 15, weekGoal: 20 };
  assert.deepEqual(previousMonth(parse("2024-03-01"), now).map(day), [
    "2024-02-01",
    "2024-02-29",
  ]);
  logEdit(d, "a.md", 12, +now);
  logEdit(d, "b.md", 7, +now + 3600000);
  const stats = aggregate(d, summarize(d, parse("2024-03-30"), now).series);
  assert.equal(stats.hours[12], 12);
  assert.equal(stats.hours[13], 7);
  assert.deepEqual(stats.rank[0], ["a.md", 12]);
  assert.equal(progress(d, now).xp, 624);
  assert.equal(plants(d, [{ path: "b.md" }, { path: "a.md" }])[0].count, 12);
  assert.equal(progress(d, parse("2024-04-01")).xp, 624);
});
test("local discovery ignores front matter, self-links and recent notes", () => {
  const files = ["a.md", "b.md", "c.md"].map((path) => ({
    path,
    stat: { mtime: 0 },
  }));
  assert.deepEqual(
    orphans(files, { "a.md": { "b.md": 1 }, "c.md": { "c.md": 1 } }),
    [files[2]],
  );
  assert.equal(daily(files, new Date(1)), undefined);
  assert.deepEqual(terms("---\nsecret: hidden\n---\nsoleil lune lune"), [
    "lune",
    "soleil",
  ]);
  assert.equal(similarity([], []), 0);
  assert.equal(similarity(["lune"], ["lune"]), 1);
});
test("one flower per focus, long break after four", () => {
  const p = {
    data: { focus: { end: 1000, phase: 0, round: 3, flowers: {} } },
    save() {},
    refresh() {},
  };
  const { tick } = require("../src/focus");
  tick(p, 1001);
  tick(p, 1002);
  assert.equal(p.data.focus.phase, 2);
  assert.deepEqual(Object.values(p.data.focus.flowers), [1]);
});
test("revisit uses real task counts, skips ignored duplicates", () => {
  const { select, describe } = require("../src/revisit");
  const now = Date.now(),
    a = describe(
      { path: "a.md", stat: { mtime: 0 } },
      "- [ ] jardin secret",
      now,
    ),
    b = describe({ path: "b.md", stat: { mtime: now } }, "jardin secret", now);
  const x = select([a, b], {}, "week");
  assert.equal(x.weekly[0].a.tasks, 1);
  assert.equal(x.queue[0].kind, "link");
  assert.equal(select([a, b], {}, "week", [x.queue[0].id]).queue.length, 0);
});
