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
  Notice: class {},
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
      mock.dialog = this;
      doc.body.append(this.contentEl);
      this.onOpen();
    }
    close() {
      this.closed = true;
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
  const leaf = {}, views = {}, commands = [];
  p.app = {
    workspace: {
      getLeavesOfType: () => [],
      onLayoutReady(fn) {
        fn();
      },
    },
    vault: {
      on() {
        return {};
      },
      getMarkdownFiles: () => [
        {
          path: "Fiction/a.md",
          parent: { path: "Fiction" },
          stat: { size: 100 },
        },
      ],
      adapter: {
        exists() {
          throw Error("unexpected lookup");
        },
        read() {
          throw Error("unexpected read");
        },
      },
    },
  };
  Object.assign(p, {
    loadData: async () => ({
      repo: "user/test",
      days: { "2025-01-01": 123 },
    }),
    registerView: (k, f) => (views[k] = f),
    registerInterval: (id) => win.clearInterval(id),
    registerEditorExtension() {},
    registerEvent() {},
    addStatusBarItem() {
      return doc.createElement("span");
    },
    registerMarkdownCodeBlockProcessor(id, render) {
      this.embed = render;
    },
    addRibbonIcon() {},
    addCommand(command) { commands.push(command.id); },
    addSettingTab(tab) {
      this.tab = tab;
    },
    saveData: async () => {},
  });
  await p.onload();
  const embedded = doc.createElement("div");
  p.embed("month", embedded);
  assert(embedded.querySelector(".ig-cell"));
  assert.equal(p.data.seeded, undefined);
  assert.equal(p.data.sizes, undefined);
  assert.deepEqual(commands, ["open", "sidebar"]);
  assert.deepEqual(Object.keys(views), ["ink-garden-free-calendar", "ink-garden-free-sidebar"]);
  for (const key of Object.keys(views)) {
    const view = views[key](leaf),
      root = (view.contentEl = doc.createElement("div"));
    await view.onOpen();
    assert(root.querySelector(".ig-cell"));
    if (view.mini) continue;
    assert(root.querySelector(".ig-scene canvas"));
    assert(root.querySelector(".ig-trees button"));
    assert(!root.querySelector(".ig-butterfly"));
    assert.equal(
      root.querySelectorAll(".ig-panels>.ig-panel").length,
      Object.keys(p.data.order).length,
    );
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
  const el = (p.tab.containerEl = doc.createElement("div"));
  p.tab.display();
  assert(!/Connect|backup|Ollama|Pomodoro|preview/i.test(el.textContent));
  const dashboard = views["ink-garden-free-calendar"](leaf);
  dashboard.contentEl = doc.createElement("div");
  await dashboard.onOpen();
  let opened;
  p.app.workspace.getLeaf = () => ({ openFile: async (f) => { opened = f.path; } });
  dashboard.contentEl.querySelector(".ig-trees button").click();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(opened, "Fiction/a.md");
  p.onunload();
  mock.Platform.isDesktopApp = true;
  await p.onload();
  assert(p.status.textContent.includes("🌱"));
  p.onunload();
  win.close();
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
