const assert = require("node:assert/strict");
const { Window } = require("happy-dom");
const win = new Window(),
  doc = win.document;
const proto = win.HTMLElement.prototype;
proto.createEl = function (tag, opts = {}) {
  const el = doc.createElement(tag);
  this.append(el);
  if (opts.cls) el.className = opts.cls;
  if (opts.text) el.textContent = opts.text;
  for (const name of ["type", "value"]) if (opts[name]) el[name] = opts[name];
  return el;
};
proto.createDiv = function (cls) {
  return this.createEl("div", typeof cls === "string" ? { cls } : cls);
};
proto.createSpan = function (cls) {
  return this.createEl("span", typeof cls === "string" ? { cls } : cls);
};
proto.addClass = function (s) {
  this.classList.add(s);
};
proto.empty = function () {
  this.replaceChildren();
};
proto.setText = function (s) {
  this.textContent = s;
};
const mock = {
  Plugin: class {},
  ItemView: class {},
  Modal: class {
    constructor() {
      this.contentEl = doc.createDiv
        ? doc.createDiv()
        : doc.createElement("div");
    }
    setTitle() {}
    open() {
      this.onOpen();
    }
  },
  PluginSettingTab: class {},
  Platform: { isDesktopApp: false },
  setIcon() {},
};
const plugin = {};
const cm = { EditorView: { updateListener: { of: (f) => f } } };
new Function(
  "require",
  "module",
  require("fs").readFileSync("main.js", "utf8"),
)((k) => {
  if (k === "obsidian") return mock;
  if (k === "@codemirror/view") return cm;
  throw Error(k);
}, plugin);
async function run() {
  const p = new plugin.exports();
  global.window = win;
  const leaf = {},
    views = {};
  p.app = {
    workspace: { getLeavesOfType: () => [], onLayoutReady() {} },
    vault: {},
  };
  Object.assign(p, {
    loadData: async () => ({
      seeded: true,
      history: 1,
      repo: "user/test",
      days: { "2025-01-01": 123 },
    }),
    registerView: (k, f) => (views[k] = f),
    registerInterval: (id) => win.clearInterval(id),
    registerEditorExtension() {},
    addRibbonIcon() {},
    addCommand() {},
    addSettingTab() {},
  });
  await p.onload();
  for (const key of Object.keys(views)) {
    const view = views[key](leaf),
      root = (view.contentEl = doc.createElement("div"));
    await view.onOpen();
    assert(root.querySelector(".ig-cell"));
    if (view.mini) continue;
    assert.equal(root.querySelectorAll(".ig-panels>.ig-panel").length, 7);
    for (const period of [
      "week",
      "today",
      "3",
      "6",
      "rolling",
      "custom",
      "2025",
    ]) {
      const sel = root.querySelector("select");
      sel.value = period;
      sel.dispatchEvent(new win.Event("change"));
      assert.equal(view.period, period);
      if (period === "week")
        assert.equal(root.querySelectorAll(".ig-month .ig-cell").length, 7);
      if (period === "2025")
        assert.equal(root.querySelector(".ig-stats strong").textContent, "123");
    }
  }
  win.close();
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
