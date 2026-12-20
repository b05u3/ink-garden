const assert = require("node:assert/strict");
const test = require("node:test");
const Module = require("node:module"),
  load = Module._load;
Module._load = function (k, ...args) {
  if (k === "obsidian") return {};
  return load.call(this, k, ...args);
};
const { available, extract, apply, plan } = require("../src/import");
const { periodBounds, day, parse } = require("../src/core");
test("settings discover only installed sources without reading their content", async () => {
  const v = {
    configDir: ".custom",
    adapter: {
      stat: async () => null,
      exists: async () => true,
      read: () => assert.fail(),
    },
  };
  assert.deepEqual(await available(v), []);
  v.adapter.stat = async (path) =>
    path.includes("calendar") ? { type: "file", size: 21 } : null;
  assert.deepEqual(
    (await available(v)).map((x) => x.id),
    ["calendar"],
  );
  v.adapter.exists = async () => false;
  assert.deepEqual(await available(v), []);
});
test("manual history preserves previous totals and adds matching note detail exactly once", () => {
  const record = (date, w, id) => ({
    date,
    id,
    changes: [{ w }, { w: -12 }],
    filePath: "Books/a.md",
  });
  const rows = [
    record("2025-01-01", 5, 0),
    record("2025-01-01", 5, 0),
    record("2025-01-01", 8, 1),
    record("2025-01-02", 2, 3),
    record("2025-01-03", 10, 4),
    record("2025-02-31", 5),
    record("2099-01-01", 20),
    record("2025-01-04", -10),
  ];
  const src = extract(
    "keep-the-rhythm",
    {
      settings: {
        preferredUnit: "WORD",
        dailyWritingGoal: 900,
        startOfTheWeek: "SUNDAY",
        token: "private",
      },
      stats: { dailyActivity: rows },
    },
    "2026-01-01",
  );
  const data = {
    days: { "2025-01-02": 2, "2025-01-03": 100 },
    activity: {},
    goal: 500,
    weekStart: 1,
  };
  assert.deepEqual(plan(data, src.days), {
    add: ["2025-01-01"],
    enrich: ["2025-01-02"],
  });
  assert.equal(apply(data, src, { history: true }), 1);
  assert.equal(data.days["2025-01-01"], 13);
  assert.equal(data.days["2025-01-03"], 100);
  assert.equal(data.activity["2025-01-02"].files["Books/a.md"], 2);
  assert.equal(data.goal, 500);
  assert.equal(apply(data, src, { history: true }), 0);
  apply(data, src, { goal: true, weekStart: true });
  assert.equal(data.goal, 900);
  assert.equal(data.weekStart, 0);
  assert(!data.token);
  assert.equal(
    day(periodBounds(parse("2025-01-07"), "week", null, data.weekStart)[0]),
    "2025-01-05",
  );
});
test("Calendar interval is converted to percentages, unrelated settings ignored", () => {
  const d = { goal: 500, days: {}, activity: {} };
  apply(
    d,
    extract("calendar", { wordsPerDot: 250, weekStart: "locale", repo: "bad" }),
    { stops: true, weekStart: true },
  );
  assert.deepEqual(d.levels, [50, 100, 150]);
  assert.equal(d.repo, undefined);
  assert.equal(d.weekStart, undefined);
  assert.deepEqual(
    extract("keep-the-rhythm", {
      settings: { preferredUnit: "CHAR", dailyWritingGoal: 100 },
    }).settings,
    {},
  );
});
