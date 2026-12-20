const assert = require("node:assert/strict");
const {
  periodBounds,
  day,
  parse,
  logEdit,
  summarize,
  records,
  added,
} = require("../src/core");
const bounds = (d, p) => periodBounds(parse(d), p).map(day);
assert.deepEqual(bounds("2024-02-25", "month"), ["2024-02-01", "2024-02-29"]);
assert.deepEqual(bounds("2027-01-03", "week"), ["2026-12-28", "2027-01-03"]);
assert.deepEqual(bounds("2026-12-18", "3"), ["2026-09-19", "2026-12-18"]);
assert.deepEqual(bounds("2026-12-18", "6"), ["2026-06-19", "2026-12-18"]);
assert.deepEqual(bounds("2026-12-18", "2025"), ["2025-01-01", "2025-12-31"]);
const data = { days: { "2026-01-01": 123 }, activity: {} };
const d = parse("2026-01-02");
logEdit(data, "Books/a.md", 10, +d);
logEdit(data, "Books/a.md", 20, +d + 60000);
logEdit(data, "b.md", 1, +d + 360000);
const s = summarize(data, parse("2026-01-01"), d);
assert.equal(s.total, 154);
assert.equal(s.ms, 60000);
assert.equal(s.sessions, 2);
assert.equal(s.unknown, 123);
assert.equal(s.folders[0][1], 30);
assert.equal(records(data.days, d).longest, 2);
const edit = (before, s, kind = "input.type") =>
  added({
    docChanged: true,
    isUserEvent: (t) => kind.startsWith(t),
    startState: { doc: { sliceString: (a, b) => before.slice(a, b) } },
    changes: {
      iterChanges: (fn) =>
        fn(
          before.length,
          before.length,
          before.length,
          before.length + s.length,
          s,
        ),
    },
  });
assert.equal(edit("", "Hello world"), 2);
assert.equal(edit("hello", "w"), 0);
assert.equal(edit("", "a b c", "input.paste"), 3);
assert.equal(edit("", "test", "undo"), 0);
